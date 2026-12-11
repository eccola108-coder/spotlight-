/* =====================================================================
   Kid character rig for three.js  (spotlight- / do-does-3d / rig.js)
   ---------------------------------------------------------------------
   A procedural, fully rigged chibi character:
     • bone hierarchy  rig → base → hips → spine → chest → neck → head
                                         ↳ arm → elbow → hand (L/R)
                                ↳ thigh → knee → foot (L/R)
     • face rig: eyes with iris / pupil / highlights + look direction,
       eyelids (blink, sleep, squint), brows, mouth shapes (smile, sad,
       open, talk / lip-flap), blush
     • hair styles with spring bones (ponytail / locks move with the head)
     • poses (rest, sit, lie) and GSAP-driven actions
       wave · nod · shake · cheer · stretch · think · refuse · eat ·
       swing · laugh · photo · point · jump · clap · chew
     • procedural layer every frame: breathing, idle sway, blinking,
       look-at with damping, lip-flap while talking, secondary motion
   Usage
     import { createCharacter, POSES } from './rig.js';
     const kid = createCharacter({ name:'mia', girl:true, hairStyle:'long' });
     scene.add(kid.root);  kid.act('wave');  kid.say(1.5);  // in loop: kid.update(dt, t)
   Needs window.gsap (GreenSock) for actions.
   ===================================================================== */
import * as THREE from 'three';
import { PhysMat, mergeStatic, rigidSkin, LOW } from './quality.js';

const gs = () => window.gsap;
const TAU = Math.PI * 2;
const cache = new Map();
const g = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const Q = LOW ? .55 : 1, n = (v, m = 6) => Math.max(m, Math.round(v * Q));   // tablets: lighter meshes
const SPH = (r, w = 32, h = 24) => g(`s${r}|${w}|${h}`, () => new THREE.SphereGeometry(r, n(w, 8), n(h, 6)));
const CAP = (r, l) => g(`c${r}|${l}`, () => new THREE.CapsuleGeometry(r, l, n(8, 4), n(24, 10)));
const CYL = (a, b, h, s = 24) => g(`y${a}|${b}|${h}|${s}`, () => new THREE.CylinderGeometry(a, b, h, n(s, 10)));
const TOR = (r, t, arc = TAU) => g(`t${r}|${t}|${arc}`, () => new THREE.TorusGeometry(r, t, n(10, 6), n(32, 14), arc));

export function skinMat(hex) {
  const c = new THREE.Color(hex);
  return PhysMat({ color: c, roughness: .5, sheen: .9, sheenRoughness: .4,
    sheenColor: c.clone().lerp(new THREE.Color('#ffd2c2'), .7), clearcoat: .08, clearcoatRoughness: .6 });
}
export function clothMat(hex, map = null, rough = .78) {
  const c = new THREE.Color(hex);
  return PhysMat({ color: map ? 0xffffff : c, map, roughness: rough, sheen: .7, sheenRoughness: .55,
    sheenColor: c.clone().offsetHSL(0, -.1, .22) });
}
export function hairMat(hex) {
  const c = new THREE.Color(hex);
  return PhysMat({ color: c, roughness: .38, sheen: c.getHSL({}).l < .15 ? .55 : 1, sheenRoughness: .28,
    sheenColor: c.clone().offsetHSL(.02, .05, c.getHSL({}).l < .15 ? .07 : .2), clearcoat: .45, clearcoatRoughness: .3 });
}
const glossy = (hex, o = {}) => PhysMat(Object.assign({ color: hex, roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }, o));

const IRIS_GEO = new THREE.SphereGeometry(.0649, 40, 14, 0, TAU, 0, .74);
const LASH_GEO = new THREE.TorusGeometry(.0735, .0078, 8, 36, Math.PI);
const irisCache = {};
function irisTex(hex) {
  if (irisCache[hex]) return irisCache[hex];
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256; const x = cv.getContext('2d'), base = new THREE.Color(hex);
  const css = c => '#' + c.getHexString(), lt = base.clone().offsetHSL(0, .05, .16), dk = base.clone().multiplyScalar(.55), rim = base.clone().multiplyScalar(.22);
  const g = x.createLinearGradient(0, 0, 0, 256);           // top of canvas = centre of the eye
  g.addColorStop(0, '#07070c'); g.addColorStop(.36, '#07070c'); g.addColorStop(.41, css(dk)); g.addColorStop(.48, css(lt));
  g.addColorStop(.7, css(base)); g.addColorStop(.84, css(dk)); g.addColorStop(.88, css(rim)); g.addColorStop(1, css(rim));
  x.fillStyle = g; x.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (irisCache[hex] = t);
}
function M(geo, mat, parent, p, s, r) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
  if (p) m.position.set(p[0], p[1], p[2]); if (s) m.scale.set(s[0], s[1], s[2]); if (r) m.rotation.set(r[0], r[1], r[2]);
  parent.add(m); return m;
}
function bone(name, parent, p) { const b = new THREE.Group(); b.name = name; b.position.set(p[0], p[1], p[2]); parent.add(b); return b; }

