/* One big supermarket for Spotlight 4, workbook ex. 13. The camera flies between departments:
   GROCERY (flour avalanche from the top shelf) · CHECKOUT (belt, scanner beep, till screen, receipt)
   FRUIT & VEG (counting coconuts… and the orange pyramid collapses) · CAFÉ (pepper sneeze; samovar tea)
   BAKERY (cherry pie out of the oven on a wooden peel — the puppy sneaks in).
   Red–green–yellow colours of a Russian neighbourhood supermarket; shoppers push trolleys in the background. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { MAKE } from './shop-scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { createDog } from './dog.js';
import { makeApple } from './rig.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, GLOW, textTex, std, phy, emis, add, box, group, kid, roomShell, backdrop, plant } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const rnd = (a, b) => a + Math.random() * (b - a);
const RED = '#dc2626', GREEN = '#15803d', YEL = '#facc15';
const keep = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };

/* ---------- little builders ---------- */
function sign(parent, text, p, bg, w = 1.9, ry = 0) { const g = group(parent, p, [0, ry, 0]); const t = textTex([text], { w: 1024, h: 230, bg, ink: '#ffffff', font: 'bold 120px sans-serif', frame: '#ffffff' });
  add(g, new THREE.PlaneGeometry(w, w * .225), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.006, .006, .7, 4), std('#9ca3af'), [s * w * .4, .55, 0], [0, 0, 0], null, false); return g; }
function lumpy(r, seed, k = .1) { const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + k * Math.sin(v.x * 60 + seed) * Math.cos(v.y * 50 + seed * 2)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
const COCO_T = tex(256, 128, x => { x.fillStyle = '#5b3a1e'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 1800; i++) { x.strokeStyle = `rgba(${120 + srand() * 60},${80 + srand() * 40},40,.5)`; x.beginPath(); const a = srand() * 256, b = srand() * 128; x.moveTo(a, b); x.lineTo(a + rnd(-6, 6), b + rnd(4, 10)); x.stroke(); } });
function coconut() { const m = new THREE.Mesh(lumpy(.1, Math.random() * 9, .06), std('#ffffff', { map: COCO_T, roughness: 1 })); m.scale.set(1, 1.12, 1); m.castShadow = true; return m; }
function orange() { const m = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), phy('#fb923c', { roughness: .45, clearcoat: .3 })); m.castShadow = true; return m; }
function flourBag() { const g = new THREE.Group(), geo = new THREE.BoxGeometry(.16, .22, .09, 6, 6, 4), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 + .1 * Math.cos(y * 12))); p.setZ(i, p.getZ(i) * (1.15 - y * 1.2)); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std('#ffffff', { map: textTex(['FLOUR'], { w: 256, h: 256, bg: '#e2b877', ink: '#1d4ed8', font: 'bold 70px sans-serif', frame: null }), roughness: .9 })); m.position.y = .11; m.castShadow = true; g.add(m);
  box(g, .16, .02, .035, std('#c99a55', { roughness: .9 }), [0, .225, 0], [0, 0, 0], .008); return g; }
function cherryPie() { const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(.24, .21, .07, 36), std('#d9984f', { roughness: .7 }), [0, .035, 0]);
  add(g, new THREE.CylinderGeometry(.22, .22, .02, 36), phy('#9f1239', { roughness: .15, clearcoat: 1 }), [0, .065, 0]);
  for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .04 + (i % 4) * .045; add(g, new THREE.SphereGeometry(.022, 12, 10), phy('#be123c', { clearcoat: 1, roughness: .1 }), [Math.cos(a) * r, .078, Math.sin(a) * r]); }
  for (let i = -2; i <= 2; i++) { box(g, .03, .014, .42 - Math.abs(i) * .07, std('#f2c46b'), [i * .075, .088, 0], [0, 0, 0], .006); box(g, .42 - Math.abs(i) * .07, .014, .03, std('#f2c46b'), [0, .094, i * .075], [0, 0, 0], .006); }
  add(g, new THREE.TorusGeometry(.235, .025, 8, 36), std('#e0a25c'), [0, .07, 0], [Math.PI / 2, 0, 0]); return g; }
function trolley() { const g = new THREE.Group(), steel = phy('#cbd5e1', { metalness: .9, roughness: .3 }), red = phy(RED, { roughness: .4 });
  const W = .5, D = .75, Hb = .45, y0 = .45;
  const grid = tex(64, 64, x => { x.strokeStyle = '#ffffff'; x.lineWidth = 4; for (let i = 0; i <= 64; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } }, [4, 3]);
  const wire = new THREE.MeshStandardMaterial({ map: grid, color: '#d1d5db', metalness: .8, roughness: .3, transparent: true, alphaTest: .4, side: THREE.DoubleSide });
  add(g, new THREE.PlaneGeometry(W, Hb), wire, [0, y0 + Hb / 2, D / 2], [0, 0, 0], null, false); add(g, new THREE.PlaneGeometry(W, Hb), wire, [0, y0 + Hb / 2, -D / 2], [0, 0, 0], null, false);
  for (const s of [-1, 1]) add(g, new THREE.PlaneGeometry(D, Hb), wire, [s * W / 2, y0 + Hb / 2, 0], [0, Math.PI / 2, 0], null, false);
  add(g, new THREE.PlaneGeometry(W, D), wire, [0, y0, 0], [-Math.PI / 2, 0, 0], null, false);
  for (const z of [-1, 1]) add(g, new THREE.CylinderGeometry(.012, .012, W + .04, 6), steel, [0, y0 + Hb, z * D / 2], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.012, .012, D, 6), steel, [s * W / 2, y0 + Hb, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.CylinderGeometry(.015, .015, y0, 6), steel, [s * W / 2, y0 / 2, -D / 2]); add(g, new THREE.CylinderGeometry(.015, .015, y0, 6), steel, [s * W / 2, y0 / 2, D / 2]); }
  add(g, new THREE.CylinderGeometry(.022, .022, W + .1, 10), red, [0, y0 + Hb + .08, D / 2 + .12], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.012, .012, .2, 6), steel, [s * W / 2, y0 + Hb + .02, D / 2 + .07], [-.9, 0, 0]);
  for (const s of [-1, 1]) for (const z of [-1, 1]) add(g, new THREE.CylinderGeometry(.04, .04, .03, 14), std('#111827'), [s * W / 2, .04, z * D / 2], [0, 0, Math.PI / 2]);
  return g; }
function stepLadder() { const g = new THREE.Group(), m = phy('#94a3b8', { metalness: .7, roughness: .35 }), tread = std('#f59e0b');
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(.04, 1.05, .04), m, [s * .22, .5, .16], [-.18, 0, 0]); add(g, new THREE.BoxGeometry(.04, 1.05, .04), m, [s * .22, .5, -.16], [.18, 0, 0]); }
  for (let i = 0; i < 3; i++) box(g, .44, .03, .14, tread, [0, .17 + i * .17, .12 - i * .03], [0, 0, 0], .01);
  box(g, .5, .04, .34, tread, [0, .52, 0], [0, 0, 0], .01); return g; }
