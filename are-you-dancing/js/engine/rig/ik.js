/* ik.js — analytic two-bone IK, planted feet with little steps when a new clip stands differently, and reaching hands. */
import { qmul, qimul, qmuli, qrot, qirot, qaxis, qfromto, qnorm, qcopy, qslerp, qnlerp, qlog, clamp, sat, smooth, smoother, lerp, approach } from './mathx.js';

const t = new Float64Array(24), u = new Float64Array(24);
const len = (a, i, b, j) => Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]);

/** Bend a → b → c (bone indices) so that the head of c reaches (tx,ty,tz). The bending plane of the current pose is kept;
    (px,py,pz) is only used as the bending direction when the limb is straight. */
export function twoBone(rig, pose, a, b, c, tx, ty, tz, px, py, pz) {
  const P = pose.wp, A = a * 3, B = b * 3, C = c * 3, ab = len(P, A, P, B), bc = len(P, B, P, C), dx = tx - P[A], dy = ty - P[A + 1], dz = tz - P[A + 2]; let at = Math.hypot(dx, dy, dz); if (!(at > 1e-5) || !(ab > 1e-5)) return;
  const full = ab + bc, soft = full * .985; if (at > soft) at = soft + (full * .9995 - soft) * (1 - Math.exp(-(at - soft) / (full * .9995 - soft)));     // soft limit: the knee never snaps straight
  at = Math.max(at, Math.abs(ab - bc) + 1e-3); const ac = Math.max(1e-5, len(P, A, P, C));
  const bx = P[B] - P[A], by = P[B + 1] - P[A + 1], bz = P[B + 2] - P[A + 2], cx = P[C] - P[A], cy = P[C + 1] - P[A + 1], cz = P[C + 2] - P[A + 2];
  const ang = (x, y, z) => Math.acos(clamp((x * x + y * y - z * z) / (2 * x * y), -1, 1));
  const h0 = ang(ab, ac, bc), h1 = ang(ab, at, bc), k0 = ang(ab, bc, ac), k1 = ang(ab, bc, at);
  // bending axis: perpendicular to hip→ankle and hip→knee (falls back to the pole direction)
  let nx = cy * bz - cz * by, ny = cz * bx - cx * bz, nz = cx * by - cy * bx, nl = Math.hypot(nx, ny, nz); const qx = cy * pz - cz * py, qy = cz * px - cx * pz, qz = cx * py - cy * px, ql = Math.hypot(qx, qy, qz) || 1, s = nl / (ab * ac), w = sat((s - .02) / .06);
  if (nl > 1e-9) { nx /= nl; ny /= nl; nz /= nl; } nx = lerp(qx / ql, nx, w); ny = lerp(qy / ql, ny, w); nz = lerp(qz / ql, nz, w); nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
  // axis = (a→c)×(a→b): turning by +angle about it moves the thigh from the line hip→ankle towards the knee side
  qaxis(t, 0, nx, ny, nz, h1 - h0); qaxis(t, 4, nx, ny, nz, (k1 - k0)); qmul(t, 8, t, 0, pose.wq, a * 4); qmul(t, 12, t, 4, pose.wq, b * 4); qmul(t, 12, t, 0, t, 12);
  const g = u; qrotv(g, 0, t, 0, bx, by, bz); const vx = P[C] - P[B], vy = P[C + 1] - P[B + 1], vz = P[C + 2] - P[B + 2]; qmul(t, 16, t, 0, t, 4); qrotv(g, 3, t, 16, vx, vy, vz); let ex = g[0] + g[3], ey = g[1] + g[4], ez = g[2] + g[5]; const el = Math.hypot(ex, ey, ez) || 1, dl = Math.hypot(dx, dy, dz);
  qfromto(t, 20, ex / el, ey / el, ez / el, dx / dl, dy / dl, dz / dl); qmul(t, 8, t, 20, t, 8); qmul(t, 12, t, 20, t, 12); qnorm(t, 8); qnorm(t, 12);
  const pa = rig.parent[a]; qimul(pose.q, a * 4, pose.wq, pa * 4, t, 8); qnorm(pose.q, a * 4); qimul(pose.q, b * 4, t, 8, t, 12); qnorm(pose.q, b * 4); rig.fkFrom(pose, a);
}
function qrotv(o, oi, q, qi, x, y, z) { const qx = q[qi], qy = q[qi + 1], qz = q[qi + 2], qw = q[qi + 3], a = 2 * (qy * z - qz * y), b = 2 * (qz * x - qx * z), c = 2 * (qx * y - qy * x); o[oi] = x + qw * a + qy * c - qz * b; o[oi + 1] = y + qw * b + qz * a - qx * c; o[oi + 2] = z + qw * c + qx * b - qy * a; }

