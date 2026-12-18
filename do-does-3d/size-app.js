/* "Size it up!" — Spotlight 4 workbook, Module 8, ex. 5 "Read and complete the questions. Then do the quiz!" as a 3D deck.
   A sunny toy studio: a round stage edged with a measuring tape, two podiums A and B, twelve procedural toy animals
   (soft clay look, swept bodies, glossy eyes that blink). Each question: complete it with the comparative (the book's example
   "bigger" is already filled in), then tap A or B; the answer is "sized up" once: true sizes, tapes, rings, a lightbulb, a magnifier.
   Fixed 1600×900 stage; fingers tap on lift, the Pencil writes red, the red-pen button lets a finger write too;
   palm / two-finger / zoom protection. Sounds: soft water drops only. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const gsap = window.gsap;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const q = new URLSearchParams(location.search);
const LOW = q.has('low') || (!q.has('high') && ((navigator.maxTouchPoints || 0) > 1 || /iPad|iPhone|Android/i.test(navigator.userAgent)));
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
const STAR0 = STAR.replace('#FFC531', '#e5edf0').replace('#E0A010', '#c3d3cc');

/* ======================= sound: soft water drops only ======================= */
let AC = null, master = null, verb = null;
function ac() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C();
    master = AC.createGain(); master.gain.value = .3; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; master.connect(lp); lp.connect(AC.destination);
    verb = AC.createConvolver(); const n = AC.sampleRate * 1.4, b = AC.createBuffer(2, n, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    verb.buffer = b; const vg = AC.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(lp); }
  if (AC.state === 'suspended') AC.resume(); return AC;
}
function drop(f, at = 0, vol = .5) {
  const c = ac(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); o.frequency.exponentialRampToValueAtTime(f * .92, t + .3);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + .32);
  o.connect(g); g.connect(master); g.connect(verb); o.start(t); o.stop(t + .36);
}
const SND = {
  tap: () => drop(620, 0, .35),
  right: () => [523, 659, 784].forEach((f, i) => drop(f, i * .1, .45)),
  wrong: () => { drop(330, 0, .4); drop(262, .14, .4); },
  win: () => [523, 587, 659, 784, 880].forEach((f, i) => drop(f, i * .11, .4)),
  pop: () => drop(700, 0, .3),
  tick: i => drop(392 * Math.pow(2, i / 12), 0, .28),
  splash: () => { for (let i = 0; i < 5; i++) drop(rnd(300, 560), i * .05 + rnd(0, .03), .2); }
};
document.addEventListener('pointerdown', () => ac(), { capture: true, once: true });

/* ======================= renderer, scene, light ======================= */
const canvas = $('#gl');
let R = null;
try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { console.warn('no WebGL', e); }
const maxPR = Math.min(window.devicePixelRatio || 1, LOW ? 1.5 : 1.75); let PR = LOW ? Math.min(1.25, maxPR) : maxPR;
if (R) { R.setPixelRatio(PR); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.outputColorSpace = THREE.SRGBColorSpace;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; }
const cam = new THREE.PerspectiveCamera(34, 1, .1, 600);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#dff1f7', 45, 140);
if (R) { const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5; }
scene.add(new THREE.HemisphereLight('#e8f6ff', '#b5e09a', .95));
const sun = new THREE.DirectionalLight('#fff0d8', 2.2); sun.position.set(5, 12, 9); sun.castShadow = true;
{ const s = sun.shadow; s.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(s.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); s.bias = -.0004; s.normalBias = .025; s.radius = 4; }
scene.add(sun, sun.target);
const fillL = new THREE.DirectionalLight('#d7ebff', .55); fillL.position.set(-9, 5, 5); scene.add(fillL);

/* ======================= materials + geometry helpers ======================= */
const MC = new Map();
function toy(c, o = {}, key) {
  const k = key || (c + '|' + Object.entries(o).map(([a, b]) => a + ':' + b).join(','));
  if (!o.map && MC.has(k)) return MC.get(k);
  const p = Object.assign({ color: c, roughness: .55, metalness: 0 }, o); let m;
  if (LOW) { ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'sheenColor'].forEach(x => delete p[x]); m = new THREE.MeshStandardMaterial(p); }
  else m = new THREE.MeshPhysicalMaterial(Object.assign({ clearcoat: .3, clearcoatRoughness: .5 }, p));
  if (!o.map) MC.set(k, m); return m;
}
const VC = toy('#ffffff', { vertexColors: true, roughness: .52 }, 'vc');
const SPH = new THREE.SphereGeometry(1, 36, 24);
function put(m, par, p, s, r) { if (p) m.position.set(...p); if (s !== undefined) (typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s)); if (r) m.rotation.set(...r);
  m.castShadow = true; m.receiveShadow = true; if (par) par.add(m); return m; }
const ell = (par, mat, p, s, r) => put(new THREE.Mesh(SPH, mat), par, p, s, r);
const grp = (par, p, r) => { const g = new THREE.Group(); if (p) g.position.set(...p); if (r) g.rotation.set(...r); par.add(g); return g; };
// a point on an ellipsoid (centre c, radii r) in direction d, and the outward normal there
const onE = (c, r, d, push = 0) => { const k = 1 / Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]) * (1 + push); return [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k]; };
const nE = (r, d) => { const k = 1 / Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]); return [d[0] * k / r[0] / r[0], d[1] * k / r[1] / r[1], d[2] * k / r[2] / r[2]]; };

