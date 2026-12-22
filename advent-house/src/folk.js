/* Everybody who lives in the gingerbread house, and the things they use. All procedural, no model files. */
import * as THREE from 'three';
import * as T from '../../new-year/src/toys.js';
const { V, G, C, M, Gold, Glow, Flat, Shiny, add, box, ball, egg, cyl, cap, ring, tube, extrude, lathe, star, peg, bake, keep, rng, paint, label, HEAD } = T;
const { PI, sin, cos } = Math;

const canes = {};
export const stripes = (n = 3, c = C.berry) => { const k = n.toFixed(1) + c; if (canes[k]) return canes[k]; const t = paint(128, 128, x => { x.fillStyle = '#fbf5ee'; x.fillRect(0, 0, 128, 128); x.fillStyle = c; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128 + 58, 0); x.lineTo(i * 128 + 186, 128); x.lineTo(i * 128 + 128, 128); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, n); return canes[k] = new THREE.MeshStandardMaterial({ map: t, roughness: .35, envMapIntensity: 1 }); };
export const words = (txt, size, color = C.ink, o = {}) => { const w = Math.max(1, txt.length * .62), m = new THREE.Mesh(new THREE.PlaneGeometry(size * w, size), new THREE.MeshBasicMaterial({ map: label(txt, { w: Math.round(160 * w), h: 160, size: 130, color }), transparent: true, depthWrite: false, toneMapped: false, ...o })); m.renderOrder = 7; return keep(m); };

/* a soft pointed hat with a bell */
function tip(hd, color, rim, end = Gold()) {
  const R = .235, hg = G(hd, 0, .2, 0); hg.rotation.x = -.2; const cg = new THREE.ConeGeometry(.245, .5, 26, 12), p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + .25) / .5; p.setX(i, p.getX(i) + t * t * .2); p.setY(i, p.getY(i) - t * t * .1); } cg.computeVertexNormals();
  add(hg, cg, M(color, { roughness: .85 }), 0, .32, 0); const b = ring(hg, .24, .045, M(rim, { roughness: 1 }), 0, .09, 0); b.rotation.x = PI / 2; ball(hg, .05, end, .2, .47, 0); return hg;
}
export function elf({ h = .62, coat = C.pine, hat = C.berry, girl = false, hair = C.hairG, skin = C.skin1 } = {}) {
  const p = peg({ h, coat, skin, hair, style: girl ? 'pony' : 'none', scarf: girl ? C.gold : null, buttons: C.gold }), hd = p.userData.head, k = p.userData.k;
  const hg = tip(hd, hat, girl ? C.cream : C.gold); if (girl) hg.scale.set(1.12, 1.06, 1.12); [-1, 1].forEach(s => { const e = add(hd, new THREE.ConeGeometry(.06, .19, 14), M(skin, { roughness: .5 }), s * .285, .215, -.01); e.rotation.z = -s * 1.2; e.scale.z = .5; });
  if (!girl) { const b = M(hair, { roughness: .8 }); [-1, 1].forEach(s => egg(hd, .05, .07, .05, b, s * .2, .27, .1)); }
  const c = G(k, 0, .5, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, q = add(c, new THREE.ConeGeometry(.058, .13, 8), M(i % 2 ? C.gold : C.cream), sin(a) * .16, -.035, cos(a) * .16); q.rotation.set(cos(a) * -.5 + PI, 0, sin(a) * .5); } bake(c); bake(hd); return p;
}

