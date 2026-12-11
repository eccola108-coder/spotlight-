/* Spotlight on the UK — "What's for pudding?" (Spotlight 4, Module 3, p. 53, ex. 1–2).
   A cosy British dining room on a snowy December evening: the family finishes dinner, Mum lifts the cloche,
   and in the pudding workshop the kids drop ingredients into the mixer, bake and get a pudding. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { createCharacter, makeApple } from './rig.js';
import { CAST } from './cast.js';
import { bubble, bursts, rr } from './wh-scenes.js';

const { V, G, setSeed, tex, GLOW, std, phy, emis, add, box, group, woodTex } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);

export const PD_CAST = {
  mum: () => CAST.mum(), dad: () => CAST.dad(),
  lily: () => ({ name: 'lily', girl: true, skin: '#f6d2b8', hair: '#e8c27a', hairStyle: 'ponytail', eyes: '#2f6db5', top: '#ec4899', outfit: 'hoodie', bottom: '#334155', shoes: '#ffffff', tie: '#ffffff' }),
  ollie: () => ({ name: 'ollie', skin: '#f1c7a4', hair: '#6b3a1f', hairStyle: 'short', eyes: '#3b2416', top: '#16a34a', outfit: 'hoodie', bottom: '#1e3a8a', shoes: '#f97316' })
};

function label(text, bg, fg, w = 256, h = 128, font = 64) { return tex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `900 ${font}px "Baloo 2", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4); }); }
const plate = (g, r = .2) => { add(g, new THREE.CylinderGeometry(r, r * .78, .025, 36), phy('#ffffff', { roughness: .2, clearcoat: 1 }), [0, .012, 0]); add(g, new THREE.TorusGeometry(r * .97, .006, 6, 40), std('#2563eb'), [0, .026, 0], [Math.PI / 2, 0, 0]); };

/* ---------- the three puddings from the book (origin = table top) ---------- */
function breadPudding() { const g = new THREE.Group(); plate(g);
  const t = tex(256, 256, (x, w, h) => { x.fillStyle = '#b7793f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = ['#8a5528', '#d69a5c', '#5b3311'][i % 3]; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 0, 7); x.fill(); } });
  add(g, new THREE.CylinderGeometry(.16, .16, .01, 24), phy('#b45309', { roughness: .15, clearcoat: 1 }), [0, .03, 0], [0, 0, 0], [1, 1, .85]);
  box(g, .17, .12, .14, std('#ffffff', { map: t, roughness: .9 }), [0, .095, 0], [0, .3, 0], .02);
  for (let i = 0; i < 4; i++) add(g, new THREE.SphereGeometry(.035 - i * .007, 12, 10), std('#fffbeb', { roughness: .6 }), [.01, .17 + i * .022, 0]);
  for (let i = 0; i < 8; i++) add(g, new THREE.SphereGeometry(.006, 6, 4), std('#5b3311'), [rnd(-.03, .04), .19 + rnd(0, .03), rnd(-.03, .03)]);
  g.userData.h = .25; return g; }
function jamTart() { const g = new THREE.Group(); plate(g, .22); const pastry = std('#e0a458', { roughness: .8 });
  add(g, new THREE.CylinderGeometry(.18, .17, .035, 36), pastry, [0, .043, 0]); add(g, new THREE.TorusGeometry(.172, .02, 8, 40), pastry, [0, .062, 0], [Math.PI / 2, 0, 0]);
  add(g, new THREE.CylinderGeometry(.158, .158, .012, 36), phy('#9f1239', { roughness: .15, clearcoat: 1, emissive: '#4c0519', emissiveIntensity: .3 }), [0, .064, 0]);
  for (let i = -2; i <= 2; i++) { add(g, new THREE.BoxGeometry(.33 - Math.abs(i) * .05, .012, .022), pastry, [0, .074, i * .055], [0, .785, 0]); add(g, new THREE.BoxGeometry(.33 - Math.abs(i) * .05, .012, .022), pastry, [0, .08, i * .055], [0, -.785, 0]); }
  g.userData.h = .1; return g; }
function lemonMeringue() { const g = new THREE.Group(); plate(g); const s = group(g, [-.05, .025, -.02], [0, .4, 0]); const A = Math.PI / 3.2;
  add(s, new THREE.CylinderGeometry(.2, .2, .02, 24, 1, false, 0, A), std('#d9a05b'), [0, .01, 0]);
  add(s, new THREE.CylinderGeometry(.19, .19, .055, 24, 1, false, 0, A), phy('#facc15', { roughness: .3, clearcoat: .6 }), [0, .048, 0]);
  add(s, new THREE.CylinderGeometry(.15, .195, .07, 24, 1, false, 0, A), std('#fffbeb', { roughness: .7 }), [0, .11, 0]);
  for (let i = 0; i < 7; i++) { const a = A * (.15 + .7 * (i % 4) / 3), r = .06 + (i > 3 ? .07 : 0); add(s, new THREE.ConeGeometry(.025, .05, 10), std('#fef3c7', { roughness: .7 }), [Math.sin(a) * r, .16, Math.cos(a) * r]); }
  add(s, new THREE.SphereGeometry(.02, 8, 6), std('#c08a4a'), [Math.sin(A / 2) * .12, .17, Math.cos(A / 2) * .12]);
  const lt = tex(128, 128, (x, w) => { x.fillStyle = '#fde047'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#fef9c3'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.strokeStyle = '#facc15'; x.lineWidth = 4; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(k * .785) * 50, 64 + Math.sin(k * .785) * 50); x.stroke(); } });
  for (const [x, z] of [[.1, .08], [.13, -.02], [.06, .14]]) add(g, new THREE.CylinderGeometry(.045, .045, .008, 20), std('#ffffff', { map: lt }), [x, .03, z], [.1, 0, .1]);
  g.userData.h = .2; return g; }
export const PUDDINGS = [breadPudding, jamTart, lemonMeringue];

/* ---------- ingredients ---------- */
function ingredient(k) { const g = new THREE.Group();
  if (k === 'flour') { box(g, .13, .17, .08, std('#f5f5f4', { roughness: 1 }), [0, .085, 0], [0, 0, 0], .025); add(g, new THREE.PlaneGeometry(.11, .07), std('#ffffff', { map: label('FLOUR', '#fef3c7', '#b45309') }), [0, .09, .041], [0, 0, 0], null, false); box(g, .12, .03, .07, std('#e7e5e4'), [0, .18, 0], [.3, 0, 0], .01); }
  else if (k === 'fruit') { const a = makeApple(.055); a.position.y = .055; g.add(a); const p = new THREE.Mesh(new THREE.SphereGeometry(.04, 14, 10), std('#f97316', { roughness: .6 })); p.position.set(.08, .04, .02); g.add(p); }
  else if (k === 'milk') { add(g, new THREE.CylinderGeometry(.045, .045, .14, 20), phy('#ffffff', { roughness: .2, clearcoat: 1 }), [0, .07, 0]); add(g, new THREE.CylinderGeometry(.022, .045, .05, 20), phy('#ffffff', { roughness: .2 }), [0, .165, 0]); add(g, new THREE.CylinderGeometry(.024, .024, .025, 16), std('#2563eb'), [0, .2, 0]);
    add(g, new THREE.CylinderGeometry(.0455, .0455, .06, 20, 1, true, -.8, 1.6), std('#ffffff', { map: label('MILK', '#dbeafe', '#1d4ed8'), side: THREE.DoubleSide }), [0, .075, 0], [0, 0, 0], null, false); }
  else if (k === 'bread') { box(g, .22, .08, .11, std('#d08b45', { roughness: .8 }), [0, .04, 0], [0, 0, 0], .03); add(g, new THREE.CapsuleGeometry(.055, .12, 8, 16), std('#b86e2e', { roughness: .7 }), [0, .085, 0], [0, 0, Math.PI / 2], [1, .7, 1]); }
  else if (k === 'eggs') { for (const [x, z] of [[-.04, 0], [.04, .01], [0, -.05]]) add(g, new THREE.SphereGeometry(.035, 16, 12), std('#f3e1c6', { roughness: .5 }), [x, .045, z], [0, 0, .2], [1, 1.3, 1]); }
  else if (k === 'sugar') { box(g, .12, .15, .07, std('#ffffff', { roughness: .8 }), [0, .075, 0], [0, 0, 0], .02); add(g, new THREE.PlaneGeometry(.1, .07), std('#ffffff', { map: label('SUGAR', '#e0f2fe', '#0369a1') }), [0, .08, .036], [0, 0, 0], null, false); for (let i = 0; i < 3; i++) box(g, .03, .03, .03, std('#ffffff'), [.09 + (i % 2) * .035, .015 + Math.floor(i / 2) * .03, .02], [0, i, 0], .004); }
  else if (k === 'butter') { box(g, .14, .055, .07, std('#fde68a', { roughness: .5 }), [0, .028, 0], [0, 0, 0], .008); box(g, .08, .058, .072, phy('#d4af37', { metalness: .8, roughness: .3 }), [.035, .029, 0], [0, 0, 0], .008); }
  else if (k === 'jam') { add(g, new THREE.CylinderGeometry(.05, .05, .1, 20), phy('#be123c', { roughness: .1, clearcoat: 1, transparent: true, opacity: .92 }), [0, .05, 0]);
    const gm = tex(64, 64, (x, w) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(220,38,38,.75)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 16, 0, 8, w); x.fillRect(0, i * 16, w, 8); } }, [2, 2]);
    add(g, new THREE.CylinderGeometry(.065, .055, .03, 20), std('#ffffff', { map: gm }), [0, .11, 0]); add(g, new THREE.CylinderGeometry(.0505, .0505, .045, 20, 1, true, -.7, 1.4), std('#ffffff', { map: label('JAM', '#fef3c7', '#9f1239'), side: THREE.DoubleSide }), [0, .05, 0], [0, 0, 0], null, false); }
  else if (k === 'lemon') { add(g, new THREE.SphereGeometry(.05, 16, 12), phy('#facc15', { roughness: .45 }), [0, .045, 0], [0, 0, 0], [1.35, 1, 1]); for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(.015, .025, 8), phy('#eab308'), [s * .072, .045, 0], [0, 0, -s * Math.PI / 2]); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } }); return g; }