/* poses: bone → [x,y,z] euler (radians). Missing bones fall back to REST. */
export const REST = {
  hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  armL: [0, 0, .12], elbowL: [-.22, 0, 0], handL: [0, 0, 0], armR: [0, 0, -.12], elbowR: [-.22, 0, 0], handR: [0, 0, 0],
  thighL: [0, 0, .02], kneeL: [0, 0, 0], footL: [0, 0, 0], thighR: [0, 0, -.02], kneeR: [0, 0, 0], footR: [0, 0, 0]
};
export const POSES = {
  rest: {},
  sit: { thighL: [-1.52, .08, .04], thighR: [-1.52, -.08, -.04], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], footL: [.05, 0, 0], footR: [.05, 0, 0],
    armL: [-.45, 0, .12], elbowL: [-.9, 0, 0], armR: [-.45, 0, -.12], elbowR: [-.9, 0, 0] },
  sitHands: { thighL: [-1.52, .08, .04], thighR: [-1.52, -.08, -.04], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0],
    armL: [-.75, 0, .1], elbowL: [-1.05, 0, 0], armR: [-.75, 0, -.1], elbowR: [-1.05, 0, 0] },
  lie: { armL: [0, 0, .25], armR: [0, 0, -.25], elbowL: [-.4, 0, 0], elbowR: [-.4, 0, 0], neck: [-.1, .25, 0] },
  holdR: { armR: [-.55, 0, -.18], elbowR: [-.9, 0, 0] },
  photo: { armL: [-1.25, -.2, .55], elbowL: [-1.45, 0, 0], armR: [-1.25, .2, -.55], elbowR: [-1.45, 0, 0], neck: [.1, 0, 0] },
  racket: { armR: [-.35, 0, -.55], elbowR: [-.85, 0, 0], armL: [-.2, 0, .3] },
  chin: { armR: [-1.15, -.1, -.28], elbowR: [-2.25, 0, 0], head: [.08, 0, .14] }
};

