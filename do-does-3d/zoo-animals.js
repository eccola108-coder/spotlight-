/* Cartoon animals for the zoo / sea decks (Spotlight 4 "am / is / are").
   Smooth bodies are lofts: an elliptical cross-section swept along a spine that can bend every frame
   (dolphin and whale tails beat, lizard tails curl, monkey tails sway). Eyes have lids that blink.
   createDolphin · createWhale · createLizard · createMonkey · createGiraffe — each returns
   { root, head, update(dt, t), act(name), say(sec), ... } like the kids from rig.js. */
import * as THREE from 'three';
import { PhysMat, LOW } from './quality.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const G = () => window.gsap;
const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const col = h => new THREE.Color(h);
function M(geo, mat, parent, p, r, s, keep = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; if (p) m.position.set(...p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); m.userData.keep = keep; parent.add(m); return m; }
function grp(parent, p, r) { const g = new THREE.Group(); if (p) g.position.set(...p); if (r) g.rotation.set(...r); parent && parent.add(g); return g; }
const SEG = (a, b) => LOW ? a : b;
const sphere = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, SEG(Math.ceil(w * .6), w), SEG(Math.ceil(h * .6), h));
const capsule = (r, l, rs = 16) => new THREE.CapsuleGeometry(r, l, SEG(4, 8), SEG(Math.ceil(rs * .6), rs));
const mat = (color, o = {}) => PhysMat(Object.assign({ color, roughness: .55 }, o));
const basic = color => new THREE.MeshBasicMaterial({ color });

/* ---------------- canvas textures ---------------- */
function canvasTex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
let SCALES = null;
function scaleBump() { if (SCALES) return SCALES;   // little round reptile scales (bump map)
  SCALES = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); const n = 16, s = w / n;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const cx = i * s + (j % 2 ? s / 2 : 0), cy = j * s; const g = x.createRadialGradient(cx, cy, 0, cx, cy, s * .62);
      g.addColorStop(0, '#fff'); g.addColorStop(.75, '#777'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, s * .62, 0, TAU); x.fill(); } }, [1, 1], false);
  return SCALES; }
/* giraffe coat: brown patches with cream lines (tileable Voronoi) */
const PATCH = new Map();
function giraffeTex(base = '#c9772b', line = '#fbecc8', n = 26, seed = 3) {
  const key = base + line + n; if (PATCH.has(key)) return PATCH.get(key);
  let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const W = 256, pts = Array.from({ length: n }, () => [rnd() * W, rnd() * W]), all = [];
  pts.forEach(([x, y]) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) all.push([x + a * W, y + b * W]); });
  const t = canvasTex(W, W, (x) => { const img = x.createImageData(W, W), B = col(base), L = col(line);
    const bc = [B.r, B.g, B.b].map(v => Math.round(THREE.ColorManagement.convertLinearToSRGB ? v : v)), lc = [L.r, L.g, L.b];
    const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], b8 = hexRGB(base), l8 = hexRGB(line);
    for (let y = 0; y < W; y++) for (let x2 = 0; x2 < W; x2++) { let d1 = 1e9, d2 = 1e9, k = 0;
      for (const p of all) { const dx = p[0] - x2, dy = p[1] - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; k = p; } else if (d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1), m = sstep(5, 9, e), sh = .9 + .1 * ((Math.floor(k[0] * 7 + k[1] * 3) % 5) / 4), i = (y * W + x2) * 4;
      for (let c = 0; c < 3; c++) img.data[i + c] = Math.round(l8[c] * (1 - m) + b8[c] * sh * m); img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0); void bc; void lc; });
  PATCH.set(key, t); return t;
}

/* =====================================================================
   Loft — a smooth body swept along z (tail at min z → nose at max z)
   keys: [[z, rx, ry, yc], …]   rx/ry: half width / half height, yc: centre lift
   ===================================================================== */
function cr(a, b, c, d, t) { const t2 = t * t, t3 = t2 * t; return .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); }
export class Loft {
  constructor(keys, o = {}) {
    const radial = o.radial || SEG(18, 30), rings = o.rings || SEG(40, 64), n = keys.length;
    const z0 = keys[0][0], z1 = keys[n - 1][0], L = z1 - z0, R = [];
    for (let i = 0; i < n - 1; i++) { const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
      const steps = Math.max(2, Math.round(rings * (k2[0] - k1[0]) / L));
      for (let s = 0; s < steps; s++) { const t = s / steps; R.push([0, 1, 2, 3].map(c => cr(k0[c] ?? 0, k1[c] ?? 0, k2[c] ?? 0, k3[c] ?? 0, t))); } }
    R.push(keys[n - 1].map((v, i) => v ?? 0)); while (R[R.length - 1].length < 4) R[R.length - 1].push(0);
    R.forEach(r => { r[1] = Math.max(.0015, r[1]); r[2] = Math.max(.0015, r[2]); r[3] = r[3] || 0; });
    this.R = R; this.N = R.length; this.radial = radial; this.z0 = z0; this.L = L; this.pivot = o.pivot ?? .5;
    this.u = R.map(r => (r[0] - z0) / L);
    // derivatives along z for analytic normals
    this.d = R.map((r, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(this.N - 1, i + 1)], dz = (b[0] - a[0]) || 1e-4; return [(b[1] - a[1]) / dz, (b[2] - a[2]) / dz, (b[3] - a[3]) / dz]; });
    const NV = this.N * radial + 2, pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), colA = new Float32Array(NV * 3), idx = [];
    const C = new THREE.Color(), cf = o.color;
    for (let i = 0; i < this.N; i++) for (let j = 0; j < radial; j++) { const th = -Math.PI / 2 + j / radial * TAU, v = i * radial + j;
      uv[v * 2] = this.u[i]; uv[v * 2 + 1] = j / radial;
      if (cf) cf(C, this.u[i], Math.sin(th), Math.cos(th), R[i][0]); else C.set(o.base || '#ffffff');
      colA[v * 3] = C.r; colA[v * 3 + 1] = C.g; colA[v * 3 + 2] = C.b;
      const j2 = (j + 1) % radial; if (i < this.N - 1) { const a = i * radial + j, b = i * radial + j2, c2 = (i + 1) * radial + j, d = (i + 1) * radial + j2; idx.push(a, c2, b, b, c2, d); } }
    const c0 = this.N * radial, c1 = c0 + 1;
    for (let j = 0; j < radial; j++) { const j2 = (j + 1) % radial; idx.push(c0, j2, j); idx.push(c1, (this.N - 1) * radial + j, (this.N - 1) * radial + j2); }
    if (cf) { cf(C, 0, 0, 1, R[0][0]); colA.set([C.r, C.g, C.b], c0 * 3); cf(C, 1, 0, 1, R[this.N - 1][0]); colA.set([C.r, C.g, C.b], c1 * 3); }
    else { C.set(o.base || '#ffffff'); colA.set([C.r, C.g, C.b], c0 * 3); colA.set([C.r, C.g, C.b], c1 * 3); }
    uv.set([0, .5], c0 * 2); uv.set([1, .5], c1 * 2);
    const g = this.geo = new THREE.BufferGeometry(); g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(colA, 3));
    this.P = R.map(() => new THREE.Vector3()); this.F = R.map(() => ({ r: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, 1) }));
    this.att = []; this.bend(null, null, true);
    g.computeBoundingSphere(); g.boundingSphere.radius *= 1.6;
  }
  /* yaw(u), pitch(u): absolute angle of the spine at u (radians); null = straight */
  bend(yaw, pitch, force = false) {
    if (!yaw && !pitch && !force && this.straight) return; this.straight = !yaw && !pitch;
    const { N, R, P, F } = this, p = Math.round(this.pivot * (N - 1));
    const ang = i => [yaw ? yaw(this.u[i]) : 0, pitch ? pitch(this.u[i]) : 0];
    const A = R.map((_, i) => ang(i));
    const dir = (y, pt, out) => out.set(Math.sin(y) * Math.cos(pt), Math.sin(pt), Math.cos(y) * Math.cos(pt));
    const tmp = new THREE.Vector3();
    P[p].set(0, 0, R[p][0]);
    for (let i = p + 1; i < N; i++) { dir((A[i][0] + A[i - 1][0]) / 2, (A[i][1] + A[i - 1][1]) / 2, tmp); P[i].copy(P[i - 1]).addScaledVector(tmp, R[i][0] - R[i - 1][0]); }
    for (let i = p - 1; i >= 0; i--) { dir((A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2, tmp); P[i].copy(P[i + 1]).addScaledVector(tmp, -(R[i + 1][0] - R[i][0])); }
    for (let i = 0; i < N; i++) { const [y, pt] = A[i], fr = F[i]; dir(y, pt, fr.f); fr.r.set(Math.cos(y), 0, -Math.sin(y)); fr.up.crossVectors(fr.f, fr.r); }
    const pos = this.geo.attributes.position.array, nor = this.geo.attributes.normal.array, rad = this.radial, n = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const [, rx, ry, yc] = R[i], [drx, dry, dyc] = this.d[i], { r, up, f } = F[i], c = P[i];
      for (let j = 0; j < rad; j++) { const th = -Math.PI / 2 + j / rad * TAU, cs = Math.cos(th), sn = Math.sin(th), v = (i * rad + j) * 3, lx = rx * cs, ly = ry * sn + yc;
        pos[v] = c.x + r.x * lx + up.x * ly; pos[v + 1] = c.y + r.y * lx + up.y * ly; pos[v + 2] = c.z + r.z * lx + up.z * ly;
        const nx = ry * cs, ny = rx * sn, nz = -rx * sn * (dry * sn + dyc) - ry * drx * cs * cs;
        n.set(0, 0, 0).addScaledVector(r, nx).addScaledVector(up, ny).addScaledVector(f, nz).normalize(); nor[v] = n.x; nor[v + 1] = n.y; nor[v + 2] = n.z; } }
    const c0 = N * rad * 3, c1 = c0 + 3, a = P[0], b = P[N - 1];
    pos[c0] = a.x + F[0].up.x * R[0][3]; pos[c0 + 1] = a.y + F[0].up.y * R[0][3]; pos[c0 + 2] = a.z + F[0].up.z * R[0][3]; nor[c0] = -F[0].f.x; nor[c0 + 1] = -F[0].f.y; nor[c0 + 2] = -F[0].f.z;
    pos[c1] = b.x + F[N - 1].up.x * R[N - 1][3]; pos[c1 + 1] = b.y + F[N - 1].up.y * R[N - 1][3]; pos[c1 + 2] = b.z + F[N - 1].up.z * R[N - 1][3]; nor[c1] = F[N - 1].f.x; nor[c1 + 1] = F[N - 1].f.y; nor[c1 + 2] = F[N - 1].f.z;
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    this.att.forEach(a2 => this.place(a2));
  }
  /* spine frame at u (interpolated) */
  frame(u, out = { p: new THREE.Vector3(), r: new THREE.Vector3(), up: new THREE.Vector3(), f: new THREE.Vector3(), rx: 0, ry: 0, yc: 0 }) {
    const x = Math.min(this.N - 1.0001, Math.max(0, this.u.findIndex(v => v >= u) - 1 + 0)); let i = Math.max(0, Math.floor(x));
    while (i < this.N - 2 && this.u[i + 1] < u) i++; while (i > 0 && this.u[i] > u) i--;
    const t = Math.min(1, Math.max(0, (u - this.u[i]) / ((this.u[i + 1] - this.u[i]) || 1))), A = this.F[i], B = this.F[i + 1];
    out.p.lerpVectors(this.P[i], this.P[i + 1], t); out.r.lerpVectors(A.r, B.r, t).normalize(); out.up.lerpVectors(A.up, B.up, t).normalize(); out.f.lerpVectors(A.f, B.f, t).normalize();
    out.rx = this.R[i][1] * (1 - t) + this.R[i + 1][1] * t; out.ry = this.R[i][2] * (1 - t) + this.R[i + 1][2] * t; out.yc = this.R[i][3] * (1 - t) + this.R[i + 1][3] * t; return out;
  }
  /* keep obj glued to the body at u, offset (x right, y up, z forward) in the local spine frame */
  attach(obj, u, off = [0, 0, 0]) { const a = { obj, u, off, q0: obj.quaternion.clone(), fr: undefined }; this.att.push(a); this.place(a); return obj; }
  place(a) { const f = a.fr = this.frame(a.u, a.fr), [x, y, z] = a.off, o = a.obj;
    o.position.copy(f.p).addScaledVector(f.r, x).addScaledVector(f.up, y + f.yc).addScaledVector(f.f, z);
    const m = new THREE.Matrix4().makeBasis(f.r, f.up, f.f); o.quaternion.setFromRotationMatrix(m).multiply(a.q0); }
  /* point on the surface at u, angle th (0 = right side, π/2 = top) */
  uOf(z) { return (z - this.z0) / this.L; }
  /* a point on the surface at z, angle th (0 = right side, π/2 = top), relative to the body frame glued at zRef */
  local(zRef, z, th, lift = 0) { const f = this.frame(this.uOf(z)), f0 = this.frame(this.uOf(zRef)); return [(f.rx + lift) * Math.cos(th), (f.ry + lift) * Math.sin(th) + f.yc - f0.yc, z - zRef]; }
  surf(u, th, lift = 0) { const f = this.frame(u); return [(f.rx + lift) * Math.cos(th), (f.ry + lift) * Math.sin(th), 0]; }
}

