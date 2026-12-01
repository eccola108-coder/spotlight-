/* "some / any" (Spotlight 4, Modular Test 3B, ex. 3) — a midnight kitchen: Tom in pyjamas sneaks in for a snack,
   Chef-Bot helps, a greedy mouse lives in the cupboard and the puppy steals everything. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createRobot } from './rig.js';
import { createDog } from './dog.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, std, phy, emis, add, box, group, kid, backdrop, windowFrame } = H;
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
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0017; s.userData.sy = c.height * .0017; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .36), h.z + (o.dz ?? 0));
    if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { G() && G().killTweensOf(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 60) {
  const mk = a => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: a ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; sc.add(s); return s; });
  const P = { s: mk(true), d: mk(false) }, K = { s: 0, d: 0 };
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return; const kind = o.drop ? 'd' : 's';
    for (let i = 0; i < cnt; i++) { const s = P[kind][K[kind]++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .08);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .3, d = o.dur || .9;
      g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(o.fall ? -.5 : .05, o.up ?? .5), z: at.z + rnd(-sp, sp) * .6, duration: d, ease: o.fall ? 'power1.in' : 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => [...P.s, ...P.d].forEach(s => { G() && G().killTweensOf(s.position); G() && G().killTweensOf(s.material); s.visible = false; }); return fn;
}

/* ---------- props ---------- */
function makeMilk() { const g = new THREE.Group(); const t = textTex(['MILK'], { w: 256, h: 256, bg: '#ffffff', ink: '#2563eb', font: 'bold 70px sans-serif', frame: '#60a5fa' });
  box(g, .12, .2, .12, std('#ffffff', { map: t, roughness: .5 }), [0, .1, 0], [0, 0, 0], .01); const roof = new THREE.Shape(L2([[-.06, 0], [.06, 0], [0, .06]]));
  add(g, new THREE.ExtrudeGeometry(roof, { depth: .12, bevelEnabled: false }), std('#60a5fa'), [0, .2, -.06]); return keepAll(g); }
function makeMouse() { const g = new THREE.Group(), grey = std('#cbd5e1', { roughness: .8 }), pink = std('#f9a8d4');
  add(g, new THREE.SphereGeometry(.07, 16, 12), grey, [0, .07, 0], [0, 0, 0], [1, .9, 1.3]); const head = group(g, [0, .1, .08]);
  add(head, new THREE.SphereGeometry(.045, 14, 10), grey, [0, 0, 0], [0, 0, 0], [1, .9, 1.2]); add(head, new THREE.SphereGeometry(.01, 8, 6), pink, [0, 0, .055]);
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.03, 12, 10), grey, [s * .035, .04, -.01], [0, 0, 0], [1, 1, .3]); add(head, new THREE.SphereGeometry(.02, 10, 8), pink, [s * .035, .04, -.004], [0, 0, 0], [1, 1, .3]); add(head, new THREE.SphereGeometry(.008, 8, 6), std('#111827'), [s * .018, .015, .045]); }
  const tail = new THREE.CatmullRomCurve3([V(0, .05, -.09), V(0, .03, -.18), V(.05, .08, -.25), V(.02, .14, -.27)]); add(g, new THREE.TubeGeometry(tail, 16, .006, 6), pink);
  const bisc = add(g, new THREE.CylinderGeometry(.04, .04, .012, 18), std('#d6a35c', { roughness: .8 }), [0, .1, .13], [Math.PI / 2, 0, 0]); g.userData = { head, bisc }; return keepAll(g); }
function makeSausages() { const g = new THREE.Group(), m = phy('#b45309', { roughness: .4, clearcoat: .6 });
  const segs = []; for (let i = 0; i < 6; i++) { const s = group(i ? segs[i - 1] : g, i ? [0, 0, -.11] : [0, 0, 0]); add(s, new THREE.CapsuleGeometry(.025, .07, 6, 10), m, [0, 0, -.05], [Math.PI / 2, 0, 0]); segs.push(s); }
  g.userData.segs = segs; return keepAll(g); }