/* ------------------------------------------------------------------ */
export const RIG_OPTS = { fingers: false };   // decks may opt in to separate fingers
export function createCharacter(cfg = {}) {
  const c = Object.assign({ name: 'kid', girl: false, skin: '#f3c6a3', hair: '#5a3a28', hairStyle: 'short', eyes: '#6b4226',
    top: '#3b82f6', topMap: null, bottom: '#334155', shoes: '#ef4444', outfit: 'tee', legs: 'pants', scale: 1, acc: [] }, cfg);
  const root = new THREE.Group(); root.name = c.name;
  const rig = new THREE.Group(); rig.scale.setScalar(c.scale); root.add(rig);
  const base = bone('base', rig, [0, 0, 0]);
  const B = {};
  B.hips = bone('hips', base, [0, .52, 0]);
  B.spine = bone('spine', B.hips, [0, .05, 0]);
  B.chest = bone('chest', B.spine, [0, .15, 0]);
  B.neck = bone('neck', B.chest, [0, .2, 0]);
  B.head = bone('head', B.neck, [0, .045, 0]);
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    B['shoulder' + s] = bone('shoulder' + s, B.chest, [x * .168, .155, 0]);
    B['arm' + s] = bone('arm' + s, B['shoulder' + s], [0, 0, 0]);
    B['elbow' + s] = bone('elbow' + s, B['arm' + s], [0, -.19, 0]);
    B['hand' + s] = bone('hand' + s, B['elbow' + s], [0, -.17, 0]);
    B['thigh' + s] = bone('thigh' + s, B.hips, [x * .085, -.03, 0]);
    B['knee' + s] = bone('knee' + s, B['thigh' + s], [0, -.23, 0]);
    B['foot' + s] = bone('foot' + s, B['knee' + s], [0, -.22, 0]);
  }

  /* materials */
  const skin = skinMat(c.skin), skinDk = skinMat(new THREE.Color(c.skin).multiplyScalar(.93).getHex());
  const top = clothMat(c.top, c.topMap), bottom = clothMat(c.bottom), shoe = glossy(c.shoes, { roughness: .4, clearcoat: .6 });
  const white = clothMat('#f8f8f6'), hairM = hairMat(c.hair);
  const longSleeve = ['hoodie', 'pajamas', 'jacket'].includes(c.outfit);
  const bareLegs = c.legs !== 'pants';

  /* body */
  M(CAP(.135, .045), c.outfit === 'pajamas' ? top : bottom, B.hips, [0, .0, 0], [1, 1, .82]);
  if (c.outfit === 'dress') {
    M(CAP(.142, .13), top, B.chest, [0, .06, 0], [1, 1, .78]);
    const pts = [[.12, .02], [.15, -.05], [.2, -.15], [.255, -.25], [.262, -.275], [.24, -.28]].map(p => new THREE.Vector2(p[0], p[1]));
    const skirt = M(new THREE.LatheGeometry(pts, 40), top, B.hips, [0, .07, 0], [1, 1, .9]); skirt.material = top.clone(); skirt.material.side = THREE.DoubleSide;
  } else {
    M(CAP(.155, .15), top, B.chest, [0, .05, 0], [1, 1, .77]);
  }
  if (c.outfit === 'hoodie') { M(TOR(.11, .045), top, B.chest, [0, .21, -.07], [1, .8, 1], [1.2, 0, 0]);
    M(CYL(.006, .006, .12, 6), white, B.chest, [.04, .1, .125]); M(CYL(.006, .006, .12, 6), white, B.chest, [-.04, .1, .125]);
    M(CAP(.08, .1), clothMat(new THREE.Color(c.top).multiplyScalar(.85).getHex()), B.chest, [0, -.06, .1], [1.4, .55, .35], [0, 0, Math.PI / 2]); }
  else M(TOR(.068, .02), c.outfit === 'pajamas' ? white : clothMat(new THREE.Color(c.top).multiplyScalar(.8).getHex()), B.chest, [0, .205, 0], [1, 1, .85], [Math.PI / 2, 0, 0]);
  M(CYL(.05, .055, .11), skin, B.neck, [0, .015, 0]);

  for (const [s, x] of [['L', 1], ['R', -1]]) {
    M(CAP(.058, .07), top, B['arm' + s], [0, -.045, 0]);                        // sleeve / shoulder
    M(CAP(.047, .13), longSleeve ? top : skin, B['arm' + s], [0, -.1, 0]);
    M(CAP(.044, .12), longSleeve ? top : skin, B['elbow' + s], [0, -.075, 0]);
    if (longSleeve) M(CYL(.049, .049, .03), c.outfit === 'pajamas' ? white : top, B['elbow' + s], [0, -.15, 0]);
    M(SPH(.05), skin, B['hand' + s], [0, -.03, 0], [1, 1.12, .78]);
    M(CAP(.017, .03), skin, B['hand' + s], [x * -.03, -.02, .025], null, [.5, 0, x * -.4]);
    if (RIG_OPTS.fingers) [.024, .03, .028, .02].forEach((l, i) => { const r = .0105, fx = x * (-.026 + i * .0175);
      M(CAP(r, l), skin, B['hand' + s], [fx, -.075 - (l / 2 + r) * .8, .004], null, [-.22, 0, x * (i - 1.5) * .07]); });
    M(CAP(.072, .14), c.outfit === 'pajamas' ? top : (bareLegs ? bottom : bottom), B['thigh' + s], [0, -.11, 0]);
    if (c.legs === 'shorts' || c.outfit === 'dress') M(CAP(.054, .13), skin, B['knee' + s], [0, -.1, 0]);
    else M(CAP(.058, .14), c.outfit === 'pajamas' ? top : bottom, B['knee' + s], [0, -.1, 0]);
    if (bareLegs || c.outfit === 'dress') M(CYL(.058, .058, .05), white, B['knee' + s], [0, -.18, 0]);
    M(CAP(.058, .085), shoe, B['foot' + s], [0, -.008, .035], [1, .72, 1], [Math.PI / 2, 0, 0]);
    M(CAP(.061, .087), white, B['foot' + s], [0, -.034, .035], [1.02, .24, 1.02], [Math.PI / 2, 0, 0]);
  }

  /* head + face */
  const H = bone('H', B.head, [0, .21, 0]);
  M(SPH(.27, LOW ? 40 : 48, LOW ? 30 : 36), skin, H, [0, 0, 0], [1, .97, .95]);
  M(SPH(.055), skin, H, [.262, -.01, 0], [.45, 1, .75]); M(SPH(.055), skin, H, [-.262, -.01, 0], [.45, 1, .75]);
  M(SPH(.032), skinDk, H, [0, -.035, .255], [1.15, .85, .95]);
  const eyeWhite = glossy('#ffffff', { roughness: .12 }), pupilM = glossy('#120c0a', { roughness: .1 });
  const itex = irisTex(c.eyes), irisM = new THREE.MeshStandardMaterial({ map: itex, emissive: '#ffffff', emissiveMap: itex, emissiveIntensity: .32, roughness: .18 });
  const lashM = new THREE.MeshStandardMaterial({ color: '#1c1216', roughness: .5 });
  const hlM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const eyes = [], lids = [], brows = [];
  for (const x of [1, -1]) {
    const E = bone('eye', H, [x * .097, .03, .218]); E.rotation.y = x * .14;
    M(SPH(.064, 40, 30), eyeWhite, E, [0, 0, 0], [1, 1.14, .6]);
    const P = bone('pupil', E, [0, 0, 0]);
    /* iris = a curved cap with a crisp painted texture (pupil, iris gradient, dark rim) — sharp at any resolution */
    const cap = M(IRIS_GEO, irisM, P, [0, -.003, 0], [1, .6, 1.14], [Math.PI / 2, 0, 0]); cap.castShadow = false;
    M(SPH(.0135, 16, 12), hlM, P, [.016, .012, .046]).castShadow = false;
    M(SPH(.007, 12, 8), hlM, P, [-.013, -.02, .045]).castShadow = false;
    const lid = M(new THREE.SphereGeometry(.0735, 32, 14, 0, TAU, 0, Math.PI / 2), skin, E, [0, 0, 0], [1.01, 1.14, .74]);
    lid.rotation.x = -.78; lid.userData.keep = true;
    const lash = M(LASH_GEO, lashM, lid, [0, 0, 0], null, [Math.PI / 2, 0, 0]); lash.castShadow = false; lash.userData.keep = true;
    if (c.girl) { M(CAP(.007, .03), pupilM, lid, [x * .055, .006, .02], null, [0, 0, x * .9]); M(CAP(.006, .022), pupilM, lid, [x * .036, .02, .038], null, [0, 0, x * .5]); }
    eyes.push(P); lids.push(lid);
    const br = M(CAP(.012, .065), hairMat(new THREE.Color(c.hair).multiplyScalar(.8).getHex()), H, [x * .1, .128, .218], null, [0, x * .2, Math.PI / 2 + x * .1]);
    br.userData.keep = true; brows.push(br);
  }
  const blushM = new THREE.MeshBasicMaterial({ color: '#ff7f9a', transparent: true, opacity: .28, depthWrite: false });
  for (const x of [1, -1]) { const b = M(new THREE.CircleGeometry(.045, 24), blushM, H, [x * .168, -.065, .193], null, [0, x * .7, 0]); b.castShadow = false; }
  const mouth = bone('mouth', H, [0, -.112, .222]); mouth.rotation.x = -.42;
  const lip = PhysMat({ color: '#8a3a3a', roughness: .5 });
  const smile = M(TOR(.048, .011, Math.PI), lip, mouth, [0, .014, 0], null, [0, 0, Math.PI]); smile.userData.keep = true;
  const open = bone('open', mouth, [0, 0, 0]);
  M(SPH(.05), PhysMat({ color: '#4a1420', roughness: .6 }), open, [0, 0, 0], [1.05, 1, .42]);
  M(SPH(.03), PhysMat({ color: '#e0677a', roughness: .5 }), open, [0, -.024, .01], [1.15, .5, .6]);
  M(new THREE.BoxGeometry(.06, .014, .012), white, open, [0, .036, .012]);
  open.scale.set(1, .001, 1); open.visible = false; open.userData.noskin = true;

  /* hair */
  const shellFront = c.hairStyle === 'short' || c.hairStyle === 'curly' ? 1.28 : 1.05;
  const shellLen = { short: .58, curly: .6, long: .74, curlylong: .74, ponytail: .64, buns: .66, bob: .7 }[c.hairStyle] || .62;
  const cap = M(new THREE.SphereGeometry(.288, n(44, 24), n(24, 12), 0, TAU, 0, Math.PI * .42), hairM, H, [0, .014, -.006]); cap.rotation.x = -.36;
  M(new THREE.SphereGeometry(.284, n(44, 24), n(28, 14), Math.PI / 2 + shellFront, TAU - 2 * shellFront, 0, Math.PI * shellLen), hairM, H, [0, .006, -.012], c.hairStyle === 'bob' ? [1.07, 1, 1.05] : null);
  const fr = c.girl ? 7 : 6;
  for (let i = 0; i < (c.acc.includes('cap') ? 0 : fr); i++) {
    const a = -.82 + 1.64 * i / (fr - 1), p = Math.PI * (c.girl ? .33 : .3) + (c.girl ? .04 * Math.sin(i * 1.7) : 0);
    const r = .272, sw = c.girl ? .25 : 0;
    const m = M(SPH(.072, 20, 14), hairM, H, [r * Math.sin(p) * Math.sin(a + sw * .2), r * Math.cos(p) + .01, r * Math.sin(p) * Math.cos(a + sw * .2)], [1.05, .62, .5]);
    m.rotation.set(-.75, a, (c.girl ? -.35 : -.15) * Math.sign(a || 1));
  }
  const springs = [];
  if (c.hairStyle === 'short' && !c.acc.includes('cap')) { const t = M(CAP(.05, .08), hairM, H, [.03, .27, .04], null, [.6, 0, -.5]); t.scale.set(1, 1, .6); }
  if (c.hairStyle === 'curly') {
    const n = 90; for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 1.5, rr = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.39996;
      const d = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr); if (d.y < -.25 || (d.z > .35 && d.y < .55)) continue;
      M(SPH(.075 + .02 * ((i * 7) % 3) / 2, 14, 10), hairM, H, [d.x * .28, d.y * .28 + .02, d.z * .28 - .01]); }
  }
  if (c.hairStyle === 'long' || c.hairStyle === 'bob' || c.hairStyle === 'curlylong') {
    const len = c.hairStyle === 'bob' ? .08 : .26;
    M(CAP(.2, len), hairM, H, [0, -.13 - len / 2, -.13], [1.25, 1, .52]);
    for (const x of [1, -1]) { const lk = bone('lock', H, [x * .235, -.03, .07]); M(CAP(.058, len + .04), hairM, lk, [0, -.1 - len / 2, 0], [1, 1, .8]); springs.push({ b: lk, k: 40, d: 5, v: 0, a: 0, axis: 'x' }); }
  }
  if (c.hairStyle === 'curlylong') {   // long curly hair: rows of curls over the back and sides
    [.06, -.06, -.18, -.3, -.42].forEach((y, r) => { const R = .275 - r * .012, cut = 1.15 + r * .12, k = 9;
      for (let i = 0; i < k; i++) { const ph = cut + (TAU - 2 * cut) * i / (k - 1) + (r % 2) * .12; M(SPH(.07 - r * .004, 14, 10), hairM, H, [Math.sin(ph) * R, y, Math.cos(ph) * R - .05]); } });
  }
  if (c.hairStyle === 'ponytail') {
    M(TOR(.035, .016), glossy(c.tie || '#ff4f8b'), H, [0, .14, -.265], null, [.6, 0, 0]);
    const t0 = bone('tail0', H, [0, .14, -.29]); M(CAP(.072, .12), hairM, t0, [0, -.09, -.03], null, [.25, 0, 0]);
    const t1 = bone('tail1', t0, [0, -.17, -.035]); M(CAP(.058, .1), hairM, t1, [0, -.07, 0]); M(SPH(.05), hairM, t1, [0, -.15, .01]);
    springs.push({ b: t0, k: 30, d: 4, v: 0, a: 0, axis: 'x', rest: .35 }, { b: t0, k: 26, d: 3.5, v: 0, a: 0, axis: 'z' }, { b: t1, k: 36, d: 4, v: 0, a: 0, axis: 'x', rest: .15 });
  }
  if (c.hairStyle === 'buns') { for (const x of [1, -1]) { M(SPH(.1, 24, 18), hairM, H, [x * .17, .22, -.06]); M(TOR(.06, .014), glossy(c.tie || '#ffd23f'), H, [x * .14, .17, -.05], null, [.9, 0, x * .6]); } }

  /* accessories */
  const props = {};
  if (c.acc.includes('cap')) { const cm = glossy(c.capColor || '#e11d48', { roughness: .6, clearcoat: .2 });
    const d = M(new THREE.SphereGeometry(.3, 40, 18, 0, TAU, 0, Math.PI * .46), cm, H, [0, .03, -.01]); d.rotation.x = -.22;
    M(new THREE.CylinderGeometry(.2, .2, .018, 32, 1, false, -Math.PI / 2, Math.PI), cm, H, [0, .15, .2], [1, 1, 1.05], [.18, 0, 0]);
    M(SPH(.02), cm, H, [0, .31, -.02]); }
  if (c.acc.includes('glasses')) { const fm = glossy('#1f2937', { roughness: .3 });
    for (const x of [1, -1]) M(TOR(.068, .009), fm, H, [x * .1, .03, .265], null, [0, x * .12, 0]);
    M(CAP(.008, .04), fm, H, [0, .04, .272], null, [0, 0, Math.PI / 2]); }
  if (c.acc.includes('backpack')) { const bm = clothMat(c.packColor || '#f59e0b', null, .6);
    M(CAP(.13, .12), bm, B.chest, [0, .05, -.175], [1.05, 1, .5]); M(CAP(.07, .05), bm, B.chest, [0, -.03, -.24], [1.2, .8, .5]);
    for (const x of [1, -1]) M(TOR(.12, .015, Math.PI * 1.1), bm, B.chest, [x * .09, .1, -.02], [1, 1.2, 1], [0, Math.PI / 2, -.3]); }
  if (c.acc.includes('headband')) M(TOR(.272, .022, Math.PI * 1.15), glossy(c.bandColor || '#22c55e', { roughness: .5 }), H, [0, .06, .0], [1, 1, 1], [-.35, 0, -.06 + Math.PI * -.075]);

  /* ---------------- state + procedural layer ---------------- */
  const st = { t: Math.random() * 10, blinkIn: 1 + Math.random() * 3, blink: 0, sleep: false, squint: 0, talk: 0, expr: 'happy',
    look: null, yaw: 0, pitch: 0, lidOpen: -.78, prevHead: new THREE.Quaternion(), prevY: 0, seed: Math.random() * 10 };
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4();

  function setExpr(name) {
    st.expr = name;
    const sad = name === 'sad', big = name === 'big' || name === 'yawn' || name === 'surprised';
    smile.visible = !big; smile.rotation.z = sad ? 0 : Math.PI; smile.position.y = sad ? -.012 : .014;
    smile.scale.set(name === 'neutral' ? .7 : 1, name === 'neutral' ? .45 : 1, 1);
    st.squint = name === 'big' ? .35 : name === 'yawn' ? .85 : 0;
    brows.forEach((b, i) => { const x = i ? -1 : 1;
      b.position.y = name === 'surprised' ? .155 : sad ? .135 : .128;
      b.rotation.z = Math.PI / 2 + x * (sad ? -.35 : name === 'surprised' ? .05 : .1); });
  }
  setExpr('happy');

  function update(dt, t) {
    st.t += dt; const T = st.t;
    /* breathing + idle sway */
    const br = Math.sin(T * 2.3 + st.seed);
    B.chest.scale.set(1 + .008 * br, 1 + .014 * br, 1 + .01 * br);
    base.rotation.z = .012 * Math.sin(T * .8 + st.seed);
    /* blink */
    st.blinkIn -= dt; if (st.blinkIn <= 0) { st.blink = .16; st.blinkIn = 1.8 + Math.random() * 3.2; }
    let bl = 0; if (st.blink > 0) { st.blink -= dt; bl = Math.sin(Math.PI * (1 - Math.max(0, st.blink) / .16)); }
    const close = Math.max(bl, st.sleep ? 1 : 0, st.squint);
    lids.forEach(l => { l.rotation.x = THREE.MathUtils.lerp(st.lidOpen, 1.66, close); });
    /* look-at (neck) */
    let ty = .1 * Math.sin(T * .37 + st.seed), tp = .04 * Math.sin(T * .53 + st.seed * 2);
    if (st.look && !st.sleep) {
      const target = st.look.isVector3 ? st.look : st.look.getWorldPosition(tmpV.clone());
      B.neck.parent.updateWorldMatrix(true, false);
      const inv = tmpM.copy(B.neck.parent.matrixWorld).invert();
      const local = target.clone().applyMatrix4(inv).sub(B.neck.position);
      ty = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -.75, .75);
      tp = THREE.MathUtils.clamp(-Math.atan2(local.y - .25, Math.hypot(local.x, local.z)), -.35, .35);
    }
    const k = 1 - Math.exp(-dt * 5);
    st.yaw += (ty - st.yaw) * k; st.pitch += (tp - st.pitch) * k;
    if (!st.lockNeck) { B.neck.rotation.y = st.yaw * .7; B.neck.rotation.x = st.pitch * .7 + (st.neckX || 0); }
    eyes.forEach(e => { e.rotation.y = st.yaw * .35; e.rotation.x = st.pitch * .3; });
    /* mouth */
    if (st.talk > 0) { st.talk -= dt; const a = .25 + .75 * Math.abs(Math.sin(T * 13 + Math.sin(T * 5.3) * 2));
      open.visible = true; smile.visible = false; open.scale.set(.85 + .15 * a, a * .85, 1);
      if (st.talk <= 0) setExpr(st.expr); }
    else if (['big', 'yawn', 'surprised'].includes(st.expr)) { open.visible = true;
      const tgt = st.expr === 'yawn' ? 1.35 : st.expr === 'surprised' ? .8 : .75; open.scale.set(st.expr === 'surprised' ? .7 : 1.05, open.scale.y + (tgt - open.scale.y) * k, 1); }
    else { open.scale.y += (0 - open.scale.y) * k * 2; if (open.scale.y < .02) open.visible = false; }
    /* spring bones (hair) */
    H.getWorldQuaternion(tmpQ); const dq = tmpQ.angleTo(st.prevHead); st.prevHead.copy(tmpQ);
    const dy = rig.position.y - st.prevY; st.prevY = rig.position.y;
    springs.forEach((s, i) => { const rest = s.rest || 0;
      const kick = (dq * (i % 2 ? -1 : 1) * 6) + dy * 25;
      s.v += (-s.k * (s.a - 0) - s.d * s.v) * dt + kick; s.a += s.v * dt;
      s.a = THREE.MathUtils.clamp(s.a, -.8, .8); s.b.rotation[s.axis] = rest + s.a + (s.axis === 'z' ? .05 * Math.sin(T * 1.3) : 0); });
    if (api.onUpdate) api.onUpdate(dt, T);
  }

  /* ---------------- poses + actions ---------------- */
  const poseBones = Object.keys(REST);
  let current = Object.assign({}, REST);
  function setPose(p, dur = 0, ease = 'power2.inOut') {
    const P = Object.assign({}, REST, typeof p === 'string' ? POSES[p] : p); current = P;
    poseBones.forEach(n => { const b = B[n]; if (!b) return; const [x, y, z] = P[n];
      if (n === 'neck') { st.neckX = x; if (!dur) b.rotation.y = y; return; }
      if (!dur || !gs()) b.rotation.set(x, y, z); else gs().to(b.rotation, { x, y, z, duration: dur, ease, overwrite: 'auto' }); });
  }
  setPose('rest');
  const R = (n, v, d = .3, ease = 'power2.inOut') => [B[n].rotation, Object.assign({ duration: d, ease }, v)];
  function backTo(tl, d = .45) { const P = current; poseBones.forEach(n => { if (n === 'neck') return; const [x, y, z] = P[n]; tl.to(B[n].rotation, { x, y, z, duration: d, ease: 'power2.inOut' }, '<'); }); }

  const ACTIONS = {
    wave(tl, o) { const s = o.side || 'R', sx = s === 'R' ? -1 : 1;
      tl.to(...R('arm' + s, { x: -.15, z: sx * 2.55 }, .35)).to(...R('elbow' + s, { x: -.2, z: sx * .45 }, .3), '<')
        .to(B.head.rotation, { z: -sx * .12, duration: .3 }, '<');
      for (let i = 0; i < 4; i++) tl.to(B['elbow' + s].rotation, { z: sx * (i % 2 ? .45 : -.25), duration: .17, ease: 'sine.inOut' });
      tl.to(B.head.rotation, { z: 0, duration: .3 }); backTo(tl); },
    nod(tl) { [.3, -.04, .3, -.02, 0].forEach(v => tl.to(B.head.rotation, { x: v, duration: .16, ease: 'sine.inOut' })); },
    shake(tl) { [.38, -.38, .34, -.3, 0].forEach(v => tl.to(B.head.rotation, { y: v, duration: .15, ease: 'sine.inOut' })); },
    cheer(tl, o) { setExpr('big');
      tl.to(...R('armL', { x: -.1, z: 2.75 }, .25)).to(...R('armR', { x: -.1, z: -2.75 }, .25), '<')
        .to(...R('elbowL', { x: -.4 }, .25), '<').to(...R('elbowR', { x: -.4 }, .25), '<');
      for (let i = 0; i < (o.jumps || 2); i++) tl.to(rig.position, { y: .2, duration: .22, ease: 'power2.out' }).to(rig.position, { y: 0, duration: .22, ease: 'power2.in' });
      tl.call(() => setExpr('happy')); backTo(tl); },
    clap(tl) { tl.to(...R('armL', { x: -1.2, z: .25 }, .25)).to(...R('armR', { x: -1.2, z: -.25 }, .25), '<')
        .to(...R('elbowL', { x: -.9, y: -.5 }, .25), '<').to(...R('elbowR', { x: -.9, y: .5 }, .25), '<');
      for (let i = 0; i < 4; i++) tl.to(B.armL.rotation, { z: i % 2 ? .25 : .05, duration: .11 }).to(B.armR.rotation, { z: i % 2 ? -.25 : -.05, duration: .11 }, '<');
      backTo(tl); },
    stretch(tl) { setExpr('yawn');
      tl.to(...R('armL', { x: -.15, z: 2.95 }, .9)).to(...R('armR', { x: -.15, z: -2.95 }, .9), '<')
        .to(...R('elbowL', { x: -.1 }, .9), '<').to(...R('elbowR', { x: -.1 }, .9), '<')
        .to(...R('spine', { x: -.16 }, .9), '<').to(...R('head', { x: -.22 }, .9), '<')
        .to({}, { duration: .9 }).call(() => setExpr('happy'))
        .to(...R('spine', { x: 0 }, .5)).to(...R('head', { x: 0 }, .5), '<'); backTo(tl, .6); },
    think(tl) { setExpr('neutral');
      tl.to(...R('armR', { x: -1.15, y: -.1, z: -.28 }, .4)).to(...R('elbowR', { x: -2.25 }, .4), '<').to(...R('head', { z: .16, x: .06 }, .4), '<')
        .to({}, { duration: 1 }).call(() => setExpr('happy')).to(...R('head', { z: 0, x: 0 }, .4)); backTo(tl); },
    refuse(tl) { setExpr('sad');
      tl.to(...R('armR', { x: -1.35, z: -.32 }, .3)).to(...R('elbowR', { x: -.45 }, .3), '<').to(...R('handR', { x: .9 }, .3), '<');
      [.32, -.32, .3, -.26, 0].forEach(v => tl.to(B.head.rotation, { y: v, duration: .15, ease: 'sine.inOut' }));
      tl.to(...R('handR', { x: 0 }, .3)); backTo(tl); },
    eat(tl, o) { for (let i = 0; i < (o.times || 3); i++) {
        tl.to(...R('armR', { x: -.85, z: -.32 }, .35)).to(...R('elbowR', { x: -2.15 }, .35), '<').to(...R('head', { x: .1 }, .35), '<')
          .call(() => api.say(.35)).to({}, { duration: .3 })
          .to(...R('armR', { x: -.6, z: -.2 }, .35)).to(...R('elbowR', { x: -1.0 }, .35), '<').to(...R('head', { x: 0 }, .35), '<'); } },
    swing(tl) { tl.to(...R('chest', { y: -.75 }, .35)).to(...R('armR', { x: -.2, z: -1.35 }, .35), '<').to(...R('elbowR', { x: -.3 }, .35), '<')
        .to(...R('chest', { y: .7 }, .16, 'power3.in')).to(...R('armR', { x: -1.5, y: .6, z: -.55 }, .16, 'power3.in'), '<')
        .to({}, { duration: .25 }).to(...R('chest', { y: 0 }, .45)); backTo(tl); },
    laugh(tl) { setExpr('big');
      for (let i = 0; i < 5; i++) tl.to(B.chest.rotation, { x: i % 2 ? .05 : -.08, duration: .12 }).to(B.head.rotation, { x: i % 2 ? .02 : -.12, duration: .12 }, '<');
      tl.to(B.chest.rotation, { x: 0, duration: .2 }).to(B.head.rotation, { x: 0, duration: .2 }, '<').call(() => setExpr('happy')); },
    point(tl) { tl.to(...R('armR', { x: -1.45, z: -.15 }, .3)).to(...R('elbowR', { x: -.1 }, .3), '<').to({}, { duration: .9 }); backTo(tl); },
    jump(tl) { tl.to(rig.position, { y: .22, duration: .22, ease: 'power2.out' }).to(rig.position, { y: 0, duration: .22, ease: 'power2.in' }); },
    chew(tl) { tl.call(() => api.say(1.2)).to({}, { duration: 1.2 }); },
    dance(tl, o) { setExpr('big');
      for (let i = 0; i < (o.beats || 4); i++) { const s = i % 2 ? 1 : -1;
        tl.to(B.armL.rotation, { x: -.3, z: s > 0 ? 2.5 : .9, duration: .25, ease: 'sine.inOut' }).to(B.armR.rotation, { x: -.3, z: s > 0 ? -.9 : -2.5, duration: .25, ease: 'sine.inOut' }, '<')
          .to(B.elbowL.rotation, { x: -.8, duration: .25 }, '<').to(B.elbowR.rotation, { x: -.8, duration: .25 }, '<')
          .to(B.chest.rotation, { y: s * .35, z: s * .08, duration: .25 }, '<').to(B.head.rotation, { z: -s * .15, duration: .25 }, '<')
          .to(B.thighL.rotation, { x: s > 0 ? -.35 : 0, duration: .25 }, '<').to(B.kneeL.rotation, { x: s > 0 ? .6 : 0, duration: .25 }, '<')
          .to(rig.position, { y: .06, duration: .125, yoyo: true, repeat: 1, ease: 'sine.out' }, '<'); }
      tl.to(B.chest.rotation, { y: 0, z: 0, duration: .25 }).to(B.head.rotation, { z: 0, duration: .25 }, '<').call(() => setExpr('happy')); backTo(tl, .35); }
  };
  let running = null;
  function act(name, o = {}) {
    if (!gs() || !ACTIONS[name]) return null;
    if (running && o.interrupt !== false) running.progress(1).kill();
    const tl = gs().timeline({ onComplete: () => { if (running === tl) running = null; if (o.then) o.then(); } });
    ACTIONS[name](tl, o); running = tl; return tl;
  }

  root.traverse(o => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });
  mergeStatic(root); rigidSkin(root);

  const api = {
    root, rig, bones: B, head: H, cfg: c, props,
    update, setPose, act, expr: setExpr,
    say(sec = 1.2) { st.talk = Math.max(st.talk, sec); },
    lookAt(t) { st.look = t || null; },
    sleep(v) { st.sleep = v; if (v) setExpr('neutral'); },
    attach(obj, side = 'R', p = [0, -.07, .02], r = [0, 0, 0]) { B['hand' + side].add(obj); obj.position.set(...p); obj.rotation.set(...r); return obj; },
    state: st
  };
  return api;
}

