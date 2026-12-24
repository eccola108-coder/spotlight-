/* Winter box for “A snowy Saturday”: knitted things, Snowy the snowman, a horse and a sleigh, fire, ice and frost.
   Everything is made in code; the simple shapes come from the toy box of the first New Year deck. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from '../../new-year/src/toys.js';
const { V, G, C, M, Gold, Glow, Flat, add, box, ball, egg, cyl, cap, ring, tube, extrude, lathe, bake, keep, rng, paint } = T;
const { PI, sin, cos, min, max, abs, floor } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
export const K = { red: '#b04a45', redD: '#8e3a39', blue: '#4f74a3', blueD: '#3a5a86', cream: '#f4ecdf', snow: '#f5f8fb', frost: '#dfeaf3', fur: '#d2935a', coal: '#38313f', twig: '#7d5a42', choc: '#6b4636', oak: '#c39a72' };

/* ---------- knitting: every stitch is a little V, light on top and dark in the gap ---------- */
const sheets = new Map();
function sheet(key, cols, rows, at) {
  if (sheets.has(key)) return sheets.get(key); const cw = 16, ch = 14, w = cols * cw, h = rows * ch, c = new THREE.Color(), hsl = {};
  const draw = bump => paint(w, h, x => {
    x.fillStyle = bump ? '#161616' : '#000'; x.fillRect(0, 0, w, h);
    for (let r = -1; r <= rows; r++) for (let q = 0; q < cols; q++) {
      const X = q * cw + cw / 2, Y = r * ch + ch / 2; let a, b, d;
      if (bump) { a = '#f2f2f2'; b = '#8f8f8f'; d = '#161616'; } else { c.set(at(q, (r + rows) % rows)); c.getHSL(hsl, THREE.SRGBColorSpace); const f = k => `hsl(${hsl.h * 360},${hsl.s * (k < 1 && hsl.l > .7 ? .4 : 1) * 100}%,${clamp(hsl.l * k) * 100}%)`; a = f(1.06); b = f(.9); d = f(.68); x.fillStyle = d; x.fillRect(q * cw, r * ch, cw, ch); }
      [-1, 1].forEach(s => { const g = x.createLinearGradient(X + s * 1, Y, X + s * 8, Y - 2); g.addColorStop(0, b); g.addColorStop(.5, a); g.addColorStop(1, b); x.fillStyle = g; x.save(); x.translate(X + s * 3.9, Y); x.rotate(s * .46); x.beginPath(); x.ellipse(0, 0, 3.7, 9.2, 0, 0, 7); x.fill(); x.restore(); });
    } });
  const map = draw(false), bump = draw(true); bump.colorSpace = THREE.NoColorSpace; [map, bump].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; }); const o = { map, bump, cols, rows }; sheets.set(key, o); return o;
}
const knits = new Map();
/* key = what pattern, u × v = how many times it repeats on the thing */
export function knit(key, cols, rows, at, u = 1, v = 1, o = {}) {
  const k = [key, u, v, JSON.stringify(o)].join('|'); if (knits.has(k)) return knits.get(k); const s = sheet(key, cols, rows, at), map = s.map.clone(), bumpMap = s.bump.clone(); [map, bumpMap].forEach(t => { t.repeat.set(u, v); if (o.off) t.offset.set(...o.off); if (o.turn) { t.rotation = o.turn; } });
  const m = new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: o.bump || 1.6, roughness: .96, envMapIntensity: .55, side: o.two ? THREE.DoubleSide : THREE.FrontSide }); knits.set(k, m); return m;
}
export const plain = (color, u, v, o) => knit('p' + color, 8, 8, () => color, u, v, o);
export const striped = (a, b, n, u, v, o) => knit('s' + a + b + n, 8, n * 2, (q, r) => r < n ? a : b, u, v, o);
const FLAKE = ['......o......', '..o...o...o..', '...o.ooo.o...', '....oo.oo....', '..o.o.o.o.o..', '.oo..ooo..oo.', 'o.o.oo.oo.o.o', '.oo..ooo..oo.', '..o.o.o.o.o..', '....oo.oo....', '...o.ooo.o...', '..o...o...o..', '......o......'];
export const flakes = (bg, fg, u, v, o) => knit('f' + bg + fg, 17, 17, (q, r) => (FLAKE[r - 2] || '')[q - 2] === 'o' ? fg : bg, u, v, o);
/* one single snowflake in the middle of a large plain piece (for a mitten) */
const oneFlake = (bg, fg, w, x, y, o) => knit('o' + bg + fg, 31, 31, (q, r) => (FLAKE[r - 9] || '')[q - 9] === 'o' ? fg : bg, 1 / w, 1 / w, { off: [.5 - x / w, .5 - y / w], ...o });
/* the jumper of the globe: ribs, dots, snowflakes, dots, ribs */
export const jumper = u => knit('jumper', 17, 34, (q, r) => { const { blue, cream, red } = K; if (r < 4) return cream; if (r === 5 || r === 28) return red; if (r === 7 || r === 26) return q % 2 ? cream : blue; if (r === 8 || r === 25) return blue; if (r >= 10 && r <= 22) return FLAKE[r - 10][q - 2] === 'o' ? cream : blue; if (r > 29) return cream; return blue; }, u, 1, { bump: 2.2 });
export const rib = (color, n) => knit('r' + color, 4, 4, q => q % 4 < 2 ? color : '#' + new THREE.Color(color).multiplyScalar(.72).getHexString(), n, 1, { bump: 2.4 });
/* wool on a ball or a cushion without any pattern */
export const wool = (c, o = {}) => plain(c, 5, 5, o);