function makeChicken() { const g = new THREE.Group(), gold = phy('#c2741f', { roughness: .45, clearcoat: .7 }), bone = std('#fef3c7');
  add(g, new THREE.CylinderGeometry(.24, .2, .03, 32), std('#f8fafc', { roughness: .3 }), [0, .015, 0]);
  add(g, new THREE.SphereGeometry(.13, 24, 18), gold, [0, .11, 0], [0, 0, 0], [1.25, .85, 1]);
  for (const s of [-1, 1]) { add(g, new THREE.CapsuleGeometry(.04, .08, 6, 12), gold, [.1, .1, s * .09], [0, 0, -1.0], [1, 1, 1]); add(g, new THREE.CylinderGeometry(.012, .012, .06, 8), bone, [.17, .15, s * .09], [0, 0, -1.0]); add(g, new THREE.SphereGeometry(.018, 8, 6), bone, [.19, .17, s * .09]); }
  for (let i = 0; i < 6; i++) add(g, new THREE.SphereGeometry(.025, 8, 6), std(i % 2 ? '#16a34a' : '#ef4444'), [Math.cos(i) * .19, .04, Math.sin(i) * .19]); return keepAll(g); }
function makeBowl(col) { const g = new THREE.Group(); add(g, new THREE.LatheGeometry(L2([[0, 0], [.07, 0], [.11, .02], [.14, .08], [.135, .085]]), 28), phy(col, { roughness: .3, clearcoat: .8, side: THREE.DoubleSide }), [0, 0, 0]); return keepAll(g); }
function makeGlass(h = .16) { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.05, .045, h, 20, 1, true), phy('#e0f2fe', { transparent: true, opacity: .28, roughness: .05, side: THREE.DoubleSide, depthWrite: false }), [0, h / 2, 0]).renderOrder = 4;
  add(g, new THREE.CircleGeometry(.045, 20), phy('#e0f2fe', { transparent: true, opacity: .35, roughness: .05 }), [0, .002, 0], [-Math.PI / 2, 0, 0]); return keepAll(g); }
function makeJug(liq) { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.07, .085, .22, 22, 1, true), phy('#e0f2fe', { transparent: true, opacity: .3, roughness: .05, side: THREE.DoubleSide, depthWrite: false }), [0, .11, 0]).renderOrder = 4;
  add(g, new THREE.TorusGeometry(.05, .01, 8, 16, Math.PI), phy('#e0f2fe', { transparent: true, opacity: .5 }), [-.08, .12, 0], [0, 0, Math.PI / 2]);
  const fill = add(g, new THREE.CylinderGeometry(.065, .08, 1, 20), phy(liq, { transparent: true, opacity: .75, roughness: .1 }), [0, .005, 0]); fill.geometry.translate(0, .5, 0); fill.scale.y = .001; g.userData.fill = fill; return keepAll(g); }
function makePlant() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.08, .06, .12, 20), phy('#c2410c', { roughness: .6 }), [0, .06, 0]); add(g, new THREE.CylinderGeometry(.072, .072, .01, 20), std('#57534e'), [0, .115, 0]);
  const segs = []; let parent = g, at = [0, .12, 0]; const stem = std('#4d7c0f', { roughness: .6 });
  for (let i = 0; i < 3; i++) { const s = group(parent, at); add(s, new THREE.CylinderGeometry(.008, .01, .1, 8), stem, [0, .05, 0]); add(s, new THREE.SphereGeometry(.035, 10, 8), std('#65a30d'), [i % 2 ? .03 : -.03, .06, 0], [0, 0, i % 2 ? -.6 : .6], [1.4, .35, .8]); segs.push(s); parent = s; at = [0, .1, 0]; }
  const flower = group(segs[2], [0, .11, 0]); for (let i = 0; i < 6; i++) add(flower, new THREE.SphereGeometry(.025, 10, 8), std('#f472b6'), [Math.cos(i) * .03, 0, Math.sin(i) * .03], [0, 0, 0], [1, .4, 1]); add(flower, new THREE.SphereGeometry(.018, 10, 8), std('#facc15'), [0, .005, 0]);
  flower.scale.setScalar(.01); g.userData = { segs, flower }; return keepAll(g); }