/* a big friendly reindeer, seen from the front; the head moves */
export function reindeer(s = 1) {
  const g = new THREE.Group(), B = M('#b38564', { roughness: .85 }), L = M('#dcbb9b', { roughness: .9 }), D = M('#7d5a45', { roughness: .8 }), E = M('#33282c', { roughness: .25 }); const body = G(g);
  egg(body, .34, .4, .28, B, 0, .3, -.1); egg(body, .2, .26, .1, L, 0, .3, .12); cyl(body, .15, .22, .42, B, 0, .68, 0, 22); const sc = ring(body, .19, .07, M(C.pine, { roughness: .95 }), 0, .66, .02); sc.rotation.x = PI / 2; const e = box(body, .13, .3, .06, M(C.pine, { roughness: .95 }), .12, .5, .22, .03); e.rotation.set(-.2, 0, .16); box(body, .135, .05, .065, M(C.cream), .145, .4, .245, .02).rotation.set(-.2, 0, .16); bake(body);
  const h = G(g, 0, .82, .05), hd = G(h); egg(hd, .25, .25, .25, B, 0, .16, 0); egg(hd, .19, .14, .17, L, 0, .06, .19); const m = ring(hd, .07, .012, M('#8a4a44'), 0, .035, .345, PI * .8); m.rotation.set(.3, 0, PI * 1.1);
  [-1, 1].forEach(q => { const r = egg(hd, .13, .062, .04, B, q * .31, .24, -.03); r.rotation.z = q * .28; const r2 = egg(hd, .09, .036, .03, M('#e4b3a2'), q * .31, .238, -.008); r2.rotation.z = q * .28; egg(hd, .05, .03, .014, M('#e08f82', { roughness: .9 }), q * .165, .1, .2).rotation.y = q * .7;
    tube(hd, [[q * .09, .36, -.02], [q * .16, .52, -.03], [q * .3, .62, -.03], [q * .33, .76, -.02]], .026, D, 26); tube(hd, [[q * .17, .53, -.03], [q * .14, .68, -.02]], .021, D, 10); tube(hd, [[q * .3, .62, -.03], [q * .43, .66, -.01]], .02, D, 10); ball(hd, .026, D, q * .33, .765, -.02); ball(hd, .021, D, q * .14, .685, -.02); ball(hd, .02, D, q * .435, .662, -.01); });
  bake(hd); const eyes = [-1, 1].map(q => { const y = G(h, q * .1, .2, .222); egg(y, .036, .046, .026, E, 0, 0, 0); ball(y, .012, M('#ffffff'), .012, .018, .024); return keep(y); }); const nose = keep(ball(h, .078, Glow('#d3483f', .35), 0, .105, .375)); g.userData = { head: h, eyes, nose }; g.scale.setScalar(s); return g;
}
export function puppy(s = 1, c1 = '#e3c39a', c2 = '#a87553') {
  const g = new THREE.Group(), A = M(c1, { roughness: .95 }), B = M(c2, { roughness: .95 }), E = M('#33282c', { roughness: .25 }), b = G(g); egg(b, .13, .16, .12, A, 0, .16, 0); egg(b, .08, .1, .04, M('#f7ecdc'), 0, .16, .1); [-1, 1].forEach(q => { egg(b, .045, .035, .07, A, q * .08, .03, .1); cyl(b, .035, .04, .14, A, q * .055, .08, .1, 14); }); const r = ring(b, .1, .02, M(C.berry), 0, .275, .015); r.rotation.x = PI / 2; ball(b, .028, Gold(), 0, .25, .115); bake(b);
  const h = G(g, 0, .3, .02), k = G(h); ball(k, .145, A, 0, .09, 0); egg(k, .08, .06, .07, M('#f7ecdc'), 0, .055, .12); egg(k, .026, .02, .018, E, 0, .085, .185); egg(k, .062, .07, .03, B, .065, .13, .11); [-1, 1].forEach(q => { ball(k, .021, E, q * .06, .125, .134); ball(k, .007, M('#ffffff'), q * .06 + .007, .134, .153); }); egg(k, .024, .032, .012, M('#df8a86'), 0, .012, .17); bake(k);
  const ears = [-1, 1].map(q => { const e = G(h, q * .115, .17, 0); egg(e, .04, .1, .06, B, q * .03, -.07, 0); return keep(e); }), tail = keep(G(g, 0, .12, -.1)); cap(tail, .025, .12, A, 0, .08, -.04).rotation.x = -.5; g.userData = { head: h, ears, tail }; g.scale.setScalar(s); return g;
}
export function mouse(s = 1) {
  const g = new THREE.Group(), A = M('#b9b3bd', { roughness: .95 }), P = M('#e6b0ac', { roughness: .9 }), E = M('#33282c', { roughness: .25 }); const b = G(g); egg(b, .11, .13, .1, A, 0, .12, 0); egg(b, .07, .085, .03, M('#e9e4ea'), 0, .11, .08); [-1, 1].forEach(q => { egg(b, .035, .02, .05, P, q * .06, .015, .07); const a = egg(b, .025, .05, .025, A, q * .1, .15, .05); a.rotation.z = q * .7; ball(b, .02, P, q * .125, .115, .065); }); bake(b);
  const h = G(g, 0, .24, .02), k = G(h); ball(k, .115, A, 0, .06, 0); egg(k, .05, .04, .06, A, 0, .03, .1); ball(k, .02, P, 0, .04, .16); [-1, 1].forEach(q => { const e = egg(k, .078, .085, .022, A, q * .115, .165, -.01); const i = egg(k, .054, .06, .012, P, q * .115, .165, .012); e.rotation.y = i.rotation.y = q * .15; ball(k, .02, E, q * .048, .085, .1); ball(k, .007, M('#ffffff'), q * .048 + .006, .093, .118); [-1, 0, 1].forEach(w => { const c = cyl(k, .0025, .0025, .09, M('#8f8895'), q * .075, .035 + w * .012, .125, 5); c.rotation.z = PI / 2 + q * w * .2; }); }); bake(k);
  const t = keep(G(g, 0, .04, -.09)); tube(t, [[0, 0, 0], [.08, .01, -.08], [.17, .05, -.06], [.22, .14, -.04]], .011, P, 18); g.userData = { head: h, tail: t }; g.scale.setScalar(s); return g;
}
/* arms and legs hang on hinges, so he can dance and run */
export function ginger(s = 1, bow = C.berry) {
  const g = new THREE.Group(), B = M('#b87a48', { roughness: .85 }), I = M('#fbf4ea', { roughness: .6 }), k = G(g, 0, .22, 0), b = G(k); egg(b, .105, .15, .05, B, 0, .12, 0); [C.berry, C.pineL, C.gold].forEach((c, i) => egg(b, .019, .019, .014, Shiny(c), 0, .19 - i * .065, .05)); bake(b);
  const h = G(k, 0, .24, 0), q = G(h); egg(q, .14, .135, .055, B, 0, .12, 0); [-1, 1].forEach(z => { ball(q, .021, I, z * .05, .145, .05); ball(q, .011, M('#33282c'), z * .05, .145, .068); egg(q, .018, .012, .008, M('#e0857a'), z * .085, .1, .047); }); const m = ring(q, .055, .009, I, 0, .115, .052, PI * .8); m.rotation.z = PI * 1.1; [-1, 1].forEach(z => { const e = egg(q, .045, .03, .015, M(bow), z * .042, .012, .062); e.rotation.z = z * .35; }); ball(q, .016, M(bow), 0, .012, .072); tube(q, [-.09, -.055, -.02, .02, .055, .09].map((x, i) => [x, .222 + (i % 2) * .018, .035]), .008, I, 20); bake(q);
  const limb = (x, y, len, rz) => { const a = keep(G(k, x, y, 0)), n = G(a); const c = cap(n, .046, len, B, 0, -len / 2 - .02, 0); c.scale.z = .75; tube(n, [[-.036, -len + .01, .028], [-.012, -len - .008, .036], [.012, -len + .01, .036], [.036, -len - .008, .028]], .007, I, 14); bake(n); a.rotation.z = rz; return a; };
  g.userData = { k, head: h, arms: [limb(-.08, .21, .13, -1.0), limb(.08, .21, .13, 1.0)], legs: [limb(-.055, .04, .15, -.18), limb(.055, .04, .15, .18)] }; g.scale.setScalar(s); return g;
}
export function snowman(s = 1, scarf = C.berry, hat = C.navy) {
  const g = new THREE.Group(), S = M('#f6f8fb', { roughness: .95 }), D = M('#3b3440'), b = G(g); ball(b, .29, S, 0, .25, 0); ball(b, .215, S, 0, .62, 0); [.7, .6, .5].forEach((y, i) => ball(b, .024, D, 0, y, .2 + (i === 1 ? .012 : -.005))); if (scarf) { const r = ring(b, .15, .05, M(scarf, { roughness: .95 }), 0, .79, 0); r.rotation.x = PI / 2; } bake(b);
  const h = G(g, 0, .8, 0), k = G(h); ball(k, .17, S, 0, .13, 0); const n = add(k, new THREE.ConeGeometry(.034, .2, 14), M('#dd8a4c'), 0, .125, .25); n.rotation.x = PI / 2; [-1, 1].forEach(q => { ball(k, .021, D, q * .06, .175, .152); egg(k, .03, .018, .01, M('#e6a79c'), q * .1, .1, .137); }); for (let i = 0; i < 5; i++) { const a = -.6 + i * .3; ball(k, .011, D, sin(a) * .085, .075 - cos(a) * .02 + Math.abs(a) * .03, .158 - Math.abs(a) * .02); } bake(k);
  let top = null; if (hat) { top = keep(G(h, 0, .27, 0)); cyl(top, .19, .19, .022, M(hat), 0, 0, 0, 30); cyl(top, .125, .135, .17, M(hat), 0, .09, 0, 30); cyl(top, .139, .139, .04, M(C.berry), 0, .035, 0, 30); top.rotation.set(-.08, 0, -.12); bake(top); }
  const arm = q => { const a = keep(G(g, q * .19, .66, .02)), W = M(C.woodD), n = G(a); cyl(n, .013, .018, .34, W, 0, -.17, 0, 8); const f = cyl(n, .009, .01, .1, W, q * .03, -.32, 0, 6); f.rotation.z = q * .7; const f2 = cyl(n, .009, .01, .08, W, -q * .025, -.31, 0, 6); f2.rotation.z = -q * .7; bake(n); a.rotation.z = q * 1.0; return a; };
  g.userData = { armL: arm(-1), armR: arm(1), head: h, hat: top }; g.scale.setScalar(s); return g;
}
export function penguin(s = 1) {
  const g = new THREE.Group(), D = M('#46506f', { roughness: .8 }), W = M('#f7f5f0', { roughness: .9 }), O = M('#dd9a4a'), b = G(g); egg(b, .15, .2, .14, D, 0, .22, 0); egg(b, .115, .16, .06, W, 0, .2, .095); [-1, 1].forEach(q => egg(b, .06, .022, .085, O, q * .07, .02, .06)); bake(b);
  const h = G(g, 0, .38, .01), k = G(h); ball(k, .125, D, 0, .08, 0); [-1, 1].forEach(q => { egg(k, .055, .065, .03, W, q * .045, .075, .1); ball(k, .018, M('#33282c'), q * .045, .1, .125); ball(k, .006, M('#fff'), q * .045 + .005, .107, .141); }); const n = add(k, new THREE.ConeGeometry(.03, .075, 12), O, 0, .06, .15); n.rotation.x = PI / 2; const r = ring(k, .1, .03, M(C.berry, { roughness: 1 }), 0, -.02, 0); r.rotation.x = PI / 2; bake(k);
  const wing = q => { const a = keep(G(g, q * .135, .33, 0)); egg(a, .03, .11, .06, D, q * .01, -.09, 0); a.rotation.z = q * .35; return a; }; g.userData = { head: h, armL: wing(-1), armR: wing(1) }; g.scale.setScalar(s); return g;
}
export const santa = (h = .9, o = {}) => peg({ h, coat: C.berry, trim: C.snow, santa: true, beard: true, style: 'none', ...o });
/* Ded Moroz: a long blue coat, a round fur hat, a staff; Snegurochka: a blue coat, a fair plait */
export function moroz(h = .6) {
  const p = peg({ h, coat: C.blue, trim: C.snow, beard: true, style: 'none' }), hd = p.userData.head, k = p.userData.k, S = M(C.snow, { roughness: 1 }); egg(hd, .24, .16, .24, M(C.blue, { roughness: .8 }), 0, .36, -.02); const b = ring(hd, .23, .062, S, 0, .3, 0); b.rotation.x = PI / 2 - .2; egg(hd, .16, .24, .1, S, 0, -.06, .13); bake(hd); const c = G(k); box(c, .07, .42, .03, S, 0, .3, .235, .015).rotation.x = -.16; const q = ring(c, .225, .02, Gold(), 0, .3, 0); q.rotation.x = PI / 2; bake(c);
  const f = G(k, .36, 0, .1); cyl(f, .017, .017, 1.0, stripes(7, C.blue), 0, .5, 0, 10); star(f, .085, 0, 1.05, 0, Glow('#dfeefb', .5)); bake(f); p.userData.armR.rotation.set(-.5, 0, .75); return p;
}
export function maiden(h = .5) {
  const p = peg({ h, coat: C.sky, trim: C.snow, style: 'long', hair: C.hairG, buttons: C.snow }), hd = p.userData.head, S = M(C.snow, { roughness: 1 }), H = M(C.hairG, { roughness: .8 }); egg(hd, .225, .13, .225, M(C.sky, { roughness: .8 }), 0, .37, -.02); const b = ring(hd, .225, .05, S, 0, .31, 0); b.rotation.x = PI / 2 - .2; for (let i = 0; i < 5; i++) ball(hd, .052 - i * .004, H, .2, .02 - i * .075, .12 + i * .012); ball(hd, .04, M(C.berry), .2, -.36, .17); bake(hd); return p;
}

