/* ==========================================================================
   kit-2d · stage2d.js — presentation engine for 2D motion decks (needs GSAP)

   Stage2D.fit(stage, 1920, 1080)          letterboxed scaling of a fixed-size stage
   new Deck({ stage, slides, transitions }) slide manager, keyboard / swipe / buttons
   Voice.register(map); Voice.play(id, rig) clip playback (+ lip-sync via Rig2D)
   Sfx.pop() .ding() .buzz() .whoosh() .chomp() .gulp() .sparkle() .tada() .drum() .click() .slurp()
   Transitions.run(kind, opts, midFn)     'liquid' | 'bubbles' | 'stripes' | 'iris'
   Confetti.burst(x, y, opts) / Confetti.rain(ms)
   Burst.at(layer, x, y, kind)            little star / heart / bubble bursts (SVG)
   ========================================================================== */
(function (root) {
  'use strict';
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- scaling ---------- */
  const Stage2D = {
    W: 1920, H: 1080, scale: 1,
    fit(stage, W = 1920, H = 1080) {
      this.W = W; this.H = H; this.stage = stage;
      const go = () => {
        const vw = innerWidth, vh = innerHeight;
        const s = Math.min(vw / W, vh / H);
        this.scale = s;
        stage.style.transform = `translate(${(vw - W * s) / 2}px, ${(vh - H * s) / 2}px) scale(${s})`;
      };
      addEventListener('resize', go); go();
      if (root.visualViewport) visualViewport.addEventListener('resize', go);
      return this;
    },
    // client px -> stage px
    toStage(cx, cy) {
      const r = this.stage.getBoundingClientRect();
      return { x: (cx - r.left) / this.scale, y: (cy - r.top) / this.scale };
    },
    rectOf(el) {
      const r = el.getBoundingClientRect(), s = this.stage.getBoundingClientRect();
      return { x: (r.left - s.left) / this.scale, y: (r.top - s.top) / this.scale, w: r.width / this.scale, h: r.height / this.scale,
        cx: (r.left - s.left + r.width / 2) / this.scale, cy: (r.top - s.top + r.height / 2) / this.scale };
    }
  };

  /* ---------- sound effects (synthesised, no files) ---------- */
  let AC = null, master = null, muted = false;
  const ac = () => {
    if (!AC) { AC = new (root.AudioContext || root.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination); }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  };
  function tone({ f = 440, f2, type = 'sine', t = 0, d = .2, v = .3, a = .005, q }) {
    if (muted) return; const c = ac(), now = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now); if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + d);
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + a); g.gain.exponentialRampToValueAtTime(.0001, now + d);
    let n = o; if (q) { const bq = c.createBiquadFilter(); bq.type = 'lowpass'; bq.frequency.value = q; o.connect(bq); n = bq; }
    n.connect(g); g.connect(master); o.start(now); o.stop(now + d + .05);
  }
  function noise({ t = 0, d = .3, v = .2, f = 1200, f2, type = 'bandpass', Q = 1 }) {
    if (muted) return; const c = ac(), now = c.currentTime + t;
    const len = Math.max(1, Math.floor(c.sampleRate * d)), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const bq = c.createBiquadFilter(); bq.type = type; bq.Q.value = Q; bq.frequency.setValueAtTime(f, now); if (f2) bq.frequency.exponentialRampToValueAtTime(f2, now + d);
    const g = c.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + .02); g.gain.exponentialRampToValueAtTime(.0001, now + d);
    s.connect(bq); bq.connect(g); g.connect(master); s.start(now); s.stop(now + d + .05);
  }
  const Sfx = {
    unlock() { try { ac(); } catch (e) { } },
    get muted() { return muted; }, set muted(m) { muted = m; },
    pop() { tone({ f: 520, f2: 1250, type: 'sine', d: .12, v: .35 }); },
    click() { tone({ f: 900, f2: 600, type: 'triangle', d: .06, v: .2 }); },
    ding() { tone({ f: 1046, type: 'triangle', d: .5, v: .25 }); tone({ f: 1568, type: 'sine', t: .08, d: .6, v: .2 }); tone({ f: 2093, type: 'sine', t: .16, d: .5, v: .12 }); },
    buzz() { tone({ f: 180, f2: 120, type: 'square', d: .28, v: .12, q: 900 }); tone({ f: 190, f2: 110, type: 'sawtooth', t: .05, d: .25, v: .08, q: 700 }); },
    whoosh() { noise({ d: .45, v: .25, f: 400, f2: 3200, Q: .8 }); },
    swoosh() { noise({ d: .35, v: .22, f: 2400, f2: 500, Q: 1 }); },
    sparkle() { [1568, 2093, 2637, 3136].forEach((f, i) => tone({ f, type: 'sine', t: i * .05, d: .35, v: .1 })); },
    chomp() { noise({ d: .09, v: .5, f: 900, Q: 2 }); tone({ f: 140, f2: 80, type: 'triangle', d: .1, v: .3 }); },
    gulp() { tone({ f: 260, f2: 520, type: 'sine', d: .14, v: .35 }); tone({ f: 120, f2: 60, type: 'sine', t: .1, d: .12, v: .2 }); },
    slurp() { noise({ d: .5, v: .18, f: 600, f2: 2400, Q: 6 }); },
    rumble() { tone({ f: 70, f2: 55, type: 'sawtooth', d: .7, v: .18, q: 220 }); tone({ f: 90, f2: 60, type: 'square', t: .2, d: .5, v: .1, q: 200 }); },
    drum() { for (let i = 0; i < 10; i++) noise({ t: i * .07, d: .07, v: .18, f: 1800, Q: .7 }); },
    tick() { tone({ f: 1800, type: 'square', d: .03, v: .06, q: 3000 }); },
    tada() { [523, 659, 784, 1046].forEach((f, i) => tone({ f, type: 'triangle', t: i * .09, d: .6, v: .18 })); tone({ f: 1318, type: 'sine', t: .38, d: .9, v: .15 }); },
    bubble() { tone({ f: R(400, 700), f2: R(900, 1400), type: 'sine', d: .08, v: .18 }); },
    boing() { tone({ f: 220, f2: 520, type: 'sine', d: .25, v: .25 }); }
  };

  /* ---------- voice clips ---------- */
  const Voice = {
    clips: {}, cache: {}, current: null,
    register(map) { Object.assign(this.clips, map); return this; },
    audio(id) {
      const c = this.clips[id]; if (!c) return null;
      if (!this.cache[id]) { const a = new Audio(); a.preload = 'auto'; a.src = c.src; this.cache[id] = a; }
      return this.cache[id];
    },
    preload() { Object.keys(this.clips).forEach(id => this.audio(id)); },
    stop() { if (this.current) { try { this.current.pause(); } catch (e) { } this.current = null; } },
    // opts.rate: playback rate; pitch follows the rate (a younger / older voice from one recording)
    async play(id, rig, opts = {}) {
      const a = this.audio(id); if (!a) return;
      this.stop();
      a.currentTime = 0; a.muted = muted; this.current = a;
      const rate = opts.rate || 1;
      a.preservesPitch = a.webkitPreservesPitch = a.mozPreservesPitch = rate === 1;
      a.playbackRate = rate;
      this.onstart && this.onstart(id, a);
      const done = new Promise(res => { a.addEventListener('ended', res, { once: true }); a.addEventListener('error', res, { once: true }); a.addEventListener('pause', () => res(), { once: true }); });
      try { await a.play(); } catch (e) {
        // autoplay blocked / no audio device: keep the scene's timing, mime the line
        const w = this.clips[id].words || [], dur = (w.length ? w[w.length - 1][2] : 1) / rate + .2;
        if (rig) rig.chatter(dur);
        await new Promise(r => setTimeout(r, dur * 1000)); return;
      }
      if (rig) await rig.lipSync(a, this.clips[id].words); else await done;
    },
    text(id) { return this.clips[id] && this.clips[id].text; },
    words(id) { return this.clips[id] && this.clips[id].words; }
  };

  /* ---------- transitions ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const Transitions = {
    svg: null, busy: false,
    init(stage) {
      this.svg = mk('svg', { class: 'fx-trans', viewBox: '0 0 1920 1080', preserveAspectRatio: 'none' });
      this.svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:900';
      stage.appendChild(this.svg);
      this.badge = document.createElement('div'); this.badge.className = 'fx-badge'; stage.appendChild(this.badge);
      return this;
    },
    clear() { this.svg.innerHTML = ''; },
    async run(kind, o = {}, mid) {
      if (this.busy) return; this.busy = true;
      this.svg.style.pointerEvents = 'auto';
      try { await (this[kind] || this.liquid).call(this, o, mid); }
      finally { this.clear(); this.svg.style.pointerEvents = 'none'; this.busy = false; }
    },
    showBadge(html, color) {
      const b = this.badge; b.innerHTML = html || ''; if (!html) return null;
      return gsap.timeline()
        .fromTo(b, { scale: 0, rotation: -120, opacity: 1 }, { scale: 1, rotation: 0, duration: .45, ease: 'back.out(2)' })
        .to(b, { scale: 0, rotation: 120, duration: .3, ease: 'back.in(2)', delay: .15 });
    },
    // liquid: a wavy band rises, covers, then drains upward
    liquid(o, mid) {
      const cols = o.colors || ['#9BE3FF', '#3BA9FF'];
      const back = mk('path', { fill: cols[0] }, this.svg), front = mk('path', { fill: cols[1] }, this.svg);
      const bub = []; for (let i = 0; i < 26; i++) bub.push(mk('circle', { cx: R(40, 1880), cy: 1200, r: R(8, 30), fill: '#fff', opacity: R(.25, .6) }, this.svg));
      const st = { a: 1200, b: 1340, ph: 0, a2: 1200, b2: 1340 };
      const band = (y1, y2, ph, amp) => {
        let d = `M0 ${y1}`; for (let x = 0; x <= 1920; x += 40) d += ` L${x} ${(y1 + Math.sin(x / 150 + ph) * amp + Math.sin(x / 63 + ph * 1.7) * amp * .35).toFixed(1)}`;
        d += ` L1920 ${y2}`; for (let x = 1920; x >= 0; x -= 40) d += ` L${x} ${(y2 + Math.sin(x / 140 + ph * 1.2) * amp).toFixed(1)}`;
        return d + 'Z';
      };
      const draw = () => { back.setAttribute('d', band(st.a2, st.b2, st.ph + 1, 38)); front.setAttribute('d', band(st.a, st.b, st.ph, 30)); };
      return new Promise(res => {
        const tl = gsap.timeline({ onUpdate: draw, onComplete: res });
        tl.to(st, { ph: 14, duration: 2.1, ease: 'none' }, 0)
          .to(st, { a2: -140, duration: .7, ease: 'power2.inOut' }, 0)
          .to(st, { a: -140, duration: .7, ease: 'power2.inOut' }, .1)
          .to(bub, { attr: { cy: () => R(-100, 300) }, duration: () => R(.7, 1.3), ease: 'power1.out', stagger: .02 }, 0)
          .add(this.showBadge(o.badge) || gsap.timeline(), .55)
          .call(() => mid && mid(), null, .85)
          .to(st, { b: -160, duration: .75, ease: 'power2.inOut' }, 1.05)
          .to(st, { b2: -160, duration: .75, ease: 'power2.inOut' }, 1.15);
      });
    },
    bubbles(o, mid) {
      const cols = o.colors || ['#FF6B2C', '#FFC93C', '#FF8DB8', '#2EC4A0', '#3BA9FF', '#B05CFF'];
      const cs = [];
      for (let y = -60; y < 1180; y += 150) for (let x = -60 + (y / 150 % 2) * 80; x < 2000; x += 170) cs.push(mk('circle', { cx: x + R(-20, 20), cy: y + R(-20, 20), r: 0, fill: pick(cols) }, this.svg));
      const ox = o.x ?? 960, oy = o.y ?? 540;
      const dist = c => Math.hypot(+c.getAttribute('cx') - ox, +c.getAttribute('cy') - oy);
      cs.sort((a, b) => dist(a) - dist(b));
      return new Promise(res => {
        gsap.timeline({ onComplete: res })
          .to(cs, { attr: { r: () => R(130, 160) }, duration: .42, ease: 'back.out(1.4)', stagger: .4 / cs.length }, 0)
          .add(this.showBadge(o.badge) || gsap.timeline(), .45)
          .call(() => mid && mid(), null, .9)
          .to(cs, { attr: { r: 0 }, duration: .38, ease: 'back.in(1.5)', stagger: .4 / cs.length }, 1.05);
      });
    },
    stripes(o, mid) {
      const cols = o.colors || ['#FF6B2C', '#FFC93C', '#2EC4A0', '#3BA9FF', '#B05CFF', '#FF4D6D'];
      const n = 9, w = 2600 / n, ss = [];
      for (let i = 0; i < n; i++) { const r = mk('rect', { x: -400 + i * w, y: -200, width: w + 4, height: 1500, fill: cols[i % cols.length], transform: 'skewX(-18)' }, this.svg); ss.push(r); }
      gsap.set(ss, { yPercent: 0, y: -1600 });
      return new Promise(res => {
        gsap.timeline({ onComplete: res })
          .to(ss, { y: 0, duration: .5, ease: 'power3.inOut', stagger: .05 })
          .add(this.showBadge(o.badge) || gsap.timeline(), .5)
          .call(() => mid && mid(), null, .95)
          .to(ss, { y: 1700, duration: .55, ease: 'power3.inOut', stagger: .05 }, 1.1);
      });
    },
    iris(o, mid) {
      const ox = o.x ?? 960, oy = o.y ?? 540, col = o.color || '#2A1E3B';
      const p = mk('path', { fill: col, 'fill-rule': 'evenodd' }, this.svg);
      const ring = mk('circle', { cx: ox, cy: oy, r: 0, fill: 'none', stroke: o.ring || '#FFC93C', 'stroke-width': 40 }, this.svg);
      const st = { r: 2300, h: 0 };
      const draw = () => p.setAttribute('d', `M-10 -10 H1930 V1090 H-10Z M${ox - st.r} ${oy} a${st.r} ${st.r} 0 1 0 ${st.r * 2} 0 a${st.r} ${st.r} 0 1 0 ${-st.r * 2} 0Z`);
      draw();
      return new Promise(res => {
        gsap.timeline({ onUpdate: draw, onComplete: res })
          .to(st, { r: 0.01, duration: .6, ease: 'power3.in' })
          .add(this.showBadge(o.badge) || gsap.timeline(), .45)
          .call(() => mid && mid(), null, .9)
          .to(st, { r: 2300, duration: .75, ease: 'power3.out' }, 1.05)
          .fromTo(ring, { attr: { r: 0 }, opacity: 1 }, { attr: { r: 1300 }, opacity: 0, duration: .9, ease: 'power2.out' }, 1.05);
      });
    }
  };

  /* ---------- confetti (canvas) ---------- */
  const Confetti = {
    cv: null, ctx: null, parts: [], raf: 0,
    init(stage) {
      this.cv = document.createElement('canvas'); this.cv.className = 'fx-confetti';
      this.cv.width = 1920; this.cv.height = 1080;
      this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:800';
      stage.appendChild(this.cv); this.ctx = this.cv.getContext('2d');
      return this;
    },
    colors: ['#FF6B2C', '#FFC93C', '#2EC4A0', '#3BA9FF', '#B05CFF', '#FF4D6D', '#FF8DB8'],
    add(p) { this.parts.push(p); if (!this.raf) this.loop(); },
    burst(x = 960, y = 540, o = {}) {
      const n = o.n || 90, sp = o.speed || 18;
      for (let i = 0; i < n; i++) {
        const a = o.angle !== undefined ? o.angle + R(-o.spread || -.6, o.spread || .6) : R(0, Math.PI * 2), v = R(sp * .35, sp);
        this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 6), r: R(7, 15), rot: R(0, 6), vr: R(-.3, .3), c: pick(o.colors || this.colors), s: pick(['rect', 'circ', 'star', 'heart', 'ribbon']), life: R(110, 170), t: 0, w: R(0, 6) });
      }
    },
    rain(ms = 2500) {
      const end = performance.now() + ms;
      const drop = () => { for (let i = 0; i < 6; i++) this.add({ x: R(0, 1920), y: -30, vx: R(-2, 2), vy: R(2, 6), r: R(8, 15), rot: R(0, 6), vr: R(-.2, .2), c: pick(this.colors), s: pick(['rect', 'circ', 'star', 'heart', 'ribbon']), life: 260, t: 0, w: R(0, 6) }); if (performance.now() < end) setTimeout(drop, 60); };
      drop();
    },
    shape(ctx, p) {
      const r = p.r;
      switch (p.s) {
        case 'rect': ctx.fillRect(-r * .6, -r * .35, r * 1.2, r * .7); break;
        case 'circ': ctx.beginPath(); ctx.arc(0, 0, r * .45, 0, 7); ctx.fill(); break;
        case 'ribbon': ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r / 2, -r * .6, 0, 0); ctx.quadraticCurveTo(r / 2, r * .6, r, 0); ctx.lineWidth = 4; ctx.strokeStyle = p.c; ctx.stroke(); break;
        case 'star': ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .3 : r * .7; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); break;
        case 'heart': ctx.beginPath(); ctx.moveTo(0, r * .35); ctx.bezierCurveTo(-r * .9, -r * .2, -r * .4, -r * .8, 0, -r * .3); ctx.bezierCurveTo(r * .4, -r * .8, r * .9, -r * .2, 0, r * .35); ctx.fill(); break;
      }
    },
    loop() {
      const ctx = this.ctx;
      const step = () => {
        ctx.clearRect(0, 0, 1920, 1080);
        this.parts = this.parts.filter(p => p.t < p.life && p.y < 1200);
        for (const p of this.parts) {
          p.t++; p.vy += .42; p.vx *= .985; p.vy *= .985; p.x += p.vx + Math.sin((p.t + p.w * 10) / 9) * .8; p.y += p.vy; p.rot += p.vr;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.t / 6 + p.w)); ctx.globalAlpha = Math.min(1, (p.life - p.t) / 30); ctx.fillStyle = p.c; this.shape(ctx, p); ctx.restore();
        }
        if (this.parts.length) this.raf = requestAnimationFrame(step); else { this.raf = 0; ctx.clearRect(0, 0, 1920, 1080); }
      };
      this.raf = requestAnimationFrame(step);
    }
  };

  /* ---------- small SVG bursts ---------- */
  const Burst = {
    at(layer, x, y, kind = 'stars', o = {}) {
      const svg = mk('svg', { viewBox: '-150 -150 300 300', width: 300, height: 300 });
      svg.style.cssText = `position:absolute;left:${x - 150}px;top:${y - 150}px;pointer-events:none;overflow:visible;z-index:700`;
      layer.appendChild(svg);
      const cols = o.colors || ['#FFC93C', '#FF6B2C', '#FF4D6D', '#2EC4A0', '#3BA9FF', '#B05CFF'];
      const n = o.n || 12, els = [];
      const ring = mk('circle', { r: 10, fill: 'none', stroke: cols[0], 'stroke-width': 10 }, svg);
      for (let i = 0; i < n; i++) {
        let e;
        if (kind === 'bubbles') e = mk('circle', { r: R(6, 16), fill: '#fff', stroke: '#3BA9FF', 'stroke-width': 4 }, svg);
        else if (kind === 'hearts') e = mk('path', { d: 'M0 6 C-14 -4 -8 -16 0 -8 C8 -16 14 -4 0 6Z', fill: pick(cols), stroke: '#2A1E3B', 'stroke-width': 2.5 }, svg);
        else if (kind === 'crumbs') e = mk('rect', { x: -6, y: -5, width: R(8, 14), height: R(7, 12), rx: 3, fill: pick(['#8E5634', '#FFD58C', '#FFC21F', '#7ED957']), stroke: '#2A1E3B', 'stroke-width': 2 }, svg);
        else e = mk('path', { d: 'M0 -14 L4 -4 14 0 4 4 0 14 -4 4 -14 0 -4 -4Z', fill: pick(cols), stroke: '#2A1E3B', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, svg);
        els.push(e);
      }
      const tl = gsap.timeline({ onComplete: () => svg.remove() });
      tl.fromTo(ring, { attr: { r: 10 }, opacity: 1 }, { attr: { r: 120 }, opacity: 0, 'stroke-width': 0, duration: .6, ease: 'power2.out' }, 0);
      els.forEach((e, i) => {
        const a = i / n * Math.PI * 2 + R(-.2, .2), d = R(70, 135);
        tl.fromTo(e, { x: 0, y: 0, scale: .2, rotation: 0 }, { x: Math.cos(a) * d, y: Math.sin(a) * d + (kind === 'crumbs' ? 30 : 0), scale: R(.8, 1.3), rotation: R(-180, 180), duration: .7, ease: 'power3.out' }, 0)
          .to(e, { opacity: 0, scale: 0, duration: .3 }, .5);
      });
      return tl;
    }
  };

  /* ---------- deck ---------- */
  class Deck {
    constructor({ stage, slides, onChange }) {
      this.stage = stage; this.slides = slides; this.i = -1; this.onChange = onChange;
      this.els = slides.map(s => stage.querySelector(`[data-slide="${s.id}"]`));
      this.els.forEach(el => { el.style.visibility = 'hidden'; el.setAttribute('aria-hidden', 'true'); });
      addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); this.next(); }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); this.prev(); }
      });
    }
    next(o) { if (this.i < this.slides.length - 1) this.go(this.i + 1, o); }
    prev(o) { if (this.i > 0) this.go(this.i - 1, o); }
    async go(n, o = {}) {
      if (n === this.i || Transitions.busy || this.lock) return;
      const from = this.i, S = this.slides[n], P = this.slides[from];
      const swap = () => {
        if (from >= 0) { P.leave && P.leave(this.els[from]); this.els[from].style.visibility = 'hidden'; this.els[from].setAttribute('aria-hidden', 'true'); this.els[from].classList.remove('is-active'); }
        Voice.stop();
        this.i = n; const el = this.els[n];
        el.style.visibility = 'visible'; el.removeAttribute('aria-hidden'); el.classList.add('is-active');
        this.onChange && this.onChange(n, S);
        S.enter && S.enter(el, o);
      };
      if (from < 0 || o.instant) { swap(); return; }
      const t = S.transition || { kind: 'liquid' };
      Sfx.whoosh();
      await Transitions.run(t.kind, Object.assign({}, t, o), swap);
    }
  }

  /* ---------- grain texture (data URL) ---------- */
  function grain(size = 160, alpha = 22) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), d = x.createImageData(size, size);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = alpha; }
    x.putImageData(d, 0, 0); return c.toDataURL();
  }

  Object.assign(root, { Stage2D, Sfx, Voice, Transitions, Confetti, Burst, Deck, Kit2D: { grain, R, pick } });
})(typeof window !== 'undefined' ? window : globalThis);