/* ======================================================================================= */
export const SA_SCENES = {
  kitchen(world) {
    setSeed(3033); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .12; sc.background = new THREE.Color('#0b1024');
    // room
    add(sc, new THREE.PlaneGeometry(10, 8), std('#ffffff', { map: tileTex('#e2e8f0', '#94a3b8', 8, [6, 5]), roughness: .5 }), [0, 0, 1], [-Math.PI / 2, 0, 0]);
    const wall = std('#ffffff', { map: wallTex('#bfdbfe', 'dots', [5, 2]), roughness: .9 });
    const back = new THREE.Shape(L2([[-5, 0], [5, 0], [5, 2.8], [-5, 2.8]])); const win = new THREE.Path(L2([[-1.4, 1.0], [-.2, 1.0], [-.2, 2.1], [-1.4, 2.1]])); back.holes.push(win);
    add(sc, new THREE.ExtrudeGeometry(back, { depth: .12, bevelEnabled: false }), wall, [0, 0, -3.12]).castShadow = false;
    windowFrame(sc, -.8, 1.55, 1.2, 1.1, -3.0, '#ffffff'); const night = backdrop(sc, 'night', [-.8, 1.7, -4.2], 4, 3, 1.2);
    const moon = add(sc, new THREE.SphereGeometry(.18, 24, 18), emis('#fef9c3', 2.2), [-.5, 1.95, -4.0], [0, 0, 0], null, false);
    add(sc, new THREE.BoxGeometry(.12, 2.8, 8), wall, [5.06, 1.4, 1]); add(sc, new THREE.PlaneGeometry(10, 8), std('#1e293b'), [0, 2.8, 1], [Math.PI / 2, 0, 0], null, false);
    // counter + sink + wall cupboard
    const cab = std('#ffffff', { map: woodTex('#f5f0e6', [1, 1]), roughness: .6 }), top = std('#475569', { roughness: .35 });
    box(sc, 2.4, .88, .62, cab, [1.9, .44, -2.7], [0, 0, 0], .02); box(sc, 2.5, .05, .66, top, [1.9, .905, -2.7], [0, 0, 0], .01);
    add(sc, new THREE.CylinderGeometry(.015, .015, .25, 8), std('#cbd5e1', { metalness: 1, roughness: .2 }), [1.1, 1.05, -2.85], [.5, 0, 0]);
    { const inn = std('#e9d8b4', { roughness: .8 });   // a hollow cupboard: back, top, bottom and sides — so the jar and the mouse really sit inside
      box(sc, 1.1, .7, .03, inn, [2.15, 1.8, -3.0], [0, 0, 0], .01); for (const y of [1.465, 2.135]) box(sc, 1.1, .03, .36, cab, [2.15, y, -2.84], [0, 0, 0], .01);
      for (const x of [1.615, 2.685]) box(sc, .03, .7, .36, cab, [x, 1.8, -2.84], [0, 0, 0], .01); }
    const doors = [-1, 1].map(s => { const d = group(sc, [2.15 + s * .55, 1.8, -2.65]); box(d, .54, .66, .03, std('#fde68a', { roughness: .5 }), [-s * .27, 0, 0], [0, 0, 0], .01); add(d, new THREE.SphereGeometry(.02, 10, 8), std('#92400e'), [-s * .5, 0, .02]); d.children.forEach(m => m.userData.keep = true); return d; });
    const jar = group(sc, [2.15, 1.48, -2.85]); add(jar, new THREE.CylinderGeometry(.1, .1, .22, 22, 1, true), phy('#e0f2fe', { transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }), [0, .11, 0]);
    add(jar, new THREE.CylinderGeometry(.105, .105, .03, 22), std('#ef4444'), [0, .235, 0]); add(jar, new THREE.SphereGeometry(.02, 8, 6), std('#d6a35c'), [.03, .02, .02]); add(jar, new THREE.SphereGeometry(.015, 8, 6), std('#d6a35c'), [-.04, .015, -.02]);
    // fridge with a door and a light inside
    const fx = 3.75, fz = -2.45; box(sc, .82, 1.9, .72, phy('#f8fafc', { roughness: .25, clearcoat: .5 }), [fx, .95, fz], [0, 0, 0], .04);
    add(sc, new THREE.PlaneGeometry(.7, 1.7), new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#e0f2fe', emissiveIntensity: .0 }), [fx, .95, fz + .3]).name = 'fridgeIn';
    for (const y of [.55, 1.0, 1.45]) box(sc, .68, .02, .5, std('#e2e8f0', { transparent: true, opacity: .6 }), [fx, y, fz + .02], [0, 0, 0], .005);
    const fdoor = group(sc, [fx + .41, .95, fz + .37]); box(fdoor, .82, 1.88, .06, phy('#f1f5f9', { roughness: .25, clearcoat: .6 }), [-.41, 0, .03], [0, 0, 0], .04); box(fdoor, .04, .5, .04, std('#94a3b8', { metalness: .8 }), [-.75, .2, .08], [0, 0, 0], .01);
    add(fdoor, new THREE.PlaneGeometry(.16, .16), std('#ffffff', { map: textTex(['😋'], { w: 128, h: 128, bg: '#fde68a', ink: '#000', font: '90px sans-serif', frame: null }) }), [-.3, .5, .062], [0, 0, .1], null, false);
    fdoor.traverse(m => { if (m.isMesh) m.userData.keep = true; });
    const flight = new THREE.PointLight('#dbeafe', 0, 4, 1.4); flight.position.set(fx, 1.2, fz + .6); sc.add(flight);
    // table, chairs, pendant lamp
    const wood = std('#ffffff', { map: woodTex('#a16207', [1, 1]), roughness: .55 });
    box(sc, 1.5, .05, .85, wood, [2.35, .75, -.45], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sc, .06, .74, .06, wood, [2.35 + sx * .66, .37, -.45 + sz * .34]);
    for (const [x, z, r] of [[1.35, -.45, Math.PI / 2], [1.65, -1.2, 0]]) { const ch = group(sc, [x, 0, z], [0, r, 0]); box(ch, .44, .05, .44, wood, [0, .46, 0], [0, 0, 0], .01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ch, .04, .46, .04, wood, [sx * .19, .23, sz * .19]); box(ch, .44, .45, .04, wood, [0, .72, -.2], [0, 0, 0], .01); }
    add(sc, new THREE.CylinderGeometry(.004, .004, .7, 4), std('#111827'), [2.35, 2.45, -.45]); add(sc, new THREE.ConeGeometry(.28, .22, 28, 1, true), std('#f59e0b', { side: THREE.DoubleSide, roughness: .6 }), [2.35, 2.0, -.45]);
    add(sc, new THREE.SphereGeometry(.06, 12, 10), emis('#fff7d6', 3), [2.35, 1.93, -.45], [0, 0, 0], null, false);
    box(sc, .8, .06, .5, std('#7c3aed', { roughness: .9 }), [4.2, .03, .6], [0, -.3, 0], .03);
    mergeStatic(sc);
    // night light: blue moonlight + a warm pool over the table
    const moonL = new THREE.DirectionalLight('#93c5fd', 1.4); moonL.position.set(-3, 5, -6); moonL.target.position.set(2, 0, 0); moonL.castShadow = true; moonL.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
    Object.assign(moonL.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); moonL.shadow.bias = -.0004; moonL.shadow.normalBias = .03; sc.add(moonL, moonL.target);
    sc.add(new THREE.HemisphereLight('#6b7bb8', '#1e1b2e', .9));
    const lampL = new THREE.PointLight('#ffd89a', 3.2, 4.5, 1.4); lampL.position.set(2.35, 1.85, -.45); sc.add(lampL);
    const fillL = new THREE.PointLight('#c7d2fe', 1.2, 7, 1.5); fillL.position.set(3.0, 2.3, 2.2); sc.add(fillL);
    const fridgeIn = sc.getObjectByName('fridgeIn');
    const cupL = new THREE.PointLight('#ffe7b0', 0, 1.6, 1.5); cupL.position.set(2.15, 1.95, -2.7); sc.add(cupL);

    /* ---- people, pets and food ---- */
    const tom = kid(sc, 'tom', [0, 0, 0], 0), bot = createRobot({ color: '#e2e8f0' }); sc.add(bot.root);
    const hat = group(bot.head, [0, .2, 0]); add(hat, new THREE.CylinderGeometry(.15, .15, .14, 22), std('#ffffff', { roughness: .8 }), [0, .02, 0]); for (let i = 0; i < 6; i++) add(hat, new THREE.SphereGeometry(.08, 12, 10), std('#ffffff', { roughness: .8 }), [Math.cos(i) * .08, .12, Math.sin(i) * .08]); keepAll(hat);
    const arms = bot.rig.children.filter(c => c.isGroup && c !== bot.head && Math.abs(Math.abs(c.position.x) - .25) < .01);
    const dog = createDog(); sc.add(dog.root);
    const milk = makeMilk(), mouse = makeMouse(), saus = makeSausages(), chicken = makeChicken(), chips = makeBowl('#f59e0b'), glass = makeGlass(), lemon = makeJug('#fde047'), water = makeJug('#7dd3fc'), plant = makePlant();
    const glassFill = add(glass, new THREE.CylinderGeometry(.046, .043, 1, 20), phy('#fde047', { transparent: true, opacity: .8, roughness: .1 }), [0, .005, 0]); glassFill.geometry.translate(0, .5, 0); glassFill.scale.y = .001; glassFill.userData.keep = true;
    const puddle = add(sc, new THREE.CircleGeometry(.3, 28), phy('#fde047', { transparent: true, opacity: .7, roughness: .05 }), [2.78, .777, -.38], [-Math.PI / 2, 0, 0], [.01, .01, .01], false); puddle.userData.keep = true;
    const chip = add(dog.head, new THREE.BoxGeometry(.05, .008, .03), std('#fbbf24'), [0, .03, .14], [0, .4, .2]); chip.userData.keep = true;
    const tash = add(tom.head, new THREE.CapsuleGeometry(.025, .12, 6, 10), std('#ffffff', { roughness: .6 }), [0, -.085, .225], [0, 0, Math.PI / 2], [1, .7, .6]); tash.userData.keep = true;
    sc.add(milk, mouse, saus, chicken, chips, glass, lemon, water, plant);
    const say = bubbles(sc), burst = bursts(sc);
    const kill = o => G() && G().killTweensOf(o);
    const ITEMS = { milk, mouse, saus, chicken, chips, glass, lemon, water, plant };
    let cur = null;
    function reset() { clearLater(); say.clear(); burst.clear();
      Object.values(ITEMS).forEach(o => { kill(o.position); kill(o.rotation); o.visible = false; });
      milk.position.set(fx - .15, 1.47, fz + .05); milk.rotation.set(0, 0, 0); sc.add(milk);
      mouse.position.set(2.15, 1.735, -2.86); mouse.rotation.set(0, .25, 0); mouse.scale.setScalar(1.8); kill(mouse.userData.head.rotation); mouse.userData.head.rotation.set(0, 0, 0); mouse.userData.bisc.visible = true;
      doors.forEach(d => { kill(d.rotation); d.rotation.y = 0; }); kill(fdoor.rotation); fdoor.rotation.y = 0; flight.intensity = 0; fridgeIn.material.emissiveIntensity = 0;
      chicken.position.set(2.2, .775, -.45); chips.position.set(2.82, .775, -.3); glass.position.set(2.82, .775, -.38); kill(glassFill.scale); glassFill.scale.y = .001; kill(puddle.scale); puddle.scale.setScalar(.01);
      lemon.position.set(0, 0, 0); kill(lemon.userData.fill.scale); lemon.userData.fill.scale.y = .9; water.position.set(2.75, .775, -.62); kill(water.userData.fill.scale); water.userData.fill.scale.y = .001;
      plant.position.set(2.15, .775, -.5); plant.scale.setScalar(1.7); plant.userData.segs.forEach(s => { kill(s.rotation); s.rotation.set(0, 0, 0); }); kill(plant.userData.flower.scale); plant.userData.flower.scale.setScalar(.01);
      tom.root.visible = true; kill(tom.root.position); kill(tom.root.rotation); tom.setPose('rest'); tom.expr('happy'); tom.lookAt(null); tash.visible = false;
      bot.root.visible = true; kill(bot.root.position); kill(bot.root.rotation); arms.forEach(a => { kill(a.rotation); a.rotation.x = 0; });
      [lemon, water].forEach(j => { if (j.parent !== sc) sc.attach(j); }); dog.root.visible = false; chip.visible = false; kill(saus.position); if (saus.parent !== sc) sc.attach(saus);
      saus.userData.segs.forEach(s => { kill(s.rotation); s.rotation.set(0, 0, 0); }); drops.forEach(d => d.visible = false); }
    const put = (c, x, z, ry) => { c.root.position.set(x, 0, z); c.root.rotation.y = ry; };
    const drops = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), phy('#38bdf8', { roughness: .05, transparent: true, opacity: .9 })); m.visible = false; sc.add(m); return m; }); let dk = 0;
    function stream(jug, target) { const d = drops[dk++ % drops.length], a = jug.localToWorld(V(.07, .2, 0)), b = target.getWorldPosition(V(0, 0, 0)).add(V(0, .1, 0)), p = { k: 0 }, g = G(); if (!g) return;
      d.visible = true; d.position.copy(a); g.to(p, { k: 1, duration: .45, ease: 'none', onUpdate: () => { d.position.lerpVectors(a, b, p.k); d.position.y += Math.sin(p.k * Math.PI) * .18; }, onComplete: () => { d.visible = false; } }); }
    const hold = (arm, obj) => { arm.add(obj); obj.position.set(0, -.3, .06); obj.rotation.set(0, 0, 0); };
    /* each scene: set the stage when the slide opens, and play the gag after the right answer */
    const STAGE = {
      milk() { put(tom, fx - .35, fz + 1.15, Math.PI + .25); put(bot, .9, -.2, .9); milk.visible = true; tom.lookAt(fdoor); },
      biscuits() { put(tom, 2.85, -1.85, -2.53); put(bot, 3.6, -.6, -1.0); mouse.visible = false; cupL.intensity = 0; tom.lookAt(V(2.15, 1.8, -2.7)); tom.setPose({ armR: [-2.4, 0, -.2], elbowR: [-.3, 0, 0] }); },
      sausages() { put(tom, 1.2, -.1, .7); put(bot, 3.1, .1, -.9); saus.visible = true; tom.lookAt(bot.head); },
      lemonade() { put(tom, 2.3, -1.2, .3); put(bot, 3.45, -.38, -1.5); glass.visible = true; lemon.visible = true; hold(arms[1], lemon); tom.lookAt(glass); },
      water() { put(tom, 2.3, -1.2, .1); put(bot, 3.45, -.55, -1.5); plant.visible = true; water.visible = true; plant.userData.segs.forEach((s, i) => s.rotation.z = .55 + i * .2); tom.lookAt(plant); },
      chicken() { put(tom, 2.3, -1.2, .15); put(bot, 3.6, -1.1, -.9); chicken.visible = true; chips.visible = true; dog.root.visible = true; dog.reset([3.45, 0, .35], -.75); chip.visible = true; tom.lookAt(chips); }
    };
    const GAG = {
      milk() { const g = G(); sfx('creak'); g && g.to(fdoor.rotation, { y: 1.9, duration: .7, ease: 'power2.out' }); g && g.to(flight, { intensity: 4, duration: .5 }); g && g.to(fridgeIn.material, { emissiveIntensity: 1.2, duration: .5 }); tom.expr('big');
        later(() => { tom.setPose({ armR: [-1.0, 0, -.2], elbowR: [-.5, 0, 0] }, .3); }, 800);
        later(() => { tom.bones.handR.attach(milk); g && g.to(milk.position, { x: 0, y: -.06, z: .04, duration: .3 }); kill(tom.root.rotation); g && g.to(tom.root.rotation, { y: .35, duration: .5 }); }, 1200);
        later(() => { tom.setPose({ armR: [-1.15, 0, -.35], elbowR: [-2.1, 0, 0] }, .35); sfx('gulp'); }, 1900);
        later(() => { tash.visible = true; G() && G().from(tash.scale, { x: .1, duration: .3 }); tom.setPose('rest', .4); say(tom, 'Mmm! Some milk!', 2.6); bot.act('cheer'); }, 3100); },
      biscuits() { const g = G(); sfx('creak'); doors.forEach((d, i) => g && g.to(d.rotation, { y: (i ? -1 : 1) * 1.8, duration: .6, ease: 'back.out(1.4)' })); later(() => { mouse.visible = true; }, 150); g && g.to(cupL, { intensity: .7, duration: .5 });
        later(() => { const m = mouse.userData; g && g.to(m.bisc.position, { z: .1, duration: .12, yoyo: true, repeat: 7 }); sfx('crunch'); burst(V(2.15, 1.78, -2.7), '#d6a35c', 14, { drop: true, size: .03, fall: true, spread: .15 }); }, 700);
        later(() => { mouse.userData.bisc.visible = false; say({ head: mouse.userData.head, say() {} }, 'Squeak! Sorry!', 2.4, { dy: .18 }); sfx('squeak'); tom.expr('surprised'); tom.setPose('rest', .4); }, 1900);
        later(() => { tom.act('shake'); }, 2500); },
      sausages() { const g = G(); dog.root.visible = true; dog.reset([5.4, 0, .9], -Math.PI / 2); dog.head.attach(saus); saus.position.set(0, -.04, .16); saus.rotation.set(0, Math.PI / 2, 0); dog.wag(true);
        say(bot, 'I’m sorry…', 2.0, { dx: -.5 }); bot.act('wave');
        later(() => { dog.runPath([[3.5, .6], [1.8, .9], [-1.0, .6]], 3.2, () => { dog.root.visible = false; }); saus.userData.segs.forEach((s, i) => g && g.to(s.rotation, { y: .5, duration: .15, yoyo: true, repeat: 15, delay: i * .03 })); sfx('zoom'); }, 900);
        later(() => { tom.expr('surprised'); tom.act('laugh'); say(tom, 'My sausages!', 2.2, { dx: -.3 }); }, 1900); },
      lemonade() { const g = G(), a = arms[1], f = lemon.userData.fill; say(bot, 'Beep! Some lemonade!', 2.4, { dx: -1.0 }); a.rotation.z = -.15;
        later(() => { g && g.to(a.rotation, { x: -1.3, duration: .5 }); g && g.to(lemon.rotation, { x: 1.6, duration: .6, delay: .3 }); g && g.to(f.scale, { y: .25, duration: 2.0, delay: .6 }); g && g.to(glassFill.scale, { y: .16, duration: 1.0, delay: .7 }); sfx('pour'); }, 600);
        later(() => { g && g.to(puddle.scale, { x: 1, y: 1, z: 1, duration: 1.4 }); for (let i = 0; i < 6; i++) later(() => burst(V(2.82, .97, -.38), '#fde047', 10, { size: .05, up: .9, spread: .12 }), i * 220); sfx('fizz'); tom.expr('big'); tom.act('laugh'); }, 1800);
        later(() => { g && g.to(a.rotation, { x: 0, duration: .5 }); g && g.to(lemon.rotation, { x: 0, duration: .5 }); say(bot, 'Oops!', 1.8, { dx: -.4 }); }, 3400); },
      water() { const g = G(); say({ head: plant.userData.segs[2], say() {} }, 'Water…', 2.0, { bg: '#ecfccb', dy: .2 }); sfx('sigh');
        later(() => { hold(arms[1], water); g && g.to(water.userData.fill.scale, { y: .85, duration: .5 }); }, 1500);
        later(() => { g && g.to(arms[1].rotation, { x: -1.2, duration: .5 }); g && g.to(water.rotation, { x: 1.4, duration: .5, delay: .2 }); sfx('pour'); for (let i = 0; i < 14; i++) later(() => stream(water, plant.userData.segs[2]), 300 + i * 90); }, 2100);
        later(() => { plant.userData.segs.forEach((s, i) => g && g.to(s.rotation, { z: 0, duration: .7, ease: 'back.out(2)', delay: i * .1 })); g && g.to(plant.userData.flower.scale, { x: 1.3, y: 1.3, z: 1.3, duration: .6, delay: .5, ease: 'back.out(3)' });
          burst(V(2.05, 1.2, -.6), '#f9a8d4', 18, { spread: .3 }); sfx('pop'); tom.act('clap'); }, 3300);
        later(() => { g && g.to(arms[1].rotation, { x: 0, duration: .5 }); g && g.to(water.rotation, { x: 0, duration: .5 }); }, 3800); },
      chicken() { burst(V(2.2, 1.0, -.45), '#fde68a', 14, { spread: .25 }); for (let i = 0; i < 4; i++) later(() => burst(V(2.2 + rnd(-.1, .1), .95, -.45), '#e5e7eb', 3, { size: .1, up: .6, spread: .05, dur: 1.4 }), i * 300);
        later(() => { say(tom, 'Where are the chips?!', 2.4, { dx: .05 }); tom.expr('surprised'); }, 600);
        later(() => { dog.bark(2); dog.jump(.3); dog.wag(true); later(() => { G() && G().to(chip.position, { y: .3, duration: .25, yoyo: true, repeat: 1 }); }, 300); }, 2000);
        later(() => { tom.act('laugh'); bot.act('jump'); }, 2600); }
    };
    const cams = { cover: { pos: V(1.7, 2.0, 5.6), tgt: V(2.3, 1.1, -1.2), fov: 46, shift: .14 }, rule: { pos: V(1.8, 1.9, 5.0), tgt: V(2.5, 1.1, -1.0), fov: 44, shift: .2 },
      milk: { pos: V(2.6, 1.6, 2.2), tgt: V(3.35, 1.15, -1.7), fov: 44, shift: .2 }, biscuits: { pos: V(1.85, 1.8, .55), tgt: V(2.2, 1.62, -2.8), fov: 40, shift: .2 },
      sausages: { pos: V(1.7, 1.75, 4.6), tgt: V(2.4, .8, -.3), fov: 46, shift: .2 }, lemonade: { pos: V(2.15, 1.65, 3.1), tgt: V(2.65, .95, -.6), fov: 42, shift: .2 },
      water: { pos: V(2.15, 1.65, 3.1), tgt: V(2.65, 1.0, -.6), fov: 42, shift: .2 }, chicken: { pos: V(2.2, 1.7, 3.3), tgt: V(2.7, .9, -.5), fov: 42, shift: .2 },
      final: { pos: V(1.7, 2.0, 5.6), tgt: V(2.3, 1.1, -1.2), fov: 46, shift: .2 } };
    return { scene: sc, exposure: .95, bloom: { strength: .35, radius: .5, threshold: 1.2 }, grade: { vig: .4, tint: '#eef2ff', sat: 1.1 }, cams,
      mode(m) { reset(); cur = m; if (STAGE[m]) STAGE[m](); else { put(tom, 1.6, .2, .9); put(bot, 3.2, -.2, -1.1); chicken.visible = true; plant.visible = true; if (m === 'final') { later(() => { tom.act('wave'); bot.act('wave'); }, 900); } } },
      update(dt, t) { tom.update(dt, t); bot.update(dt, t); if (dog.root.visible) dog.update(dt); if (mouse.visible) mouse.userData.head.rotation.z = Math.sin(t * 7) * .12; },
      react() { GAG[cur] && GAG[cur](); },
      wrong() { tom.act('think'); }
    };
  }
};
