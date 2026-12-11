/* Present Simple vs Present Continuous (Spotlight 4, Module 4) — sets for two decks:
   the rule deck (tense.html) and "Read and choose" (rc.html, workbook ex. 2).
   Older sets are reused and recast; each gets its own gag for its sentence.
   classroom  — the teacher works from 9 to 5 every day (week board: Mon–Fri light up, the clock runs 9 → 5)
   bedEmpty   — George isn't sleeping at the moment (empty bed, a "?" pops up)
   cinema     — he is watching a film with his friends (George + Mia + Leo)
   street     — Jim usually walks to school (walk) · they don't ride their bikes every day (bikes: the bus comes)
   homework   — we do our homework in the afternoon (Chris + Anna)
   soccer     — David is playing soccer (keepy-uppy, then GOAL!)
   tv         — do you watch TV every night?
   letter     — Tom is writing a letter now (the envelope flies out of the window)
   home       — Mark never goes to the park on Sundays (SUNDAY calendar, NEVER stamp, snow outside)
   sleep      — are they sleeping? (Kate in bed, Tom in a sleeping bag, Zzz) */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { MATCH_SCENES } from './match-scenes.js';
import { MAY2_SCENES } from './may2-scenes.js';
import { CAST } from './cast.js';

const { V, G, tex, std, phy, emis, add, box, group, kid, GLOW } = H;
const sfx = n => window.__sfx && window.__sfx(n);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const kill = o => G() && G().killTweensOf(o);

CAST.george = () => ({ name: 'george', skin: '#f1c7a4', hair: '#6b3a1f', hairStyle: 'short', eyes: '#2f6db5', top: '#dc2626', outfit: 'hoodie', bottom: '#1e293b', shoes: '#f8fafc' });
CAST.david = () => ({ name: 'david', skin: '#e9b48f', hair: '#2a1a14', hairStyle: 'short', eyes: '#3b2416', top: '#2563eb', bottom: '#f8fafc', legs: 'shorts', shoes: '#111827' });

const recast = (map, builder) => world => { const saved = {}; for (const [k, v] of Object.entries(map)) { saved[k] = CAST[k]; CAST[k] = CAST[v]; }
  try { return builder(world); } finally { Object.assign(CAST, saved); } };
const wrap = (builder, extra) => world => { const S = builder(world); extra(S, world); return S; };
/* chain update / mode / react of a built set */
function chain(S, { update, mode, react } = {}) {
  const up = S.update ? S.update.bind(S) : () => {}, md = S.mode ? S.mode.bind(S) : null, rc = S.react ? S.react.bind(S) : () => {};
  if (update) S.update = (dt, t) => { up(dt, t); update(dt, t); };
  if (mode) S.mode = m => { clearLater(); md && md(m); mode(m); };
  if (react) S.react = () => react(rc);
}

