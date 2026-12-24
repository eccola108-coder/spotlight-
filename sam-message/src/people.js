/* Aunt Lucy, Sam and his cousin Ben: little wooden-toy people with real legs, skates, knitted hats and faces that talk.
   A person is only posed from numbers (p.st), so every moment of the story can be rewound. */
import * as THREE from 'three';
import * as T from '../../new-year/src/toys.js';
import { woolHat, plain, striped, neckScarf, rib } from '../../snowy-saturday/src/kit.js';
const { G, V, M, add, box, ball, cyl, cap, ring, tube, lathe, bake, keep, rng } = T;
const { PI, sin, cos, max, min, abs } = Math;

/* ---------- one material for many colours: the colour goes into the corners of the shape, so a whole house is one drawing ---------- */
const shared = {}, tint = new THREE.Color();
const plainM = r => shared[r] || (shared[r] = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: r, envMapIntensity: .85 }));
/* a little calmer than the paint in the pot */
const mute = c => { const l = c.r * .3 + c.g * .59 + c.b * .11; c.r += (l - c.r) * .13; c.g += (l - c.g) * .13; c.b += (l - c.b) * .13; };
export function fuse(root) {
  const walk = o => { for (const c of o.children) { if (c.userData.keep) continue; if (c.isMesh && !c.isInstancedMesh && !c.children.length) {
    const m = c.material; if (!m.isMeshStandardMaterial || m.map || m.bumpMap || m.transparent || m.metalness > .3 || m.emissiveIntensity * (m.emissive.r + m.emissive.g + m.emissive.b) > .001 || m.side !== THREE.FrontSide) continue;
    const g = c.geometry, n = g.attributes.position.count, q = new THREE.BufferGeometry(), a = new Float32Array(n * 3), old = m.vertexColors && g.attributes.color; tint.copy(m.color); mute(tint);
    for (let i = 0; i < n; i++) { const k = old ? [old.getX(i), old.getY(i), old.getZ(i)] : [1, 1, 1]; a[i * 3] = tint.r * k[0]; a[i * 3 + 1] = tint.g * k[1]; a[i * 3 + 2] = tint.b * k[2]; }
    q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setIndex(g.index || [...Array(n).keys()]); c.geometry = q; c.material = plainM(m.roughness < .42 ? .3 : m.roughness < .72 ? .58 : .92);
  } else if (!c.isMesh) walk(c); } };
  walk(root); return bake(root);
}

const SP = [[32, 22], [20, 14], [12, 9]].map(q => new THREE.SphereGeometry(1, ...q)), orb = (p, rx, ry, rz, m, x, y, z) => { const b = max(rx, ry, rz), o = add(p, SP[b > .15 ? 0 : b > .045 ? 1 : 2], m, x, y, z); o.scale.set(rx, ry, rz); return o; };
/* a lock of hair: a soft tube that gets thin at the end and waves on its way down */
function lock(p, pts, r, m) { const c = new THREE.CatmullRomCurve3(pts.map(a => V(...a))), n = 26, g = new THREE.TubeGeometry(c, n, 1, 9), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 10) / n, q = r * (.62 + .38 * sin(min(1, u * 1.9) * PI / 2)) * (u > .62 ? max(.06, Math.sqrt(1 - ((u - .62) / .38) ** 2)) : 1) - 1; P.setXYZ(i, P.getX(i) + N.getX(i) * q, P.getY(i) + N.getY(i) * q, P.getZ(i) + N.getZ(i) * q); } g.computeVertexNormals(); return add(p, g, m); }
const R = .237, CY = .2, at = (az, el, r = R) => [sin(az) * cos(el) * r, CY + sin(el) * r, cos(az) * cos(el) * r], dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getStyle();

export const LOOK = {
  lucy: { id: 'lucy', hip: .43, tall: 1, headK: .86, skin: '#efc3a3', hair: '#7c5240', hair2: '#94664d', coat: '#cdb294', trousers: '#4b4557', boots: '#7b5847', hat: ['#9ba1ad', '#868c9a', '#b9bec8'], scarf: '#b9808a', hands: '#6f4c5c', style: 'wave', adult: true },
  sam: { id: 'sam', hip: .2, tall: .82, headK: 1, skin: '#edbd97', hair: '#5b3d33', coat: '#3f7a6c', trousers: '#47516e', boots: '#8a6048', hat: ['#e2d3b8', '#3f7a6c', '#3f7a6c'], scarf: '#ad4742', hands: '#d9b36c', style: 'short' },
  ben: { id: 'ben', hip: .2, tall: .8, headK: 1, skin: '#f3cbaa', hair: '#c8793f', coat: '#d6a04e', trousers: '#5d6e84', boots: '#6f4f40', hat: ['#4f74a3', '#3a5a86', '#f0e6d4'], scarf: '#4f74a3', hands: '#4f74a3', style: 'curl', freckles: true }
};

