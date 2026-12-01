/* "This is a(n) / That is a(n)" (Spotlight 4, workbook Module 4, ex. 2) — a night-time Toy Museum:
   a long marble hall with spotlights; a near pedestal right next to the guide (THIS) and a far one at the end of the hall (THAT). */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createCharacter } from './rig.js';
import { makeHorse, makeBall } from './toys-scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, tileTex, GLOW, textTex, std, phy, emis, add, box, group, kid, shaft, aim, dust } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const keepAll = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));

/* ---------- bubbles + sparkles ---------- */
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
const BUB = new Map();
function bubbleSprite(text, bg = '#ffffff', ink = '#18203f') {
  const key = text + bg; if (BUB.has(key)) return BUB.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '800 58px "Baloo 2", Nunito, system-ui, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = 112; c.width = w; c.height = h + 36; x.font = F;
  x.fillStyle = 'rgba(15,23,42,.25)'; rr(x, 8, 10, w - 12, h - 8, 46); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 46); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .002; s.userData.sy = c.height * .002; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.6, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .4), h.z + (o.dz ?? 0));
    if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { G() && G().killTweensOf(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 48) {
  const mk = a => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: a ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; sc.add(s); return s; });
  const P = { s: mk(true), d: mk(false) }, K = { s: 0, d: 0 };
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return; const kind = o.drop ? 'd' : 's';
    for (let i = 0; i < cnt; i++) { const s = P[kind][K[kind]++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .12);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .4, d = o.dur || 1;
      g.to(s.position, { x: at.x + (o.dir ? o.dir.x * rnd(.5, 1) : 0) + rnd(-sp, sp), y: at.y + (o.dir ? o.dir.y * rnd(.5, 1) : 0) + rnd(o.fall ? -.6 : .02, o.up ?? .5), z: at.z + (o.dir ? o.dir.z * rnd(.5, 1) : 0) + rnd(-sp, sp) * .6, duration: d, ease: o.fall ? 'power1.in' : 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => [...P.s, ...P.d].forEach(s => { G() && G().killTweensOf(s.position); G() && G().killTweensOf(s.material); s.visible = false; }); return fn;
}
function noteSprite() { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.font = '76px serif'; x.fillStyle = '#fde047'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪', 48, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ---------- exhibits ---------- */
function makeDoll() { const d = createCharacter({ name: 'doll', girl: true, skin: '#fde2d0', hair: '#facc15', hairStyle: 'curlylong', eyes: '#2f6db5', top: '#d946ef', outfit: 'dress', shoes: '#db2777', tie: '#ffffff', scale: .62 }); return d; }
function makeMonoplane() { const g = new THREE.Group(), red = phy('#dc2626', { roughness: .3, clearcoat: .8 }), white = phy('#f8fafc', { roughness: .3 }), yel = phy('#facc15', { roughness: .3, metalness: .2 });
  add(g, new THREE.CapsuleGeometry(.13, .55, 10, 20), red, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, .9]);
  add(g, new THREE.CapsuleGeometry(.1, .5, 8, 16), white, [.02, -.06, 0], [0, 0, Math.PI / 2], [1, 1, .95]);
  add(g, new THREE.SphereGeometry(.09, 16, 12), phy('#7dd3fc', { roughness: .05, clearcoat: 1 }), [.08, .11, 0], [0, 0, 0], [1.6, .7, .8]);
  const wing = new THREE.Shape(L2([[-.12, 0], [.12, 0], [.08, .62], [-.1, .62]]));
  for (const s of [-1, 1]) add(g, new THREE.ExtrudeGeometry(wing, { depth: .03, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 }), red, [.05, -.05, 0], [s * Math.PI / 2, 0, 0], [1, s, 1]);
  const fin = new THREE.Shape(L2([[0, 0], [-.18, .28], [-.28, .28], [-.24, 0]])); add(g, new THREE.ExtrudeGeometry(fin, { depth: .025, bevelEnabled: false }), red, [-.32, .06, -.012]);
  for (const s of [-1, 1]) add(g, new THREE.ExtrudeGeometry(new THREE.Shape(L2([[0, 0], [-.1, .2], [-.18, .2], [-.16, 0]])), { depth: .02, bevelEnabled: false }), white, [-.34, .02, 0], [s * Math.PI / 2, 0, 0], [1, s, 1]);
  add(g, new THREE.ConeGeometry(.07, .12, 16), yel, [.47, 0, 0], [0, 0, -Math.PI / 2]);
  const prop = group(g, [.5, 0, 0]); for (const r of [0, Math.PI]) { const b = group(prop, [0, 0, 0], [r, 0, 0]); add(b, new THREE.SphereGeometry(.045, 10, 8), yel, [0, .17, 0], [0, 0, 0], [.35, 2.2, .7]); }
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.008, .008, .14, 6), std('#1f2937'), [.12, -.18, s * .1], [s * .3, 0, 0]); add(g, new THREE.CylinderGeometry(.05, .05, .03, 16), std('#111827'), [.12, -.26, s * .13], [Math.PI / 2, 0, 0]); }
  add(g, new THREE.CylinderGeometry(.03, .03, .025, 12), std('#111827'), [-.36, -.13, 0], [Math.PI / 2, 0, 0]);
  g.userData.prop = prop; return keepAll(g); }
