/* "At the Greengrocer's" (Spotlight 4, workbook ex. 14): a street market stall under a striped awning,
   a greengrocer in a flat cap, a hanging dial scale, tomatoes, cherry tomatoes in packets, potatoes — and a cheeky pigeon. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, srand, setSeed, tex, woodTex, stoneTex, GLOW, textTex, std, phy, add, box, group, kid, sunLight, addSky, plant } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const TM = [], ARCS = [], later = (f, ms) => TM.push(setTimeout(f, ms));
function lumpy(r, seed, k = .1) { const g = new THREE.SphereGeometry(r, LOW ? 10 : 14, LOW ? 8 : 10), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + k * Math.sin(v.x * 60 + seed) * Math.cos(v.y * 50 + seed * 2)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
function arc(obj, to, h, d, done, spin = .2) { const g = G(), from = obj.position.clone(), p = { k: 0 }; if (!g) { obj.position.copy(to); done && done(); return; }
  ARCS.push(g.to(p, { k: 1, duration: d, ease: 'none', onUpdate: () => { obj.position.lerpVectors(from, to, p.k); obj.position.y += Math.sin(p.k * Math.PI) * h; obj.rotation.x += spin; }, onComplete: () => done && done() })); }

/* ---------------- produce ---------------- */
const SEG = LOW ? [10, 8] : [16, 12];
const SPH = new THREE.SphereGeometry(1, ...SEG), CAPS = new THREE.CapsuleGeometry(.5, 1, 4, 10), CONE = new THREE.ConeGeometry(1, 1, 10);
const BAN = new THREE.TorusGeometry(.1, .021, 6, 12, 1.4);
const TOM = phy('#e11d1d', { roughness: .16, clearcoat: 1 }), CAL = std('#15803d', { roughness: .6 });
const PM = {
  apple: [std('#dc2626', { roughness: .3 }), std('#b91c1c', { roughness: .3 }), std('#84cc16', { roughness: .35 })], orange: std('#fb8c13', { roughness: .7 }),
  banana: std('#fde047', { roughness: .55 }), pepper: [phy('#dc2626', { roughness: .2, clearcoat: 1 }), phy('#facc15', { roughness: .2, clearcoat: 1 }), phy('#16a34a', { roughness: .2, clearcoat: 1 })],
  cab: std('#a3d65c', { roughness: .75 }), lettuce: std('#4ade80', { roughness: .8 }), aub: phy('#4c1d95', { roughness: .15, clearcoat: 1 }), cuc: std('#166534', { roughness: .45 }),
  carrot: std('#f97316', { roughness: .6 }), leaf: std('#22a33a', { roughness: .7 }), pot: std('#c9a063', { roughness: .85 })
};
const CALYX = new THREE.ConeGeometry(1, 1, 5);
function tomato(r = .062) { const g = new THREE.Group(); add(g, SPH, TOM, [0, 0, 0], [0, 0, 0], [r, r * .84, r]); add(g, CALYX, CAL, [0, r * .82, 0], [Math.PI, 0, 0], [r * .45, r * .25, r * .45], false); g.traverse(o => o.isMesh && (o.userData.keep = true)); return g; }
const CHERRIES = (() => { const gs = []; for (let i = 0; i < 12; i++) { const s = SPH.clone(); s.scale(.029, .027, .029); s.translate(-.085 + (i % 4) * .057 + rnd(-.005, .005), .045 + ((i / 4) | 0) % 2 * .014, -.045 + ((i / 4) | 0) * .045); gs.push(s); } return mergeGeometries(gs, false); })();
const PUN_M = phy('#f0f9ff', { transparent: true, opacity: .28, roughness: .05, depthWrite: false });
const PUN_L = std('#ffffff', { map: textTex(['CHERRY'], { w: 256, h: 96, bg: '#facc15', ink: '#b91c1c', font: 'bold 56px sans-serif', frame: null }) });
function punnet() { const g = new THREE.Group(); box(g, .24, .075, .15, PUN_M, [0, .038, 0], [0, 0, 0], .012); const ch = add(g, CHERRIES, TOM, [0, 0, 0]);
  add(g, new THREE.PlaneGeometry(.13, .048), PUN_L, [0, .045, .077], [0, 0, 0], null, false); g.traverse(o => o.isMesh && (o.userData.keep = true)); g.userData.ch = ch; return g; }
