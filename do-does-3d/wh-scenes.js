/* "Whose is this…?" (Spotlight 4 workbook, ex. 7) — the school Lost & Found: a big claw machine full of lost things.
   The claw fishes out each thing, the kids say whose it is (It's Maya's.), and the thing flies to its owner. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { createCharacter } from './rig.js';
import { CAST } from './cast.js';

const { V, G, setSeed, tex, GLOW, std, phy, emis, add, box, group, sunLight } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);

/* ---------- the cast (also used for the portrait buttons) ---------- */
export const WH_CAST = {
  mum: () => CAST.mum(),
  grandpa: () => ({ name: 'grandpa', skin: '#f0c4a0', hair: '#e7e5e4', hairStyle: 'short', eyes: '#2f6db5', top: '#e2e8f0', outfit: 'jacket', bottom: '#475569', shoes: '#3f2a1d', scale: 1.3, acc: ['glasses'] }),
  maya: () => ({ name: 'maya', girl: true, skin: '#e9b896', hair: '#1c1310', hairStyle: 'long', eyes: '#3b2416', top: '#a855f7', outfit: 'dress', shoes: '#f472b6', tie: '#f472b6' }),
  larry: () => ({ name: 'larry', skin: '#f6d0b5', hair: '#c2562b', hairStyle: 'short', eyes: '#2f6db5', top: '#22c55e', outfit: 'tee', bottom: '#1e3a8a', shoes: '#ef4444' }),
  lulu: () => ({ name: 'lulu', girl: true, skin: '#f6d0b5', hair: '#c2562b', hairStyle: 'ponytail', eyes: '#2f6db5', top: '#facc15', outfit: 'dress', shoes: '#22c55e', tie: '#22c55e' }),
  rosa: () => ({ name: 'rosa', girl: true, skin: '#d9a07a', hair: '#2a1a14', hairStyle: 'curlylong', eyes: '#3b2416', top: '#ef4444', outfit: 'hoodie', bottom: '#334155', shoes: '#ffffff' })
};
export const PEOPLE = ['mum', 'grandpa', 'maya', 'larry', 'lulu', 'rosa'];
export const HOLD = { armL: [-1.05, 0, .42], elbowL: [-.95, 0, 0], armR: [-1.05, 0, -.42], elbowR: [-.95, 0, 0] };

export function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
export function bubble(text, bg = '#ffffff', ink = '#1e293b') { const c = document.createElement('canvas'), x = c.getContext('2d'), F = '900 64px "Baloo 2", Nunito, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = 116; c.width = w; c.height = h + 36; x.font = F; x.fillStyle = 'rgba(15,23,42,.25)'; rr(x, 8, 10, w - 12, h - 8, 48); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 48); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0021; s.userData.sy = c.height * .0021; s.visible = false; return s; }
export function glyph(ch, col) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '900 100px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 10; x.strokeStyle = '#ffffff'; x.strokeText(ch, 64, 70); x.fillStyle = col; x.fillText(ch, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function bursts(sc, n = 80) {
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; sc.add(s); return s; });
  let K = 0;
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return;
    for (let i = 0; i < cnt; i++) { const s = P[K++ % n]; s.visible = true; s.material.color.set(Array.isArray(color) ? color[i % color.length] : color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .1);
      kill(s.position); kill(s.material); const sp = o.spread ?? .4, d = o.dur || .9;
      if (o.ring) { const a = i / cnt * Math.PI * 2; g.to(s.position, { x: at.x + Math.cos(a) * sp, y: at.y + Math.sin(a) * sp, z: at.z, duration: d, ease: 'power2.out' }); }
      else g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(.05, o.up ?? .6), z: at.z + rnd(-sp, sp) * .5, duration: d, ease: 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => P.forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn; }

/* ---------- the lost things (origin = bottom centre, userData.h = height) ---------- */
export function musicBox() { const g = new THREE.Group(), pink = phy('#f472b6', { roughness: .35, clearcoat: .8 }), gold = phy('#facc15', { metalness: .9, roughness: .25 });
  box(g, .3, .15, .22, pink, [0, .075, 0], [0, 0, 0], .02); box(g, .31, .02, .23, gold, [0, .02, 0], [0, 0, 0], .008);
  for (const x of [-.1, 0, .1]) add(g, new THREE.SphereGeometry(.014, 10, 8), gold, [x, .09, .112]);
  const lid = group(g, [0, .15, -.11]); box(lid, .31, .045, .23, pink, [0, .022, .115], [0, 0, 0], .015); add(lid, new THREE.TorusGeometry(.035, .008, 8, 20), gold, [0, .05, .115], [Math.PI / 2, 0, 0]);
  const bal = group(g, [0, .06, 0]); add(bal, new THREE.ConeGeometry(.045, .04, 20, 1, true), std('#fbcfe8', { side: THREE.DoubleSide }), [0, .03, 0]); add(bal, new THREE.CylinderGeometry(.009, .012, .05, 10), std('#f9a8d4'), [0, .065, 0]);
  add(bal, new THREE.SphereGeometry(.016, 12, 10), std('#f5cfb2'), [0, .1, 0]); add(bal, new THREE.SphereGeometry(.012, 10, 8), std('#4a2c1d'), [0, .116, -.004]); add(bal, new THREE.CapsuleGeometry(.004, .05, 4, 6), std('#f5cfb2'), [0, .12, 0], [0, 0, Math.PI / 2]);
  g.userData = { h: .2, lid, bal }; return g; }
