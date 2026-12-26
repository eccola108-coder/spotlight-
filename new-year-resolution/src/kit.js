/* The children of the third snow globe and their things. The same wooden-toy family as in parts 1 and 2,
   now with legs that walk, elbows that bend and eyes that blink. */
import * as THREE from 'three';
import * as T from '../../new-year/src/toys.js';
const { V, G, C, M, Gold, Glow, Flat, Shiny, add, box, ball, egg, cyl, cap, ring, tube, lathe, extrude, bake, keep, rng, paint, HEAD, starShape } = T;
const { PI, sin, cos, max, min, abs, sqrt } = Math;

/* ---------- one material for many colours: the colour goes into the corners of the shape, so a whole child is a few drawings ---------- */
const shared = {}, tint = new THREE.Color(), plainM = r => shared[r] || (shared[r] = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: r, envMapIntensity: .8 }));
export function fuse(root) {
  const walk = o => { for (const c of o.children) { if (c.userData.keep) continue; if (c.isMesh && !c.isInstancedMesh && !c.children.length) {
    const m = c.material; if (!m.isMeshStandardMaterial || m.map || m.transparent || m.metalness > .3 || m.emissiveIntensity * (m.emissive.r + m.emissive.g + m.emissive.b) > .001 || m.side !== THREE.FrontSide) continue;
    const g = c.geometry, n = g.attributes.position.count, q = new THREE.BufferGeometry(), a = new Float32Array(n * 3), old = m.vertexColors && g.attributes.color; tint.copy(m.color);
    for (let i = 0; i < n; i++) { a[i * 3] = tint.r * (old ? old.getX(i) : 1); a[i * 3 + 1] = tint.g * (old ? old.getY(i) : 1); a[i * 3 + 2] = tint.b * (old ? old.getZ(i) : 1); }
    q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setIndex(g.index || [...Array(n).keys()]); c.geometry = q; c.material = plainM(m.roughness < .42 ? .3 : m.roughness < .72 ? .58 : .92);
  } else if (!c.isMesh) walk(c); } };
  walk(root); return bake(root);
}
export const dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getStyle(), blend = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getStyle();

/* ---------- a child (or mummy). `h` is the height of the whole person in the globe ---------- */
const R = .235, CY = .2, at = (az, el, r = R) => [sin(az) * cos(el) * r, CY + sin(el) * r, cos(az) * cos(el) * r];
/* a lock of hair: a soft tube that gets thin at its end */
export function lock(p, pts, r, m, n = 18) { const c = new THREE.CatmullRomCurve3(pts.map(a => V(...a))), g = new THREE.TubeGeometry(c, n, 1, 9), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 10) / n, q = r * (.62 + .38 * sin(min(1, u * 1.9) * PI / 2)) * (u > .62 ? max(.06, sqrt(1 - ((u - .62) / .38) ** 2)) : 1) - 1; P.setXYZ(i, P.getX(i) + N.getX(i) * q, P.getY(i) + N.getY(i) * q, P.getZ(i) + N.getZ(i) * q); } g.computeVertexNormals(); return add(p, g, m); }

