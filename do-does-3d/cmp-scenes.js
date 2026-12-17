/* Spotlight, exercise 7 — comparatives (longer, smaller, older, fatter, colder, taller, shorter, thinner).
   "The Comparison Zoo": a sunny zoo arena with two podiums. Every sentence brings its pair (A on the left podium, B on the right)
   and, once answered, measures them in 3D: rulers, a tape measure, a magnifier, thermometers, birthday balloons. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createCharacter } from './rig.js';
import { createDog } from './dog.js';
import { createLizard } from './zoo-animals.js';
import { LOW } from './quality.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { V, G, setSeed, tex, woodTex, grassTex, GLOW, std, phy, emis, add, box, group, addSky, sunLight } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);
const SPH = new THREE.SphereGeometry(1, 28, 20), SPH_L = new THREE.SphereGeometry(1, 14, 10);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 18), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (p, mat, pos, s) => add(p, SPH, mat, pos, [0, 0, 0], Array.isArray(s) ? s : [s, s, s]);
const fur = (c, sh = .6) => phy(c, { roughness: .72, sheen: sh, sheenColor: new THREE.Color(c).offsetHSL(0, 0, .18) });
function limb(parent, a, b, r1, r2, mat) { const d = b.clone().sub(a), L = d.length(); const m = add(parent, cyl(r2, r1, L, 8), mat, [0, 0, 0]);
  m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
const gloss = (c, o = {}) => phy(c, Object.assign({ roughness: .28, clearcoat: .8 }, o));

/* ---------------- shared bits: eyes (with blinking), text sprites, bursts ---------------- */
const WHITE = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .2 }), PUP = gloss('#0b0b10', { roughness: .1, clearcoat: 1 }), HI = new THREE.MeshBasicMaterial({ color: '#ffffff' });
function eye(parent, p, r, dir, o = {}) {
  const g = group(parent, p); g.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  ball(g, o.white || WHITE, [0, 0, 0], r); ball(g, o.iris ? gloss(o.iris) : PUP, [0, 0, r * .55], [r * .62, r * .62, r * .5]);
  if (o.iris) ball(g, PUP, [0, 0, r * .78], [r * .34, r * .34, r * .3]);
  ball(g, HI, [r * .25, r * .28, r * .93], [r * .2, r * .2, r * .1]); g.userData.r = r; return g;
}
function blinker(eyes) { let next = rnd(1.5, 4), shut = 0;
  return dt => { next -= dt; if (next < 0) { shut = .13; next = rnd(2.2, 5); } if (shut > 0) { shut -= dt; eyes.forEach(e => e.scale.y = .12); } else eyes.forEach(e => e.scale.y += (1 - e.scale.y) * .5); }; }
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function labelCanvas(text, o = {}) {
  const fs = o.size || 84, F = `800 ${fs}px "Baloo 2", Nunito, system-ui, sans-serif`, c = document.createElement('canvas'), x = c.getContext('2d'); x.font = F;
  const w = Math.ceil(x.measureText(text).width) + fs * 1.1, h = Math.round(fs * 1.55) + (o.tail ? 40 : 0); c.width = w; c.height = h + 12; x.font = F;
  const bh = Math.round(fs * 1.55);
  x.fillStyle = 'rgba(15,23,42,.28)'; rr(x, 6, 12, w - 10, bh - 6, bh / 2); x.fill();
  x.fillStyle = o.bg || '#ffffff'; rr(x, 3, 3, w - 10, bh - 8, bh / 2 - 4); x.fill();
  if (o.tail) { x.beginPath(); x.moveTo(w / 2 - 26, bh - 8); x.lineTo(w / 2 + 26, bh - 8); x.lineTo(w / 2, bh + 34); x.closePath(); x.fill(); }
  if (o.edge) { x.lineWidth = 8; x.strokeStyle = o.edge; rr(x, 7, 7, w - 18, bh - 16, bh / 2 - 8); x.stroke(); }
  x.fillStyle = o.ink || '#18203f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2 - 2, bh / 2 - 2);
  return c;
}
function sprite(text, o = {}) {
  const c = labelCanvas(text, o), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: o.depth ?? false, depthWrite: false }));
  const k = (o.k || .0042); s.userData.sx = c.width * k; s.userData.sy = c.height * k; s.scale.set(s.userData.sx, s.userData.sy, 1); s.center.set(.5, o.tail ? 0 : .5); s.renderOrder = 40; return s;
}
function pop(s, d = .45) { const g = G(); s.visible = true; if (!g) return; kill(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: d, ease: 'back.out(2.2)' }); }
function bursts(sc, n = 64) {
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; sc.add(s); return s; });
  let k = 0;
  const fn = (at, color, cnt = 14, o = {}) => { const g = G(); if (!g) return;
    for (let i = 0; i < cnt; i++) { const s = P[k++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .16);
      kill(s.position); kill(s.material); const sp = o.spread ?? .5, d = o.dur || 1.1;
      g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(o.fall ? -.8 : .05, o.up ?? .7), z: at.z + rnd(-sp, sp) * .6, duration: d, ease: 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => P.forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn;
}
/* blotchy coat textures (cow patches, giraffe tiles) */
function coat(base, spot, kind, rep = [1, 1]) {
  return tex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
    if (kind === 'giraffe') { x.fillStyle = spot; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const cx = i * 74 + (j % 2) * 37 + rnd(-8, 8), cy = j * 74 + rnd(-8, 8);
        x.beginPath(); const n = 6; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rnd(-.2, .2), r = rnd(26, 33); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill(); } }
    else { x.fillStyle = spot; for (let i = 0; i < 9; i++) { const cx = rnd(0, w), cy = rnd(0, h); x.beginPath();
        for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = rnd(34, 70); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8); } x.closePath(); x.fill(); } } }, rep);
}

function animalApi(a, o) {
  const eyes = a.eyes || [], blink = blinker(eyes); let t0 = rnd(0, 6);
  a.update = (dt, t) => { blink(dt); const T = t + t0;
    a.rig.position.y = (a.hop || 0) + Math.sin(T * 2.2) * .006;
    if (a.body) a.body.scale.y = 1 + Math.sin(T * 2.2) * .012;
    if (a.tail && a.tail.length && !a.tailLock) a.tail.forEach((s, i) => { s.rotation.x = Math.sin(T * 3 + i * .6) * (o.tailSway ?? .14); });
    if (a.head && !a.headLock) a.head.rotation.y = Math.sin(T * .7) * .12;
    a.extra && a.extra(dt, T); };
  return a;
}

/* organic "loft": a tube swept along a smooth curve; radius per control point, sideways (z) squash, rounded ends */
function loftGeo(pts, rad, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2] || 0)), false, 'centripetal');
  const segs = o.segs || 36, rs = o.rs || 20, g = new THREE.TubeGeometry(curve, segs, 1, rs, false);
  const pos = g.attributes.position, nor = g.attributes.normal, n = rad.length, sz = o.sz ?? 1, sy = o.sy ?? 1;
  const rAt = t => { const f = t * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
    const r0 = rad[Math.max(0, i - 1)], r1 = rad[i], r2 = rad[i + 1], r3 = rad[Math.min(n - 1, i + 2)];
    return .5 * (2 * r1 + (-r0 + r2) * k + (2 * r0 - 5 * r1 + 4 * r2 - r3) * k * k + (-r0 + 3 * r1 - 3 * r2 + r3) * k * k * k); };
  const P = new THREE.Vector3(), d = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { const u = i / segs, r = Math.max(.002, rAt(curve.getUtoTmapping(u))); curve.getPointAt(u, P);
    for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; d.fromBufferAttribute(pos, k).sub(P);
      nn.set(d.x, d.y / sy, d.z / sz).normalize(); nor.setXYZ(k, nn.x, nn.y, nn.z);
      pos.setXYZ(k, P.x + d.x * r, P.y + d.y * r * sy, P.z + d.z * r * sz); } }
  pos.needsUpdate = nor.needsUpdate = true; g.computeBoundingSphere(); g.userData.ends = [[pts[0], rAt(0)], [pts[pts.length - 1], rAt(1)]]; return g;
}
function loft(parent, pts, rad, mat, o = {}) {
  const g = loftGeo(pts, rad, o), m = add(parent, g, mat);
  if (o.cap !== false) g.userData.ends.forEach(([p, r], k) => { if ((k === 0 && o.cap0 === false) || (k === 1 && o.cap1 === false)) return;
    ball(parent, o.capMat || mat, [p[0], p[1], p[2] || 0], [r, r * (o.sy ?? 1), r * (o.sz ?? 1)]); });
  return m;
}
/* a group that turns around point p, whose children are written in the parent's coordinates */
function piv(parent, p) { const g = group(parent, p), c = group(g, [-p[0], -p[1], -p[2] || 0]); return [g, c]; }
const mirror = (f) => [-1, 1].forEach(f);
function setTop(a) { a.root.updateMatrixWorld(true); a.root.userData.top = new THREE.Box3().setFromObject(a.root).max.y; return a; }