function makeMusicBox() { const g = new THREE.Group();
  const dots = tex(256, 256, x => { x.fillStyle = '#db2777'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) { x.beginPath(); x.arc(i * 38 + 18, j * 38 + 18, 9, 0, 7); x.fill(); } });
  const pink = std('#ffffff', { map: dots, roughness: .45 }), yel = std('#fde047', { roughness: .5 });
  box(g, .5, .3, .36, pink, [0, .15, 0], [0, 0, 0], .025); box(g, .46, .02, .32, yel, [0, .29, 0], [0, 0, 0], .005);
  const lid = group(g, [0, .3, -.18]); box(lid, .5, .04, .36, pink, [0, .02, .18], [0, 0, 0], .02); box(lid, .46, .005, .32, yel, [0, -.002, .18], [0, 0, 0], .002);
  const crank = group(g, [.26, .15, 0]); add(crank, new THREE.CylinderGeometry(.012, .012, .08, 8), std('#e5e7eb', { metalness: .8, roughness: .3 }), [.04, 0, 0], [0, 0, Math.PI / 2]); box(crank, .015, .09, .015, std('#e5e7eb', { metalness: .8 }), [.08, .035, 0], [0, 0, 0], .005); add(crank, new THREE.SphereGeometry(.022, 10, 8), std('#ec4899'), [.08, .085, 0]);
  const stand = group(g, [0, .29, 0]); add(stand, new THREE.CylinderGeometry(.008, .008, .1, 8), std('#fde68a', { metalness: .8 }), [0, .05, 0]);
  const bal = createCharacter({ name: 'ballerina', girl: true, skin: '#fcd9c2', hair: '#facc15', hairStyle: 'buns', eyes: '#3b2416', top: '#fbcfe8', outfit: 'dress', shoes: '#f472b6', scale: .26 });
  bal.root.position.y = .08; stand.add(bal.root); add(bal.root, new THREE.ConeGeometry(.12, .07, 20, 1, true), std('#ffffff', { side: THREE.DoubleSide, roughness: .9, transparent: true, opacity: .92 }), [0, .145, 0], [Math.PI, 0, 0]).userData.keep = true;
  bal.setPose({ armL: [0, 0, 2.6], armR: [0, 0, -2.6], elbowL: [-.3, 0, 0], elbowR: [-.3, 0, 0] });
  g.userData = { lid, stand, bal, crank }; keepAll(g); return g; }