/* ---------------- a cartoon eye: white, iris, pupil, two sparkles, a lid that blinks ---------------- */
function makeEye(r, o = {}) {
  const g = new THREE.Group(), lidMat = o.lid || mat('#888888');
  M(sphere(r, 28, 20), mat(o.white || '#ffffff', { roughness: .15, clearcoat: 1 }), g, [0, 0, 0]);
  const ik = o.irisK || .66, z0 = r * Math.sqrt(1 - ik * ik) * .97;
  const iris = M(sphere(r * ik, 24, 16), mat(o.iris || '#3b2416', { roughness: .25, clearcoat: 1 }), g, [0, 0, z0], null, [1, 1, .5]);
  M(sphere(r * ik * .56, 18, 12), mat('#05060a', { roughness: .1, clearcoat: 1 }), g, [0, 0, z0 + r * ik * .24], null, [1, 1, .5]);
  M(sphere(r * .2, 10, 8), basic('#ffffff'), g, [r * ik * .38, r * ik * .42, z0 + r * ik * .5]).castShadow = false;
  M(sphere(r * .09, 8, 6), basic('#ffffff'), g, [-r * ik * .32, -r * ik * .3, z0 + r * ik * .5]).castShadow = false;
  if (o.white === null) g.children[0].visible = false;
  const lid = M(new THREE.SphereGeometry(r * 1.08, SEG(16, 26), SEG(8, 12), 0, TAU, 0, Math.PI / 2), lidMat, g, [0, 0, 0]);
  lid.material = lidMat; lid.material.side = THREE.DoubleSide;
  const api = { g, r, iris, lid, open: o.open ?? -.75, closed: 1.62, k: 0,
    set(v) { api.k = v; lid.visible = v > .03; lid.rotation.x = api.open + (api.closed - api.open) * v; } };
  api.set(0); return api;
}
/* blinks every few seconds; sleepy() keeps them shut */
function blinker(eyes) { let next = 1 + Math.random() * 3, t0 = -1, shut = 0;
  return { update(dt, t) { if (shut) { eyes.forEach(e => e.set(Math.min(1, e.k + dt * 4))); return; }
      if (t > next && t0 < 0) t0 = t; if (t0 >= 0) { const p = (t - t0) / .18, v = p < 1 ? p : Math.max(0, 2 - p); eyes.forEach(e => e.set(v)); if (p >= 2) { t0 = -1; next = t + 2 + Math.random() * 3; } } },
    shut(v) { shut = v; if (!v) eyes.forEach(e => e.set(0)); }, squint(v) { eyes.forEach(e => { e.open = -.75 + v; e.set(e.k); }); } };
}
/* a smile drawn as a thin tube through points */
function smile(parent, pts, r, m) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); return M(new THREE.TubeGeometry(c, 20, r, 6), m, parent); }
function fin(shape, depth, bevel, m) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: SEG(2, 4), curveSegments: SEG(8, 16) }); g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return new THREE.Mesh(g, m); }
const shape = draw => { const s = new THREE.Shape(); draw(s); return s; };
function talker() { let k = 0; return { say(s) { k = Math.max(k, s); }, step(dt) { if (k > 0) k -= dt; return k > 0; } }; }

/* =====================================================================
   DOLPHIN  (≈1.9 m long, nose → +z). st.swim (0..1) = tail beat
   ===================================================================== */
/* put a face part on the body surface: returns position in the head group's frame (head glued at zH) */
const onBody = (loft, zH, z, th, lift = 0) => loft.local(zH, z, th, lift);
function eyeOn(loft, head, zH, z, th, sx, e, sink = .35, look = .45, tilt = 0) {
  const p = onBody(loft, zH, z, th, -e.r * sink); e.g.position.set(sx * p[0], p[1], p[2]); e.g.rotation.order = 'YXZ'; e.g.rotation.set(-th * .7 - tilt, sx * (Math.PI / 2 - look), 0); head.add(e.g); return e; }
function mouthOn(loft, head, zH, pts, sx, r, m) { return smile(head, pts.map(([z, th, lift]) => { const p = onBody(loft, zH, z, th, lift ?? r * .4); return [sx * p[0], p[1], p[2]]; }), r, m); }
const flukeShape = () => shape(s => { s.moveTo(0, .07); s.bezierCurveTo(.1, .07, .26, .0, .33, -.17); s.quadraticCurveTo(.33, -.25, .27, -.25); s.bezierCurveTo(.2, -.2, .1, -.17, .04, -.2); s.quadraticCurveTo(0, -.15, -.04, -.2); s.bezierCurveTo(-.1, -.17, -.2, -.2, -.27, -.25); s.quadraticCurveTo(-.33, -.25, -.33, -.17); s.bezierCurveTo(-.26, 0, -.1, .07, 0, .07); });

