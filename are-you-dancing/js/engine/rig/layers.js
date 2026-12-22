/* layers.js — what plays: one full-body base clip plus any number of masked overlays.
   · Base: when the clip changes, nothing is cross-faded. The new clip plays at once and the difference to the pose on screen
     (rotation, speed) is carried over and dies away on a quintic curve ("inertial blending"), so even an interrupted
     transition never pops and never averages two gestures into mush.
   · Overlays: additive (nod, shake: relative to the clip's first frame) or override (clap with standing legs), each with a feathered bone mask. */
import { mask } from './skeleton.js';
import { qmul, qmuli, qimul, qlog, qexp, qnlerp, qcopy, smooth, sat, clamp } from './mathx.js';

export class Layers {
  constructor(rig) {
    const n = rig.n; this.rig = rig; this.base = null; this.overlays = [];
    this.q = Float64Array.from(rig.q0); this.hip = Float64Array.from(rig.p0.subarray(rig.index.Hips * 3, rig.index.Hips * 3 + 3));     // result of the base layer
    this.q1 = Float64Array.from(this.q); this.hip1 = Float64Array.from(this.hip); this.dt1 = 1 / 60;                                    // the frame before (for velocities)
    this.off = new Float64Array(n * 3); this.vel = new Float64Array(n * 3); this.hoff = new Float64Array(3); this.hvel = new Float64Array(3); this.T = 0; this.s = 1;
    this.tq = new Float64Array(n * 4); this.th = new Float64Array(3); this.t2 = new Float64Array(n * 4); this.t3 = new Float64Array(3); this.k = new Float64Array(8); this.k3 = new Float64Array(6);
    this.onSwitch = null;                                       // (base, seconds) → the leg solver plans its steps
  }

  /** start a full-body clip. Resolves when a one-shot has ended, or when a loop has blended in. */
  play(clip, { fade = .35, loop = clip.loop !== false, speed = 1, at = 0, mirror = false, face = null, tag = '', hold = false } = {}) {
    const old = this.base; at = loop ? ((at % clip.dur) + clip.dur) % clip.dur : clamp(at, 0, clip.dur); let done; const promise = new Promise(r => (done = r));
    this.base = { clip, time: at, speed, loop, mirror, face, tag, hold, done, ended: false, age: 0, fade }; if (old && old.done) { old.done(false); old.done = null; }
    const first = !old, F = first ? 0 : Math.max(0, fade); this._carry(clip, at, loop, speed, mirror, F); this.onSwitch?.(this.base, F); this.base.promise = promise; return promise;
  }
  /** measure offset and speed difference between what is on screen and the first frame of the new clip */
  _carry(clip, at, loop, speed, mirror, T) {
    const r = this.rig, n = r.n, h = Math.max(1e-3, this.dt1); this.T = T; this.s = 0; if (T <= 0) { this.off.fill(0); this.vel.fill(0); this.hoff.fill(0); this.hvel.fill(0); this.s = 1; return; }
    clip.sample(at, r, this.tq, this.th, mirror); let b = at - h * speed; if (b < 0) b = loop ? b + clip.dur : 0; clip.sample(b, r, this.t2, this.t3, mirror); const k = this.k, u = this.k3;
    for (let i = 0; i < n; i++) {
      const q = i * 4, v = i * 3; qmuli(k, 0, this.q, q, this.tq, q); qlog(u, 0, k, 0); qmuli(k, 0, this.q1, q, this.t2, q); qlog(u, 3, k, 0);
      let mag = 0; for (let j = 0; j < 3; j++) { this.off[v + j] = u[j]; let w = (u[j] - u[j + 3]) / h; if (!(Math.abs(w) < 14)) w = 0; this.vel[v + j] = w; mag += w * w; }
      mag = Math.sqrt(mag) * T; const lim = 1.1 + 2.2 * Math.hypot(u[0], u[1], u[2]); if (mag > lim) for (let j = 0; j < 3; j++) this.vel[v + j] *= lim / mag;
    }
    for (let j = 0; j < 3; j++) { this.hoff[j] = this.hip[j] - this.th[j]; const w = (this.hoff[j] - (this.hip1[j] - this.t3[j])) / h; this.hvel[j] = Math.abs(w) < 2.5 ? w : 0; }
  }