const POTG = [1, 2, 3].map(s => lumpy(1, s * 3.1, .12));
function potato() { const m = new THREE.Mesh(pick(POTG), PM.pot); m.scale.set(.06, .042, .046); m.castShadow = true; m.userData.keep = true; return m; }
function pigeon() { const g = new THREE.Group(), grey = std('#94a3b8', { roughness: .7 }), dark = std('#475569', { roughness: .6 });
  const body = group(g, [0, .1, 0]); add(body, new THREE.SphereGeometry(.07, 16, 12), grey, [0, 0, 0], [0, 0, 0], [1, .85, 1.45]);
  add(body, new THREE.ConeGeometry(.04, .12, 8), dark, [0, .01, -.12], [-Math.PI / 2 - .3, 0, 0], [1, 1, .35]);
  const wings = [-1, 1].map(s => { const w = group(body, [s * .055, .02, 0]); add(w, new THREE.SphereGeometry(.05, 12, 8), dark, [s * .02, 0, -.02], [0, 0, 0], [.4, .6, 1.4]); return w; });
  const head = group(body, [0, .07, .08]); add(head, new THREE.SphereGeometry(.04, 14, 10), dark, [0, 0, 0]);
  add(head, new THREE.TorusGeometry(.032, .012, 8, 16), phy('#10b981', { metalness: .6, roughness: .3 }), [0, -.035, -.005], [Math.PI / 2, 0, 0]);
  add(head, new THREE.ConeGeometry(.01, .035, 8), std('#f59e0b'), [0, -.005, .045], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.009, 8, 6), std('#f97316'), [s * .028, .01, .02]); add(head, new THREE.SphereGeometry(.004, 6, 4), std('#111'), [s * .033, .011, .024]); }
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.005, .005, .06, 6), std('#f472b6'), [s * .025, .03, 0]);
  g.traverse(o => o.isMesh && (o.userData.keep = true)); g.userData = { body, head, wings }; g.scale.setScalar(1.3); return g; }

/* grid heap of items inside a crate (crate-local coordinates) */
function heap(w, d, r, layers = 2, jit = .22) { const out = [];
  for (let L = 0; L < layers; L++) { const iw = w - .07 - L * r * 1.4, id = d - .07 - L * r * 1.4, nx = Math.max(1, Math.floor(iw / (2 * r))), nz = Math.max(1, Math.floor(id / (2 * r)));
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out.push({ L, p: V(nx === 1 ? 0 : -iw / 2 + r + i * (iw - 2 * r) / (nx - 1) + rnd(-jit, jit) * r, .03 + r * .9 + L * r * 1.3, nz === 1 ? 0 : -id / 2 + r + k * (id - 2 * r) / (nz - 1) + rnd(-jit, jit) * r) }); }
  return out; }

