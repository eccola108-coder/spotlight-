/* Reflexive pronouns (myself, yourself …) — "The Magic Mirror Theatre": a stage with a real 3D mirror (three.js Reflector).
   Every sentence is a little scene in front of the mirror. */
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { H } from './scenes.js';
import { createCharacter, createRobot } from './rig.js';
import { CAST } from './cast.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, GLOW, textTex, std, phy, emis, add, box, group } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);
const SITY = (s = 1, seat = .45) => seat - .39 * s;

/* ---------- speech bubbles + sparkles ---------- */
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
const BUB = new Map();
function bubbleSprite(text, bg = '#ffffff', ink = '#1e293b') {
  const key = text + bg; if (BUB.has(key)) return BUB.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '800 58px "Baloo 2", Nunito, system-ui, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = 112; c.width = w; c.height = h + 36; x.font = F;
  x.fillStyle = 'rgba(15,23,42,.25)'; rr(x, 8, 10, w - 12, h - 8, 46); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 46); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0016; s.userData.sy = c.height * .0016; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head ? who.head.getWorldPosition(V(0, 0, 0)) : who.pos; s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .36), h.z + (o.dz ?? 0));
    if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { kill(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 80) {
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; sc.add(s); return s; });
  let K = 0;
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return;
    for (let i = 0; i < cnt; i++) { const s = P[K++ % n]; s.visible = true; s.material.color.set(Array.isArray(color) ? color[i % color.length] : color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .08);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .3, d = o.dur || .9;
      if (o.ring) { const a = i / cnt * Math.PI * 2; g.to(s.position, { x: at.x + Math.cos(a) * sp, y: at.y + Math.sin(a) * sp, z: at.z, duration: d, ease: 'power2.out' }); }
      else g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(o.fall ? -.6 : .05, o.up ?? .5), z: at.z + rnd(-sp, sp) * .6, duration: d, ease: o.fall ? 'power1.in' : 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => P.forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn;
}
const keepAll = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };
const noteSprite = (txt, col, s) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '100px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(txt, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.scale.setScalar(s); m.visible = false; return m; };