/* a long paper that rolls out along a path; p = how much of it is out */
export class Ribbon {
  constructor(g, pts, w, map) {
    const n = 90, c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .2), pos = [], uv = [], ix = []; this.c = c; this.n = n;
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); pos.push(p.x - w / 2, p.y, p.z, p.x + w / 2, p.y, p.z); uv.push(0, 1 - i / n, 1, 1 - i / n); if (i < n) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals();
    this.m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map, roughness: .9, side: THREE.DoubleSide, envMapIntensity: .4 })); this.m.castShadow = this.m.receiveShadow = true; keep(this.m); g.add(this.m); this.r = keep(cyl(g, .035, .035, w * 1.02, M('#f3e6cf'), 0, 0, 0, 16)); this.r.rotation.z = PI / 2; this.p = 0;
  }
  set p(v) { this._p = v; const i = Math.round(v * this.n); this.m.geometry.setDrawRange(0, i * 6); const q = this.c.getPointAt(Math.min(1, i / this.n)); this.r.position.set(q.x, q.y + .012, q.z + .015); this.r.scale.set(1.35 - v * .8, 1, 1.35 - v * .8); } get p() { return this._p; }
}
export const letterMap = (hand = true) => paint(256, 1024, (x, w, h) => { x.fillStyle = '#fdf6e6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9b9a4'; x.lineWidth = 3; x.strokeRect(8, 8, w - 16, h - 16); const r = rng(8); x.lineCap = 'round'; x.strokeStyle = '#6b6284'; x.lineWidth = 6; for (let y = 60; y < h - 40; y += 44) { let X = 34; while (X < w - 60) { const l = 18 + r() * 42; x.beginPath(); x.moveTo(X, y); for (let k = 0; k <= 6; k++) x.lineTo(X + l * k / 6, y + (k % 2 ? -4 : 4)); x.stroke(); X += l + 16; } } x.fillStyle = C.berry; x.font = `800 60px ${HEAD}`; x.fillText('♥', w - 78, 70); });