export class Feet {
  constructor(rig) {
    this.rig = rig; this.ok = rig.has('Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'); if (!this.ok) return; const I = rig.index;
    this.side = ['Left', 'Right'].map(s => ({ up: I[s + 'UpLeg'], leg: I[s + 'Leg'], foot: I[s + 'Foot'], toe: I[s + 'ToeBase'], goal: new Float64Array(7), now: new Float64Array(7), from: new Float64Array(7), clip: new Float64Array(7), a: 1, b: 1, lift: 0, planted: 1 }));
    for (const s of this.side) { s.len = Math.hypot(...rig.p0.subarray(s.leg * 3, s.leg * 3 + 3)) + Math.hypot(...rig.p0.subarray(s.foot * 3, s.foot * 3 + 3)); s.ball = rig.wp0[s.toe * 3 + 1]; for (let k = 0; k < 3; k++) s.now[k] = rig.wp0[s.foot * 3 + k]; qcopy(s.now, 3, rig.wq0, s.foot * 4); }
    this.time = 1; this.total = 0; this.drop = 0; this.weight = 1; this.steps = 0;
  }
  /** a new base clip starts: feet that stand somewhere else will take a small step instead of sliding */
  plan(base, fade) {
    if (!this.ok) return; this.time = 0; if (fade <= 0) { this.total = 0; return; } let far = 0; const d = [0, 0], T = base.loop ? (base.time + fade * base.speed) % base.clip.dur : Math.min(base.clip.dur, base.time + fade * base.speed);
    this.side.forEach((s, i) => { s.from.set(s.now); s.landing = base.clip.footAt(T, i, s.clip, 0, base.mirror); qmuli(t, 0, s.clip, 3, s.now, 3); qlog(u, 0, t, 0); d[i] = Math.hypot(s.clip[0] - s.now[0], s.clip[2] - s.now[2]) + .12 * Math.abs(u[1]); far = Math.max(far, d[i]); });
    this.total = clamp(Math.max(fade, .3 + far * 1.3), .25, .95); const first = d[0] >= d[1] ? 0 : 1, both = Math.min(d[0], d[1]) > .025;
    this.side.forEach((s, i) => { const step = d[i] > .025 && s.landing; s.lift = step ? clamp(.012 + d[i] * .16, .014, .06) : 0; if (step) this.steps++; if (both) { s.a = i === first ? .04 : .44; s.b = i === first ? .56 : .98; } else { s.a = .08; s.b = step ? .82 : 1; } });
  }
  /** keep the soles where the clip puts them, whatever the layers above did to hips and spine */
  solve(dt, pose, layers) {
    if (!this.ok || !layers.base || this.weight <= 0) return; const rig = this.rig, b = layers.base, clip = b.clip, HI = rig.index.Hips, free = layers.legsOverlaid; this.time += dt; const x = this.total > 0 ? this.time / this.total : 1; let need = 0;
    for (let i = 0; i < 2; i++) {
      const s = this.side[i], g = s.goal, F = s.foot; s.planted = clip.footAt(b.time, i, s.clip, 0, b.mirror); if (free) { for (let k = 0; k < 3; k++) s.clip[k] = pose.wp[F * 3 + k]; qcopy(s.clip, 3, pose.wq, F * 4); }
      if (x < 1) { const v = sat((x - s.a) / (s.b - s.a)), e = smoother(v); for (let k = 0; k < 3; k++) g[k] = lerp(s.from[k], s.clip[k], e); g[1] += s.lift * 4 * v * (1 - v) * (.55 + .9 * (1 - v)); qslerp(g, 3, s.from, 3, s.clip, 3, e); if (s.lift) { qaxis(t, 0, 1, 0, 0, s.lift * 5.5 * Math.sin(Math.PI * v) * (1 - v)); qmul(g, 3, t, 0, g, 3); } }
      else g.set(s.clip);
      const dx = g[0] - pose.wp[s.up * 3], dy = g[1] - pose.wp[s.up * 3 + 1], dz = g[2] - pose.wp[s.up * 3 + 2], reach = s.len * .992, h2 = dx * dx + dz * dz; if (h2 + dy * dy > reach * reach) need = Math.max(need, -dy - Math.sqrt(Math.max(0, reach * reach - h2)));      // hip too high for this foot
    }
    this.drop += (need - this.drop) * (need > this.drop ? approach(dt, .02) : approach(dt, .18)); if (this.drop > 1e-5) { const p = rig.parent[HI]; u[0] = 0; u[1] = -Math.min(this.drop, .12); u[2] = 0; if (p >= 0) qirot(u, 3, pose.wq, p * 4, u, 0); else { u[3] = 0; u[4] = u[1]; u[5] = 0; } for (let k = 0; k < 3; k++) pose.p[HI * 3 + k] += u[3 + k]; rig.fkFrom(pose, HI); }
    for (let i = 0; i < 2; i++) {
      const s = this.side[i], g = s.goal, W = pose.wq; u[0] = 0; u[1] = 0; u[2] = 1;
      // knee forward = shin rotation applied to its rest "forward" (+Z)
      rig.delta(t, 0, pose, s.leg); qrot(u, 3, t, 0, u, 0); twoBone(rig, pose, s.up, s.leg, s.foot, g[0], g[1], g[2], u[3], u[4], u[5]); rig.setWorldRotation(pose, s.foot, g, 3);
      // never let the ball of the foot dip into the floor
      const low = pose.wp[s.toe * 3 + 1] - s.ball; if (low < -.003) { const ax = pose.wp[s.toe * 3] - pose.wp[s.foot * 3], az = pose.wp[s.toe * 3 + 2] - pose.wp[s.foot * 3 + 2], l = Math.hypot(ax, az) || 1; qaxis(t, 0, -az / l, 0, ax / l, Math.min(.5, -low / .12)); qmul(t, 4, t, 0, g, 3); rig.setWorldRotation(pose, s.foot, t, 4); }
      for (let k = 0; k < 3; k++) s.now[k] = pose.wp[s.foot * 3 + k]; qcopy(s.now, 3, W, s.foot * 4);
    }
  }
}