export function pencilCase() { const g = new THREE.Group(), blue = phy('#2563eb', { roughness: .45, clearcoat: .4 });
  add(g, new THREE.CapsuleGeometry(.06, .22, 8, 20), blue, [0, .06, 0], [0, 0, Math.PI / 2], [1, 1, .75]);
  add(g, new THREE.BoxGeometry(.25, .012, .012), std('#facc15'), [0, .118, 0]); add(g, new THREE.BoxGeometry(.02, .035, .012), phy('#e5e7eb', { metalness: .8, roughness: .3 }), [.13, .1, .02]);
  add(g, new THREE.CircleGeometry(.03, 5), std('#fde047'), [-.05, .07, .047]);
  const pens = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#a855f7'].map((c, i) => { const p = group(g, [-.08 + i * .032, .06, 0]); add(p, new THREE.CylinderGeometry(.009, .009, .13, 6), std(c), [0, 0, 0]); add(p, new THREE.ConeGeometry(.009, .025, 6), std('#f5d0a9'), [0, .077, 0]); add(p, new THREE.ConeGeometry(.0035, .01, 6), std(c), [0, .088, 0]); p.visible = false; return p; });
  g.userData = { h: .13, pens }; return g; }
function jacket() { const g = new THREE.Group(), cloth = std('#a16207', { roughness: .9 }), dark = std('#713f12', { roughness: .9 });
  box(g, .3, .34, .07, cloth, [0, .19, 0], [0, 0, 0], .03);
  for (const s of [-1, 1]) { add(g, new THREE.CapsuleGeometry(.04, .24, 6, 10), cloth, [s * .17, .2, 0], [0, 0, s * .08]); add(g, new THREE.BoxGeometry(.08, .04, .075), dark, [s * .055, .33, .012], [0, 0, s * .5]); box(g, .07, .05, .01, dark, [s * .08, .13, .037], [0, 0, 0], .004); }
  add(g, new THREE.BoxGeometry(.006, .32, .01), dark, [0, .19, .037]); for (const y of [.26, .19, .12]) add(g, new THREE.SphereGeometry(.011, 10, 8), std('#fde68a'), [.018, y, .038]);
  g.userData = { h: .38 }; return g; }
function tshirt() { const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(-.11, 0); s.lineTo(.11, 0); s.lineTo(.11, .2); s.lineTo(.2, .16); s.lineTo(.24, .25); s.lineTo(.12, .33); s.quadraticCurveTo(0, .28, -.12, .33); s.lineTo(-.24, .25); s.lineTo(-.2, .16); s.lineTo(-.11, .2); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }); geo.translate(0, .005, -.015);
  add(g, geo, std('#f97316', { roughness: .9 }), [0, 0, 0]);
  const t = tex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = '900 190px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', w / 2, h / 2 + 10); });
  add(g, new THREE.PlaneGeometry(.16, .16), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .9 }), [0, .15, .025], [0, 0, 0], null, false);
  g.userData = { h: .34 }; return g; }
export function doll() { const g = new THREE.Group(), skin = std('#f7d6bf'), hair = std('#fde047', { roughness: .8 });
  add(g, new THREE.ConeGeometry(.075, .13, 24), std('#ec4899', { roughness: .7 }), [0, .065, 0]); add(g, new THREE.CylinderGeometry(.03, .035, .06, 14), std('#ec4899'), [0, .14, 0]);
  add(g, new THREE.TorusGeometry(.07, .008, 6, 24), std('#ffffff'), [0, .012, 0], [Math.PI / 2, 0, 0]);
  const head = group(g, [0, .21, 0]); add(head, new THREE.SphereGeometry(.05, 18, 14), skin, [0, 0, 0]); add(head, new THREE.SphereGeometry(.054, 18, 14, 0, Math.PI * 2, 0, Math.PI * .5), hair, [0, .005, -.005], [-.3, 0, 0]);
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.022, 10, 8), hair, [s * .055, -.015, -.01]); add(head, new THREE.SphereGeometry(.008, 8, 6), std('#1e293b'), [s * .018, .005, .047]); add(head, new THREE.SphereGeometry(.009, 8, 6), std('#fda4af'), [s * .03, -.012, .04]); }
  add(head, new THREE.TorusGeometry(.012, .003, 6, 12, Math.PI), std('#be123c'), [0, -.02, .047], [0, 0, Math.PI]);
  const arms = [-1, 1].map(s => { const a = group(g, [s * .035, .16, 0]); add(a, new THREE.CapsuleGeometry(.011, .05, 4, 8), skin, [0, -.03, 0]); a.rotation.z = s * .4; return a; });
  g.userData = { h: .26, arms }; return g; }
