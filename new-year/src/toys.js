/* Toy box: every little thing that can live inside the snow globe (all procedural, no model files). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI } = Math;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent && parent.add(g); return g; };
export const C = {
  berry: '#ab524d', rose: '#d99a94', blush: '#ecc4ba', cream: '#f6ead8', snow: '#f6f8fb', pine: '#477c6b', pineL: '#74a693', sage: '#8fb59f',
  sky: '#7fa6bd', blue: '#5b7ca3', navy: '#3b4a70', plum: '#6d5680', gold: '#d9a850', wood: '#a87850', woodD: '#7a5338', brick: '#b8705c',
  ink: '#3d3552', skin1: '#f3cfb0', skin2: '#e3b088', skin3: '#b98560', hairB: '#6b4632', hairD: '#40312f', hairG: '#d8ac62', hairR: '#b5673d', grey: '#d9d6d6'
};

/* a repeatable random, so every globe looks the same each time */
export function rng(seed = 1) { let s = seed * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; }

const mats = new Map();
export function M(color, o = {}) {
  const k = color + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, envMapIntensity: .75, ...o }); mats.set(k, m); return m;
}
export const Gold = () => M(C.gold, { metalness: .72, roughness: .3, envMapIntensity: 1.25 });
export const Shiny = c => M(c, { metalness: .25, roughness: .22, envMapIntensity: 1.3 });
/* its own material (animated glow must not leak to other toys) */
export const Glow = (color, power = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: .5 });
export const Flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });

export function add(parent, geo, mat, x = 0, y = 0, z = 0, sh = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = sh; parent.add(m); return m;
}
const SPH = new THREE.SphereGeometry(1, 28, 20), SPH_M = new THREE.SphereGeometry(1, 20, 14), SPH_S = new THREE.SphereGeometry(1, 14, 10), round = r => r < .035 ? SPH_S : r < .1 ? SPH_M : SPH;
export const ball = (p, r, mat, x, y, z) => { const m = add(p, round(r), mat, x, y, z); m.scale.setScalar(r); return m; };
export const egg = (p, rx, ry, rz, mat, x, y, z) => { const m = add(p, round(Math.max(rx, ry, rz)), mat, x, y, z); m.scale.set(rx, ry, rz); return m; };
/* a box with soft edges. The same shape as RoundedBoxGeometry, but the corners are shared and nothing is worked out twice:
   ten times quicker to make and four times less to keep, which is what the little worlds are mostly built of */
const soft = {}, softBox = n => { if (soft[n]) return soft[n]; const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = new Float32Array(p.count * 3), S = new Float32Array(p.count * 3), v = V(), e = .5 / n;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)]; S.set(s, i * 3); v.set(v.x - s[0] * e, v.y - s[1] * e, v.z - s[2] * e).normalize(); N.set([v.x, v.y, v.z], i * 3); } return soft[n] = { N, S, I: g.index.array }; };
const hasMap = m => !!(m.map || m.emissiveMap || m.alphaMap || m.isShaderMaterial);
export function box(p, w, h, d, mat, x, y, z, r = .02) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); if (hasMap(mat)) return add(p, new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
  const { N, S, I } = softBox(r < .0065 ? 3 : r < .03 ? 5 : 7), P = new Float32Array(N.length), q = [w / 2 - r, h / 2 - r, d / 2 - r]; for (let i = 0; i < P.length; i++) P[i] = q[i % 3] * S[i] + N[i] * r;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return add(p, g, mat, x, y, z);
}
export const cyl = (p, r1, r2, h, mat, x, y, z, seg = 28) => add(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
export const cap = (p, r, len, mat, x, y, z) => add(p, new THREE.CapsuleGeometry(r, len, 6, 14), mat, x, y, z);
export const ring = (p, r, t, mat, x, y, z, arc = PI * 2) => add(p, new THREE.TorusGeometry(r, t, 12, 40, arc), mat, x, y, z);
export const lathe = (p, pts, mat, x, y, z, seg = 40) => {
  const curve = new THREE.SplineCurve(pts.map(a => new THREE.Vector2(...a)));
  return add(p, new THREE.LatheGeometry(curve.getPoints(pts.length * 4).map(v => (v.x = Math.max(0, v.x), v)), seg), mat, x, y, z);
};
export const tube = (p, pts, r, mat, seg = 40) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), seg, r, 8), mat);
export function extrude(p, shape, depth, mat, x, y, z, bevel = .012) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 18 });
  g.translate(0, 0, -depth / 2); return add(p, g, mat, x, y, z);
}