export function doll(o = {}) {
  const { h = .5, top = C.berry, low = C.blue, skirt = false, skin = C.skin1, hair = C.hairB, style = 'short', scarf = null, hat = null, shoe = '#6b4f42', stripe = null, dots = null, apron = null, cap: swim = null, dress = false, sleeve = top, barefoot = false, swimsuit = false, long: q = 1 } = o;
  const g = new THREE.Group(), k = G(g); k.scale.setScalar(h);
  const body = G(k), hd = G(k, 0, .555, 0), S = M(skin, { roughness: .5 }), TM = M(top, { roughness: .8 }), LM = M(low, { roughness: .85 }), dark = M('#3a2f3a', { roughness: .3 });
  /* jumper, then a skirt or trousers */
  const y0 = skirt ? .24 : .17, B = [[0, y0 - .02], [.17, y0 - .02], [.218, y0 + .01], [.224, y0 + .06], [.206, .35], [.17, .46], [.125, .535], [0, .56]]; lathe(body, B, TM, 0, 0, 0, 44);
  if (stripe) [y0 + .07, y0 + .15, y0 + .23].filter(y => y < .47).forEach(y => { const r0 = y < .35 ? .224 - (y - y0 - .06) * .14 : .206 - (y - .35) * .33; const r = ring(body, r0 - .006, .0135, M(stripe, { roughness: .8 }), 0, y, 0); r.rotation.x = PI / 2; });
  if (dots) { const r = rng(9); for (let i = 0; i < 15; i++) { const a = r() * PI * 2, y = y0 + .05 + r() * .22, q = y < .35 ? .222 - (y - y0 - .06) * .14 : .206 - (y - .35) * .33; ball(body, .0165, M(dots), sin(a) * q, y, cos(a) * q); } }
  const hem = ring(body, .207, .021, M(dim(dress ? low : top, .9), { roughness: .9 }), 0, y0 + .008, 0); hem.rotation.x = PI / 2; hem.scale.z = 1;
  if (skirt) { const g2 = new THREE.LatheGeometry(new THREE.SplineCurve([[.19, .27], [.222, .22], [.252, .13], [.275, .075], [.262, .068], [.1, .08], [0, .085]].map(q => new THREE.Vector2(...q))).getPoints(26).map(v => (v.x = max(0, v.x), v)).reverse(), 72), p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), q = 1 + .045 * cos(a * 12) * min(1, max(0, (.25 - y) / .12)); p.setX(i, x * q); p.setZ(i, z * q); } g2.computeVertexNormals(); add(body, g2, LM); }
  else lathe(body, [[0, .115], [.15, .115], [.196, .14], [.205, .175], [0, .18]], LM, 0, 0, 0, 36);
  if (apron) { const a = add(body, new THREE.CylinderGeometry(.2, .262, .3, 30, 1, true, -.75, 1.5), M(apron, { roughness: .95, side: THREE.DoubleSide }), 0, .265, .012); a.scale.set(1.03, 1, 1.03); box(body, .2, .13, .02, M(apron, { roughness: .95, side: THREE.DoubleSide }), 0, .45, .178, .01).rotation.x = -.34; }
  const N = ring(body, .118, .03, M(dim(top, .93), { roughness: .9 }), 0, .535, .004); N.rotation.x = PI / 2;
  if (scarf) { const W = M(scarf, { roughness: .95 }), t = ring(body, .148, .05, W, 0, .53, .01); t.rotation.x = PI / 2; const e = box(body, .085, .2, .04, W, .07, .42, .19, .018); e.rotation.set(-.25, 0, .12); }
  fuse(body);
  /* head */
  ball(hd, R, S, 0, CY, 0);
  [-1, 1].forEach(s => { const c = egg(hd, .045, .031, .012, M('#e79c90', { roughness: .9 }), ...at(s * .68, -.22, R * .985)); c.lookAt(...at(s * .68, -.22, 5)); });
  ball(hd, .021, M(dim(skin, .93)), ...at(0, -.08, R * 1.02));
  const eyes = keep(G(hd, 0, CY + .012, 0)); [-1, 1].forEach(s => { const e = egg(eyes, .029, .034, .024, dark, sin(s * .36) * R * .98, 0, cos(s * .36) * R * .98); e; ball(eyes, .0095, M('#ffffff'), sin(s * .36) * R * 1.05 + .01, .013, cos(s * .36) * R * 1.075); }); fuse(eyes);
  const smile = keep(G(hd, ...at(0, -.24, R))), sm = ring(smile, .05, .0105, M('#8a3b40'), 0, 0, 0, PI * .8); sm.rotation.set(.25, 0, PI * 1.1);
  const open = keep(G(hd, ...at(0, -.4, R * .975))); open.rotation.x = .38; egg(open, .042, .046, .018, M('#8a3b40'), 0, 0, 0); egg(open, .026, .018, .012, M('#d98084'), 0, -.02, .009); fuse(open); open.visible = false;
  /* a laugh: half a moon */
  const laugh = keep(G(hd, ...at(0, -.3, R * .965))); laugh.rotation.x = .3; const half = (r, f = 1) => { const q = new THREE.Shape(); q.moveTo(-r, 0); q.quadraticCurveTo(0, -r * .22, r, 0); q.absarc(0, 0, r, 0, -PI, true); return q; }; extrude(laugh, half(.062), .008, M('#7d3238', { roughness: .6 }), 0, .018, 0, .004); egg(laugh, .03, .019, .008, M('#df8a86'), 0, -.022, .009); fuse(laugh); laugh.visible = false;
  const H = M(hair, { roughness: .82 }), H2 = M(blend(hair, '#ffffff', .01), { roughness: .82 });
  if (!swim && style !== 'none') { const c = add(hd, new THREE.SphereGeometry(R * 1.075, 30, 16, 0, PI * 2, 0, PI * .5), H, 0, CY + .005, -.008); c.rotation.x = -.5; }
  if (!swim && !hat && style !== 'baby') [[-.44, .5, .3], [-.13, .56, .1], [.2, .55, -.16], [.47, .48, -.36]].forEach(([a, e, z], i) => { const f = egg(hd, .082, .048, .03, i % 2 ? H2 : H, ...at(a, e, R * 1.02)); f.rotation.set(-.6, a * .9, z); });
  if (style === 'long') { egg(hd, .235, .3, .15, H, 0, .07, -.105); [-1, 1].forEach(s => { [[[.2, .27, .08], [.236, .17, .08], [.226, .06, .1], [.206, -.06, .13], [.2, -.15, .13]], [[.21, .26, .01], [.255, .13, .02], [.248, 0, .04], [.226, -.13, .06]], [[.19, .25, -.07], [.245, .1, -.06], [.24, -.04, -.03], [.2, -.17, -.01]]].forEach((L, i) => lock(hd, L.map(([x, y, z]) => [s * x, y, z]), [.052, .06, .06][i], i % 2 ? H2 : H)); }); }
  if (style === 'bob') { egg(hd, .262, .2, .2, H, 0, .15, -.07); [-1, 1].forEach(s => { const l = egg(hd, .058, .15, .115, H, s * .212, .158, .01); l.rotation.z = s * .07; }); }
  if (style === 'pony') [-1, 1].forEach(s => { egg(hd, .072, .125, .072, H, s * .285, .11, -.03); egg(hd, .045, .07, .045, H2, s * .305, -.0, -.03); ball(hd, .034, M(o.bow || C.rose), s * .25, .21, -.03); });
  if (style === 'bun') { ball(hd, .1, H, 0, CY + .27, -.06); egg(hd, .235, .17, .16, H, 0, .16, -.09); [-1, 1].forEach(s => lock(hd, [[s * .19, .27, .1], [s * .236, .18, .09], [s * .228, .09, .08]], .034, H)); }
  if (style === 'short') { egg(hd, .216, .15, .13, H, 0, .175, -.105); [-1, 1].forEach(s => { egg(hd, .032, .064, .07, H, s * .222, .22, .015); const e = egg(hd, .022, .036, .026, S, s * .236, .165, .015); e.rotation.z = -s * .2; }); }
  if (style === 'curly') { const r = rng(5); for (let i = 0; i < 20; i++) { const a = r() * PI * 2, e = .32 + r() * 1.1; ball(hd, .082, i % 3 ? H : H2, cos(a) * cos(e) * R, CY + sin(e) * R, sin(a) * cos(e) * R * .95 - .03); } for (let i = 0; i < 9; i++) { const a = PI * .5 + PI * .25 + i / 8 * PI * .95; ball(hd, .075, H, sin(a) * .2, .1 + (i % 2) * .05, cos(a) * .2 - .02); } }
  if (hat) { const hg = G(hd, 0, CY, 0); hg.rotation.x = -.2; add(hg, new THREE.SphereGeometry(R * 1.13, 30, 14, 0, PI * 2, 0, PI * .43), M(hat, { roughness: .95 }), 0, .012, 0); const b = ring(hg, .25, .043, M(C.cream, { roughness: 1 }), 0, .08, 0); b.rotation.x = PI / 2; ball(hg, .072, M(C.cream, { roughness: 1 }), 0, .31, 0); }
  if (swim) { const c = add(hd, new THREE.SphereGeometry(R * 1.07, 34, 18, 0, PI * 2, 0, PI * .52), M(swim, { roughness: .35 }), 0, CY + .004, -.006); c.rotation.x = -.42; const b = add(hd, new THREE.TorusGeometry(R * 1.05, .012, 10, 44), M(dim(swim, .85), { roughness: .4 }), 0, CY + .004, -.006); b.rotation.x = PI / 2 - .42; const st = extrude(hd, starShape(.05), .008, M('#fff6e2'), 0, CY + .19, .165, .004); st.rotation.x = -.85; }
  fuse(hd);
  /* arms with elbows: rotation.z lifts outwards, x swings forward; e = elbow (x < 0 bends it up) */
  const arm = s => { const a = G(k, s * .182, .475, .01), W = M(sleeve, { roughness: .8 }), u = G(a), e = keep(G(a, 0, -.125 * q, 0)); if (swimsuit) egg(u, .052, .05, .052, TM, 0, .005, 0); cap(u, swimsuit ? .044 : .056, .1 + .125 * (q - 1), swimsuit ? S : W, 0, -.062 * q, 0); fuse(u); cap(e, swimsuit ? .042 : .052, .075 + .14 * (q - 1), swimsuit ? S : W, 0, -.05 * q, 0); if (!swimsuit) { const c = ring(e, .044, .015, M(dim(sleeve, .9), { roughness: .9 }), 0, -.14 * q + .042, 0); c.rotation.x = PI / 2; } ball(e, .054, S, 0, -.14 * q, 0); const th = egg(e, .02, .03, .022, S, -s * .04, -.14 * q + .015, .025); th.rotation.z = -s * .5; fuse(e); e.rotation.x = -.22; a.rotation.z = s * .3; a.userData = { s, e, q }; return a; };
  const armL = arm(-1), armR = arm(1);
  /* legs from the hip */
  const leg = s => { const a = G(k, s * .092, .2, 0); const sk = swimsuit || barefoot; cap(a, .062, .06, swimsuit ? S : skirt ? M('#efe2d3', { roughness: .9 }) : LM, 0, -.075, 0); const F = M(shoe, { roughness: .6 }); if (sk) egg(a, .056, .036, .09, S, 0, -.166, .03); else { egg(a, .068, .046, .098, F, 0, -.158, .03); box(a, .115, .018, .185, M(dim(shoe, .62)), 0, -.192, .026, .008); } return fuse(a); };
  const legL = leg(-1), legR = leg(1);
  g.userData = { armL, armR, elL: armL.userData.e, elR: armR.userData.e, legL, legR, head: hd, body, mouth: smile, open, laugh, eyes, k, h, seed: (h * 997 + top.charCodeAt(2) * 7) % 5 };
  return g;
}
/* the mouth: 0 – a smile, 1 – open */
export const say = (d, v, joy) => { const u = d.userData, o = v > .05; u.open.visible = o && !joy; u.laugh.visible = o && !!joy; u.mouth.visible = !o; if (o) { if (joy) u.laugh.scale.set(.7 + .3 * v, .35 + .65 * v, 1); else u.open.scale.set(.8 + .3 * v, max(.12, v), 1); } };
/* a look that lives: eyes blink, the head sways a little */
export const alive = (d, t, o = {}) => { const u = d.userData, q = (t + u.seed) % 3.7, b = o.shut != null ? o.shut : q < .16 ? 1 : 0; u.eyes.scale.y = b > .5 ? .1 : 1; if (o.sway !== 0) { const s = o.sway || 1; u.head.rotation.y = (o.y || 0) + sin(t * .8 + u.seed) * .07 * s; u.head.rotation.z = (o.z || 0) + sin(t * 1.15 + u.seed * 2) * .035 * s; } };
/* a hand goes to a point (in the child's own size: 0 = floor, about 1 = top of the head); the elbow finds its place */
const q1 = V(), q2 = V(), q3 = V(), q4 = V(), q5 = V(), mx = new THREE.Matrix4();
export function reach(d, side, P) {
  const a = d.userData['arm' + side], e = a.userData.e, s = a.userData.s, L1 = .125 * a.userData.q, L2 = .14 * a.userData.q, dir = q1.subVectors(P, a.position), D = max(.02, dir.length()), st = max(1, D / (L1 + L2) * 1.002); a.scale.setScalar(st); dir.multiplyScalar(1 / D); const D1 = min(D / st, (L1 + L2) * .9999), c = min(1, max(-1, (L1 * L1 + D1 * D1 - L2 * L2) / (2 * L1 * D1)));
  const pole = q2.set(s * .75, -.7, -.45); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const E = q3.copy(dir).multiplyScalar(c).addScaledVector(pole, sqrt(1 - c * c)), F = q4.copy(dir).multiplyScalar(D1).addScaledVector(E, -L1).normalize(), y = q5.copy(E).negate(), fy = F.dot(y), z = pole.copy(F).addScaledVector(y, -fy); if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize();
  mx.makeBasis(dir.crossVectors(y, z), y, z); a.quaternion.setFromRotationMatrix(mx); e.rotation.set(-Math.acos(min(1, max(-1, -fy))), 0, 0);
}
export const DOWN = s => [s * .262, .222, .06], UP = s => [s * .345, .705, .06], WIDE = s => [s * .44, .47, .06], CLASP = s => [s * .035, .36, .255], HOLD = s => [s * .10, .33, .235];
/* everything about a living child in one call: hands (u.hL, u.hR – points), steps (u.w.ph – steps made, u.w.k – how much it shows), blinking, a little sway */
export function act(d, t, o = {}) {
  const u = d.userData, w = u.w, a = sin(w.ph * PI) * w.k; alive(d, t, o); if (!o.sit) { u.legL.rotation.x = -a * .62; u.legR.rotation.x = a * .62; } u.k.position.y = (abs(cos(w.ph * PI)) * .035 * w.k + (o.lift || 0)) * u.h; u.k.rotation.z = sin(w.ph * PI) * .035 * w.k; if (o.arms === false) return;
  const br = sin(t * 1.9 + u.seed) * .006; for (const s of ['L', 'R']) { const p = u['h' + s], q = s === 'L' ? 1 : -1; q2b.set(p.x, p.y + br, p.z + (w.free === false ? 0 : a * q * .13)); reach(d, s, q2b); }
}
const q2b = V();
/* a child with hands that are ready to move */
export function kid(o) { const d = doll(o), u = d.userData; u.hL = V(...DOWN(-1)); u.hR = V(...DOWN(1)); u.w = { ph: 0, k: 0 }; return d; }

