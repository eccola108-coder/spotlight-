/*!
 * rig-core v1.0 — shared engine for chubby 2D SVG character rigs (world-food kit).
 * Pure SVG + vanilla JS. No dependencies, no 3D.
 *
 *   RigCore.Spring          critically-tunable spring (k, d)
 *   RigCore.RigElement      base custom element: shadow SVG, springs, moods, timed actions,
 *                           blinks, saccades, look-at / pointer tracking, particles, lip-sync level,
 *                           toSVG() / toPNG(width) export, step(dt) for frame-exact export
 *   RigCore.mouthPath(w, smile, open)  one path for every mouth from "flat" to "big laugh"
 *   RigCore.eyeMarkup(...)  glossy cartoon eye with lids, glints and happy/closed arcs
 *   RigCore.FX              particle shapes: heart sparkle note star steam crumb puff z
 *
 * A character subclass provides:
 *   static tag, static viewBox, static moods (optional extra moods)
 *   markup(id)  → inner SVG string (use data-rig="name" on groups you want to drive)
 *   rigNames    → array of data-rig names to cache in this._g
 *   springs()   → extra springs { name: [value, k, d] }
 *   pose(ch, dt, t) → write transforms from the channel object `ch` (springs + action offsets)
 *
 * Art & rigs made for the spotlight- project. Free to reuse in your own projects.
 */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const bell = p => Math.sin(clamp(p, 0, 1) * Math.PI);
  const easeOut = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
  const easeInOut = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const env = (p, a = 5) => Math.min(1, p * a, (1 - p) * a);
  const f1 = v => (Math.round(v * 10) / 10).toString();

  class Spring {
    constructor(v, k = 120, d = 14) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
    snap(v) { this.v = this.t = v; this.vel = 0; }
    kick(v) { this.vel += v; }
  }

  /* one mouth path: w = half width, smile -1..1 (frown..grin), open 0..1 (closed..wide open) */
  function mouthPath(w, smile, open) {
    const s = smile * w * 0.55, o = open * w * 1.05;
    const ly = -s * 0.15;              // corners rise when smiling
    if (open < 0.04) {
      return `M${f1(-w)} ${f1(ly)}Q0 ${f1(s * 1.2)} ${f1(w)} ${f1(ly)}`;
    }
    const top = s * 0.35 - o * 0.12, bot = s + o;
    return `M${f1(-w)} ${f1(ly)}Q0 ${f1(top)} ${f1(w)} ${f1(ly)}Q${f1(w * 0.55)} ${f1(bot)} 0 ${f1(bot)}Q${f1(-w * 0.55)} ${f1(bot)} ${f1(-w)} ${f1(ly)}Z`;
  }

  /* glossy eye drawn around 0,0. lids are driven by scaleY on [data-rig=lid*]. */
  function eyeMarkup(id, side, o) {
    const rx = o.rx || 15, ry = o.ry || 18, u = n => `url(#${id}-${n})`;
    return `
      <g data-rig="eye${side}">
        <g data-rig="eyeOpen${side}">
          <ellipse rx="${rx + 2.5}" ry="${ry + 2.5}" fill="${o.ring || 'none'}" opacity="${o.ring ? 1 : 0}"/>
          <ellipse rx="${rx}" ry="${ry}" fill="${u('eye')}"/>
          <g data-rig="pupil${side}">
            <ellipse cx="0" cy="${f1(ry * 0.18)}" rx="${f1(rx * 0.62)}" ry="${f1(ry * 0.6)}" fill="${o.iris || '#4a3a5c'}" opacity=".55"/>
            <circle data-rig="glintA${side}" cx="${f1(-rx * 0.38)}" cy="${f1(-ry * 0.4)}" r="${f1(rx * 0.42)}" fill="#fff"/>
            <circle cx="${f1(rx * 0.38)}" cy="${f1(ry * 0.36)}" r="${f1(rx * 0.17)}" fill="#fff" opacity=".9"/>
          </g>
          <path d="M${f1(-rx * 0.75)} ${f1(ry * 0.55)}Q0 ${f1(ry * 1.05)} ${f1(rx * 0.75)} ${f1(ry * 0.55)}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".25"/>
          <g clip-path="${u('eyeclip')}"><rect data-rig="lid${side}" x="${-rx - 6}" y="${-ry - 6}" width="${2 * rx + 12}" height="${2 * ry + 12}" fill="${o.lid || '#fff'}" transform="scale(1 0)"/></g>
        </g>
        <path data-rig="eyeHappy${side}" d="M${-rx} ${f1(ry * 0.25)}Q0 ${f1(-ry * 0.95)} ${rx} ${f1(ry * 0.25)}" fill="none" stroke="${o.line || '#2b2238'}" stroke-width="${o.lw || 5.5}" stroke-linecap="round" opacity="0"/>
        <path data-rig="eyeClosed${side}" d="M${-rx} ${f1(-ry * 0.1)}Q0 ${f1(ry * 0.7)} ${rx} ${f1(-ry * 0.1)}" fill="none" stroke="${o.line || '#2b2238'}" stroke-width="${o.lw || 5}" stroke-linecap="round" opacity="0"/>
      </g>`;
  }
  function eyeDefs(id, o) {
    const rx = o.rx || 15, ry = o.ry || 18;
    return `<radialGradient id="${id}-eye" cx=".5" cy=".72" r=".66"><stop offset="0" stop-color="${o.irisLight || '#6b5a86'}"/><stop offset=".62" stop-color="${o.pupil || '#1c1528'}"/><stop offset="1" stop-color="${o.pupil || '#1c1528'}"/></radialGradient>
      <clipPath id="${id}-eyeclip"><ellipse rx="${rx + 0.5}" ry="${ry + 0.5}"/></clipPath>`;
  }

  const FX = {
    heart: '<path d="M0 7C-11-1-14-12-6-15C-2-16 0-13 0-11C0-13 2-16 6-15C14-12 11-1 0 7Z"/>',
    sparkle: '<path d="M0-11C1.5-3 3-1.5 11 0C3 1.5 1.5 3 0 11C-1.5 3-3 1.5-11 0C-3-1.5-1.5-3 0-11Z"/>',
    star: '<path d="M0-12L3.5-4 12-3.6 5.4 2 7.5 10.5 0 6 -7.5 10.5 -5.4 2 -12-3.6 -3.5-4Z"/>',
    note: '<g><ellipse cx="-4" cy="0" rx="6" ry="4.6" transform="rotate(-22 -4 0)"/><rect x="1" y="-22" width="2.6" height="22" rx="1"/><path d="M3.6-22Q13-18 12-8Q10-14 3.6-15Z"/></g>',
    steam: '<path d="M0 0C-8-8 8-14 0-22C-8-30 6-36 0-44" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
    crumb: '<path d="M-5-3L2-6 6 0 1 5-5 3Z"/>',
    puff: '<circle r="7"/>',
    z: '<text x="0" y="0" text-anchor="middle" font-family="Fredoka, ui-rounded, system-ui, sans-serif" font-weight="700" font-size="28">z</text>',
    grain: '<ellipse rx="3.2" ry="6" fill="#fff" stroke="#c9d3e6" stroke-width="1"/>',
  };
  const FX_COLORS = { heart: '#FF5C86', sparkle: '#FFC93C', star: '#FFB72B', note: '#3B3561', steam: '#ffffff', crumb: '#E6A23C', puff: '#ffffff', z: '#5A4F7C', grain: '#fff' };

  /* ── shared ticker ── */
  const live = new Set();
  let last = 0, raf = 0;
  const pointer = { x: -1, y: -1, t: -1e9 };
  if (typeof window !== 'undefined') {
    window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); }, { passive: true });
  }
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
    last = now;
    live.forEach(r => { if (!r.paused && r.isConnected && !r._offscreen) r._update(dt, now / 1000); });
    raf = live.size ? requestAnimationFrame(loop) : 0;
  }
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BASE_MOODS = {
    calm:      { eye: 'open',   smile: 0.35, open: 0,    blush: 0.45, brow: 0,   tilt: 0,  eyeScale: 1,    bounce: 0.35 },
    happy:     { eye: 'happy',  smile: 1,    open: 0.35, blush: 1,    brow: -2,  tilt: -5, eyeScale: 1,    bounce: 0.5 },
    excited:   { eye: 'open',   smile: 1,    open: 0.6,  blush: 1,    brow: -6,  tilt: 0,  eyeScale: 1.14, bounce: 0.8 },
    surprised: { eye: 'open',   smile: 0,    open: 0.55, blush: 0.4,  brow: -9,  tilt: 0,  eyeScale: 1.22, bounce: 0.3 },
    curious:   { eye: 'open',   smile: 0.2,  open: 0,    blush: 0.5,  brow: -4,  tilt: 10, eyeScale: 1.08, bounce: 0.3 },
    thinking:  { eye: 'open',   smile: -0.1, open: 0,    blush: 0.35, brow: 3,   tilt: -9, eyeScale: 0.96, bounce: 0.2 },
    sad:       { eye: 'open',   smile: -0.8, open: 0,    blush: 0.2,  brow: 6,   tilt: 6,  eyeScale: 0.98, bounce: 0.15 },
    sleepy:    { eye: 'closed', smile: 0.2,  open: 0,    blush: 0.6,  brow: 2,   tilt: 8,  eyeScale: 1,    bounce: 0.12 },
    love:      { eye: 'happy',  smile: 0.9,  open: 0.15, blush: 1.4,  brow: -2,  tilt: -7, eyeScale: 1,    bounce: 0.45 },
  };

  let uid = 0;
  const HTMLBase = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

  class RigElement extends HTMLBase {
    static get observedAttributes() { return ['mood', 'paused', 'idle', 'look', 'variant']; }
    constructor() {
      super();
      this._id = (this.constructor.prefix || 'rg') + (++uid);
      this.attachShadow({ mode: 'open' });
      this._actions = []; this._particles = []; this._audio = 0; this._time = 0;
      this._blinkAt = rnd(1, 3); this._blinkT = -1; this._saccadeAt = 0.6; this._idleLook = [0, 0];
      const S = (v, k, d) => new Spring(v, k, d);
      this._s = {
        lookX: S(0, 220, 26), lookY: S(0, 220, 26), tilt: S(0, 60, 10), smile: S(0.35, 120, 16), open: S(0, 260, 22),
        blush: S(0.45, 40, 10), brow: S(0, 90, 12), eyeScale: S(1, 150, 13), eOpen: S(1, 90, 16), eHappy: S(0, 90, 16), eClosed: S(0, 90, 16),
        squash: S(0, 160, 9), lift: S(0, 120, 12), lean: S(0, 70, 10),
      };
      const extra = this.springs ? this.springs() : {};
      Object.keys(extra).forEach(k => { this._s[k] = S(...extra[k]); });
    }
    get paused() { return this.hasAttribute('paused'); }
    connectedCallback() {
      if (!this._built) this._render();
      live.add(this);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      if (!this._io && 'IntersectionObserver' in window) {
        this._io = new IntersectionObserver(es => { es.forEach(e => { this._offscreen = !e.isIntersecting; }); });
        this._io.observe(this);
      }
    }
    disconnectedCallback() { live.delete(this); }
    attributeChangedCallback(n, o, v) {
      if (!this._built) return;
      if (n === 'mood') this.setMood(v || 'calm');
      if (n === 'variant') { this._render(); }
    }
    _render() {
      const C = this.constructor;
      this.shadowRoot.innerHTML = `<style>
        :host{display:inline-block;position:relative;line-height:0;aspect-ratio:${C.aspect || '1/1'};-webkit-tap-highlight-color:transparent;contain:layout style;user-select:none;-webkit-user-select:none}
        svg{width:100%;height:100%;overflow:visible;display:block}
        [data-part]{transition:filter .35s ease}
        .hl{filter:drop-shadow(0 0 8px #FFC93C) brightness(1.1)}
      </style><svg xmlns="${NS}" viewBox="${C.viewBox}" role="img" aria-label="${C.label || 'character'}">${this.markup(this._id)}<g data-rig="fx"></g></svg>`;
      this._g = {};
      const names = ['eyeL', 'eyeR', 'eyeOpenL', 'eyeOpenR', 'eyeHappyL', 'eyeHappyR', 'eyeClosedL', 'eyeClosedR', 'lidL', 'lidR', 'pupilL', 'pupilR', 'mouth', 'cheekL', 'cheekR', 'fx'].concat(this.rigNames || []);
      names.forEach(n => { this._g[n] = this.shadowRoot.querySelector(`[data-rig="${n}"]`); });
      this._svg = this.shadowRoot.querySelector('svg');
      this._built = true;
      this.setMood(this.getAttribute('mood') || 'calm', true);
      if (!this._pokeWired) { this._pokeWired = true; this.addEventListener('pointerdown', () => this.poke && this.poke()); }
    }
    _moods() { return Object.assign({}, BASE_MOODS, this.constructor.moods || {}); }
    get mood() { return this._mood; }
    setMood(m, instant) {
      const all = this._moods(), M = all[m] || all.calm;
      this._mood = all[m] ? m : 'calm';
      const s = this._s;
      s.smile.t = M.smile; s.open.t = M.open; s.blush.t = M.blush; s.brow.t = M.brow; s.eyeScale.t = M.eyeScale;
      s.eOpen.t = M.eye === 'open' ? 1 : 0; s.eHappy.t = M.eye === 'happy' ? 1 : 0; s.eClosed.t = M.eye === 'closed' ? 1 : 0;
      this._moodTilt = M.tilt; this._bounce = M.bounce; this._moodOpen = M.open;
      if (instant) Object.values(s).forEach(sp => { sp.v = sp.t; sp.vel = 0; });
      else if (m === 'surprised' || m === 'excited') { s.squash.kick(-3); s.lift.kick(-180); }
      if (this.getAttribute('mood') !== this._mood) this.setAttribute('mood', this._mood);
      return this;
    }
    /* timed action: fn(p, t, ch) adds offsets to the channel object each frame */
    act(dur, fn, name) {
      if (name) this._actions = this._actions.filter(a => a.name !== name);
      this._actions.push({ t0: this._time, dur, fn, name });
      return new Promise(r => setTimeout(r, dur * 1000));
    }
    lookAt(x, y) { this._forced = x == null ? null : [clamp(x, -1, 1), clamp(y || 0, -1, 1)]; return this; }
    setAudioLevel(v) { this._audio = clamp(v, 0, 1); }
    /* talk for sec seconds with procedural lip flaps (when no audio analyser is wired) */
    talk(sec = 1.2) {
      return this.act(sec, (p, t, ch) => { ch.open += (Math.abs(Math.sin(t * 17)) * 0.55 + Math.abs(Math.sin(t * 7.3)) * 0.2) * env(p, 8); ch.headBob += Math.sin(t * 9) * 1.4 * env(p, 6); }, 'talk');
    }
    hop(h = 46) {
      return this.act(0.78, (p, t, ch) => {
        if (p < 0.2) ch.squash -= bell(p / 0.4) * 0.14;
        else if (p < 0.78) { const q = (p - 0.2) / 0.58; ch.lift -= Math.sin(q * Math.PI) * h; ch.squash += Math.sin(q * Math.PI) * 0.07; ch.armL += bell(q) * 50; ch.armR += bell(q) * 50; }
        else ch.squash -= bell((p - 0.78) / 0.22) * 0.1;
      }, 'hop');
    }
    jump(n = 3, h = 40) { const one = () => this.hop(h); let pr = Promise.resolve(); for (let i = 0; i < n; i++) pr = pr.then(one); return pr; }
    wiggle(sec = 1.6) {
      return this.act(sec, (p, t, ch) => { const e = env(p, 5); ch.lean += Math.sin(t * 11) * 8 * e; ch.squash += Math.sin(t * 22) * 0.03 * e; ch.happy += e; }, 'wiggle');
    }
    dance(sec = 3) {
      this.emit('note', 2);
      return this.act(sec, (p, t, ch) => {
        const e = env(p, 5), ph = t * Math.PI * 2 * 2;
        ch.lean += Math.sin(ph / 2) * 9 * e; ch.lift -= Math.max(0, Math.sin(ph)) * 16 * e; ch.squash -= Math.max(0, Math.sin(ph)) * 0.05 * e;
        ch.armL += (40 + Math.sin(ph) * 40) * Math.max(0, Math.sin(ph / 2)) * e; ch.armR += (40 + Math.sin(ph) * 40) * Math.max(0, -Math.sin(ph / 2)) * e;
        ch.happy += e; ch.headRot += Math.sin(ph / 2 + 0.6) * 6 * e;
        if (Math.random() < 0.025 * e) this.emit('note', 1);
      }, 'dance');
    }
    cheer(sec = 1.8) {
      this.emit('sparkle', 4); this.emit('heart', 2);
      return this.act(sec, (p, t, ch) => {
        const e = env(p, 4);
        ch.armL += (130 + Math.sin(t * 14) * 14) * e; ch.armR += (130 + Math.sin(t * 14 + 1) * 14) * e; ch.happy += e; ch.open += 0.5 * e; ch.lift -= Math.abs(Math.sin(t * 9)) * 14 * e;
      }, 'cheer');
    }
    /* "no, no": head shake, worried mouth */
    shake(sec = 1.1) {
      this.emit('puff', 3);
      return this.act(sec, (p, t, ch) => { const e = bell(p); ch.headRot += Math.sin(t * 34) * 9 * e; ch.lookX += Math.sin(t * 34) * 0.8 * e; ch.smile -= 1.1 * e; ch.lean += Math.sin(t * 30) * 2 * e; }, 'shake');
    }
    nod(n = 2) {
      return this.act(0.45 * n, (p, t, ch) => { ch.headBob += Math.abs(Math.sin(p * Math.PI * n)) * 9; ch.lookY += Math.sin(p * Math.PI * n) * 0.4; }, 'nod');
    }
    wave(sec = 1.8) {
      return this.act(sec, (p, t, ch) => { const e = env(p, 5); ch.armR += (128 + Math.sin(t * 15) * 22) * e; ch.happy += e * 0.7; ch.headRot -= 5 * e; }, 'wave');
    }
    point(dir = 1, sec = 1.6) {
      return this.act(sec, (p, t, ch) => { const e = env(p, 5); if (dir > 0) ch.armR += 95 * e; else ch.armL += 95 * e; ch.lookX += dir * 0.9 * e; ch.headRot += dir * 6 * e; }, 'point');
    }
    highlight(part) {
      if (!this._built) return;
      this.shadowRoot.querySelectorAll('.hl').forEach(n => n.classList.remove('hl'));
      if (part) this.shadowRoot.querySelectorAll(`[data-part="${part}"]`).forEach(n => n.classList.add('hl'));
    }
    emit(type, n = 1, at) {
      if (!this._built || !FX[type]) return;
      const C = this.constructor, o = at || C.emitAt || [200, 120];
      for (let i = 0; i < n; i++) {
        const g = document.createElementNS(NS, 'g');
        g.innerHTML = FX[type];
        g.setAttribute('fill', FX_COLORS[type]); g.style.color = FX_COLORS[type];
        this._g.fx.appendChild(g);
        this._particles.push({ g, type, x: o[0] + rnd(-60, 60), y: o[1] + rnd(-30, 20), vx: rnd(-50, 50), vy: rnd(-150, -60), r: rnd(-30, 30), vr: rnd(-120, 120), life: 0, max: rnd(1.1, 1.8), s: rnd(0.8, 1.3) });
      }
    }
    _updateParticles(dt) {
      this._particles = this._particles.filter(q => {
        q.life += dt;
        if (q.life > q.max) { q.g.remove(); return false; }
        const k = q.life / q.max;
        q.vy += (q.type === 'steam' || q.type === 'note' || q.type === 'z' ? -10 : 140) * dt * (q.type === 'heart' || q.type === 'sparkle' ? 0.25 : 1);
        q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
        const sc = q.s * (k < 0.15 ? easeOut(k / 0.15) : 1) * (q.type === 'puff' ? 1 + k : 1);
        q.g.setAttribute('transform', `translate(${f1(q.x)} ${f1(q.y)}) rotate(${f1(q.r)}) scale(${sc.toFixed(3)})`);
        q.g.setAttribute('opacity', (1 - Math.pow(k, 3)).toFixed(3));
        return true;
      });
    }
    step(dt = 1 / 30) { this._update(dt, performance.now() / 1000); }

    _update(dt, now) {
      this._time += dt;
      const s = this._s, t = this._time, idle = this.getAttribute('idle') || 'full';
      const amp = idle === 'none' || reduceMotion ? 0 : idle === 'low' ? 0.5 : 1;

      /* blink */
      if (t > this._blinkAt && this._blinkT < 0) { this._blinkT = 0; }
      let lid = 0;
      if (this._blinkT >= 0) {
        this._blinkT += dt; const b = this._blinkT / 0.16; lid = b < 1 ? Math.sin(b * Math.PI) : 0;
        if (b >= 1) { this._blinkT = -1; this._blinkAt = t + (Math.random() < 0.2 ? 0.25 : rnd(2.2, 5)); }
      }
      /* look: forced > pointer (if track) > idle saccades */
      let lx = this._idleLook[0], ly = this._idleLook[1];
      if (t > this._saccadeAt) { this._idleLook = [rnd(-0.6, 0.6) * amp, rnd(-0.35, 0.35) * amp]; this._saccadeAt = t + rnd(1.2, 3.4); }
      if (this.hasAttribute('track') && performance.now() - pointer.t < 4000) {
        if (!this._rect || now - this._rectAt > 0.5) { this._rect = this.getBoundingClientRect(); this._rectAt = now; }
        const r = this._rect;
        lx = clamp((pointer.x - (r.left + r.width / 2)) / (r.width * 1.4), -1, 1); ly = clamp((pointer.y - (r.top + r.height * 0.35)) / (r.height * 1.4), -1, 1);
      }
      if (this._forced) [lx, ly] = this._forced;
      s.lookX.t = lx; s.lookY.t = ly;
      s.tilt.t = this._moodTilt + lx * 6;
      s.open.t = Math.max(this._moodOpen, this._audio * 0.95);
      Object.values(s).forEach(sp => sp.step(dt));

      /* channel object: springs + additive action offsets */
      const ch = {
        lookX: s.lookX.v, lookY: s.lookY.v, tilt: s.tilt.v, smile: s.smile.v, open: s.open.v, blush: s.blush.v, brow: s.brow.v, eyeScale: s.eyeScale.v,
        eOpen: s.eOpen.v, eHappy: s.eHappy.v, eClosed: s.eClosed.v, squash: s.squash.v, lift: s.lift.v, lean: s.lean.v,
        armL: 0, armR: 0, headRot: 0, headBob: 0, happy: 0, closed: 0, lid, t, amp,
        breath: Math.sin(t * Math.PI * 2 * (0.32 + this._bounce * 0.2)) * amp,
      };
      Object.keys(s).forEach(k => { if (!(k in ch)) ch[k] = s[k].v; });
      this._actions = this._actions.filter(a => {
        const p = (t - a.t0) / a.dur;
        if (p >= 1) return false;
        a.fn(clamp(p, 0, 1), t - a.t0, ch); return true;
      });
      const hm = clamp(ch.happy, 0, 1), cm = clamp(ch.closed, 0, 1);
      ch.eHappy = clamp(ch.eHappy + hm, 0, 1); ch.eOpen = clamp(ch.eOpen - hm - cm, 0, 1); ch.eClosed = clamp(ch.eClosed + cm - hm * 0.5, 0, 1);
      if (hm) ch.smile = Math.max(ch.smile, lerp(ch.smile, 1, hm));

      this._poseFace(ch);
      this.pose(ch, dt, t);
      this._updateParticles(dt);
    }
    _poseFace(ch) {
      const g = this._g, C = this.constructor, mw = C.mouthW || 16;
      const sx = 1, sy = ch.eyeScale;
      ['L', 'R'].forEach(side => {
        if (!g['eye' + side]) return;
        const base = C.eyes[side];
        g['eye' + side].setAttribute('transform', `translate(${f1(base[0] + ch.lookX * 3)} ${f1(base[1] + ch.lookY * 2 + ch.brow * 0.1)}) scale(${sx * ch.eyeScale} ${sy})`);
        g['pupil' + side] && g['pupil' + side].setAttribute('transform', `translate(${f1(ch.lookX * (C.pupilTravel || 5))} ${f1(ch.lookY * (C.pupilTravel || 5) * 0.8)})`);
        const lidV = clamp(ch.lid + (ch.mood === 'sleepy' ? 0.4 : 0), 0, 1);
        g['lid' + side] && g['lid' + side].setAttribute('transform', `scale(1 ${lidV.toFixed(3)})`);
        g['eyeOpen' + side].setAttribute('opacity', clamp(ch.eOpen, 0, 1).toFixed(3));
        g['eyeHappy' + side].setAttribute('opacity', clamp(ch.eHappy, 0, 1).toFixed(3));
        g['eyeClosed' + side].setAttribute('opacity', clamp(ch.eClosed, 0, 1).toFixed(3));
      });
      if (g.mouth) {
        g.mouth.setAttribute('d', mouthPath(mw * (1 + ch.open * 0.12), clamp(ch.smile, -1, 1.2), clamp(ch.open, 0, 1)));
        const mp = C.mouthAt || [0, 0];
        g.mouth.parentNode.setAttribute('transform', `translate(${f1(mp[0] + ch.lookX * 3)} ${f1(mp[1] + ch.lookY * 2)})`);
      }
      ['L', 'R'].forEach(side => {
        const c = g['cheek' + side]; if (!c) return;
        c.setAttribute('opacity', clamp(ch.blush, 0, 1.4).toFixed(3));
      });
    }

    /* ── export ── */
    toSVG(opts = {}) {
      const svg = this._svg.cloneNode(true), C = this.constructor;
      const vb = opts.viewBox || C.exportViewBox || C.viewBox, [, , w, h] = vb.split(' ').map(Number);
      svg.setAttribute('viewBox', vb); svg.setAttribute('width', opts.width || w); svg.setAttribute('height', Math.round((opts.width || w) * h / w));
      svg.querySelectorAll('.hl').forEach(n => n.classList.remove('hl'));
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
    }
    toPNG(width = 1024) {
      const svg = this.toSVG({ width });
      return new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); res(c.toDataURL('image/png')); };
        img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }
  }

  /* helpers for subclasses */
  const tf = (el, s) => { if (el && el._tf !== s) { el.setAttribute('transform', s); el._tf = s; } };
  const stop = (o, col, op) => `<stop offset="${o}" stop-color="${col}"${op == null ? '' : ` stop-opacity="${op}"`}/>`;
  const cheekMarkup = (id, side, x, y, rx = 17, ry = 10) => `<g data-rig="cheek${side}" transform="translate(${x} ${y})"><ellipse rx="${rx}" ry="${ry}" fill="url(#${id}-cheek)"/><ellipse cx="${f1(-rx * 0.3)}" cy="${f1(-ry * 0.35)}" rx="${f1(rx * 0.2)}" ry="${f1(ry * 0.22)}" fill="#fff" opacity=".75"/></g>`;
  const cheekDef = (id, col = '#FF7E9D') => `<radialGradient id="${id}-cheek" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset=".55" stop-color="${col}" stop-opacity=".6"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;

  root.RigCore = { Spring, RigElement, mouthPath, eyeMarkup, eyeDefs, cheekMarkup, cheekDef, FX, FX_COLORS, BASE_MOODS, clamp, lerp, rnd, bell, easeOut, easeInOut, env, f1, tf, stop, reduceMotion };
})(typeof window !== 'undefined' ? window : globalThis);