/** hands that reach for a point (door handle, branch, another hand): c.reach('Right', point, {weight, fade}) */
export class Reach {
  constructor(rig) { this.rig = rig; const I = rig.index; this.arm = {}; for (const s of ['Left', 'Right']) if (rig.has(s + 'Arm', s + 'ForeArm', s + 'Hand')) this.arm[s] = { a: I[s + 'Arm'], b: I[s + 'ForeArm'], c: I[s + 'Hand'], p: new Float64Array(3), w: 0, goal: 0, tau: .15, on: false }; }
  set(side, point, { weight = 1, fade = .4 } = {}) { const r = this.arm[side]; if (!r) return; r.tau = fade / 3; if (point) { r.p[0] = point.x; r.p[1] = point.y; r.p[2] = point.z; r.goal = weight; r.on = true; } else r.goal = 0; }
  solve(dt, pose) {
    for (const s in this.arm) { const r = this.arm[s]; if (!r.on) continue; r.w += (r.goal - r.w) * approach(dt, r.tau); if (r.w < .002 && !r.goal) { r.on = false; continue; }
      const C = r.c * 3, P = pose.wp, w = smooth(r.w); qcopy(u, 8, pose.wq, r.c * 4); twoBone(this.rig, pose, r.a, r.b, r.c, lerp(P[C], r.p[0], w), lerp(P[C + 1], r.p[1], w), lerp(P[C + 2], r.p[2], w), 0, -.6, -.8); this.rig.setWorldRotation(pose, r.c, u, 8); }
  }
}