export function createDolphin(o = {}) {
  const root = new THREE.Group(), body = grp(root);
  const back = col(o.back || '#2f7fd8'), side = col(o.side || '#86bdf0'), belly = col(o.belly || '#f4f8ff');
  const loft = new Loft([[-1, .02, .032, 0], [-.93, .036, .062, 0], [-.62, .078, .125, 0], [-.25, .162, .2, 0], [.1, .205, .226, 0], [.38, .192, .204, .012], [.56, .16, .178, .03], [.67, .12, .13, .018], [.75, .078, .074, -.018], [.84, .052, .047, -.028], [.9, .03, .028, -.03], [.925, .006, .006, -.03]],
    { pivot: .55, rings: SEG(46, 72), color: (c, u, s) => { c.copy(belly).lerp(side, sstep(-.6, -.12, s)).lerp(back, sstep(-.1, .5, s)); if (u > .86 && s < 0) c.lerp(belly, .7); } });
  const skin = PhysMat({ vertexColors: true, roughness: .36, clearcoat: .4, clearcoatRoughness: .3 });
  M(loft.geo, skin, body).frustumCulled = false;
  const finMat = mat(o.back || '#2f7fd8', { roughness: .36, clearcoat: .4 });
  const fluke = fin(flukeShape(), .024, .012, finMat); fluke.geometry.rotateX(Math.PI / 2); fluke.castShadow = true; fluke.userData.keep = true; body.add(fluke); loft.attach(fluke, 0, [0, 0, .045]);
  const dorsal = fin(shape(s => { s.moveTo(.17, -.04); s.quadraticCurveTo(.03, .19, -.14, .26); s.quadraticCurveTo(-.09, .12, -.21, -.04); s.lineTo(.17, -.04); }), .032, .012, finMat);
  dorsal.geometry.rotateY(-Math.PI / 2); dorsal.castShadow = true; dorsal.userData.keep = true; body.add(dorsal); loft.attach(dorsal, loft.uOf(-.12), [0, .19, 0]);
  const flips = [-1, 1].map(sx => { const g = grp(body); const m = M(sphere(1, 20, 14), finMat, g, [sx * .1, -.01, -.05], [0, sx * .55, sx * -.6], [.14, .022, .062]); m.userData.keep = true; loft.attach(g, loft.uOf(.3), [sx * .14, -.1, 0]); return g; });
  const zH = .62, head = grp(body); loft.attach(head, loft.uOf(zH), [0, 0, 0]);
  const lid = mat(o.back || '#2f7fd8', { roughness: .4 });
  const eyes = [-1, 1].map(sx => eyeOn(loft, head, zH, .58, .3, sx, makeEye(.036, { iris: '#101a2e', irisK: .82, lid, open: -1.15 }), .3, .5));
  const lineM = mat('#173663', { roughness: .45 });
  [-1, 1].forEach(sx => mouthOn(loft, head, zH, [[.915, -.5], [.86, -.55], [.78, -.5], [.7, -.42], [.65, -.25], [.635, -.12]], sx, .0055, lineM));
  M(sphere(.017, 10, 8), mat('#16305a'), head, onBody(loft, zH, .42, Math.PI / 2, -.004), null, [1, .35, .7]);
  const blink = blinker(eyes), tk = talker();
  const st = { swim: o.swim ?? 1, ph: Math.random() * 9, amp: .16, nod: 0 };
  return { root, body, head, loft, eyes, st, dolphin: true, say(s) { tk.say(s); }, lookAt() {},
    update(dt, t) { st.ph += dt * (3 + st.swim * 5); const A = st.amp * st.swim;
      loft.bend(null, u => A * Math.sin(st.ph - u * 5.2) * Math.pow(1 - u, 1.6) + st.nod * sstep(.7, .9, u));
      flips.forEach((f, i) => f.rotation.z = (i ? -1 : 1) * Math.sin(st.ph * .5) * .12); blink.update(dt, t); },
    blink };
}

/* =====================================================================
   WHALE  (≈4.1 m, friendly blue, pleated belly, rosy cheeks)
   ===================================================================== */
export function createWhale(o = {}) {
  const root = new THREE.Group(), body = grp(root);
  const back = col(o.back || '#3568d4'), belly = col('#e8f0fc'), groove = col('#c3d5f2');
  const loft = new Loft([[-2.05, .04, .06, 0], [-1.9, .09, .14, 0], [-1.45, .2, .3, 0], [-.75, .5, .56, 0], [0, .74, .74, 0], [.7, .8, .76, .02], [1.3, .76, .72, 0], [1.72, .62, .6, -.04], [1.95, .4, .38, -.07], [2.04, .14, .14, -.08], [2.06, .01, .01, -.08]],
    { pivot: .62, rings: SEG(50, 80), radial: SEG(22, 36), color: (c, u, s, cs) => { c.copy(belly).lerp(back, sstep(-.5, -.12, s));
      if (s < -.42 && u > .5) { const a = Math.atan2(s, cs), b = Math.abs(Math.sin(a * 14)); if (b > .82) c.copy(groove); } } });
  M(loft.geo, PhysMat({ vertexColors: true, roughness: .42, clearcoat: .3, clearcoatRoughness: .4 }), body).frustumCulled = false;
  const finMat = mat(o.back || '#3568d4', { roughness: .4, clearcoat: .3 });
  const fluke = fin(flukeShape(), .024, .012, finMat); fluke.geometry.rotateX(Math.PI / 2); fluke.geometry.scale(3.3, 3.3, 3.3); fluke.castShadow = true; fluke.userData.keep = true; body.add(fluke); loft.attach(fluke, 0, [0, 0, .14]);
  const flips = [-1, 1].map(sx => { const g = grp(body); const f = M(sphere(1, 24, 16), finMat, g, [sx * .42, 0, -.08], [0, sx * .4, sx * -.55], [.55, .07, .2]); f.userData.keep = true; loft.attach(g, loft.uOf(.55), [sx * .6, -.42, 0]); return g; });
  const zH = 1.3, head = grp(body); loft.attach(head, loft.uOf(zH), [0, 0, 0]);
  const lid = mat(o.back || '#3568d4', { roughness: .4 });
  const eyes = [-1, 1].map(sx => eyeOn(loft, head, zH, 1.32, -.02, sx, makeEye(.12, { iris: '#0f1c38', irisK: .72, lid, open: -1.1 }), .4, .55));
  [-1, 1].forEach(sx => { const p = onBody(loft, zH, 1.58, -.32, .006), m = M(new THREE.CircleGeometry(.12, 24), new THREE.MeshBasicMaterial({ color: '#ff8fb1', transparent: true, opacity: .55, depthWrite: false }), head, [sx * p[0], p[1], p[2]]);
    m.rotation.order = 'YXZ'; m.rotation.set(.3, sx * 1.15, 0); m.castShadow = false; });
  const lineM = mat('#1d3a78', { roughness: .4 });
  [-1, 1].forEach(sx => mouthOn(loft, head, zH, [[2.02, -.62], [1.9, -.56], [1.7, -.5], [1.45, -.44], [1.22, -.38], [1.1, -.26]], sx, .017, lineM));
  const hole = grp(body); loft.attach(hole, loft.uOf(1.0), [0, .76, 0]); M(sphere(.07, 12, 8), mat('#1b2f5e'), hole, [0, 0, 0], null, [1, .3, .6]);
  const blink = blinker(eyes), tk = talker(), st = { swim: o.swim ?? .6, ph: 0, amp: .12, nod: 0 };
  return { root, body, head, hole, loft, eyes, st, whale: true, say(s) { tk.say(s); }, lookAt() {},
    update(dt, t) { st.ph += dt * (1.6 + st.swim * 2.4); const A = st.amp * (.4 + st.swim);
      loft.bend(null, u => A * Math.sin(st.ph - u * 4.2) * Math.pow(1 - u, 1.8) + st.nod * sstep(.7, .95, u));
      flips.forEach((f, i) => f.rotation.x = Math.sin(st.ph * .7 + i) * .18); blink.update(dt, t); },
    blink };
}

/* =====================================================================
   LIZARD  (≈0.95 m with the tail, sits on a rock, bobs its head, flicks its tongue)
   ===================================================================== */
