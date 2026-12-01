/* "Whose toys are these?" (Spotlight 4, workbook Module 4, ex. 3) — Billy's room and Tanya's room side by side,
   with look-alike toys in both (two balls, two trains, two rocking horses, two planes), so kids must really look. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, wallTex, GLOW, textTex, std, phy, emis, add, box, group, kid, sunLight, lamp, plant, windowFrame, backdrop } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const keepAll = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));

/* ---------- 3D speech bubbles + sparkles ---------- */
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
const BUB = new Map();
function bubbleSprite(text, bg = '#ffffff', ink = '#18203f') {
  const key = text + bg; if (BUB.has(key)) return BUB.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '800 58px "Baloo 2", Nunito, system-ui, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = 112; c.width = w; c.height = h + 36; x.font = F;
  x.fillStyle = 'rgba(15,23,42,.22)'; rr(x, 8, 10, w - 12, h - 8, 46); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 46); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0019; s.userData.sy = c.height * .0019; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .38), h.z + (o.dz ?? 0));
    if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { G() && G().killTweensOf(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 40) {
  const mk = a => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: a ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; sc.add(s); return s; });
  const P = { s: mk(true), d: mk(false) }, K = { s: 0, d: 0 };
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return; const kind = o.drop ? 'd' : 's';
    for (let i = 0; i < cnt; i++) { const s = P[kind][K[kind]++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = o.op ?? 1; s.position.copy(at); s.scale.setScalar(o.size || .1);
      g.killTweensOf(s.position); g.killTweensOf(s.material); g.killTweensOf(s.scale); const sp = o.spread ?? .35, d = o.dur || .9;
      g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(.02, o.up ?? .45), z: at.z + rnd(-sp, sp) * .6, duration: d, ease: 'power2.out' });
      if (o.grow) g.to(s.scale, { x: o.grow, y: o.grow, duration: d });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => [...P.s, ...P.d].forEach(s => { G() && G().killTweensOf(s.position); G() && G().killTweensOf(s.material); s.visible = false; }); return fn;
}

/* ---------- the toys ---------- */
function ballTex(kind) {
  return tex(512, 256, (x, w, h) => {
    if (kind === 'basket') { x.fillStyle = '#ea6a1f'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,40,0,.18)'; for (let i = 0; i < 900; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      x.strokeStyle = '#2a1608'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
      for (const u of [w * .25, w * .75]) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, h); x.stroke(); }
      for (const u of [0, w / 2]) { x.beginPath(); for (let v = 0; v <= h; v += 4) { const k = Math.sin(v / h * Math.PI); x.lineTo(u + w * .25 + Math.sin((v / h) * Math.PI * 2) * w * .09 * k, v); } x.stroke(); } }
    else { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#111827';
      const pent = (cx, cy, r, sx) => { x.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r); } x.closePath(); x.fill(); };
      for (let i = 0; i < 5; i++) { pent(i * w / 5 + 26, h * .3, 22, 1.3); pent(i * w / 5 + 77, h * .7, 22, 1.3); }
      x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
      x.strokeStyle = '#9ca3af'; x.lineWidth = 2; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(i * w / 10, 0); x.lineTo(i * w / 10 + 26, h); x.stroke(); } }
  });
}
function makeBall(kind) { const g = new THREE.Group(), r = kind === 'basket' ? .13 : .12;
  const spin = group(g, [0, r, 0]); add(spin, new THREE.SphereGeometry(r, 32, 22), phy('#ffffff', { map: ballTex(kind), roughness: kind === 'basket' ? .7 : .35, clearcoat: kind === 'basket' ? 0 : .6 }), [0, 0, 0]); g.userData.r = r; g.userData.spin = spin; return keepAll(g); }
function wheelSet(g, xs, z, r, col, hub) { const wm = std(col, { roughness: .5 }), hm = std(hub, { roughness: .4, metalness: .3 });
  xs.forEach(x => [-1, 1].forEach(s => { add(g, new THREE.CylinderGeometry(r, r, .03, 20), wm, [x, r, s * z], [Math.PI / 2, 0, 0]); add(g, new THREE.CylinderGeometry(r * .45, r * .45, .034, 12), hm, [x, r, s * z], [Math.PI / 2, 0, 0], null, false); })); }
