/* Hungry or Thirsty? — Spotlight "Talk to your classmate" (ex. 4) — 2D motion deck
   Built on kit-2d (art/food-drinks.js, art/characters.js, rig2d.js, stage2d.js) + GSAP 3.13. */
(() => {
  'use strict';
  gsap.registerPlugin(MorphSVGPlugin, DrawSVGPlugin, MotionPathPlugin, CustomEase, Physics2DPlugin);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { R, pick, grain } = Kit2D;
  const NS = 'http://www.w3.org/2000/svg';
  const stage = $('#stage');
  Art2D.installDefs();
  Stage2D.fit(stage);
  Transitions.init(stage);
  Confetti.init(stage);
  Voice.register(window.CLIPS || {});

  const DRINKS = ['orange-juice', 'tea', 'lemonade', 'cola'];
  const FOOD = ['chocolate', 'cake', 'salad', 'cheese'];
  const ALL = [...DRINKS, ...FOOD];
  const label = n => Art2D.labels[n] || n;
  const isDrink = n => DRINKS.includes(n) || n === 'water';
  const sleep = s => new Promise(r => gsap.delayedCall(s, r));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SPK = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z" fill="currentColor"/></svg>';
  const HAND = `<svg viewBox="0 0 64 64" class="hand"><path d="M24 30V12a5 5 0 0 1 10 0v14l12 3a6 6 0 0 1 4.5 7L48 50a8 8 0 0 1-8 6H30a8 8 0 0 1-6.4-3.2L14 40a5 5 0 0 1 7-7z" fill="#FFE0C7" stroke="#2A1E3B" stroke-width="4" stroke-linejoin="round"/></svg>`;
  const VOICE = { chef: .95, panda: 1.12, narrator: 1 };

  /* ===================================================== background & HUD */
  const THEMES = {
    title: ['#FFEBD6', '#FFB88A', '#FFD86B', '#FF9EC0'],
    feel: ['#FFF1E0', '#FFC59A', '#9BD8FF', '#FFE08A'],
    drinks: ['#E5F6FF', '#8FD3FF', '#B9F0E0', '#FFE08A'],
    food: ['#FFF0E3', '#FFB0A0', '#FFD86B', '#C9F2A8'],
    table: ['#EAFBF3', '#9DE8CF', '#FFD0A8', '#BDE3FF'],
    dialogue: ['#F3EEFF', '#D9C7FF', '#FFC9DB', '#BDE3FF'],
    practice: ['#FFF7DE', '#FFE08A', '#FFC1A1', '#B5EBDD'],
    quiz: ['#FFF0F6', '#FFB8D4', '#C8D8FF', '#FFE08A'],
    finale: ['#FFEBD6', '#FFB88A', '#FFD86B', '#B5EBDD']
  };
  const bg = $('#bg'), blobs = $$('#bg .blob');
  $('#bg .grain').style.background = `url(${grain(180, 26)})`;
  blobs.forEach((b, i) => {
    gsap.set(b, { left: ['-10%', '55%', '20%'][i], top: ['-20%', '10%', '55%'][i] });
    gsap.to(b, { x: () => R(-180, 180), y: () => R(-140, 140), scale: () => R(.8, 1.25), duration: () => R(7, 11), ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true });
  });
  function theme(id) {
    const t = THEMES[id] || THEMES.title;
    gsap.to(bg, { backgroundColor: t[0], duration: 1.2 });
    blobs.forEach((b, i) => gsap.to(b, { backgroundColor: t[i + 1], duration: 1.6 }));
    gsap.to('#bg .sunburst', { opacity: id === 'title' || id === 'finale' ? 1 : 0, duration: 1 });
  }

  // juice-filled progress bar
  const pwave = $('.progress .pwave'), pfill = $('.progress .pfill');
  (() => { let d = 'M-60 10'; for (let i = 0; i < 14; i++) d += ' q15 -7 30 0 t30 0'; pwave.setAttribute('d', d + ' V40 H-60Z'); pwave.setAttribute('fill', '#FF9A3C');
    gsap.to(pwave, { x: 60, duration: 1.4, repeat: -1, ease: 'none' }); })();
  const clip = document.createElementNS(NS, 'clipPath'); clip.id = 'pclip'; const crect = document.createElementNS(NS, 'rect');
  crect.setAttribute('height', 40); crect.setAttribute('y', -3); crect.setAttribute('width', 0); clip.appendChild(crect); $('.progress svg').prepend(clip); pfill.setAttribute('clip-path', 'url(#pclip)');

  const sndBtn = $('.h-sound');
  sndBtn.onclick = () => { Sfx.muted = !Sfx.muted; $('.on', sndBtn).style.display = Sfx.muted ? 'none' : ''; $('.off', sndBtn).style.display = Sfx.muted ? '' : 'none'; if (Sfx.muted) Voice.stop(); };
  $('.h-full').onclick = () => { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().catch(() => { }); else if (document.exitFullscreen) document.exitFullscreen().catch(() => { }); };
  $('.h-prev').onclick = () => { Sfx.click(); deck.prev({ kind: 'iris', x: 1800, y: 990 }); };
  $('.h-next').onclick = () => { Sfx.click(); deck.next(); };

  /* ===================================================== helpers */
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  function placeChar(parent, kind, x, y, s = 1) {
    const outer = svgEl('g', { transform: `translate(${x} ${y}) scale(${s})` }, parent);
    const g = svgEl('g', { class: 'actor' }, outer); // animate this one, keep placement on the outer group
    g.innerHTML = Art2D.character(kind);
    const rig = new Rig2D(g.firstElementChild);
    rig.kind = kind; rig.box = { x, y, s }; rig.wrap = g;
    return rig;
  }
  function placeItem(parent, name, x, y, s = 1, opts) {
    const g = svgEl('g', { transform: `translate(${x} ${y}) scale(${s})` }, parent);
    g.innerHTML = Art2D.item(name, opts);
    return g;
  }
  function splitChars(el) {
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); [...c.textContent].forEach(ch => { const s = document.createElement('span'); s.className = 'char'; s.textContent = ch === ' ' ? ' ' : ch; f.appendChild(s); }); c.replaceWith(f); }
      else if (c.nodeType === 1 && !c.classList.contains('char')) walk(c);
    });
    if (!el.dataset.split) { walk(el); el.dataset.split = 1; }
    return $$('.char', el);
  }
  function pow(parent, text, x, y, color = '#FF6B2C', rot = -8) {
    const d = document.createElement('div'); d.className = 'pow'; d.textContent = text; d.style.color = color;
    d.style.left = x + 'px'; d.style.top = y + 'px'; parent.appendChild(d);
    gsap.timeline({ onComplete: () => d.remove() })
      .fromTo(d, { scale: 0, rotation: rot - 30, xPercent: -50, yPercent: -50 }, { scale: 1, rotation: rot, duration: .45, ease: 'back.out(3)' })
      .to(d, { y: -40, opacity: 0, duration: .5, delay: .6, ease: 'power2.in' });
  }
  // speak a clip with a character: lip-sync + karaoke speech bubble
  function bubble(layer, rig, text, side = 1, opts = {}) {
    const b = document.createElement('div');
    b.className = 'bubble b-' + (rig.kind === 'chef' ? 'chef' : 'panda');
    b.innerHTML = text.split(' ').map((w, i) => `<span class="w" data-i="${i}">${w}</span>`).join(' ');
    layer.appendChild(b);
    const { x, y, s } = rig.box;
    const headX = x + 200 * s, top = y + (rig.kind === 'chef' ? 50 : 70) * s;
    const w = b.offsetWidth, h = b.offsetHeight;
    let left = headX - w / 2 + side * 120 * s + (opts.dx || 0);
    left = Math.max(20, Math.min(left, (opts.maxX || 1900) - w));
    b.style.left = left + 'px'; b.style.top = (top - h - 30 + (opts.dy || 0)) + 'px';
    const tail = Math.max(50, Math.min(w - 50, headX + side * 40 - left));
    b.style.setProperty('--tx', tail + 'px'); b.style.setProperty('--ox', tail + 'px'); b.style.setProperty('--sk', (side > 0 ? -20 : 20) + 'deg');
    gsap.fromTo(b, { scale: 0, rotation: -side * 8 }, { scale: 1, rotation: 0, duration: .5, ease: 'back.out(2.2)' });
    gsap.from($$('.w', b), { y: 20, opacity: 0, duration: .3, stagger: .04, ease: 'back.out(2)', delay: .1 });
    return b;
  }
  async function say(layer, rig, clipId, side = 1, opts = {}) {
    const text = Voice.text(clipId), words = Voice.words(clipId) || [];
    $$('.bubble', layer).forEach(o => gsap.to(o, { scale: 0, opacity: 0, duration: .25, onComplete: () => o.remove() }));
    const b = bubble(layer, rig, text, side, opts);
    if (opts.hl) $$('.w', b).forEach(w => { if (opts.hl.some(h => w.textContent.toLowerCase().includes(h))) w.classList.add('hl'); });
    const ws = $$('.w', b);
    // map clip words -> bubble words (same order, punctuation stripped)
    let raf; const a = Voice.audio(clipId);
    const tick = () => { if (!a) return; const t = a.currentTime; words.forEach((w, i) => { const el = ws[i]; if (el) el.classList.toggle('on', t >= w[1] - .03 && t <= w[2] + .08); }); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    rig.squash();
    await Voice.play(clipId, rig, { rate: VOICE[rig.kind] });
    cancelAnimationFrame(raf); ws.forEach(w => w.classList.remove('on'));
    return b;
  }
  function clearBubbles(layer) { $$('.bubble', layer).forEach(o => gsap.to(o, { scale: 0, opacity: 0, duration: .25, onComplete: () => o.remove() })); }

  // props held in a character's hand: drawn in front of the whole character (so a glass at the mouth
  // covers the face), following the hand every frame and staying upright (+ optional tilt)
  const holders = new Set();
  const follow = h => {
    const m = h.rig.wrap.getCTM().inverse().multiply(h.slot.getCTM());
    h.g.setAttribute('transform', `translate(${m.e.toFixed(1)} ${m.f.toFixed(1)}) rotate(${(h.tilt || 0).toFixed(1)}) scale(${h.k})`);
  };
  gsap.ticker.add(() => holders.forEach(follow));
  function hold(rig, side, name, s = .62, opts = {}) {
    drop(rig, side);
    const slot = rig.slot(side);
    const g = svgEl('g', { class: 'held' }, rig.wrap);
    const inner = svgEl('g', { transform: `translate(${-100 * s} ${-188 * s}) scale(${s})` }, g);
    inner.innerHTML = Art2D.item(name, opts);
    const h = { g, slot, tilt: 0, k: 1, name, rig, side };
    holders.add(h); rig['held_' + side] = h;
    gsap.from(h, { k: 0, duration: .45, ease: 'back.out(2.5)' }); follow(h);
    return h;
  }
  function drop(rig, side) { const h = rig['held_' + side]; if (h) { holders.delete(h); h.g.remove(); rig['held_' + side] = null; } }
  // fly a held prop from one hand to another along an arc
  async function pass(fromRig, fromSide, toRig, toSide, sceneSvg, propsLayer) {
    const h = fromRig['held_' + fromSide]; if (!h) return;
    const worldOf = el => { const m = sceneSvg.getScreenCTM().inverse().multiply(el.getScreenCTM()); return { x: m.e, y: m.f, sc: Math.hypot(m.a, m.b) }; };
    const A = worldOf(fromRig.slot(fromSide)), B = worldOf(toRig.slot(toSide));
    const name = h.name; drop(fromRig, fromSide);
    const fly = svgEl('g', {}, propsLayer); const inner = svgEl('g', {}, fly);
    const s = .62; svgEl('g', { transform: `translate(${-100 * s} ${-188 * s}) scale(${s})` }, inner).innerHTML = Art2D.item(name);
    gsap.set(inner, { scale: A.sc, svgOrigin: '0 0' });
    Sfx.swoosh();
    gsap.set(fly, { x: A.x, y: A.y });
    gsap.to(inner, { rotation: 360, svgOrigin: '0 0', duration: .75, ease: 'power2.inOut' });
    await gsap.to(fly, { duration: .75, ease: 'power2.inOut', motionPath: { path: [{ x: A.x, y: A.y }, { x: (A.x + B.x) / 2, y: Math.min(A.y, B.y) - 160 }, { x: B.x, y: B.y }], curviness: 1.2 } });
    fly.remove();
    Sfx.pop();
    return hold(toRig, toSide, name, s);
  }

  /* ===================================================== reusable SVG "liquid / stripes" title */
  function fancyTitle(svg, text, mode) {
    svg.innerHTML = '';
    const id = 'ft' + Math.random().toString(36).slice(2, 7);
    const T = (extra) => `<text x="450" y="150" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="170" ${extra}>${text}</text>`;
    let inside;
    if (mode === 'liquid') {
      let d = 'M-100 78'; for (let i = 0; i < 26; i++) d += ' q25 -14 50 0 t50 0'; d += ' V260 H-100Z';
      inside = `<rect width="900" height="200" fill="#fff"/><g class="lq"><path class="lw2" d="${d}" fill="#9BE3FF" transform="translate(-30 -6)"/><path class="lw" d="${d}" fill="url(#k2-water)"/></g>
        ${[...Array(12)].map(() => `<circle class="lb" cx="${R(120, 780)}" cy="${R(150, 190)}" r="${R(4, 9)}" fill="#fff" opacity=".8"/>`).join('')}`;
    } else {
      inside = `<rect width="900" height="200" fill="#FFC93C"/><g class="st">${[...Array(30)].map((_, i) => `<rect x="${i * 60 - 400}" y="-100" width="30" height="400" fill="#FF8A3C" transform="skewX(-30)"/>`).join('')}</g>
        ${[...Array(26)].map(() => `<rect class="spr" x="${R(100, 800)}" y="${R(40, 170)}" width="16" height="6" rx="3" fill="${pick(['#fff', '#FF4D6D', '#3BA9FF', '#7ED957', '#B05CFF'])}" transform="rotate(${R(0, 180)})"/>`).join('')}`;
    }
    svg.innerHTML = `<defs><clipPath id="${id}">${T('')}</clipPath></defs>
      <g transform="translate(0 12)">${T('fill="#2A1E3B" stroke="#2A1E3B" stroke-width="18" stroke-linejoin="round"')}</g>
      ${T('fill="#2A1E3B" stroke="#2A1E3B" stroke-width="18" stroke-linejoin="round"')}
      <g clip-path="url(#${id})">${inside}</g>
      ${T('fill="none" stroke="#fff" stroke-width="3" opacity=".35" transform="translate(-3 -4)"')}`;
    const tl = gsap.timeline();
    if (mode === 'liquid') {
      tl.fromTo($('.lq', svg), { y: 110 }, { y: 0, duration: 1.6, ease: 'power2.out' }, .2);
      gsap.to($('.lw', svg), { x: -100, duration: 1.8, repeat: -1, ease: 'none' });
      gsap.to($('.lw2', svg), { x: -130, duration: 2.6, repeat: -1, ease: 'none' });
      $$('.lb', svg).forEach((c, i) => gsap.fromTo(c, { y: 0, opacity: 0 }, { y: -R(80, 140), duration: R(1.6, 2.6), repeat: -1, delay: i * .2, keyframes: { opacity: [0, .9, 0] } }));
    } else {
      gsap.to($('.st', svg), { x: 120, duration: 2.2, repeat: -1, ease: 'none' });
      tl.from($$('.spr', svg), { scale: 0, transformOrigin: '50% 50%', duration: .5, stagger: .02, ease: 'back.out(3)' }, .3);
    }
    tl.from(svg, { scale: .3, rotation: -6, opacity: 0, duration: .8, ease: 'elastic.out(1,.5)', transformOrigin: '50% 60%' }, 0);
    return tl;
  }

  /* ===================================================== 0 · TITLE */
  const S0 = $('[data-slide="title"]');
  const s0 = { orbitItems: [], rigs: [] };
  (() => {
    const orbit = $('.orbit', S0), cast = $('.cast', S0);
    ['water', ...ALL].forEach((n, i) => { const g = placeItem(orbit, n, 0, 0, 1); s0.orbitItems.push({ g, a: i / 9 * Math.PI * 2, n }); });
    s0.rigs = [placeChar(cast, 'chef', 120, 450, .95), placeChar(cast, 'panda', 1400, 470, .92)];
    // title chars
    const or = $('.t-or', S0);
    or.style.cssText = 'display:inline-grid;place-items:center;width:110px;height:110px;border-radius:50%;background:#2A1E3B;color:#fff;font-size:52px;vertical-align:middle;margin:0 18px;transform:translateY(-14px);box-shadow:0 8px 0 rgba(42,30,59,.25)';
    splitChars($('.t-w1', S0)); splitChars($('.t-w2', S0));
    $$('.char', S0).forEach(c => c.addEventListener('pointerdown', () => { Sfx.boing(); gsap.fromTo(c, { y: 0 }, { y: -50, rotation: R(-20, 20), duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }); }));
    $('.t-w1', S0).addEventListener('click', () => Voice.play('hungry'));
    $('.t-w2', S0).addEventListener('click', () => Voice.play('thirsty'));
  })();
  let orbitT = 0;
  const orbitTick = () => {
    orbitT += gsap.ticker.deltaRatio() * .0016;
    s0.orbitItems.forEach(o => {
      const a = o.a + orbitT, cx = 960, cy = 540, rx = 840, ry = 330;
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry - 60;
      const depth = (Math.sin(a) + 1) / 2, s = .45 + depth * .38;
      o.g.setAttribute('transform', `translate(${x - 100 * s} ${y - 110 * s}) scale(${s}) rotate(${Math.cos(a * 2) * 8} 100 110)`);
      o.g.style.opacity = .55 + depth * .45;
    });
  };
  gsap.to('#bg .sunburst', { rotation: 360, duration: 90, repeat: -1, ease: 'none' });

  const S = [];
  S.push({
    id: 'title', transition: { kind: 'iris' },
    enter(el) {
      gsap.ticker.add(orbitTick);
      const chars = $$('.char', el);
      const tl = gsap.timeline();
      tl.from($('.t-eyebrow', el), { y: -200, opacity: 0, duration: .8, ease: 'bounce.out' }, .1)
        .fromTo(chars, { y: -420, rotation: () => R(-60, 60), opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1,.55)', stagger: .05 }, .25)
        .fromTo($('.t-or', el), { scale: 0, rotation: -180 }, { scale: 1, rotation: 0, duration: .7, ease: 'back.out(2.5)' }, .9)
        .fromTo($('.t-start', el), { scale: 0, xPercent: 0 }, { scale: 1, duration: .7, ease: 'elastic.out(1,.5)' }, 1.3)
        .fromTo(s0.orbitItems.map(o => o.g.firstElementChild), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .6, stagger: .06, ease: 'back.out(2)' }, .4);
      s0.rigs.forEach((r, i) => {
        r.idle(); r.mood('happy'); r.pose('rest', 0);
        tl.fromTo(r.wrap, { y: 700 }, { y: 0, duration: .9, ease: 'back.out(1.3)' }, .5 + i * .15)
          .add(r.wave(3, i ? 'l' : 'r'), 1.4 + i * .2).add(r.pose('rest', .5), 2.6 + i * .2);
      });
      tl.call(() => s0.rigs[0].turn(.6)).call(() => s0.rigs[1].turn(-.6));
      this.pulse = gsap.to($('.t-start', el), { scale: 1.06, duration: .7, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2.2 });
      this.wob = gsap.to(chars, { y: -10, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: { each: .08, repeat: -1, yoyo: true }, delay: 2.4 });
    },
    leave() { gsap.ticker.remove(orbitTick); this.pulse && this.pulse.kill(); this.wob && this.wob.kill(); s0.rigs.forEach(r => r.stopIdle()); }
  });
  $('.t-start', S0).onclick = () => { Sfx.unlock(); Voice.preload(); Sfx.pop(); deck.next(); };

  /* ===================================================== 1 · FEELINGS */
  const S1 = $('[data-slide="feel"]');
  const s1 = {};
  (() => {
    const hs = $('.f-hungry .scene', S1), ts = $('.f-thirsty .scene', S1);
    // hungry panel: polka pattern, thought bubble with cake, plate
    hs.innerHTML = `<g opacity=".25">${[...Array(48)].map((_, i) => `<circle cx="${(i % 8) * 110 + 40 + (Math.floor(i / 8) % 2) * 55}" cy="${Math.floor(i / 8) * 110 + 40}" r="10" fill="#fff"/>`).join('')}</g>
      <g class="think" transform="translate(470 40)"><circle cx="40" cy="250" r="12" fill="#fff" stroke="#2A1E3B" stroke-width="5"/><circle cx="70" cy="214" r="18" fill="#fff" stroke="#2A1E3B" stroke-width="5"/>
      <path d="M70 70 q0 -60 70 -60 q30 -30 80 -6 q60 -10 70 50 q40 30 0 80 q-10 50 -80 40 q-40 30 -90 0 q-60 10 -60 -40 q-30 -40 10 -64z" fill="#fff" stroke="#2A1E3B" stroke-width="6"/></g>`;
    placeItem($('.think', hs), 'cake', 118, 6, .85);
    s1.panda = placeChar(hs, 'panda', 30, 52, .9);
    s1.plate = placeItem(hs, 'plate', 470, 300, 1.35);
    // thirsty panel: sun with rays + heat waves, thought bubble with water
    ts.innerHTML = `<g class="sun" transform="translate(690 110)"><g class="rays">${[...Array(12)].map((_, i) => `<rect x="-9" y="-122" width="18" height="40" rx="9" fill="#FFC93C" stroke="#2A1E3B" stroke-width="5" transform="rotate(${i * 30})"/>`).join('')}</g>
        <circle r="74" fill="#FFD84A" stroke="#2A1E3B" stroke-width="6"/><circle cx="-24" cy="-6" r="7" fill="#2A1E3B"/><circle cx="24" cy="-6" r="7" fill="#2A1E3B"/><path d="M-16 18 q16 14 32 0" stroke="#2A1E3B" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-40" cy="14" rx="10" ry="6" fill="#FF8A3C" opacity=".6"/><ellipse cx="40" cy="14" rx="10" ry="6" fill="#FF8A3C" opacity=".6"/></g>
      <g class="heat" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"><path d="M80 120 q20 -20 0 -40 q-20 -20 0 -40"/><path d="M150 160 q20 -20 0 -40 q-20 -20 0 -40"/><path d="M560 300 q20 -20 0 -40 q-20 -20 0 -40"/></g>
      <g class="think" transform="translate(430 150)"><circle cx="40" cy="250" r="12" fill="#fff" stroke="#2A1E3B" stroke-width="5"/><circle cx="62" cy="216" r="17" fill="#fff" stroke="#2A1E3B" stroke-width="5"/>
      <path d="M70 90 q0 -50 60 -50 q30 -26 70 -4 q50 -6 58 44 q34 26 0 68 q-8 42 -68 34 q-34 26 -76 0 q-52 8 -52 -34 q-26 -34 8 -58z" fill="#fff" stroke="#2A1E3B" stroke-width="6"/></g>`;
    placeItem($('.think', ts), 'water', 114, 40, .72);
    s1.chef = placeChar(ts, 'chef', 40, 40, .9);
    s1.glass = placeItem(ts, 'empty-glass', 520, 330, 1.05);
    $$('.spk', S1).forEach(s => s.innerHTML = SPK);
    splitChars($('.f-hungry .word .stk', S1)); splitChars($('.f-thirsty .word .stk', S1));
    $('.f-hungry', S1).onclick = () => feelTap('hungry');
    $('.f-thirsty', S1).onclick = () => feelTap('thirsty');
  })();
  function feelTap(w) {
    const panel = $('.f-' + w, S1);
    gsap.fromTo(panel, { scale: .97 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.4)' });
    gsap.fromTo($$('.word .char', panel), { y: 0 }, { y: -30, duration: .2, yoyo: true, repeat: 1, stagger: .04, ease: 'power2.out' });
    Voice.play(w);
    if (w === 'hungry') {
      Sfx.rumble(); s1.panda.rumble(); s1.panda.mood('hungry');
      pow(S1, 'Grrr!', 520, 560, '#FF6B2C', -10);
      Art2D.react(s1.plate);
    } else {
      Sfx.slurp(); s1.chef.mood('thirsty'); s1.chef.shake(2);
      gsap.fromTo($('.sun', panel), { scale: 1 }, { scale: 1.25, duration: .2, yoyo: true, repeat: 3, svgOrigin: '690 110' });
      pow(S1, 'Phew!', 1380, 560, '#3BA9FF', 8);
      Art2D.react(s1.glass);
    }
  }
  S.push({
    id: 'feel', transition: { kind: 'bubbles', badge: Art2D.svg('plate') },
    enter(el) {
      const [hp, tp] = [$('.f-hungry', el), $('.f-thirsty', el)];
      const tl = gsap.timeline();
      tl.from($('.h-slide', el), { y: -160, opacity: 0, duration: .7, ease: 'back.out(2)' })
        .fromTo(hp, { x: -1000, rotation: -14 }, { x: 0, rotation: -1.5, duration: 1, ease: 'elastic.out(1,.7)' }, .1)
        .fromTo(tp, { x: 1000, rotation: 14 }, { x: 0, rotation: 1.5, duration: 1, ease: 'elastic.out(1,.7)' }, .2)
        .from($$('.word .char', el), { scale: 0, y: 60, duration: .6, stagger: .04, ease: 'back.out(3)' }, .7)
        .from($$('.think', el), { scale: 0, transformOrigin: '20% 100%', duration: .7, ease: 'back.out(2)', stagger: .2 }, 1);
      [s1.panda, s1.chef].forEach(r => { r.idle(); });
      s1.panda.pose('hungry', .8); s1.panda.mood('hungry'); s1.panda.turn(.5);
      s1.chef.pose('fan', .8); s1.chef.mood('thirsty'); s1.chef.turn(.5);
      this.loops = [
        gsap.to(s1.chef.p.foreR, { rotation: -30, duration: .22, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
        gsap.to($('.f-thirsty .rays', el), { rotation: 360, svgOrigin: '0 0', duration: 14, repeat: -1, ease: 'none' }),
        gsap.to($$('.f-thirsty .heat path', el), { y: -30, opacity: 0, duration: 1.6, repeat: -1, stagger: .5, ease: 'sine.in' }),
        gsap.to($$('.think', el), { y: -10, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
        gsap.delayedCall(2.5, () => s1.panda.rumble()),
      ];
      [s1.plate, s1.glass, ...$$('.think .k-item', el)].forEach(g => Art2D.idle(g));
      this.hint = gsap.to([hp, tp], { scale: 1.015, duration: .9, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: .45 });
    },
    leave(el) { (this.loops || []).forEach(t => t.kill()); this.hint && this.hint.kill(); [s1.panda, s1.chef].forEach(r => r.stopIdle()); }
  });

  /* ===================================================== 2/3 · DRINKS & FOOD cards */
  const WELL = { 'orange-juice': '#FFE2C2', tea: '#FFE0EA', lemonade: '#FFF4B8', cola: '#F3E1D6', chocolate: '#FFE0E4', cake: '#FFE6F1', salad: '#DDF7EC', cheese: '#FFF1C2' };
  function buildCards(el, items, tag, tagColor) {
    const box = $('.cards', el);
    const W = 380, gap = 54, x0 = (1920 - (items.length * W + (items.length - 1) * gap)) / 2;
    items.forEach((n, i) => {
      const c = document.createElement('div');
      c.className = 'card word-card'; c.style.left = (x0 + i * (W + gap)) + 'px'; c.style.top = '300px';
      c.style.setProperty('--well', WELL[n]); c.style.setProperty('--tagc', tagColor);
      c.innerHTML = `<div class="tag">${tag}</div><div class="well">${Art2D.svg(n)}</div><div class="label${label(n).length > 9 ? ' long' : ''}"><span>${label(n)}</span><span class="spk">${SPK}</span></div>`;
      c.dataset.item = n;
      c.onclick = () => cardTap(el, c, n);
      box.appendChild(c);
    });
    $('.tap-hint', el).innerHTML = `${HAND}<span>Tap a card · listen · say it!</span>`;
  }
  function cardTap(el, c, n) {
    $$('.word-card', el).forEach(x => x.classList.toggle('playing', x === c));
    Sfx.pop(); Voice.play(n);
    gsap.timeline().to(c, { y: -26, rotation: R(-4, 4), duration: .18, ease: 'power2.out' }).to(c, { y: 0, rotation: 0, duration: .8, ease: 'elastic.out(1,.35)' });
    Art2D.react($('.k-item', c), n);
    const r = Stage2D.rectOf($('.well', c));
    Burst.at(el, r.cx, r.cy - 40, isDrink(n) ? 'bubbles' : 'stars');
    gsap.fromTo($('.label span', c), { scale: 1 }, { scale: 1.25, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out' });
  }
  function cardsEnter(el, word, mode) {
    const cards = $$('.word-card', el);
    fancyTitle($('.liquid-title', el), word, mode);
    gsap.fromTo(cards, { y: 760, rotation: () => R(-28, 28), scaleX: .2 }, { y: 0, rotation: () => R(-2.5, 2.5), scaleX: 1, duration: 1.1, ease: 'elastic.out(1,.65)', stagger: .12, delay: .25 });
    gsap.from($$('.tag', el), { scale: 0, duration: .5, ease: 'back.out(3)', stagger: .12, delay: .9 });
    gsap.from($('.tap-hint', el), { opacity: 0, y: 40, duration: .6, delay: 1.4 });
    const hand = $('.tap-hint .hand', el);
    const loops = [gsap.to(hand, { y: -14, rotation: -10, duration: .5, yoyo: true, repeat: -1, ease: 'sine.inOut' })];
    cards.forEach((c, i) => { Art2D.idle($('.k-item', c)); loops.push(gsap.to(c, { y: -8, duration: 1.6 + i * .2, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.6 })); });
    gsap.delayedCall(.9, () => Voice.play(word.toLowerCase()));
    return loops;
  }
  const S2 = $('[data-slide="drinks"]'), S3 = $('[data-slide="food"]');
  buildCards(S2, DRINKS, 'drink', '#3BA9FF');
  buildCards(S3, FOOD, 'food', '#FF6B2C');
  S.push({ id: 'drinks', transition: { kind: 'liquid', badge: Art2D.svg('lemonade') }, enter(el) { this.loops = cardsEnter(el, 'Drinks', 'liquid'); }, leave(el) { this.loops.forEach(t => t.kill()); $$('.k-item', el).forEach(Art2D.stopIdle); } });
  S.push({ id: 'food', transition: { kind: 'stripes', badge: Art2D.svg('cake') }, enter(el) { this.loops = cardsEnter(el, 'Food', 'stripes'); }, leave(el) { this.loops.forEach(t => t.kill()); $$('.k-item', el).forEach(Art2D.stopIdle); } });

  /* ===================================================== 4 · BUILD THE TABLE */
  const S4 = $('[data-slide="table"]');
  const s4 = { placed: 0, sel: null };
  function buildTable() {
    const t = $('.tbl', S4);
    t.innerHTML = `<div class="th" data-col="drinks">Drinks <span class="spk" style="display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:rgba(42,30,59,.35)">${SPK.replace('<svg', '<svg width="26" height="26"')}</span></div><div class="th" data-col="food">Food <span class="spk" style="display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:rgba(42,30,59,.35)">${SPK.replace('<svg', '<svg width="26" height="26"')}</span></div>`;
    for (let r = 0; r < 4; r++) [DRINKS[r], FOOD[r]].forEach(n => { const c = document.createElement('div'); c.className = 'cell'; c.dataset.slot = n; c.innerHTML = '<div class="ph"></div>'; t.appendChild(c); });
    $$('.th', t).forEach(h => h.onclick = () => { if (s4.sel) return tryPlace(s4.sel, h.dataset.col); Voice.play(h.dataset.col); gsap.fromTo(h, { scale: 1 }, { scale: 1.05, yoyo: true, repeat: 1, duration: .15 }); });
    $$('.cell', t).forEach(c => c.onclick = () => { if (s4.sel) return tryPlace(s4.sel, c.dataset.slot && isDrink(c.dataset.slot) ? 'drinks' : 'food'); if (c.classList.contains('done')) { Voice.play(c.dataset.slot); Art2D.react($('.k-item', c)); } });
    const box = $('.tokens', S4); box.innerHTML = '';
    const spots = [[50, 280], [280, 330], [60, 560], [290, 610], [1440, 280], [1670, 330], [1450, 560], [1680, 610]];
    shuffle(ALL).forEach((n, i) => {
      const k = document.createElement('div'); k.className = 'token'; k.dataset.item = n;
      k.innerHTML = Art2D.svg(n) + `<span>${label(n)}</span>`;
      k.style.left = spots[i][0] + 'px'; k.style.top = spots[i][1] + 'px';
      k.dataset.hx = spots[i][0]; k.dataset.hy = spots[i][1];
      box.appendChild(k); dragify(k);
    });
    s4.placed = 0; s4.sel = null; $('.tb-reset', S4).style.display = 'none';
  }
  function colAt(x, y) {
    const r = Stage2D.rectOf($('.tbl', S4));
    if (y < r.y - 40 || y > r.y + r.h + 40 || x < r.x - 60 || x > r.x + r.w + 60) return null;
    return x < r.x + r.w / 2 ? 'drinks' : 'food';
  }
  function hot(col) { $$('.tbl .th, .tbl .cell', S4).forEach((c, i) => { const isD = c.dataset.col ? c.dataset.col === 'drinks' : isDrink(c.dataset.slot); c.classList.toggle('col-hot', !!col && (col === 'drinks') === isD); }); }
  function dragify(k) {
    let sx, sy, ox, oy, moved = false, id = null;
    k.addEventListener('pointerdown', e => {
      if (k.dataset.done) return;
      id = e.pointerId; k.setPointerCapture(id); moved = false;
      const p = Stage2D.toStage(e.clientX, e.clientY); sx = p.x; sy = p.y; ox = parseFloat(k.style.left); oy = parseFloat(k.style.top);
      gsap.killTweensOf(k); k.classList.add('drag'); gsap.to(k, { scale: 1.12, rotation: R(-6, 6), duration: .2 });
      Sfx.pop();
    });
    k.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const p = Stage2D.toStage(e.clientX, e.clientY);
      if (Math.hypot(p.x - sx, p.y - sy) > 8) moved = true;
      if (!moved) return;
      k.style.left = (ox + p.x - sx) + 'px'; k.style.top = (oy + p.y - sy) + 'px';
      hot(colAt(p.x, p.y));
    });
    const up = e => {
      if (e.pointerId !== id) return; id = null; k.classList.remove('drag'); hot(null);
      const p = Stage2D.toStage(e.clientX, e.clientY);
      if (!moved) { // tap = select (then tap a column)
        gsap.to(k, { scale: 1, rotation: 0, duration: .3 });
        $$('.token', S4).forEach(t => t.classList.toggle('sel', t === k && !k.classList.contains('sel')));
        s4.sel = k.classList.contains('sel') ? k : null;
        Voice.play(k.dataset.item);
        return;
      }
      const col = colAt(p.x, p.y);
      if (col) tryPlace(k, col); else back(k);
    };
    k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
  }
  function back(k) { gsap.to(k, { left: +k.dataset.hx, top: +k.dataset.hy, scale: 1, rotation: 0, duration: .8, ease: 'elastic.out(1,.5)' }); }
  function tryPlace(k, col) {
    const n = k.dataset.item; s4.sel = null; k.classList.remove('sel');
    if ((col === 'drinks') !== isDrink(n)) {
      Sfx.buzz();
      const bad = $$('.tbl .cell, .tbl .th', S4).filter(c => (c.dataset.col ? c.dataset.col === col : (isDrink(c.dataset.slot) === (col === 'drinks'))));
      bad.forEach(c => c.classList.add('col-bad')); setTimeout(() => bad.forEach(c => c.classList.remove('col-bad')), 600);
      gsap.fromTo(k, { x: -14 }, { x: 14, duration: .06, repeat: 5, yoyo: true, onComplete: () => { gsap.set(k, { x: 0 }); back(k); } });
      return;
    }
    const cell = $(`.cell[data-slot="${n}"]`, S4), r = Stage2D.rectOf(cell);
    k.dataset.done = 1; k.style.pointerEvents = 'none';
    gsap.to(k, { left: r.x + 10, top: r.y + (r.h - 230 * .5) / 2 - 58, scale: .5, rotation: 0, duration: .45, ease: 'power3.inOut', onComplete: () => {
      k.remove();
      cell.classList.add('done');
      cell.innerHTML = Art2D.svg(n) + `<span>${label(n)}</span>`;
      gsap.from(cell.children, { scale: 0, duration: .6, ease: 'back.out(2.5)', stagger: .08 });
      Art2D.idle($('.k-item', cell));
      Burst.at(S4, r.cx, r.cy, 'stars');
      Sfx.ding(); Voice.play(n);
      if (++s4.placed === 8) gsap.delayedCall(1.1, tableDone);
    } });
  }
  function tableDone() {
    Sfx.tada(); Confetti.burst(960, 560, { n: 160, speed: 24 }); Confetti.rain(1800);
    gsap.fromTo($('.tbl', S4), { scale: 1 }, { scale: 1.04, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' });
    gsap.delayedCall(.4, () => Voice.play('well-done'));
    const b = $('.tb-reset', S4); b.style.display = ''; gsap.fromTo(b, { scale: 0 }, { scale: 1, duration: .6, ease: 'back.out(2)' });
  }
  $('.tb-reset', S4).onclick = () => { Sfx.click(); buildTable(); s4enter(); };
  function s4enter() {
    gsap.from($('.tbl', S4), { y: 120, scale: .85, opacity: 0, duration: .9, ease: 'back.out(1.6)' });
    gsap.from($$('.tbl .th', S4), { y: -40, opacity: 0, duration: .5, stagger: .1, delay: .4 });
    const toks = $$('.token', S4);
    gsap.fromTo(toks, { scale: 0, rotation: () => R(-90, 90) }, { scale: 1, rotation: () => R(-6, 6), duration: .8, ease: 'back.out(2)', stagger: .07, delay: .6 });
    toks.forEach(t => Art2D.idle($('.k-item', t)));
  }
  S.push({ id: 'table', transition: { kind: 'bubbles', badge: Art2D.svg('cheese') }, enter(el) { buildTable(); s4enter(); gsap.from($('.h-slide', el), { y: -140, opacity: 0, duration: .7, ease: 'back.out(2)' }); }, leave(el) { $$('.k-item', el).forEach(Art2D.stopIdle); } });

  /* ===================================================== café set (dialogue + practice) */
  function cafeSet(g, w = 1220) {
    // a cosy sushi bar: noren curtain, paper lanterns, round window with a mountain view
    const cx = w * .49, I = '#2A1E3B', navy = '#24477A';
    const lantern = (x, len, s) => `<g class="lamp" data-x="${x}"><path d="M${x} -10 V${len}" stroke="${I}" stroke-width="5"/>
      <g transform="translate(${x} ${len + 70 * s}) scale(${s})">
        <circle r="120" fill="#FFB347" opacity=".18"/>
        <rect x="-30" y="-78" width="60" height="16" rx="5" fill="${I}"/><rect x="-30" y="62" width="60" height="16" rx="5" fill="${I}"/>
        <ellipse rx="66" ry="68" fill="#FF5A4E" stroke="${I}" stroke-width="6"/>
        <path d="M-64 -30 Q0 -22 64 -30 M-68 0 H68 M-64 30 Q0 22 64 30" stroke="#C8323A" stroke-width="4" fill="none"/>
        <path d="M-40 -60 Q-70 0 -40 60" stroke="#fff" stroke-width="8" fill="none" opacity=".35" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="22" fill="#fff" opacity=".9"/><path d="M-12 0 Q0 -10 12 0 Q0 10 -12 0Z M11 0 L19 -6 V6Z" fill="#FF5A4E"/>
        <path d="M0 78 V104" stroke="${I}" stroke-width="5"/><path d="M-8 104 h16 l-4 26 h-8z" fill="#FFC93C" stroke="${I}" stroke-width="4"/></g></g>`;
    const nP = 6, pw = (w + 40) / nP;
    const noren = [...Array(nP)].map((_, i) => {
      const x = -20 + i * pw + 6;
      return `<g class="noren-p" data-x="${x + pw / 2}"><path d="M${x} 20 H${x + pw - 12} V118 Q${x + pw / 2 - 6} 126 ${x} 118Z" fill="${navy}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>
        ${[0, 1, 2].map(k => `<path d="M${x + 14 + k * (pw - 40) / 2} 104 a${(pw - 40) / 4} 16 0 0 1 ${(pw - 40) / 2} 0" stroke="#fff" stroke-width="5" fill="none" opacity=".55"/>`).join('')}</g>`;
    }).join('');
    g.innerHTML = `
      <defs><linearGradient id="wall${w}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4E2"/><stop offset="1" stop-color="#FBE0BC"/></linearGradient>
      <linearGradient id="sky${w}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB8A3"/><stop offset=".55" stop-color="#FFE1B0"/><stop offset="1" stop-color="#C9ECFF"/></linearGradient>
      <clipPath id="win${w}"><circle cx="${cx}" cy="300" r="150"/></clipPath></defs>
      <clipPath id="setclip${w}"><rect x="-20" y="-20" width="${w + 20}" height="1120"/></clipPath><g clip-path="url(#setclip${w})">
      <rect x="-20" y="-20" width="${w + 20}" height="1120" fill="url(#wall${w})"/>
      ${[...Array(Math.ceil(w / 80))].map((_, i) => `<rect x="${i * 80 + 36}" y="0" width="8" height="860" fill="#E9C59A" opacity=".55"/>`).join('')}
      <rect x="-20" y="620" width="${w + 20}" height="240" fill="#C98A55" opacity=".28"/>
      <path d="M-20 620 H${w}" stroke="#B87443" stroke-width="8" opacity=".6"/>
      <circle cx="${cx}" cy="300" r="170" fill="#C98A55" stroke="${I}" stroke-width="8"/>
      <g clip-path="url(#win${w})"><rect x="${cx - 160}" y="140" width="320" height="320" fill="url(#sky${w})"/>
        <circle cx="${cx + 66}" cy="236" r="34" fill="#FF6B5B"/>
        <g class="clouds">${[[cx - 150, 210, .9], [cx + 20, 280, .7], [cx + 150, 190, .8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 30 q0 -34 36 -30 q12 -30 48 -18 q34 -10 40 24 q26 6 18 24z" fill="#fff"/></g>`).join('')}</g>
        <path d="M${cx - 220} 460 L${cx - 62} 320 Q${cx} 296 ${cx + 62} 320 L${cx + 220} 460Z" fill="#6E8FD8" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>
        <path d="M${cx - 62} 320 Q${cx} 296 ${cx + 62} 320 L${cx + 40} 342 L${cx + 18} 328 L${cx} 346 L${cx - 20} 328 L${cx - 40} 342Z" fill="#fff" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M${cx - 160} 420 Q${cx - 80} 400 ${cx} 424 Q${cx + 80} 448 ${cx + 160} 420 V460 H${cx - 160}Z" fill="#7FD3B4" stroke="${I}" stroke-width="5"/></g>
      <circle cx="${cx}" cy="300" r="150" fill="none" stroke="${I}" stroke-width="8"/>
      <path d="M${cx} 150 V450" stroke="#C98A55" stroke-width="8" opacity=".9"/>
      ${lantern(w * .13, 150, .95)}${lantern(w * .87, 120, .85)}
      <g class="shelf"><rect x="${w * .73}" y="400" width="${w * .22}" height="18" rx="9" fill="#C98A55" stroke="${I}" stroke-width="6"/></g>
      <rect x="-20" y="860" width="${w + 20}" height="260" fill="#E8B98A"/>
      ${[...Array(Math.ceil(w / 120) + 1)].map((_, i) => `<path d="M${i * 120} 860 L${i * 120 - 80} 1080" stroke="#D9A272" stroke-width="6"/>`).join('')}
      <rect x="-20" y="852" width="${w + 20}" height="16" fill="#9C6338" stroke="${I}" stroke-width="6"/>
      <path d="M-20 20 H${w}" stroke="#9C6338" stroke-width="16"/>
      ${noren}
      <path d="M-20 20 H${w}" stroke="${I}" stroke-width="22" opacity=".0"/><rect x="-20" y="8" width="${w + 20}" height="20" rx="10" fill="#B87443" stroke="${I}" stroke-width="6"/>
      </g><path d="M${w} -20 V1100" stroke="${I}" stroke-width="8"/>`;
    const shelf = $('.shelf', g);
    placeItem(shelf, 'yogurt', w * .735, 275, .62); placeItem(shelf, 'cheese', w * .815, 292, .56); placeItem(shelf, 'tea', w * .875, 286, .55);
    return g;
  }
  function setLoops(g) {
    return [
      gsap.to($('.clouds', g), { x: -160, duration: 18, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
      ...$$('.lamp', g).map((l, i) => gsap.fromTo(l, { rotation: -3 }, { rotation: 3, svgOrigin: `${l.dataset.x} 0`, duration: 2.4 + i * .4, yoyo: true, repeat: -1, ease: 'sine.inOut' })),
      ...$$('.noren-p', g).map((n, i) => gsap.fromTo(n, { skewX: -1.5 }, { skewX: 1.5, svgOrigin: `${n.dataset.x} 20`, duration: 1.8 + (i % 3) * .3, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .15 }))
    ];
  }

  /* ===================================================== 5 · DIALOGUE */
  const S5 = $('[data-slide="dialogue"]');
  const s5 = {};
  (() => {
    const sc = $('.scene', S5);
    cafeSet($('.set', S5), 1210);
    const set = $('.set', S5);
    // little round table with a jug and the glass of water
    set.insertAdjacentHTML('beforeend', `<g class="tbl2"><ellipse cx="610" cy="905" rx="150" ry="20" fill="#2A1E3B" opacity=".14"/><rect x="598" y="740" width="24" height="160" fill="#C98A55" stroke="#2A1E3B" stroke-width="6"/><ellipse cx="610" cy="900" rx="80" ry="14" fill="#C98A55" stroke="#2A1E3B" stroke-width="6"/><ellipse cx="610" cy="738" rx="150" ry="28" fill="#FF8DB8" stroke="#2A1E3B" stroke-width="6"/><path d="M470 742 q140 40 280 0" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="4 18" stroke-linecap="round"/></g>`);
    s5.glassOnTable = placeItem(set, 'water', 560, 610, .58);
    s5.chef = placeChar($('.cast', S5), 'chef', 150, 445, .92);
    s5.panda = placeChar($('.cast', S5), 'panda', 790, 462, .9);
    const lines = [['a', 'chef', 'q-hungry'], ['b', 'panda', 'a-not-hungry'], ['a', 'chef', 'here-water']];
    $('.d-script', S5).innerHTML = `<div style="font:800 26px/1 var(--text);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);padding:0 0 6px 8px">Listen &amp; read</div>` +
      lines.map(([c, k, id], i) => `<div class="line ${c}" data-i="${i}"><span class="av">${Art2D.characterSVG(k).replace('viewBox="0 -30 400 640"', 'viewBox="70 40 260 260"')}</span><span>${Voice.text(id)}</span></div>`).join('');
    $$('.d-script .line', S5).forEach((l, i) => l.onclick = () => dialogueLine(i, true));
    $('.d-play', S5).onclick = () => playDialogue();
  })();
  const bL5 = () => $('.bubbles', S5);
  async function dialogueLine(i, single) {
    if (s5.busy && single) return;
    const L = $$('.d-script .line', S5); L.forEach((l, j) => l.classList.toggle('on', j === i));
    const { chef, panda } = s5;
    if (i === 0) {
      chef.turn(.7); panda.turn(-.5); panda.mood('happy'); chef.mood('happy');
      chef.pose('reachR', .5);
      await say(bL5(), chef, 'q-hungry', 1, { maxX: 1200 });
      chef.pose('rest');
    } else if (i === 1) {
      panda.turn(-.7); panda.mood('thirsty'); panda.pose('fan', .5);
      const fan = gsap.to(panda.p.foreR, { rotation: -30, duration: .2, yoyo: true, repeat: 9, ease: 'sine.inOut' });
      panda.shake(2);
      await say(bL5(), panda, 'a-not-hungry', -1, { maxX: 1200, hl: ['thirsty'] });
      fan.kill(); panda.pose('rest');
    } else {
      // Chef picks up the glass from the table, offers it, passes it to Pom
      chef.turn(.7);
      if (!chef.held_r && !panda.held_l) {
        gsap.to(s5.glassOnTable, { opacity: 0, duration: .15 });
        hold(chef, 'r', 'water'); Sfx.pop();
      }
      chef.pose('give', .5);
      await say(bL5(), chef, 'here-water', 1, { maxX: 1200, hl: ['water'] });
      if (chef.held_r) {
        panda.pose('reach', .4); await sleep(.2);
        await pass(chef, 'r', panda, 'l', $('.scene', S5), $('.props', S5));
        chef.pose('rest'); panda.pose('rest', .4);
        await sleep(.35);
      }
      await drinkUp(panda, 'l', bL5());
      chef.mood('delight'); chef.hop(); Sfx.sparkle();
      await sleep(.8); chef.mood('happy');
    }
    if (single) L.forEach(l => l.classList.remove('on'));
  }
  async function drinkUp(rig, side, layer) {
    const h = rig['held_' + side]; if (!h) return;
    rig.mood('happy'); rig.turn(0);
    rig.pose(side === 'l' ? 'drinkUp' : 'drinkUpR', .6);
    gsap.to(h, { tilt: side === 'l' ? 28 : -28, duration: .6 });
    await sleep(.55);
    const item = $('.k-item', h.g);
    Sfx.slurp(); Art2D.sip(item, 0, 1.4);
    rig.noBlink = true; gsap.to([rig.p.eyeL, rig.p.eyeR], { scaleY: .1, duration: .15 });
    for (let i = 0; i < 3; i++) { Sfx.gulp(); await rig.gulp(1); }
    gsap.to([rig.p.eyeL, rig.p.eyeR], { scaleY: 1, duration: .15 }); rig.noBlink = false;
    gsap.to(h, { tilt: 0, duration: .4 });
    rig.pose('rest', .5);
    await sleep(.4);
    drop(rig, side);
    rig.mood('delight'); Sfx.sparkle(); rig.hop(36);
    const r = Stage2D.rectOf(rig.p.head);
    Burst.at(layer, r.cx, r.cy - 40, 'hearts');
    pow(layer, 'Ahh!', r.cx + 120, r.y + 20, '#3BA9FF', 8);
    await sleep(1.2); rig.mood('happy');
  }
  async function playDialogue() {
    if (s5.busy) return; s5.busy = true;
    const btn = $('.d-play', S5); btn.style.opacity = .5;
    resetDialogue();
    await sleep(.3);
    for (let i = 0; i < 3; i++) { if (!s5.active) break; await dialogueLine(i); await sleep(.45); }
    $$('.d-script .line', S5).forEach(l => l.classList.remove('on'));
    clearBubbles(bL5());
    btn.style.opacity = 1; s5.busy = false;
  }
  function resetDialogue() {
    drop(s5.chef, 'r'); drop(s5.panda, 'l');
    gsap.to(s5.glassOnTable, { opacity: 1, duration: .3 });
    Art2D.sip($('.k-item', s5.glassOnTable), 1, 0);
    [s5.chef, s5.panda].forEach(r => { r.mood('happy'); r.pose('rest', .3); });
  }
  S.push({
    id: 'dialogue', transition: { kind: 'iris', color: '#B05CFF', ring: '#FFC93C' },
    enter(el) {
      s5.active = true;
      this.loops = setLoops($('.set', el));
      [s5.chef, s5.panda].forEach((r, i) => { r.idle(); gsap.fromTo(r.wrap, { x: i ? 500 : -500 }, { x: 0, duration: 1, ease: 'back.out(1.2)', delay: .2 + i * .15 }); });
      s5.chef.turn(.6); s5.panda.turn(-.6);
      Art2D.idle(s5.glassOnTable);
      gsap.from($('.d-script', el), { x: 700, rotation: 8, duration: 1, ease: 'elastic.out(1,.7)', delay: .3 });
      gsap.from($$('.d-script .line', el), { x: 200, opacity: 0, duration: .6, stagger: .12, ease: 'back.out(2)', delay: .7 });
      gsap.from($('.d-ctrl', el), { y: 120, opacity: 0, duration: .6, ease: 'back.out(2)', delay: 1.1 });
      resetDialogue();
      gsap.delayedCall(1.6, () => { if (s5.active) playDialogue(); });
    },
    leave(el) { s5.active = false; Voice.stop(); this.loops.forEach(t => t.kill()); [s5.chef, s5.panda].forEach(r => r.stopIdle()); clearBubbles(bL5()); Art2D.stopIdle(s5.glassOnTable); }
  });

  /* ===================================================== 6 · PRACTICE (slot machine) */
  const S6 = $('[data-slide="practice"]');
  const s6 = { combo: null };
  (() => {
    cafeSet($('.set', S6), 980);
    s6.chef = placeChar($('.cast', S6), 'chef', 60, 450, .92);
    s6.panda = placeChar($('.cast', S6), 'panda', 560, 466, .9);
    const slot = $('.slot', S6);
    slot.innerHTML = `<div class="reel r1"><div class="strip"></div></div><div class="reel r2"><div class="strip"></div></div>`;
    $('.p-spin', S6).onclick = () => spin();
    $('.p-listen', S6).onclick = () => listenBuilt();
  })();
  const FEEL_CELL = f => `<div class="cellr">${Art2D.svg(f === 'hungry' ? 'plate' : 'empty-glass')}<span class="big" style="color:${f === 'hungry' ? 'var(--orange)' : 'var(--sky)'}">${f}</span></div>`;
  const ITEM_CELL = n => `<div class="cellr">${Art2D.svg(n)}<span>${label(n)}</span></div>`;
  function scriptFor(c) {
    // c = {feel:'hungry'|'thirsty', ask:'hungry'|'thirsty', item}
    const q = 'q-' + c.ask, a = c.ask === c.feel ? 'a-yes' : (c.feel === 'thirsty' ? 'a-not-hungry' : 'a-not-thirsty');
    return [['a', 'chef', q], ['b', 'panda', a], ['a', 'chef', 'here-' + c.item]];
  }
  function renderScript(c, animate = true) {
    const box = $('.p-script', S6);
    const L = scriptFor(c);
    box.innerHTML = L.map(([cl, k, id], i) => {
      let t = Voice.text(id).replace(/(hungry|thirsty)/, m => `<span class="item">${m}</span>`);
      if (i === 2) t = t.replace(label(c.item), `<span class="item">${label(c.item)}</span>`);
      return (i ? '' : `<div class="p-head">Example</div>`) + `<div class="line ${cl}" data-i="${i}"><span class="av">${Art2D.characterSVG(k).replace('viewBox="0 -30 400 640"', 'viewBox="70 40 260 260"')}</span><span class="dash">${cl.toUpperCase()}:</span><span>${t}</span></div>`;
    }).join('');
    $$('.line', box).forEach((l, i) => l.onclick = () => s6.mode === 'example' && playLine(i));
    if (animate) gsap.from($$('.line', box), { x: 120, opacity: 0, rotation: 2, duration: .55, stagger: .12, ease: 'back.out(2)' });
  }
  function buildReel(strip, cells, finalIdx) { strip.innerHTML = cells.join(''); return -finalIdx * 230; }
  async function spin() {
    if (s6.busy) return; s6.busy = true; Sfx.unlock();
    s6.mode = 'example'; setListen(true);
    clearBubbles($('.bubbles', S6));
    drop(s6.chef, 'r'); drop(s6.panda, 'l');
    [s6.chef, s6.panda].forEach((r, i) => { r.pose('rest', .3); r.mood('surprised'); r.turn(.9); r.look && r.look(1, -.3); gsap.delayedCall(.3 + i * .2, () => r.hop(30)); });
    const feel = Math.random() < .5 ? 'hungry' : 'thirsty';
    const pool = feel === 'thirsty' ? DRINKS : FOOD;
    let item = pick(pool); if (s6.combo && s6.combo.item === item) item = pick(pool.filter(x => x !== item));
    const ask = Math.random() < .6 ? (feel === 'hungry' ? 'thirsty' : 'hungry') : feel; // mostly the textbook "No, I'm not" pattern
    s6.combo = { feel, item, ask };
    const s1 = $('.r1 .strip', S6), s2 = $('.r2 .strip', S6);
    const f1 = []; for (let i = 0; i < 13; i++) f1.push(i % 2 ? 'hungry' : 'thirsty'); f1.push(feel);
    const f2 = []; for (let i = 0; i < 19; i++) f2.push(ALL[i % 8]); f2.push(item);
    const y1 = buildReel(s1, f1.map(FEEL_CELL), f1.length - 1), y2 = buildReel(s2, f2.map(ITEM_CELL), f2.length - 1);
    gsap.set([s1, s2], { y: 0 });
    Sfx.drum();
    let last = 0;
    const tick = () => { const y = Math.floor(gsap.getProperty(s2, 'y') / 230); if (y !== last) { last = y; Sfx.tick(); } };
    gsap.ticker.add(tick);
    gsap.fromTo($('.slot', S6), { rotation: 0 }, { rotation: 1.2, duration: .08, yoyo: true, repeat: 9 });
    await Promise.all([
      gsap.to(s1, { y: y1, duration: 1.7, ease: 'back.out(.8)' }),
      gsap.to(s2, { y: y2, duration: 2.4, ease: 'back.out(.7)' })
    ]);
    gsap.ticker.remove(tick);
    Sfx.ding();
    [$('.r1', S6), $('.r2', S6)].forEach(r => { const rc = Stage2D.rectOf(r); Burst.at(S6, rc.cx, rc.cy, 'stars', { n: 10 }); });
    const cells = [$$('.r1 .cellr', S6).pop(), $$('.r2 .cellr', S6).pop()];
    gsap.fromTo(cells, { scale: 1 }, { scale: 1.12, duration: .2, yoyo: true, repeat: 1 });
    cells.forEach(c => Art2D.idle($('.k-item', c)));
    renderScript(s6.combo);
    // character previews the feeling
    s6.panda.mood(feel); s6.panda.pose(feel === 'hungry' ? 'hungry' : 'fan', .5);
    if (feel === 'hungry') { s6.panda.rumble(); Sfx.rumble(); }
    s6.chef.mood('happy'); s6.chef.turn(.7); s6.panda.turn(-.6);
    s6.busy = false;
    gsap.delayedCall(1.1, () => s6.active && performCombo());
  }
  async function playStep(i) {
    const c = s6.combo, L = scriptFor(c), lay = $('.bubbles', S6), { chef, panda } = s6;
    $$('.p-script .line', S6).forEach((l, j) => l.classList.toggle('on', j === i));
    if (i === 0) {
      chef.turn(.7); panda.turn(-.6); panda.mood('happy');
      chef.pose('reachR', .4); await say(lay, chef, L[0][2], 1, { maxX: 980, hl: [c.ask] }); chef.pose('rest');
    } else if (i === 1) {
      panda.mood(c.feel); panda.turn(-.7);
      if (c.ask === c.feel) panda.nod(2); else panda.shake(2);
      if (c.feel === 'hungry') { panda.pose('hungry', .4); panda.rumble(); Sfx.rumble(); } else panda.pose('fan', .4);
      const fan = c.feel === 'thirsty' ? gsap.to(panda.p.foreR, { rotation: -30, duration: .2, yoyo: true, repeat: 9, ease: 'sine.inOut' }) : null;
      await say(lay, panda, L[1][2], -1, { maxX: 980, hl: [c.feel] });
      fan && fan.kill(); panda.pose('rest', .4);
    } else {
      // the chef picks the item up, offers it, hands it across, the panda eats / drinks it
      drop(chef, 'r'); drop(panda, 'l');
      chef.turn(.7); hold(chef, 'r', c.item); Sfx.pop(); chef.pose('give', .5);
      await say(lay, chef, L[2][2], 1, { maxX: 980, hl: [label(c.item).split(' ')[0], label(c.item).split(' ')[1] || '~'] });
      if (!s6.active) return;
      panda.mood('delight'); panda.pose('reach', .4); await sleep(.2);
      await pass(chef, 'r', panda, 'l', $('.scene', S6), $('.props', S6));
      chef.pose('rest'); panda.pose('rest', .4); await sleep(.3);
      if (!s6.active) return;
      clearBubbles(lay);
      if (isDrink(c.item)) await drinkUp(panda, 'l', lay); else await eatUp(panda, 'l', lay);
      chef.mood('delight'); chef.hop(); Sfx.sparkle(); await sleep(.8); chef.mood('happy');
    }
  }
  async function performCombo() {
    if (s6.busy || !s6.combo) return; s6.busy = true; Sfx.unlock();
    clearBubbles($('.bubbles', S6));
    drop(s6.chef, 'r'); drop(s6.panda, 'l'); s6.panda.mood('happy'); s6.panda.pose('rest', .3);
    for (let i = 0; i < 3 && s6.active; i++) { await playStep(i); await sleep(.3); }
    $$('.p-script .line', S6).forEach(l => l.classList.remove('on'));
    s6.busy = false;
    if (s6.mode === 'example' && s6.active) { await sleep(.6); s6.active && startBuilder(); }
  }

  /* ---- builder: the pupil chooses every line; it can be voiced only when all three are chosen ---- */
  const ANS = ['a-yes', 'a-not-thirsty', 'a-not-hungry']; // Yes, I am. / No, I'm not. I'm hungry. / No, I'm not. I'm thirsty.
  const ITEMS6 = ['water', ...DRINKS, ...FOOD];
  const feelOf = b => b.ans === 'a-yes' ? b.ask : b.ans === 'a-not-hungry' ? 'thirsty' : 'hungry';
  const AV = k => `<span class="av">${Art2D.characterSVG(k).replace('viewBox="0 -30 400 640"', 'viewBox="70 40 260 260"')}</span>`;
  const hlw = t => t.replace(/(hungry|thirsty)/, m => `<span class="item">${m}</span>`);
  function setListen(on) {
    const b = $('.p-listen', S6); b.classList.toggle('off', !on);
    s6.pulse && s6.pulse.kill(); s6.pulse = null; gsap.set(b, { scale: 1 });
    if (on && s6.mode === 'build') s6.pulse = gsap.to(b, { scale: 1.08, duration: .5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }
  function rollReel(n, cells, dur = .9) {
    const strip = $(`.r${n} .strip`, S6), y = buildReel(strip, cells, cells.length - 1);
    gsap.set(strip, { y: 0 }); Sfx.tick();
    return gsap.to(strip, { y, duration: dur, ease: 'back.out(1.2)', onComplete: () => { const c = $$(`.r${n} .cellr`, S6).pop(); c && Art2D.idle($('.k-item', c)); } });
  }
  const QCELL = '<div class="cellr"><span class="face" style="color:#C9BFD6">?</span></div>';
  function startBuilder() {
    s6.mode = 'build'; s6.b = { ask: null, ans: null, item: null };
    clearBubbles($('.bubbles', S6));
    drop(s6.chef, 'r'); drop(s6.panda, 'l');
    [s6.chef, s6.panda].forEach(r => { r.mood('happy'); r.pose('rest', .4); });
    s6.chef.turn(.6); s6.panda.turn(-.6);
    $('.r1 .strip', S6).innerHTML = QCELL; $('.r2 .strip', S6).innerHTML = QCELL; gsap.set($$('.reel .strip', S6), { y: 0 });
    setListen(false);
    renderBuilder(true);
  }
  function renderBuilder(animate) {
    const box = $('.p-script', S6), b = s6.b;
    const act = b.ask == null ? 0 : b.ans == null ? 1 : b.item == null ? 2 : -1;
    const blank = '<span class="blank">_ _ _ _ _</span>';
    const row = (i, cl, k, body) => `<div class="line bline ${cl}${act === i ? ' act' : ''}${act > i || act < 0 ? ' done' : ''}" data-i="${i}">${AV(k)}<span class="dash">${cl.toUpperCase()}:</span>${body}</div>`;
    const r0 = b.ask ? `<span>${hlw(Voice.text('q-' + b.ask))}</span>`
      : `<span class="opts">${['hungry', 'thirsty'].map(w => `<button class="chip" data-v="${w}">${hlw(Voice.text('q-' + w))}</button>`).join('')}</span>`;
    const r1 = b.ans ? `<span>${hlw(Voice.text(b.ans))}</span>`
      : act === 1 ? `<span class="opts">${ANS.map(id => `<button class="chip" data-v="${id}">${Voice.text(id)}</button>`).join('')}</span>` : blank;
    const r2 = b.item ? `<span>Here is some <span class="item">${label(b.item)}</span>.</span>`
      : act === 2 ? `<span>Here is some ${blank}</span><span class="opts full">${ITEMS6.map(n => `<button class="chip ic" data-v="${n}" aria-label="${label(n)}">${Art2D.svg(n)}</button>`).join('')}</span>` : blank;
    const head = act < 0 ? 'Your dialogue <b>· ready! Press Listen</b>' : 'Your dialogue <b>· tap to choose</b>';
    box.innerHTML = `<div class="p-head">${head}</div>` + row(0, 'a', 'chef', r0) + row(1, 'b', 'panda', r1) + row(2, 'a', 'chef', r2);
    $$('.chip', box).forEach(c => c.onclick = e => { e.stopPropagation(); choose(act, c.dataset.v, c); });
    $$('.bline.done', box).forEach(l => l.onclick = () => { if (s6.busy) return; const i = +l.dataset.i; if (i <= 0) b.ask = null; if (i <= 1) b.ans = null; b.item = null; resetFrom(i); });
    if (animate) gsap.from($$('.line', box), { x: 120, opacity: 0, duration: .5, stagger: .1, ease: 'back.out(2)' });
    const a = $('.bline.act', box); if (a) gsap.from($$('.chip', a), { scale: 0, duration: .4, stagger: .04, ease: 'back.out(2.5)' });
  }
  function resetFrom(i) {
    Sfx.swoosh && Sfx.swoosh(); setListen(false);
    if (i <= 1) { $('.r1 .strip', S6).innerHTML = QCELL; gsap.set($('.r1 .strip', S6), { y: 0 }); s6.panda.mood('happy'); s6.panda.pose('rest', .3); }
    $('.r2 .strip', S6).innerHTML = QCELL; gsap.set($('.r2 .strip', S6), { y: 0 });
    drop(s6.chef, 'r'); drop(s6.panda, 'l'); clearBubbles($('.bubbles', S6));
    renderBuilder(false);
  }
  function nope(chip) {
    Sfx.buzz(); s6.panda.shake(2); s6.panda.mood('surprised');
    gsap.fromTo(chip, { x: -10 }, { x: 0, duration: .5, ease: 'elastic.out(1,.25)' });
    chip.style.background = '#FFD1D1'; gsap.delayedCall(.6, () => { chip.style.background = ''; s6.b.ans && s6.panda.mood(feelOf(s6.b)); });
  }
  function choose(i, v, chip) {
    if (s6.busy) return; Sfx.unlock();
    const b = s6.b, { chef, panda } = s6;
    if (i === 0) {
      b.ask = v; Sfx.pop(); chef.pose('reachR', .3); gsap.delayedCall(.8, () => chef.pose('rest', .4)); panda.look(-1, 0);
    } else if (i === 1) {
      if ((v === 'a-not-hungry' && b.ask !== 'hungry') || (v === 'a-not-thirsty' && b.ask !== 'thirsty')) return nope(chip); // "No, I'm not" must name the other feeling
      b.ans = v; Sfx.pop();
      const f = feelOf(b);
      panda.mood(f); if (v === 'a-yes') panda.nod(2); else panda.shake(2);
      if (f === 'hungry') { panda.pose('hungry', .4); panda.rumble(); Sfx.rumble(); } else panda.pose('fan', .4);
      const c1 = []; for (let k = 0; k < 7; k++) c1.push(FEEL_CELL(k % 2 ? 'hungry' : 'thirsty')); c1.push(FEEL_CELL(f));
      rollReel(1, c1);
    } else if (i === 2) {
      const f = feelOf(b);
      if (isDrink(v) !== (f === 'thirsty')) return nope(chip); // a hungry panda wants food, a thirsty one a drink
      b.item = v; Sfx.ding();
      const c2 = []; for (let k = 0; k < 9; k++) c2.push(ITEM_CELL(ALL[k % 8])); c2.push(ITEM_CELL(v));
      rollReel(2, c2, 1.1);
      s6.combo = { feel: f, ask: b.ask, item: v };
      const r = Stage2D.rectOf($('.p-listen', S6)); Burst.at(S6, r.cx, r.cy, 'stars', { n: 12 }); Sfx.sparkle();
      s6.chef.hop(30); s6.chef.mood('delight'); gsap.delayedCall(.8, () => s6.chef.mood('happy'));
    }
    renderBuilder(false);
    if (i === 2) setListen(true);
  }
  function listenBuilt() {
    if (s6.busy) return;
    if (s6.mode !== 'build') return performCombo();
    const b = s6.b;
    if (!(b.ask && b.ans && b.item)) { // not finished yet: no voice, just point at the empty line
      Sfx.buzz();
      gsap.fromTo($('.p-listen', S6), { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.25)' });
      const a = $('.bline.act', S6); a && gsap.fromTo(a, { scale: 1.05 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
      return;
    }
    s6.pulse && s6.pulse.kill(); gsap.set($('.p-listen', S6), { scale: 1 });
    performCombo();
  }
  async function playLine(i) {
    if (s6.busy || !s6.combo) return; s6.busy = true; Sfx.unlock();
    clearBubbles($('.bubbles', S6));
    await playStep(i);
    $$('.p-script .line', S6).forEach(l => l.classList.remove('on'));
    s6.busy = false;
  }
  async function eatUp(rig, side, layer) {
    const h = rig['held_' + side]; if (!h) return;
    rig.mood('hungry'); rig.turn(0);
    rig.pose(side === 'l' ? 'eatUp' : 'eatUpR', .6);
    await sleep(.6);
    rig.mood('happy');
    const item = $('.k-item', h.g);
    for (let i = 0; i < 3; i++) {
      Sfx.chomp(); Art2D.bite(item, i); await rig.chomp(1);
      const r = Stage2D.rectOf(item); Burst.at(layer, r.cx, r.cy, 'crumbs', { n: 8 });
    }
    gsap.to(h, { k: 0, duration: .3, ease: 'back.in(2)' });
    rig.pose('rest', .5); await sleep(.4);
    drop(rig, side);
    rig.mood('delight'); Sfx.sparkle(); rig.hop(36);
    const r = Stage2D.rectOf(rig.p.head);
    Burst.at(layer, r.cx, r.cy - 40, 'hearts');
    pow(layer, 'Yum!', r.cx + 120, r.y + 20, '#FF6B2C', 8);
    await sleep(1.2); rig.mood('happy');
  }
  S.push({
    id: 'practice', transition: { kind: 'stripes', badge: Art2D.svg('orange-juice') },
    enter(el) {
      s6.active = true;
      this.loops = setLoops($('.set', el));
      [s6.chef, s6.panda].forEach((r, i) => { r.idle(); r.mood('happy'); r.pose('rest', 0); gsap.fromTo(r.wrap, { y: 700 }, { y: 0, duration: .9, ease: 'back.out(1.3)', delay: .2 + i * .15 }); });
      s6.chef.turn(.6); s6.panda.turn(-.6);
      gsap.from($('.h-slide', el), { y: -160, opacity: 0, duration: .7, ease: 'back.out(2)' });
      gsap.from($('.slot', el), { scale: 0, rotation: -12, duration: .9, ease: 'elastic.out(1,.6)', delay: .3 });
      gsap.from($('.p-script', el), { y: 300, opacity: 0, duration: .8, ease: 'back.out(1.6)', delay: .5 });
      if (!s6.combo) { s6.combo = { feel: 'thirsty', ask: 'hungry', item: 'lemonade' }; }
      $('.r1 .strip', el).innerHTML = FEEL_CELL(s6.combo.feel); $('.r2 .strip', el).innerHTML = ITEM_CELL(s6.combo.item);
      gsap.set($$('.reel .strip', el), { y: 0 });
      renderScript(s6.combo, false);
      gsap.delayedCall(1.2, () => s6.active && spin());
    },
    leave(el) { s6.active = false; Voice.stop(); s6.pulse && s6.pulse.kill(); this.loops.forEach(t => t.kill()); [s6.chef, s6.panda].forEach(r => { r.stopIdle(); drop(r, 'l'); drop(r, 'r'); }); clearBubbles($('.bubbles', el)); s6.busy = false; }
  });

  /* ===================================================== 7 · LISTEN & TAP */
  const S7 = $('[data-slide="quiz"]');
  const s7 = { round: 0, order: [], miss: new Set() };
  (() => {
    s7.panda = placeChar($('.cast', S7), 'panda', -30, 560, .6);
    $('.stars', S7).innerHTML = [...Array(8)].map(() => `<svg viewBox="-30 -30 60 60"><path d="M0 -26 L7.6 -10.5 24.7 -8 12.4 4 15.3 21 0 13 -15.3 21 -12.4 4 -24.7 -8 -7.6 -10.5Z" fill="#fff" stroke="#2A1E3B" stroke-width="4" stroke-linejoin="round"/><path class="fill" d="M0 -26 L7.6 -10.5 24.7 -8 12.4 4 15.3 21 0 13 -15.3 21 -12.4 4 -24.7 -8 -7.6 -10.5Z" fill="#FFC93C" stroke="#2A1E3B" stroke-width="4" stroke-linejoin="round" transform="scale(0)"/></svg>`).join('');
    $('.q-say', S7).onclick = () => { Sfx.unlock(); sayTarget(); };
  })();
  function sayTarget() {
    const n = s7.order[s7.round]; if (!n) return;
    gsap.fromTo($('.q-say', S7), { scale: 1 }, { scale: 1.12, duration: .15, yoyo: true, repeat: 1 });
    gsap.fromTo($('.q-say .ring', S7), { scale: 1, opacity: 1 }, { scale: 1.8, opacity: 0, duration: .8, ease: 'power2.out' });
    Voice.play(n);
  }
  function quizRound() {
    const box = $('.q-opts', S7); box.innerHTML = '';
    const n = s7.order[s7.round];
    if (!n) return quizDone();
    const opts = shuffle([n, ...shuffle(ALL.filter(x => x !== n)).slice(0, 3)]);
    const W = 330, gap = 54, x0 = (1920 - (4 * W + 3 * gap)) / 2;
    opts.forEach((o, i) => {
      const c = document.createElement('div'); c.className = 'card q-opt'; c.style.left = (x0 + i * (W + gap)) + 'px';
      c.innerHTML = Art2D.svg(o); c.dataset.item = o; box.appendChild(c);
      c.onclick = () => answer(c, o === n);
    });
    const cards = $$('.q-opt', box);
    gsap.fromTo(cards, { y: 600, rotation: () => R(-30, 30), scale: .4 }, { y: 0, rotation: () => R(-2, 2), scale: 1, duration: .8, ease: 'back.out(1.6)', stagger: .08 });
    cards.forEach(c => Art2D.idle($('.k-item', c)));
    s7.lock = false;
    gsap.delayedCall(.9, sayTarget);
  }
  async function answer(c, ok) {
    if (s7.lock || c.classList.contains('wrong')) return;
    const r = Stage2D.rectOf(c);
    if (ok) {
      s7.lock = true; c.classList.add('right'); Sfx.ding();
      Burst.at(S7, r.cx, r.cy, 'stars'); Confetti.burst(r.cx, r.cy, { n: 50, speed: 16 });
      gsap.timeline().to(c, { scale: 1.12, rotation: 0, duration: .25, ease: 'back.out(3)' }).to(c, { scale: 1, duration: .4 });
      const star = $$('.stars .fill', S7)[s7.round];
      gsap.to(star, { scale: 1, duration: .6, ease: 'elastic.out(1,.4)', svgOrigin: '0 0' });
      s7.panda.mood('delight'); s7.panda.hop(40); s7.panda.pose('cheer', .4);
      Voice.play(c.dataset.item);
      await sleep(1.6);
      s7.panda.mood('happy'); s7.panda.pose('rest', .4);
      gsap.to($$('.q-opt', S7), { y: -900, rotation: () => R(-20, 20), duration: .5, ease: 'back.in(1.5)', stagger: .05 });
      await sleep(.6);
      s7.round++; quizRound();
    } else {
      c.classList.add('wrong'); Sfx.buzz(); s7.miss.add(s7.round);
      gsap.fromTo(c, { x: -16 }, { x: 16, duration: .06, repeat: 5, yoyo: true, onComplete: () => gsap.set(c, { x: 0 }) });
      s7.panda.mood('sad'); s7.panda.shake(2);
      gsap.delayedCall(.7, () => { s7.panda.mood('happy'); sayTarget(); });
    }
  }
  function quizDone() {
    Sfx.tada(); Confetti.rain(2500); Confetti.burst(960, 600, { n: 140, speed: 24 });
    s7.panda.cheer(); Voice.play('well-done');
    const box = $('.q-opts', S7);
    const first = 8 - s7.miss.size;
    box.innerHTML = `<div class="q-end" style="position:absolute;left:0;right:0;top:470px;text-align:center;font:700 120px/1 var(--display)"><span class="stk" style="--c:var(--sun)">${first} / 8</span><div style="font:800 34px/1.4 var(--text);color:var(--ink-2)">${first === 8 ? 'Perfect listening!' : 'right first time'}</div></div><button class="btn q-again" style="position:absolute;left:50%;top:700px;transform:translateX(-50%)"><span class="ico"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor"/></svg></span>Again</button>`;
    pow(S7, 'Super!', 960, 500, '#FF8DB8', -6);
    gsap.from($('.q-again', box), { scale: 0, duration: .6, ease: 'back.out(2)', delay: .6 });
    gsap.from($('.q-end', box), { scale: 0, rotation: -10, duration: .9, ease: 'elastic.out(1,.5)', delay: .3 });
    $('.q-again', box).onclick = () => { Sfx.click(); quizStart(); };
  }
  function quizStart() {
    s7.round = 0; s7.order = shuffle(ALL); s7.miss = new Set();
    gsap.set($$('.stars .fill', S7), { scale: 0, svgOrigin: '0 0' });
    quizRound();
  }
  S.push({
    id: 'quiz', transition: { kind: 'bubbles', badge: Art2D.svg('cola') },
    enter(el) {
      s7.panda.idle(); s7.panda.turn(.5); s7.panda.mood('happy'); s7.panda.pose('rest', 0);
      gsap.from($('.h-slide', el), { y: -160, opacity: 0, duration: .7, ease: 'back.out(2)' });
      gsap.from($('.stars', el).children, { scale: 0, rotation: -180, duration: .5, stagger: .05, ease: 'back.out(2)', delay: .3 });
      gsap.from($('.q-say', el), { scale: 0, duration: .8, ease: 'elastic.out(1,.5)', delay: .4 });
      gsap.fromTo(s7.panda.wrap, { x: -400 }, { x: 0, duration: .9, ease: 'back.out(1.4)', delay: .5 });
      this.pulse = gsap.to($('.q-say .ring', el), { scale: 1.5, opacity: 0, duration: 1.4, repeat: -1, ease: 'power2.out' });
      quizStart();
    },
    leave(el) { this.pulse && this.pulse.kill(); s7.panda.stopIdle(); $$('.k-item', el).forEach(Art2D.stopIdle); }
  });

  /* ===================================================== 8 · FINALE */
  const S8 = $('[data-slide="finale"]');
  const s8 = {};
  (() => {
    s8.chef = placeChar($('.cast', S8), 'chef', 120, 450, .95);
    s8.panda = placeChar($('.cast', S8), 'panda', 1400, 470, .92);
    splitChars($('.f-title .stk', S8));
    $('.f-again', S8).onclick = () => { Sfx.click(); deck.go(0, { kind: 'iris' }); };
    $('.f-practice', S8).onclick = () => { Sfx.click(); deck.go(S.findIndex(s => s.id === 'practice')); };
  })();
  function rainItems() {
    const g = $('.rain', S8);
    const it = placeItem(g, pick(['water', ...ALL]), 0, 0, R(.45, .8));
    const inner = it; const x = R(300, 1620);
    gsap.set(inner, { x, y: -200 });
    gsap.to(inner, { duration: 3.2, physics2D: { velocity: R(200, 520), angle: R(60, 120), gravity: 700 }, rotation: R(-200, 200), onComplete: () => it.remove() });
  }
  S.push({
    id: 'finale', transition: { kind: 'liquid', colors: ['#FFE08A', '#FFC93C'], badge: Art2D.svg('cake') },
    enter(el) {
      const chars = $$('.f-title .char', el);
      gsap.fromTo(chars, { y: -400, scale: 2, rotation: () => R(-90, 90), opacity: 0 }, { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 1.2, ease: 'elastic.out(1,.5)', stagger: .06, delay: .2 });
      this.wob = gsap.to(chars, { y: -18, rotation: () => R(-6, 6), duration: .5, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: { each: .07, yoyo: true, repeat: -1 }, delay: 1.8 });
      gsap.from($$('.layer .btn', el), { scale: 0, duration: .7, ease: 'back.out(2)', stagger: .15, delay: 1.2 });
      [s8.chef, s8.panda].forEach((r, i) => { r.idle(); r.pose('rest', 0); gsap.fromTo(r.wrap, { y: 700 }, { y: 0, duration: .9, ease: 'back.out(1.3)', delay: .3 + i * .15 }); });
      s8.chef.turn(.5); s8.panda.turn(-.5);
      this.party = gsap.timeline({ repeat: -1, delay: 1.2 })
        .add(s8.chef.cheer(), 0).add(s8.panda.cheer(), .3)
        .add(s8.chef.pose('rest', .5), 1.4).add(s8.panda.pose('rest', .5), 1.6)
        .call(() => { s8.chef.mood('happy'); s8.panda.mood('happy'); }, null, 1.6)
        .add(s8.chef.wave(3), 2.2).add(s8.panda.wave(3, 'l'), 2.4).add(s8.chef.pose('rest', .4), 3.4).add(s8.panda.pose('rest', .4), 3.6).to({}, { duration: .6 });
      this.rain = setInterval(rainItems, 380);
      gsap.delayedCall(.6, () => { Sfx.tada(); Confetti.rain(3000); Confetti.burst(960, 300, { n: 160, speed: 26 }); });
      gsap.delayedCall(1, () => Voice.play('well-done'));
      gsap.delayedCall(2.6, () => Voice.play('thanks'));
    },
    leave() { this.wob && this.wob.kill(); this.party && this.party.kill(); clearInterval(this.rain); $('.rain', S8).innerHTML = ''; [s8.chef, s8.panda].forEach(r => r.stopIdle()); }
  });

  /* ===================================================== deck */
  const N = S.length;
  $('.progress .dots').innerHTML = S.map(() => '<i></i>').join('');
  const deck = new Deck({
    stage, slides: S, onChange(i, s) {
      theme(s.id);
      gsap.to(crect, { attr: { width: (i + 1) / N * 420 }, duration: 1, ease: 'power3.inOut' });
      $('.h-prev').disabled = i === 0; $('.h-next').disabled = i === N - 1;
      $$('.progress .dots i').forEach((d, j) => gsap.to(d, { opacity: j <= i ? .7 : .25, scale: j === i ? 1.6 : 1, backgroundColor: j <= i ? '#fff' : '#2A1E3B', duration: .4 }));
    }
  });
  window.deck = deck;
  // swipe between slides (only when not dragging tokens / not on buttons)
  let sw = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.token,button,.card,.feel,.line,.char')) return; sw = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  stage.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.abs(dx) > 120 && Math.abs(dy) < 90 && performance.now() - sw.t < 600) dx < 0 ? deck.next() : deck.prev({ kind: 'iris', x: 120, y: 540 }); sw = null; });
  document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
  document.fonts && document.fonts.ready.then(() => deck.go(+(location.hash.slice(1)) || 0, { instant: true }));
  if (!document.fonts) deck.go(0, { instant: true });
})();