export function createLizard(o = {}) {
  const root = new THREE.Group(), body = grp(root);
  const back = col(o.back || '#3fae49'), belly = col(o.belly || '#e2fbb0'), spot = col(o.spot || '#fde047');
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const loft = new Loft([[-1.0, .004, .004, 0], [-.85, .013, .012, 0], [-.6, .028, .026, 0], [-.36, .048, .042, .004], [-.2, .08, .062, .01], [0, .102, .076, .014], [.18, .094, .07, .014], [.3, .062, .056, .018], [.4, .07, .062, .026], [.49, .072, .06, .026], [.58, .054, .042, .016], [.645, .03, .024, .008], [.675, .006, .006, .006]],
    { pivot: .62, rings: SEG(56, 90), radial: SEG(16, 26), color: (c, u, s, cs) => { c.copy(belly).lerp(back, sstep(-.55, -.15, s));
      if (s > -.1 && u > .25 && u < .84) { const a = Math.round(u * 46), b = Math.round((Math.atan2(s, cs) + 4) * 3.2), h = hash(a, b); if (h > .72 && Math.abs(u * 46 - a) < .34) c.lerp(spot, .9); } } });
  const skin = PhysMat({ vertexColors: true, roughness: .55, clearcoat: .15, clearcoatRoughness: .5 });
  skin.bumpMap = scaleBump().clone(); skin.bumpMap.repeat.set(70, 8); skin.bumpMap.needsUpdate = true; skin.bumpScale = LOW ? .6 : 1;
  M(loft.geo, skin, body).frustumCulled = false;
  const limbM = mat(o.back || '#3fae49', { roughness: .5, clearcoat: .2 }), toeM = mat(o.toe || o.back || '#3fae49', { roughness: .5 });
  /* legs: thigh slopes out and down, shin down to a flat foot with five splayed toes */
  const legs = [[.15, 1], [.15, -1], [-.2, 1], [-.2, -1]].map(([z, sx]) => { const sh = grp(body); const fr = loft.frame(loft.uOf(z)); loft.attach(sh, loft.uOf(z), [sx * fr.rx * .6, -fr.ry * .5, 0]);
    const front = z > 0, up = grp(sh); M(new THREE.CylinderGeometry(.017, .025, .075, 12), limbM, up, [sx * .034, -.022, 0], [0, 0, sx * 1.0]);
    const knee = grp(up, [sx * .066, -.044, 0]); M(sphere(.0195, 12, 10), limbM, knee); M(new THREE.CylinderGeometry(.014, .0185, .06, 12), limbM, knee, [0, -.03, front ? .008 : -.008], [front ? .25 : -.25, 0, 0]);
    const foot = grp(knee, [0, -.062, front ? .016 : -.016]); M(sphere(.024, 12, 8), limbM, foot, [0, 0, .008], null, [1, .45, 1.2]);
    for (let k = 0; k < 5; k++) { const a = (k - 2) * .42 + (front ? 0 : 0); const t = M(capsule(.0062, .03, 6), toeM, foot, [Math.sin(a) * .03, -.004, .008 + Math.cos(a) * .03], [Math.PI / 2, 0, -a]); t.castShadow = false;
      M(sphere(.0085, 8, 6), toeM, foot, [Math.sin(a) * .048, -.004, .008 + Math.cos(a) * .048], null, [1, .7, 1]).castShadow = false; }
    return { sh, up, knee, foot, sx, front }; });
  const zH = .5, head = grp(body); loft.attach(head, loft.uOf(zH), [0, 0, 0]);
  /* eye turrets: a bump of skin with a round eye */
  const eyes = [-1, 1].map(sx => { const p = onBody(loft, zH, .5, .55, -.012), tur = grp(head, [sx * p[0], p[1], p[2]]); M(sphere(.03, 18, 14), limbM, tur, [0, 0, 0], null, [1, .95, 1.05]);
    const e = makeEye(.026, { iris: o.iris || '#d97706', irisK: .78, lid: limbM, open: -.95 }); tur.add(e.g); e.g.position.set(sx * .012, .008, .006); e.g.rotation.order = 'YXZ'; e.g.rotation.set(-.25, sx * 1.05, 0); return e; });
  const lineM = mat('#14532d', { roughness: .5 });
  [-1, 1].forEach(sx => mouthOn(loft, head, zH, [[.668, -.3], [.64, -.32], [.6, -.3], [.55, -.25], [.51, -.12], [.505, -.02]], sx, .0032, lineM));
  [-1, 1].forEach(sx => { const p = onBody(loft, zH, .645, .45, -.002); M(sphere(.0045, 6, 6), mat('#052e16'), head, [sx * p[0] * .7, p[1], p[2]]).castShadow = false; });
  /* tongue: forked, hidden in the mouth */
  const tongue = grp(head, [0, onBody(loft, zH, .665, -.2)[1], .155]); const tm = mat('#f43f5e', { roughness: .35, clearcoat: .6 });
  M(capsule(.0055, .07, 6), tm, tongue, [0, 0, .04], [Math.PI / 2, 0, 0]); [-1, 1].forEach(sx => { const f = M(capsule(.004, .02, 6), tm, tongue, [sx * .006, 0, .085]); f.rotation.set(Math.PI / 2, 0, 0); f.rotation.y = sx * .45; });
  tongue.scale.set(1, 1, .01); tongue.visible = false;
  /* sunglasses for the "sitting in the sun" gag */
  const ep = onBody(loft, zH, .5, .55, .02), shades = grp(head, [0, ep[1] + .005, ep[2] + .028]); const lens = mat('#0b1020', { roughness: .05, clearcoat: 1, metalness: .4 }), frameM = mat(o.shades || '#ef4444', { roughness: .3, clearcoat: .8 });
  [-1, 1].forEach(sx => { const g = grp(shades, [sx * (ep[0] + .006), 0, 0], [0, sx * .7, 0]); M(new THREE.CylinderGeometry(.03, .03, .008, 24), lens, g, [0, 0, 0], [Math.PI / 2, 0, 0]); M(new THREE.TorusGeometry(.03, .0055, 6, 24), frameM, g, [0, 0, .004]); });
  M(capsule(.004, ep[0] * 1.2, 6), frameM, shades, [0, .01, .012], [0, 0, Math.PI / 2]); shades.visible = false; shades.userData.y = shades.position.y;
  const blink = blinker(eyes), tk = talker();
  const st = { curl: o.curl ?? 1, sway: 0, nod: 0, push: 0, ph: Math.random() * 9 };
  return { root, body, head, loft, eyes, tongue, shades, st, lizard: true, say(s) { tk.say(s); }, lookAt() {},
    flick() { const g = G(); if (!g) return; tongue.visible = true; g.killTweensOf(tongue.scale); g.timeline().to(tongue.scale, { z: 1, duration: .08 }).to(tongue.scale, { z: .7, duration: .06 }).to(tongue.scale, { z: 1, duration: .06 }).to(tongue.scale, { z: .01, duration: .1, onComplete: () => { tongue.visible = false; } }); },
    pushups(n = 3) { const g = G(); if (!g) return; const tl = g.timeline(); for (let i = 0; i < n; i++) tl.to(st, { push: 1, duration: .16, ease: 'power2.out' }).to(st, { push: 0, duration: .2, ease: 'power2.in' }); return tl; },
    glasses(on = true) { const g = G(), y0 = shades.userData.y; shades.visible = true; if (!g) { shades.visible = on; return; }
      g.killTweensOf(shades.position); if (on) g.fromTo(shades.position, { y: y0 + .35 }, { y: y0, duration: .55, ease: 'bounce.out' }); else g.to(shades.position, { y: y0 + .35, duration: .3, onComplete: () => { shades.visible = false; } }); },
    update(dt, t) { st.ph += dt; const sway = Math.sin(st.ph * 1.3) * .25 + st.sway, sd = o.side || 1;
      loft.bend(u => st.curl * (u < .55 ? -Math.pow((.55 - u) / .55, 1.3) * 2.2 * sd + Math.sin(st.ph * 2 - u * 6) * .08 * (1 - u) : 0) + (u < .55 ? sway * (.55 - u) : 0),
        u => sstep(.72, .79, u) * (st.nod + st.push * .25 + Math.sin(st.ph * .7) * .04) + sstep(.5, .7, u) * st.push * .2);
      legs.forEach(l => { const k = l.front ? st.push : 0; l.up.rotation.z = l.sx * (k * .3); l.knee.rotation.z = l.sx * (-k * .25); });
      body.position.y = st.push * .04; blink.update(dt, t); if (tk.step(dt)) head.rotation.x = Math.sin(t * 22) * .03; },
    blink };
}

/* =====================================================================
   MONKEY  (≈0.75 m standing). Poses: stand / sit / hang. Acts: laugh · clap · juggle · scratch · flip · wave · slip · eat
   ===================================================================== */