let grain; const Grain = () => grain || (grain = (() => { const r = rng(77), t = paint(256, 256, x => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = r() * 255 | 0; x.fillStyle = `rgba(${v},${v},${v},.35)`; x.beginPath(); x.arc(r() * 256, r() * 256, .8 + r() * 3, 0, 7); x.fill(); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; })());
let snowM; export const Snow = () => snowM || (snowM = new THREE.MeshStandardMaterial({ color: K.snow, roughness: .93, envMapIntensity: .8, bumpMap: Grain(), bumpScale: 1.1 }));

/* ---------- a soft flat band (scarf) laid along any path: f(s) gives [place, direction of the width, half of the width] ---------- */
export class Band {
  constructor(p, n, mat, thick = .012) {
    this.n = n; this.th = thick; const E = this.E = 10, N = (n + 1) * (E + 1), uv = new Float32Array(N * 2), ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= E; j++) { uv.set([j / E * 2, i / n], (i * (E + 1) + j) * 2); if (i < n && j < E) { const a = i * (E + 1) + j, b = a + E + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); this.m = add(p, g, mat); this.m.material.side = THREE.DoubleSide; this.m.frustumCulled = false; keep(this.m);
  }
  lay(f) {
    const P = this.g.attributes.position, N = this.g.attributes.normal, n = this.n, E = this.E, L = []; for (let i = 0; i <= n; i++) L.push(f(i / n)); const t = V(), w = V(), u = V(), q = V();
    for (let i = 0; i <= n; i++) { const [p, W, h] = L[i]; t.copy(L[min(n, i + 1)][0]).sub(L[max(0, i - 1)][0]).normalize(); w.copy(W).addScaledVector(t, -W.dot(t)).normalize(); u.crossVectors(t, w); for (let j = 0; j <= E; j++) { const a = j / E * PI * 2, c = cos(a), s = sin(a), k = i * (E + 1) + j, e = Math.sign(c) * Math.pow(abs(c), .5); q.copy(p).addScaledVector(w, e * h).addScaledVector(u, s * this.th); P.setXYZ(k, q.x, q.y, q.z); q.set(0, 0, 0).addScaledVector(w, c * .35).addScaledVector(u, s).normalize(); N.setXYZ(k, q.x, q.y, q.z); } }
    P.needsUpdate = N.needsUpdate = true; return this;
  }
}
export function fringe(p, w, len, n, mat, x, y, z) { const g = G(p, x, y, z); for (let i = 0; i < n; i++) { const c = cap(g, .006, len, mat, (i / (n - 1) - .5) * w, -len / 2, (i % 2) * .004); c.rotation.z = ((i * 7) % 5 - 2) * .05; } return bake(g); }

/* ---------- Snowy ---------- */
let pomG; const pom = () => pomG || (pomG = (() => { const r = rng(5), L = [], q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = V(0, 1, 0); for (let i = 0; i < 190; i++) { const y = 1 - (i + .5) / 190 * 2, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = V(cos(a) * s, y, sin(a) * s), c = new THREE.ConeGeometry(.15, .62 + r() * .22, 5, 1, true); c.deleteAttribute('uv'); q.setFromUnitVectors(up, d); L.push(c.applyMatrix4(m.compose(d.multiplyScalar(.62), q, V(1, 1, 1)))); } const s = new THREE.IcosahedronGeometry(.62, 2); s.deleteAttribute('uv'); return mergeGeometries([mergeGeometries(L).toNonIndexed(), s]); })());
export const pompon = (p, r, color, x, y, z) => { const m = add(p, pom(), M(color, { roughness: 1 }), x, y, z); m.scale.setScalar(r); return m; };
export function woolHat(p, R, color = K.blue, cuff = K.blueD, pomC = '#6f92bd') {
  const h = G(p); lathe(h, [[R * 1.05, 0], [R * 1.06, R * .3], [R * .93, R * .66], [R * .6, R * .98], [R * .2, R * 1.13], [0, R * 1.15]], flakes(color, K.cream, 5, 1.35, { off: [0, .12], bump: 2 }), 0, 0, 0, 44);
  const q = lathe(h, [[R * 1.04, -R * .02], [R * 1.17, 0], [R * 1.2, R * .16], [R * 1.17, R * .32], [R * 1.03, R * .34]], rib(cuff, 26), 0, -R * .1, 0, 60); q.castShadow = true; pompon(h, R * .36, pomC, 0, R * 1.34, 0); return h;
}
/* a mitten in the shape one draws round one’s hand; the snowflake sits in the middle of it */
export function mitten(s = 1, side = 1, color = K.red, cuff = K.redD) {
  const g = new THREE.Group(), h = new THREE.Shape(); h.moveTo(-.085, -.02); h.bezierCurveTo(-.125, .06, -.125, .2, -.05, .25); h.bezierCurveTo(-.01, .275, .05, .272, .08, .235); h.bezierCurveTo(.11, .19, .108, .15, .105, .115); h.bezierCurveTo(.13, .125, .165, .165, .195, .15); h.bezierCurveTo(.225, .13, .215, .085, .19, .055); h.bezierCurveTo(.16, .015, .115, -.02, .085, -.02); h.lineTo(-.085, -.02);
  const m = extrude(g, h, .022, oneFlake(color, K.cream, .42, -.008, .125, { bump: 2 }), 0, 0, 0, .028); m.geometry.computeVertexNormals();
  const c = lathe(g, [[.088, -.1], [.104, -.098], [.11, -.05], [.104, 0], [.088, .004]], rib(cuff, 13), 0, -.015, 0, 36); c.scale.z = .56; g.scale.set(s * side, s, s); return bake(g);
}
const eyeM = () => M(K.coal, { roughness: .22, envMapIntensity: 1.2 });
/* o: hat, scarf ('stripes' | colour | null), mouth ('smile' | 'o'), mittens. Height about 1.05 */
export function snowy(o = {}) {
  const { s = 1, hat = true, scarf = 'stripes', mouth = 'smile', hands = false, hatC = K.blue, cuffC = K.blueD } = o, g = new THREE.Group(), k = G(g), b = G(k), S = Snow(), D = eyeM(); k.scale.setScalar(s);
  egg(b, .3, .275, .29, S, 0, .255, 0); [[.4, .262], [.29, .29], [.18, .278]].forEach(([y, z]) => egg(b, .024, .024, .014, D, 0, y, z)); bake(b);
  const h = keep(G(k, 0, .5, .01)), f = G(h); egg(f, .235, .218, .225, S, 0, .17, 0); const at = (x, y, r = 1) => V(x, y - .17, Math.sqrt(max(.0001, 1 - (x / .235) ** 2 - ((y - .17) / .218) ** 2)) * .225 * r).add(V(0, .17, 0));
  const ey = [-1, 1].map(q => { const p = at(q * .083, .205), e = keep(G(h, p.x, p.y, p.z - .004)); e.rotation.y = q * .34; e.rotation.x = -.1; const op = G(e); egg(op, .029, .036, .014, D, 0, 0, .004); ball(op, .0095, Flat('#ffffff'), .009, .014, .016); ball(op, .005, Flat('#ffffff'), -.009, -.012, .017); bake(op); const cl = ring(e, .03, .0062, D, 0, .012, .01, PI * .82); cl.rotation.z = PI * 1.09; cl.visible = false; return { op, cl }; });
  [-1, 1].forEach(q => { const p = at(q * .083, .272), w = tube(f, [[-.028, -.004, 0], [0, .008, .002], [.028, -.004, 0]], .0062, D, 10); w.position.copy(p); w.rotation.set(-.35, q * .36, -q * .12); const c = at(q * .142, .13, 1.0), e = egg(f, .038, .028, .008, M('#eeb0a6', { roughness: 1 }), c.x, c.y, c.z); e.rotation.y = q * .66; });
  const nose = lathe(f, [[0, 0], [.03, .002], [.034, .03], [.022, .1], [.008, .15], [0, .156]], M('#de8a4b', { roughness: .7 }), 0, .16, .21, 18); nose.rotation.x = PI / 2 + .12; bake(f);
  const mp = at(0, .085), sm = keep(ring(h, .058, .0068, D, mp.x, mp.y + .035, mp.z - .008, PI * .76)); sm.rotation.set(.16, 0, PI * 1.12); const ooh = keep(egg(h, .021, .027, .012, M('#7c3a3c'), mp.x, mp.y - .004, mp.z)); ooh.rotation.x = .2; const say = v => { sm.visible = v === 'smile'; ooh.visible = v === 'o'; }; say(mouth);
  let H = null; if (hat) { H = keep(woolHat(h, .205, hatC, cuffC, o.pomC)); H.position.set(.012, .275, -.022); H.rotation.set(-.2, 0, -.1); bake(H); }
  let sc = null; if (scarf) { const [sa, sb] = scarf === 'stripes' ? [K.cream, K.blue] : [scarf, scarf]; sc = neckScarf(k, scarf === 'stripes' ? striped(sa, sb, 5, .5, 9, { two: 1 }) : plain(sa, .7, 22, { two: 1 }), scarf === 'stripes' ? K.blue : sa); }
  const arm = q => { const a = keep(G(k, q * .235, .4, .04)), W = M(K.twig, { roughness: .9 }), n = G(a); tube(n, [[0, .03, 0], [q * .012, -.1, .012], [-q * .004, -.2, .008], [q * .006, -.27, .014]], .0145, W, 14); tube(n, [[q * .004, -.2, .01], [q * .05, -.265, .02], [q * .055, -.3, .02]], .009, W, 8); tube(n, [[0, -.235, .012], [-q * .035, -.29, .02], [-q * .034, -.315, .02]], .008, W, 8); tube(n, [[q * .006, -.26, .014], [q * .012, -.33, .018]], .0085, W, 6); bake(n); let m = null; if (hands) { m = mitten(.92, q, hands === true ? K.red : hands); m.position.set(q * .004, -.3, .012); m.rotation.z = PI; m.scale.x *= -1; m.scale.z = Math.abs(m.scale.z); a.add(m); } a.rotation.z = q * .62; a.userData = { s: q, twig: n, mit: m }; return a; };
  const u = g.userData = { armL: arm(-1), armR: arm(1), head: h, hat: H, scarf: sc, k, say, open: 1, eyes(v) { u.open = v; ey.forEach(({ op, cl }) => { op.visible = v > .14; op.scale.y = max(.12, v); cl.visible = v <= .14; }); },
    /* breathing, looking round and blinking; every Snowy has his own rhythm */
    live(t, p = 0, a = 1) { h.rotation.z = sin(t * .9 + p) * .035 * a; h.rotation.y = sin(t * .43 + p * 2) * .12 * a; const q = (t + p * 1.7) % 3.9; if (u.open >= .99 || u.blinking) { u.blinking = q < .16; const v = q < .16 ? abs(q - .08) / .08 : 1; ey.forEach(({ op, cl }) => { op.visible = v > .14; op.scale.y = max(.12, v); cl.visible = v <= .14; }); } } };
  return g;
}
/* the scarf round the neck and two ends in front; free = 1: it still flies round him in a wide spiral, 0 = tied */
const NECK = { y: .485, r: .205 };
export function neckScarf(p, mat, col, o = {}) {
  const { w = .052, tails = [.27, .33] } = o, g = G(p), B = new Band(g, 120, mat, .017), F = tails.map((_, i) => keep(fringe(g, .092, .035, 7, M(col, { roughness: 1 }), 0, 0, 0))), up = V(0, 1, 0), sd = V(1, 0, 0), a0 = .42, turn = PI * 2 * 1.16, A = .19, Z = .8;
  const tail = (x, d, i) => { const y = NECK.y - .012 - d, e = 1 - ((y - .255) / .275) ** 2 - (x / .3) ** 2; return V(x + (i ? .02 : -.03) * d / .3, y, .035 + (i ? .012 : 0) + max(.205, .29 * Math.sqrt(max(0, e))) + .006); };
  const tied = s => { if (s < A) { const k = 1 - s / A; return [tail(sin(a0) * .15, k * tails[0], 0), sd, w * .92]; } if (s > Z) { const k = (s - Z) / (1 - Z); return [tail(sin(a0 + turn) * .1 - .06, k * tails[1], 1), sd, w * .92]; } const q = (s - A) / (Z - A), a = a0 + q * turn, r = NECK.r + .012 + q * .024; return [V(sin(a) * r, NECK.y + sin(q * PI * 2) * .008 + (q > .86 ? -(q - .86) * .06 : 0), cos(a) * r * .96), up, w]; };
  const spiral = (s, t) => { const a = a0 + (s - A) / (Z - A) * turn * 1.05 + t, d = abs(s - .5) * 2, r = .27 + .3 * d; return V(sin(a) * r, NECK.y + .1 + .2 * (s - .4) + .05 * sin(s * 16 + t * 2), cos(a) * r * .9); };
  g.userData.free = (v, t = 0) => { B.lay(s => { const T0 = tied(s), d = 1 - abs(s - .5) * 2, e = smooth(0, 1, clamp(v * 1.7 - d * .7)); if (e > 0) { const q = spiral(s, t * .8 + v * 2.4); T0[0].lerp(q, e); T0[1] = T0[1].clone().lerp(up, e).normalize(); } return T0; }); [0, 1].forEach(i => { const [q] = tied(i); F[i].visible = v < .12; F[i].position.copy(q).add(V(0, .004, 0)); }); };
  g.userData.free(0); g.userData.band = B; return g;
}

/* ---------- a cottage whose snow comes later ---------- */
export function cottage(w, h, wall, roof, o = {}) {
  const { lit = 1, door = K.red, stone = false, deep = .86, chim = 1 } = o, g = new THREE.Group(), b = G(g), d = w * deep, W = new THREE.MeshStandardMaterial({ color: '#ffd999', emissive: '#ffbe6b', emissiveIntensity: lit, roughness: .5 }), rh = w * .52, cr = M(C.cream);
  box(b, w, h, d, M(wall, { roughness: .9 }), 0, h / 2, 0, .012); if (stone) { const r = rng(w * 1000 | 0), sm = [-8, 6, 14].map(k => M('#' + new THREE.Color(wall).offsetHSL(0, 0, k / 200).getHexString(), { roughness: .95 })); for (let i = 0; i < 30; i++) box(b, .03 + r() * .03, .02 + r() * .012, .012, sm[i % 3], (r() - .5) * w * .9, .02 + r() * (h - .04), d / 2, .005); }
  const gs = new THREE.Shape(); gs.moveTo(-w / 2, 0); gs.lineTo(0, rh * .97); gs.lineTo(w / 2, 0); extrude(b, gs, d * .99, M(wall, { roughness: .9 }), 0, h - .004, 0, 0);
  const slope = Math.hypot(w * .62, rh * 1.2), an = Math.atan2(rh * 1.2, w * .62); [-1, 1].forEach(q => { const r = box(b, slope, .022, d * 1.16, M(roof, { roughness: .85 }), q * w * .31, h + rh * .44, 0, .008); r.rotation.z = -q * an; });
  const win = (x, y, s) => { box(b, s * 1.3, s * 1.3, .02, cr, x, y, d / 2 + .002, .005); box(b, s, s, .02, W, x, y, d / 2 + .009, .003); box(b, s * .11, s, .02, cr, x, y, d / 2 + .015, .002); box(b, s, s * .11, .02, cr, x, y, d / 2 + .015, .002); }; win(-w * .27, h * .6, w * .2); win(w * .27, h * .6, w * .2); ball(b, w * .07, W, 0, h + rh * .36, d / 2 + .002).scale.z = .012;
  box(b, w * .2, h * .6, .025, M(door), 0, h * .3, d / 2 + .004, .01); ball(b, w * .018, Gold(), w * .06, h * .3, d / 2 + .02); let top = null; if (chim) { box(b, w * .15, w * .34, w * .15, M(C.brick, { roughness: .9 }), w * .3, h + rh * .74, -d * .12, .006); top = V(w * .3, h + rh * .74 + w * .19, -d * .12); }
  bake(b); const sn = keep(G(g)); [-1, 1].forEach(q => { const r = box(sn, slope * 1.03, .05, d * 1.2, Snow(), q * w * .318, h + rh * .44 + .034, 0, .024); r.rotation.z = -q * an; }); if (chim) box(sn, w * .19, w * .07, w * .19, Snow(), w * .3, h + rh * .74 + w * .19, -d * .12, .014); [-.27, .27].forEach(x => box(sn, w * .29, .018, .03, Snow(), x * w, h * .6 - w * .14, d / 2 + .02, .008)); bake(sn); Object.assign(g, { sn, win: W, top, eave: h - rh * .13, w, d }); return g;
}
/* a fir tree with its own snow: bend = how the wind pushes it */
export function firTree(h, o = {}) { const { seed = 1, r = .36, snow = true } = o, t = T.tree(h, { tiers: 4, wide: r, pot: false, snowy: snow }); return t; }

/* ---------- icicles ---------- */
let iceM; export const Icy = () => iceM || (iceM = new THREE.MeshStandardMaterial({ color: '#e9f4fb', roughness: .08, metalness: .12, envMapIntensity: 2, emissive: '#9cc3dd', emissiveIntensity: .3, transparent: true, opacity: .88 }));
export function icicle(p, len, r, x, y, z) { const q = rng(len * 1e4 | 0), pts = [[r, 0]]; for (let i = 1; i < 7; i++) pts.push([r * (1 - i / 7) * (1 + (i % 2 ? .16 : -.06) + q() * .08), -len * i / 7]); pts.push([0, -len]); const m = lathe(G(p, x, y, z), pts, Icy(), 0, 0, 0, 14); return m.parent; }

/* ---------- hoarfrost: hundreds of tiny needles that grow out of a thing (k = 0…1) ---------- */
const hoarM = () => { const u = { k: { value: 1 } }, m = new THREE.MeshStandardMaterial({ color: '#f3f8fc', roughness: .55, emissive: '#bcd3e6', emissiveIntensity: .3, envMapIntensity: 1 }); m.onBeforeCompile = s => { s.uniforms.gk = u.k; s.vertexShader = 'uniform float gk;attribute vec3 b;attribute float q;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=mix(b,position,clamp(gk*1.7-q*.7,0.,1.));'); }; m.customProgramCacheKey = () => 'hoar'; return { m, u }; };
const NEEDLE = new THREE.ConeGeometry(1, 1, 4, 1).translate(0, .5, 0);
export class Hoar {
  constructor() { this.L = []; Object.assign(this, hoarM()); this.q = rng(21); }
  /* n needles on an ellipsoid */
  egg(c, rx, ry, rz, n, len = .02, w = .0042) { for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996 + this.q() * .5, s = Math.sqrt(1 - y * y), d = V(cos(a) * s, y, sin(a) * s); this.needle(V(c.x + d.x * rx, c.y + d.y * ry, c.z + d.z * rz), d, len * (.5 + this.q() * .8), w); } return this; }
  line(pts, n, r, len = .022, w = .0045) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (let i = 0; i < n; i++) { const t = this.q(), p = c.getPoint(t), T0 = c.getTangent(t), d = V(this.q() - .5, this.q() - .25, this.q() - .5).cross(T0).normalize(); if (d.y < -.4) d.y *= -.6; this.needle(p.addScaledVector(d, r * .8), d.normalize(), len * (.5 + this.q()), w); } return this; }
  needle(p, d, l, w) { const t = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().add(V(this.q() - .5, this.q() - .5, this.q() - .5).multiplyScalar(.5)).normalize()); this.L.push({ geometry: NEEDLE, material: this.m, matrixWorld: new THREE.Matrix4().compose(p, t, V(w, l, w)), p: p.clone(), q: this.q() }); }
  done(p) { const g = T.joined(this.L, new THREE.Matrix4()), n = NEEDLE.attributes.position.count, b = new Float32Array(this.L.length * n * 3), q = new Float32Array(this.L.length * n); this.L.forEach((o, i) => { for (let j = i * n; j < i * n + n; j++) { b[j * 3] = o.p.x; b[j * 3 + 1] = o.p.y; b[j * 3 + 2] = o.p.z; q[j] = o.q; } }); g.setAttribute('b', new THREE.BufferAttribute(b, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1)); this.mesh = keep(add(p, g, this.m, 0, 0, 0, false)); this.mesh.receiveShadow = true; this.L = null; return this; }
  set k(v) { this.u.k.value = v; if (this.mesh) this.mesh.visible = v > .002; } get k() { return this.u.k.value; }
}