export function person(o) {
  const g = new THREE.Group(), k = G(g), neck = o.hip + (o.adult ? .4 : .36), body = G(k), hd = G(k, 0, neck - .012, 0), S = M(o.skin, { roughness: .5 }), coat = M(o.coat, { roughness: .8 }), seam = M(dim(o.coat, .8), { roughness: .85 }), dark = M('#372c38', { roughness: .28 }), h = o.hip;
  /* a coat with a belt for Lucy, warm quilted jackets for the boys */
  if (o.adult) {
    lathe(body, [[0, h - .19], [.215, h - .19], [.245, h - .175], [.24, h - .1], [.205, h + .01], [.17, h + .08], [.176, h + .16], [.186, h + .25], [.16, h + .345], [.115, h + .4], [0, h + .415]], coat, 0, 0, 0, 56);
    const b = lathe(body, [[.176, h + .045], [.194, h + .05], [.194, h + .098], [.176, h + .103]], M(dim(o.coat, .74), { roughness: .7 }), 0, 0, 0, 44); b.castShadow = false; box(body, .05, .05, .018, M('#d8c49a', { roughness: .35 }), 0, h + .074, .194, .008);
    tube(body, [[.028, h - .185, .246], [.028, h - .08, .234], [.026, h + .04, .194]], .004, seam, 12); tube(body, [[.024, h + .11, .178], [.024, h + .24, .186], [.02, h + .32, .17]], .004, seam, 12);
    [[h + .16, .18], [h + .24, .187], [h - .03, .216]].forEach(([y, z]) => { const q = cyl(body, .014, .014, .012, M('#7a5b4a'), .05, y, z, 16); q.rotation.x = PI / 2; });
    [-1, 1].forEach(s => { const l = box(body, .1, .17, .014, M(dim(o.coat, .93), { roughness: .85 }), s * .058, h + .31, .15, .006); l.rotation.set(-.32, s * .3, s * .42); });
  } else {
    const P = [[0, h - .035], [.17, h - .035]], n = 4; for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4), y = h - .03 + t * .315, r = (.214 - .062 * t * t) * (1 + .05 * abs(sin(t * n * PI)) - .028); P.push([r, y]); } P.push([.118, h + .33], [0, h + .345]); lathe(body, P, coat, 0, 0, 0, 56);
    tube(body, [[0, h - .02, .216], [0, h + .1, .221], [0, h + .2, .2], [0, h + .285, .165]], .0052, M('#e8dcc6', { roughness: .4 }), 18); [-1, 1].forEach(s => { const p = box(body, .06, .012, .014, seam, s * .115, h + .08, .183, .005); p.rotation.set(0, s * .56, s * .35); });
    lathe(body, [[.16, h - .06], [.196, h - .055], [.2, h - .03], [.17, h - .02]], M(dim(o.coat, .72), { roughness: .95 }), 0, 0, 0, 44); lathe(body, [[.12, h + .3], [.145, h + .315], [.14, h + .36], [.12, h + .365]], coat, 0, 0, 0, 36);
  }
  fuse(body);
  /* legs from the hip; boots for the street, white skates for the ice */
  const legs = [-1, 1].map(s => { const a = G(k, s * .078, h, 0), l = G(a), L = h - .075, tr = M(o.trousers, { roughness: .9 }); cyl(l, .064, .052, L, tr, 0, -L / 2, 0, 18); fuse(l);
    const boot = keep(G(a)), B = M(o.boots, { roughness: .6 }); cyl(boot, .058, .06, .075, B, 0, -h + .075, 0, 20); orb(boot, .06, .046, .098, B, 0, -h + .044, .034); box(boot, .115, .02, .2, M(dim(o.boots, .6)), 0, -h + .01, .03, .009); const f = ring(boot, .055, .016, M('#efe4d3', { roughness: 1 }), 0, -h + .113, 0); f.rotation.x = PI / 2; fuse(boot);
    const sk = keep(G(a)), W = M('#f2f0ec', { roughness: .45 }), I = M('#b7c1cc', { roughness: .3 }); cyl(sk, .058, .054, .1, W, 0, -h + .085, 0, 20); orb(sk, .054, .042, .092, W, 0, -h + .044, .034); box(sk, .1, .016, .19, M('#5a4a4c'), 0, -h + .008, .026, .006); [-.045, .085].forEach(z => box(sk, .014, .034, .034, I, 0, -h - .014, z, .004)); box(sk, .012, .018, .235, I, 0, -h - .036, .03, .005); tube(sk, [[0, -h - .036, .14], [0, -h - .03, .158], [0, -h - .012, .163]], .0065, I, 8); [0, 1, 2].forEach(i => box(sk, .05, .006, .01, M('#6d7f97'), 0, -h + .068 + i * .022, .056 - i * .001, .002)); fuse(sk); sk.visible = false; a.userData = { boot, sk }; return a; });
  /* head */
  const still = G(hd); hd.scale.setScalar(o.headK); orb(still, R, R * .985, R * .97, S, 0, CY, 0); cyl(still, .075, .08, .07, S, 0, -.005, 0, 18);
  [-1, 1].forEach(s => { const c = orb(still, .044, .029, .009, M('#e59f92', { roughness: .95 }), ...at(s * .66, -.23, R * .976)); c.lookAt(...at(s * .66, -.23, 5)); });
  orb(still, .021, .018, .018, M(dim(o.skin, .93)), ...at(0, -.1, R)); if (o.freckles) [-1, 1].forEach(s => [[.3, -.13], [.4, -.19], [.47, -.11]].forEach(([a, b]) => ball(still, .0062, M('#cf8a62'), ...at(s * a, b, R * .972))));
  const H = M(o.hair, { roughness: .74 }), H2 = M(o.hair2 || o.hair, { roughness: .74 }), top = add(still, new THREE.SphereGeometry(R * 1.07, 40, 22, 0, PI * 2, 0, PI * .5), H, 0, CY + .005, -.01); top.rotation.x = -.5;
  if (o.style === 'wave') {
    [[-.5, .42, .5], [-.2, .5, .2], [.14, .5, -.25], [.46, .42, -.5]].forEach(([a, e, z]) => { const f = orb(still, .082, .046, .03, H, ...at(a, e, R * 1.02)); f.rotation.set(-.5, a * .9, z); });
    orb(still, .222, .27, .135, H, 0, .06, -.095);
    [-1, 1].forEach(s => { [[[.2, .27, .07], [.236, .17, .075], [.222, .06, .1], [.196, -.05, .15], [.212, -.16, .185], [.178, -.27, .2], [.196, -.37, .19]], [[.21, .27, .02], [.252, .15, .02], [.236, .03, .05], [.258, -.08, .07], [.232, -.19, .1], [.25, -.3, .1]], [[.2, .26, -.05], [.25, .13, -.05], [.262, 0, -.04], [.246, -.12, -.03], [.266, -.23, -.02], [.24, -.34, -.03]]].forEach((L, i) => lock(still, L.map(([x, y, z]) => [s * x, y, z]), [.05, .056, .058][i], i % 2 ? H2 : H)); });
    for (let j = -3; j <= 3; j++) { const a = j * .36, L = []; for (let i = 0; i < 7; i++) { const w = (i % 2 ? .016 : -.016) * (i ? 1 : 0), q = .215 + .02 * i / 6; L.push([sin(a) * q + w, .22 - i * .098 + (j % 2 ? .02 : 0), -cos(a) * (.18 + .012 * i) + w]); } lock(still, L, .062, j % 2 ? H2 : H); }
  } else if (o.style === 'short') {
    [[-.52, .4, .55], [-.24, .47, .3], [.06, .49, .2], [.36, .45, .1]].forEach(([a, e, z]) => { const f = orb(still, .078, .04, .03, H, ...at(a, e, R * 1.02)); f.rotation.set(-.5, a * .9, z); }); [-1, 1].forEach(s => { orb(still, .035, .07, .07, H, s * .222, .215, .02); const e = orb(still, .022, .036, .026, S, s * .236, .165, .015); e.rotation.z = -s * .2; }); orb(still, .215, .15, .12, H, 0, .17, -.115);
  } else { const r = rng(4); for (let i = 0; i < 22; i++) { const a = -PI * .62 + i / 21 * PI * 1.24, e = .36 + r() * .16 - abs(a) * .13; orb(still, .046, .043, .04, H, ...at(a, e, R * 1.02)); } for (let i = 0; i < 24; i++) { const a = PI * .5 + r() * PI, e = -.5 + r() * .9; orb(still, .055, .052, .05, H, ...at(a, e, R * .98)); } [-1, 1].forEach(s => { const e = orb(still, .022, .036, .026, S, s * .236, .165, .02); e.rotation.z = -s * .2; }); }
  fuse(still); const hat = keep(G(hd, 0, CY + .092, -.022)); woolHat(hat, .222, ...o.hat); hat.rotation.set(-.24, 0, o.id === 'ben' ? .1 : -.07); fuse(hat);
  /* the face moves: eyes, brows, mouth */
  const eyes = [-1, 1].map(s => { const q = keep(G(hd, ...at(s * .36, .045, R * .955))); q.lookAt(...at(s * .36, .045, 5)); orb(q, .031, .036, .02, dark, 0, 0, 0); ball(q, .0105, M('#ffffff'), .011, .013, .017); ball(q, .005, M('#ffffff'), -.01, -.011, .018); if (o.adult) [-.5, 0, .5].forEach(a => { const l = cap(q, .0032, .014, dark, s * (.023 + .004 * cos(a)), .026 - abs(a) * .004 + a * .013, .004); l.rotation.z = -s * (1 - a * .7); }); return fuse(q); });
  const lids = [-1, 1].map(s => { const q = keep(G(hd, ...at(s * .36, .04, R * .985))); q.lookAt(...at(s * .36, .04, 5)); const l = ring(q, .027, .0052, dark, 0, .008, .004, PI * .86); l.rotation.z = PI * 1.07; q.visible = false; return q; });
  const brow = [-1, 1].map(s => { const q = keep(G(hd, ...at(s * .37, .27, R * .985))); q.lookAt(...at(s * .37, .27, 5)); const b = ring(q, .044, o.adult ? .0052 : .0066, M(dim(o.hair, .85)), 0, -.036, 0, PI * .5); b.rotation.z = PI * .25; return q; });
  const mouth = keep(G(hd, ...at(0, -.27, R * .975))); mouth.lookAt(...at(0, -.27, 5)); const smile = ring(mouth, .05, .0078, M(o.adult ? '#a34a50' : '#8a3b40'), 0, .034, 0, PI * .72); smile.rotation.z = PI * 1.14;
  const open = G(mouth, 0, -.004, 0); orb(open, .04, .034, .012, M('#7d3339', { roughness: .4 }), 0, 0, .002); orb(open, .026, .014, .008, M('#d98084'), 0, -.016, .0085); fuse(open); open.scale.setScalar(.001);
  /* arms with mittens: z lifts outwards, x swings forward */
  const al = o.adult ? .25 : .2, arm = s => { const a = G(k, s * (o.adult ? .165 : .172), neck - .085, .015), i = G(a), Mi = M(o.hands, { roughness: .95 }); cap(i, .054, al, coat, 0, -al * .56, 0); lathe(i, [[.044, 0], [.06, .004], [.062, .04], [.05, .046]], M(dim(o.hands, .84), { roughness: 1 }), 0, -al - .06, 0, 22); orb(i, .052, .06, .048, Mi, 0, -al - .1, 0); orb(i, .02, .032, .022, Mi, -s * .043, -al - .078, .02).rotation.z = -s * .5; fuse(i); a.userData = { hand: G(a, 0, -al - .11, .03) }; return a; };
  const L = arm(-1), Rr = arm(1);
  /* a telephone in the right hand */
  const phone = keep(G(Rr.userData.hand)); box(phone, .088, .165, .014, M('#3f3a4c', { roughness: .35 }), 0, 0, 0, .008); const scr = keep(add(phone, new THREE.PlaneGeometry(.074, .146), new THREE.MeshBasicMaterial({ map: screenPic(), toneMapped: false }), 0, 0, .0085, false)); scr.receiveShadow = false; phone.rotation.set(1.35, 0, 0); phone.position.set(0, -.02, .05); phone.visible = false;
  let scarf = null; if (o.scarf) { const q = keep(G(k)), z = o.adult ? .78 : .74, m = o.id === 'ben' ? striped('#4f74a3', '#efe6d6', 4, .5, 9, { two: 1 }) : plain(o.scarf, .8, 24, { two: 1, bump: 2 }); q.scale.set(z, z, z * (o.adult ? .84 : .95)); q.position.y = neck - .485 * z - .012; scarf = neckScarf(q, m, o.scarf, { w: .066, tails: o.adult ? [.2, .27] : [.24, .31] }); scarf.userData.box = q; }
  g.traverse(m => { if (m.isMesh && m.geometry.attributes.position.count < 40) m.castShadow = false; });
  const p = { o, g, k, body, hd, L, R: Rr, legs, eyes, lids, brow, smile, open, scarf, phone, hat, id: o.id, blink: 1 + (o.id.length * 7 % 5) * .5,
    st: { x: 0, y: 0, z: 0, ry: 0, s: .5 * o.tall, vis: 1, l: .3, lx: 0, r: .3, rx: 0, turn: 0, nod: 0, tilt: 0, lean: 0, pitch: 0, up: 0, sq: 0, say: 0, glad: 0, ll: 0, lr: 0, lol: 0, lor: 0, sk: 0, ph: 0, on: 0, tel: 0, wear: 1, fly: 0, cold: 0, shut: 0, wk: 0, ov: 0, u: 0, ok: .66, sit: 0 } };
  return p;
}
let scr; function screenPic() { return scr || (scr = T.paint(128, 256, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#dff0ea'); q.addColorStop(1, '#a9cfc4'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.fillStyle = '#2f7159'; x.beginPath(); x.arc(64, 170, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(57, 152, 14, 26); x.strokeStyle = '#2f7159'; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const k = 10 + 22 * abs(sin(i * 1.7)); x.beginPath(); x.moveTo(20 + i * 11, 74 - k / 2); x.lineTo(20 + i * 11, 74 + k / 2); x.stroke(); } })); }

/* put the numbers on the figure; t = time for breathing and blinking, lip = 0…1 how wide the mouth is open now */
export function pose(p, t, dt, lip = 0) {
  const q = p.st, c = q.sk, f = q.ph, br = sin(t * 1.7 + p.blink), sh = q.cold ? sin(t * 38) * .012 * q.cold : 0; p.g.visible = q.vis > .02; if (!p.g.visible) return;
  p.g.position.set(q.x + sh, q.y, q.z); p.g.rotation.y = q.ry; p.g.scale.setScalar(q.s * min(1, q.vis)); const on = q.on > .5; p.legs.forEach(l => { l.userData.boot.visible = !on; l.userData.sk.visible = on; });
  /* skating: a long push to one side, then to the other */
  const s = sin(f), pushL = max(0, s) * c, pushR = max(0, -s) * c; p.k.position.y = q.up + (on ? .045 : 0) - .012 * abs(s) * c; p.k.scale.set(1 + q.sq * .5, 1 - q.sq + br * .003, 1 + q.sq * .5); p.k.rotation.set(q.pitch + .13 * c, 0, q.lean - s * .1 * c + sin(t * .8) * .006);
  const w = s * .62 * q.wk; p.k.position.y += abs(cos(f)) * .018 * q.wk; p.legs[0].rotation.set(q.ll + w - 1.45 * q.sit + pushL * .72 - pushR * .16, 0, -q.lol - pushL * .34); p.legs[1].rotation.set(q.lr - w - 1.45 * q.sit + pushR * .72 - pushL * .16, 0, q.lor + pushR * .34);
  p.hd.rotation.set(q.nod - .1 * c + sin(t * .9) * .012, q.turn, q.tilt + sin(t * .63) * .016 + s * .05 * c);
  p.L.rotation.set(q.lx - w * .8 - (pushR - pushL * .6) * .75, 0, -q.l - br * .012 - .18 * c); p.R.rotation.set(q.rx + w * .8 * (q.tel > .5 ? 0 : 1) - (pushL - pushR * .6) * .75, 0, q.r + br * .012 + .18 * c); p.phone.visible = q.tel > .5;
  const m = q.say * lip, big = max(m, q.glad * .95); p.open.scale.set(max(.001, big > .03 ? .72 + .3 * big : .001), max(.001, big > .03 ? .28 + .95 * big : .001), big > .03 ? 1 : .001); p.smile.visible = big < .1;
  p.blink -= dt; if (p.blink < -.13) p.blink = 1.6 + Math.random() * 3.2; const shut = p.blink < 0 || q.glad > .6 || q.shut > .5; p.eyes.forEach(e => { e.visible = !shut; }); p.lids.forEach(e => { e.visible = shut; }); p.brow.forEach(b => { b.position.y = CY + sin(.27) * .2335 + q.say * .004 * (1 + sin(t * 3)) + q.glad * .012; });
  if (p.scarf) { p.scarf.userData.box.visible = q.wear > .5; const v = q.fly; if (p.fv !== v) { p.fv = v; p.scarf.userData.free(v, 0); } }
}
export const rest = { wk: 0, ov: 0, sit: 0, l: .3, lx: 0, r: .3, rx: 0, turn: 0, nod: 0, tilt: 0, lean: 0, pitch: 0, up: 0, sq: 0, say: 0, glad: 0, ll: 0, lr: 0, lol: 0, lor: 0, sk: 0, cold: 0, shut: 0, fly: 0 };