function numSprite(n, color) { const t = tex(128, 128, x => { x.fillStyle = color; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.font = 'bold 88px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.setScalar(.28); s.renderOrder = 10; return s; }
function puffs(parent, n, color, size) { const a = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(size); parent.add(s); a.push({ s, o: i / n, v: V(rnd(-1, 1), rnd(.2, 1), rnd(-1, 1)) }); } return a; }
function arc(obj, to, h, d, done, spin = .2) { const g = G(), from = obj.position.clone(), p = { k: 0 }; if (!g) { obj.position.copy(to); done && done(); return; }
  g.to(p, { k: 1, duration: d, ease: 'none', onUpdate: () => { obj.position.lerpVectors(from, to, p.k); obj.position.y += Math.sin(p.k * Math.PI) * h; obj.rotation.x += spin; }, onComplete: () => done && done() }); }
/* shelving with stock */
const FILL = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#f8fafc', '#16a34a', '#dc2626'];
const fillMats = FILL.map(c => std(c, { roughness: .5 }));
function stockShelf(parent, y, x0, x1, z, depth = .32, skip = null) { let x = x0; while (x < x1 - .05) { const w = .07 + srand() * .1, h = .14 + srand() * .2, rr = srand() > .55;
    if (!(skip && x > skip[0] && x < skip[1])) { const m = fillMats[(srand() * fillMats.length) | 0]; if (rr) add(parent, new THREE.CylinderGeometry(w / 2, w / 2, h, 12), m, [x + w / 2, y + h / 2, z]); else box(parent, w, h, depth * .6, m, [x + w / 2, y + h / 2, z], [0, 0, 0], .01); }
    x += w + .012; } }
function gondola(parent, cx, cz, len, ht = 2.0, skip = null) { const g = group(parent, [cx, 0, cz]), body = std('#f1f5f9', { roughness: .5 }), edge = std(RED, { roughness: .4 });
  box(g, len, ht, .08, body, [0, ht / 2, 0]); for (const s of [-1, 1]) box(g, .06, ht, .64, body, [s * len / 2, ht / 2, 0]);
  const levels = [.12, .55, .98, 1.41, 1.84].filter(y => y < ht - .1);
  for (const y of levels) for (const side of [-1, 1]) { box(g, len, .03, .3, body, [0, y, side * .19]); box(g, len, .05, .012, edge, [0, y + .01, side * .345]);
      stockShelf(g, y + .015, -len / 2 + .05, len / 2 - .05, side * .2, .3, side > 0 ? skip : null); }
  return g; }

export const MARKET_SCENES = {
  stage: SCENES.stage,

  market(world) {
    setSeed(901); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .18; sc.background = new THREE.Color('#e5e7eb');
    roomShell(sc, { w: 16, d: 13, h: 3.6, wall: '#fdf6e3', floor: tileTex('#d6d3d1', '#a8a29e', 8, [10, 10]), sideWall: '#fef3c7' });
    // right wall with the entrance windows (daylight)
    add(sc, new THREE.BoxGeometry(.15, 3.6, 13.3), std('#f8fafc', { roughness: .9 }), [8.07, 1.8, 0]);
    for (const z of [-3.5, 0, 3.5]) { add(sc, new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: H.skyBackdrop ? H.skyBackdrop('day') : null, color: new THREE.Color(1.5, 1.5, 1.5) }), [7.98, 1.6, z], [0, -Math.PI / 2, 0], null, false);
      add(sc, new THREE.BoxGeometry(.05, 2.7, .08), std('#94a3b8', { metalness: .6 }), [7.95, 1.6, z]); }
    // brand stripes + banner
    box(sc, 16, .32, .04, std(RED, { roughness: .5 }), [0, 3.15, -6.47], [0, 0, 0], .01); box(sc, 16, .12, .04, std(GREEN, { roughness: .5 }), [0, 2.92, -6.47], [0, 0, 0], .01);
    box(sc, .04, .32, 13, std(RED, { roughness: .5 }), [-7.97, 3.15, 0], [0, 0, 0], .01); box(sc, .04, .12, 13, std(GREEN, { roughness: .5 }), [-7.97, 2.92, 0], [0, 0, 0], .01);
    const ban = textTex(['SUPERMARKET', 'fresh food every day'], { w: 1024, h: 300, bg: RED, ink: '#ffffff', font: 'bold 96px sans-serif', frame: YEL });
    add(sc, new THREE.PlaneGeometry(3.6, 1.05), new THREE.MeshStandardMaterial({ map: ban, emissive: '#ffffff', emissiveMap: ban, emissiveIntensity: .35 }), [-.4, 2.3, -6.44], [0, 0, 0], null, false);
    // ceiling light strips + lights
    for (const z of [-4.6, -1.6, 1.4, 4.2]) for (let x = -6; x <= 6; x += 3) add(sc, new THREE.BoxGeometry(1.6, .05, .22), emis('#fffbeb', 2.2), [x, 3.56, z], [0, 0, 0], null, false);
    sc.add(new THREE.HemisphereLight('#ffffff', '#a8a29e', .55));
    const key = new THREE.DirectionalLight('#fff7ed', 1.6); key.position.set(3, 9, 6); key.target.position.set(0, 0, -1); key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: .5, far: 30 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; sc.add(key, key.target);
    for (const [x, z] of [[-4.5, -3.5], [3.5, -3.5], [-4.5, 1.5], [4, 1.8]]) { const p = new THREE.PointLight('#fff4e0', 2, 8, 1.4); p.position.set(x, 3.2, z); sc.add(p); }

    /* ---- GROCERY: gondola + wall shelving ---- */
    gondola(sc, .6, -3.45, 3.2, 2.0, [-.4, .7]);
    const wallSh = group(sc, [-.4, 0, -6.15]); box(wallSh, 6.4, 2.2, .1, std('#f1f5f9'), [0, 1.1, -.12]);
    for (const y of [.12, .62, 1.12, 1.62]) { box(wallSh, 6.4, .03, .36, std('#f1f5f9'), [0, y, 0]); box(wallSh, 6.4, .05, .012, std(RED), [0, y + .01, .18]); stockShelf(wallSh, y + .015, -3.15, 3.15, 0, .3); }
    const flourShelf = []; for (let lvl = 0; lvl < 2; lvl++) for (let i = 0; i < 4; i++) { const b = flourBag(); b.position.set(.25 + i * .17, (lvl ? 1.0 : .57), -3.25); b.rotation.y = rnd(-.15, .15); sc.add(b); flourShelf.push(b); }
    const carton = group(sc, [1.25, 2.02, -3.3]); box(carton, .5, .32, .36, std('#c08552', { roughness: .9 }), [0, .16, 0], [0, 0, 0], .01);
    add(carton, new THREE.PlaneGeometry(.4, .14), std('#ffffff', { map: textTex(['FLOUR'], { w: 256, h: 90, bg: '#c08552', ink: '#1d4ed8', font: 'bold 64px sans-serif', frame: null }) }), [0, .16, .182], [0, 0, 0], null, false);
    sign(sc, 'GROCERY', [.6, 2.95, -3.45], GREEN);
    // price tags strip on the flour shelf
    add(sc, new THREE.PlaneGeometry(.2, .07), std('#ffffff', { map: textTex(['89p'], { w: 128, h: 48, bg: YEL, ink: '#111', font: 'bold 34px sans-serif', frame: null }) }), [.55, .97, -3.09], [0, 0, 0], null, false);

    /* ---- CHECKOUT ---- */
    const co = group(sc, [4.2, 0, 1.0]); box(co, 2.7, .85, .7, std('#e5e7eb', { roughness: .4 }), [0, .425, 0], [0, 0, 0], .03); box(co, 2.75, .05, .75, std(RED, { roughness: .4 }), [0, .84, 0], [0, 0, 0], .01);
    const beltT = tex(256, 32, x => { x.fillStyle = '#1f2937'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#374151'; for (let i = 0; i < 256; i += 16) x.fillRect(i, 0, 6, 32); }, [6, 1]);
    const belt = add(co, new THREE.PlaneGeometry(1.4, .5), std('#ffffff', { map: beltT, roughness: .6 }), [-.6, .872, 0], [-Math.PI / 2, 0, 0], null, false); belt.userData.keep = true;
    box(co, .04, .06, .5, std('#9ca3af', { metalness: .7 }), [.12, .89, 0], [0, 0, 0], .005);
    const scan = add(co, new THREE.PlaneGeometry(.3, .3), new THREE.MeshStandardMaterial({ color: '#111827', emissive: '#ef4444', emissiveIntensity: .25, roughness: .1 }), [.45, .873, 0], [-Math.PI / 2, 0, 0], null, false); scan.userData.keep = true;
    const scanL = new THREE.PointLight('#ff3b3b', 0, 1.2, 2); scanL.position.set(4.65, 1.0, 1.0); sc.add(scanL);
    const posCv = document.createElement('canvas'); posCv.width = 256; posCv.height = 160; const pcx = posCv.getContext('2d'); const posT = new THREE.CanvasTexture(posCv); posT.colorSpace = THREE.SRGBColorSpace;
    const showPos = (lines, big) => { pcx.fillStyle = '#0b1220'; pcx.fillRect(0, 0, 256, 160); pcx.fillStyle = '#4ade80'; pcx.font = 'bold 26px monospace'; lines.forEach((l, i) => pcx.fillText(l, 14, 34 + i * 30)); if (big) { pcx.fillStyle = '#fde047'; pcx.font = 'bold 54px monospace'; pcx.textAlign = 'right'; pcx.fillText(big, 242, 148); pcx.textAlign = 'left'; } posT.needsUpdate = true; };
    showPos(['WELCOME!'], '0.00');
    add(co, new THREE.CylinderGeometry(.025, .025, .35, 8), std('#334155', { metalness: .6 }), [.8, 1.02, -.15]);
    const posM = add(co, new THREE.PlaneGeometry(.42, .27), new THREE.MeshBasicMaterial({ map: posT }), [.8, 1.27, -.12], [0, -.5, 0], null, false); posM.material.color.setScalar(1.3);
    box(co, .46, .3, .04, std('#111827'), [.8, 1.27, -.145], [0, -.5, 0], .01);
    const term = group(co, [.15, .87, .3]); box(term, .09, .03, .16, std('#111827'), [0, .015, 0], [0, 0, 0], .01); const termScr = add(term, new THREE.PlaneGeometry(.07, .05), emis('#334155', 1), [0, .032, -.03], [-Math.PI / 2, 0, 0], null, false); termScr.userData.keep = true;
    const printer = group(co, [1.05, .87, -.05]); box(printer, .16, .1, .14, std('#e5e7eb'), [0, .05, 0], [0, 0, 0], .02);
    const receipt = add(printer, new THREE.PlaneGeometry(.075, .3), std('#ffffff', { map: textTex(['RECEIPT', 'JAM  1.10', 'TOTAL 1.10', 'THANK YOU!'], { w: 128, h: 512, bg: '#fffef8', ink: '#111', font: 'bold 20px monospace', frame: null }), side: THREE.DoubleSide }), [0, .1, .07], [-.3, 0, 0], null, false);
    receipt.userData.keep = true; receipt.geometry.translate(0, .15, 0); receipt.scale.y = .01;
    const candy = group(sc, [5.85, 0, 1.0]); box(candy, .5, 1.3, .35, std('#f1f5f9'), [0, .65, 0], [0, 0, 0], .02); for (const y of [.35, .7, 1.05]) stockShelf(candy, y, -.22, .22, .12, .2);
    const chair = group(sc, [4.75, 0, .2]); add(chair, new THREE.CylinderGeometry(.2, .2, .06, 20), std('#111827'), [0, .55, 0]); add(chair, new THREE.CylinderGeometry(.03, .03, .55, 8), std('#64748b', { metalness: .7 }), [0, .27, 0]);
    sign(sc, 'CHECKOUT', [4.2, 2.95, 1.0], RED);

    /* ---- FRUIT & VEG ---- */
    const ft = group(sc, [4.9, 0, -3.8]); box(ft, 2.3, .78, .8, std('#a16207', { map: woodTex('#a16207', [1, 1]) }), [0, .39, 0], [0, 0, 0], .03);
    box(ft, 2.4, .05, .9, std(GREEN), [0, .8, 0], [0, 0, 0], .01);
    const crate = (x, label) => { const c = group(ft, [x, .82, 0]); const w = std('#c08552', { roughness: .9 }); box(c, .5, .03, .5, w, [0, .015, 0]); for (const s of [-1, 1]) { box(c, .5, .14, .03, w, [0, .08, s * .24]); box(c, .03, .14, .5, w, [s * .24, .08, 0]); }
      add(c, new THREE.PlaneGeometry(.36, .1), std('#ffffff', { map: textTex([label], { w: 256, h: 72, bg: YEL, ink: '#111', font: 'bold 40px sans-serif', frame: null }) }), [0, .08, .256], [0, 0, 0], null, false); return c; };
    crate(-.27, 'COCONUTS'); const appleCrate = crate(.3, 'APPLES'); crate(.87, 'BANANAS');
    for (let i = 0; i < 9; i++) { const a = makeApple(.045); a.position.set(-.15 + (i % 3) * .14, .05 + (i > 5 ? .06 : 0), -.15 + ((i / 3) | 0) * .14); appleCrate.add(a); }
    const banM = std('#facc15', { roughness: .5 }); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 8, 16, 1.6), banM); b.position.set(.87 - .1 + i * .05, .92, rnd(-.1, .1)); b.rotation.set(Math.PI / 2, 0, rnd(0, 3)); b.castShadow = true; ft.add(b); }
    const back = group(sc, [4.9, 0, -5.6]); for (let t = 0; t < 3; t++) box(back, 2.6, .5 + t * .35, .5, std('#92400e', { roughness: .8 }), [0, (.5 + t * .35) / 2, .55 - t * .5], [0, 0, 0], .02);
    const wm = std('#ffffff', { map: tex(128, 64, x => { x.fillStyle = '#166534'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#4ade80'; for (let i = 0; i < 8; i++) x.fillRect(i * 16, 0, 6, 64); }), roughness: .5 });
    for (let i = 0; i < 5; i++) add(back, new THREE.SphereGeometry(.17, 18, 14), wm, [-1 + i * .5, 1.17, -.45], [0, 0, rnd(0, 1)], [1.2, 1, 1]);
    const vegC = ['#dc2626', '#16a34a', '#f97316', '#7c3aed', '#eab308']; for (let i = 0; i < 26; i++) add(back, new THREE.SphereGeometry(.05 + srand() * .03, 12, 10), std(vegC[i % 5], { roughness: .5 }), [-1.2 + (i % 13) * .2, .73 + ((i / 13) | 0) * .02, .3 - ((i / 13) | 0) * .2]);
    for (let i = 0; i < 12; i++) add(back, new THREE.SphereGeometry(.07, 12, 10), std(['#65a30d', '#ea580c'][i % 2], { roughness: .6 }), [-1.1 + i * .2, .96, -.1]);
    const awn = tex(512, 64, x => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? GREEN : '#ffffff'; x.fillRect(i * 32, 0, 32, 64); } });
    add(sc, new THREE.PlaneGeometry(2.8, .6), std('#ffffff', { map: awn, side: THREE.DoubleSide, roughness: .8 }), [4.9, 2.2, -5.3], [-.7, 0, 0], null, false);
    sign(sc, 'FRUIT & VEG', [4.9, 2.95, -4.2], GREEN, 2.2);

    /* ---- BAKERY ---- */
    const ov = group(sc, [-5.4, 0, -6.05]); const steel = phy('#cbd5e1', { metalness: .9, roughness: .3 });
    box(ov, 2.4, 2.1, .7, steel, [0, 1.05, 0], [0, 0, 0], .04);
    const ovGlow = add(ov, new THREE.BoxGeometry(.9, .55, .05), new THREE.MeshStandardMaterial({ color: '#7c2d12', emissive: '#f97316', emissiveIntensity: 1.4 }), [0, 1.05, .33], [0, 0, 0], null, false); ovGlow.userData.keep = true;
    add(ov, new THREE.BoxGeometry(.9, .55, .05), new THREE.MeshStandardMaterial({ color: '#7c2d12', emissive: '#f97316', emissiveIntensity: 1.0 }), [0, .35, .33], [0, 0, 0], null, false);
    const door = group(ov, [0, .76, .38]); box(door, 1.0, .62, .04, steel, [0, .31, 0], [0, 0, 0], .02); add(door, new THREE.PlaneGeometry(.8, .4), phy('#1f2937', { transparent: true, opacity: .4, roughness: .05 }), [0, .32, .022], [0, 0, 0], null, false);
    box(door, .7, .03, .04, phy('#e5e7eb', { metalness: 1 }), [0, .58, .05], [0, 0, 0], .01);
    const ovenL = new THREE.PointLight('#fb923c', 2, 2.6, 1.6); ovenL.position.set(-5.4, 1.0, -5.4); sc.add(ovenL);
    const disp = group(sc, [-5.3, 0, -4.55]); box(disp, 2.2, .85, .6, std('#a16207', { map: woodTex('#92400e', [1, 1]) }), [0, .425, 0], [0, 0, 0], .03);
    box(disp, 2.2, .04, .62, std('#f5f5f4', { roughness: .3 }), [0, .87, 0], [0, 0, 0], .01);
    add(disp, new THREE.BoxGeometry(2.1, .35, .02), phy('#e0f2fe', { transparent: true, opacity: .25, roughness: .02 }), [0, 1.06, .3], [0, 0, 0], null, false);
    const crust = std('#c2803c', { roughness: .7 }); for (let i = 0; i < 6; i++) add(disp, new THREE.CapsuleGeometry(.05, .14, 6, 12), crust, [-.9 + i * .14, .93, .05], [0, 0, Math.PI / 2], [1, .8, 1]);
    for (let i = 0; i < 4; i++) add(disp, new THREE.TorusGeometry(.06, .028, 8, 14, Math.PI * 1.3), std('#e0a25c', { roughness: .6 }), [.2 + i * .17, .91, .05], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) add(sc, new THREE.CapsuleGeometry(.035, .55, 6, 10), crust, [-6.6 + i * .08, 1.2, -5.55], [.3, 0, -.25 + i * .1]);
    box(sc, .5, .7, .3, std('#a16207'), [-6.6, .35, -5.5], [0, 0, 0], .03);
    sign(sc, 'BAKERY', [-5.3, 2.95, -4.55], '#b45309');

    /* ---- CAFÉ ---- */
    const tb = group(sc, [-3.7, 0, 1.2]); add(tb, new THREE.CylinderGeometry(.45, .45, .04, 32), std('#ffffff', { map: woodTex('#e7c79a', [1, 1]) }), [0, .74, 0]); add(tb, new THREE.CylinderGeometry(.04, .2, .72, 12), std('#334155', { metalness: .6 }), [0, .36, 0]);
    const cafeChair = (x, z, ry) => { const c = group(sc, [x, 0, z], [0, ry, 0]); box(c, .42, .05, .42, std(RED), [0, .45, 0], [0, 0, 0], .03); box(c, .42, .42, .05, std(RED), [0, .7, -.2], [0, 0, 0], .03); for (const s of [-1, 1]) for (const q of [-1, 1]) add(c, new THREE.CylinderGeometry(.015, .015, .45, 6), std('#334155'), [s * .17, .22, q * .17]); };
    cafeChair(-3.15, 1.5, -2.1); cafeChair(-4.25, .9, 1.05);
    const nap = group(sc, [-3.8, .76, 1.05]); box(nap, .12, .08, .06, std('#9ca3af', { metalness: .7 }), [0, .04, 0], [0, 0, 0], .01);
    add(sc, new THREE.CylinderGeometry(.22, .18, .02, 28), phy('#ffffff', { clearcoat: 1 }), [-3.45, .77, 1.35]); add(sc, new THREE.CylinderGeometry(.16, .16, .02, 28), std('#f59e0b'), [-3.45, .785, 1.35]);
    // café counter by the left wall with a samovar
    const cc = group(sc, [-7.35, 0, -.6]); box(cc, .7, .95, 2.0, std(RED, { roughness: .4 }), [0, .475, 0], [0, 0, 0], .03); box(cc, .78, .05, 2.08, std('#f5f5f4', { roughness: .3 }), [0, .97, 0], [0, 0, 0], .01);
    const brass = phy('#d4a017', { metalness: 1, roughness: .22 });
    const sam = group(sc, [-7.25, .995, -1.2]); add(sam, new THREE.LatheGeometry(L2([[0, 0], [.13, 0], [.14, .03], [.1, .06], [.1, .1], [.2, .16], [.22, .3], [.2, .44], [.12, .5], [.08, .54], [0, .55]]), 32), brass, [0, 0, 0]);
    for (const s of [-1, 1]) add(sam, new THREE.TorusGeometry(.06, .012, 8, 16), brass, [s * .23, .38, 0], [0, Math.PI / 2, 0]);
    const tap = group(sam, [.2, .18, 0]); add(tap, new THREE.CylinderGeometry(.015, .02, .12, 10), brass, [.05, 0, 0], [0, 0, Math.PI / 2 + .3]); add(tap, new THREE.SphereGeometry(.02, 10, 8), brass, [.03, .05, 0]);
    add(sam, new THREE.SphereGeometry(.09, 18, 12), phy('#ffffff', { clearcoat: 1, map: tex(64, 64, x => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#1d4ed8'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(10 + i * 10, 32 + Math.sin(i) * 10, 4, 0, 7); x.fill(); } }) }), [0, .64, 0], [0, 0, 0], [1, .8, 1]);
    const menu = textTex(['CAFÉ', 'tea · coffee · pie'], { w: 512, h: 300, bg: '#14532d', ink: '#ffffff', font: 'bold 64px sans-serif', frame: '#a16207' });
    add(sc, new THREE.PlaneGeometry(1.2, .7), std('#ffffff', { map: menu }), [-7.96, 2.0, -.6], [0, Math.PI / 2, 0], null, false);
    sign(sc, 'CAFÉ', [-4.5, 2.95, 1.6], RED, 1.4);
    plant(sc, [-7.4, 0, 2.4], 1.4); plant(sc, [7.4, 0, -6.0], 1.4);

    mergeStatic(sc);

    /* ---------- dynamic things (not merged) ---------- */
    const tea = group(sc, [-6.97, .995, -1.2]); add(tea, new THREE.LatheGeometry(L2([[0, 0], [.035, 0], [.04, .11], [.039, .11]]), 24), phy('#e0f2fe', { transparent: true, opacity: .35, roughness: .02, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
    const holder = add(tea, new THREE.CylinderGeometry(.043, .038, .06, 20, 1, true), phy('#c0c4cc', { metalness: 1, roughness: .25, side: THREE.DoubleSide }), [0, .03, 0]);
    add(tea, new THREE.TorusGeometry(.03, .007, 8, 14, Math.PI), phy('#c0c4cc', { metalness: 1 }), [.05, .05, 0], [0, 0, -Math.PI / 2]);
    const teaLiq = add(tea, new THREE.CylinderGeometry(.034, .032, .09, 20), phy('#9a3412', { roughness: .05, transparent: true, opacity: .9 }), [0, .045, 0], [0, 0, 0], null, false);
    const stream = add(sc, new THREE.CylinderGeometry(.006, .006, 1, 8), phy('#b45309', { transparent: true, opacity: .85 }), [-6.95, 1.15, -.5], [0, 0, 0], null, false); stream.visible = false;
    const pepper = group(sc, [-4.0, .76, .95]); add(pepper, new THREE.LatheGeometry(L2([[0, 0], [.035, 0], [.035, .02], [.028, .1], [.034, .16], [.03, .2], [.012, .23], [0, .24]]), 20), std('#5b3a1e', { roughness: .4 }), [0, 0, 0]);
    add(pepper, new THREE.SphereGeometry(.014, 10, 8), phy('#d1d5db', { metalness: 1 }), [0, .24, 0]);
    const napkins = []; for (let i = 0; i < 6; i++) { const n = add(sc, new THREE.PlaneGeometry(.11, .11), std('#ffffff', { side: THREE.DoubleSide, roughness: .9 }), [0, 0, 0], [0, 0, 0], null, false); napkins.push(n); }
    const coconuts = [coconut(), coconut()]; coconuts.forEach(c => sc.add(c)); const COCO_HOME = [V(4.55, .95, -3.85), V(4.73, .95, -3.72)];
    const oranges = []; { let k = 0; for (let lvl = 0; lvl < 4; lvl++) for (let i = 0; i <= 3 - lvl; i++) for (let j = 0; j <= 3 - lvl; j++) { const o = orange(); const home = V(3.95 + (i - (3 - lvl) / 2) * .1, .88 + lvl * .085, -3.65 + (j - (3 - lvl) / 2) * .1); o.position.copy(home); sc.add(o); oranges.push({ m: o, home, v: V(0, 0, 0), live: false }); k++; } }
    const nums = [numSprite('1', '#2563eb'), numSprite('2', '#dc2626')]; nums.forEach(n => { n.visible = false; sc.add(n); });
    const fallBags = []; for (let i = 0; i < 14; i++) { const b = flourBag(); b.visible = false; sc.add(b); fallBags.push(b); }
    const dust = puffs(sc, LOW ? 22 : 36, '#fffaf0', .25); let dustT = -1;
    const pep = puffs(sc, 16, '#57534e', .06); let pepT = -1;
    const steamTea = puffs(sc, 14, '#ffffff', .08), steamPie = puffs(sc, 12, '#ffffff', .1);
    const jam = MAKE.jam(); jam.scale.setScalar(1.2); sc.add(jam);
    const pie = cherryPie(); sc.add(pie); const peel = group(sc, [0, 0, 0]); box(peel, .5, .015, .45, std('#c08552', { roughness: .8 }), [0, 0, 0], [0, 0, 0], .01); add(peel, new THREE.CylinderGeometry(.018, .018, .9, 8), std('#a16207'), [0, 0, .65], [Math.PI / 2, 0, 0]);
    const ladder = stepLadder(); sc.add(ladder);
    const cartA = trolley(), cartB = trolley(); sc.add(cartA, cartB);
    for (let i = 0; i < 4; i++) { const it = MAKE[['milk', 'coke', 'beans', 'biscuits'][i]](); it.position.set(-.12 + (i % 2) * .22, .5, -.15 + ((i / 2) | 0) * .3); cartB.add(it); }

    /* ---------- people ---------- */
    const max = kid(sc, 'max', [0, 0, 0], 0), sw = kid(sc, 'saleswoman', [0, 0, 0], 0), baker = kid(sc, 'baker', [0, 0, 0], 0), mum = kid(sc, 'mum', [0, 0, 0], 0);
    const apron = group(sw.bones.chest, [0, -.02, .13]); box(apron, .3, .36, .02, std(GREEN, { roughness: .7 }), [0, 0, 0], [0, 0, 0], .01);
    add(apron, new THREE.PlaneGeometry(.1, .05), std('#ffffff', { map: textTex(['ANNA'], { w: 128, h: 64, bg: '#ffffff', ink: RED, font: 'bold 40px sans-serif', frame: null }) }), [-.07, .1, .012], [0, 0, 0], null, false);
    const hat = group(baker.head, [0, .27, -.02]); add(hat, new THREE.CylinderGeometry(.2, .2, .14, 24), std('#ffffff', { roughness: .8 }), [0, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(hat, new THREE.SphereGeometry(.11, 14, 10), std('#ffffff', { roughness: .8 }), [Math.cos(a) * .12, .14, Math.sin(a) * .12]); } add(hat, new THREE.SphereGeometry(.13, 14, 10), std('#ffffff', { roughness: .8 }), [0, .18, 0]);
    const leo = kid(sc, 'leo', [0, 0, 3.2], Math.PI / 2, { armL: [-.9, 0, .1], elbowL: [-.5, 0, 0], armR: [-.9, 0, -.1], elbowR: [-.5, 0, 0] });
    const zoe = kid(sc, 'zoe', [-1.6, 0, -5.55], Math.PI);
    const dog = createDog(); sc.add(dog.root);
    const ALL = [max, sw, baker, mum, leo, zoe];
    const sit = 'sitHands';

    /* ---------- per-department setup ---------- */
    let mode = 'cover', beltOn = 0, leoDir = 1, walkT = 0, wobble = 0, ouch = 0, pourT = -1, scanFlash = 0;
    const place = (k, x, z, ry, y = 0, pose = 'rest') => { k.root.visible = true; k.root.position.set(x, y, z); k.root.rotation.set(0, ry, 0); k.setPose(pose); k.expr('happy'); k.state.lockNeck = false; };
    function resetProps() { const g = G(); const kill = o => g && g.killTweensOf(o);
      fallBags.forEach(b => { kill(b.position); b.visible = false; }); carton.rotation.set(0, 0, 0); kill(carton.rotation); dustT = -1;
      coconuts.forEach((c, i) => { kill(c.position); c.position.copy(COCO_HOME[i]); c.rotation.set(0, 0, 0); }); oranges.forEach(o => { kill(o.m.position); o.m.position.copy(o.home); o.live = false; o.v.set(0, 0, 0); }); nums.forEach(n => n.visible = false);
      kill(jam.position); jam.position.set(3.3, .87, 1.0); jam.visible = true; beltOn = 0; receipt.scale.y = .01; showPos(['WELCOME!'], '0.00'); termScr.material.emissive.set('#334155'); scanFlash = 0;
      kill(pepper.position); kill(pepper.rotation); pepper.position.set(-4.0, .76, .95); pepper.rotation.set(0, 0, 0); pepT = -1;
      napkins.forEach((n, i) => { kill(n.position); kill(n.rotation); n.position.set(-3.8 + (i - 2.5) * .012, .86, 1.05); n.rotation.set(0, Math.PI / 2, 0); });
      kill(pie.position); kill(door.rotation); door.rotation.x = 0; door.userData.out = false; pie.position.set(-5.4, 1.04, -5.95); pie.rotation.set(0, 0, 0); pie.scale.setScalar(.9); peel.visible = false;
      teaLiq.scale.y = .05; teaLiq.position.y = .006; stream.visible = false; pourT = -1; ouch = 0; wobble = 0; }
    function setup(m) { resetProps(); [max, sw, baker, mum].forEach(k => k.root.visible = false); dog.root.visible = false; ladder.visible = false; cartA.visible = false;
      place(sw, 4.75, .2, .35); place(baker, -4.45, -5.25, -.45); place(mum, -2.3, -5.55, Math.PI);
      if (m === 'flour') { ladder.visible = true; ladder.position.set(1.95, 0, -2.6); ladder.rotation.y = -.3; place(sw, 1.95, -2.6, -.35, .54); place(max, -.05, -2.1, 2.3);
        cartA.visible = true; cartA.position.set(-.5, 0, -1.65); cartA.rotation.y = 2.3 - Math.PI; max.lookAt(sw.head); sw.lookAt(max.head); }
      if (m === 'till') { place(max, 3.05, 1.8, 2.4); cartA.visible = true; cartA.position.set(2.55, 0, 2.45); cartA.rotation.y = 2.4 - Math.PI; max.lookAt(sw.head); sw.lookAt(max.head); }
      if (m === 'fruit') { place(sw, 5.35, -4.75, -.15); place(max, 3.75, -2.5, 2.55); cartA.visible = true; cartA.position.set(3.2, 0, -2.0); cartA.rotation.y = 2.55 - Math.PI; max.lookAt(sw.head); sw.lookAt(max.head); }
      if (m === 'cafe') { place(max, -3.15, 1.52, -2.1, .05, sit); place(mum, -4.25, .9, 1.05, -.06, sit); max.lookAt(mum.head); mum.lookAt(max.head); }
      if (m === 'tea') { place(baker, -7.75, -.2, Math.PI / 2); place(max, -6.4, -.8, -1.75); max.lookAt(baker.head); baker.lookAt(max.head); }
      if (m === 'bakery') { place(baker, -4.45, -5.25, -.45); place(max, -3.7, -3.85, -1.9); max.lookAt(baker.head); baker.lookAt(max.head); dog.root.visible = true; dog.reset([-2.2, 0, -2.2], -2.3); }
      if (m === 'cover') { place(max, 2.6, 2.4, -.5); cartA.visible = true; cartA.position.set(2.3, 0, 2.0); cartA.rotation.y = -.5 + Math.PI; }
      if (m === 'final') { place(max, 2.6, 2.4, -.5); } }
    const speakers = { flour: [max, sw], till: [max, sw], fruit: [max, sw], cafe: [max, mum], tea: [max, baker], bakery: [baker, max], cover: [max, sw] };

    return { scene: sc, exposure: .78, bloom: { strength: .35, radius: .5, threshold: 1.4 }, grade: { vig: .32, tint: '#fff8f0', sat: 1.2 },
      cams: { cover: { pos: V(2.8, 3.1, 8.8), tgt: V(-.6, 1.3, -3.0), fov: 50, shift: .1 },
        flour: { pos: V(1.2, 1.65, 2.3), tgt: V(.9, 1.3, -2.9), fov: 44, shift: .17 },
        till: { pos: V(3.9, 1.6, 5.0), tgt: V(4.0, 1.05, .8), fov: 46, shift: .17 },
        fruit: { pos: V(3.4, 1.6, -.3), tgt: V(4.55, 1.0, -3.9), fov: 44, shift: .17 },
        cafe: { pos: V(-1.9, 1.7, 5.6), tgt: V(-3.85, 1.05, 1.1), fov: 42, shift: .17 },
        tea: { pos: V(-4.4, 1.65, 3.2), tgt: V(-7.6, 1.25, -.5), fov: 42, shift: .17 },
        bakery: { pos: V(-3.3, 1.75, .3), tgt: V(-4.95, 1.25, -4.9), fov: 44, shift: .17 } },
      mode(m) { mode = speakers[m] ? m : 'cover'; setup(mode); },
      update(dt, t) { ALL.forEach(k => k.root.visible && k.update(dt, t)); if (dog.root.visible) dog.update(dt);
        // shopper with a trolley walking along the front aisle
        walkT += dt; leo.root.position.x += leoDir * dt * .6; if (leo.root.position.x > 1.6) leoDir = -1; if (leo.root.position.x < -1.6) leoDir = 1; leo.root.rotation.y = leoDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        const sw2 = Math.sin(walkT * 7); leo.bones.thighL.rotation.x = sw2 * .45; leo.bones.thighR.rotation.x = -sw2 * .45; leo.bones.kneeL.rotation.x = Math.max(0, -sw2) * .5; leo.bones.kneeR.rotation.x = Math.max(0, sw2) * .5; leo.rig.position.y = Math.abs(sw2) * .02;
        cartB.position.set(leo.root.position.x + leoDir * .62, 0, 3.2); cartB.rotation.y = leoDir > 0 ? -Math.PI / 2 : Math.PI / 2;
        if (beltOn) { beltT.offset.x -= dt * .8; }
        scan.material.emissiveIntensity = .25 + scanFlash * 4; scanL.intensity = scanFlash * 3; if (scanFlash > 0) scanFlash = Math.max(0, scanFlash - dt * 2);
        ovenL.intensity = 2 + .4 * Math.sin(t * 5) * Math.sin(t * 2.3) + (door.rotation.x > .2 ? 3 : 0);
        if (dustT >= 0) { dustT += dt; dust.forEach(q => { q.s.position.set(1.45 + q.v.x * dustT * .8, 1.6 + q.v.y * dustT * .7 - dustT * .2, -2.85 + q.v.z * dustT * .5); q.s.material.opacity = Math.max(0, .8 - dustT * .35); q.s.scale.setScalar(.25 + dustT * .35); }); if (dustT > 2.6) { dustT = -1; dust.forEach(q => q.s.material.opacity = 0); } }
        if (pepT >= 0) { pepT += dt; const n = max.head.localToWorld(V(0, -.05, .3)); pep.forEach((q, i) => { q.s.position.set(n.x + q.v.x * pepT * .25, n.y + q.v.y * pepT * .1, n.z + q.v.z * pepT * .25); q.s.material.opacity = Math.max(0, .7 - pepT * .5); }); if (pepT > 1.6) { pepT = -1; pep.forEach(q => q.s.material.opacity = 0); } }
        oranges.forEach(o => { if (!o.live) return; o.v.y -= 9.8 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += o.v.z * dt * 8; o.m.rotation.z -= o.v.x * dt * 8;
          const onT = o.m.position.x > 3.75 && o.m.position.x < 6.05 && o.m.position.z > -4.2 && o.m.position.z < -3.4, fl = (onT ? .875 : .055);
          if (o.m.position.y < fl && o.v.y < 0) { o.m.position.y = fl; o.v.y *= -.35; o.v.x *= .82; o.v.z *= .82; if (Math.abs(o.v.y) < .2 && o.v.length() < .05) o.live = false; } });
        const tp = tea.position; steamTea.forEach(q => { const f = (t * .45 + q.o) % 1; q.s.position.set(tp.x + Math.sin(t + q.o * 9) * .03 * (1 + ouch * 3), tp.y + .12 + f * .5, tp.z + Math.cos(t * .7 + q.o * 5) * .03); q.s.material.opacity = mode === 'tea' ? Math.sin(f * Math.PI) * (.45 + ouch * .35) * Math.min(1, teaLiq.scale.y * 1.5) : 0; q.s.scale.setScalar(.06 + f * .14 * (1 + ouch)); });
        steamPie.forEach(q => { const f = (t * .35 + q.o) % 1; q.s.position.set(pie.position.x + Math.sin(t + q.o * 9) * .08, pie.position.y + .12 + f * .5, pie.position.z + Math.cos(t * .7 + q.o * 5) * .06); q.s.material.opacity = mode === 'bakery' && door.userData.out ? Math.sin(f * Math.PI) * .5 : 0; q.s.scale.setScalar(.08 + f * .2); });
        if (pourT >= 0) { pourT += dt; const k = Math.min(1, pourT / 1.6); teaLiq.scale.y = .05 + k * .95; teaLiq.position.y = .045 * (.05 + k * .95); if (pourT > 1.7) { stream.visible = false; pourT = -1; } }
        if (wobble > 0) { wobble -= dt; sw.bones.head.rotation.z = Math.sin(wobble * 26) * .25 * Math.min(1, wobble); } },
      talk(w, s) { const [a, b] = speakers[mode] || [max, sw]; (w === 'A' ? a : b).say(s); },
      react() { const g = G(); if (!g) return;
        if (mode === 'flour') { sw.lookAt(carton); sw.setPose({ armL: [-2.6, 0, .3], armR: [-2.6, 0, -.3], elbowL: [-.3, 0, 0], elbowR: [-.3, 0, 0] }, .35);
          g.timeline({ delay: .4 }).to(carton.rotation, { x: .9, duration: .35, ease: 'power2.in' }).call(() => {
            fallBags.forEach((b, i) => { b.visible = true; b.position.set(1.25 + rnd(-.15, .15), 2.2, -3.2); b.rotation.set(rnd(-1, 1), rnd(0, 3), rnd(-1, 1));
              const to = V(.55 + (i % 5) * .2 + rnd(-.05, .05), .02 + ((i / 5) | 0) * .1, -2.55 + ((i % 3) - 1) * .15);
              setTimeout(() => arc(b, to, .25, .45 + rnd(0, .2), () => b.rotation.set(rnd(-.3, .3), rnd(0, 3), Math.PI / 2 * ((i % 2))), .25), i * 70); });
            setTimeout(() => { dustT = 0; sw.expr('surprised'); wobble = 1.6; sw.setPose('rest', .3); }, 500);
            setTimeout(() => { sw.expr('big'); sw.act('laugh'); max.act('cheer', { jumps: 1 }); }, 1900); }); }
        if (mode === 'till') { beltOn = 1; g.to(jam.position, { x: 4.35, duration: 1.1, ease: 'none', onComplete: () => { beltOn = 0; } });
          setTimeout(() => { sw.setPose({ armR: [-1.0, 0, -.5], elbowR: [-.6, 0, 0] }, .25); g.to(jam.position, { x: 4.65, y: .95, duration: .35 }); }, 1150);
          setTimeout(() => { scanFlash = 1; showPos(['JAM ......... 1.10'], '1.10'); }, 1550);
          setTimeout(() => { g.to(jam.position, { x: 4.95, y: .87, z: .75, duration: .35 }); sw.setPose('rest', .3); sw.act('point'); }, 1900);
          setTimeout(() => { max.setPose({ armR: [-1.3, 0, -.4], elbowR: [-.4, 0, 0] }, .3); }, 2500);
          setTimeout(() => { termScr.material.emissive.set('#22c55e'); showPos(['JAM ......... 1.10', 'PAID ✓'], '1.10'); g.to(receipt.scale, { y: 1, duration: 1.0, ease: 'none' }); max.setPose('rest', .3); }, 2900);
          setTimeout(() => { sw.act('nod'); max.act('cheer', { jumps: 0 }); }, 3800); }
        if (mode === 'fruit') { sw.lookAt(coconuts[0]); max.lookAt(coconuts[0]); sw.act('point');
          [0, 1].forEach(i => setTimeout(() => { const c = coconuts[i]; g.to(c.position, { y: c.position.y + .3, duration: .2, yoyo: true, repeat: 1, ease: 'power2.out' }); nums[i].visible = true; nums[i].position.copy(c.position).add(V(0, .45, 0)); g.fromTo(nums[i].scale, { x: .01, y: .01 }, { x: .28, y: .28, duration: .35, ease: 'back.out(3)' }); }, 500 + i * 700));
          setTimeout(() => { const c = coconuts[1]; g.timeline().to(c.position, { x: 4.25, duration: .45, ease: 'power1.in' }).to(c.rotation, { z: 4, duration: .45 }, '<')
              .call(() => { oranges.forEach(o => { o.live = true; o.v.set(rnd(-1.6, .6), rnd(.8, 2.4), rnd(.3, 2.2)); }); sw.expr('surprised'); max.act('jump'); })
              .to(c.position, { x: 3.7, y: .1, z: -2.9, duration: .5, ease: 'power2.in' }).to(c.position, { x: 3.3, z: -2.4, duration: .7, ease: 'power1.out' }); nums.forEach(n => n.visible = false); }, 2200);
          setTimeout(() => { sw.act('think'); max.act('laugh'); }, 3400); setTimeout(() => sw.expr('happy'), 4600); }
        if (mode === 'cafe') { mum.act('nod'); max.lookAt(pepper);
          g.timeline({ delay: .5 }).to(pepper.position, { x: -3.42, z: 1.2, duration: .9, ease: 'power2.inOut' }).to(pepper.rotation, { y: Math.PI * 4, duration: .9, ease: 'power2.inOut' }, 0)
            .to(pepper.rotation, { z: .9, duration: .15, yoyo: true, repeat: 1 }).call(() => { pepT = 0; })
            .call(() => { max.expr('surprised'); }, null, '+=.25').to(max.bones.head.rotation, { x: -.35, duration: .35, ease: 'power2.out' }).to(max.bones.head.rotation, { x: .35, duration: .1, ease: 'power4.in' })
            .call(() => { max.expr('big'); napkins.forEach((n, i) => arc(n, V(-4.3 + rnd(-.5, .5), .01, .7 + rnd(-.4, .5)), .6 + rnd(0, .4), .9 + rnd(0, .4), () => n.rotation.set(-Math.PI / 2, 0, rnd(0, 3)), .3)); mum.act('laugh'); })
            .to(max.bones.head.rotation, { x: 0, duration: .4 }).call(() => { max.expr('happy'); max.act('laugh'); }, null, '+=.5'); }
        if (mode === 'tea') { baker.setPose({ armR: [-1.1, 0, -.1], elbowR: [-.6, 0, 0] }, .3); stream.visible = true; stream.scale.y = .12; stream.position.set(-6.98, 1.15, -1.2); pourT = 0;
          setTimeout(() => { baker.setPose('rest', .3); baker.act('point'); }, 1700);
          setTimeout(() => { max.setPose({ armR: [-1.15, .3, -.1], elbowR: [-.3, 0, 0] }, .4); }, 2000);
          setTimeout(() => { ouch = 1; max.expr('surprised'); max.act('jump'); max.setPose({ armR: [-2.4, 0, -.4], elbowR: [-.6, 0, 0] }, .15); }, 2600);
          setTimeout(() => { baker.act('refuse'); g.to(max.bones.elbowR.rotation, { z: -.6, duration: .08, yoyo: true, repeat: 7 }); }, 2900);
          setTimeout(() => { max.setPose('rest', .4); max.say(1); ouch = 2; }, 4000); setTimeout(() => { ouch = 0; max.expr('happy'); max.act('laugh'); }, 5200); }
        if (mode === 'bakery') { baker.lookAt(V(-5.4, 1, -6)); g.to(door.rotation, { x: 1.4, duration: .5, ease: 'back.out(1.5)', delay: .2 });
          setTimeout(() => { peel.visible = true; peel.position.set(-5.4, 1.0, -5.7); peel.rotation.set(0, 0, 0); door.userData.out = true;
            g.timeline().to(pie.position, { z: -5.3, duration: .5 }).to(peel.position, { z: -5.05, duration: .5 }, '<').to(pie.position, { x: -5.4, y: .92, z: -4.55, duration: .7, ease: 'power2.inOut' }).to(peel.position, { x: -5.4, y: .87, z: -4.3, duration: .7, ease: 'power2.inOut' }, '<')
              .to(pie.scale, { x: 1.05, y: 1.05, z: 1.05, duration: .3, yoyo: true, repeat: 1 }).call(() => { peel.visible = false; baker.lookAt(max.head); baker.act('nod'); max.expr('big'); max.act('cheer', { jumps: 1 }); }); }, 700);
          setTimeout(() => { dog.wag(true); dog.runPath([[-3.0, -3.0], [-4.75, -3.6]], 2.4, () => { dog.face(-5.3, -4.55); dog.beg(true); dog.bark(2); }); }, 2200);
          setTimeout(() => { g.to(door.rotation, { x: 0, duration: .4 }); baker.act('laugh'); }, 3500); setTimeout(() => { dog.beg(false); dog.bark(1); }, 4800); } },
      wrong() { max.act('think'); }
    };
  }
};
