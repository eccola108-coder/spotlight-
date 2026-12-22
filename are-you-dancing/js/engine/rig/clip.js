/* clip.js — an animation clip baked to a uniform frame table on the shared skeleton.
   O(1) sampling without searching key times, mirrored playback, foot tracks and foot contacts for the leg IK. */
import { Pose } from './skeleton.js';
import { qmul, qrot, qcopy, qnlerp, qslerp, clamp } from './mathx.js';

const RATE = 30;

export class Clip {
  /** src: THREE.AnimationClip whose tracks are "<bone>.quaternion" and "Hips.position" */
  constructor(src, rig) {
    this.name = src.name; this.src = src; this.dur = Math.max(src.duration, 1 / RATE); const n = this.n = Math.max(2, Math.round(this.dur * RATE) + 1), nb = rig.n; this.step = this.dur / (n - 1);
    this.q = new Float32Array(n * nb * 4); this.hip = new Float32Array(n * 3); this.tracked = new Uint8Array(nb); this.nb = nb; const hips = rig.index.Hips;
    for (let f = 0; f < n; f++) { this.q.set(rig.q0, f * nb * 4); this.hip.set(rig.p0.subarray(hips * 3, hips * 3 + 3), f * 3); }
    let bad = 0;
    for (const t of src.tracks) {
      const dot = t.name.lastIndexOf('.'), b = rig.index[t.name.slice(0, dot).split('/').pop().replace(/^.*mixamorig:?/, '')], prop = t.name.slice(dot + 1); if (b === undefined) { bad++; continue; }
      if (prop === 'quaternion') { this.tracked[b] = 1; const it = t.createInterpolant(); for (let f = 0; f < n; f++) { const v = it.evaluate(Math.min(f * this.step, this.dur)); this._put(f, b, v); } }
      else if (prop === 'position' && b === hips) { const it = t.createInterpolant(); for (let f = 0; f < n; f++) { const v = it.evaluate(Math.min(f * this.step, this.dur)); this.hip[f * 3] = v[0]; this.hip[f * 3 + 1] = v[1]; this.hip[f * 3 + 2] = v[2]; } }
    }
    if (bad) this.unknown = bad; this._feet(rig);
  }
  _put(f, b, v) {                                              // keep neighbouring frames in the same hemisphere so that a plain lerp is enough
    const o = (f * this.nb + b) * 4, p = o - this.nb * 4, q = this.q; let s = 1; if (f && q[p] * v[0] + q[p + 1] * v[1] + q[p + 2] * v[2] + q[p + 3] * v[3] < 0) s = -1; q[o] = v[0] * s; q[o + 1] = v[1] * s; q[o + 2] = v[2] * s; q[o + 3] = v[3] * s;
  }
  /** per frame and foot: ankle position, foot rotation (model space), lowest height of the sole, contact flag */
  _feet(rig) {
    this.foot = new Float32Array(this.n * 14); this.contact = new Uint8Array(this.n * 2); if (!rig.has('LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase')) return;
    const p = new Pose(rig), I = rig.index, legs = [[I.LeftFoot, I.LeftToeBase], [I.RightFoot, I.RightToeBase]], chain = new Set(); for (const [f, t] of legs) { let k = t; while (k >= 0) { chain.add(k); k = rig.parent[k]; } }
    const order = [...chain].sort((a, b) => a - b), hips = I.Hips, toeH = [rig.wp0[legs[0][1] * 3 + 1], rig.wp0[legs[1][1] * 3 + 1]], ankH = [rig.wp0[legs[0][0] * 3 + 1], rig.wp0[legs[1][0] * 3 + 1]];
    const toe = new Float32Array(this.n * 6);
    for (let f = 0; f < this.n; f++) {
      for (const b of order) { qcopy(p.q, b * 4, this.q, (f * this.nb + b) * 4); } p.p.set(this.hip.subarray(f * 3, f * 3 + 3), hips * 3); for (const b of order) rig._one(p, b);
      legs.forEach(([a, t], s) => { const o = f * 14 + s * 7; for (let k = 0; k < 3; k++) { this.foot[o + k] = p.wp[a * 3 + k]; toe[f * 6 + s * 3 + k] = p.wp[t * 3 + k]; } let sg = 1; if (f) { const q = o - 14 + 3; if (this.foot[q] * p.wq[a * 4] + this.foot[q + 1] * p.wq[a * 4 + 1] + this.foot[q + 2] * p.wq[a * 4 + 2] + this.foot[q + 3] * p.wq[a * 4 + 3] < 0) sg = -1; } for (let k = 0; k < 4; k++) this.foot[o + 3 + k] = p.wq[a * 4 + k] * sg; });
    }
    let slide = 0;
    for (let f = 0; f < this.n; f++) for (let s = 0; s < 2; s++) {
      const g = Math.min(f + 1, this.n - 1), h = g - 1, o = s * 3, v = Math.hypot(toe[g * 6 + o] - toe[h * 6 + o], toe[g * 6 + o + 2] - toe[h * 6 + o + 2]) / this.step, low = toe[f * 6 + o + 1] < toeH[s] + .02 && this.foot[f * 14 + s * 7 + 1] < ankH[s] + .09;
      this.contact[f * 2 + s] = low && v < .22 ? 1 : 0; if (this.contact[f * 2 + s]) slide = Math.max(slide, v);
    }
    this.slide = slide;
  }
  /** write local rotations (and the hip position) of time t into a pose; mirror swaps left and right */
  sample(t, rig, q, hip, mirror) {
    const nb = this.nb, x = clamp(t, 0, this.dur) / this.step, f = Math.min(x | 0, this.n - 2), k = x - f, a = f * nb * 4, b = a + nb * 4, Q = this.q;
    for (let i = 0; i < nb; i++) {
      const s = mirror ? rig.mirror[i] : i, A = a + s * 4, B = b + s * 4, o = i * 4; let qx = Q[A] + (Q[B] - Q[A]) * k, qy = Q[A + 1] + (Q[B + 1] - Q[A + 1]) * k, qz = Q[A + 2] + (Q[B + 2] - Q[A + 2]) * k, qw = Q[A + 3] + (Q[B + 3] - Q[A + 3]) * k; const l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
      q[o] = qx * l; q[o + 1] = mirror ? -qy * l : qy * l; q[o + 2] = mirror ? -qz * l : qz * l; q[o + 3] = qw * l;
    }
    const h = f * 3, H = this.hip; hip[0] = H[h] + (H[h + 3] - H[h]) * k; hip[1] = H[h + 1] + (H[h + 4] - H[h + 1]) * k; hip[2] = H[h + 2] + (H[h + 5] - H[h + 2]) * k; if (mirror) hip[0] = -hip[0];
  }
  /** ankle position + foot rotation of one side (0 left, 1 right) in model space → o[oi … oi+6]; returns 1 when the sole should be planted */
  footAt(t, side, o, oi, mirror) {
    const x = clamp(t, 0, this.dur) / this.step, f = Math.min(x | 0, this.n - 2), k = x - f, s = mirror ? 1 - side : side, a = f * 14 + s * 7, b = a + 14, F = this.foot; for (let i = 0; i < 3; i++) o[oi + i] = F[a + i] + (F[b + i] - F[a + i]) * k; qnlerp(o, oi + 3, F, a + 3, F, b + 3, k);
    if (mirror) { o[oi] = -o[oi]; o[oi + 4] = -o[oi + 4]; o[oi + 5] = -o[oi + 5]; } return this.contact[(k < .5 ? f : f + 1) * 2 + s];
  }
}
