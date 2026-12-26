/* A person: one skeleton, a body with one or two faces (smile / "oh") and four pairs of arms with different hands. Glides from one pose to another. */
import * as THREE from 'three';
import { BONES, solve, at, dir, TR, mul } from '../../musical-statues/src/rig.js'; import { geometry } from '../../musical-statues/src/figure.js'; import { clay } from '../../musical-statues/src/material.js';
import { SIZE } from './rest.js';
const L = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k), Z = [0, 0, 0], HANDS = ['grip', 'open', 'soft', 'cup'], C = h => new THREE.Color(h);
const SKIN = { lucy: '#f9d3bb', tom: '#f9d3bb', mum: '#f6ccb0', dad: '#f2c5a4', grandma: '#f4cdb4', grandpa: '#f0c3a5', steve: '#f4c9a9', liz: '#f8d4ba' }, SKIN0 = '#f6cdb0';
/* arms are made once; every skin gets its own colours */
const tint = (g, hex) => { const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); const s = g.attributes.aCol.array, d = new Uint8Array(s), a = C(hex).convertLinearToSRGB(), b = C(SKIN0).convertLinearToSRGB(), k = [a.r / b.r, a.g / b.g, a.b / b.b]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = Math.min(255, s[i] * k[i % 4]); q.setAttribute('aCol', new THREE.BufferAttribute(d, 4, true)); return q; };
const mixH = (a, b, k) => ({ p: L(a.p, b.p, k), f: L(a.f, b.f, k), n: L(a.n, b.n, k), el: L(a.el, b.el, k) }), side = s => [s === 'L' ? .5 : -.5, -.4, -1];
/* a pose with every hand written in the room, so that any two poses can be mixed */
export function flat(P) {
  const M = solve(P), o = { hs: P.hs, sw: P.sw, hips: { p: P.hips.p, r: P.hips.r || Z }, chest: { r: P.chest.r || Z }, head: { r: P.head.r || Z }, hair: { r: (P.hair || {}).r || Z }, sk: P.extra && !P.extra.in ? P.extra.r || Z : Z, lid: P.lid || 0, jaw: P.jaw || 0, gaze: P.gaze || [0, 0], M };
  for (const s of ['L', 'R']) { const h = P['hand' + s], m = M[h.in || 'root'], f = P['foot' + s]; o['hand' + s] = { p: at(m, h.p), f: dir(m, h.f), n: dir(m, h.n), el: h.el || side(s) }; o['foot' + s] = { p: f.p, yaw: f.yaw || 0, pitch: f.pitch || 0, kn: f.kn || [s === 'L' ? .15 : -.15, 0, 1] }; } return o;
}
const foot = (a, b, k) => ({ p: L(a.p, b.p, k).map((v, i) => i === 1 ? v + .035 * Math.sin(k * Math.PI) * Math.min(1, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) * 20) : v), yaw: L(a.yaw, b.yaw, k), pitch: L(a.pitch, b.pitch, k), kn: L(a.kn, b.kn, k) });
export const mix = (a, b, k) => k <= 0 ? a : k >= 1 ? b : { hs: b.hs, sw: b.sw, hips: { p: L(a.hips.p, b.hips.p, k), r: L(a.hips.r, b.hips.r, k) }, chest: { r: L(a.chest.r, b.chest.r, k) }, head: { r: L(a.head.r, b.head.r, k) }, hair: { r: L(a.hair.r, b.hair.r, k) }, sk: L(a.sk, b.sk, k), extra: { r: L(a.sk, b.sk, k) }, lid: L(a.lid, b.lid, k), jaw: L(a.jaw, b.jaw, k), gaze: L(a.gaze, b.gaze, k), handL: mixH(a.handL, b.handL, k), handR: mixH(a.handR, b.handR, k), footL: foot(a.footL, b.footL, k), footR: foot(a.footR, b.footR, k) };

/* under a sleeve there is no arm (it could look through the cloth); numbers = how far from the shoulder, in metres */
const SLEEVE = { mum: .16, dad: .16, grandma: .16, grandpa: .16, lucy: .035, tom: .075, steve: .085, liz: .028 };
const sleeved = (g, inv, s, cut) => { const P = g.attributes.position, m = inv.slice(BONES.indexOf('uarm' + s) * 16), y = i => m[1] * P.getX(i) + m[5] * P.getY(i) + m[9] * P.getZ(i) + m[13], a = g.index.array, o = []; for (let i = 0; i < a.length; i += 3) if (Math.max(-y(a[i]), -y(a[i + 1]), -y(a[i + 2])) > cut) o.push(a[i], a[i + 1], a[i + 2]); g.setIndex(o); return g; };

