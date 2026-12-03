/*!
 * TrainKit — a rigged 2D SVG art + motion kit for kids' lesson games.
 * Locomotives (with face rig + animal driver), wagons, word crates, tracks,
 * signposts, a station platform, cute food icons, layered animated scenery,
 * a canvas particle system, a synthesized sound board and a tiny tween engine.
 *
 * No dependencies. Classic script (works from file://). Exposes window.TrainKit.
 * Every factory returns { root: SVGGElement, update(dt, t), ...rig controls }.
 * See README.md in this folder for the API.  License: MIT.
 */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * SVG helpers
   * ------------------------------------------------------------------ */
  const NS = 'http://www.w3.org/2000/svg';
  let _uid = 0;
  const uid = (p = 'tk') => `${p}${++_uid}_${Math.random().toString(36).slice(2, 6)}`;

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const G = (parent, attrs) => el('g', attrs, parent);
  /** setAttribute only when the value really changes (avoids needless SVG repaints/style work). */
  function sa(e, k, v) { const c = e._tk || (e._tk = {}); if (c[k] !== v) { c[k] = v; e.setAttribute(k, v); } }

  function lin(defs, id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
    const g = el('linearGradient', { id, x1, y1, x2, y2 }, defs);
    stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a == null ? 1 : a }, g));
    return `url(#${id})`;
  }
  function rad(defs, id, stops, cx = 0.5, cy = 0.5, r = 0.5) {
    const g = el('radialGradient', { id, cx, cy, r }, defs);
    stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a == null ? 1 : a }, g));
    return `url(#${id})`;
  }
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    return `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  /** Map a point in an element's local space to the root <svg> user space (= stage px). */
  function stagePoint(elem, x = 0, y = 0) {
    if (!elem || !elem.isConnected || !elem.getCTM) return null;
    const m = elem.getCTM();
    if (!m) return null;
    return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
  }
  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ *
   * Math, easing, ticker, tweens, springs
   * ------------------------------------------------------------------ */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const Ease = {
    linear: t => t,
    inQuad: t => t * t,
    outQuad: t => t * (2 - t),
    inOutQuad: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuart: t => 1 - Math.pow(1 - t, 4),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: t => { const s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    outBackBig: t => { const s = 2.6; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    inBack: t => { const s = 1.70158; return (s + 1) * t * t * t - s * t * t; },
    outElastic: t => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
    outBounce: t => {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    },
  };

  const Ticker = (() => {
    const fns = new Set();
    let last = 0, running = false, time = 0, minDt = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      const raw = (now - last) / 1000;
      if (minDt && raw < minDt * 0.85) return; // frame cap (e.g. 30 fps on slow tablets)
      const dt = Math.min(0.05, Math.max(0, raw));
      last = now; time += dt;
      fns.forEach(f => f(dt, time));
    }
    return {
      add(f) {
        fns.add(f);
        if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
        return () => fns.delete(f);
      },
      get time() { return time; },
      /** 0 = uncapped (display rate); 30 halves the work on slow devices */
      get maxFps() { return minDt ? Math.round(1 / minDt) : 0; },
      set maxFps(v) { minDt = v ? 1 / v : 0; },
    };
  })();

  /** A Scope owns tweens/tickers; kill() stops them all (their promises never resolve). */
  class Scope {
    constructor() { this.offs = new Set(); this.dead = false; }
    add(off) { if (this.dead) { off(); return off; } this.offs.add(off); return off; }
    tick(fn) { return this.add(Ticker.add(fn)); }
    kill() { this.dead = true; this.offs.forEach(f => f()); this.offs.clear(); }
  }

  function tween({ dur = 0.5, delay = 0, ease = Ease.outCubic, update, scope }) {
    return new Promise(res => {
      if (scope && scope.dead) return;
      let t = -delay, off;
      off = Ticker.add(dt => {
        t += dt;
        if (t < 0) return;
        const k = dur <= 0 ? 1 : Math.min(1, t / dur);
        update && update(ease(k), k);
        if (k >= 1) { off(); scope && scope.offs.delete(off); res(); }
      });
      if (scope) scope.add(off);
    });
  }
  const wait = (s, scope) => tween({ dur: s, ease: Ease.linear, scope });

  class Spring {
    constructor(v = 0, k = 170, d = 12) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) {
      const h = dt / 2;
      for (let i = 0; i < 2; i++) {
        const a = this.k * (this.t - this.v) - this.d * this.vel;
        this.vel += a * h; this.v += this.vel * h;
      }
      return this.v;
    }
    kick(impulse) { this.vel += impulse; }
  }

  /* ------------------------------------------------------------------ *
   * Palettes
   * ------------------------------------------------------------------ */
  const INK = '#2B2D52', GOLD = '#FFC94A', GOLD_DK = '#E59E12', METAL = '#3A4066';
  const PALETTES = {
    plus: { name: 'plus', sign: '+', main: '#FF9A2E', light: '#FFD29A', dark: '#F07A12', deep: '#B5530A', wheel: '#E8505B', beam: '#E8505B', face: '#FFF1DC', driver: 'bunny' },
    minus: { name: 'minus', sign: '−', main: '#3D8BFF', light: '#A6CBFF', dark: '#2468E0', deep: '#1A45A3', wheel: '#FFB020', beam: '#FF8A1F', face: '#FFF1DC', driver: 'fox' },
    question: { name: 'question', sign: '?', main: '#34C27B', light: '#9FEBC2', dark: '#1E9A5E', deep: '#13683F', wheel: '#FF7A59', beam: '#FF6A4D', face: '#FFF1DC', driver: 'owl' },
  };

  /** Draw +, − or ? as vector shapes (font independent). Centred at 0,0, ~32 px tall. */
  function signShape(parent, type, color, s = 1) {
    const g = G(parent, { transform: `scale(${s})` });
    if (type === 'plus') {
      el('rect', { x: -16, y: -5, width: 32, height: 10, rx: 5, fill: color }, g);
      el('rect', { x: -5, y: -16, width: 10, height: 32, rx: 5, fill: color }, g);
    } else if (type === 'minus') {
      el('rect', { x: -16, y: -5, width: 32, height: 10, rx: 5, fill: color }, g);
    } else {
      el('path', { d: 'M-9,-7 Q-9,-19 0.5,-19 Q10,-19 10,-9.5 Q10,-3 3.5,0.5 Q1,2 1,7', fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      el('circle', { cx: 1, cy: 15, r: 4.4, fill: color }, g);
    }
    return g;
  }

  /* ------------------------------------------------------------------ *
   * Wheel
   * ------------------------------------------------------------------ */
  function wheel(parent, cx, cy, r, color, opts = {}) {
    const g0 = G(parent, { transform: `translate(${cx},${cy})` });
    el('circle', { r: r + 1.5, fill: '#22263F' }, g0);
    const rot = G(g0);
    el('circle', { r: r - 3.5, fill: color }, rot);
    el('circle', { r: r - 8, fill: 'none', stroke: shade(color, -0.28), 'stroke-width': 2.5 }, rot);
    const n = r > 25 ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      el('line', { x1: 0, y1: 0, x2: (Math.cos(a) * (r - 6)).toFixed(2), y2: (Math.sin(a) * (r - 6)).toFixed(2), stroke: shade(color, -0.3), 'stroke-width': r > 25 ? 4 : 3, 'stroke-linecap': 'round' }, rot);
    }
    if (opts.counterweight) {
      const p = (a, rr_) => `${(Math.cos(a) * rr_).toFixed(2)},${(Math.sin(a) * rr_).toFixed(2)}`;
      const a1 = Math.PI * 0.78, a2 = Math.PI * 1.22, ro = r - 7, ri = r * 0.45;
      el('path', { d: `M${p(a1, ro)}A${ro},${ro} 0 0 1 ${p(a2, ro)}L${p(a2, ri)}A${ri},${ri} 0 0 0 ${p(a1, ri)}Z`, fill: shade(color, -0.32) }, rot);
    }
    el('circle', { r: r * 0.3, fill: GOLD, stroke: GOLD_DK, 'stroke-width': 2 }, rot);
    el('circle', { r: r * 0.1, fill: GOLD_DK }, rot);
    const ha = -2.5, hb = -1.2, sr = r - 2;
    el('path', { d: `M${Math.cos(ha) * sr},${Math.sin(ha) * sr}A${sr},${sr} 0 0 1 ${Math.cos(hb) * sr},${Math.sin(hb) * sr}`, fill: 'none', stroke: '#fff', 'stroke-opacity': 0.35, 'stroke-width': 3, 'stroke-linecap': 'round' }, g0);
    return { g: g0, rot, set(a) { sa(rot, 'transform', `rotate(${(((a * 180) / Math.PI) % 360).toFixed(1)})`); } };
  }

  /* ------------------------------------------------------------------ *
   * Drivers: bunny, fox, owl (rigged: blink, head tilt, wave/cheer/nod/shake)
   * Origin = head centre. Arm rests hidden below the window sill (y ≈ +24).
   * ------------------------------------------------------------------ */
  function engineerCap(g) {
    el('path', { d: 'M-20,-6 Q-19,-25 0,-26 Q19,-25 20,-6 Z', fill: '#3F5BD0', stroke: '#2A3E9A', 'stroke-width': 1.5 }, g);
    [-11, -3.5, 4, 11.5].forEach(x => el('path', { d: `M${x},${-24 + Math.abs(x) * 0.35} L${x * 1.08},-7`, stroke: '#fff', 'stroke-width': 2.2, 'stroke-opacity': 0.85, 'stroke-linecap': 'round' }, g));
    el('path', { d: 'M-6,-7 Q14,-11 28,-5 Q14,-1 -6,-3.5 Z', fill: '#2A3E9A' }, g);
    el('rect', { x: -20, y: -9, width: 40, height: 4, rx: 2, fill: '#2A3E9A' }, g);
  }
  function createDriver(kind = 'bunny') {
    const root = G(null, { class: 'tk-driver' });
    const bodyG = G(root);
    el('ellipse', { cx: 0, cy: 36, rx: 25, ry: 18, fill: '#4B6BD6' }, bodyG);
    el('rect', { x: -12, y: 22, width: 5, height: 20, rx: 2.5, fill: '#2F49A8' }, bodyG);
    el('rect', { x: 7, y: 22, width: 5, height: 20, rx: 2.5, fill: '#2F49A8' }, bodyG);
    el('ellipse', { cx: 0, cy: 22, rx: 9, ry: 4, fill: '#FF5C7A' }, bodyG); // neckerchief
    const head = G(bodyG);
    const tilt = G(head);
    let fur = '#FFFFFF', eyes = [];
    const ears = [];
    if (kind === 'bunny') {
      fur = '#FFFDFB';
      [[-8, -14, -14], [9, -14, 12]].forEach(([x, y, r]) => {
        const e = G(tilt, { transform: `translate(${x},${y}) rotate(${r})` });
        const ei = G(e);
        el('ellipse', { cx: 0, cy: -22, rx: 7.5, ry: 21, fill: fur, stroke: '#E4D6E8', 'stroke-width': 2 }, ei);
        el('ellipse', { cx: 0, cy: -21, rx: 3.6, ry: 14, fill: '#FFB3C7' }, ei);
        ears.push({ g: ei, base: r });
      });
      el('ellipse', { rx: 21, ry: 19, fill: fur, stroke: '#E4D6E8', 'stroke-width': 2 }, tilt);
      engineerCap(tilt);
      eyes = [[-6, 2], [9, 2]];
      el('path', { d: 'M0.5,8 Q3,6.5 5.5,8 Q3,11.5 0.5,8 Z', fill: '#FF7FA0' }, tilt);
      el('path', { d: 'M0,13 Q3,15.5 6,13', fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, tilt);
    } else if (kind === 'fox') {
      fur = '#FF8A3D';
      [[-12, -10, -8], [12, -10, 8]].forEach(([x, y, r]) => {
        const e = G(tilt, { transform: `translate(${x},${y}) rotate(${r})` });
        const ei = G(e);
        el('path', { d: 'M-8,4 L0,-24 L8,4 Z', fill: fur, stroke: '#D9631C', 'stroke-width': 2, 'stroke-linejoin': 'round' }, ei);
        el('path', { d: 'M-4,0 L0,-16 L4,0 Z', fill: '#3B2A3A' }, ei);
        ears.push({ g: ei, base: r });
      });
      el('path', { d: 'M-22,-4 Q-22,-20 0,-20 Q22,-20 22,-4 Q22,10 7,18 Q0,21 -7,18 Q-22,10 -22,-4 Z', fill: fur, stroke: '#D9631C', 'stroke-width': 2 }, tilt);
      el('path', { d: 'M-15,5 Q0,-1 15,5 Q9,18 0,19.5 Q-9,18 -15,5 Z', fill: '#FFF4E8' }, tilt);
      engineerCap(tilt);
      eyes = [[-8, 0], [9, 0]];
      el('ellipse', { cx: 1, cy: 9, rx: 3.6, ry: 2.7, fill: INK }, tilt);
      el('path', { d: 'M-2,14 Q1,16.5 4,14', fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, tilt);
    } else { // owl
      fur = '#9C6B4E';
      [[-14, -12, -10], [14, -12, 10]].forEach(([x, y, r]) => {
        const e = G(tilt, { transform: `translate(${x},${y}) rotate(${r})` });
        const ei = G(e);
        el('path', { d: 'M-6,4 L-2,-16 L6,2 Z', fill: '#7A4E36' }, ei);
        ears.push({ g: ei, base: r });
      });
      el('ellipse', { rx: 22, ry: 20, fill: fur, stroke: '#7A4E36', 'stroke-width': 2 }, tilt);
      el('path', { d: 'M-12,14 Q0,22 12,14', fill: 'none', stroke: '#B88768', 'stroke-width': 2 }, tilt);
      el('circle', { cx: -8, cy: 1, r: 9.5, fill: '#F6DDB8' }, tilt);
      el('circle', { cx: 9, cy: 1, r: 9.5, fill: '#F6DDB8' }, tilt);
      engineerCap(tilt);
      eyes = [[-8, 1], [9, 1]];
      el('path', { d: 'M-2.5,8 L4,8 L0.8,14 Z', fill: '#FFA62B', stroke: '#E07F12', 'stroke-width': 1, 'stroke-linejoin': 'round' }, tilt);
    }
    // eyes (blink rig)
    const eyeGs = eyes.map(([x, y]) => {
      const e = G(tilt, { transform: `translate(${x},${y})` });
      const inner = G(e);
      if (kind === 'owl') {
        el('circle', { r: 5.6, fill: '#FFB31A' }, inner);
        el('circle', { r: 3.4, fill: INK }, inner);
      } else {
        el('ellipse', { rx: 3.1, ry: 3.9, fill: INK }, inner);
      }
      el('circle', { cx: -1.1, cy: -1.4, r: 1.2, fill: '#fff' }, inner);
      return inner;
    });
    el('ellipse', { cx: eyes[0][0] - 5, cy: 9, rx: 4, ry: 2.4, fill: '#FF8FA3', opacity: 0.6 }, tilt);
    el('ellipse', { cx: eyes[1][0] + 6, cy: 9, rx: 4, ry: 2.4, fill: '#FF8FA3', opacity: 0.6 }, tilt);
    // arm
    const arm = G(root, { transform: 'translate(17,38)' });
    const armR = G(arm, { transform: 'rotate(160)' });
    el('rect', { x: -4.5, y: -30, width: 9, height: 32, rx: 4.5, fill: '#4B6BD6' }, armR);
    el('circle', { cx: 0, cy: -32, r: 7, fill: fur, stroke: kind === 'owl' ? '#7A4E36' : kind === 'fox' ? '#D9631C' : '#E4D6E8', 'stroke-width': 1.5 }, armR);

    const st = { blink: 2 + Math.random() * 2, blinkT: -1, armA: 160, armTarget: 160, act: null, actT: 0, tilt: 0, bob: 0 };
    const api = {
      root, kind,
      wave(d = 1.6) { st.act = 'wave'; st.actT = d; },
      cheer(d = 1.4) { st.act = 'cheer'; st.actT = d; },
      nod(d = 0.8) { st.act = 'nod'; st.actT = d; },
      shake(d = 0.8) { st.act = 'shake'; st.actT = d; },
      update(dt, t) {
        // blink
        st.blink -= dt;
        if (st.blink < 0) { st.blinkT = 0; st.blink = 2 + Math.random() * 3.5; }
        let bk = 0;
        if (st.blinkT >= 0) { st.blinkT += dt; bk = Math.sin(Math.min(1, st.blinkT / 0.16) * Math.PI); if (st.blinkT > 0.16) st.blinkT = -1; }
        eyeGs.forEach(e => sa(e, 'transform', `scale(1,${(1 - bk * 0.9).toFixed(2)})`));
        // actions
        let tilt = Math.sin(t * 1.3) * 3, hy = Math.sin(t * 2.1) * 0.8;
        st.armTarget = 160;
        if (st.act) {
          st.actT -= dt;
          const k = st.actT;
          if (st.act === 'wave') { st.armTarget = 15 + Math.sin(t * 13) * 24; tilt = 6; }
          if (st.act === 'cheer') { st.armTarget = -4 + Math.sin(t * 18) * 6; hy = -Math.abs(Math.sin(t * 9)) * 4; tilt = Math.sin(t * 9) * 6; }
          if (st.act === 'nod') { tilt = 0; hy = Math.sin(t * 16) * 3; }
          if (st.act === 'shake') { tilt = Math.sin(t * 20) * 12; }
          if (k <= 0) st.act = null;
        }
        st.armA = lerp(st.armA, st.armTarget, Math.min(1, dt * 12));
        st.tilt = lerp(st.tilt, tilt, Math.min(1, dt * 10));
        sa(armR, 'transform', `rotate(${st.armA.toFixed(1)})`);
        tilt && tilt;
        sa(head, 'transform', `translate(0,${hy.toFixed(1)}) rotate(${st.tilt.toFixed(1)},0,12)`);
        ears.forEach((e, i) => sa(e.g, 'transform', `rotate(${(Math.sin(t * 2.3 + i * 1.7) * 4 + (st.act === 'cheer' ? Math.sin(t * 20 + i) * 8 : 0)).toFixed(1)},0,0)`));
      },
    };
    return api;
  }

  /* ------------------------------------------------------------------ *
   * Locomotive (side view, faces right). Local origin: rear wheel-base, y=0 on rail top.
   * Length ≈ 370 (x −16 … 370), height ≈ 245.
   * Rig: wheels+rods from x travel, body bob/tilt springs, chimney squash on chuffs,
   * face (look-at, blink, brows, 5 expressions, happy eyes), headlamp glow, driver.
   * ------------------------------------------------------------------ */
  function createLoco(opts = {}) {
    const type = opts.type || 'plus';
    const P = Object.assign({}, PALETTES[type], opts.palette || {});
    const id = uid('loco');
    const rootG = G(null, { class: 'tk-loco' });
    const defs = el('defs', null, rootG);
    const gBoiler = lin(defs, id + 'b', [[0, P.light], [0.38, P.main], [0.82, P.dark], [1, P.deep]]);
    const gCab = lin(defs, id + 'c', [[0, P.light], [0.22, P.main], [1, P.dark]]);
    const gGold = lin(defs, id + 'g', [[0, '#FFE9A3'], [0.5, GOLD], [1, GOLD_DK]]);
    const gFace = rad(defs, id + 'f', [[0, '#FFFFFF'], [0.7, P.face], [1, shade(P.face, -0.1)]], 0.42, 0.36, 0.66);
    const gMetal = lin(defs, id + 'm', [[0, '#5A618C'], [1, '#2A2F4C']]);
    const gGlow = rad(defs, id + 'l', [[0, '#FFF8CF', 1], [0.35, '#FFE36B', 0.55], [1, '#FFE36B', 0]]);

    const whole = G(rootG);
    el('rect', { x: -16, y: -46, width: 24, height: 9, rx: 4.5, fill: METAL }, whole);
    el('rect', { x: 6, y: -60, width: 312, height: 24, rx: 8, fill: gMetal }, whole);
    const body = G(whole);

    // cab interior + driver
    el('rect', { x: 28, y: -188, width: 66, height: 72, rx: 16, fill: '#2B2F4E' }, body);
    el('rect', { x: 32, y: -184, width: 58, height: 20, rx: 10, fill: '#3B4170' }, body);
    const driverSlot = G(body, { transform: 'translate(61,-140)' });
    const driver = opts.driver === false ? null : createDriver(opts.driver || P.driver);
    if (driver) driverSlot.appendChild(driver.root);
    // cab wall with a window hole
    el('path', { d: rr(0, -202, 114, 150, 12) + rr(30, -186, 62, 68, 15), 'fill-rule': 'evenodd', fill: gCab, stroke: P.deep, 'stroke-width': 3 }, body);
    el('rect', { x: 30, y: -186, width: 62, height: 68, rx: 15, fill: 'none', stroke: P.deep, 'stroke-width': 5 }, body);
    el('path', { d: 'M40,-181 L57,-181 L37,-146 L34,-156 Z', fill: '#fff', opacity: 0.22 }, body);
    el('rect', { x: 6, y: -106, width: 102, height: 5, rx: 2.5, fill: gGold }, body);
    el('rect', { x: 14, y: -96, width: 86, height: 36, rx: 9, fill: 'none', stroke: P.deep, 'stroke-opacity': 0.35, 'stroke-width': 2.5 }, body);
    [22, 92].forEach(x => [-90, -66].forEach(y => el('circle', { cx: x, cy: y, r: 2.6, fill: P.deep, opacity: 0.45 }, body)));
    el('rect', { x: 4, y: -196, width: 8, height: 120, rx: 4, fill: '#fff', opacity: 0.18 }, body);
    // roof
    el('path', { d: 'M-12,-196 Q-12,-218 10,-220 L104,-220 Q126,-218 126,-196 Z', fill: P.deep }, body);
    el('path', { d: 'M2,-213 L108,-213', stroke: '#fff', 'stroke-opacity': 0.3, 'stroke-width': 3, 'stroke-linecap': 'round' }, body);

    // boiler
    el('rect', { x: 108, y: -172, width: 190, height: 110, rx: 22, fill: gBoiler, stroke: P.deep, 'stroke-width': 3 }, body);
    [150, 238].forEach(x => el('rect', { x, y: -171, width: 8, height: 108, fill: gGold }, body));
    el('rect', { x: 118, y: -161, width: 156, height: 10, rx: 5, fill: '#fff', opacity: 0.35 }, body);
    el('path', { d: 'M146,-170 Q146,-199 166,-199 Q186,-199 186,-170 Z', fill: gGold, stroke: GOLD_DK, 'stroke-width': 2 }, body);
    el('ellipse', { cx: 160, cy: -189, rx: 5, ry: 3, fill: '#fff', opacity: 0.6 }, body);
    // whistle
    const whistle = G(body);
    el('rect', { x: 124, y: -191, width: 9, height: 21, rx: 3, fill: gGold, stroke: GOLD_DK, 'stroke-width': 1.5 }, whistle);
    el('rect', { x: 121, y: -196, width: 15, height: 7, rx: 3.5, fill: GOLD_DK }, whistle);
    const whistleTip = el('circle', { cx: 128.5, cy: -200, r: 0.1, fill: 'none' }, whistle);
    // chimney
    const chim = G(body);
    el('path', { d: 'M206,-170 L209,-222 L227,-222 L230,-170 Z', fill: gMetal }, chim);
    el('path', { d: 'M196,-222 Q196,-241 218,-243 Q240,-241 240,-222 Z', fill: METAL }, chim);
    el('rect', { x: 194, y: -227, width: 48, height: 8, rx: 4, fill: gGold }, chim);
    el('path', { d: 'M203,-232 Q210,-239 222,-240', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.3, 'stroke-width': 3, 'stroke-linecap': 'round' }, chim);
    const chimTip = el('circle', { cx: 218, cy: -246, r: 0.1, fill: 'none' }, chim);
    // badge
    const badge = G(body, { transform: 'translate(194,-117)' });
    const badgeIn = G(badge);
    el('circle', { r: 33, fill: gGold, stroke: GOLD_DK, 'stroke-width': 2 }, badgeIn);
    el('circle', { r: 26, fill: '#fff' }, badgeIn);
    signShape(badgeIn, type, P.dark, 1.05);
    el('path', { d: 'M-20,-12 A23,23 0 0 1 4,-23', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }, badgeIn);

    // headlamp (behind face top)
    const lamp = G(body, { transform: 'translate(300,-186)' });
    el('circle', { cx: 18, cy: -2, r: 46, fill: gGlow, opacity: 0.65 }, lamp);
    el('rect', { x: -15, y: -14, width: 28, height: 22, rx: 7, fill: gGold, stroke: GOLD_DK, 'stroke-width': 2 }, lamp);
    el('ellipse', { cx: 13, cy: -3, rx: 5, ry: 8, fill: '#FFF6BE', stroke: GOLD_DK, 'stroke-width': 2 }, lamp);

    // face
    const faceWrap = G(body, { transform: 'translate(300,-118)' });
    const face = G(faceWrap);
    el('circle', { r: 64, fill: P.dark, stroke: P.deep, 'stroke-width': 3 }, face);
    el('circle', { r: 58, fill: 'none', stroke: P.main, 'stroke-width': 4 }, face);
    el('circle', { r: 52, fill: gFace }, face);
    el('path', { d: 'M-40,-28 A50,50 0 0 1 -12,-49', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.75 }, face);
    el('ellipse', { cx: -31, cy: 17, rx: 10, ry: 6.5, fill: '#FF8FA3', opacity: 0.6 }, face);
    el('ellipse', { cx: 31, cy: 17, rx: 10, ry: 6.5, fill: '#FF8FA3', opacity: 0.6 }, face);
    const eyes = [-21, 21].map(x => {
      const g = G(face, { transform: `translate(${x},-10)` });
      const open = G(g);
      const white = el('ellipse', { rx: 13, ry: 16, fill: '#fff', stroke: INK, 'stroke-width': 2.5 }, open);
      const pupil = G(open);
      el('circle', { r: 8.5, fill: INK }, pupil);
      el('circle', { cx: -3, cy: -4, r: 3.3, fill: '#fff' }, pupil);
      el('circle', { cx: 2.8, cy: 3, r: 1.6, fill: '#fff' }, pupil);
      const happy = el('path', { d: 'M-11,4 Q0,-12 11,4', fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round', display: 'none' }, g);
      return { g, open, white, pupil, happy };
    });
    const brows = [-21, 21].map((x, i) => {
      const g = G(face, { transform: `translate(${x},-34)` });
      const inner = G(g);
      el('path', { d: i ? 'M-9,2 Q0,-4 9,1' : 'M-9,1 Q0,-4 9,2', fill: 'none', stroke: INK, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, inner);
      return inner;
    });
    const mouthG = G(face, { transform: 'translate(0,20)' });
    const mouths = {
      smile: el('path', { d: 'M-14,-2 Q0,13 14,-2', fill: 'none', stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round' }, mouthG),
      grin: G(mouthG, { display: 'none' }),
      oh: el('ellipse', { cx: 0, cy: 3, rx: 7, ry: 9, fill: '#7A1F3D', stroke: INK, 'stroke-width': 3, display: 'none' }, mouthG),
      worry: el('path', { d: 'M-12,7 Q0,-3 12,7', fill: 'none', stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', display: 'none' }, mouthG),
    };
    el('path', { d: 'M-17,-4 Q0,24 17,-4 Z', fill: '#7A1F3D', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, mouths.grin);
    el('ellipse', { cx: 0, cy: 9.5, rx: 6.5, ry: 3.6, fill: '#FF7A93' }, mouths.grin);

    // running gear
    const gear = G(whole);
    el('rect', { x: 236, y: -78, width: 58, height: 36, rx: 10, fill: gBoiler, stroke: P.deep, 'stroke-width': 2.5 }, gear);
    el('rect', { x: 232, y: -74, width: 7, height: 28, rx: 3, fill: gGold }, gear);
    el('rect', { x: 291, y: -74, width: 7, height: 28, rx: 3, fill: gGold }, gear);
    el('line', { x1: 206, y1: -52, x2: 238, y2: -52, stroke: '#8D93B5', 'stroke-width': 5, 'stroke-linecap': 'round' }, gear);
    const wD1 = wheel(gear, 62, -34, 34, P.wheel, { counterweight: true });
    const wD2 = wheel(gear, 146, -34, 34, P.wheel, { counterweight: true });
    const wP = wheel(gear, 268, -21, 21, P.wheel);
    const rods = G(gear);
    const mainRod = el('line', { stroke: '#B9BFDB', 'stroke-width': 7, 'stroke-linecap': 'round' }, rods);
    const cRodBack = el('line', { stroke: '#6F769D', 'stroke-width': 10, 'stroke-linecap': 'round' }, rods);
    const cRod = el('line', { stroke: '#D7DBEE', 'stroke-width': 6, 'stroke-linecap': 'round' }, rods);
    const cross = el('rect', { width: 16, height: 12, rx: 3, fill: '#8D93B5' }, rods);
    const pins = [el('circle', { r: 4, fill: GOLD_DK }, rods), el('circle', { r: 4, fill: GOLD_DK }, rods)];
    // buffer beam + cowcatcher
    el('rect', { x: 296, y: -60, width: 60, height: 26, rx: 6, fill: P.beam, stroke: shade(P.beam, -0.3), 'stroke-width': 2 }, gear);
    el('rect', { x: 354, y: -56, width: 10, height: 8, rx: 2, fill: METAL }, gear);
    el('rect', { x: 362, y: -60, width: 6, height: 16, rx: 2.5, fill: '#5A618C' }, gear);
    el('path', { d: 'M300,-34 L354,-34 L372,-4 L300,-4 Z', fill: METAL, stroke: '#22263F', 'stroke-width': 2, 'stroke-linejoin': 'round' }, gear);
    [314, 328, 342, 356].forEach(x => el('line', { x1: x, y1: -32, x2: x + (x - 300) * 0.25, y2: -6, stroke: '#6A7199', 'stroke-width': 3 }, gear));

    const st = {
      px: 0, angle: 0, dist: 0, idle: 0.6 + Math.random(), blink: 1 + Math.random() * 2, blinkT: -1,
      lx: 0, ly: 0, tlx: 0.3, tly: 0, wanderT: 0, lookPt: null,
      expr: 'smile', exprT: 0, shakeT: 0, accel: 0, lastVel: 0,
      bob: new Spring(0, 220, 10), tilt: new Spring(0, 140, 9), hop: new Spring(0, 260, 13),
      chim: new Spring(1, 300, 12), badge: new Spring(1, 260, 10), browY: 0, browR: 0, eyeS: 1,
    };
    const api = {
      root: rootG, type, palette: P, driver, x: 0, vel: 0, length: 372,
      onPuff: null, onChuff: null,
      anchors: { chimney: chimTip, whistle: whistleTip, face: faceWrap, badge },
      expr(name, hold = 0) { st.expr = name; st.exprT = hold; applyExpr(); },
      lookAt(x, y) { st.lookPt = x == null ? null : { x, y }; },
      shake() { st.shakeT = 0.75; api.expr('oh', 1.1); driver && driver.shake(); },
      hop(power = 1) { st.hop.kick(-420 * power); },
      bump(power = 1) { st.bob.kick(140 * power); st.tilt.kick(-20 * power); },
      pulseBadge() { st.badge.kick(9); },
      whistle() {
        st.chim.kick(-4); api.expr('grin', 1.3); st.badge.kick(6);
        if (api.onPuff) { const p = stagePoint(whistleTip); if (p) api.onPuff(p.x, p.y, 1.2, 'whistle'); }
      },
      puff(power = 0.5) {
        st.chim.kick(-2.5 - power * 3);
        if (api.onPuff) { const p = stagePoint(chimTip); if (p) api.onPuff(p.x, p.y, power, 'chimney'); }
      },
      teleport(dx) { api.x += dx; st.px += dx; },
      sync() { st.px = api.x; },
      update(dt, t) {
        const dx = api.x - st.px; st.px = api.x;
        const v = dx / Math.max(dt, 1e-4);
        api.vel = lerp(api.vel, v, Math.min(1, dt * 10));
        const acc = (api.vel - st.lastVel) / Math.max(dt, 1e-4); st.lastVel = api.vel;
        st.accel = lerp(st.accel, acc, Math.min(1, dt * 6));
        st.angle += dx / 34;
        const speed = Math.abs(api.vel);
        // chuffs: 4 per wheel turn while moving, gentle idle puffs at rest
        if (speed > 6) {
          st.dist += Math.abs(dx);
          if (st.dist > (34 * Math.PI) / 2) { st.dist = 0; const pw = clamp(speed / 700, 0.25, 1); api.puff(pw); api.onChuff && api.onChuff(pw); st.bob.kick(30 * pw); }
        } else {
          st.idle -= dt;
          if (st.idle <= 0) { st.idle = 1.3 + Math.random() * 1.2; api.puff(0.12); }
        }
        // body
        const moving = clamp(speed / 220, 0, 1);
        const by = st.bob.step(dt);
        const bob = Math.sin(t * 2.4) * 1.3 * (1 - moving) + Math.sin(st.angle * 2) * 2 * moving + by;
        st.tilt.t = clamp(-st.accel / 900, -2.2, 2.2);
        const tilt = st.tilt.step(dt);
        const hop = st.hop.step(dt);
        sa(whole, 'transform', `translate(${api.x.toFixed(1)},${hop.toFixed(1)})`);
        sa(body, 'transform', `translate(0,${bob.toFixed(1)}) rotate(${tilt.toFixed(2)},180,-60)`);
        const cs = st.chim.step(dt);
        sa(chim, 'transform', `translate(218,-170) scale(${(1 + (1 - cs) * 0.5).toFixed(2)},${cs.toFixed(2)}) translate(-218,170)`);
        const bs = st.badge.step(dt);
        sa(badgeIn, 'transform', `scale(${bs.toFixed(2)}) rotate(${((bs - 1) * 60).toFixed(1)})`);
        // wheels + rods (only when the wheels actually turned)
        const a = st.angle;
        if (a !== st.drawnAngle) { st.drawnAngle = a;
        wD1.set(a); wD2.set(a); wP.set(a * 34 / 21);
        const pr = 17, ca = Math.cos(a) * pr, sn = Math.sin(a) * pr;
        const p1x = 62 + ca, p1y = -34 + sn, p2x = 146 + ca, p2y = -34 + sn;
        const yc = -52, L = 96, xc = p2x + Math.sqrt(L * L - (yc - p2y) * (yc - p2y));
        [cRodBack, cRod].forEach(l => { l.setAttribute('x1', p1x.toFixed(2)); l.setAttribute('y1', p1y.toFixed(2)); l.setAttribute('x2', p2x.toFixed(2)); l.setAttribute('y2', p2y.toFixed(2)); });
        mainRod.setAttribute('x1', p2x.toFixed(2)); mainRod.setAttribute('y1', p2y.toFixed(2));
        mainRod.setAttribute('x2', xc.toFixed(2)); mainRod.setAttribute('y2', yc);
        cross.setAttribute('x', (xc - 8).toFixed(2)); cross.setAttribute('y', yc - 6);
        pins[0].setAttribute('cx', p1x.toFixed(2)); pins[0].setAttribute('cy', p1y.toFixed(2));
        pins[1].setAttribute('cx', p2x.toFixed(2)); pins[1].setAttribute('cy', p2y.toFixed(2));
        }
        // face: look
        if (st.lookPt) {
          const fc = stagePoint(faceWrap);
          if (fc) { st.tlx = clamp((st.lookPt.x - fc.x) / 260, -1, 1); st.tly = clamp((st.lookPt.y - fc.y) / 220, -1, 1); }
        } else {
          st.wanderT -= dt;
          if (st.wanderT <= 0) { st.wanderT = 1.4 + Math.random() * 2.4; st.tlx = Math.random() * 1.4 - 0.4; st.tly = Math.random() * 0.9 - 0.45; }
        }
        st.lx = lerp(st.lx, st.tlx, Math.min(1, dt * 9)); st.ly = lerp(st.ly, st.tly, Math.min(1, dt * 9));
        // blink
        st.blink -= dt;
        if (st.blink < 0) { st.blinkT = 0; st.blink = Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 3; }
        let bk = 0;
        if (st.blinkT >= 0) { st.blinkT += dt; bk = Math.sin(Math.min(1, st.blinkT / 0.17) * Math.PI); if (st.blinkT > 0.17) st.blinkT = -1; }
        eyes.forEach(e => {
          sa(e.open, 'transform', `translate(${(st.lx * 1.6).toFixed(1)},${(st.ly * 1.2).toFixed(1)}) scale(${st.eyeS.toFixed(2)},${(st.eyeS * (1 - bk * 0.92)).toFixed(2)})`);
          sa(e.pupil, 'transform', `translate(${(st.lx * 4.6).toFixed(1)},${(st.ly * 5.6).toFixed(1)})`);
        });
        // expression timer
        if (st.exprT > 0) { st.exprT -= dt; if (st.exprT <= 0) { st.expr = 'smile'; applyExpr(); } }
        brows.forEach((b, i) => sa(b, 'transform', `translate(0,${st.browY}) rotate(${(i ? -st.browR : st.browR)})`));
        // head shake
        let fr = 0;
        if (st.shakeT > 0) { st.shakeT -= dt; fr = Math.sin(st.shakeT * 34) * 9 * (st.shakeT / 0.75); }
        sa(face, 'transform', `rotate(${fr.toFixed(1)}) translate(${(st.lx * 2).toFixed(1)},${(st.ly * 1.5).toFixed(1)})`);
        driver && driver.update(dt, t);
      },
    };
    function applyExpr() {
      const e = st.expr;
      Object.keys(mouths).forEach(k => mouths[k].setAttribute('display', 'none'));
      const show = { smile: 'smile', grin: 'grin', oh: 'oh', worry: 'worry', go: 'smile' }[e] || 'smile';
      mouths[show].setAttribute('display', 'inline');
      const happy = e === 'grin';
      eyes.forEach(x => { x.open.setAttribute('display', happy ? 'none' : 'inline'); x.happy.setAttribute('display', happy ? 'inline' : 'none'); });
      st.browY = { grin: -5, oh: -7, worry: -2, go: 2 }[e] || 0;
      st.browR = { worry: 14, go: -12 }[e] || 0;
      st.eyeS = { oh: 1.14, worry: 0.95 }[e] || 1;
    }
    applyExpr();
    return api;
  }

  /* ------------------------------------------------------------------ *
   * Wagon (open gondola). Local x 0…width, y=0 rail top.
   * Cargo anchor at (width/2, −74): put a crate/food there.
   * ------------------------------------------------------------------ */
  function createWagon(opts = {}) {
    const type = opts.type || 'plus';
    const P = Object.assign({}, PALETTES[type], opts.palette || {});
    const W = opts.width || 170;
    const id = uid('wag');
    const rootG = G(null, { class: 'tk-wagon' });
    const defs = el('defs', null, rootG);
    const gBody = lin(defs, id + 'b', [[0, P.light], [0.35, P.main], [1, P.dark]]);
    const gMetal = lin(defs, id + 'm', [[0, '#5A618C'], [1, '#2A2F4C']]);
    const whole = G(rootG);
    el('rect', { x: 8, y: -50, width: W - 16, height: 20, rx: 7, fill: gMetal }, whole);
    el('rect', { x: -6, y: -45, width: 16, height: 8, rx: 4, fill: METAL }, whole);
    el('rect', { x: W - 10, y: -45, width: 16, height: 8, rx: 4, fill: METAL }, whole);
    const wl = wheel(whole, 32, -19, 19, P.wheel);
    const wr = wheel(whole, W - 32, -19, 19, P.wheel);
    const body = G(whole);
    // slot (shows where the crate goes)
    const slot = G(body);
    const slotRect = el('rect', { x: 14, y: -162, width: W - 28, height: 84, rx: 16, fill: '#fff', 'fill-opacity': 0.22, stroke: '#fff', 'stroke-width': 4, 'stroke-dasharray': '12 9', 'stroke-linecap': 'round' }, slot);
    const slotNum = el('text', { x: W / 2, y: -108, 'text-anchor': 'middle', 'font-family': 'Fredoka, Nunito, system-ui, sans-serif', 'font-weight': 700, 'font-size': 34, fill: '#fff', 'fill-opacity': 0.85 }, slot);
    if (opts.label != null) slotNum.textContent = opts.label;
    const cargo = G(body, { transform: `translate(${W / 2},-74)` });
    el('path', { d: rr(4, -92, W - 8, 48, 11), fill: gBody, stroke: P.deep, 'stroke-width': 3 }, body);
    for (let x = 30; x < W - 14; x += 30) el('line', { x1: x, y1: -86, x2: x, y2: -50, stroke: P.deep, 'stroke-opacity': 0.22, 'stroke-width': 2.5 }, body);
    el('rect', { x: 0, y: -96, width: W, height: 11, rx: 5.5, fill: P.deep }, body);
    el('rect', { x: 10, y: -66, width: W - 20, height: 4, rx: 2, fill: GOLD, opacity: 0.9 }, body);
    el('rect', { x: 12, y: -84, width: W - 24, height: 5, rx: 2.5, fill: '#fff', opacity: 0.3 }, body);
    const st = { px: 0, angle: 0, bob: new Spring(0, 240, 9), slot: 'idle', slotPulse: 0 };
    const api = {
      root: rootG, width: W, type, cargo, x: 0, vx: 0, rel: 0, coupled: false,
      slotCenter: { x: W / 2, y: -120 }, cargoAnchor: { x: W / 2, y: -74 },
      setSlot(state) { // idle | hover | special | hint | filled
        st.slot = state;
        slot.setAttribute('display', state === 'filled' ? 'none' : 'inline');
        const c = { idle: '#fff', hover: '#FFE36B', special: '#FFE36B', hint: '#FFE36B' }[state] || '#fff';
        slotRect.setAttribute('stroke', c);
        slotRect.setAttribute('fill', state === 'hover' ? '#FFE36B' : '#fff');
        slotRect.setAttribute('fill-opacity', state === 'hover' ? 0.35 : 0.22);
        slotNum.setAttribute('fill', c);
      },
      bump(p = 1) { st.bob.kick(-120 * p); },
      teleport(dx) { api.x += dx; st.px += dx; },
      sync() { st.px = api.x; },
      update(dt, t) {
        const dx = api.x - st.px; st.px = api.x;
        st.angle += dx / 19;
        wl.set(st.angle); wr.set(st.angle);
        const b = st.bob.step(dt) + Math.sin(st.angle * 2 + W) * Math.min(1.6, Math.abs(dx) * 0.4);
        sa(whole, 'transform', `translate(${api.x.toFixed(1)},0)`);
        sa(body, 'transform', `translate(0,${b.toFixed(1)})`);
        if (st.slot === 'hint' || st.slot === 'special') {
          sa(slotRect, 'stroke-dashoffset', ((t * 30) % 42).toFixed(0));
          sa(slot, 'opacity', (0.75 + Math.sin(t * 6) * 0.25).toFixed(2));
        } else sa(slot, 'opacity', '1');
      },
    };
    return api;
  }

  /* ------------------------------------------------------------------ *
   * Word crate. Origin = bottom centre. Height 84.
   * ------------------------------------------------------------------ */
  const _mc = document.createElement('canvas').getContext('2d');
  const CRATE_FONT = '600 44px Fredoka, Nunito, system-ui, sans-serif';
  function measure(text, font = CRATE_FONT) { _mc.font = font; return _mc.measureText(text).width; }
  function createCrate(opts = {}) {
    const text = opts.text || 'word';
    const special = !!opts.special;
    const tw = measure(text);
    const w = Math.max(108, Math.round(tw + 62)), h = 84;
    const id = uid('crate');
    const rootG = G(null, { class: 'tk-crate' });
    const defs = el('defs', null, rootG);
    const gWood = lin(defs, id + 'w', special ? [[0, '#FFD56B'], [1, '#F0A92E']] : [[0, '#F5BE77'], [1, '#D98E3E']]);
    const shadow = el('ellipse', { cx: 0, cy: 3, rx: w * 0.46, ry: 9, fill: '#3A2A50', opacity: 0.18 }, rootG);
    const inner = G(rootG);
    const stroke = special ? '#C98510' : '#9A5A22';
    el('rect', { x: -w / 2, y: -h, width: w, height: h, rx: 14, fill: gWood, stroke, 'stroke-width': 3 }, inner);
    [-h * 0.66, -h * 0.33].forEach(y => el('line', { x1: -w / 2 + 4, y1: y, x2: w / 2 - 4, y2: y, stroke: stroke, 'stroke-opacity': 0.35, 'stroke-width': 2 }, inner));
    el('rect', { x: -w / 2 + 6, y: -h + 6, width: 11, height: h - 12, rx: 4, fill: stroke, opacity: 0.28 }, inner);
    el('rect', { x: w / 2 - 17, y: -h + 6, width: 11, height: h - 12, rx: 4, fill: stroke, opacity: 0.28 }, inner);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => el('circle', { cx: sx * (w / 2 - 11.5), cy: -h / 2 + sy * (h / 2 - 11), r: 3, fill: '#6E4218', opacity: 0.6 }, inner));
    el('rect', { x: -w / 2 + 5, y: -h + 4, width: w - 10, height: 6, rx: 3, fill: '#fff', opacity: 0.4 }, inner);
    const label = el('rect', { x: -tw / 2 - 15, y: -h + 13, width: tw + 30, height: 58, rx: 13, fill: special ? '#FFF6C9' : '#FFF9EE', stroke: special ? '#E2B21C' : '#E8D2AE', 'stroke-width': 2.5 }, inner);
    const txt = el('text', { x: 0, y: -h + 57, 'text-anchor': 'middle', 'font-family': 'Fredoka, Nunito, system-ui, sans-serif', 'font-weight': 600, 'font-size': 44, fill: INK }, inner);
    txt.textContent = text;
    return {
      root: rootG, inner, shadow, label, text: txt, width: w, height: h, word: text, special,
      setShadow(on) { shadow.setAttribute('display', on ? 'inline' : 'none'); },
      highlight(color) { label.setAttribute('fill', color || (special ? '#FFF6C9' : '#FFF9EE')); },
    };
  }

  /* ------------------------------------------------------------------ *
   * Track (ballast, sleepers, rail). y=0 is rail top.
   * ------------------------------------------------------------------ */
  function createTrack(opts = {}) {
    const from = opts.from ?? -3000, to = opts.to ?? 6000;
    const id = uid('trk');
    const rootG = G(null, { class: 'tk-track' });
    const defs = el('defs', null, rootG);
    const gBal = lin(defs, id + 'b', [[0, '#D7C6AA'], [1, '#A99377']]);
    const pat = el('pattern', { id: id + 's', width: 46, height: 20, patternUnits: 'userSpaceOnUse', x: 0, y: 4 }, defs);
    el('rect', { x: 6, y: 0, width: 32, height: 11, rx: 3, fill: '#8C5B3B' }, pat);
    el('rect', { x: 6, y: 0, width: 32, height: 3, rx: 1.5, fill: '#B07A52' }, pat);
    el('path', { d: `M${from},10 L${to},10 L${to},34 L${from},34 Z`, fill: gBal }, rootG);
    el('rect', { x: from, y: 10, width: to - from, height: 3, fill: '#fff', opacity: 0.25 }, rootG);
    el('rect', { x: from, y: 4, width: to - from, height: 11, fill: `url(#${id}s)` }, rootG);
    el('rect', { x: from, y: 0, width: to - from, height: 7, fill: '#6E7598' }, rootG);
    el('rect', { x: from, y: 0, width: to - from, height: 2, fill: '#D5D9EC' }, rootG);
    return { root: rootG };
  }

  /* ------------------------------------------------------------------ *
   * Signpost: round sign board + word plank. Origin on the ground.
   * ------------------------------------------------------------------ */
  function createSignpost(opts = {}) {
    const type = opts.type || 'plus';
    const P = PALETTES[type];
    const id = uid('sp');
    const rootG = G(null, { class: 'tk-signpost' });
    const defs = el('defs', null, rootG);
    const gMetal = lin(defs, id + 'm', [[0, '#7A82AE'], [0.5, '#4A5180'], [1, '#2E3456']], 0, 0, 1, 0);
    const pole = opts.pole || 244;
    el('rect', { x: -7, y: 8 - pole, width: 14, height: pole - 8, rx: 7, fill: gMetal }, rootG);
    el('rect', { x: -24, y: -12, width: 48, height: 15, rx: 7, fill: METAL }, rootG);
    const swing = G(rootG, { transform: `translate(0,${-pole})` });
    const board = G(swing);
    el('circle', { r: 54, fill: P.main, stroke: P.deep, 'stroke-width': 5 }, board);
    el('circle', { r: 44, fill: '#fff' }, board);
    signShape(board, type, P.dark, 1.75);
    el('path', { d: 'M-36,-22 A42,42 0 0 1 -6,-42', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.9 }, board);
    let word = null;
    if (opts.word) {
      const plank = G(rootG, { transform: `translate(0,${-(pole - 98)})` });
      el('rect', { x: -74, y: -28, width: 148, height: 56, rx: 16, fill: '#FFF9EE', stroke: P.deep, 'stroke-width': 4 }, plank);
      word = el('text', { x: 0, y: 13, 'text-anchor': 'middle', 'font-family': 'Fredoka, Nunito, system-ui, sans-serif', 'font-weight': 700, 'font-size': 38, fill: P.dark }, plank);
      word.textContent = opts.word;
    }
    const sp = new Spring(0, 90, 4);
    return {
      root: rootG,
      wobble(p = 1) { sp.kick(60 * p); },
      update(dt) { const a = sp.step(dt); sa(board, 'transform', `rotate(${a.toFixed(1)},0,-50)`); },
    };
  }

  /* ------------------------------------------------------------------ *
   * Station platform (perspective tiles, safety line, lamps). Origin top-left of edge.
   * ------------------------------------------------------------------ */
  function createPlatform(opts = {}) {
    const W = opts.width || 1600, H = opts.height || 330;
    const id = uid('pf');
    const rootG = G(null, { class: 'tk-platform' });
    const defs = el('defs', null, rootG);
    const gTop = lin(defs, id + 't', [[0, '#F6EBDA'], [1, '#E6D2B8']]);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: gTop }, rootG);
    const vx = W / 2, vy = -900;
    const clip = el('clipPath', { id: id + 'c' }, defs);
    el('rect', { x: 0, y: 0, width: W, height: H }, clip);
    const lines = G(rootG, { stroke: '#D4BFA3', 'stroke-width': 2, opacity: 0.7, 'clip-path': `url(#${id}c)` });
    for (let x = -800; x <= W + 800; x += 150) {
      const t0 = (22 - vy) / (H - vy);
      el('line', { x1: vx + (x - vx) * t0, y1: 22, x2: x, y2: H }, lines);
    }
    let y = 22, step = 40;
    while (y < H) { el('line', { x1: 0, y1: y, x2: W, y2: y }, lines); step *= 1.28; y += step; }
    el('rect', { x: 0, y: 0, width: W, height: 9, fill: '#CDBA9F' }, rootG);
    el('rect', { x: 0, y: 9, width: W, height: 14, fill: '#FFD84D' }, rootG);
    const dots = G(rootG, { fill: '#F0B92A' });
    for (let x = 8; x < W; x += 22) el('circle', { cx: x, cy: 16, r: 2.6 }, dots);
    el('rect', { x: 0, y: 23, width: W, height: 4, fill: '#000', opacity: 0.06 }, rootG);
    // lamps
    const lampGlows = [];
    (opts.lamps || [54, W - 54]).forEach(x => {
      const g = G(rootG, { transform: `translate(${x},150)` });
      const glow = el('circle', { cx: 0, cy: -232, r: 70, fill: rad(defs, uid('lg'), [[0, '#FFF4B0', 0.9], [1, '#FFF4B0', 0]]) }, g);
      lampGlows.push(glow);
      el('rect', { x: -6, y: -220, width: 12, height: 226, rx: 6, fill: '#3A4066' }, g);
      el('rect', { x: -18, y: 0, width: 36, height: 12, rx: 6, fill: '#3A4066' }, g);
      el('path', { d: 'M-20,-226 L20,-226 L14,-252 L-14,-252 Z', fill: '#FFE89A', stroke: '#3A4066', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M-24,-252 L24,-252 L0,-270 Z', fill: '#3A4066', 'stroke-linejoin': 'round', stroke: '#3A4066', 'stroke-width': 4 }, g);
    });
    return { root: rootG, update() {} }; // static: lamp glow does not pulse (keeps tablets fast)
  }

  /* ------------------------------------------------------------------ *
   * Food icons (kawaii). Box −50…50, origin centre.
   * potatoes fruit pasta cheese vegetables sausages meat juice popcorn apples
   * ------------------------------------------------------------------ */
  function kawaii(g, x, y, s = 1, mood = 'happy') {
    const f = G(g, { transform: `translate(${x},${y}) scale(${s})` });
    if (mood === 'happy') {
      [-7, 7].forEach(ex => {
        el('ellipse', { cx: ex, cy: 0, rx: 2.7, ry: 3.4, fill: INK }, f);
        el('circle', { cx: ex - 0.9, cy: -1.2, r: 1.1, fill: '#fff' }, f);
      });
    } else {
      [-7, 7].forEach(ex => el('path', { d: `M${ex - 3},1 Q${ex},-3 ${ex + 3},1`, fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, f));
    }
    el('path', { d: 'M-3.2,4 Q0,7.5 3.2,4', fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, f);
    el('ellipse', { cx: -12, cy: 4.5, rx: 3.6, ry: 2.2, fill: '#FF8FA3', opacity: 0.7 }, f);
    el('ellipse', { cx: 12, cy: 4.5, rx: 3.6, ry: 2.2, fill: '#FF8FA3', opacity: 0.7 }, f);
    return f;
  }
  const FOODS = {
    potatoes(g, d) {
      const gp = lin(d, uid('p'), [[0, '#EDBB7A'], [1, '#C1843F']]);
      const back = G(g, { transform: 'translate(16,-10) rotate(14)' });
      el('path', { d: 'M-24,-2 C-24,-18 -8,-24 6,-22 C22,-20 28,-6 25,7 C22,20 6,25 -8,23 C-22,21 -24,10 -24,-2 Z', fill: gp, stroke: '#8F5A26', 'stroke-width': 2.5 }, back);
      [[-8, -10], [10, 4], [-2, 12]].forEach(([x, y]) => el('ellipse', { cx: x, cy: y, rx: 2.4, ry: 1.6, fill: '#9A6430' }, back));
      kawaii(back, 0, 0, 0.8, 'sleepy');
      const fr = G(g, { transform: 'translate(-10,10) rotate(-6)' });
      el('path', { d: 'M-32,-2 C-32,-22 -12,-30 6,-28 C26,-26 34,-10 31,6 C27,23 8,30 -10,28 C-28,26 -32,14 -32,-2 Z', fill: gp, stroke: '#8F5A26', 'stroke-width': 2.5 }, fr);
      el('path', { d: 'M-22,-16 Q-10,-24 4,-23', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.5 }, fr);
      [[-20, 14], [18, -14], [22, 12]].forEach(([x, y]) => el('ellipse', { cx: x, cy: y, rx: 2.6, ry: 1.7, fill: '#9A6430' }, fr));
      kawaii(fr, 0, 0, 1);
    },
    fruit(g, d) {
      const go = rad(d, uid('o'), [[0, '#FFC46B'], [1, '#FF8A1C']], 0.35, 0.35, 0.7);
      const og = G(g, { transform: 'translate(20,-14)' });
      el('circle', { r: 22, fill: go, stroke: '#E06A0A', 'stroke-width': 2.2 }, og);
      [[-8, -6], [6, -10], [10, 6], [-4, 8], [0, -1]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 1.1, fill: '#E06A0A', opacity: 0.5 }, og));
      el('path', { d: 'M0,-22 Q8,-32 18,-28 Q10,-20 0,-22 Z', fill: '#4CC46A', stroke: '#2E9A4A', 'stroke-width': 1.5 }, og);
      kawaii(og, 0, 2, 0.75, 'sleepy');
      const ga = rad(d, uid('a'), [[0, '#FF8A8A'], [0.7, '#F03E4A'], [1, '#C42A36']], 0.35, 0.3, 0.75);
      const ap = G(g, { transform: 'translate(-12,10)' });
      el('path', { d: 'M0,-20 C-10,-30 -32,-26 -32,-2 C-32,18 -16,30 -6,28 C-2,27 2,27 6,28 C16,30 32,18 32,-2 C32,-26 10,-30 0,-20 Z', fill: ga, stroke: '#A8202C', 'stroke-width': 2.5 }, ap);
      el('path', { d: 'M0,-20 Q1,-30 6,-36', fill: 'none', stroke: '#7A4A22', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, ap);
      el('path', { d: 'M4,-30 Q16,-40 26,-32 Q16,-24 4,-30 Z', fill: '#5CD27A', stroke: '#2E9A4A', 'stroke-width': 1.8 }, ap);
      el('ellipse', { cx: -18, cy: -10, rx: 5, ry: 8, fill: '#fff', opacity: 0.45, transform: 'rotate(25,-18,-10)' }, ap);
      kawaii(ap, 0, 2, 1);
    },
    apples(g, d) { FOODS.fruit(g, d); },
    pasta(g, d) {
      const gb = lin(d, uid('b'), [[0, '#9CCBFF'], [1, '#5C9BEF']]);
      el('path', { d: 'M18,-30 L36,-54', stroke: '#B9BFDB', 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
      [-4, 0, 4].forEach(o => el('path', { d: `M${36 + o},-54 L${40 + o},-62`, stroke: '#B9BFDB', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g));
      el('path', { d: 'M-36,2 Q-32,-28 0,-30 Q32,-28 36,2 Z', fill: '#FFE08A', stroke: '#E8B23C', 'stroke-width': 2 }, g);
      ['M-30,-4 Q-24,-18 -14,-8 Q-6,0 2,-14 Q10,-26 18,-10 Q24,0 30,-8', 'M-26,-14 Q-16,-26 -6,-18 Q4,-10 12,-22 Q18,-28 26,-16', 'M-20,-2 Q-12,-12 -2,-4 Q8,4 16,-6'].forEach(p => el('path', { d: p, fill: 'none', stroke: '#F2BE3E', 'stroke-width': 3, 'stroke-linecap': 'round' }, g));
      el('path', { d: 'M-15,-23 Q0,-35 15,-23 Q10,-13 0,-15 Q-10,-13 -15,-23 Z', fill: '#F0533E', stroke: '#C2341F', 'stroke-width': 1.6 }, g);
      el('circle', { cx: -4, cy: -24, r: 4.5, fill: '#9A4A2A' }, g);
      el('circle', { cx: 6, cy: -21, r: 4, fill: '#9A4A2A' }, g);
      el('ellipse', { cx: -4, cy: -32, rx: 4, ry: 2, fill: '#5CD27A' }, g);
      el('path', { d: 'M-42,0 L42,0 Q40,32 0,36 Q-40,32 -42,0 Z', fill: gb, stroke: '#3D78D0', 'stroke-width': 2.5 }, g);
      el('ellipse', { cx: 0, cy: 0, rx: 42, ry: 6, fill: '#BFE0FF', stroke: '#3D78D0', 'stroke-width': 2.5 }, g);
      el('path', { d: 'M-34,10 Q-30,24 -16,30', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.5, 'stroke-linecap': 'round' }, g);
      kawaii(g, 0, 17, 1);
    },
    rice(g, d) {
      const gb = lin(d, uid('rb'), [[0, '#FF8FA8'], [1, '#E2547A']]);
      el('path', { d: 'M14,-20 L44,-52', stroke: '#B07A52', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M22,-16 L50,-42', stroke: '#C98B5E', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, g);
      const mound = G(g);
      [[-26, -2, 15], [-12, -14, 17], [6, -18, 17], [22, -8, 15], [-2, -4, 18], [30, 0, 10], [-34, 2, 9]].forEach(([x, y, r]) => el('circle', { cx: x, cy: y, r, fill: '#FFFFFF', stroke: '#E3E7F3', 'stroke-width': 2 }, mound));
      [[-22, -8, 20], [-10, -22, -30], [4, -12, 10], [14, -24, 60], [24, -10, -20], [-4, -28, 40], [10, -4, -45], [-28, -14, 70], [30, -4, 15], [-14, -2, -10]].forEach(([x, y, a]) => el('ellipse', { cx: x, cy: y, rx: 3.2, ry: 1.6, fill: '#E6E9F5', transform: `rotate(${a},${x},${y})` }, mound));
      el('ellipse', { cx: -10, cy: -24, rx: 7, ry: 3, fill: '#fff', opacity: 0.9 }, mound);
      el('path', { d: 'M-42,0 L42,0 Q40,32 0,36 Q-40,32 -42,0 Z', fill: gb, stroke: '#B83A5E', 'stroke-width': 2.5 }, g);
      el('ellipse', { cx: 0, cy: 0, rx: 42, ry: 6, fill: '#FFD1DD', stroke: '#B83A5E', 'stroke-width': 2.5 }, g);
      el('path', { d: 'M-30,14 Q0,22 30,14', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.55, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M-34,8 Q-30,22 -18,28', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.5, 'stroke-linecap': 'round' }, g);
      kawaii(g, 0, 20, 1);
    },
    cheese(g, d) {
      const gc = lin(d, uid('c'), [[0, '#FFE170'], [1, '#FFC52E']]);
      el('path', { d: 'M-42,6 L42,-16 L42,28 Q42,32 38,32 L-38,32 Q-42,32 -42,28 Z', fill: gc, stroke: '#D9961A', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M-42,6 L42,-16 L26,-34 Z', fill: '#FFEC9E', stroke: '#D9961A', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
      [[26, 0, 6, 5], [30, 20, 4, 3.5], [-32, 22, 4, 3.2], [10, 24, 3, 2.5]].forEach(([x, y, rx, ry]) => el('ellipse', { cx: x, cy: y, rx, ry, fill: '#E9AB22' }, g));
      el('ellipse', { cx: 18, cy: -22, rx: 4.5, ry: 2, fill: '#F2C24A' }, g);
      el('ellipse', { cx: 0, cy: -16, rx: 3, ry: 1.4, fill: '#F2C24A' }, g);
      kawaii(g, -6, 14, 1);
    },
    vegetables(g, d) {
      const gk = lin(d, uid('k'), [[0, '#FFA34D'], [1, '#F07214']], 0, 0, 1, 0);
      const br = G(g, { transform: 'translate(20,2)' });
      el('path', { d: 'M-8,6 L8,6 L6,34 Q0,37 -6,34 Z', fill: '#A6E08A', stroke: '#5FAE4A', 'stroke-width': 2 }, br);
      [[-13, -4, 13], [13, -4, 13], [0, -14, 15], [0, 0, 12]].forEach(([x, y, r]) => el('circle', { cx: x, cy: y, r, fill: '#3FAF5A', stroke: '#2A8A42', 'stroke-width': 2 }, br));
      [[-14, -8], [10, -12], [2, -20], [14, 0], [-6, 2]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 2.2, fill: '#2A8A42', opacity: 0.6 }, br));
      kawaii(br, 0, 18, 0.7, 'sleepy');
      const ca = G(g, { transform: 'translate(-18,4) rotate(-14)' });
      ['M-2,-24 Q-14,-40 -20,-34', 'M0,-24 Q0,-44 4,-46', 'M2,-24 Q12,-40 18,-36'].forEach(p => el('path', { d: p, fill: 'none', stroke: '#45B85E', 'stroke-width': 5, 'stroke-linecap': 'round' }, ca));
      el('path', { d: 'M-14,-24 Q0,-30 14,-24 L3,36 Q0,40 -3,36 Z', fill: gk, stroke: '#D35E0E', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, ca);
      [[-10, -10, -2, -10], [4, 0, 9, 0], [-6, 14, -1, 14]].forEach(([a, b, c, e]) => el('line', { x1: a, y1: b, x2: c, y2: e, stroke: '#D35E0E', 'stroke-width': 2, 'stroke-linecap': 'round' }, ca));
      kawaii(ca, 0, -10, 0.75);
    },
    sausages(g, d) {
      const gs = lin(d, uid('s'), [[0, '#F29A7C'], [1, '#C0583F']]);
      el('ellipse', { cx: 0, cy: 26, rx: 46, ry: 11, fill: '#fff', stroke: '#D8DDF0', 'stroke-width': 2.5 }, g);
      el('ellipse', { cx: 0, cy: 24, rx: 34, ry: 6, fill: '#EEF1FB' }, g);
      const s2 = G(g, { transform: 'translate(10,-8) rotate(-24)' });
      el('rect', { x: -6, y: -12, width: 44, height: 24, rx: 12, fill: gs, stroke: '#9A3E2A', 'stroke-width': 2.2 }, s2);
      el('path', { d: 'M4,-6 L28,-6', stroke: '#fff', 'stroke-width': 3, opacity: 0.45, 'stroke-linecap': 'round' }, s2);
      const s1 = G(g, { transform: 'translate(-12,10) rotate(-8)' });
      el('rect', { x: -32, y: -13, width: 48, height: 26, rx: 13, fill: gs, stroke: '#9A3E2A', 'stroke-width': 2.2 }, s1);
      el('path', { d: 'M-22,-7 L2,-7', stroke: '#fff', 'stroke-width': 3, opacity: 0.45, 'stroke-linecap': 'round' }, s1);
      el('path', { d: 'M14,-4 Q20,-10 22,-20', fill: 'none', stroke: '#E8D2AE', 'stroke-width': 3, 'stroke-linecap': 'round' }, s1);
      kawaii(s1, -8, 1, 0.85);
    },
    meat(g, d) {
      const gm = rad(d, uid('m'), [[0, '#EE8068'], [1, '#B8402E']], 0.4, 0.35, 0.7);
      const bone = G(g, { transform: 'translate(20,-14) rotate(-35)' });
      el('rect', { x: -6, y: -5, width: 30, height: 10, rx: 5, fill: '#FFF6E6', stroke: '#D9C6A4', 'stroke-width': 2 }, bone);
      el('circle', { cx: 26, cy: -6, r: 7, fill: '#FFF6E6', stroke: '#D9C6A4', 'stroke-width': 2 }, bone);
      el('circle', { cx: 26, cy: 6, r: 7, fill: '#FFF6E6', stroke: '#D9C6A4', 'stroke-width': 2 }, bone);
      el('path', { d: 'M-38,10 C-42,-16 -16,-32 8,-24 C26,-18 28,2 16,16 C4,30 -32,32 -38,10 Z', fill: gm, stroke: '#F6C7A8', 'stroke-width': 5 }, g);
      el('path', { d: 'M-38,10 C-42,-16 -16,-32 8,-24 C26,-18 28,2 16,16 C4,30 -32,32 -38,10 Z', fill: 'none', stroke: '#9A3426', 'stroke-width': 1.5 }, g);
      el('path', { d: 'M-28,-8 Q-18,-20 -4,-20', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.45, 'stroke-linecap': 'round' }, g);
      kawaii(g, -10, 4, 1);
    },
    juice(g, d) {
      el('path', { d: 'M8,-32 L8,-50 Q8,-56 14,-58 L24,-60', fill: 'none', stroke: '#FF5C8A', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M18,-28 L30,-36 L30,24 L18,32 Z', fill: '#E8901A', stroke: '#B86A0A', 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M-24,-28 L-12,-36 L30,-36 L18,-28 Z', fill: '#FFD27A', stroke: '#B86A0A', 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
      el('rect', { x: -24, y: -28, width: 42, height: 60, rx: 3, fill: '#FFB938', stroke: '#B86A0A', 'stroke-width': 2 }, g);
      el('rect', { x: -24, y: 4, width: 42, height: 22, fill: '#fff', opacity: 0.9 }, g);
      el('circle', { cx: -3, cy: 15, r: 9, fill: '#FF8C1A', stroke: '#E06A0A', 'stroke-width': 1.5 }, g);
      [0, 60, 120].forEach(a => el('line', { x1: -3 - 7 * Math.cos(a * Math.PI / 180), y1: 15 - 7 * Math.sin(a * Math.PI / 180), x2: -3 + 7 * Math.cos(a * Math.PI / 180), y2: 15 + 7 * Math.sin(a * Math.PI / 180), stroke: '#FFE1B0', 'stroke-width': 1.4 }, g));
      el('rect', { x: -20, y: -24, width: 5, height: 24, rx: 2.5, fill: '#fff', opacity: 0.45 }, g);
      kawaii(g, -3, -12, 0.9);
    },
    popcorn(g, d) {
      [[-22, -14, 10], [-8, -20, 11], [8, -18, 11], [22, -13, 10], [-15, -31, 10], [1, -35, 11], [16, -29, 10], [-2, -22, 9]].forEach(([x, y, r]) => {
        el('circle', { cx: x, cy: y, r, fill: '#FFF7DA', stroke: '#EBC96A', 'stroke-width': 2 }, g);
        el('circle', { cx: x + r * 0.3, cy: y + r * 0.2, r: r * 0.28, fill: '#FFD95A', opacity: 0.8 }, g);
      });
      const n = 7;
      for (let k = 0; k < n; k++) {
        const u0 = k / n, u1 = (k + 1) / n;
        el('path', { d: `M${-30 + 60 * u0},-10 L${-30 + 60 * u1},-10 L${-21 + 42 * u1},36 L${-21 + 42 * u0},36 Z`, fill: k % 2 ? '#fff' : '#FF4D5E' }, g);
      }
      el('path', { d: 'M-30,-10 L30,-10 L21,36 L-21,36 Z', fill: 'none', stroke: '#C42A3A', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
      el('rect', { x: -33, y: -14, width: 66, height: 9, rx: 4.5, fill: '#FF4D5E', stroke: '#C42A3A', 'stroke-width': 2 }, g);
      el('ellipse', { cx: 0, cy: 13, rx: 17, ry: 12, fill: '#fff', opacity: 0.92 }, g);
      kawaii(g, 0, 12, 0.95);
    },
  };
  function createFood(name, opts = {}) {
    const rootG = G(null, { class: 'tk-food' });
    const defs = el('defs', null, rootG);
    const g = G(rootG);
    (FOODS[name] || FOODS.fruit)(g, defs);
    if (opts.badge) { // ✓ ✗ ? badge
      const b = G(rootG, { transform: 'translate(36,-36)' });
      const c = { yes: '#FF9A2E', no: '#3D8BFF', ask: '#34C27B' }[opts.badge];
      el('circle', { r: 15, fill: c, stroke: '#fff', 'stroke-width': 3.5 }, b);
      if (opts.badge === 'yes') el('path', { d: 'M-6,0 L-1.5,5 L7,-5', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, b);
      else if (opts.badge === 'no') el('path', { d: 'M-5.5,-5.5 L5.5,5.5 M5.5,-5.5 L-5.5,5.5', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, b);
      else signShape(b, 'question', '#fff', 0.52);
    }
    return { root: rootG, body: g };
  }
  /** Standalone <svg> element with a food icon (for HTML). */
  function foodSVG(name, size = 100, opts = {}) {
    const s = el('svg', { viewBox: '-62 -66 124 124', width: size, height: size, class: 'tk-food-svg' });
    s.appendChild(createFood(name, opts).root);
    return s;
  }

  /* ------------------------------------------------------------------ *
   * Scenery: sky, sun with face, clouds, mountains, balloon, hills, windmill,
   * houses, trees, meadow, flowers, birds.  1600×900 by default.
   * ------------------------------------------------------------------ */
  function cloud(parent, x, y, s, tint = '#fff') {
    const g = G(parent, { transform: `translate(${x},${y}) scale(${s})` });
    const c = [[-52, 4, 28], [-20, -16, 36], [20, -12, 32], [50, 4, 24], [0, 6, 30]];
    const sh = G(g, { fill: '#D9E8FF', opacity: 0.9 });
    c.forEach(([cx, cy, r]) => el('circle', { cx, cy: cy + 7, r }, sh));
    el('rect', { x: -76, y: 6, width: 148, height: 30, rx: 15, fill: '#D9E8FF' }, sh);
    const top = G(g, { fill: tint });
    c.forEach(([cx, cy, r]) => el('circle', { cx, cy, r }, top));
    el('rect', { x: -76, y: 0, width: 148, height: 30, rx: 15 }, top);
    el('ellipse', { cx: -24, cy: -30, rx: 14, ry: 6, fill: '#fff', opacity: 0.9 }, g);
    return g;
  }
  function tree(parent, x, y, s, c1 = '#4CB86A', c2 = '#2F9A50') {
    const g = G(parent, { transform: `translate(${x},${y}) scale(${s})` });
    el('rect', { x: -5, y: -30, width: 10, height: 32, rx: 4, fill: '#9A6A44' }, g);
    const crown = G(g);
    el('circle', { cx: 0, cy: -52, r: 28, fill: c2 }, crown);
    el('circle', { cx: -12, cy: -44, r: 20, fill: c1 }, crown);
    el('circle', { cx: 10, cy: -58, r: 20, fill: c1 }, crown);
    el('circle', { cx: -6, cy: -62, r: 9, fill: '#fff', opacity: 0.25 }, crown);
    return { g, crown };
  }
  function house(parent, x, y, s, wall, roof) {
    const g = G(parent, { transform: `translate(${x},${y}) scale(${s})` });
    el('rect', { x: -22, y: -34, width: 44, height: 34, rx: 3, fill: wall }, g);
    el('path', { d: 'M-28,-32 L0,-56 L28,-32 Z', fill: roof, 'stroke-linejoin': 'round', stroke: roof, 'stroke-width': 4 }, g);
    el('rect', { x: -6, y: -18, width: 12, height: 18, rx: 6, fill: '#8A5A3C' }, g);
    el('rect', { x: -17, y: -26, width: 8, height: 8, rx: 2, fill: '#FFE89A' }, g);
    el('rect', { x: 9, y: -26, width: 8, height: 8, rx: 2, fill: '#FFE89A' }, g);
    return g;
  }
  function createScenery(opts = {}) {
    const W = opts.width || 1600, H = opts.height || 900, HZ = opts.horizon || 420;
    const R = rng(opts.seed || 7);
    const id = uid('scn');
    const rootG = G(null, { class: 'tk-scenery' });
    const defs = el('defs', null, rootG);
    const gSky = lin(defs, id + 'sky', [[0, '#5FADFF'], [0.45, '#A8D8FF'], [0.78, '#E3F2FF'], [1, '#FFE6CC']]);
    const gSun = rad(defs, id + 'sun', [[0, '#FFF9C4'], [0.7, '#FFD84A'], [1, '#FFB627']], 0.4, 0.38, 0.65);
    const gGlow = rad(defs, id + 'glow', [[0, '#FFF6C0', 0.95], [0.4, '#FFF0A0', 0.35], [1, '#FFF0A0', 0]]);
    const gMtn = lin(defs, id + 'mtn', [[0, '#A99CEB'], [1, '#D3CBF7']]);
    const gHill1 = lin(defs, id + 'h1', [[0, '#BFE8A4'], [1, '#A2DB8C']]);
    const gHill2 = lin(defs, id + 'h2', [[0, '#93D67F'], [1, '#7CC86E']]);
    const gGround = lin(defs, id + 'gr', [[0, '#8ED37A'], [1, '#5FB65E']]);
    el('rect', { x: -1600, y: -1400, width: W + 3200, height: H + 2800, fill: gSky }, rootG);
    // sun
    const sun = G(rootG, { transform: 'translate(1360,150)' });
    el('circle', { r: 230, fill: gGlow }, sun);
    const rays = G(sun);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 360;
      el('path', { d: 'M-11,-78 Q0,-122 11,-78 Z', fill: '#FFDB5C', opacity: 0.7, transform: `rotate(${a})` }, rays);
    }
    const sunBody = G(sun);
    el('circle', { r: 66, fill: gSun, stroke: '#FFB627', 'stroke-width': 3 }, sunBody);
    [-20, 20].forEach(x => el('path', { d: `M${x - 9},-6 Q${x},-16 ${x + 9},-6`, fill: 'none', stroke: '#B8641A', 'stroke-width': 5, 'stroke-linecap': 'round' }, sunBody));
    el('path', { d: 'M-14,14 Q0,28 14,14', fill: 'none', stroke: '#B8641A', 'stroke-width': 5, 'stroke-linecap': 'round' }, sunBody);
    el('ellipse', { cx: -36, cy: 10, rx: 10, ry: 6, fill: '#FF8F6B', opacity: 0.5 }, sunBody);
    el('ellipse', { cx: 36, cy: 10, rx: 10, ry: 6, fill: '#FF8F6B', opacity: 0.5 }, sunBody);
    // clouds (far + near)
    const clouds = [];
    const cloudLayer = G(rootG);
    for (let i = 0; i < 7; i++) {
      const s = 0.55 + R() * 0.7;
      const c = { x: R() * (W + 300) - 150, y: 60 + R() * 250, s, v: 5 + s * 10 };
      c.g = cloud(cloudLayer, 0, 0, s);
      c.g.setAttribute('opacity', (0.75 + s * 0.2).toFixed(2));
      clouds.push(c);
    }
    // mountains
    const mtn = G(rootG);
    let d = `M-1600,${HZ}`;
    d += ` L-200,${HZ}`;
    const peaks = [[-60, 250], [120, 300], [300, 230], [520, 310], [720, 250], [940, 320], [1120, 240], [1330, 300], [1520, 245], [1760, 300]];
    peaks.forEach(([x, y], i) => { const px = i ? peaks[i - 1][0] : -200; d += ` Q${(px + x) / 2},${y + 70} ${x},${y}`; });
    d += ` L3200,${HZ} Z`;
    el('path', { d, fill: gMtn }, mtn);
    peaks.forEach(([x, y]) => el('path', { d: `M${x - 26},${y + 22} Q${x - 12},${y + 4} ${x},${y} Q${x + 12},${y + 4} ${x + 26},${y + 22} Q${x + 14},${y + 14} ${x + 6},${y + 24} Q${x - 4},${y + 12} ${x - 12},${y + 22} Q${x - 18},${y + 16} ${x - 26},${y + 22} Z`, fill: '#fff', opacity: 0.9 }, mtn));
    // balloon
    const balloon = G(rootG);
    const bIn = G(balloon);
    el('path', { d: 'M-15,62 L-9,82 M15,62 L9,82', stroke: '#8A5A3C', 'stroke-width': 2 }, bIn);
    el('rect', { x: -12, y: 80, width: 24, height: 18, rx: 4, fill: '#B07A52', stroke: '#8A5A3C', 'stroke-width': 2 }, bIn);
    el('path', { d: 'M0,-58 C36,-58 52,-30 48,0 C44,30 18,50 12,62 L-12,62 C-18,50 -44,30 -48,0 C-52,-30 -36,-58 0,-58 Z', fill: '#FF6F7D' }, bIn);
    el('path', { d: 'M0,-58 C20,-58 28,-30 26,0 C24,30 10,50 7,62 L-7,62 C-10,50 -24,30 -26,0 C-28,-30 -20,-58 0,-58 Z', fill: '#FFD34D' }, bIn);
    el('path', { d: 'M0,-58 C7,-58 10,-30 9,0 C8,30 3,50 2,62 L-2,62 C-3,50 -8,30 -9,0 C-10,-30 -7,-58 0,-58 Z', fill: '#5FD0A0' }, bIn);
    el('ellipse', { cx: -26, cy: -26, rx: 8, ry: 16, fill: '#fff', opacity: 0.35, transform: 'rotate(20,-26,-26)' }, bIn);
    // far hills + town + windmill
    const far = G(rootG);
    el('rect', { x: -1600, y: HZ - 30, width: 1400, height: 80, fill: gHill1 }, far);
    el('rect', { x: 1880, y: HZ - 40, width: 1400, height: 90, fill: gHill1 }, far);
    el('path', { d: `M-200,${HZ - 10} Q100,${HZ - 90} 380,${HZ - 40} Q640,${HZ - 110} 900,${HZ - 50} Q1180,${HZ - 120} 1420,${HZ - 50} Q1620,${HZ - 90} 1900,${HZ - 30} L1900,${HZ + 40} L-200,${HZ + 40} Z`, fill: gHill1 }, far);
    [[150, HZ - 62, 0.7, '#FFF1DE', '#FF7A6B'], [205, HZ - 56, 0.6, '#FFE7C2', '#6B8BFF'], [700, HZ - 84, 0.6, '#FFF6E8', '#FFB23E'], [760, HZ - 80, 0.75, '#FFEFD9', '#FF7A6B'], [1500, HZ - 66, 0.65, '#FFF1DE', '#9B7BFF']].forEach(a => house(far, ...a));
    const mill = G(far, { transform: `translate(1180,${HZ - 92})` });
    el('path', { d: 'M-18,0 L-12,-78 L12,-78 L18,0 Z', fill: '#FFF6EA', stroke: '#E2D2BC', 'stroke-width': 2 }, mill);
    el('path', { d: 'M-16,-76 Q0,-98 16,-76 Z', fill: '#FF7A6B' }, mill);
    el('rect', { x: -5, y: -20, width: 10, height: 20, rx: 5, fill: '#B07A52' }, mill);
    const blades = G(mill, { transform: 'translate(0,-74)' });
    for (let i = 0; i < 4; i++) {
      const b = G(blades, { transform: `rotate(${i * 90})` });
      el('rect', { x: -2, y: -58, width: 4, height: 58, fill: '#9A6A44' }, b);
      el('rect', { x: 2, y: -56, width: 13, height: 40, rx: 2, fill: '#FFF6EA', stroke: '#C9B79C', 'stroke-width': 1.5 }, b);
    }
    el('circle', { cx: 0, cy: -74, r: 5, fill: '#6E4A30' }, mill);
    const farTrees = [];
    [[60, HZ - 46, 0.55], [330, HZ - 52, 0.6], [470, HZ - 66, 0.5], [960, HZ - 70, 0.55], [1040, HZ - 80, 0.45], [1310, HZ - 70, 0.6], [1660, HZ - 50, 0.5]].forEach(([x, y, s]) => farTrees.push(tree(far, x, y, s, '#6CC77E', '#4BAA62')));
    // near hills
    const near = G(rootG);
    el('rect', { x: -1600, y: HZ + 10, width: 1420, height: 80, fill: gHill2 }, near);
    el('rect', { x: 1880, y: HZ, width: 1400, height: 90, fill: gHill2 }, near);
    el('path', { d: `M-200,${HZ + 20} Q200,${HZ - 50} 560,${HZ + 4} Q900,${HZ - 40} 1240,${HZ + 6} Q1500,${HZ - 34} 1900,${HZ + 10} L1900,${HZ + 80} L-200,${HZ + 80} Z`, fill: gHill2 }, near);
    const nearTrees = [];
    [[30, HZ + 6, 0.9], [250, HZ - 8, 0.75], [610, HZ, 0.8], [1080, HZ - 4, 0.7], [1270, HZ + 2, 0.95], [1570, HZ - 2, 0.85]].forEach(([x, y, s]) => nearTrees.push(tree(near, x, y, s)));
    // meadow
    el('rect', { x: -1600, y: HZ + 20, width: W + 3200, height: H - HZ + 1400, fill: gGround }, rootG);
    const flowers = G(rootG);
    const fc = ['#FF8FB1', '#FFF', '#FFD34D', '#B7A6FF', '#FF9E6B'];
    for (let i = 0; i < 70; i++) {
      const x = R() * W, y = HZ + 40 + R() * (H - HZ - 40), s = 0.5 + ((y - HZ) / (H - HZ)) * 0.9;
      if (R() < 0.45) {
        el('path', { d: `M${x - 6 * s},${y} Q${x - 3 * s},${y - 12 * s} ${x},${y} Q${x + 3 * s},${y - 14 * s} ${x + 6 * s},${y}`, fill: 'none', stroke: '#4EA654', 'stroke-width': 2 * s, 'stroke-linecap': 'round' }, flowers);
      } else {
        const c = fc[Math.floor(R() * fc.length)];
        const f = G(flowers, { transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(2)})` });
        for (let k = 0; k < 5; k++) el('circle', { cx: Math.cos(k * 1.2566) * 4.5, cy: Math.sin(k * 1.2566) * 4.5, r: 3.6, fill: c }, f);
        el('circle', { r: 2.6, fill: '#FFC93C' }, f);
      }
    }
    // birds
    const birds = [];
    const birdLayer = G(rootG);
    for (let i = 0; i < 4; i++) {
      const g = G(birdLayer);
      const wing = el('path', { d: 'M-12,0 Q-6,-7 0,0 Q6,-7 12,0', fill: 'none', stroke: '#3B3F63', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      birds.push({ g, wing, x: R() * W, y: 120 + R() * 170, v: 30 + R() * 30, ph: R() * 6, s: 0.7 + R() * 0.5 });
    }
    return {
      root: rootG,
      parts: { W, H, HZ, sun, rays, sunBody, clouds, balloon, bIn, blades, millHub: { x: 1180, y: HZ - 166 }, birds },
      update(dt, t) {
        rays.setAttribute('transform', `rotate(${(t * 6) % 360})`);
        sunBody.setAttribute('transform', `translate(0,${(Math.sin(t * 1.1) * 3).toFixed(2)}) scale(${(1 + Math.sin(t * 2.2) * 0.015).toFixed(4)})`);
        clouds.forEach(c => { c.x += c.v * dt; if (c.x > W + 200) c.x = -220; c.g.setAttribute('transform', `translate(${c.x.toFixed(1)},${c.y}) scale(${c.s})`); });
        balloon.setAttribute('transform', `translate(${(250 + Math.sin(t * 0.21) * 60).toFixed(1)},${(200 + Math.sin(t * 0.7) * 14).toFixed(1)})`);
        bIn.setAttribute('transform', `rotate(${(Math.sin(t * 0.9) * 3).toFixed(2)},0,80)`);
        blades.setAttribute('transform', `translate(0,-74) rotate(${(t * 40) % 360})`);
        farTrees.concat(nearTrees).forEach((tr, i) => tr.crown.setAttribute('transform', `rotate(${(Math.sin(t * 1.3 + i) * 2.2).toFixed(2)},0,-30)`));
        birds.forEach(b => {
          b.x += b.v * dt; if (b.x > W + 60) { b.x = -60; b.y = 110 + Math.random() * 180; }
          const f = Math.sin(t * 9 + b.ph);
          b.wing.setAttribute('d', `M-12,${(f * 3).toFixed(1)} Q-6,${(-7 * f).toFixed(1)} 0,0 Q6,${(-7 * f).toFixed(1)} 12,${(f * 3).toFixed(1)}`);
          b.g.setAttribute('transform', `translate(${b.x.toFixed(1)},${(b.y + Math.sin(t * 1.5 + b.ph) * 8).toFixed(1)}) scale(${b.s})`);
        });
      },
    };
  }

  /**
   * Fast scenery for tablets: the still parts are painted ONCE into a static <svg>;
   * clouds, sun, balloon, windmill and birds become tiny separate layers moved with
   * compositor animations (no SVG repaint per frame). Inserts into `host` before `before`.
   */
  function mountScenery(host, before = null, opts = {}) {
    const sc = createScenery(opts), P = sc.parts, W = P.W, H = P.H;
    sc.update(0, 0);
    const bg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true', class: 'tk-scenery-static' });
    bg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none';
    bg.appendChild(sc.root);
    host.insertBefore(bg, before);
    const layer = document.createElement('div');
    layer.className = 'tk-scenery-sprites';
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none';
    host.insertBefore(layer, before);
    const anims = [];
    const loop = (e, kf, o) => { if (e.animate) anims.push(e.animate(kf, Object.assign({ iterations: Infinity }, o))); };
    function sprite(node, x, y, w, h, parent = layer, nodeTf = '') {
      const sv = el('svg', { viewBox: `${-w / 2} ${-h / 2} ${w} ${h}`, width: w, height: h });
      sv.style.cssText = `position:absolute;left:${x - w / 2}px;top:${y - h / 2}px;overflow:visible;will-change:transform`;
      if (nodeTf) node.setAttribute('transform', nodeTf); else node.removeAttribute('transform');
      sv.appendChild(node); parent.appendChild(sv); return sv;
    }
    // sun: glow stays static, rays spin, face bobs
    const rays = sprite(P.rays, 1360, 150, 250, 250);
    loop(rays, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 60000 });
    const body = sprite(P.sunBody, 1360, 150, 150, 150);
    loop(body, [{ transform: 'translateY(-3px)' }, { transform: 'translateY(3px)' }], { duration: 2800, direction: 'alternate', easing: 'ease-in-out' });
    // clouds drift across
    P.clouds.forEach(c => {
      const s = c.s, y = 60 + (c.y - 60) * 0.55;
      const sv = sprite(c.g, 0, y, 180 * s, 110 * s, layer, `scale(${s})`);
      const span = W + 520, dur = (span / c.v) * 1000;
      loop(sv, [{ transform: 'translateX(-260px)' }, { transform: `translateX(${W + 260}px)` }], { duration: dur, delay: -((c.x + 260) / span) * dur });
    });
    // balloon floats
    const bal = sprite(P.balloon, 250, 200, 120, 200);
    P.bIn.setAttribute('transform', 'translate(0,-20)');
    loop(bal, [{ transform: 'translate(-60px,0)' }, { transform: 'translate(0,-14px)' }, { transform: 'translate(60px,0)' }, { transform: 'translate(0,12px)' }, { transform: 'translate(-60px,0)' }], { duration: 36000, easing: 'ease-in-out' });
    // windmill blades turn
    const bl = sprite(P.blades, P.millHub.x, P.millHub.y, 140, 140);
    loop(bl, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 9000 });
    // birds glide + flap
    P.birds.forEach((b, i) => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;left:0;top:${b.y}px;width:0;height:0;will-change:transform`;
      layer.appendChild(d);
      const sv = sprite(b.g, 0, 0, 30 * b.s, 20 * b.s, d, `scale(${b.s})`);
      const dur = ((W + 160) / b.v) * 1000;
      loop(d, [{ transform: 'translate(-80px,0)' }, { transform: `translate(${W / 2}px,-10px)` }, { transform: `translate(${W + 80}px,0)` }], { duration: dur, delay: -Math.random() * dur });
      loop(sv, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(-0.6)' }], { duration: 340 + i * 30, direction: 'alternate', easing: 'ease-in-out' });
    });
    return { root: bg, layer, update() {}, pause() { anims.forEach(a => a.pause()); }, play() { anims.forEach(a => a.play()); } };
  }

  /* ------------------------------------------------------------------ *
   * Canvas particles: steam, sparkles, confetti, dust, rings.
   * Coordinates in stage px (default 1600×900).
   * ------------------------------------------------------------------ */
  function createFX(canvas, opts = {}) {
    const W = opts.width || 1600, H = opts.height || 900;
    const ctx = canvas.getContext('2d');
    let k = 1;
    const P = [];
    const sprite = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(56, 54, 6, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(252,253,255,.9)');
      g.addColorStop(0.8, 'rgba(226,236,255,.45)'); g.addColorStop(1, 'rgba(226,236,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
    })();
    const COLORS = ['#FFD34D', '#FF6F91', '#5FD0A0', '#6FA8FF', '#B48CFF', '#FF9E4A'];
    function star(c, r) {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr_ = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); }
      c.closePath(); c.fill();
    }
    return {
      resize(cssScale) {
        const dpr = window.devicePixelRatio || 1;
        k = Math.max(0.6, Math.min(opts.maxScale || 1.5, cssScale * dpr));
        canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
      },
      steam(x, y, o = {}) {
        P.push({ t: 'steam', x, y, vx: o.vx ?? (Math.random() * 24 - 12), vy: o.vy ?? (-50 - Math.random() * 40), r0: o.r0 ?? 8, r1: o.r1 ?? 40, life: o.life ?? 1.6, age: 0, a: o.a ?? 0.9 });
      },
      sparks(x, y, n = 14, o = {}) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, s = (o.speed || 260) * (0.4 + Math.random() * 0.8);
          P.push({ t: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, r: (o.size || 9) * (0.6 + Math.random() * 0.8), life: 0.8 + Math.random() * 0.6, age: 0, rot: Math.random() * 6, vr: Math.random() * 8 - 4, c: (o.colors || COLORS)[Math.floor(Math.random() * (o.colors || COLORS).length)], g: 380 });
        }
      },
      confetti(n = 160, o = {}) {
        for (let i = 0; i < n; i++) {
          P.push({ t: 'conf', x: o.x ?? Math.random() * W, y: o.y ?? (-20 - Math.random() * 300), vx: Math.random() * 120 - 60, vy: 80 + Math.random() * 160, w: 8 + Math.random() * 8, h: 12 + Math.random() * 10, life: 5, age: 0, rot: Math.random() * 6, vr: Math.random() * 6 - 3, fl: Math.random() * 6, c: COLORS[Math.floor(Math.random() * COLORS.length)] });
        }
      },
      burst(x, y, n = 60) {
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, s = 400 + Math.random() * 500;
          P.push({ t: 'conf', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: 8 + Math.random() * 7, h: 12 + Math.random() * 9, life: 4, age: 0, rot: Math.random() * 6, vr: Math.random() * 10 - 5, fl: Math.random() * 6, c: COLORS[Math.floor(Math.random() * COLORS.length)] });
        }
      },
      dust(x, y, n = 8, scale = 1) {
        for (let i = 0; i < n; i++) P.push({ t: 'steam', x: x + (Math.random() - 0.5) * 60 * scale, y, vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 30, r0: 6 * scale, r1: 22 * scale, life: 0.7, age: 0, a: 0.55, tint: true });
      },
      ring(x, y, color = '#FFD34D', r1 = 90) { P.push({ t: 'ring', x, y, r1, life: 0.55, age: 0, c: color }); },
      clear() { P.length = 0; this._empty = false; },
      update(dt) {
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.age += dt;
          if (p.age >= p.life || p.y > H + 80) { P.splice(i, 1); continue; }
          if (p.t === 'steam') { p.vx *= 1 - dt * 0.8; p.vy *= 1 - dt * 0.6; p.x += p.vx * dt; p.y += p.vy * dt; }
          else if (p.t === 'star') { p.vy += p.g * dt; p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
          else if (p.t === 'conf') { p.vy += 520 * dt; p.vx *= 1 - dt * 1.6; p.vy *= 1 - dt * 1.6; p.vy = Math.min(p.vy, 260); p.x += (p.vx + Math.sin(p.age * 4 + p.fl) * 40) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.fl += dt * 9; }
        }
      },
      draw() {
        if (!P.length && this._empty) return;   // nothing to draw, canvas already clear
        this._empty = !P.length;
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.clearRect(0, 0, W, H);
        for (const p of P) {
          const u = p.age / p.life;
          if (p.t === 'steam') {
            const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - u, 2));
            ctx.globalAlpha = p.a * Math.pow(1 - u, 1.4);
            if (p.tint) { ctx.globalAlpha *= 0.7; }
            ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
          } else if (p.t === 'star') {
            ctx.globalAlpha = Math.min(1, (1 - u) * 1.6);
            ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); star(ctx, p.r * (1 - u * 0.4)); ctx.restore();
          } else if (p.t === 'conf') {
            ctx.globalAlpha = Math.min(1, (1 - u) * 3);
            ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.fl)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
          } else if (p.t === 'ring') {
            ctx.globalAlpha = 1 - u; ctx.strokeStyle = p.c; ctx.lineWidth = 10 * (1 - u) + 1;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r1 * Ease.outCubic(u), 0, Math.PI * 2); ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      },
      get count() { return P.length; },
    };
  }

  /* ------------------------------------------------------------------ *
   * Sound board (WebAudio synthesis — no files).
   * ------------------------------------------------------------------ */
  const Sound = (() => {
    let ctx = null, master = null, noise = null, muted = false, trainLevel = 1;
    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
        const len = ctx.sampleRate * 1.5;
        noise = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running' && ctx.state !== 'closed') { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    const ok = () => !muted && ensure();
    function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
    function tone(type, f, t, dur, vol = 0.3, f2) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      env(g, t, 0.01, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    }
    function nz(t, dur, vol, type, f, q = 1, f2) {
      const s = ctx.createBufferSource(); s.buffer = noise;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
      if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
      const g = ctx.createGain(); env(g, t, 0.008, vol, dur);
      s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    }
    return {
      unlock() {
        // iOS/iPadOS 16.4+: play Web Audio as media, so the side mute switch doesn't silence it
        try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
        const c = ensure(); if (c && c.state !== 'running') { try { c.resume(); } catch (e) {} }
      },
      get muted() { return muted; },
      /** volume of train noises (whistle, whoosh, clank; chuffs scale with its square), 0…1 */
      get trainLevel() { return trainLevel; },
      set trainLevel(v) { trainLevel = Math.max(0, Math.min(1, v)); },
      set muted(v) { muted = !!v; },
      /** decode an audio file (url or data: URI, or an ArrayBuffer) into an AudioBuffer; resolves null on failure */
      async load(src) {
        try {
          const ab = src instanceof ArrayBuffer ? src : await (await fetch(src)).arrayBuffer();
          const c = ensure(); if (!c) return null;
          return await new Promise((res) => c.decodeAudioData(ab.slice(0), res, () => res(null)));
        } catch (e) { return null; }
      },
      /** play a decoded AudioBuffer (e.g. a voice line) at full level, independent of trainLevel; returns { stop, duration } or null */
      play(buf, vol = 1) {
        if (!buf || !ok()) return null;
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(ctx.destination); s.start();
        return { duration: buf.duration, stop() { try { s.stop(); } catch (e) {} } };
      },
      chuff(p = 0.5) { if (!ok() || trainLevel <= 0) return; const t = ctx.currentTime; nz(t, 0.12 + p * 0.1, (0.12 + p * 0.22) * trainLevel * trainLevel, 'bandpass', 700 + p * 500, 0.9); },
      whistle(len = 0.55) {
        if (!ok() || trainLevel <= 0) return; const t = ctx.currentTime, tl = trainLevel;
        [0, len + 0.12].forEach((o, i) => {
          [[587, 0.12], [740, 0.1], [880, 0.08]].forEach(([f, v]) => {
            const osc = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
            osc.type = 'triangle'; osc.frequency.setValueAtTime(f * 0.94, t + o); osc.frequency.linearRampToValueAtTime(f, t + o + 0.08);
            lfo.frequency.value = 6; lg.gain.value = 5; lfo.connect(lg); lg.connect(osc.frequency);
            const d = i ? len * 1.4 : len;
            g.gain.setValueAtTime(0.0001, t + o); g.gain.exponentialRampToValueAtTime(v * tl, t + o + 0.05); g.gain.setValueAtTime(v * tl, t + o + d - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + o + d);
            osc.connect(g); g.connect(master); osc.start(t + o); lfo.start(t + o); osc.stop(t + o + d + 0.05); lfo.stop(t + o + d + 0.05);
          });
          nz(t + o, i ? len * 1.4 : len, 0.05 * tl, 'bandpass', 2400, 2);
        });
      },
      ding() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 1318.5, t, 0.9, 0.22); tone('sine', 1975.5, t + 0.002, 0.6, 0.1); tone('sine', 2637, t + 0.004, 0.3, 0.05); },
      correct() { if (!ok()) return; const t = ctx.currentTime; [523.25, 659.25, 783.99].forEach((f, i) => tone('triangle', f, t + i * 0.08, 0.35, 0.18)); tone('sine', 1567.98, t + 0.24, 0.6, 0.12); },
      boing() { if (!ok()) return; const t = ctx.currentTime; tone('triangle', 330, t, 0.32, 0.25, 110); tone('sine', 180, t + 0.05, 0.25, 0.15, 90); },
      clank() { if (!ok() || trainLevel <= 0) return; const t = ctx.currentTime, l = trainLevel; nz(t, 0.07, 0.35 * l, 'highpass', 2500, 0.7); tone('square', 190, t, 0.08, 0.08 * l, 120); tone('sine', 1250, t, 0.18, 0.06 * l); },
      thunk() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 220, t, 0.16, 0.3, 90); nz(t, 0.06, 0.15, 'lowpass', 900); },
      pop() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 520 + Math.random() * 200, t, 0.09, 0.2, 1200); },
      pick() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 880, t, 0.07, 0.12, 1320); },
      whoosh(d = 0.8) { if (!ok() || trainLevel <= 0) return; const t = ctx.currentTime; nz(t, d, 0.25 * trainLevel, 'bandpass', 300, 0.8, 2400); },
      tick() { if (!ok()) return; const t = ctx.currentTime; nz(t, 0.025, 0.12, 'highpass', 3500); },
      stamp() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 150, t, 0.2, 0.4, 60); nz(t, 0.08, 0.3, 'lowpass', 1200); },
      fanfare() {
        if (!ok()) return; const t = ctx.currentTime;
        [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36], [783.99, 0.52], [1046.5, 0.64]].forEach(([f, o]) => { tone('triangle', f, t + o, 0.4, 0.2); tone('sine', f * 2, t + o, 0.25, 0.05); });
      },
    };
  })();

  root.TrainKit = {
    version: '1.0.0',
    NS, el, G, sa, lin, rad, rr, shade, uid, stagePoint, rng,
    clamp, lerp, Ease, Ticker, Scope, tween, wait, Spring,
    PALETTES, INK, GOLD, GOLD_DK, METAL, signShape,
    createLoco, createDriver, createWagon, createCrate, measure, CRATE_FONT,
    createTrack, createSignpost, createPlatform, createFood, foodSVG, FOOD_NAMES: Object.keys(FOODS),
    createScenery, mountScenery, createFX, Sound,
  };
})(typeof window !== 'undefined' ? window : globalThis);