/* a swept tube with a varying (elliptic) radius: bodies, necks, tails, legs, trunks */
function sweepGeo(pts, radii, o = {}) {
  const seg = o.seg || 40, rs = o.rs || 22, sy = o.sy || 1, sz = o.sz || 1;
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const n = radii.length - 1, Rf = t => { const x = clamp(t, 0, 1) * n, i = Math.min(Math.floor(x), n - 1), f = x - i, s = f * f * (3 - 2 * f); return radii[i] + (radii[i + 1] - radii[i]) * s; };
  const P = [], C = [], UV = [], I = [], col = o.col, c = new THREE.Color();
  let side = null; const T = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3(), Y = V3(0, 1, 0), X = V3(1, 0, 0);
  const ends = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = curve.getPointAt(t); curve.getTangentAt(t, T);
    if (!side) { side = new THREE.Vector3().crossVectors(T, o.ref ? V3(...o.ref) : Y); if (side.lengthSq() < .04) side.crossVectors(T, X); side.normalize(); if (side.z < 0 && !o.ref) side.negate(); }
    else side.addScaledVector(T, -side.dot(T)).normalize();
    up.crossVectors(side, T).normalize();
    const r = Rf(t);
    for (let j = 0; j <= rs; j++) { const a = j / rs * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      tmp.copy(up).multiplyScalar(ca * sy * r).addScaledVector(side, sa * sz * r).add(p); P.push(tmp.x, tmp.y, tmp.z); UV.push(t * (o.uvL || 1), j / rs);
      if (col) { col(t, ca, sa, c); C.push(c.r, c.g, c.b); } }
    if (i === 0 || i === seg) ends.push([p.clone(), T.clone(), t]);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b = a + rs + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  ends.forEach(([p, Tn, t], k) => { const ci = P.length / 3; P.push(p.x, p.y, p.z); UV.push(t, .5); if (col) { col(t, 0, 0, c); C.push(c.r, c.g, c.b); }
    const base = k === 0 ? 0 : seg * (rs + 1);
    for (let j = 0; j < rs; j++) { if (k === 0) I.push(ci, base + j + 1, base + j); else I.push(ci, base + j, base + j + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= seg; i++) { const a = i * (rs + 1), b = a + rs; const v = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
const sweep = (par, mat, pts, radii, o = {}) => put(new THREE.Mesh(sweepGeo(pts, radii, o), o.col ? VC : mat), par, o.p, o.s, o.r);
const tc = new THREE.Color();
const belly = (top, bot, thr = .15, soft = .45) => (t, ca, sa, c) => { c.set(top).lerp(tc.set(bot), smooth((-ca - thr) / soft)); };

/* eyes: glossy white, a big pupil and a glint; the inner group blinks */
const EW = toy('#ffffff', { roughness: .12, clearcoat: 1 }, 'eyeW'), EB = toy('#1b1a2b', { roughness: .08, clearcoat: 1 }, 'eyeB'), GLINT = new THREE.MeshBasicMaterial({ color: '#ffffff' });
function eye(a, par, p, dir, r, o = {}) {
  const g = grp(par, p); g.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(...dir).normalize()); const lid = grp(g);
  ell(lid, o.white || EW, [0, 0, 0], r); const pu = o.pup || .6; ell(lid, EB, [0, 0, r * .5], [r * pu, r * pu, r * .55]);
  const gl = ell(lid, GLINT, [r * .22, r * .3, r * .97], r * .18); gl.castShadow = false;
  a.eyes.push(lid); a.eyeAt.push(g); g.userData.r = r; return g;
}

/* ======================= the toy animals (head along +x, feet on y = 0) ======================= */
function mkA(key) { const root = new THREE.Group(), body = new THREE.Group(); root.add(body); return { key, root, body, eyes: [], eyeAt: [], upd: [], blinkT: rnd(1, 4), p: {} }; }
const DARK = toy('#2b2433', { roughness: .4 }), PINK = toy('#f49ab0', { roughness: .45 }), WHITE = toy('#fffdf6', { roughness: .35 });

function mkWhale() {
  const a = mkA('whale'), b = a.body, top = '#4c86da', bot = '#eaf3fc';
  const water = put(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, .14, 64), toy('#6fd0f5', { roughness: .08, transparent: true, opacity: .8 }, 'water')), a.root, [0, .07, 0]);
  water.castShadow = false; a.p.water = water;
  const sw = grp(b, [0, 0, 0]); a.p.sw = sw;
  sweep(sw, null, [[-1.62, .92, 0], [-1.25, .66, 0], [-.55, .58, 0], [.3, .66, 0], [1.0, .72, 0], [1.38, .68, 0]], [.05, .2, .44, .6, .63, .58, .42, .06], { sz: 1.08, col: belly(top, bot, .05, .5) });
  const fl = grp(sw, [-1.55, .88, 0]); a.p.fluke = fl; const fm = toy(top, { roughness: .45 });
  ell(fl, fm, [-.22, .04, .3], [.34, .05, .3], [0, .55, 0]); ell(fl, fm, [-.22, .04, -.3], [.34, .05, .3], [0, -.55, 0]);
  const fpm = toy('#5b93e0'); a.p.flip = [1, -1].map(s => { const g = grp(sw, [.45, .38, .58 * s]); ell(g, fpm, [-.18, -.06, .08 * s], [.36, .05, .15], [.5 * s, -.45 * s, -.35]); return g; });
  [1, -1].forEach(s => eye(a, sw, [.98, .78, .52 * s], [.35, .15, s], .1, { pup: .65 }));
  ell(sw, PINK, [1.0, .62, .55], [.09, .06, .04]); ell(sw, PINK, [1.0, .62, -.55], [.09, .06, .04]);
  ell(sw, DARK, [.62, 1.17, 0], [.07, .04, .1]);   // blowhole
  a.upd.push(t => { sw.position.y = .05 * Math.sin(t * 1.1); sw.rotation.z = .03 * Math.sin(t * 1.1 + .8); fl.rotation.z = .22 * Math.sin(t * 1.5); a.p.flip.forEach((f, i) => f.rotation.x = (i ? -1 : 1) * .15 * Math.sin(t * 1.5 + 1)); });
  return a;
}
function mkHippo() {
  const a = mkA('hippo'), b = a.body, C = '#a58fd0', m = toy(C), lite = toy('#c9b6ea'), pk = toy('#f6b3c6');
  ell(b, m, [0, 1.0, 0], [1.05, .76, .74]);
  ell(b, lite, [.15, .82, 0], [.85, .55, .62]);
  [[.55, .42], [-.55, .42], [.55, -.42], [-.55, -.42]].forEach(([x, z]) => { sweep(b, m, [[x, .8, z], [x, .05, z]], [.25, .26, .27], { seg: 6 }); ell(b, WHITE, [x + .2, .08, z], [.06, .06, .08]); });
  const h = grp(b, [1.0, 1.15, 0]); a.p.head = h;
  ell(h, m, [0, 0, 0], [.55, .5, .52]);
  ell(h, pk, [.48, -.2, 0], [.42, .36, .56]);
  [1, -1].forEach(s => { ell(h, DARK, [.83, -.0, .17 * s], [.05, .05, .06]); ell(h, m, [.12, .32, .24 * s], .15); eye(a, h, [.18, .38, .26 * s], [.35, .55, .75 * s], .1);
    const e = grp(h, [-.12, .45, .3 * s]); ell(e, m, [0, .08, 0], [.08, .14, .1]); ell(e, pk, [.03, .08, 0], [.04, .09, .06]); (a.p.ears = a.p.ears || []).push(e); });
  sweep(h, DARK, [-1.15, -.6, 0, .6, 1.15].map(an => onE([.48, -.2, 0], [.42, .36, .56], [Math.cos(an), -.38, Math.sin(an)], .01)), [.024, .024], { rs: 8, seg: 20 });
  ell(h, WHITE, [.86, -.3, .12], [.04, .07, .04]); ell(h, WHITE, [.86, -.3, -.12], [.04, .07, .04]);
  const tl = grp(b, [-1.02, 1.05, 0]); sweep(tl, m, [[0, 0, 0], [-.2, -.15, 0], [-.28, -.32, 0]], [.07, .05, .03], { seg: 10 }); a.p.tail = tl;
  a.upd.push(t => { b.scale.set(1, 1 + .012 * Math.sin(t * 1.4), 1); a.p.ears.forEach((e, i) => e.rotation.x = (i ? -1 : 1) * .25 * Math.max(0, Math.sin(t * 2.3 + i))); h.rotation.z = .04 * Math.sin(t * .7); tl.rotation.y = .3 * Math.sin(t * 2); });
  return a;
}
function mkKangaroo() {
  const a = mkA('kangaroo'), b = a.body, C = '#d98a4c', m = toy(C), lite = toy('#f6d7ae'), pk = toy('#f2a8a0');
  const tail = grp(b, [-.3, .82, 0]); a.p.tail = tail;
  sweep(tail, m, [[.1, .1, 0], [-.45, -.25, 0], [-.95, -.6, 0], [-1.45, -.74, 0]], [.24, .2, .15, .1, .05], { seg: 30 });
  ell(b, m, [0, 1.3, 0], [.5, .78, .46], [0, 0, -.28]);
  ell(b, lite, [.2, 1.2, 0], [.36, .6, .38], [0, 0, -.28]);
  [1, -1].forEach(s => { ell(b, m, [-.05, .62, .3 * s], [.44, .42, .24]); ell(b, m, [.18, .08, .33 * s], [.5, .08, .13]);
    sweep(b, m, [[.3, 1.62, .28 * s], [.5, 1.45, .3 * s], [.62, 1.3, .26 * s]], [.09, .07, .06], { seg: 10 }); ell(b, m, [.65, 1.26, .25 * s], .07); });
  const h = grp(b, [.42, 2.12, 0]); a.p.head = h;
  ell(h, m, [0, 0, 0], [.3, .27, .26]); ell(h, lite, [.22, -.08, 0], [.2, .15, .16]); ell(h, DARK, [.4, -.04, 0], [.05, .04, .07]);
  a.p.ears = [1, -1].map(s => { const e = grp(h, [-.08, .2, .13 * s], [.25 * s, 0, 0]); ell(e, m, [0, .2, 0], [.08, .25, .12]); ell(e, pk, [.03, .2, 0], [.04, .18, .07]); return e; });
  [1, -1].forEach(s => eye(a, h, [.17, .1, .17 * s], [.55, .25, .8 * s], .075));
  // a joey peeking out of the pouch
  const j = grp(b, [.42, 1.0, 0]); ell(j, m, [0, 0, 0], [.15, .14, .14]); ell(j, DARK, [.15, -.01, 0], [.03, .025, .04]);
  [1, -1].forEach(s => { eye(a, j, [.09, .05, .07 * s], [.6, .2, .7 * s], .035); ell(j, m, [-.04, .14, .07 * s], [.04, .09, .05]); }); a.p.joey = j;
  a.upd.push(t => { a.p.ears.forEach((e, i) => e.rotation.z = .15 * Math.max(0, Math.sin(t * 1.7 + i * 2))); tail.rotation.z = .04 * Math.sin(t * 1.2); h.rotation.z = .05 * Math.sin(t * .8); j.position.y = 1.0 + .03 * Math.sin(t * 1.6); });
  return a;
}
function mkSheep() {
  const a = mkA('sheep'), b = a.body, wool = toy('#fbf7ee', { roughness: .95, clearcoat: 0, sheen: 1, sheenRoughness: .8, sheenColor: '#ffffff' }), d = toy('#3c3340', { roughness: .45 });
  const N = 34; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    ell(b, wool, [Math.cos(th) * r * .78, 1.02 + y * .5, Math.sin(th) * r * .55], .27 + .05 * Math.sin(i * 7.3)); }
  [[.42, .26], [-.42, .26], [.42, -.26], [-.42, -.26]].forEach(([x, z]) => { sweep(b, d, [[x, .7, z], [x, .05, z]], [.08, .07, .08], { seg: 6 }); ell(b, d, [x + .03, .05, z], [.09, .06, .08]); });
  const h = grp(b, [.9, 1.22, 0], [0, 0, -.35]); a.p.head = h;
  ell(h, d, [0, 0, 0], [.25, .3, .23]); ell(h, wool, [-.05, .26, 0], .17); ell(h, wool, [-.12, .2, .1], .12); ell(h, wool, [-.12, .2, -.1], .12);
  [1, -1].forEach(s => { const e = ell(h, d, [-.02, .08, .27 * s], [.16, .05, .08], [0, .4 * s, -.3]); eye(a, h, [.13, .07, .14 * s], [.55, .2, .8 * s], .07); });
  ell(h, PINK, [.24, -.16, 0], [.04, .03, .06]);
  const tl = grp(b, [-.86, 1.12, 0]); ell(tl, wool, [-.05, 0, 0], .15); a.p.tail = tl;
  a.upd.push(t => { h.rotation.z = -.35 + .05 * Math.sin(t * 1.3); h.position.y = 1.22 + .015 * Math.sin(t * 6) * Math.max(0, Math.sin(t * .7)); tl.rotation.y = .5 * Math.sin(t * 5) * Math.max(0, Math.sin(t * .9)); });
  return a;
}
let GIRAFFE_T = null;
function giraffeTex() {
  if (GIRAFFE_T) return GIRAFFE_T; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#f7c64a'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#c0702a';
  const pts = []; for (let i = 0; i < 44; i++) pts.push([rnd(0, 512), rnd(0, 512)]);
  for (const [px, py] of pts) for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { x.beginPath(); const n = 9, r0 = rnd(26, 40);
    for (let k = 0; k <= n; k++) { const an = k / n * Math.PI * 2, r = r0 * (.75 + .35 * Math.sin(k * 2.7 + px)); x.lineTo(px + ox + Math.cos(an) * r, py + oy + Math.sin(an) * r * .85); } x.fill(); }
  GIRAFFE_T = new THREE.CanvasTexture(c); GIRAFFE_T.colorSpace = THREE.SRGBColorSpace; GIRAFFE_T.wrapS = GIRAFFE_T.wrapT = THREE.RepeatWrapping; GIRAFFE_T.anisotropy = 4; return GIRAFFE_T;
}
function mkGiraffe() {
  const a = mkA('giraffe'), b = a.body, T = giraffeTex(), m = toy('#ffffff', { map: T, roughness: .55 }), m2 = toy('#ffffff', { map: (() => { const t = T.clone(); t.repeat.set(1, 3); return t; })(), roughness: .55 }),
    br = toy('#8a4b1a', { roughness: .5 }), lite = toy('#fbe2a6');
  ell(b, m, [0, 2.0, 0], [.78, .48, .4]);
  [[.48, .2], [-.48, .2], [.48, -.2], [-.48, -.2]].forEach(([x, z]) => { sweep(b, m2, [[x, 1.85, z], [x * 1.02, 1.0, z * 1.1], [x * 1.04, .1, z * 1.15]], [.13, .1, .08, .085], { seg: 12, uvL: 2 }); put(new THREE.Mesh(new THREE.CylinderGeometry(.1, .11, .12, 16), br), b, [x * 1.04, .06, z * 1.15]); });
  const nk = grp(b, [.55, 2.1, 0]); a.p.neck = nk;
  sweep(nk, m2, [[0, 0, 0], [.25, .6, 0], [.45, 1.2, 0], [.53, 1.48, 0]], [.27, .2, .16, .15], { seg: 24, uvL: 2 });
  sweep(nk, br, [[-.15, .25, 0], [.08, .78, 0], [.3, 1.3, 0], [.38, 1.52, 0]], [.07, .07, .06, .03], { seg: 20, rs: 10, sz: .5 });
  const h = grp(nk, [.66, 1.58, 0], [0, 0, -.32]); a.p.head = h;
  ell(h, m, [0, 0, 0], [.33, .18, .18]); ell(h, lite, [.27, -.05, 0], [.15, .13, .14]); ell(h, DARK, [.41, 0, .06], .022); ell(h, DARK, [.41, 0, -.06], .022);
  [1, -1].forEach(s => { sweep(h, br, [[-.1, .12, .08 * s], [-.14, .32, .1 * s]], [.035, .03], { seg: 6, rs: 10 }); ell(h, br, [-.14, .34, .1 * s], .055);
    const e = grp(h, [-.16, .1, .16 * s], [.4 * s, 0, 0]); ell(e, m, [0, 0, .08 * s], [.07, .04, .12]); (a.p.ears = a.p.ears || []).push(e);
    eye(a, h, [.04, .08, .14 * s], [.5, .3, .8 * s], .07); });
  const tl = grp(b, [-.76, 2.05, 0]); sweep(tl, m2, [[0, 0, 0], [-.12, -.45, 0], [-.14, -.75, 0]], [.04, .03, .025], { seg: 10 }); ell(tl, br, [-.14, -.82, 0], [.06, .1, .06]); a.p.tail = tl;
  a.upd.push(t => { nk.rotation.z = .03 * Math.sin(t * .6); h.rotation.z = -.32 + .06 * Math.sin(t * .9); a.p.ears.forEach((e, i) => e.rotation.y = .3 * Math.max(0, Math.sin(t * 2.1 + i * 2))); tl.rotation.x = .25 * Math.sin(t * 1.8); });
  return a;
}
function mkElephant() {
  const a = mkA('elephant'), b = a.body, m = toy('#a7b1c2', { roughness: .6 }), pk = toy('#f1b9c8'), iv = toy('#fffaf0', { roughness: .3 });
  ell(b, m, [0, 1.42, 0], [1.0, .8, .72]);
  [[.56, .38], [-.56, .38], [.56, -.38], [-.56, -.38]].forEach(([x, z]) => { sweep(b, m, [[x, 1.1, z], [x, .05, z]], [.3, .27, .29], { seg: 8 }); [-.12, 0, .12].forEach(dz => ell(b, iv, [x + .27, .08, z + dz], [.05, .06, .05])); });
  const h = grp(b, [1.02, 1.72, 0]); a.p.head = h;
  ell(h, m, [0, 0, 0], [.6, .58, .55]);
  a.p.ears = [1, -1].map(s => { const e = grp(h, [-.12, .08, .42 * s]); ell(e, m, [-.12, 0, .2 * s], [.1, .6, .5], [0, .35 * s, 0]); ell(e, pk, [-.06, 0, .2 * s], [.05, .48, .4], [0, .35 * s, 0]); return e; });
  [1, -1].forEach(s => { eye(a, h, [.42, .22, .32 * s], [.6, .25, .75 * s], .085); sweep(h, iv, [[.45, -.32, .22 * s], [.68, -.55, .28 * s], [.82, -.58, .27 * s]], [.065, .045, .02], { seg: 10, rs: 12 }); });
  const tr = grp(h, [.5, -.1, 0]); a.p.trunk = tr;
  sweep(tr, m, [[0, 0, 0], [.22, -.3, 0], [.3, -.75, 0], [.36, -1.05, 0], [.48, -1.12, 0]], [.25, .19, .14, .11, .1], { seg: 30 });
  const tl = grp(b, [-1.0, 1.55, 0]); sweep(tl, m, [[0, 0, 0], [-.1, -.35, 0], [-.12, -.6, 0]], [.05, .035, .03], { seg: 8 }); ell(tl, DARK, [-.12, -.66, 0], [.05, .08, .05]); a.p.tail = tl;
  a.upd.push(t => { a.p.ears.forEach((e, i) => e.rotation.y = (i ? -1 : 1) * (.12 + .12 * Math.sin(t * 1.6))); tr.rotation.z = .08 * Math.sin(t * .9); tr.rotation.x = .06 * Math.sin(t * .7); tl.rotation.x = .3 * Math.sin(t * 1.5); });
  return a;
}
function mkSeal() {
  const a = mkA('seal'), b = a.body, top = '#7f8da3', bot = '#d6dde8', m = toy(top), lite = toy('#c3ccd9');
  const sw = grp(b); a.p.sw = sw;
  sweep(sw, null, [[-1.3, .22, 0], [-.85, .42, 0], [-.2, .58, 0], [.35, .78, 0], [.66, 1.12, 0], [.78, 1.42, 0]], [.1, .34, .56, .62, .52, .42, .36, .05], { col: belly(top, bot, .1, .55), sz: 1.05 });
  const h = grp(sw, [.78, 1.36, 0]); a.p.head = h;
  ell(h, lite, [.26, -.1, 0], [.2, .15, .22]); ell(h, DARK, [.44, -.04, 0], [.06, .05, .08]);
  [1, -1].forEach(s => { eye(a, h, [.12, .1, .21 * s], [.55, .2, .8 * s], .1, { pup: .82 });
    [-.04, .02, .08].forEach((dy, k) => sweep(h, DARK, [[.36, -.1 + dy * .4, .15 * s], [.55, -.12 + dy, .35 * s]], [.008, .006], { seg: 4, rs: 5 })); });
  a.p.flip = [1, -1].map(s => { const g = grp(sw, [.4, .45, .5 * s]); ell(g, m, [.08, -.2, .1 * s], [.3, .06, .14], [.6 * s, -.4 * s, -.7]); return g; });
  const rf = grp(sw, [-1.25, .22, 0]); a.p.rear = rf; [1, -1].forEach(s => ell(rf, m, [-.2, -.08, .14 * s], [.26, .04, .13], [0, .45 * s, 0]));
  a.upd.push(t => { h.rotation.z = .07 * Math.sin(t * .8); h.rotation.x = .06 * Math.sin(t * .6); rf.rotation.z = .25 * Math.sin(t * 1.6); sw.scale.set(1, 1 + .015 * Math.sin(t * 1.3), 1); });
  return a;
}
function mkLizard() {
  const a = mkA('lizard'), b = a.body, top = '#4cbf62', bot = '#c6f29b', m = toy(top), dk = toy('#2e9a47');
  const sw = grp(b); a.p.sw = sw;
  sweep(sw, null, [[-1.95, .1, .42], [-1.5, .12, .25], [-.95, .16, -.06], [-.35, .2, 0], [.25, .21, 0], [.7, .21, 0], [1.02, .2, 0], [1.22, .17, 0]], [.02, .04, .08, .14, .16, .14, .13, .12, .04],
    { col: belly(top, bot, .2, .5), sy: .78, sz: 1.15, seg: 60 });
  [[-.2, .06], [.25, -.07], [-.6, -.05], [.5, .07]].forEach(([x, z]) => ell(sw, dk, [x, .315, z], [.07, .02, .06]));
  [1, -1].forEach(s => { eye(a, sw, [.95, .29, .1 * s], [.4, .6, .7 * s], .06);
    [[.42, .45, .66], [-.32, -.42, -.24]].forEach(([x0, x1, x2]) => { sweep(sw, m, [[x0, .2, .1 * s], [x1, .15, .34 * s], [x2, .03, .46 * s]], [.045, .04, .035], { seg: 10, rs: 10 });
      [-.4, 0, .4].forEach(an => ell(sw, m, [x2 + Math.cos(an) * .07, .02, (.46 + Math.sin(an) * .07 + .03) * s], [.05, .015, .02], [0, -an * s, 0])); }); });
  const tg = grp(sw, [1.22, .15, 0]); a.p.tongue = tg; const tm = toy('#ef4d6d');
  sweep(tg, tm, [[0, 0, 0], [.22, -.01, 0]], [.018, .015], { seg: 4, rs: 8 }); [1, -1].forEach(s => sweep(tg, tm, [[.21, -.01, 0], [.3, -.01, .05 * s]], [.012, .008], { seg: 4, rs: 6 }));
  tg.scale.x = .01;
  a.upd.push(t => { const fl = Math.max(0, Math.sin(t * 1.3)); tg.scale.x = .01 + (fl > .97 ? 1 : 0); sw.rotation.y = .05 * Math.sin(t * .8); sw.position.y = .01 * Math.sin(t * 2); });
  return a;
}
function mkMouse() {
  const a = mkA('mouse'), b = a.body, m = toy('#aab3c2', { roughness: .6 }), lite = toy('#dde3ec');
  ell(b, m, [0, .46, 0], [.55, .42, .42]); ell(b, lite, [.18, .38, 0], [.38, .3, .36]);
  const h = grp(b, [.52, .66, 0]); a.p.head = h;
  ell(h, m, [0, 0, 0], [.3, .27, .27]); ell(h, lite, [.22, -.06, 0], [.17, .13, .15]);
  const nose = ell(h, PINK, [.38, -.04, 0], .055); a.p.nose = nose;
  a.p.ears = [1, -1].map(s => { const e = grp(h, [-.08, .22, .2 * s], [.3 * s, .3 * s, 0]); ell(e, m, [0, .14, 0], [.05, .22, .2]); ell(e, PINK, [.025, .14, 0], [.03, .16, .15]); return e; });
  [1, -1].forEach(s => { eye(a, h, [.18, .1, .14 * s], [.6, .2, .75 * s], .065);
    [-.03, .03].forEach(dy => sweep(h, DARK, [[.32, -.04 + dy * .3, .06 * s], [.5, -.02 + dy, .25 * s]], [.006, .005], { seg: 4, rs: 5 })); ell(b, PINK, [.35, .04, .2 * s], [.12, .04, .07]); ell(b, PINK, [-.25, .04, .22 * s], [.13, .04, .08]); });
  const tl = grp(b, [-.52, .36, 0]); a.p.tail = tl;
  sweep(tl, PINK, [[0, 0, 0], [-.4, -.22, .1], [-.8, -.28, -.08], [-1.08, -.1, .02], [-1.15, .14, 0]], [.05, .035, .025, .02], { seg: 30, rs: 10 });
  a.upd.push(t => { nose.scale.setScalar(.055 * (1 + .15 * Math.max(0, Math.sin(t * 9)) * (Math.sin(t * .8) > .3 ? 1 : 0))); a.p.ears.forEach((e, i) => e.rotation.x = (i ? -1 : 1) * (.3 + .08 * Math.sin(t * 2.2 + i))); tl.rotation.y = .2 * Math.sin(t * 1.2); h.rotation.z = .05 * Math.sin(t * .9); });
  return a;
}
function mkDolphin() {
  const a = mkA('dolphin'), b = a.body, top = '#4ea8ea', bot = '#eef8ff', m = toy(top, { roughness: .35 });
  const water = put(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, .14, 64), toy('#6fd0f5', { roughness: .08, transparent: true, opacity: .8 }, 'water')), a.root, [0, .07, 0]); water.castShadow = false; a.p.water = water;
  const sw = grp(b); a.p.sw = sw;
  sweep(sw, null, [[-1.42, .98, 0], [-1.0, .7, 0], [-.35, .58, 0], [.3, .66, 0], [.82, .86, 0], [1.12, .96, 0], [1.48, .94, 0]], [.05, .14, .34, .42, .4, .3, .16, .1, .05], { col: belly(top, bot, .05, .45), sz: .95, seg: 50 });
  const sh = new THREE.Shape(); sh.moveTo(.18, 0); sh.quadraticCurveTo(.08, .32, -.3, .5); sh.quadraticCurveTo(-.22, .2, -.4, 0); sh.lineTo(.18, 0);
  const fin = put(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3, curveSegments: 16 }), m), sw, [-.05, .92, -.035]);
  const fl = grp(sw, [-1.38, .96, 0]); a.p.fluke = fl; [1, -1].forEach(s => ell(fl, m, [-.2, .05, .26 * s], [.3, .045, .24], [0, .55 * s, 0]));
  a.p.flip = [1, -1].map(s => { const g = grp(sw, [.45, .5, .36 * s]); ell(g, m, [-.15, -.08, .12 * s], [.3, .045, .12], [.5 * s, -.5 * s, -.5]); return g; });
  [1, -1].forEach(s => eye(a, sw, [.88, 1.0, .29 * s], [.4, .25, .85 * s], .075, { pup: .7 }));
  sweep(sw, DARK, [[1.05, .86, -.2], [1.38, .87, -.08], [1.47, .89, 0], [1.38, .87, .08], [1.05, .86, .2]], [.014, .014], { rs: 6, seg: 14 });
  a.upd.push(t => { sw.position.y = .06 * Math.sin(t * 1.3); sw.rotation.z = .05 * Math.sin(t * 1.3 + 1); fl.rotation.z = .25 * Math.sin(t * 1.8); });
  return a;
}
function mkFrog() {
  const a = mkA('frog'), b = a.body, top = '#6cc24a', m = toy(top), lite = toy('#e1f5a4');
  ell(b, m, [0, .5, 0], [.62, .42, .56]); const th = ell(b, lite, [.3, .34, 0], [.36, .26, .42]); a.p.throat = th;
  [1, -1].forEach(s => { ell(b, m, [.28, .82, .28 * s], .2); eye(a, b, [.34, .92, .3 * s], [.55, .45, .7 * s], .21, { pup: .55 });
    ell(b, m, [-.22, .24, .52 * s], [.36, .2, .2], [0, .3 * s, 0]); ell(b, m, [.02, .05, .66 * s], [.26, .05, .14], [0, -.2 * s, 0]);
    sweep(b, m, [[.38, .42, .36 * s], [.48, .06, .44 * s]], [.08, .07], { seg: 6 }); ell(b, m, [.55, .04, .45 * s], [.12, .035, .1]); ell(b, PINK, [.5, .5, .4 * s], [.06, .04, .03]); });
  const c0 = [0, .5, 0], r0 = [.62, .42, .56];
  sweep(b, DARK, [-.75, -.4, 0, .4, .75].map(an => onE(c0, r0, [Math.cos(an) * .9, .42 - Math.abs(an) * .08, Math.sin(an) * .95], .01)), [.025, .025], { rs: 8, seg: 20 });
  a.upd.push(t => { const p = 1 + .1 * Math.max(0, Math.sin(t * 2.4)); th.scale.set(.36 * p, .26 * p, .42 * p); b.scale.y = 1 + .01 * Math.sin(t * 1.2); });
  return a;
}
function mkLadybird() {
  const a = mkA('ladybird'), b = a.body, red = toy('#e2312c', { roughness: .18, clearcoat: 1, clearcoatRoughness: .1 }), blk = toy('#211f27', { roughness: .3, clearcoat: .6 });
  const c0 = [0, .2, 0], r0 = [.75, .56, .6];
  const shell = put(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), red), b, c0, r0); a.p.shell = shell;
  ell(b, blk, [0, .2, 0], [.72, .12, .57]);
  const seam = []; for (let k = 0; k <= 16; k++) { const x = -.72 + k / 16 * 1.44; seam.push(onE(c0, r0, [x, .56 * Math.sqrt(Math.max(0, 1 - (x / .75) ** 2)) + .001, 0], .004)); }
  sweep(b, blk, seam, [.018, .018], { rs: 8, seg: 30 });
  [[-.35, .5, .3], [.1, .6, .32], [-.05, .45, -.32], [.32, .4, .22], [-.42, .35, -.25], [.3, .45, -.3], [-.55, .3, 0.001]].forEach(([x, y, z]) => {
    const p = onE(c0, r0, [x, y, z], .002), nn = nE(r0, [x, y, z]); const s = put(new THREE.Mesh(new THREE.CircleGeometry(.11, 24), blk), b, p); s.lookAt(V3(...p).add(V3(...nn))); s.castShadow = false; });
  const h = grp(b, [.7, .26, 0]); a.p.head = h;
  ell(h, blk, [0, 0, 0], [.24, .19, .27]); [1, -1].forEach(s => { ell(h, WHITE, [.14, .08, .17 * s], [.05, .045, .06]);
    eye(a, h, [.2, .07, .085 * s], [.7, .2, .7 * s], .035, { pup: .7 });
    const an = grp(h, [.12, .16, .07 * s]); sweep(an, blk, [[0, 0, 0], [.08, .18, .05 * s], [.18, .28, .12 * s]], [.014, .011, .01], { seg: 8, rs: 6 }); ell(an, blk, [.18, .28, .12 * s], .035); (a.p.ant = a.p.ant || []).push(an); });
  [-.35, 0, .35].forEach(x => [1, -1].forEach(s => sweep(b, blk, [[x, .14, .45 * s], [x + .05, .1, .66 * s], [x + .12, .02, .74 * s]], [.025, .02, .016], { seg: 8, rs: 6 })));
  a.upd.push(t => { a.p.ant.forEach((g, i) => { g.rotation.x = .2 * Math.sin(t * 2.6 + i * 1.5); g.rotation.z = .1 * Math.sin(t * 1.9 + i); }); shell.rotation.z = .02 * Math.sin(t * 1.4); });
  return a;
}
const EMOJI = { whale: '🐋', hippo: '🦛', kangaroo: '🦘', sheep: '🐑', giraffe: '🦒', elephant: '🐘', seal: '🦭', lizard: '🦎', mouse: '🐭', dolphin: '🐬', frog: '🐸', ladybird: '🐞' };
const MAKERS = { whale: mkWhale, hippo: mkHippo, kangaroo: mkKangaroo, sheep: mkSheep, giraffe: mkGiraffe, elephant: mkElephant, seal: mkSeal, lizard: mkLizard, mouse: mkMouse, dolphin: mkDolphin, frog: mkFrog, ladybird: mkLadybird };
const AN = {};
for (const k in MAKERS) { const a = MAKERS[k](); a.root.traverse(o => { if (o.isMesh) o.userData.animal = k; }); a.box = new THREE.Box3().setFromObject(a.root); a.root.visible = false; scene.add(a.root); AN[k] = a; }