/* ---------- horse: chestnut, dark mane and tail, white blaze on the face; all four legs the same colour ---------- */
function makeHorse() {
  const F = fur('#b4652e', .5), mane = fur('#2f1b10', .35), hoofM = gloss('#3a2a20', { roughness: .45 }), muz = fur('#7a5443', .2), white = fur('#fbf5ec', .3);
  const root = new THREE.Group(), rig = group(root), [body, bc] = piv(rig, [0, 1.06, 0]);
  loft(bc, [[-.58, 1.06], [-.38, 1.05], [-.05, 1.02], [.25, 1.05], [.42, 1.08]], [.2, .29, .27, .28, .24], F, { sz: .82, segs: 40 });
  // legs: forearm, knee, slim cannon, fetlock, hoof (the hind leg has the hock bent backwards)
  const legs = [];
  for (const [front, s] of [[1, -1], [1, 1], [0, -1], [0, 1]]) { const z = s * .14, l = group(rig);
    const P = front ? [[.36, 1.02], [.39, .74], [.4, .5], [.39, .28], [.4, .14], [.41, .08]] : [[-.4, 1.06], [-.47, .82], [-.53, .58], [-.5, .32], [-.47, .14], [-.46, .08]];
    const R = front ? [.12, .078, .058, .043, .05, .05] : [.18, .11, .062, .045, .05, .05];
    loft(l, P.map(p => [p[0], p[1], z]), R, F, { sz: front ? .85 : .7, cap0: false });
    add(l, cyl(.052, .066, .08, 18), hoofM, [P[5][0] + .01, .04, z]); legs.push(l); }
  // neck + mane
  const [neck, nc] = piv(rig, [.42, 1.2, 0]);
  loft(nc, [[.3, 1.1], [.5, 1.35], [.62, 1.58], [.7, 1.74]], [.22, .16, .12, .11], F, { sz: .62, cap0: false });
  loft(nc, [[.2, 1.3], [.38, 1.47], [.51, 1.65], [.6, 1.84]], [.035, .065, .07, .06], mane, { sz: .42 });
  for (let i = 0; i < 6; i++) { const u = i / 5, x = .24 + u * .34, y = 1.36 + u * .46; ball(nc, mane, [x - .05, y + .02, 0], [.07, .045, .028]).rotation.z = .55 + u * .3; }
  // head
  const [head, hc] = piv(nc, [.7, 1.74, 0]);
  loft(hc, [[.66, 1.8], [.78, 1.7], [.92, 1.55], [1.02, 1.43]], [.12, .115, .09, .085], F, { sz: .72 });
  ball(hc, F, [.74, 1.66, 0], [.13, .11, .095]);                                       // cheeks
  ball(hc, muz, [1.04, 1.41, 0], [.1, .094, .084]);                                    // soft muzzle
  mirror(s => { ball(hc, std('#1c120c', { roughness: .5 }), [1.115, 1.42, s * .042], [.016, .026, .018]); });
  add(hc, new THREE.TorusGeometry(.045, .008, 6, 14, Math.PI * .8), std('#3b2418'), [1.08, 1.36, 0], [0, Math.PI / 2, Math.PI * 1.1]);   // smile
  loft(hc, [[.855, 1.745], [.965, 1.615], [1.07, 1.49]], [.026, .022, .03], white, { sz: 1.5 });   // white blaze (face only)
  const eyes = []; mirror(s => { eyes.push(eye(hc, [.79, 1.73, s * .078], .048, V(.35, .25, s), { iris: '#4a2c1d' }));
    const ear = group(hc, [.66, 1.9, s * .055], [s * -.25, 0, -.15]); add(ear, new THREE.ConeGeometry(.04, .15, 12), F, [0, .06, 0], [0, 0, 0], [1, 1, .7]);
    add(ear, new THREE.ConeGeometry(.024, .11, 10), std('#4a2c1d'), [.012, .05, 0], [0, 0, 0], [1, 1, .6]); });
  ball(hc, mane, [.7, 1.88, 0], [.06, .045, .05]); ball(hc, mane, [.76, 1.82, 0], [.035, .06, .04]).rotation.z = -.6;   // forelock
  // tail: long dark hair
  const [tail, tc] = piv(rig, [-.66, 1.2, 0]);
  loft(tc, [[-.64, 1.2], [-.78, 1.13], [-.86, .92], [-.87, .62], [-.83, .42]], [.05, .09, .1, .08, .035], mane, { sz: .55 });
  const a = { root, rig, body, legs, neck, head, tail: [tail], eyes };
  return animalApi(setTop(a), { tailSway: .1 });
}

/* ---------- cow: Holstein, boxy deep body, long face pointing down, horns, sideways ears, bell ---------- */
function makeCow() {
  const T = coat('#ffffff', '#1f1f24', 'cow', [.75, .75]), F = phy('#ffffff', { map: T, roughness: .75, sheen: .3, sheenColor: new THREE.Color('#ffffff') });
  const white = fur('#f7f7f5', .3), black = fur('#202026', .25), pink = std('#f2b6ad', { roughness: .55 }), hoofM = gloss('#2a2a30', { roughness: .45 }), horn = gloss('#f3e7c4', { roughness: .35 });
  const root = new THREE.Group(), rig = group(root), [body, bc] = piv(rig, [0, .98, 0]);
  add(bc, new RoundedBoxGeometry(1.22, .62, .62, 5, .24), F, [-.02, .98, 0]);
  mirror(s => ball(bc, white, [-.46, 1.24, s * .19], [.1, .07, .08]));               // hip bones
  ball(bc, white, [-.6, 1.2, 0], [.06, .06, .07]);                                    // tail head
  ball(bc, pink, [-.24, .67, 0], [.16, .11, .16]);                                    // udder
  for (let i = 0; i < 4; i++) add(bc, cyl(.022, .018, .08, 10), pink, [-.29 + (i % 2) * .1, .56, (i < 2 ? -1 : 1) * .07]);
  const legs = [];
  for (const [front, s] of [[1, -1], [1, 1], [0, -1], [0, 1]]) { const z = s * .19, l = group(rig);
    const P = front ? [[.4, .86], [.41, .55], [.41, .4], [.4, .16], [.41, .09]] : [[-.42, .95], [-.47, .62], [-.5, .44], [-.47, .16], [-.46, .09]];
    const R = front ? [.11, .078, .072, .06, .066] : [.15, .092, .07, .06, .066];
    loft(l, P.map(p => [p[0], p[1], z]), R, white, { sz: .9, cap0: false });
    add(l, cyl(.066, .074, .09, 18), hoofM, [P[4][0], .045, z]); legs.push(l); }
  // neck, dewlap, bell collar
  const [neck, nc] = piv(rig, [.5, 1.05, 0]);
  loft(nc, [[.4, 1.02], [.58, 1.08], [.72, 1.16]], [.28, .23, .19], white, { sz: .82, cap0: false });
  ball(nc, white, [.6, .9, 0], [.12, .11, .07]);
  const bell = group(nc, [.56, 1.05, 0], [0, 0, .4]); add(bell, new THREE.TorusGeometry(.215, .026, 10, 36), std('#dc2626', { roughness: .5 }), [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, .82]);
  add(bell, new THREE.CylinderGeometry(.04, .075, .12, 20), phy('#facc15', { metalness: .9, roughness: .25 }), [0, -.27, 0]); ball(bell, phy('#a16207', { metalness: .8, roughness: .3 }), [0, -.335, 0], .022);
  // head: long, broad face pointing down to a wide pink nose
  const [head, hc] = piv(nc, [.74, 1.18, 0]);
  loft(hc, [[.74, 1.36], [.85, 1.2], [.95, 1.03]], [.155, .13, .115], white, { sz: 1.05 });
  ball(hc, pink, [.985, .97, 0], [.1, .095, .135]);                                   // broad nose
  mirror(s => { ball(hc, std('#7a3b34', { roughness: .5 }), [1.07, .99, s * .06], [.016, .022, .03]).rotation.x = s * .5; });
  const eyes = []; mirror(s => { if (s > 0) ball(hc, black, [.82, 1.25, s * .1], [.09, .08, .07]);   // patch round one eye
    eyes.push(eye(hc, [.83, 1.25, s * .12], .052, V(.35, .2, s), { iris: '#3b2416' }));
    loft(hc, [[.74, 1.42, s * .09], [.75, 1.47, s * .19], [.79, 1.58, s * .24]], [.034, .027, .01], horn, { sz: 1, cap1: false });
    const ear = group(hc, [.74, 1.33, s * .19], [s * .35, 0, 0]); ball(ear, black, [0, 0, s * .1], [.06, .035, .12]); ball(ear, pink, [.02, 0, s * .11], [.035, .02, .085]); });
  // tail with a black tuft
  const [tail, tc] = piv(rig, [-.62, 1.24, 0]);
  loft(tc, [[-.62, 1.25], [-.69, 1.12], [-.7, .85], [-.68, .6]], [.03, .025, .02, .018], white, { sz: 1 });
  ball(tc, black, [-.68, .54, 0], [.045, .09, .045]);
  const a = { root, rig, body, legs, neck, head, tail: [tail], eyes }; a.girthR = .44;
  return animalApi(setTop(a), { tailSway: .25 });
}