function makeSteamTrain() { const g = new THREE.Group(), red = phy('#dc2626', { roughness: .3, clearcoat: .8 }), dark = std('#1f2937', { roughness: .5 }), gold = phy('#fbbf24', { metalness: .8, roughness: .3 });
  box(g, .56, .05, .2, dark, [0, .085, 0], [0, 0, 0], .01);
  add(g, new THREE.CylinderGeometry(.085, .085, .32, 24), red, [.1, .2, 0], [0, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(.088, .088, .02, 24), dark, [.265, .2, 0], [0, 0, Math.PI / 2]);
  for (const x of [0, .16]) add(g, new THREE.CylinderGeometry(.09, .09, .02, 24), gold, [x, .2, 0], [0, 0, Math.PI / 2]);
  add(g, new THREE.CylinderGeometry(.028, .022, .11, 14), dark, [.19, .33, 0]); add(g, new THREE.CylinderGeometry(.045, .028, .04, 14), dark, [.19, .395, 0]);
  add(g, new THREE.SphereGeometry(.035, 14, 10), gold, [.05, .29, 0]);
  box(g, .18, .21, .2, red, [-.15, .23, 0], [0, 0, 0], .015); box(g, .22, .025, .24, dark, [-.15, .35, 0], [0, 0, 0], .01);
  for (const s of [-1, 1]) add(g, new THREE.PlaneGeometry(.08, .07), std('#1e293b'), [-.15, .27, s * .101], [0, s > 0 ? 0 : Math.PI, 0], null, false);
  add(g, new THREE.ConeGeometry(.08, .08, 4), std('#9ca3af', { metalness: .5 }), [.31, .07, 0], [0, 0, -Math.PI / 2], [1, 1, 1.4]);
  add(g, new THREE.SphereGeometry(.022, 12, 8), emis('#fde68a', 1.2), [.275, .26, 0]);
  wheelSet(g, [-.17, .02, .18], .105, .055, '#111827', '#dc2626'); g.userData.chimney = V(.19, .42, 0); return keepAll(g); }
function makeDieselTrain() { const g = new THREE.Group(), blue = phy('#2563eb', { roughness: .3, clearcoat: .8 }), dark = std('#1f2937', { roughness: .5 });
  box(g, .5, .04, .18, dark, [0, .07, 0], [0, 0, 0], .01); box(g, .48, .15, .17, blue, [0, .165, 0], [0, 0, 0], .04);
  box(g, .44, .03, .15, std('#cbd5e1', { metalness: .3 }), [0, .255, 0], [0, 0, 0], .01);
  for (const s of [-1, 1]) box(g, .4, .035, .005, std('#e0f2fe', { emissive: '#7dd3fc', emissiveIntensity: .3 }), [0, .2, s * .088], [0, 0, 0], .002);
  for (const s of [-1, 1]) add(g, new THREE.PlaneGeometry(.1, .05), std('#0f172a', { roughness: .1 }), [s * .242, .2, 0], [0, s * Math.PI / 2, 0], null, false);
  box(g, .005, .025, .16, std('#facc15'), [.243, .125, 0], [0, 0, 0], .002); add(g, new THREE.SphereGeometry(.016, 10, 8), emis('#fef9c3', 1.4), [.244, .145, .05]); add(g, new THREE.SphereGeometry(.016, 10, 8), emis('#fef9c3', 1.4), [.244, .145, -.05]);
  wheelSet(g, [-.17, -.1, .1, .17], .095, .035, '#111827', '#64748b'); return keepAll(g); }
function makeHorse(o) { const g = new THREE.Group(), rock = group(g), body = std(o.body, { roughness: .45 }), mane = std(o.mane, { roughness: .8 }), wood = std(o.rocker, { roughness: .5 });
  for (const s of [-1, 1]) add(rock, new THREE.TorusGeometry(.62, .022, 8, 28, 1.3), wood, [0, .645, s * .12], [0, 0, -Math.PI / 2 - .65]);
  for (const [x, s] of [[.19, 1], [.19, -1], [-.19, 1], [-.19, -1]]) add(rock, new THREE.CylinderGeometry(.022, .026, .32, 10), body, [x, .2, s * .085], [s * .12, 0, x > 0 ? -.12 : .12]);
  add(rock, new THREE.CapsuleGeometry(.11, .3, 8, 16), body, [0, .42, 0], [0, 0, Math.PI / 2], [1, 1, .85]);
  add(rock, new THREE.CapsuleGeometry(.06, .17, 8, 12), body, [.2, .56, 0], [0, 0, -.55]);
  const head = group(rock, [.29, .66, 0], [0, 0, -1.15]); add(head, new THREE.CapsuleGeometry(.058, .14, 8, 12), body, [0, 0, 0], [0, 0, 0], [1, 1, .85]);
  add(head, new THREE.SphereGeometry(.05, 12, 10), std(o.nose || '#f1d4c4'), [0, .1, 0], [0, 0, 0], [1, .8, .8]);
  for (const s of [-1, 1]) { add(head, new THREE.ConeGeometry(.02, .06, 8), body, [-.05, -.08, s * .03], [0, 0, 1.6]); add(head, new THREE.SphereGeometry(.011, 8, 6), std('#111827'), [.0, -.02, s * .047]); }
  for (let i = 0; i < 6; i++) add(rock, new THREE.SphereGeometry(.035, 10, 8), mane, [.16 + i * .025, .54 + i * .03, 0], [0, 0, 0], [1.2, 1, .7]);
  add(rock, new THREE.CapsuleGeometry(.03, .16, 6, 10), mane, [-.27, .4, 0], [0, 0, 1.0]);
  box(rock, .17, .04, .24, std(o.saddle, { roughness: .6 }), [-.01, .52, 0], [0, 0, 0], .015); box(rock, .2, .1, .245, std(o.saddle2 || o.saddle, { roughness: .8 }), [-.01, .47, 0], [0, 0, 0], .02);
  for (const [x, y, s] of [[-.14, .42, 1], [.1, .38, 1], [-.05, .36, -1], [.13, .44, -1], [-.18, .37, -1]]) add(rock, new THREE.SphereGeometry(.04, 10, 8), std(o.spot), [x, y, s * .088], [0, 0, 0], [1, .8, .25]);
  add(head, new THREE.TorusGeometry(.06, .007, 6, 16), std(o.saddle), [0, .04, 0], [0, Math.PI / 2, 0]);
  g.userData.rock = rock; return keepAll(g); }
function makeJet() { const g = new THREE.Group(), grey = phy('#94a3b8', { roughness: .35, metalness: .3, clearcoat: .6 }), dark = std('#475569');
  add(g, new THREE.CapsuleGeometry(.06, .44, 8, 16), grey, [0, 0, 0], [0, 0, Math.PI / 2]); add(g, new THREE.ConeGeometry(.06, .12, 16), grey, [.32, 0, 0], [0, 0, -Math.PI / 2]);
  add(g, new THREE.SphereGeometry(.045, 14, 10), phy('#38bdf8', { roughness: .05, clearcoat: 1 }), [.15, .045, 0], [0, 0, 0], [1.6, .7, .8]);
  const wing = new THREE.Shape(L2([[0, 0], [-.18, .36], [-.26, .36], [-.2, 0]])); const wg = new THREE.ExtrudeGeometry(wing, { depth: .012, bevelEnabled: false });
  for (const s of [-1, 1]) add(g, wg, grey, [.06, -.01, 0], [s * Math.PI / 2, 0, 0], [1, s, 1]);
  const fin = new THREE.Shape(L2([[0, 0], [-.1, .16], [-.15, .16], [-.12, 0]])); add(g, new THREE.ExtrudeGeometry(fin, { depth: .01, bevelEnabled: false }), grey, [-.2, .03, -.005]);
  for (const s of [-1, 1]) add(g, new THREE.ExtrudeGeometry(new THREE.Shape(L2([[0, 0], [-.07, .12], [-.11, .12], [-.09, 0]])), { depth: .008, bevelEnabled: false }), grey, [-.2, 0, 0], [s * Math.PI / 2, 0, 0], [1, s, 1]);
  add(g, new THREE.CircleGeometry(.025, 16), std('#dc2626'), [.0, .0, .062], [0, 0, 0], null, false); add(g, new THREE.CircleGeometry(.025, 16), std('#dc2626'), [.0, .0, -.062], [0, Math.PI, 0], null, false);
  add(g, new THREE.CylinderGeometry(.03, .04, .06, 12), dark, [-.3, 0, 0], [0, 0, Math.PI / 2]);
  return keepAll(g); }
function makeBiplane() { const g = new THREE.Group(), red = phy('#ef4444', { roughness: .35, clearcoat: .7 }), dark = std('#7f1d1d'), wood = std('#a16207');
  add(g, new THREE.CylinderGeometry(.045, .065, .4, 12), red, [0, 0, 0], [0, 0, Math.PI / 2]);
  box(g, .14, .016, .66, red, [.04, .1, 0], [0, 0, 0], .008); box(g, .14, .016, .6, red, [.04, -.05, 0], [0, 0, 0], .008);
  for (const s of [-1, 1]) for (const x of [-.01, .09]) add(g, new THREE.CylinderGeometry(.006, .006, .15, 6), dark, [x, .025, s * .22]);
  box(g, .1, .012, .24, red, [-.19, .01, 0], [0, 0, 0], .006); box(g, .1, .1, .012, red, [-.19, .06, 0], [0, 0, 0], .006);
  add(g, new THREE.SphereGeometry(.035, 12, 10), std('#fbbf24', { metalness: .6, roughness: .3 }), [.215, 0, 0]);
  const prop = group(g, [.235, 0, 0]); box(prop, .012, .2, .03, wood, [0, 0, 0], [0, 0, 0], .005); box(prop, .012, .03, .2, wood, [0, 0, 0], [0, 0, 0], .005);
  add(g, new THREE.TorusGeometry(.032, .01, 6, 14), std('#111827'), [.07, -.1, .07], [0, 0, 0]); add(g, new THREE.TorusGeometry(.032, .01, 6, 14), std('#111827'), [.07, -.1, -.07], [0, 0, 0]);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.005, .005, .08, 6), dark, [.07, -.07, s * .06], [s * .35, 0, 0]);
  add(g, new THREE.SphereGeometry(.03, 12, 10), phy('#93c5fd', { roughness: .05 }), [.0, .045, 0], [0, 0, 0], [1.2, .8, .9]);
  g.userData.prop = prop; return keepAll(g); }

