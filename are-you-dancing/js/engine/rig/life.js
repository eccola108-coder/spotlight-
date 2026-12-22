/* life.js — everything that keeps a body alive when no clip moves it:
   a personal posture, breathing, slow balance sway, and the twist bones that keep wrists and shoulders from candy-wrapping. */
import { qmul, qimul, qypr, qnorm, qaxis, qset, qlog, noise1, clamp, approach, sat } from './mathx.js';

const t = new Float64Array(16);

/** Posture = small constant angles in degrees, so that four people on the same clip never stand alike.
    lean: + forward, sway: chest roll, turn: chest yaw, chin: + down, tilt: head roll, shoulders: + lifted, open: + shoulders pulled back */
export const POSTURE = {
  lily: { lean: -.6, sway: .8, turn: 1.5, chin: -.5, tilt: 2.2, shoulders: -.8, open: 1.5, breath: 1.0, rate: .27, energy: 1.05 },
  max: { lean: -1.2, sway: -.6, turn: -1.8, chin: -1.2, tilt: -1.2, shoulders: .6, open: 2.5, breath: 1.1, rate: .24, energy: .95 },
  ava: { lean: -.9, sway: -.9, turn: 1.0, chin: .4, tilt: -2.0, shoulders: -1.2, open: 1.0, breath: .9, rate: .28, energy: .9 },
  ben: { lean: 1.0, sway: .7, turn: -1.0, chin: .6, tilt: 1.4, shoulders: .8, open: -.8, breath: 1.05, rate: .25, energy: 1.1 },
  default: { lean: 0, sway: 0, turn: 0, chin: 0, tilt: 0, shoulders: 0, open: 0, breath: 1, rate: .26, energy: 1 },
};
const D = Math.PI / 180;