  overlay(clip, { mask: m = 'upper', weight = 1, fade = .22, fadeOut = fade * 1.25, additive = m === 'head', loop = false, speed = 1, at = 0, mirror = false } = {}) {
    let done; const promise = new Promise(r => (done = r)); const o = { clip, m: mask(this.rig, m), name: m, weight, fade: Math.max(.01, fade), fadeOut: Math.max(.01, fadeOut), additive, loop, speed, time: at, mirror, w: 0, out: false, done, ref: null, promise };
    if (additive) { o.ref = new Float64Array(this.rig.n * 4); clip.sample(0, this.rig, o.ref, this.t3, mirror); }
    for (const x of this.overlays) if (x.name === m || (m !== 'head' && x.name !== 'head')) this.stop(x, fade);            // same body part: the older gesture gives way
    this.overlays.push(o); return promise;
  }
  stop(o, fade = .25) { if (!o.out) { o.out = true; o.fadeOut = Math.max(.01, fade); o.w0 = o.w; if (o.done) { o.done(false); o.done = null; } } }
  stopOverlays(fade = .25) { for (const o of this.overlays) this.stop(o, fade); }

  /** advance time and write the local pose */
  update(dt, pose) {
    const r = this.rig, n = r.n, b = this.base, HI = r.index.Hips * 3; this.q1.set(this.q); this.hip1.set(this.hip); this.dt1 = dt > 1e-4 ? dt : this.dt1;
    if (b) {
      b.time += dt * b.speed; b.age += dt;
      if (b.loop) { if (b.time >= b.clip.dur || b.time < 0) { b.time = ((b.time % b.clip.dur) + b.clip.dur) % b.clip.dur; b.laps = (b.laps | 0) + 1; } if (b.done && b.age >= b.fade) { b.done(true); b.done = null; } }
      else if (b.time >= b.clip.dur) { b.time = b.clip.dur; if (!b.ended) { b.ended = true; const d = b.done; b.done = null; d?.(true); } }
      b.clip.sample(b.time, r, this.tq, this.th, b.mirror); const s = this.T > 0 ? sat(this.s + dt / this.T) : 1; this.s = s;
      if (s < 1) {
        const s2 = s * s, s3 = s2 * s, h0 = 1 - s3 * (10 - 15 * s + 6 * s2), h1 = this.T * (s - s3 * (6 - 8 * s + 3 * s2)), k = this.k;
        for (let i = 0; i < n; i++) { const v = i * 3, x = this.off[v] * h0 + this.vel[v] * h1, y = this.off[v + 1] * h0 + this.vel[v + 1] * h1, z = this.off[v + 2] * h0 + this.vel[v + 2] * h1; qexp(k, 0, x, y, z); qmul(this.q, i * 4, k, 0, this.tq, i * 4); }
        for (let j = 0; j < 3; j++) this.hip[j] = this.th[j] + this.hoff[j] * h0 + this.hvel[j] * h1;
      } else { this.q.set(this.tq); this.hip.set(this.th); }
    }
    pose.q.set(this.q); pose.p[HI] = this.hip[0]; pose.p[HI + 1] = this.hip[1]; pose.p[HI + 2] = this.hip[2];
    let legs = false;
    for (let j = this.overlays.length - 1; j >= 0; j--) {
      const o = this.overlays[j]; o.time += dt * o.speed; if (o.loop) o.time %= o.clip.dur;
      if (!o.out && !o.loop && o.time >= o.clip.dur - o.fadeOut) { o.out = true; o.w0 = o.w; }                              // a one-shot leaves while its last frames play
      if (o.out) { o.w -= dt / o.fadeOut * Math.max(.05, o.w0 ?? 1); } else o.w = Math.min(1, o.w + dt / o.fade);
      if (o.out && o.w <= 0) { if (o.done) { o.done(true); o.done = null; } this.overlays.splice(j, 1); }
    }
    for (const o of this.overlays) {
      const w = smooth(o.w) * o.weight, q = pose.q, k = this.k; o.clip.sample(o.time, r, this.tq, this.th, o.mirror); if (o.m[HI / 3] > 0) legs = true;
      for (let i = 0; i < n; i++) {
        const a = o.m[i] * w; if (a <= .001) continue; const p = i * 4;
        if (o.additive) { qimul(k, 0, o.ref, p, this.tq, p); k[4] = k[5] = k[6] = 0; k[7] = 1; qnlerp(k, 0, k, 4, k, 0, a); qmul(k, 4, q, p, k, 0); qcopy(q, p, k, 4); }
        else qnlerp(q, p, q, p, this.tq, p, a);
      }
    }
    this.legsOverlaid = legs;
  }
  /** strongest overlay weight on the arms / head (procedural layers calm down under authored gestures) */
  busy(name) { let w = 0; for (const o of this.overlays) if (o.name === name || (name === 'arms' && o.name !== 'head')) w = Math.max(w, smooth(o.w) * o.weight); return w; }
  reset() { this.off.fill(0); this.vel.fill(0); this.s = 1; this.T = 0; for (const o of this.overlays) o.done?.(false); this.overlays.length = 0; }
}