/* the ground plan of a room behind a window: wallpaper, floor, skirting; or the open air */
const walls = {};
export function room(g, { wall = '#e9d3bd', line = '#e0c3aa', pat = 'stripe', floor = 'wood', hw = 1, h = 1.74, d = .95, skirt = C.cream } = {}) {
  const key = wall + line + pat, map = walls[key] || (walls[key] = paint(512, 512, (x, w) => { x.fillStyle = wall; x.fillRect(0, 0, w, w); x.fillStyle = x.strokeStyle = line; if (pat === 'stripe') for (let i = 0; i < 8; i++) x.fillRect(i * 64, 0, 30, w); if (pat === 'dot') for (let i = 0; i < 64; i++) { x.beginPath(); x.arc((i % 8) * 64 + (Math.floor(i / 8) % 2 ? 48 : 16), Math.floor(i / 8) * 64 + 32, 11, 0, 7); x.fill(); } if (pat === 'star') for (let i = 0; i < 36; i++) { const X = (i % 6) * 85 + (Math.floor(i / 6) % 2 ? 64 : 22), Y = Math.floor(i / 6) * 85 + 42; x.beginPath(); for (let k = 0; k <= 10; k++) { const a = -PI / 2 + k * PI / 5, q = k % 2 ? 7 : 16; x.lineTo(X + cos(a) * q, Y + sin(a) * q); } x.fill(); } if (pat === 'plank') { x.lineWidth = 5; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, w); x.stroke(); } } }));
  const W = new THREE.MeshStandardMaterial({ map, roughness: .95, envMapIntensity: .35 }), pl = (w, H, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), W); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m; }; pl(hw * 2, h, 0, h / 2, -d, 0); pl(d, h, -hw, h / 2, -d / 2, PI / 2); pl(d, h, hw, h / 2, -d / 2, -PI / 2);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, d), floor === 'wood' ? planks() : M(floor, { roughness: .95 })); f.rotation.x = -PI / 2; f.position.set(0, 0, -d / 2 + .01); f.receiveShadow = true; g.add(f); if (skirt) { const s = box(g, hw * 2, .09, .03, M(skirt), 0, .045, -d + .015, .006); s.castShadow = false; } const c = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, d), M('#f3e6d6', { roughness: 1 })); c.rotation.x = PI / 2; c.position.set(0, h, -d / 2); g.add(c); return g;
}
let pk; export const planks = () => pk || (pk = new THREE.MeshStandardMaterial({ map: paint(512, 256, (x, w, h) => { const r = rng(5); for (let i = 0; i < 6; i++) { const k = r(); x.fillStyle = `hsl(${25 + k * 4},${36 + k * 6}%,${58 + k * 7}%)`; x.fillRect(0, i * h / 6, w, h / 6); x.fillStyle = 'rgba(80,50,36,.45)'; x.fillRect(0, i * h / 6, w, 2); x.fillRect(r() * w, i * h / 6, 2, h / 6); } }), roughness: .75, envMapIntensity: .5 }));
/* the open air behind a window: a painted sky with hills, a snowy ground */
export function outside(g, { top = '#7f8fc0', low = '#f1cdb9', hill = '#e6e8f2', stars = 0, sun = null, hw = 1, h = 1.74, d = .95 } = {}) {
  const map = paint(768, 668, (x, w, H) => { const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, top); q.addColorStop(.72, low); x.fillStyle = q; x.fillRect(0, 0, w, H); const r = rng(6); if (stars) for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,246,224,${.35 + r() * .6})`; x.beginPath(); x.arc(r() * w, r() * H * .6, 1 + r() * 2, 0, 7); x.fill(); } if (sun) { x.fillStyle = sun; x.beginPath(); x.arc(w * .74, H * .24, 34, 0, 7); x.fill(); }
    const hl = (y, a, f, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * w, y + sin(i / 40 * f + a) * 18); x.lineTo(w, H); x.fill(); }; x.globalAlpha = .65; hl(H * .66, 1, 6, hill); x.globalAlpha = 1; x.fillStyle = '#7d9c92'; for (let i = 0; i < 9; i++) { const X = r() * w, Y = H * .74 + r() * 14, s = 24 + r() * 26; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(X, Y - s * 1.6 + k * s * .45); x.lineTo(X + s * (.32 + k * .14), Y - s * .75 + k * s * .45); x.lineTo(X - s * (.32 + k * .14), Y - s * .75 + k * s * .45); x.fill(); } } hl(H * .77, 3, 5, hill); });
  const W = new THREE.MeshBasicMaterial({ map, toneMapped: false }), S = new THREE.MeshBasicMaterial({ color: low, toneMapped: false }), pl = (m, w, x, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, h / 2, z); q.rotation.y = ry; g.add(q); }; pl(W, hw * 2, 0, -d, 0); pl(S, d, -hw, -d / 2, PI / 2); pl(S, d, hw, -d / 2, -PI / 2);
  const f = new THREE.PlaneGeometry(hw * 2, d + .02, 24, 12); f.rotateX(-PI / 2); const p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .012 * sin(p.getX(i) * 7) * cos(p.getZ(i) * 9)); f.computeVertexNormals(); const m = new THREE.Mesh(f, M('#f2f5fa', { roughness: 1 })); m.position.set(0, 0, -d / 2 + .01); m.receiveShadow = true; g.add(m); const c = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, d), new THREE.MeshBasicMaterial({ color: top, toneMapped: false })); c.rotation.x = PI / 2; c.position.set(0, h, -d / 2); g.add(c); return g;
}
/* small soft balls of snow or flour that fly apart */
export class Puff {
  constructor(g, n, color, seed = 1, r = .03) { const q = rng(seed * 5 + 2); this.im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), M(color, { roughness: 1 }), n); this.im.frustumCulled = false; this.im.visible = false; keep(this.im); g.add(this.im); this.d = [...Array(n)].map(() => { const a = q() * PI * 2, u = q() * .9 + .1; return [cos(a) * (.4 + q() * .6), u, sin(a) * .6 + .35, .5 + q() * .9]; }); this.o = V(); this.R = .4; this.m = new THREE.Matrix4(); this._p = 0; }
  at(x, y, z, R = .4) { this.o.set(x, y, z); this.R = R; return this; }
  set p(v) { this._p = v; this.im.visible = v > .001 && v < .999; if (!this.im.visible) return; const e = 1 - Math.pow(1 - v, 2.4); this.d.forEach((d, i) => { const s = d[3] * (1 - v * v); this.m.makeScale(s, s, s).setPosition(this.o.x + d[0] * e * this.R, this.o.y + (d[1] * e - v * v * 1.15) * this.R, this.o.z + d[2] * e * this.R); this.im.setMatrixAt(i, this.m); }); this.im.instanceMatrix.needsUpdate = true; } get p() { return this._p; }
}