export class Life {
  constructor(rig, name, random) { this.rig = rig; this.p = POSTURE[name] || POSTURE.default; this.t = random() * 50; this.seed = 1 + Math.floor(random() * 997); this.phase = random(); this.effort = 0; this.weight = 1; this.breath = 0; this.sigh = 0; this.I = rig.index; }
  /** rotate bone i by yaw/pitch/roll measured in canonical axes (independent of the bone's own axes); children follow */
  turn(pose, i, yaw, pitch, roll) {
    if (i === undefined) return; const r = this.rig, p = r.parent[i], q = pose.q, o = i * 4; qypr(t, 0, yaw, pitch, roll);
    // canonical → parent space: conj(Rp0) · d · Rp0, with Rp0 the rest orientation of the parent
    if (p >= 0) { qimul(t, 4, r.wq0, p * 4, t, 0); qmul(t, 4, t, 4, r.wq0, p * 4); qmul(t, 8, t, 4, q, o); } else qmul(t, 8, t, 0, q, o); qset(q, o, t[8], t[9], t[10], t[11]);
  }
  /** calm: 0…1 lowers the added motion while hands are doing something exact */
  apply(dt, pose, calm = 0) {
    this.t += dt; this.effort += ((this.want || 0) - this.effort) * approach(dt, 4); const I = this.I, p = this.p, T = this.t, w = this.weight, s = this.seed, sway = w * (1 - calm * .7) * p.energy;
    // breathing: quick in, slower out, small rest; stronger and faster after dancing
    this.phase += dt * p.rate * (1 + this.effort * .75); this.phase %= 1; const f = this.phase, inh = f < .38 ? .5 - .5 * Math.cos(Math.PI * f / .38) : f < .88 ? .5 + .5 * Math.cos(Math.PI * (f - .38) / .5) : 0, amp = w * p.breath * (1 + this.effort * 1.1 + .25 * noise1(T * .11, s + 9)); this.breath = inh * amp; const b = this.breath;
    this.turn(pose, I.Spine1, 0, (-.55 * b) * D, 0); this.turn(pose, I.Spine2, p.turn * D * .5, (p.lean * .5 - 1.0 * b) * D, p.sway * D);
    const lift = (p.shoulders + 1.15 * b) * D, open = p.open * D; this.turn(pose, I.LeftShoulder, open * .7, 0, lift); this.turn(pose, I.RightShoulder, -open * .7, 0, -lift);
    this.turn(pose, I.LeftArm, 0, 0, -1.0 * b * D); this.turn(pose, I.RightArm, 0, 0, 1.0 * b * D);                                 // hands stay where they are
    // slow balance sway, never repeating
    const a = noise1(T * .23, s), c = noise1(T * .17, s + 1), e = noise1(T * .31, s + 2);
    this.turn(pose, I.Spine, a * .5 * sway * D, (p.lean * .5 + c * .35 * sway) * D, e * .45 * sway * D);
    this.turn(pose, I.Neck, a * -.35 * sway * D, (.9 * b + p.chin * .4 + noise1(T * .41, s + 3) * .5 * sway) * D, (p.tilt * .4 - p.sway * .5) * D);
    this.turn(pose, I.Head, noise1(T * .37, s + 4) * .8 * sway * D, (.35 * b + p.chin * .6 + noise1(T * .53, s + 5) * .55 * sway) * D, (p.tilt * .6 - p.sway * .4 + noise1(T * .29, s + 6) * .7 * sway) * D);
    const H = I.Hips; if (H !== undefined) { t[0] = noise1(T * .19, s + 7) * .0035 * sway; t[1] = -Math.abs(noise1(T * .27, s + 8)) * .0012 * sway; t[2] = noise1(T * .21, s + 10) * .0028 * sway; const P = this.rig.parent[H]; if (P >= 0) { const q = this.rig.wq0, o = P * 4, x = -q[o], y = -q[o + 1], z = -q[o + 2], v = q[o + 3], tx = 2 * (y * t[2] - z * t[1]), ty = 2 * (z * t[0] - x * t[2]), tz = 2 * (x * t[1] - y * t[0]); const r0 = t[0] + v * tx + y * tz - z * ty, r1 = t[1] + v * ty + z * tx - x * tz, r2 = t[2] + v * tz + x * ty - y * tx; pose.p[H * 3] += r0; pose.p[H * 3 + 1] += r1; pose.p[H * 3 + 2] += r2; } }
  }
}

/** Twist bones: near the wrist the forearm skin follows the hand, near the shoulder the upper-arm skin does not follow the roll of the arm. */
export class Twist {
  constructor(rig) { const I = rig.index; this.rig = rig; this.l = []; for (const s of ['Left', 'Right']) { if (rig.has(s + 'ForeArmTwist', s + 'Hand')) this.l.push({ src: I[s + 'Hand'], dst: I[s + 'ForeArmTwist'], k: .9, own: false, a: 0 }); if (rig.has(s + 'ArmTwist', s + 'Arm')) this.l.push({ src: I[s + 'Arm'], dst: I[s + 'ArmTwist'], k: -.8, own: true, a: 0 }); } }
  apply(pose) {
    const r = this.rig, q = pose.q; for (const e of this.l) {
      const s = e.src * 4; // own: rotation relative to rest in the bone's own frame; else in the parent's (forearm) frame. Both have the limb along local Y.
      if (e.own) qimul(t, 0, r.q0, s, q, s); else { t[4] = -r.q0[s]; t[5] = -r.q0[s + 1]; t[6] = -r.q0[s + 2]; t[7] = r.q0[s + 3]; qmul(t, 0, q, s, t, 4); }
      let a = 2 * Math.atan2(t[1], t[3]); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; if (Math.abs(a - e.a) > Math.PI) a += a < e.a ? 2 * Math.PI : -2 * Math.PI; a = clamp(a, -2.9, 2.9); e.a = a;    // stay on the same turn
      qaxis(t, 8, 0, 1, 0, a * e.k); const d = e.dst * 4; qmul(q, d, r.q0, d, t, 8); r.fkFrom(pose, e.dst);
    }
  }
}
