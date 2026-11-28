/* A little corner shop (Spotlight 6a "Make a meal of it!"): shelves, fridge, counter, cash register, shopkeeper,
   and the eight book products modelled in 3D with price tags. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, std, phy, emis, add, box, group, kid, roomShell, plant } = H;

export const PRODUCTS = [
  { key: 'biscuits',  c: 'packet', w: 'biscuits',  price: '£1.09' },
  { key: 'chocolate', c: 'bar',    w: 'chocolate', price: '£1.15' },
  { key: 'potatoes',  c: 'kilo',   w: 'potatoes',  price: '£2.15' },
  { key: 'bread',     c: 'loaf',   w: 'bread',     price: '89p' },
  { key: 'jam',       c: 'jar',    w: 'jam',       price: '£1.10' },
  { key: 'milk',      c: 'carton', w: 'milk',      price: '95p' },
  { key: 'coke',      c: 'bottle', w: 'Coke',      price: '79p' },
  { key: 'beans',     c: 'tin',    w: 'beans',     price: '67p' }
];

const label = (lines, bg, ink = '#ffffff', w = 256, h = 256, font = 'bold 54px sans-serif') => textTex(lines, { w, h, bg, ink, font, frame: null });
function priceTag(text) { const g = new THREE.Group();
  add(g, new THREE.PlaneGeometry(.17, .085), new THREE.MeshStandardMaterial({ map: textTex([text], { w: 256, h: 128, bg: '#fffef5', ink: '#111827', font: 'bold 72px sans-serif', frame: '#111827' }), roughness: .8, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
  return g; }

/* the eight products (origin at the bottom centre, ~25–30 cm) — modelled after the book pictures */
const L2 = (pts) => pts.map(p => new THREE.Vector2(p[0], p[1]));
function lumpy(r, seed) { const g = new THREE.SphereGeometry(r, 18, 14), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .09 * Math.sin(v.x * 60 + seed) * Math.cos(v.y * 50 + seed * 2) + .06 * Math.sin(v.z * 80 + seed * 3); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; }
const POTATO_T = tex(256, 256, (x) => { x.fillStyle = '#c9a063'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${90 + srand() * 40},${60 + srand() * 30},30,${.25 + srand() * .4})`; x.beginPath(); x.arc(srand() * 256, srand() * 256, 1 + srand() * 3, 0, 7); x.fill(); } });
export const MAKE = {
  biscuits() { const g = new THREE.Group();
    const t = tex(512, 256, (x) => { x.fillStyle = '#f472b6'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fbcfe8'; x.fillRect(0, 170, 512, 86); x.fillStyle = '#fde047'; x.save(); x.translate(256, 128); x.rotate(-.3); x.fillRect(-300, -12, 600, 24); x.restore();
      for (let i = 0; i < 3; i++) { x.fillStyle = '#c2803c'; x.beginPath(); x.arc(110 + i * 70, 200, 34, 0, 7); x.fill(); x.fillStyle = '#8a5524'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(100 + i * 70 + (k % 3) * 10, 190 + (k / 3 | 0) * 18, 3, 0, 7); x.fill(); } }
      x.fillStyle = '#ffffff'; x.font = 'bold 64px sans-serif'; x.fillText('Biscuits', 40, 90); });
    box(g, .28, .1, .13, std('#ffffff', { map: t, roughness: .45 }), [-.03, .05, 0], [0, 0, 0], .012);
    const bt = tex(128, 128, (x) => { x.fillStyle = '#d08a42'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#a0632b'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.fillStyle = '#8a5524'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(34 + (i % 3) * 30, 34 + (i / 3 | 0) * 30, 4, 0, 7); x.fill(); } });
    const bm = [std('#c27c38', { roughness: .85 }), std('#ffffff', { map: bt, roughness: .85 }), std('#ffffff', { map: bt, roughness: .85 })];
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .014, 28), bm); m.position.set(.13 + i * .016, .05, 0); m.rotation.set(0, 0, Math.PI / 2 + .12); m.castShadow = true; g.add(m); }
    box(g, .02, .1, .13, std('#ec4899', { roughness: .5 }), [.12, .05, -.072], [0, -.9, 0], .004); return g; },
  chocolate() { const g = new THREE.Group(), choc = phy('#5b2a12', { roughness: .35, clearcoat: .4 });
    box(g, .26, .014, .12, choc, [0, .007, 0], [0, 0, 0], .004);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(g, .036, .014, .034, choc, [.03 + i * .04, .019, -.04 + j * .04], [0, 0, 0], .006);
    const wt = tex(512, 256, (x) => { x.fillStyle = '#7c3aed'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fde68a'; x.font = 'bold 96px sans-serif'; x.fillText('CHOCO', 60, 150); x.fillStyle = '#ffffff'; x.font = 'bold 40px sans-serif'; x.fillText('milk chocolate', 70, 210); });
    box(g, .14, .032, .13, std('#ffffff', { map: wt, roughness: .5 }), [-.065, .016, 0], [0, 0, 0], .006);
    const foil = new THREE.PlaneGeometry(.09, .13, 10, 6), fp = foil.attributes.position; for (let i = 0; i < fp.count; i++) fp.setZ(i, (Math.sin(fp.getX(i) * 120) * Math.cos(fp.getY(i) * 90)) * .006 + Math.max(0, fp.getX(i) + .045) * .5); foil.computeVertexNormals();
    add(g, foil, phy('#facc15', { metalness: 1, roughness: .25, side: THREE.DoubleSide }), [.03, .034, 0], [-Math.PI / 2, 0, 0]); return g; },
  potatoes() { const g = new THREE.Group(), pm = std('#ffffff', { map: POTATO_T, roughness: .85 });
    const sx = srand; for (let i = 0; i < 11; i++) { const r = .042 + sx() * .015; add(g, lumpy(r, i * 1.7), pm, [(sx() - .5) * .13, .04 + (i / 4 | 0) * .055 + sx() * .02, (sx() - .5) * .13], [sx() * 3, sx() * 3, 0], [1.35, .95, 1]); }
    const net = tex(128, 128, (x) => { x.strokeStyle = '#f97316'; x.lineWidth = 7; for (let i = -128; i < 256; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); x.beginPath(); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } }, [3, 2]);
    add(g, new THREE.LatheGeometry(L2([[0, 0], [.1, .01], [.12, .08], [.115, .17], [.06, .25], [.02, .28]]), 28), new THREE.MeshStandardMaterial({ map: net, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 }), [0, 0, 0]);
    add(g, new THREE.CylinderGeometry(.018, .022, .03, 12), std('#dc2626'), [0, .29, 0]);
    add(g, new THREE.PlaneGeometry(.12, .07), std('#ffffff', { map: label(['1 kg'], '#fef3c7', '#b45309', 256, 150, 'bold 90px sans-serif'), side: THREE.DoubleSide }), [0, .14, .121], [0, 0, 0], null, false); return g; },
  bread() { const g = new THREE.Group(); const geo = new THREE.SphereGeometry(.09, 36, 20), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * .25 : y); } geo.computeVertexNormals();
    const crust = tex(64, 256, (x) => { const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#8a4a1c'); gr.addColorStop(.35, '#b86b2a'); gr.addColorStop(.5, '#e0a85a'); gr.addColorStop(1, '#e8c182'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,240,200,${srand() * .25})`; x.fillRect(srand() * 64, srand() * 256, 2, 2); } });
    add(g, geo, std('#ffffff', { map: crust, roughness: .7 }), [0, .022, 0], [0, 0, 0], [1.9, .95, 1.05]);
    const cut = std('#f3d29b', { roughness: .8 }); for (let i = -1; i <= 1; i++) add(g, new THREE.CapsuleGeometry(.008, .07, 4, 8), cut, [i * .06, .105, 0], [Math.PI / 2, 0, .6]); return g; },
  jam() { const g = new THREE.Group();
    add(g, new THREE.LatheGeometry(L2([[0, 0], [.06, 0], [.068, .01], [.07, .04], [.07, .125], [.062, .145], [.058, .152]]), 36), phy('#ffffff', { transparent: true, opacity: .12, roughness: .05, clearcoat: 1, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
    add(g, new THREE.CylinderGeometry(.064, .064, .125, 32), phy('#c1121f', { roughness: .15, clearcoat: 1, emissive: '#5a0010', emissiveIntensity: .4 }), [0, .068, 0]);
    for (let i = 0; i < 7; i++) add(g, new THREE.SphereGeometry(.012, 10, 8), phy('#e11d48', { roughness: .2 }), [Math.cos(i) * .062, .03 + i * .014, Math.sin(i) * .062]);
    add(g, new THREE.CylinderGeometry(.0705, .0705, .05, 32, 1, true), std('#ffffff', { map: label(['Strawberry', 'JAM'], '#fff7ed', '#b91c1c', 512, 200, 'bold 64px sans-serif') }), [0, .075, 0]);
    const ging = tex(128, 128, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(220,38,38,.6)'; for (let i = 0; i < 8; i++) { x.fillRect(i * 16, 0, 8, 128); x.fillRect(0, i * 16, 128, 8); } }, [2, 2]);
    const cloth = new THREE.CylinderGeometry(.06, .095, .045, 40, 3, true), cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)); if (cp.getY(i) < 0) cp.setY(i, cp.getY(i) - Math.abs(Math.sin(a * 4)) * .015); } cloth.computeVertexNormals();
    add(g, cloth, std('#ffffff', { map: ging, side: THREE.DoubleSide, roughness: .9 }), [0, .14, 0]); add(g, new THREE.CircleGeometry(.06, 32), std('#ffffff', { map: ging, roughness: .9 }), [0, .1625, 0], [-Math.PI / 2, 0, 0]);
    add(g, new THREE.TorusGeometry(.064, .004, 6, 32), std('#a16207'), [0, .148, 0], [Math.PI / 2, 0, 0]); return g; },
  milk() { const g = new THREE.Group();
    const mt = tex(256, 512, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#2563eb'; x.fillRect(0, 0, 256, 70); x.fillStyle = '#16a34a'; x.beginPath(); x.moveTo(0, 512); for (let i = 0; i <= 256; i += 16) x.lineTo(i, 420 - Math.sin(i * .05) * 20); x.lineTo(256, 512); x.fill();
      x.fillStyle = '#111827'; [[50, 300, 26], [140, 340, 20], [200, 280, 16], [90, 380, 14]].forEach(([a, b, r]) => { x.beginPath(); x.ellipse(a, b, r, r * .7, .4, 0, 7); x.fill(); }); x.fillStyle = '#2563eb'; x.font = 'bold 70px sans-serif'; x.textAlign = 'center'; x.fillText('MILK', 128, 180); x.font = 'bold 30px sans-serif'; x.fillText('fresh • 1 litre', 128, 225); });
    box(g, .11, .19, .11, std('#ffffff', { map: mt, roughness: .55 }), [0, .095, 0], [0, 0, 0], .005);
    const sh = new THREE.Shape(); sh.moveTo(-.055, 0); sh.lineTo(.055, 0); sh.lineTo(0, .045); sh.lineTo(-.055, 0); const roof = new THREE.ExtrudeGeometry(sh, { depth: .11, bevelEnabled: false }); roof.translate(0, 0, -.055);
    add(g, roof, std('#dbeafe', { roughness: .6 }), [0, .19, 0], [0, Math.PI / 2, 0]); box(g, .11, .025, .008, std('#dbeafe'), [0, .245, 0], [0, 0, 0], .002);
    add(g, new THREE.CylinderGeometry(.014, .014, .012, 16), std('#2563eb'), [0, .225, .03], [.8, 0, 0]); return g; },
  coke() { const g = new THREE.Group();
    const prof = [[0, 0], [.036, 0], [.04, .008], [.041, .04], [.034, .07], [.041, .1], [.043, .14], [.038, .17], [.026, .2], [.017, .235], [.016, .26], [.018, .265], [.015, .27]];
    add(g, new THREE.LatheGeometry(L2(prof), 36), phy('#3b1206', { roughness: .06, clearcoat: 1, transparent: true, opacity: .9 }), [0, 0, 0]);
    const lt = tex(512, 128, (x) => { x.fillStyle = '#dc2626'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.beginPath(); for (let i = 0; i <= 512; i += 8) x.lineTo(i, 96 + Math.sin(i * .03) * 12); x.stroke(); x.fillStyle = '#ffffff'; x.font = 'italic bold 64px serif'; x.fillText('Cola', 60, 74); x.fillText('Cola', 316, 74); });
    add(g, new THREE.CylinderGeometry(.0425, .0425, .045, 36, 1, true), std('#ffffff', { map: lt, roughness: .4 }), [0, .12, 0]);
    add(g, new THREE.CylinderGeometry(.019, .019, .014, 20), phy('#dc2626', { metalness: .7, roughness: .3 }), [0, .272, 0]);
    add(g, new THREE.CapsuleGeometry(.005, .1, 4, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35 }), [.025, .13, .03], [0, 0, 0], null, false); return g; },
  beans() { const g = new THREE.Group(); const prof = [[0, 0], [.058, 0], [.061, .006]]; for (let y = .012; y < .12; y += .012) prof.push([y % .024 < .012 ? .061 : .0595, y]); prof.push([.061, .126], [.058, .13], [0, .13]);
    add(g, new THREE.LatheGeometry(L2(prof), 36), phy('#d1d5db', { metalness: 1, roughness: .25 }), [0, 0, 0]);
    const bt = tex(512, 160, (x) => { x.fillStyle = '#15803d'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#f97316'; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(260 + (srand() - .5) * 200, 110 + (srand() - .5) * 50, 12, 8, srand() * 3, 0, 7); x.fill(); }
      x.fillStyle = '#ffffff'; x.font = 'bold 70px sans-serif'; x.fillText('BEANS', 20, 70); x.fillText('BEANS', 290, 70); x.fillStyle = '#fde047'; x.fillRect(0, 0, 512, 10); x.fillRect(0, 150, 512, 10); });
    add(g, new THREE.CylinderGeometry(.0615, .0615, .085, 36, 1, true), std('#ffffff', { map: bt, roughness: .45 }), [0, .065, 0]);
    add(g, new THREE.TorusGeometry(.014, .003, 6, 16), phy('#9ca3af', { metalness: 1, roughness: .2 }), [.025, .131, 0], [Math.PI / 2, 0, 0]); return g; }
};

