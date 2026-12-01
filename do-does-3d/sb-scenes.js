/* "some / any" (Spotlight 4, Modular Test 3A, ex. 3) — a sunny day at home: Mum and Dad drive off for the weekend,
   Max stays with Robo-Nanny (a robot in a frilly cap and an apron) and Rex the dog.
   A bright house with a glass wall, a garden with a pool, trees and flowers; every answer plays a little gag. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createRobot, makeApple } from './rig.js';
import { createDog } from './dog.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, srand, tex, woodTex, tileTex, wallTex, grassTex, stoneTex, GLOW, textTex, std, phy, emis, add, box, group, kid, sunLight, addSky, plant, bookshelf, wallClock } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const keepAll = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const kill = o => G() && G().killTweensOf(o);

/* ---------- speech bubbles + sparkles ---------- */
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
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0017; s.userData.sy = c.height * .0017; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .36), h.z + (o.dz ?? 0));
    const k = o.k || 1;
    if (!g) { s.scale.set(s.userData.sx * k, s.userData.sy * k, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx * k, y: s.userData.sy * k, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { kill(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 70) {
  const mk = a => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: a ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; sc.add(s); return s; });
  const P = { s: mk(true), d: mk(false) }, K = { s: 0, d: 0 };
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return; const kind = o.drop ? 'd' : 's';
    for (let i = 0; i < cnt; i++) { const s = P[kind][K[kind]++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .08);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .3, d = o.dur || .9;
      g.to(s.position, { x: at.x + rnd(-sp, sp) + (o.dx || 0), y: at.y + rnd(o.fall ? -.5 : .05, o.up ?? .5), z: at.z + rnd(-sp, sp) * .6 + (o.dz || 0), duration: d, ease: o.fall ? 'power1.in' : 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => [...P.s, ...P.d].forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn;
}

/* ---------- textures ---------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const roofTex = () => tex(512, 512, (x, w, h) => { const rows = 8, cols = 6;
  for (let r = 0; r < rows; r++) for (let c = -1; c < cols + 1; c++) { const X = c * w / cols + (r % 2) * w / cols / 2, Y = r * h / rows;
    x.fillStyle = ['#e76f51', '#e9785a', '#d9603f'][(r * 7 + c * 3) % 3]; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + w / cols - 4, Y); x.lineTo(X + w / cols - 4, Y + h / rows * .7); x.quadraticCurveTo(X + w / cols / 2, Y + h / rows * 1.08, X, Y + h / rows * .7); x.closePath(); x.fill();
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X, Y + h / rows * .62, w / cols - 4, 5); } }, [5, 3]);
const stripeTex = (cols, n = 8, rep = [1, 1]) => tex(256, 256, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(i * w / n, 0, w / n + 1, h); } }, rep);
const rainbowRug = () => canvasTex(512, 512, (x) => { const C = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa', '#f472b6', '#fef3c7'];
  for (let i = 0; i < C.length; i++) { x.fillStyle = C[i]; x.beginPath(); x.arc(256, 256, 256 - i * 30, 0, 7); x.fill(); } });
const waterTex = () => tex(256, 256, (x, w, h) => { x.fillStyle = '#22b8e6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 3;
  for (let i = 0; i < 26; i++) { x.beginPath(); const X = Math.random() * w, Y = Math.random() * h; x.moveTo(X, Y); x.bezierCurveTo(X + 20, Y - 12, X + 40, Y + 12, X + 60, Y); x.stroke(); } }, [3, 2]);
const glassTex = () => canvasTex(256, 512, (x, w, h) => { x.fillStyle = 'rgba(220,240,255,.10)'; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.22)'; x.save(); x.translate(w * .2, 0); x.rotate(.35); x.fillRect(0, -40, 30, h * 1.4); x.fillRect(48, -40, 10, h * 1.4); x.restore(); });
const pennePat = () => tex(256, 256, (x, w, h) => { x.fillStyle = '#eab308'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { x.save(); x.translate(Math.random() * w, Math.random() * h); x.rotate(Math.random() * 7); x.fillStyle = ['#fde047', '#facc15', '#fbbf24'][i % 3]; x.fillRect(-20, -7, 40, 14); x.fillStyle = 'rgba(120,80,0,.35)'; x.fillRect(-20, -7, 40, 3); x.restore(); } }, [3, 2]);
const drawingTex = () => canvasTex(512, 384, (x, w, h) => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, w, h); x.lineWidth = 8; x.lineCap = 'round';
  x.fillStyle = '#facc15'; x.beginPath(); x.arc(430, 70, 40, 0, 7); x.fill(); x.strokeStyle = '#facc15'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(430 + Math.cos(i) * 52, 70 + Math.sin(i) * 52); x.lineTo(430 + Math.cos(i) * 72, 70 + Math.sin(i) * 72); x.stroke(); }
  const fig = (X, s, col) => { x.strokeStyle = '#1e293b'; x.beginPath(); x.arc(X, 330 - 150 * s, 24 * s, 0, 7); x.stroke(); x.strokeStyle = col; x.beginPath(); x.moveTo(X, 330 - 126 * s); x.lineTo(X, 330 - 50 * s); x.moveTo(X - 40 * s, 330 - 100 * s); x.lineTo(X + 40 * s, 330 - 100 * s); x.moveTo(X, 330 - 50 * s); x.lineTo(X - 25 * s, 330); x.moveTo(X, 330 - 50 * s); x.lineTo(X + 25 * s, 330); x.stroke(); };
  fig(110, 1.3, '#0ea5e9'); fig(200, 1.25, '#ec4899'); fig(290, .9, '#f97316'); x.strokeStyle = '#64748b'; x.strokeRect(340, 210, 70, 70); x.fillStyle = '#38bdf8'; x.fillRect(352, 225, 16, 12); x.fillRect(382, 225, 16, 12);
  x.fillStyle = '#e11d48'; x.font = 'bold 40px "Baloo 2", sans-serif'; x.fillText('MY FAMILY', 40, 60); });

/* ---------- the robot nanny: frilly cap, apron with a heart (a little door!), a face screen that shows emotions ---------- */
const FACES = {};
function faceTex(kind) { if (FACES[kind]) return FACES[kind];
  const t = canvasTex(340, 220, (x, w, h) => { const glow = c => { x.shadowColor = c; x.shadowBlur = 16; x.fillStyle = c; x.strokeStyle = c; };
    if (kind !== 'splat') { x.fillStyle = '#0f172a'; rr(x, 0, 0, w, h, 26); x.fill(); }
    x.lineWidth = 14; x.lineCap = 'round'; x.lineJoin = 'round';
    const heart = (X, Y, s) => { x.beginPath(); x.moveTo(X, Y + s * .9); x.bezierCurveTo(X - s * 1.6, Y - s * .2, X - s * .7, Y - s * 1.3, X, Y - s * .45); x.bezierCurveTo(X + s * .7, Y - s * 1.3, X + s * 1.6, Y - s * .2, X, Y + s * .9); x.fill(); };
    if (kind === 'hearts') { glow('#fb7185'); heart(105, 95, 42); heart(235, 95, 42); x.beginPath(); x.arc(170, 150, 34, .2, Math.PI - .2); x.stroke(); }
    else if (kind === 'dizzy') { glow('#a5f3fc'); for (const X of [100, 240]) { x.beginPath(); for (let a = 0; a < 14; a += .2) x.lineTo(X + Math.cos(a) * a * 3.4, 90 + Math.sin(a) * a * 3.4); x.lineWidth = 8; x.stroke(); } x.lineWidth = 12; x.beginPath(); x.moveTo(125, 170); for (let i = 0; i <= 6; i++) x.lineTo(125 + i * 15, 170 + (i % 2 ? -12 : 0)); x.stroke(); }
    else if (kind === 'sad') { glow('#7dd3fc'); x.beginPath(); x.moveTo(70, 80); x.lineTo(130, 100); x.moveTo(270, 80); x.lineTo(210, 100); x.stroke(); x.beginPath(); x.arc(170, 195, 40, Math.PI + .5, -.5); x.stroke(); glow('#38bdf8'); x.beginPath(); x.ellipse(118, 140, 9, 15, 0, 0, 7); x.fill(); }
    else if (kind === 'q') { glow('#fde047'); x.font = '900 120px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 105, 105); x.fillText('?', 235, 105); }
    else if (kind === 'scan') { glow('#f43f5e'); x.beginPath(); x.arc(105, 95, 38, 0, 7); x.stroke(); x.beginPath(); x.arc(235, 95, 38, 0, 7); x.stroke(); x.beginPath(); x.arc(105, 95, 12, 0, 7); x.fill(); x.beginPath(); x.arc(235, 95, 12, 0, 7); x.fill(); x.font = '900 40px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.fillText('SCAN…', 170, 190); }
    else if (kind === 'wow') { glow('#7dd3fc'); x.beginPath(); x.arc(105, 90, 34, 0, 7); x.stroke(); x.beginPath(); x.arc(235, 90, 34, 0, 7); x.stroke(); x.beginPath(); x.ellipse(170, 170, 22, 28, 0, 0, 7); x.stroke(); }
    else if (kind === 'zero') { glow('#fda4af'); x.font = '900 64px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0 🍫', 170, 80); x.beginPath(); x.arc(170, 205, 36, Math.PI + .5, -.5); x.stroke(); }
    else if (kind === 'splat') { for (let i = 0; i < 9; i++) { x.fillStyle = ['#fb923c', '#f97316', '#fdba74'][i % 3]; const X = 40 + Math.random() * 260, Y = 30 + Math.random() * 160, R = 14 + Math.random() * 26; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill();
        for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(X + Math.cos(k * 1.3) * R * 1.5, Y + Math.sin(k * 1.3) * R * 1.5, R * .25, 0, 7); x.fill(); } } x.fillStyle = 'rgba(253,186,116,.85)'; for (let i = 0; i < 6; i++) x.fillRect(60 + i * 45, 120, 10, 60 + Math.random() * 40); }
    else if (kind === 'wink') { glow('#7dd3fc'); x.beginPath(); x.ellipse(105, 95, 18, 30, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(205, 100); x.quadraticCurveTo(235, 75, 265, 100); x.stroke(); x.beginPath(); x.arc(170, 140, 40, .3, Math.PI - .3); x.stroke(); } });
  FACES[kind] = t; return t; }

export function makeNanny() {
  const bot = createRobot({ color: '#f1f5f9' }); bot.root.scale.setScalar(1.55);
  const arms = bot.rig.children.filter(c => c.isGroup && c !== bot.head && Math.abs(Math.abs(c.position.x) - .25) < .01);
  const white = std('#ffffff', { roughness: .7 }), pink = phy('#f472b6', { roughness: .45, clearcoat: .5 }), rose = std('#fbcfe8', { roughness: .7 });
  // frilly cap with a bow (the antenna light peeks out of the top)
  const cap = group(bot.head, [0, .16, 0]); add(cap, new THREE.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), white, [0, -.005, 0], [0, 0, 0], [1.08, .5, .95]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(cap, new THREE.SphereGeometry(.038, 10, 8), white, [Math.cos(a) * .215, .0, Math.sin(a) * .2], [0, 0, 0], [1, .7, 1]); }
  const bow = group(cap, [0, .085, .14]); for (const s of [-1, 1]) add(bow, new THREE.ConeGeometry(.045, .1, 14), pink, [s * .05, 0, 0], [0, 0, s * Math.PI / 2]); add(bow, new THREE.SphereGeometry(.025, 12, 10), pink, [0, 0, .005]);
  // apron: a frilly skirt + a bib with a heart — the bib is a little door into the robot's tummy
  add(bot.rig, new THREE.CylinderGeometry(.215, .25, .16, 28, 1, true), phy('#f9a8d4', { roughness: .6, side: THREE.DoubleSide }), [0, .27, 0], [0, 0, 0], [1, 1, .9]);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(bot.rig, new THREE.SphereGeometry(.03, 8, 6), white, [Math.cos(a) * .25, .19, Math.sin(a) * .225], [0, 0, 0], [1, .6, 1]); }
  const hole = add(bot.rig, new THREE.CircleGeometry(.085, 24), std('#0b1020', { roughness: .9 }), [0, .47, .168], [0, 0, 0], null, false);
  const glowIn = add(bot.rig, new THREE.CircleGeometry(.07, 24), new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0 }), [0, .47, .17], [0, 0, 0], null, false);
  const door = group(bot.rig, [-.1, .47, .178]);
  const heartShape = (() => { const s = new THREE.Shape(), k = .055; s.moveTo(0, -k * 1.1); s.bezierCurveTo(-k * 1.9, k * .1, -k * .9, k * 1.5, 0, k * .55); s.bezierCurveTo(k * .9, k * 1.5, k * 1.9, k * .1, 0, -k * 1.1); return s; })();
  box(door, .2, .2, .02, rose, [.1, 0, 0], [0, 0, 0], .03);
  add(door, new THREE.ExtrudeGeometry(heartShape, { depth: .012, bevelEnabled: false }), pink, [.1, 0, .008]);
  for (const s of [-1, 1]) add(bot.rig, new THREE.CylinderGeometry(.006, .006, .3, 6), rose, [s * .12, .66, .1], [.5, 0, -s * .5]);
  // what's inside the tummy: only a battery and a screwdriver
  const inside = group(bot.rig, [0, .47, .17]); inside.visible = false;
  const batt = group(inside, [-.03, 0, .02], [0, 0, .35]); add(batt, new THREE.CylinderGeometry(.022, .022, .09, 16), phy('#16a34a', { clearcoat: .8 }), [0, 0, 0]); add(batt, new THREE.CylinderGeometry(.022, .022, .03, 16), std('#111827'), [0, -.03, 0]); add(batt, new THREE.CylinderGeometry(.008, .008, .012, 10), std('#cbd5e1', { metalness: 1, roughness: .2 }), [0, .05, 0]);
  const drv = group(inside, [.035, -.01, .02], [0, 0, -.6]); add(drv, new THREE.CylinderGeometry(.014, .016, .05, 10), phy('#ef4444', { clearcoat: .8 }), [0, -.02, 0]); add(drv, new THREE.CylinderGeometry(.004, .004, .07, 6), std('#cbd5e1', { metalness: 1, roughness: .2 }), [0, .04, 0]);
  // face screen with expressions
  const face = add(bot.head, new THREE.PlaneGeometry(.34, .22), new THREE.MeshBasicMaterial({ map: faceTex('hearts'), transparent: true, toneMapped: false }), [0, 0, .222], [0, 0, 0], null, false); face.visible = false;
  const setFace = k => { if (!k) { face.visible = false; return; } face.material.map = faceTex(k); face.material.needsUpdate = true; face.visible = true; };
  keepAll(bot.root); hole.userData.keep = true;
  return { bot, arms, cap, door, inside, glowIn, face, setFace, root: bot.root, head: bot.head };
}

/* a quick portrait of the nanny for the chat avatars */
export function renderNanny(size = 256) {
  try { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size, size); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    const sc = new THREE.Scene(), n = makeNanny(); sc.add(n.root); n.setFace('wink'); n.root.rotation.y = -.2; sc.add(new THREE.HemisphereLight('#ffffff', '#c4b5fd', 1.6)); const k = new THREE.DirectionalLight('#ffffff', 2.4); k.position.set(1, 2, 3); sc.add(k);
    const cam = new THREE.PerspectiveCamera(26, 1, .1, 20); cam.position.set(.3, 1.45, 2.2); cam.lookAt(0, 1.27, 0); r.setClearColor(0, 0); r.render(sc, cam);
    const url = r.domElement.toDataURL('image/png'); r.dispose(); r.forceContextLoss?.(); return url; } catch (e) { return ''; } }