export function createMonkey(o = {}) {
  const root = new THREE.Group(), rig = grp(root);
  const fur = mat(o.fur || '#8a5531', { roughness: .85, sheen: 1, sheenRoughness: .5, sheenColor: col(o.sheen || '#e0a873') });
  const face = mat(o.face || '#f3cfa5', { roughness: .6, sheen: .3 }), dark = mat('#2a160c', { roughness: .4 });
  const hips = grp(rig, [0, .34, 0]);
  M(sphere(.19), fur, hips, [0, .1, 0], null, [1, 1.18, .92]); M(sphere(.14), face, hips, [0, .08, .095], null, [1, 1.2, .62]);
  const chest = grp(hips, [0, .25, 0]);
  const head = grp(chest, [0, .14, .01]);
  M(sphere(.2, 32, 24), fur, head, [0, .02, 0], null, [1.05, 1, 1]);
  M(sphere(.088, 24, 18), face, head, [-.058, .035, .118], null, [1, 1.12, .6]); M(sphere(.088, 24, 18), face, head, [.058, .035, .118], null, [1, 1.12, .6]);
  M(sphere(.12, 26, 18), face, head, [0, -.065, .12], null, [1.15, .82, .78]);
  [-1, 1].forEach(sx => { M(sphere(.008, 8, 6), dark, head, [sx * .02, -.03, .215]).castShadow = false;
    const ear = grp(head, [sx * .205, .035, -.01], [0, sx * .35, 0]); M(sphere(.064, 18, 14), fur, ear, [0, 0, 0], null, [.4, .95, .95]); M(sphere(.045, 16, 12), face, ear, [sx * .018, 0, .008], null, [.3, .9, .9]); });
  for (let i = 0; i < 3; i++) M(new THREE.ConeGeometry(.028, .075, 10), fur, head, [(i - 1) * .035, .205, .03 - Math.abs(i - 1) * .015], [0.25, 0, (1 - i) * .45]);
  const eyes = [-1, 1].map(sx => { const e = makeEye(.042, { iris: '#5b3416', lid: face, open: -.85 }); head.add(e.g); e.g.position.set(sx * .058, .045, .158); e.g.rotation.set(0, sx * .18, 0); return e; });
  const brows = [-1, 1].map(sx => { const b = M(capsule(.009, .04, 6), dark, head, [sx * .06, .108, .17], [0, 0, Math.PI / 2 - sx * .18]); b.castShadow = false; return b; });
  const mouth = grp(head, [0, -.09, .2]);
  const smileM = smile(mouth, [[-.05, .012, -.012], [-.025, -.006, 0], [0, -.01, .004], [.025, -.006, 0], [.05, .012, -.012]], .0065, mat('#5b1d1d', { roughness: .4 }));
  const open = grp(mouth, [0, -.008, -.004]); M(sphere(.042, 18, 12), mat('#7f1d1d', { roughness: .5 }), open, [0, 0, 0], null, [1.2, .9, .35]);
  M(sphere(.024, 12, 8), mat('#fb7185', { roughness: .5 }), open, [0, -.018, .006], null, [1.2, .6, .4]); M(capsule(.006, .05, 6), mat('#ffffff', { roughness: .2 }), open, [0, .026, .008], [0, 0, Math.PI / 2], [1, 1, .6]);
  open.scale.setScalar(.001); open.visible = false;
  /* arms and legs: shoulder → elbow → hand */
  const limb = (parent, p, r1, l1, r2, l2, endR, endS) => { const a = grp(parent, p); M(capsule(r1, l1, 12), fur, a, [0, -l1 / 2 - .01, 0]);
    const b = grp(a, [0, -l1 - .03, 0]); M(capsule(r2, l2, 12), fur, b, [0, -l2 / 2 - .01, 0]); const h = grp(b, [0, -l2 - .04, 0]); M(sphere(endR, 16, 12), face, h, [0, 0, 0], null, endS); return { a, b, h }; };
  const arms = [-1, 1].map(sx => { const L = limb(chest, [sx * .15, .03, 0], .042, .15, .038, .14, .048, [1, 1.1, .85]); M(capsule(.014, .03, 6), face, L.h, [sx * -.035, .0, .025], [.5, 0, sx * .5]); return L; });
  const legs = [-1, 1].map(sx => limb(hips, [sx * .1, .0, .02], .05, .1, .045, .1, .055, [1, .6, 1.5]));
  legs.forEach(L => L.h.children[0].position.z = .03);
  /* tail: a thin loft that curls */
  const tailL = new Loft([[0, .012, .012], [.15, .02, .02], [.45, .026, .026], [.6, .03, .03]], { pivot: 1, rings: SEG(26, 40), radial: SEG(8, 12), base: o.fur || '#8a5531' });
  const tailG = grp(hips, [0, .04, -.14]); const tail = M(tailL.geo, PhysMat({ vertexColors: true, roughness: .85 }), tailG, [0, 0, -.6]); tail.frustumCulled = false;
  const POSE = {
    stand: { hips: [0, 0, 0], chest: [.05, 0, 0], head: [0, 0, 0], armL: [.1, 0, .25], armR: [.1, 0, -.25], elL: [-.3, 0, 0], elR: [-.3, 0, 0], legL: [0, 0, .05], legR: [0, 0, -.05], knL: [.1, 0, 0], knR: [.1, 0, 0], y: 0 },
    sit: { hips: [0, 0, 0], chest: [.1, 0, 0], head: [0, 0, 0], armL: [-.5, 0, .2], armR: [-.5, 0, -.2], elL: [-.9, 0, 0], elR: [-.9, 0, 0], legL: [-1.5, 0, .35], legR: [-1.5, 0, -.35], knL: [1.3, 0, 0], knR: [1.3, 0, 0], y: -.16 },
    swing: { hips: [0, 0, 0], chest: [.05, 0, 0], head: [0, 0, 0], armL: [-.15, 0, 2.1], armR: [-.15, 0, -2.1], elL: [0, 0, -.25], elR: [0, 0, .25], legL: [-1.5, 0, .3], legR: [-1.5, 0, -.3], knL: [1.5, 0, 0], knR: [1.5, 0, 0], y: -.16 },
    hang: { hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], armL: [0, 0, 2.9], armR: [-.1, 0, -.4], elL: [0, 0, 0], elR: [-.6, 0, 0], legL: [-.6, 0, .25], legR: [-.3, 0, -.3], knL: [.9, 0, 0], knR: [.5, 0, 0], y: 0 }
  };
  const B = { hips, chest, head, armL: arms[1].a, armR: arms[0].a, elL: arms[1].b, elR: arms[0].b, legL: legs[1].a, legR: legs[0].a, knL: legs[1].b, knR: legs[0].b };
  let cur = POSE.stand;
  function setPose(name, dur = 0) { const P = typeof name === 'string' ? POSE[name] : name; cur = P; const g = G();
    for (const k in B) { const v = P[k] || [0, 0, 0]; if (!dur || !g) B[k].rotation.set(...v); else g.to(B[k].rotation, { x: v[0], y: v[1], z: v[2], duration: dur, ease: 'power2.inOut', overwrite: 'auto' }); }
    if (!dur || !g) rig.position.y = P.y; else g.to(rig.position, { y: P.y, duration: dur, overwrite: 'auto' }); }
  const R = (k, v, d = .25, e = 'power2.inOut') => [B[k].rotation, Object.assign({ duration: d, ease: e }, v)];
  function back(tl, d = .4) { for (const k in B) { const v = cur[k] || [0, 0, 0]; tl.to(B[k].rotation, { x: v[0], y: v[1], z: v[2], duration: d }, '<'); } tl.to(rig.position, { y: cur.y, duration: d }, '<'); }
  let laughT = 0; const blink = blinker(eyes), tk = talker();
  const bananas = []; function bananaProp() { const g = new THREE.Group(), y = mat('#fde047', { roughness: .4, clearcoat: .5 });
    const c = new THREE.CatmullRomCurve3([V(-.06, .02, 0), V(-.02, -.01, 0), V(.03, -.005, 0), V(.07, .03, 0)]); M(new THREE.TubeGeometry(c, 16, .02, 10), y, g); M(sphere(.012, 8, 6), mat('#3f2a14'), g, [-.065, .025, 0]); M(capsule(.006, .02, 6), mat('#65a30d'), g, [.08, .045, 0], [0, 0, -.6]); return g; }
  const ACT = {
    laugh(tl) { laughT = 2.4; tl.to(...R('armL', { x: -.9, z: .5 }, .25)).to(...R('armR', { x: -.9, z: -.5 }, .25), '<').to(...R('elL', { x: -1.3 }, .25), '<').to(...R('elR', { x: -1.3 }, .25), '<');
      for (let i = 0; i < 5; i++) tl.to(B.chest.rotation, { x: .35, duration: .14 }).to(B.chest.rotation, { x: -.1, duration: .14 }); tl.to(B.head.rotation, { x: -.25, duration: .2 }, 0); back(tl); },
    clap(tl) { tl.to(...R('armL', { x: -1.25, z: .2 }, .2)).to(...R('armR', { x: -1.25, z: -.2 }, .2), '<').to(...R('elL', { x: -.4 }, .2), '<').to(...R('elR', { x: -.4 }, .2), '<');
      for (let i = 0; i < 4; i++) { tl.to(...R('armL', { z: -.12 }, .1)).to(...R('armR', { z: .12 }, .1), '<').call(() => window.__tone && window.__tone(1800, .04, { vol: .05, type: 'square' })).to(...R('armL', { z: .3 }, .1)).to(...R('armR', { z: -.3 }, .1), '<'); } back(tl); },
    scratch(tl) { tl.to(...R('armR', { x: -2.6, z: -.4 }, .3)).to(...R('elR', { x: -1.6 }, .3), '<').to(B.head.rotation, { z: -.25, duration: .3 }, '<');
      for (let i = 0; i < 5; i++) tl.to(...R('elR', { x: -1.9 }, .08)).to(...R('elR', { x: -1.5 }, .08)); tl.to(B.head.rotation, { z: 0, duration: .3 }); back(tl); },
    wave(tl) { tl.to(...R('armR', { x: 0, z: -2.6 }, .3)); for (let i = 0; i < 4; i++) tl.to(...R('elR', { z: i % 2 ? .4 : -.4 }, .15)); tl.to(...R('elR', { z: 0 }, .15)); back(tl); },
    flip(tl) { tl.to(rig.position, { y: cur.y + .55, duration: .32, ease: 'power2.out' }).to(rig.rotation, { x: -TAU, duration: .62, ease: 'power1.inOut' }, '<').to(rig.position, { y: cur.y, duration: .3, ease: 'power2.in' }, '-=.3').set(rig.rotation, { x: 0 })
      .to(...R('armL', { z: 2.6, x: 0 }, .2)).to(...R('armR', { z: -2.6, x: 0 }, .2), '<').to({}, { duration: .5 }); back(tl); },
    cheer(tl) { tl.to(...R('armL', { z: 2.6, x: 0 }, .2)).to(...R('armR', { z: -2.6, x: 0 }, .2), '<').to(rig.position, { y: cur.y + .2, duration: .2, yoyo: true, repeat: 3, ease: 'power2.out' }, '<'); back(tl); },
    juggle(tl) { if (!bananas.length) for (let i = 0; i < 3; i++) { const b = bananaProp(); b.userData.keep = true; root.add(b); b.visible = false; bananas.push(b); }
      tl.to(...R('armL', { x: -1.1, z: .25 }, .2)).to(...R('armR', { x: -1.1, z: -.25 }, .2), '<').to(...R('elL', { x: -.6 }, .2), '<').to(...R('elR', { x: -.6 }, .2), '<');
      const o2 = { t: 0 }; tl.call(() => bananas.forEach(b => b.visible = true)).to(o2, { t: 3, duration: 2.6, ease: 'none', onUpdate: () => { bananas.forEach((b, i) => { const a = (o2.t + i / 3) * TAU; b.position.set(Math.cos(a) * .16, .95 + Math.max(0, Math.sin(a)) * .45 + (rig.position.y), .3); b.rotation.z = a * 1.5; }); } })
        .call(() => bananas.forEach(b => b.visible = false)); back(tl); },
    /* bring the banana to the mouth, three bites (the banana gets shorter), then a fresh one pops into the hand */
    eat(tl) { const b = api.lunch(true);
      tl.to(...R('armR', { x: -.6, y: 0, z: .4 }, .35)).to(...R('elR', { x: -.5 }, .35), '<').to(api, { eatW: 1, duration: .35 }, '<').to(B.head.rotation, { x: .08, duration: .35 }, '<');
      [.72, .46, .2].forEach((k, i) => tl.to(B.head.rotation, { x: .22, duration: .1 }).call(() => { laughT = .28; window.__tone && window.__tone(340 + i * 40, .05, { vol: .05, type: 'square' }); }).to(b.scale, { x: 1.3 * k, duration: .06 }).to(B.head.rotation, { x: .06, duration: .14 }).to({}, { duration: .26 }));
      tl.call(() => { b.visible = false; }).to(api, { eatW: 0, duration: .3 }); back(tl, .35);
      tl.call(() => { api.lunch(true); b.scale.setScalar(.01); }).to(b.scale, { x: 1.3, y: 1.3, z: 1.3, duration: .3, ease: 'back.out(2)' }); },
    slip(tl) { tl.to(rig.rotation, { x: -1.3, duration: .25, ease: 'power2.in' }).to(rig.position, { y: cur.y - .1, z: -.2, duration: .25 }, '<').to(...R('legL', { x: -1.6 }, .2), '<').to(...R('legR', { x: -1.3 }, .2), '<')
      .to(...R('armL', { z: 2.2 }, .2), '<').to(...R('armR', { z: -2.2 }, .2), '<').call(() => { window.__sfx && window.__sfx('bonk'); })
      .to({}, { duration: .5 }).to(rig.rotation, { x: 0, duration: .4, ease: 'back.out(2)' }).to(rig.position, { y: cur.y, z: 0, duration: .4 }, '<'); back(tl); }
  };
  let running = null;
  const api = { root, rig, head, hips, chest, eyes, B, monkey: true, hands: [arms[1].h, arms[0].h],
    setPose, say(s) { tk.say(s); }, lookAt(t) { api.look = t; }, look: null, expr() {},
    act(name, o2 = {}) { const g = G(); if (!g || !ACT[name]) return null; if (running) running.progress(1).kill(); const tl = running = g.timeline({ onComplete: () => { running = null; o2.then && o2.then(); } }); ACT[name](tl); return tl; },
    laugh(sec) { laughT = sec; },
    /* a banana in the right hand (for "having lunch") */
    /* the banana sits in a pivot at its stem (in the fist); it points up at rest and at the mouth while eating (eatW) */
    eatW: 0,
    lunch(on = true) { if (!api.banana) { const pv = api.banana = new THREE.Group(), b = bananaProp(); b.rotation.y = Math.PI; b.position.set(.08, -.04, 0); pv.add(b); pv.scale.setScalar(1.3); arms[0].h.add(pv); } api.banana.visible = on; if (on) api.banana.scale.set(1.3, 1.3, 1.3); return api.banana; },
    update(dt, t) { blink.update(dt, t);
      if (api.banana && api.banana.visible) { const hd = arms[0].h, hp = hd.getWorldPosition(V(0, 0, 0)), mp = head.localToWorld(V(0, -.09, .2)), d = mp.sub(hp).normalize();
        d.multiplyScalar(api.eatW).add(V(.25, 1, .35).normalize().multiplyScalar(1 - api.eatW)).normalize();
        d.applyQuaternion(hd.getWorldQuaternion(new THREE.Quaternion()).invert()); api.banana.quaternion.setFromUnitVectors(V(1, 0, 0), d); }
      tailL.bend(u => Math.sin(t * 1.7 - u * 3) * .25 * (1 - u), u => -Math.pow(1 - u, 1.4) * 3.2 - .3 + Math.sin(t * 1.2) * .15 * (1 - u));
      hips.position.y = .34 + Math.sin(t * 2.2) * .006;
      const talking = tk.step(dt); laughT = Math.max(0, laughT - dt); const lo = laughT > 0 || talking;
      open.visible = lo; smileM.visible = !lo || talking; if (lo) { const k = laughT > 0 ? .75 + Math.abs(Math.sin(t * 16)) * .35 : .35 + Math.abs(Math.sin(t * 14)) * .5; open.scale.set(1, k, 1); }
      brows.forEach((b, i) => b.position.y = .108 + (laughT > 0 ? .012 : 0));
      if (api.look) { const p = api.look.getWorldPosition ? api.look.getWorldPosition(V(0, 0, 0)) : api.look; const l = chest.worldToLocal(p.clone()); const yaw = Math.atan2(l.x, l.z), pit = Math.atan2(l.y - .14, Math.hypot(l.x, l.z));
        head.rotation.y += (THREE.MathUtils.clamp(yaw, -.9, .9) - head.rotation.y) * Math.min(1, dt * 5); head.rotation.x += (THREE.MathUtils.clamp(-pit, -.5, .5) - head.rotation.x) * Math.min(1, dt * 5); } }
  };
  setPose(o.pose || 'stand');
  return api;
}

