/* gaze.js — where somebody looks.
   Eyes jump first (saccade: ~30 ms + 2 ms per degree), the head follows a moment later and only as far as a person would turn it,
   chest and neck share large turns, the eyes counter-rotate while the head moves, both eyes converge on the point,
   and tiny jumps every second keep them alive. Without instructions the gaze wanders calmly. */
import { qmul, qimul, qmuli, qrot, qirot, qypr, qnorm, clamp, sat, lerp, approach, springTo, smoother, wrapPi, DEG } from './mathx.js';

const t = new Float64Array(32), v = new Float64Array(12);
const comfort = (a, most, knee) => { const x = Math.abs(a); return Math.sign(a) * Math.max(0, x - most * (1 - Math.exp(-x / knee))); };     // part of an angle the head takes over
const EYE = { side: 33 * DEG, up: 24 * DEG, down: 30 * DEG }, HEAD = { yaw: 62 * DEG, up: 26 * DEG, down: 34 * DEG };

export class Gaze {
  constructor(rig, random) {
    this.rig = rig; this.random = random; const I = rig.index; this.ok = rig.has('Head', 'Neck', 'Spine2'); this.eyes = ['LeftEye', 'RightEye'].map(n => I[n]).filter(i => i !== undefined); this.H = I.Head; this.N = I.Neck; this.C = I.Spine2;
    this.explicit = null; this.xw = 1; this.auto = { kind: 'camera', p: new Float64Array(3), until: 0 }; this.p = new Float64Array([0, 1.45, 4]); this.time = random() * 9;
    this.dir = new Float64Array([0, 0]); this.near = .25; this.sac = { on: false, t: 0, d: .05, y0: 0, p0: 0 }; this.rest = 0; this.headYaw = new Float64Array(2); this.headPitch = new Float64Array(2); this.goalYaw = 0; this.goalPitch = 0; this.lpYaw = 0; this.lpPitch = 0; this.hw = .45;
    this.jit = new Float64Array(4); this.jitAt = 0; this.extra = new Float64Array(3); this.eyeYaw = new Float64Array(2); this.eyePitch = new Float64Array(2); this.blink = false; this.first = true; this.weight = 1;
  }
  /** 'camera' | THREE.Vector3 (world) | Character | null (= the clip decides, or a calm wandering gaze) */
  look(target, { weight = 1 } = {}) { this.explicit = target ?? null; this.xw = weight; }
  /** choose the point to look at (model space) and how much the head joins in */
  _point(dt, pose, ctx, track) {
    const p = this.p, W = pose.wp, H = this.H * 3; let hw = .45, ex = this.explicit; this.kind = 'person';
    if (ex) { hw = .85 * this.xw; if (ex === 'camera') { p[0] = ctx.camera[0]; p[1] = ctx.camera[1]; p[2] = ctx.camera[2]; } else if (ex.isVector3) { ctx.toModel(ex.x, ex.y, ex.z, p); this.kind = 'thing'; } else if (ex.eyePoint) { const e = ex.eyePoint(); ctx.toModel(e.x, e.y, e.z, p); } else ex = null; if (typeof ex === 'string' && ex !== 'camera') track = ex, ex = null; }
    if (!ex && track) {
      hw = .22; this.kind = 'thing'; const hx = W[H], hy = W[H + 1], hz = W[H + 2];
      if (track === 'camera') { p[0] = ctx.camera[0]; p[1] = ctx.camera[1]; p[2] = ctx.camera[2]; this.kind = 'person'; }
      else if (/hand/i.test(track)) { const I = this.rig.index, l = (I.LeftHandMiddle1 ?? I.LeftHand) * 3, r = (I.RightHandMiddle1 ?? I.RightHand) * 3, k = /left/i.test(track) ? 1 : /right/i.test(track) ? 0 : clamp(.5 + (W[l + 1] - W[r + 1]) * 3, 0, 1); for (let j = 0; j < 3; j++) p[j] = lerp(W[r + j], W[l + j], k); }
      else if (track === 'up') { p[0] = hx * .5; p[1] = hy + 2.1; p[2] = hz + 3.4; } else if (track === 'down') { p[0] = hx; p[1] = hy - 1.0; p[2] = hz + .75; } else if (track === 'left') { p[0] = hx + 3; p[1] = hy; p[2] = hz + 2.6; } else if (track === 'right') { p[0] = hx - 3; p[1] = hy; p[2] = hz + 2.6; }
      else if (track.length === 3) { p[0] = track[0]; p[1] = track[1]; p[2] = track[2]; } else { p[0] = hx; p[1] = hy; p[2] = hz + 4; }
    } else if (!ex) {                                           // nobody asked for anything: look at the class, then somewhere else for a moment
      const a = this.auto, r = this.random; if (this.time > a.until) { const c = r(); if (a.kind !== 'camera' && c < .75 || c < .35) { a.kind = 'camera'; a.until = this.time + 1.8 + r() * 3.6; } else { a.kind = 'around'; const y = (r() - .5) * 64 * DEG, q = (r() * 15 - 6) * DEG, d = 2 + r() * 3; a.p[0] = Math.sin(y) * d; a.p[1] = 1.45 - Math.sin(q) * d; a.p[2] = Math.cos(y) * d; a.until = this.time + .7 + r() * 1.7; } }
      hw = a.kind === 'camera' ? .5 : .35; if (a.kind === 'camera') { p[0] = ctx.camera[0]; p[1] = ctx.camera[1]; p[2] = ctx.camera[2]; } else { p[0] = a.p[0]; p[1] = a.p[1]; p[2] = a.p[2]; this.kind = 'thing'; }
    }
    this.hw += (hw - this.hw) * approach(dt, .18);
  }
  solve(dt, pose, ctx, track) {
    if (!this.ok) return; const rig = this.rig, W = pose.wp; this.time += dt; this._point(dt, pose, ctx, track); this.blink = false;
    // eye centre and the target seen from the chest
    let ex = 0, ey = 0, ez = 0; if (this.eyes.length === 2) { for (const e of this.eyes) { ex += W[e * 3] * .5; ey += W[e * 3 + 1] * .5; ez += W[e * 3 + 2] * .5; } } else { ex = W[this.H * 3]; ey = W[this.H * 3 + 1] + .06; ez = W[this.H * 3 + 2] + .08; }
    let dx = this.p[0] - ex, dy = this.p[1] - ey, dz = this.p[2] - ez, dist = Math.hypot(dx, dy, dz); if (!(dist > .02)) { dx = 0; dy = 0; dz = 1; dist = 1; } v[0] = dx / dist; v[1] = dy / dist; v[2] = dz / dist;
    const my = Math.atan2(v[0], v[2]), mp = -Math.asin(clamp(v[1], -1, 1));                                                     // direction in model space (yaw, pitch down)
    rig.delta(t, 0, pose, this.C); qirot(v, 3, t, 0, v, 0); const ty = Math.atan2(v[3], v[5]), tp = -Math.asin(clamp(v[4], -1, 1));
    // the authored head direction; only its slow part is replaced, quick nods and shakes stay
    rig.delta(t, 4, pose, this.H); qimul(t, 8, t, 0, t, 4); v[6] = 0; v[7] = 0; v[8] = 1; qrot(v, 6, t, 8, v, 6); const ay = Math.atan2(v[6], v[8]), ap = -Math.asin(clamp(v[7], -1, 1)); if (this.first) { this.lpYaw = ay; this.lpPitch = ap; }
    const lp = approach(dt, .38); this.lpYaw += wrapPi(ay - this.lpYaw) * lp; this.lpPitch += (ap - this.lpPitch) * lp;
    const front = Math.abs(ty) < 150 * DEG, wantY = front ? clamp(comfort(ty, 14 * DEG, 18 * DEG), -HEAD.yaw, HEAD.yaw) : Math.sign(ty) * HEAD.yaw, wantP = clamp(comfort(tp, 9 * DEG, 14 * DEG), -HEAD.up, HEAD.down), k = this.hw * this.weight;
    const gy = (wantY - this.lpYaw) * k, gp = (wantP - this.lpPitch) * k, lag = approach(dt, .07); this.goalYaw += (gy - this.goalYaw) * lag; this.goalPitch += (gp - this.goalPitch) * lag;
    const big = Math.abs(this.goalYaw - this.headYaw[0]), hl = .15 + .12 * sat(big / (40 * DEG)); if (this.first) { this.headYaw[0] = this.goalYaw = gy; this.headPitch[0] = this.goalPitch = gp; } else { springTo(this.headYaw, 0, this.goalYaw, hl, dt); springTo(this.headPitch, 0, this.goalPitch, hl * .9, dt); }
    const Y = this.headYaw[0] + this.extra[0], dip = Math.min(.06, Math.abs(this.headYaw[1]) * .018), Pt = this.headPitch[0] + this.extra[1] + dip, R = -this.headYaw[0] * .1 + this.extra[2], chest = .06 + .16 * sat((Math.abs(this.headYaw[0]) - 18 * DEG) / (40 * DEG));
    if (Math.abs(Y) + Math.abs(Pt) + Math.abs(R) > 1e-5) { this._turn(pose, this.C, this.headYaw[0] * chest, this.headPitch[0] * chest * .5, 0); this._turn(pose, this.N, Y * .42 - this.headYaw[0] * chest * .42, Pt * .4 - this.headPitch[0] * chest * .2, R * .35); this._turn(pose, this.H, Y * .58 - this.headYaw[0] * chest * .58, Pt * .6 - this.headPitch[0] * chest * .3, R * .65); }
    this._eyes(dt, pose, my, mp, dist);
    this.first = false;
  }
  /** rotate a bone about the chest's own axes; t[0..3] still holds the chest rotation of this frame */
  _turn(pose, i, y, p, r) { qypr(t, 12, y, p, r); qmul(t, 16, t, 0, t, 12); qmuli(t, 16, t, 16, t, 0); qmul(t, 20, t, 16, pose.wq, i * 4); this.rig.setWorldRotation(pose, i, t, 20); }
  _eyes(dt, pose, my, mp, dist) {
    const d = this.dir, s = this.sac, r = this.random; if (this.first) { d[0] = my; d[1] = mp; this.near = 1 / dist; }
    this.near += (1 / Math.max(.12, dist) - this.near) * approach(dt, .09); const ey = wrapPi(my - d[0]), ep = mp - d[1], err = Math.hypot(ey * Math.cos(mp), ep); this.rest -= dt;
    if (s.on) { s.t += dt; const e = smoother(s.t / s.d); d[0] = s.y0 + wrapPi(my - s.y0) * e; d[1] = lerp(s.p0, mp, e); if (s.t >= s.d) { s.on = false; this.rest = .11 + r() * .08; } }
    else if (err > 3.2 * DEG && this.rest <= 0) { s.on = true; s.t = 0; s.d = clamp(.028 + err / DEG * .0021, .03, .13); s.y0 = d[0]; s.p0 = d[1]; if (err > 17 * DEG && r() < .72) this.blink = true; }
    else { const k = approach(dt, .05); d[0] += ey * k; d[1] += ep * k; }                                                            // smooth pursuit of something that moves
    if (this.time > this.jitAt) { this.jitAt = this.time + .45 + r() * r() * 2.6; const j = this.jit; if (this.kind === 'person') { const w = r(); j[2] = (w < .38 ? 1.15 : w < .76 ? -1.15 : 0) * DEG + (r() - .5) * .5 * DEG; j[3] = (w < .76 ? -.3 : 1.5) * DEG + (r() - .5) * .4 * DEG; } else { j[2] = (r() - .5) * 2.6 * DEG; j[3] = (r() - .5) * 1.8 * DEG; } }
    const k = approach(dt, .012); this.jit[0] += (this.jit[2] - this.jit[0]) * k; this.jit[1] += (this.jit[3] - this.jit[1]) * k;
    if (this.eyes.length < 2) return; const yaw = d[0] + this.jit[0], pit = d[1] + this.jit[1], D = 1 / Math.max(.05, this.near), cp = Math.cos(pit), W = pose.wp, a = this.eyes[0] * 3, b = this.eyes[1] * 3; v[0] = (W[a] + W[b]) * .5 + Math.sin(yaw) * cp * D; v[1] = (W[a + 1] + W[b + 1]) * .5 - Math.sin(pit) * D; v[2] = (W[a + 2] + W[b + 2]) * .5 + Math.cos(yaw) * cp * D;
    this.rig.delta(t, 0, pose, this.H);
    for (let i = 0; i < 2; i++) {
      const e = this.eyes[i], o = e * 3; v[3] = v[0] - W[o]; v[4] = v[1] - W[o + 1]; v[5] = v[2] - W[o + 2]; qirot(v, 6, t, 0, v, 3); const h = Math.hypot(v[6], v[7], v[8]) || 1; let y = Math.atan2(v[6], v[8]), p = -Math.asin(clamp(v[7] / h, -1, 1)); if (Math.abs(y) > 2.2) y = Math.sign(y) * 2.2; y = EYE.side * Math.tanh(y / EYE.side * 1.02); p = p > 0 ? EYE.down * Math.tanh(p / EYE.down * 1.02) : EYE.up * Math.tanh(p / EYE.up * 1.02);
      this.eyeYaw[i] = y; this.eyePitch[i] = p; qypr(t, 12, y, p, 0); qmul(t, 16, t, 0, t, 12); qmul(t, 20, t, 16, this.rig.wq0, e * 4); this.rig.setWorldRotation(pose, e, t, 20);
    }
  }
  /** after a teleport or a long pause: start again without a visible jump */
  reset() { this.first = true; this.headYaw.fill(0); this.headPitch.fill(0); this.sac.on = false; }
}