export class Person {
  constructor(B, who, arms) {
    this.who = who; const [size, hs, sw] = SIZE[who]; this.sw = sw; this.size = size; this.hs = hs; this.root = new THREE.Group(); this.root.scale.setScalar(size); this.mat = clay(); this.u = this.mat.userData.u; this.u.uTop.value = 1.95; this.bones = BONES.map(() => { const x = new THREE.Bone(); x.matrixAutoUpdate = false; return x; }); const g = new THREE.Group(); this.bones.forEach(x => g.add(x)); this.root.add(g); this.m = {};
    const put = (n, geo, iv) => { const m = new THREE.SkinnedMesh(geo, this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(new THREE.Skeleton(this.bones, BONES.map((_, i) => new THREE.Matrix4().fromArray(iv, i * 16))), new THREE.Matrix4()); this.root.add(m); this.m[n] = m; };
    put('body', geometry(B[who]), B[who].inv); for (const f of ['A', 'O']) if (B[who + f]) put('head' + f, geometry(B[who + f]), B[who + f].inv); if (B[who + 'P']) { put('apron', geometry(B[who + 'P']), B[who + 'P'].inv); this.m.apron.visible = false; } for (const h of HANDS) for (const s of ['L', 'R']) put(h + s, sleeved(tint(arms[h + s], SKIN[who]), B[h + s].inv, s, SLEEVE[who]), B[h + s].inv);
    this.gone = 1; this.goal = 0; this.t = 0; this.w = 1; this.from = null; this.act = null; this.x = this.z = this.yaw = 0; this.y = 0;
  }
  /* start an act: `a` = { pose(t), at: [x, z], yaw } ; the person glides over in `d` seconds */
  play(a, d = .7, t = 0) { this.from = this.last && d ? this.last : null; this.fy = this.yaw; this.fx = this.x; this.fz = this.z; this.act = a; this.t = t; this.w = d && this.last ? 0 : 1; this.d = d || 1; this.hl = null; }
  set(dt) {
    this.t += dt; if (this.w < 1) this.w = Math.min(1, this.w + dt / this.d); const A = this.act, P = this.P = A.pose(this.t); P.hs = this.hs; P.sw = this.sw; const f = flat(P), k = this.w * this.w * (3 - 2 * this.w), q = this.from && k < 1 ? mix(this.from, f, k) : f; if (this.w >= 1) this.from = null; this.last = q;
    this.yaw = L(this.w < 1 ? this.fy : A.yaw, A.yaw, k); this.x = L(this.w < 1 ? this.fx : A.at[0], A.at[0], k); this.z = L(this.w < 1 ? this.fz : A.at[1], A.at[1], k); const go = P.go || 0; this.root.rotation.y = this.yaw * Math.PI / 180; this.root.position.set(this.x - go * Math.sin(this.root.rotation.y), A.y || 0, this.z - go * Math.cos(this.root.rotation.y)); /* go = metres still to walk */
    const M = this.M = k < 1 ? solve(q) : f.M; if (k < 1) { M.prop = f.M.prop; M.px = f.M.extra; } else { M.px = M.extra; if (P.extra && P.extra.in) M.extra = M.hips; /* that bone is also the skirt */ } if (P.wink && k >= 1) M.lidL = solve({ ...P, lid: L(P.lid, 1, P.wink) }).lidL; BONES.forEach((n, i) => { this.bones[i].matrix.fromArray(M[n]); this.bones[i].matrixWorldNeedsUpdate = true; });
    if (k > .35 || !this.hl) { this.hl = P.hl; this.hr = P.hr; this.mo = P.mouth || 'A'; if (this.m.apron) this.m.apron.visible = !!P.apron; } for (const s of HANDS) { this.m[s + 'L'].visible = s === this.hl; this.m[s + 'R'].visible = s === this.hr; } if (this.m.headA) { this.m.headA.visible = this.mo === 'A'; this.m.headO.visible = this.mo === 'O'; } this.root.updateMatrixWorld(true); return M;
  }
  /* a thing in one of the person's frames → a matrix in the room (things grow with the person) */
  frame(n, p = Z, r = Z, s = 1) { return new THREE.Matrix4().fromArray(mul(this.M[n === 'extra' ? 'px' : n] || this.M.root, TR(p, r))).scale(new THREE.Vector3(s, s, s)).premultiply(this.root.matrixWorld); }
  point(b, o = Z) { return this.root.localToWorld(new THREE.Vector3(...at(this.M[b], o))); }
}