/* =====================================================================
   GIRAFFE  (mum ≈3.3 m; createGiraffe({ baby:true }) is a wobbly calf ≈1.8 m)
   gait: st.run (0..1), st.walk (0..1), st.wobble (0..1)
   ===================================================================== */
export function createGiraffe(o = {}) {
  const baby = !!o.baby, root = new THREE.Group(), rig = grp(root); rig.scale.setScalar(baby ? .55 : 1);
  const base = o.coat || (baby ? '#dd8f3c' : '#c76f25');
  const coat = giraffeTex(base, '#fbeccc', 24, baby ? 5 : 3);
  const furM = (rep) => { const t = coat.clone(); t.repeat.set(...rep); t.needsUpdate = true; return mat('#ffffff', { map: t, roughness: .8, sheen: .6, sheenColor: col('#ffe2b0') }); };
  const cream = mat('#f9e9c8', { roughness: .8 }), dark = mat('#4a2a12', { roughness: .6 }), hoof = mat('#2b1a10', { roughness: .4, clearcoat: .4 }), plain = mat(base, { roughness: .7 });
  const LEG = baby ? 1.62 : 1.5, body = grp(rig, [0, LEG + .1, 0]);
  M(capsule(.42, .7, 24), furM([2.4, 1.6]), body, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1.02, .98]);
  M(sphere(.38), furM([1.6, 1.2]), body, [0, .07, .4], null, [1, 1.08, 1]);
  /* neck pivots at the shoulders */
  const neck = grp(body, [0, .22, .52], [-.36, 0, 0]);
  const NL = baby ? 1.05 : 1.35; M(new THREE.CylinderGeometry(.13, .2, NL, SEG(14, 24), 1), furM([1.2, 2.6]), neck, [0, NL / 2, 0]); M(sphere(.13, 18, 14), furM([.6, .6]), neck, [0, NL, 0]);
  for (let i = 0; i < 10; i++) M(capsule(.03, .07, 6), dark, neck, [0, .1 + i * (NL - .12) / 10, -.15 + i * .006], [.08, 0, 0], [1, 1, .7]);
  const head = grp(neck, [0, NL + .06, .03], [.36 + .5, 0, 0]);
  head.scale.setScalar(baby ? 1.35 : 1);
  M(sphere(.16, 28, 20), furM([1, 1]), head, [0, .02, -.02], null, [.92, .9, 1.05]);
  M(sphere(.13, 26, 18), cream, head, [0, -.04, .16], null, [.82, .74, 1.15]);
  [-1, 1].forEach(sx => { M(sphere(.013, 8, 6), dark, head, [sx * .035, .005, .295], null, [1, .6, 1]).castShadow = false;
    const oc = grp(head, [sx * .06, .14, -.06], [-.3, 0, sx * -.22]); M(new THREE.CylinderGeometry(.022, .028, .13, 10), plain, oc, [0, .065, 0]); M(sphere(.036, 12, 10), dark, oc, [0, .14, 0]);
    const ear = grp(head, [sx * .15, .08, -.09], [0, sx * -.3, sx * -1.15]); M(sphere(.065, 14, 10), plain, ear, [0, .055, 0], null, [.42, 1, .3]); M(sphere(.045, 12, 8), cream, ear, [0, .055, .01], null, [.3, .85, .2]); });
  const eyes = [-1, 1].map(sx => { const e = makeEye(baby ? .048 : .042, { iris: '#3b1d0b', irisK: .78, lid: plain, open: -1.05 }); head.add(e.g); e.g.position.set(sx * .118, .06, .06); e.g.rotation.order = 'YXZ'; e.g.rotation.set(-.15, sx * .85, 0);
    for (let k = 0; k < 3; k++) { const l = M(new THREE.CylinderGeometry(.0035, .002, .03, 4), dark, e.g, [(k - 1) * .016, e.r * .92, e.r * .45], [-.9, 0, (k - 1) * -.35]); l.castShadow = false; } return e; });
  smile(head, [[-.06, -.105, .2], [-.03, -.118, .245], [0, -.12, .255], [.03, -.118, .245], [.06, -.105, .2]], .006, dark);
  /* legs: hip → knee → hoof; coat on top, cream socks */
  const legs = [[.26, .5], [-.26, .5], [.25, -.48], [-.25, -.48]].map(([x, z], i) => { const top = grp(body, [x, -.12, z]);
    M(capsule(.1, LEG * .36, 14), furM([.7, 1]), top, [0, -LEG * .22, 0]); const knee = grp(top, [0, -LEG * .5, 0]); M(sphere(.085, 14, 10), plain, knee);
    M(capsule(.068, LEG * .3, 12), furM([.5, .8]), knee, [0, -LEG * .17, 0]); M(new THREE.CylinderGeometry(.072, .072, LEG * .12, 14), cream, knee, [0, -LEG * .38, 0]);
    M(new THREE.CylinderGeometry(.07, .085, .09, 14), hoof, knee, [0, -LEG * .47, .01]);
    return { top, knee, front: z > 0, side: Math.sign(x), i }; });
  const tail = grp(body, [0, .16, -.72], [.35, 0, 0]); M(new THREE.CylinderGeometry(.016, .024, .62, 8), plain, tail, [0, -.31, 0]); M(sphere(.065, 12, 10), dark, tail, [0, -.66, 0], null, [.7, 1.5, .7]);
  const blink = blinker(eyes), tk = talker();
  const st = { run: 0, walk: 0, wobble: 0, ph: Math.random() * 9, neck: 0, nod: 0 };
  return { root, rig, body, neck, head, eyes, st, giraffe: true, baby, say(s) { tk.say(s); }, lookAt() {},
    update(dt, t) { const sp = st.run * 8.5 + st.walk * 5; st.ph += dt * sp; const amp = st.run * .7 + st.walk * .32;
      legs.forEach(l => { const off = (l.front ? 0 : Math.PI) + (l.side > 0 ? 0 : (st.run > .3 ? Math.PI * .35 : Math.PI)); const s = Math.sin(st.ph + off);
        const wob = st.wobble ? Math.sin(t * 2.4 + l.i * 1.7) * .05 * st.wobble : 0; /* a slow, shaky baby stance — no stepping on the spot */
        l.top.rotation.x = s * amp + wob; l.top.rotation.z = l.side * (st.wobble * .2) + wob * .5; l.knee.rotation.x = (l.front ? 1 : -1) * Math.max(0, -s) * amp * 1.1 - wob * .6; });
      body.position.y = LEG + .1 - Math.abs(Math.sin(st.ph)) * .06 * (st.run + st.walk * .4) - st.wobble * .07 + Math.sin(t * 2) * .008;
      body.rotation.z = Math.sin(t * 2.4) * .05 * st.wobble; body.rotation.x = Math.sin(st.ph * 2) * .03 * st.run;
      neck.rotation.x = -.36 + st.neck + Math.sin(st.ph * 2) * .05 * st.run + Math.sin(t * .8) * .03; head.rotation.x = .86 - st.neck * .8 + st.nod;
      tail.rotation.z = Math.sin(t * 3) * .3; blink.update(dt, t); if (tk.step(dt)) head.rotation.x += Math.sin(t * 18) * .04; },
    blink };
}