/* ======================= the studio ======================= */
function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
const TAPE = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#ffd43b'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#e09a00'; x.fillRect(0, 0, 512, 5); x.fillRect(0, 59, 512, 5); x.fillStyle = '#3a2f10';
  for (let i = 0; i < 20; i++) { const X = i * 512 / 20 + 1, L = i % 10 === 0 ? 36 : i % 5 === 0 ? 26 : 15; x.fillRect(X, 5, 4, L); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
const ground = put(new THREE.Mesh(new THREE.CircleGeometry(160, 64), toy('#9ad97a', { roughness: .95, clearcoat: 0 })), scene, [0, -.25, 0], undefined, [-Math.PI / 2, 0, 0]); ground.castShadow = false;
const stageM = toy('#ffeab0', { roughness: .6 }, 'stage');
put(new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.55, .25, 128), stageM), scene, [0, -.125, 0]);
{ const t = TAPE.clone(); t.repeat.set(52, 1); const band = put(new THREE.Mesh(new THREE.CylinderGeometry(6.56, 6.56, .2, 160, 1, true), toy('#ffffff', { map: t, roughness: .5 })), scene, [0, -.12, 0]); band.castShadow = false; }
// a giant measuring-tape rainbow behind the stage (the book's title tapes)
{ const Rr = 8.6, w = 1.0, N = 120, P = [], U = [], I = []; for (let i = 0; i <= N; i++) { const th = i / N * Math.PI, c = Math.cos(th), s = Math.sin(th);
    for (const k of [-1, 1]) { P.push(c * (Rr + k * w / 2), s * (Rr + k * w / 2), 0); U.push(i / N * Math.PI * Rr / 1.2, k < 0 ? 0 : 1); } }
  for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const t = TAPE.clone(); const arch = new THREE.Mesh(g, toy('#ffffff', { map: t, roughness: .5, side: THREE.DoubleSide })); arch.position.set(0, -.25, -9); scene.add(arch);
  [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.CylinderGeometry(.75, .9, .5, 32), toy('#ffc21a', { roughness: .4 })), scene, [s * Rr, 0, -9])); }