function makeElephant() { const g = new THREE.Group(), grey = std('#a1a1aa', { roughness: .65 }), dark = std('#71717a', { roughness: .7 }), white = std('#fafaf9', { roughness: .4 });
  add(g, new THREE.SphereGeometry(.3, 28, 20), grey, [0, .46, 0], [0, 0, 0], [1.35, 1, 1]);
  for (const [x, z] of [[.24, .13], [.24, -.13], [-.24, .13], [-.24, -.13]]) { add(g, new THREE.CylinderGeometry(.085, .095, .3, 16), grey, [x, .16, z]); add(g, new THREE.CylinderGeometry(.097, .097, .03, 16), white, [x, .015, z]); }
  const head = group(g, [.38, .62, 0]); add(head, new THREE.SphereGeometry(.2, 24, 18), grey, [0, 0, 0]);
  const ears = [-1, 1].map(s => { const e = group(head, [-.05, .02, s * .15]); add(e, new THREE.SphereGeometry(.2, 18, 14), dark, [-.02, 0, s * .03], [0, 0, 0], [.8, 1.05, .18]); return e; });
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.026, 10, 8), std('#111827'), [.15, .07, s * .1]); add(head, new THREE.SphereGeometry(.008, 6, 4), std('#ffffff'), [.17, .08, s * .1]); add(head, new THREE.ConeGeometry(.025, .14, 10), white, [.16, -.12, s * .08], [0, 0, -2.0]); }
  const trunk = []; let parent = head; let at = [.17, -.06, 0];
  for (let i = 0; i < 6; i++) { const r = .07 - i * .008, seg = group(parent, at, [0, 0, -.3]); add(seg, new THREE.CylinderGeometry(r * .9, r, .1, 14), grey, [0, -.05, 0]); trunk.push(seg); parent = seg; at = [0, -.1, 0]; }
  add(g, new THREE.CylinderGeometry(.012, .02, .2, 8), grey, [-.42, .45, 0], [0, 0, .9]);
  g.userData = { trunk, ears, head }; return keepAll(g); }
function makeTeddy() { const g = new THREE.Group(), fur = std('#b45309', { roughness: .9 }), light = std('#fcd9a8', { roughness: .9 });
  add(g, new THREE.SphereGeometry(.2, 20, 16), fur, [0, .25, 0], [0, 0, 0], [1, 1.1, .9]); add(g, new THREE.SphereGeometry(.12, 16, 12), light, [0, .23, .12], [0, 0, 0], [1, 1.2, .5]);
  add(g, new THREE.SphereGeometry(.15, 20, 16), fur, [0, .55, 0]); add(g, new THREE.SphereGeometry(.07, 14, 10), light, [0, .52, .12], [0, 0, 0], [1, .8, .8]);
  add(g, new THREE.SphereGeometry(.025, 10, 8), std('#111827'), [0, .55, .19]); for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(.018, 8, 6), std('#111827'), [s * .055, .6, .13]); add(g, new THREE.SphereGeometry(.055, 12, 10), fur, [s * .11, .68, 0]); add(g, new THREE.SphereGeometry(.07, 12, 10), fur, [s * .2, .32, .05], [0, 0, 0], [.8, 1.3, .8]); add(g, new THREE.SphereGeometry(.08, 12, 10), fur, [s * .1, .08, .08], [0, 0, 0], [1, .8, 1.3]); }
  add(g, new THREE.TorusGeometry(.08, .02, 8, 20), std('#dc2626'), [0, .42, .05], [Math.PI / 2 - .3, 0, 0]); return keepAll(g); }
function makeOrange() { const g = new THREE.Group(); const t = tex(256, 128, x => { x.fillStyle = '#f97316'; x.fillRect(0, 0, 256, 128); x.fillStyle = 'rgba(194,65,12,.35)'; for (let i = 0; i < 1500; i++) { x.beginPath(); x.arc(Math.random() * 256, Math.random() * 128, 1.2, 0, 7); x.fill(); } });
  add(g, new THREE.SphereGeometry(.3, 32, 24), std('#ffffff', { map: t, roughness: .55 }), [0, .3, 0]); add(g, new THREE.CylinderGeometry(.015, .02, .07, 8), std('#65a30d'), [0, .62, 0]);
  add(g, new THREE.SphereGeometry(.09, 12, 8), std('#16a34a'), [.07, .63, 0], [0, 0, .5], [1.4, .2, .7]); return keepAll(g); }