/* which toy is whose — the book's six + two more for the "your turn" dialogue */
export const TOYS = {
  basketball: { owner: 'billy', name: 'ball', make: () => makeBall('basket') },
  football:   { owner: 'tanya', name: 'ball', make: () => makeBall('foot') },
  redtrain:   { owner: 'billy', name: 'train', make: makeSteamTrain },
  bluetrain:  { owner: 'tanya', name: 'train', make: makeDieselTrain },
  whitehorse: { owner: 'billy', name: 'rocking horse', make: () => makeHorse({ body: '#f8fafc', spot: '#a16207', mane: '#e5e7eb', saddle: '#ea580c', saddle2: '#fb923c', rocker: '#92400e' }) },
  pinkhorse:  { owner: 'tanya', name: 'rocking horse', make: () => makeHorse({ body: '#fdf2f8', spot: '#f472b6', mane: '#a855f7', saddle: '#ec4899', saddle2: '#fbcfe8', rocker: '#b45309' }) },
  greyjet:    { owner: 'billy', name: 'plane', make: makeJet },
  redplane:   { owner: 'tanya', name: 'plane', make: makeBiplane }
};

/* toy pictures for the cards (rendered once from the same 3D models) */
export function renderToys(keys, size = 256) {
  const out = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(size, size); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    for (const k of keys) {
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#b9a48f', 1.5));
      const d = new THREE.DirectionalLight('#fff2e0', 2.6); d.position.set(1.5, 2.5, 2.2); sc.add(d); const rim = new THREE.DirectionalLight('#bfdbfe', 1.6); rim.position.set(-2, 1.5, -1.5); sc.add(rim);
      const t = TOYS[k].make(); sc.add(t); t.rotation.y = /jet|plane/.test(k) ? -.5 : -.6; t.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(t), c = bb.getCenter(V(0, 0, 0)), s = bb.getSize(V(0, 0, 0)), R = Math.max(s.x, s.y, s.z);
      const cam = new THREE.PerspectiveCamera(30, 1, .01, 20); cam.position.set(c.x + R * .55, c.y + R * .55, c.z + R * 1.75); cam.lookAt(c);
      r.setClearColor(0x000000, 0); r.render(sc, cam); out[k] = r.domElement.toDataURL('image/png');
    }
    r.dispose(); r.forceContextLoss?.();
  } catch (e) { console.warn('toy pictures', e); }
  return out;
}