/* =====================================================================
   SEAL  (sea lion that sits up on its tail, ≈1.3 m long). st.up 0..1 = lying → sitting up.
   act: clap (fore-flippers clap in front of the chest) · catch (head up, a fish lands in its mouth)
   ===================================================================== */
export function createSeal(o = {}) {
  const root = new THREE.Group(), body = grp(root);
  const back = col(o.back || '#4d5c74'), belly = col(o.belly || '#b4bfcd');
  const loft = new Loft([[-.74, .012, .01, 0], [-.68, .06, .035, 0], [-.52, .13, .095, 0], [-.28, .19, .155, 0], [-.02, .215, .19, 0], [.18, .19, .18, 0], [.3, .135, .14, 0], [.38, .13, .13, .006], [.46, .135, .125, .01], [.53, .1, .085, -.012], [.585, .066, .058, -.022], [.615, .035, .032, -.026], [.628, .004, .004, -.026]],
    { pivot: 0, rings: SEG(46, 72), radial: SEG(18, 30), color: (c, u, sn) => { c.copy(belly).lerp(back, sstep(-.45, .15, sn)); } });
  const skin = PhysMat({ vertexColors: true, roughness: .45, clearcoat: .22, clearcoatRoughness: .35 });
  M(loft.geo, skin, body).frustumCulled = false;
  const finMat = mat(o.back || '#4d5c74', { roughness: .45, clearcoat: .2 }), darkFin = mat(o.fin || '#46546a', { roughness: .45, clearcoat: .2 });
  const fluke = fin(flukeShape(), .02, .01, darkFin); fluke.geometry.rotateX(Math.PI / 2); fluke.geometry.scale(.85, 1, 1.05); fluke.castShadow = true; fluke.userData.keep = true; body.add(fluke); loft.attach(fluke, 0, [0, 0, .035]);
  /* fore-flippers: hang along the chest from the shoulders */
  const flips = [-1, 1].map(sx => { const g = grp(body); const m = M(sphere(1, 22, 14), darkFin, g, [0, 0, -.15], [0, 0, sx * .25], [.06, .022, .17]); m.userData.keep = true;
    const fr = loft.frame(loft.uOf(.16)); loft.attach(g, loft.uOf(.16), [sx * fr.rx * .82, -fr.ry * .35, 0]); return g; });
  const zH = .46, head = grp(body); loft.attach(head, loft.uOf(zH), [0, 0, 0]);
  const lid = mat(o.back || '#4d5c74', { roughness: .4 });
  const eyes = [-1, 1].map(sx => eyeOn(loft, head, zH, .51, .95, sx, makeEye(.04, { iris: '#1c1917', irisK: .84, lid, open: -1.05 }), .55, 1.05, -.55));
  const nose = M(sphere(.024, 14, 10), mat('#1f2937', { roughness: .25, clearcoat: .8 }), head, onBody(loft, zH, .615, .5, -.004), null, [1.25, .8, .8]);
  const lineM = mat('#334155', { roughness: .45 });
  [-1, 1].forEach(sx => mouthOn(loft, head, zH, [[.624, -.25], [.6, -.45], [.565, -.5], [.535, -.42]], sx, .005, lineM));
  /* whiskers + whisker pads */
  const wM = mat('#f8fafc', { roughness: .4 });
  [-1, 1].forEach(sx => { const p = onBody(loft, zH, .575, .05, -.008); M(sphere(.03, 12, 10), mat(o.belly || '#b4bfcd', { roughness: .4 }), head, [sx * p[0] * .8, p[1], p[2]], null, [1, .8, 1]);
    for (let k = 0; k < 3; k++) { const w = M(new THREE.CylinderGeometry(.0018, .0018, .12, 4), wM, head, [sx * (p[0] + .05), p[1] - .005 + (k - 1) * .012, p[2] - .01], [Math.PI / 2 - .2, 0, sx * (1.45 + (k - 1) * .18)]); w.castShadow = false; } });
  const blink = blinker(eyes), tk = talker();
  const st = { up: o.up ?? 1, nod: 0, sway: 0, ph: Math.random() * 9, clap: 0, open: 0 };
  /* clap: 0 = flippers down, 1 = flippers forward and touching */
  const setFlips = () => flips.forEach((f, i) => { const sx = i ? 1 : -1, k = st.clap; f.rotation.set(-.15 - k * 1.25, -sx * (-.2 + k * .95), 0); });
  let running = null;
  const ACT = {
    clap(tl, n = 5) { tl.to(st, { clap: .7, duration: .2 }); for (let i = 0; i < n; i++) tl.to(st, { clap: 1, duration: .09, ease: 'power2.in' }).call(() => { window.__tone && window.__tone(2100, .035, { vol: .07, type: 'square' }); }).to(st, { clap: .62, duration: .12, ease: 'power2.out' }); tl.to(st, { clap: 0, duration: .3 }); },
    catch(tl) { tl.to(st, { nod: -.55, duration: .35, ease: 'power2.out' }).to(st, { open: 1, duration: .15 }, '<.1').to({}, { duration: .35 }).to(st, { open: 0, duration: .1 }).to(st, { nod: .15, duration: .25 }).to(st, { nod: 0, duration: .3 }); },
    bounce(tl) { tl.to(st, { sway: .3, duration: .2, yoyo: true, repeat: 3 }); }
  };
  const api = { root, body, head, loft, eyes, nose, st, seal: true, say(s) { tk.say(s); }, lookAt() {}, blink,
    act(name, a) { const g = G(); if (!g || !ACT[name]) return null; if (running) running.progress(1).kill(); const tl = running = g.timeline({ onComplete: () => { running = null; } }); ACT[name](tl, a); return tl; },
    update(dt, t) { st.ph += dt; const up = st.up, br = Math.sin(st.ph * 1.6) * .03;
      loft.bend(u => st.sway * sstep(.3, .9, u) + Math.sin(st.ph * .9) * .06 * sstep(.6, .9, u) + (u < .2 ? Math.sin(st.ph * 2) * .1 * (.2 - u) * 5 : 0),
        u => up * (sstep(.2, .52, u) * 1.42 - sstep(.62, .84, u) * 1.2) + br * sstep(.3, .6, u) + (st.nod + st.open * .1) * sstep(.66, .82, u));
      body.position.y = .16 - up * .0; setFlips(); blink.update(dt, t); if (tk.step(dt)) head.rotation.x = Math.sin(t * 20) * .03; } };
  return api;
}