// a toy garden around: lollipop trees, bushes, flowers, hills, clouds (all still; merged per material)
const decor = new THREE.Group();
const leafM = ['#7fd36b', '#5ec46f', '#a3e06a', '#4fb86a'].map(c => toy(c, { roughness: .7, clearcoat: .1 })), trunkM = toy('#b07a45', { roughness: .7 });
[[-11, -5, 1.4], [-14, -1, 1.1], [-8.5, -12, 1.6], [11.5, -4, 1.3], [14.5, 0, 1.0], [9, -13, 1.7], [-17, -8, 1.5], [17, -9, 1.4], [0, -16, 1.8], [-4, -15, 1.2], [5, -17, 1.3]].forEach(([x, z, s], i) => {
  put(new THREE.Mesh(new THREE.CylinderGeometry(.16 * s, .22 * s, 1.8 * s, 12), trunkM), decor, [x, .9 * s - .25, z]); ell(decor, leafM[i % 4], [x, 2.3 * s - .25, z], [1.1 * s, 1.05 * s, 1.1 * s]); });
[[-8, 2], [8.5, 1.5], [-10, -2.5], [10.5, -1.5], [-6.5, -8], [7, -9]].forEach(([x, z], i) => { [[0, 0, .8], [.7, -.1, .6], [-.6, -.1, .55]].forEach(([dx, dz, r]) => ell(decor, leafM[(i + 1) % 4], [x + dx, r * .55 - .25, z + dz], [r, r * .8, r])); });
const flowerM = ['#ff7aa8', '#ffd23f', '#ffffff', '#b58cff', '#ff8a5c'].map(c => toy(c, { roughness: .5 }));
for (let i = 0; i < 70; i++) { const an = rnd(0, Math.PI * 2), d = rnd(7.4, 16); const x = Math.cos(an) * d, z = Math.sin(an) * d * .8 - 3; if (z > 4) continue;
  const f = ell(decor, flowerM[i % 5], [x, -.12, z], [.14, .1, .14]); f.castShadow = false; }
[[-40, -60, 22, '#a8dd8c'], [10, -70, 30, '#93d38a'], [55, -55, 20, '#b4e397'], [-70, -40, 18, '#9fd88e']].forEach(([x, z, r, c]) => { const h = ell(decor, toy(c, { roughness: .9, clearcoat: 0 }), [x, -r * .55, z], [r * 1.6, r, r]); h.castShadow = false; });
const cloudM = toy('#ffffff', { roughness: .9, clearcoat: 0, emissive: '#ffffff', emissiveIntensity: .25 });
[[-26, 16, -50], [4, 20, -60], [30, 15, -48], [-8, 25, -75]].forEach(([x, y, z]) => [[0, 0, 3.2], [3, -.6, 2.4], [-3, -.7, 2.2], [1.2, 1.3, 2.2]].forEach(([dx, dy, r]) => { const c = ell(decor, cloudM, [x + dx, y + dy, z], [r * 1.2, r, r]); c.castShadow = false; }));
function mergeStatic(g) {
  g.updateMatrixWorld(true); const by = new Map();
  g.traverse(o => { if (o.isMesh) { const k = o.material.uuid + (o.castShadow ? 's' : 'n'); if (!by.has(k)) by.set(k, []); by.get(k).push(o); } });
  by.forEach(list => { const m = new THREE.Mesh(mergeGeometries(list.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld))), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; scene.add(m); });
}
mergeStatic(decor);
{ const g = new THREE.SphereGeometry(300, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color('#6cc0f5') }, b: { value: new THREE.Color('#c4e9ff') }, c: { value: new THREE.Color('#fff4d8') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a, b, c; varying vec3 vP; void main(){ float h = vP.y; vec3 col = h > .12 ? mix(b, a, smoothstep(.12, .7, h)) : mix(c, b, smoothstep(-.05, .12, h)); gl_FragColor = vec4(col, 1.0);\n#include <colorspace_fragment>\n}' });
  scene.add(new THREE.Mesh(g, m)); }

/* the two podiums A and B */
const POD_X = 2.45;
function podium(col, letter, x) {
  const g = grp(scene, [x, 0, 0]);
  const prof = [[0, 0], [1.22, 0], [1.3, .04], [1.34, .12], [1.34, .42], [1.3, .5], [1.22, .53], [0, .53]].map(([u, v]) => new THREE.Vector2(u, v));
  put(new THREE.Mesh(new THREE.LatheGeometry(prof, 72), toy(col, { roughness: .32 }, 'pod' + letter)), g);
  const topM = toy('#fffaf0', { roughness: .45, emissive: '#000000' }, 'podTop' + letter); put(new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, .03, 72), topM), g, [0, .53, 0]);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x2 = c.getContext('2d'); x2.fillStyle = '#ffffff'; x2.beginPath(); x2.arc(128, 128, 120, 0, 7); x2.fill(); x2.lineWidth = 14; x2.strokeStyle = col; x2.stroke();
  x2.fillStyle = col; x2.font = '700 170px Fredoka, Nunito, sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(letter, 128, 140);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const badge = new THREE.Mesh(new THREE.CircleGeometry(.24, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: .5 }));
  badge.position.set(0, .27, 1.352); g.add(badge);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.75, 72), new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .012; g.add(ring);
  return { g, topM, ring, badge, tex, c, col, letter };
}
const POD = { A: podium('#ff6b57', 'A', -POD_X), B: podium('#1fa2e0', 'B', POD_X) };
const redrawBadges = () => Object.values(POD).forEach(p => { const x2 = p.c.getContext('2d'); x2.clearRect(0, 0, 256, 256); x2.fillStyle = '#ffffff'; x2.beginPath(); x2.arc(128, 128, 120, 0, 7); x2.fill(); x2.lineWidth = 14; x2.strokeStyle = p.col; x2.stroke();
  x2.fillStyle = p.col; x2.font = '700 170px Fredoka, Nunito, sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(p.letter, 128, 140); p.tex.needsUpdate = true; });

/* ======================= effects: labels, tapes, rings, bulb, magnifier ======================= */
const FX = grp(scene);
function label(text, o = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = o.fs || 90, F = `700 ${fs}px Fredoka, Nunito, sans-serif`; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = fs + 56; c.width = w; c.height = h; x.font = F;
  x.fillStyle = o.bg || '#ffffff'; rr(x, 6, 6, w - 12, h - 12, (h - 12) / 2); x.fill(); x.lineWidth = 8; x.strokeStyle = o.line || '#3a2f10'; x.stroke();
  x.fillStyle = o.fg || '#3a2f10'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + fs * .05);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); const H = o.h || .5; s.scale.set(H * w / h, H, 1); s.renderOrder = 20; s.userData.sz = s.scale.clone(); return s;
}
function makeTape(w = .2) {
  const tex = TAPE.clone(); const g = new THREE.PlaneGeometry(1, w); g.translate(.5, 0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .55, side: THREE.DoubleSide })); m.castShadow = true;
  m.userData.set = L => { m.scale.x = Math.max(L, .001); tex.repeat.x = Math.max(L, .001) / .8; m.visible = L > .003; }; m.userData.set(0); return m;
}
function popIn(o, d = 0, dur = .5) { const s = o.userData.sz || o.scale.clone(); o.scale.setScalar(.001); return gsap.to(o.scale, { x: s.x, y: s.y, z: s.z, duration: dur, delay: d, ease: 'back.out(2.2)' }); }