/* ======================================================================================= */
export const TT_SCENES = {
  museum(world) {
    setSeed(4032); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .35; sc.background = new THREE.Color('#0b1020'); sc.fog = new THREE.Fog('#0b1020', 14, 34);
    const HW = 3.6, Z1 = 5, Z0 = -14, HT = 4.6;
    // marble floor with a red carpet runner
    add(sc, new THREE.PlaneGeometry(HW * 2, Z1 - Z0), phy('#ffffff', { map: tileTex('#f5f5f4', '#d6d3d1', 8, [4, 10]), roughness: .18, clearcoat: .6 }), [0, 0, (Z1 + Z0) / 2], [-Math.PI / 2, 0, 0]);
    add(sc, new THREE.PlaneGeometry(1.5, Z1 - Z0 - 2), std('#991b1b', { roughness: .95 }), [-.9, .006, (Z1 + Z0) / 2 - 1], [-Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) add(sc, new THREE.PlaneGeometry(.06, Z1 - Z0 - 2), emis('#fbbf24', .4), [-.9 + s * .78, .008, (Z1 + Z0) / 2 - 1], [-Math.PI / 2, 0, 0], null, false);
    // walls, wainscot, gold rail, ceiling
    const wall = std('#1e3a5f', { roughness: .85 }), wains = std('#0f2540', { roughness: .6 }), gold = phy('#d4a017', { metalness: 1, roughness: .3 });
    for (const s of [-1, 1]) { add(sc, new THREE.BoxGeometry(.2, HT, Z1 - Z0), wall, [s * HW, HT / 2, (Z1 + Z0) / 2]); add(sc, new THREE.BoxGeometry(.06, 1.0, Z1 - Z0), wains, [s * (HW - .12), .5, (Z1 + Z0) / 2]);
      add(sc, new THREE.BoxGeometry(.05, .05, Z1 - Z0), gold, [s * (HW - .15), 1.02, (Z1 + Z0) / 2]); }
    add(sc, new THREE.PlaneGeometry(HW * 2, Z1 - Z0), std('#0a1628', { roughness: .9 }), [0, HT, (Z1 + Z0) / 2], [Math.PI / 2, 0, 0], null, false);
    // columns and paintings along the walls
    const marble = phy('#f1f5f9', { roughness: .25, clearcoat: .4 });
    const ART = ['🧸', '🚂', '🎈', '🪁', '🦒', '🚀', '🎠', '🪀'];
    for (let i = 0; i < 6; i++) { const z = 3 - i * 3.2;
      for (const s of [-1, 1]) { add(sc, new THREE.CylinderGeometry(.18, .2, HT, 20), marble, [s * (HW - .28), HT / 2, z]); add(sc, new THREE.BoxGeometry(.5, .2, .5), marble, [s * (HW - .28), HT - .1, z]); add(sc, new THREE.BoxGeometry(.5, .18, .5), marble, [s * (HW - .28), .09, z]);
        if (i < 5) { const zp = z - 1.6, k = (i * 2 + (s > 0 ? 1 : 0)) % ART.length; const fr = group(sc, [s * (HW - .11), 2.3, zp], [0, -s * Math.PI / 2, 0]);
          box(fr, 1.3, 1.0, .06, gold, [0, 0, 0], [0, 0, 0], .02); add(fr, new THREE.PlaneGeometry(1.12, .82), std('#ffffff', { map: textTex([ART[k]], { w: 320, h: 240, bg: ['#7c2d12', '#14532d', '#312e81', '#831843'][k % 4], ink: '#ffffff', font: '150px sans-serif', frame: null }), roughness: .7 }), [0, 0, .035], [0, 0, 0], null, false);
          add(sc, new THREE.ConeGeometry(.06, .12, 12, 1, true), gold, [s * (HW - .3), 2.95, zp], [0, 0, s * .9]); } } }
    // end wall: arch, curtains and the sign
    add(sc, new THREE.BoxGeometry(HW * 2, HT, .2), wall, [0, HT / 2, Z0]);
    const curtain = std('#7f1d1d', { roughness: .8 }); for (const s of [-1, 1]) { const geo = new THREE.PlaneGeometry(1.3, 3.4, 30, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * .05); geo.computeVertexNormals(); add(sc, geo, curtain, [s * 2.0, 1.7, Z0 + .15]); }
    add(sc, new THREE.PlaneGeometry(3.2, .7), std('#ffffff', { map: textTex(['TOY MUSEUM'], { w: 1024, h: 220, bg: '#0f2540', ink: '#fbbf24', font: 'bold 150px serif', frame: '#d4a017' }), roughness: .5 }), [0, 3.75, Z0 + .12], [0, 0, 0], null, false);
    // stanchions + velvet ropes along the carpet
    for (const s of [-1, 1]) { const x = -.9 + s * 1.05; let prev = null;
      for (let z = 3.2; z > -9.5; z -= 2.1) { add(sc, new THREE.CylinderGeometry(.03, .03, .9, 10), gold, [x, .45, z]); add(sc, new THREE.CylinderGeometry(.12, .14, .04, 16), gold, [x, .02, z]); add(sc, new THREE.SphereGeometry(.05, 12, 10), gold, [x, .92, z]);
        if (prev !== null) { const curve = new THREE.QuadraticBezierCurve3(V(x, .86, prev), V(x, .6, (prev + z) / 2), V(x, .86, z)); add(sc, new THREE.TubeGeometry(curve, 16, .025, 8), std('#b91c1c', { roughness: .9 })); } prev = z; } }
    // the two pedestals
    const ped = (x, z) => { const g = group(sc, [x, 0, z]); add(g, new THREE.CylinderGeometry(.42, .48, .14, 32), marble, [0, .07, 0]); add(g, new THREE.CylinderGeometry(.34, .34, .76, 32), marble, [0, .52, 0]); add(g, new THREE.CylinderGeometry(.44, .4, .08, 32), marble, [0, .94, 0]);
      add(g, new THREE.TorusGeometry(.345, .012, 8, 40), gold, [0, .2, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(.345, .012, 8, 40), gold, [0, .86, 0], [Math.PI / 2, 0, 0]); return g; };
    const NEAR = V(1.35, .98, .55), FAR = V(-.9, .98, -7.2); ped(NEAR.x, NEAR.z); ped(FAR.x, FAR.z);
    for (const [p, w, op] of [[NEAR, .5, .05], [FAR, 1.2, .13]]) { const b = shaft('#ffe9b8', .1, w, HT - .2, op, 28); aim(b, V(p.x, HT - .1, p.z), V(p.x, .1, p.z)); sc.add(b); add(sc, new THREE.CylinderGeometry(.14, .1, .16, 16), std('#111827', { metalness: .6 }), [p.x, HT - .08, p.z]); }
    mergeStatic(sc);
    const spot = (p, k) => { const l = new THREE.SpotLight('#fff1d6', k, 9, .42, .55, 1.2); l.position.set(p.x, HT - .2, p.z); l.target.position.set(p.x, 0, p.z); sc.add(l, l.target); return l; };
    spot(NEAR, 20); spot(FAR, 55); if (!LOW) spot(V(-.9, 0, -4.5), 14);
    sc.add(new THREE.HemisphereLight('#c7d2fe', '#3f2a1d', .55));
    const key = new THREE.DirectionalLight('#fff4e0', 1.0); key.position.set(2, 8, 6); key.target.position.set(0, 0, -2); key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 8, bottom: -14, near: .5, far: 30 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; sc.add(key, key.target);
    const dustA = () => {}, dustB = dust(sc, V(FAR.x, 2.2, FAR.z), V(1.8, 3.4, 1.8), LOW ? 60 : 130, '#ffe9b8');

    /* ---- exhibits ---- */
    const doll = makeDoll(), plane = makeMonoplane(), mbox = makeMusicBox(), ele = makeElephant(), horse = makeHorse({ body: '#f8fafc', spot: '#cbd5e1', mane: '#facc15', saddle: '#7c2d12', saddle2: '#a16207', rocker: '#dc2626' }), ball = makeBall('foot'), teddy = makeTeddy(), orange = makeOrange();
    ball.scale.setScalar(2.2); horse.scale.setScalar(1.15); plane.scale.setScalar(1.15); ele.scale.setScalar(1.05); mbox.scale.setScalar(1.25);
    const EX = { doll: doll.root, aeroplane: plane, musicbox: mbox, elephant: ele, horse, ball, teddy, orange };
    Object.values(EX).forEach(o => { o.visible = false; sc.add(o); });
    const WHERE = { doll: 'near', aeroplane: 'far', musicbox: 'near', elephant: 'far', horse: 'near', ball: 'far' };
    const guide = kid(sc, 'sam', [.55, 0, 1.05], .6);
    const say = bubbles(sc), burst = bursts(sc);
    const hand = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['👉'], { w: 200, h: 200, bg: 'rgba(0,0,0,0)', ink: '#fff', font: '150px sans-serif', frame: null }), transparent: true, depthWrite: false })); hand.scale.setScalar(.38); hand.visible = false; sc.add(hand);
    const beam = Array.from({ length: 34 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fde047', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.12); s.visible = false; sc.add(s); return s; });
    const notesT = noteSprite(); const notes = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: notesT, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.16); s.visible = false; sc.add(s); return s; });
    let beamOn = 0, beamFrom = V(0, 0, 0), beamTo = V(0, 0, 0), t0 = 0, cur = null, which = null;
    const kill = o => G() && G().killTweensOf(o);
    const objAt = (o, where) => { const p = where === 'near' ? NEAR : FAR; o.position.set(p.x, p.y, p.z); o.visible = true; if (o.userData.base === undefined) o.userData.base = o.scale.x; o.scale.setScalar(o.userData.base * (where === 'far' ? 1.9 : 1)); };
    function reset() { clearLater(); say.clear(); burst.clear(); beamOn = 0; beam.forEach(s => { s.visible = false; }); hand.visible = false; notes.forEach(n => { kill(n.position); kill(n.material); n.visible = false; });
      Object.values(EX).forEach(o => { kill(o.position); kill(o.rotation); o.visible = false; o.rotation.set(0, 0, 0); }); kill(ball.userData.spin.rotation); ball.userData.spin.rotation.set(0, 0, 0);
      kill(plane.userData.prop.rotation); kill(mbox.userData.lid.rotation); mbox.userData.lid.rotation.x = 0; kill(mbox.userData.stand.position); mbox.userData.stand.position.y = .29; kill(mbox.userData.bal.root.rotation);
      ele.userData.trunk.forEach(s => { kill(s.rotation); s.rotation.set(0, 0, -.3); }); ele.userData.ears.forEach(e => { kill(e.rotation); e.rotation.set(0, 0, 0); }); kill(horse.userData.rock.rotation); horse.userData.rock.rotation.z = 0;
      kill(guide.root.position); kill(guide.root.rotation); guide.root.position.set(.66, 0, 1.2); guide.root.rotation.y = .6; guide.setPose('rest'); guide.expr('happy'); guide.lookAt(null); doll.setPose('rest'); doll.expr('happy'); }
    // THIS: the guide stands at the near pedestal and lays his hand on the exhibit; THAT: he stays back and points down the hall
    function gesture(where, target) {
      const g = G(); hand.visible = true; hand.material.opacity = 1;
      if (where === 'near') { guide.root.position.set(.64, 0, .78); guide.root.rotation.y = 1.45; guide.lookAt(target); guide.setPose({ armR: [-1.05, .2, -.45], elbowR: [-.35, 0, 0] }, .45);
        hand.position.set(NEAR.x - .42, NEAR.y + .55, NEAR.z + .45); g && g.fromTo(hand.position, { x: NEAR.x - .8 }, { x: NEAR.x - .42, duration: .5, ease: 'back.out(2)', yoyo: true, repeat: 3 }); beamOn = 0; }
      else { guide.root.position.set(.66, 0, 1.2); guide.root.rotation.y = Math.PI + .18; guide.lookAt(target); guide.setPose({ armR: [-1.6, -.2, -.1], elbowR: [-.05, 0, 0] }, .45);
        later(() => { const h = guide.bones.handR.getWorldPosition(V(0, 0, 0)); beamFrom.copy(h); beamTo.set(FAR.x, FAR.y + .45, FAR.z); beamOn = 1; t0 = 0; hand.position.copy(h).add(V(-.15, .3, 0)); }, 500); }
    }
    const ALIVE = {
      doll() { doll.act('wave', { side: 'L' }); later(() => doll.act('dance', { beats: 6 }), 1200); burst(NEAR.clone().add(V(0, .8, 0)), '#f0abfc', 18, { spread: .45 }); sfx('giggle'); },
      aeroplane() { const g = G(); if (!g) return; sfx('buzz'); const F = FAR.clone(), D = 7.5;
        // a real flight: take-off from the pedestal, climb, fly down the hall towards us, turn and land back — nose always along the path, banking into the turns
        const path = new THREE.CatmullRomCurve3([F.clone(), F.clone().add(V(.9, .15, .35)), V(1.3, 1.9, -5.2), V(1.6, 2.7, -2.6), V(.6, 2.9, -.9), V(-1.3, 2.6, -1.6),
          V(-1.6, 2.1, -4.6), V(-1.0, 1.9, -8.9), V(-2.1, 1.6, -8.3), F.clone().add(V(-.95, .45, -.35)), F.clone()], false, 'catmullrom', .5);
        const up = V(0, 1, 0), dir = V(0, 0, 0), za = V(0, 0, 0), ya = V(0, 0, 0), m4 = new THREE.Matrix4(), qr = new THREE.Quaternion(), X = V(1, 0, 0);
        const sz = plane.scale.x; let roll = 0;
        g.to(plane.userData.prop.rotation, { x: Math.PI * 120, duration: D, ease: 'none' });
        const p = { u: 0 };
        g.to(p, { u: 1, duration: D, ease: 'power1.inOut', onUpdate: () => { const u = Math.min(.999, p.u);
            plane.position.copy(path.getPointAt(u));
            dir.copy(path.getTangentAt(u)).normalize();
            const t2 = path.getTangentAt(Math.min(.999, u + .03)); const turn = dir.z * t2.x - dir.x * t2.z;
            roll += (THREE.MathUtils.clamp(turn * 9, -.8, .8) - roll) * .12;
            za.crossVectors(dir, up).normalize(); ya.crossVectors(za, dir).normalize(); m4.makeBasis(dir, ya, za);
            plane.quaternion.setFromRotationMatrix(m4); qr.setFromAxisAngle(X, roll); plane.quaternion.multiply(qr);
            if (Math.random() < .35 && u > .05 && u < .95) burst(plane.localToWorld(V(-.45, 0, 0)), '#e0f2fe', 1, { size: .1 * sz, up: .05, spread: .02, dur: .9 }); },
          onComplete: () => { plane.position.copy(F); const q0 = plane.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.35, 0)), k = { t: 0 };
            g.to(k, { t: 1, duration: .45, ease: 'power2.out', onUpdate: () => plane.quaternion.slerpQuaternions(q0, q1, k.t) }); } }); },
      musicbox() { const g = G(), u = mbox.userData; if (!g) return; sfx('musicbox'); g.to(u.lid.rotation, { x: -1.9, duration: .6, ease: 'back.out(1.6)' }); g.to(u.stand.position, { y: .36, duration: .6, delay: .3 });
        g.to(u.bal.root.rotation, { y: Math.PI * 8, duration: 5, ease: 'none', delay: .4 }); g.to(u.crank.rotation, { x: Math.PI * 6, duration: 5, ease: 'none' });
        notes.forEach((n, i) => later(() => { n.visible = true; n.material.opacity = 1; n.position.set(NEAR.x + rnd(-.2, .2), NEAR.y + .7, NEAR.z + rnd(-.1, .1)); g.to(n.position, { y: '+=1.1', x: `+=${rnd(-.4, .4)}`, duration: 1.8 }); g.to(n.material, { opacity: 0, duration: 1.8, ease: 'power2.in' }); }, 300 + i * 500)); },
      elephant() { const g = G(), u = ele.userData; if (!g) return; u.trunk.forEach((s, i) => g.to(s.rotation, { z: .35 + i * .05, duration: .6, delay: i * .05, ease: 'power2.out', yoyo: true, repeat: 1, repeatDelay: 1.4 }));
        u.ears.forEach((e, i) => g.to(e.rotation, { y: (i ? -1 : 1) * .5, duration: .25, yoyo: true, repeat: 7 })); later(() => sfx('trumpet'), 400);
        later(() => { const tip = u.trunk[5].getWorldPosition(V(0, 0, 0)); for (let k = 0; k < 4; k++) later(() => burst(tip, '#7dd3fc', 10, { drop: true, size: .08, dir: V(.15, 1.2, .9), spread: .15, dur: 1.2 }), k * 160); }, 700); },
      horse() { const r = horse.userData.rock, g = G(); if (!g) return; sfx('creak'); g.fromTo(r.rotation, { z: -.22 }, { z: .22, duration: .45, yoyo: true, repeat: 7, ease: 'sine.inOut', onComplete: () => r.rotation.z = 0 }); burst(NEAR.clone().add(V(0, 1.0, 0)), '#fde68a', 16, { spread: .4 }); },
      ball() { const g = G(); if (!g) return; const F = FAR.clone(), tl = g.timeline(); guide.root.rotation.y = Math.PI + .2;
        // the ball jumps off the far pedestal and bounces all the way down the hall to the guide, then flies home
        tl.to(ball.position, { y: F.y + .6, duration: .3, ease: 'power2.out' }).to(ball.position, { y: 0, z: F.z + 1.0, duration: .45, ease: 'power2.in', onComplete: () => sfx('bounce') });
        [[-.75, -4.9, 1.0], [-.6, -2.3, .75], [-.5, .45, .45]].forEach(([x, z, h]) => { tl.to(ball.position, { x, z, duration: .6, ease: 'none' }); tl.to(ball.position, { y: h, duration: .3, ease: 'power2.out' }, '<'); tl.to(ball.position, { y: 0, duration: .3, ease: 'power2.in', onComplete: () => sfx('bounce') }, '>'); });
        tl.to(ball.userData.spin.rotation, { x: 22, duration: tl.duration(), ease: 'none' }, 0);
        tl.call(() => { guide.act('jump'); guide.expr('big'); });
        tl.to(ball.position, { x: F.x, z: F.z, duration: 1.3, ease: 'power2.inOut', delay: .9 }); tl.to(ball.position, { y: F.y + 1.2, duration: .65, ease: 'power2.out' }, '<'); tl.to(ball.position, { y: F.y, duration: .65, ease: 'bounce.out' }, '>'); },
      teddy() { const g = G(); g && g.to(teddy.rotation, { y: Math.PI * 2, duration: 1.2, ease: 'back.inOut(1.6)' }); burst(NEAR.clone().add(V(0, .8, 0)), '#fde68a', 14); },
      orange() { const g = G(); g && g.to(orange.position, { y: FAR.y + .4, duration: .35, yoyo: true, repeat: 3, ease: 'power2.out' }); burst(FAR.clone().add(V(0, .7, 0)), '#fdba74', 16); }
    };
    const LINE = { doll: 'This is a doll!', aeroplane: 'That is an aeroplane!', musicbox: 'This is a musical box!', elephant: 'That is an elephant!', horse: 'This is a rocking horse!', ball: 'That is a ball!', teddy: 'This is a teddy!', orange: 'That is an orange!' };
    function show(item, where) { cur = item; which = where; objAt(EX[item], where);
      if (item === 'aeroplane') plane.rotation.set(0, -.35, 0); if (item === 'elephant') ele.rotation.y = -Math.PI / 2 + .3; if (item === 'horse') horse.rotation.y = -.9; if (item === 'musicbox') mbox.rotation.y = -.4; if (item === 'doll') doll.root.rotation.y = -.5;
      later(() => gesture(where, EX[item]), 700); }
    const cams = { cover: { pos: V(-.9, 1.7, 7.3), tgt: V(.3, 1.45, -2.5), fov: 48, shift: .12 }, show: { pos: V(-.6, 1.55, 6.8), tgt: V(.2, 1.5, -2.5), fov: 50, shift: 0 },
      near: { pos: V(2.2, 1.6, 2.9), tgt: V(.95, 1.15, .4), fov: 44, shift: .12 }, far: { pos: V(.6, 1.7, 1.6), tgt: V(-.8, 1.3, -8.5), fov: 36, shift: .08 },
      final: { pos: V(-.6, 1.7, 7.4), tgt: V(.2, 1.55, -2.5), fov: 50, shift: 0 } };
    return { scene: sc, exposure: .92, bloom: { strength: .3, radius: .5, threshold: 1.3 }, grade: { vig: .38, tint: '#fff6ea', sat: 1.15 }, cams,
      mode(m) { reset(); if (m === 'cover' || m === 'final') { objAt(doll.root, 'near'); doll.root.rotation.y = -.5; objAt(ele, 'far'); ele.rotation.y = -Math.PI / 2 + .3; later(() => { guide.act('wave'); doll.act('wave', { side: 'L' }); }, 900); } },
      update(dt, t) { guide.update(dt, t); if (doll.root.visible) doll.update(dt, t); if (mbox.visible) mbox.userData.bal.update(dt, t); dustA(t); dustB(t);
        if (beamOn) { t0 += dt; const n = beam.length; for (let i = 0; i < n; i++) { const s = beam[i], k = i / n, grow = Math.min(1, t0 * 1.6); s.visible = k <= grow; s.position.lerpVectors(beamFrom, beamTo, k); s.position.y += Math.sin(k * Math.PI) * .25; s.material.opacity = .35 + .65 * Math.max(0, Math.sin((k * 10 - t * 6))); s.scale.setScalar(.12 + .08 * (1 - k)); } } },
      react(id, arg) { if (id === 'show') return show(arg.item, arg.where); if (id === 'alive') { const it = cur; ALIVE[it] && ALIVE[it](); later(() => { guide.expr('big'); say(guide, LINE[it], 2.8, { dx: -.3 }); }, 400); return; } },
      hint() { if (cur) gesture(which, EX[cur]); },
      wrong() { guide.act('think'); }
    };
  }
};
