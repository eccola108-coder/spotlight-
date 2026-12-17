/* Spotlight, exercise 7 — comparatives (longer, smaller, older, fatter, colder, taller, shorter, thinner).
   "The Comparison Zoo": a sunny zoo arena with two podiums. Every sentence brings its pair (A on the left podium, B on the right)
   and, once answered, measures them in 3D: rulers, a tape measure, a magnifier, thermometers, birthday balloons. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createCharacter } from './rig.js';
import { createDog } from './dog.js';
import { LOW } from './quality.js';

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

/* ---------------- a generic cartoon quadruped, head towards +x ---------------- */
function quad(o) {
  const root = new THREE.Group(), rig = group(root), F = o.mat, hoof = o.hoof || gloss('#2b2118', { roughness: .4 });
  const bodyY = o.legLen + o.bodyR * .55, body = group(rig, [0, bodyY, 0]); body.rotation.z = o.bodyTilt || 0;
  const bs = group(body); bs.scale.set(1, o.bodySY || 1, o.bodySZ || 1);
  add(bs, cap(o.bodyR, o.bodyLen), o.bodyMat || F, [0, 0, 0], [0, 0, Math.PI / 2]);
  const legs = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const top = o.legLen + (o.legIn ?? .05) + (sx < 0 ? (o.rearUp || 0) : 0), l = group(rig, [sx * o.bodyLen * .42, top, sz * o.bodyR * (o.legSpread ?? .55) * (o.bodySZ || 1)]);
    add(l, cyl(o.legR, o.legR * .78, top - o.hoofH * .5, 14), (o.sock && sx > 0 && sz > 0) ? o.sock : F, [0, -(top - o.hoofH * .5) / 2, 0]);
    add(l, cyl(o.legR * .82, o.legR * .98, o.hoofH, 14), hoof, [0, -top + o.hoofH / 2, 0]); legs.push(l);
  }
  const neck = group(body, [o.bodyLen / 2 + o.bodyR * (o.neckFwd ?? .3), o.bodyR * (o.neckUp ?? .35), 0]); neck.rotation.z = -o.neckTilt;
  add(neck, cap(o.neckR, o.neckLen), o.neckMat || o.bodyMat || F, [0, o.neckLen / 2, 0]);
  const head = group(neck, [0, o.neckLen + o.neckR * .4, 0]); head.rotation.z = o.neckTilt + (o.headTilt || 0);
  const tail = []; let tp = group(body, [-o.bodyLen / 2 - o.bodyR * .8, o.bodyR * .35, 0]); tp.rotation.z = o.tailAng ?? 2.6;
  for (let i = 0; i < (o.tailN || 5); i++) { const seg = group(tp, i ? [0, o.tailSeg, 0] : [0, 0, 0]); add(seg, cyl(o.tailR * (1 - i * .12), o.tailR * (1 - (i + 1) * .12), o.tailSeg * 1.1, 8), o.tailMat || F, [0, o.tailSeg / 2, 0]); tail.push(seg); tp = seg; }
  return { root, rig, body, legs, neck, head, tail, bodyY };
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