/* ======================= camera ======================= */
const view = { pos: V3(0, 4, 16), tgt: V3(0, 1.5, 0), fov: 34 };
let region = { top: 0, bot: 1 };
// a preset is a target, a direction to the camera, and the half-width / half-height that must fit into the free screen area
const CAMP = {
  cover: { tgt: V3(0, 1.0, 0), dir: V3(0, .42, 1), hw: 6.6, hh: 2.2, fov: 34 },
  rule: { tgt: V3(0, 1.1, 0), dir: V3(0, .3, 1), hw: 4.3, hh: 1.9, fov: 34 },
  q: { tgt: V3(0, 1.45, 0), dir: V3(0, .26, 1), hw: 4.25, hh: 1.75, fov: 34 },
  q3: { tgt: V3(0, 2.25, 0), dir: V3(0, .2, 1), hw: 4.25, hh: 2.6, fov: 34 },
  q1big: { tgt: V3(-1.3, 2.45, -2.4), dir: V3(.08, .2, 1), hw: 7.4, hh: 3.05, fov: 34 },
  fin: { tgt: V3(0, .9, 0), dir: V3(0, .3, 1), hw: 6.4, hh: 1.6, fov: 34 }
};
let camKey = 'cover';
function camFor(k) {
  const p = CAMP[k], W = innerWidth, H = innerHeight, tanH = Math.tan(p.fov * Math.PI / 360), f = Math.max(.2, (region.bot - region.top) / H);
  const d = Math.max(p.hw / (tanH * W / H), p.hh / (tanH * f)) + 1.2;
  return { pos: p.tgt.clone().addScaledVector(p.dir.clone().normalize(), d), tgt: p.tgt.clone(), fov: p.fov };
}
function goCam(k, instant, dur = 1.6) {
  camKey = k; const c = camFor(k);
  if (instant) { view.pos.copy(c.pos); view.tgt.copy(c.tgt); view.fov = c.fov; return; }
  gsap.to(view.pos, { x: c.pos.x, y: c.pos.y, z: c.pos.z, duration: dur, ease: 'power3.inOut', overwrite: true });
  gsap.to(view.tgt, { x: c.tgt.x, y: c.tgt.y, z: c.tgt.z, duration: dur, ease: 'power3.inOut', overwrite: true });
}

/* ======================= slides ======================= */
const stage = $('#stage');
const QS = [
  { n: 1, pre: 'Which animal is', post: '?', adj: 'big', stem: 'big', dbl: 'g', ex: true, A: 'whale', B: 'hippo', a: 'a whale', b: 'a hippo', ok: 'A', sA: .82, sB: .92,
    ans: 'A whale is <b>bigger</b> than a hippo.' },
  { n: 2, pre: 'Which animal has got a', post: 'tail?', adj: 'short', stem: 'short', opts: ['shorter', 'shortter'], A: 'kangaroo', B: 'sheep', a: 'a kangaroo', b: 'a sheep', ok: 'B', sA: .92, sB: 1.0,
    ans: 'A sheep has got a <b>shorter</b> tail than a kangaroo.' },
  { n: 3, pre: 'Which animal is', post: '?', adj: 'tall', stem: 'tall', opts: ['more tall', 'taller'], A: 'giraffe', B: 'elephant', a: 'a giraffe', b: 'an elephant', ok: 'A', sA: .88, sB: .88,
    ans: 'A giraffe is <b>taller</b> than an elephant.' },
  { n: 4, pre: 'Which animal is', post: '?', adj: 'thin', stem: 'thin', dbl: 'n', opts: ['thiner', 'thinner'], A: 'seal', B: 'lizard', a: 'a seal', b: 'a lizard', ok: 'B', sA: .95, sB: .9,
    ans: 'A lizard is <b>thinner</b> than a seal.' },
  { n: 5, pre: 'Which animal is', post: '?', adj: 'clever', stem: 'clever', opts: ['cleverer', 'cleverrer'], A: 'mouse', B: 'dolphin', a: 'a mouse', b: 'a dolphin', ok: 'B', sA: 1.55, sB: .88,
    ans: 'A dolphin is <b>cleverer</b> than a mouse.' },
  { n: 6, pre: 'Which animal has got', post: 'eyes?', adj: 'small', stem: 'small', opts: ['more small', 'smaller'], A: 'frog', B: 'ladybird', a: 'a frog', b: 'an insect', ok: 'B', sA: 1.45, sB: 1.45,
    ans: 'An insect has got <b>smaller</b> eyes than a frog.' }
];
const cmpHTML = d => `<span class="w">${d.stem}${d.dbl ? `<b class="dbl">${d.dbl}</b>` : ''}<b class="er">er</b></span>`;
const qText = d => `${d.pre} <span class="gap">${d.ex ? cmpHTML(d) : ''}</span> <span class="adj">(${d.adj})</span>${d.post === '?' ? '?' : ' ' + d.post}`;
const SL = [];
const mk = (cls, html, o) => { const s = document.createElement('section'); s.className = 'slide ' + cls; s.innerHTML = html; stage.appendChild(s); SL.push(Object.assign({ el: s }, o)); return s; };
const TITLE = '<div class="title"><span class="w"><span class="l">S</span><span class="ti"></span><span class="l">z</span><span class="l">e</span></span><span class="w"><span class="ti"></span><span class="l">t</span></span><span class="w"><span class="l">u</span><span class="l">p</span><span class="l">!</span></span></div>';
mk('cover', `<div class="card"><div class="ctext">${TITLE}<div class="sub"><span class="num">5</span> Read and complete the questions. Then do the quiz!</div></div>
  <div class="start tappable" data-go="next">Start <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></div></div>`, { cam: 'cover', mode: 'cover' });
const RULE = [['big', 'big', 'g'], ['short', 'short'], ['tall', 'tall'], ['thin', 'thin', 'n'], ['clever', 'clever'], ['small', 'small']];
const rule = mk('rule', `<div class="card"><div class="rh"><span class="num">5</span><span>big → ${cmpHTML(QS[0])}</span><span class="tap">👆 Tap!</span></div>
  <div class="rw">${RULE.map(([w, s, d], i) => `<div class="wc tappable" data-i="${i}"><span class="base">${w}</span><span class="cmp">${s}${d ? `<b class="dbl">${d}</b>` : ''}<b class="er">er</b></span></div>`).join('')}</div>
  <div class="leg"><span><i>short → short<b class="er">er</b></i></span><span><i>thin → thin<b class="dbl">n</b><b class="er">er</b></i></span></div></div>`, { cam: 'rule', mode: 'rule' });
const qs = QS.map((d, i) => mk('q', `<div class="card"><div class="qline"><span class="qn">${d.n}</span><span>${qText(d)}</span><span class="star">${STAR0}</span></div>
  <div class="slot">${d.opts ? d.opts.map(o => `<div class="chip tappable" ${o === d.stem + (d.dbl || '') + 'er' ? 'data-ok="1"' : ''}>${o}</div>`).join('') : ''}<div class="then">Then do the quiz! 👇</div><div class="ans"><i>✔️</i><span>${d.ans}</span></div></div></div>`,
  { cam: d.n === 3 ? 'q3' : 'q', mode: 'q', qi: i }));
const fin = mk('fin', `<div class="card"><div class="ftop"><h2>Well done!</h2><span class="fstars"></span><div class="again tappable">Play again</div></div>
  <div class="fl">${QS.map(d => `<div class="fi"><span class="n">${d.n}</span><div><div class="fq">${d.pre} ${cmpHTML(d)}${d.post === '?' ? '?' : ' ' + d.post}</div><div class="r"><i class="${d.ok.toLowerCase()}">${d.ok}</i><span>${d[d.ok.toLowerCase()]}</span> <em>${EMOJI[d[d.ok]]}</em></div></div></div>`).join('')}</div></div>`,
  { cam: 'fin', mode: 'fin' });
// A / B buttons below the podiums
const AB = $('#ab');
AB.innerHTML = ['A', 'B'].map(k => `<div class="abtn ${k.toLowerCase()} tappable" data-ab="${k}"><i>${k}</i><span></span><em></em></div>`).join('');
const btn = { A: $('.abtn.a'), B: $('.abtn.b') };

/* ======================= world: who stands where ======================= */
const TL = []; const track = t => (TL.push(t), t);
const EXTRA = [];
function killFX() { TL.splice(0).forEach(t => t.kill()); EXTRA.splice(0).forEach(o => o.parent && o.parent.remove(o)); while (FX.children.length) { const o = FX.children.pop(); o.traverse(x => { if (x.material && x.material.map && x.isSprite) x.material.map.dispose(); }); } }
function resetAnimal(a) { gsap.killTweensOf([a.root.position, a.root.rotation, a.root.scale, a.body.position, a.body.rotation, a.body.scale]);
  a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(1); a.body.position.set(0, 0, 0); a.body.rotation.set(0, 0, 0); a.body.scale.set(1, 1, 1);
  if (a.p.water) { a.p.water.visible = true; a.p.water.scale.set(1, 1, 1); } }
