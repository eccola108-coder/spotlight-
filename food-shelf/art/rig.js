/* ================================================================
   Rig — procedural 2D rig for FoodArt SVG characters (no libraries)
   ----------------------------------------------------------------
   const r = new Rig(svgElement);
   r.update(dt, t)          call every frame (Rig.tickAll does it for all)
   r.jump(power)            anticipation squash → hop → landing squash
   r.wave(sec)  r.cheer()  r.shake()  r.dance(on)  r.bow()
   r.express('smile'|'joy'|'sad'|'o', sec?)
   r.talk(envelope[], fps) lip-sync from an amplitude envelope
   r.lookAt(x, y)          -1..1 eye direction (null = idle saccades)
   r.drop(height)          start high above the ground and fall in (r.onLand(speed) fires)
   ================================================================ */
(function () {
  const all = new Set();
  const P = (el) => (el.getAttribute('data-pivot') || '0,0').split(',').map(Number);
  const spring = (s, target, k, d, dt) => { s.v += ((target - s.x) * k - s.v * d) * dt; s.x += s.v * dt; return s.x; };
  const S = (x = 0) => ({ x, v: 0 });

  class Rig {
    constructor(svg, o = {}) {
      this.svg = svg;
      const q = (s) => svg.querySelector(`[data-rig="${s}"]`);
      const qa = (s) => [...svg.querySelectorAll(s)];
      this.root = q('root'); this.body = q('body'); this.shadow = q('shadow');
      this.bodyP = P(this.body);
      this.shadowRx = +this.shadow.getAttribute('rx');
      this.arms = ['L', 'R'].map(s => q('arm' + s)).map((el, i) => el && { el, p: P(el), base: +el.getAttribute('data-base'), a: S(+el.getAttribute('data-base')), side: i ? 1 : -1 }).filter(Boolean);
      this.sways = qa('[data-rig="sway"]').map(el => ({ el, p: P(el), a: S(), ph: Math.random() * 6 }));
      this.swings = qa('[data-rig="swing"]').map(el => ({ el, p: P(el), a: S(), amp: +(el.getAttribute('data-amp') || 1) }));
      this.faces = qa('[data-face]').map(f => ({
        eyes: [...f.querySelectorAll('[data-rig="eye"]')].map(el => ({ el, p: P(el) })),
        look: f.querySelector('[data-rig="look"]'),
        open: f.querySelector('[data-rig="eyesOpen"]'), joy: f.querySelector('[data-rig="joy"]'),
        brows: f.querySelector('[data-rig="brows"]'),
        m: Object.fromEntries(['smile', 'open', 'sad', 'o'].map(k => [k, f.querySelector(`[data-m="${k}"]`)])),
      }));
      // state
      this.y = 0; this.vy = 0; this.sq = S(); this.lean = S(); this.leanT = 0;
      this.lx = S(); this.ly = S(); this.lookT = null; this.sacc = { x: 0, y: 0, t: 0 };
      this.blink = 0; this.nextBlink = 1 + Math.random() * 3;
      this.expr = 'smile'; this.exprUntil = 0; this.mouth = 0;
      this.env = null; this.envT = 0; this.envFps = 50;
      this.acts = []; this.pending = null; this.dancing = false;
      this.ph = Math.random() * 10; this.t = 0; this.gravity = 2600;
      this.speed = o.speed || 1; this.idle = o.idle !== false;
      this._last = {};
      all.add(this);
    }
    destroy() { all.delete(this); }

    /* ---------- actions ---------- */
    jump(power = 1) {
      if (this.y > 1 || this.pending) return this;
      this.pending = { t: 0.09, power };
      return this;
    }
    wave(sec = 1.4) { this.acts.push({ k: 'wave', t0: this.t, d: sec }); return this; }
    cheer() { this.express('joy', 1.4); this.acts.push({ k: 'up', t0: this.t, d: 1.1 }); this.jump(1.1); setTimeout(() => this.jump(.8), 520); return this; }
    shake() { this.express('sad', 1.3); this.acts.push({ k: 'shake', t0: this.t, d: .7 }); return this; }
    bow() { this.acts.push({ k: 'bow', t0: this.t, d: 1 }); return this; }
    dance(on = true) { this.dancing = on; if (on) this.express('joy', 999); else this.express('smile'); return this; }
    express(e, sec) { this.expr = e; this.exprUntil = sec ? this.t + sec : 0; return this; }
    talk(env, fps = 50) { this.env = env; this.envT = 0; this.envFps = fps; return this; }
    lookAt(x, y) { this.lookT = x == null ? null : { x, y }; return this; }
    drop(h = 600) { this.y = h; this.vy = 0; return this; }
    squash(a = .25) { this.sq.v -= a * 14; return this; }

    /* ---------- frame ---------- */
    update(dt, tAbs) {
      dt = Math.min(dt, 1 / 20) * this.speed;
      const t = (this.t += dt);
      // jump physics with anticipation
      let sqT = 0;
      if (this.pending) {
        this.pending.t -= dt; sqT = .2;
        if (this.pending.t <= 0) { this.vy = 620 * this.pending.power; this.sq.v += 9; this.pending = null; }
      }
      if (this.y > 0 || this.vy > 0) {
        this.vy -= this.gravity * dt; this.y += this.vy * dt;
        sqT = -Math.min(.14, Math.abs(this.vy) / 4000);  // stretch in the air
        if (this.y <= 0) { const hard = Math.abs(this.vy); this.y = 0; this.sq.v += Math.min(14, hard / 70); this.vy = 0; if (this.onLand) this.onLand(hard); }
      }
      // dancing: rhythmic hops + lean
      let leanT = this.leanT, armAdd = [0, 0], bowA = 0;
      if (this.dancing) {
        const b = Math.sin(t * 7.5 + this.ph);
        leanT += b * 9; armAdd = [Math.sin(t * 7.5) * 50 + 90, -Math.sin(t * 7.5 + 1.5) * 50 - 90];
        if (this.y === 0 && !this.pending && Math.random() < dt * 1.6) this.jump(.55);
      }
      // timed actions
      this.acts = this.acts.filter(a => {
        const k = (t - a.t0) / a.d; if (k > 1) return false;
        const env = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * Math.min(1, (1 - k) * 5);
        if (a.k === 'wave') armAdd[1] += env * (-115 + Math.sin(t * 15) * 28);
        if (a.k === 'up') { armAdd[0] += env * 120; armAdd[1] -= env * 120; }
        if (a.k === 'shake') leanT += Math.sin(t * 38) * 11 * (1 - k);
        if (a.k === 'bow') bowA += Math.sin(k * Math.PI) * 16;
        return true;
      });
      // squash spring (+ breathing)
      spring(this.sq, sqT, 340, 15, dt);
      const breathe = this.idle ? Math.sin(t * 2.4 + this.ph) * .022 : 0;
      const sq = this.sq.x, sy = 1 - sq + breathe, sx = 1 + sq * .8 - breathe * .5;
      // lean spring + idle sway
      const idleLean = this.idle ? Math.sin(t * 1.3 + this.ph) * 2.2 : 0;
      spring(this.lean, leanT + idleLean + bowA, 160, 13, dt);
      const [px, py] = this.bodyP;
      this._set(this.root, `translate(0 ${-this.y.toFixed(2)})`);
      this._set(this.body, `translate(${px} ${py}) rotate(${this.lean.x.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-px} ${-py})`);
      const sh = Math.max(.35, 1 - this.y / 260);
      this._set(this.shadow, `translate(100 186) scale(${(sh * (1 + sq * .4)).toFixed(3)} ${sh.toFixed(3)}) translate(-100 -186)`);
      // arms
      for (const a of this.arms) {
        const i = a.side < 0 ? 0 : 1;
        const idleA = this.idle ? Math.sin(t * 2.4 + this.ph + i) * 4 : 0;
        spring(a.a, a.base + armAdd[i] + idleA - a.side * this.vy * .012, 220, 14, dt);
        this._set(a.el, `rotate(${a.a.x.toFixed(2)} ${a.p[0]} ${a.p[1]})`);
      }
      // secondary motion — sways lag behind the body
      const drive = this.vy * .02 + this.lean.v * .12 + this.sq.v * 1.2;
      for (const s of this.sways) {
        spring(s.a, (this.idle ? Math.sin(t * 2 + s.ph) * 4 : 0) - this.lean.x * .6, 90, 6, dt);
        s.a.v -= drive * dt * 30;
        this._set(s.el, `rotate(${s.a.x.toFixed(2)} ${s.p[0]} ${s.p[1]})`);
      }
      for (const s of this.swings) {
        spring(s.a, (this.idle ? Math.sin(t * 1.7 + this.ph) * 3 : 0) * s.amp, 60, 3.2, dt);
        s.a.v -= (this.vy * .015 + this.lean.v * .2) * s.amp * dt * 20;
        this._set(s.el, `rotate(${s.a.x.toFixed(2)} ${s.p[0]} ${s.p[1]})`);
      }
      // expression timeout
      if (this.exprUntil && t > this.exprUntil) { this.expr = 'smile'; this.exprUntil = 0; }
      // blinking
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) { this.blink = .16; this.nextBlink = 1.8 + Math.random() * 3.2; if (Math.random() < .2) this.nextBlink = .25; }
      const bk = this.blink > 0 ? Math.max(.08, Math.abs(this.blink - .08) / .08) : 1; this.blink = Math.max(0, this.blink - dt);
      // look: target or idle saccades
      let tx, ty;
      if (this.lookT) { tx = this.lookT.x; ty = this.lookT.y; }
      else { if (t > this.sacc.t) { this.sacc = { x: (Math.random() * 2 - 1) * .8, y: (Math.random() * 2 - 1) * .5, t: t + .8 + Math.random() * 2.2 }; } tx = this.sacc.x; ty = this.sacc.y; }
      spring(this.lx, tx, 400, 30, dt); spring(this.ly, ty, 400, 30, dt);
      // mouth (lip-sync envelope or expression)
      let open = 0;
      if (this.env) {
        this.envT += dt; const i = Math.floor(this.envT * this.envFps);
        if (i >= this.env.length) this.env = null; else open = this.env[i];
      }
      this.mouth += (open - this.mouth) * Math.min(1, dt * 28);
      const e = this.expr;
      for (const f of this.faces) {
        this._set(f.look, `translate(${(this.lx.x * 4).toFixed(2)} ${(this.ly.x * 3).toFixed(2)})`);
        const joy = e === 'joy' && this.mouth < .05;
        this._op(f.open, joy ? 0 : 1); this._op(f.joy, joy ? 1 : 0);
        const ey = (e === 'sad' ? .8 : e === 'o' ? 1.12 : 1) * bk;
        for (const ey_ of f.eyes) this._set(ey_.el, `translate(${ey_.p[0]} ${ey_.p[1]}) scale(${e === 'o' ? .9 : 1} ${ey.toFixed(3)}) translate(${-ey_.p[0]} ${-ey_.p[1]})`);
        this._op(f.brows, e === 'sad' ? 1 : 0);
        const talking = this.mouth > .06;
        const openAmt = talking ? .35 + this.mouth * .85 : (e === 'joy' ? 1 : 0);
        this._op(f.m.open, openAmt > 0 ? 1 : 0);
        if (openAmt > 0) this._set(f.m.open, `scale(1 ${openAmt.toFixed(3)})`);
        this._op(f.m.smile, !openAmt && (e === 'smile') ? 1 : 0);
        this._op(f.m.sad, !openAmt && e === 'sad' ? 1 : 0);
        this._op(f.m.o, !openAmt && e === 'o' ? 1 : 0);
      }
    }
    // write-through cache: only touch the DOM when a value changes
    _set(el, v) { if (!el) return; if (el.__t !== v) { el.__t = v; el.setAttribute('transform', v); } }
    _op(el, v) { if (!el) return; if (el.__o !== v) { el.__o = v; el.setAttribute('opacity', v); } }

    static tickAll(dt, t) { for (const r of all) if (r.active !== false) r.update(dt, t); }
    static get all() { return all; }
  }
  window.Rig = Rig;
})();