export const SHOP_SCENES = {
  stage: SCENES.stage,

  shop(world) {
    setSeed(401); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .25; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 10, d: 8, h: 3.3, wallMap: wallTex('#dcfce7', 'stripes', [8, 3]), floor: tileTex('#f8fafc', '#cbd5e1', 8, [7, 7]), sideWall: '#bbf7d0' });
    sc.add(new THREE.HemisphereLight('#ffffff', '#9a8a70', .6));
    for (const x of [-2.5, 0, 2.5]) { add(sc, new THREE.BoxGeometry(1.6, .05, .4), emis('#fffbeb', 2.2), [x, 3.27, -1.2], [0, 0, 0], null, false); const p = new THREE.PointLight('#fff4e0', 3.2, 7, 1.4); p.position.set(x, 3.0, -1.2); sc.add(p); }
    const key = new THREE.DirectionalLight('#fff3dc', 2.4); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -2 }); key.shadow.bias = -.0004; sc.add(key);
    // shop sign + awning stripes
    add(sc, new THREE.PlaneGeometry(3.2, .6), std('#ffffff', { map: textTex(['CORNER SHOP'], { w: 1024, h: 192, bg: '#dc2626', font: 'bold 120px sans-serif', frame: '#fde68a' }), emissive: '#ffffff', emissiveMap: textTex(['CORNER SHOP'], { w: 1024, h: 192, bg: '#dc2626', font: 'bold 120px sans-serif', frame: '#fde68a' }), emissiveIntensity: .25 }), [-.6, 2.95, -3.9], [0, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(10, .35), std('#ffffff', { map: tex(512, 32, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#dc2626' : '#ffffff'; x.fillRect(i * 32, 0, 32, 32); } }) }), [0, 3.3, -3.93], [0, 0, 0], null, false);
    // shelf units with filler stock
    const wood = std('#ffffff', { map: woodTex('#b07a4f', [1, 1]), roughness: .6 }), units = [-2.7, -.9, .9];
    const fillers = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#f8fafc'];
    for (const ux of units) { const u = group(sc, [ux, 0, -3.65]);
      box(u, 1.7, 2.3, .06, wood, [0, 1.15, -.22]); for (const s of [-1, 1]) box(u, .06, 2.3, .5, wood, [s * .82, 1.15, 0]);
      for (const y of [.12, .6, 1.08, 1.56, 2.04]) box(u, 1.64, .04, .48, wood, [0, y, 0], [0, 0, 0], .01);
      for (const y of [.14, .62, 1.1, 1.58, 2.06]) { let x = -.76; while (x < .74) { const w = .07 + srand() * .1, h = .14 + srand() * .2, round = srand() > .55;
          const m = std(fillers[(srand() * fillers.length) | 0], { roughness: .5 });
          if (round) add(u, new THREE.CylinderGeometry(w / 2, w / 2, h, 14), m, [x + w / 2, y + h / 2, -.1 + srand() * .05]); else box(u, w, h, .12, m, [x + w / 2, y + h / 2, -.1], [0, 0, 0], .01);
          x += w + .015; } } }
    // fridge with glowing inside
    const fr = group(sc, [-4.55, 0, -1.2], [0, Math.PI / 2, 0]); box(fr, 1.6, 2.2, .7, phy('#e2e8f0', { metalness: .5, roughness: .3 }), [0, 1.1, -.1], [0, 0, 0], .05);
    add(fr, new THREE.PlaneGeometry(1.4, 1.9), emis('#e0f2fe', .9), [0, 1.15, .26], [0, 0, 0], null, false);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const m = MAKE[['milk', 'coke', 'jam', 'milk'][r]](); m.userData.bake = true; m.position.set(-.55 + i * .22, .3 + r * .45, .2); fr.add(m); }
    add(fr, new THREE.PlaneGeometry(1.42, 1.92), phy('#bfdbfe', { transparent: true, opacity: .18, roughness: .02 }), [0, 1.15, .3], [0, 0, 0], null, false);
    const frL = new THREE.PointLight('#cfeaff', 2.5, 3, 1.5); frL.position.set(-4.0, 1.3, -1.2); sc.add(frL);
    // featured products on the shelves, two per shelf level, in book order
    const spots = [[-2.7, 1.1, -.42], [-2.7, 1.1, .38], [-2.7, .62, -.42], [-2.7, .62, .38], [-.9, 1.1, -.42], [-.9, 1.1, .38], [-.9, .62, -.42], [-.9, .62, .38]];
    const items = PRODUCTS.map((p, i) => { const [ux, y, dx] = spots[i]; const g = MAKE[p.key](); g.scale.setScalar(1.55); g.position.set(ux + dx, y + .02, -3.42); g.userData.key = p.key; sc.add(g);
      const tag = priceTag(p.price); tag.position.set(ux + dx + .22, y + .3, -3.38); tag.rotation.z = -.12; sc.add(tag);
      g.traverse(o => { if (o.isMesh) { o.userData.keep = true; o.userData.product = i; } });
      return { g, tag, home: g.position.clone(), homeRot: g.rotation.clone() }; });
    const highlight = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fde68a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); highlight.scale.setScalar(.9); sc.add(highlight);
    // counter + cash register
    const counter = group(sc, [1.75, 0, -.9]); box(counter, .8, 1.0, 2.2, std('#ffffff', { map: woodTex('#9a5b2f', [1, 1]), roughness: .5 }), [0, .5, 0], [0, 0, 0], .04);
    box(counter, .9, .06, 2.3, phy('#f8fafc', { roughness: .2, clearcoat: .8 }), [0, 1.03, 0], [0, 0, 0], .02);
    const reg = group(counter, [.15, 1.06, -.75], [0, -Math.PI / 2, 0]); box(reg, .5, .2, .4, phy('#334155', { roughness: .35, metalness: .3 }), [0, .1, 0], [0, 0, 0], .04);
    const drawer = box(reg, .46, .08, .38, phy('#475569', { roughness: .35 }), [0, .04, .02], [0, 0, 0], .02); drawer.userData.keep = true;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(reg, .07, .02, .06, std('#e5e7eb'), [-.12 + i * .09, .21, .02 + j * .08], [0, 0, 0], .01);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const cx = cv.getContext('2d'); const scrT = new THREE.CanvasTexture(cv); scrT.colorSpace = THREE.SRGBColorSpace;
    const screen = add(reg, new THREE.PlaneGeometry(.36, .13), new THREE.MeshBasicMaterial({ map: scrT }), [0, .38, -.12], [-.25, 0, 0], null, false); screen.material.color.setScalar(1.6);
    add(reg, new THREE.CylinderGeometry(.015, .015, .16, 8), std('#334155'), [0, .29, -.14]);
    function showPrice(t) { cx.fillStyle = '#052e16'; cx.fillRect(0, 0, 256, 96); cx.fillStyle = '#4ade80'; cx.font = 'bold 64px monospace'; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(t, 240, 52); scrT.needsUpdate = true; }
    showPrice('0.00');
    const coins = []; for (let i = 0; i < 6; i++) { const c = add(sc, new THREE.CylinderGeometry(.035, .035, .008, 20), phy(i % 2 ? '#fbbf24' : '#d1d5db', { metalness: 1, roughness: .25 }), [0, -1, 0], [0, 0, 0], null, false); c.userData.keep = true; coins.push(c); }
    // basket on the floor, plant, posters
    const bask = group(sc, [.2, 0, .5]); add(bask, new THREE.CylinderGeometry(.22, .18, .2, 16, 1, true), std('#dc2626', { side: THREE.DoubleSide, roughness: .5 }), [0, .1, 0]); add(bask, new THREE.TorusGeometry(.2, .012, 6, 20, Math.PI), std('#111827'), [0, .2, 0]);
    plant(sc, [4.4, 0, -3.4], 1.3);
    add(sc, new THREE.PlaneGeometry(1.2, .7), std('#ffffff', { map: textTex(['SALE', 'fresh bread!'], { w: 512, h: 300, bg: '#fde047', ink: '#b91c1c', font: 'bold 80px sans-serif', frame: '#b91c1c' }) }), [3.0, 2.0, -3.92], [0, 0, 0], null, false);
    // people
    const keeper = kid(sc, 'shopkeeper', [2.55, 0, -.9], -Math.PI / 2 + .45), max = kid(sc, 'max', [.75, 0, -.55], Math.PI / 2 - .55);
    keeper.lookAt(max.head); max.lookAt(keeper.head);
    // cameras: overview, counter, and a close-up for each product
    const cams = { cover: { pos: V(2.6, 1.9, 5.2), tgt: V(-.8, 1.3, -2.6), fov: 44, shift: .08 }, task: { pos: V(2.9, 1.75, 3.6), tgt: V(1.55, 1.2, -1.0), fov: 40, shift: .17 },
      price: { pos: V(3.6, 1.9, 3.4), tgt: V(1.4, 1.3, -1.6), fov: 40, shift: .17 }, final: { pos: V(2.9, 1.8, 3.4), tgt: V(1.7, 1.1, -.9), fov: 40, shift: .17 } };
    items.forEach((it, i) => { const p = it.home; cams['item' + i] = { pos: V(p.x + .3, p.y + .3, p.z + 1.35), tgt: V(p.x + .05, p.y - .04, p.z), fov: 32, shift: .14 }; });
    let selected = -1, onCounter = [];
    const counterSpot = k => V(1.75 + ((k % 3) - 1) * .22, 1.065, -1.05 + Math.floor(k / 3) * .3 + .15);
    function resetItems(keep = []) { items.forEach((it, i) => { G() && G().killTweensOf(it.g.position); if (keep.includes(i)) { it.g.position.copy(counterSpot(keep.indexOf(i))); } else it.g.position.copy(it.home); it.g.rotation.copy(it.homeRot); }); }
    mergeStatic(sc);
    return { scene: sc, exposure: .9, bloom: { strength: .35, radius: .5, threshold: 1.3 }, grade: { vig: .3, tint: '#fffaf0', sat: 1.12 }, cams, keeper, max,
      items, showPrice,
      mode(m) { if (m === 'final') { resetItems([0, 1, 2, 3, 4, 5, 6, 7]); keeper.act('wave'); max.act('cheer'); } else if (!/^item/.test(m)) resetItems(onCounter.slice());
        selected = /^item(\d)/.test(m) ? +m.slice(4) : -1; drawer.position.z = .02; },
      select(i) { selected = i; },
      pickAt(ndc, cam) { const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, cam); const hit = rc.intersectObjects(items.map(it => it.g), true)[0]; return hit ? hit.object.userData.product : -1; },
      update(dt, t) { keeper.update(dt, t); max.update(dt, t);
        if (selected >= 0) { const it = items[selected]; highlight.position.copy(it.g.position).add(V(0, .2, .1)); highlight.material.opacity = .12 + .06 * Math.sin(t * 4); it.g.rotation.y = Math.sin(t * 1.5) * .35; } else highlight.material.opacity = 0; },
      talk(w, s) { (w === 'A' ? max : keeper).say(s); },
      buy(i) { const g = G(); const it = items[i]; if (!onCounter.includes(i)) onCounter.push(i); keeper.act('point'); if (!g) return;
        const to = counterSpot(onCounter.indexOf(i)), from = it.g.position.clone(), mid = from.clone().lerp(to, .5).add(V(0, .9, .6));
        g.timeline().to(it.g.position, { x: mid.x, y: mid.y, z: mid.z, duration: .55, ease: 'power2.out' }).to(it.g.position, { x: to.x, y: to.y, z: to.z, duration: .45, ease: 'bounce.out' })
          .to(it.g.rotation, { y: '+=' + Math.PI * 2, duration: 1, ease: 'power2.out' }, 0); },
      pay(price) { const g = G(); showPrice(price.replace('£', '')); if (!g) return; max.act('point');
        coins.forEach((c, k) => { c.position.set(1.3, 1.25, -.75); g.timeline({ delay: .3 + k * .08 }).to(c.position, { x: 1.85 + (k % 3) * .05, y: 1.5, z: -1.4, duration: .3, ease: 'power1.out' }).to(c.position, { y: 1.1, duration: .25, ease: 'power1.in' }).set(c.position, { y: -1 }); });
        g.timeline({ delay: .9 }).to(drawer.position, { z: .3, duration: .2, ease: 'power3.out' }).to(drawer.position, { z: .02, duration: .4, delay: .8 }); setTimeout(() => { keeper.act('nod'); max.act('cheer', { jumps: 1 }); }, 1000); },
      react() {}, wrong() { max.act('think'); }
    };
  }
};