const hideAll = () => Object.values(AN).forEach(a => { a.root.visible = false; a.root.parent !== scene && scene.add(a.root); });
let turntable = null, demo = null, curPair = null;
const FACE = { A: -.5, B: Math.PI + .5 };
function stand(a, side, s) { resetAnimal(a); a.root.visible = true; a.root.position.set(side === 'A' ? -POD_X : POD_X, .545, 0); a.root.rotation.y = FACE[side]; a.root.scale.setScalar(s); a.home = { s, side }; }
function setWorld(sl) {
  killFX(); hideAll(); curPair = null;
  Object.values(POD).forEach(p => { p.g.visible = sl.mode === 'q' || sl.mode === 'rule'; p.ring.material.opacity = 0; p.topM.emissive.set('#000000'); gsap.killTweensOf(p.topM.emissive); gsap.killTweensOf(p.ring.material); });
  if (turntable) { scene.remove(turntable); turntable = null; } if (demo) { scene.remove(demo); demo = null; }
  if (sl.mode === 'cover') {
    turntable = grp(scene); const keys = Object.keys(AN);
    keys.forEach((k, i) => { const a = AN[k]; resetAnimal(a); a.root.visible = true; const an = i / keys.length * Math.PI * 2, rad = 4.6, sz = a.box.getSize(V3()), s = 1.75 / Math.max(sz.x, sz.y * .9);
      a.root.scale.setScalar(s); a.root.position.set(Math.cos(an) * rad, 0, Math.sin(an) * rad); a.root.rotation.y = -an - Math.PI / 2 + .35; turntable.add(a.root);
      if (k === 'whale' || k === 'dolphin') a.p.water.visible = false; a.ph = i; });
  }
  if (sl.mode === 'q') { const d = QS[sl.qi]; curPair = d; stand(AN[d.A], 'A', d.sA); stand(AN[d.B], 'B', d.sB); }
  if (sl.mode === 'rule') buildDemo(rule.dataset.cur ? +rule.dataset.cur : 0, true);
  if (sl.mode === 'fin') { const keys = QS.map(d => d[d.ok]); keys.forEach((k, i) => { const a = AN[k]; resetAnimal(a); a.root.visible = true; const sz = a.box.getSize(V3()), s = Math.min(1.85 / sz.x, 1.9 / sz.y);
    a.root.scale.setScalar(s); a.root.position.set((i - 2.5) * 2.15, 0, i % 2 ? -.8 : .5); a.root.rotation.y = -.35; a.ph = i; if (a.p.water) a.p.water.visible = false; }); }
}

/* rule slide: two podiums with simple things; B always shows the "-er" word */
const blockM = ['#ff6b57', '#ffc21a', '#4cc36a', '#1fa2e0', '#b06df0'].map(c => toy(c, { roughness: .35 }));
function pencil(L, col) { const g = new THREE.Group(); put(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, L, 6), toy(col, { roughness: .35 })), g, [0, L / 2 + .35, 0]);
  put(new THREE.Mesh(new THREE.ConeGeometry(.2, .35, 6), toy('#f3d2a2')), g, [0, L + .52, 0]); put(new THREE.Mesh(new THREE.ConeGeometry(.07, .12, 12), DARK), g, [0, L + .64, 0]);
  put(new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .14, 16), toy('#c0c6cf', { metalness: .6, roughness: .3 })), g, [0, .28, 0]); put(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .22, 16), PINK), g, [0, .11, 0]); return g; }
function bulb(r, on) { const g = new THREE.Group(); const gm = new THREE.MeshPhysicalMaterial({ color: on ? '#fff3a0' : '#f4f1e6', emissive: on ? '#ffd23f' : '#000000', emissiveIntensity: on ? 1.4 : 0, roughness: .15, transparent: true, opacity: on ? .97 : .85 });
  put(new THREE.Mesh(SPH, gm), g, [0, .55 * r + r, 0], r); put(new THREE.Mesh(new THREE.CylinderGeometry(r * .45, r * .4, r * .55, 24), toy('#b8c0cc', { metalness: .7, roughness: .3 })), g, [0, r * .45, 0]);
  if (on && R) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffe066', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(r * 5.5); sp.position.y = .55 * r + r; g.add(sp); }
  return g; }
let GLOWT = null; function glowTex() { if (GLOWT) return GLOWT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,240,170,.55)'); gr.addColorStop(1, 'rgba(255,220,100,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); GLOWT = new THREE.CanvasTexture(c); return GLOWT; }
const DEMOS = [
  () => [ell(null, blockM[0], [0, .5, 0], .5), ell(null, blockM[3], [0, .9, 0], .9)],
  () => [pencil(2.0, '#ffc21a'), pencil(1.0, '#4cc36a')],
  () => [2, 4].map(n => { const g = new THREE.Group(); for (let i = 0; i < n; i++) put(new THREE.Mesh(new RoundedBoxGeometry(.75, .62, .75, 4, .1), blockM[i % 5]), g, [0, .31 + i * .62, 0], undefined, [0, (i % 2) * .3, 0]); return g; }),
  () => [.55, .2].map((r, i) => { const g = new THREE.Group(); put(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.7, 40), blockM[i ? 4 : 1]), g, [0, .85, 0]); put(new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.4, 40), toy('#f3d2a2')), g, [0, 1.7 + r * .7, 0]); return g; }),
  () => [bulb(.42, false), bulb(.42, true)],
  () => [ell(null, blockM[3], [0, .85, 0], .85), ell(null, blockM[0], [0, .42, 0], .42)]
];
function buildDemo(i, quiet) {
  if (demo) scene.remove(demo); demo = grp(scene); rule.dataset.cur = i;
  const [a, b] = DEMOS[i](); [[a, -POD_X, RULE[i][0]], [b, POD_X, RULE[i][1] + (RULE[i][2] || '') + 'er']].forEach(([o, x, w], k) => {
    const g = grp(demo, [x, .545, 0]); g.add(o); if (!quiet) popIn(g, k * .25, .55); else g.scale.setScalar(1);
    const bx = new THREE.Box3().setFromObject(o); const l = label(w, { h: .62, fg: k ? '#15803d' : '#3a2f10', line: k ? '#16a34a' : '#3a2f10' }); l.position.set(x, .545 + bx.max.y + .55, 0); demo.add(l); if (!quiet) popIn(l, .3 + k * .25); });
}

/* ======================= the "size it up!" moments (play once, when solved) ======================= */
const wpos = (a, p) => a.root.localToWorld(V3(...p));
function faceSide(a, side, d = .9) { return gsap.to(a.root.rotation, { y: side === 'A' ? 0 : Math.PI, duration: d, ease: 'power2.inOut' }); }
function hop(a, h = .5, n = 1, d = .5) { const y0 = a.root.position.y; return gsap.timeline().to(a.root.position, { y: y0 + h, duration: d / 2, ease: 'power2.out', yoyo: true, repeat: n * 2 - 1 }); }
const REVEAL = [
  // 1 bigger: the whale grows to its true size next to the hippo; tapes and metres
  (A, B, fast) => { const tl = gsap.timeline(); const sW = 2.75, sH = A.home.s;
    tl.add(faceSide(B, 'A'), 0).add(() => { goCam('q1big', fast, 2.2); SND.splash(); }, .3)
      .to(A.p.water.scale, { x: .01, z: .01, duration: .4 }, .2)
      .to(A.root.position, { x: -2.6, y: 1.75, z: -4.2, duration: 2.2, ease: 'power2.inOut' }, .4).to(A.root.rotation, { y: 0, duration: 1.6, ease: 'power2.inOut' }, .4)
      .to(A.root.scale, { x: sW, y: sW, z: sW, duration: 2.2, ease: 'power2.inOut' }, .4)
      .add(() => { const bxA = A.box, bxB = B.box; const tA = makeTape(.32), tB = makeTape(.2);
        const xa0 = -2.6 + bxA.min.x * sW, xa1 = -2.6 + bxA.max.x * sW, ya = 1.75 + .05 * sW - .45; tA.position.set(xa0, ya, -4.2 + 1.9); FX.add(tA);
        const xb0 = POD_X - bxB.max.x * sH, xb1 = POD_X - bxB.min.x * sH; tB.position.set(xb0, .62, 1.45); FX.add(tB);
        track(gsap.to({ k: 0 }, { k: 1, duration: fast ? 0 : 1.4, ease: 'power2.inOut', onUpdate() { const k = this.targets()[0].k; tA.userData.set((xa1 - xa0) * k); tB.userData.set((xb1 - xb0) * k); } }));
        const lA = label('≈ 15 m', { h: .9 }), lB = label('≈ 4 m', { h: .55 }); lA.position.set((xa0 + xa1) / 2, ya - .75, -4.2 + 1.9); lB.position.set((xb0 + xb1) / 2, .545 + bxB.max.y * sH + .45, 0); FX.add(lA, lB); popIn(lA, fast ? 0 : 1.2); popIn(lB, fast ? 0 : 1.4);
        if (!fast) [0, 1.2].forEach(t => setTimeout(() => SND.tick(t * 5), 1200 + t * 300)); }, 2.4);
    return tl; },
  // 2 shorter tail: both turn sideways, tapes along the tails, the sheep wags
  (A, B, fast) => { const tl = gsap.timeline(); tl.add(faceSide(A, 'A'), 0).add(faceSide(B, 'B'), 0)
      .add(() => { const mkT = (a, p0, p1, w) => { const s = wpos(a, p0), e = wpos(a, p1); s.z += .55 * a.root.scale.x; e.z = s.z; const t = makeTape(w); t.position.copy(s); t.rotation.z = Math.atan2(e.y - s.y, e.x - s.x); FX.add(t); return [t, s.distanceTo(e)]; };
        const [tA, LA] = mkT(A, [-.25, .9, 0], [-1.72, .1, 0], .2), [tB, LB] = mkT(B, [-.78, 1.12, 0], [-1.06, 1.12, 0], .2);
        track(gsap.to({ k: 0 }, { k: 1, duration: fast ? 0 : 1.3, ease: 'power2.inOut', onUpdate() { const k = this.targets()[0].k; tA.userData.set(LA * k); tB.userData.set(LB * Math.min(1, k * 3)); } }));
        if (!fast) { SND.tick(0); setTimeout(() => SND.tick(7), 500); }
        track(gsap.to(B.p.tail.scale, { x: 1.5, y: 1.5, z: 1.5, duration: .3, yoyo: true, repeat: 5, delay: fast ? 0 : 1.4 })); track(gsap.to(B.p.tail.rotation, { y: .9, duration: .15, yoyo: true, repeat: 11, delay: fast ? 0 : 1.4 })); }, fast ? 0 : 1);
    if (!fast) tl.add(hop(A, .35, 2, .55), 2.2);
    return tl; },
  // 3 taller: two tapes rise from the podiums to the tops of the heads
  (A, B, fast) => { const tl = gsap.timeline(); const hA = A.box.max.y * A.home.s, hB = B.box.max.y * B.home.s;
    const tA = makeTape(.3), tB = makeTape(.3); tA.rotation.z = tB.rotation.z = Math.PI / 2; tA.position.set(-POD_X - 1.45, .55, .4); tB.position.set(POD_X + 1.45, .55, .4); FX.add(tA, tB);
    tl.to({ k: 0 }, { k: 1, duration: fast ? 0 : 2.2, ease: 'power1.inOut', onUpdate() { const k = this.targets()[0].k; tA.userData.set(hA * k); tB.userData.set(Math.min(hB, hA * k)); } }, 0);
    [[tA, hA, '≈ 5 m', -POD_X - 1.45], [tB, hB, '≈ 3 m', POD_X + 1.45]].forEach(([t, h, txt, x], i) => { const l = label(txt, { h: .58 }); l.position.set(x, .55 + h + .32, .4); FX.add(l); l.scale.setScalar(.001); tl.add(popIn(l, 0, .5), fast ? 0 : (i ? 1.4 : 2.2)); });
    if (!fast) { for (let i = 0; i < 8; i++) tl.add(() => SND.tick(i * 2), i * .27); tl.to(A.p.head.rotation, { x: .25, duration: .35, yoyo: true, repeat: 3 }, 2.4); }
    return tl; },
  // 4 thinner: a tape ring closes round the waist of each animal
  (A, B, fast) => { const tl = gsap.timeline(); tl.add(faceSide(A, 'A'), 0).add(faceSide(B, 'B'), 0);
    const ring = (a, x, y, ry, rz) => { const t = TAPE.clone(); t.repeat.set(4, 1); const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .18, 72, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: .5, side: THREE.DoubleSide }));
      m.rotation.z = Math.PI / 2; m.position.set(x, y, 0); a.root.add(m); m.userData.fin = [ry, rz]; m.scale.set(1.9, 1, 1.9); m.visible = false; return m; };
    const rA = ring(A, -.1, .62, .58 * 1.06 + .04, .62 * 1.06 * 1.05 + .04), rB = ring(B, .1, .2, .16 * .78 + .03, .16 * 1.15 + .03);
    [rA, rB].forEach((r, i) => { tl.add(() => { r.visible = true; if (!fast) SND.tick(i ? 9 : 0); }, (fast ? 0 : .9) + i * (fast ? 0 : .5)); tl.to(r.scale, { x: r.userData.fin[0], z: r.userData.fin[1], duration: fast ? 0 : .9, ease: 'back.out(1.6)' }, (fast ? 0 : 1) + i * (fast ? 0 : .5)); });
    EXTRA.push(rA, rB);
    if (!fast) tl.to(B.root.rotation, { y: Math.PI + .25, duration: .18, yoyo: true, repeat: 7, ease: 'sine.inOut' }, 2.4);
    return tl; },
  // 5 cleverer: the dolphin jumps with a ball on its nose and a lightbulb lights up
  (A, B, fast) => { const tl = gsap.timeline(); const y0 = B.root.position.y, s = B.home.s;
    const ball = new THREE.Group(); const bm = ['#ff6b57', '#ffffff', '#ffc21a', '#ffffff', '#1fa2e0', '#ffffff'].map(c => toy(c, { roughness: .3 }));
    bm.forEach((m, i) => put(new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16, i * Math.PI / 3, Math.PI / 3), m), ball)); FX.add(ball); ball.visible = false;
    const bl = bulb(.34, true); bl.position.set(POD_X + 1.25, 2.1, .2); bl.userData.sz = V3(1, 1, 1); FX.add(bl); bl.scale.setScalar(.001);
    const q = label('?', { h: .7, fs: 110 }); q.position.set(-POD_X + .2, 2.4, 0); FX.add(q); q.scale.setScalar(.001);
    if (fast) { bl.scale.setScalar(1); q.scale.copy(q.userData.sz); ball.visible = true; ball.position.copy(wpos(B, [1.5, 1.32, 0])); return tl; }
    tl.to(B.root.position, { y: y0 + 1.6, duration: .6, ease: 'power2.out' }, .2).to(B.root.rotation, { z: -.5, duration: .6 }, .2)
      .add(() => SND.splash(), .2).to(B.root.position, { y: y0, duration: .55, ease: 'power2.in' }, .8).to(B.root.rotation, { z: 0, duration: .55 }, .8)
      .add(() => { ball.visible = true; SND.pop(); }, 1.4).fromTo(ball.position, { x: POD_X, y: 4.2, z: 0 }, { x: () => wpos(B, [1.5, 1.32, 0]).x, y: () => wpos(B, [1.5, 1.32, 0]).y, z: () => wpos(B, [1.5, 1.32, 0]).z, duration: .7, ease: 'bounce.out' }, 1.4)
      .to(ball.rotation, { y: Math.PI * 4, duration: 1.6, ease: 'none' }, 2.1).add(popIn(bl, 0, .6), 2.0).add(() => SND.right(), 2.0).add(popIn(q, 0, .4), 2.4)
      .to(A.p.head.rotation, { z: .3, duration: .3, yoyo: true, repeat: 3 }, 2.4);
    return tl; },
  // 6 smaller eyes: a magnifier visits the frog's eye, then the ladybird's tiny eye; yellow rings show the size
  (A, B, fast) => { const tl = gsap.timeline();
    const mg = new THREE.Group(); put(new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 16, 64), toy('#1f3a66', { roughness: .3 })), mg);
    const gm = new THREE.MeshPhysicalMaterial({ color: '#d8f1ff', roughness: .05, transparent: true, opacity: .28, clearcoat: 1 }); put(new THREE.Mesh(new THREE.CircleGeometry(.48, 48), gm), mg).castShadow = false;
    put(new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .9, 16), toy('#b06d2e', { roughness: .5 })), mg, [.55, -.55, 0], undefined, [0, 0, Math.PI / 4]); FX.add(mg);
    const eyeW = a => { const g = a.eyeAt[0]; const p = new THREE.Vector3(); g.getWorldPosition(p); const s = new THREE.Vector3(); g.getWorldScale(s); return [p, g.userData.r * s.x]; };
    const ringAt = (p, r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .14, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); m.position.copy(p).add(V3(0, 0, .25)); m.userData.sz = V3(r * 1.5, r * 1.5, r * 1.5); m.scale.setScalar(.001); FX.add(m); return m; };
    const [pA, rA] = eyeW(A), [pB, rB] = eyeW(B); const ringA = ringAt(pA, rA), ringB = ringAt(pB, Math.max(rB, .035));
    if (fast) { mg.position.copy(pB).add(V3(0, 0, .9)); ringA.scale.copy(ringA.userData.sz); ringB.scale.copy(ringB.userData.sz); return tl; }
    mg.position.set(0, 4.5, 1.5);
    tl.to(mg.position, { x: pA.x, y: pA.y, z: pA.z + .9, duration: 1.1, ease: 'power2.inOut' }, .2).add(popIn(ringA, 0, .45), 1.2).add(() => SND.tick(0), 1.2)
      .to(mg.position, { x: pB.x, y: pB.y, z: pB.z + .9, duration: 1.3, ease: 'power2.inOut' }, 2.0).add(popIn(ringB, 0, .45), 3.2).add(() => SND.tick(9), 3.2)
      .to(B.p.ant.map(g => g.rotation), { x: .6, duration: .2, yoyo: true, repeat: 5 }, 3.4);
    return tl; }
];
const NO = a => gsap.timeline().to(a.body.rotation, { y: .28, duration: .1 }).to(a.body.rotation, { y: -.28, duration: .16 }).to(a.body.rotation, { y: .18, duration: .14 }).to(a.body.rotation, { y: 0, duration: .12 });

