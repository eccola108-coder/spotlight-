/* Milo: one skeleton, two heads (smile / "oh"), four pairs of gloves. He glides from one pose to another. */
import * as THREE from 'three';
import { BONES, solve, at, dir, inv, TR, mul } from '../../musical-statues/src/rig.js'; import { geometry } from '../../musical-statues/src/figure.js'; import { clay } from '../../musical-statues/src/material.js';
import { ACTS } from './acts.js';
const L = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k), Z = [0, 0, 0];
/* a pose with every hand written in the room, so that any two poses can be mixed */
export function flat(P) {
  const q = P.handR.mix ? { ...P, handR: P.handR.mix[0] } : P, M = solve(q), o = { hips: { p: P.hips.p, r: P.hips.r || Z }, chest: { r: P.chest.r || Z }, head: { r: P.head.r || Z }, hair: { r: Z }, lid: P.lid || 0, jaw: P.jaw || 0, gaze: P.gaze || [0, 0], M };
  const hand = (h, s) => { const m = M[h.in || 'root']; return { p: at(m, h.p), f: dir(m, h.f), n: dir(m, h.n), el: h.el }; }; for (const s of ['L', 'R']) o['hand' + s] = hand(q['hand' + s], s); if (P.handR.mix) o.handR = mixH(o.handR, hand(P.handR.mix[1]), P.handR.mix[2]);
  for (const s of ['L', 'R']) { const f = P['foot' + s]; o['foot' + s] = { p: f.p, yaw: f.yaw || 0, pitch: f.pitch || 0, kn: f.kn || [s === 'L' ? .15 : -.15, 0, 1] }; } return o;
}
const mixH = (a, b, k) => { const p = L(a.p, b.p, k); return { p, f: L(a.f, b.f, k), n: L(a.n, b.n, k), el: L(a.el, b.el, k) }; };
export function mix(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; return { hips: { p: L(a.hips.p, b.hips.p, k), r: L(a.hips.r, b.hips.r, k) }, chest: { r: L(a.chest.r, b.chest.r, k) }, head: { r: L(a.head.r, b.head.r, k) }, hair: { r: Z }, lid: L(a.lid, b.lid, k), jaw: L(a.jaw, b.jaw, k), gaze: L(a.gaze, b.gaze, k), handL: mixH(a.handL, b.handL, k), handR: mixH(a.handR, b.handR, k), footL: foot(a.footL, b.footL, k), footR: foot(a.footR, b.footR, k) }; }
const foot = (a, b, k) => ({ p: L(a.p, b.p, k).map((v, i) => i === 1 ? v + .035 * Math.sin(k * Math.PI) * Math.min(1, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) * 20) : v), yaw: L(a.yaw, b.yaw, k), pitch: L(a.pitch, b.pitch, k), kn: L(a.kn, b.kn, k) });

export class Milo {
  constructor(B) {
    this.root = new THREE.Group(); this.mat = clay(); this.u = this.mat.userData.u; this.bones = BONES.map(() => { const x = new THREE.Bone(); x.matrixAutoUpdate = false; return x; }); const g = new THREE.Group(); this.bones.forEach(x => g.add(x)); this.root.add(g); this.m = {};
    const iv = BONES.map((_, i) => new THREE.Matrix4().fromArray(B.body.inv, i * 16)), sk = new THREE.Skeleton(this.bones, iv);
    for (const n of ['body', 'headA', 'headO', ...['grip', 'open', 'soft', 'cup'].flatMap(s => [s + 'L', s + 'R'])]) { const m = new THREE.SkinnedMesh(geometry(B[n]), this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(sk, new THREE.Matrix4()); this.root.add(m); this.m[n] = m; }
    this.act = 'stand'; this.t = 0; this.w = 1; this.from = null; this.yaw = 0; this.x = 0; this.z = 0; this.set(0);
  }
  /* start another act; Milo glides over in `d` seconds */
  play(act, d = .7, t = 0) { this.from = this.last; this.fy = this.yaw; this.fx = this.x; this.fz = this.z; this.act = act; this.t = t; this.w = d ? 0 : 1; this.d = d || 1; }
  set(dt) {
    this.t += dt; if (this.w < 1) this.w = Math.min(1, this.w + dt / this.d); const A = ACTS[this.act], P = this.P = A.pose(this.t), f = flat(P), k = this.w * this.w * (3 - 2 * this.w), q = this.from && k < 1 ? mix(this.from, f, k) : f; if (this.w >= 1) this.from = null; this.last = q;
    const X = A.at || [0, 0]; this.yaw = L(this.fy ?? this.yaw, A.yaw || 0, k); this.x = L(this.fx ?? this.x, X[0], k); this.z = L(this.fz ?? this.z, X[1], k); this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.yaw * Math.PI / 180;
    const M = this.M = k < 1 || P.handR.mix ? solve(q) : f.M; if (P.handR.mix || k < 1) { M.prop = f.M.prop; M.extra = f.M.extra; } if (P.wink && k >= 1) M.lidL = solve({ ...P, lid: L(P.lid, 1, P.wink) }).lidL; BONES.forEach((n, i) => { this.bones[i].matrix.fromArray(M[n]); this.bones[i].matrixWorldNeedsUpdate = true; });
    const hl = P.hl, hr = P.hr; if (k > .35 || !this.hl) { this.hl = hl; this.hr = hr; this.mo = P.mouth || 'A'; } for (const s of ['grip', 'open', 'soft', 'cup']) { this.m[s + 'L'].visible = s === this.hl; this.m[s + 'R'].visible = s === this.hr; } this.m.headA.visible = this.mo === 'A'; this.m.headO.visible = this.mo === 'O'; this.root.updateMatrixWorld(true); return M;
  }
  /* a thing in one of Milo's frames → a matrix in the room */
  frame(n, p = Z, r = Z, s = 1) { const m = mul(this.M[n] || this.M.root, TR(p, r)); return new THREE.Matrix4().fromArray(m).scale(new THREE.Vector3(s, s, s)).premultiply(this.root.matrixWorld); }
  point(b, o) { const p = at(this.M[b], o); return this.root.localToWorld(new THREE.Vector3(...p)); }
}