/* many meshes of one material → one geometry, written straight into its final place (copying every part first took three times as long) */
export function joined(list, inv) {
  const uv = hasMap(list[0].material), use = g => ['color', 'normal', 'position', 'uv'].filter(a => g.attributes[a] && (a !== 'uv' || uv)), key = use(list[0].geometry); if (list.some(m => use(m.geometry).join() !== key.join())) return null;   // no picture on it – no need to know where the picture goes
  let nv = 0, ni = 0; for (const { geometry: g } of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const out = {}, I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), W = new THREE.Matrix4(), N = new THREE.Matrix3(); for (const a of key) out[a] = new Float32Array(nv * list[0].geometry.attributes[a].itemSize); let v0 = 0, i0 = 0;
  for (const m of list) {
    const g = m.geometry, A = g.attributes, n = A.position.count, e = W.multiplyMatrices(inv, m.matrixWorld).elements, q = N.getNormalMatrix(W).elements, P = A.position.array, O = out.position;
    for (let i = 0, o = v0 * 3; i < n * 3; i += 3, o += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; O[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; O[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; O[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    if (out.normal) { const S = A.normal.array, D = out.normal; for (let i = 0, o = v0 * 3; i < n * 3; i += 3, o += 3) { const x = S[i], y = S[i + 1], z = S[i + 2], a = q[0] * x + q[3] * y + q[6] * z, b = q[1] * x + q[4] * y + q[7] * z, c = q[2] * x + q[5] * y + q[8] * z, l = Math.sqrt(a * a + b * b + c * c) || 1; D[o] = a / l; D[o + 1] = b / l; D[o + 2] = c / l; } }
    for (const a of ['color', 'uv']) if (out[a]) out[a].set(A[a].array, v0 * A[a].itemSize);
    if (g.index) { const J = g.index.array; for (let i = 0; i < J.length; i++) I[i0 + i] = J[i] + v0; i0 += J.length; } else { for (let i = 0; i < n; i++) I[i0 + i] = i + v0; i0 += n; }
    v0 += n;
  }
  const geo = new THREE.BufferGeometry(); for (const a of key) geo.setAttribute(a, new THREE.BufferAttribute(out[a], list[0].geometry.attributes[a].itemSize)); geo.setIndex(new THREE.BufferAttribute(I, 1)); return geo;
}

/* merge everything that never moves on its own: far fewer draw calls on the iPad */
export function bake(root) {
  const groups = new Map(), inv = new THREE.Matrix4(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  const walk = o => { for (const c of o.children) { if (c.userData.keep) continue;
    if (c.isMesh && !c.isInstancedMesh && !c.children.length && !c.material.isShaderMaterial) {
      const k = c.material.uuid + (c.geometry.attributes.color ? 'c' : '') + c.castShadow; (groups.get(k) || groups.set(k, []).get(k)).push(c);
    } else if (!c.isMesh) walk(c); } };
  walk(root);
  for (const list of groups.values()) { if (list.length < 2) continue;
    const geo = joined(list, inv); if (!geo) continue;
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    list.forEach(c => c.parent.remove(c)); root.add(m);
  }
  return root;
}
export const keep = o => { o.userData.keep = true; return o; };

/* ---------- pictures painted on a canvas (calendar pages, clock faces, signs) ---------- */
export function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const HEAD = "'Shantell Sans','Nunito',sans-serif";
export function label(txt, { w = 512, h = 256, size = 180, color = C.ink, bg = null, font = 800 } = {}) {
  return paint(w, h, g => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = size; do { g.font = `${font} ${s}px ${HEAD}`; s -= 4; } while (g.measureText(txt).width > w * .92 && s > 20); g.fillText(txt, w / 2, h / 2 + s * .04); });
}
export const Pic = map => new THREE.MeshStandardMaterial({ map, roughness: .75, transparent: true, envMapIntensity: .5 });

/* ---------- shapes ---------- */
export function starShape(r = 1, k = .48, n = 5) { const s = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = PI / 2 + i * PI / n, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; }
export function heartShape(r = 1) { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * .4, -r * .55, -r * 1.15, -r * .1, -r * 1.05, r * .45); s.bezierCurveTo(-r * .95, r * 1.0, -r * .2, r * 1.05, 0, r * .45); s.bezierCurveTo(r * .2, r * 1.05, r * .95, r * 1.0, r * 1.05, r * .45); s.bezierCurveTo(r * 1.15, -r * .1, r * .4, -r * .55, 0, -r); return s; }
export const star = (p, r, x, y, z, mat = null) => extrude(p, starShape(r), r * .28, mat || Glow(C.gold, .35), x, y, z, r * .12);
export const heart = (p, r, x, y, z, mat = null) => extrude(p, heartShape(r), r * .5, mat || M(C.berry, { roughness: .35 }), x, y, z, r * .18);

/* ---------- people: wooden peg dolls ---------- */
const BODY = [[0, 0], [.19, 0], [.245, .02], [.262, .08], [.25, .22], [.215, .37], [.165, .49], [.12, .545], [0, .56]];
export function peg(o = {}) {
  const { h = .46, coat = C.berry, skin = C.skin1, hair = C.hairB, style = 'short', hat = null, santa = false, scarf = null, beard = false, glasses = false, trim = null, sing = false, buttons = null } = o;
  const g = new THREE.Group(), k = G(g); k.scale.setScalar(h);
  const body = G(k), hd = G(k, 0, .55, 0), S = M(skin, { roughness: .5 }), dark = M('#3a2f3a', { roughness: .35 });
  lathe(body, BODY, M(coat, { roughness: .7 }));
  [-1, 1].forEach(s => egg(body, .085, .05, .115, M('#5b4338'), s * .1, .035, .13));
  if (trim) { const t = ring(body, .25, .042, M(trim, { roughness: .95 }), 0, .065, 0); t.rotation.x = PI / 2; }
  if (buttons) [.22, .33, .43].forEach((y, i) => ball(body, .022, M(buttons), 0, y, .245 - i * .035));
  if (santa) { const b = ring(body, .243, .032, M('#4a3a3a'), 0, .27, 0); b.rotation.x = PI / 2; box(body, .1, .085, .03, Gold(), 0, .27, .265, .01); box(body, .06, .24, .02, M(C.snow, { roughness: .95 }), 0, .42, .2, .01).rotation.x = -.28; }
  if (scarf) { const t = ring(body, .148, .055, M(scarf, { roughness: .9 }), 0, .53, .01); t.rotation.x = PI / 2; const e = box(body, .085, .22, .045, M(scarf, { roughness: .9 }), .07, .41, .2, .02); e.rotation.set(-.25, 0, .12); }
  // head
  const R = .235, cy = .2; ball(hd, R, S, 0, cy, 0);
  const at = (az, el, r = R) => [Math.sin(az) * Math.cos(el) * r, cy + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r];
  [-1, 1].forEach(s => { ball(hd, .03, dark, ...at(s * .37, .04, R * .985)); ball(hd, .009, M('#ffffff'), ...at(s * .37 + .05, .1, R * 1.09));
    const c = egg(hd, .045, .032, .012, M('#e79c90', { roughness: .9 }), ...at(s * .66, -.22, R * .985)); c.lookAt(...at(s * .66, -.22, 5)); });
  ball(hd, .022, M(new THREE.Color(skin).multiplyScalar(.93).getStyle()), ...at(0, -.1, R * 1.02));
  let mouth;
  if (sing) { mouth = egg(hd, .042, .05, .02, M('#8a3b40'), ...at(0, -.38, R * .985)); }
  else if (!beard) { mouth = ring(hd, .052, .0115, M('#8a3b40'), ...at(0, -.24, R * 1.0), PI * .8); mouth.rotation.set(.25, 0, PI * 1.1); }
  if (mouth) keep(mouth);
  const H = M(hair, { roughness: .78 });
  if (style !== 'none') { const c = add(hd, new THREE.SphereGeometry(R * 1.075, 30, 16, 0, PI * 2, 0, PI * .5), H, 0, cy + .005, -.008); c.rotation.x = -.5; }
  if (style === 'long') egg(hd, .24, .29, .17, H, 0, .1, -.1);
  if (style === 'bob') egg(hd, .262, .2, .2, H, 0, .15, -.07);
  if (style === 'pony') [-1, 1].forEach(s => { egg(hd, .075, .125, .075, H, s * .275, .12, -.03); ball(hd, .035, M(scarf || C.rose), s * .245, .2, -.03); });
  if (style === 'bun') ball(hd, .1, H, 0, cy + .27, -.06);
  if (style === 'curly') { const r = rng(5); for (let i = 0; i < 16; i++) { const a = r() * PI * 2, e = .35 + r() * 1.1; ball(hd, .085, H, Math.cos(a) * Math.cos(e) * R, cy + Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R * .95 - .03); } }
  if (glasses) [-1, 1].forEach(s => { const e = ring(hd, .058, .009, Gold(), ...at(s * .37, .04, R * 1.1)); e.lookAt(...at(s * .37, .04, 5)); });
  if (hat && !santa) { const hg = G(hd, 0, cy, 0); hg.rotation.x = -.2; add(hg, new THREE.SphereGeometry(R * 1.13, 30, 14, 0, PI * 2, 0, PI * .43), M(hat, { roughness: .95 }), 0, .012, 0); const b = ring(hg, .25, .043, M(trim || C.cream, { roughness: 1 }), 0, .08, 0); b.rotation.x = PI / 2; ball(hg, .072, M(trim || C.cream, { roughness: 1 }), 0, .31, 0); }
  if (santa) { const hg = G(hd, 0, cy, 0); hg.rotation.x = -.2; const cg = new THREE.ConeGeometry(.245, .46, 28, 12), p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + .23) / .46; p.setX(i, p.getX(i) + t * t * .24); p.setY(i, p.getY(i) - t * t * .13); } cg.computeVertexNormals();
    add(hg, cg, M(coat, { roughness: .8 }), 0, .3, 0); const b = ring(hg, .238, .055, M(C.snow, { roughness: 1 }), 0, .09, 0); b.rotation.x = PI / 2; ball(hg, .075, M(C.snow, { roughness: 1 }), .25, .4, 0); }
  if (beard) { const W = M(C.snow, { roughness: 1 }); egg(hd, .2, .21, .13, W, 0, .04, .12); egg(hd, .13, .12, .1, W, 0, -.09, .13); [-1, 1].forEach(s => { const m = egg(hd, .075, .035, .035, W, s * .06, .135, .235); m.rotation.z = -s * .3; }); [-1, 1].forEach(s => egg(hd, .045, .018, .02, W, s * .085, .275, .205)); ball(hd, .032, M('#dd9a88'), 0, .175, .25); }
  // arms: rotation.z > 0 lifts the right arm outwards (mirrored on the left)
  const arm = s => { const a = G(k, s * .185, .47, .02); cap(a, .06, .19, M(coat, { roughness: .7 }), 0, -.12, 0); if (trim) { const c = ring(a, .05, .026, M(trim, { roughness: 1 }), 0, -.225, 0); c.rotation.x = PI / 2; } ball(a, .062, santa ? M('#4a3a3a') : S, 0, -.275, 0); a.rotation.z = s * .32; a.userData.s = s; bake(a); return a; };
  const armL = arm(-1), armR = arm(1);
  bake(body); bake(hd);
  g.userData = { armL, armR, head: hd, mouth, k, h };
  return g;
}
export const put = (p, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
export const arms = (g, l, r = l) => { g.userData.armL.rotation.z = -l; g.userData.armR.rotation.z = r; return g; };

/* ---------- winter things ---------- */
export function treeGeo(r, h, seed, snowy) {
  const g = new THREE.ConeGeometry(r, h, 72, 7), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(C.pine).multiplyScalar(.8), b = new THREE.Color(C.pineL), w = new THREE.Color(C.snow), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), v = 1 - (y + h / 2) / h, th = Math.atan2(z, x), sc = Math.cos(th * 9 + seed * 1.7), R = Math.hypot(x, z);
    if (R > 1e-4) { const k = (1 + .085 * sc * v * v) * (.82 + .18 * v); p.setX(i, x * k); p.setZ(i, z * k); }
    p.setY(i, y - (R > r * .5 ? .05 * h * sc * v * v : 0) + (R < 1e-4 && v > .5 ? h * .18 : 0));
    c.copy(a).lerp(b, v * .75 + sc * .12 * v); if (snowy && v > .8) c.lerp(w, Math.min(1, (v - .8) * 5) * (.55 + .4 * sc)); c.toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const TreeMat = () => M('#ffffff', { vertexColors: true, roughness: .85 });
/* returns the tree with `.spots`: places on the branch tips where decorations hang */
export function tree(h = 1, { tiers = 4, wide = .4, snowy = true, pot = true } = {}) {
  const g = new THREE.Group(), spots = [], tr = h * .13; cyl(g, h * .045, h * .055, tr * 1.6, M(C.woodD), 0, tr * .7, 0);
  if (pot) cyl(g, h * .1, h * .075, h * .1, M(C.berry), 0, h * .05, 0);
  const H = h - tr, st = H / (tiers + .55);
  for (let i = 0; i < tiers; i++) { const r = h * wide * (1 - i / (tiers + .35)), hh = st * 1.75, y0 = tr + i * st * .97; add(g, treeGeo(r, hh, i + 1, snowy), TreeMat(), 0, y0 + hh / 2, 0);
    const n = Math.max(3, 7 - i * 1.4 | 0); for (let j = 0; j < n; j++) { const a = PI / 2 + (j - (n - 1) / 2) * (PI * 1.05 / n) + (i % 2 ? .16 : -.1); spots.push(V(Math.cos(a) * r * .93, y0 + st * .1, Math.sin(a) * r * .93)); } }
  bake(g); g.spots = spots; g.top = tr + (tiers - 1) * st * .97 + st * 1.75; return g;
}
export function bauble(r, color, p = null) { const g = G(p); ball(g, r, Shiny(color), 0, -r * 1.15, 0); cyl(g, r * .26, r * .26, r * .3, Gold(), 0, -r * .12, 0, 12); return bake(g); }
export function gift(w, h, color, ribbon) {
  const g = new THREE.Group(), b = G(g), lid = G(g, 0, h, 0), m = M(color, { roughness: .5 }), r = M(ribbon, { roughness: .4 });
  box(b, w, h, w, m, 0, h / 2, 0, .018); box(b, w * 1.015, h * .99, w * .17, r, 0, h / 2, 0, .006); box(b, w * .17, h * .99, w * 1.015, r, 0, h / 2, 0, .006);
  const lh = Math.min(.07, h * .26); box(lid, w * 1.09, lh, w * 1.09, m, 0, lh / 2, 0, .016); box(lid, w * 1.105, lh * 1.03, w * .18, r, 0, lh / 2, 0, .006); box(lid, w * .18, lh * 1.03, w * 1.105, r, 0, lh / 2, 0, .006);
  [-1, 1].forEach(s => { const t = ring(lid, w * .15, w * .05, r, s * w * .16, lh + w * .1, 0); t.scale.set(1.15, .8, 1); t.rotation.z = s * .5; }); ball(lid, w * .075, r, 0, lh + w * .05, 0);
  bake(b); bake(lid); g.lid = lid; g.hh = h; return g;
}
export function house(w, h, wall, roof, lit = true, seed = 1) {
  const g = new THREE.Group(), d = w * .85, W = Glow('#ffd58a', lit ? .95 : .1); box(g, w, h, d, M(wall), 0, h / 2, 0, .015);
  const rs = new THREE.Shape(), rh = w * .5; rs.moveTo(-w * .62, 0); rs.lineTo(0, rh); rs.lineTo(w * .62, 0); rs.lineTo(-w * .62, 0); extrude(g, rs, d * 1.1, M(roof), 0, h - .005, 0, .008);
  const sn = new THREE.Shape(); sn.moveTo(-w * .68, -.005); sn.quadraticCurveTo(-w * .35, rh * .62, 0, rh * 1.17); sn.quadraticCurveTo(w * .35, rh * .62, w * .68, -.005); sn.lineTo(w * .54, .012); sn.lineTo(0, rh * .92); sn.lineTo(-w * .54, .012); sn.lineTo(-w * .68, -.005); extrude(g, sn, d * 1.16, M(C.snow, { roughness: .95 }), 0, h + .012, 0, .014);
  const win = (x, y, s) => { box(g, s * 1.28, s * 1.28, .02, M(C.cream), x, y, d / 2 + .002, .006); box(g, s, s, .02, W, x, y, d / 2 + .009, .004); box(g, s * .1, s, .02, M(C.cream), x, y, d / 2 + .015, .002); box(g, s, s * .1, .02, M(C.cream), x, y, d / 2 + .015, .002); };
  win(-w * .24, h * .62, w * .2); win(w * .24, h * .62, w * .2); ball(g, w * .075, W, 0, h + rh * .36, d / 2 + .03).scale.z = .012;
  box(g, w * .2, h * .46, .025, M(seed % 2 ? C.pine : C.berry), 0, h * .23, d / 2 + .005, .01); ball(g, w * .018, Gold(), w * .06, h * .22, d / 2 + .022);
  box(g, w * .14, w * .3, w * .14, M(C.brick), w * .3, h + rh * .6, -d * .1, .008); box(g, w * .18, w * .06, w * .18, M(C.snow), w * .3, h + rh * .6 + w * .165, -d * .1, .015);
  return bake(g);
}
export function sock(color, cuff = C.cream) {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.055, .15); s.lineTo(-.055, -.03); s.bezierCurveTo(-.06, -.09, -.05, -.13, 0, -.135); s.lineTo(.085, -.135); s.bezierCurveTo(.15, -.13, .15, -.055, .09, -.05); s.bezierCurveTo(.06, -.045, .055, -.02, .055, .01); s.lineTo(.055, .15); s.lineTo(-.055, .15);
  extrude(g, s, .05, M(color, { roughness: .95 }), 0, 0, 0, .02); box(g, .165, .07, .11, M(cuff, { roughness: 1 }), 0, .15, 0, .028);
  egg(g, .05, .045, .049, M(cuff, { roughness: 1 }), .1, -.093, 0); const l = ring(g, .022, .006, M(cuff), -.05, .2, 0); l.rotation.y = .4; return bake(g);
}
let stripe; const Stripe = () => stripe || (stripe = new THREE.MeshStandardMaterial({ roughness: .3, envMapIntensity: 1, map: (() => { const t = paint(128, 128, g => { g.fillStyle = '#fbf5ee'; g.fillRect(0, 0, 128, 128); g.fillStyle = C.berry; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 30, 0); g.lineTo(i * 64 + 94, 128); g.lineTo(i * 64 + 64, 128); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1); return t; })() }));
export function cane(s = 1) { const g = new THREE.Group(), pts = [[0, -.12, 0], [0, 0, 0], [0, .07, 0]]; for (let i = 0; i <= 8; i++) { const a = PI - i / 8 * PI * 1.05; pts.push([.045 + Math.cos(a) * .045, .08 + Math.sin(a) * .045, 0]); } add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), 50, .016, 12), Stripe()); g.scale.setScalar(s); return g; }
export function sweet(color) { const g = new THREE.Group(); ball(g, .032, Shiny(color)); [-1, 1].forEach(s => { const c = add(g, new THREE.ConeGeometry(.024, .035, 10), M(C.cream), s * .042, 0, 0); c.rotation.z = s * PI / 2; }); return bake(g); }
export function candle(p, h, x, y, z) { cyl(p, .016, .016, h, M(C.cream), x, y + h / 2, z, 14); const f = keep(egg(p, .011, .024, .011, Flat('#ffcf77'), x, y + h + .026, z)); f.castShadow = false; return f; }
export function fireplace() {
  const g = new THREE.Group(), B = M(C.brick, { roughness: .9 }), W = M(C.cream);
  box(g, .24, .56, .3, B, -.39, .28, 0); box(g, .24, .56, .3, B, .39, .28, 0); box(g, 1.02, .16, .3, B, 0, .5, 0); box(g, .6, .5, .05, M('#4d3a3c'), 0, .25, -.12); box(g, 1.02, .035, .42, M('#8d6a5c'), 0, .018, .04);
  const br = M('#cb8b74', { roughness: .9 }), r = rng(3); for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1; box(g, .075, .035, .012, br, s * (.33 + r() * .11), .08 + (i >> 1) * .078, .15, .006); }
  box(g, 1.16, .06, .42, W, 0, .61, .02, .018); box(g, 1.08, .035, .38, W, 0, .565, .02, .01);
  [[-.08, .05, .25], [.08, .055, -.25], [0, .1, .1]].forEach(([x, y, a]) => { const l = cyl(g, .028, .028, .28, M(C.woodD), x, y, .0, 12); l.rotation.set(0, a, PI / 2 + a * .2); });
  bake(g);
  const F = [[0, .3, '#e8894a'], [-.09, .2, '#e8894a'], [.095, .22, '#e8894a'], [0, .18, '#ffd07a'], [-.05, .12, '#ffd07a'], [.06, .13, '#ffd07a']].map(([x, h, c], i) => { const f = lathe(g, [[0, 0], [.3, .08], [.36, .28], [.2, .6], [.06, .88], [0, 1]], Flat(c), x, .09, .03 + (i > 2 ? .03 : 0), 14); f.scale.set(h * .85, h, h * .5); f.castShadow = false; f.receiveShadow = false; f.userData.h = h; return f; });
  g.fire = t => F.forEach((f, i) => { const k = 1 + .13 * Math.sin(t * 7 + i * 2.1) + .07 * Math.sin(t * 13 + i); f.scale.y = f.userData.h * k; f.rotation.z = .08 * Math.sin(t * 5 + i * 1.7); });
  return g;
}
export function bunting(p, a, b, sag, n, colors, s = .085) {
  const A = V(...a), B = V(...b), at = t => A.clone().lerp(B, t).add(V(0, -sag * 4 * t * (1 - t), 0)), pts = []; for (let i = 0; i <= 14; i++) { const v = at(i / 14); pts.push([v.x, v.y, v.z]); } const g = G(p); tube(g, pts, .005, M(C.cream));
  const sh = new THREE.Shape(); sh.moveTo(-s / 2, 0); sh.lineTo(s / 2, 0); sh.lineTo(0, -s * 1.15); sh.lineTo(-s / 2, 0);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, v = at(t), d = at(t + .02).sub(at(t - .02)); const f = extrude(g, sh, .006, M(colors[i % colors.length]), v.x, v.y - .004, v.z, .002); f.rotation.z = Math.atan2(d.y, d.x); } return bake(g);
}
export function deer(s = 1) {
  const g = new THREE.Group(), B = M('#b08262'), D = M('#7d5a45'); egg(g, .1, .08, .17, B, 0, .25, 0); [[-.05, .1], [.05, .1], [-.05, -.1], [.05, -.1]].forEach(([x, z]) => { cyl(g, .018, .015, .2, B, x, .1, z, 10); ball(g, .02, D, x, .015, z); });
  const n = cyl(g, .038, .055, .17, B, 0, .35, .15, 14); n.rotation.x = .5; egg(g, .062, .062, .085, B, 0, .45, .215); egg(g, .04, .035, .045, M('#d9b394'), 0, .435, .28); ball(g, .02, Glow('#cf4a42', .5), 0, .45, .323); [-1, 1].forEach(q => { ball(g, .011, M('#33282c'), q * .045, .475, .262); const e = egg(g, .035, .016, .014, B, q * .075, .485, .175); e.rotation.z = q * .3;
    tube(g, [[q * .03, .5, .18], [q * .06, .58, .16], [q * .1, .65, .17]], .009, D, 14); tube(g, [[q * .055, .57, .163], [q * .03, .63, .18]], .008, D, 8); tube(g, [[q * .075, .61, .163], [q * .125, .61, .19]], .008, D, 8); });
  ball(g, .03, M(C.snow), 0, .29, -.17); const c = ring(g, .062, .014, M(C.berry), 0, .325, .125); c.rotation.x = PI / 2 + .5; g.scale.setScalar(s); return bake(g);
}
export function sleigh() {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.24, .06); s.bezierCurveTo(-.3, .18, -.31, .26, -.27, .32); s.bezierCurveTo(-.18, .32, -.12, .2, .0, .18); s.bezierCurveTo(.1, .17, .16, .24, .25, .26); s.bezierCurveTo(.27, .16, .2, .06, .14, .06); s.lineTo(-.24, .06);
  extrude(g, s, .22, M(C.berry, { roughness: .4 }), 0, 0, 0, .02); [-1, 1].forEach(q => { tube(g, [[-.3, .02, q * .11], [-.1, .005, q * .11], [.2, .005, q * .11], [.33, .05, q * .11], [.34, .13, q * .11], [.29, .15, q * .11]], .011, Gold(), 26); [-.15, .1].forEach(x => cyl(g, .009, .009, .07, Gold(), x, .035, q * .11, 8)); });
  bake(g); const S = put(g, peg({ h: .4, coat: C.berry, trim: C.snow, santa: true, beard: true, style: 'none' }), .02, .14, 0, PI / 2); S.userData.armR.rotation.set(-1.2, 0, .2); S.userData.armL.rotation.set(-1.2, 0, -.2);
  egg(g, .13, .15, .12, M(C.wood, { roughness: .95 }), -.17, .32, 0); put(g, gift(.1, .09, C.pineL, C.cream), -.17, .44, .02, .4); return g;
}
export function balloon(p, r, color, x, y, z, len = .3) { const g = G(p, x, y, z); egg(g, r, r * 1.18, r, Shiny(color)); add(g, new THREE.ConeGeometry(r * .16, r * .2, 10), Shiny(color), 0, -r * 1.24, 0); tube(g, [[0, -r * 1.3, 0], [.012, -r * 1.3 - len * .5, 0], [0, -r * 1.3 - len, 0]], .003, M(C.cream), 10); return bake(g); }
export function teddy(s = 1) { const g = new THREE.Group(), B = M('#c1946a', { roughness: 1 }), L = M('#ecd3b2', { roughness: 1 }), D = M('#3a2f3a', { roughness: .3 }); egg(g, .12, .13, .1, B, 0, .12, 0); egg(g, .08, .09, .03, L, 0, .115, .08); ball(g, .115, B, 0, .32, 0); [-1, 1].forEach(q => { ball(g, .042, B, q * .09, .41, 0); ball(g, .025, L, q * .09, .41, .025); ball(g, .014, D, q * .042, .345, .104); const a = egg(g, .038, .085, .038, B, q * .13, .2, .03); a.rotation.z = q * 1.9; egg(g, .048, .042, .07, B, q * .075, .03, .09); }); egg(g, .05, .04, .035, L, 0, .3, .1); ball(g, .016, D, 0, .318, .135); const t = ring(g, .08, .022, M(C.berry), 0, .235, .01); t.rotation.x = PI / 2; g.scale.setScalar(s); return bake(g); }