/* ---------- baby Betsy in a blue blanket ---------- */
export function betsy(s = 1, big = false) {
  const g = new THREE.Group(), k = G(g); k.scale.setScalar(s); const B = M(big ? '#6890b4' : '#7fa9cc', { roughness: .95 }), B2 = M(big ? '#86aac8' : '#9dbfda', { roughness: .95 }), S = M('#f6d3b6', { roughness: .5 }), H = M('#ecc868', { roughness: .8 }); const w = G(k);
  egg(w, .105, .16, .1, B, 0, 0, 0); const f = ring(w, .078, .026, B2, 0, .115, .012); f.rotation.x = PI / 2 - .3; tube(w, [[-.09, .07, .055], [-.02, .01, .1], [.06, -.06, .085], [.09, -.1, .03]], .014, B2, 18); [[-.03, -.05], [.045, .05], [-.05, .035]].forEach(([x, y]) => egg(w, .012, .012, .006, M('#f3ead9'), x, y, .096)); fuse(w);
  const hd = G(k, 0, big ? .213 : .19, .012), h = G(hd); ball(h, .098, S, 0, 0, 0); const c = add(h, new THREE.SphereGeometry(.104, 26, 14, 0, PI * 2, 0, PI * .46), H, 0, .003, -.006); c.rotation.x = -.62; [[-.035, .09, .05, .5], [.01, .1, .052, .1], [.045, .083, .052, -.4]].forEach(([x, y, z, r]) => { const e = egg(h, .03, .018, .014, H, x, y, z); e.rotation.set(-.5, 0, r); }); tube(h, [[0, .1, 0], [.012, .135, .005], [.035, .14, .01], [.036, .122, .012]], .009, H, 14);
  [-1, 1].forEach(q => { egg(h, .02, .014, .006, M('#eba397', { roughness: .9 }), q * .056, -.024, .078).rotation.y = q * .6; }); ball(h, .009, M('#e4bd9f'), 0, -.008, .098); fuse(h);
  const eyes = G(hd, 0, .01, 0); [-1, 1].forEach(q => { egg(eyes, .0125, .0155, .01, M('#3a2f3a', { roughness: .3 }), q * .036, 0, .09); ball(eyes, .0042, M('#ffffff'), q * .036 + .004, .006, .0995); }); fuse(eyes);
  const smile = G(hd, 0, -.026, .091); const r = ring(smile, .02, .0048, M('#8a3b40'), 0, 0, 0, PI * .8); r.rotation.z = PI * 1.1; const cry = G(hd, 0, -.043, .087); egg(cry, .024, .021, .009, M('#8a3b40'), 0, 0, 0); egg(cry, .013, .008, .006, M('#d98084'), 0, -.009, .005); fuse(cry); cry.visible = false;
  g.userData = { k, head: hd, eyes, smile, cry }; return g;
}