/* ---------- giraffe: sloping back, very long legs and neck, ossicones ---------- */
function makeGiraffe() {
  const mk = (rep) => phy('#ffffff', { map: coat('#f3c76f', '#a3542a', 'giraffe', rep), roughness: .7, sheen: .35, sheenColor: new THREE.Color('#ffe6a8') });
  const Fb = mk([1.2, 2]), Fn = mk([1.7, 1]), Fl = mk([1.8, 1]), plain = fur('#f3c76f', .4), pale = fur('#f6dcae', .3), dark = fur('#6b3a1f', .2), hoofM = gloss('#3a2a20', { roughness: .45 });
  const root = new THREE.Group(), rig = group(root), [body, bc] = piv(rig, [0, 1.78, 0]);
  loft(bc, [[-.46, 1.66], [-.22, 1.72], [.1, 1.8], [.34, 1.88]], [.22, .27, .28, .25], Fb, { sz: .78, segs: 40 });
  const legs = [];
  for (const [front, s] of [[1, -1], [1, 1], [0, -1], [0, 1]]) { const z = s * .13, l = group(rig);
    const P = front ? [[.3, 1.8], [.33, 1.38], [.34, .92], [.33, .52], [.33, .14], [.34, .08]] : [[-.38, 1.72], [-.45, 1.36], [-.51, 1.0], [-.46, .55], [-.42, .14], [-.41, .08]];
    const R = front ? [.11, .062, .052, .04, .042, .045] : [.15, .08, .052, .04, .042, .045];
    loft(l, P.map(p => [p[0], p[1], z]).slice(0, 3), R.slice(0, 3), Fl, { sz: .85, cap0: false, cap1: false, segs: 20 });
    loft(l, P.map(p => [p[0], p[1], z]).slice(2), R.slice(2), pale, { sz: .85, cap0: false, segs: 24 });
    ball(l, pale, [P[2][0], P[2][1], z], [R[2], R[2], R[2] * .85]);
    add(l, cyl(.046, .058, .075, 16), hoofM, [P[5][0], .038, z]); legs.push(l); }
  const [neck, nc] = piv(rig, [.36, 1.95, 0]);
  loft(nc, [[.24, 1.84], [.44, 2.3], [.57, 2.75], [.65, 3.02]], [.21, .125, .088, .078], Fn, { sz: .7, cap0: false });
  loft(nc, [[.17, 2.02], [.33, 2.36], [.47, 2.8], [.55, 3.08]], [.025, .035, .035, .028], dark, { sz: .45 });   // short mane
  const [head, hc] = piv(nc, [.66, 3.04, 0]);
  loft(hc, [[.6, 3.1], [.74, 3.04], [.88, 2.94]], [.1, .085, .066], plain, { sz: .8 });
  ball(hc, pale, [.92, 2.92, 0], [.078, .066, .062]);
  mirror(s => ball(hc, std('#3b2416'), [.985, 2.935, s * .03], [.012, .016, .012]));
  add(hc, new THREE.TorusGeometry(.035, .007, 6, 14, Math.PI * .8), std('#5b3a22'), [.95, 2.885, 0], [0, Math.PI / 2, Math.PI * 1.1]);
  const eyes = []; mirror(s => { eyes.push(eye(hc, [.69, 3.11, s * .07], .045, V(.35, .25, s), { iris: '#3b2416' }));
    add(hc, cyl(.017, .022, .14, 10), plain, [.6, 3.23, s * .045], [s * .18, 0, .15]); ball(hc, dark, [.59, 3.3, s * .052], .03);       // ossicones
    const ear = group(hc, [.6, 3.14, s * .09], [s * -1.15, 0, 0]); add(ear, new THREE.ConeGeometry(.035, .13, 12), plain, [0, .06, 0], [0, 0, 0], [1, 1, .6]); });
  const [tail, tc] = piv(rig, [-.62, 1.72, 0]);
  loft(tc, [[-.62, 1.74], [-.7, 1.56], [-.72, 1.28], [-.7, 1.14]], [.025, .022, .018, .015], plain, { sz: 1 });
  ball(tc, dark, [-.7, 1.07, 0], [.045, .1, .045]);
  const a = { root, rig, body, legs, neck, head, tail: [tail], eyes }; a.girthR = .32;
  return animalApi(setTop(a), { tailSway: .2 });
}
/* ---------- sheep: fluffy cream wool, dark face, short dark legs ---------- */
function makeSheep() {
  const root = new THREE.Group(), rig = group(root), wool = phy('#fbf7ee', { roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
  const face = fur('#3d3a42', .3), hoofM = gloss('#1c1b20', { roughness: .4 }), pink = std('#f4a7b9', { roughness: .55 });
  const [body] = piv(rig, [0, .64, 0]);
  for (let i = 0; i < 46; i++) { const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), s = Math.sqrt(1 - u * u);
    ball(body, wool, [u * .44, Math.sin(th) * s * .26 + .02, Math.cos(th) * s * .28], rnd(.12, .17)); }
  ball(body, wool, [0, 0, 0], [.5, .33, .34]);
  const legs = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = group(rig), x = sx * .25, z = sz * .15;
    loft(l, [[x, .44, z], [x + .01, .26, z], [x, .1, z]], [.065, .055, .05], face, { sz: 1, cap0: false }); add(l, cyl(.048, .056, .07, 14), hoofM, [x, .035, z]); legs.push(l); }
  // head: long dark face with a wool cap and sideways ears
  const [neck, nc] = piv(rig, [.42, .8, 0]); ball(nc, wool, [.4, .8, 0], [.16, .17, .17]);
  const [hd, hc0] = piv(nc, [.5, .85, 0]), hc = group(hc0, [0, -.1, 0]), head = hd;
  loft(hc, [[.47, 1.02], [.58, .94], [.68, .84]], [.12, .105, .075], face, { sz: .82 });
  ball(hc, fur('#4a4650', .2), [.69, .83, 0], [.07, .06, .065]);
  mirror(s => ball(hc, std('#15141a'), [.75, .85, s * .025], [.01, .014, .01]));
  add(hc, new THREE.TorusGeometry(.03, .006, 6, 12, Math.PI * .8), std('#15141a'), [.73, .8, 0], [0, Math.PI / 2, Math.PI * 1.1]);
  for (let i = 0; i < 7; i++) { const a2 = i / 7 * Math.PI * 2; ball(hc, wool, [.47 + Math.cos(a2) * .05, 1.1, Math.sin(a2) * .07], .06); } ball(hc, wool, [.47, 1.13, 0], .065);
  const eyes = []; mirror(s => { eyes.push(eye(hc, [.56, 1.0, s * .08], .04, V(.45, .25, s)));
    const ear = group(hc, [.47, 1.0, s * .12], [s * .5, 0, -.2]); ball(ear, face, [0, 0, s * .07], [.04, .03, .09]); ball(ear, pink, [.012, 0, s * .075], [.022, .018, .065]); });
  const tailTip = group(body, [-.5, .08, 0]); ball(tailTip, wool, [-.04, 0, 0], [.08, .07, .07]);
  const a = { root, rig, body, legs, neck, head, tail: [], eyes, tailTip };
  a.extra = (dt, T) => { tailTip.rotation.y = Math.sin(T * 5) * .3; };
  return animalApi(setTop(a), {});
}
/* ---------- monkey: sits with hands on its knees, heart-shaped face, long curly tail (16 links, measured on slide 5) ---------- */
function makeMonkey() {
  const root = new THREE.Group(), rig = group(root), F = fur('#8a5428', .5), face = fur('#f2cfa2', .25), dark = std('#2b1a12', { roughness: .5 });
  const [body, bc] = piv(rig, [0, .45, 0]);
  loft(bc, [[-.03, .28], [0, .5], [.03, .72]], [.2, .21, .15], F, { sz: .9 });
  ball(bc, face, [.1, .47, 0], [.12, .19, .15]);                                       // tummy
  mirror(s => { loft(bc, [[0, .3, s * .12], [.24, .44, s * .17], [.31, .1, s * .18]], [.1, .07, .05], F, { sz: 1 });   // folded legs
    ball(bc, face, [.36, .05, s * .18], [.1, .045, .065]); });
  const arms = [-1, 1].map(s => { const [ar, ac] = piv(bc, [.04, .66, s * .19]);
    loft(ac, [[.04, .66, s * .19], [.1, .45, s * .25], [.26, .42, s * .21]], [.06, .05, .045], F, { sz: 1 }); ball(ac, face, [.3, .42, s * .2], [.06, .045, .055]); return ar; });
  const [head, hc] = piv(bc, [.03, .84, 0]);
  ball(hc, F, [.03, .99, 0], .22); ball(hc, F, [-.03, 1.2, 0], [.06, .05, .04]).rotation.z = .5;   // head + hair tuft
  mirror(s => ball(hc, face, [.15, 1.02, s * .075], [.09, .1, .09]));                 // heart-shaped face
  ball(hc, face, [.17, .91, 0], [.11, .085, .14]);
  mirror(s => { ball(hc, dark, [.275, .93, s * .025], [.01, .013, .01]);
    ball(hc, F, [0, 1.0, s * .22], [.05, .1, .09]); ball(hc, face, [.005, 1.0, s * .245], [.03, .07, .062]); });   // ears
  add(hc, new THREE.TorusGeometry(.055, .011, 6, 16, Math.PI * .9), std('#7f1d1d'), [.26, .88, 0], [0, Math.PI / 2, Math.PI * 1.05]);   // smile
  const eyes = [-1, 1].map(s => eye(hc, [.225, 1.04, s * .068], .046, V(1, .1, s * .35), { iris: '#3b2416' }));
  // tail: chain of 16 links with rounded joints
  const tail = []; let tp = group(bc, [-.2, .34, 0]); tp.rotation.z = 1.9;
  for (let i = 0; i < 16; i++) { const r0 = .032 - i * .0012, r1 = .032 - (i + 1) * .0012, seg = group(tp, i ? [0, .1, 0] : [0, 0, 0]);
    add(seg, cyl(r1, r0, .1, 10), F, [0, .05, 0]); ball(seg, F, [0, .1, 0], r1); tail.push(seg); tp = seg; }
  const curl = () => tail.forEach((s, i) => { s.rotation.set(0, 0, i < 5 ? -.12 : -.42); });
  curl();
  root.scale.setScalar(1.3); const a = { root, rig, body, head, tail, eyes, arms, curl, tailLock: true };
  a.extra = (dt, T) => { if (!a.straight) tail.forEach((s, i) => { s.rotation.z = (i < 5 ? -.12 : -.42) + Math.sin(T * 2 + i * .35) * .05; }); arms.forEach((ar, i) => ar.rotation.z = Math.sin(T * 1.6 + i * 3) * .05); };
  return animalApi(setTop(a), {});
}
/* ---------- mouse: round grey body, pointed snout, big round pink ears, long pink tail ---------- */
function makeMouse() {
  const root = new THREE.Group(), rig = group(root), F = fur('#9d9caa', .6), belly = fur('#f4f0f2', .3), pink = std('#f5a3b7', { roughness: .5 });
  const [body, bc] = piv(rig, [0, .26, 0]);
  loft(bc, [[-.3, .23], [-.12, .27], [.08, .28], [.2, .31]], [.13, .21, .2, .14], F, { sz: .9 });
  ball(bc, belly, [.06, .19, 0], [.17, .12, .14]);
  const legs = [];
  mirror(s => { const l = group(rig); ball(l, pink, [-.18, .03, s * .13], [.08, .028, .05]); ball(l, F, [-.16, .12, s * .13], [.1, .09, .07]); legs.push(l);
    ball(bc, pink, [.17, .035, s * .08], [.05, .032, .04]); });
  const [head, hc] = piv(bc, [.22, .34, 0]);
  loft(hc, [[.16, .37], [.3, .37], [.44, .32], [.53, .28]], [.16, .145, .085, .03], F, { sz: .95 });
  ball(hc, pink, [.54, .28, 0], .036);
  const eyes = []; mirror(s => { eyes.push(eye(hc, [.34, .42, s * .085], .042, V(.55, .2, s), { iris: '#16141c' }));
    ball(hc, std('#fbb6c8', { roughness: .6 }), [.4, .33, s * .085], [.03, .02, .02]);
    const ear = group(hc, [.2, .52, s * .12], [s * -.35, s * -.5, 0]); ball(ear, F, [0, 0, 0], [.03, .12, .12]); ball(ear, pink, [.014, -.005, 0], [.018, .09, .09]);
    for (let k = 0; k < 3; k++) add(hc, cyl(.0025, .0025, .2, 4), std('#64607a'), [.48, .29 + k * .014, s * .1], [Math.PI / 2 + s * (k - 1) * .16, 0, 0]); });
  const [tail, tc] = piv(bc, [-.3, .2, 0]);
  loft(tc, [[-.3, .2], [-.48, .1], [-.68, .06, .05], [-.84, .12, .12], [-.9, .25, .1]], [.03, .022, .016, .012, .008], pink, { sz: 1 });
  const a = { root, rig, body, head, legs, tail: [], eyes };
  a.extra = (dt, T) => { tail.rotation.y = Math.sin(T * 2.4) * .25; };
  return animalApi(setTop(a), {});
}
function makeAnt() {
  const root = new THREE.Group(), rig = group(root), shell = gloss('#9a3412', { roughness: .22 }), legM = gloss('#431407', { roughness: .3 });
  const body = group(rig, [0, .42, 0]);
  ball(body, shell, [-.28, .02, 0], [.2, .16, .16]); ball(body, shell, [0, .02, 0], [.1, .08, .08]); add(body, cyl(.025, .025, .14, 8), legM, [-.12, .02, 0], [0, 0, Math.PI / 2]);
  const head = group(body, [.17, .1, 0]); ball(head, shell, [0, 0, 0], [.13, .12, .12]);
  const eyes = [-1, 1].map(s => eye(head, [.06, .04, s * .075], .05, V(.6, .15, s)));
  add(head, new THREE.TorusGeometry(.035, .008, 6, 14, Math.PI), std('#fca5a5'), [.12, -.05, 0], [0, Math.PI / 2, Math.PI]);
  const ant = []; for (const s of [-1, 1]) { const a1 = group(head, [.03, .1, s * .05]); a1.rotation.set(s * -.35, 0, -.35); add(a1, cyl(.008, .008, .2, 6), legM, [0, .1, 0]);
    const a2 = group(a1, [0, .2, 0]); a2.rotation.z = -.9; add(a2, cyl(.007, .006, .16, 6), legM, [0, .08, 0]); ball(a2, shell, [0, .17, 0], .022); ant.push(a1); }
  // six long, very thin legs (the point of the slide): up to the knee, then down to the podium
  const legs = []; [.07, 0, -.08].forEach((x, i) => { for (const s of [-1, 1]) {
    const hip = V(x, .4, s * .05), knee = V(x * 1.6 + (i - 1) * .12, .5, s * .26), foot = V(x * 2.2 + (i - 1) * .24, .01, s * .42);
    const l = group(rig, [hip.x, hip.y, hip.z]); limb(l, V(0, 0, 0), knee.clone().sub(hip), .011, .012, legM); ball(l, legM, knee.clone().sub(hip), .016);
    limb(l, knee.clone().sub(hip), foot.clone().sub(hip), .007, .011, legM); ball(l, legM, foot.clone().sub(hip), [.022, .012, .022]); legs.push(l); } });
  root.scale.setScalar(1.25); const a = { root, rig, body, head, legs, eyes, antenna: ant }; root.userData.top = .65;
  a.extra = (dt, T) => { ant.forEach((x, i) => x.rotation.z = -.35 + Math.sin(T * 4 + i) * .12); };
  return animalApi(a, {});
}
/* ---------- lizard: the cartoon lizard from the am / is / are zoo deck (zoo-animals.js): bending loft body, scales, blinking eyes, forked tongue ---------- */
function makeLizard() {
  const root = new THREE.Group(), rig = group(root), lz = createLizard({ back: '#3fae49', belly: '#e2fbb0', spot: '#fde047', iris: '#d97706', side: 1 });
  lz.root.rotation.y = Math.PI / 2; lz.root.scale.setScalar(1.8); rig.add(lz.root); lz.root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  lz.update(0, 0); root.updateMatrixWorld(true); lz.root.position.y = -new THREE.Box3().setFromObject(lz.root).min.y;
  const a = { root, rig, body: lz.body, head: lz.head, eyes: [], tongue: lz.tongue, flick: () => lz.flick() };
  a.update = (dt, t) => { lz.update(dt, t); if (Math.random() < dt * .15) lz.flick(); };
  return setTop(a);
}
/* ---------- frog: plump sitting frog, huge bulging eyes on top, wide smile, webbed feet ---------- */
function makeFrog() {
  const root = new THREE.Group(), rig = group(root), F = phy('#5ccf6a', { roughness: .32, clearcoat: .8 }), dark = phy('#2f9e44', { roughness: .4, clearcoat: .5 }), belly = std('#fdf6c8', { roughness: .6 });
  const [body, bc] = piv(rig, [0, .28, 0]);
  loft(bc, [[-.2, .2], [0, .28], [.16, .38]], [.2, .27, .22], F, { sz: 1.05 });
  ball(bc, belly, [.17, .3, 0], [.15, .19, .2]);
  for (const [x, z, r] of [[-.12, .12, .045], [-.02, -.14, .04], [-.18, -.06, .035], [.02, .1, .03]]) ball(bc, dark, [x, .45 - Math.abs(x) * .4, z], [r, r * .4, r]);
  const [head, hc] = piv(bc, [.18, .44, 0]);
  ball(hc, F, [.2, .46, 0], [.21, .16, .27]);
  const sockets = [-1, 1].map(s => { const g = group(hc, [.15, .6, s * .14]); ball(g, F, [0, 0, 0], .12); return g; });
  const eyes = sockets.map((g, i) => eye(g, [.035, .025, (i ? 1 : -1) * .01], .1, V(.8, .3, i ? .45 : -.45), { iris: '#d4a017' }));
  add(hc, new THREE.TorusGeometry(.17, .012, 8, 30, Math.PI), std('#14532d'), [.3, .44, 0], [0, Math.PI / 2, Math.PI], [1, .5, 1]);   // smile
  mirror(s => ball(hc, std('#fda4af', { roughness: .6 }), [.33, .45, s * .19], [.035, .028, .04]));
  mirror(s => ball(hc, dark, [.405, .5, s * .03], [.008, .008, .01]));
  const sac = ball(bc, std('#fef3c7', { roughness: .4 }), [.36, .35, 0], [.1, .08, .12]);
  const legs = [];
  mirror(s => { const fl = group(bc); loft(fl, [[.2, .3, s * .17], [.25, .15, s * .21], [.28, .03, s * .22]], [.05, .04, .035], F, { sz: 1, cap0: false });
      for (let k = -1; k <= 1; k++) ball(fl, F, [.31 + Math.cos(k * .6) * .04, .015, s * .22 + Math.sin(k * .6) * .04], [.022, .012, .02]); legs.push(fl);
    const bl = group(bc); ball(bl, F, [-.1, .18, s * .24], [.17, .1, .09]).rotation.z = .35; ball(bl, F, [.02, .07, s * .3], [.15, .055, .065]);
    for (let k = -1; k <= 1; k++) ball(bl, F, [.17 + Math.cos(k * .5) * .06, .014, s * .32 + Math.sin(k * .5) * .07], [.035, .012, .028]);
    ball(bl, F, [.13, .016, s * .32], [.06, .01, .05]); legs.push(bl); });
  const a = { root, rig, body, head, legs, eyes, sockets, sac };
  return animalApi(setTop(a), {});
}
function makeDogA() { const d = createDog({ scale: 2.1 }); const a = { root: d.root, dog: d, eyes: [] }; a.update = (dt, t) => d.update(dt, t); a.root.userData.top = .9; return a; }
function makePerson(cfg, extra) { const c = createCharacter(cfg); const a = { root: c.root, kid: c, update: (dt, t) => c.update(dt, t) }; extra && extra(c); return a; }