/* ---------- props ---------- */
function makeMilk() { const g = new THREE.Group(); const t = textTex(['MILK'], { w: 256, h: 256, bg: '#ffffff', ink: '#2563eb', font: 'bold 70px sans-serif', frame: '#60a5fa' });
  box(g, .1, .17, .1, std('#ffffff', { map: t, roughness: .5 }), [0, .085, 0], [0, 0, 0], .01); const roof = new THREE.Shape(L2([[-.05, 0], [.05, 0], [0, .05]]));
  add(g, new THREE.ExtrudeGeometry(roof, { depth: .1, bevelEnabled: false }), std('#60a5fa'), [0, .17, -.05]); return keepAll(g); }
function makeBowl(col, label) { const g = new THREE.Group(); add(g, new THREE.LatheGeometry(L2([[0, 0], [.08, 0], [.12, .02], [.15, .08], [.145, .085]]), 28), phy(col, { roughness: .3, clearcoat: .8, side: THREE.DoubleSide }), [0, 0, 0]);
  const fill = add(g, new THREE.CircleGeometry(.13, 24), std('#ffffff', { roughness: .2 }), [0, .01, 0], [-Math.PI / 2, 0, 0], null, false); fill.visible = false; g.userData.fill = fill;
  if (label) add(g, new THREE.PlaneGeometry(.12, .045), std('#ffffff', { map: textTex([label], { w: 256, h: 96, bg: col, ink: '#ffffff', font: 'bold 70px sans-serif', frame: null }), transparent: true }), [0, .05, .135], [-.35, 0, 0], null, false);
  return keepAll(g); }
function makeGlass(h = .15) { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.045, .04, h, 20, 1, true), phy('#e0f2fe', { transparent: true, opacity: .3, roughness: .05, side: THREE.DoubleSide, depthWrite: false }), [0, h / 2, 0]).renderOrder = 4;
  const fill = add(g, new THREE.CylinderGeometry(.041, .038, 1, 20), phy('#fb923c', { transparent: true, opacity: .85, roughness: .1 }), [0, .004, 0]); fill.geometry.translate(0, .5, 0); fill.scale.y = .001; g.userData.fill = fill; return keepAll(g); }
function makeCup() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.045, .036, .11, 20), phy('#38bdf8', { roughness: .3, clearcoat: .8 }), [0, .055, 0]);
  add(g, new THREE.TorusGeometry(.045, .006, 6, 20), phy('#0284c7'), [0, .11, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.CylinderGeometry(.005, .005, .14, 6), std('#f472b6'), [.015, .12, 0], [0, 0, -.25]); return keepAll(g); }
function makeOrange(r = .045) { const g = new THREE.Group(); add(g, new THREE.SphereGeometry(r, 18, 14), phy('#f97316', { roughness: .55, clearcoat: .3 }), [0, r, 0]); add(g, new THREE.SphereGeometry(r * .3, 8, 6), std('#65a30d'), [0, r * 1.95, 0], [0, 0, 0], [1, .4, 1]); return keepAll(g); }
function makeJuicer() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.11, .1, .05, 24), phy('#a3e635', { roughness: .3, clearcoat: .7 }), [0, .025, 0]);
  add(g, new THREE.ConeGeometry(.06, .09, 16), phy('#fef9c3', { roughness: .3 }), [0, .095, 0]); for (let i = 0; i < 8; i++) add(g, new THREE.BoxGeometry(.005, .07, .03), std('#fde68a'), [Math.cos(i * .8) * .028, .09, Math.sin(i * .8) * .028], [0, -i * .8, .55]); return keepAll(g); }
function makeSteak() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.2, .17, .025, 32), std('#ffffff', { roughness: .3 }), [0, .012, 0]);
  const meat = new THREE.Shape(); meat.moveTo(-.12, 0); meat.bezierCurveTo(-.13, .1, .05, .12, .12, .06); meat.bezierCurveTo(.16, .0, .1, -.09, 0, -.08); meat.bezierCurveTo(-.08, -.08, -.11, -.05, -.12, 0);
  add(g, new THREE.ExtrudeGeometry(meat, { depth: .04, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 3 }), phy('#9a3412', { roughness: .45, clearcoat: .5 }), [0, .045, 0], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(.18, .006, .012), std('#431407'), [-.01, .09, -.04 + i * .04], [0, .5, 0], null, false);
  add(g, new THREE.SphereGeometry(.03, 10, 8), std('#16a34a'), [.13, .04, .08], [0, 0, 0], [1, .5, 1.3]); return keepAll(g); }