export const Ice = () => M('#eef6fb', { roughness: .22, metalness: .05, envMapIntensity: 1.3, emissive: '#a9c8dc', emissiveIntensity: .42 });
/* one arm of a snow crystal, pointing up, length 1 */
export function iceArm(p, r, fancy = true) { const m = Ice(), a = G(p), b = (x, y, l, w, rz) => { const q = box(a, w * r, l * r, .07 * r, m, x * r, y * r, 0, .03 * r); q.rotation.z = rz; return q; }; b(0, .5, 1, .075, 0);
  (fancy ? [[.42, .3], [.64, .27], [.84, .17]] : [[.6, .34]]).forEach(([y, l]) => [-1, 1].forEach(s => b(s * l * .42, y + l * .32, l, .06, -s * .92))); if (fancy) { const d = add(a, new THREE.OctahedronGeometry(.085 * r), m, 0, 1.04 * r, 0); d.scale.z = .6; } return bake(a); }
let flakeGeo; export function flake(r) { if (!flakeGeo) { const L = [], bar = (l, x, y, a, k) => { const g = new THREE.BoxGeometry(.1, l, .1); g.rotateZ(a); g.translate(x, y, 0); g.rotateZ(k * PI / 3); L.push(g); }; for (let k = 0; k < 6; k++) { bar(1, 0, .5, 0, k); [-1, 1].forEach(s => bar(.36, s * .15, .72, -s * .9, k)); } flakeGeo = mergeGeometries(L); } const m = new THREE.Mesh(flakeGeo, Ice()); m.scale.setScalar(r); const g = new THREE.Group(); g.add(m); return g; }