/* ======================================================================================= */
export const TOY_SCENES = {
  rooms(world) {
    setSeed(4033); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0e7ff');
    sunLight(sc, '#fff4e2', 2.1, V(1.5, 9, 8), V(0, 0, -1.2), 7); sc.add(new THREE.HemisphereLight('#ffffff', '#b7a6c9', .85));
    if (!LOW) for (const x of [-2.25, 2.25]) { const p = new THREE.PointLight('#fff4e0', 1.2, 6, 1.6); p.position.set(x, 2.2, -.8); sc.add(p); }
    const HH = 2.5, ZB = -2.6, ZF = 1.2;
    const ROOM = { billy: { x0: -2.25, wall: '#dbeafe', motif: 'stars', floor: '#c7d2fe', trim: '#2563eb', ink: '#1e3a8a' }, tanya: { x0: 2.25, wall: '#fce7f3', motif: 'dots', floor: '#fbcfe8', trim: '#db2777', ink: '#9d174d' } };
    const POS = {}; const toys = {};
    for (const [who, R] of Object.entries(ROOM)) {
      const x0 = R.x0, wallM = std('#ffffff', { map: wallTex(R.wall, R.motif, [2, 1]), roughness: .92 });
      add(sc, new THREE.PlaneGeometry(4.2, ZF - ZB), std('#ffffff', { map: tex(256, 256, (x, w, h) => { x.fillStyle = R.floor; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 2600; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }, [3, 3]), roughness: .95 }), [x0, .005, (ZB + ZF) / 2], [-Math.PI / 2, 0, 0]);
      box(sc, 4.3, HH, .12, wallM, [x0, HH / 2, ZB - .06], [0, 0, 0], .01).castShadow = false;
      const outer = x0 < 0 ? x0 - 2.15 : x0 + 2.15; box(sc, .12, HH, ZF - ZB, wallM, [outer, HH / 2, (ZB + ZF) / 2], [0, 0, 0], .01);
      box(sc, 4.3, .1, .03, std(R.trim), [x0, .05, ZB + .015], [0, 0, 0], .01);
      box(sc, 4.3, .07, .08, std(R.trim), [x0, .035, ZF + .02], [0, 0, 0], .01);
      // name ribbon on the back wall, like in the book
      const rib = textTex([who === 'billy' ? 'Billy' : 'Tanya'], { w: 768, h: 220, bg: '#ffffff', ink: R.ink, font: 'italic 900 150px "Baloo 2", sans-serif', frame: '#cbd5e1' });
      add(sc, new THREE.PlaneGeometry(1.3, .37), std('#ffffff', { map: rib, roughness: .6 }), [x0 + .55, 2.0, ZB + .01], [0, 0, x0 < 0 ? .08 : -.08], null, false);
      // bed
      const bx = x0 - 1.4, bz = -1.65, frame = std('#ffffff', { map: woodTex(who === 'billy' ? '#8b5a2b' : '#f5b301', [1, 1]), roughness: .55 });
      box(sc, 1.0, .3, 1.9, frame, [bx, .17, bz], [0, 0, 0], .03); box(sc, .95, .16, 1.82, std('#ffffff'), [bx, .4, bz], [0, 0, 0], .06);
      box(sc, .98, .08, 1.3, std(who === 'billy' ? '#a3e635' : '#f9a8d4', { roughness: .9 }), [bx, .5, bz + .25], [0, 0, 0], .04);
      box(sc, .58, .12, .3, std('#ffffff', { roughness: .9 }), [bx, .54, bz - .7], [0, 0, 0], .06);
      if (who === 'billy') { box(sc, 1.04, .75, .08, frame, [bx, .4, bz - .95], [0, 0, 0], .03); box(sc, 1.04, .45, .08, frame, [bx, .25, bz + .95], [0, 0, 0], .03); }
      else { for (const [z, h] of [[bz - .95, .85], [bz + .95, .55]]) { add(sc, new THREE.CylinderGeometry(.5, .5, .08, 32, 1, false, 0, Math.PI), frame, [bx, h - .5, z], [Math.PI / 2, 0, Math.PI / 2], [1, 1, 1]); box(sc, 1.0, h - .5, .08, frame, [bx, (h - .5) / 2, z], [0, 0, 0], .02); } }
      // nightstand + lamp
      const nx = x0 - .55, nz = -2.3, nm = std(who === 'billy' ? '#d6a35c' : '#fb923c', { roughness: .5 });
      box(sc, .48, .52, .4, nm, [nx, .26, nz], [0, 0, 0], .03); for (const y of [.18, .38]) { box(sc, .4, .005, .005, std('#7c4a22'), [nx, y + .07, nz + .2], [0, 0, 0], .001); add(sc, new THREE.SphereGeometry(.018, 10, 8), std('#7c4a22'), [nx, y, nz + .205]); }
      lamp(sc, [nx, .52, nz], who === 'billy' ? '#60a5fa' : '#f87171', 1.3).scale.setScalar(1.25);
      // chair / armchair
      if (who === 'billy') { const ch = group(sc, [x0 + 1.25, 0, -2.0], [0, -.5, 0]), cw = std('#ffffff', { map: woodTex('#7c4a22', [1, 1]), roughness: .5 });
        box(ch, .45, .05, .42, cw, [0, .45, 0], [0, 0, 0], .015); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ch, .045, .45, .045, cw, [sx * .19, .225, sz * .17]);
        for (const sx of [-1, 1]) box(ch, .045, .5, .045, cw, [sx * .19, .72, -.19]); box(ch, .42, .2, .04, cw, [0, .82, -.19], [0, 0, 0], .015); box(ch, .42, .05, .04, cw, [0, .6, -.19], [0, 0, 0], .01); }
      else { const ac = group(sc, [x0 + 1.3, 0, -2.0], [0, -.5, 0]), am = phy('#ef4444', { roughness: .7, sheen: .8, sheenColor: new THREE.Color('#fecaca') });
        box(ac, .7, .38, .6, am, [0, .19, 0], [0, 0, 0], .1); box(ac, .7, .62, .18, am, [0, .62, -.24], [0, 0, 0], .1); for (const s of [-1, 1]) box(ac, .14, .52, .6, am, [s * .35, .3, 0], [0, 0, 0], .07); }
      plant(sc, [outer + (x0 < 0 ? .35 : -.35), 0, -2.25], .9);
      add(sc, new THREE.CircleGeometry(.9, 40), std(who === 'billy' ? '#93c5fd' : '#f9a8d4', { roughness: 1 }), [x0 + .35, .012, -.55], [-Math.PI / 2, 0, 0], [1.35, .85, 1], false);
      H.bookshelf(sc, [x0 - .55, 1.55, ZB + .14], .7); box(sc, .74, .04, .26, std('#8b5e3c'), [x0 - .55, 1.53, ZB + .13], [0, 0, 0], .01);
      const pic = textTex([who === 'billy' ? '🚀' : '🌈'], { w: 320, h: 240, bg: who === 'billy' ? '#1e3a8a' : '#fdf2f8', ink: '#ffffff', font: '150px sans-serif', frame: who === 'billy' ? '#f59e0b' : '#a855f7' });
      add(sc, new THREE.PlaneGeometry(.62, .46), std('#ffffff', { map: pic, roughness: .6 }), [x0 + 1.25, 1.45, ZB + .01], [0, 0, 0], null, false);
    }
    // the wall between the rooms
    box(sc, .2, HH, ZF - ZB + .12, std('#f8fafc', { roughness: .9 }), [0, HH / 2, (ZB + ZF) / 2], [0, 0, 0], .02);
    box(sc, .26, .12, .06, std('#94a3b8'), [0, HH, ZF + .02], [0, 0, 0], .01);
    mergeStatic(sc);

    /* ---- toys (the places follow the book's pictures) ---- */
    const PLACE = {
      basketball: [-2.35, 0, -1.65, 0], redtrain: [-2.75, 0, -.25, .25], whitehorse: [-1.15, 0, -.45, -.5], greyjet: [-3.0, 1.78, -1.0, .35],
      football: [2.0, 0, -1.6, 0], bluetrain: [1.85, 0, -.2, .15], pinkhorse: [3.35, 0, -.5, -.55], redplane: [1.4, 1.78, -1.05, .4]
    };
    const strings = {};
    for (const [k, [x, y, z, ry]] of Object.entries(PLACE)) { const t = TOYS[k].make(); t.position.set(x, y, z); t.rotation.y = ry; sc.add(t); toys[k] = t; POS[k] = V(x, y, z);
      if (y > 1) { const s = add(sc, new THREE.CylinderGeometry(.004, .004, HH - y - .02, 4), std('#334155'), [x, (HH + y) / 2 + .03, z], [0, 0, 0], null, false); s.userData.keep = true; strings[k] = s; } }
    const HOME = { billy: [-3.85, .5, .45], tanya: [3.85, .5, -.45] };
    const SPOT = { basketball: [-1.75, -1.95], redtrain: [-2.2, -1.05], whitehorse: [-.55, -.85], greyjet: [-2.2, -1.3], football: [2.45, -2.0], bluetrain: [2.2, -.85], pinkhorse: [3.0, -1.25], redplane: [2.5, -1.3] };
    const billy = kid(sc, 'billy', [HOME.billy[0], 0, HOME.billy[1]], HOME.billy[2]), tanya = kid(sc, 'tanya', [HOME.tanya[0], 0, HOME.tanya[1]], HOME.tanya[2]);
    const K = { billy, tanya }, say = bubbles(sc), burst = bursts(sc);
    let cam = 'overview', swingT = 0;
    const kill = o => G() && G().killTweensOf(o);
    function reset() { clearLater(); say.clear(); burst.clear();
      for (const [k, t] of Object.entries(toys)) { const [x, y, z, ry] = PLACE[k]; kill(t.position); kill(t.rotation); t.position.set(x, y, z); t.rotation.set(0, ry, 0); if (t.userData.spin) { kill(t.userData.spin.rotation); t.userData.spin.rotation.set(0, 0, 0); }
        if (t.userData.rock) { kill(t.userData.rock.rotation); t.userData.rock.rotation.set(0, 0, 0); } if (t.userData.prop) kill(t.userData.prop.rotation); if (strings[k]) strings[k].visible = true; }
      for (const c of [billy, tanya]) { kill(c.root.position); kill(c.root.rotation); ['thighR', 'kneeR'].forEach(b => kill(c.bones[b].rotation)); c.setPose('rest'); c.expr('happy'); c.lookAt(null); }
      for (const [k, c] of Object.entries({ billy, tanya })) { c.root.position.set(HOME[k][0], 0, HOME[k][1]); c.root.rotation.y = HOME[k][2]; } }
    // the owner steps up to the toy before the camera arrives, so both are in the close-up
    function prep(k) { const o = owner(k), [x, z] = SPOT[k], t = POS[k]; o.root.position.set(x, 0, z); const ry = Math.atan2(t.x - x, t.z - z); o.root.rotation.y = k === 'football' ? ry : ry * .45; o.lookAt(toys[k]); }
    const head = c => c.head.getWorldPosition(V(0, 0, 0));
    const owner = k => K[TOYS[k].owner];
    function yes(k) { const o = owner(k); o.lookAt(toys[k]); later(() => { o.act('cheer', { jumps: 1 }); say(o, 'Yes, it’s mine!', 2.6); sfx('yay'); }, 500); }
    function flyLoop(k, r, h, d, sound) { const t = toys[k], g = G(); if (!g) return; const [x, y, z] = PLACE[k], p = { a: 0 }; if (strings[k]) strings[k].visible = false; sfx(sound);
      if (t.userData.prop) g.to(t.userData.prop.rotation, { x: Math.PI * 40, duration: d, ease: 'none' });
      g.to(p, { a: Math.PI * 2, duration: d, ease: 'sine.inOut', onUpdate: () => { const a = p.a; t.position.set(x + Math.sin(a) * r, y + Math.sin(a * 2) * h * .3 - (1 - Math.cos(a)) * h * .25, z + (1 - Math.cos(a)) * r * .45); t.rotation.set(Math.sin(a) * .5, PLACE[k][3] - a, Math.cos(a) * .25 - .25); },
        onComplete: () => { t.position.set(x, y, z); t.rotation.set(0, PLACE[k][3], 0); if (strings[k]) strings[k].visible = true; } }); }
    const REACT = {
      basketball() { const t = toys.basketball, g = G(), [x, , z] = PLACE.basketball; if (!g) return;
        const tl = g.timeline(); for (let i = 0; i < 3; i++) tl.to(t.position, { y: .55 - i * .15, duration: .28, ease: 'power2.out' }).to(t.position, { y: 0, duration: .28, ease: 'power2.in', onComplete: () => sfx('bounce') });
        tl.to(t.position, { x: x + .5, z: z + .7, duration: .6 }).to(t.userData.spin.rotation, { z: -6, x: 4, duration: .6 }, '<'); yes('basketball'); },
      football() { const t = toys.football, g = G(), [x, , z] = PLACE.football; if (!g) return; const c = tanya; prep('football');
        later(() => { g.to(c.bones.thighR.rotation, { x: -.9, duration: .15, yoyo: true, repeat: 1 }); sfx('kick'); }, 300);
        later(() => { const p = { k: 0 }; g.to(p, { k: 1, duration: .9, ease: 'power1.out', onUpdate: () => { t.position.set(x - p.k * .45, Math.sin(p.k * Math.PI) * .7, z + p.k * .75); t.userData.spin.rotation.x = p.k * 12; },
          onComplete: () => { g.to(t.position, { x, z, y: 0, duration: .7, ease: 'bounce.out' }); sfx('bounce'); } }); }, 450);
        later(() => yes('football'), 2300); },
      redtrain() { const t = toys.redtrain, g = G(), [x, , z, ry] = PLACE.redtrain; if (!g) return; sfx('whistle'); const p = { a: 0 };
        g.to(p, { a: Math.PI * 2, duration: 3.2, ease: 'sine.inOut', onUpdate: () => { const a = p.a; t.position.set(x + .55 - Math.cos(a) * .55, 0, z - Math.sin(a) * .4); t.rotation.y = ry + a; if (Math.random() < .25) burst(t.localToWorld(t.userData.chimney.clone()), '#cbd5e1', 1, { size: .09, up: .35, spread: .05, dur: 1.1, grow: .25, op: .8 }); },
          onComplete: () => { t.position.set(x, 0, z); t.rotation.y = ry; } }); later(() => yes('redtrain'), 1200); },
      bluetrain() { const t = toys.bluetrain, g = G(), [x, , z] = PLACE.bluetrain; if (!g) return; sfx('hum'); g.to(t.position, { x: x + .7, duration: 1.1, yoyo: true, repeat: 1, ease: 'sine.inOut' }); later(() => yes('bluetrain'), 900); },
      whitehorse() { const r = toys.whitehorse.userData.rock, g = G(); if (!g) return; sfx('creak'); g.fromTo(r.rotation, { z: -.22 }, { z: .22, duration: .45, yoyo: true, repeat: 5, ease: 'sine.inOut', onComplete: () => r.rotation.z = 0 });
        burst(POS.whitehorse.clone().add(V(0, .8, 0)), '#fde68a', 14, { spread: .4 }); later(() => yes('whitehorse'), 700); },
      pinkhorse() { const r = toys.pinkhorse.userData.rock, g = G(); if (!g) return; sfx('creak'); g.fromTo(r.rotation, { z: -.22 }, { z: .22, duration: .45, yoyo: true, repeat: 5, ease: 'sine.inOut', onComplete: () => r.rotation.z = 0 });
        burst(POS.pinkhorse.clone().add(V(0, .8, 0)), '#f9a8d4', 16, { spread: .4 }); later(() => yes('pinkhorse'), 700); },
      redplane() { flyLoop('redplane', .9, .5, 3.4, 'buzz'); later(() => yes('redplane'), 1200); },
      greyjet() { flyLoop('greyjet', 1.0, .5, 2.4, 'jet'); later(() => yes('greyjet'), 1000); },
      prep(k) { prep(k); },
      look(k) { const t = toys[k], g = G(); burst(POS[k].clone().add(V(0, POS[k].y > 1 ? 0 : .4, 0)), '#fde047', 14, { spread: .35 }); if (!g) return;
        if (POS[k].y > 1) g.to(t.rotation, { z: .25, duration: .2, yoyo: true, repeat: 3 }); else g.to(t.position, { y: .25, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }); sfx('pop'); },
      final() { REACT.redtrain(); later(() => REACT.pinkhorse(), 300); later(() => REACT.whitehorse(), 500); later(() => { billy.act('wave'); tanya.act('wave', { side: 'L' }); }, 800); }
    };
    // close-up cameras for every toy (the top bar covers the upper part of the screen, so the toy sits in the lower half)
    const cams = { cover: { pos: V(0, 3.4, 8.4), tgt: V(0, 1.05, -1.0), fov: 46, shift: 0 }, overview: { pos: V(0, 3.9, 7.4), tgt: V(0, 1.05, -1.0), fov: 46, shift: 0 },
      billy: { pos: V(-2.25, 2.6, 4.6), tgt: V(-2.25, 1.0, -1.3), fov: 46, shift: 0 }, tanya: { pos: V(2.25, 2.6, 4.6), tgt: V(2.25, 1.0, -1.3), fov: 46, shift: 0 },
      final: { pos: V(0, 3.6, 8.0), tgt: V(0, 1.1, -1.0), fov: 46, shift: 0 } };
    for (const [k, p] of Object.entries(POS)) { const hi = p.y > 1, s = SPOT[k], mid = V((p.x + s[0]) / 2, 0, (p.z + s[1]) / 2); const tg = V(mid.x, hi ? 1.45 : .98, mid.z); cams['c_' + k] = { pos: tg.clone().add(hi ? V(.3, .45, 3.8) : V(.3, .85, 3.7)), tgt: tg, fov: 44, shift: 0 }; }
    return { scene: sc, exposure: .82, bloom: { strength: .3, radius: .5, threshold: 1.6 }, grade: { vig: .25, tint: '#fffaf5', sat: 1.12 }, cams,
      mode(m) { cam = m; reset(); if (m === 'final') later(() => REACT.final(), 1200); if (m === 'cover') later(() => { billy.act('wave'); tanya.act('wave', { side: 'L' }); }, 900); },
      update(dt, t) { billy.update(dt, t); tanya.update(dt, t); swingT += dt; for (const k of ['greyjet', 'redplane']) if (strings[k] && strings[k].visible && !G()?.isTweening(toys[k].position)) toys[k].rotation.z = Math.sin(swingT * 1.3 + (k === 'greyjet' ? 0 : 2)) * .06; },
      react(id, arg) { if (REACT[id]) REACT[id](arg); },
      no(kidKey) { const c = K[kidKey]; if (!c) return; c.act('shake'); c.expr('surprised'); say(c, 'No, it isn’t mine!', 2.2, { bg: '#fee2e2', ink: '#b91c1c' }); later(() => c.expr('happy'), 2000); },
      wrong() { billy.act('think'); }
    };
  }
};

export { makeHorse, makeBall };