/* ---------------- winter / spring snow globes ---------------- */
function makeGlobe(kind) {
  const root = new THREE.Group(), winter = kind === 'winter';
  add(root, cyl(.62, .72, .3, 40), phy(winter ? '#1e3a8a' : '#be185d', { roughness: .35, clearcoat: .8 }), [0, .15, 0]);
  add(root, new THREE.TorusGeometry(.64, .03, 10, 48), phy('#facc15', { metalness: .9, roughness: .25 }), [0, .3, 0], [Math.PI / 2, 0, 0]);
  const inner = group(root, [0, .32, 0]);
  add(inner, new THREE.CircleGeometry(.6, 40), std(winter ? '#f1f5f9' : '#4ade80', { roughness: .9 }), [0, .005, 0], [-Math.PI / 2, 0, 0]);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.68, 40, 28, 0, Math.PI * 2, 0, Math.PI * .62), phy('#e0f2fe', { transparent: true, opacity: .22, roughness: .02, clearcoat: 1, depthWrite: false }));
  glass.position.y = .3; glass.renderOrder = 10; root.add(glass);
  const parts = { inner, glass };
  if (winter) {
    const snow = std('#ffffff', { roughness: .9 }); const man = group(inner, [.12, 0, .1]);
    ball(man, snow, [0, .13, 0], .14); ball(man, snow, [0, .32, 0], .1); ball(man, snow, [0, .47, 0], .075);
    add(man, new THREE.ConeGeometry(.018, .09, 8), std('#f97316'), [.0, .47, .08], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) ball(man, std('#111'), [s * .026, .5, .062], .011);
    add(man, cyl(.08, .08, .02, 16), std('#111'), [0, .53, 0]); add(man, cyl(.055, .055, .08, 16), std('#111'), [0, .58, 0]);
    add(man, new THREE.TorusGeometry(.075, .022, 8, 18), std('#dc2626'), [0, .4, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) add(man, cyl(.008, .006, .16, 5), std('#7c4a22'), [s * .14, .34, 0], [0, 0, s * 1.0]);
    const pine = group(inner, [-.25, 0, -.15]); add(pine, cyl(.03, .03, .12, 8), std('#6b3a1f'), [0, .06, 0]);
    [[.22, .26, .2], [.17, .22, .36], [.12, .18, .5]].forEach(([r, hh, y]) => { add(pine, new THREE.ConeGeometry(r, hh, 14), std('#166534'), [0, y, 0]); add(pine, new THREE.ConeGeometry(r * .85, hh * .4, 14), snow, [0, y + hh * .32, 0]); });
    const n = 160, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), base = [];
    for (let i = 0; i < n; i++) { const r = Math.sqrt(Math.random()) * .55, a = Math.random() * 7; base.push([Math.cos(a) * r, Math.random() * .75, Math.sin(a) * r, rnd(.15, .35)]); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const flakes = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, size: .05, color: '#ffffff', transparent: true, depthWrite: false })); inner.add(flakes);
    Object.assign(parts, { man, flakes, storm: 1, step(dt, t) { for (let i = 0; i < n; i++) { const b = base[i]; b[1] -= dt * b[3] * parts.storm; if (b[1] < 0) b[1] += .75;
      p[i * 3] = b[0] + Math.sin(t * 1.3 + i) * .03 * parts.storm; p[i * 3 + 1] = b[1]; p[i * 3 + 2] = b[2]; } g.attributes.position.needsUpdate = true; } });
  } else {
    const flowers = []; const cols = ['#f472b6', '#facc15', '#a78bfa', '#fb7185', '#60a5fa', '#fde047'];
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + rnd(-.2, .2), r = rnd(.18, .45), f = group(inner, [Math.cos(a) * r, 0, Math.sin(a) * r]);
      add(f, cyl(.008, .008, .2, 5), std('#16a34a'), [0, .1, 0]); const head = group(f, [0, .2, 0]); const col = std(cols[i % cols.length], { roughness: .5 });
      for (let k = 0; k < 5; k++) ball(head, col, [Math.cos(k * 1.257) * .035, 0, Math.sin(k * 1.257) * .035], [.03, .012, .03]); ball(head, std('#f59e0b'), [0, .006, 0], .02); flowers.push(f); }
    const tree = group(inner, [-.18, 0, -.12]); add(tree, cyl(.035, .045, .3, 8), std('#7c4a22'), [0, .15, 0]);
    const bloom = std('#fbcfe8', { roughness: .7 }); [[0, .38, 0, .15], [.1, .33, .06, .1], [-.1, .34, -.04, .11], [.02, .46, -.05, .1]].forEach(([x, y, z, r]) => ball(tree, bloom, [x, y, z], r));
    const sunG = group(inner, [.25, .5, -.2]); ball(sunG, emis('#fde047', 1.4), [0, 0, 0], .07);
    const fly = group(inner, [.1, .35, .15]); const wingM = std('#fb923c', { side: THREE.DoubleSide, roughness: .5 }), wings = [-1, 1].map(s => { const w = group(fly, [0, 0, 0]); add(w, new THREE.CircleGeometry(.06, 16), wingM, [0, 0, s * .055], [0, 0, 0], [1, .8, 1]); return w; });
    add(fly, cyl(.008, .008, .07, 6), std('#1f2937'), [0, 0, 0], [0, 0, Math.PI / 2]);
    Object.assign(parts, { flowers, fly, wings, step(dt, t) { wings.forEach((w, i) => w.rotation.x = (i ? 1 : -1) * (.3 + Math.abs(Math.sin(t * 14)) * 1.0)); fly.position.set(Math.cos(t * .9) * .25, .35 + Math.sin(t * 1.7) * .08, Math.sin(t * .9) * .25); fly.rotation.y = -t * .9; } });
  }
  root.userData.top = 1.05; const a = { root, parts, eyes: [], update: (dt, t) => parts.step(dt, t) }; return a;
}

