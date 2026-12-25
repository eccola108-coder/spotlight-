/* A child: skeleton, arms and legs that bend by themselves, face. The movements are in moves.js. */
import { Vector3, Matrix4, Quaternion, Euler, Group, Mesh, BufferGeometry, InstancedBufferGeometry, BufferAttribute, ShaderMaterial, Color, Vector2, Sphere } from 'three';
import * as SH from './shaders.js';
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
/* joints of the standing child, the same numbers as in models/kids.py; x is mirrored for the other side */
const SHO = [.142, .628, 0], ELB = [.275, .566, 0], WRI = [.401, .507, 0], HIP = [.080, .385, 0], KNE = [.086, .235, .008], ANK = [.086, .085, 0], ROOT = V(0, .405, 0), CHEST = V(0, .50, 0), NECK = V(0, .70, 0);
const two = p => [V(-p[0], p[1], p[2]), V(p[0], p[1], p[2])], J = { sho: two(SHO), elb: two(ELB), wri: two(WRI), hip: two(HIP), kne: two(KNE), ank: two(ANK) }, one = V(1, 1, 1);
export const LEG = HIP[1] - ANK[1];
/* pose: hip [x, y, z, forward, turn, side], chest and head [forward, turn, side], hand[k] {p, pole, dir, up, c}, foot[k] {p, tilt, turn, pole}
   p = place of the wrist or ankle in the child's own space (c: 1 = it moves with the chest), far = how much longer the arm may get, dir = where the fingers point, up = where the thumb points */