/* fluffy pine garland or wreath: hundreds of little needles along a curve */
export function fir(p, curve, n, r, seed = 2) {
  const g = new THREE.ConeGeometry(.011, r, 5), im = new THREE.InstancedMesh(g, M('#ffffff', { roughness: .9 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), rd = rng(seed), a = new THREE.Color(C.pine), b = new THREE.Color(C.pineL), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const t = (i + rd()) / n, P = curve.getPointAt(Math.min(1, t)), T = curve.getTangentAt(Math.min(1, t)), d = V(rd() - .5, rd() - .5, rd() - .5).cross(T).normalize().addScaledVector(T, .55).normalize(); q.setFromUnitVectors(V(0, 1, 0), d); m.compose(P.addScaledVector(d, r * .42), q, V(1, .7 + rd() * .5, 1)); im.setMatrixAt(i, m); im.setColorAt(i, c.copy(a).lerp(b, rd() * .8)); }
  im.castShadow = true; im.receiveShadow = true; p.add(im); return im;
}

/* ---------- particles that depend only on progress p (0…1), so any scene can be rewound ---------- */
export const U = { px: { value: 300 } };
export class Burst {
  constructor(p, n, colors, seed = 1, tail = 5) {
    const r = rng(seed * 7 + 3), N = n * tail, dir = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), lag = new Float32Array(N), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * PI * 2, s = Math.sqrt(1 - u * u), k = i % 3 ? .84 + r() * .2 : .48 + r() * .12, z = .75 + r() * .5; c.set(colors[i % 3 ? 0 : 1 % colors.length]); for (let j = 0; j < tail; j++) { const q = i * tail + j; dir.set([Math.cos(a) * s * k, u * k, Math.sin(a) * s * k * .6], q * 3); c.toArray(col, q * 3); sz[q] = z * (1 - j / tail * .72); lag[q] = j / tail; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dir, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('lag', new THREE.BufferAttribute(lag, 1)); g.boundingSphere = new THREE.Sphere(V(), 5);
    this.u = { p: { value: 0 }, R: { value: .3 }, s: { value: 1 }, px: U.px };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute float sz,lag;attribute vec3 color;varying vec3 c;varying float a;uniform float p,R,s,px;void main(){float t=max(0.,p-lag*.085*(1.+p));float e=1.-exp(-3.6*t);vec3 q=position*R*e;q.y-=.16*t*t*min(1.,R*3.);c=mix(color,vec3(1.,.97,.86),(1.-lag)*smoothstep(.3,.0,p)*.75);a=smoothstep(0.,.03,t)*(1.-smoothstep(.5,1.,p+lag*.2))*(1.-lag*.55);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=px*.036*s*sz*(1.-.3*p);}',
      fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float core=smoothstep(.62,.3,d),halo=pow(max(0.,1.-d),2.)*.45;gl_FragColor=vec4(c*(core+halo),core)*a;gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1./1.6));\n}' }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 4; p.add(this.m);
  }
  at(x, y, z, R, s = 1) { this.m.position.set(x, y, z); this.u.R.value = R; this.u.s.value = s; return this; }
  set p(v) { this.u.p.value = v; this.m.visible = v > .001 && v < .999; } get p() { return this.u.p.value; }
}
export class Confetti {
  constructor(p, n = 54, colors = [C.berry, C.gold, C.pineL, C.sky, C.rose, C.cream], seed = 4, spread = .75, top = 1.0) {
    const g = new THREE.PlaneGeometry(.032, .021); this.im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6 }), n); this.im.frustumCulled = false; this.im.visible = false; p.add(this.im);
    const r = rng(seed), c = new THREE.Color(); this.d = []; for (let i = 0; i < n; i++) { const a = r() * PI * 2, q = Math.sqrt(r()); this.d.push({ x: Math.cos(a) * q * spread, z: Math.sin(a) * q * spread * .8, y: top * (.72 + r() * .3), s: r() * .22, w: 4 + r() * 6, f: r() * 6, k: .8 + r() * .5 }); this.im.setColorAt(i, c.set(colors[i % colors.length])); }
    this._p = 0; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
  }
  set p(v) { this._p = v; this.im.visible = v > .001 && v < .999; if (!this.im.visible) return; this.d.forEach((d, i) => { const t = Math.max(0, v - d.s) / (1 - d.s), up = Math.min(1, t * 6), y = Math.max(.012, d.y * (1 - Math.pow(1 - up, 2)) * 1 - Math.max(0, t - .12) * d.y * 1.25 * d.k); this.e.set(t * d.w + d.f, t * d.w * .7, d.f); this.q.setFromEuler(this.e); const R = Math.min(1, t * 5); this.m.compose(V(d.x * R + Math.sin(t * 7 + d.f) * .03, y, d.z * R), this.q, V(1, 1, 1).multiplyScalar(t <= 0 ? 0 : v > .9 ? (1 - v) * 10 : 1)); this.im.setMatrixAt(i, this.m); }); this.im.instanceMatrix.needsUpdate = true; }
  get p() { return this._p; }
}