/* ---------- a puppy that walks on its four paws ---------- */
export function puppy(s = 1) {
  const g = new THREE.Group(), k = G(g); k.scale.setScalar(s); const A = M('#e2bd8e', { roughness: .95 }), B = M('#a8714b', { roughness: .95 }), W = M('#f7ecdc', { roughness: .95 }), E = M('#33282c', { roughness: .25 }), b = G(k, 0, .15, 0);
  egg(b, .078, .076, .135, A, 0, 0, 0); egg(b, .05, .045, .08, W, 0, -.034, .05); egg(b, .066, .05, .07, B, 0, .036, -.045); fuse(b);
  const leg = (x, z) => { const a = G(k, x, .135, z); cap(a, .026, .07, A, 0, -.05, 0); egg(a, .03, .02, .04, W, 0, -.112, .012); return fuse(a); }, legs = [leg(-.045, .085), leg(.045, .085), leg(-.045, -.085), leg(.045, -.085)];
  const h = G(k, 0, .235, .125), q = G(h); ball(q, .083, A, 0, .02, 0); egg(q, .044, .036, .05, W, 0, -.006, .07); egg(q, .017, .013, .012, E, 0, .014, .118); egg(q, .036, .044, .02, B, .036, .048, .058); [-1, 1].forEach(z => { ball(q, .0125, E, z * .034, .04, .074); ball(q, .0042, M('#ffffff'), z * .034 + .004, .046, .085); }); egg(q, .013, .02, .007, M('#df8a86'), 0, -.036, .1); fuse(q);
  const c = ring(k, .056, .013, M(C.berry), 0, .19, .095); c.rotation.x = PI / 2 - .7; ball(k, .015, Gold(), 0, .165, .14);
  const ears = [-1, 1].map(z => { const e = G(h, z * .066, .07, 0); egg(e, .024, .056, .036, B, z * .016, -.04, .004); return fuse(e); }), tail = G(k, 0, .19, -.125); cap(tail, .0155, .075, A, 0, .045, -.022).rotation.x = -.45; egg(tail, .017, .024, .017, W, 0, .088, -.043);
  g.userData = { k, body: b, legs, head: h, ears, tail }; return g;
}
export const trot = (d, ph, t, k = 1) => { const u = d.userData, a = sin(ph * PI) * .6 * k; u.legs[0].rotation.x = u.legs[3].rotation.x = a; u.legs[1].rotation.x = u.legs[2].rotation.x = -a; u.k.position.y = abs(cos(ph * PI)) * .012 * k; u.head.rotation.x = sin(ph * PI * 2) * .05 * k; u.tail.rotation.z = sin(t * 13) * .5; u.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (.12 + .16 * abs(sin(ph * PI)) * k); }); };