function makeSack() { const g = new THREE.Group(); const m = std('#b08850', { roughness: 1, map: tex(128, 128, (x, w, h) => { x.fillStyle = '#b08850'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(80,50,20,.35)'; for (let i = 0; i < w; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, [3, 3]) });
  add(g, new THREE.LatheGeometry(L2([[0, 0], [.17, .01], [.21, .12], [.19, .3], [.1, .38], [.06, .42], [.1, .48], [0, .49]]), 24), m, [0, 0, 0]);
  add(g, new THREE.TorusGeometry(.065, .012, 8, 20), std('#7c2d12'), [0, .42, 0], [Math.PI / 2, 0, 0]);
  add(g, new THREE.PlaneGeometry(.2, .1), std('#ffffff', { map: textTex(['POTATOES'], { w: 512, h: 256, bg: '#b08850', ink: '#3f2a12', font: 'bold 96px sans-serif', frame: null }) }), [0, .2, .205], [-.05, 0, 0], null, false);
  return keepAll(g); }
function makeSock() { const g = new THREE.Group(), m = std('#ffffff', { map: stripeTex(['#ef4444', '#ffffff', '#3b82f6', '#ffffff'], 8, [1, 2]) });
  add(g, new THREE.CapsuleGeometry(.035, .14, 6, 12), m, [0, .09, 0]); add(g, new THREE.CapsuleGeometry(.034, .07, 6, 12), m, [0, -.005, .045], [Math.PI / 2, 0, 0]); return keepAll(g); }
function makePotato() { const g = new THREE.Group(); add(g, new THREE.SphereGeometry(.045, 12, 10), std('#c8a165', { roughness: .95 }), [0, .035, 0], [rnd(0, 3), rnd(0, 3), 0], [1.35, .85, 1]); return keepAll(g); }
function makeDogBed() { const g = new THREE.Group(); add(g, new THREE.TorusGeometry(.36, .1, 12, 32), phy('#ef4444', { roughness: .7, sheen: 1, sheenColor: new THREE.Color('#fecaca') }), [0, .09, 0], [Math.PI / 2, 0, 0], [1, 1, .9]);
  add(g, new THREE.CylinderGeometry(.34, .34, .07, 28), std('#fde68a', { roughness: .9 }), [0, .04, 0]);
  add(g, new THREE.PlaneGeometry(.22, .1), std('#ffffff', { map: textTex(['REX'], { w: 256, h: 128, bg: '#ef4444', ink: '#ffffff', font: 'bold 90px sans-serif', frame: null }) }), [0, .13, .46], [0, 0, 0], null, false);
  return keepAll(g); }
function makeCrisps() { const g = new THREE.Group(); add(g, new THREE.LatheGeometry(L2([[0, 0], [.09, 0], [.15, .03], [.18, .09], [.175, .095]]), 28), phy('#38bdf8', { roughness: .3, clearcoat: .8, side: THREE.DoubleSide }), [0, 0, 0]);
  for (let i = 0; i < 4; i++) add(g, new THREE.BoxGeometry(.018, .004, .014), std('#fbbf24'), [rnd(-.07, .07), .012, rnd(-.07, .07)], [0, rnd(0, 3), 0], null, false); return keepAll(g); }
function makeDetective() { const g = new THREE.Group(), m = std('#ffffff', { map: tex(128, 128, (x, w, h) => { x.fillStyle = '#a16207'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(66,32,6,.55)'; for (let i = 0; i < 8; i++) { x.fillRect(i * 16, 0, 5, h); x.fillRect(0, i * 16, w, 5); } }, [3, 2]), roughness: .9 });
  add(g, new THREE.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, 0, 0], [0, 0, 0], [1.1, .7, 1.05]);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.13, .13, .015, 20, 1, false, 0, Math.PI), m, [0, .005, s * .17], [0, s > 0 ? Math.PI / 2 : -Math.PI / 2, s * .35]);
  add(g, new THREE.SphereGeometry(.025, 10, 8), m, [0, .14, 0]); return keepAll(g); }
function makeMagnifier() { const g = new THREE.Group(); add(g, new THREE.TorusGeometry(.07, .012, 10, 28), phy('#facc15', { metalness: .8, roughness: .25 }), [0, .1, 0]);
  add(g, new THREE.CircleGeometry(.07, 28), phy('#bae6fd', { transparent: true, opacity: .35, roughness: .05 }), [0, .1, 0], [0, 0, 0], null, false); add(g, new THREE.CylinderGeometry(.012, .014, .12, 10), phy('#7c2d12', { clearcoat: .5 }), [0, -.03, 0]); return keepAll(g); }
function makeSuitcase(col) { const g = new THREE.Group(); box(g, .42, .55, .2, phy(col, { roughness: .35, clearcoat: .7 }), [0, .3, 0], [0, 0, 0], .04); add(g, new THREE.TorusGeometry(.06, .012, 8, 16, Math.PI), std('#1e293b'), [0, .58, 0]);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.025, .025, .03, 12), std('#111827'), [s * .15, .025, 0], [0, 0, Math.PI / 2]); return keepAll(g); }
function makeDuck() { const g = new THREE.Group(), y = phy('#facc15', { roughness: .3, clearcoat: 1 }); add(g, new THREE.SphereGeometry(.16, 20, 14), y, [0, .08, 0], [0, 0, 0], [1.25, .8, 1]); add(g, new THREE.SphereGeometry(.09, 18, 12), y, [.13, .2, 0]);
  add(g, new THREE.ConeGeometry(.04, .09, 12), phy('#f97316', { roughness: .3 }), [.23, .19, 0], [0, 0, -Math.PI / 2], [1, 1, .6]); for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(.015, 8, 6), std('#111827'), [.19, .23, s * .045]);
  add(g, new THREE.ConeGeometry(.06, .1, 10), y, [-.2, .16, 0], [0, 0, .9]); return keepAll(g); }

/* a cheerful family car with a surfboard on the roof */
function makeCar() {
  const g = new THREE.Group(), paint = phy('#14b8a6', { roughness: .25, clearcoat: 1, clearcoatRoughness: .1, metalness: .2 }), dark = std('#111827', { roughness: .6 }), chrome = phy('#e2e8f0', { metalness: 1, roughness: .2 });
  const glass = phy('#1e3a5f', { roughness: .05, metalness: .3, clearcoat: 1 });
  box(g, 1.8, .55, 3.6, paint, [0, .62, 0], [0, 0, 0], .2); box(g, 1.6, .55, 1.9, paint, [0, 1.1, -.25], [0, 0, 0], .22);
  box(g, 1.62, .4, 1.6, glass, [0, 1.12, -.25], [0, 0, 0], .12); box(g, 1.4, .42, 1.94, glass, [0, 1.12, -.25], [0, 0, 0], .12);
  box(g, 1.84, .12, 3.7, dark, [0, .4, 0], [0, 0, 0], .05);
  for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(.1, 16, 12), emis('#fef9c3', 1.6), [s * .62, .7, 1.8], [0, 0, 0], [1, .8, .5], false); add(g, new THREE.BoxGeometry(.3, .1, .04), emis('#ef4444', 1.4), [s * .65, .72, -1.81], [0, 0, 0], null, false); }
  box(g, 1.5, .08, .05, chrome, [0, .48, 1.83], [0, 0, 0], .02); box(g, 1.5, .08, .05, chrome, [0, .48, -1.83], [0, 0, 0], .02);
  add(g, new THREE.PlaneGeometry(.4, .12), std('#ffffff', { map: textTex(['BYE!'], { w: 256, h: 96, bg: '#facc15', ink: '#111827', font: 'bold 70px sans-serif', frame: '#111827' }) }), [0, .55, -1.86], [0, Math.PI, 0], null, false);
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = group(g, [sx * .86, .34, sz * 1.15]); add(w, new THREE.CylinderGeometry(.34, .34, .26, 24), dark, [0, 0, 0], [0, 0, Math.PI / 2]); add(w, new THREE.CylinderGeometry(.18, .18, .27, 16), chrome, [0, 0, 0], [0, 0, Math.PI / 2]); add(w, new THREE.BoxGeometry(.28, .05, .05), std('#94a3b8'), [0, 0, 0]); wheels.push(w); }
  for (const s of [-1, 1]) box(g, .04, .04, 1.6, chrome, [s * .6, 1.4, -.25], [0, 0, 0], .01);
  const board = new THREE.Shape(); board.absellipse(0, 0, .26, 1.25, 0, Math.PI * 2);
  add(g, new THREE.ExtrudeGeometry(board, { depth: .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), phy('#f472b6', { clearcoat: 1, roughness: .2, map: stripeTex(['#f472b6', '#fde047', '#f472b6'], 3) }), [0, 1.46, -.25], [-Math.PI / 2, 0, 0]);
  keepAll(g); g.userData.wheels = wheels; return g;
}

function tree(sc, p, s = 1, apples = false) { const g = group(sc, p); g.scale.setScalar(s);
  add(g, new THREE.CylinderGeometry(.1, .16, 1.4, 10), std('#7c4a22', { roughness: .9 }), [0, .7, 0]);
  const greens = ['#4ade80', '#22c55e', '#16a34a', '#65a30d']; const cl = [[0, 1.85, 0, .75], [.45, 1.6, .2, .55], [-.45, 1.65, -.1, .55], [.1, 2.3, -.1, .55], [-.2, 1.55, .4, .5]];
  cl.forEach(([x, y, z, r], i) => add(g, new THREE.IcosahedronGeometry(r, 1), std(greens[(i + Math.floor(srand() * 4)) % 4], { roughness: .85, flatShading: true }), [x, y, z]));
  if (apples) for (let i = 0; i < 10; i++) { const a = srand() * 7, b = srand() * 1.2; add(g, new THREE.SphereGeometry(.07, 10, 8), phy('#ef4444', { roughness: .3, clearcoat: .6 }), [Math.cos(a) * .72 * Math.cos(b - .6), 1.85 + Math.sin(b - .6) * .7, Math.sin(a) * .72 * Math.cos(b - .6)]); }
  return g; }
function flower(sc, p, col, h = .35) { const g = group(sc, p); add(g, new THREE.CylinderGeometry(.008, .01, h, 5), std('#15803d'), [0, h / 2, 0], [0, 0, 0], null, false);
  for (let i = 0; i < 5; i++) add(g, new THREE.SphereGeometry(.035, 8, 6), std(col, { roughness: .6 }), [Math.cos(i * 1.256) * .04, h, Math.sin(i * 1.256) * .04], [0, 0, 0], [1, .45, 1], false);
  add(g, new THREE.SphereGeometry(.025, 8, 6), std('#facc15'), [0, h + .01, 0], [0, 0, 0], null, false); return g; }