/* ---------------- measuring tools ---------------- */
function rulerTex() { return tex(64, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ef4444'; x.fillRect(0, i * h / 8, w, h / 8); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 3, h); }, [1, 1]); }
function makeRuler() { const g = new THREE.Group(), t = rulerTex(), m = std('#ffffff', { map: t, roughness: .5 });
  const bar = add(g, new THREE.BoxGeometry(.09, 1, .05), m, [0, .5, 0]); const top = group(g, [0, 1, 0]);
  add(top, new THREE.BoxGeometry(.7, .03, .03), emis('#facc15', 1.6), [0, 0, 0], [0, 0, 0], null, false);
  return { g, bar, top, t, set(h) { bar.scale.y = Math.max(.001, h); bar.position.y = h / 2; top.position.y = h; t.repeat.y = Math.max(.05, h * 2); } }; }
function makeMagnifier() { const g = new THREE.Group(); add(g, new THREE.TorusGeometry(.3, .035, 14, 40), phy('#f59e0b', { metalness: .6, roughness: .3, clearcoat: 1 }));
  const lens = add(g, new THREE.CircleGeometry(.29, 40), phy('#e0f2fe', { transparent: true, opacity: .25, roughness: .02, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false); lens.renderOrder = 12;
  add(g, cyl(.035, .045, .42, 12), phy('#7c2d12', { roughness: .4, clearcoat: .6 }), [.33, -.33, 0], [0, 0, Math.PI / 4]); return g; }
function tapeTex() { return tex(512, 64, (x, w, h) => { x.fillStyle = '#facc15'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f2937'; for (let i = 0; i <= 64; i++) x.fillRect(i * 8, 0, 2, i % 5 ? 16 : 30); x.font = 'bold 22px sans-serif'; for (let i = 1; i < 13; i++) x.fillText(String(i * 10), i * 40 - 10, 56); }, [1, 1]); }
function makeTape() { const t = tapeTex(); const m = std('#ffffff', { map: t, roughness: .5, side: THREE.DoubleSide }); const g = new THREE.Group(); const strip = add(g, new THREE.PlaneGeometry(1, .09), m, [.5, 0, 0], [0, 0, 0], null, false);
  return { g, t, set(L) { strip.scale.x = Math.max(.001, L); strip.position.x = L / 2; t.repeat.x = Math.max(.05, L); } }; }
function makeRing(r) { const t = tapeTex(); t.repeat.set(3, 1); const g = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 6, 60), std('#facc15', { map: t, roughness: .5 })); g.rotation.y = Math.PI / 2; return g; }
function makeThermo(cold) { const g = new THREE.Group(); box(g, .26, 1.1, .05, std('#ffffff', { roughness: .4 }), [0, .55, 0], [0, 0, 0], .05);
  add(g, cyl(.04, .04, .82, 14), phy('#e0f2fe', { transparent: true, opacity: .5, roughness: .05 }), [0, .6, .04]);
  const col = cold ? '#2563eb' : '#ef4444'; ball(g, emis(col, .4), [0, .16, .04], .07);
  const liq = add(g, cyl(.026, .026, 1, 12), emis(col, .4), [0, .2, .04]); for (let i = 0; i < 8; i++) add(g, new THREE.BoxGeometry(.06, .008, .01), std('#334155'), [-.08, .28 + i * .09, .03]);
  return { g, set(k) { liq.scale.y = Math.max(.001, k * .8); liq.position.y = .2 + k * .4; } }; }
function makeBalloon(num, color) { const g = new THREE.Group(); const c = labelCanvas(num, { size: 150, bg: color, ink: '#ffffff' }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  ball(g, gloss(color, { roughness: .2 }), [0, 0, 0], [.32, .38, .26]); const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); face.scale.set(c.width * .0024, c.height * .0024, 1); face.position.set(0, 0, .3); face.renderOrder = 20; g.add(face);
  add(g, cyl(.004, .004, 1.1, 4), std('#ffffff'), [0, -.92, 0], [0, 0, 0], null, false); add(g, new THREE.ConeGeometry(.04, .06, 8), gloss(color), [0, -.38, 0], [Math.PI, 0, 0]); return g; }

/* ======================================================================================= */
export const ITEMS = [
  { a: 'dog', b: 'horse', tool: 'height', word: 'shorter', A: 'DOGS', B: 'HORSES' },
  { a: 'cow', b: 'giraffe', tool: 'girth', word: 'fatter', A: 'COWS', B: 'GIRAFFES' },
  { a: 'ant', b: 'mouse', tool: 'legs', word: 'thinner', A: 'INSECTS', B: 'MICE' },
  { a: 'lizard', b: 'frog', tool: 'eyes', word: 'smaller', A: 'LIZARDS', B: 'FROGS' },
  { a: 'monkey', b: 'sheep', tool: 'tail', word: 'longer', A: 'MONKEYS', B: 'SHEEP' },
  { a: 'giraffe', b: 'horse', tool: 'height', word: 'taller', A: 'GIRAFFES', B: 'HORSES' },
  { a: 'winter', b: 'spring', tool: 'temp', word: 'colder', A: 'WINTER', B: 'SPRING' },
  { a: 'grandpa', b: 'dad', tool: 'age', word: 'older', A: 'GRANDFATHERS', B: 'FATHERS' }
];
export const WORD_COLOR = { longer: '#0ea5e9', smaller: '#8b5cf6', older: '#a16207', fatter: '#f97316', colder: '#2563eb', taller: '#16a34a', shorter: '#e11d48', thinner: '#db2777' };

export const CMP_SCENES = {
  zoo(world) {
    setSeed(707); const sc = new THREE.Scene();
    const sun = addSky(world, sc, 40, 205, { turbidity: 2.2, rayleigh: 1.0, mie: .003, env: .45 });
    sc.fog = new THREE.Fog('#cfe6ff', 45, 120);
    add(sc, new THREE.CircleGeometry(80, 64), std('#ffffff', { map: grassTex([40, 40]), roughness: 1 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
    // stage: a round wooden deck with a ring of bulbs
    const deck = add(sc, cyl(4.4, 4.6, .2, 72), std('#ffffff', { map: woodTex('#c98d5a', [5, 5]), roughness: .65 }), [0, .1, -.3]);
    add(sc, new THREE.TorusGeometry(4.5, .05, 8, 90), phy('#fde68a', { metalness: .7, roughness: .3 }), [0, .2, -.3], [Math.PI / 2, 0, 0]);
    const bulbM = emis('#fff3b0', 2.2); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; add(sc, new THREE.SphereGeometry(.045, 10, 8), bulbM, [Math.cos(a) * 4.5, .24, -.3 + Math.sin(a) * 4.5], [0, 0, 0], null, false); }
    // two podiums: A (left, coral) and B (right, teal) with name plates
    const PY = .72, PX = 1.55;
    const plates = {};
    const podium = (x, col, key) => { const g = group(sc, [x, .2, 0]);
      add(g, cyl(1.0, 1.08, .5, 56), phy(col, { roughness: .35, clearcoat: .7 }), [0, .25, 0]);
      add(g, cyl(1.04, 1.04, .05, 56), phy('#ffffff', { roughness: .3, clearcoat: .8 }), [0, .52, 0]);
      add(g, new THREE.TorusGeometry(1.02, .022, 8, 64), emis('#fff7cc', 1.4), [0, .5, 0], [Math.PI / 2, 0, 0], null, false);
      const c = document.createElement('canvas'); c.width = 768; c.height = 160; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const plate = add(g, new THREE.PlaneGeometry(1.5, .31), std('#ffffff', { map: t, roughness: .5, transparent: true }), [0, .26, 1.085], [0, 0, 0], null, false);
      plates[key] = { c, t, plate }; return g; };
    podium(-PX, '#fb7185', 'A'); podium(PX, '#2dd4bf', 'B');
    const plateText = (key, text) => { const { c, t } = plates[key], x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
      x.fillStyle = key === 'A' ? '#9f1239' : '#115e59'; rr(x, 6, 6, c.width - 12, c.height - 12, 60); x.fill(); x.lineWidth = 8; x.strokeStyle = '#fde68a'; rr(x, 14, 14, c.width - 28, c.height - 28, 52); x.stroke();
      let fs = 96; x.font = `800 ${fs}px "Baloo 2", Nunito, sans-serif`; while (x.measureText(text).width > c.width - 90 && fs > 40) { fs -= 4; x.font = `800 ${fs}px "Baloo 2", Nunito, sans-serif`; }
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height / 2 + 4); t.needsUpdate = true; };
    // backdrop: arch with the sign, trees, hills, clouds, bunting, fence
    const arch = group(sc, [0, 0, -5.2]); const wood = std('#ffffff', { map: woodTex('#8b5a2b', [1, 3]), roughness: .7 });
    for (const s of [-1, 1]) { add(arch, cyl(.2, .24, 4.4, 16), wood, [s * 3.2, 2.2, 0]); add(arch, new THREE.SphereGeometry(.28, 16, 12), phy('#facc15', { roughness: .3, clearcoat: .8 }), [s * 3.2, 4.5, 0]); }
    const signC = document.createElement('canvas'); signC.width = 1400; signC.height = 300; { const x = signC.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#16a34a'); gr.addColorStop(1, '#166534'); x.fillStyle = gr; rr(x, 0, 0, 1400, 300, 80); x.fill();
      x.lineWidth = 14; x.strokeStyle = '#facc15'; rr(x, 16, 16, 1368, 268, 66); x.stroke(); x.font = '800 150px "Baloo 2", Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fef9c3'; x.fillText('COMPARISON ZOO', 700, 160); }
    const signT = new THREE.CanvasTexture(signC); signT.colorSpace = THREE.SRGBColorSpace; signT.anisotropy = 8;
    const signMesh = add(arch, new THREE.PlaneGeometry(5.6, 1.2), std('#ffffff', { map: signT, roughness: .5, transparent: true }), [0, 3.85, .12], [0, 0, 0], null, false);
    world.__signReady = () => { const x = signC.getContext('2d'); x.font = '800 150px "Baloo 2", Nunito, sans-serif'; signT.needsUpdate = true; };
    const leaf = ['#22c55e', '#16a34a', '#4ade80', '#15803d'];
    const tree = (x, z, s = 1, kind = 0) => { const g = group(sc, [x, 0, z]); g.scale.setScalar(s); add(g, cyl(.12, .18, 1.6, 10), std('#7c4a22', { roughness: .9 }), [0, .8, 0]);
      const m = std(leaf[kind % 4], { roughness: .8, flatShading: true }); [[0, 2.0, 0, .9], [.5, 1.7, .2, .6], [-.5, 1.75, -.1, .65], [.1, 2.5, -.1, .6]].forEach(([a, b, c, r]) => add(g, new THREE.IcosahedronGeometry(r, 1), m, [a, b, c])); return g; };
    [[-7, -6, 1.3], [-9.5, -3, 1.1], [7.5, -6.5, 1.4], [10, -2.5, 1.2], [-4.8, -8.5, 1.5], [4.6, -9, 1.3], [-12, -8, 1.6], [12.5, -8, 1.5], [0, -12, 1.8], [-8, 2, 1], [8.5, 2.5, 1.1]].forEach(([x, z, s], i) => tree(x, z, s, i));
    // acacia for the giraffe
    const acacia = group(sc, [-4.1, 0, -2.0]); add(acacia, cyl(.12, .2, 3.1, 10), std('#6b3a1f', { roughness: .9 }), [0, 1.55, 0], [0, 0, -.12]);
    const acM = std('#65a30d', { roughness: .85, flatShading: true }); [[.2, 3.3, 0, 1.2, .35], [1.0, 3.15, .2, .8, .3], [-.5, 3.2, -.2, .9, .3]].forEach(([x, y, z, r, f]) => add(acacia, new THREE.SphereGeometry(r, 12, 8), acM, [x, y, z], [0, 0, 0], [1, f, 1]));
    for (const [x, z, sx, sy] of [[-22, -30, 18, 6], [10, -34, 24, 8], [30, -26, 14, 5], [-36, -20, 14, 4]]) add(sc, new THREE.SphereGeometry(1, 24, 16), std('#7cc36a', { roughness: 1 }), [x, 0, z], [0, 0, 0], [sx, sy, 8], false);
    const cloudM = std('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: .25 }); const clouds = [];
    for (const [x, y, z, s] of [[-9, 8.5, -22, 1.6], [6, 9.5, -26, 2], [16, 7.5, -20, 1.4], [-18, 7, -18, 1.3]]) { const c = group(sc, [x, y, z]); c.scale.setScalar(s); [[0, 0, 0, 1], [1.1, -.2, 0, .8], [-1.1, -.25, 0, .75], [.4, .5, 0, .7]].forEach(([a, b, d, r]) => add(c, SPH_L, cloudM, [a, b, d], [0, 0, 0], [r, r * .8, r], false)); clouds.push(c); }
    { const flagCols = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899']; const A = V(-3.2, 4.0, -5.05), B = V(3.2, 4.0, -5.05);
      const rope = new THREE.QuadraticBezierCurve3(A, V(0, 3.1, -4.6), B); add(sc, new THREE.TubeGeometry(rope, 30, .012, 5), std('#f8fafc'), [0, 0, 0], [0, 0, 0], null, false);
      for (let i = 1; i < 18; i++) { const p = rope.getPoint(i / 18); add(sc, new THREE.ConeGeometry(.13, .3, 3), std(flagCols[i % 6], { roughness: .6, side: THREE.DoubleSide }), [p.x, p.y - .15, p.z], [Math.PI, 0, 0], null, false); } }
    { const fm = std('#ffffff', { roughness: .6 }); for (let i = -12; i <= 12; i++) { const x = i * .9; add(sc, new THREE.BoxGeometry(.1, .8, .06), fm, [x, .4, -7.4]); } for (const y of [.3, .62]) add(sc, new THREE.BoxGeometry(22, .08, .05), fm, [0, y, -7.36]); }

    // lights
    sc.add(new THREE.HemisphereLight('#dbeafe', '#6b8e3a', .45));
    const key = sunLight(sc, '#fff4dc', 2.2, V(5, 11, 7), V(0, 1, 0), 7, 2048);
    const fill = new THREE.DirectionalLight('#c7e3ff', .55); fill.position.set(-6, 4, 6); sc.add(fill);

    /* ---- the cast ---- */
    const A = {
      dog: makeDogA(), horse: makeHorse(), cow: makeCow(), giraffe: makeGiraffe(), ant: makeAnt(), mouse: makeMouse(), lizard: makeLizard(), frog: makeFrog(), monkey: makeMonkey(), sheep: makeSheep(),
      winter: makeGlobe('winter'), spring: makeGlobe('spring'),
      grandpa: makePerson({ name: 'grandpa', skin: '#f0c4a0', hair: '#f5f5f4', hairStyle: 'short', eyes: '#2f6db5', top: '#e2e8f0', outfit: 'jacket', bottom: '#475569', shoes: '#3f2a1d', scale: 1.42, acc: ['glasses'] }, c => { const wm = std('#f5f5f4', { roughness: .9 });
        for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .08, 4, 10), wm); m.position.set(s * .055, -.08, .245); m.rotation.set(0, s * .25, s * (Math.PI / 2 - .35)); c.head.add(m); }
        const cane = new THREE.Group(); add(cane, cyl(.022, .022, 1.0, 10), phy('#7c2d12', { roughness: .35, clearcoat: .7 }), [0, -.45, 0]); add(cane, new THREE.TorusGeometry(.07, .022, 8, 16, Math.PI), phy('#7c2d12', { roughness: .35, clearcoat: .7 }), [.07, .04, 0]);
        c.attach(cane, 'R', [0, -.06, .03], [0, 0, 0]); c.cane = cane; }),
      dad: makePerson({ name: 'dad', skin: '#eab38f', hair: '#4a2c1d', hairStyle: 'short', eyes: '#3b2416', top: '#0ea5e9', outfit: 'tee', bottom: '#1e293b', shoes: '#1f2937', scale: 1.42 })
    };
    Object.values(A).forEach(a => { a.base = a.root.scale.x; a.root.visible = false; sc.add(a.root); a.root.traverse(m => { if (m.isMesh) m.castShadow = true; }); });
    const say = (who, text, o = {}) => { const s = sprite(text, { tail: true, size: 64, bg: o.bg || '#ffffff', ink: o.ink || '#18203f', k: .0036 }); sc.add(s); const top = topOf(who); s.position.set(who.root.position.x + (o.dx || 0), top + .12, who.root.position.z + .2); pop(s, .35);
      later(() => { const g = G(); g ? g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { sc.remove(s); } }) : sc.remove(s); }, (o.dur || 2.2) * 1000); live.add(s); return s; };
    const live = new Set();
    const burst = bursts(sc);
    const topOf = a => { a.root.updateMatrixWorld(true); return new THREE.Box3().setFromObject(a.root).max.y; };

    /* ---- tools ---- */
    const rulers = [makeRuler(), makeRuler()]; rulers.forEach(r => { r.g.visible = false; sc.add(r.g); });
    const mags = [makeMagnifier(), makeMagnifier()]; mags.forEach(m => { m.visible = false; sc.add(m); });
    const tapes = [makeTape(), makeTape()]; tapes.forEach(t => { t.g.visible = false; sc.add(t.g); });
    const thermos = [makeThermo(true), makeThermo(false)]; thermos.forEach(t => { t.g.visible = false; sc.add(t.g); });
    const balloons = [[makeBalloon('7', '#ef4444'), makeBalloon('0', '#f59e0b')], [makeBalloon('4', '#3b82f6'), makeBalloon('0', '#22c55e')]]; balloons.flat().forEach(b => { b.visible = false; sc.add(b); });
    const rings = []; const temps = [sprite('−10 °C', { size: 70, bg: '#1d4ed8', ink: '#ffffff', k: .0034 }), sprite('+15 °C', { size: 70, bg: '#dc2626', ink: '#ffffff', k: .0034 })]; temps.forEach(s => { s.visible = false; sc.add(s); });
    let word = null; const words = {};
    let cur = -1, mode = 'cover', toolOn = false;

    const POS = { A: V(-PX, PY, 0), B: V(PX, PY, 0) };
    const YAW = { dog: [.6, -.6], horse: [-.45, Math.PI + .45], cow: [-.5, Math.PI + .5], giraffe: [-.45, Math.PI + .45], ant: [-.85, Math.PI + .85], mouse: [-.8, Math.PI + .8], lizard: [-.6, Math.PI + .6], frog: [-1.2, Math.PI + 1.25],
      monkey: [-.55, Math.PI + 1.2], sheep: [-.55, Math.PI + .55], winter: [0, 0], spring: [0, 0], grandpa: [.35, -.35], dad: [.35, -.35] };
    const place = (k, side, p = null, ry = null) => { const a = A[k], P = p || POS[side]; a.root.position.copy(P); a.root.rotation.set(0, ry ?? YAW[k][side === 'A' ? 0 : 1], 0); a.root.visible = true; a.root.scale.setScalar(a.base); return a; };
    function popIn(a, delay = 0) { const g = G(); if (!g) return; a.root.scale.setScalar(.001); g.to(a.root.scale, { x: a.base, y: a.base, z: a.base, duration: .7, delay, ease: 'back.out(1.8)' }); later(() => burst(a.root.position.clone().add(V(0, .4, 0)), '#fde68a', 14, { spread: .7 }), delay * 1000 + 100); }

    function resetTools() { toolOn = false; rulers.forEach(r => { kill(r.bar.scale); r.g.visible = false; }); mags.forEach(m => { kill(m.position); kill(m.scale); m.visible = false; }); tapes.forEach(t => { t.g.visible = false; t.g.parent && t.g.parent.remove(t.g); });
      thermos.forEach(t => t.g.visible = false); temps.forEach(s => s.visible = false); balloons.flat().forEach(b => { kill(b.position); b.visible = false; }); rings.splice(0).forEach(r => { kill(r.scale); r.parent && r.parent.remove(r); });
      if (word) { kill(word.scale); word.visible = false; word = null; } }
    function resetAll() { clearLater(); burst.clear(); live.forEach(s => sc.remove(s)); live.clear(); resetTools();
      Object.values(A).forEach(a => { kill(a.root.scale); kill(a.root.position); kill(a.root.rotation); a.root.visible = false; a.root.scale.setScalar(a.base); if (a.rig) { kill(a.rig.position); kill(a.rig.rotation); a.rig.position.set(0, 0, 0); a.rig.rotation.set(0, 0, 0); a.hop = 0; } });
      const m = A.monkey; m.straight = false; m.curl(); m.tail.forEach(s => kill(s.rotation));
      A.frog.sockets.forEach(s => { kill(s.scale); s.scale.setScalar(1); }); kill(A.frog.sac.scale); A.frog.sac.scale.set(.1, .08, .12);
      A.cow.body.scale.set(1, 1, 1); kill(A.cow.body.scale); A.giraffe.neck.rotation.x = 0; kill(A.giraffe.neck.rotation); A.giraffe.headLock = false;
      A.lizard.tongue.visible = false; A.winter.parts.storm = 1; kill(A.winter.parts.man.rotation); A.winter.parts.man.rotation.set(0, 0, 0); A.spring.parts.flowers.forEach(f => { kill(f.scale); f.scale.setScalar(1); });
      A.sheep.tailTip.scale.setScalar(1);
      for (const k of ['grandpa', 'dad']) { const c = A[k].kid; c.setPose('rest'); c.expr('happy'); c.lookAt(null); }
      A.grandpa.kid.setPose({ chest: [.12, 0, 0], armR: [-.25, 0, -.1], elbowR: [-.5, 0, 0] });
      A.dog.dog.reset && A.dog.dog.reset([0, 0, 0], 0); }

    function show(i) { resetAll(); cur = i; const it = ITEMS[i]; plateText('A', it.A); plateText('B', it.B);
      const a = place(it.a, 'A'), b = place(it.b, 'B'); popIn(a, .15); popIn(b, .45);
      later(() => voice(it.a), 700); later(() => voice(it.b), 1300); }
    const SOUND = { dog: ['Woof!', 'bark'], horse: ['Neigh!', 'neigh'], cow: ['Moo!', 'moo'], giraffe: ['Hi!', 'pop'], ant: ['Hi!', 'squeak'], mouse: ['Squeak!', 'squeak'], lizard: ['Hiss!', 'hiss'], frog: ['Croak!', 'croak'], monkey: ['Ooh-ooh!', 'monkey'], sheep: ['Baa!', 'baa'], grandpa: ['Hello!', 'pop'], dad: ['Hi!', 'pop'] };
    function voice(k, big) { const s = SOUND[k]; if (!s) return; sfx(s[1]); const a = A[k]; say(a, s[0], { dur: 1.6 });
      if (k === 'dog') { a.dog.bark && a.dog.bark(); a.dog.jump && a.dog.jump(.25, .45); }
      else if (k === 'frog') { const g = G(); g && g.fromTo(A.frog.sac.scale, { x: .1, y: .08, z: .12 }, { x: .16, y: .13, z: .18, duration: .25, yoyo: true, repeat: 3 }); }
      else if (k === 'grandpa' || k === 'dad') { a.kid.say(1); a.kid.act('wave'); }
      else if (a.rig) { const g = G(); g && g.timeline().to(a.rig.position, { y: .12, duration: .18, ease: 'power2.out' }).to(a.rig.position, { y: 0, duration: .22, ease: 'bounce.out' }); } }

    /* ---- measurement (hint = measure only; right = measure + the word over A) ---- */
    function measure() { if (cur < 0) return; resetTools(); toolOn = true; const it = ITEMS[cur], a = A[it.a], b = A[it.b], g = G(); if (!g) return;
      if (it.tool === 'height') { [a, b].forEach((x, k) => { const r = rulers[k], side = k ? 1 : -1, h = topOf(x) - PY; r.g.position.set(x.root.position.x + side * .92, PY, -.15); r.set(.001); r.g.visible = true;
          const o = { h: .001 }; g.to(o, { h, duration: 1.2, delay: k * .5, ease: 'power3.out', onUpdate: () => r.set(o.h), onStart: () => sfx('measure') }); }); }
      if (it.tool === 'girth') { [a, b].forEach((x, k) => { const ring = makeRing(x.girthR || .3); x.body.add(ring); rings.push(ring); ring.scale.setScalar(.001); g.to(ring.scale, { x: 1, y: 1, z: 1, duration: .7, delay: k * .6, ease: 'back.out(2)', onStart: () => sfx('measure') }); });
        g.to(A.cow.body.scale, { y: 1.12, z: 1.12, duration: .35, delay: 1.4, yoyo: true, repeat: 3, ease: 'sine.inOut' }); later(() => voice('cow'), 1500); }
      if (it.tool === 'legs' || it.tool === 'eyes') { const eyes = it.tool === 'eyes';
        [a, b].forEach((x, k) => { const m = mags[k]; m.visible = true; const p = x.root.position, side = k ? -1 : 1, hw = eyes && x.head ? x.head.getWorldPosition(V(0, 0, 0)) : null, y = hw ? Math.max(hw.y + .06, PY + .3) : PY + .18;
          m.position.set(hw ? hw.x : p.x + side * .05, y, (hw ? hw.z : p.z) + .75); m.rotation.set(0, side * .25, 0); m.scale.setScalar(.001); g.to(m.scale, { x: eyes ? .75 : .85, y: eyes ? .75 : .85, z: .8, duration: .6, delay: k * .5, ease: 'back.out(2)', onStart: () => sfx('measure') }); });
        if (eyes) { later(() => { A.frog.sockets.forEach(s => g.fromTo(s.scale, { x: 1, y: 1, z: 1 }, { x: 1.35, y: 1.35, z: 1.35, duration: .3, yoyo: true, repeat: 3, ease: 'sine.inOut' })); voice('frog'); }, 1200);
          later(() => A.lizard.flick(), 600); }
        else later(() => { A.ant.legs.forEach((l, i) => g.to(l.rotation, { y: `+=${i % 2 ? .25 : -.25}`, duration: .16, yoyo: true, repeat: 5 })); sfx('tiptoe'); }, 900); }
      if (it.tool === 'tail') { const m = A.monkey; m.straight = true; m.tail.forEach((s, i) => g.to(s.rotation, { z: i ? .0 : 0, x: 0, duration: .6, ease: 'power2.out' }));
        g.to(m.tail[0].parent.rotation, { z: 1.62, duration: .6 });
        later(() => { const t0 = tapes[0]; m.tail[0].add(t0.g); t0.g.position.set(.06, 0, .04); t0.g.rotation.set(0, 0, Math.PI / 2); t0.g.visible = true; t0.set(.001); const o = { L: .001 }; g.to(o, { L: 1.62, duration: 1.1, ease: 'power2.out', onUpdate: () => t0.set(o.L) }); sfx('measure'); }, 650);
        later(() => { const t1 = tapes[1]; A.sheep.tailTip.add(t1.g); t1.g.position.set(-.02, -.1, .08); t1.g.rotation.set(0, 0, Math.PI); t1.g.visible = true; t1.set(.001); const o = { L: .001 }; g.to(o, { L: .14, duration: .5, ease: 'power2.out', onUpdate: () => t1.set(o.L) }); sfx('measure');
          g.to(A.sheep.tailTip.scale, { x: 1.4, y: 1.4, z: 1.4, duration: .15, yoyo: true, repeat: 5 }); later(() => voice('sheep'), 400); }, 1500); }
      if (it.tool === 'temp') { [a, b].forEach((x, k) => { const t = thermos[k], side = k ? 1 : -1; t.g.position.set(x.root.position.x - side * .95, PY - .52, 1.05); t.g.rotation.y = -side * .25; t.g.scale.setScalar(.85); t.g.visible = true; t.set(.5);
          const o = { v: .5 }; g.to(o, { v: k ? .85 : .08, duration: 1.3, delay: .2 + k * .3, ease: 'power2.inOut', onUpdate: () => t.set(o.v) });
          const s = temps[k]; s.position.set(t.g.position.x, PY + .62, 1.05); later(() => pop(s), 1300 + k * 300); });
        A.winter.parts.storm = 4; later(() => { g.to(A.winter.parts.man.rotation, { z: .06, duration: .06, yoyo: true, repeat: 15 }); sfx('brr'); }, 700);
        A.spring.parts.flowers.forEach((f, i) => g.fromTo(f.scale, { x: .2, y: .2, z: .2 }, { x: 1.25, y: 1.25, z: 1.25, duration: .5, delay: .5 + i * .07, ease: 'back.out(3)' })); later(() => sfx('bloom'), 600); }
      if (it.tool === 'age') { [a, b].forEach((x, k) => { const pair = balloons[k], top = topOf(x); pair.forEach((bl, j) => { bl.visible = true; bl.position.set(x.root.position.x + (j ? .62 : -.62), PY + .2, -.45); bl.rotation.z = (j ? -.12 : .12);
          g.to(bl.position, { y: top - .3 + j * .06, duration: 1.4, delay: k * .5 + j * .12, ease: 'power2.out' }); }); later(() => sfx('balloon'), k * 500); }); } }
    function right() { const it = ITEMS[cur], a = A[it.a], g = G(); measure();
      later(() => { word = words[it.word] || (words[it.word] = sprite(it.word, { size: 96, bg: WORD_COLOR[it.word], ink: '#ffffff', edge: '#ffffff', k: .0037 })); if (!word.parent) sc.add(word);
        const P = V(a.root.position.x, topOf(a) + .1 + word.userData.sy / 2, a.root.position.z + .35), y0 = P.y, lim = world.__ndcTop ? world.__ndcTop() : .45;
        const edge = () => V(P.x, P.y + word.userData.sy / 2, P.z).project(world.cam).y;
        while (edge() > lim && P.y > PY + .5) P.y -= .05;
        if (y0 - P.y > .45) P.x += (P.x < 0 ? 1 : -1) * (.45 + word.userData.sx * .3);
        word.position.copy(P); pop(word, .55); sfx('ding');
        burst(word.position, '#fde68a', 22, { spread: .8 }); }, 1500);
      later(() => celebrate(it), 2000); }
    function celebrate(it) { const g = G(); if (!g) return;
      if (it.a === 'dog') { A.dog.dog.jump && A.dog.dog.jump(.45, .55); voice('horse'); }
      if (it.a === 'cow') voice('giraffe');
      if (it.a === 'ant') voice('mouse');
      if (it.a === 'lizard') voice('lizard');
      if (it.a === 'monkey') { voice('monkey'); g.timeline().to(A.monkey.rig.position, { y: .35, duration: .25, ease: 'power2.out' }).to(A.monkey.rig.rotation, { x: -Math.PI * 2, duration: .5 }, '<').to(A.monkey.rig.position, { y: 0, duration: .3, ease: 'bounce.out' }).set(A.monkey.rig.rotation, { x: 0 }); }
      if (it.a === 'giraffe' && it.b === 'horse') { const gi = A.giraffe; gi.headLock = true; g.timeline().to(gi.neck.rotation, { x: -.5, duration: .8, ease: 'sine.inOut' }).to(gi.neck.rotation, { x: 0, duration: .8, delay: .6, ease: 'sine.inOut', onComplete: () => gi.headLock = false }); later(() => sfx('munch'), 900); voice('horse'); }
      if (it.a === 'winter') sfx('wind');
      if (it.a === 'grandpa') { const gp = A.grandpa.kid; gp.act('dance', { beats: 6 }); gp.expr('big'); later(() => { A.dad.kid.act('laugh'); }, 500); sfx('party'); } }

    function parade(final) { resetAll(); cur = -1; plateText('A', final ? 'WELL' : 'TALLER'); plateText('B', final ? 'DONE!' : 'SHORTER');
      place('giraffe', 'A'); place('dog', 'B', null, -.5);
      [['frog', V(-.45, .2, 1.9), -1.0], ['mouse', V(.8, .2, 2.35), Math.PI + .9], ['horse', V(3.4, .2, -1.6), Math.PI + .7], ['cow', V(-3.5, .2, -1.4), -.5], ['monkey', V(.2, .2, -1.6), -1.4], ['sheep', V(3.05, .2, 1.9), Math.PI + .6], ['lizard', V(.25, .2, 3.1), -.15]]
        .forEach(([k, p, ry]) => place(k, 'A', p, ry));
      if (final) { place('grandpa', 'A', V(-1.15, .2, 2.75), .3); place('dad', 'A', V(1.35, .2, 2.75), -.3); }
      Object.values(A).forEach((a, i) => { if (a.root.visible) popIn(a, .1 + i * .06); });
      later(() => { voice('dog'); }, 1200); later(() => voice('frog'), 1900); later(() => voice('sheep'), 2600);
      if (final) later(() => { A.grandpa.kid.act('dance', { beats: 8 }); A.dad.kid.act('cheer'); A.monkey.rig && G() && G().timeline().to(A.monkey.rig.position, { y: .35, duration: .25 }).to(A.monkey.rig.position, { y: 0, duration: .3, ease: 'bounce.out' }); }, 1500); }

    /* cameras: every pair sits left of the answer column and below the sentence card (content moved by offsetting pos/tgt x) */
    const C = (d, yc, top, dx = .62) => { const tg = V(dx, yc, 0); return { pos: V(dx, yc + d * .2, d), tgt: tg, fov: 40, shift: 0 }; };
    const cams = {
      cover: { pos: V(-2.5, 2.7, 10.4), tgt: V(-2.5, 1.75, 0), fov: 42, shift: 0 }, rule: { pos: V(-2.3, 2.7, 10.4), tgt: V(-2.3, 1.75, 0), fov: 42, shift: 0 },
      final: { pos: V(0, 4.6, 11.6), tgt: V(0, 2.3, 0), fov: 42, shift: 0 },
      q0: C(6.8, 2.0), q1: C(9.6, 3.15), q2: C(5.6, 1.4, 0, .42), q3: C(5.6, 1.4, 0, .42), q4: C(6.8, 1.85), q5: C(9.6, 3.15), q6: C(6.6, 1.75, 0, .4), q7: C(6.9, 2.05)
    };
    return { scene: sc, fitAspect: 1.44, exposure: .82, bloom: { strength: .22, radius: .45, threshold: 1.25 }, grade: { vig: .22, tint: '#fffaf0', sat: 1.12 }, cams,
      mode(m) { mode = m; if (m === 'cover' || m === 'rule') parade(false); else if (m === 'final') parade(true); else if (/^q\d$/.test(m)) show(+m.slice(1)); },
      update(dt, t) { Object.values(A).forEach(a => { if (a.root.visible) a.update(dt, t); });
        clouds.forEach((c, i) => { c.position.x += dt * .15 * (i % 2 ? 1 : .7); if (c.position.x > 30) c.position.x = -30; });
        mags.forEach((m, i) => { if (m.visible) m.position.y += Math.sin(t * 2 + i) * .0015; });
        if (word && word.visible) word.position.y += Math.sin(t * 2.4) * .0012;
        balloons.flat().forEach((b, i) => { if (b.visible) b.rotation.z = (i % 2 ? -.1 : .1) + Math.sin(t * 1.5 + i) * .08; }); },
      react(id) { if (id === 'right') right(); if (id === 'measure') measure(); if (id === 'voice' && cur >= 0) { voice(ITEMS[cur].a); later(() => voice(ITEMS[cur].b), 600); } },
      solvedView() { if (cur >= 0) right(); }
    };
  }
};