/* ---------- things ---------- */
/* an apple with n bites: the bitten place really goes in */
export function apple(r, bites = 0, color = C.berry) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(r, 56, 42), p = geo.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(color), a2 = new THREE.Color(blend(color, '#e9b45e', .5)), w = new THREE.Color('#f8ecc9'), v = V(), Q = V(); const T0 = [[.62, .28, .74, .5], [.86, -.1, .5, .46], [.3, -.05, .95, .47], [.74, .0, .68, .5]].slice(0, bites === 0 ? 0 : bites === 1 ? 1 : 4).map(q => [V(q[0], q[1], q[2]).normalize().multiplyScalar(r * 1.02), q[3] * r]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().multiplyScalar(1 / r), e = n.y; v.x *= 1.04 - .1 * max(0, -e); v.z *= 1.04 - .1 * max(0, -e); v.y *= .94; const d = Math.hypot(n.x, n.z); if (e > 0) v.y -= r * .2 * Math.exp(-d * d * 14); else v.y += r * .1 * Math.exp(-d * d * 16); let c = a.clone().lerp(a2, max(0, sin(n.x * 5 + 1) * .3 + .15) * (e > -.3 ? 1 : .4)), bit = false;
    for (let j = 0; j < 3; j++) for (const [o, R0] of T0) if (Q.copy(v).sub(o).length() < R0) { let lo = 0, hi = 1; for (let m = 0; m < 12; m++) { const q = (lo + hi) / 2; if (Q.copy(v).multiplyScalar(q).sub(o).length() < R0) hi = q; else lo = q; } v.multiplyScalar(lo); bit = true; } if (bit) c = w; p.setXYZ(i, v.x, v.y, v.z); c.toArray(col, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); add(g, geo, M('#ffffff', { vertexColors: true, roughness: .32 })); tube(g, [[0, r * .68, 0], [r * .05, r * .95, 0], [r * .16, r * 1.15, 0]], r * .055, M(C.woodD), 8); const l = egg(g, r * .3, r * .06, r * .15, M('#7fa35a', { roughness: .6 }), r * .38, r * 1.05, 0); l.rotation.z = .45; return g;
}
export const banana = s => { const g = new THREE.Group(), Y = M('#e6be55', { roughness: .5 }); [-.16, .1].forEach((z, i) => { const c = new THREE.CatmullRomCurve3([V(-.115, .07, 0), V(-.07, .012, 0), V(0, -.012, 0), V(.075, .01, 0), V(.12, .06, 0)]), q = new THREE.TubeGeometry(c, 22, 1, 10), P = q.attributes.position, N = q.attributes.normal; for (let j = 0; j < P.count; j++) { const u = Math.floor(j / 11) / 22, k = .031 * sqrt(max(.03, sin(PI * (.05 + u * .9)))) - 1; P.setXYZ(j, P.getX(j) + N.getX(j) * k, P.getY(j) + N.getY(j) * k, P.getZ(j) + N.getZ(j) * k); } q.computeVertexNormals(); const m = add(g, q, Y, 0, i * .01, i * .042); m.rotation.y = z; }); ball(g, .012, M('#6b4a2e'), -.118, .076, .02); ball(g, .009, M('#6b4a2e'), .122, .064, .02); g.scale.setScalar(s); return fuse(g); };
export const pear = s => { const g = new THREE.Group(); lathe(g, [[0, -.07], [.045, -.066], [.068, -.03], [.06, .015], [.036, .055], [.028, .085], [0, .098]], M('#a9bb62', { roughness: .45 }), 0, 0, 0, 28); tube(g, [[0, .095, 0], [.006, .12, 0], [.018, .135, 0]], .005, M(C.woodD), 6); g.scale.setScalar(s); return fuse(g); };
export const grapes = s => { const g = new THREE.Group(), P = M('#7d5f92', { roughness: .3 }); [[4, 0], [4, -.032], [3, -.062], [2, -.088], [1, -.112]].forEach(([n, y], i) => { for (let j = 0; j < n; j++) { const a = j / n * PI * 2 + i; ball(g, .0245, P, cos(a) * .03 * (n > 1 ? 1 : 0) * (n / 4 + .3), y, sin(a) * .03 * (n > 1 ? 1 : 0) * (n / 4 + .3)); } }); tube(g, [[0, .015, 0], [.006, .045, 0]], .005, M(C.woodD), 5); g.scale.setScalar(s); return fuse(g); };
export const orange = (r = .06) => { const g = new THREE.Group(); ball(g, r, M('#dd9450', { roughness: .6 }), 0, 0, 0); ball(g, r * .12, M('#7a8f4c'), 0, r * .97, 0); return fuse(g); };
export const berryS = s => { const g = new THREE.Group(); lathe(g, [[0, -.045], [.02, -.032], [.036, .005], [.03, .026], [0, .03]], M('#c25450', { roughness: .4 }), 0, 0, 0, 20); [0, 1, 2, 3, 4].forEach(i => { const l = egg(g, .018, .004, .008, M('#7fa35a'), cos(i * 1.26) * .014, .031, sin(i * 1.26) * .014); l.rotation.y = -i * 1.26; }); g.scale.setScalar(s); return fuse(g); };
export const chair = (c = C.pine) => { const g = new THREE.Group(), m = M(c, { roughness: .95 }), m2 = M(blend(c, '#ffffff', .12), { roughness: .95 }); box(g, .56, .6, .15, m, 0, .34, -.17, .07); box(g, .4, .4, .06, m2, 0, .38, -.095, .03); [-1, 1].forEach(s => { box(g, .13, .32, .42, m, s * .255, .19, .03, .06); [-.13, .17].forEach(z => cyl(g, .016, .012, .05, M(C.woodD), s * .24, .015, z, 10)); }); box(g, .4, .15, .36, m2, 0, .13, .04, .05); return fuse(g); };
export const lampTall = (h = .95) => { const g = new THREE.Group(), s = Glow('#ffdca0', .85); cyl(g, .085, .095, .02, M(C.woodD), 0, .01, 0, 26); cyl(g, .01, .01, h, M('#8b6b4e'), 0, h / 2, 0, 10); fuse(g); const c = keep(add(g, new THREE.CylinderGeometry(.075, .125, .15, 30, 1, true), s, 0, h, 0)); s.side = THREE.DoubleSide; c.castShadow = false; g.shade = s; return g; };
export const books = (n, w = .2, seed = 3) => { const g = new THREE.Group(), r = rng(seed), K = [C.berry, C.blue, C.pineL, C.gold, C.plum, C.rose]; let y = 0; for (let i = 0; i < n; i++) { const t = .032 + r() * .016, W = w * (.86 + r() * .2), b = G(g, 0, y, 0); b.rotation.y = (r() - .5) * .5; bookFlat(b, W, t, W * .74, K[(i + seed) % 6]); y += t; } g.top = y; return fuse(g); };
export const bookFlat = (p, w, t, d, c) => { box(p, w, t * .2, d, M(c, { roughness: .7 }), 0, t * .1, 0, .003); box(p, w, t * .2, d, M(c, { roughness: .7 }), 0, t * .9, 0, .003); box(p, w * .95, t * .7, d * .92, M('#f4e9d3', { roughness: .9 }), w * .012, t * .5, 0, .003); box(p, t * .3, t, d, M(c, { roughness: .7 }), -w / 2 + t * .1, t * .5, 0, .004); };
/* a window with the sky in it */
export const win = (g, x, y, z, s = 1, night = false) => { const w = G(g, x, y, z); w.scale.setScalar(s); box(w, .4, .44, .03, M(C.cream), 0, 0, 0); keep(box(w, .33, .37, .035, Flat(night ? '#36446f' : '#a9cbdd'), 0, 0, .002, .005)).castShadow = false; if (night) { const L = G(w); [[-.1, .11], [.03, .13], [.12, .03], [-.05, -.03], [.07, -.1]].forEach(([a, b]) => ball(L, .0055, Flat('#fff1c9'), a, b, .021).castShadow = false); bake(L); } else [[-.07, .06, .05], [-.02, .075, .045], [.03, .06, .04]].forEach(([a, b, r]) => { const c = keep(egg(w, r, r * .62, .004, Flat('#ffffff'), a, b, .021)); c.castShadow = false; }); box(w, .018, .38, .045, M(C.cream), 0, 0, 0, .004); box(w, .34, .018, .045, M(C.cream), 0, 0, 0, .004); box(w, .46, .035, .09, M(C.cream), 0, -.235, .035, .012); return w; };
export const drapes = (w, c) => { [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) cyl(w, .022, .026, .5, M(i % 2 ? c : dim(c, .94), { roughness: 1 }), s * (.2 + i * .034), -.01, .035 + (i % 2) * .012, 10); }); const r = cyl(w, .01, .01, .62, Gold(), 0, .26, .04, 10); r.rotation.z = PI / 2; return w; };
export const frameP = (g, x, y, z, w, h, draw) => { const q = G(g, x, y, z); box(q, w + .035, h + .035, .022, M('#c9986c', { roughness: .6 }), 0, 0, 0, .008); keep(add(q, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: paint(256, Math.round(256 * h / w), draw), roughness: .9 }), 0, 0, .013)).castShadow = false; return q; };
/* words that float: Z z z */
export const word3 = (txt, size, color) => { const t = paint(256, 256, x => { x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 210px ${HEAD}`; x.fillText(txt, 128, 138); }), m = keep(new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }))); m.renderOrder = 4; return m; };
/* a picture that is drawn again and again */
export class Screen { constructor(p, w, h, W, H, draw, glow = 0) { this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.g = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.f = draw; this.W = W; this.H = H; this.last = ''; this.m = keep(add(p, new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: this.t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: this.t, roughness: .85 }), 0, 0, 0, !glow)); this.m.castShadow = false; }
  paint(...a) { const k = a.join(); if (k === this.last) return; this.last = k; this.f(this.g, this.W, this.H, ...a); this.t.needsUpdate = true; } }
