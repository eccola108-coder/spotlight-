/* Reflexive pronouns — 3D scenes.
   studio: a dance studio whose back wall is a real mirror (the room and every kid have a mirrored twin behind the glass);
   house:  a cut-away dollhouse — garden, bedroom, bathroom (with its own mirror), kitchen, living room. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createCharacter } from './rig.js';
import { CAST } from './cast.js';
import { createDog } from './dog.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, tileTex, wallTex, grassTex, GLOW, textTex, std, phy, emis, add, box, group, kid, sunLight, addSky, plant, bookshelf, lamp, windowFrame, backdrop } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);

/* ---------- mirror twins: a second rig inside a z-flipped group copies every bone of the real one ---------- */
function mirrorGroup(sc, z0) { const g = new THREE.Group(); g.scale.z = -1; g.position.z = 2 * z0; sc.add(g); return g; }
function twin(mg, real, key) {
  const c = createCharacter(CAST[key]()); mg.add(c.root); c.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const a = [], b = []; real.root.traverse(o => a.push(o)); c.root.traverse(o => b.push(o));
  const pairs = a.length === b.length ? a.map((o, i) => [o, b[i]]) : []; if (!pairs.length) console.warn('twin mismatch', key);
  return { c, sync() { for (let i = 0; i < pairs.length; i++) { const s = pairs[i][0], d = pairs[i][1]; d.position.copy(s.position); d.quaternion.copy(s.quaternion); d.scale.copy(s.scale); d.visible = s.visible; } } };
}

/* ---------- 3D speech bubbles ---------- */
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
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0017; s.userData.sy = c.height * .0017; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .36), h.z + (o.dz ?? 0));
    if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { G() && G().killTweensOf(s.scale); s.visible = false; }); live.clear(); }; return say; }

/* ---------- particle bursts (sparkles = additive, drops = normal) ---------- */
function bursts(sc, n = 36) {
  const mk = add => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; sc.add(s); return s; });
  const P = { s: mk(true), d: mk(false) }, K = { s: 0, d: 0 };
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return; const kind = o.drop ? 'd' : 's';
    for (let i = 0; i < cnt; i++) { const s = P[kind][K[kind]++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .1);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .35, d = o.dur || .9;
      g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(o.fall ? -.7 : .02, o.up ?? .45), z: at.z + rnd(-sp, sp) * .6, duration: d, ease: o.fall ? 'power1.in' : 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => [...P.s, ...P.d].forEach(s => { G() && G().killTweensOf(s.position); G() && G().killTweensOf(s.material); s.visible = false; }); return fn;
}
const glowSprite = (color, s = .5) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(s); return m; };
const keepAll = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };
const SITY = (s = 1, seat = .45) => seat - .52 * s + .13 * s;

/* ---------- props ---------- */
function makeGuitar() { const g = new THREE.Group(), wood = phy('#e08a3c', { roughness: .35, clearcoat: 1 }), dark = std('#3f2a1d', { roughness: .5 });
  add(g, new THREE.SphereGeometry(.15, 24, 16), wood, [0, 0, 0], [0, 0, 0], [1, 1.05, .3]); add(g, new THREE.SphereGeometry(.12, 24, 16), wood, [0, .17, 0], [0, 0, 0], [1, 1, .3]);
  add(g, new THREE.CircleGeometry(.045, 20), std('#1c1917'), [0, .1, .047], [0, 0, 0], null, false);
  box(g, .045, .42, .03, dark, [0, .45, .01], [0, 0, 0], .008); box(g, .07, .11, .03, dark, [0, .7, .01], [0, 0, 0], .01);
  for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(.0018, .0018, .66, 3), std('#e5e7eb', { metalness: 1, roughness: .2 }), [-.012 + i * .008, .36, .05], [0, 0, 0], null, false);
  return keepAll(g); }
function makeHammer() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.014, .016, .3, 10), std('#b45309'), [0, -.08, 0]); box(g, .14, .045, .045, std('#64748b', { metalness: .8, roughness: .3 }), [0, .07, 0], [0, 0, 0], .008); return keepAll(g); }
function makeKnife() { const g = new THREE.Group(); box(g, .03, .09, .025, std('#1f2937'), [0, -.02, 0], [0, 0, 0], .008); box(g, .035, .16, .006, std('#e5e7eb', { metalness: 1, roughness: .2 }), [0, .1, 0], [0, 0, 0], .003); return keepAll(g); }
function makeRoller(col) { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.012, .012, .32, 8), std('#334155'), [0, .05, 0]);
  add(g, new THREE.CylinderGeometry(.045, .045, .22, 16), std(col, { roughness: .9 }), [0, .24, .04], [0, 0, Math.PI / 2]); return keepAll(g); }
function makeSticks() { return [0, 1].map(() => { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.008, .011, .34, 8), std('#fde68a'), [0, .06, .05], [.9, 0, 0]); return keepAll(g); }); }
function makeTowel(col = '#38bdf8') { const g = new THREE.Group(); const m = std('#ffffff', { map: tex(64, 64, x => { x.fillStyle = col; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(0, 50, 64, 6); x.fillRect(0, 8, 64, 6); }), roughness: 1, side: THREE.DoubleSide });
  box(g, .34, .5, .03, m, [0, -.25, 0], [0, 0, 0], .012); return keepAll(g); }