/* ======================= world loop + layout ======================= */
let cur = -1, slowUntil = 0;
const fade = $('#fade');
let stageScale = 1;
function layout() {
  const W = innerWidth, H = innerHeight, bar = Math.round(clamp(H * .12, 84, 118)); const s = Math.min(W / 1600, (H - bar) / 900); stageScale = s;
  stage.style.transform = `translate(${(W - 1600 * s) / 2}px, 0px) scale(${s})`;
  $('#bar').style.height = bar + 'px'; layout.bar = bar;
  if (R) { R.setPixelRatio(PR); R.setSize(W, H, false); cam.aspect = W / H; }
  measure(); viewOff(); goCam(camKey, true);
}
function measure() {
  const W = innerWidth, H = innerHeight, sl = SL[cur], card = sl && sl.el.querySelector('.card'); const r = { bottom: card ? (card.offsetTop + card.offsetHeight) * stageScale : 0 };
  const btnH = sl && sl.mode === 'q' ? (104 + 30) * stageScale : 10;
  region = { top: Math.max(0, r.bottom + 6), bot: H - (layout.bar || 100) - btnH };
}
function viewOff() { const W = innerWidth, H = innerHeight, c = (region.top + region.bot) / 2; cam.setViewOffset(W, H, 0, -(c - H / 2), W, H); cam.updateProjectionMatrix(); }
let last = performance.now(), acc = 0, frames = 0, T = 0;
function frame() {
  requestAnimationFrame(frame); if (!R || document.hidden) { last = performance.now(); return; }
  const now = performance.now(); if (now < slowUntil && now - last < 90) return;   // the pencil is writing: give it the main thread
  if (LOW && now - last < 30) return;
  const dt = Math.min((now - last) / 1000, .05); last = now; T += dt;
  acc += dt; frames++; if (acc > 2.5) { const avg = acc / frames * 1000; acc = 0; frames = 0; const target = LOW ? 36 : 22;
    if (avg > target * 1.2 && PR > .8) { PR = Math.max(.8, PR - .15); R.setPixelRatio(PR); } else if (avg < target * .75 && PR < maxPR) { PR = Math.min(maxPR, PR + .1); R.setPixelRatio(PR); } }
  const sl = SL[cur], lively = sl && (sl.mode === 'cover' || sl.mode === 'fin');
  cam.position.copy(view.pos); if (lively) cam.position.x += Math.sin(T * .2) * .6;
  cam.lookAt(view.tgt); if (cam.fov !== view.fov) { cam.fov = view.fov; cam.updateProjectionMatrix(); }
  if (turntable) { turntable.rotation.y += dt * .12; Object.values(AN).forEach(a => { if (!a.root.visible) return; const k = (T * .5 + a.ph * .5) % 6; a.body.position.y = k < .6 ? Math.sin(k / .6 * Math.PI) * .45 : 0; }); }
  if (sl && sl.mode === 'fin') QS.forEach((d, i) => { const a = AN[d[d.ok]]; const k = (T * 1.2 - i * .35) % 3; a.body.position.y = k > 0 && k < .7 ? Math.sin(k / .7 * Math.PI) * .5 : 0; });
  for (const k in AN) { const a = AN[k]; if (!a.root.visible) continue; a.upd.forEach(f => f(T, dt));
    a.blinkT -= dt; if (a.blinkT < 0) { a.blinkT = rnd(2.2, 5.5); a.eyes.forEach(e => gsap.to(e.scale, { y: .1, duration: .08, yoyo: true, repeat: 1, ease: 'power1.in' })); } }
  // A / B buttons follow the podiums on screen
  if (sl && sl.mode === 'q') ['A', 'B'].forEach(k => { const p = V3(k === 'A' ? -POD_X : POD_X, -.25, 1.35).project(cam); const x = (p.x * .5 + .5) * innerWidth, y = (-p.y * .5 + .5) * innerHeight;
    btn[k].style.transform = `translate(${x - 215}px, ${Math.min(y + 8 * stageScale, innerHeight - (layout.bar || 100) - 110 * stageScale)}px) scale(${stageScale})`; });
  R.render(scene, cam);
}