function cloud(sc, p, s) { const g = group(sc, p); g.scale.setScalar(s); const m = std('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: .25 });
  [[0, 0, 0, 1], [1, -.15, 0, .75], [-1, -.2, 0, .7], [.4, .45, 0, .7], [-.5, .3, 0, .6]].forEach(([x, y, z, r]) => add(g, new THREE.SphereGeometry(r, 14, 10), m, [x, y, z], [0, 0, 0], null, false)); return g; }

/* ======================================================================================= */
export const SB_SCENES = {
  house(world) {
    setSeed(4242); const sc = new THREE.Scene();
    const sun = addSky(world, sc, 52, 205, { turbidity: 2.2, rayleigh: 1.2, mie: .003, mieG: .8, env: .55 });
    sc.children.filter(o => o.isMesh && o.material && o.material.isShaderMaterial).forEach(o => sc.remove(o)); sc.background = null;
    { const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color('#1d8ff2') }, mid: { value: new THREE.Color('#6cc3ff') }, low: { value: new THREE.Color('#d9f2ff') } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = max(vP.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .18, h)); c = mix(c, top, smoothstep(.18, .7, h)); gl_FragColor = vec4(c, 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      dome.renderOrder = -10; dome.frustumCulled = false; dome.userData.keep = true; sc.add(dome); }
    const W0 = -1.6, W1 = 8.6, Z0 = -3, Z1 = 3.6, HT = 3.0;
    const peach = std('#ffd3a8', { roughness: .92 }), trim = std('#ffffff', { roughness: .5 });

    /* ---- garden ---- */
    add(sc, new THREE.PlaneGeometry(110, 90), std('#ffffff', { map: grassTex([44, 36]), roughness: .95 }), [4, -.012, -22], [-Math.PI / 2, 0, 0]).castShadow = false;
    // terrace deck
    const deck = std('#ffffff', { map: woodTex('#c08a5a', [5, 1]), roughness: .7 });
    box(sc, W1 - W0 + .4, .06, 1.5, deck, [(W0 + W1) / 2, .03, Z0 - .75 - .2], [0, 0, 0], .01);
    // driveway, road, fence with a gate
    add(sc, new THREE.PlaneGeometry(2.2, 22), std('#ffffff', { map: stoneTex([1.5, 8]), roughness: .9 }), [-3.4, -.004, -6], [-Math.PI / 2, 0, 0]).castShadow = false;
    add(sc, new THREE.PlaneGeometry(90, 3.2), std('#475569', { roughness: .9 }), [4, -.003, -18.6], [-Math.PI / 2, 0, 0]).castShadow = false;
    for (let x = -30; x < 40; x += 3) add(sc, new THREE.PlaneGeometry(1.4, .12), std('#f8fafc'), [x, .0, -18.6], [-Math.PI / 2, 0, 0], null, false);
    const picket = std('#ffffff', { roughness: .6 });
    const fence = (x0, x1) => { for (let x = x0; x <= x1; x += .26) { add(sc, new THREE.BoxGeometry(.09, .8, .04), picket, [x, .4, -16.2]); add(sc, new THREE.ConeGeometry(.064, .09, 4), picket, [x, .84, -16.2], [0, Math.PI / 4, 0]); }
      for (const y of [.25, .6]) add(sc, new THREE.BoxGeometry(x1 - x0, .06, .03), picket, [(x0 + x1) / 2, y, -16.17]); };
    fence(-16, -4.7); fence(-2.1, 22);
    for (const x of [-4.7, -2.1]) { add(sc, new THREE.BoxGeometry(.18, 1.1, .18), picket, [x, .55, -16.2]); add(sc, new THREE.SphereGeometry(.1, 12, 8), picket, [x, 1.15, -16.2]); }
    // hedges + hills + clouds
    for (let i = 0; i < 11; i++) if (i !== 3 && i !== 4) add(sc, new THREE.SphereGeometry(.7, 14, 10), std(i % 2 ? '#4d9a3a' : '#3f8f35', { roughness: .9 }), [-13 + i * 2.4, .45, -15.4], [0, 0, 0], [1.4, .8, .8]);
    for (const [x, z, r, c] of [[-20, -48, 16, '#86efac'], [2, -55, 20, '#4ade80'], [26, -50, 18, '#bbf7d0'], [45, -40, 14, '#86efac'], [-30, 44, 18, '#86efac'], [-4, 52, 22, '#4ade80'], [22, 48, 18, '#bbf7d0'], [42, 40, 14, '#86efac']]) add(sc, new THREE.SphereGeometry(r, 24, 12), std(c, { roughness: 1 }), [x, -r * .72, z], [0, 0, 0], null, false);
    for (const [x, y, z, s] of [[-14, 15, -46, 2.4], [6, 18, -60, 3.2], [24, 14, -44, 2.2], [40, 20, -56, 3], [-30, 20, -60, 3], [-18, 13, 42, 2.4], [-2, 17, 55, 3.2], [16, 12, 40, 2.2], [32, 19, 52, 3]]) cloud(sc, [x, y, z], s);
    // trees (two apple trees), flower beds, pool with loungers and a parasol
    tree(sc, [-7.4, 0, -7.6], 1.25, true); tree(sc, [-8.6, 0, -12.5], 1.6); tree(sc, [14.2, 0, -9], 1.5, true); tree(sc, [6.8, 0, -13.2], 1.25); tree(sc, [.5, 0, -14], 1.1); tree(sc, [16, 0, -1.5], 1.7); tree(sc, [-6.5, 0, -.5], 1.6); tree(sc, [-6.2, 0, 6.5], 1.9, true); tree(sc, [1.5, 0, 8.5], 2.1); tree(sc, [7, 0, 7.5], 1.8, true); tree(sc, [12, 0, 4.5], 2.0); tree(sc, [-9, 0, 3.5], 1.7);
    const FL = ['#f43f5e', '#fb7185', '#f97316', '#facc15', '#a855f7', '#ffffff', '#38bdf8', '#ec4899'];
    const bed = (x0, x1, z) => { add(sc, new THREE.BoxGeometry(x1 - x0 + .3, .12, .6), std('#7c4a2d', { roughness: 1 }), [(x0 + x1) / 2, .06, z]); for (let x = x0; x <= x1; x += .17) flower(sc, [x + rnd(-.04, .04), .1, z + rnd(-.18, .18)], FL[Math.floor(srand() * FL.length)], .22 + srand() * .2); };
    bed(.3, 2.6, -5.45); bed(3.6, 4.6, -5.45); bed(-12.5, -7, -14.6); bed(12.5, 20, -14.6);
    const px0 = 4.6, px1 = 8.2, pz0 = -6.4, pz1 = -8.9, stone = std('#f5f5f4', { roughness: .6 });
    box(sc, px1 - px0 + .6, .14, .3, stone, [(px0 + px1) / 2, .07, pz0 + .15], [0, 0, 0], .03); box(sc, px1 - px0 + .6, .14, .3, stone, [(px0 + px1) / 2, .07, pz1 - .15], [0, 0, 0], .03);
    box(sc, .3, .14, pz0 - pz1, stone, [px0 - .15, .07, (pz0 + pz1) / 2], [0, 0, 0], .03); box(sc, .3, .14, pz0 - pz1, stone, [px1 + .15, .07, (pz0 + pz1) / 2], [0, 0, 0], .03);
    const wtex = waterTex(); const water = add(sc, new THREE.PlaneGeometry(px1 - px0, pz0 - pz1), std('#ffffff', { map: wtex, roughness: .08, metalness: .1, emissive: '#0ea5e9', emissiveIntensity: .25 }), [(px0 + px1) / 2, .09, (pz0 + pz1) / 2], [-Math.PI / 2, 0, 0], null, false);
    for (const [z, c] of [[-6.9, ['#f472b6', '#ffffff']], [-8.2, ['#38bdf8', '#ffffff']]]) { const L = group(sc, [9.3, 0, z], [0, .15, 0]); box(L, .7, .06, 1.7, std('#ffffff', { roughness: .4 }), [0, .3, 0], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(L, .05, .3, .05, std('#e2e8f0'), [sx * .3, .15, sz * .75], [0, 0, 0], .01);
      box(L, .62, .08, 1.1, std('#ffffff', { map: stripeTex(c, 8) }), [0, .37, .25], [0, 0, 0], .03); box(L, .62, .08, .6, std('#ffffff', { map: stripeTex(c, 8) }), [0, .55, -.55], [-.85, 0, 0], .03); }
    { const P = group(sc, [10.3, 0, -7.5]); add(P, new THREE.CylinderGeometry(.025, .025, 2.3, 8), std('#ffffff'), [0, 1.15, 0]); add(P, new THREE.ConeGeometry(1.3, .45, 16, 1, true), std('#ffffff', { map: stripeTex(['#f43f5e', '#ffffff'], 16), side: THREE.DoubleSide, roughness: .7 }), [0, 2.2, 0]); }
    // a little swing on the apple tree
    { const S = group(sc, [-7.4, 0, -6.8]); for (const s of [-1, 1]) add(S, new THREE.CylinderGeometry(.01, .01, 1.5, 4), std('#e7e5e4'), [s * .25, 1.45, 0]); box(S, .62, .05, .22, std('#f97316'), [0, .7, 0], [0, 0, 0], .02); }

    /* ---- the house ---- */
    // floor: oak in the living room, sunny tiles in the kitchen
    box(sc, W1 - W0, .1, Z1 - Z0, std('#ffffff', { map: woodTex('#e6c597', [5, 3]), roughness: .55 }), [(W0 + W1) / 2, -.05, (Z0 + Z1) / 2], [0, 0, 0], .005);
    add(sc, new THREE.PlaneGeometry(4.55, Z1 - Z0), std('#ffffff', { map: tileTex('#fcd34d', '#fffbeb', 8, [5, 7]), roughness: .4 }), [W0 + 2.275, .002, (Z0 + Z1) / 2], [-Math.PI / 2, 0, 0]).castShadow = false;
    // back wall of the kitchen (solid, with a window), the glass wall of the living room
    const backShape = new THREE.Shape(L2([[W0, 0], [3.0, 0], [3.0, HT], [W0, HT]])); backShape.holes.push(new THREE.Path(L2([[.15, 1.2], [1.85, 1.2], [1.85, 2.3], [.15, 2.3]])));
    add(sc, new THREE.ExtrudeGeometry(backShape, { depth: .2, bevelEnabled: false }), peach, [0, 0, Z0 - .2]);
    const inMint = std('#ffffff', { map: wallTex('#7ee8d5', 'dots', [1, 1]), roughness: .9 });
    add(sc, new THREE.ShapeGeometry(backShape), inMint, [0, 0, Z0 + .01]).castShadow = false;
    add(sc, new THREE.PlaneGeometry(2.6, .32), std('#ffffff', { map: tileTex('#5eead4', '#f0fdfa', 4, [6, 1]), roughness: .3 }), [.75, 1.06, Z0 + .015], [0, 0, 0], null, false);
    H.windowFrame(sc, 1.0, 1.75, 1.7, 1.1, Z0 - .02, '#ffffff');
    for (const s of [-1, 1]) box(sc, .42, 1.2, .05, std('#14b8a6', { roughness: .5 }), [1.0 + s * 1.12, 1.75, Z0 - .24], [0, 0, 0], .02);
    box(sc, 1.8, .16, .26, std('#ffffff', { roughness: .5 }), [1.0, 1.13, Z0 - .34], [0, 0, 0], .03); for (let i = 0; i < 12; i++) flower(sc, [.2 + i * .145, 1.18, Z0 - .34 + rnd(-.05, .05)], FL[i % FL.length], .12);
    // glass wall: frame + panes (the sun pours through)
    const frame = std('#ffffff', { roughness: .4 });
    box(sc, 5.6, .25, .2, peach, [5.8, HT - .125, Z0 - .1], [0, 0, 0], .01); box(sc, 5.6, .08, .16, frame, [5.8, HT - .29, Z0 - .05], [0, 0, 0], .01); box(sc, 5.6, .06, .16, frame, [5.8, .03, Z0 - .05], [0, 0, 0], .01);
    for (const x of [3.04, 4.4, 5.8, 7.2, 8.56]) box(sc, .08, HT - .25, .16, frame, [x, (HT - .25) / 2, Z0 - .05], [0, 0, 0], .01);
    const gtex = glassTex(), glassM = new THREE.MeshStandardMaterial({ map: gtex, transparent: true, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: .6 });
    for (const x of [3.72, 5.1, 6.5, 7.88]) { const p = add(sc, new THREE.PlaneGeometry(1.32, HT - .33), glassM, [x, (HT - .33) / 2 + .03, Z0 - .05], [0, 0, 0], null, false); p.renderOrder = 3; p.userData.keep = true; }
    box(sc, .04, .5, .05, std('#94a3b8', { metalness: .8, roughness: .2 }), [5.72, 1.05, Z0 + .04], [0, 0, 0], .01);
    // side walls (peach outside, colourful inside)
    for (const [x, inX, mat] of [[W0 - .1, W0 + .005, inMint], [W1 + .1, W1 - .005, std('#ffffff', { map: wallTex('#fde68a', 'stripes', [3, 1]), roughness: .9 })]]) {
      box(sc, .2, HT, Z1 - Z0 + .2, peach, [x, HT / 2, (Z0 + Z1) / 2 - .1], [0, 0, 0], .01);
      add(sc, new THREE.PlaneGeometry(Z1 - Z0, HT), mat, [inX, HT / 2, (Z0 + Z1) / 2], [0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]).castShadow = false; }
    for (const z of [Z1 - .02]) for (const x of [W0 - .1, W1 + .1]) box(sc, .24, HT, .08, trim, [x, HT / 2, z], [0, 0, 0], .01);
    // gable roof with tiles, white fascia and a chimney
    const ridgeZ = (Z0 + Z1) / 2 - .1, rise = 1.35, run = (Z1 - Z0) / 2 + .1, a = Math.atan2(rise, run), ov = .5, L = Math.hypot(run, rise) + ov;
    const roofM = std('#ffffff', { map: roofTex(), roughness: .7 });
    for (const s of [-1, 1]) { const cz = ridgeZ + s * (L / 2 - .02) * Math.cos(a), cy = HT + rise - (L / 2 - .02) * Math.sin(a) + .06;
      const r = box(sc, W1 - W0 + 1.0, .1, L, roofM, [(W0 + W1) / 2, cy, cz], [s * a, 0, 0], .02); r.castShadow = false;
      const fz = ridgeZ + s * (L - .03) * Math.cos(a), fy = HT + rise - (L - .03) * Math.sin(a) + .02; box(sc, W1 - W0 + 1.0, .16, .05, trim, [(W0 + W1) / 2, fy, fz], [s * a, 0, 0], .01).castShadow = false; }
    box(sc, W1 - W0 + 1.04, .1, .14, std('#c2410c'), [(W0 + W1) / 2, HT + rise + .11, ridgeZ], [0, 0, 0], .03).castShadow = false;
    const gable = new THREE.Shape(L2([[Z0 - .2, HT], [Z1, HT], [ridgeZ, HT + rise]]));
    for (const x of [W0 + .1, W1 + .1]) add(sc, new THREE.ExtrudeGeometry(gable, { depth: .2, bevelEnabled: false }), peach, [x, 0, 0], [0, -Math.PI / 2, 0]).castShadow = false;
    { const round = new THREE.Mesh(new THREE.CircleGeometry(.32, 28), std('#14b8a6')); round.position.set(W1 + .21, HT + .55, ridgeZ - .6); round.rotation.y = Math.PI / 2; sc.add(round); }
    box(sc, .5, 1.3, .5, std('#b45309', { map: stoneTex([1, 2]), roughness: .9 }), [6.8, HT + 1.1, -1.4], [0, 0, 0], .02).castShadow = false;
    // ceiling (inside)
    add(sc, new THREE.PlaneGeometry(W1 - W0, Z1 - Z0), std('#fffdf7', { roughness: .9 }), [(W0 + W1) / 2, HT - .01, (Z0 + Z1) / 2], [Math.PI / 2, 0, 0], null, false);

    /* ---- kitchen ---- */
    const mint = phy('#14b8a6', { roughness: .4, clearcoat: .4 }), top = std('#f8fafc', { roughness: .25 });
    box(sc, 2.6, .86, .6, mint, [.75, .43, -2.68], [0, 0, 0], .02); box(sc, 2.66, .05, .64, top, [.75, .885, -2.68], [0, 0, 0], .01);
    for (let i = 0; i < 4; i++) { box(sc, .6, .7, .02, phy('#2dd4bf', { roughness: .35 }), [-.22 + i * .65, .45, -2.37], [0, 0, 0], .02); box(sc, .14, .025, .03, std('#f59e0b', { metalness: .6, roughness: .3 }), [-.22 + i * .65, .74, -2.35], [0, 0, 0], .01); }
    box(sc, .55, .03, .4, std('#94a3b8', { metalness: .9, roughness: .25 }), [1.0, .91, -2.7], [0, 0, 0], .01);
    { const f = new THREE.CatmullRomCurve3([V(1.0, .91, -2.92), V(1.0, 1.15, -2.92), V(1.0, 1.2, -2.82), V(1.0, 1.12, -2.72)]); add(sc, new THREE.TubeGeometry(f, 16, .016, 8), std('#cbd5e1', { metalness: 1, roughness: .2 })); }
    box(sc, .6, .02, .45, std('#111827', { roughness: .15 }), [-.1, .915, -2.68], [0, 0, 0], .01);
    for (const [x, z] of [[-.25, -2.58], [.05, -2.58], [-.25, -2.8], [.05, -2.8]]) add(sc, new THREE.TorusGeometry(.07, .008, 6, 24), emis('#ef4444', .6), [x, .93, z], [Math.PI / 2, 0, 0], null, false);
    { const pan = group(sc, [-.25, .93, -2.58]); add(pan, new THREE.CylinderGeometry(.12, .1, .07, 24, 1, true), std('#334155', { side: THREE.DoubleSide, metalness: .6 }), [0, .035, 0]); add(pan, new THREE.CircleGeometry(.1, 24), std('#334155'), [0, .002, 0], [-Math.PI / 2, 0, 0]); add(pan, new THREE.BoxGeometry(.22, .02, .03), std('#111827'), [-.2, .06, 0]); }
    // shelf with jars + a wall clock + a robot drawing on the fridge
    box(sc, .64, .04, .24, std('#ffffff', { map: woodTex('#d6a76c', [1, 1]) }), [-.24, 1.7, -2.86], [0, 0, 0], .01);
    for (let i = 0; i < 4; i++) { const c = ['#fca5a5', '#fde68a', '#a7f3d0', '#bfdbfe'][i]; add(sc, new THREE.CylinderGeometry(.055, .055, .14, 14), phy(c, { roughness: .2, clearcoat: .8 }), [-.48 + i * .155, 1.79, -2.86]); add(sc, new THREE.CylinderGeometry(.057, .057, .03, 14), std('#ef4444'), [-.48 + i * .155, 1.875, -2.86]); }
    wallClock(sc, [W0 + .03, 2.15, -1.4], 10, 10, .28, Math.PI / 2);
    // hollow yellow retro fridge (door opens)
    const fx = 2.48, fz = -2.62, FW = .8, FH = 1.72, FD = .66, yel = phy('#fde047', { roughness: .25, clearcoat: 1 }), inW = std('#e0f2fe', { roughness: .5 });
    box(sc, FW, FH, .04, yel, [fx, FH / 2, fz - FD / 2 + .02], [0, 0, 0], .01); for (const s of [-1, 1]) box(sc, .04, FH, FD, yel, [fx + s * (FW / 2 - .02), FH / 2, fz], [0, 0, 0], .01);
    box(sc, FW, .04, FD, yel, [fx, FH - .02, fz], [0, 0, 0], .01); box(sc, FW, .08, FD, yel, [fx, .04, fz], [0, 0, 0], .01);
    add(sc, new THREE.PlaneGeometry(FW - .08, FH - .12), inW, [fx, FH / 2, fz - FD / 2 + .045], [0, 0, 0], null, false);
    for (const y of [.5, .95, 1.35]) box(sc, FW - .1, .015, FD - .12, std('#ffffff', { transparent: true, opacity: .7 }), [fx, y, fz - .02], [0, 0, 0], .004);
    for (let i = 0; i < 3; i++) { add(sc, new THREE.SphereGeometry(.05, 12, 10), std(['#ef4444', '#84cc16', '#f97316'][i]), [fx - .2 + i * .14, 1.0, fz - .1]); }
    add(sc, new THREE.CylinderGeometry(.06, .06, .16, 14), phy('#fda4af', { clearcoat: .8 }), [fx + .2, 1.03, fz - .1]);
    const fdoor = group(sc, [fx + FW / 2, FH / 2, fz + FD / 2]); box(fdoor, FW, FH - .02, .06, yel, [-FW / 2, 0, .03], [0, 0, 0], .04);
    box(fdoor, .05, .5, .05, std('#e2e8f0', { metalness: .9, roughness: .2 }), [-FW + .08, .25, .09], [0, 0, 0], .015);
    add(fdoor, new THREE.PlaneGeometry(.3, .23), std('#ffffff', { map: drawingTex() }), [-.4, .35, .062], [0, 0, .06], null, false);
    for (let i = 0; i < 3; i++) add(fdoor, new THREE.SphereGeometry(.025, 10, 8), std(['#ef4444', '#22c55e', '#3b82f6'][i]), [-.55 + i * .15, .49, .07]);
    keepAll(fdoor);
    const flight = new THREE.PointLight('#e0f2fe', 0, 2.2, 1.5); flight.position.set(fx, 1.1, fz + .45); sc.add(flight);
    // the pantry (hollow, with pasta inside — it's going to be an avalanche)
    const pxx = -1.0, pzz = -2.68, PW = .9, PH = 2.2, PD = .6, pinkM = phy('#f9a8d4', { roughness: .4, clearcoat: .4 }), inP = std('#fdf2f8', { roughness: .8 });
    box(sc, PW, PH, .03, inP, [pxx, PH / 2, pzz - PD / 2 + .015], [0, 0, 0], .01); for (const s of [-1, 1]) box(sc, .04, PH, PD, pinkM, [pxx + s * (PW / 2 - .02), PH / 2, pzz], [0, 0, 0], .01);
    box(sc, PW, .05, PD, pinkM, [pxx, PH - .025, pzz], [0, 0, 0], .01); box(sc, PW, .08, PD, pinkM, [pxx, .04, pzz], [0, 0, 0], .01);
    for (const y of [.55, 1.05, 1.55]) box(sc, PW - .08, .03, PD - .06, inP, [pxx, y, pzz], [0, 0, 0], .01);
    const PAS = textTex(['PASTA'], { w: 256, h: 128, bg: '#2563eb', ink: '#fde047', font: 'bold 70px sans-serif', frame: '#fde047' });
    for (const y of [.57, 1.07, 1.57]) for (let i = 0; i < 3; i++) box(sc, .2, .3, .12, std('#ffffff', { map: PAS }), [pxx - .26 + i * .26, y + .16, pzz + .05], [0, rnd(-.15, .15), 0], .01);
    for (let i = 0; i < 3; i++) add(sc, new THREE.CylinderGeometry(.08, .08, .26, 16), phy('#fde68a', { roughness: .3, clearcoat: .8, map: pennePat() }), [pxx - .26 + i * .26, .21, pzz + .02]);
    const pdoors = [-1, 1].map(s => { const d = group(sc, [pxx + s * PW / 2, PH / 2, pzz + PD / 2]); box(d, PW / 2 - .01, PH - .06, .04, pinkM, [-s * (PW / 4), 0, .02], [0, 0, 0], .02);
      add(d, new THREE.SphereGeometry(.03, 12, 10), std('#f59e0b', { metalness: .6, roughness: .3 }), [-s * (PW / 2 - .07), 0, .06]); keepAll(d); return d; });
    // table, chairs, fruit bowl, pendant lamps
    const tW = std('#ffffff', { map: woodTex('#d8a56b', [1, 1]), roughness: .5 });
    const tx = 1.0, tz = -.85; box(sc, 1.4, .05, .82, std('#ffffff', { roughness: .3 }), [tx, .76, tz], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sc, .06, .74, .06, tW, [tx + sx * .62, .37, tz + sz * .34], [0, 0, 0], .01);
    for (const [x, z, r, c] of [[tx - .95, tz, Math.PI / 2, '#f472b6']]) { const ch = group(sc, [x, 0, z], [0, r, 0]), cm = phy(c, { roughness: .35, clearcoat: .6 });
      box(ch, .44, .05, .42, cm, [0, .46, 0], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ch, .035, .46, .035, tW, [sx * .18, .23, sz * .17]); box(ch, .44, .4, .04, cm, [0, .7, -.2], [0, 0, 0], .02); }
    for (const [x, c] of [[tx - .35, '#facc15'], [tx + .35, '#2dd4bf']]) { add(sc, new THREE.CylinderGeometry(.004, .004, .65, 4), std('#111827'), [x, HT - .33, tz]); add(sc, new THREE.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), phy(c, { side: THREE.DoubleSide, roughness: .4, clearcoat: .6 }), [x, HT - .72, tz]); add(sc, new THREE.SphereGeometry(.05, 12, 8), emis('#fff7d6', 2.5), [x, HT - .73, tz], [0, 0, 0], null, false); }

    /* ---- living room ---- */
    const sofaM = phy('#fb7185', { roughness: .8, sheen: 1, sheenColor: new THREE.Color('#fecdd3') }), sx0 = 6.0, sz0 = -2.35;
    box(sc, 2.3, .42, .9, sofaM, [sx0, .21, sz0], [0, 0, 0], .08); box(sc, 2.3, .55, .24, sofaM, [sx0, .62, sz0 - .36], [0, 0, 0], .1);
    for (const s of [-1, 1]) box(sc, .22, .6, .9, sofaM, [sx0 + s * 1.15, .3, sz0], [0, 0, 0], .1);
    for (const s of [-1, 1]) box(sc, 1.02, .12, .7, phy('#fda4af', { roughness: .8, sheen: 1 }), [sx0 + s * .52, .47, sz0 + .07], [0, 0, 0], .05);
    for (const [x, c, r] of [[sx0 - .75, '#facc15', .3], [sx0 + .78, '#2dd4bf', -.25]]) box(sc, .4, .36, .14, phy(c, { roughness: .8, sheen: 1 }), [x, .7, sz0 - .18], [-.2, r, r * .3], .07);
    add(sc, new THREE.CircleGeometry(1.4, 48), std('#ffffff', { map: rainbowRug(), roughness: 1 }), [sx0, .004, -.75], [-Math.PI / 2, 0, 0]).castShadow = false;
    add(sc, new THREE.CylinderGeometry(.48, .48, .05, 36), phy('#ffffff', { roughness: .2, clearcoat: 1 }), [sx0, .42, -.8]); for (let i = 0; i < 3; i++) add(sc, new THREE.CylinderGeometry(.02, .015, .4, 8), tW, [sx0 + Math.cos(i * 2.1) * .3, .2, -.8 + Math.sin(i * 2.1) * .3], [Math.sin(i * 2.1) * .15, 0, -Math.cos(i * 2.1) * .15]);
    { const A = new THREE.CatmullRomCurve3([V(7.9, 0, -2.6), V(7.9, 1.6, -2.6), V(7.6, 2.15, -2.3), V(7.1, 2.0, -1.8)]); add(sc, new THREE.TubeGeometry(A, 24, .02, 8), std('#111827', { metalness: .6 })); add(sc, new THREE.CylinderGeometry(.18, .18, .03, 24), std('#111827'), [7.9, .015, -2.6]);
      add(sc, new THREE.SphereGeometry(.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), phy('#facc15', { side: THREE.DoubleSide }), [7.1, 1.95, -1.8]); add(sc, new THREE.SphereGeometry(.05, 10, 8), emis('#fff7d6', 2.5), [7.1, 1.92, -1.8], [0, 0, 0], null, false); }
    plant(sc, [3.45, 0, -2.6], 1.5); plant(sc, [8.15, 0, -1.2], 1.7);
    for (const y of [1.25, 1.65, 2.05]) { const b = bookshelf(sc, [W1 - .16, y, .9], 1.3); b.rotation.y = -Math.PI / 2; }
    box(sc, .4, .9, 1.4, phy('#a78bfa', { roughness: .5 }), [W1 - .22, .45, .9], [0, 0, 0], .03);
    add(sc, new THREE.PlaneGeometry(.9, .68), std('#ffffff', { map: drawingTex() }), [W1 - .02, 1.75, -.6], [0, -Math.PI / 2, 0], null, false); box(sc, .03, .76, .98, std('#f59e0b'), [W1 - .01, 1.75, -.6], [0, 0, 0], .01);
    mergeStatic(sc);

    /* ---- light: sun from the garden side, a soft fill from the room side ---- */
    const sunL = sunLight(sc, '#fff1d6', 3.2, sun.clone().multiplyScalar(30).add(V(3.5, 0, -4)), V(3.5, 0, -4), 11);
    sc.add(new THREE.HemisphereLight('#e0f2fe', '#e9cf9a', .8));
    const fill = new THREE.DirectionalLight('#fff4e6', .95); fill.position.set(4, 5, 10); fill.target.position.set(3, 0, -2); sc.add(fill, fill.target);
    const inL = new THREE.PointLight('#fff2d9', 1.8, 7, 1.4); inL.position.set(3.5, 2.5, .3); sc.add(inL);

    /* ---- people, pets, props ---- */
    const max = kid(sc, 'max', [0, 0, 0], 0), mum = kid(sc, 'mum', [0, 0, 0], 0), dad = kid(sc, 'dad', [0, 0, 0], 0);
    const N = makeNanny(), bot = N.bot, arms = N.arms; sc.add(bot.root);
    const det = makeDetective(); bot.head.add(det); det.position.set(0, .17, 0); det.visible = false;
    const mag = makeMagnifier(), apple = makeApple(.055); apple.userData.keep = true; apple.traverse(m => m.userData.keep = true);
    const dog = createDog(); sc.add(dog.root);
    const car = makeCar(); sc.add(car);
    const duck = makeDuck(); sc.add(duck); duck.position.set(6.4, .09, -7.6);
    const cases = [makeSuitcase('#f43f5e'), makeSuitcase('#facc15')]; sc.add(...cases);
    const cup = makeCup(), milk = makeMilk(), glass = makeGlass(), bowl = makeBowl('#ef4444', 'REX'), juicer = makeJuicer(), steak = makeSteak(), sack = makeSack(), sock = makeSock(), dogBed = makeDogBed(), crisps = makeCrisps();
    const oranges = Array.from({ length: 4 }, () => makeOrange()), potatoes = Array.from({ length: 6 }, () => makePotato());
    const fruit = group(sc, [tx + .3, .785, tz - .15]); add(fruit, new THREE.LatheGeometry(L2([[0, 0], [.08, 0], [.15, .05], [.17, .1]]), 24), phy('#ffffff', { side: THREE.DoubleSide, clearcoat: 1 }), [0, 0, 0]); keepAll(fruit);
    sc.add(cup, milk, glass, bowl, juicer, steak, sack, sock, dogBed, crisps, ...oranges, ...potatoes);
    const crumbs = add(dog.head, new THREE.BoxGeometry(.045, .006, .03), std('#fbbf24'), [0, -.06, .13], [0, .4, .3]); crumbs.userData.keep = true;
    const crumb2 = add(dog.head, new THREE.BoxGeometry(.03, .005, .025), std('#f59e0b'), [.04, -.02, .12], [0, -.3, .6]); crumb2.userData.keep = true;
    // pasta avalanche: lots of penne + a growing mound
    const PN = LOW ? 110 : 190, penne = new THREE.InstancedMesh(new THREE.CylinderGeometry(.014, .014, .075, 6, 1, true), std('#fbbf24', { roughness: .6, side: THREE.DoubleSide }), PN);
    penne.castShadow = true; penne.frustumCulled = false; penne.visible = false; sc.add(penne);
    const PS = Array.from({ length: PN }, () => ({ a: V(0, 0, 0), b: V(0, 0, 0), d: 0, T: 0, r: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)), spin: rnd(4, 12) }));
    const mound = add(sc, new THREE.SphereGeometry(.62, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', { map: pennePat(), roughness: .7 }), [0, 0, 0], [0, 0, 0], [1, .01, 1]); mound.visible = false; mound.userData.keep = true;
    let pastaT = -1, pastaPile = V(0, 0, 0); const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S1 = V(1, 1, 1), E4 = new THREE.Euler();
    function avalanche(at) { pastaT = 0; pastaPile.copy(at); penne.visible = true;
      PS.forEach((p, i) => { p.a.set(pxx + rnd(-.35, .35), rnd(.4, 1.9), pzz + rnd(0, .3)); const ang = rnd(0, Math.PI * 2), rr2 = Math.sqrt(Math.random()) * .6, h = .62 * Math.sqrt(Math.max(0, 1 - (rr2 / .62) ** 2));
        p.b.set(at.x + Math.cos(ang) * rr2, Math.max(.02, h * .78 + rnd(-.02, .06)), at.z + Math.sin(ang) * rr2 * .9); p.d = rnd(0, .9); p.T = rnd(.45, .8); }); }
    function pastaFrame(dt) { if (pastaT < 0) return; pastaT += dt; let done = true;
      PS.forEach((p, i) => { const k = Math.min(1, Math.max(0, (pastaT - p.d) / p.T)); if (k < 1) done = false; const P = V(0, 0, 0).lerpVectors(p.a, p.b, k); P.y += Math.sin(k * Math.PI) * .35 * (1 - k * .3);
        if (pastaT < p.d) P.copy(p.a); E4.set(p.r.x + pastaT * p.spin * (1 - k), p.r.y, p.r.z + pastaT * p.spin * (1 - k)); Q4.setFromEuler(E4); M4.compose(P, Q4, S1); penne.setMatrixAt(i, M4); });
      penne.instanceMatrix.needsUpdate = true; if (done) pastaT = -1; }

    const say = bubbles(sc), burst = bursts(sc);
    const drops = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .1 })); m.visible = false; sc.add(m); return m; }); let dk = 0;
    function stream(from, to, color, arc = .15) { const d = drops[dk++ % drops.length], p = { k: 0 }, g = G(); if (!g) return; d.material.color.set(color);
      d.visible = true; d.position.copy(from); g.to(p, { k: 1, duration: .42, ease: 'none', onUpdate: () => { d.position.lerpVectors(from, to, p.k); d.position.y += Math.sin(p.k * Math.PI) * arc; }, onComplete: () => { d.visible = false; } }); }
    const W = o => o.getWorldPosition(V(0, 0, 0));
    const ALL = [cup, milk, glass, bowl, juicer, steak, sack, sock, dogBed, crisps, apple, mag, ...oranges, ...potatoes, ...cases];
    const groundY = (x, z) => (z < Z0 && z > Z0 - 1.65 && x > W0 - .2 && x < W1 + .2) ? .06 : 0;
    const put = (c, x, z, ry) => { c.root.visible = true; c.root.position.set(x, groundY(x, z), z); c.root.rotation.set(0, ry, 0); };
    const sayB = (text, dur = 2.4, o = {}) => say(bot, text, dur, Object.assign({ bg: '#e0f2fe', dy: .62, dx: .05 }, o));
    const hold = (arm, obj, p = [0, -.3, .06]) => { arm.add(obj); obj.position.set(...p); obj.rotation.set(0, 0, 0); };
    let cur = null, carV = 0, carGo = null;
    function reset() { clearLater(); say.clear(); burst.clear();
      ALL.forEach(o => { kill(o.position); kill(o.rotation); kill(o.scale); if (o.parent !== sc) sc.attach(o); o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); });
      [max, mum, dad].forEach(c => { c.root.visible = false; kill(c.root.position); kill(c.root.rotation); Object.values(c.bones).forEach(bn => bn && bn.rotation && kill(bn.rotation)); kill(c.rig.position); c.rig.position.y = 0; c.setPose('rest'); c.expr('happy'); c.lookAt(null); c.root.position.set(0, -50, 0); });
      bot.root.visible = true; kill(bot.root.position); kill(bot.root.rotation); arms.forEach((a, i) => { kill(a.rotation); a.rotation.set(0, 0, (i ? -1 : 1) * .15); });
      N.setFace(null); kill(N.head.rotation); N.head.rotation.z = 0; N.cap.visible = true; det.visible = false; kill(N.door.rotation); N.door.rotation.y = 0; N.inside.visible = false; kill(N.glowIn.material); N.glowIn.material.opacity = 0;
      dog.reset([0, -50, 0], 0); crumbs.visible = false; crumb2.visible = false; oranges.forEach((o, i) => { o.visible = true; o.position.set(tx + .3 + Math.cos(i * 1.6) * .07, .8, tz - .15 + Math.sin(i * 1.6) * .07); });
      kill(fdoor.rotation); fdoor.rotation.y = 0; kill(flight); flight.intensity = 0; pdoors.forEach(d => { kill(d.rotation); d.rotation.y = 0; });
      pastaT = -1; penne.visible = false; mound.visible = false; kill(mound.scale); mound.scale.set(1, .01, 1);
      kill(car.position); kill(car.rotation); car.visible = true; car.position.set(-3.4, 0, -5.6); car.rotation.set(0, 0, 0); carV = 0; carGo = null;
      kill(glass.userData.fill.scale); glass.userData.fill.scale.y = .001; bowl.userData.fill.visible = false; kill(bowl.userData.fill.scale); bowl.userData.fill.scale.setScalar(.2);
      drops.forEach(d => d.visible = false); scanT = -1; beam.visible = beamDot.visible = false; }
    // detective scanner beam
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ff1744', toneMapped: false }));
    const beamDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ff4d6d', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    beam.visible = beamDot.visible = false; beamDot.scale.setScalar(.22); sc.add(beam, beamDot); let scanT = -1;
    function beamFrame(dt) { if (scanT < 0) return; scanT += dt; const a = N.face.getWorldPosition(V(0, 0, 0)), b = dog.mouth().add(V(Math.sin(scanT * 7) * .1, .04 + Math.sin(scanT * 4.3) * .07, .04));
      const d = V(0, 0, 0).subVectors(b, a), L = d.length(); beam.position.copy(a).addScaledVector(d, .5); beam.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); beam.scale.set(1, L, 1); beamDot.position.copy(b); }
    // butterflies for the sunny garden
    const flies = Array.from({ length: LOW ? 4 : 7 }, (_, i) => { const g = group(sc, [0, 0, 0]); const m = new THREE.MeshStandardMaterial({ color: ['#f472b6', '#facc15', '#38bdf8', '#a78bfa', '#fb923c', '#f472b6', '#4ade80'][i], side: THREE.DoubleSide, roughness: .6 });
      const wing = s => { const w = group(g, [0, 0, 0]); add(w, new THREE.CircleGeometry(.07, 12), m, [s * .07, 0, 0], [-Math.PI / 2, 0, 0], [1, 1.3, 1], false); return w; }; g.userData = { L: wing(-1), R: wing(1), ph: i * 1.7, c: [rnd(-2, 5), rnd(1.1, 2.0), rnd(-8, -5.6)] }; return g; });

    /* each mode: set the stage when the slide opens; react() plays the gag after the right answer */
    const STAGE = {
      cover() { put(bot, 1.35, -3.9, Math.PI + .35); put(max, .5, -4.15, Math.PI + .45); put(mum, -.4, -4.25, Math.PI + .55); put(dad, -1.25, -4.05, Math.PI + .7); dog.reset([.05, .06, -4.62], Math.PI + .5); dog.wag(true);
        N.setFace('wink'); cases[0].visible = true; cases[0].position.set(-1.95, .06, -4.3); cases[0].rotation.y = .3; later(() => { max.act('wave'); bot.act('wave'); }, 1200); },
      story() { put(bot, .95, -3.9, Math.PI + .55); put(max, .2, -4.2, Math.PI + .6); dog.reset([-.25, .06, -4.6], Math.PI + .7); put(mum, -.85, -5.0, Math.PI - .3); put(dad, -1.55, -4.85, Math.PI - .2); dog.wag(true);
        cases.forEach((c, i) => { c.visible = true; c.position.set(-2.1 - i * .45, 0, -5.8); c.rotation.y = .3; }); N.setFace('wink'); [mum, dad].forEach(c => c.lookAt(max.head)); max.lookAt(mum.head); },
      rule() { put(max, 5.45, -.1, .35); put(bot, 6.8, -.35, -.35); dog.reset([6.1, 0, .3], .2); dog.wag(true); N.setFace('wink'); max.lookAt(bot.head); },
      milk() { put(max, 1.55, -.1, .15); put(bot, 2.4, -1.5, 0); dog.reset([3.35, 0, -.1], -1.2); dog.wag(true); bowl.visible = true; bowl.position.set(1.98, 0, -.4);
        cup.visible = true; max.attach(cup, 'R', [0, -.09, .05], [1.9, 0, .3]); max.setPose({ armR: [-1.55, 0, -.45], elbowR: [-.35, 0, 0] });
        milk.visible = true; milk.position.set(fx - .15, .96, fz - .05); max.lookAt(bot.head); },
      juice() { put(bot, 1.0, -1.68, 0); put(max, 1.72, -.05, -.35); juicer.visible = true; juicer.position.set(.8, .785, -.72); glass.visible = true; glass.position.set(1.5, .785, -.68);
        oranges.forEach((o, i) => { o.visible = true; o.position.set(tx + .3 + Math.cos(i * 1.6) * .07, .8, tz - .15 + Math.sin(i * 1.6) * .07); }); max.lookAt(bot.head); max.setPose({ armR: [-.6, 0, -.2], elbowR: [-.6, 0, 0] }); },
      meat() { put(bot, 1.3, -1.7, -.1); put(max, .55, -1.55, .25); steak.visible = true; steak.position.set(.95, .785, -.85); sack.visible = true; sack.position.set(2.0, 0, -1.75); sack.rotation.y = -.3;
        dogBed.visible = true; dogBed.position.set(2.65, 0, -1.0); dog.reset([2.65, .09, -1.03], -.5); potatoes.forEach((p, i) => { p.visible = true; p.position.set(2.65 + Math.cos(i * 1.05) * .2, .07, -1.0 + Math.sin(i * 1.05) * .18); }); max.lookAt(bot.head); },
      choc() { put(max, 5.5, .05, .35); put(bot, 6.45, -.05, -.35); dog.reset([4.6, 0, -1.6], .6); max.lookAt(bot.head); max.expr('big'); },
      pasta() { put(bot, -.95, -1.45, .2); put(max, -.05, -.45, -.6); dog.reset([-.45, 0, -.2], .3); max.lookAt(pdoors[1]); },
      chips() { put(max, 5.35, -.1, .5); put(bot, 6.85, -.4, -.9); dog.reset([5.75, .48, -2.3], .25); crumbs.visible = true; crumb2.visible = true; crisps.visible = true; crisps.position.set(sx0, .445, -.8); max.lookAt(crisps); },
      final() { put(bot, 1.35, -3.9, Math.PI + .35); put(max, .45, -4.2, Math.PI + .5); put(mum, -.45, -4.45, Math.PI + .55); put(dad, -1.25, -4.3, Math.PI + .7); dog.reset([-.05, .06, -4.62], Math.PI + .5);
        mound.visible = false; N.setFace('hearts'); car.position.set(-3.4, 0, 14); car.rotation.y = Math.PI; const g = G(); g && g.to(car.position, { z: -6.0, duration: 3.0, ease: 'power2.out', onUpdate: () => spinWheels(.06) });
        [mum, dad].forEach(c => c.root.visible = false); later(() => { sfx('honk'); [mum, dad].forEach(c => c.root.visible = true); mum.act('wave'); dad.act('wave'); }, 2300);
        later(() => { say(mum, 'We’re home!', 2.4, { bg: '#fce7f3' }); max.act('jump'); dog.bark(2); dog.wag(true); dog.jump(.3); }, 2700);
        later(() => { sayB('Mission complete! Beep!', 2.6); bot.act('cheer'); }, 4200); }
    };
    function spinWheels(k) { car.userData.wheels.forEach(w => w.rotation.x += k); }
    const GAG = {
      milk() { const g = G(), a = arms[1]; kill(bot.root.rotation); g && g.to(bot.root.rotation, { y: -3.0, duration: .6 });
        later(() => { sfx('creak'); g && g.to(fdoor.rotation, { y: 1.65, duration: .7, ease: 'power2.out' }); g && g.to(flight, { intensity: 3, duration: .5 }); }, 500);
        later(() => { hold(a, milk, [0, -.32, .08]); g && g.to(a.rotation, { x: -.5, duration: .4 }); sfx('pop'); }, 1200);
        later(() => { g && g.to(bot.root.rotation, { y: -.15, duration: .6 }); g && g.to(bot.root.position, { z: -.95, duration: .8, ease: 'power1.inOut' }); N.setFace('hearts'); sayB('Some milk for… you!', 2.4); }, 1600);
        later(() => { g && g.to(a.rotation, { x: -.95, duration: .4 }); g && g.to(milk.rotation, { x: 2.0, duration: .5 }); sfx('pour'); const f = bowl.userData.fill; f.visible = true; g && g.to(f.scale, { x: 1, y: 1, z: 1, duration: 1.6 });
          for (let i = 0; i < 16; i++) later(() => stream(milk.localToWorld(V(0, .2, .02)), W(bowl).add(V(0, .05, 0)), '#ffffff', .05), 200 + i * 90); }, 2600);
        later(() => { dog.runTo(2.28, -.22, .5, () => { dog.face(1.98, -.4); }); dog.wag(true); max.expr('surprised'); max.setPose({ armR: [-.5, 0, -.2], elbowR: [-.5, 0, 0] }, .4); }, 3200);
        later(() => { sfx('gulp'); }, 3800);
        later(() => { g && g.to(a.rotation, { x: 0, duration: .5 }); g && g.to(milk.rotation, { x: 0, duration: .5 }); dog.bark(2); dog.jump(.2); say(dog, 'Woof! Yummy!', 2.2, { bg: '#fef3c7', dy: .25 }); }, 4500);
        later(() => { max.setPose('rest', .4); max.act('shake'); }, 4900); },
      juice() { const g = G(), a = arms[0], o = oranges[0]; sayB('Squeeeeze!', 2.0);
        later(() => { hold(a, o, [0, -.33, .05]); g && g.to(a.rotation, { x: -1.75, duration: .4 }); }, 400);
        later(() => { g && g.to(o.scale, { x: 1.25, y: .3, z: 1.25, duration: .25, ease: 'power3.in' }); sfx('splat'); }, 1300);
        later(() => { const at = W(bot.head).add(V(0, 0, .25)); for (let i = 0; i < 4; i++) burst(W(o), '#fb923c', 10, { drop: true, size: .045, up: .9, spread: .2, dur: .7 }); later(() => { N.setFace('splat'); burst(at, '#fb923c', 16, { drop: true, size: .05, fall: true, spread: .18 }); bot.act('jump'); }, 250);
          g && g.to(glass.userData.fill.scale, { y: .13, duration: 1.2, delay: .3 }); }, 1550);
        later(() => { o.visible = false; g && g.to(a.rotation, { x: 0, duration: .5 }); max.act('laugh'); max.expr('big'); sayB('Beep… Oops!', 2.0); }, 2600);
        later(() => { g && g.to(N.head.rotation, { z: .25, duration: .15, yoyo: true, repeat: 5 }); sfx('whirr'); }, 3600);
        later(() => { N.setFace('wink'); }, 4700); },
      meat() { const g = G(), a = arms[0]; sayB('Potatoes? Let me see…', 2.2);
        g && g.to(a.rotation, { z: .55, duration: .4 }); later(() => { hold(a, sack, [0, -.3, .02]); sack.rotation.set(0, 0, 0); g && g.to(a.rotation, { x: -2.5, z: .2, duration: .6 }); sfx('whirr'); }, 700);
        later(() => { g && g.to(sack.rotation, { x: Math.PI, duration: .4 }); sfx('whoosh'); }, 1500);
        later(() => { sock.visible = true; sock.scale.setScalar(2.2); sock.position.copy(W(sack)).add(V(0, .1, 0)); sock.rotation.set(rnd(0, 2), 0, rnd(0, 2)); g && g.to(sock.position, { y: 0, duration: .7, ease: 'bounce.out' }); g && g.to(sock.rotation, { x: Math.PI / 2, duration: .7 }); N.setFace('q'); sfx('boing'); }, 1950);
        later(() => { say(max, 'Rex!', 1.8, { bg: '#ffedd5' }); max.lookAt(dog.head); max.act('point', { side: 'R' }); }, 2900);
        later(() => { dog.jump(.35, .5); dog.wag(true); g && g.to(potatoes[0].position, { x: 2.35, y: .0, z: -.25, duration: .6, ease: 'power1.out' }); g && g.to(potatoes[0].rotation, { x: 6, duration: .6 }); sfx('pop'); bot.act('jump'); }, 3600);
        later(() => { g && g.to(a.rotation, { x: 0, z: .15, duration: .5 }); dog.bark(2); say(dog, 'Woof?', 1.6, { bg: '#fef3c7', dy: .25 }); }, 4300); },
      choc() { const g = G(); sayB('Let me check my tummy…', 2.2);
        later(() => { N.inside.visible = true; sfx('creak'); g && g.to(N.door.rotation, { y: -1.9, duration: .6, ease: 'back.out(1.6)' }); g && g.to(N.glowIn.material, { opacity: .9, duration: .4 }); max.lookAt(N.inside); }, 900);
        later(() => { N.setFace('zero'); sfx('sigh'); max.expr('sad'); }, 1700);
        later(() => { g && g.to(N.door.rotation, { y: 0, duration: .5 }); N.setFace('wink'); apple.visible = true; hold(arms[0], apple, [0, -.34, .08]); g && g.to(arms[0].rotation, { x: -1.2, z: .5, duration: .5 }); g && g.from(apple.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.out(3)' }); sfx('pop'); sayB('Have an apple!', 2.4); }, 3300);
        later(() => { max.expr('happy'); max.setPose({ armR: [-1.3, 0, -.2], elbowR: [-.4, 0, 0] }, .35); }, 4300);
        later(() => { max.lookAt(null); kill(max.root.rotation); g && g.to(max.root.rotation, { y: .15, duration: .4 }); max.head.attach(apple); g && g.to(apple.position, { x: 0, y: -.13, z: .27, duration: .45, ease: 'power2.out' });
          g && g.to(arms[0].rotation, { x: 0, z: .15, duration: .5 }); max.setPose({ armR: [-1.35, .25, -.05], elbowR: [-1.45, 0, 0] }, .45); }, 4900);
        for (let k = 0; k < 3; k++) later(() => { max.say(.35); sfx('crunch'); g && g.to(apple.scale, { x: '*=.82', z: '*=.82', duration: .12 }); burst(W(apple).add(V(0, 0, .05)), '#fef9c3', 6, { size: .025, drop: true, fall: true, spread: .06, dur: .6 }); if (k === 2) N.inside.visible = false; }, 5600 + k * 550);
        later(() => { const g2 = G(); g2 ? g2.to(apple.scale, { x: .01, y: .01, z: .01, duration: .25, onComplete: () => { apple.visible = false; } }) : apple.visible = false; max.setPose('rest', .5); max.expr('big'); say(max, 'Yummy!', 1.8, { bg: '#ffedd5' }); }, 7400); },
      pasta() { const g = G(); sfx('creak'); pdoors.forEach((d, i) => g && g.to(d.rotation, { y: (i ? 1 : -1) * 1.9, duration: .45, ease: 'back.out(1.6)' })); N.setFace('wow');
        later(() => { avalanche(V(bot.root.position.x, 0, bot.root.position.z)); sfx('avalanche'); bot.act('jump'); }, 350);
        later(() => { mound.visible = true; mound.position.set(bot.root.position.x, 0, bot.root.position.z); g && g.to(mound.scale, { y: .85, duration: 1.1, ease: 'power2.out' }); }, 650);
        later(() => { N.setFace('dizzy'); max.act('laugh'); max.expr('big'); dog.jump(.3); dog.bark(2); dog.wag(true); }, 1600);
        later(() => { sayB('LOTS of pasta! Beep!', 2.6, { dy: .55 }); }, 2600); },
      chips() { const g = G(); N.cap.visible = false; det.visible = true; g && g.from(det.position, { y: .6, duration: .4, ease: 'bounce.out' }); hold(arms[0], mag, [0, -.34, .1]); mag.visible = true; g && g.to(arms[0].rotation, { x: -1.3, duration: .4 }); sfx('pop');
        kill(bot.root.rotation); g && g.to(bot.root.rotation, { y: -1.55, duration: .5 }); later(() => { N.setFace('scan'); scanT = 0; beam.visible = beamDot.visible = true; sfx('scan'); sayB('Scanning…', 1.8); }, 700);
        later(() => { scanT = -1; beam.visible = beamDot.visible = false; g && g.to(bot.root.rotation, { y: -.9, duration: .5 }); say(dog, 'Burp!', 1.6, { bg: '#fef3c7', dy: .25 }); sfx('burp'); burst(W(dog.head).add(V(0, 0, .12)), '#fbbf24', 10, { size: .03, drop: true, up: .3, spread: .1 }); dog.wag(true); }, 2400);
        later(() => { say(max, 'Rex!!!', 1.8, { bg: '#ffedd5' }); max.act('jump'); max.expr('surprised'); }, 3300);
        later(() => { dog.jump(.3, .4); later(() => { dog.root.position.y = 0; dog.runPath([[4.6, -1.6], [4.4, .3], [7.3, .5], [7.6, -1.3]], 3.0, () => dog.face(5, -.5)); }, 250); sfx('zoom'); }, 4000);
        later(() => { g && g.to(arms[0].rotation, { x: 0, duration: .5 }); N.setFace('wink'); }, 4500); }
    };
    const STORY = [
      () => { say(mum, 'Bye, Max! Be good!', 2.6, { bg: '#fce7f3' }); mum.act('wave'); },
      () => { say(dad, 'Robo, you’re the boss!', 2.6, { bg: '#ccfbf1' }); dad.act('point', { side: 'R' }); dad.lookAt(bot.head); },
      () => { sayB('Beep! Don’t worry!', 2.6); bot.act('cheer'); N.setFace('hearts'); },
      () => { say(max, 'Yay! Pizza all day!', 2.6, { bg: '#ffedd5' }); max.act('jump'); max.expr('big'); later(() => N.setFace('q'), 900); },
      () => { sayB('Not so fast, Max!', 2.6); N.setFace('scan'); const g = G(); g && g.to(N.head.rotation, { z: .22, duration: .18, yoyo: true, repeat: 5 }); max.expr('surprised'); later(() => { N.setFace('wink'); max.expr('happy'); }, 2200); },
      () => { const g = G(); [mum, dad].forEach((c, i) => { c.lookAt(null); kill(c.root.position); g && g.to(c.root.position, { x: -2.4 - i * .1, z: -5.4 - i * .5, duration: 1.1, ease: 'power1.inOut', onComplete: () => { c.root.visible = false; } }); g && g.to(c.root.rotation, { y: -1.6, duration: .3 }); });
        cases.forEach(c => g && g.to(c.position, { x: -3.4, duration: .9, delay: .3, onComplete: () => c.visible = false }));
        later(() => { sfx('honk'); carGo = 0; }, 1400);
        later(() => { max.act('wave'); bot.act('wave'); dog.wag(true); dog.runPath([[-1.5, -4.9], [-2.3, -3.9]], 2.4, () => { dog.face(-3.4, 2); dog.bark(3); dog.jump(.25); }); }, 1900); }
    ];
    const cams = {
      cover: { pos: V(-5.4, 2.1, -11.6), tgt: V(.2, 1.55, -3.9), fov: 44, shift: .17 },
      story: { pos: V(-3.2, 1.7, -11.0), tgt: V(-.55, 1.1, -4.6), fov: 44, shift: .24 },
      rule: { pos: V(6.2, 1.75, 3.9), tgt: V(6.1, 1.0, -.6), fov: 44, shift: .24 },
      milk: { pos: V(2.2, 1.55, 3.4), tgt: V(2.05, .9, -.8), fov: 44, shift: .24 },
      juice: { pos: V(1.35, 1.6, 3.2), tgt: V(1.3, 1.0, -.9), fov: 42, shift: .24 },
      meat: { pos: V(1.5, 1.75, 4.2), tgt: V(1.5, .85, -1.0), fov: 46, shift: .24 },
      choc: { pos: V(5.95, 1.55, 4.1), tgt: V(5.95, 1.0, -.2), fov: 42, shift: .24 },
      pasta: { pos: V(-.4, 1.6, 2.7), tgt: V(-.55, 1.1, -1.3), fov: 44, shift: .24 },
      chips: { pos: V(6.1, 1.75, 4.4), tgt: V(6.1, .85, -1.2), fov: 46, shift: .24 },
      final: { pos: V(-5.2, 1.9, -11.0), tgt: V(-.3, 1.4, -4.3), fov: 44, shift: .3 } };
    const OUT = new Set(['cover', 'story', 'final']);
    const DUR = { milk: 5200, juice: 4800, meat: 4600, choc: 5800, pasta: 3000, chips: 4600 };
    return { scene: sc, exposure: .72, bloom: { strength: .25, radius: .45, threshold: 2.0 }, grade: { vig: .25, tint: '#fffdf6', sat: 1.2 }, cams,
      mode(m) { reset(); cur = m; STAGE[m] && STAGE[m](); const g = G(), ex = OUT.has(m) ? .72 : .64; kill(world.r); g ? g.to(world.r, { toneMappingExposure: ex, duration: .8 }) : world.r.toneMappingExposure = ex; },
      update(dt, t) { max.update(dt, t); mum.update(dt, t); dad.update(dt, t); bot.update(dt, t); dog.update(dt); pastaFrame(dt); beamFrame(dt);
        wtex.offset.x = t * .02; wtex.offset.y = Math.sin(t * .3) * .03; duck.position.y = .09 + Math.sin(t * 2) * .015; duck.rotation.y = t * .15; duck.position.x = 6.4 + Math.sin(t * .2) * .9; duck.position.z = -7.6 + Math.cos(t * .17) * .5;
        flies.forEach((f, i) => { const u = f.userData, k = t * .5 + u.ph; f.position.set(u.c[0] + Math.sin(k) * 1.4, u.c[1] + Math.sin(k * 2.3) * .3, u.c[2] + Math.cos(k * .8) * 1.1); f.rotation.y = -k + Math.PI / 2; const w = Math.sin(t * 22 + i) * .9; u.L.rotation.z = w; u.R.rotation.z = -w; });
        if (carGo !== null) { carGo += dt; carV = Math.min(6, carV + dt * 3.5); car.position.z += carV * dt; spinWheels(carV * dt / .34); if (car.position.z > 16) { car.visible = false; carGo = null; } } },
      react(arg) { if (cur === 'story') { STORY[arg] && STORY[arg](); return; } GAG[cur] && GAG[cur](); },
      wrong() { N.setFace('q'); later(() => N.setFace(null), 1400); max.act('think'); },
      dur: k => DUR[k] || 4000
    };
  }
};