/* ======================================================================================= */
export const MR_SCENES = {
  theatre(world) {
    setSeed(1212); const sc = new THREE.Scene(); sc.background = new THREE.Color('#1a0b2e'); sc.environment = world.roomEnv; sc.environmentIntensity = .4;
    /* ---- the stage ---- */
    const wood = std('#ffffff', { map: woodTex('#9a5b2e', [6, 3]), roughness: .45 });
    box(sc, 9, .5, 5.5, wood, [0, -.25, -.4], [0, 0, 0], .03); add(sc, new THREE.PlaneGeometry(30, 20), std('#140820'), [0, -.5, 4], [-Math.PI / 2, 0, 0]);
    box(sc, 9.2, .12, .2, phy('#facc15', { metalness: .8, roughness: .3 }), [0, -.06, 2.36], [0, 0, 0], .03);
    const velvet = phy('#b91c1c', { roughness: .7, sheen: 1, sheenColor: new THREE.Color('#fca5a5') });
    const curtainGeo = (w, h) => { const g = new THREE.PlaneGeometry(w, h, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * 12) * .1); g.computeVertexNormals(); return g; };
    add(sc, curtainGeo(10, 6), velvet, [0, 2.8, -3.4]); for (const s of [-1, 1]) add(sc, curtainGeo(2.4, 6), velvet, [s * 4.0, 2.8, 1.2], [0, -s * .25, 0]);
    add(sc, curtainGeo(10, 1.1), velvet, [0, 5.4, 1.6]); box(sc, 10, .14, .14, phy('#facc15', { metalness: .8, roughness: .3 }), [0, 4.85, 1.65], [0, 0, 0], .03);
    // the magic mirror: a real reflection in a golden frame with little bulbs
    const MX = .5, MZ = -2.6, MW = 2.2, MH = 2.7;
    const ell = new THREE.Shape(); ell.absellipse(0, 0, MW / 2, MH / 2, 0, Math.PI * 2);
    const mirror = new Reflector(new THREE.ShapeGeometry(ell, 64), { textureWidth: LOW ? 512 : 1024, textureHeight: LOW ? 640 : 1280, color: 0xc8d2dc, clipBias: .003 });
    mirror.position.set(MX, MH / 2 + .15, MZ); sc.add(mirror);
    const gold = phy('#eab308', { metalness: .9, roughness: .25 });
    const fr = new THREE.Shape(); fr.absellipse(0, 0, MW / 2 + .22, MH / 2 + .22, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absellipse(0, 0, MW / 2 - .02, MH / 2 - .02, 0, Math.PI * 2); fr.holes.push(hole);
    add(sc, new THREE.ExtrudeGeometry(fr, { depth: .12, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 48 }), gold, [MX, MH / 2 + .15, MZ - .06]);
    const bulbs = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; bulbs.push(add(sc, new THREE.SphereGeometry(.045, 10, 8), emis('#fde68a', 2), [MX + Math.cos(a) * (MW / 2 + .2), MH / 2 + .15 + Math.sin(a) * (MH / 2 + .2), MZ + .1], [0, 0, 0], null, false)); }
    add(sc, new THREE.SphereGeometry(.16, 18, 12), gold, [MX, MH + .55, MZ + .05]);
    // footlights
    for (let i = 0; i < 9; i++) add(sc, new THREE.SphereGeometry(.07, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), emis('#fef3c7', 2), [-3.6 + i * .9, .0, 2.2], [0, 0, 0], null, false);
    mergeStatic(sc);
    sc.add(new THREE.HemisphereLight('#fde7ff', '#2e1065', .75));
    const spot = new THREE.SpotLight('#fff4e0', 40, 14, .55, .5, 1.3); spot.position.set(1.2, 5.2, 4); spot.target.position.set(.6, .8, -.8); spot.castShadow = true; spot.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); spot.shadow.bias = -.0004; sc.add(spot, spot.target);
    const fill = new THREE.DirectionalLight('#e0e7ff', .9); fill.position.set(-2, 3, 6); sc.add(fill);
    const party = new THREE.PointLight('#e879f9', 0, 7, 1.3); party.position.set(.6, 2.6, .6); sc.add(party);

    /* ---- the cast, made on demand ---- */
    const CHR = {}, MAKE = { queen: () => Object.assign(CAST.mum(), { name: 'queen', top: '#7c3aed', hair: '#d6d3d1', shoes: '#facc15', tie: '#facc15' }) };
    const C = k => { if (!CHR[k]) { const c = createCharacter(MAKE[k] ? MAKE[k]() : CAST[k]()); c.root.visible = false; sc.add(c.root); CHR[k] = c; } return CHR[k]; };
    const live = new Set();
    function put(k, x, z, ry, pose) { const c = C(k); live.add(c); c.root.visible = true; c.root.rotation.set(0, ry, 0); c.root.position.set(x, pose === 'sit' ? SITY(c.cfg.scale || 1, .45) : 0, z); c.setPose(pose === 'sit' ? 'sitHands' : 'rest'); return c; }
    /* ---- props ---- */
    const guitar = keepAll(group(sc, [0, 0, 0])); { const w = phy('#d97706', { roughness: .35, clearcoat: 1 }); add(guitar, new THREE.SphereGeometry(.15, 20, 14), w, [0, -.05, 0], [0, 0, 0], [1, 1, .35]); add(guitar, new THREE.SphereGeometry(.12, 20, 14), w, [0, .14, 0], [0, 0, 0], [1, 1, .35]);
      add(guitar, new THREE.CircleGeometry(.045, 16), std('#1c1917'), [0, .07, .054]); box(guitar, .05, .42, .03, std('#451a03'), [0, .42, 0], [0, 0, 0], .01); box(guitar, .08, .1, .03, std('#451a03'), [0, .66, 0], [0, 0, 0], .01); keepAll(guitar); }
    const glass = keepAll(group(sc, [0, 0, 0])); add(glass, new THREE.CylinderGeometry(.045, .04, .13, 18), phy('#fb923c', { roughness: .1, clearcoat: 1 }), [0, .065, 0]); add(glass, new THREE.CylinderGeometry(.004, .004, .16, 6), std('#f472b6'), [.02, .13, 0], [0, 0, -.25]); keepAll(glass);
    const table = keepAll(group(sc, [0, 0, 0])); add(table, new THREE.CylinderGeometry(.28, .28, .04, 24), phy('#ffffff', { clearcoat: 1 }), [0, .7, 0]); add(table, new THREE.CylinderGeometry(.03, .05, .7, 10), std('#facc15', { metalness: .7 }), [0, .35, 0]); keepAll(table);
    const disco = keepAll(group(sc, [MX + .1, 3.6, -.4])); add(disco, new THREE.CylinderGeometry(.005, .005, .6, 4), std('#111'), [0, .3, 0]); add(disco, new THREE.IcosahedronGeometry(.25, 1), phy('#e5e7eb', { metalness: 1, roughness: .1, flatShading: true }), [0, 0, 0]); keepAll(disco);
    const chairs = [0, 1].map(() => { const ch = group(sc, [0, 0, 0]), m = phy('#facc15', { roughness: .35, clearcoat: .8 }); box(ch, .46, .06, .44, m, [0, .44, 0], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ch, .04, .44, .04, std('#a16207'), [sx * .19, .22, sz * .18]); box(ch, .46, .48, .05, m, [0, .7, -.2], [0, 0, 0], .02); return keepAll(ch); });
    const chest = keepAll(group(sc, [0, 0, 0])); box(chest, .7, .4, .45, std('#92400e'), [0, .2, 0], [0, 0, 0], .03); box(chest, .74, .06, .49, phy('#facc15', { metalness: .8 }), [0, .38, 0], [0, 0, 0], .02); for (let i = 0; i < 9; i++) add(chest, new THREE.CylinderGeometry(.06, .06, .02, 16), phy('#facc15', { metalness: .9, roughness: .2 }), [rnd(-.25, .25), .43 + rnd(0, .05), rnd(-.15, .15)], [rnd(-.4, .4), 0, rnd(-.4, .4)]); keepAll(chest);
    const coins = Array.from({ length: 10 }, () => { const c = add(sc, new THREE.CylinderGeometry(.06, .06, .015, 16), phy('#facc15', { metalness: .9, roughness: .2 }), [0, 0, 0], [Math.PI / 2, 0, 0], null, false); c.visible = false; c.userData.keep = true; return c; });
    const scissors = keepAll(group(sc, [0, 0, 0])); for (const s of [-1, 1]) { box(scissors, .02, .16, .01, std('#e5e7eb', { metalness: 1, roughness: .2 }), [0, .06, 0], [0, 0, s * .25], .004); add(scissors, new THREE.TorusGeometry(.025, .008, 6, 14), phy('#ef4444'), [s * .03, -.04, 0]); } keepAll(scissors);
    const tufts = keepAll(group(sc, [0, 0, 0])); for (let i = 0; i < 9; i++) add(tufts, new THREE.ConeGeometry(.045, .22 + rnd(0, .14), 6), std('#ea580c'), [rnd(-.1, .1), .02, rnd(-.08, .1)], [rnd(-.6, .6), 0, rnd(-.7, .7)]); keepAll(tufts);
    const house = group(sc, [0, 0, 0]); const bricks = []; const bm = [phy('#f87171', { roughness: .7 }), phy('#fb923c', { roughness: .7 })];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const b = box(house, .22, .12, .5, bm[(r + i) % 2], [-.36 + i * .24, .06 + r * .125, 0], [0, 0, 0], .015); b.userData.keep = true; bricks.push(b); }
    const roof = add(house, new THREE.ConeGeometry(.66, .4, 4), phy('#16a34a', { roughness: .5 }), [0, .7, 0], [0, Math.PI / 4, 0]); roof.userData.keep = true; box(house, .16, .26, .02, std('#7c2d12'), [0, .13, .26], [0, 0, 0], .01).userData.keep = true;
    const desk = keepAll(group(sc, [0, 0, 0])); box(desk, 1.0, .06, .55, std('#ffffff', { map: woodTex('#c08a5a', [1, 1]) }), [0, .72, 0], [0, 0, 0], .02); for (const sx of [-1, 1]) box(desk, .06, .7, .5, std('#a16207'), [sx * .45, .35, 0], [0, 0, 0], .02);
    const envTex = textTex(['❤'], { w: 256, h: 160, bg: '#ffffff', ink: '#ef4444', font: 'bold 90px sans-serif', frame: '#cbd5e1' });
    for (let i = 0; i < 4; i++) box(desk, .22, .015, .15, std('#ffffff', { map: envTex }), [-.2 + i * .05, .76 + i * .016, 0], [0, i * .2, 0], .003); keepAll(desk);
    const letters = Array.from({ length: 5 }, () => { const l = add(sc, new THREE.PlaneGeometry(.24, .15), std('#ffffff', { map: envTex, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false); l.visible = false; l.userData.keep = true; return l; });
    const mailbox = keepAll(group(sc, [0, 0, 0])); add(mailbox, new THREE.CylinderGeometry(.04, .04, 1.0, 8), std('#334155'), [0, .5, 0]); box(mailbox, .34, .3, .44, phy('#dc2626', { clearcoat: .8 }), [0, 1.12, 0], [0, 0, 0], .1); keepAll(mailbox);
    const bot = createRobot({ color: '#94a3b8' }); bot.root.scale.setScalar(.75); sc.add(bot.root); bot.root.visible = false; const wrench = keepAll(group(sc, [0, 0, 0])); box(wrench, .04, .26, .02, std('#9ca3af', { metalness: 1, roughness: .3 }), [0, .1, 0], [0, 0, 0], .005); add(wrench, new THREE.TorusGeometry(.04, .014, 6, 12, 4.5), std('#9ca3af', { metalness: 1 }), [0, .24, 0]); keepAll(wrench);
    const crown = keepAll(group(sc, [0, 0, 0])); add(crown, new THREE.CylinderGeometry(.13, .12, .08, 20, 1, true), phy('#facc15', { metalness: .9, roughness: .2, side: THREE.DoubleSide }), [0, .04, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(crown, new THREE.ConeGeometry(.03, .09, 6), phy('#facc15', { metalness: .9 }), [Math.cos(a) * .125, .12, Math.sin(a) * .125]); add(crown, new THREE.SphereGeometry(.016, 8, 6), phy(['#ef4444', '#3b82f6', '#22c55e'][i % 3], { clearcoat: 1 }), [Math.cos(a) * .128, .05, Math.sin(a) * .128]); } keepAll(crown);
    const royal = keepAll(group(sc, [0, 0, 0])); box(royal, .34, .22, .01, std('#fef3c7'), [0, 0, 0], [0, 0, 0], .005); add(royal, new THREE.CircleGeometry(.045, 16), phy('#b91c1c', { clearcoat: 1 }), [0, -.03, .008]); keepAll(royal);
    const notes = Array.from({ length: 6 }, (_, i) => { const s = noteSprite(i % 2 ? '♪' : '♫', ['#f472b6', '#38bdf8', '#facc15'][i % 3], .26); sc.add(s); return s; });
    const PROPS = [guitar, glass, table, disco, ...chairs, chest, scissors, tufts, house, desk, mailbox, wrench, crown, royal];
    const say = bubbles(sc), burst = bursts(sc), W = o => o.getWorldPosition(V(0, 0, 0));
    let cur = null, noteT = -1, noteSrc = null, discoOn = false;
    function reset() { clearLater(); say.clear(); burst.clear();
      Object.values(CHR).forEach(c => { if (c.root.parent !== sc) sc.attach(c.root); c.root.visible = false; kill(c.root.position); kill(c.root.rotation); Object.values(c.bones).forEach(b => b && b.rotation && kill(b.rotation)); kill(c.rig.position); c.rig.position.y = 0; c.setPose('rest'); c.expr('happy'); c.lookAt(null); });
      live.clear(); PROPS.forEach(p => { kill(p.position); kill(p.rotation); kill(p.scale); if (p.parent !== sc) sc.attach(p); p.visible = false; p.scale.setScalar(1); p.rotation.set(0, 0, 0); });
      bricks.forEach(b => { kill(b.position); kill(b.scale); b.scale.setScalar(1); }); kill(roof.scale); roof.scale.setScalar(1);
      coins.concat(letters).forEach(c => { kill(c.position); kill(c.rotation); c.visible = false; }); notes.forEach(n => n.visible = false); noteT = -1; discoOn = false; party.intensity = 0;
      bot.root.visible = false; kill(bot.root.rotation); bot.root.rotation.set(0, 0, 0); }
    const at = (p, x, y, z, ry = 0) => { p.visible = true; p.position.set(x, y, z); p.rotation.set(0, ry, 0); return p; };
    const hold = (c, p, side = 'R', pos = [0, -.07, .03], r = [0, 0, 0]) => { p.visible = true; c.attach(p, side, pos, r); };
    const STAGE = {
      cover() { put('max', .1, -.4, .3); put('masha', 1.0, -.6, -.2); later(() => { CHR.max.act('wave'); }, 1200); },
      rule() { put('mia', .6, -1.3, Math.PI); later(() => { CHR.mia.act('wave'); }, 1000); },
      guitar() { const c = put('max', .55, -.5, 0); c.bones.chest.add(guitar); guitar.visible = true; guitar.position.set(.02, -.12, .19); guitar.rotation.set(0, 0, .95); c.setPose({ armR: [-.55, 0, -.45], elbowR: [-1.25, 0, 0], armL: [-1.0, .5, .55], elbowL: [-1.2, 0, 0] }); },
      jack() { const c = put('sam', .6, -1.25, Math.PI - .15); c.lookAt(V(.6, 1.2, MZ)); },
      drink() { put('mia', .3, -.4, .35); put('zoe', 1.15, -.6, -.4); at(table, .72, 0, -.9); },
      party() { put('max', .15, -.4, .2); put('mia', 1.0, -.5, -.2); disco.visible = true; },
      mary() { put('masha', .45, -.5, .2); put('anna', 1.35, -.7, -.6); },
      chairs() { put('leo', .1, -.2, .2); put('kate', 1.25, -.3, -.2); at(chairs[0], .3, 0, -.9, .2).scale.setScalar(.01); at(chairs[1], 1.05, 0, -1.0, -.2).scale.setScalar(.01); },
      money() { put('dad', .05, -.5, .3); put('mum', 1.25, -.6, -.3); at(chest, .65, 0, -.6); },
      hair() { const c = put('tom', .55, -1.25, Math.PI - .1); hold(c, scissors, 'R', [0, -.05, .04], [0, 0, 1.2]); c.setPose({ armR: [-2.5, .2, -.3], elbowR: [-1.4, 0, 0] }); c.lookAt(V(.55, 1.2, MZ)); },
      build() { put('sam', -.1, -.2, .35); put('zoe', 1.4, -.3, -.35); at(house, .65, 0, -.9).scale.setScalar(1.3); bricks.forEach(b => b.scale.setScalar(.01)); roof.scale.setScalar(.01); },
      letters() { put('anna', .35, -.3, .15); at(desk, .55, 0, -1.0); at(mailbox, 1.5, 0, -.7, -.3); },
      repair() { put('leo', .0, -.3, .4); put('mia', 1.35, -.4, -.4); bot.root.visible = true; bot.root.position.set(.7, 0, -.9); bot.root.rotation.set(.35, 0, .25); hold(CHR.leo, wrench, 'R'); },
      queen() { const q = put('queen', 1.25, -.9, -.35); q.head.add(crown); crown.visible = true; crown.position.set(0, .2, 0); put('max', .45, -.25, .45); q.root.visible = false; }
    };
    const GAG = {
      guitar() { const c = CHR.max; sfx('tune'); c.expr('big'); const g = G(); g && g.fromTo(c.bones.armR.rotation, { x: -.4 }, { x: -.75, duration: .14, yoyo: true, repeat: 17, ease: 'sine.inOut' }); noteT = 0; noteSrc = guitar;
        later(() => { noteT = -1; say(c, 'I can play!', 2.2); }, 2600); },
      jack() { const c = CHR.sam; c.act('wave'); later(() => say({ pos: V(.6, 2.0, MZ + .05) }, 'Hello, handsome!', 2.4, { bg: '#e0f2fe', dy: 0 }), 300); later(() => { sfx('pop'); c.act('laugh'); say(c, 'Hello, me!', 2.2, { dz: .3 }); }, 1700); },
      drink() { const c = CHR.mia; hold(c, glass, 'R', [0, -.08, .04]); G() && G().from(glass.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.out(3)' }); sfx('pop');
        later(() => { c.act('eat', { times: 2 }); sfx('gulp'); }, 700); later(() => { say(c, 'Mmm! Yummy!', 2.2); CHR.zoe.act('clap'); }, 2600); },
      party() { discoOn = true; party.intensity = 6; sfx('tune'); CHR.max.act('dance', { beats: 8 }); CHR.mia.act('dance', { beats: 8 }); for (let i = 0; i < 5; i++) later(() => burst(V(.6 + rnd(-1, 1), rnd(1.4, 2.4), -.5), ['#f472b6', '#fde047', '#67e8f9'], 14, { spread: .5 }), i * 500);
        later(() => say(CHR.mia, 'Best party ever!', 2.4), 2400); },
      mary() { const m = CHR.masha, a = CHR.anna; ['I’m so clever!', 'I’m so pretty!', 'Me! Me! Me!'].forEach((t, i) => later(() => { say(m, t, 1.2); m.act(i === 2 ? 'jump' : 'nod'); }, i * 1300)); later(() => { a.expr('yawn'); a.act('stretch'); sfx('yawn'); }, 2100); },
      chairs() { const g = G(); chairs.forEach((ch, i) => later(() => { sfx('boing'); g && g.to(ch.scale, { x: 1, y: 1, z: 1, duration: .6, ease: 'elastic.out(1, .5)' }); }, i * 300));
        later(() => { [['leo', 0], ['kate', 1]].forEach(([k, i]) => { const c = CHR[k], ch = chairs[i]; c.root.position.set(ch.position.x, SITY(c.cfg.scale || 1, .47), ch.position.z + .06); c.root.rotation.y = ch.rotation.y; c.setPose('sitHands', .3); }); sfx('pop'); }, 1300);
        later(() => { say(CHR.kate, 'Thank you!', 2); CHR.leo.expr('big'); }, 2000); },
      money() { const g = G(); sfx('coins'); coins.forEach((c, i) => later(() => { c.visible = true; c.position.set(.65 + rnd(-.2, .2), 2.6, -.6 + rnd(-.1, .1)); g && g.to(c.position, { y: .45, duration: .55, ease: 'power2.in', onComplete: () => { c.visible = false; burst(V(.65, .5, -.5), '#fde047', 4, { size: .05, spread: .15 }); } }); g && g.to(c.rotation, { x: 8, duration: .55 }); }, i * 160));
        later(() => { CHR.dad.act('cheer'); CHR.mum.act('cheer'); say(CHR.dad, 'Money, money!', 2.2); }, 1900); },
      hair() { const c = CHR.tom, g = G(); sfx('snip'); g && g.fromTo(c.bones.elbowR.rotation, { x: -1.2 }, { x: -1.6, duration: .12, yoyo: true, repeat: 9 });
        later(() => { c.head.add(tufts); tufts.visible = true; tufts.position.set(0, .22, 0); g && g.from(tufts.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.out(3)' }); burst(W(c.head).add(V(0, .2, 0)), '#c2562b', 14, { drop: true, size: .04, fall: true, spread: .2 }); }, 1200);
        later(() => { c.setPose('rest', .4); c.expr('surprised'); c.root.rotation.y = .3; say(c, 'Oops!', 2.0); sfx('boing'); }, 2200); },
      build() { const g = G(); bricks.forEach((b, i) => later(() => { sfx('knock'); g && g.fromTo(b.position, { y: b.position.y + 1.2 }, { y: b.position.y, duration: .35, ease: 'bounce.out' }); b.scale.setScalar(1); }, i * 110));
        later(() => { g && g.to(roof.scale, { x: 1, y: 1, z: 1, duration: .5, ease: 'back.out(2.5)' }); burst(W(roof).add(V(0, .3, 0)), ['#fde047', '#86efac'], 20, { spread: .6 }); sfx('pop'); }, 1900);
        later(() => { CHR.sam.act('cheer'); CHR.zoe.act('cheer'); say(CHR.zoe, 'Our house!', 2.2); }, 2300); },
      letters() { const g = G(), c = CHR.anna; letters.forEach((l, i) => later(() => { l.visible = true; l.position.set(.55, .85, -1.0); l.rotation.set(-.3, 0, 0); sfx('whoosh');
          g && g.to(l.position, { x: 1.5, y: 1.15, z: -.62, duration: .7, ease: 'power1.inOut', onComplete: () => { l.visible = false; } }); g && g.to(l.position, { y: 1.8, duration: .35, yoyo: true, repeat: 1, ease: 'sine.out' }); g && g.to(l.rotation, { z: 6.3, duration: .7 }); }, i * 380));
        c.act('point'); later(() => { c.act('clap'); say(c, 'All done!', 2.2); }, 2400); },
      repair() { const g = G(), c = CHR.leo; c.act('swing'); later(() => { sfx('clank'); burst(V(.7, .7, -.8), '#fde047', 16, { size: .05, spread: .25 }); }, 400); later(() => { c.act('swing'); sfx('clank'); burst(V(.7, .7, -.8), '#fde047', 16, { size: .05, spread: .25 }); }, 1100);
        later(() => { g && g.to(bot.root.rotation, { x: 0, z: 0, duration: .5, ease: 'back.out(2)' }); sfx('beep'); later(() => { bot.act('jump'); bot.act('wave'); }, 500); CHR.mia.act('clap'); say(CHR.mia, 'We did it!', 2.2); }, 1800); },
      queen() { const q = CHR.queen, g = G(); sfx('fanfare'); q.root.visible = true; g && g.from(q.root.position, { x: 2.8, duration: 1.0, ease: 'power2.out' }); burst(V(1.25, 2.2, -.9), ['#facc15', '#ffffff'], 24, { ring: true, spread: .6 });
        later(() => { hold(q, royal, 'R', [0, -.1, .06], [0, 0, 0]); q.setPose({ armR: [-1.3, 0, -.2], elbowR: [-.3, 0, 0] }, .4); say(q, 'A letter for you!', 2.4, { bg: '#f3e8ff' }); }, 1100);
        later(() => { const m = CHR.max; m.lookAt(q.head); m.act('nod'); m.expr('big'); say(m, 'Thank you, Your Majesty!', 2.4); }, 2600); }
    };
    const cam = (x, y, z, tx, ty, tz, fov = 42) => ({ pos: V(x, y, z), tgt: V(tx, ty, tz), fov, shift: .24 });
    const STD = cam(1.0, 1.55, 4.6, .75, 1.05, -.7);
    const MIR = cam(1.9, 1.75, 2.6, .35, 1.3, -1.9, 44);
    const cams = { cover: { pos: V(.9, 1.8, 5.6), tgt: V(.8, 1.4, -1.0), fov: 46, shift: .16 }, rule: cam(1.3, 1.6, 3.6, .4, 1.4, -2.0, 46), final: { pos: V(.9, 1.8, 5.8), tgt: V(1.0, 1.4, -1.0), fov: 46, shift: .3 },
      guitar: STD, jack: MIR, drink: STD, party: STD, mary: STD, chairs: STD, money: STD, hair: MIR, build: STD, letters: STD, repair: STD, queen: STD };
    const ORDER = ['guitar', 'jack', 'drink', 'party', 'mary', 'chairs', 'money', 'hair', 'build', 'letters', 'repair', 'queen'];
    return { scene: sc, exposure: .9, bloom: { strength: .3, radius: .5, threshold: 1.4 }, grade: { vig: .45, tint: '#fff7f0', sat: 1.12 }, cams,
      mode(m) { reset(); cur = m; STAGE[m] && STAGE[m](); if (m === 'final') { put('max', -.2, -.3, .3); put('mia', .6, -.5, 0); put('masha', 1.4, -.4, -.3); later(() => Object.values(CHR).forEach(c => c.root.visible && c.act('cheer')), 1200); for (let i = 0; i < 6; i++) later(() => burst(V(rnd(-1, 2), rnd(2, 3), -1), ['#f472b6', '#fde047', '#67e8f9'], 18, { ring: true, spread: .5 }), 1500 + i * 400); } },
      update(dt, t) { live.forEach(c => c.update(dt, t)); if (bot.root.visible) bot.update(dt, t); bulbs.forEach((b, i) => b.material.emissiveIntensity = 1.2 + 1.3 * Math.max(0, Math.sin(t * 3 + i * .7)));
        if (disco.visible) disco.rotation.y += dt * 1.5; if (discoOn) party.color.set(['#e879f9', '#22d3ee', '#fde047'][Math.floor(t * 4) % 3]);
        if (noteT >= 0) { noteT += dt; const h = W(noteSrc); notes.forEach((n, i) => { const k = (noteT * .7 + i / notes.length) % 1; n.visible = true; n.position.set(h.x + Math.sin(k * 6 + i) * .35, h.y + .1 + k * 1.2, h.z + .1); n.material.opacity = 1 - k; }); }
        else notes.forEach(n => n.visible = false); },
      react(i) { const k = ORDER[i]; GAG[k] && GAG[k](); },
      wrong() { live.forEach(c => { c.act('think'); }); }
    };
  }
};