/* ======================================================================================= */
export const REFLEX_SCENES = {

  /* ---------------- dance studio with a mirror wall ---------------- */
  studio(world) {
    setSeed(501); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0f2fe');
    const Z0 = -3, room = group(sc);
    add(room, new THREE.PlaneGeometry(15.2, 9), std('#ffffff', { map: woodTex('#c98d55', [9, 5]), roughness: .38 }), [0, 0, 1.5], [-Math.PI / 2, 0, 0]);
    const wallM = std('#ffffff', { map: wallTex('#fbe4ee', 'stripes', [5, 1]), roughness: .9 }), RW = std('#fdf2f8', { roughness: .9 });
    add(room, new THREE.BoxGeometry(.15, 3.6, 9), wallM, [-7.6, 1.8, 1.5]);
    // right wall: two tall windows with daylight
    for (const [z, d] of [[-2.25, 1.5], [1.5, 2], [5.25, 1.5]]) add(room, new THREE.BoxGeometry(.15, 3.6, d), RW, [7.6, 1.8, z]);
    for (const z of [-.5, 3.5]) { add(room, new THREE.BoxGeometry(.15, .6, 2), RW, [7.6, .3, z]); add(room, new THREE.BoxGeometry(.15, .6, 2), RW, [7.6, 3.3, z]);
      const wf = windowFrame(room, 0, 0, 1.9, 2.3, 0, '#ffffff'); wf.position.set(7.52, 1.8, z); wf.rotation.y = -Math.PI / 2; }
    const bd = backdrop(room, 'day', [8.6, 1.9, 1.5], 12, 5, 1.5); bd.rotation.y = -Math.PI / 2;
    add(room, new THREE.PlaneGeometry(15.2, 9), std('#fff7f0', { roughness: .95 }), [0, 3.6, 1.5], [Math.PI / 2, 0, 0], null, false);
    for (const x of [-4, 0, 4]) add(room, new THREE.CylinderGeometry(.42, .42, .05, 32), emis('#fffbeb', 1.6), [x, 3.57, .6], [0, 0, 0], null, false);
    // ballet barre along the mirror
    const steel = std('#cbd5e1', { metalness: .85, roughness: .25 });
    add(room, new THREE.CylinderGeometry(.028, .028, 14.6, 12), phy('#d6a35c', { roughness: .3, clearcoat: 1 }), [0, .98, -2.62], [0, 0, Math.PI / 2]);
    for (let x = -6.5; x <= 6.5; x += 3.25) { add(room, new THREE.CylinderGeometry(.015, .015, .4, 8), steel, [x, .98, -2.8], [Math.PI / 2, 0, 0]); }
    // speaker, bench, mats, plants, poster
    box(room, .5, .9, .4, std('#1f2937', { roughness: .4 }), [-6.8, .45, -2.3], [0, .3, 0], .03);
    for (const y of [.25, .62]) add(room, new THREE.CylinderGeometry(.12, .12, .02, 24), std('#64748b', { metalness: .5 }), [-6.75, y + .02, -2.08], [Math.PI / 2, 0, .3], null, false);
    box(room, 1.8, .08, .42, phy('#d6a35c', { roughness: .4, clearcoat: .6 }), [6.3, .44, 2.6], [0, Math.PI / 2, 0], .02);
    for (const z of [1.9, 3.3]) box(room, .06, .42, .38, steel, [6.3, .21, z], [0, 0, 0], .01);
    [['#f472b6', -6.6], ['#38bdf8', -6.2], ['#a3e635', -5.8]].forEach(([c, x]) => add(room, new THREE.CylinderGeometry(.11, .11, .62, 20), std(c, { roughness: .8 }), [x, .11, -1.2], [0, 0, Math.PI / 2]));
    plant(room, [-6.9, 0, 4.6], 1.3); plant(room, [6.9, 0, -2.5], 1.25);
    const poster = add(room, new THREE.PlaneGeometry(2.2, 1.1), std('#ffffff', { map: textTex(['DANCE', 'STUDIO'], { w: 1024, h: 512, bg: '#7c3aed', ink: '#fde68a', font: 'bold 150px sans-serif', frame: '#f472b6' }) }), [-7.5, 2.1, 1.6], [0, Math.PI / 2, 0], null, false);
    // the trophy shelf: 1 shelf → many shelves (self → selves)
    const shelfU = group(room, [5.0, 0, -2.58]), sw = std('#8b5e3c', { roughness: .55 });
    for (const s of [-1, 1]) box(shelfU, .06, 2.2, .32, sw, [s * .62, 1.1, 0], [0, 0, 0], .01);
    const BOOK = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316'], gold = phy('#f5b82e', { metalness: 1, roughness: .25 });
    [.42, .92, 1.42, 1.92].forEach((y, i) => { const g = group(shelfU, [0, y, 0]); g.name = 'shelf' + i; box(g, 1.24, .05, .32, sw, [0, 0, 0], [0, 0, 0], .01);
      if (i % 2 === 0) for (let k = 0; k < 3; k++) { const t = group(g, [-.38 + k * .38, .03, 0]); add(t, new THREE.CylinderGeometry(.05, .06, .05, 16), gold, [0, .025, 0]); add(t, new THREE.CylinderGeometry(.012, .012, .12, 8), gold, [0, .1, 0]);
        add(t, new THREE.LatheGeometry([[0, 0], [.07, .02], [.09, .12], [.085, .13]].map(p => new THREE.Vector2(p[0], p[1])), 20), gold, [0, .15, 0]); }
      else { let x = -.55; while (x < .5) { const bw = .05 + Math.random() * .04, bh = .2 + Math.random() * .1; box(g, bw, bh, .22, std(BOOK[(Math.random() * 6) | 0], { roughness: .6 }), [x + bw / 2, .025 + bh / 2, 0], [0, 0, 0], .006); x += bw + .01; } } });
    const signOne = add(shelfU, new THREE.PlaneGeometry(.9, .3), std('#ffffff', { map: textTex(['a shelf'], { w: 512, h: 170, bg: '#2563eb', ink: '#ffffff', font: 'bold 96px sans-serif', frame: '#ffffff' }) }), [0, 2.42, .02], [0, 0, 0], null, false); signOne.name = 'signOne';
    const signMany = add(shelfU, new THREE.PlaneGeometry(.9, .3), std('#ffffff', { map: textTex(['shelves'], { w: 512, h: 170, bg: '#ea580c', ink: '#ffffff', font: 'bold 96px sans-serif', frame: '#ffffff' }) }), [0, 2.42, .02], [0, 0, 0], null, false); signMany.name = 'signMany';
    signOne.userData.keep = signMany.userData.keep = true;
    mergeStatic(room);
    const rroom = room.clone(); rroom.scale.z = -1; rroom.position.z = 2 * Z0; sc.add(rroom);
    // the mirror itself: wall above, frame bars, faint glass + glints
    box(sc, 15.4, .9, .14, wallM, [0, 3.15, -3.08], [0, 0, 0], .01);
    const frameM = std('#e2e8f0', { metalness: .85, roughness: .2 });
    for (let x = -7.5; x <= 7.51; x += 2.5) box(sc, .05, 2.72, .05, frameM, [x, 1.36, -2.98], [0, 0, 0], .01);
    box(sc, 15.1, .06, .06, frameM, [0, 2.72, -2.98], [0, 0, 0], .01);
    add(sc, new THREE.PlaneGeometry(15, 2.7), new THREE.MeshStandardMaterial({ color: '#dbeafe', transparent: true, opacity: .07, roughness: 0, metalness: .3, depthWrite: false }), [0, 1.35, -3.0], [0, 0, 0], null, false);
    const glintM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .06, depthWrite: false });
    for (const [x, w] of [[-4.2, .55], [-3.5, .16], [1.0, .6], [1.75, .18], [6.0, .4]]) add(sc, new THREE.PlaneGeometry(w, 2.3), glintM, [x, 1.3, -2.99], [0, 0, .42], null, false);
    // light
    sunLight(sc, '#fff3df', 2.3, V(14, 8, 2.5), V(1, 0, -1.5), 9); sc.add(new THREE.HemisphereLight('#ffffff', '#c7a17a', .75));
    if (!LOW) for (const x of [-2, 3]) { const p = new THREE.PointLight('#fff4e0', 1.5, 7, 1.5); p.position.set(x, 3.2, .4); sc.add(p); }

    /* ---- people + their reflections ---- */
    const mg = mirrorGroup(sc, Z0);
    const KEYS = ['mia', 'zoe', 'max', 'chris', 'teacher'], P = {}, T = {};
    KEYS.forEach(k => { P[k] = kid(sc, k, [0, 0, 0], 0); T[k] = twin(mg, P[k], k); });
    const guitar = makeGuitar(), guitar2 = guitar.clone(); P.zoe.bones.chest.add(guitar); T.zoe.c.bones.chest.add(guitar2);
    [guitar, guitar2].forEach(g => { g.position.set(.04, -.1, .17); g.rotation.set(0, 0, -1.05); g.visible = false; });
    const say = bubbles(sc), burst = bursts(sc);
    const orb = glowSprite('#a78bfa', .5); sc.add(orb);
    const named = n => { const a = []; sc.traverse(o => o.name === n && a.push(o)); return a; };
    const shelfSets = [1, 2, 3].map(i => named('shelf' + i)), signs = { one: named('signOne'), many: named('signMany') };
    let shelves = 1;
    function setShelves(n, anim) { shelves = n; shelfSets.forEach((arr, i) => arr.forEach(o => { const on = i + 1 < n; if (on && !o.visible && anim && G()) { o.visible = true; G().fromTo(o.scale, { x: .01, y: .01, z: .01 }, { x: 1, y: 1, z: 1, duration: .5, ease: 'back.out(2)' }); } else { o.visible = on; o.scale.setScalar(1); } }));
      signs.one.forEach(o => o.visible = n === 1); signs.many.forEach(o => o.visible = n > 1); }
    const LAY = {
      cover:  [['mia', 1.1, -1.3, .25], ['zoe', 2.15, -.8, .05], ['max', 3.15, -1.4, -.2], ['chris', 4.15, -.9, -.35]],
      intro:  [['mia', 1.75, -1.9, Math.PI]],
      table:  [['mia', 2.6, -1.7, Math.PI - .35]],
      guitar: [['zoe', 2.65, -1.4, -.2]],
      chris:  [['chris', 3.65, -1.45, -1.62], ['mia', 2.0, -1.0, 1.75], ['max', 2.4, -2.15, 1.05]],
      bonus:  [['teacher', 4.25, -1.35, -1.5], ['zoe', 2.0, -2.1, 1.25], ['mia', 2.6, -1.35, 1.57], ['max', 3.2, -.6, 2.19]],
      sort:   [['mia', 1.3, -1.3, .2], ['zoe', 2.3, -.8, 0], ['max', 3.3, -1.4, -.2], ['chris', 4.3, -.9, -.35]],
      final:  [['mia', 1.6, -1.2, .2], ['zoe', 2.5, -.7, 0], ['max', 3.4, -1.3, -.2], ['chris', 4.3, -.8, -.35], ['teacher', 5.2, -1.6, -.45]]
    };
    let cam = 'cover';
    function reset(m) { clearLater(); say.clear(); burst.clear(); const g = G(); orb.material.opacity = 0;
      KEYS.forEach(k => { const c = P[k]; g && g.killTweensOf(c.root.position); g && g.killTweensOf(c.root.rotation); c.root.visible = false; c.setPose('rest'); c.expr('happy'); c.lookAt(null); });
      guitar.visible = guitar2.visible = false; if (g) { g.killTweensOf(P.zoe.bones.armR.rotation); g.killTweensOf(P.zoe.bones.elbowR.rotation); }
      const lay = LAY[m] || LAY.cover; lay.forEach(([k, x, z, ry]) => { const c = P[k]; c.root.visible = true; c.root.position.set(x, 0, z); c.root.rotation.y = ry; });
      if (m === 'chris') { P.mia.lookAt(P.chris.head); P.max.lookAt(P.chris.head); P.chris.lookAt(P.mia.head); }
      if (m === 'bonus') ['mia', 'zoe', 'max'].forEach(k => P[k].lookAt(P.teacher.head));
      if (m === 'guitar') { guitar.visible = guitar2.visible = true; P.zoe.setPose({ armL: [-.9, -.3, .55], elbowL: [-1.3, 0, 0], armR: [-.55, 0, -.25], elbowR: [-1.25, 0, 0] }); }
      if (m === 'table') setShelves(shelves, false); }
    const wave = (k, s = 'R') => P[k].act('wave', { side: s });
    const REACT = {
      mirror() { const m = P.mia, h = m.head.getWorldPosition(V(0, 0, 0)), g = G();
        m.act('wave', { side: 'R' }); later(() => say(m, 'I see myself!', 2.4), 300);
        if (!g) return; const p = { k: 0 }, A = h.clone().add(V(0, -.25, -.15)), B = V(h.x + .35, h.y - .1, Z0 - .02);
        orb.position.copy(A); orb.material.opacity = 1; sfx('whoosh');
        g.to(p, { k: 1, duration: 1.6, ease: 'sine.inOut', onUpdate: () => { const k = p.k < .5 ? p.k * 2 : 2 - p.k * 2; orb.position.lerpVectors(A, B, k); orb.position.x += Math.sin(p.k * Math.PI * 2) * .25; orb.position.y += Math.sin(p.k * Math.PI) * .25; },
          onComplete: () => { g.to(orb.material, { opacity: 0, duration: .4 }); burst(A, '#c4b5fd', 14, { add: true }); sfx('sparkle'); } });
        later(() => burst(B, '#ffffff', 16, { spread: .5, up: .6 }), 800); },
      self() { const m = P.mia; m.act('nod'); const h = m.head.getWorldPosition(V(0, 0, 0)); burst(V(h.x, h.y, Z0 + .02), '#93c5fd', 14, { add: true, spread: .5 }); },
      selves() { setShelves(Math.min(4, shelves + 1), true); P.mia.act('cheer', { jumps: 0 }); sfx('pop'); burst(V(5.0, 1.6, -2.4), '#fdba74', 18, { add: true, spread: .7, up: .8 }); },
      guitar() { const z = P.zoe, g = G(); if (!g) return; sfx('strum'); g.to(z.bones.armR.rotation, { z: -.05, duration: .16, yoyo: true, repeat: 9, ease: 'sine.inOut' });
        later(() => say(z, 'I taught myself!', 2.6), 400); for (let i = 0; i < 4; i++) later(() => burst(V(2.75, 1.25, -1.1), ['#f472b6', '#facc15', '#60a5fa', '#a3e635'][i], 5, { add: true, up: .9, size: .13, dur: 1.3 }), 300 + i * 450); },
      chrisHi() { const c = P.chris; c.setPose({ armR: [-.75, .25, -.05], elbowR: [-1.95, 0, 0] }, .35); c.expr('big');
        later(() => say(c, 'Hi! I’m Chris!', 2.6), 350); later(() => { c.setPose('rest', .4); c.expr('happy'); wave('mia'); wave('max', 'L'); }, 2300); },
      chrisMax() { const c = P.chris, g = G(); c.lookAt(P.max.head); g && g.to(c.root.rotation, { y: -2.0, duration: .4 });
        later(() => { c.act('point'); say(c, 'This is Max!', 2.6); }, 400); later(() => { P.max.act('wave', { side: 'L' }); say(P.max, 'Hi!', 1.6, { dx: -.1 }); }, 1900); P.mia.lookAt(P.max.head); },
      clapChris() { P.mia.act('clap'); P.max.act('clap'); P.chris.act('laugh'); burst(V(2.7, 1.8, -1.3), '#fde68a', 16, { add: true, spread: .9 }); },
      maxWaves() { P.max.act('wave', { side: 'L' }); P.mia.act('laugh'); P.chris.act('nod'); },
      miaLook() { const m = P.mia; m.setPose({ armL: [-.2, 0, 2.55], elbowL: [-1.6, 0, 0] }, .4); m.expr('big'); later(() => say(m, 'Nice!', 1.8), 400);
        later(() => { const h = m.head.getWorldPosition(V(0, 0, 0)); burst(V(h.x, h.y, Z0 + .02), '#ffffff', 16, { add: true, spread: .45 }); sfx('sparkle'); }, 700); later(() => { m.setPose('rest', .5); m.expr('happy'); }, 2600); },
      teacherHi() { later(() => say(P.teacher, 'Hello, children!', 2.4), 300); P.teacher.act('wave', { side: 'L' }); },
      kidsIntro() { [['mia', 'I’m Mia!'], ['zoe', 'I’m Zoe!'], ['max', 'I’m Max!']].forEach(([k, t], i) => later(() => { P[k].act('wave', { side: k === 'max' ? 'L' : 'R' }); say(P[k], t, 1.6); }, 200 + i * 1100));
        later(() => { P.teacher.act('clap'); burst(V(3.0, 1.9, -1.3), '#fde68a', 20, { add: true, spread: 1 }); }, 3500); },
      sortSelf() { const m = P.mia, h = m.head.getWorldPosition(V(0, 0, 0)); m.act('nod'); burst(V(h.x, h.y, Z0 + .02), '#93c5fd', 14, { add: true }); },
      sortSam() { const x = P.max; x.setPose({ armR: [-.2, 0, -1.4], elbowR: [-1.9, 0, 0] }, .3); x.expr('big'); later(() => { x.setPose('rest', .4); x.expr('happy'); }, 1600); burst(x.head.getWorldPosition(V(0, 0, 0)).add(V(0, .2, 0)), '#fdba74', 12, { add: true }); },
      final() { ['mia', 'zoe', 'max', 'chris', 'teacher'].forEach((k, i) => later(() => P[k].act(i % 2 ? 'dance' : 'wave', i % 2 ? { beats: 4 } : { side: 'R' }), i * 250)); },
      cover() { later(() => wave('mia'), 700); later(() => P.chris.act('wave', { side: 'L' }), 1100); }
    };
    return { scene: sc, exposure: .82, bloom: { strength: .32, radius: .5, threshold: 1.5 }, grade: { vig: .28, tint: '#fff8f5', sat: 1.15 },
      cams: { cover: { pos: V(2.75, 1.6, 5.3), tgt: V(2.65, 1.15, -2.0), fov: 44, shift: .12 },
        intro: { pos: V(2.55, 1.55, 1.7), tgt: V(1.95, 1.25, -3.4), fov: 40, shift: .2 }, table: { pos: V(3.4, 1.6, 2.7), tgt: V(3.7, 1.3, -2.8), fov: 42, shift: .2 },
        guitar: { pos: V(2.6, 1.45, 2.4), tgt: V(2.65, 1.1, -1.8), fov: 40, shift: .2 }, chris: { pos: V(3.45, 1.6, 3.9), tgt: V(3.35, 1.15, -1.9), fov: 42, shift: .2 },
        bonus: { pos: V(3.45, 1.6, 4.3), tgt: V(3.35, 1.15, -1.6), fov: 42, shift: .2 }, sort: { pos: V(2.8, 1.7, 6.2), tgt: V(2.8, 1.2, -2.2), fov: 44, shift: .2 },
        final: { pos: V(3.4, 1.7, 6.4), tgt: V(3.3, 1.2, -2.2), fov: 44, shift: .2 } },
      mode(m) { cam = m; reset(m); if (m === 'cover' || m === 'final') REACT[m](); },
      update(dt, t) { KEYS.forEach(k => { if (P[k].root.visible) P[k].update(dt, t); T[k].sync(); }); },
      react(id) { REACT[id] && REACT[id](); },
      wrong() { const k = (LAY[cam] || LAY.cover)[0][0]; P[k].act('think'); }
    };
  },

  /* ---------------- cut-away dollhouse ---------------- */
  house(world) {
    setSeed(777); const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#e0f2fe', 40, 120);
    addSky(world, sc, 42, 165, { turbidity: 3, rayleigh: 1.2, env: .5 });
    sunLight(sc, '#fff1d6', 2.5, V(-3, 10, 11), V(4, 0, -1), 12);
    sc.add(new THREE.HemisphereLight('#e0f2fe', '#b0a08a', .8));
    if (!LOW) for (const x of [-1.1, 2.8, 6.9, 11.7]) { const p = new THREE.PointLight('#fff4e0', 1.3, 6, 1.6); p.position.set(x, 2.5, -.3); sc.add(p); }
    const XL = -3.4, XR = 14.2, ZB = -2.5, ZF = 1.6, HH = 2.8, MID = (XL + XR) / 2;
    add(sc, new THREE.PlaneGeometry(70, 50), std('#ffffff', { map: grassTex([35, 25]) }), [3, -.01, 2], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) add(sc, new THREE.CylinderGeometry(.32, .32, .02, 18), std('#d6d3d1', { roughness: .9 }), [-5.2 + i * .1 + (i % 2) * .25, .0, 1.9 + i * .55], [0, 0, 0], [1, 1, .8]);
    const trim = std('#f59e0b', { roughness: .5 }), white = std('#fdf8f0', { roughness: .9 });
    // floors
    const FL = [[XL, 1.1, woodTex('#b98552', [4, 4])], [1.1, 4.5, tileTex('#e0f2fe', '#bae6fd', 8, [3, 3])], [4.5, 9.3, tileTex('#f8fafc', '#cbd5e1', 8, [4, 3])], [9.3, XR, woodTex('#a16c43', [4, 4])]];
    FL.forEach(([a, b, m]) => add(sc, new THREE.PlaneGeometry(b - a, ZF - ZB), std('#ffffff', { map: m, roughness: .55 }), [(a + b) / 2, .005, (ZB + ZF) / 2], [-Math.PI / 2, 0, 0]));
    // back walls with holes (windows, bathroom mirror)
    function backWall(x0, x1, mat, holes = []) { const w = x1 - x0, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, HH); s.lineTo(0, HH); s.lineTo(0, 0);
      holes.forEach(([cx, cy, hw, hh]) => { const p = new THREE.Path(), a = cx - x0 - hw / 2, b = cy - hh / 2; p.moveTo(a, b); p.lineTo(a, b + hh); p.lineTo(a + hw, b + hh); p.lineTo(a + hw, b); p.lineTo(a, b); s.holes.push(p); });
      const m = add(sc, new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }), mat, [x0, 0, ZB - .14]); m.castShadow = false; return m; }
    const wp = (c, motif) => std('#ffffff', { map: wallTex(c, motif, [.5, .5]), roughness: .92 });
    backWall(XL, 1.1, wp('#bfdbfe', 'stars'), [[-1.0, 1.65, 1.3, 1.1]]);
    backWall(1.1, 4.5, std('#ffffff', { map: tileTex('#ecfeff', '#cffafe', 8, [.6, .6]), roughness: .4 }), [[2.75, 1.45, 1.0, .9]]);
    const kitWall = backWall(4.5, 9.3, wp('#fef3c7', 'dots'), [[6.4, 1.7, 1.4, 1.0]]);
    backWall(9.3, XR, wp('#d9f99d', 'stripes'), [[12.6, 1.65, 1.6, 1.1]]);
    for (const [x, y, w, h] of [[-1.0, 1.65, 1.3, 1.1], [6.4, 1.7, 1.4, 1.0], [12.6, 1.65, 1.6, 1.1]]) windowFrame(sc, x, y, w, h, ZB + .02, '#ffffff');
    // partitions with doorways in the front half
    function partition(x, mat, door = true) { const D0 = .15, D1 = 1.05, DH = 2.1;
      if (!door) { box(sc, .14, HH, ZF - ZB, mat, [x, HH / 2, (ZB + ZF) / 2], [0, 0, 0], .005); }
      else { box(sc, .14, HH, D0 - ZB, mat, [x, HH / 2, (ZB + D0) / 2], [0, 0, 0], .005); box(sc, .14, HH, ZF - D1, mat, [x, HH / 2, (D1 + ZF) / 2], [0, 0, 0], .005); box(sc, .14, HH - DH, D1 - D0, mat, [x, (HH + DH) / 2, (D0 + D1) / 2], [0, 0, 0], .005); }
      box(sc, .2, HH + .2, .06, trim, [x, (HH + .2) / 2, ZF + .03], [0, 0, 0], .01); }
    partition(XL, white); partition(1.1, white); partition(4.5, white); partition(9.3, white); partition(XR, white, false);
    const slab = box(sc, XR - XL + .3, .2, ZF - ZB + .3, std('#fffaf0', { roughness: .9 }), [MID, HH + .1, (ZB + ZF) / 2], [0, 0, 0], .02); slab.castShadow = false;
    box(sc, XR - XL + .4, .12, .08, trim, [MID, HH + .1, ZF + .17], [0, 0, 0], .02).castShadow = false;
    box(sc, XR - XL + .2, .14, .08, trim, [MID, .07, ZF + .04], [0, 0, 0], .01);
    const roofS = new THREE.Shape([new THREE.Vector2(2.95, 3.0), new THREE.Vector2(-1.95, 3.0), new THREE.Vector2(.5, 4.7)]);
    const roofT = tex(256, 256, x => { x.fillStyle = '#b91c1c'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#991b1b'; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 32 + (j % 2) * 16 + 16, j * 32 + 30, 15, 0, Math.PI); x.fill(); } }, [.6, .6]);
    const roof = add(sc, new THREE.ExtrudeGeometry(roofS, { depth: XR - XL + .6, bevelEnabled: false }), std('#ffffff', { map: roofT, roughness: .7 }), [XL - .3, 0, 0], [0, Math.PI / 2, 0]); roof.castShadow = false;
    // ---- bedroom
    const blanket = std('#ffffff', { map: tex(128, 128, x => { x.fillStyle = '#3b82f6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#93c5fd'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); }, [2, 2]), roughness: .9 });
    const wood = std('#ffffff', { map: woodTex('#c08552', [1, 1]), roughness: .6 });
    box(sc, 1.05, .32, 2.05, wood, [-2.55, .2, -1.45], [0, 0, 0], .03); box(sc, 1.0, .16, 1.95, std('#f8fafc'), [-2.55, .44, -1.45], [0, 0, 0], .06);
    box(sc, 1.02, .08, 1.4, blanket, [-2.55, .54, -1.15], [0, 0, 0], .04); box(sc, .62, .12, .32, std('#ffffff', { roughness: .9 }), [-2.55, .58, -2.2], [0, 0, 0], .06);
    box(sc, 1.1, .95, .08, wood, [-2.55, .5, -2.45], [0, 0, 0], .03);
    box(sc, 1.15, .05, .55, wood, [-1.0, .74, -2.2], [0, 0, 0], .02); for (const s of [-1, 1]) box(sc, .05, .72, .5, wood, [-1.0 + s * .52, .36, -2.2]);
    lamp(sc, [-1.35, .76, -2.25], '#fde68a', 1.2); bookshelf(sc, [-.8, .765, -2.3], .5);
    box(sc, .9, 2.0, .55, std('#ffffff', { map: woodTex('#e9d5b7', [1, 1]), roughness: .6 }), [.45, 1.0, -2.18], [0, 0, 0], .03);
    box(sc, .02, 1.7, .02, std('#a16207'), [.45, 1.05, -1.9]); for (const s of [-1, 1]) add(sc, new THREE.SphereGeometry(.03, 10, 8), phy('#d4a017', { metalness: 1 }), [.45 + s * .06, 1.1, -1.89]);
    add(sc, new THREE.CircleGeometry(.9, 32), std('#f9a8d4', { roughness: 1 }), [-1.0, .012, -.4], [-Math.PI / 2, 0, 0], [1.3, 1, 1], false);
    // ---- bathroom
    const bathG = group(sc);
    add(bathG, new THREE.CylinderGeometry(.08, .12, .78, 16), std('#ffffff', { roughness: .3 }), [2.75, .39, -2.22]);
    add(bathG, new THREE.CylinderGeometry(.32, .22, .16, 28), phy('#ffffff', { roughness: .15, clearcoat: 1 }), [2.75, .84, -2.18], [0, 0, 0], [1, 1, .75]);
    add(bathG, new THREE.CylinderGeometry(.015, .015, .16, 8), std('#cbd5e1', { metalness: 1, roughness: .2 }), [2.75, 1.0, -2.4], [.6, 0, 0]);
    { const fm = phy('#e2e8f0', { metalness: .9, roughness: .2 }); for (const y of [.97, 1.93]) box(sc, 1.1, .07, .05, fm, [2.75, y, ZB + .02], [0, 0, 0], .015); for (const x of [2.22, 3.28]) box(sc, .07, 1.0, .05, fm, [x, 1.45, ZB + .02], [0, 0, 0], .015); }
    box(bathG, .78, .55, 1.55, phy('#ffffff', { roughness: .2, clearcoat: 1 }), [3.98, .28, -1.65], [0, 0, 0], .1);
    add(bathG, new THREE.PlaneGeometry(.62, 1.38), std('#7dd3fc', { roughness: .1, transparent: true, opacity: .85 }), [3.98, .5, -1.65], [-Math.PI / 2, 0, 0], null, false);
    const duck = group(bathG, [3.75, .56, -1.0]); add(duck, new THREE.SphereGeometry(.06, 16, 12), std('#facc15'), [0, 0, 0]); add(duck, new THREE.SphereGeometry(.04, 14, 10), std('#facc15'), [0, .06, .04]); add(duck, new THREE.ConeGeometry(.018, .04, 8), std('#f97316'), [0, .055, .085], [Math.PI / 2, 0, 0]);
    add(bathG, new THREE.CylinderGeometry(.012, .012, .5, 8), std('#cbd5e1', { metalness: 1, roughness: .2 }), [1.24, 1.25, -1.6], [Math.PI / 2, 0, 0]);
    box(bathG, .7, .02, .45, std('#f472b6', { roughness: 1 }), [2.75, .015, -1.55], [0, 0, 0], .01);
    for (let i = 0; i < 3; i++) add(bathG, new THREE.CylinderGeometry(.035, .035, .16, 12), std(['#f472b6', '#34d399', '#60a5fa'][i]), [2.45 + i * .1, 1.04, -2.36]);
    box(bathG, .5, .03, .14, std('#ffffff'), [2.55, .95, -2.38], [0, 0, 0], .01);
    // ---- kitchen
    const cab = std('#ffffff', { map: woodTex('#9ad0c2', [1, 1]), roughness: .55 }), top = std('#e7e5e4', { roughness: .35 });
    box(sc, 2.6, .86, .62, cab, [6.1, .43, -2.17], [0, 0, 0], .02); box(sc, 2.7, .05, .66, top, [6.1, .885, -2.17], [0, 0, 0], .01);
    box(sc, .7, .5, .35, cab, [5.2, 2.15, -2.3], [0, 0, 0], .02);
    box(sc, .7, 1.8, .62, std('#e2e8f0', { metalness: .4, roughness: .3 }), [5.0 - .2, .9, -2.17], [0, 0, 0], .05);
    for (const x of [5.3, 5.6]) add(sc, new THREE.CylinderGeometry(.09, .09, .01, 20), std('#111827'), [x, .912, -2.1]);
    const pan = group(sc, [5.45, .92, -2.12]); add(pan, new THREE.CylinderGeometry(.13, .11, .07, 20, 1, true), std('#334155', { metalness: .6, side: THREE.DoubleSide }), [0, .035, 0]); add(pan, new THREE.CylinderGeometry(.012, .012, .22, 8), std('#1f2937'), [.2, .06, 0], [0, 0, Math.PI / 2]);
    // island + cutting board + cucumber
    box(sc, 1.4, .74, .7, cab, [6.0, .37, -.95], [0, 0, 0], .02); box(sc, 1.5, .05, .76, top, [6.0, .765, -.95], [0, 0, 0], .01);
    box(sc, .5, .03, .3, std('#d6a35c'), [6.0, .805, -.95], [0, 0, 0], .01);
    const cuc = add(sc, new THREE.CapsuleGeometry(.035, .22, 6, 12), std('#15803d', { roughness: .4 }), [6.05, .85, -.95], [0, 0, Math.PI / 2]); cuc.userData.keep = true;
    const slices = Array.from({ length: 6 }, (_, i) => { const s = add(sc, new THREE.CylinderGeometry(.033, .033, .012, 16), std('#bbf7d0', { roughness: .5 }), [5.85 - i * .035, .825, -.85], [Math.PI / 2 - .3, 0, 0], null, false); s.visible = false; s.userData.keep = true; return s; });
    // dining table + cake
    const tbl = group(sc, [8.25, 0, -.75]); add(tbl, new THREE.CylinderGeometry(.6, .6, .05, 32), wood, [0, .74, 0]); add(tbl, new THREE.CylinderGeometry(.05, .08, .72, 12), wood, [0, .36, 0]); add(tbl, new THREE.CylinderGeometry(.3, .3, .03, 20), wood, [0, .015, 0]);
    const cake = group(tbl, [0, .77, 0]); add(cake, new THREE.CylinderGeometry(.13, .13, .03, 28), std('#f8fafc'), [0, .015, 0], [0, 0, 0], [1.6, 1, 1.6]);
    add(cake, new THREE.CylinderGeometry(.17, .17, .12, 28), std('#fbcfe8', { roughness: .7 }), [0, .09, 0]); add(cake, new THREE.CylinderGeometry(.13, .13, .1, 28), std('#f9a8d4', { roughness: .7 }), [0, .2, 0]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; add(cake, new THREE.SphereGeometry(.022, 10, 8), phy('#dc2626', { clearcoat: 1, roughness: .2 }), [Math.cos(a) * .11, .26, Math.sin(a) * .11]); }
    const flames = [-.05, 0, .05].map((x, i) => { add(cake, new THREE.CylinderGeometry(.008, .008, .08, 8), std(['#60a5fa', '#facc15', '#a78bfa'][i]), [x, .29, (i - 1) * .03]); const f = glowSprite('#ffb347', .1); f.position.set(x, .35, (i - 1) * .03); cake.add(f); return f; });
    const diner = [tbl]; for (const [x, z] of [[7.6, -.55], [8.9, -.95]]) { const ch = group(sc, [x, 0, z]); diner.push(ch); box(ch, .4, .04, .4, wood, [0, .45, 0], [0, 0, 0], .01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ch, .03, .45, .03, wood, [sx * .17, .225, sz * .17]); }
    // fresh paint on the kitchen wall + ladder + tray
    const paintGeo = new THREE.PlaneGeometry(1.55, 2.55); paintGeo.translate(.775, 0, 0);
    const paint = add(sc, paintGeo, std('#5eead4', { roughness: .5 }), [7.6, 1.32, ZB + .006], [0, 0, 0], null, false); paint.userData.keep = true;
    const lad = group(sc, [9.0, 0, -1.95], [0, -.5, 0]); for (const s of [-1, 1]) box(lad, .04, 1.6, .05, std('#94a3b8', { metalness: .6 }), [s * .2, .8, 0], [-.12, 0, 0], .01); for (let i = 1; i < 5; i++) box(lad, .4, .03, .05, std('#94a3b8', { metalness: .6 }), [0, i * .3, -.035 * i + .1], [0, 0, 0], .01);
    box(sc, .35, .05, .25, std('#334155'), [8.5, .03, -1.4], [0, .3, 0], .01); add(sc, new THREE.PlaneGeometry(.28, .18), std('#5eead4'), [8.5, .06, -1.4], [-Math.PI / 2, 0, .3], null, false);
    // ---- living room
    const sofaM = phy('#2563eb', { roughness: .8, sheen: 1, sheenColor: new THREE.Color('#93c5fd') });
    box(sc, 2.0, .42, .8, sofaM, [12.0, .25, -2.05], [0, 0, 0], .08); box(sc, 2.0, .55, .2, sofaM, [12.0, .65, -2.38], [0, 0, 0], .08); for (const s of [-1, 1]) box(sc, .2, .58, .8, sofaM, [12.0 + s * 1.0, .32, -2.05], [0, 0, 0], .08);
    for (const s of [-1, 1]) box(sc, .45, .35, .14, std(s < 0 ? '#facc15' : '#f472b6', { roughness: .9 }), [12.0 + s * .5, .62, -2.2], [-.25, 0, s * .1], .06);
    const arm = group(sc, [13.35, 0, -1.2], [0, -.6, 0]), armM = phy('#c2410c', { roughness: .8, sheen: .8, sheenColor: new THREE.Color('#fdba74') });
    // a shallow seat: Granny's knees reach past its front edge, so her legs hang in front of it instead of sinking into it
    box(arm, .7, .36, .32, armM, [0, .18, -.01], [0, 0, 0], .06); box(arm, .82, .8, .18, armM, [0, .6, -.25], [0, 0, 0], .08);
    for (const s of [-1, 1]) box(arm, .15, .6, .56, armM, [s * .42, .3, -.06], [0, 0, 0], .07);
    add(sc, new THREE.CircleGeometry(1.1, 36), std('#fde68a', { roughness: 1 }), [11.8, .012, -.5], [-Math.PI / 2, 0, 0], [1.4, 1, 1], false);
    bookshelf(sc, [12.0, 1.85, -2.38], 1.4); plant(sc, [9.75, 0, -2.15], 1.2); lamp(sc, [13.85, 0, -2.2], '#fff1d0', 1.4).scale.setScalar(2.4);
    const htab = group(sc, [11.25, 0, -.3]); box(htab, .95, .05, .55, wood, [0, .66, 0], [0, 0, 0], .015); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(htab, .04, .66, .04, wood, [sx * .42, .33, sz * .22]);
    box(htab, .3, .03, .22, std('#ffffff'), [-.1, .695, .02], [0, .2, 0], .005); box(htab, .22, .06, .3, std('#ef4444'), [.25, .71, -.05], [0, -.3, 0], .01);
    // drum kit
    const dk = group(sc, [10.15, 0, -1.55]), shell = phy('#dc2626', { roughness: .25, clearcoat: 1 }), skin = std('#f8fafc', { roughness: .6 }), chrome = std('#e2e8f0', { metalness: 1, roughness: .2 });
    add(dk, new THREE.CylinderGeometry(.3, .3, .32, 28), shell, [0, .32, 0], [Math.PI / 2, 0, 0]); add(dk, new THREE.CircleGeometry(.28, 28), skin, [0, .32, .165], [0, 0, 0], null, false);
    add(dk, new THREE.CylinderGeometry(.17, .17, .12, 24), shell, [-.32, .62, -.15]); add(dk, new THREE.CircleGeometry(.16, 24), skin, [-.32, .685, -.15], [-Math.PI / 2, 0, 0], null, false);
    add(dk, new THREE.CylinderGeometry(.01, .01, .6, 8), chrome, [-.32, .3, -.15]);
    add(dk, new THREE.CylinderGeometry(.01, .01, 1.0, 8), chrome, [.38, .5, -.1]); const cym = add(dk, new THREE.CylinderGeometry(.22, .22, .008, 28), phy('#eab308', { metalness: 1, roughness: .25 }), [.38, 1.0, -.1], [.15, 0, 0]); cym.userData.keep = true;
    // ---- garden: fence, tree, flowers, the doghouse parts
    const fenceM = std('#fef3c7', { roughness: .8 });
    for (let x = -10; x < XL - .1; x += .32) box(sc, .12, .9, .04, fenceM, [x, .45, -3.0], [0, 0, 0], .02); box(sc, XL + 10, .08, .05, fenceM, [(XL - 10) / 2, .65, -2.97]);
    const tree = group(sc, [-8.2, 0, -2.2]); add(tree, new THREE.CylinderGeometry(.13, .2, 1.8, 12), std('#7c4a22'), [0, .9, 0]);
    [[0, 2.1, 0, .9], [.5, 1.8, .2, .65], [-.5, 1.85, .1, .7], [.1, 2.6, 0, .6]].forEach(([x, y, z, r]) => add(tree, new THREE.SphereGeometry(r, 18, 14), std('#3f9b4a', { roughness: .8 }), [x, y, z]));
    for (let i = 0; i < 14; i++) { const x = -9.5 + i * .45, z = -2.6 + (i % 2) * .15; add(sc, new THREE.CylinderGeometry(.006, .006, .3, 4), std('#15803d'), [x, .15, z]); add(sc, new THREE.SphereGeometry(.06, 10, 8), std(['#f43f5e', '#facc15', '#a855f7', '#fb923c'][i % 4]), [x, .32, z]); }
    const dh = group(sc, [-5.75, 0, -1.55], [0, .35, 0]), dhW = std('#ffffff', { map: woodTex('#d97706', [1, 1]), roughness: .7 }), dhR = std('#b91c1c', { roughness: .6 });
    const doorS = new THREE.Shape(); doorS.moveTo(-.5, 0); doorS.lineTo(.5, 0); doorS.lineTo(.5, .62); doorS.lineTo(0, .95); doorS.lineTo(-.5, .62); doorS.lineTo(-.5, 0);
    const hole = new THREE.Path(); hole.moveTo(-.2, .05); hole.lineTo(.2, .05); hole.lineTo(.2, .38); hole.absarc(0, .38, .2, 0, Math.PI, false); hole.lineTo(-.2, .05); doorS.holes.push(hole);
    const backS = new THREE.Shape(); backS.moveTo(-.5, 0); backS.lineTo(.5, 0); backS.lineTo(.5, .62); backS.lineTo(0, .95); backS.lineTo(-.5, .62); backS.lineTo(-.5, 0);
    const PARTS = [
      [new THREE.BoxGeometry(1.0, .06, 1.1), dhW, [0, .03, 0], [0, 0, 0]],
      [new THREE.BoxGeometry(.06, .62, 1.1), dhW, [-.5, .34, 0], [0, 0, 0]], [new THREE.BoxGeometry(.06, .62, 1.1), dhW, [.5, .34, 0], [0, 0, 0]],
      [new THREE.ExtrudeGeometry(backS, { depth: .06, bevelEnabled: false }), dhW, [0, .03, -.58], [0, 0, 0]],
      [new THREE.ExtrudeGeometry(doorS, { depth: .06, bevelEnabled: false }), dhW, [0, .03, .52], [0, 0, 0]],
      [new THREE.BoxGeometry(.72, .05, 1.3), dhR, [-.27, .8, 0], [0, 0, .58]], [new THREE.BoxGeometry(.72, .05, 1.3), dhR, [.27, .8, 0], [0, 0, -.58]],
      [new THREE.PlaneGeometry(.34, .13), std('#ffffff', { map: textTex(['REX'], { w: 256, h: 100, bg: '#fef3c7', ink: '#b91c1c', font: 'bold 70px sans-serif', frame: '#7c4a22' }) }), [0, .78, .6], [0, 0, 0]]
    ].map(([geo, m, p, r], i) => { const o = add(dh, geo, m, p, r); o.userData = { keep: true, p: V(...p), r: new THREE.Euler(...r), pile: V(-1.15 - (i % 2) * .16, .04 + i * .065, 1.4 + (i % 3) * .06), pr: new THREE.Euler(0, rnd(-.4, .4), Math.PI / 2 * (i % 2)) }; return o; });
    mergeStatic(sc);

    /* ---- people ---- */
    const KEYS = ['tom', 'mum', 'mia', 'leo', 'granny', 'sam'], P = {};
    KEYS.forEach(k => P[k] = kid(sc, k, [0, 0, 0], 0));
    const bmg = mirrorGroup(sc, ZB), TT = twin(bmg, P.tom, 'tom');
    // what Tom sees in the bathroom mirror: the tiled room behind the glass
    const stub = add(bmg, new THREE.BoxGeometry(3.4, HH, ZF - ZB), std('#ffffff', { map: tileTex('#ecfeff', '#cffafe', 8, [2, 2]), side: THREE.BackSide, roughness: .4 }), [2.8, HH / 2, (ZB + ZF) / 2], [0, 0, 0], null, false);
    stub.receiveShadow = false; const rtowel = makeTowel(); rtowel.position.set(1.26, 1.3, -1.6); rtowel.rotation.y = Math.PI / 2; bmg.add(rtowel);
    add(bmg, new THREE.CylinderGeometry(.012, .012, .5, 8), std('#cbd5e1', { metalness: 1, roughness: .2 }), [1.24, 1.25, -1.6], [Math.PI / 2, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(1.0, .9), new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: .1, roughness: 0, metalness: .3, depthWrite: false }), [2.75, 1.45, ZB + .03], [0, 0, 0], null, false);
    const dog = createDog(); sc.add(dog.root);
    const say = bubbles(sc), burst = bursts(sc);
    const towel = makeTowel(); const TOWEL_HOME = [V(1.26, 1.3, -1.6), new THREE.Euler(0, Math.PI / 2, 0)]; sc.add(towel);
    const knife = makeKnife(), hammer = makeHammer(), rollers = [makeRoller('#5eead4'), makeRoller('#5eead4')], sticks = makeSticks();
    const plaster = new THREE.Mesh(new THREE.BoxGeometry(.05, .025, .04), std('#fcd9b6')); plaster.userData.keep = true; P.tom.attach(plaster, 'L', [0, -.06, .03]); plaster.visible = false;
    P.tom.attach(knife, 'R', [0, -.06, .03], [1.4, 0, 0]); P.leo.attach(hammer, 'R', [0, -.07, .02], [1.5, 0, 0]);
    P.mia.attach(rollers[0], 'R', [0, -.05, .02], [.3, 0, 0]); P.leo.attach(rollers[1], 'R', [0, -.05, .02], [.3, 0, 0]);
    P.sam.attach(sticks[0], 'L', [0, -.06, .02]); P.sam.attach(sticks[1], 'R', [0, -.06, .02]);
    const bulb = glowSprite('#fde047', .45); sc.add(bulb);
    const phone = new THREE.Group(); box(phone, .075, .015, .15, std('#111827', { roughness: .3 }), [0, 0, 0], [0, 0, 0], .01); add(phone, new THREE.PlaneGeometry(.062, .13), emis('#7dd3fc', .8), [0, .009, 0], [-Math.PI / 2, 0, 0], null, false);
    keepAll(phone); sc.add(phone); const PHONE_HOME = V(11.55, .7, -.25);
    const caller = { head: phone, say() {} };
    // Tom's pyjamas → clothes for "dress"
    const pj = []; P.tom.root.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.map.isCanvasTexture && o.material.color.getHexString() === 'ffffff') pj.push(o.material); });
    const pjMap = pj.map(m => m.map);
    const dressUp = on => pj.forEach((m, i) => { m.map = on ? null : pjMap[i]; m.color.set(on ? '#16a34a' : '#ffffff'); m.needsUpdate = true; });
    const ears = { armL: [-.35, 0, 1.0], elbowL: [-2.35, 0, 0], armR: [-.35, 0, -1.0], elbowR: [-2.35, 0, 0] };
    const LAY = {
      garden: { leo: [-4.25, -1.05, -.75] },
      bedroom: { tom: [-1.35, -.65, .3] }, morning: { tom: [-1.35, -.65, .3] },
      bath: { tom: [2.45, -1.6, Math.PI] }, dry: { tom: [2.35, -.9, .35] },
      kcut: { tom: [6.0, -1.6, 0], mum: [7.0, -1.4, -1.3] },
      paint: { mia: [7.95, -1.95, Math.PI], leo: [8.75, -2.0, Math.PI] },
      cake: { mum: [8.25, -1.55, 0], tom: [7.2, -.85, 1.45] }, cakeWe: { mia: [7.75, -1.45, .45], leo: [8.8, -1.45, -.45] },
      noisy: { sam: [10.15, -2.15, 0], mia: [11.25, -.92, -.15], granny: [13.35, -1.2, -.6, 'sit'] },
      granny: { granny: [13.35, -1.2, -.6, 'sit'], mia: [12.15, -.55, 1.1] },
      phone: { mia: [11.85, -.9, -.25], granny: [13.35, -1.2, -.6, 'sit'] }
    };
    let cam = 'garden', step = null;
    const kill = o => G() && G().killTweensOf(o);
    function reset(m) { clearLater(); say.clear(); burst.clear(); bulb.material.opacity = 0; kill(bulb.material);
      KEYS.forEach(k => { const c = P[k]; kill(c.root.position); kill(c.root.rotation); kill(c.rig.rotation); ['armL', 'armR', 'elbowL', 'elbowR'].forEach(b => kill(c.bones[b].rotation)); c.rig.rotation.y = 0;
        c.root.visible = false; c.setPose('rest'); c.expr('happy'); c.lookAt(null); });
      knife.visible = hammer.visible = false; rollers.forEach(r => r.visible = false); sticks.forEach(s => s.visible = false); plaster.visible = false; dressUp(false);
      sc.attach(towel); towel.position.copy(TOWEL_HOME[0]); towel.rotation.copy(TOWEL_HOME[1]);
      kill(phone.rotation); sc.attach(phone); phone.position.copy(PHONE_HOME); phone.rotation.set(0, .4, 0);
      slices.forEach(s => { s.visible = false; kill(s.position); }); flames.forEach(f => f.material.opacity = 0); kill(paint.scale); paint.scale.x = .45;
      PARTS.forEach(o => { kill(o.position); kill(o.rotation); o.position.copy(o.userData.pile); o.rotation.copy(o.userData.pr); });
      dog.reset([-4.7, 0, -.35], -.9); dog.root.visible = m === 'garden';
      const lay = LAY[m] || {}; Object.entries(lay).forEach(([k, [x, z, ry, pose]]) => { const c = P[k]; c.root.visible = true; c.root.position.set(x, pose === 'sit' ? SITY(c.cfg.scale || 1, .3) : 0, z); c.root.rotation.y = ry; if (pose) c.setPose('sitHands'); });
      if (m === 'garden') { hammer.visible = true; P.leo.setPose({ armR: [-.5, 0, -.2], elbowR: [-.8, 0, 0] }); P.leo.lookAt(V(-5.75, .4, -1.55)); }
      if (m === 'kcut') { knife.visible = true; P.tom.setPose({ armR: [-.95, 0, -.1], elbowR: [-.75, 0, 0], armL: [-.8, 0, .15], elbowL: [-.6, 0, 0] }); P.tom.lookAt(V(6.0, .83, -.95)); P.mum.lookAt(P.tom.head); }
      if (m === 'paint') { rollers.forEach(r => r.visible = true); ['mia', 'leo'].forEach(k => P[k].setPose({ armR: [-2.2, 0, -.2], elbowR: [-.4, 0, 0] })); }
      if (m === 'cake') { P.tom.lookAt(V(8.25, .95, -.75)); P.mum.lookAt(P.tom.head); }
      if (m === 'cakeWe') ['mia', 'leo'].forEach(k => P[k].lookAt(null));
      if (m === 'noisy') { sticks.forEach(s => s.visible = true); P.sam.setPose({ armL: [-.8, 0, .3], elbowL: [-.6, 0, 0], armR: [-.8, 0, -.3], elbowR: [-.6, 0, 0] }); P.mia.setPose('chin'); P.granny.lookAt(P.sam.head); }
      if (m === 'granny') { P.mia.lookAt(P.granny.head); P.granny.lookAt(P.mia.head); }
      if (m === 'bath') P.tom.lookAt(V(2.45, 1.25, ZB - 1.2));
      diner.forEach(o => o.visible = m !== 'paint'); }
    const H3 = k => P[k].head.getWorldPosition(V(0, 0, 0));
    const loop = (bone, to, d, n) => G() && G().to(bone.rotation, { x: to, duration: d, yoyo: true, repeat: n, ease: 'sine.inOut' });
    function towelRub(k) { const c = P[k]; towel.visible = true; c.bones.handR.attach(towel); G() && G().to(towel.position, { x: 0, y: -.05, z: .05, duration: .3 });
      c.setPose({ armR: [-2.4, 0, -.45], elbowR: [-1.5, 0, 0], armL: [-2.4, 0, .45], elbowL: [-1.5, 0, 0] }, .35);
      later(() => { loop(c.bones.armR, -2.0, .14, 9); burst(H3(k), '#7dd3fc', 14, { drop: true, fall: true, spread: .35, size: .06 }); sfx('splash'); }, 400);
      later(() => { c.setPose('rest', .4); sc.attach(towel); G() && G().to(towel.position, { x: TOWEL_HOME[0].x, y: TOWEL_HOME[0].y, z: TOWEL_HOME[0].z, duration: .5 }); towel.rotation.copy(TOWEL_HOME[1]); c.expr('big'); }, 2400); }
    const REACT = {
      build() { const L = P.leo; sfx('hammer'); PARTS.forEach((o, i) => later(() => { const g = G(); if (!g) return; const d = o.userData; g.to(o.position, { x: d.p.x, z: d.p.z, duration: .55, ease: 'power2.inOut' }); g.to(o.position, { y: d.p.y + .5, duration: .28, yoyo: true, repeat: 1, ease: 'sine.out', onComplete: () => { o.position.y = d.p.y; } });
          g.to(o.rotation, { x: d.r.x, y: d.r.y, z: d.r.z, duration: .55 }); L.act('swing'); later(() => sfx('knock'), 520); }, 200 + i * 520));
        later(() => { L.setPose({ armR: [-.2, 0, -1.45], elbowR: [-1.9, 0, 0] }, .3); L.expr('big'); say(L, 'I built it myself!', 2.6); burst(V(-5.75, 1.0, -1.45), '#fde68a', 22, { add: true, spread: .8, up: .9 }); sfx('sparkle'); }, 200 + PARTS.length * 520);
        later(() => { dog.wag(true); dog.bark(2); dog.runTo(-5.6, -.75, .9, () => { dog.face(-5.75, -1.55); dog.jump(.25, .4); }); }, 800 + PARTS.length * 520); },
      cakeWe() { flames.forEach((f, i) => later(() => { f.material.opacity = 1; sfx('pop'); }, 300 + i * 250)); later(() => { P.mia.act('cheer', { jumps: 1 }); P.leo.act('cheer', { jumps: 1 }); say(P.mia, 'We made it ourselves!', 2.8); }, 1100); },
      morning() { const t = P.tom; t.expr('yawn'); t.act('stretch'); later(() => say(t, 'Good morning!', 1.8), 200);
        later(() => { t.expr('happy'); t.act('shake'); burst(H3('tom'), '#38bdf8', 18, { drop: true, spread: .3, size: .07, up: .3 }); sfx('splash'); }, 2200);
        later(() => REACT.dress(), 3600); },
      dress() { const t = P.tom, g = G(); sfx('whoosh'); g && g.to(t.rig.rotation, { y: Math.PI * 2, duration: .9, ease: 'power2.inOut', onComplete: () => { t.rig.rotation.y = 0; } });
        later(() => { dressUp(true); burst(H3('tom').add(V(0, -.5, 0)), '#86efac', 22, { add: true, spread: .45, up: .7 }); }, 450); later(() => { t.expr('big'); t.act('cheer', { jumps: 0 }); }, 1000); },
      wakeup() { const t = P.tom; t.expr('yawn'); t.act('stretch'); later(() => t.expr('happy'), 1800); },
      wash() { P.tom.act('shake'); burst(H3('tom'), '#38bdf8', 18, { drop: true, spread: .3, size: .07, up: .3 }); sfx('splash'); },
      concentrate() { const t = P.tom; t.act('think'); bulb.position.copy(H3('tom').add(V(0, .55, 0))); bulb.material.opacity = 0; G() && G().to(bulb.material, { opacity: 1, duration: .3, yoyo: true, repeat: 3 }); sfx('ding'); },
      meet() { const l = P.leo, t = P.tom, g = G(); l.root.visible = true; l.root.position.set(2.0, 0, .55); l.root.rotation.y = -1.4; hammer.visible = false; rollers[1].visible = false;
        g && g.to(l.root.position, { x: -.25, z: -.35, duration: 1.0, ease: 'power2.out' }); t.lookAt(l.head); l.lookAt(t.head);
        later(() => { l.act('wave', { side: 'L' }); say(l, 'Hi, Tom!', 1.8); }, 1000); later(() => { t.act('wave'); say(t, 'Hi, Leo!', 1.8, { dx: -.2 }); }, 2000); },
      feel() { P.tom.act('cheer', { jumps: 1 }); say(P.tom, 'I feel great!', 2.0); },
      dry() { towelRub('tom'); },
      cut() { const t = P.tom; plaster.visible = true; t.expr('sad'); t.act('shake'); say(t, 'Ouch!', 1.6, { bg: '#fee2e2', ink: '#b91c1c' }); sfx('ouch'); later(() => t.expr('happy'), 1800); },
      hurt() { const t = P.tom; t.act('jump'); later(() => { t.expr('surprised'); say(t, 'Ouch!', 1.6, { bg: '#fee2e2', ink: '#b91c1c' }); sfx('ouch'); burst(H3('tom').add(V(0, .3, 0)), '#facc15', 10, { add: true, spread: .3, up: .2 }); }, 450); later(() => t.expr('happy'), 2000); },
      enjoy() { P.tom.act('dance', { beats: 6 }); for (let i = 0; i < 4; i++) later(() => burst(H3('tom').add(V(0, .2, 0)), ['#f472b6', '#facc15', '#60a5fa', '#a3e635'][i], 8, { add: true, spread: .6, up: .6 }), i * 400); },
      feelG() { const gr = P.granny; gr.act('nod'); say(gr, 'I feel well!', 2.2); burst(H3('granny').add(V(0, .3, 0)), '#fde68a', 14, { add: true }); },
      chop() { later(() => say(P.mum, 'Be careful!', 2.4, { bg: '#fef9c3' }), 300); loop(P.tom.bones.armR, -1.25, .18, 7); },
      careful() { const t = P.tom; kill(t.bones.armR.rotation); t.setPose({ armR: [-.95, 0, -.1], elbowR: [-.75, 0, 0] }, .2);
        slices.forEach((s, i) => later(() => { s.visible = true; sfx('tap'); G() && G().from(s.position, { y: s.position.y + .06, duration: .25, ease: 'bounce.out' }); }, 300 + i * 260));
        later(() => { P.mum.act('nod'); say(t, 'OK, Mum!', 1.8); }, 1900); },
      tomMirror() { P.tom.lookAt(V(2.45, 1.25, ZB - 1.2)); },
      smile() { const t = P.tom; t.expr('big'); t.act('nod'); later(() => say(t, 'Looking good!', 2.0, { dx: -.4 }), 300); burst(V(2.75, 1.45, ZB + .05), '#ffffff', 18, { add: true, spread: .45 }); sfx('sparkle'); },
      paint() { ['mia', 'leo'].forEach((k, i) => later(() => loop(P[k].bones.armR, -1.7, .45, 5), i * 200)); G() && G().to(paint.scale, { x: .62, duration: 2.6 }); sfx('swish'); },
      painted() { const g = G(); ['mia', 'leo'].forEach(k => { kill(P[k].bones.armR.rotation); loop(P[k].bones.armR, -1.6, .2, 5); });
        g && g.to(paint.scale, { x: 1, duration: 1.4, ease: 'power1.inOut' }); sfx('swish');
        later(() => { burst(V(8.4, 1.4, ZB + .1), '#99f6e4', 24, { add: true, spread: .8, up: 1.0 }); ['mia', 'leo'].forEach(k => { const c = P[k]; c.setPose('rest', .3); g && g.to(c.root.rotation, { y: k === 'mia' ? .4 : -.4, duration: .5 }); later(() => c.act('cheer', { jumps: 1 }), 500); }); }, 1500);
        later(() => say(P.mia, 'We did it ourselves!', 2.6), 2100); },
      cakeWow() { later(() => say(P.tom, 'Wow! A cake!', 2.0, { dx: -.2 }), 300); P.tom.expr('big'); },
      cakeMum() { flames.forEach((f, i) => later(() => { f.material.opacity = 1; sfx('pop'); }, 200 + i * 220)); later(() => { P.mum.act('nod'); say(P.mum, 'Yes, I made it myself!', 2.8); }, 900); later(() => P.tom.act('clap'), 1500); },
      drums() { const s = P.sam; const go = () => { if (cam !== 'noisy') return; loop(s.bones.armL, -1.15, .12, 11); later(() => loop(s.bones.armR, -1.15, .12, 11), 60); sfx('drums'); };
        go();   // one drum roll only
        P.mia.setPose(ears, .3); P.mia.expr('sad'); P.granny.expr('surprised'); later(() => say(P.mia, 'It’s too noisy!', 2.2, { bg: '#fee2e2', ink: '#b91c1c' }), 900); },
      quiet() { const s = P.sam; s.sticksOn = false; clearInterval(step); kill(s.bones.armL.rotation); kill(s.bones.armR.rotation); s.setPose('rest', .4); s.expr('surprised');
        later(() => { P.mia.setPose('rest', .4); P.mia.expr('happy'); say(P.mia, 'Thank you, Sam!', 2.2); }, 500);
        later(() => { P.mia.setPose('chin', .4); P.mia.act('think'); bulb.position.copy(H3('mia').add(V(0, .55, 0))); G() && G().to(bulb.material, { opacity: 1, duration: .3, yoyo: true, repeat: 3 }); sfx('ding'); }, 2800); P.granny.expr('happy'); },
      director() { const m = P.mia, g = G(); sfx('ring'); g && g.to(phone.rotation, { z: .12, duration: .05, yoyo: true, repeat: 15 }); burst(PHONE_HOME.clone().add(V(0, .1, 0)), '#7dd3fc', 12, { add: true, spread: .2, up: .3 });
        later(() => { m.bones.handR.attach(phone); phone.position.set(0, -.07, .03); phone.rotation.set(Math.PI / 2, 0, 0); m.setPose({ armR: [-.35, 0, -1.0], elbowR: [-2.35, 0, 0] }, .4); }, 1300);
        later(() => say(caller, 'Hello! It’s the director.', 2.4, { bg: '#dbeafe', dy: .3, dx: .35 }), 1900);
        later(() => { m.expr('surprised'); P.granny.expr('surprised'); }, 3000);
        later(() => { m.setPose('rest', .4); m.expr('big'); say(m, 'The director himself called me!', 3.0); P.granny.act('clap'); burst(H3('mia').add(V(0, .3, 0)), '#fde68a', 16, { add: true, spread: .5 }); }, 4500); },
      grannySit() { later(() => say(P.mia, 'How are you, Granny?', 2.4), 300); },
      grannyDance() { const gr = P.granny, g = G(); gr.setPose('rest', .5); g && g.to(gr.root.position, { y: 0, z: -.85, x: 13.05, duration: .6, ease: 'power2.out' });
        later(() => { say(gr, 'I feel much better!', 2.6); gr.act('dance', { beats: 6 }); P.mia.act('clap'); }, 700);
        for (let i = 0; i < 4; i++) later(() => burst(V(13.05, 1.7, -.85), ['#f472b6', '#facc15', '#60a5fa', '#a3e635'][i], 8, { add: true, spread: .6, up: .6 }), 900 + i * 450); }
    };
    return { scene: sc, exposure: .74, bloom: { strength: .3, radius: .5, threshold: 1.6 }, grade: { vig: .28, tint: '#fffaf0', sat: 1.15 },
      cams: { garden: { pos: V(-4.6, 1.6, 3.9), tgt: V(-4.9, 1.0, -1.2), fov: 42, shift: .2 },
        bedroom: { pos: V(-.9, 1.6, 4.0), tgt: V(-1.0, 1.1, -1.2), fov: 42, shift: .2 }, morning: { pos: V(-.9, 1.6, 4.0), tgt: V(-1.0, 1.1, -1.2), fov: 42, shift: .2 },
        bath: { pos: V(3.55, 1.45, 2.3), tgt: V(2.9, 1.3, -1.9), fov: 40, shift: .2 }, dry: { pos: V(3.0, 1.5, 2.9), tgt: V(2.75, 1.1, -1.2), fov: 40, shift: .2 },
        kcut: { pos: V(6.45, 1.65, 3.6), tgt: V(6.35, 1.1, -1.2), fov: 42, shift: .2 }, paint: { pos: V(8.4, 1.65, 3.3), tgt: V(8.45, 1.3, -1.6), fov: 42, shift: .2 },
        cake: { pos: V(8.05, 1.6, 4.0), tgt: V(8.0, 1.1, -.9), fov: 42, shift: .2 }, cakeWe: { pos: V(8.1, 1.55, 3.2), tgt: V(8.2, 1.05, -.9), fov: 42, shift: .2 },
        noisy: { pos: V(11.3, 1.65, 3.9), tgt: V(11.1, 1.0, -1.1), fov: 42, shift: .2 }, granny: { pos: V(12.6, 1.6, 3.7), tgt: V(12.6, 1.0, -1.0), fov: 42, shift: .2 }, phone: { pos: V(12.1, 1.6, 3.9), tgt: V(12.05, 1.05, -1.0), fov: 42, shift: .2 } },
      mode(m) { cam = m; if (P.sam.sticksOn) { P.sam.sticksOn = false; clearInterval(step); } reset(m); },
      update(dt, t) { KEYS.forEach(k => { if (P[k].root.visible) P[k].update(dt, t); }); TT.sync(); const inBath = cam === 'bath' || cam === 'dry'; TT.c.root.visible = inBath && P.tom.root.visible; stub.visible = inBath; if (dog.root.visible) dog.update(dt); },
      react(id) { REACT[id] && REACT[id](); },
      wrong() { const lay = LAY[cam] || {}, k = Object.keys(lay)[0]; k && P[k].act('think'); }
    };
  }
};