/* ---------------- a little robot for “it” ---------------- */
export function createRobot(cfg = {}) {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const body = glossy(cfg.color || '#cfd8e3', { metalness: .6, roughness: .28 }), dark = glossy('#1e293b', { roughness: .3 });
  const glow = new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#38bdf8', emissiveIntensity: 3 });
  const torso = M(new THREE.CapsuleGeometry(.2, .14, 8, 24), body, rig, [0, .42, 0], [1, 1, .85]);
  const head = new THREE.Group(); head.position.set(0, .78, 0); rig.add(head);
  M(new THREE.BoxGeometry(.42, .32, .34), body, head, [0, 0, 0]);
  M(new THREE.BoxGeometry(.34, .22, .02), dark, head, [0, 0, .172]);
  const eyes = [M(new THREE.CapsuleGeometry(.03, .03, 6, 12), glow, head, [.075, .02, .185]), M(new THREE.CapsuleGeometry(.03, .03, 6, 12), glow, head, [-.075, .02, .185])];
  const sm = M(new THREE.TorusGeometry(.05, .01, 8, 20, Math.PI), glow, head, [0, -.05, .185], null, [0, 0, Math.PI]);
  M(new THREE.CylinderGeometry(.01, .01, .12), dark, head, [0, .21, 0]); const bulb = M(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshStandardMaterial({ color: '#fda4af', emissive: '#fb7185', emissiveIntensity: 4 }), head, [0, .28, 0]);
  const arms = [1, -1].map(x => { const a = new THREE.Group(); a.position.set(x * .25, .52, 0); rig.add(a); M(new THREE.CapsuleGeometry(.045, .2, 6, 12), body, a, [0, -.13, 0]); M(new THREE.SphereGeometry(.06, 16, 12), dark, a, [0, -.27, 0]); a.rotation.z = x * .15; return a; });
  M(new THREE.CylinderGeometry(.12, .16, .14, 24), dark, rig, [0, .12, 0]); M(new THREE.TorusGeometry(.13, .05, 10, 24), dark, rig, [0, .05, 0], null, [Math.PI / 2, 0, 0]);
  eyes.forEach(e => e.userData.keep = true); sm.userData.keep = true; bulb.userData.keep = true; mergeStatic(root);
  let t0 = 0, talk = 0;
  return { root, rig, head, update(dt, t) { t0 += dt; rig.position.y = .03 * Math.sin(t0 * 2.2); head.rotation.y = .2 * Math.sin(t0 * .6);
      const s = 1 + (talk > 0 ? .6 * Math.abs(Math.sin(t0 * 14)) : 0); if (talk > 0) talk -= dt; sm.scale.set(1, s, 1);
      bulb.material.emissiveIntensity = 3 + 2 * Math.sin(t0 * 4); eyes.forEach(e => e.scale.y = Math.sin(t0 * 1.1) > .97 ? .1 : 1); },
    act(name) { const G = gs(); if (!G) return; const tl = G.timeline();
      if (name === 'cheer' || name === 'jump') { arms.forEach((a, i) => tl.to(a.rotation, { z: (i ? -1 : 1) * 2.6, duration: .25 }, 0)); tl.to(root.position, { y: '+=.25', duration: .22, yoyo: true, repeat: 3, ease: 'power2.out' }, 0); arms.forEach((a, i) => tl.to(a.rotation, { z: (i ? -1 : 1) * .15, duration: .3 }, '>-.1')); }
      else if (name === 'wave') { tl.to(arms[1].rotation, { z: -2.5, duration: .3 }); for (let i = 0; i < 4; i++) tl.to(arms[1].rotation, { z: i % 2 ? -2.5 : -2.0, duration: .15 }); tl.to(arms[1].rotation, { z: -.15, duration: .3 }); }
      return tl; },
    say(s) { talk = s; }, lookAt() {}, expr() {}, setPose() {}, sleep() {} };
}