export const stand = () => ({ hip: [0, .405, 0, 0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], hand: [{ p: [-.255, .37, .05], c: 1 }, { p: [.255, .37, .05], c: 1 }], foot: [{ p: [-.086, .085, 0] }, { p: [.086, .085, 0] }] });
export function bones() {
  const M = Array.from({ length: 15 }, () => new Matrix4()), q = new Quaternion(), q2 = new Quaternion(), e = new Euler(), t = new Matrix4(), a = V(), b = V(), c = V(), d = V(), n = V(), u = V(), v = V(), basis = new Matrix4(), rest = new Matrix4(), T = V();
  const about = (m, from, to, rot) => m.compose(to, rot, one).multiply(t.makeTranslation(-from.x, -from.y, -from.z));
  function limb(mu, ml, A0, B0, C0, parent, target, pole, far = 1.10) {                                       // two bones that reach for a point
    a.copy(A0).applyMatrix4(parent); let l1 = B0.distanceTo(A0), l2 = C0.distanceTo(B0), l = Math.max(.02, d.subVectors(target, a).length()); const full = (l1 + l2) * .996;
    if (l > full) { const s = Math.min(far, l / full); l1 *= s; l2 *= s; if (l > full * far) { l = full * far; target.copy(a).addScaledVector(d.normalize(), l); } } else if (l < Math.abs(l1 - l2) * 1.05 + .03) l = Math.abs(l1 - l2) * 1.05 + .03;
    d.normalize(); n.copy(pole); n.addScaledVector(d, -n.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize(); const cs = Math.min(1, Math.max(-1, (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l))), sn = Math.sqrt(1 - cs * cs); b.copy(a).addScaledVector(d, l1 * cs).addScaledVector(n, l1 * sn);
    q.setFromUnitVectors(u.subVectors(B0, A0).normalize(), v.subVectors(b, a).normalize()); about(M[mu], A0, a, q); q.setFromUnitVectors(u.subVectors(C0, B0).normalize(), v.subVectors(target, b).normalize()); about(M[ml], B0, b, q);
  }
  return { M, set(P) {
    const h = P.hip; q.setFromEuler(e.set(h[3], h[4], h[5], 'YXZ')); about(M[0], ROOT, a.set(h[0], h[1], h[2]), q);
    q2.setFromEuler(e.set(P.chest[0], P.chest[1], P.chest[2], 'YXZ')); a.copy(CHEST).applyMatrix4(M[0]); q.multiply(q2); about(M[1], CHEST, a, q);
    q2.setFromEuler(e.set(P.head[0], P.head[1], P.head[2], 'YXZ')); a.copy(NECK).applyMatrix4(M[1]); q.multiply(q2); about(M[14], NECK, a, q);
    for (let k = 0; k < 2; k++) {
      const sg = k ? 1 : -1, H = P.hand[k], F = P.foot[k], m = 2 + k * 3, f = 8 + k * 3; T.set(...H.p); if (H.c) T.applyMatrix4(M[1]); c.set(...(H.pole || [sg * .55, -.6, -.75])); if (H.c) c.transformDirection(M[1]); const W = T.clone(); limb(m, m + 1, J.sho[k], J.elb[k], J.wri[k], M[1], W, c.clone(), H.far);
      if (H.dir) {                                                                                 // the mitten has its own direction
        const A = u.subVectors(J.wri[k], J.sho[k]).normalize().clone(), Z = V(0, 0, 1), X = V().crossVectors(Z, A); rest.makeBasis(A, X, Z); const D = V(...H.dir), Q = V(...(H.up || [0, 1, 0])); if (H.c) { D.transformDirection(M[1]); Q.transformDirection(M[1]); } D.normalize(); Q.addScaledVector(D, -Q.dot(D)).normalize(); basis.makeBasis(D, V().crossVectors(Q, D), Q);
        q.setFromRotationMatrix(basis.multiply(rest.transpose())); about(M[m + 2], J.wri[k], W, q);
      } else { q.setFromRotationMatrix(M[m + 1]); about(M[m + 2], J.wri[k], W, q); }
      T.set(...F.p); c.set(...(F.pole || [sg * .12, 0, 1])); const Y = T.clone(); q2.setFromEuler(e.set(F.tilt || 0, F.turn || 0, F.roll || 0, 'YXZ')); const qf = q2.clone(); limb(f, f + 1, J.hip[k], J.kne[k], J.ank[k], M[0], Y, c.clone()); about(M[f + 2], J.ank[k], Y, qf);
    }
  } };
}

const lin = h => { const c = new Color(h); return V(c.r, c.g, c.b); }, mixc = (a, b, t) => { const p = new Color(a), q = new Color(b); return V(p.r + (q.r - p.r) * t, p.g + (q.g - p.g) * t, p.b + (q.b - p.b) * t); };
/* colours of one child: skin, blush, hair, coat (+second), trim, legs, boots, mittens (+cuff), hat (+pattern), cuff, scarf (+stripes) */
export function palette(o) {
  const a = [o.skin, o.hair, o.coat, o.trim || '#efe6d6', o.legs, o.boots, o.mitt, o.hat, o.cuff, o.scarf, '#3b2a26', o.gold || '#d9ab57', o.white || '#efe8da', o.extra || '#a8323e'], b = [o.blush || '#e8806c', o.hair, o.coat2 || o.coat, o.trim || '#efe6d6', o.legs, o.boots, o.mitt2 || o.cuff, o.hat2, o.cuff, o.scarf2, '#3b2a26', '#d9ab57', o.white || '#efe8da', o.extra || '#a8323e'];
  return { A: a.map(lin), B: b.map(lin), iris: lin(o.iris || '#4a2f1d') };
}
/* pack: unpacked kids.bin; C: shared uniforms (light, textures); each child brings its own bones, colours and light */
function geometry(pack, geos, k) {
  if (geos[k]) return geos[k]; const g = geos[k] = new BufferGeometry(); g.setIndex(new BufferAttribute(pack.get(k + 'I'), 1)); g.setAttribute('position', new BufferAttribute(pack.get(k + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(pack.get(k + 'N', 4), 4, true)); const a = pack.get(k + 'U'), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 8192; g.setAttribute('uv', new BufferAttribute(f, 2));
  if (k === 'face') g.setAttribute('aK', new BufferAttribute(pack.get(k + 'K'), 1, true)); else { g.setAttribute('aC', new BufferAttribute(pack.get(k + 'C'), 4, true)); g.setAttribute('aX', new BufferAttribute(pack.get(k + 'X'), 2, true)); g.setAttribute('aI', new BufferAttribute(pack.get(k + 'S'), 4)); g.setAttribute('aW', new BufferAttribute(pack.get(k + 'W'), 4, true)); } g.boundingSphere = new Sphere(V(0, .7, 0), 1.0); return g;
}
const own = (look, B) => ({ uB: { value: B }, uPal: { value: look.A }, uPal2: { value: look.B }, uIris: { value: look.iris }, uSway: { value: 0 }, uWind: { value: new Vector2() }, uBrow: { value: 0 } });
const material = (u, H, k, taps, vs = SH.kidVS, fs = SH.kidFS, defines = {}) => new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...u, uLo: { value: V(...H[k].lo) }, uSz: { value: V(...H[k].sz) } }, defines: { TAPS: taps, ...defines } });
const caster = m => { const s = new Mesh(m.geometry, new ShaderMaterial({ vertexShader: SH.kidVS, fragmentShader: SH.depthFS, uniforms: m.material.uniforms, colorWrite: false })); s.matrixAutoUpdate = false; s.frustumCulled = false; return [s, m]; };
/* a thing with parts that move on their own: M[i] is the place of part i */
export function makeThing(pack, geos, name, look, U, light, taps) {
  const M = Array.from({ length: 15 }, () => new Matrix4()), u = { ...U, ...light, ...own(look, M) }, m = new Mesh(geometry(pack, geos, name), material(u, pack.head.geo, name, taps)); return { root: m, M, u, mats: [m.material], casters: [caster(m)] };
}
/* a child: brings its own bones, colours and face; light = shared or its own light around it */
export function makeKid(pack, geos, kind, look, U, light, taps) {
  const B = bones(), root = new Group(), H = pack.head.geo, u = { ...U, ...light, ...own(look, B.M), uBlink: { value: 0 }, uHappy: { value: 0 }, uLook: { value: new Vector2() }, uMouth: { value: 0 }, uSmile: { value: 1 }, uRound: { value: 0 } }, mk = (k, ...a) => material(u, H, k, taps, ...a), fk = kind + 'F';
  const body = new Mesh(geometry(pack, geos, kind), mk(kind)), src = geometry(pack, geos, fk), fg = new InstancedBufferGeometry(); fg.index = src.index; for (const a in src.attributes) fg.setAttribute(a, src.attributes[a]); fg.instanceCount = 8; fg.boundingSphere = src.boundingSphere;
  const base = new Mesh(src, mk(fk)), fur = new Mesh(fg, mk(fk, SH.kidVS, SH.kidFS, { FUR: 1 })), face = new Mesh(geometry(pack, geos, 'face'), mk('face', SH.faceVS, SH.faceFS)); face.material.transparent = true; face.matrixAutoUpdate = false; root.add(body, base, fur, face);
  const mats = [body, base, fur, face].map(m => m.material), casters = [caster(body)], wear = w => { const m = new Mesh(geometry(pack, geos, w), mk(w)); root.add(m); mats.push(m.material); casters.push(caster(m)); return m; };      // skis, skates, a book: they move with the bones
  return { root, bones: B, u, fur: fg, wear, mats, casters, set(P) { B.set(P); face.matrix.copy(B.M[14]); face.matrixWorldNeedsUpdate = true; } };
}