/* ---------- fire ---------- */
export class Fire {
  constructor(p, w, h, x, y, z) { this.u = { t: { value: 0 }, k: { value: 1 } }; const m = this.m = keep(add(p, new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
      float fl(vec2 p,float s,float w,float hh){float y=p.y/hh;float x=(p.x+(fb(vec2(p.x*3.+s,p.y*3.-t*1.7))-.5)*.34*y)/w;float e=fb(vec2(p.x*5.+s*3.,p.y*2.6-t*2.3));return smoothstep(0.,.5,(1.-abs(x)*(1.05+y*1.1))-y*(.62+e*.75));}
      void main(){vec2 p=vec2(v.x-.5,v.y);float g=max(k,.001);float a=max(max(fl(p,0.,.3,1.05*g),fl(p+vec2(.17,0.),4.,.19,.72*g)),fl(p-vec2(.18,0.),9.,.19,.78*g));float b=max(max(fl(p,2.,.2,.66*g),fl(p+vec2(.15,0.),6.,.12,.45*g)),fl(p-vec2(.16,0.),1.,.12,.48*g));
      vec3 c=mix(vec3(.85,.3,.12),vec3(.97,.6,.2),smoothstep(.15,.9,a));c=mix(c,vec3(1.,.9,.6),smoothstep(.2,1.,b));float al=smoothstep(.02,.35,a)*smoothstep(0.,.04,v.y)*smoothstep(0.,.12,k);gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n}` }), x, y + h / 2, z, false)); m.renderOrder = 2; }
  set t(v) { this.u.t.value = v; } set k(v) { this.u.k.value = v; } get k() { return this.u.k.value; }
}
const bricks = () => { const r = rng(12), t = paint(512, 512, x => { x.fillStyle = '#d9c3ae'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { const w = 512 / 5.5, h = 512 / 12; x.fillStyle = `hsl(${12 + r() * 8},${34 + r() * 12}%,${46 + r() * 12}%)`; x.beginPath(); x.roundRect ? x.roundRect(i * w + (j % 2) * w / 2 + 3, j * h + 3, w - 6, h - 6, 5) : x.rect(i * w + (j % 2) * w / 2 + 3, j * h + 3, w - 6, h - 6); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let brickM; const Brick = () => brickM || (brickM = (() => { const map = bricks(); map.repeat.set(1.9, 1.9); return new THREE.MeshStandardMaterial({ map, roughness: .92, envMapIntensity: .5 }); })());
/* a brick arch, logs on an iron grate; g.fire is the flame, g.glow the hot coals */
export function hearth() {
  const g = new THREE.Group(), b = G(g), s = new THREE.Shape(); s.moveTo(-.52, 0); s.lineTo(-.52, .78); s.lineTo(.52, .78); s.lineTo(.52, 0); s.lineTo(.33, 0); s.lineTo(.33, .34); s.absarc(0, .34, .33, 0, PI, false); s.lineTo(-.33, 0); s.lineTo(-.52, 0); extrude(b, s, .3, Brick(), 0, 0, 0, .004);
  for (let i = 0; i <= 12; i++) { const a = i / 12 * PI, q = box(b, .062, .105, .03, M(i % 2 ? '#a8604e' : '#bb7460', { roughness: .92 }), cos(a) * .385, .34 + sin(a) * .385, .155, .008); q.rotation.z = a - PI / 2; } box(b, .68, .68, .03, M('#40302f', { roughness: 1 }), 0, .34, -.16); box(b, .66, .03, .3, M('#4a3836', { roughness: 1 }), 0, .012, 0); box(b, 1.2, .06, .44, M(K.oak, { roughness: .6 }), 0, .81, .03, .014); box(b, 1.1, .03, .4, M('#a87f5b'), 0, .77, .02, .008); box(b, 1.08, .03, .46, M('#b9937c', { roughness: .9 }), 0, .012, .09, .01);
  const I = M('#3b3a42', { metalness: .5, roughness: .5 }); [-.2, .2].forEach(x => { cyl(b, .011, .011, .17, I, x, .09, .12, 10); ball(b, .02, I, x, .185, .12); }); [.05, .09].forEach(y => { const q = cyl(b, .007, .007, .42, I, 0, y, .12, 8); q.rotation.z = PI / 2; }); for (let i = -4; i <= 4; i++) cyl(b, .005, .005, .06, I, i * .045, .06, .12, 6);
  const L = M('#6f4a38', { roughness: 1 }), E = M('#c79a72', { roughness: .9 }); [[-.09, .07, .02, .22], [.1, .072, -.02, -.25], [0, .135, 0, .62]].forEach(([x, y, z, a]) => { const l = G(b, x, y, z); l.rotation.set(0, a * .7, a * .5); const q = cyl(l, .04, .042, .3, L, 0, 0, 0, 14); q.rotation.z = PI / 2; [-1, 1].forEach(e => { const c = cyl(l, .033, .033, .004, E, e * .151, 0, 0, 14); c.rotation.z = PI / 2; }); }); bake(b);
  g.glow = new THREE.MeshStandardMaterial({ color: '#7a3a2a', emissive: '#ff7a35', emissiveIntensity: .9, roughness: 1 }); const c = G(g), r = rng(6); for (let i = 0; i < 26; i++) ball(c, .014 + r() * .016, g.glow, (r() - .5) * .4, .035 + r() * .012, (r() - .5) * .16); keep(bake(c)); g.fire = new Fire(g, .62, .56, 0, .06, .05); return g;
}
export function sparks(p, n, x, y, z, R = .2, H = .5) { const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0055), Flat('#ffb765'), n), r = rng(31), d = [...Array(n)].map(() => [(r() - .5) * R, r(), .5 + r() * .7, r() * 6]), m = new THREE.Matrix4(); im.frustumCulled = false; keep(im); p.add(im); return (t, k) => { im.visible = k > .02; if (!im.visible) return; d.forEach(([a, o, v, f], i) => { const q = (t * v * .55 + o) % 1, s = k * (1 - q) * min(1, q * 8); m.makeScale(s, s, s).setPosition(x + a + sin(q * 9 + f) * .03, y + q * H, z + sin(q * 7 + f) * .02); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; }; }

/* ---------- furniture ---------- */
export function armchair(color, o = {}) { const g = new THREE.Group(), m = M(color, { roughness: .95 }), d = M('#' + new THREE.Color(color).multiplyScalar(.9).getHexString(), { roughness: .95 }); box(g, .7, .62, .17, m, 0, .5, -.24, .08).rotation.x = -.1; [-1, 1].forEach(q => { box(g, .16, .34, .54, m, q * .35, .26, 0, .07); }); box(g, .6, .2, .5, d, 0, .16, 0, .05); box(g, .54, .13, .48, m, 0, .3, .03, .055); [-1, 1].forEach(q => [-.2, .2].forEach(z => cyl(g, .022, .016, .08, M(K.choc), q * .3, .03, z, 10))); return bake(g); }
export function lampStand(p, x, z, h = .95) { const g = G(p, x, 0, z), S = new THREE.MeshStandardMaterial({ color: '#f3dcb0', emissive: '#ffc574', emissiveIntensity: 0, roughness: .9, side: THREE.DoubleSide }); cyl(g, .085, .1, .02, M(K.choc), 0, .012, 0, 24); cyl(g, .011, .011, h, M(K.choc), 0, h / 2, 0, 10); bake(g); const c = keep(add(g, new THREE.CylinderGeometry(.075, .14, .17, 30, 1, true), S, 0, h, 0)); c.receiveShadow = false; g.sh = S; return g; }
/* soft stripes across the back, painted straight on the ball */
const tabby = color => new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .6, bumpMap: Grain(), bumpScale: .7, map: paint(256, 128, (x, w, h) => { const im = x.createImageData(w, h), a = new THREE.Color(color), c = new THREE.Color(), d = new THREE.Color('#a9652f'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const th = j / h * PI, ph = i / w * PI * 2, X = -cos(ph) * sin(th), Y = cos(th), Z = sin(ph) * sin(th), s = smooth(.45, .9, sin(X * 15 + Math.sin(Z * 5) * .5)) * smooth(-.15, .25, Y) * .62; c.copy(a).lerp(d, s).convertLinearToSRGB(); im.data.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * w + i) * 4); } x.putImageData(im, 0, 0); }) });
export function cat(color = K.fur) {
  const g = new THREE.Group(), F = M(color, { roughness: 1 }), S = M('#b9763f', { roughness: 1 }), W = M('#f3dcc0', { roughness: 1 }), D = M('#4a3530'), b = keep(G(g)); egg(b, .2, .125, .15, tabby(color), 0, .1, 0);
  const h = keep(G(g, .155, .095, .075)), k = G(h); egg(k, .088, .076, .08, F, 0, 0, 0); [-1, 1].forEach(q => { const e = add(k, new THREE.ConeGeometry(.03, .055, 4), F, q * .05, .075, -.005); e.rotation.set(-.1, PI / 4, -q * .22); const i = add(k, new THREE.ConeGeometry(.017, .034, 4), M('#e3a493'), q * .05, .072, .012); i.rotation.set(-.1, PI / 4, -q * .22); egg(k, .03, .022, .02, W, q * .018, -.024, .07); const c = ring(k, .017, .0036, D, q * .034, .012, .073, PI * .8); c.rotation.z = PI * 1.1; }); egg(k, .009, .006, .006, M('#c96f63'), 0, -.008, .086); [-1, 0, 1].forEach(q => { const s = box(k, .008, .026, .008, S, q * .02, .062, .046, .003); s.rotation.x = -.6; }); bake(k); h.rotation.set(.25, .3, .12);
  const t = keep(tube(g, [[-.18, .06, .03], [-.16, .045, .12], [-.04, .04, .165], [.08, .04, .15]], .031, F, 24)); ball(g, .031, S, .082, .04, .15); g.userData = { body: b, head: h, tail: t }; return g;
}
export function teddy2(s = 1) { return T.teddy(s); }

/* ---------- a sleigh for a horse ---------- */
export function sledge(s = 1) {
  const g = new THREE.Group(), R = M('#a8423f', { roughness: .38, envMapIntensity: 1 }), Vv = M('#7f2f33', { roughness: 1 }), side = new THREE.Shape(); side.moveTo(-.3, .4); side.bezierCurveTo(-.36, .3, -.31, .14, -.2, .12); side.lineTo(.17, .12); side.bezierCurveTo(.27, .13, .3, .22, .32, .335); side.bezierCurveTo(.24, .345, .2, .32, .16, .26); side.bezierCurveTo(.1, .19, -.02, .19, -.08, .26); side.bezierCurveTo(-.13, .33, -.2, .42, -.3, .4);
  [-1, 1].forEach(q => { extrude(g, side, .012, R, 0, 0, q * .135, .006); tube(g, [[-.3, .405, q * .142], [-.2, .405, q * .142], [-.125, .33, q * .142], [-.08, .262, q * .142], [-.02, .212, q * .142], [.04, .206, q * .142], [.11, .22, q * .142], [.165, .268, q * .142], [.22, .325, q * .142], [.325, .34, q * .142]], .011, Gold(), 50); const c = ring(g, .026, .007, Gold(), .19, .19, q * .152, PI * 1.6); c.rotation.z = .6; const e = ring(g, .034, .007, Gold(), -.215, .22, q * .152, PI * 1.6); e.rotation.z = 2; });
  const bk = new THREE.CatmullRomCurve3([V(-.3, .4, 0), V(-.335, .3, 0), V(-.3, .17, 0), V(-.2, .125, 0), V(0, .12, 0), V(.17, .125, 0), V(.27, .17, 0), V(.31, .33, 0)]), P = bk.getPoints(30), pos = [], ix = []; P.forEach((p, i) => { pos.push(p.x, p.y, -.135, p.x, p.y, .135); if (i < 30) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); const sh = new THREE.BufferGeometry(); sh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sh.setIndex(ix); sh.computeVertexNormals(); add(g, sh, new THREE.MeshStandardMaterial({ color: '#a8423f', roughness: .4, side: THREE.DoubleSide }));
  const bc = box(g, .07, .24, .25, Vv, -.255, .3, 0, .03); bc.rotation.z = .3; box(g, .2, .07, .25, Vv, -.14, .2, 0, .03); for (let i = 0; i < 6; i++) ball(g, .009, Gold(), -.216 - (i > 2 ? .018 : 0), .3 + (i > 2 ? .055 : 0), (i % 3 - 1) * .075);
  [-1, 1].forEach(q => { tube(g, [[-.36, .035, q * .12], [-.3, .018, q * .12], [0, .012, q * .12], [.25, .014, q * .12], [.38, .05, q * .12], [.44, .13, q * .12], [.41, .2, q * .12], [.35, .19, q * .12], [.345, .145, q * .12], [.38, .135, q * .12]], .0115, Gold(), 60); [-.2, 0, .18].forEach(x => { tube(g, [[x - .025, .015, q * .12], [x - .005, .06, q * .122], [x + .02, .125, q * .125]], .008, Gold(), 8); }); }); g.scale.setScalar(s); return bake(g);
}
export function horse(s = 1, coat = '#a9764f') {
  const g = new THREE.Group(), B = M(coat, { roughness: .8 }), D = M('#5a4036', { roughness: 1 }), W = M('#f3e9dc'), R = M(K.red, { roughness: .7 }), k = keep(G(g)); egg(k, .2, .115, .1, B, 0, .37, 0); ball(k, .1, B, .12, .385, 0); ball(k, .104, B, -.12, .38, 0); const n = cap(k, .058, .16, B, .215, .5, 0); n.rotation.z = -.62; n.scale.set(1.15, 1, .85);
  const h = keep(G(k, .27, .6, 0)), q = G(h); egg(q, .068, .056, .05, B, .01, .012, 0); const m = egg(q, .075, .042, .04, B, .075, -.025, 0); m.rotation.z = -.45; egg(q, .034, .034, .036, M('#c79a78'), .118, -.048, 0); egg(q, .022, .046, .012, W, .045, .012, .001).scale.z = .046; [-1, 1].forEach(z => { const e = add(q, new THREE.ConeGeometry(.018, .052, 10), B, -.02, .072, z * .028); e.rotation.x = z * .25; ball(q, .0105, M('#2f262b', { roughness: .2 }), .038, .02, z * .044); ball(q, .005, D, .143, -.05, z * .018); }); const br = ring(q, .043, .006, R, .082, -.03, 0); br.rotation.y = PI / 2; br.rotation.x = .3; bake(q);
  for (let i = 0; i < 9; i++) { const t = i / 8, e = egg(k, .03, .042, .022, D, .245 - t * .115, .66 - t * .2, 0); e.rotation.z = .5; } egg(k, .026, .03, .024, D, .285, .672, 0);
  const col = ring(k, .098, .014, R, .16, .42, 0); col.rotation.set(0, PI / 2, 0); col.rotation.x = .0; col.scale.y = 1.15; for (let i = 0; i < 9; i++) { const a = PI + i / 8 * PI; ball(k, .0145, Gold(), .17, .42 + sin(a) * .116, cos(a) * .102); } const gi = ring(k, .121, .009, R, -.02, .372, 0); gi.rotation.y = PI / 2; box(k, .2, .012, .12, R, -.02, .487, 0, .006);
  const tl = keep(tube(k, [[-.215, .42, 0], [-.27, .4, 0], [-.3, .3, .01], [-.29, .2, 0]], .024, D, 14)); bake(k);
  const leg = (x, z) => { const a = keep(G(g, x, .33, z)), l = G(a); cyl(l, .036, .022, .19, B, 0, -.07, 0, 12); const lo = keep(G(l, 0, -.155, 0)); cyl(lo, .022, .018, .14, B, 0, -.06, 0, 10); cyl(lo, .026, .028, .03, W, 0, -.125, 0, 12); cyl(lo, .026, .03, .03, D, 0, -.155, 0, 12); bake(lo); bake(l); a.userData.lo = lo; return a; }, L = [leg(.12, .055), leg(.12, -.055), leg(-.13, .055), leg(-.13, -.055)];
  g.userData = { head: h, body: k, legs: L, tail: tl, trot(p, a = 1) { L.forEach((l, i) => { const f = p + [0, PI, PI, 0][i]; l.rotation.z = sin(f) * .5 * a; l.userData.lo.rotation.z = -max(0, cos(f)) * .9 * a; }); k.position.y = abs(sin(p)) * .018 * a; h.rotation.z = sin(p * 2) * .05 * a; } }; g.scale.setScalar(s); return g;
}

/* ---------- a gingerbread man with painted icing ---------- */
export function ginger(s = 1) {
  const g = new THREE.Group(), k = G(g), sh = new THREE.Shape(), B = new THREE.MeshStandardMaterial({ color: '#a8724a', roughness: .9, envMapIntensity: .6, bumpMap: Grain(), bumpScale: .9 }), I = M('#fdf8f0', { roughness: .45 }); sh.moveTo(.052, .355); sh.bezierCurveTo(.12, .36, .23, .4, .25, .34); sh.bezierCurveTo(.268, .27, .16, .24, .105, .232); sh.bezierCurveTo(.1, .15, .16, .09, .165, .035); sh.bezierCurveTo(.16, -.03, .075, -.02, .05, .02); sh.bezierCurveTo(.03, .06, .015, .09, 0, .09);
  sh.bezierCurveTo(-.015, .09, -.03, .06, -.05, .02); sh.bezierCurveTo(-.075, -.02, -.16, -.03, -.165, .035); sh.bezierCurveTo(-.16, .09, -.1, .15, -.105, .232); sh.bezierCurveTo(-.16, .24, -.268, .27, -.25, .34); sh.bezierCurveTo(-.23, .4, -.12, .36, -.052, .355); sh.bezierCurveTo(-.13, .39, -.15, .6, 0, .605); sh.bezierCurveTo(.15, .6, .13, .39, .052, .355); extrude(k, sh, .03, B, 0, 0, 0, .017); bake(k);
  const ic = keep(G(g)), Z = .036, squig = (a, b, n) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = (i % 2 ? 1 : -1) * .011; p.push([x + nx * w, y + ny * w, Z]); } return p; }; const parts = [];
  const pt = f => { const q = keep(G(ic)); f(q); bake(q); parts.push(q); }; pt(q => { [-1, 1].forEach(z => ball(q, .016, I, z * .046, .505, Z)); }); pt(q => tube(q, [[-.058, .455, Z], [-.03, .432, Z + .002], [0, .425, Z + .002], [.03, .432, Z + .002], [.058, .455, Z]], .0085, I, 20)); [.33, .27, .21].forEach(y => pt(q => ball(q, .018, I, 0, y, Z))); [-1, 1].forEach(z => pt(q => tube(q, squig([z * .195, .262], [z * .205, .372], 6), .0075, I, 24))); [-1, 1].forEach(z => pt(q => tube(q, squig([z * .045, .055], [z * .155, .075], 6), .0075, I, 24))); g.parts = parts; g.scale.setScalar(s); return g;
}

/* ---------- wind and streaks of snow ---------- */
export class Wind {
  constructor(p, n = 90) { const r = rng(8), g = new THREE.CapsuleGeometry(.0042, .075, 2, 5); g.rotateZ(PI / 2); this.im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, toneMapped: false }), n); this.im.frustumCulled = false; keep(this.im); p.add(this.im); this.d = [...Array(n)].map(() => [r(), .06 + r() * 1.1, (r() - .5) * 1.3, .9 + r() * .9, r() * 6, .5 + r()]); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -.2); this.v = V(); this.sc = V(); }
  step(t, k) { this.im.visible = k > .02; if (!this.im.visible) return; this.d.forEach(([o, y, z, v, f, s], i) => { const x = ((t * v * .95 + o) % 1) * 2 - 1, Y = y - x * .14 + sin(t * 3 + f) * .02, R = Math.hypot(x * .85, Y - .44, z * .62), e = k * s * smooth(.93, .8, R) * (Y > .02 ? 1 : 0); this.m.compose(this.v.set(x * .85, Y, z * .62), this.q, this.sc.set(e * (1 + k * .5), e, e)); this.im.setMatrixAt(i, this.m); }); this.im.instanceMatrix.needsUpdate = true; }
}
/* big soft flakes that fall for ever: k = how many of them */
export class Falling {
  constructor(p, n = 16, seed = 29, r0 = .05) { const r = rng(seed); this.S = [...Array(n)].map(() => { const f = T.flake(r0 + r() * .032); p.add(f); keep(f); const a = r() * PI * 2, q = .2 + Math.sqrt(r()) * .55; return { f, x: cos(a) * q, z: sin(a) * q * .7 + .08, o: r(), v: .055 + r() * .03, w: r() * 6 }; }); }
  step(t, on) { this.S.forEach(s => { const y = 1.12 - ((t * s.v + s.o) % 1) * 1.1, k = on * min(1, (y + .02) * 7, (1.12 - y) * 6) * (Math.hypot(s.x, s.z, y - .44) < .84 ? 1 : 0); s.f.visible = k > .01; if (!s.f.visible) return; s.f.scale.setScalar(max(.001, k)); s.f.position.set(s.x + sin(t * .7 + s.w) * .04, y, s.z); s.f.rotation.set(sin(t * .6 + s.w) * .6, t * .5 + s.w, t * .3); }); }
}
/* steam over a cup, smoke over a chimney */
export class Steam {
  constructor(p, n, x, y, z, H = .3, r = .02, color = '#ffffff') { this.o = [x, y, z]; this.H = H; this.r = r; this.S = [...Array(n)].map(() => { const s = keep(ball(p, r, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }), x, y, z)); s.castShadow = s.receiveShadow = false; return s; }); }
  step(t, k = 1) { this.S.forEach((s, i) => { const p = (t * .32 + i / this.S.length) % 1; s.visible = k > .02; s.position.set(this.o[0] + sin(p * 5 + i * 2) * this.r, this.o[1] + p * this.H, this.o[2]); s.scale.setScalar(this.r * (.7 + p * 1.5)); s.material.opacity = .5 * k * sin(p * PI); }); }
}