/* ---------------- props ---------------- */
export function makeRacket() {
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(.016, .02, .17, 12), glossy('#1f2937'), g, [0, -.02, 0]);
  M(new THREE.CylinderGeometry(.012, .012, .1, 8), glossy('#f43f5e'), g, [0, .1, 0]);
  const head = new THREE.Group(); head.position.set(0, .27, 0); g.add(head);
  M(new THREE.TorusGeometry(.11, .014, 10, 36), glossy('#f43f5e', { metalness: .3 }), head, [0, 0, 0], [1, 1.25, 1]);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2;
  for (let i = 0; i <= 128; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
  const tex = new THREE.CanvasTexture(cv);
  const s = new THREE.Mesh(new THREE.CircleGeometry(.11, 32), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false })); s.scale.set(1, 1.25, 1); head.add(s);
  return g;
}
export function makeCamera() {
  const g = new THREE.Group();
  M(new THREE.BoxGeometry(.16, .1, .07), glossy('#111827', { roughness: .35 }), g, [0, 0, 0]);
  M(new THREE.CylinderGeometry(.038, .042, .06, 24), glossy('#374151', { metalness: .7, roughness: .25 }), g, [0, 0, .06], null, [Math.PI / 2, 0, 0]);
  M(new THREE.CircleGeometry(.03, 24), PhysMat({ color: '#1e3a8a', roughness: .05, clearcoat: 1, metalness: .2 }), g, [0, 0, .0905]);
  M(new THREE.BoxGeometry(.03, .02, .02), glossy('#ef4444'), g, [.05, .06, 0]);
  return g;
}
export function makeSpoon() {
  const g = new THREE.Group(), m = glossy('#d1d5db', { metalness: 1, roughness: .2 });
  M(new THREE.CylinderGeometry(.006, .008, .14, 8), m, g, [0, 0, 0]); M(new THREE.SphereGeometry(.025, 16, 10), m, g, [0, .08, 0], [1, 1.3, .35]); return g;
}
export function makeScript() {
  const g = new THREE.Group(), pap = new THREE.MeshStandardMaterial({ color: '#fdfcf7', roughness: .9, side: THREE.DoubleSide });
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 180; const x = cv.getContext('2d'); x.fillStyle = '#fdfcf7'; x.fillRect(0, 0, 128, 180);
  x.fillStyle = '#ef4444'; x.font = 'bold 16px sans-serif'; x.fillText('ROLE', 40, 22); x.fillStyle = '#64748b'; for (let i = 0; i < 12; i++) x.fillRect(14, 36 + i * 11, 70 + (i * 37) % 30, 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  M(new THREE.PlaneGeometry(.2, .28), new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }), g, [0, 0, 0]);
  M(new THREE.PlaneGeometry(.2, .28), pap, g, [.012, -.006, -.004], null, [0, 0, -.06]);
  return g;
}
export function makeApple(r = .06) {
  const g = new THREE.Group();
  M(new THREE.SphereGeometry(r, 28, 20), glossy('#dc2626', { roughness: .3, clearcoat: .8 }), g, [0, 0, 0], [1.05, .95, 1.05]);
  M(new THREE.CylinderGeometry(.004, .005, .04, 6), new THREE.MeshStandardMaterial({ color: '#5b3a1e' }), g, [0, r * .95, 0], null, [0, 0, .2]);
  M(new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: .5 }), g, [.02, r * 1.05, 0], [1.4, .35, .7], [0, 0, -.5]);
  return g;
}