export const INGS = ['flour', 'fruit', 'milk', 'bread', 'eggs', 'sugar', 'butter', 'jam', 'lemon'];
const BATTER = ['#d7a46a', '#f3d9a4', '#fde68a'];

export const PD_SCENES = {
  room(world) {
    setSeed(12); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .35; sc.background = new THREE.Color('#1e1b2e');
    /* the room */
    const fl = std('#ffffff', { map: woodTex('#8a5a35', [6, 6]), roughness: .55 }); add(sc, new THREE.PlaneGeometry(16, 12), fl, [1, 0, -1], [-Math.PI / 2, 0, 0], null, false);
    { const rug = tex(256, 256, (x, w) => { x.fillStyle = '#7f1d1d'; x.fillRect(0, 0, w, w); x.strokeStyle = '#fbbf24'; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, w - 28); x.strokeStyle = '#166534'; x.lineWidth = 6; x.strokeRect(30, 30, w - 60, w - 60); });
      add(sc, new THREE.PlaneGeometry(4.2, 2.8), std('#ffffff', { map: rug, roughness: 1 }), [1.6, .005, -1.4], [-Math.PI / 2, 0, 0], null, false); }
    const wallT = tex(256, 256, (x, w, h) => { x.fillStyle = '#e9dcc4'; x.fillRect(0, 0, w, h); x.fillStyle = '#ddcaa9'; for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 12, h); }, [10, 3]);
    add(sc, new THREE.PlaneGeometry(16, 6), std('#ffffff', { map: wallT, roughness: .95 }), [1, 3, -3.3], [0, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(12, 6), std('#ffffff', { map: wallT, roughness: .95 }), [-2.3, 3, 1], [0, Math.PI / 2, 0], null, false);
    box(sc, 16, .9, .05, std('#14532d', { roughness: .8 }), [1, .45, -3.27], [0, 0, 0], .01); box(sc, 16, .06, .08, std('#f5f5f4'), [1, .92, -3.25], [0, 0, 0], .01);
    /* the window with snow */
    const winT = tex(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1a3a'); gr.addColorStop(1, '#2b4a7a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; for (let i = 0; i < 60; i++) { x.globalAlpha = Math.random(); x.fillRect(Math.random() * w, Math.random() * h * .7, 2, 2); } x.globalAlpha = 1; x.fillStyle = '#fef9c3'; x.beginPath(); x.arc(190, 60, 22, 0, 7); x.fill(); x.fillStyle = '#e2e8f0'; x.beginPath(); x.ellipse(128, 260, 200, 60, 0, 0, 7); x.fill(); });
    { const wg = group(sc, [1.65, 1.95, -3.27]); add(wg, new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ map: winT, toneMapped: false }), [0, 0, .01], [0, 0, 0], null, false);
      const wf = std('#f8fafc', { roughness: .5 }); box(wg, 1.62, .07, .08, wf, [0, .62, .04]); box(wg, 1.62, .1, .14, wf, [0, -.63, .06]); box(wg, .07, 1.25, .08, wf, [-.78, 0, .04]); box(wg, .07, 1.25, .08, wf, [.78, 0, .04]); box(wg, .04, 1.2, .05, wf, [0, 0, .04]); box(wg, 1.55, .04, .05, wf, [0, .1, .04]);
      for (const s of [-1, 1]) add(wg, new THREE.PlaneGeometry(.45, 1.55), std('#991b1b', { roughness: 1, side: THREE.DoubleSide }), [s * 1.0, -.05, .12], [0, 0, 0], null, false); }
    const snow = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffffff', transparent: true, opacity: .9, depthWrite: false, toneMapped: false })); s.scale.setScalar(.035); s.position.set(1.65 + rnd(-.7, .7), 1.95 + rnd(-.55, .55), -3.255); sc.add(s); return s; });
    /* fireplace + tree + fairy lights */
    { const f = group(sc, [3.85, 0, -3.1]); box(f, 1.3, 1.15, .35, std('#f5f5f4', { roughness: .6 }), [0, .575, 0], [0, 0, 0], .02); box(f, .8, .65, .36, std('#1c1917'), [0, .35, .01], [0, 0, 0], .02); box(f, 1.5, .08, .45, std('#7c2d12'), [0, 1.18, .02], [0, 0, 0], .01);
      for (let i = 0; i < 3; i++) add(f, new THREE.CylinderGeometry(.04, .04, .5, 8), std('#5b3311'), [0, .1 + i * .03, .05], [0, i * 1.1, Math.PI / 2]);
      for (const [x, c] of [[-.45, '#dc2626'], [.45, '#16a34a']]) { box(f, .14, .2, .06, std(c), [x, 1.0, .25], [0, 0, 0], .02); box(f, .16, .05, .07, std('#ffffff'), [x, 1.1, .25], [0, 0, 0], .01); } }
    const fire = [0, 1, 2].map(i => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: ['#f97316', '#fde047', '#ef4444'][i], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.position.set(3.85 + (i - 1) * .12, .3, -2.92); s.scale.setScalar(.35); sc.add(s); return s; });
    const fireL = new THREE.PointLight('#fb923c', 2.2, 4, 1.6); fireL.position.set(3.85, .5, -2.6); sc.add(fireL);
    const tree = group(sc, [-1.55, 0, -2.6]); add(tree, new THREE.CylinderGeometry(.06, .08, .3, 10), std('#5b3311'), [0, .15, 0]); for (let i = 0; i < 4; i++) add(tree, new THREE.ConeGeometry(.6 - i * .12, .55, 18), std('#166534', { roughness: .9 }), [0, .5 + i * .33, 0]);
    add(tree, new THREE.OctahedronGeometry(.09), emis('#fde047', 2), [0, 1.82, 0]);
    const lights = []; const LC = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#fb7185'];
    for (let i = 0; i < 26; i++) { const a = i * 1.15, y = .45 + i * .045, r = .58 - (y - .4) * .42; const b = add(tree, new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshStandardMaterial({ color: LC[i % 5], emissive: LC[i % 5], emissiveIntensity: 2 }), [Math.cos(a) * r, y, Math.sin(a) * r], [0, 0, 0], null, false); b.userData.keep = true; lights.push(b); }
    for (let i = 0; i < 30; i++) { const x = -1.9 + i * .26, y = 2.95 - Math.sin((i % 10) / 9 * Math.PI) * .18; const b = add(sc, new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshStandardMaterial({ color: LC[i % 5], emissive: LC[i % 5], emissiveIntensity: 2 }), [x, y, -3.25], [0, 0, 0], null, false); b.userData.keep = true; lights.push(b); }
    /* dresser with plates */
    { const d = group(sc, [-1.95, 0, -.6], [0, Math.PI / 2, 0]); box(d, 1.3, .85, .45, std('#ffffff', { map: woodTex('#7c4a22', [1, 1]) }), [0, .425, 0]); box(d, 1.3, 1.1, .2, std('#ffffff', { map: woodTex('#7c4a22', [1, 1]) }), [0, 1.4, -.12]);
      for (let i = 0; i < 4; i++) add(d, new THREE.CylinderGeometry(.12, .12, .015, 24), std(i % 2 ? '#60a5fa' : '#f8fafc'), [-.45 + i * .3, 1.5, -.01], [Math.PI / 2 - .2, 0, 0]); }
    /* the oven (back-left) */
    const OV = V(-.55, 0, -2.95); const oven = group(sc, [OV.x, 0, OV.z]);
    box(oven, .9, .9, .6, phy('#fef3c7', { roughness: .4, clearcoat: .5 }), [0, .45, 0], [0, 0, 0], .03); box(oven, .92, .04, .62, std('#1f2937'), [0, .92, 0], [0, 0, 0], .01);
    for (const [x, z] of [[-.2, -.12], [.2, -.12], [-.2, .12], [.2, .12]]) add(oven, new THREE.TorusGeometry(.07, .012, 6, 20), std('#374151'), [x, .945, z], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) add(oven, new THREE.CylinderGeometry(.025, .025, .03, 12), std('#9ca3af', { metalness: .8, roughness: .3 }), [-.3 + i * .2, .8, .31], [Math.PI / 2, 0, 0]);
    const door = group(oven, [0, .12, .31]); box(door, .78, .55, .03, phy('#fef3c7', { roughness: .4 }), [0, .275, 0], [0, 0, 0], .02); add(door, new THREE.CylinderGeometry(.012, .012, .55, 8), std('#9ca3af', { metalness: .9, roughness: .2 }), [0, .5, .04], [0, 0, Math.PI / 2]);
    const ovenWin = add(door, new THREE.PlaneGeometry(.5, .28), new THREE.MeshStandardMaterial({ color: '#1f2937', emissive: '#f97316', emissiveIntensity: 0, roughness: .2 }), [0, .27, .017], [0, 0, 0], null, false); ovenWin.userData.keep = true;
    door.traverse(m => { if (m.isMesh) m.userData.keep = true; });
    const ovenL = new THREE.PointLight('#fb923c', 0, 2.5, 2); ovenL.position.set(OV.x, .5, OV.z + .6); sc.add(ovenL);
    /* the table, chairs, pendant lamp */
    const T = V(1.6, .75, -1.35); const wood = std('#ffffff', { map: woodTex('#a0673a', [2, 1]), roughness: .5 });
    box(sc, 2.6, .06, 1.1, wood, [T.x, T.y - .03, T.z], [0, 0, 0], .02); for (const [x, z] of [[-1.2, -.45], [1.2, -.45], [-1.2, .45], [1.2, .45]]) box(sc, .07, .72, .07, wood, [T.x + x, .36, T.z + z], [0, 0, 0], .01);
    add(sc, new THREE.PlaneGeometry(2.2, .5), std('#fef2f2', { roughness: 1 }), [T.x, T.y + .002, T.z], [-Math.PI / 2, 0, 0], null, false);
    const SEATS = [['lily', .85], ['dad', 1.68], ['ollie', 2.5]]; for (const [, x] of SEATS) { box(sc, .46, .05, .44, wood, [x, .43, -2.12], [0, 0, 0], .01); box(sc, .46, .6, .05, wood, [x, .75, -2.33], [0, 0, 0], .01); for (const [dx, dz] of [[-.2, -.19], [.2, -.19], [-.2, .19], [.2, .19]]) box(sc, .04, .43, .04, wood, [x + dx, .215, -2.12 + dz], [0, 0, 0], .005); }
    add(sc, new THREE.CylinderGeometry(.006, .006, 1.6, 6), std('#1f2937'), [T.x, 3.2, T.z]); add(sc, new THREE.ConeGeometry(.32, .25, 24, 1, true), std('#166534', { side: THREE.DoubleSide, roughness: .6 }), [T.x, 2.35, T.z]);
    add(sc, new THREE.SphereGeometry(.07, 12, 10), emis('#fff7d6', 3), [T.x, 2.25, T.z], [0, 0, 0], null, false);
    mergeStatic(sc);
    const lampL = new THREE.PointLight('#ffd9a0', 9, 6, 1.6); lampL.position.set(T.x, 2.15, T.z); sc.add(lampL);
    const key = new THREE.DirectionalLight('#ffe8c8', 1.4); key.position.set(3, 5, 5); key.target.position.set(1.4, .7, -1.4); key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.bias = -.0005; sc.add(key, key.target); sc.add(new THREE.HemisphereLight('#ffe9cf', '#3b2416', .7));

    /* ---------- the family ---------- */
    const P = {}; const sitY = s => .45 - .39 * s;
    for (const [k, x] of SEATS) { const c = createCharacter(PD_CAST[k]()), s = c.cfg.scale || 1; c.root.position.set(x, sitY(s), -2.12); c.setPose('sitHands'); sc.add(c.root); P[k] = c; c.pose = 'sitHands'; }
    P.mum = createCharacter(PD_CAST.mum()); P.mum.root.position.set(-.05, 0, -1.25); P.mum.root.rotation.y = .75; sc.add(P.mum.root); P.mum.pose = 'rest';
    const FAM = ['mum', 'lily', 'dad', 'ollie'];

    /* ---------- table things ---------- */
    const dinner = group(sc, [0, T.y, 0]); for (const [, x] of SEATS) { const p = group(dinner, [x, 0, -1.68]); plate(p, .17); add(p, new THREE.SphereGeometry(.05, 12, 8), std('#7c2d12', { roughness: .7 }), [-.05, .04, 0], [0, 0, 0], [1.3, .6, 1]); for (let i = 0; i < 9; i++) add(p, new THREE.SphereGeometry(.014, 8, 6), std('#22c55e'), [.04 + (i % 3) * .025, .035, -.03 + Math.floor(i / 3) * .025]); add(p, new THREE.SphereGeometry(.035, 10, 8), std('#fde68a'), [.02, .04, .07], [0, 0, 0], [1, .7, 1]); }
    const stand = group(sc, [T.x, T.y, T.z + .15]); const sp = PUDDINGS.map((f, i) => { const g = f(); g.scale.setScalar(1.15); g.position.set((i - 1) * .46, 0, i === 1 ? -.08 : .05); stand.add(g); return g; });
    const cloche = group(sc, [T.x, T.y, T.z + .12]); add(cloche, new THREE.SphereGeometry(.75, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), phy('#e5e7eb', { metalness: 1, roughness: .12 }), [0, 0, 0], [0, 0, 0], [1, .55, .55]); add(cloche, new THREE.SphereGeometry(.06, 14, 10), phy('#facc15', { metalness: .9, roughness: .2 }), [0, .44, 0]);
    cloche.traverse(m => { if (m.isMesh) m.userData.keep = true; });
    const ings = {}; INGS.forEach(k => { const g = ingredient(k); g.visible = false; sc.add(g); ings[k] = g; });
    /* the stand mixer + bowl (front-left of the table) */
    const MX = V(.72, T.y, -1.08), mixer = group(sc, [MX.x, MX.y, MX.z]); const red = phy('#e11d48', { roughness: .3, clearcoat: .9 });
    box(mixer, .26, .05, .34, red, [-.04, .025, -.02], [0, 0, 0], .02); box(mixer, .1, .42, .12, red, [-.1, .23, -.14], [0, 0, 0], .04); box(mixer, .12, .12, .38, red, [-.08, .48, -.02], [0, 0, 0], .05);
    const bowl = group(mixer, [0, .05, 0]); add(bowl, new THREE.LatheGeometry([[.03, 0], [.1, .01], [.15, .07], [.165, .16], [.17, .165]].map(p => new THREE.Vector2(p[0], p[1])), 32), phy('#d1d5db', { metalness: .9, roughness: .2, side: THREE.DoubleSide }), [0, 0, 0]);
    const batter = add(bowl, new THREE.CylinderGeometry(.14, .1, .04, 28), std('#d7a46a', { roughness: .6 }), [0, .06, 0], [0, 0, 0], null, false);
    const beater = group(mixer, [0, .42, .03]); for (const s of [-1, 1]) { add(beater, new THREE.CylinderGeometry(.006, .006, .25, 6), std('#9ca3af', { metalness: .9 }), [s * .03, -.12, 0]); add(beater, new THREE.TorusGeometry(.03, .005, 6, 14), std('#9ca3af', { metalness: .9 }), [s * .03, -.24, 0], [0, s * .5, 0]); }
    mixer.traverse(m => { if (m.isMesh) m.userData.keep = true; });
    const made = PUDDINGS.map(f => { const g = f(); g.scale.setScalar(1.5); g.visible = false; sc.add(g); return g; }); const SPOT = V(T.x + .3, T.y, T.z + .2);

    /* fx */
    const burst = bursts(sc), bubs = {}; const say = (k, text, d = 2.4, bg) => { const key = k + text; let s = bubs[key]; if (!s) { s = bubble(text, bg); s.userData.sx *= 1.35; s.userData.sy *= 1.35; sc.add(s); bubs[key] = s; }
      const g = G(), c = P[k], h = c.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x - .05, h.y + .3 * (c.cfg.scale || 1), h.z); s.visible = true; fit(s); c.say(Math.min(1.6, d * .6));
      if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return; } kill(s.scale); s.scale.set(.01, .01, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .3, ease: 'back.out(2)' }); later(() => g.to(s.scale, { x: .01, y: .01, duration: .2, onComplete: () => s.visible = false }), d * 1000); };
    /* keep a bubble inside the free part of the screen (right of the panel) */
    function fit(s) { const cam = world.cam; if (!cam) return; cam.updateMatrixWorld(); const R = V().setFromMatrixColumn(cam.matrixWorld, 0), w = s.userData.sx || 1;
      const nx = q => q.clone().project(cam).x, x0 = nx(s.position), k = (nx(s.position.clone().addScaledVector(R, w)) - x0) / w; if (!(k > 0)) return;
      const r = nx(s.position.clone().addScaledVector(R, w * .73)), l = nx(s.position.clone().addScaledVector(R, -w * .27));
      if (r > .95) s.position.addScaledVector(R, -(r - .95) / k); else if (l < .16) s.position.addScaledVector(R, Math.min(.16 - l, .95 - r) / k); }
    const steam = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; sc.add(s); return s; });
    const W = o => o.getWorldPosition(V(0, 0, 0));
    function puff(at, n = 8) { const g = G(); if (!g) return; steam.slice(0, n).forEach((s, i) => later(() => { s.visible = true; s.position.copy(at).add(V(rnd(-.08, .08), 0, rnd(-.05, .05))); s.material.opacity = .7; s.scale.setScalar(.12);
      kill(s.position); kill(s.material); kill(s.scale); g.to(s.position, { y: '+=.6', duration: 1.4 }); g.to(s.scale, { x: .4, y: .4, duration: 1.4 }); g.to(s.material, { opacity: 0, duration: 1.4, onComplete: () => s.visible = false }); }, i * 140)); }
    function camTo(pos, tgt, fov = 44, dur = 1.6) { const g = G(), v = world.view; if (!g) { v.pos.copy(pos); v.tgt.copy(tgt); v.fov = fov; return; }
      g.to(v.pos, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power2.inOut', overwrite: true }); g.to(v.tgt, { x: tgt.x, y: tgt.y, z: tgt.z, duration: dur, ease: 'power2.inOut', overwrite: true });
      g.to(v, { fov, shift: .3, duration: dur, ease: 'power2.inOut', overwrite: true }); }
    const cams = { cover: { pos: V(1.6, 2.05, 3.7), tgt: V(1.25, 1.05, -1.5), fov: 46, shift: .3 }, read: { pos: V(1.6, 2.05, 3.7), tgt: V(1.25, 1.05, -1.5), fov: 46, shift: .3 },
      words: { pos: V(1.7, 1.8, 2.5), tgt: V(1.6, .85, -1.0), fov: 44, shift: .3 }, bake: { pos: V(1.45, 1.95, 3.2), tgt: V(1.2, 1.0, -1.45), fov: 46, shift: .3 }, final: { pos: V(1.6, 2.05, 3.7), tgt: V(1.25, 1.05, -1.5), fov: 46, shift: .3 } };

    /* ---------- state ---------- */
    let cur = -1, mixing = 0, baking = 0, cnt = 0;
    function resetP(k) { const c = P[k]; Object.values(c.bones).forEach(b => b && b.rotation && kill(b.rotation)); kill(c.rig.position); kill(c.rig.rotation); c.rig.position.set(0, 0, 0); c.rig.rotation.set(0, 0, 0); c.setPose(c.pose); c.expr && c.expr('happy'); c.lookAt(null); }
    function reset() { clearLater(); burst.clear(); Object.values(bubs).forEach(s => { kill(s.scale); s.visible = false; }); steam.forEach(s => { kill(s.position); kill(s.material); s.visible = false; });
      FAM.forEach(resetP); [cloche.position, cloche.rotation, bowl.position, bowl.scale, batter.scale, door.rotation, ovenWin.material, ovenL].forEach(kill);
      cloche.position.set(T.x, T.y, T.z + .12); cloche.rotation.set(0, 0, 0); cloche.visible = false; stand.visible = false; dinner.visible = false; mixer.visible = false; mixer.attach(bowl); bowl.position.set(0, .05, 0); bowl.rotation.set(0, 0, 0); bowl.scale.setScalar(1);
      batter.visible = false; batter.scale.set(1, 1, 1); door.rotation.x = 0; ovenWin.material.emissiveIntensity = 0; ovenL.intensity = 0; mixing = 0; baking = 0; cnt = 0;
      INGS.forEach(k => { const g = ings[k]; [g.position, g.scale, g.rotation].forEach(kill); g.visible = false; g.scale.setScalar(1); g.rotation.set(0, 0, 0); });
      made.forEach(m => { [m.position, m.scale].forEach(kill); m.visible = false; }); }
    function showMade(i, instant) { const m = made[i]; m.visible = true; m.position.copy(SPOT); m.rotation.set(0, -.3, 0); if (instant || !G()) { m.scale.setScalar(1.5); return; } m.scale.setScalar(.01); G().to(m.scale, { x: 1.5, y: 1.5, z: 1.5, duration: .5, ease: 'back.out(2)' }); }
    const RUSH = { fish: ['ollie', 'Fish pudding? Yuck!'], cheese: ['lily', 'Cheese? No way!'], onion: ['ollie', 'Onion pudding? Ew!'], sausage: ['dad', "Sausages? That's dinner!"] };
    return { scene: sc, exposure: .9, bloom: { strength: .35, radius: .5, threshold: 1.2 }, grade: { vig: .3, tint: '#fff6ea', sat: 1.12 }, cams,
      mode(m) { reset(); cur = -1;
        if (m === 'cover' || m === 'final') { stand.visible = true; cloche.visible = false; later(() => FAM.forEach((k, j) => later(() => P[k].act(m === 'final' ? (j % 2 ? 'cheer' : 'clap') : 'wave'), j * 200)), 900);
          if (m === 'final') later(() => { for (let i = 0; i < 5; i++) later(() => burst(V(T.x + rnd(-1, 1), rnd(1.6, 2.4), T.z), ['#fde047', '#f472b6', '#86efac'], 20, { ring: true, spread: .5 }), i * 380); }, 1600); }
        if (m === 'read') { dinner.visible = true; stand.visible = true; cloche.visible = true; later(() => { say('ollie', "What's for pudding, Mum?", 3, '#dcfce7'); P.ollie.act('wave'); }, 1600); later(() => { P.mum.act('nod'); }, 3200); }
        if (m === 'words') { INGS.slice(0, 7).forEach((k, i) => { const g = ings[k]; g.visible = true; g.position.set(T.x - 1.0 + i * .33, T.y, T.z + .38); g.rotation.y = -.25; if (G()) { g.scale.setScalar(.01); G().to(g.scale, { x: 1.3, y: 1.3, z: 1.3, duration: .4, delay: .3 + i * .12, ease: 'back.out(2)' }); } else g.scale.setScalar(1.3); }); } },
      /* ex. 1 */
      reveal() { const g = G(); sfx('ta'); say('mum', "Pudding! Ta-da!", 2.4, '#fdf2f8'); if (!g) { cloche.visible = false; return; }
        g.to(cloche.position, { y: T.y + 1.1, duration: .7, ease: 'power2.out' }); g.to(cloche.rotation, { z: .4, duration: .7 }); g.to(cloche.position, { x: T.x - 1.0, y: T.y + .3, duration: .6, delay: .9 }); g.to(cloche.scale, { x: .01, y: .01, z: .01, duration: .4, delay: 1.2, onComplete: () => { cloche.visible = false; cloche.scale.setScalar(1); } });
        later(() => { burst(V(T.x, T.y + .3, T.z + .1), ['#fde047', '#ffffff', '#f472b6'], 26, { spread: .7 }); puff(V(T.x, T.y + .25, T.z + .15)); }, 700);
        later(() => { ['lily', 'dad', 'ollie'].forEach((k, j) => later(() => P[k].act(j === 1 ? 'clap' : 'cheer'), j * 200)); say('lily', 'Yummy!', 2, '#fef9c3'); }, 1300); },
      wrong1() { sfx('buzz'); say('dad', "We've just had dinner!", 2.6, '#fee2e2'); P.dad.act('shake'); },
      word(k) { const g = ings[k]; if (!g || !G()) return; sfx('pop'); kill(g.position); g.position.y = T.y; G().to(g.position, { y: T.y + .25, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }); G().to(g.rotation, { y: '+=' + Math.PI * 2, duration: .5 }); burst(W(g).add(V(0, .15, 0)), ['#fde047', '#ffffff'], 10, { spread: .2 }); },
      /* ex. 2 */
      bake(i, done, picked) { reset(); cur = i; mixer.visible = true; batter.material.color.set(BATTER[i]);
        if (done) { showMade(i, true); later(() => P.mum.act('wave'), 500); return; }
        cnt = picked.length; batter.visible = cnt > 0; batter.scale.y = Math.min(1 + cnt * .5, 3); later(() => { say('mum', ['Bread pudding!', 'Jam tart!', 'Lemon meringue!'][i], 2.2, '#fdf2f8'); P.mum.lookAt(mixer); }, 900); },
      drop(k) { const g = ings[k], gs = G(); if (!g) return; cnt++; g.visible = true; g.scale.setScalar(1.2); g.position.set(MX.x + rnd(-.05, .05), MX.y + 1.1, MX.z); g.rotation.set(rnd(-.5, .5), rnd(0, 6), rnd(-.5, .5)); sfx('whoosh');
        if (!gs) { g.visible = false; return; } gs.to(g.position, { y: MX.y + .2, duration: .55, ease: 'power2.in' }); gs.to(g.rotation, { x: '+=3', duration: .55 });
        gs.to(g.scale, { x: .01, y: .01, z: .01, duration: .2, delay: .5, onComplete: () => { g.visible = false; g.scale.setScalar(1); sfx('plop'); burst(MX.clone().add(V(0, .2, 0)), ['#fef3c7', '#ffffff'], 10, { spread: .15, up: .25 }); batter.visible = true; gs.to(batter.scale, { y: Math.min(1 + cnt * .5, 3), duration: .3 }); } });
        later(() => P.mum.act('nod'), 400); },
      nope(k) { const r = RUSH[k]; if (r) { say(r[0], r[1], 2.4, '#fee2e2'); P[r[0]].act('laugh'); sfx('buzz'); } else { say('mum', 'Not in this one!', 2, '#fee2e2'); P.mum.act('shake'); sfx('buzz'); } },
      cook(i, then) { const gs = G(); if (!gs) { showMade(i, true); then && then(); return; }
        sfx('click'); P.mum.act('point'); later(() => { mixing = 2.2; sfx('mixer'); }, 500);
        later(() => { camTo(V(-1.2, 1.9, 1.3), V(-.4, .8, -2.4), 46, 1.4); sc.attach(bowl); const st = bowl.position.clone(), e = V(OV.x, .42, OV.z + .1), o = { t: 0 }; sfx('whoosh'); gs.to(door.rotation, { x: 1.35, duration: .4 });
          gs.to(o, { t: 1, duration: 1.3, ease: 'power1.inOut', onUpdate: () => { const t = o.t, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, mid = V((st.x + e.x) / 2, 2.05, (st.z + e.z) / 2 + .3); bowl.position.set(st.x * a + mid.x * b + e.x * c, st.y * a + mid.y * b + e.y * c, st.z * a + mid.z * b + e.z * c); },
            onComplete: () => { gs.to(bowl.scale, { x: .7, y: .7, z: .7, duration: .2 }); gs.to(door.rotation, { x: 0, duration: .35, onComplete: () => { bowl.visible = false; } }); baking = 2.4; sfx('tick'); gs.to(ovenWin.material, { emissiveIntensity: 1.6, duration: .6 }); gs.to(ovenL, { intensity: 2.5, duration: .6 }); } }); }, 3000);
        later(() => { sfx('ding'); gs.to(ovenWin.material, { emissiveIntensity: 0, duration: .5 }); gs.to(ovenL, { intensity: 0, duration: .5 }); gs.to(door.rotation, { x: 1.35, duration: .4 }); puff(V(OV.x, .6, OV.z + .45), 6); }, 6900);
        later(() => { const m = made[i]; m.visible = true; m.scale.setScalar(.7); const st = V(OV.x, .45, OV.z + .4), e = SPOT.clone(), o = { t: 0 }; m.position.copy(st); camTo(...[cams.bake.pos, cams.bake.tgt], 46, 1.6); sfx('whoosh');
          gs.to(m.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 1.2 }); gs.to(o, { t: 1, duration: 1.3, ease: 'power1.inOut', onUpdate: () => { const t = o.t, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, mid = V((st.x + e.x) / 2, 2.0, (st.z + e.z) / 2 + .3); m.position.set(st.x * a + mid.x * b + e.x * c, st.y * a + mid.y * b + e.y * c, st.z * a + mid.z * b + e.z * c); },
            onComplete: () => { sfx('ta'); gs.to(door.rotation, { x: 0, duration: .4 }); puff(SPOT.clone().add(V(0, .2, 0)), 8); burst(SPOT.clone().add(V(0, .3, 0)), ['#fde047', '#ffffff', '#f472b6'], 24, { spread: .5 });
              ['lily', 'dad', 'ollie'].forEach((k, j) => later(() => P[k].act(j === 1 ? 'clap' : 'cheer'), j * 180)); say('ollie', 'Yummy! Thanks, Mum!', 2.6, '#dcfce7'); later(() => then && then(), 1500); } }); }, 7600); },
      update(dt, t) { FAM.forEach(k => P[k].update(dt, t)); snow.forEach((s, i) => { s.position.y -= dt * (.12 + (i % 4) * .04); s.position.x += Math.sin(t + i) * dt * .03; if (s.position.y < 1.4) s.position.y = 2.5; });
        fire.forEach((s, i) => s.scale.setScalar(.3 + .08 * Math.sin(t * (9 + i * 3) + i))); fireL.intensity = 2 + Math.sin(t * 11) * .4 + Math.sin(t * 7.3) * .3;
        lights.forEach((b, i) => b.material.emissiveIntensity = 1 + 1.6 * Math.max(0, Math.sin(t * 2 + i * .9)));
        if (mixing > 0) { mixing -= dt; beater.rotation.y += dt * 30; batter.rotation.y += dt * 8; } if (baking > 0) baking -= dt; }
    };
  }
};