export const GROCER_SCENES = {
  grocer(world) {
    setSeed(1001); const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#d6e9ff', 30, 90);
    const sun = addSky(world, sc, 38, 150, { turbidity: 3, rayleigh: 1.3, env: .5 });
    sunLight(sc, '#fff1d6', 3.0, sun.clone().multiplyScalar(40), V(2.4, 0, -1.6), 8); sc.add(new THREE.HemisphereLight('#dbeafe', '#a8a29e', .75));
    // pavement + kerb + road
    add(sc, new THREE.PlaneGeometry(40, 14), std('#ffffff', { map: stoneTex([20, 7]), roughness: .85 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
    box(sc, 40, .14, .3, std('#9ca3af'), [0, .07, 3.4]); add(sc, new THREE.PlaneGeometry(40, 10), std('#4b5563', { roughness: .9 }), [0, -.01, 8.4], [-Math.PI / 2, 0, 0]);
    // building facade: brick, shop window, door, sign, flower boxes upstairs
    const brick = tex(512, 512, (x, w, h) => { const bw = 64, bh = 28; for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) { x.fillStyle = `hsl(${12 + srand() * 8},${42 + srand() * 15}%,${40 + srand() * 10}%)`; x.fillRect(c * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4); } x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#d6cfc4'; x.fillRect(0, 0, w, h); }, [8, 4]);
    box(sc, 18, 7, .4, std('#ffffff', { map: brick, roughness: .9 }), [2, 3.5, -4.2]);
    const glass = new THREE.MeshStandardMaterial({ color: '#334155', emissive: '#fde68a', emissiveIntensity: .22, roughness: .05, metalness: .4 });
    add(sc, new THREE.PlaneGeometry(4.2, 2.0), glass, [2.3, 1.55, -3.99]);
    const green = std('#14532d', { roughness: .5 }); box(sc, 4.4, .12, .12, green, [2.3, 2.6, -3.95]); for (const x of [.1, 4.5]) box(sc, .12, 2.6, .12, green, [x, 1.3, -3.95]);
    box(sc, 1.0, 2.3, .1, green, [-.9, 1.15, -3.95]); add(sc, new THREE.SphereGeometry(.035, 10, 8), phy('#d4a017', { metalness: 1, roughness: .3 }), [-.6, 1.1, -3.88]);
    const shopSign = textTex(['GREENGROCER’S'], { w: 1024, h: 180, bg: '#14532d', ink: '#fbbf24', font: 'bold 120px serif', frame: '#fbbf24' });
    add(sc, new THREE.PlaneGeometry(4.8, .84), std('#ffffff', { map: shopSign, roughness: .5 }), [2.3, 3.55, -3.98], [0, 0, 0], null, false);
    for (const x of [-1.8, .9, 3.6, 6.3]) { box(sc, 1.1, 1.3, .06, std('#e0f2fe', { roughness: .1, metalness: .2 }), [x, 5.3, -3.98]); box(sc, 1.25, .1, .2, std('#f8fafc'), [x, 4.6, -3.92]);
      box(sc, 1.0, .25, .25, std('#16a34a'), [x, 4.72, -3.85]); for (let i = 0; i < 6; i++) add(sc, SPH, std(pick(['#f43f5e', '#facc15', '#fb7185', '#f97316'])), [x - .4 + i * .16, 4.9, -3.82], [0, 0, 0], [.06, .06, .06]); }
    // striped awning on two poles
    const stripes = tex(512, 64, x => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#15803d' : '#ffffff'; x.fillRect(i * 32, 0, 32, 64); } });
    add(sc, new THREE.PlaneGeometry(5.6, 2.85), std('#ffffff', { map: stripes, side: THREE.DoubleSide, roughness: .8 }), [2.35, 2.72, -2.67], [-1.243, 0, 0], null, true);
    const val = tex(512, 64, x => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#15803d' : '#ffffff'; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 32, 40); x.arc(i * 32 + 16, 40, 16, 0, Math.PI); x.fill(); } });
    add(sc, new THREE.PlaneGeometry(5.6, .32), new THREE.MeshStandardMaterial({ map: val, transparent: true, alphaTest: .4, side: THREE.DoubleSide }), [2.35, 2.12, -1.32], [0, 0, 0], null, false);
    const pole = std('#1f2937', { metalness: .6, roughness: .4 }); for (const x of [-.4, 5.1]) add(sc, new THREE.CylinderGeometry(.04, .04, 2.28, 10), pole, [x, 1.14, -1.35]);
    add(sc, new THREE.CylinderGeometry(.03, .03, 5.5, 8), pole, [2.35, 2.26, -1.35], [0, 0, Math.PI / 2]);
    // stepped display: three tiers of tilted crates
    const wood = std('#ffffff', { map: woodTex('#9a5b23', [2, 1]), roughness: .7 }), dark = std('#6b3b12', { roughness: .8 });
    const CRM = std('#ffffff', { map: woodTex('#d6a86a', [1, 1]), roughness: .85 });
    const SX = [.45, 1.3, 2.15, 3.0], TI = [{ y: .55, z: -1.86, t: .34 }, { y: .8, z: -2.32, t: .3 }, { y: 1.05, z: -2.78, t: .26 }];
    TI.forEach(T => box(sc, 3.5, T.y, .46, dark, [1.725, T.y / 2, T.z]));
    add(sc, new THREE.PlaneGeometry(3.5, .5), std('#ffffff', { map: textTex(['FRESH FRUIT & VEG'], { w: 1024, h: 146, bg: '#7c4a1e', ink: '#fef3c7', font: 'bold 92px serif', frame: '#fbbf24' }), roughness: .6 }), [1.725, .29, -1.625], [0, 0, 0], null, false);
    const crate = (x, T, w = .82, d = .42) => { const c = group(sc, [x, T.y + .07, T.z], [T.t, 0, 0]); box(c, w, .03, d, CRM, [0, .015, 0]);
      for (const s of [-1, 1]) { box(c, w, .1, .025, CRM, [0, .05, s * (d / 2 - .0125)]); box(c, .025, .1, d, CRM, [s * (w / 2 - .0125), .05, 0]); } return c; };
    const toW = (c, v) => v.clone().applyEuler(c.rotation).add(c.position);
    const slate = (c, t) => { const g = group(c, [.25, .06, .2], [-.25, 0, 0]); add(g, new THREE.CylinderGeometry(.006, .006, .2, 4), dark, [0, .08, 0]);
      box(g, .24, .13, .012, std('#ffffff', { map: textTex([t], { w: 256, h: 140, bg: '#1f2937', ink: '#ffffff', font: 'bold 50px sans-serif', frame: '#a16207' }) }), [0, .2, 0], [0, 0, 0], .004); };
    const C = TI.map(T => SX.map(x => crate(x, T)));
    const blob = (c, p, m, s, r = [rnd(0, 3), rnd(0, 6), rnd(0, 3)]) => add(c, SPH, m, [p.x, p.y, p.z], r, s);
    // tier 0: carrots, potatoes, tomatoes, cherry tomatoes (the last three are the ones we buy)
    heap(.82, .42, .045, 2, .1).forEach(({ p }) => { const ry = rnd(-.3, .3); add(C[0][0], CONE, PM.carrot, [p.x, p.y - .01, p.z + .03], [Math.PI / 2, 0, ry], [.026, .2, .026]); add(C[0][0], CONE, PM.leaf, [p.x - Math.sin(ry) * .14, p.y, p.z - .1], [-Math.PI / 2 + .4, 0, ry], [.03, .09, .03]); });
    heap(.82, .42, .055, 1).forEach(({ p }) => blob(C[0][1], p, PM.pot, [.06, .042, .046]));
    heap(.82, .42, .062, 1).forEach(({ p }) => blob(C[0][2], p, TOM, [.062, .052, .062]));
    slate(C[0][0], '60p'); slate(C[0][1], '90p kg'); slate(C[0][2], '£1.20 kg'); slate(C[0][3], '£1.50');
    // tier 1: apples, oranges, bananas, peppers
    heap(.82, .42, .055, 2).forEach(({ p }) => blob(C[1][0], p, pick(PM.apple), [.056, .052, .056]));
    heap(.82, .42, .06, 2).forEach(({ p }) => blob(C[1][1], p, PM.orange, [.06, .058, .06]));
    heap(.82, .42, .1, 2, .05).forEach(({ p }) => { const ry = rnd(-.4, .4); for (let b = 0; b < 3; b++) add(C[1][2], BAN, PM.banana, [p.x, p.y - .04 + b * .025, p.z + b * .02 - .03], [-Math.PI / 2 + .25, ry, -.7], [1, 1, 1]); });
    heap(.82, .42, .055, 2).forEach(({ p }) => blob(C[1][3], p, pick(PM.pepper), [.055, .062, .055]));
    // tier 2: cabbages, lettuces, aubergines, cucumbers
    heap(.82, .42, .1, 1, .08).forEach(({ p }) => { blob(C[2][0], p, PM.cab, [.105, .095, .105]); });
    heap(.82, .42, .095, 1, .08).forEach(({ p }) => blob(C[2][1], p, PM.lettuce, [.1, .075, .1]));
    heap(.82, .42, .055, 2, .1).forEach(({ p }) => add(C[2][2], CAPS, PM.aub, [p.x, p.y, p.z], [0, rnd(-.3, .3), Math.PI / 2 + rnd(-.2, .2)], [.075, .1, .075]));
    heap(.82, .42, .045, 2, .1).forEach(({ p }) => add(C[2][3], CAPS, PM.cuc, [p.x, p.y, p.z], [Math.PI / 2, 0, rnd(-.2, .2)], [.05, .16, .05]));
    // burlap sacks, watermelons, flower buckets
    const burlap = std('#ffffff', { map: tex(64, 64, x => { x.fillStyle = '#b08850'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(80,50,20,.35)'; for (let i = 0; i < 64; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } }, [3, 3]), roughness: .95 });
    for (const [x, z] of [[-.45, -1.75], [-.05, -2.25]]) { add(sc, new THREE.CylinderGeometry(.24, .28, .62, 14, 1, true), burlap, [x, .31, z]); add(sc, new THREE.TorusGeometry(.24, .04, 6, 14), burlap, [x, .62, z], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) add(sc, POTG[i % 3], PM.pot, [x + rnd(-.13, .13), .6, z + rnd(-.13, .13)], [rnd(0, 3), rnd(0, 3), 0], [.06, .042, .046]); }
    const wm = std('#ffffff', { map: tex(128, 64, x => { x.fillStyle = '#166534'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#4ade80'; for (let i = 0; i < 128; i += 16) x.fillRect(i, 0, 6, 64); }), roughness: .4 });
    for (let i = 0; i < 4; i++) add(sc, SPH, wm, [4.6 + (i % 2) * .34 - .15, .16 + (i > 1 ? .2 : 0), -2.6 + (i % 2) * .1], [0, 0, Math.PI / 2], [.2, .16, .16]);
    const bucket = std('#64748b', { metalness: .6, roughness: .35 });
    for (const [x, z, col] of [[-.75, -1.05, '#f43f5e'], [-.3, -.9, '#facc15']]) { add(sc, new THREE.CylinderGeometry(.16, .12, .3, 14), bucket, [x, .15, z]);
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, rr = .07; add(sc, new THREE.CylinderGeometry(.006, .006, .4, 4), std('#15803d'), [x + Math.cos(a) * rr, .45, z + Math.sin(a) * rr]); add(sc, SPH, std(col, { roughness: .6 }), [x + Math.cos(a) * rr, .67, z + Math.sin(a) * rr], [0, 0, 0], [.05, .04, .05]); } }
    // cash tin table + chalk TOTAL board
    const tbl = group(sc, [4.6, 0, -2.0]); box(tbl, .7, .05, .5, wood, [0, .8, 0], [0, 0, 0], .02); for (const s of [-1, 1]) box(tbl, .05, .8, .45, dark, [s * .3, .4, 0]);
    const tin = group(tbl, [0, .825, 0]); box(tin, .34, .11, .24, phy('#1d4ed8', { metalness: .6, roughness: .35 }), [0, .055, 0], [0, 0, 0], .02);
    const lid = group(tin, [0, .11, -.12]); box(lid, .34, .02, .24, phy('#2563eb', { metalness: .6, roughness: .35 }), [0, 0, .12], [0, 0, 0], .01); lid.children.forEach(m => m.userData.keep = true);
    const board = group(sc, [4.6, .825, -2.12], [0, -.25, 0]); for (const s of [-1, 1]) add(board, new THREE.BoxGeometry(.03, .5, .03), dark, [s * .27, .25, -.04], [-.25, 0, 0]);
    const bc = document.createElement('canvas'); bc.width = 320; bc.height = 224; const bx = bc.getContext('2d'); const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
    const drawBoard = total => { bx.fillStyle = '#1f2937'; bx.fillRect(0, 0, 320, 224); bx.strokeStyle = '#a16207'; bx.lineWidth = 14; bx.strokeRect(0, 0, 320, 224);
      bx.fillStyle = '#ffffff'; bx.font = 'bold 40px sans-serif'; bx.fillText('TOTAL', 28, 62); bx.fillStyle = '#fde047'; bx.font = 'bold 96px sans-serif'; bx.fillText(total, 28, 170); bt.needsUpdate = true; };
    drawBoard('£ …'); const bscr = box(board, .56, .4, .025, std('#ffffff', { map: bt }), [0, .3, 0], [-.25, 0, 0], .01); bscr.userData.keep = true;
    for (const x of [-2.6, 7.0]) plant(sc, [x, 0, -3.5], 1.3);
    const lamp = group(sc, [-1.9, 0, 1.4]); add(lamp, new THREE.CylinderGeometry(.05, .08, 3.6, 10), pole, [0, 1.8, 0]); add(lamp, new THREE.SphereGeometry(.18, 16, 12), std('#fef3c7', { emissive: '#fde68a', emissiveIntensity: .5 }), [0, 3.7, 0]);
    // hanging dial scale on the awning bar, right above the cherry tomatoes
    const sg = group(sc, [3.15, 2.26, -1.62]); add(sg, new THREE.CylinderGeometry(.006, .006, .25, 6), pole, [0, -.12, 0]);
    const dialT = tex(256, 256, x => { x.fillStyle = '#fffbeb'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.strokeStyle = '#111'; x.fillStyle = '#111'; x.lineWidth = 4;
      for (let i = 0; i <= 20; i++) { const a = -Math.PI * .8 + i / 20 * Math.PI * 1.6; x.beginPath(); x.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); x.lineTo(128 + Math.sin(a) * (i % 5 ? 90 : 80), 128 - Math.cos(a) * (i % 5 ? 90 : 80)); x.stroke(); }
      x.font = 'bold 32px sans-serif'; x.textAlign = 'center'; [['0', -Math.PI * .8], ['1', 0], ['2', Math.PI * .8]].forEach(([s, a]) => x.fillText(s, 128 + Math.sin(a) * 60, 140 - Math.cos(a) * 60)); x.fillStyle = '#b91c1c'; x.fillText('kg', 128, 205); });
    add(sg, new THREE.CylinderGeometry(.19, .19, .06, 32), phy('#b91c1c', { roughness: .3, clearcoat: 1 }), [0, -.44, 0], [Math.PI / 2, 0, 0]);
    add(sg, new THREE.CircleGeometry(.165, 32), std('#ffffff', { map: dialT }), [0, -.44, .031], [0, 0, 0], null, false);
    const needle = group(sg, [0, -.44, .036]); add(needle, new THREE.BoxGeometry(.014, .14, .004), std('#111827'), [0, .06, 0], [0, 0, 0], null, false); add(needle, new THREE.CylinderGeometry(.013, .013, .01, 12), std('#111827'), [0, 0, 0], [Math.PI / 2, 0, 0], null, false);
    needle.children.forEach(m => m.userData.keep = true); needle.rotation.z = Math.PI * .8;
    const pan = group(sg, [0, -.92, 0]); add(pan, new THREE.LatheGeometry(L2([[0, 0], [.16, .015], [.22, .06], [.215, .065]]), 32), phy('#d4a017', { metalness: 1, roughness: .25, side: THREE.DoubleSide }), [0, 0, 0]).userData.keep = true;
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5; add(pan, new THREE.CylinderGeometry(.0035, .0035, .3, 4), pole, [Math.cos(a) * .1, .18, Math.sin(a) * .1], [-Math.sin(a) * .62, 0, Math.cos(a) * .62], null, false).userData.keep = true; }
    add(sg, new THREE.TorusGeometry(.025, .006, 6, 12), pole, [0, -.655, 0]).userData.keep = true;
    sc.updateMatrixWorld(true);
    mergeStatic(sc);

    /* ---- dynamic: what we buy ---- */
    const tomatoes = heap(.82, .42, .062, 2).filter(h => h.L === 1).map(({ p }) => { const t = tomato(); t.name = 'fly'; const home = toW(C[0][2], p); t.position.copy(home); t.rotation.set(TI[0].t, rnd(0, 6), 0); sc.add(t); return { t, home }; });
    const punnets = []; for (let i = 0; i < 6; i++) { const p = punnet(); p.name = 'fly'; const lp = V(-.26 + (i % 3) * .26, .035, -.09 + ((i / 3) | 0) * .18); const home = toW(C[0][3], lp); p.position.copy(home); p.rotation.set(TI[0].t, 0, 0); sc.add(p); punnets.push({ p, home }); }
    const potatoes = heap(.82, .42, .055, 2).filter(h => h.L === 1).map(({ p }) => { const o = potato(); o.name = 'fly'; const home = toW(C[0][1], p); o.position.copy(home); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); sc.add(o); return { p: o, home, rot: o.rotation.clone() }; });
    const coins = []; for (let i = 0; i < 5; i++) { const c = add(sc, new THREE.CylinderGeometry(.028, .028, .007, 18), phy(i % 2 ? '#fbbf24' : '#d1d5db', { metalness: 1, roughness: .25 }), [0, -1, 0], [0, 0, 0], null, false); c.userData.keep = true; c.name = 'fly'; coins.push(c); }
    const bird = pigeon(); bird.name = 'fly'; sc.add(bird); const BH = V(3.1, 0, -.12);
    const sparkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fde68a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); sparkle.scale.setScalar(.7); sc.add(sparkle);

    /* ---- people ---- */
    const MIA_POSE = { armR: [-.2, 0, -.1], elbowR: [-1.35, 0, 0] };
    const mia = kid(sc, 'mia', [2.3, 0, -.9], .95), grocer = kid(sc, 'grocer', [4.0, 0, -1.0], -1.1);
    const cap = group(grocer.head, [0, .17, 0]); add(cap, new THREE.SphereGeometry(.29, 24, 12, 0, Math.PI * 2, 0, Math.PI * .45), std('#57534e', { roughness: .9 }), [0, -.02, 0], [-.15, 0, 0], [1.05, .75, 1.08]);
    add(cap, new THREE.CylinderGeometry(.22, .22, .02, 24, 1, false, -Math.PI / 2, Math.PI), std('#44403c'), [0, .02, .2], [.25, 0, 0], [1, 1, .9]);
    const apron = group(grocer.bones.chest, [0, -.06, .13]); box(apron, .3, .42, .02, std('#15803d', { roughness: .7 }), [0, 0, 0], [0, 0, 0], .01);
    const basket = new THREE.Group(); const wick = std('#ffffff', { map: tex(64, 64, x => { x.fillStyle = '#b45309'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d97706'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 8, j * 8, 8, 8); }, [4, 2]), roughness: .9, side: THREE.DoubleSide });
    add(basket, new THREE.CylinderGeometry(.18, .14, .17, 20, 1, true), wick, [0, -.02, 0]); add(basket, new THREE.CircleGeometry(.14, 20), wick, [0, -.105, 0], [-Math.PI / 2, 0, 0]); add(basket, new THREE.TorusGeometry(.17, .013, 8, 20, Math.PI), std('#92400e'), [0, .065, 0]);
    basket.traverse(o => o.isMesh && (o.userData.keep = true)); basket.scale.setScalar(.85);
    mia.attach(basket, 'R', [0, -.2, .05], [0, Math.PI / 2, 0]); mia.setPose(MIA_POSE);
    const slateM = std('#ffffff', { map: bt }); const pslate = new THREE.Group(); box(pslate, .4, .28, .025, slateM, [0, 0, 0], [0, 0, 0], .01); box(pslate, .44, .32, .02, dark, [0, 0, -.015], [0, 0, 0], .015);
    pslate.traverse(o => o.isMesh && (o.userData.keep = true)); pslate.position.set(3.72, 1.18, -.62); pslate.rotation.y = -.14; pslate.visible = false; sc.add(pslate);
    const ALL = [mia, grocer];
    mia.lookAt(grocer.head); grocer.lookAt(mia.head);
    let step = 1, wings = 0, peckT = 0, fly = 0;
    const panW = () => pan.getWorldPosition(V(0, 0, 0));
    function setNeedle(k, d = 1.2) { const g = G(), a = Math.PI * .8 - k * Math.PI * .8; g ? g.to(needle.rotation, { z: a, duration: d, ease: 'elastic.out(1,.35)' }) : needle.rotation.z = a; }
    function reset() { const g = G(); const kill = o => g && g.killTweensOf(o); TM.splice(0).forEach(clearTimeout); ARCS.splice(0).forEach(t => t.kill());
      tomatoes.forEach(o => { kill(o.t.position); sc.add(o.t); o.t.position.copy(o.home); o.t.rotation.set(TI[0].t, o.t.rotation.y, 0); });
      punnets.forEach(o => { kill(o.p.position); kill(o.p.rotation); kill(o.p.userData.ch.position); sc.add(o.p); o.p.position.copy(o.home); o.p.rotation.set(TI[0].t, 0, 0); o.p.userData.ch.position.set(0, 0, 0); });
      potatoes.forEach(o => { kill(o.p.position); kill(o.p.rotation); sc.add(o.p); o.p.position.copy(o.home); o.p.rotation.copy(o.rot); });
      coins.forEach(c => { kill(c.position); c.position.y = -1; }); kill(needle.rotation); needle.rotation.z = Math.PI * .8; kill(lid.rotation); lid.rotation.x = 0; kill(pan.position); pan.position.y = -.92; drawBoard('£ …');
      kill(bird.position); kill(bird.rotation); kill(bird.userData.head.rotation); bird.position.copy(BH); bird.rotation.set(0, -.5, 0); fly = 0; wings = 0; sparkle.material.opacity = 0;
      bird.children.filter(c => c.userData.bit).forEach(c => c.removeFromParent()); bird.userData.wings.forEach(w => w.rotation.z = 0);
      kill(grocer.root.position); grocer.root.position.set(4.0, 0, -1.0); kill(pslate.scale); pslate.visible = false;
      mia.setPose(MIA_POSE); grocer.setPose('rest'); mia.expr('happy'); grocer.expr('happy'); mia.lookAt(grocer.head); grocer.lookAt(mia.head); }
    /* the state of the purchase before step n (so slides can be revisited in any order) */
    const BASK = k => V((k - .5) * .1, -.07, 0), BROT = k => V(0, k * .5 - .25, 0);
    const inBasket = (o, k) => { basket.add(o); o.position.copy(BASK(k)); o.rotation.set(0, BROT(k).y, 0); };
    function stateFor(n) { if (n > 3) { inBasket(punnets[0].p, 0); inBasket(punnets[1].p, 1); }
      if (n > 3) tomatoes.slice(0, 6).forEach((o, i) => { pan.add(o.t); o.t.position.set(-.08 + (i % 3) * .08, .07 + ((i / 3) | 0) * .06, (i % 2) * .05 - .025); });
      if (n > 4) potatoes.slice(0, 6).forEach((o, i) => { pan.add(o.p); o.p.position.set(-.09 + (i % 3) * .09, .17 + ((i / 3) | 0) * .05, (i % 2) * .06 - .03); });
      if (n > 3) setNeedle(n > 4 ? 1.95 : 1, .01); }
    return { scene: sc, exposure: .68, bloom: { strength: .3, radius: .5, threshold: 2.2 }, grade: { vig: .3, tint: '#fffaf0', sat: 1.15 },
      cams: { cover: { pos: V(3.0, 1.85, 6.2), tgt: V(2.6, 1.3, -1.6), fov: 46, shift: .1 },
        s1: { pos: V(2.6, 1.6, 4.8), tgt: V(2.6, 1.0, -1.3), fov: 40, shift: .2 }, s2: { pos: V(2.9, 1.5, 4.0), tgt: V(2.8, 1.0, -1.3), fov: 40, shift: .2 },
        s3: { pos: V(2.5, 1.75, 4.2), tgt: V(2.75, 1.15, -1.3), fov: 40, shift: .2 }, s4: { pos: V(2.7, 1.7, 4.4), tgt: V(2.8, 1.1, -1.3), fov: 40, shift: .2 },
        s5: { pos: V(3.0, 1.65, 5.2), tgt: V(2.85, 1.0, -1.3), fov: 41, shift: .2 }, s6: { pos: V(2.4, 1.7, 5.2), tgt: V(2.4, 1.05, -1.3), fov: 42, shift: .22 },
        final: { pos: V(2.4, 1.7, 5.2), tgt: V(2.4, 1.05, -1.3), fov: 42, shift: .22 } },
      mode(m) { reset(); const n = +String(m).replace(/\D/g, '') || 1; step = n; stateFor(m === 'final' ? 9 : n);
        if (m === 'final') { drawBoard('£4.10'); later(() => { mia.act('wave', { side: 'L' }); grocer.act('wave', { side: 'L' }); }, 900); } },
      update(dt, t) { ALL.forEach(k => k.update(dt, t));
        const ud = bird.userData; peckT -= dt; if (!fly) { if (peckT < 0) { peckT = 1 + Math.random() * 1.5; G() && G().to(ud.head.rotation, { x: .9, duration: .12, yoyo: true, repeat: 1 }); G() && G().to(bird.position, { x: BH.x + rnd(-.1, .1), z: BH.z + rnd(-.06, .06), duration: .3 }); } }
        else { wings += dt * 30; ud.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(wings) * .9); }
        if (sparkle.material.opacity > 0) sparkle.material.opacity = Math.max(0, sparkle.material.opacity - dt * .8);
        if (pslate.visible) { const h = grocer.bones.handL.getWorldPosition(V(0, 0, 0)); pslate.position.set(h.x - .2, h.y + .08, h.z + .08); } },
      talk(w, s) { (w === 'A' ? mia : grocer).say(s); },
      react(n) { const g = G(); if (!g) return; n = n || step;
        if (n === 1) { grocer.setPose({ armL: [-.3, 0, 1.3], armR: [-.3, 0, -1.3] }, .4); grocer.expr('big');
          tomatoes.forEach((o, i) => g.to(o.t.position, { y: o.home.y + .2, duration: .18, yoyo: true, repeat: 1, delay: .3 + i * .06, ease: 'power2.out' }));
          const sp = toW(C[0][2], V(0, .2, 0)); sparkle.position.copy(sp); sparkle.material.opacity = 1; later(() => { grocer.setPose('rest', .4); grocer.expr('happy'); mia.act('nod'); }, 1800); }
        if (n === 2) { const p = punnets[5].p; grocer.act('nod');
          later(() => { grocer.setPose({ armL: [-1.0, 0, .3], elbowL: [-.45, 0, 0] }, .35); }, 400);
          later(() => { const h = grocer.bones.handL.getWorldPosition(V(0, 0, 0)); arc(p, h.add(V(0, .04, 0)), .25, .45, () => { grocer.bones.handL.attach(p); }, 0); }, 800);
          later(() => { g.to(p.userData.ch.position, { y: .04, duration: .1, yoyo: true, repeat: 5 }); mia.expr('big'); mia.act('jump'); }, 1400);
          later(() => { sc.attach(p); arc(p, punnets[5].home.clone(), .25, .45, () => { p.position.copy(punnets[5].home); p.rotation.set(TI[0].t, 0, 0); }, 0); grocer.setPose('rest', .4); mia.expr('happy'); }, 2900); }
        if (n === 3) { grocer.act('point');
          [0, 1].forEach(k => later(() => { const o = punnets[k].p; const to = basket.localToWorld(BASK(k)); arc(o, to, .45, .6, () => inBasket(o, k), 0); }, 300 + k * 450));
          later(() => { tomatoes.slice(0, 6).forEach((o, i) => later(() => { const to = panW().add(V(-.08 + (i % 3) * .08, .07 + ((i / 3) | 0) * .06, (i % 2) * .05 - .025)); arc(o.t, to, .45, .5, () => { pan.attach(o.t); }, .15); }, i * 130)); }, 1300);
          later(() => { setNeedle(1); g.to(pan.position, { y: -.97, duration: .4, yoyo: true, repeat: 1, ease: 'sine.inOut' }); mia.act('nod'); }, 2300); }
        if (n === 4) { later(() => { potatoes.slice(0, 7).forEach((o, i) => later(() => { const to = panW().add(V(-.09 + (i % 3) * .09, .17 + ((i / 3) | 0) * .05, (i % 2) * .06 - .03)); arc(o.p, to, .5, .5, () => pan.attach(o.p), .2); }, i * 110)); }, 300);
          later(() => { setNeedle(1.95); g.to(pan.position, { y: -.99, duration: .45, yoyo: true, repeat: 1 }); }, 1300);
          later(() => { const o = potatoes[6].p; sc.attach(o); const T = g.timeline(); ARCS.push(T);
            T.to(o.position, { y: .05, duration: .5, ease: 'bounce.out' }).to(o.position, { z: -.45, duration: .5, ease: 'none' }, '<')
              .to(o.position, { x: BH.x + .3, z: BH.z, duration: 1.1, ease: 'power1.out' }).to(o.rotation, { z: '+=8', duration: 1.6 }, '<')
              .call(() => { g.to(bird.position, { y: .35, x: BH.x - .3, duration: .25, yoyo: true, repeat: 1 }); grocer.expr('surprised'); mia.act('laugh'); }); }, 1800);
          later(() => grocer.expr('happy'), 4200); }
        if (n === 5) { drawBoard('£4.10'); g.fromTo(board.scale, { x: .75, y: .75 }, { x: 1, y: 1, duration: .5, ease: 'back.out(3)' }); g.to(lid.rotation, { x: -1.3, duration: .3, delay: .6 });
          grocer.setPose({ armL: [-1.15, 0, .45], elbowL: [-.7, 0, 0] }, .35); pslate.visible = true; g.fromTo(pslate.scale, { x: .2, y: .2, z: .2 }, { x: 1, y: 1, z: 1, duration: .5, ease: 'back.out(2.5)', delay: .15 }); mia.expr('surprised');
          coins.forEach((c, i) => { later(() => { c.position.copy(mia.bones.handL.getWorldPosition(V(0, 0, 0))); arc(c, V(4.6 + rnd(-.08, .08), .9, -1.95 + rnd(-.05, .05)), .7, .6, () => c.position.y = .87, .5); }, 700 + i * 160); });
          later(() => { g.to(lid.rotation, { x: 0, duration: .3 }); mia.expr('happy'); mia.act('nod'); }, 2200);
          later(() => { g.to(pslate.scale, { x: .01, y: .01, z: .01, duration: .3, onComplete: () => pslate.visible = false }); grocer.setPose('rest', .4); grocer.act('laugh'); }, 3300); }
        if (n === 6) { mia.act('wave', { side: 'L' }); grocer.act('wave', { side: 'L' }); later(() => { mia.expr('big'); }, 1300);
          later(() => { fly = 1; const bit = new THREE.Mesh(new THREE.SphereGeometry(.026, 12, 10), TOM); bit.userData.bit = true; bit.visible = false; bird.add(bit); bit.position.set(0, .13, .15);
            const at = toW(C[0][3], V(0, .25, 0)); const T = g.timeline(); ARCS.push(T);
            T.to(bird.position, { x: 3.2, y: 1.0, z: -1.0, duration: .5, ease: 'power1.out' }).to(bird.position, { x: at.x, y: at.y, z: at.z, duration: .45, ease: 'power1.inOut' })
              .call(() => { bit.visible = true; grocer.expr('surprised'); grocer.act('shake'); }).to(bird.rotation, { y: Math.PI * .6, duration: .3 })
              .to(bird.position, { x: 3.1, y: 1.9, z: -.6, duration: .6, ease: 'power1.out' }).to(bird.position, { x: 8, y: 4.5, z: 1.5, duration: 1.8, ease: 'power1.in' }); }, 1900);
          later(() => { mia.act('laugh'); grocer.expr('happy'); }, 4200); } },
      wrong() { grocer.act('think'); }
    };
  }
};
