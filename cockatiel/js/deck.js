/* Deck — the presentation controller: scaling, navigation, transitions, chrome, ambient motion. */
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
  let pending = null;

  /* ── scale the 1920×1080 stage to fit ── */
  function resize() {
    Deck.scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.setProperty('--scale', Deck.scale);
    live.forEach(s => { const sc = Scenes[s.id]; if (sc && sc.resize) sc.resize(); });
    sizeAmbient();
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
    Deck.dark = ['dusk', 'night'].includes(slide.dataset.theme);
  }

  /* ── slide lifecycle ── */
  const birdsOf = s => $$('chubby-cockatiel', s);
  function reveal(slide, base) {
    birdsOf(slide).forEach(b => { b.paused = false; });
    Motion.enter(slide, base);
    const sc = Scenes[slide.id];
    if (sc && sc.enter) sc.enter(slide);
    live.add(slide);
    applyChrome(slide);
  }
  function conceal(slide) {
    SceneUtil.dispose(slide);
    const sc = Scenes[slide.id];
    if (sc && sc.leave) sc.leave(slide);
    Motion.reset(slide);
    birdsOf(slide).forEach(b => { b.paused = true; });
    live.delete(slide);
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
    SceneUtil.dispose(from);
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
  $('#rotate').addEventListener('click', e => { e.currentTarget.hidden = true; });
  document.addEventListener('cockatiel-poke', () => { try { Whistle.chirp(); } catch (e) { /* no audio */ } });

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

  /* ── ambient feathers & dust (screen-space canvas) ── */
  const amb = $('#ambient'), actx = amb.getContext('2d');
  let AW = 0, AH = 0;
  function sizeAmbient() {
    const r = Math.min(2, window.devicePixelRatio || 1);
    AW = innerWidth; AH = innerHeight; amb.width = AW * r; amb.height = AH * r; actx.setTransform(r, 0, 0, r, 0, 0);
  }
  const motes = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(1, 3.2), v: rnd(0.004, 0.016), ph: rnd(0, 6), d: rnd(0.3, 1.4) }));
  const plumes = Array.from({ length: 7 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(14, 30), v: rnd(0.008, 0.02), ph: rnd(0, 6), rot: rnd(0, 6), d: rnd(0.6, 1.8), c: Math.random() < 0.5 ? 0 : 1 }));
  function drawAmbient(t, dt) {
    actx.clearRect(0, 0, AW, AH);
    const dark = Deck.dark, px = ptr.x, py = ptr.y;
    motes.forEach(m => {
      m.y -= m.v * dt; if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
      const x = (m.x + Math.sin(t * 0.3 + m.ph) * 0.01) * AW - px * 14 * m.d, y = m.y * AH - py * 10 * m.d;
      actx.fillStyle = dark ? `rgba(255,236,180,${0.35 + 0.3 * Math.sin(t * 2 + m.ph)})` : `rgba(255,255,255,${0.55 + 0.3 * Math.sin(t * 2 + m.ph)})`;
      actx.beginPath(); actx.arc(x, y, m.r, 0, 6.283); actx.fill();
    });
    plumes.forEach(f => {
      f.y += f.v * dt; if (f.y > 1.08) { f.y = -0.08; f.x = Math.random(); }
      const x = (f.x + Math.sin(t * 0.6 + f.ph) * 0.03) * AW - px * 26 * f.d, y = f.y * AH - py * 18 * f.d;
      actx.save(); actx.translate(x, y); actx.rotate(f.rot + Math.sin(t * 0.8 + f.ph) * 0.6); const k = f.s / 30; actx.scale(k, k);
      actx.globalAlpha = dark ? 0.32 : 0.5;
      actx.fillStyle = f.c ? '#FFFFFF' : dark ? '#C9C2FF' : '#C3C5CE';
      actx.beginPath(); actx.moveTo(0, 16); actx.bezierCurveTo(-8, 6, -7, -8, 0, -16); actx.bezierCurveTo(7, -8, 8, 6, 0, 16); actx.fill();
      actx.restore();
    });
  }

  /* ── master frame loop ── */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 4); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 4);
    ptr.gx += (ptr.cx - ptr.gx) * Math.min(1, dt * 8); ptr.gy += (ptr.cy - ptr.gy) * Math.min(1, dt * 8);
    glow.style.transform = `translate(${ptr.gx.toFixed(1)}px, ${ptr.gy.toFixed(1)}px)`;
    live.forEach(s => {
      $$('[data-depth]', s).forEach(el => { const d = +el.dataset.depth; el.style.translate = `${(-ptr.x * d * 14).toFixed(2)}px ${(-ptr.y * d * 10).toFixed(2)}px`; });
      const sc = Scenes[s.id]; if (sc && sc.frame) sc.frame(t, dt);
    });
    drawAmbient(t, dt);
    requestAnimationFrame(frame);
  }

  /* ── boot ── */
  function boot() {
    resize();
    window.addEventListener('resize', resize);
    slides.forEach(s => { const sc = Scenes[s.id]; if (sc && sc.init) { try { sc.init(s); } catch (e) { console.error('scene init', s.id, e); } } });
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
      const a = loader.animate([{ clipPath: 'circle(150% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }], { duration: 1000, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
      reveal(slides[start], 350);
      a.finished.then(() => loader.remove());
      setTimeout(() => { $('#toast').classList.add('show'); setTimeout(() => $('#toast').classList.remove('show'), 4800); }, 2600);
    };
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 2200))]).then(() => setTimeout(go1, 500));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