export function ruler() { const g = new THREE.Group();
  const t = tex(64, 512, (x, w, h) => { x.fillStyle = '#facc15'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e293b'; for (let i = 0; i <= 30; i++) { const y = h - 10 - i * (h - 20) / 30; x.fillRect(0, y, i % 5 ? 14 : 26, 3); if (i % 5 === 0) { x.save(); x.translate(44, y); x.rotate(-Math.PI / 2); x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText(String(i), 0, 6); x.restore(); } } });
  const m = std('#ffffff', { map: t, roughness: .5 }), side = std('#eab308');
  add(g, new THREE.BoxGeometry(.055, .42, .012), [side, side, side, side, m, m], [0, .21, 0]);
  g.userData = { h: .42 }; return g; }

export const WH_SCENES = {
  hall(world) {
    setSeed(77); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .55; sc.background = new THREE.Color('#bfe3f2');
    /* the room: tiled floor, mint wall, lockers, bunting, a window */
    const floorT = tex(512, 512, (x, w) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? '#f8fafc' : '#c7d2fe'; x.fillRect(i * s, j * s, s, s); } }, [10, 6]);
    add(sc, new THREE.PlaneGeometry(24, 14), std('#ffffff', { map: floorT, roughness: .35 }), [1, 0, -1], [-Math.PI / 2, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(24, 7), std('#86d9c3', { roughness: .95 }), [1, 3.5, -3.4], [0, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(24, .9), std('#5eead4', { roughness: .9 }), [1, .45, -3.39], [0, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(14, 7), std('#9be3cf', { roughness: .95 }), [-3.2, 3.5, -1], [0, Math.PI / 2, 0], null, false);
    const lockC = ['#3b82f6', '#f59e0b', '#ef4444', '#22c55e'];
    for (let i = 0; i < 6; i++) { const x = 1.55 + i * .5; box(sc, .46, 1.9, .45, std(lockC[i % 4], { roughness: .5, metalness: .2 }), [x, .95, -3.15], [0, 0, 0], .02);
      for (let k = 0; k < 4; k++) add(sc, new THREE.BoxGeometry(.24, .02, .01), std('#0f172a', { roughness: .6 }), [x, 1.6 + k * .05, -2.92]); add(sc, new THREE.BoxGeometry(.03, .12, .03), std('#e5e7eb', { metalness: .8, roughness: .3 }), [x + .15, 1.0, -2.91]); }
    for (let i = 0; i < 3; i++) { const x = -2.4 + i * .5; box(sc, .46, 1.9, .45, std(lockC[(i + 2) % 4], { roughness: .5, metalness: .2 }), [x, .95, -3.15], [0, 0, 0], .02); add(sc, new THREE.BoxGeometry(.03, .12, .03), std('#e5e7eb', { metalness: .8, roughness: .3 }), [x + .15, 1.0, -2.91]); }
    { const w = group(sc, [-3.19, 2.3, -.6], [0, Math.PI / 2, 0]); add(w, new THREE.PlaneGeometry(1.8, 1.3), emis('#e0f7ff', .9), [0, 0, .01], [0, 0, 0], null, false); box(w, 1.9, .08, .08, std('#ffffff'), [0, .67, .02]); box(w, 1.9, .08, .08, std('#ffffff'), [0, -.67, .02]); box(w, .06, 1.3, .06, std('#ffffff'), [0, 0, .02]); }
    { const bunt = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7']; for (let i = 0; i < 18; i++) { const x = -2.6 + i * .42, y = 3.05 - Math.sin(i / 17 * Math.PI) * .25;
      add(sc, new THREE.ConeGeometry(.12, .24, 3), std(bunt[i % 5], { roughness: .8 }), [x, y - .12, -3.3], [Math.PI, 0, 0], [1, 1, .15], false); } }
    { const p = tex(512, 256, (x, w, h) => { x.fillStyle = '#ffffff'; rr(x, 6, 6, w - 12, h - 12, 30); x.fill(); x.lineWidth = 10; x.strokeStyle = '#7c3aed'; rr(x, 6, 6, w - 12, h - 12, 30); x.stroke();
        x.fillStyle = '#7c3aed'; x.font = '900 74px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.fillText('Whose is it?', w / 2, 120); x.fillStyle = '#f97316'; x.font = '900 60px "Baloo 2", sans-serif'; x.fillText("It's Mum's!", w / 2, 200); });
      add(sc, new THREE.PlaneGeometry(1.3, .65), std('#ffffff', { map: p, roughness: .8 }), [-1.4, 2.4, -3.37], [0, 0, 0], null, false); }
    mergeStatic(sc);
    sunLight(sc, '#fff4e0', 2.4, V(3, 7, 6), V(1, 0, -1.5), 7); sc.add(new THREE.HemisphereLight('#f0f9ff', '#94a3b8', 1.0));

    /* ---------- the claw machine ---------- */
    const MX = -.15, MZ = -1.75, M = group(sc, [MX, 0, MZ]);
    const purple = phy('#7c3aed', { roughness: .3, clearcoat: .9 }), gold = phy('#facc15', { metalness: .85, roughness: .25 });
    box(M, 1.5, .9, 1.3, purple, [0, .45, 0], [0, 0, 0], .05); box(M, 1.52, .06, 1.32, gold, [0, .9, 0], [0, 0, 0], .02);
    box(M, 1.5, .18, .35, phy('#a78bfa', { roughness: .3, clearcoat: .9 }), [0, .82, .76], [-.35, 0, 0], .04);
    add(M, new THREE.CylinderGeometry(.015, .015, .12, 10), std('#1e293b'), [-.35, .97, .78]); const knob = add(M, new THREE.SphereGeometry(.045, 16, 12), phy('#ef4444', { clearcoat: 1, roughness: .2 }), [-.35, 1.04, .78]);
    const btn = add(M, new THREE.CylinderGeometry(.07, .07, .04, 24), emis('#22c55e', 1.5), [.05, .93, .8], [-.35, 0, 0]);
    box(M, .42, .34, .03, std('#1e1b4b', { roughness: .4 }), [.47, .32, .655], [0, 0, 0], .02); const flap = add(M, new THREE.BoxGeometry(.36, .28, .02), phy('#c4b5fd', { roughness: .2, transparent: true, opacity: .6 }), [.47, .32, .67]);
    { const s = tex(512, 128, (x, w, h) => { x.fillStyle = '#fde047'; x.font = '900 80px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PRIZES ▸', w / 2, h / 2); }); add(M, new THREE.PlaneGeometry(.6, .15), new THREE.MeshBasicMaterial({ map: s, transparent: true, toneMapped: false }), [-.25, .45, .655], [0, 0, 0], null, false); }
    for (const [x, z] of [[-.73, -.63], [.73, -.63], [-.73, .63], [.73, .63]]) add(M, new THREE.CylinderGeometry(.035, .035, 1.35, 12), gold, [x, 1.6, z]);
    const glass = new THREE.MeshStandardMaterial({ color: '#dbeafe', transparent: true, opacity: .1, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide });
    for (const [p, r, w] of [[[0, 1.6, .64], [0, 0, 0], 1.44], [[0, 1.6, -.64], [0, 0, 0], 1.44], [[.72, 1.6, 0], [0, Math.PI / 2, 0], 1.26], [[-.72, 1.6, 0], [0, Math.PI / 2, 0], 1.26]]) { const m = add(M, new THREE.PlaneGeometry(w, 1.32), glass, p, r, null, false); m.renderOrder = 5; m.userData.keep = true; }
    box(M, 1.6, .42, 1.4, purple, [0, 2.48, 0], [0, 0, 0], .06);
    { const s = tex(1024, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fb7185'); gr.addColorStop(1, '#e11d48'); x.fillStyle = gr; rr(x, 8, 8, w - 16, h - 16, 50); x.fill();
        x.fillStyle = '#ffffff'; x.font = '900 150px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#9f1239'; x.strokeText('LOST & FOUND', w / 2, h / 2 + 10); x.fillText('LOST & FOUND', w / 2, h / 2 + 10); });
      add(M, new THREE.PlaneGeometry(1.42, .34), new THREE.MeshStandardMaterial({ map: s, roughness: .5, emissive: '#ffffff', emissiveMap: s, emissiveIntensity: .35 }), [0, 2.48, .705], [0, 0, 0], null, false); }
    const bulbs = []; const bulbC = ['#fde047', '#f472b6', '#67e8f9'];
    for (let i = 0; i < 14; i++) { const x = -.74 + i * 1.48 / 13; for (const y of [2.3, 2.66]) { const b = add(M, new THREE.SphereGeometry(.026, 10, 8), new THREE.MeshStandardMaterial({ color: bulbC[i % 3], emissive: bulbC[i % 3], emissiveIntensity: 1.5 }), [x, y, .71], [0, 0, 0], null, false); b.userData.keep = true; bulbs.push(b); } }
    box(M, 1.44, .04, 1.26, std('#1e1b4b', { roughness: .6 }), [0, .93, 0], [0, 0, 0], .01);
    /* the chute (a see-through box in the front-right corner) */
    const chuteM = new THREE.MeshStandardMaterial({ color: '#c4b5fd', transparent: true, opacity: .28, roughness: .1, depthWrite: false, side: THREE.DoubleSide });
    for (const [p, r, w] of [[[.47, 1.15, .2], [0, 0, 0], .44], [[.25, 1.15, .42], [0, Math.PI / 2, 0], .44]]) { const m = add(M, new THREE.PlaneGeometry(w, .44), chuteM, p, r, null, false); m.renderOrder = 4; m.userData.keep = true; }
    add(M, new THREE.TorusGeometry(.012, .01, 4, 4), gold, [.47, 1.37, .42]); box(M, .46, .03, .03, gold, [.47, 1.37, .2], [0, 0, 0], .01); box(M, .03, .03, .46, gold, [.25, 1.37, .42], [0, 0, 0], .01);
    /* rails + claw */
    for (const z of [-.55, .55]) add(M, new THREE.BoxGeometry(1.36, .03, .04), std('#94a3b8', { metalness: .8, roughness: .3 }), [0, 2.24, z]);
    const bridge = group(M, [0, 2.22, 0]); add(bridge, new THREE.BoxGeometry(.05, .04, 1.14), std('#64748b', { metalness: .8, roughness: .3 }), [0, 0, 0]);
    const claw = group(M, [.47, 1.9, .42]); const trolley = add(M, new THREE.BoxGeometry(.1, .05, .1), std('#475569', { metalness: .7, roughness: .3 }), [.47, 2.2, .42]);
    const cable = add(M, new THREE.CylinderGeometry(.006, .006, 1, 6), std('#1f2937'), [.47, 2.05, .42]);
    add(claw, new THREE.CylinderGeometry(.06, .05, .08, 18), phy('#e5e7eb', { metalness: .9, roughness: .2 }), [0, 0, 0]); add(claw, new THREE.SphereGeometry(.035, 14, 10), gold, [0, -.045, 0]);
    const fingers = [0, 1, 2].map(k => { const a = k * Math.PI * 2 / 3, piv = group(claw, [Math.sin(a) * .045, -.05, Math.cos(a) * .045], [0, a, 0]), inner = group(piv);
      const fm = phy('#cbd5e1', { metalness: .9, roughness: .25 }); add(inner, new THREE.CapsuleGeometry(.012, .13, 4, 8), fm, [0, -.075, .02], [-.25, 0, 0]); add(inner, new THREE.CapsuleGeometry(.011, .06, 4, 8), fm, [0, -.16, .015], [.7, 0, 0]); inner.rotation.x = -.35; return inner; });
    M.traverse(m => { if (m.isMesh && (m.parent === claw || m.parent?.parent?.parent === claw || m === cable || m === trolley || m === flap || m === knob || m === btn)) m.userData.keep = true; });
    const HOME = V(.47, 1.88, .42);
    const fillers = []; [['#fb7185', -.55, .45], ['#38bdf8', .05, .45], ['#a3e635', -.25, -.5], ['#fbbf24', .3, -.05], ['#c084fc', -.6, -.05], ['#f472b6', .45, -.45]].forEach(([c, x, z], i) => {
      const b = group(M, [x, .95, z]); add(b, new THREE.SphereGeometry(.09, 18, 14), std(c, { roughness: .9 }), [0, .09, 0], [0, 0, 0], [1, .9, 1]);
      if (i % 2 === 0) { for (const s of [-1, 1]) { add(b, new THREE.SphereGeometry(.014, 8, 6), std('#0f172a'), [s * .03, .12, .08]); add(b, new THREE.SphereGeometry(.03, 10, 8), std(c), [s * .065, .17, 0]); } }
      fillers.push(b); });
    mergeStatic(M);

    /* the lost things in the machine (local machine coordinates) */
    const ITEMS = [musicBox(), pencilCase(), jacket(), tshirt(), doll(), ruler()];
    const PILE = [[-.42, .2, .25], [-.05, .22, -.1], [.12, -.32, .1], [-.42, -.28, -.15], [.18, .12, -.2], [-.15, -.5, -.25]];
    const IS = 1.35; ITEMS.forEach(it => { it.userData.h *= IS; it.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } }); });

    /* ---------- the owners ---------- */
    const SPOT = { mum: [.98, -1.55, -.35], grandpa: [1.97, -1.6, -.3], maya: [1.45, -.8, -.3], larry: [2.47, -.8, -.25], lulu: [3.07, -.85, -.3], rosa: [3.67, -.8, -.35] };
    const P = {}; PEOPLE.forEach(k => { const c = createCharacter(WH_CAST[k]()); const [x, z, ry] = SPOT[k]; c.root.position.set(x, 0, z); c.root.rotation.y = ry; sc.add(c.root); P[k] = c; c.home = V(x, 0, z); c.ry = ry; });
    { const g = P.grandpa, wm = std('#f5f5f4', { roughness: .9 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.026, .07, 4, 10), wm); m.position.set(s * .05, -.078, .245); m.rotation.set(0, s * .25, s * (Math.PI / 2 - .35)); g.head.add(m); } }
    const topMats = {}; PEOPLE.forEach(k => { const hex = new THREE.Color(WH_CAST[k]().top).getHex(), set = new Set(); P[k].root.traverse(m => { if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { if (mt.color && mt.color.getHex() === hex) set.add(mt); }); }); topMats[k] = [...set]; });
    const OWNER = ['mum', 'maya', 'grandpa', 'larry', 'lulu', 'rosa'];

    /* ---------- fx ---------- */
    const burst = bursts(sc); const bubs = {}; const say = (k, text, d = 2.2, bg) => { const key = k + text; let s = bubs[key]; if (!s) { s = bubbles(text, bg); sc.add(s); bubs[key] = s; }
      const g = G(), h = P[k].head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x - .05, h.y + .32 * (P[k].cfg.scale || 1), h.z); s.visible = true; P[k].say(Math.min(1.6, d * .6));
      if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return; } kill(s.scale); s.scale.set(.01, .01, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .3, ease: 'back.out(2)' }); later(() => g.to(s.scale, { x: .01, y: .01, duration: .2, onComplete: () => s.visible = false }), d * 1000); };
    function bubbles(text, bg) { return bubble(text, bg); }
    const notes = Array.from({ length: 8 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyph(i % 2 ? '♪' : '♫', ['#db2777', '#7c3aed', '#0284c7'][i % 3]), transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(.16); s.visible = false; sc.add(s); return s; });
    const hearts = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyph('♥', '#f43f5e'), transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(.14); s.visible = false; sc.add(s); return s; });
    const W = o => o.getWorldPosition(V(0, 0, 0));
    let party = 0, idle = false;
    const SHOT = { machine: [V(.3, 1.9, 1.6), V(.12, 1.4, -1.6), 42], group: [V(2.45, 2.25, 5.3), V(1.95, 1.2, -1.2), 46] };
    function camTo(pos, tgt, fov = 46, dur = 1.6) { const g = G(), v = world.view; if (!g) { v.pos.copy(pos); v.tgt.copy(tgt); v.fov = fov; return; }
      g.to(v.pos, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power2.inOut', overwrite: true }); g.to(v.tgt, { x: tgt.x, y: tgt.y, z: tgt.z, duration: dur, ease: 'power2.inOut', overwrite: true });
      g.to(v, { fov, shift: .3, duration: dur, ease: 'power2.inOut', overwrite: true }); }
    const shot = n => camTo(...SHOT[n]); let where = '';
    const ownerShot = k => { const c = P[k], s = c.cfg.scale || 1, t = c.home.clone().add(V(.35, .95 * s, 0)); where = k; camTo(t.clone().add(V(.75, .5, 3.4)), t, 44, 1.4); };

    /* ---------- state ---------- */
    let cur = -1, held = null;
    function home(it, i) { M.attach(it); const [x, z, ry] = PILE[i]; it.position.set(x, .95, z); it.rotation.set(0, ry, 0); it.scale.setScalar(IS); it.visible = true; }
    function resetPerson(k) { const c = P[k]; Object.values(c.bones).forEach(b => b && b.rotation && kill(b.rotation)); kill(c.rig.position); kill(c.rig.rotation); kill(c.root.position); kill(c.root.rotation);
      c.rig.position.set(0, 0, 0); c.rig.rotation.set(0, 0, 0); c.root.position.copy(c.home); c.root.rotation.set(0, c.ry, 0); c.setPose('rest'); c.expr && c.expr('happy'); c.lookAt(null);
      topMats[k].forEach(m => m.color.set(WH_CAST[k]().top)); }
    function reset() { clearLater(); burst.clear(); Object.values(bubs).forEach(s => { kill(s.scale); s.visible = false; }); [...notes, ...hearts].forEach(s => { kill(s.position); kill(s.material); s.visible = false; });
      [claw.position, bridge.position, trolley.position, cable.position, flap.rotation].forEach(kill); fingers.forEach(f => kill(f.rotation)); claw.position.copy(HOME); fingers.forEach(f => f.rotation.x = -.35); flap.rotation.x = 0;
      ITEMS.forEach((it, i) => { [it.position, it.rotation, it.scale].forEach(kill); home(it, i); const u = it.userData; if (u.lid) { kill(u.lid.rotation); u.lid.rotation.x = 0; kill(u.bal.position); kill(u.bal.rotation); u.bal.position.y = .06; }
        if (u.pens) u.pens.forEach(p => { kill(p.position); kill(p.rotation); p.visible = false; p.position.y = .06; p.rotation.set(0, 0, 0); }); if (u.arms) { kill(u.arms[1].rotation); u.arms[1].rotation.z = .4; } });
      PEOPLE.forEach(resetPerson); held = null; party = 0; idle = false; }

    /* the claw: fly over the thing, dive, grab, lift, bring it to the chute */
    function grab(i, then) { const g = G(), it = ITEMS[i], [x, z] = PILE[i], h = it.userData.h; held = it;
      if (!g) { claw.position.copy(HOME); claw.attach(it); it.position.set(0, -.16 - h, 0); then && then(); return; }
      where = 'machine'; shot('machine');
      const tl = g.timeline({ onComplete: () => then && then() });
      tl.call(() => sfx('whirr')).to(claw.position, { x, z, duration: 1.0, ease: 'power2.inOut' }).to(fingers.map(f => f.rotation), { x: -.75, duration: .3 }, '-=.2')
        .call(() => sfx('down')).to(claw.position, { y: .95 + h + .12, duration: .8, ease: 'power2.in' }).to(fingers.map(f => f.rotation), { x: .12, duration: .3 })
        .call(() => { claw.attach(it); sfx('clunk'); }).to(claw.position, { y: '+=.03', duration: .08, yoyo: true, repeat: 3 })
        .call(() => sfx('whirr')).to(claw.position, { y: HOME.y, duration: .9, ease: 'power2.out' }).to(claw.position, { x: HOME.x, z: HOME.z, duration: 1.0, ease: 'power2.inOut' })
        .to(it.rotation, { z: .12, duration: .35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '-=.4')
        .call(() => burst(W(it).add(V(0, h / 2, .1)), ['#fde047', '#ffffff', '#f472b6'], 16, { ring: true, spread: .35 })).call(() => { if (where === 'machine') { where = 'group'; shot('group'); } }); }
    function holdLocal(k, it) { const c = P[k], s = c.cfg.scale || 1, h = it.userData.h;
      if (it === ITEMS[5]) return { bone: c.bones.handR, p: V(0, -.05, .03), r: new THREE.Euler(1.15, 0, 0) };
      return { bone: c.bones.chest, p: V(0, -.03 - h / 2 / s, .27), r: new THREE.Euler(0, 0, 0) }; }
    function give(i, k, instant, then) { const g = G(), it = ITEMS[i], c = P[k], L = holdLocal(k, it), rest = it === ITEMS[5] ? { armR: [-.75, 0, -.2], elbowR: [-.6, 0, 0] } : HOLD;
      const settle = () => { L.bone.attach(it); it.position.copy(L.p); it.rotation.copy(L.r); it.scale.setScalar(IS / (c.cfg.scale || 1)); c.setPose(rest); };
      if (instant || !g) { settle(); if (k === 'grandpa') wearJacket(true); return; }
      sc.attach(it); const tl = g.timeline();
      tl.to(fingers.map(f => f.rotation), { x: -.75, duration: .25 }).call(() => sfx('drop'))
        .to(it.position, { y: .55, duration: .45, ease: 'power2.in' }).call(() => { sfx('clunk'); g.to(flap.rotation, { x: -1.1, duration: .2, yoyo: true, repeat: 1 }); it.position.set(MX + .47, .3, MZ + .7); })
        .to(fingers.map(f => f.rotation), { x: -.35, duration: .3 }, '<');
      later(() => { c.setPose(rest, .4); c.lookAt(it); sfx('whoosh'); ownerShot(k); const end = () => { c.root.updateMatrixWorld(true); const tmp = new THREE.Object3D(); L.bone.add(tmp); tmp.position.copy(L.p); tmp.updateMatrixWorld(true); const w = W(tmp); L.bone.remove(tmp); return w; };
        const e = end(), mid = V((it.position.x + e.x) / 2, Math.max(it.position.y, e.y) + (k === 'mum' || k === 'grandpa' ? 1.3 : .8), (it.position.z + e.z) / 2), st = it.position.clone(), o = { t: 0 };
        g.to(it.rotation, { y: '+=' + Math.PI * 2, duration: 1.1 }); { const q = IS / (c.cfg.scale || 1); g.to(it.scale, { x: q, y: q, z: q, duration: 1.1 }); }
        g.to(o, { t: 1, duration: 1.1, ease: 'power1.inOut', onUpdate: () => { const t = o.t, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), cc = t * t; it.position.set(st.x * a + mid.x * b + e.x * cc, st.y * a + mid.y * b + e.y * cc, st.z * a + mid.z * b + e.z * cc); },
          onComplete: () => { settle(); c.lookAt(null); sfx('catch'); burst(W(it), ['#fde047', '#ffffff', '#86efac'], 18, { spread: .4 }); then && then(); } }); }, 750); }
    function wearJacket(instant) { const it = ITEMS[2]; if (instant) { it.visible = false; topMats.grandpa.forEach(m => m.color.set('#a16207')); P.grandpa.setPose('rest'); return; }
      const g = G(); burst(W(it), ['#fde68a', '#ffffff', '#fbbf24'], 26, { spread: .5 }); sfx('poof'); g.to(it.scale, { x: .01, y: .01, z: .01, duration: .3, onComplete: () => { it.visible = false; } });
      topMats.grandpa.forEach(m => { const c = new THREE.Color('#a16207'); g.to(m.color, { r: c.r, g: c.g, b: c.b, duration: .4 }); }); P.grandpa.setPose('rest', .4); }
    /* the funny bit for every owner */
    const GAG = [
      () => { const g = G(), u = ITEMS[0].userData; g.to(u.lid.rotation, { x: -1.9, duration: .5, ease: 'back.out(2)' }); g.to(u.bal.position, { y: .15, duration: .6, delay: .2 }); g.to(u.bal.rotation, { y: Math.PI * 8, duration: 4, delay: .3, ease: 'none' });
        sfx('musicbox'); say('mum', 'My musical box!', 2.4, '#fdf2f8'); later(() => P.mum.act('dance'), 600);
        notes.forEach((s, i) => later(() => { const p = W(ITEMS[0]); s.visible = true; s.position.copy(p).add(V(rnd(-.1, .1), .2, .05)); s.material.opacity = 1; g.to(s.position, { y: '+=.9', x: '+=' + rnd(-.3, .3), duration: 1.8 }); g.to(s.material, { opacity: 0, duration: 1.8, ease: 'power2.in', onComplete: () => s.visible = false }); }, 300 + i * 320)); },
      () => { const g = G(), u = ITEMS[1].userData; sfx('boing'); say('maya', 'My pencil case!', 2.4, '#f5f3ff'); P.maya.act('cheer');
        u.pens.forEach((p, i) => { p.visible = true; p.position.y = .06; g.to(p.position, { y: .35 + (i % 3) * .07, duration: .45, delay: i * .08, ease: 'power2.out', yoyo: true, repeat: 1, repeatDelay: .5 }); g.to(p.rotation, { y: Math.PI * 4, duration: 1.4, delay: i * .08, onComplete: () => { p.visible = false; } }); }); },
      () => { say('grandpa', 'My jacket! Thank you!', 2.6, '#fef3c7'); later(() => wearJacket(false), 900); later(() => P.grandpa.act('dance'), 1400); },
      () => { const g = G(), it = ITEMS[3], c = P.larry; say('larry', 'My T-shirt! Cool!', 2.4, '#ffedd5'); sfx('whoosh');
        c.bones.handR.attach(it); g.to(c.bones.armR.rotation, { x: -.3, z: -2.7, duration: .35 }); g.to(c.bones.elbowR.rotation, { x: 0, duration: .35 }); g.to(it.position, { x: 0, y: -.05, z: 0, duration: .35 });
        g.to(it.rotation, { y: '+=' + Math.PI * 6, duration: 1.8, delay: .35, ease: 'power1.inOut' }); later(() => c.act('jump'), 400);
        later(() => { c.setPose(HOLD, .4); const L = holdLocal('larry', it); later(() => { L.bone.attach(it); g.to(it.position, { x: L.p.x, y: L.p.y, z: L.p.z, duration: .3 }); g.to(it.rotation, { x: 0, y: 0, z: 0, duration: .3 }); }, 50); }, 2400); },
      () => { const g = G(), u = ITEMS[4].userData, c = P.lulu; say('lulu', 'My doll! I love her!', 2.6, '#fce7f3'); sfx('aww');
        g.to(c.rig.rotation, { z: .12, duration: .35, yoyo: true, repeat: 5, ease: 'sine.inOut' }); g.to(u.arms[1].rotation, { z: 2.4, duration: .3, delay: .5 }); g.to(u.arms[1].rotation, { z: 1.9, duration: .2, delay: .8, yoyo: true, repeat: 5 });
        later(() => g.to(u.arms[1].rotation, { z: .4, duration: .3 }), 2600);
        hearts.forEach((s, i) => later(() => { const p = W(ITEMS[4]); s.visible = true; s.position.copy(p).add(V(rnd(-.12, .12), .25, .1)); s.material.opacity = 1; g.to(s.position, { y: '+=.7', duration: 1.5 }); g.to(s.material, { opacity: 0, duration: 1.5, ease: 'power2.in', onComplete: () => s.visible = false }); }, 200 + i * 260)); },
      () => { const g = G(), c = P.rosa; say('rosa', 'My ruler! Magic!', 2.4, '#fee2e2'); g.to(c.bones.armR.rotation, { x: -1.5, z: .1, duration: .35 }); g.to(c.bones.elbowR.rotation, { x: -.1, duration: .35 });
        later(() => { sfx('magic'); party = 3.5; const tip = W(ITEMS[5]); for (let i = 0; i < 5; i++) later(() => burst(V(MX + rnd(-.6, .6), rnd(1.2, 2.6), MZ + .7), ['#fde047', '#f472b6', '#67e8f9', '#a3e635'], 14, { ring: true, spread: .35 }), i * 220); burst(tip, ['#fde047', '#ffffff'], 20, { spread: .3 }); }, 500);
        later(() => c.setPose({ armR: [-.75, 0, -.2], elbowR: [-.6, 0, 0] }, .4), 2200); }
    ];
    const cams = { cover: { pos: V(2.2, 2.2, 5.4), tgt: V(1.7, 1.3, -1.4), fov: 46, shift: .24 }, rule: { pos: V(3.0, 1.75, 3.9), tgt: V(2.5, 1.15, -1.2), fov: 46, shift: .3 },
      game: { pos: V(2.45, 2.25, 5.3), tgt: V(1.95, 1.2, -1.2), fov: 46, shift: .3 }, final: { pos: V(2.45, 2.25, 5.3), tgt: V(1.95, 1.2, -1.2), fov: 46, shift: .3 } };
    return { scene: sc, exposure: .85, bloom: { strength: .2, radius: .5, threshold: 1.6 }, grade: { vig: .25, tint: '#fffdf8', sat: 1.2 }, cams, people: P,
      mode(m) { reset(); cur = -1; where = ''; if (m === 'cover') idle = true;
        if (m === 'final') { ITEMS.forEach((it, i) => give(i, OWNER[i], true)); later(() => PEOPLE.forEach((k, j) => later(() => P[k].act(j % 2 ? 'cheer' : 'dance'), j * 180)), 1200); party = 99;
          later(() => { for (let i = 0; i < 6; i++) later(() => burst(V(rnd(.5, 3.5), rnd(2.2, 3), -1.5), ['#f472b6', '#fde047', '#67e8f9'], 20, { ring: true, spread: .6 }), i * 380); }, 1800); } },
      /* the app: task i (0 = the example), done = which things are already returned */
      task(i, done) { reset(); cur = i; done.forEach((d, j) => { if (d && j !== i) give(j, OWNER[j], true); });
        if (done[i]) { give(i, OWNER[i], true); where = 'group'; shot('group'); later(() => P[OWNER[i]].act('wave'), 500); } else later(() => grab(i), 400); },
      intro() { PEOPLE.forEach((k, j) => later(() => { say(k, ({ mum: 'Mum', grandpa: 'Grandpa', maya: 'Maya', larry: 'Larry', lulu: 'Lulu', rosa: 'Rose' })[k], 2.0, '#fef9c3'); P[k].act('wave'); }, 300 + j * 650)); },
      who(k, ok) { const c = P[k]; if (where !== 'group') { where = 'group'; shot('group'); } if (ok) { say(k, "That's mine!", 2.0, '#dcfce7'); c.act('wave'); } else { say(k, "No, it isn't mine!", 2.0, '#fee2e2'); c.act('shake'); } },
      buzz() { const g = G(); sfx('buzz'); g && g.to(claw.position, { x: '+=.04', duration: .06, yoyo: true, repeat: 5 }); },
      right(i, then) { const k = OWNER[i]; give(i, k, false, () => { GAG[i](); later(() => then && then(), 2600); }); },
      update(dt, t) { PEOPLE.forEach(k => P[k].update(dt, t)); if (party > 0) party -= dt;
        bulbs.forEach((b, i) => { const on = party > 0 ? (Math.floor(t * 8 + i) % 3 === 0) : (Math.sin(t * 3 + i * .6) > 0); b.material.emissiveIntensity = on ? 2.6 : .5; if (party > 0) b.material.emissive.set(bulbC[(i + Math.floor(t * 6)) % 3]); });
        btn.material.emissiveIntensity = 1 + Math.sin(t * 5) * .6;
        if (idle) { claw.position.x = HOME.x - .35 + Math.sin(t * .6) * .35; claw.position.z = Math.cos(t * .45) * .35; }
        bridge.position.x = claw.position.x; trolley.position.set(claw.position.x, 2.2, claw.position.z); const top = 2.18, y = claw.position.y + .04; cable.position.set(claw.position.x, (top + y) / 2, claw.position.z); cable.scale.y = Math.max(.01, top - y);
        knob.position.x = -.35 + (claw.position.x - HOME.x) * .05; fillers.forEach((f, i) => f.rotation.y = Math.sin(t * .5 + i) * .1); }
    };
  }
};
