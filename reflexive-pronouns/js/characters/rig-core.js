/*!
 * rig-core — a layered "cut-out" puppet engine for the deck's chubby mascots.
 *
 * Why layered: the old rigs were one big SVG whose groups were re-transformed every frame, so the browser had to
 * repaint the whole drawing (gradients and all) 60 times a second for every mascot on screen. On an iPad that is
 * what made the deck stutter. Here every moving part is its own little HTML box holding a small SVG, promoted to a
 * GPU layer once. Animation only changes CSS transform and opacity, so the artwork is never repainted while the
 * mascot breathes, blinks, waves or hops. Particles (hearts, notes, sparkles) are Web Animations on the compositor.
 *
 * A character is described by a spec:
 *   { tag, W, H, palette(opts) → colours, grads(c) → { name: id => '<radialGradient id=…>' },
 *     parts(opts, c) → [ { n, p, bone, pivot:[x,y], svg, hide } … ] in paint order }
 *   · bones are empty full-frame boxes (no pixels, no memory), used for hierarchy: root → upper → head → face …
 *   · content parts hold artwork drawn in global frame coordinates; their box is measured automatically
 *   · gradients and clip paths are referenced as url(#@name); each layer gets its own private copy
 * PuppetKit.compose(spec, opts) renders the same parts as one static SVG string (logos, avatars, exports).
 */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const bell = t => Math.sin(clamp(t, 0, 1) * Math.PI);
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  /* ── art helpers ── */
  const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const RG = (list, cx = 0.38, cy = 0.3, r = 0.85, extra = '') => id => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${extra}>${stops(list)}</radialGradient>`;
  const LG = (list, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => id => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const CLIP = inner => id => `<clipPath id="${id}">${inner}</clipPath>`;
  const MIRROR = (W, inner) => `<g transform="matrix(-1 0 0 1 ${W} 0)">${inner}</g>`;

  /* resolve url(#@name) → url(#<prefix>name) and collect the defs a piece of art needs */
  function resolve(svg, prefix, G) {
    const used = new Set();
    const out = svg.replace(/url\(#@([\w-]+)\)/g, (m, n) => { used.add(n); return `url(#${prefix}${n})`; });
    let defs = '';
    used.forEach(n => { if (G[n]) defs += G[n](prefix + n); });
    return { out, defs };
  }

  /* static composition: the whole character as one SVG (no animation) */
  function compose(spec, opts = {}) {
    const o = Object.assign({}, opts);
    const c = spec.palette(o), G = spec.grads(c), list = spec.parts(o, c);
    const kids = {};
    list.forEach(pt => { const p = pt.p || ''; (kids[p] = kids[p] || []).push(pt); });
    const prefix = (o.id || 'cmp') + '-';
    const show = new Set(o.show || []), hide = new Set(o.hide || []);
    const pose = o.pose || {};
    let body = '';
    const walk = p => (kids[p] || []).forEach(pt => {
      const hidden = hide.has(pt.n) || (pt.hide && !show.has(pt.n));
      if (hidden) return;
      const tf = pose[pt.n] ? ` transform="${pose[pt.n]}"` : '';
      if (pt.bone) { body += `<g${tf}>`; walk(pt.n); body += '</g>'; }
      else body += tf ? `<g${tf}>${pt.svg}</g>` : pt.svg;
    });
    walk('');
    const { out, defs } = resolve(body, prefix, G);
    const vb = o.viewBox || `0 0 ${spec.W} ${spec.H}`;
    const [, , vw, vh] = vb.split(' ').map(Number);
    const size = o.width ? ` width="${o.width}" height="${Math.round(o.width * vh / vw)}"` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${size} role="img" aria-label="${o.label || spec.label || 'Cartoon mascot'}"${o.attrs ? ' ' + o.attrs : ''}><defs>${defs}</defs>${out}</svg>`;
  }

  const api = { RG, LG, CLIP, MIRROR, stops, compose, clamp, rnd, bell, easeOut };
  root.PuppetKit = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined' || !window.customElements) return;

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  class Spring {
    constructor(v, k, d) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
    snap() { this.v = this.t; this.vel = 0; }
  }

  /* ── measuring part boxes (once per artwork string, shared by every instance) ── */
  const boxCache = new Map();
  let meter = null;
  function measure(svg, pad) {
    const hit = boxCache.get(svg);
    if (hit) return hit;
    if (!meter) {
      meter = document.createElementNS(NS, 'svg');
      meter.setAttribute('aria-hidden', 'true');
      meter.setAttribute('style', 'position:absolute;left:-10000px;top:0;width:10px;height:10px;visibility:hidden;pointer-events:none;overflow:hidden');
      document.body.appendChild(meter);
    }
    meter.innerHTML = '<g>' + svg + '</g>';
    let r;
    try { r = meter.firstChild.getBBox(); } catch (e) { r = { x: 0, y: 0, width: 0, height: 0 }; }
    const b = [Math.floor(r.x - pad), Math.floor(r.y - pad), Math.ceil(r.width + pad * 2), Math.ceil(r.height + pad * 2)];
    if (r.width > 0) boxCache.set(svg, b);
    return b;
  }

  /* ── particles: tiny SVGs flown by the compositor ── */
  const FX = {
    heart: ['#FF5C86', '<path d="M0 9C-14-1-18-14-9-18C-3-20 0-16 0-13C0-16 3-20 9-18C18-14 14-1 0 9Z"/><ellipse cx="-7" cy="-11" rx="3.4" ry="2.2" fill="#fff" opacity=".7" transform="rotate(-30 -7 -11)"/>'],
    sparkle: ['#FFC93C', '<path d="M0-16C2-5 5-2 16 0C5 2 2 5 0 16C-2 5-5 2-16 0C-5-2-2-5 0-16Z"/>'],
    star: ['#FFD45A', '<path d="M0-16L4.6-5.4L16-4.6L7.3 3L10 14.6L0 8.6L-10 14.6L-7.3 3L-16-4.6L-4.6-5.4Z" stroke="#E8A21E" stroke-width="1.6" stroke-linejoin="round"/>'],
    note: ['#3A2C55', '<ellipse cx="-5" cy="8" rx="7.5" ry="5.6" transform="rotate(-22 -5 8)"/><rect x="1" y="-17" width="3.2" height="25" rx="1.4"/><path d="M4.2-17Q15-13 13.6-2Q11.6-9 4.2-9.6Z"/>'],
    z: ['#5A4F7C', '<path d="M-9-10H9L-7 9H10" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>'],
    leaf: ['#7DBA5A', '<path d="M0-18C7-9 7 8 0 18C-7 8-7-9 0-18Z"/><path d="M0 16V-15" stroke="rgba(0,0,0,.22)" stroke-width="1.4"/>'],
    feather: ['#FFE27A', '<path d="M0-18C7-9 7 8 0 18C-7 8-7-9 0-18Z"/><path d="M0 18V-15" stroke="rgba(60,40,60,.3)" stroke-width="1.4"/>'],
    puff: ['#FFFFFF', '<circle r="9"/><circle cx="-4" cy="-3" r="3" fill="#E3F4FF"/>'],
    bubble: ['#CFEFFF', '<circle r="11" fill-opacity=".35" stroke="#7CC3EA" stroke-width="2"/><ellipse cx="-4" cy="-4" rx="3.4" ry="2.2" fill="#fff"/>'],
  };

  /* ── one shared ticker for every puppet ── */
  const live = new Set();
  let rafId = 0, last = 0;
  const pointer = { x: -1, y: -1, t: -1e9 };
  window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); }, { passive: true });
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
    last = now;
    let any = false;
    live.forEach(p => { if (!p._paused && p.isConnected && p._built) { any = true; p._tick(dt, now / 1000); } });
    rafId = any ? requestAnimationFrame(loop) : 0;
  }
  const wake = () => { if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(loop); } };

  let uid = 0;

  /* ── the base element ── */
  class Puppet extends HTMLElement {
    static get observedAttributes() { return ['morph', 'mood', 'paused', 'perch', 'bow', 'mirror', 'props']; }
    constructor() {
      super();
      this._uid = 'u' + (++uid);
      this.attachShadow({ mode: 'open' });
      this._actions = []; this._time = 0; this._tf = {}; this._op = {}; this._audio = 0; this._fxCount = 0;
      this._paused = false;
      this._blinkAt = rnd(1, 3); this._blinkT = -1; this._saccadeAt = 0.4; this._tiltAt = 2; this._idleLook = [0, 0]; this._idleTilt = 0;
      this._breath = rnd(0, 6); this._fxAt = 0; this._rect = null; this._rectAt = -1;
      this._s = {};
      const S = this.constructor.springs || {};
      Object.keys(S).forEach(k => { this._s[k] = new Spring(...S[k]); });
      this._ch = {};
      (this.constructor.channels || []).forEach(k => { this._ch[k] = 0; });
    }
    connectedCallback() {
      if (!this._built) this._render();
      live.add(this);
      if (!this._ro && window.ResizeObserver) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
      this._fit();
      wake();
    }
    disconnectedCallback() { live.delete(this); }
    attributeChangedCallback(name, oldV, newV) {
      if (!this._built || oldV === newV) return;
      if (name === 'mood') this.setMood(newV || 'calm');
      else if (name === 'paused') { this._paused = newV != null; if (!this._paused) wake(); }
      else this._render();
    }
    get paused() { return this._paused; }
    set paused(v) { v = !!v; if (v === this._paused) return; if (v) this.setAttribute('paused', ''); else this.removeAttribute('paused'); }
    get mood() { return this._mood || 'calm'; }
    set mood(v) { this.setMood(v); }

    _opts() {
      const o = {};
      this.constructor.attrs.forEach(a => { const v = this.getAttribute(a); o[a] = v == null ? null : v === '' ? true : v; });
      return o;
    }
    _render() {
      const spec = this.constructor.spec, opts = this._opts();
      this._o = opts;
      const c = spec.palette(opts), G = spec.grads(c), list = spec.parts(opts, c);
      const W = spec.W, H = spec.H, pad = spec.pad || 8;
      const kids = {};
      list.forEach(pt => { const p = pt.p || ''; (kids[p] = kids[p] || []).push(pt); });
      let html = '';
      const walk = p => (kids[p] || []).forEach(pt => {
        const [px, py] = pt.pivot || [W / 2, H / 2];
        if (pt.bone) {
          html += `<div class="bn" data-n="${pt.n}" style="transform-origin:${px}px ${py}px">`;
          walk(pt.n);
          html += '</div>';
          return;
        }
        const prefix = `${this._uid}${pt.n}-`;
        const { out, defs } = resolve(pt.svg, prefix, G);
        const [x, y, w, h] = pt.box || measure(pt.svg, pt.pad || pad);
        html += `<div class="pt" data-n="${pt.n}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform-origin:${px - x}px ${py - y}px${pt.hide ? ';opacity:0' : ''}">` +
          `<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${defs ? `<defs>${defs}</defs>` : ''}${out}</svg></div>`;
      });
      walk('');
      this.shadowRoot.innerHTML = `<style>
        :host{display:inline-block;position:relative;aspect-ratio:${W}/${H};line-height:0;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;touch-action:manipulation}
        .fr{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;pointer-events:none}
        .bn{position:absolute;left:0;top:0;width:${W}px;height:${H}px;will-change:transform}
        .pt{position:absolute;will-change:transform}
        .pt>svg{display:block;width:100%;height:100%;overflow:visible}
        .fx{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
        .fx>i{position:absolute;left:-20px;top:-20px;width:40px;height:40px;will-change:transform,opacity;opacity:0}
        .fx>i>svg{display:block;width:100%;height:100%;overflow:visible}
      </style><div class="fr">${html}<div class="fx"></div></div><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${spec.label || ''}</span>`;
      this._frame = this.shadowRoot.querySelector('.fr');
      this._fxHost = this.shadowRoot.querySelector('.fx');
      this._el = {};
      this.shadowRoot.querySelectorAll('[data-n]').forEach(el => { this._el[el.dataset.n] = el; });
      this._tf = {}; this._op = {};
      list.forEach(pt => { if (pt.hide) this._op[pt.n] = 0; });
      this._built = true;
      this._k = 0; this._fit();
      if (this.hasAttribute('paused')) this._paused = true;
      this.setMood(this.getAttribute('mood') || 'calm', true);
      if (this._afterRender) this._afterRender();
      if (!this._pokeWired) { this._pokeWired = true; this.addEventListener('pointerdown', () => this.poke()); }
      this._tick(0.016, performance.now() / 1000);
    }
    _fit() {
      if (!this._frame) return;
      const w = this.clientWidth;
      if (!w) return;
      const k = w / this.constructor.spec.W;
      if (Math.abs(k - this._k) < 1e-4) return;
      this._k = k;
      this._frame.style.transform = `scale(${k.toFixed(5)})`;
    }

    /* ── writing the pose (only when a value really changed) ── */
    T(n, v) { if (this._tf[n] !== v) { this._tf[n] = v; const e = this._el[n]; if (e) e.style.transform = v; } }
    O(n, v) { v = Math.round(clamp(v, 0, 1) * 100) / 100; if (this._op[n] !== v) { this._op[n] = v; const e = this._el[n]; if (e) e.style.opacity = v; } }

    /* ── actions ── */
    _act(dur, fn, name) {
      if (name) this._actions = this._actions.filter(a => a.name !== name);
      this._actions.push({ t0: this._time, dur, fn, name });
      if (this._paused) { /* still resolve */ }
      return new Promise(r => setTimeout(r, dur * 1000));
    }
    setMood(m, instant) {
      const MOODS = this.constructor.moods;
      const M = MOODS[m] || MOODS.calm;
      this._mood = MOODS[m] ? m : 'calm';
      this._M = M;
      const s = this._s;
      Object.keys(M).forEach(k => { if (s[k]) s[k].t = M[k]; });
      if (instant) Object.keys(s).forEach(k => s[k].snap());
      if (this._onMood) this._onMood(this._mood, instant);
      if (this.getAttribute('mood') !== this._mood) this.setAttribute('mood', this._mood);
    }
    lookAt(x, y) { this._forced = x == null ? null : [clamp(x, -1, 1), clamp(y || 0, -1, 1)]; }
    setAudioLevel(v) { this._audio = clamp(v, 0, 1); }

    /* emit(type, n, at?) — at = [x, y] in frame units */
    emit(type, n = 1, at) {
      if (!this._built || !FX[type] || reduceMotion) return;
      const [col, art] = FX[type];
      const W = this.constructor.spec.W, origin = at || this.constructor.spec.fxOrigin || [W / 2, 260];
      for (let i = 0; i < n; i++) {
        if (this._fxCount > 26) return;
        const el = document.createElement('i');
        el.innerHTML = `<svg viewBox="-20 -20 40 40" fill="${col}" style="color:${col}">${art}</svg>`;
        this._fxHost.appendChild(el);
        this._fxCount++;
        let x = origin[0] + rnd(-30, 30), y = origin[1] + rnd(-20, 20), vx = rnd(-70, 70), vy = rnd(-150, -90), life = rnd(1.3, 2), sc = rnd(0.9, 1.35), vr = rnd(-70, 70), g = 0;
        if (type === 'heart' || type === 'sparkle' || type === 'star') { const sd = (i % 2 ? 1 : -1) * (Math.random() < 0.5 ? 1 : -1); x = origin[0] + sd * rnd(110, 210); y = origin[1] - 150 + rnd(-50, 50); vx = sd * rnd(10, 60); vy = rnd(-130, -70); }
        if (type === 'z') { x = origin[0] + 110; y = origin[1] - 140; vx = rnd(30, 55); vy = rnd(-60, -44); life = 2.4; vr = rnd(-12, 12); }
        if (type === 'leaf' || type === 'feather') { vx = rnd(-120, 120); vy = rnd(-150, -60); g = 140; life = 2.2; vr = rnd(-200, 200); }
        if (type === 'puff' || type === 'bubble') { x = origin[0] + rnd(-170, 170); y = origin[1] + rnd(-60, 120); vx = rnd(-30, 30); vy = rnd(-70, -30); life = rnd(1.1, 1.7); sc = rnd(0.8, 1.6); }
        let r = rnd(-20, 20);
        const frames = [], N = 9;
        for (let k = 0; k <= N; k++) {
          const q = k / N, t = q * life;
          const px = x + vx * t + (type === 'leaf' || type === 'feather' ? Math.sin(q * 9 + i) * 26 : 0);
          const py = y + vy * t + 0.5 * g * t * t;
          const s = sc * (k === 0 ? 0.3 : q < 0.15 ? 0.3 + easeOut(q / 0.15) * 0.75 : 1.05 - q * 0.15);
          const op = k === 0 ? 0 : q < 0.12 ? 1 : q > 0.7 ? 1 - (q - 0.7) / 0.3 : 1;
          frames.push({ transform: `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) rotate(${(r + vr * t).toFixed(1)}deg) scale(${s.toFixed(3)})`, opacity: op.toFixed(2) });
        }
        const a = el.animate(frames, { duration: life * 1000, delay: i * 70, easing: 'linear', fill: 'both' });
        const done = () => { el.remove(); this._fxCount--; };
        a.onfinish = done; a.oncancel = done;
      }
    }

    /* ── per-frame ── */
    _tick(dt, now) {
      this._time += dt;
      const t = this._time, s = this._s;
      const amp = reduceMotion ? 0.35 : this.getAttribute('idle') === 'none' ? 0 : this.getAttribute('idle') === 'low' ? 0.45 : 1;
      const ch = this._ch;
      for (const k in ch) ch[k] = 0;
      for (let i = this._actions.length - 1; i >= 0; i--) {
        const a = this._actions[i], el = t - a.t0, p = el / a.dur;
        if (p >= 1) { this._actions.splice(i, 1); continue; }
        a.fn(p, el, ch);
      }
      /* look target: forced → pointer → idle saccades */
      let lx, ly;
      const tracking = this.hasAttribute('track') && now * 1000 - pointer.t < 4000;
      if (this._forced) [lx, ly] = this._forced;
      else if (tracking) {
        if (!this._rect || now - this._rectAt > 0.3) { this._rect = this.getBoundingClientRect(); this._rectAt = now; }
        const r = this._rect, hx = r.left + r.width * 0.5, hy = r.top + r.height * 0.36, sc = Math.max(240, r.width * 1.1);
        lx = clamp((pointer.x - hx) / sc, -1, 1); ly = clamp((pointer.y - hy) / sc, -1, 1);
      } else {
        if (t > this._saccadeAt) { this._saccadeAt = t + rnd(1.2, 3.4); this._idleLook = Math.random() < 0.3 ? [0, 0] : [rnd(-0.65, 0.65) * amp, rnd(-0.3, 0.3) * amp]; }
        if (t > this._tiltAt) { this._tiltAt = t + rnd(2.5, 6); this._idleTilt = Math.random() < 0.45 ? rnd(-7, 7) * amp : 0; }
        [lx, ly] = this._idleLook;
      }
      this._look = [lx, ly]; this._tracking = tracking || !!this._forced;
      /* blink */
      if (t > this._blinkAt && this._blinkT < 0) { this._blinkT = 0; this._double = Math.random() < 0.2; }
      let blink = 1;
      if (this._blinkT >= 0) {
        this._blinkT += dt;
        const d = 0.16, p = this._blinkT / d;
        blink = 1 - bell(p) * 0.95;
        if (p >= 1) { if (this._double) { this._double = false; this._blinkT = 0; } else { this._blinkT = -1; this._blinkAt = t + rnd(1.8, 5); } }
      }
      this._blink = blink;
      this._breath += dt * Math.PI * 2 * ((this._M && this._M.breath) || 0.32);
      this._pose(t, dt, ch, amp);
      for (const k in s) s[k].step(dt);
    }

    poke() {
      const r = Math.random();
      if (this.chirp) this.chirp();
      if (r < 0.34) { this.emit('heart', 3); if (this.bob) this.bob(1.4); }
      else if (r < 0.67) { this.emit('sparkle', 3); if (this.hop) this.hop(); }
      else if (this.dance) this.dance(1.8);
      this.dispatchEvent(new CustomEvent('mascot-poke', { bubbles: true, composed: true }));
    }

    /* static SVG of the current look (pose is approximated by the rest pose) */
    toSVG(opts = {}) {
      const spec = this.constructor.spec;
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + compose(spec, Object.assign({}, this._o || this._opts(), { id: 'x' + this._uid, viewBox: spec.exportViewBox }, opts));
    }
    toPNG(width = 1024) {
      const svg = this.toSVG({ width });
      return new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); res(c.toDataURL('image/png')); };
        img.onerror = rej;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }
  }

  Object.assign(api, { Puppet, Spring, FX, pointer, reduceMotion });
})(typeof window !== 'undefined' ? window : globalThis);