/* ---------- canvas helpers ---------- */
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function canvasPlane(parent, w, h, px, draw, p, r = [0, 0, 0], basic = true) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = basic ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : new THREE.MeshStandardMaterial({ map: t, roughness: .8, transparent: true });
  const mesh = add(parent, new THREE.PlaneGeometry(w, h), m, p, r, null, false); mesh.userData.keep = true;
  const redraw = (...a) => { x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, ...a); t.needsUpdate = true; };
  redraw(); return { mesh, redraw };
}
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function drawClock(x, cx, cy, R, hour) {
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.lineWidth = R * .08; x.strokeStyle = '#ef4444'; x.stroke();
  x.fillStyle = '#1e293b'; x.font = `bold ${R * .28}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; x.fillText(i, cx + Math.sin(a) * R * .76, cy - Math.cos(a) * R * .76); }
  const ha = (hour % 12) / 12 * Math.PI * 2, ma = (hour % 1) * Math.PI * 2; x.lineCap = 'round'; x.strokeStyle = '#1e293b';
  x.lineWidth = R * .1; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(ha) * R * .45, cy - Math.cos(ha) * R * .45); x.stroke();
  x.lineWidth = R * .06; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(ma) * R * .66, cy - Math.cos(ma) * R * .66); x.stroke();
  x.fillStyle = '#ef4444'; x.beginPath(); x.arc(cx, cy, R * .08, 0, 7); x.fill();
}

/* ---------- speech bubbles + sparkles ---------- */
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
    const hp = (who.head || who).getWorldPosition(V(0, 0, 0)); s.position.set(hp.x + (o.dx ?? .02), hp.y + (o.dy ?? .36), hp.z + (o.dz ?? 0)); const k = o.k || 1;
    if (!g) { s.scale.set(s.userData.sx * k, s.userData.sy * k, 1); return s; }
    kill(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx * k, y: s.userData.sy * k, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { kill(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 60) {
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; sc.add(s); return s; }); let K = 0;
  return (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return;
    for (let i = 0; i < cnt; i++) { const s = P[K++ % n]; s.visible = true; s.material.color.set(color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .1);
      kill(s.position); kill(s.material); const sp = o.spread ?? .4, d = o.dur || 1;
      g.to(s.position, { x: at.x + (Math.random() - .5) * sp * 2, y: at.y + Math.random() * (o.up ?? .6), z: at.z + (Math.random() - .5) * sp, duration: d, ease: 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
}
/* a floating sign (sprite with a canvas): pop it in and out */
function signSprite(sc, w, h, px, draw) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = 31; s.visible = false; sc.add(s);
  const redraw = (...a) => { x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, ...a); t.needsUpdate = true; };
  s.userData = { w, h, redraw };
  s.pop = (on = true) => { const g = G(); kill(s.scale); if (on) { s.visible = true; if (g) { s.scale.set(.001, .001, 1); g.to(s.scale, { x: w, y: h, duration: .45, ease: 'back.out(2.2)' }); } else s.scale.set(w, h, 1); }
    else { if (g) g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; } }); else s.visible = false; } };
  redraw(); return s;
}
/* week strip: Mon … Sun, `lit` days glow (blue = Present Simple colour) */
function drawWeek(x, w, h, lit = 0, label = '', crossSun = false) {
  x.fillStyle = 'rgba(255,255,255,.96)'; rr(x, 4, 4, w - 8, h - 8, 34); x.fill();
  const n = 7, bw = (w - 60) / n; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { const on = i < lit && i < 5; x.fillStyle = on ? '#2463eb' : (i > 4 ? '#fee2e2' : '#e2e8f0'); rr(x, 30 + i * bw + 5, label ? 74 : 30, bw - 10, h - (label ? 104 : 60), 20); x.fill();
    x.fillStyle = on ? '#ffffff' : '#475569'; x.font = `800 ${Math.round(bw * .33)}px "Baloo 2", sans-serif`; x.fillText(DAYS[i], 30 + i * bw + bw / 2, (label ? 74 : 30) + (h - (label ? 104 : 60)) / 2 + 2);
    if (on) { x.fillStyle = '#facc15'; x.font = `800 ${Math.round(bw * .3)}px sans-serif`; x.fillText('✓', 30 + i * bw + bw - 22, (label ? 74 : 30) + 22); } }
  if (label) { x.fillStyle = '#173f9e'; x.font = '800 46px "Baloo 2", sans-serif'; x.fillText(label, w / 2, 42); }
  if (crossSun) { const cx = 30 + 6 * bw + bw / 2, cy = h / 2 + 10; x.strokeStyle = '#e11d48'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 34, cy - 34); x.lineTo(cx + 34, cy + 34); x.moveTo(cx + 34, cy - 34); x.lineTo(cx - 34, cy + 34); x.stroke(); }
}

/* ---------- walk cycle for a rigged kid ---------- */
function walker(k) { let ph = 0, on = false;
  return { set(v) { on = v; if (!v) { k.setPose('rest', .25); k.rig.position.y = 0; } },
    get on() { return on; },
    step(dt) { if (!on) return; ph += dt * 8.5; const s = Math.sin(ph), B = k.bones;
      B.thighL.rotation.set(s * .55, 0, 0); B.thighR.rotation.set(-s * .55, 0, 0); B.kneeL.rotation.set(Math.max(0, -s) * .8, 0, 0); B.kneeR.rotation.set(Math.max(0, s) * .8, 0, 0);
      B.armL.rotation.set(-s * .5, 0, .08); B.armR.rotation.set(s * .5, 0, -.08); B.elbowL.rotation.set(-.35, 0, 0); B.elbowR.rotation.set(-.35, 0, 0); k.rig.position.y = Math.abs(Math.cos(ph)) * .035; } }; }
function walkTo(k, w, to, dur, done) { const g = G(), from = k.root.position.clone(); k.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); w.set(true);
  if (!g) { k.root.position.copy(to); w.set(false); done && done(); return; }
  kill(k.root.position); g.to(k.root.position, { x: to.x, z: to.z, duration: dur, ease: 'none', onComplete: () => { w.set(false); done && done(); } }); }

/* ---------- props ---------- */
function makeBike(color) { const g = new THREE.Group(), fr = phy(color, { roughness: .3, clearcoat: .8, metalness: .3 }), dark = std('#111827', { roughness: .6 }), steel = std('#cbd5e1', { metalness: .9, roughness: .25 });
  for (const x of [-.42, .42]) { add(g, new THREE.TorusGeometry(.28, .03, 10, 36), dark, [x, .3, 0]); add(g, new THREE.TorusGeometry(.26, .006, 6, 30), steel, [x, .3, 0]);
    for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(.004, .004, .5, 4), steel, [x, .3, 0], [0, 0, i * Math.PI / 6]); }
  const tube = (a, b, r = .022) => { const d = new THREE.Vector3().subVectors(b, a), m = add(g, new THREE.CylinderGeometry(r, r, d.length(), 10), fr); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  const P = { rear: V(-.42, .3, 0), crank: V(0, .28, 0), seat: V(-.1, .7, 0), head: V(.32, .72, 0), front: V(.42, .3, 0) };
  tube(P.rear, P.crank); tube(P.crank, P.seat); tube(P.seat, P.rear, .016); tube(P.seat, P.head); tube(P.crank, P.head); tube(P.head, P.front, .018);
  box(g, .2, .05, .09, dark, [-.12, .76, 0], [0, 0, 0], .02); add(g, new THREE.CylinderGeometry(.015, .015, .44, 8), steel, [.34, .86, 0], [Math.PI / 2, 0, 0]);
  for (const z of [-.22, .22]) add(g, new THREE.CylinderGeometry(.022, .022, .1, 8), dark, [.34, .86, z], [Math.PI / 2, 0, 0]);
  add(g, new THREE.TorusGeometry(.06, .012, 8, 18), steel, [0, .28, .03]); return g; }
function makeEnvelope() { const g = new THREE.Group(), pap = std('#fef3c7', { roughness: .8, side: THREE.DoubleSide });
  box(g, .26, .006, .17, pap, [0, 0, 0], [0, 0, 0], .002);
  const flap = new THREE.Shape([new THREE.Vector2(-.13, 0), new THREE.Vector2(.13, 0), new THREE.Vector2(0, -.1)]);
  add(g, new THREE.ShapeGeometry(flap), std('#fde68a', { side: THREE.DoubleSide }), [0, .005, -.085], [-Math.PI / 2, 0, 0]);
  add(g, new THREE.CircleGeometry(.022, 18), std('#dc2626'), [0, .006, 0], [-Math.PI / 2, 0, 0]);
  g.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return g; }

/* ======================================================================================= */
export const TENSE_SCENES = {
  stage: SCENES.stage,

  /* ---------- she works from 9 to 5 every day ---------- */
  classroom: wrap(MAY2_SCENES.classroom, (S) => {
    const sc = S.scene, T = S.teacher; let hour = 9, lit = 0;
    const board = canvasPlane(sc, 2.7, 1.2, 1024, (x, w, h) => {
      x.fillStyle = '#14532d'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a16207'; x.lineWidth = 22; x.strokeRect(0, 0, w, h);
      drawClock(x, 200, h / 2 + 6, 150, hour);
      x.fillStyle = '#f8fafc'; x.font = '800 64px "Baloo 2", sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('9:00 → 5:00', 400, 96);
      const bw = 82; for (let i = 0; i < 7; i++) { const on = i < lit && i < 5, X = 396 + i * (bw + 8), Y = 190;
        x.fillStyle = on ? '#3b82f6' : (i > 4 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.22)'); rr(x, X, Y, bw, 150, 18); x.fill();
        x.fillStyle = on ? '#fff' : 'rgba(255,255,255,.75)'; x.font = '800 34px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.fillText(DAYS[i], X + bw / 2, Y + 44);
        if (on) { x.font = '800 54px sans-serif'; x.fillStyle = '#facc15'; x.fillText('✓', X + bw / 2, Y + 108); } }
      x.textAlign = 'left'; x.fillStyle = '#fde68a'; x.font = '700 44px "Baloo 2", sans-serif'; x.fillText('every day 🔁', 400, h - 50);
    }, [-1.6, 1.75, -3.42]);
    const say = bubbles(sc), burst = bursts(sc);
    S.cams.work = { pos: V(1.2, 1.55, 1.5), tgt: V(-.75, 1.4, -3.0), fov: 44, shift: .17 };
    chain(S, {
      mode() { say.clear(); hour = 9; lit = 0; board.redraw(); T.root.position.set(.55, 0, -2.25); T.root.rotation.y = -.3; T.setPose('rest'); T.lookAt(S.kids[0].head); },
      react() { const g = G(); T.lookAt(board.mesh); T.act('point'); sfx('bell');
        const st = { h: 9 }; if (!g) { hour = 17; lit = 5; board.redraw(); return; }
        const tl = g.timeline();
        for (let d = 0; d < 5; d++) tl.call(() => { st.h = 9; }).to(st, { h: 17, duration: .75, ease: 'power1.inOut', onUpdate: () => { hour = st.h; board.redraw(); } })
          .call(() => { lit = d + 1; board.redraw(); sfx('tap'); burst(V(-1.6 + (-.32 + d * .17) * 1, 1.6, -3.3), '#60a5fa', 8, { spread: .15, up: .3 }); });
        tl.call(() => { T.act('nod'); say(T, 'I work every day!', 2.6, { dx: -.2 }); S.kids.forEach(k => k.act('clap')); });
      }
    });
  }),

  /* ---------- George isn't sleeping at the moment ---------- */
  bedEmpty: wrap(SCENES.bed, (S) => {
    const sc = S.scene; const kate = sc.getObjectByName('kate'); if (kate) kate.visible = false;
    sc.traverse(o => { if (o.isSprite && o.material.map && o.material.map.image && o.material.map.image.width === 128 && o.material.map.image.height === 128) o.visible = false; });   // no Zzz
    const q = signSprite(sc, .55, .55, 256, (x, w, h) => { x.fillStyle = '#f97316'; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 190px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', w / 2, h / 2 + 12); });
    q.position.set(-1.1, 1.45, -2.0);
    const tick = signSprite(sc, 1.5, .5, 600, (x, w, h) => { x.fillStyle = '#e11d48'; rr(x, 6, 6, w - 12, h - 12, 60); x.fill(); x.fillStyle = '#fff'; x.font = '800 92px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🎬 cinema', w / 2, h / 2 + 6); });
    tick.position.set(-.9, 1.9, -2.2);
    S.cams.task = { pos: V(.3, 1.7, 1.2), tgt: V(-1.3, .95, -2.0), fov: 42, shift: .17 };
    chain(S, { mode() { q.visible = false; tick.visible = false; },
      update(dt, t) { if (q.visible) q.position.y = 1.45 + Math.sin(t * 3) * .05; },
      react() { q.pop(true); sfx('pop'); later(() => { q.pop(false); tick.pop(true); sfx('ding'); }, 1600); } });
  }),

  /* ---------- he is watching a film with his friends ---------- */
  cinema: wrap(recast({ sam: 'george', zoe: 'mia' }, MATCH_SCENES.cinema), (S) => {
    S.cams.task = { pos: V(1.2, 1.55, -5.2), tgt: V(1.0, 1.0, -1.0), fov: 42, shift: .17 };
    const leo = kid(S.scene, 'leo', [-3.6 + 6 * .9, .48 - .52 + .12, -1.65], Math.PI, 'sitHands');
    const rec = signSprite(S.scene, 1.1, .38, 512, (x, w, h) => { x.fillStyle = 'rgba(15,23,42,.85)'; rr(x, 4, 4, w - 8, h - 8, 50); x.fill(); x.fillStyle = '#ef4444'; x.beginPath(); x.arc(80, h / 2, 34, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = '800 92px "Baloo 2", sans-serif'; x.textBaseline = 'middle'; x.fillText('LIVE', 140, h / 2 + 6); });
    rec.position.set(.6, 2.1, -1.6);
    chain(S, { mode() { rec.visible = false; }, update(dt, t) { leo.update(dt, t); if (rec.visible) rec.material.opacity = .75 + .25 * Math.sin(t * 6); },
      react(base) { base(); rec.pop(true); later(() => leo.act('laugh'), 500); later(() => leo.act('clap'), 1800); } });
  }),

  /* ---------- 1 Jim usually walks to school · 8 they don't ride their bikes every day ---------- */
  street: wrap(MATCH_SCENES.bus, (S) => {
    const sc = S.scene, jim = S.leo, mia = S.mia, w = walker(jim), say = bubbles(sc);
    const week = signSprite(sc, 2.2, .7, 900, (x, W, Hh, lit) => drawWeek(x, W, Hh, lit || 0));
    const bikes = [makeBike('#ef4444'), makeBike('#0ea5e9')]; bikes.forEach((b, i) => { b.position.set(5.3 + i * .25, 0, 2.6 + i * .55); b.rotation.y = .35; sc.add(b); });
    const rack = group(sc, [5.6, 0, 3.0], [0, .35, 0]); for (const z of [-.55, .55]) add(rack, new THREE.TorusGeometry(.3, .025, 8, 20, Math.PI), std('#94a3b8', { metalness: .8, roughness: .3 }), [0, 0, z], [0, Math.PI / 2, 0]);
    const lock = group(sc, [5.45, .32, 2.85]); add(lock, new THREE.TorusGeometry(.05, .012, 8, 16, Math.PI), std('#cbd5e1', { metalness: .9, roughness: .2 }), [0, .05, 0]); box(lock, .1, .08, .04, phy('#facc15', { metalness: .6, roughness: .3 }), [0, 0, 0], [0, 0, 0], .01);
    lock.traverse(m => { if (m.isMesh) m.userData.keep = true; });
    let mode = 'walk';
    S.cams.walk = { pos: V(5.4, 1.7, 8.4), tgt: V(2.6, 1.15, 1.8), fov: 42, shift: .17 };
    S.cams.bikes = { pos: V(8.4, 2.0, 9.6), tgt: V(2.6, 1.1, .8), fov: 42, shift: .17 };
    chain(S, {
      mode(m) { mode = m === 'bikes' ? 'bikes' : m === 'walk' ? 'walk' : mode; say.clear(); kill(jim.root.position); w.set(false); week.visible = false;
        if (mode === 'walk') { jim.root.position.set(6.6, 0, 3.4); jim.root.rotation.y = -Math.PI / 2; mia.lookAt(jim.head); jim.lookAt(null); }
        else { jim.root.position.set(4.3, 0, 2.2); jim.root.rotation.y = .9; jim.lookAt(mia.head); mia.lookAt(jim.head); }
        mia.setPose({ thighL: [-1.52, .08, .04], thighR: [-1.52, -.08, -.04], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], footL: [.05, 0, 0], footR: [.05, 0, 0], armL: [-.12, 0, .34], elbowL: [-.3, 0, 0], handL: [-.5, 0, 0], armR: [-.12, 0, -.34], elbowR: [-.3, 0, 0], handR: [-.5, 0, 0] }); mia.root.position.set(2.85, .5 - .52 + .08, 2.3); mia.root.rotation.y = 0;
        bikes.forEach(b => b.visible = mode === 'bikes'); rack.visible = lock.visible = mode === 'bikes'; },
      update(dt) { w.step(dt); if (week.visible) { const h = jim.head.getWorldPosition(V(0, 0, 0)); week.position.set(h.x, h.y + .85, h.z); } },
      react(base) {
        if (mode === 'walk') { week.userData.redraw(0); week.pop(true); sfx('whoosh');
          walkTo(jim, w, V(1.2, 0, 3.6), 4.6, () => { jim.root.rotation.y = Math.PI; jim.act('wave', { side: 'L' }); later(() => { week.pop(false); }, 1600); });
          for (let d = 1; d <= 5; d++) later(() => { week.userData.redraw(d); sfx('tap'); }, d * 820);
          later(() => mia.act('wave'), 600); }
        else { base(); later(() => { mia.act('point'); say(mia, 'Not today! Bus!', 2.6, { dx: -.2, k: 1.8 }); }, 900); later(() => { jim.act('cheer'); }, 3600); }
      } });
  }),

  /* ---------- 2 we do our homework in the afternoon ---------- */
  homework: wrap(recast({ max: 'chris' }, MATCH_SCENES.homework), (S) => {
    const sc = S.scene, anna = kid(sc, 'anna', [2.2, 0, -2.05], -1.1);
    const book = new THREE.Group(); box(book, .2, .26, .03, std('#16a34a'), [0, 0, 0], [0, 0, 0], .01); book.traverse(m => m.userData.keep = true);
    anna.attach(book, 'R', [0, -.09, .07], [-.3, 0, 0]); anna.setPose('holdR'); anna.lookAt(S.max.head);
    const say = bubbles(sc);
    S.cams.task = { pos: V(1.0, 1.65, 2.2), tgt: V(.7, 1.0, -2.0), fov: 42, shift: .17 };
    chain(S, { mode() { say.clear(); anna.setPose('holdR'); anna.lookAt(S.max.head); }, update(dt, t) { anna.update(dt, t); },
      react(base) { base(); later(() => { anna.act('nod'); say(anna, 'We do it together!', 2.4, { dx: -.4 }); }, 700); later(() => anna.act('clap'), 2400); } });
  }),

  /* ---------- 3 Can you see David? He is playing soccer ---------- */
  soccer: wrap(SCENES.ball, (S) => {
    const sc = S.scene, david = kid(sc, 'david', [-1.3, 0, -3.0], .5), say = bubbles(sc), burst = bursts(sc), w = walker(david);
    let ball = null; sc.traverse(o => { if (!ball && o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs((o.geometry.parameters.radius || 0) - .11) < .001) ball = o; });
    S.rolling = true; let juggle = true, kickT = 0;
    const goalP = V(-3.75, .9, -6.1);
    S.cams.task = { pos: V(.6, 1.6, .4), tgt: V(-2.4, .9, -4.4), fov: 44, shift: .17 };
    sc.traverse(o => { if (o.name === 'sam' || o.name === 'zoe') o.visible = false; });
    chain(S, {
      mode() { say.clear(); S.rolling = true; juggle = true; kill(ball.position); david.root.position.set(-1.3, 0, -3.0); david.root.rotation.y = .5; david.setPose('rest'); w.set(false); },
      update(dt, t) { david.update(dt, t); w.step(dt);
        if (juggle && ball) { const ph = (t * 2.6) % 1, foot = david.bones.footR ? david.bones.footR.getWorldPosition(V(0, 0, 0)) : david.root.position.clone();
          david.bones.thighR.rotation.x = -Math.max(0, Math.sin(ph * Math.PI * 2)) * .55; david.bones.kneeR.rotation.x = Math.max(0, Math.sin(ph * Math.PI * 2)) * .3;
          ball.position.set(foot.x, .3 + Math.sin(ph * Math.PI) * .6, foot.z); ball.rotation.x += dt * 6; } },
      react() { const g = G(); juggle = false; if (!g || !ball) return; david.setPose('rest', .2);
        kill(ball.position); g.to(ball.position, { y: .11, duration: .35, ease: 'bounce.out' }); g.to(david.root.rotation, { y: -2.47, duration: .35 });
        later(() => { david.setPose({ thighR: [.6, 0, 0], kneeR: [.9, 0, 0], armL: [-.6, 0, .4], armR: [.5, 0, -.3] }, .15); }, 450);
        later(() => { david.setPose({ thighR: [-1.1, 0, 0], kneeR: [.1, 0, 0], armL: [.5, 0, .4], armR: [-.6, 0, -.3] }, .12); sfx('bonk');
          const from = ball.position.clone(), p = { k: 0 }; g.to(p, { k: 1, duration: .75, ease: 'power1.out', onUpdate: () => { ball.position.lerpVectors(from, goalP, p.k); ball.position.y += Math.sin(p.k * Math.PI) * .9; ball.rotation.x -= .4; },
            onComplete: () => { burst(goalP, '#facc15', 26, { spread: 1, up: 1.2 }); burst(goalP, '#ffffff', 16, { spread: .8, up: 1 }); sfx('ching'); g.to(ball.position, { y: .11, duration: .6, ease: 'bounce.out' }); } }); }, 650);
        later(() => { david.setPose('rest', .3); david.act('cheer'); say(david, 'GOAL!', 2.4, { dx: -.1, k: 1.2 }); }, 1500);
      } });
  }),

  /* ---------- 4 Do you watch TV every night? ---------- */
  tv: wrap(SCENES.tv, (S) => {
    const sc = S.scene, say = bubbles(sc); let sam = null; sc.traverse(o => { if (o.name === 'sam') sam = o; });
    const head = sam ? (sam.getObjectByName('head') || sam) : null, hdy = head && head !== sam ? .42 : 1.45;
    chain(S, { mode() { say.clear(); }, react(base) { base(); if (head) later(() => say(head, 'Yes, we do!', 2.6, { dx: -.1, dy: hdy }), 900); } });
  }),

  /* ---------- 5 Tom is writing a letter now ---------- */
  letter: wrap(recast({ max: 'tom' }, MATCH_SCENES.homework), (S) => {
    const sc = S.scene, tom = S.max, env = makeEnvelope(), burst = bursts(sc), say = bubbles(sc); sc.add(env);
    const sheet = canvasPlane(sc, .3, .38, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e3a8a'; x.font = 'italic 30px "Playpen Sans", sans-serif'; x.fillText('Dear Granny,', 18, 52);
      x.strokeStyle = '#93c5fd'; x.lineWidth = 2; for (let y = 90; y < h; y += 34) { x.beginPath(); x.moveTo(14, y); x.lineTo(w - 14, y); x.stroke(); } x.fillStyle = '#1e3a8a'; for (let i = 0; i < 5; i++) x.fillRect(18, 80 + i * 34, 80 + (i * 53) % 120, 5); },
      [.95, .845, -1.55], [-Math.PI / 2, 0, -.1], false);
    S.cams.task = { pos: V(.6, 1.6, 1.5), tgt: V(.55, .95, -2.0), fov: 40, shift: .17 };
    chain(S, { mode() { say.clear(); kill(env.position); kill(env.rotation); kill(env.scale); env.position.set(.6, .81, -1.32); env.rotation.set(0, -.3, 0); env.scale.setScalar(1); env.visible = true; sheet.mesh.visible = true; sheet.mesh.position.set(.95, .845, -1.55); sheet.mesh.scale.setScalar(1); },
      react(base) { const g = G(); base(); if (!g) return;
        g.to(sheet.mesh.position, { x: .6, y: .83, z: -1.32, duration: .6, delay: .4, ease: 'power2.inOut' }); g.to(sheet.mesh.scale, { x: .5, y: .5, z: .5, duration: .6, delay: .4 });
        later(() => { sheet.mesh.visible = false; sfx('pop'); g.to(env.rotation, { y: 6.6, x: -.6, duration: 1.6, ease: 'power2.inOut' }); g.to(env.position, { y: 1.5, duration: .6, ease: 'power2.out' }); }, 1100);
        later(() => { sfx('whoosh'); g.to(env.position, { x: -1.9, y: 1.9, z: -3.6, duration: 1.3, ease: 'power1.in' }); g.to(env.scale, { x: .4, y: .4, z: .4, duration: 1.3 }); }, 1800);
        later(() => { burst(V(-1.9, 1.9, -3.2), '#fde68a', 22, { spread: .6, up: .6 }); env.visible = false; say(tom, 'Bye, letter!', 2.2, { dx: -.3 }); }, 3150); } });
  }),

  /* ---------- 6 Mark never goes to the park on Sundays ---------- */
  home: wrap(MAY2_SCENES.home, (S) => {
    let stamp = false;
    const cal = canvasPlane(S.scene, .78, .9, 512, (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#dc2626'; x.fillRect(0, 0, w, 150); x.fillStyle = '#fff'; x.font = '800 84px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SUNDAY', w / 2, 80);
      x.fillStyle = '#1e293b'; x.font = '800 230px "Baloo 2", sans-serif'; x.fillText('7', w / 2, 330); x.font = '700 44px "Baloo 2", sans-serif'; x.fillStyle = '#64748b'; x.fillText('🌳 park?', w / 2, 500);
      for (const xx of [60, w - 60]) { x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(xx, 22, 14, 0, 7); x.fill(); }
      if (stamp) { x.save(); x.translate(w / 2, 400); x.rotate(-.3); x.strokeStyle = '#e11d48'; x.lineWidth = 14; rr(x, -200, -70, 400, 140, 26); x.stroke(); x.fillStyle = '#e11d48'; x.font = '900 104px "Baloo 2", sans-serif'; x.fillText('NEVER', 0, 8); x.restore(); }
    }, [-.95, 1.85, -3.4], [0, 0, 0], false);
    chain(S, { mode() { stamp = false; cal.redraw(); },
      react(base) { base(); later(() => { stamp = true; cal.redraw(); sfx('knock'); const g = G(); g && g.fromTo(cal.mesh.scale, { x: 1.25, y: 1.25 }, { x: 1, y: 1, duration: .4, ease: 'back.out(3)' }); }, 2200); } });
  }),

  /* ---------- 7 Where are the children? Are they sleeping? ---------- */
  sleep: wrap(SCENES.bed, (S) => {
    const sc = S.scene, tom = kid(sc, 'tom', [0, 0, 0], 0, 'lie'); tom.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0))); tom.root.position.set(.2, .33, -.55); tom.sleep(true); tom.state.lockNeck = true; tom.bones.neck.rotation.set(0, -.2, .1);
    const bag = add(sc, new THREE.CapsuleGeometry(.25, .5, 8, 20), phy('#16a34a', { roughness: .8, sheen: .8 }), [-.2, .25, -.55], [0, 0, Math.PI / 2], [1, 1, 1.18]); bag.userData.keep = true;
    add(sc, new THREE.BoxGeometry(.42, .06, .5), phy('#ffffff', { roughness: .9 }), [-1.05, .04, -.55], [0, 0, 0]);
    const say = bubbles(sc), zt = signSprite(sc, .5, .5, 128, (x) => { x.fillStyle = '#e0e7ff'; x.font = 'bold 110px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', 64, 64); });
    S.cams.task = { pos: V(.9, 2.7, 3.4), tgt: V(-.9, .4, -1.0), fov: 46, shift: .17 };
    chain(S, { mode() { say.clear(); zt.visible = false; }, update(dt, t) { tom.update(dt, t); bag.scale.x = 1 + .04 * Math.sin(t * 1.5);
        if (zt.visible) { const f = (t * .35) % 1; zt.position.set(-1.0 + f * .3, .5 + f * .9, -.55); zt.material.opacity = Math.sin(f * Math.PI); } },
      react(base) { base(); zt.pop(true); sfx('sigh'); later(() => say(tom.head, 'Zzz… shhh!', 2.4, { dy: .3, k: 1.3 }), 900); } });
  })
};

/* shared with the zoo deck (zoo-scenes.js) */
export { bubbles, bursts, signSprite, canvasPlane };