/* portraits: render each character's face into a data-URL (used as chat avatars) */
export function renderPortraits(list, size = 256) {
  const out = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(size, size); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    for (const [key, cfg, bg] of list) {
      const sc = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(24, 1, .1, 20); cam.position.set(.35, 1.32, 1.95); cam.lookAt(0, 1.17, 0);
      sc.add(new THREE.HemisphereLight('#ffffff', '#b9a48f', 1.4));
      const k = new THREE.DirectionalLight('#fff2e0', 2.6); k.position.set(1.5, 2.5, 2.2); sc.add(k);
      const rim = new THREE.DirectionalLight(bg || '#9cc9ff', 2.2); rim.position.set(-2, 1.8, -1.5); sc.add(rim);
      const ch = createCharacter(cfg); sc.add(ch.root); ch.update(.016, 0); ch.state.yaw = .12; ch.update(.016, 0);
      { ch.root.updateMatrixWorld(true); const h = ch.head.getWorldPosition(new THREE.Vector3()), k = cfg.scale || 1;   // frame the face whatever the character's size
        cam.position.set(h.x + .35 * k, h.y + .15 * k, h.z + 1.95 * k); cam.lookAt(h.x, h.y - .01 * k, h.z); }
      r.setClearColor(0x000000, 0); r.render(sc, cam); out[key] = r.domElement.toDataURL('image/png');
    }
    r.dispose(); r.forceContextLoss?.();
  } catch (e) { console.warn('portraits', e); }
  return out;
}