function makeHorse() {
  const F = fur('#b5652b'), dark = fur('#3b2416', .3), light = std('#fdf3e3', { roughness: .7 });
  const a = quad({ mat: F, legLen: .86, legR: .075, hoofH: .09, bodyR: .29, bodyLen: .78, neckR: .14, neckLen: .55, neckTilt: .58, neckFwd: .2, neckUp: .25, sock: light, tailR: .07, tailSeg: .13, tailN: 5, tailMat: dark, tailAng: 2.75 });
  const h = a.head; ball(h, F, [0, 0, 0], [.17, .15, .13]); add(h, cap(.095, .2), F, [.17, -.06, 0], [0, 0, Math.PI / 2 - .25]);
  ball(h, std('#e8b48a', { roughness: .6 }), [.3, -.1, 0], [.1, .085, .1]); for (const s of [-1, 1]) ball(h, std('#2b1a12'), [.37, -.08, s * .045], [.018, .025, .016]);
  box(h, .2, .05, .02, light, [.12, .03, 0], [0, 0, -.25], .01);   // white blaze
  a.eyes = [-1, 1].map(s => eye(h, [.05, .05, s * .11], .05, V(.45, .15, s), { iris: '#4a2c1d' }));
  for (const s of [-1, 1]) add(h, new THREE.ConeGeometry(.04, .13, 10), F, [-.06, .17, s * .06], [s * .25, 0, .15]);
  for (let i = 0; i < 7; i++) ball(a.neck, dark, [-.12, .08 + i * .08, 0], [.05, .07, .035]);
  ball(h, dark, [-.02, .15, 0], [.06, .05, .05]);
  a.root.userData.top = 1.82; return animalApi(a, {});
}
function makeGiraffe() {
  const T = coat('#f2c46d', '#a0522d', 'giraffe', [2, 2]), F = phy('#ffffff', { map: T, roughness: .7, sheen: .4, sheenColor: new THREE.Color('#ffe6a8') }), plain = fur('#f2c46d'), dark = fur('#6b3a1f', .2);
  const TN = coat('#f2c46d', '#a0522d', 'giraffe', [1, 3]), NM = phy('#ffffff', { map: TN, roughness: .7 });
  const a = quad({ mat: plain, bodyMat: F, neckMat: NM, legLen: 1.36, legR: .055, hoofH: .07, bodyR: .26, bodyLen: .62, bodyTilt: .14, neckR: .09, neckLen: 1.45, neckTilt: .3, neckFwd: .05, neckUp: .25, legSpread: .5, rearUp: -.08, tailR: .028, tailSeg: .14, tailN: 4, tailAng: 2.85 });
  const h = a.head; ball(h, plain, [0, 0, 0], [.14, .11, .1]); add(h, cap(.07, .16), plain, [.13, -.04, 0], [0, 0, Math.PI / 2 - .3]); ball(h, std('#e9c58e'), [.23, -.08, 0], [.065, .055, .065]);
  a.eyes = [-1, 1].map(s => eye(h, [.04, .045, s * .085], .042, V(.4, .2, s), { iris: '#3b2416' }));
  for (const s of [-1, 1]) { add(h, cyl(.016, .02, .13, 8), plain, [-.05, .14, s * .04], [s * .2, 0, -.15]); ball(h, dark, [-.06, .21, s * .05], .028); add(h, new THREE.ConeGeometry(.035, .12, 8), plain, [-.07, .07, s * .11], [s * 1.2, 0, 0]); }
  for (let i = 0; i < 12; i++) ball(a.neck, dark, [-.08, .1 + i * .11, 0], [.03, .06, .02]);
  ball(a.tail[a.tail.length - 1], dark, [0, .16, 0], [.05, .09, .05]);
  a.root.userData.top = 3.25; return animalApi(a, { tailSway: .2 });
}
function makeCow() {
  const T = coat('#ffffff', '#1f1f24', 'cow', [1.5, 1]), F = phy('#ffffff', { map: T, roughness: .72, sheen: .4, sheenColor: new THREE.Color('#ffffff') }), white = fur('#f8fafc'), pink = std('#f9a8c4', { roughness: .5 });
  const a = quad({ mat: white, bodyMat: F, legLen: .56, legR: .1, hoofH: .1, bodyR: .5, bodyLen: .78, bodySZ: 1.18, bodySY: 1.02, neckR: .22, neckLen: .16, neckTilt: 1.15, neckFwd: .05, neckUp: .25, legSpread: .5, tailR: .03, tailSeg: .15, tailN: 5, tailAng: 2.9 });
  const h = a.head; ball(h, white, [0, 0, 0], [.26, .22, .22]); ball(h, std('#1f1f24', { roughness: .7 }), [-.02, .1, .1], [.13, .1, .1]);
  ball(h, pink, [.2, -.08, 0], [.15, .12, .17]); for (const s of [-1, 1]) ball(h, std('#7f1d4d'), [.33, -.06, s * .06], [.02, .03, .022]);
  a.eyes = [-1, 1].map(s => eye(h, [.13, .08, s * .13], .06, V(.55, .2, s), { iris: '#3b2416' }));
  for (const s of [-1, 1]) { add(h, new THREE.ConeGeometry(.04, .17, 10), std('#fef3c7', { roughness: .4 }), [-.04, .22, s * .14], [s * .6, 0, .2]); ball(h, white, [-.08, .1, s * .26], [.05, .1, .14]); ball(h, pink, [-.07, .1, s * .27], [.03, .07, .1]); }
  const bell = group(a.neck, [.05, .02, 0]); add(bell, new THREE.TorusGeometry(.24, .025, 8, 28), std('#dc2626'), [0, .05, 0], [Math.PI / 2, 0, 0]);
  add(bell, new THREE.CylinderGeometry(.045, .09, .13, 18), phy('#facc15', { metalness: .9, roughness: .25 }), [.22, -.12, 0]);
  ball(a.body, pink, [-.05, -.42, 0], [.18, .13, .2]); for (let i = 0; i < 4; i++) add(a.body, cyl(.02, .018, .08, 8), pink, [-.1 + (i % 2) * .1, -.55, (i < 2 ? -1 : 1) * .07]);
  ball(a.tail[a.tail.length - 1], std('#1f1f24'), [0, .17, 0], [.05, .09, .05]);
  a.girthR = .5 * 1.2; a.root.userData.top = 1.6; return animalApi(a, { tailSway: .3 });
}
function makeSheep() {
  const root = new THREE.Group(), rig = group(root), wool = phy('#fbfaf7', { roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), dark = std('#2b2b30', { roughness: .6 });
  const body = group(rig, [0, .82, 0]);
  for (let i = 0; i < 34; i++) { const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), rx = .5, ry = .36, rz = .38, s = Math.sqrt(1 - u * u);
    ball(body, wool, [u * rx * .85, Math.sin(th) * s * ry * .8, Math.cos(th) * s * rz * .85], rnd(.15, .21)); }
  ball(body, wool, [0, 0, 0], [.5, .38, .38]);
  const legs = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = group(rig, [sx * .28, .55, sz * .17]); add(l, cyl(.05, .045, .52, 10), dark, [0, -.26, 0]); add(l, cyl(.055, .06, .07, 10), std('#111'), [0, -.52, 0]); legs.push(l); }
  const neck = group(body, [.45, .12, 0]), head = group(neck, [.12, .08, 0]);
  ball(head, dark, [0, 0, 0], [.17, .15, .13]); add(head, cap(.09, .12), dark, [.12, -.06, 0], [0, 0, Math.PI / 2 - .4]);
  for (let i = 0; i < 6; i++) ball(head, wool, [-.04 + (i % 3) * .05, .13, (i < 3 ? -1 : 1) * .035], .065);
  const eyes = [-1, 1].map(s => eye(head, [.07, .04, s * .09], .045, V(.5, .1, s)));
  for (const s of [-1, 1]) ball(head, dark, [-.04, .02, s * .17], [.05, .025, .1]);
  for (const s of [-1, 1]) ball(head, std('#f9a8d4'), [.2, -.1, s * .03], .012);
  const tail = [group(body, [-.52, .08, 0])]; ball(tail[0], wool, [-.04, 0, 0], [.07, .06, .06]);
  const a = { root, rig, body, legs, neck, head, tail, eyes }; root.userData.top = 1.32; a.tailTip = tail[0];
  return animalApi(a, { tailSway: .5 });
}
function makeMonkey() {
  const root = new THREE.Group(), rig = group(root), F = fur('#8b5a2b'), face = std('#f3d2a8', { roughness: .7 });
  const hips = group(rig, [0, .42, 0]); ball(hips, F, [0, .08, 0], [.24, .27, .21]); ball(hips, face, [.13, .06, 0], [.1, .18, .15]);
  const head = group(hips, [.02, .52, 0]); ball(head, F, [0, 0, 0], .22); ball(head, face, [.12, -.03, 0], [.12, .15, .16]); ball(head, face, [.19, -.09, 0], [.09, .07, .11]);
  for (const s of [-1, 1]) { ball(head, F, [-.02, .03, s * .22], [.09, .1, .05]); ball(head, face, [0, .03, s * .235], [.06, .07, .03]); ball(head, std('#2b1a12'), [.28, -.07, s * .025], .012); }
  const eyes = [-1, 1].map(s => eye(head, [.16, .05, s * .065], .045, V(1, .1, s * .5)));
  add(head, new THREE.TorusGeometry(.05, .01, 6, 16, Math.PI), std('#7f1d1d'), [.26, -.13, 0], [0, Math.PI / 2, Math.PI]);
  const arms = [-1, 1].map(s => { const ar = group(hips, [.02, .32, s * .2]); add(ar, cap(.045, .34), F, [0, -.2, 0]); ball(ar, face, [0, -.4, 0], .055); ar.rotation.x = s * .25; return ar; });
  for (const s of [-1, 1]) { const l = group(hips, [.08, -.08, s * .12]); add(l, cap(.055, .16), F, [.05, -.12, 0], [0, 0, .6]); ball(l, face, [.17, -.24, 0], [.09, .04, .06]); }
  // the long tail: 16 segments, curled into a spiral when relaxed
  const tail = []; let tp = group(hips, [-.2, -.08, 0]); tp.rotation.z = 1.9;
  for (let i = 0; i < 16; i++) { const seg = group(tp, i ? [0, .1, 0] : [0, 0, 0]); add(seg, cyl(.03 - i * .0012, .03 - (i + 1) * .0012, .11, 8), F, [0, .05, 0]); tail.push(seg); tp = seg; }
  const curl = () => tail.forEach((s, i) => { s.rotation.set(0, 0, i < 5 ? -.12 : -.42); });
  curl();
  root.scale.setScalar(1.3); const a = { root, rig, body: hips, head, tail, eyes, arms, curl, tailLock: true }; root.userData.top = 1.6;
  a.extra = (dt, T) => { if (!a.straight) tail.forEach((s, i) => { s.rotation.z = (i < 5 ? -.12 : -.42) + Math.sin(T * 2 + i * .35) * .05; }); arms.forEach((ar, i) => ar.rotation.z = Math.sin(T * 1.6 + i * 3) * .08); };
  return animalApi(a, {});
}
function makeMouse() {
  const root = new THREE.Group(), rig = group(root), F = fur('#a8aab4'), belly = std('#eef0f4', { roughness: .8 }), pink = std('#f9a8c4', { roughness: .5 });
  const body = group(rig, [0, .26, 0]); ball(body, F, [0, 0, 0], [.26, .2, .2]); ball(body, belly, [.08, -.05, 0], [.17, .13, .15]);
  const head = group(body, [.24, .1, 0]); ball(head, F, [0, 0, 0], [.15, .13, .13]); add(head, new THREE.ConeGeometry(.09, .17, 18), F, [.13, -.02, 0], [0, 0, -Math.PI / 2]); ball(head, pink, [.22, -.02, 0], .03);
  for (const s of [-1, 1]) { const e = group(head, [-.04, .13, s * .1]); ball(e, F, [0, 0, 0], [.04, .11, .11]); ball(e, pink, [.01, 0, 0], [.03, .08, .08]); e.rotation.x = s * -.4;
    for (let k = 0; k < 3; k++) add(head, cyl(.002, .002, .16, 4), std('#475569'), [.19, -.03 + k * .015, s * .07], [Math.PI / 2 + s * (k - 1) * .15, 0, 0]); }
  const eyes = [-1, 1].map(s => eye(head, [.08, .05, s * .075], .035, V(.6, .15, s)));
  const legs = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = group(rig, [sx * .13, .15, sz * .11]); add(l, cyl(.04, .035, .14, 10), F, [0, -.07, 0]); ball(l, pink, [.03, -.14, 0], [.05, .022, .035]); legs.push(l); }
  const tail = []; let tp = group(body, [-.25, -.02, 0]); tp.rotation.z = 2.2;
  for (let i = 0; i < 9; i++) { const seg = group(tp, i ? [0, .07, 0] : [0, 0, 0]); add(seg, cyl(.012 - i * .0008, .012 - (i + 1) * .0008, .075, 6), pink, [0, .035, 0]); seg.rotation.z = -.18; tail.push(seg); tp = seg; }
  root.scale.setScalar(1.5); const a = { root, rig, body, head, legs, tail, eyes }; root.userData.top = .64; return animalApi(a, { tailSway: .25 });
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
function makeLizard() {
  const root = new THREE.Group(), rig = group(root), F = phy('#22c55e', { roughness: .45, clearcoat: .4 }), back = phy('#15803d', { roughness: .5 }), belly = std('#bbf7d0');
  const body = group(rig, [0, .14, 0]); ball(body, F, [0, 0, 0], [.32, .1, .13]); ball(body, belly, [0, -.04, 0], [.28, .07, .11]);
  for (let i = 0; i < 7; i++) ball(body, back, [-.25 + i * .08, .085, 0], [.03, .02, .03]);
  const head = group(body, [.34, .03, 0]); ball(head, F, [0, 0, 0], [.15, .08, .1]); ball(head, F, [.09, -.01, 0], [.1, .055, .075]);
  // small bead eyes on the sides of the head
  const eyes = [-1, 1].map(s => eye(head, [.03, .04, s * .085], .024, V(.3, .3, s)));
  const tongue = add(head, cyl(.006, .006, .12, 6), std('#f43f5e'), [.24, -.02, 0], [0, 0, Math.PI / 2]); tongue.visible = false;
  const legs = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const hip = V(sx * .17, .13, sz * .09), elb = V(sx * .2, .2, sz * .24), foot = V(sx * .25, .012, sz * .3);
    const l = group(rig, [hip.x, hip.y, hip.z]); limb(l, V(0, 0, 0), elb.clone().sub(hip), .026, .03, F); ball(l, F, elb.clone().sub(hip), .027); limb(l, elb.clone().sub(hip), foot.clone().sub(hip), .02, .025, F);
    for (let k = -1; k <= 1; k++) ball(l, F, foot.clone().sub(hip).add(V(sx * .03 + k * .02, 0, sz * .02 + k * .012)), [.025, .01, .012]); legs.push(l); }
  const tail = []; let tp = group(body, [-.3, 0, 0]); tp.rotation.z = Math.PI / 2 + .08;
  for (let i = 0; i < 10; i++) { const seg = group(tp, i ? [0, .085, 0] : [0, 0, 0]); add(seg, cyl(.07 - i * .006, .07 - (i + 1) * .006, .09, 10), F, [0, .042, 0], [0, 0, 0], [1, 1, .7]); seg.rotation.x = .1; tail.push(seg); tp = seg; }
  root.scale.setScalar(1.55); const a = { root, rig, body, head, legs, tail, eyes, tongue }; root.userData.top = .45; return animalApi(a, { tailSway: .12 });
}
function makeFrog() {
  const root = new THREE.Group(), rig = group(root), F = phy('#4ade80', { roughness: .35, clearcoat: .7 }), dark = phy('#16a34a', { roughness: .4 }), belly = std('#fef9c3', { roughness: .6 });
  const body = group(rig, [0, .22, 0]); ball(body, F, [0, 0, 0], [.3, .22, .28]); ball(body, belly, [.12, -.04, 0], [.2, .17, .22]);
  for (let i = 0; i < 6; i++) ball(body, dark, [rnd(-.2, .05), .16, rnd(-.15, .15)], rnd(.03, .05));
  const head = group(body, [.15, .14, 0]); ball(head, F, [0, 0, 0], [.2, .13, .25]);
  // big bulging eyes on top of the head
  const sockets = [-1, 1].map(s => { const g = group(head, [.02, .12, s * .13]); ball(g, F, [0, 0, 0], .12); return g; });
  const eyes = sockets.map((g, i) => eye(g, [.03, .02, 0], .1, V(.8, .3, i ? .45 : -.45), { iris: '#a16207' }));
  add(head, new THREE.TorusGeometry(.14, .012, 8, 30, Math.PI), std('#14532d'), [.13, -.04, 0], [0, Math.PI / 2, Math.PI], [1, .55, 1]);
  for (const s of [-1, 1]) ball(head, std('#fda4af', { roughness: .6 }), [.12, -.02, s * .18], [.03, .025, .04]);
  const sac = ball(body, std('#fef9c3', { roughness: .4 }), [.25, -.02, 0], [.1, .08, .12]);
  const legs = []; for (const s of [-1, 1]) { const fl = group(body, [.17, -.05, s * .16]); add(fl, cyl(.03, .025, .2, 8), F, [0, -.09, 0]); ball(fl, F, [.03, -.19, 0], [.06, .015, .05]); fl.rotation.x = s * .25; legs.push(fl);
    const bl = group(body, [-.16, -.08, s * .2]); ball(bl, F, [0, 0, 0], [.16, .09, .08]); ball(bl, F, [.12, -.12, s * .03], [.12, .03, .07]); legs.push(bl); }
  root.scale.setScalar(1.5); const a = { root, rig, body, head, legs, eyes, sockets, sac }; root.userData.top = .78; return animalApi(a, {});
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
      if (it.tool === 'girth') { [[a, .62], [b, .3]].forEach(([x, rad], k) => { const ring = makeRing(rad); x.body.add(ring); rings.push(ring); ring.scale.setScalar(.001); g.to(ring.scale, { x: 1, y: 1, z: 1, duration: .7, delay: k * .6, ease: 'back.out(2)', onStart: () => sfx('measure') }); });
        g.to(A.cow.body.scale, { y: 1.12, z: 1.12, duration: .35, delay: 1.4, yoyo: true, repeat: 3, ease: 'sine.inOut' }); later(() => voice('cow'), 1500); }
      if (it.tool === 'legs' || it.tool === 'eyes') { const eyes = it.tool === 'eyes';
        [a, b].forEach((x, k) => { const m = mags[k]; m.visible = true; const p = x.root.position, y = eyes ? topOf(x) - .14 : PY + .18; const side = k ? -1 : 1;
          m.position.set(p.x + side * .05, y, p.z + .75); m.rotation.set(0, side * .25, 0); m.scale.setScalar(.001); g.to(m.scale, { x: eyes ? .75 : .85, y: eyes ? .75 : .85, z: .8, duration: .6, delay: k * .5, ease: 'back.out(2)', onStart: () => sfx('measure') }); });
        if (eyes) { later(() => { A.frog.sockets.forEach(s => g.fromTo(s.scale, { x: 1, y: 1, z: 1 }, { x: 1.35, y: 1.35, z: 1.35, duration: .3, yoyo: true, repeat: 3, ease: 'sine.inOut' })); voice('frog'); }, 1200);
          later(() => { A.lizard.tongue.visible = true; later(() => A.lizard.tongue.visible = false, 300); }, 600); }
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
      [['frog', V(-.25, .2, 2.0), -1.1], ['mouse', V(.55, .2, 2.3), Math.PI + .9], ['horse', V(3.4, .2, -1.6), Math.PI + .7], ['cow', V(-3.5, .2, -1.4), -.5], ['monkey', V(.2, .2, -1.6), -1.4], ['sheep', V(3.05, .2, 1.9), Math.PI + .6], ['lizard', V(-2.0, .2, 2.4), -.4]]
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