/* ======================= slide flow ======================= */
const state = { stars: [0, 0, 0, 0, 0, 0], tried: [0, 0, 0, 0, 0, 0], step: [0, 0, 0, 0, 0, 0], seen: new Set() };
const nextBtn = $('#next'), prevBtn = $('#prev');
const glow = on => nextBtn.classList.toggle('glow', !!on);
function show(i, first) {
  i = clamp(i, 0, SL.length - 1); if (i === cur) return; const sl = SL[i];
  const go = () => {
    cur = i; SL.forEach((s, k) => s.el.classList.toggle('on', k === i)); clearInk(); glow(false);
    prevBtn.classList.toggle('off', i === 0); nextBtn.classList.toggle('off', i === SL.length - 1);
    $('#prog i').style.width = (i / (SL.length - 1) * 100) + '%';
    Object.values(btn).forEach(b => { b.className = b.className.replace(/ (on|ok|bad|dim|hello)/g, ''); b.style.animationDelay = ''; });
    setWorld(sl); measure(); viewOff(); goCam(sl.cam, true);
    if (sl.mode === 'rule') enterRule();
    if (sl.qi !== undefined) enterQ(sl);
    if (sl.mode === 'fin') enterFin();
  };
  if (first || !R) go(); else gsap.to(fade, { opacity: 1, duration: .28, onComplete: () => { go(); gsap.to(fade, { opacity: 0, duration: .5, delay: .05 }); } });
}
function enterRule() { $$('.wc', rule).forEach((w, k) => w.classList.toggle('cur', k === +rule.dataset.cur)); if (state.seen.size === 6) glow(true); }
function setAB(d) { ['A', 'B'].forEach(k => { const b = btn[k]; b.querySelector('span').textContent = d[k.toLowerCase()]; b.querySelector('em').textContent = EMOJI[d[k]]; }); }
function enterQ(sl) {
  const k = sl.qi, d = QS[k], el = sl.el; setAB(d);
  if (d.ex && !state.step[k]) state.step[k] = 1;
  $$('.chip', el).forEach(c => { c.classList.remove('ok', 'bad', 'dim'); c.style.display = ''; }); $('.ans', el).classList.remove('show'); $('.then', el).classList.toggle('show', state.step[k] === 1);
  const gap = $('.gap', el);
  if (state.step[k] >= 1) { gap.classList.add('fill'); gap.innerHTML = cmpHTML(d); $$('.chip', el).forEach(c => c.style.display = 'none'); Object.values(btn).forEach(b => b.classList.add('on')); }
  else { gap.classList.remove('fill'); gap.innerHTML = ''; }
  if (state.step[k] === 2) { btn[d.ok].classList.add('ok'); btn[d.ok === 'A' ? 'B' : 'A'].classList.add('dim'); $('.ans', el).classList.add('show'); glow(true);
    const tl = REVEAL[k](AN[d.A], AN[d.B], true); track(tl); tl.progress(1); markPod(d.ok, true); }
}
function chip(c) {
  const sl = SL[cur], k = sl.qi, d = QS[k]; if (state.step[k] !== 0 || c.classList.contains('bad')) return;
  if (c.dataset.ok) { state.step[k] = 1; c.classList.add('ok'); $$('.chip', sl.el).forEach(x => x !== c && x.classList.add('dim')); SND.right();
    const gap = $('.gap', sl.el); gap.classList.add('fill'); gap.innerHTML = cmpHTML(d);
    setTimeout(() => { if (SL[cur] !== sl) return; $$('.chip', sl.el).forEach(x => x.style.display = 'none'); $('.then', sl.el).classList.add('show'); Object.values(btn).forEach((b, i) => { b.classList.add('on', 'hello'); b.style.animationDelay = i * .15 + 's'; }); }, 900);
  } else { state.tried[k] = 1; c.classList.remove('bad'); void c.offsetWidth; c.classList.add('bad'); SND.wrong(); }
}
function markPod(side, on) { const p = POD[side]; if (on) { gsap.to(p.ring.material, { opacity: .85, duration: .5 }); gsap.to(p.topM.emissive, { r: .12, g: .45, b: .18, duration: .5 }); } }
function quiz(side) {
  const sl = SL[cur], k = sl.qi; if (k === undefined) return; const d = QS[k]; if (state.step[k] !== 1) return; const b = btn[side]; if (b.classList.contains('bad')) return;
  if (side === d.ok) { state.step[k] = 2; if (!state.tried[k]) state.stars[k] = 1; b.classList.remove('hello'); b.classList.add('ok'); btn[side === 'A' ? 'B' : 'A'].classList.add('dim'); SND.right();
    if (state.stars[k]) $('.star', sl.el).innerHTML = STAR; markPod(side, true); celebrate(.25);
    const tl = track(REVEAL[k](AN[d.A], AN[d.B], false)); $('.then', sl.el).classList.remove('show'); tl.add(() => { $('.ans', sl.el).classList.add('show'); glow(true); SND.pop(); }, '+=.2');
  } else { state.tried[k] = 1; b.classList.remove('bad', 'hello'); void b.offsetWidth; b.classList.add('bad'); SND.wrong(); track(NO(AN[d[side]]));
    const p = POD[side]; gsap.fromTo(p.topM.emissive, { r: .55, g: .05, b: .08 }, { r: 0, g: 0, b: 0, duration: .9 }); }
}
function enterFin() { const n = state.stars.reduce((a, b) => a + b, 0); $('.fstars', fin).innerHTML = `${STAR}<span>${n} / 6</span>`; setTimeout(() => { if (SL[cur] === SL[SL.length - 1]) { SND.win(); celebrate(1); } }, 1000); }
function celebrate(power) { if (!window.confetti) return; window.confetti({ zIndex: 25, particleCount: Math.round((LOW ? 70 : 140) * power + 30), spread: 90, startVelocity: 45, origin: { x: .5, y: .55 }, colors: ['#ffd23f', '#4ade80', '#ff6b57', '#1fa2e0', '#ffffff', '#f6ec3c'], disableForReducedMotion: true }); }
function resetGame() { state.stars.fill(0); state.tried.fill(0); state.step.fill(0); qs.forEach(s => $('.star', s).innerHTML = STAR0); show(SL.findIndex(s => s.qi === 0)); }
function ruleTap(w) { const i = +w.dataset.i; state.seen.add(i); w.classList.add('seen'); SND.pop(); buildDemo(i); enterRule(); if (state.seen.size === 6) setTimeout(() => { SND.right(); glow(true); }, 400); }

/* ======================= input: taps on lift, palm / multi-touch protection, red pen ======================= */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'), penBtn = $('#pen');
let strokes = [], stroke = null, penMode = false;
function sizeInk() { const d = Math.min(window.devicePixelRatio || 1, 2); ink.width = Math.round(innerWidth * d); ink.height = Math.round(innerHeight * d); redraw(); }
function styleInk() { const d = ink.width / innerWidth; ig.setTransform(d, 0, 0, d, 0, 0); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = ig.fillStyle = '#e5232b'; }
function seg(s, i) { const a = s[Math.max(0, i - 2)], b = s[i - 1], c = s[i]; ig.lineWidth = (b.w + c.w) / 2; ig.beginPath(); ig.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ig.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); ig.stroke(); }
function redraw() { styleInk(); ig.clearRect(0, 0, innerWidth, innerHeight); strokes.forEach(s => { if (s.length === 1) { ig.beginPath(); ig.arc(s[0].x, s[0].y, s[0].w / 2, 0, 7); ig.fill(); } for (let i = 1; i < s.length; i++) seg(s, i); }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; stroke = null; redraw(); }
const P = e => ({ x: e.clientX, y: e.clientY, w: e.pointerType === 'pen' ? 1.8 + 4.2 * (e.pressure > 0 ? e.pressure : .5) : 5 });
const touches = new Set(); let multi = false, penDown = false, penSeen = 0, pending = null;
const press = (el, on) => el && el.classList.toggle('press', on);
function cancelPending() { if (pending) { press(pending.el, false); pending = null; } }
function dropFingerStroke() { if (stroke && stroke.type !== 'pen') { strokes.splice(strokes.indexOf(stroke.pts), 1); stroke = null; redraw(); } }
document.addEventListener('pointerdown', e => {
  const now = performance.now();
  if (e.pointerType === 'touch') { touches.add(e.pointerId); if (touches.size > 1) { multi = true; cancelPending(); dropFingerStroke(); return; }
    if (penDown || now - penSeen < 500) return; }                 // a palm while (or just after) the Pencil writes
  if (multi) return;
  if (e.pointerType === 'pen') { penDown = true; penSeen = now; if (pending && pending.type !== 'pen') cancelPending(); dropFingerStroke(); }
  const el = e.target.closest('.tappable');
  if (el) { cancelPending(); pending = { id: e.pointerId, el, x: e.clientX, y: e.clientY, type: e.pointerType }; press(el, true); return; }
  if (e.pointerType === 'pen' || penMode) { const pts = [P(e)]; strokes.push(pts); stroke = { id: e.pointerId, pts, type: e.pointerType }; styleInk(); ig.beginPath(); ig.arc(pts[0].x, pts[0].y, pts[0].w / 2, 0, 7); ig.fill(); slowUntil = now + 700; clr.classList.add('show'); return; }
  if (e.target === canvas || e.target === document.body || e.target.closest('#stage') || e.target === AB) pending = { id: e.pointerId, el: null, x: e.clientX, y: e.clientY, type: e.pointerType };
}, true);
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'pen' || e.pointerType === 'mouse') { if (e.pointerType === 'pen') penSeen = performance.now(); dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dot._h); dot._h = setTimeout(() => dot.classList.remove('show'), 2500); }
  if (multi) return;
  if (stroke && stroke.id === e.pointerId) { const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null; styleInk();
    for (const ev of (list && list.length ? list : [e])) { const p = P(ev), l = stroke.pts[stroke.pts.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) < .7) continue; stroke.pts.push(p); seg(stroke.pts, stroke.pts.length - 1); }
    slowUntil = performance.now() + 700; return; }
  if (pending && pending.id === e.pointerId && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 18) cancelPending();
}, true);
function lift(e, fire) {
  if (e.pointerType === 'touch') { touches.delete(e.pointerId); }
  if (e.pointerType === 'pen') { penDown = false; penSeen = performance.now(); }
  if (stroke && stroke.id === e.pointerId) { stroke = null; }
  if (pending && pending.id === e.pointerId) { const p = pending; pending = null; press(p.el, false); if (fire && !multi) tap(p, e); }
  if (e.pointerType === 'touch' && touches.size === 0) multi = false;
}
document.addEventListener('pointerup', e => lift(e, true), true);
document.addEventListener('pointercancel', e => lift(e, false), true);
const stop = e => { if (e.cancelable) e.preventDefault(); };
document.addEventListener('touchstart', e => { if (e.touches.length > 1) stop(e); }, { passive: false, capture: true });
['touchmove', 'touchend', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'dragstart', 'selectstart'].forEach(t => document.addEventListener(t, stop, { passive: false, capture: true }));
document.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, true);   // taps fire on lift; the late native click is dropped
document.addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, { passive: false });
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }, { passive: true });
const ray = new THREE.Raycaster();
function tap(p, e) {
  const el = p.el;
  if (!el) {   // a tap on an animal = its letter
    const sl = SL[cur]; if (R && sl && sl.qi !== undefined && curPair) { const v = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v, cam);
      const hit = ray.intersectObjects([AN[curPair.A].root, AN[curPair.B].root], true)[0]; if (hit) quiz(hit.object.userData.animal === curPair.A ? 'A' : 'B'); }
    return; }
  if (el === nextBtn) { SND.tap(); show(cur + 1); return; }
  if (el === prevBtn) { SND.tap(); show(cur - 1); return; }
  if (el === penBtn) { penMode = !penMode; penBtn.classList.toggle('on', penMode); SND.tap(); return; }
  if (el === clr) { clearInk(); SND.tap(); return; }
  if (el.dataset.go === 'next') { SND.tap(); show(cur + 1); return; }
  if (el.classList.contains('chip')) { chip(el); return; }
  if (el.dataset.ab) { quiz(el.dataset.ab); return; }
  if (el.classList.contains('wc')) { ruleTap(el); return; }
  if (el.classList.contains('again')) { SND.tap(); resetGame(); return; }
}
[nextBtn, prevBtn, penBtn, clr].forEach(b => b.classList.add('tappable'));
addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === ' ') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });

/* ======================= start ======================= */
addEventListener('resize', () => { layout(); sizeInk(); }); window.visualViewport && visualViewport.addEventListener('resize', () => { layout(); sizeInk(); });
addEventListener('orientationchange', () => setTimeout(() => { layout(); sizeInk(); }, 300));
layout(); sizeInk();
if (!R) document.body.style.background = 'linear-gradient(180deg,#9fd8ff,#c9efb0)';
const start = q.has('s') ? +q.get('s') : 0;
show(start, true); layout();
if (R) { try { R.compile(scene, cam); } catch (e) {} }
requestAnimationFrame(frame);
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { redrawBadges(); setTimeout(() => { const l = $('#loader'); l.style.opacity = 0; setTimeout(() => l.remove(), 800); }, 300); });
window.__deck = { show, SL, state, AN, POD, get cur() { return cur; }, view, quiz, QS, region: () => region }; window.__cam = cam;