/* =====================================================================
   HIPPO  (≈2.4 m long, ≈1.4 m tall; { baby:true } ≈ half size, rounder). act: yawn (the huge open mouth) · splash
   ===================================================================== */
export function createHippo(o = {}) {
  const baby = !!o.baby, root = new THREE.Group(), rig = grp(root); rig.scale.setScalar(baby ? .48 : 1);
  const skin = mat(o.skin || '#8b8fb8', { roughness: .5, clearcoat: .25, clearcoatRoughness: .4, sheen: .4, sheenColor: col('#c7b8ff') });
  const pink = mat(o.pink || '#f2a7b8', { roughness: .5, clearcoat: .2 }), inside = mat('#c2415d', { roughness: .45 }), tongueM = mat('#f472b6', { roughness: .35, clearcoat: .4 });
  const tooth = mat('#fffbeb', { roughness: .25, clearcoat: .8 }), dark = mat('#2e2a45', { roughness: .4 });
  const body = grp(rig, [0, .86, 0]);
  M(sphere(.8, 36, 26), skin, body, [0, 0, 0], null, [.86, .74, 1.25]); M(sphere(.7, 30, 20), pink, body, [0, -.2, .05], null, [.8, .55, 1.12]);
  M(sphere(.5, 24, 18), skin, body, [0, -.02, -.5], null, [1.3, 1.05, 1]);
  const tail = grp(body, [0, .12, -1.0], [.6, 0, 0]); M(capsule(.035, .14, 8), skin, tail, [0, -.08, 0]); M(sphere(.05, 10, 8), dark, tail, [0, -.18, 0], null, [1, 1.4, .5]);
  const legs = [[.42, .55], [-.42, .55], [.42, -.55], [-.42, -.55]].map(([x, z]) => { const g = grp(rig, [x, .55, z]); M(new THREE.CylinderGeometry(.19, .21, .62, 20), skin, g, [0, -.25, 0]);
    M(sphere(.22, 20, 14), skin, g, [0, -.5, .02], null, [1, .45, 1.08]); for (let k = -1; k <= 1; k++) M(sphere(.045, 10, 8), tooth, g, [k * .09, -.52, .19], null, [1, .7, .6]).castShadow = false; return g; });
  /* head: skull + wide muzzle (upper jaw) + lower jaw, hinged behind the cheeks */
  const head = grp(body, [0, .22, .98]); const hinge = grp(head, [0, -.08, .05]);
  M(sphere(.42, 30, 22), skin, head, [0, .13, -.02], null, [1, .9, 1]);
  const upper = grp(hinge), lower = grp(hinge);
  M(sphere(.42, 32, 22), skin, upper, [0, .07, .4], null, [1.12, .62, 1.05]);
  M(sphere(.4, 26, 16), inside, upper, [0, -.02, .38], null, [1.02, .22, .95]);
  [-1, 1].forEach(sx => { M(sphere(.06, 14, 10), dark, upper, [sx * .17, .29, .62], null, [1.2, .5, 1]); M(new THREE.ConeGeometry(.05, .16, 12), tooth, upper, [sx * .28, -.11, .62], [Math.PI, 0, 0]); });
  M(sphere(.4, 30, 20), skin, lower, [0, -.12, .36], null, [1.08, .42, 1.02]); M(sphere(.36, 26, 16), inside, lower, [0, -.06, .34], null, [1, .2, .92]);
  M(sphere(.24, 20, 14), tongueM, lower, [0, -.02, .3], null, [1, .3, 1.1]);
  [-1, 1].forEach(sx => { M(new THREE.ConeGeometry(.055, .2, 12), tooth, lower, [sx * .3, .06, .6]); M(new THREE.BoxGeometry(.09, .08, .06), tooth, lower, [sx * .08, .0, .7]); });
  /* cheeks, eyes on bumps, little round ears */
  [-1, 1].forEach(sx => M(sphere(.13, 16, 12), pink, head, [sx * .34, -.05, .2], null, [.5, .8, 1]));
  const eyes = [-1, 1].map(sx => { const bump = grp(head, [sx * .21, .44, .08]); M(sphere(.11, 18, 14), skin, bump, [0, 0, 0], null, [1, .85, 1]);
    const e = makeEye(.085, { iris: '#3b2416', irisK: .7, lid: skin, open: -1.0 }); bump.add(e.g); e.g.position.set(sx * .015, .045, .05); e.g.rotation.order = 'YXZ'; e.g.rotation.set(-.15, sx * .3, 0); return e; });
  const ears = [-1, 1].map(sx => { const e = grp(head, [sx * .3, .45, -.17], [0, sx * .4, sx * -.35]); M(sphere(.08, 14, 10), skin, e, [0, .03, 0], null, [.8, 1, .45]); M(sphere(.05, 12, 8), pink, e, [0, .03, .02], null, [.7, .9, .35]); return e; });
  const blink = blinker(eyes), tk = talker();
  const st = { open: 0, ph: Math.random() * 9, nod: 0, sink: 0, wiggle: 0 };
  let running = null;
  const ACT = {
    yawn(tl) { tl.to(st, { open: 1, duration: .9, ease: 'power2.out' }).call(() => { window.__sfx && window.__sfx('yawn'); }, null, '<').to(st, { nod: -.25, duration: .9 }, '<').to({}, { duration: 1.1 }).to(st, { open: 0, nod: 0, duration: .45, ease: 'power2.in' }).call(() => { window.__tone && window.__tone(150, .14, { vol: .14, type: 'triangle' }); }); },
    chomp(tl) { for (let i = 0; i < 3; i++) tl.to(st, { open: .45, duration: .14 }).to(st, { open: 0, duration: .1 }); },
    splash(tl) { tl.to(st, { sink: -.28, duration: .3, ease: 'power2.out' }).to(st, { sink: .1, duration: .3, ease: 'power2.in' }).to(st, { sink: 0, duration: .4, ease: 'back.out(3)' }); }
  };
  const api = { root, rig, body, head, eyes, st, hippo: true, baby, say(s) { tk.say(s); }, lookAt() {}, blink,
    act(name) { const g = G(); if (!g || !ACT[name]) return null; if (running) running.progress(1).kill(); const tl = running = g.timeline({ onComplete: () => { running = null; } }); ACT[name](tl); return tl; },
    update(dt, t) { st.ph += dt; const k = st.open;
      upper.rotation.x = -k * .75; lower.rotation.x = k * .32; head.rotation.x = st.nod - k * .12 + Math.sin(st.ph * .9) * .03;
      body.position.y = .86 + Math.sin(st.ph * 1.4) * .012 + st.sink; legs.forEach(l => l.position.y = .55 + st.sink * .5);
      ears.forEach((e, i) => e.rotation.x = Math.sin(t * (st.wiggle ? 18 : 1.3) + i) * (st.wiggle ? .35 : .08)); tail.rotation.z = Math.sin(t * 2.6) * .4;
      blink.update(dt, t); if (tk.step(dt)) upper.rotation.x -= Math.abs(Math.sin(t * 14)) * .12; } };
  return api;
}
