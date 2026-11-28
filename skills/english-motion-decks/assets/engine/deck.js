/* Deck — the presentation controller: scaling, navigation, transitions, chrome, ambient motion.
   Generic: works with any slides in #stage. Optional hooks:
     window.SC()[slideId] = { init, enter, leave, frame(t, dt), resize }   (see scene-kit.js)
     window.DeckConfig = { mark: () => svgString, favicon: () => svgString }  (brand mark + favicon)
   Mascots: any element with [data-mascot] is un-paused while its slide is visible (needs a `paused` property). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const root = document.documentElement, body = document.body;
  const stage = $('#stage'), slides = $$('.slide'), N = slides.length;
  const Deck = (window.Deck = { scale: 1, index: 0, busy: false, slides });
  const live = new Set();
  const SC = () => window.Scenes || {};
  let pending = null;

  /* ── scale the 1920×1080 stage to fit ── */
  function resize() {
    Deck.scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.setProperty('--scale', Deck.scale);
    live.forEach(s => { const sc = SC()[s.id]; if (sc && sc.resize) sc.resize(); });
  }

  /* ── chrome ── */
  const progress = $('#progress'), rollA = $('#roll-a'), rollB = $('#roll-b');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Slide ${i + 1}: ${s.dataset.title}`);
    b.innerHTML = `<span>${String(i + 1).padStart(2, '0')} · ${s.dataset.title}</span>`;
    b.addEventListener('click', () => go(i));
    progress.appendChild(b);
  });
  const digits = '<span>' + [...'0123456789'].map(d => `<b>${d}</b>`).join('') + '</span>';
  rollA.innerHTML = digits; rollB.innerHTML = digits;
  function updateUI(n) {
    $$('button', progress).forEach((b, i) => { b.style.setProperty('--p', i <= n ? 1 : 0); b.toggleAttribute('aria-current', i === n); });
    const s = String(n + 1).padStart(2, '0');
    rollA.firstChild.style.transform = `translateY(${-s[0] * 1.2}em)`;
    rollB.firstChild.style.transform = `translateY(${-s[1] * 1.2}em)`;
    $('#btn-prev').disabled = n === 0; $('#btn-next').disabled = n === N - 1;
  }
  function applyChrome(slide) {
    const cs = getComputedStyle(slide), g = k => cs.getPropertyValue(k).trim();
    root.style.setProperty('--chrome-ink', g('--ink'));
    root.style.setProperty('--chrome-accent', g('--accent'));
    root.style.setProperty('--chrome-bg', g('--bg'));
    const meta = $('meta[name=theme-color]'); if (meta) meta.content = g('--bg');
    const hex = g('--bg').replace('#', ''), n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
    const lum = isNaN(n) ? 1 : (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
    Deck.dark = slide.hasAttribute('data-dark') || lum < 0.45;
    body.classList.toggle('theme-dark', Deck.dark);
  }

  /* ── slide lifecycle ── */
  const birdsOf = s => $$('[data-mascot]', s);
  function reveal(slide, base) {
    birdsOf(slide).forEach(b => { b.paused = false; });
    Motion.enter(slide, base);
    const sc = SC()[slide.id];
    if (sc && sc.enter) sc.enter(slide);
    live.add(slide);
    applyChrome(slide);
    slide.dispatchEvent(new CustomEvent('slide:enter', { bubbles: true }));
  }
  function conceal(slide) {
    Kit.dispose(slide);
    const sc = SC()[slide.id];
    if (sc && sc.leave) sc.leave(slide);
    Motion.reset(slide);
    birdsOf(slide).forEach(b => { b.paused = true; });
    live.delete(slide);
    slide.dispatchEvent(new CustomEvent('slide:leave', { bubbles: true }));
  }

  async function go(n) {
    n = clamp(n, 0, N - 1);
    if (Deck.busy) { pending = n; return; }
    if (n === Deck.index) return;
    Deck.busy = true;
    const from = slides[Deck.index], to = slides[n], dir = n > Deck.index ? 1 : -1;
    const type = (dir > 0 ? to : from).dataset.transition || 'zoom';
    Deck.index = n;
    updateUI(n);
    try { history.replaceState(null, '', '#' + (n + 1)); } catch (e) { /* file:// in some viewers */ }
    Kit.dispose(from);
    try {
      await Transitions.run(type, { from, to, dir, stage, onReveal: () => reveal(to, type === 'feathers' || type === 'shutter' ? 0 : 250) });
    } catch (e) { console.error(e); slides.forEach(s => s.classList.toggle('is-active', s === to)); if (!live.has(to)) reveal(to, 0); }
    conceal(from);
    Deck.busy = false;
    if (pending != null) { const p = pending; pending = null; go(p); }
  }
  const next = () => go((pending != null ? pending : Deck.index) + 1);
  const prev = () => go((pending != null ? pending : Deck.index) - 1);
  Deck.go = go; Deck.next = next; Deck.prev = prev;

  /* ── input ── */
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const onBtn = e.target.closest && e.target.closest('button');
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || ((e.key === ' ' || e.key === 'Enter') && !onBtn)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(N - 1);
    else if (e.key === 'f' || e.key === 'F') toggleFull();
    else if (/^[1-9]$/.test(e.key)) go(+e.key - 1);
  });
  let wheelAcc = 0, wheelLock = 0;
  window.addEventListener('wheel', e => {
    const now = performance.now();
    if (now < wheelLock) return;
    wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(wheelAcc) > 70) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; wheelLock = now + 1100; }
  }, { passive: true });
  let sx = 0, sy = 0, st = 0, swiping = false;
  window.addEventListener('pointerdown', e => {
    swiping = !e.target.closest('button, .scrub, input, chubby-cockatiel, .callout');
    sx = e.clientX; sy = e.clientY; st = performance.now();
  });
  window.addEventListener('pointerup', e => {
    if (!swiping) return; swiping = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (performance.now() - st < 700 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.3) dx < 0 ? next() : prev();
  });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (!g) return;
    const v = g.dataset.go; v === 'next' ? next() : v === 'prev' ? prev() : go(+v);
  });
  $('#btn-next').addEventListener('click', next);
  $('#btn-prev').addEventListener('click', prev);
  function toggleFull() {
    const d = document, el = root;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else if (el.requestFullscreen || el.webkitRequestFullscreen) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  }
  $('#btn-full').addEventListener('click', toggleFull);
  if ($('#rotate')) $('#rotate').addEventListener('click', e => { e.currentTarget.hidden = true; });
  ['mascot-poke', 'cockatiel-poke'].forEach(ev => document.addEventListener(ev, () => { try { if (window.Sfx) Sfx.pop(); } catch (e) { /* no audio */ } }));

  /* ── pointer: parallax, glow, idle chrome ── */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, cx: innerWidth / 2, cy: innerHeight / 2, gx: innerWidth / 2, gy: innerHeight / 2 };
  let idleT = 0;
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') body.classList.add('has-pointer');
    ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1;
    ptr.cx = e.clientX; ptr.cy = e.clientY;
    body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => body.classList.add('idle'), 3200);
  }, { passive: true });
  const glow = $('#glow');

  /* ── ambient feathers & dust: small GPU-composited elements on CSS keyframes (zero per-frame JS) ── */
  const amb = $('#ambient');
  (function buildAmbient() {
    const plume = '<svg viewBox="-12 -20 24 40"><path d="M0 18C-10 7-10-8 0-19C10-8 10 7 0 18Z" fill="#fff"/><path d="M0 19V-16" stroke="rgba(60,50,80,.25)" stroke-width="1.4"/></svg>';
    let html = '';
    for (let i = 0; i < 26; i++) html += `<i class="mote" style="--x:${rnd(0, 100).toFixed(1)}%;--s:${rnd(4, 10).toFixed(1)}px;--d:${rnd(26, 60).toFixed(1)}s;--dl:${rnd(-60, 0).toFixed(1)}s;--dl2:${rnd(-3, 0).toFixed(1)}s;--sw:${rnd(-60, 60).toFixed(0)}px"></i>`;
    for (let i = 0; i < 7; i++) html += `<i class="plume" style="--x:${rnd(0, 96).toFixed(1)}%;--s:${rnd(16, 30).toFixed(0)}px;--d:${rnd(28, 46).toFixed(1)}s;--dl:${rnd(-46, 0).toFixed(1)}s;--sw:${rnd(30, 90).toFixed(0)}px">${plume}</i>`;
    amb.innerHTML = html;
  })();

  /* ── master frame loop ── */
  let last = performance.now(), lastLive = -1;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    /* pointer-driven layers only update while the pointer is actually easing somewhere */
    const moving = Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.0015 || Math.abs(ptr.cx - ptr.gx) + Math.abs(ptr.cy - ptr.gy) > 0.5;
    if (moving || live.size !== lastLive) {
      lastLive = live.size;
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 4); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 4);
      ptr.gx += (ptr.cx - ptr.gx) * Math.min(1, dt * 8); ptr.gy += (ptr.cy - ptr.gy) * Math.min(1, dt * 8);
      glow.style.transform = `translate(${ptr.gx.toFixed(1)}px, ${ptr.gy.toFixed(1)}px)`;
      amb.style.translate = `${(-ptr.x * 18).toFixed(2)}px ${(-ptr.y * 12).toFixed(2)}px`;
      live.forEach(s => $$('[data-depth]', s).forEach(el => { const d = +el.dataset.depth; el.style.translate = `${(-ptr.x * d * 14).toFixed(2)}px ${(-ptr.y * d * 10).toFixed(2)}px`; }));
    }
    live.forEach(s => { const sc = SC()[s.id]; if (sc && sc.frame) sc.frame(t, dt); });
    requestAnimationFrame(frame);
  }

  /* ── boot ── */
  function brand() {
    const cfg = window.DeckConfig || {};
    const mark = $('#brand-mark');
    try {
      if (mark && cfg.mark) mark.innerHTML = cfg.mark();
      if (cfg.favicon && $('#favicon')) $('#favicon').href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(cfg.favicon());
    } catch (e) { console.error('brand', e); }
  }
  function boot() {
    resize();
    brand();
    const of = $('.counter .of'); if (of) of.textContent = '/ ' + N;
    window.addEventListener('resize', resize);
    slides.forEach(s => { const sc = SC()[s.id]; if (sc && sc.init) { try { sc.init(s); } catch (e) { console.error('scene init', s.id, e); } } });
    slides.forEach(s => birdsOf(s).forEach(b => { b.paused = true; }));
    let start = 0;
    const m = /^#(\d+)$/.exec(location.hash);
    if (m) start = clamp(+m[1] - 1, 0, N - 1);
    Deck.index = start;
    slides[start].classList.add('is-active');
    updateUI(start);
    applyChrome(slides[start]);
    requestAnimationFrame(frame);
    const loader = $('#loader');
    const go1 = () => {
      Motion.prepare(stage);
      const lb = $('#loader [data-mascot]'); if (lb && lb.hop) { if (lb.chirp) lb.chirp(); lb.hop(); }
      const a = loader.animate([{ clipPath: 'circle(150% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }], { duration: 1000, delay: 380, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
      reveal(slides[start], 650);
      a.finished.then(() => loader.remove());
      setTimeout(() => { $('#toast').classList.add('show'); setTimeout(() => $('#toast').classList.remove('show'), 4800); }, 2600);
    };
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 2200))]).then(() => setTimeout(go1, 500));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
