/* "Translator's Corner" (ex. 10a) — a neon TV game show "TRANSLATE IT!": a presenter with a microphone,
   a turntable where every phrase comes alive as a little 3D scene, a scoreboard that counts the right answers. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, GLOW, textTex, clockTex, std, phy, emis, add, box, group, kid, shaft } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));

/* ---------- speech bubbles + sparkles ---------- */
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
const BUB = new Map();
function bubbleSprite(text, bg = '#ffffff', ink = '#1e1b4b') {
  const key = text + bg; if (BUB.has(key)) return BUB.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '800 58px "Baloo 2", Nunito, system-ui, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = 112; c.width = w; c.height = h + 36; x.font = F;
  x.fillStyle = 'rgba(15,23,42,.3)'; rr(x, 8, 10, w - 12, h - 8, 46); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 46); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0017; s.userData.sy = c.height * .0017; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .4), h.z + (o.dz ?? 0));
    if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return s; }
    g.killTweensOf(s.scale); s.scale.set(.001, .001, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .35, ease: 'back.out(2)' });
    later(() => g.to(s.scale, { x: .001, y: .001, duration: .25, onComplete: () => { s.visible = false; live.delete(s); } }), dur * 1000); return s; };
  say.clear = () => { live.forEach(s => { kill(s.scale); s.visible = false; }); live.clear(); }; return say; }
function bursts(sc, n = 90) {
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
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c, draw }; return t; }
const basic = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, toneMapped: false }, o));
const word = (txt, col = '#ffffff', size = 160) => canvasTex(512, 256, (x, w, h) => { x.font = `900 ${size}px "Baloo 2", Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.strokeStyle = '#1e1b4b'; x.strokeText(txt, w / 2, h / 2); x.fillStyle = col; x.fillText(txt, w / 2, h / 2); });
const sprite = (t, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.scale.set(s * 2, s, 1); return m; };

/* ======================================================================================= */
export const GS_SCENES = {
  studio(world) {
    setSeed(1010); const sc = new THREE.Scene(); sc.background = new THREE.Color('#0b0730'); sc.environment = world.roomEnv; sc.environmentIntensity = .35;
    /* ---- the studio: glossy floor with neon rings, LED wall, light towers, a truss with lamps ---- */
    add(sc, new THREE.CircleGeometry(16, 64), phy('#1e1b4b', { roughness: .22, clearcoat: 1, clearcoatRoughness: .12 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
    for (const [r, c] of [[1.15, '#f0abfc'], [2.1, '#67e8f9'], [3.2, '#fde047'], [4.4, '#f0abfc']]) add(sc, new THREE.RingGeometry(r, r + .045, 120), emis(c, 1.1), [.75, .004, 0], [-Math.PI / 2, 0, 0], null, false);
    const led = canvasTex(2048, 1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#312e81'); g.addColorStop(.5, '#7e22ce'); g.addColorStop(1, '#be185d'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < w; i += 24) for (let j = 0; j < h; j += 24) x.fillRect(i, j, 10, 10);
      for (let i = 0; i < 60; i++) { x.fillStyle = ['#fde047', '#67e8f9', '#f0abfc', '#ffffff'][i % 4]; x.font = `${30 + (i * 37) % 50}px sans-serif`; x.fillText('★', (i * 397) % w, (i * 211) % h); }
      x.textAlign = 'center'; x.font = '900 230px "Baloo 2", sans-serif'; x.lineWidth = 22; x.strokeStyle = '#1e1b4b'; x.strokeText('TRANSLATE IT!', w * .62, h * .42); x.fillStyle = '#fde047'; x.shadowColor = '#fde047'; x.shadowBlur = 40; x.fillText('TRANSLATE IT!', w * .62, h * .42);
      x.shadowBlur = 0; x.font = '800 90px "Baloo 2", sans-serif'; x.fillStyle = '#ffffff'; x.fillText('🇷🇺  →  🇬🇧', w * .62, h * .7); });
    add(sc, new THREE.PlaneGeometry(9, 4.5), basic(led, { color: '#b8b8c8' }), [.75, 2.75, -3.6], [0, 0, 0], null, false);
    box(sc, 9.3, .2, .25, std('#111827', { metalness: .7, roughness: .3 }), [.75, 5.05, -3.55]); box(sc, 9.3, .2, .25, std('#111827', { metalness: .7, roughness: .3 }), [.75, .45, -3.55]);
    const COL = ['#f0abfc', '#67e8f9', '#fde047', '#86efac', '#fb7185'];
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) box(sc, .55, .22, .35, emis(COL[(i + (s > 0 ? 2 : 0)) % 5], 1.1), [.75 + s * 5.1, .3 + i * .45, -2.7], [0, 0, 0], .05);
    box(sc, 12, .14, .14, std('#334155', { metalness: .8, roughness: .3 }), [.75, 5.4, -.5]); box(sc, 12, .14, .14, std('#334155', { metalness: .8, roughness: .3 }), [.75, 5.4, 1.2]);
    const lamps = [];
    for (let i = 0; i < 7; i++) { const x = -2.6 + i * 1.12, c = COL[i % 5]; const l = group(sc, [x, 5.2, .35]); add(l, new THREE.CylinderGeometry(.14, .2, .3, 18), std('#111827', { metalness: .6 }), [0, 0, 0]); add(l, new THREE.CircleGeometry(.16, 18), emis(c, 3), [0, -.16, 0], [Math.PI / 2, 0, 0], null, false); lamps.push([x, c]); }
    // audience steps on the left (dark seats with tiny lights)
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { box(sc, .5, .45, .45, phy('#7f1d1d', { roughness: .6 }), [-4.4 + i * .6, .22 + r * .25, 2.2 + r * .7], [0, .5, 0], .08); }
    // the turntable
    const TX = .75;
    add(sc, new THREE.CylinderGeometry(.82, .9, .22, 64), phy('#4c1d95', { roughness: .25, clearcoat: 1 }), [TX, .11, 0]);
    add(sc, new THREE.TorusGeometry(.86, .025, 10, 96), emis('#f0abfc', 1.6), [TX, .2, 0], [Math.PI / 2, 0, 0], null, false);
    add(sc, new THREE.TorusGeometry(.9, .02, 10, 96), emis('#67e8f9', 1.6), [TX, .02, 0], [Math.PI / 2, 0, 0], null, false);
    // presenter's podium
    box(sc, .7, 1.0, .45, phy('#1e1b4b', { roughness: .3, clearcoat: 1 }), [2.75, .5, -.55], [0, -.35, 0], .06);
    add(sc, new THREE.PlaneGeometry(.6, .5), basic(canvasTex(256, 220, (x, w, h) => { x.fillStyle = '#7e22ce'; x.fillRect(0, 0, w, h); x.font = '900 120px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🎤', w / 2, h / 2); })), [2.83, .6, -.32], [0, -.35, 0], null, false);
    mergeStatic(sc);
    if (!LOW) lamps.forEach(([x, c], i) => { if (i % 2) return; const m = shaft(c, .14, .9, 5, .04); m.position.set(x, 2.7, .35); m.rotation.z = (x - TX) * .08; sc.add(m); });

    /* ---- light ---- */
    sc.add(new THREE.HemisphereLight('#c4b5fd', '#1e1b4b', .55));
    const spot = new THREE.SpotLight('#fff4e0', 26, 14, .42, .5, 1.4); spot.position.set(TX + .6, 5.2, 3.0); spot.target.position.set(TX, .6, 0); spot.castShadow = true; spot.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); spot.shadow.bias = -.0004; sc.add(spot, spot.target);
    const fill = new THREE.DirectionalLight('#e0e7ff', .8); fill.position.set(1, 3, 8); sc.add(fill);
    const pm = new THREE.PointLight('#e879f9', 5, 9, 1.6); pm.position.set(-2.5, 2.4, .5); const pc = new THREE.PointLight('#22d3ee', 5, 9, 1.6); pc.position.set(4.2, 2.4, .5); sc.add(pm, pc);

    /* ---- scoreboard ---- */
    let SC = 0, TOT = 10;
    const board = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#020617'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fde047'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12);
      x.textAlign = 'center'; x.fillStyle = '#67e8f9'; x.font = '800 54px "Baloo 2", sans-serif'; x.fillText('SCORE', w / 2, 70); x.fillStyle = '#fde047'; x.shadowColor = '#fde047'; x.shadowBlur = 24; x.font = '900 120px "Baloo 2", sans-serif'; x.fillText(`${SC} / ${TOT}`, w / 2, 200); });
    const boardMesh = add(sc, new THREE.PlaneGeometry(1.5, .75), basic(board), [2.45, 2.85, -2.2], [0, -.3, 0], null, false);
    box(sc, 1.62, .87, .06, std('#111827', { metalness: .6 }), [2.47, 2.85, -2.24], [0, -.3, 0], .03).userData.keep = true;
    function setScore(n) { SC = n; const t = board, c = t.userData.c; t.userData.draw(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; const g = G(); g && g.fromTo(boardMesh.scale, { x: 1.15, y: 1.15 }, { x: 1, y: 1, duration: .5, ease: 'back.out(3)' }); }

    /* ---- presenter ---- */
    const host = kid(sc, 'anna', [2.0, 0, .35], -.55); host.root.scale.setScalar(1.2);
    const mic = new THREE.Group(); add(mic, new THREE.CylinderGeometry(.014, .011, .16, 10), std('#111827'), [0, 0, 0]); add(mic, new THREE.SphereGeometry(.032, 14, 10), std('#9ca3af', { metalness: .8, roughness: .3 }), [0, .1, 0]); add(mic, new THREE.CylinderGeometry(.018, .018, .03, 12), emis('#f0abfc', 2), [0, .04, 0], [0, 0, 0], null, false);
    mic.traverse(m => m.userData.keep = true); host.attach(mic, 'L', [0, -.06, .03], [-1.2, 0, 0]);
    const MICPOSE = { armL: [-1.25, .2, .35], elbowL: [-1.7, 0, 0] };
    const say = bubbles(sc), burst = bursts(sc);
    const hostSay = (t, d = 2.4, o = {}) => say(host, t, d, Object.assign({ bg: '#fdf4ff', dy: .42, dx: -1.05 }, o));

    /* ---- the little scenes on the turntable ---- */
    const spin = group(sc, [TX, .22, 0]);
    const P = {};
    const mk = (k, build) => { const g = group(spin, [0, 0, 0]); g.visible = false; P[k] = g; build(g); g.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return g; };
    const W = o => o.getWorldPosition(V(0, 0, 0));
    // 1 daily routine — an alarm clock and the sun coming up
    mk('routine', g => { const body = group(g, [0, .55, 0]); add(body, new THREE.CylinderGeometry(.3, .3, .14, 40), phy('#ef4444', { roughness: .3, clearcoat: 1 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
      add(body, new THREE.CircleGeometry(.26, 40), std('#ffffff', { map: clockTex(7, 0) }), [0, 0, .072]);
      for (const s of [-1, 1]) { add(body, new THREE.SphereGeometry(.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), phy('#facc15', { metalness: .7, roughness: .25 }), [s * .18, .3, 0], [0, 0, -s * .5]); add(body, new THREE.CylinderGeometry(.02, .02, .2, 8), std('#111827'), [s * .16, -.3, 0], [0, 0, s * .4]); }
      add(body, new THREE.CylinderGeometry(.012, .012, .26, 8), std('#9ca3af', { metalness: .8 }), [0, .36, 0], [0, 0, Math.PI / 2]);
      const sun = add(g, new THREE.SphereGeometry(.16, 24, 16), emis('#fde047', 2.5), [-.45, .1, -.3], [0, 0, 0], null, false); sun.visible = false;
      g.userData = { body, sun, gag() { const t = G(); sfx('ring'); t && t.fromTo(body.rotation, { z: -.12 }, { z: .12, duration: .05, yoyo: true, repeat: 27, onComplete: () => { body.rotation.z = 0; } });
        for (let i = 0; i < 5; i++) later(() => burst(W(body).add(V(0, .3, .1)), ['#fde047', '#ffffff'], 6, { size: .06, spread: .25 }), i * 260);
        later(() => { sun.visible = true; t && t.fromTo(sun.position, { y: .05 }, { y: 1.05, duration: 1.2, ease: 'power2.out' }); burst(V(TX - .45, 1.4, -.3), '#fde047', 16, { ring: true, spread: .35, size: .07 }); }, 1500); } }; });
    // 2 do homework — books, a notebook, a busy pencil and an A+
    mk('homework', g => { const cs = ['#3b82f6', '#22c55e', '#f97316']; cs.forEach((c, i) => box(g, .62, .09, .44, phy(c, { roughness: .5 }), [0, .05 + i * .1, 0], [0, i * .12 - .1, 0], .02));
      const lines = canvasTex(256, 320, (x, w, h) => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#93c5fd'; x.lineWidth = 3; for (let y = 40; y < h; y += 28) { x.beginPath(); x.moveTo(10, y); x.lineTo(w - 10, y); x.stroke(); } x.strokeStyle = '#f87171'; x.beginPath(); x.moveTo(36, 0); x.lineTo(36, h); x.stroke(); x.fillStyle = '#1e3a8a'; x.font = '28px cursive'; x.fillText('Homework', 50, 30); });
      const nb = group(g, [0, .31, .02], [-.35, 0, 0]); for (const s of [-1, 1]) add(nb, new THREE.PlaneGeometry(.26, .34), std('#ffffff', { map: lines, side: THREE.DoubleSide }), [s * .135, .17, 0], [0, s * -.12, 0]);
      const pen = group(g, [.06, .5, .12], [0, 0, .7]); add(pen, new THREE.CylinderGeometry(.016, .016, .3, 6), phy('#facc15'), [0, 0, 0]); add(pen, new THREE.ConeGeometry(.016, .05, 6), std('#f5d0a9'), [0, -.175, 0], [Math.PI, 0, 0]); add(pen, new THREE.CylinderGeometry(.017, .017, .04, 6), std('#f472b6'), [0, .16, 0]);
      const ap = add(g, new THREE.PlaneGeometry(.5, .25), basic(word('A+', '#ef4444', 200), { transparent: true, depthWrite: false }), [0, 1.0, .1], [0, 0, 0], [.01, .01, .01], false);
      g.userData = { gag() { const t = G(); sfx('scribble'); t && t.fromTo(pen.position, { x: -.02 }, { x: .14, duration: .12, yoyo: true, repeat: 11, ease: 'sine.inOut', onComplete: () => { pen.position.x = .06; } });
        later(() => { sfx('pop'); t && t.to(ap.scale, { x: 1, y: 1, z: 1, duration: .5, ease: 'back.out(3)' }); burst(V(TX, 1.25, .15), ['#fde047', '#f472b6'], 18, { ring: true, spread: .4, size: .07 }); }, 1500); } }; });
    // 3 take a shower — a bathtub, a shower head, water and bubbles
    const drops = [];
    mk('shower', g => { box(g, .95, .34, .52, phy('#ffffff', { roughness: .15, clearcoat: 1 }), [0, .2, 0], [0, 0, 0], .12); add(g, new THREE.PlaneGeometry(.82, .4), phy('#7dd3fc', { roughness: .05, transparent: true, opacity: .85 }), [0, .36, 0], [-Math.PI / 2, 0, 0], null, false);
      for (let i = 0; i < 9; i++) add(g, new THREE.SphereGeometry(.07 + (i % 3) * .02, 12, 10), phy('#ffffff', { roughness: .1, transparent: true, opacity: .9 }), [rnd(-.3, .3), .38, rnd(-.15, .15)], [0, 0, 0], null, false);
      const chrome = std('#e5e7eb', { metalness: 1, roughness: .2 }); add(g, new THREE.CylinderGeometry(.025, .025, 1.1, 10), chrome, [.42, .9, -.2]); add(g, new THREE.CylinderGeometry(.025, .025, .3, 10), chrome, [.28, 1.44, -.2], [0, 0, Math.PI / 2]);
      add(g, new THREE.ConeGeometry(.12, .1, 20, 1, true), chrome, [.12, 1.38, -.2], [Math.PI, 0, 0]);
      const duck = group(g, [-.22, .38, .05]); const y = phy('#facc15', { clearcoat: 1, roughness: .3 }); add(duck, new THREE.SphereGeometry(.07, 14, 10), y, [0, .03, 0], [0, 0, 0], [1.25, .8, 1]); add(duck, new THREE.SphereGeometry(.045, 14, 10), y, [.05, .09, 0]); add(duck, new THREE.ConeGeometry(.018, .04, 8), std('#f97316'), [.1, .088, 0], [0, 0, -Math.PI / 2]);
      duck.rotation.y = -1.2;
      for (let i = 0; i < 26; i++) { const d = add(g, new THREE.SphereGeometry(.014, 6, 5), phy('#38bdf8', { roughness: .05, transparent: true, opacity: .9 }), [.12 + rnd(-.08, .08), 1.3, -.2 + rnd(-.08, .08)], [0, 0, 0], [1, 1.8, 1], false); d.visible = false; d.userData.ph = Math.random(); drops.push(d); }
      g.userData = { duck, water: 0, gag() { const t = G(); g.userData.water = 3.6; sfx('water'); for (let i = 0; i < 6; i++) later(() => burst(V(TX + rnd(-.3, .3), .65, rnd(-.1, .2)), '#e0f2fe', 5, { size: .07, up: .7, spread: .2, dur: 1.2 }), 400 + i * 380);
        t && t.to(duck.position, { y: .44, duration: .25, yoyo: true, repeat: 9 }); } }; });
    // 4 help around the house — a little house, a busy broom, sparkling clean
    mk('house', g => { box(g, .55, .42, .45, phy('#fde68a', { roughness: .6 }), [-.1, .21, 0], [0, 0, 0], .02); add(g, new THREE.ConeGeometry(.46, .3, 4), phy('#ef4444', { roughness: .5 }), [-.1, .57, 0], [0, Math.PI / 4, 0]);
      box(g, .12, .2, .02, std('#7c2d12'), [-.1, .1, .23], [0, 0, 0], .01); const wins = [-1, 1].map(s => add(g, new THREE.PlaneGeometry(.1, .1), new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#fde047', emissiveIntensity: 0 }), [-.1 + s * .16, .27, .226], [0, 0, 0], null, false));
      const broom = group(g, [.42, .0, .2], [0, 0, .25]); add(broom, new THREE.CylinderGeometry(.015, .015, .8, 8), std('#a16207'), [0, .5, 0]); add(broom, new THREE.ConeGeometry(.09, .22, 14), std('#facc15', { roughness: .9 }), [0, .1, 0]);
      add(g, new THREE.CylinderGeometry(.09, .07, .16, 18, 1, true), phy('#3b82f6', { side: THREE.DoubleSide }), [-.5, .08, .22]); add(g, new THREE.CircleGeometry(.08, 18), phy('#93c5fd'), [-.5, .13, .22], [-Math.PI / 2, 0, 0], null, false);
      g.userData = { gag() { const t = G(); sfx('sweep'); t && t.fromTo(broom.rotation, { z: -.15 }, { z: .5, duration: .22, yoyo: true, repeat: 7, ease: 'sine.inOut', onComplete: () => { broom.rotation.z = .25; } });
        for (let i = 0; i < 6; i++) later(() => burst(V(TX + .45, .3, .25), '#cbd5e1', 6, { size: .07, up: .3, spread: .2, dur: .8 }), i * 300);
        later(() => { wins.forEach(w => t && t.to(w.material, { emissiveIntensity: 2, duration: .4 })); burst(V(TX - .1, .9, .2), ['#f472b6', '#fde047', '#ffffff'], 22, { size: .07, spread: .5, up: .7 }); sfx('pop'); }, 1900); } }; });
    // 5 science fiction — a flying saucer with an alien, a beam lifts a book
    mk('scifi', g => { const ufo = group(g, [0, .95, 0]); add(ufo, new THREE.SphereGeometry(.45, 32, 16), phy('#cbd5e1', { metalness: .9, roughness: .2 }), [0, 0, 0], [0, 0, 0], [1, .22, 1]);
      add(ufo, new THREE.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), phy('#67e8f9', { transparent: true, opacity: .45, roughness: .05 }), [0, .06, 0]);
      const al = group(ufo, [0, .1, 0]); add(al, new THREE.SphereGeometry(.08, 16, 12), phy('#4ade80'), [0, 0, 0]); for (const s of [-1, 1]) { add(al, new THREE.SphereGeometry(.022, 8, 6), std('#111827'), [s * .03, .01, .07]); add(al, new THREE.CylinderGeometry(.004, .004, .06, 4), phy('#4ade80'), [s * .04, .09, 0], [0, 0, s * .4]); }
      const lights = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; lights.push(add(ufo, new THREE.SphereGeometry(.025, 8, 6), emis(['#f0abfc', '#fde047', '#67e8f9'][i % 3], 3), [Math.cos(a) * .4, -.01, Math.sin(a) * .4], [0, 0, 0], null, false)); }
      const beam = shaft('#a5f3fc', .12, .38, .85, .5); beam.position.set(0, .5, 0); beam.visible = false; g.add(beam);
      const book = group(g, [0, .02, 0]); box(book, .2, .05, .28, phy('#7c3aed'), [0, .025, 0], [0, 0, 0], .01); add(book, new THREE.PlaneGeometry(.16, .08), basic(word('SCI-FI', '#fde047', 110), { transparent: true }), [0, .052, 0], [-Math.PI / 2, 0, 0], null, false);
      g.userData = { ufo, lights, gag() { const t = G(); sfx('ufo'); beam.visible = true; t && t.to(book.position, { y: .72, duration: 1.4, ease: 'power1.inOut' }); t && t.to(book.rotation, { y: 6.3, duration: 1.4 });
        later(() => { book.visible = false; beam.visible = false; t && t.to(ufo.position, { x: .5, y: 1.35, duration: .35, yoyo: true, repeat: 3, ease: 'sine.inOut' }); burst(W(ufo), ['#67e8f9', '#f0abfc'], 20, { ring: true, spread: .6, size: .07 }); }, 1500); },
        reset() { beam.visible = false; book.visible = true; kill(book.position); kill(book.rotation); book.position.set(0, .02, 0); book.rotation.set(0, 0, 0); kill(ufo.position); ufo.position.set(0, .95, 0); } }; });
    // 6 boring comedy — a cinema screen, popcorn and lots of Zzz
    const zz = [];
    mk('comedy', g => { box(g, .95, .62, .06, std('#111827'), [0, .78, -.15], [0, 0, 0], .02);
      const scr1 = canvasTex(512, 320, (x, w, h) => { x.fillStyle = '#1e293b'; x.fillRect(0, 0, w, h); x.font = '150px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🤡', w / 2, h * .42); x.font = '800 54px "Baloo 2", sans-serif'; x.fillStyle = '#e2e8f0'; x.fillText('ha… ha…', w / 2, h * .86); });
      const scr2 = canvasTex(512, 320, (x, w, h) => { x.fillStyle = '#1e293b'; x.fillRect(0, 0, w, h); x.font = '150px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('😴', w / 2, h * .42); x.font = '800 54px "Baloo 2", sans-serif'; x.fillStyle = '#fde047'; x.fillText('THE END?', w / 2, h * .86); });
      const scr = add(g, new THREE.PlaneGeometry(.86, .54), basic(scr1), [0, .78, -.115], [0, 0, 0], null, false);
      box(g, .5, .32, .4, phy('#b91c1c', { roughness: .6 }), [0, .16, .35], [0, 0, 0], .06); box(g, .5, .45, .1, phy('#b91c1c', { roughness: .6 }), [0, .42, .52], [0, 0, 0], .05);
      const pop = group(g, [.38, 0, .3]); add(pop, new THREE.CylinderGeometry(.09, .07, .22, 16), std('#ffffff', { map: canvasTex(128, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ef4444'; x.fillRect(i * 16, 0, 16, 64); } }) }), [0, .11, 0]);
      for (let i = 0; i < 10; i++) add(pop, new THREE.SphereGeometry(.03, 8, 6), std('#fef3c7'), [rnd(-.06, .06), .23 + rnd(0, .04), rnd(-.06, .06)]);
      for (let i = 0; i < 3; i++) { const z = sprite(word('Z', '#a5f3fc', 220), .16 + i * .05); z.visible = false; g.add(z); zz.push(z); }
      g.userData = { gag() { const t = G(); scr.material.map = scr2; scr.material.needsUpdate = true; sfx('snore');
        for (let k = 0; k < 2; k++) zz.forEach((z, i) => later(() => { z.visible = true; z.position.set(.1 + i * .08, .55, .4); z.material.opacity = 1; t && t.to(z.position, { x: .35 + i * .12, y: 1.25 + i * .12, duration: 1.4, ease: 'sine.out' }); t && t.to(z.material, { opacity: 0, duration: 1.4, ease: 'power2.in' }); }, k * 1500 + i * 350)); },
        reset() { scr.material.map = scr1; scr.material.needsUpdate = true; zz.forEach(z => { kill(z.position); kill(z.material); z.visible = false; }); } }; });
    // 7 go camping — a tent, pine trees and a campfire
    const flames = [];
    mk('camping', g => { add(g, new THREE.ConeGeometry(.46, .62, 4), phy('#f97316', { roughness: .6 }), [-.18, .31, -.05], [0, Math.PI / 4, 0]); add(g, new THREE.PlaneGeometry(.22, .3), std('#7c2d12', { side: THREE.DoubleSide }), [-.18, .16, .27], [0, 0, 0], null, false);
      for (const [x, z, s] of [[-.55, -.35, 1], [.5, -.4, .8], [-.62, .15, .7]]) { const tr = group(g, [x, 0, z]); tr.scale.setScalar(s); add(tr, new THREE.CylinderGeometry(.03, .04, .2, 8), std('#7c4a22'), [0, .1, 0]); for (let i = 0; i < 3; i++) add(tr, new THREE.ConeGeometry(.2 - i * .05, .25, 10), std('#15803d', { roughness: .8 }), [0, .25 + i * .15, 0]); }
      const fire = group(g, [.35, 0, .3]); for (let i = 0; i < 3; i++) box(fire, .3, .05, .05, std('#78350f'), [0, .03, 0], [0, i * 1.05, 0], .02);
      for (let i = 0; i < 8; i++) add(fire, new THREE.SphereGeometry(.04, 8, 6), std('#78716c'), [Math.cos(i * .8) * .18, .02, Math.sin(i * .8) * .18]);
      [['#f97316', .09, .26], ['#facc15', .06, .2], ['#ef4444', .05, .16]].forEach(([c, r, h], i) => { const f = add(fire, new THREE.ConeGeometry(r, h, 10), emis(c, 3), [(i - 1) * .03, .06 + h / 2, 0], [0, 0, 0], null, false); f.userData.h = h; flames.push(f); });
      const fl = new THREE.PointLight('#fb923c', 0, 2.5, 1.6); fl.position.set(.35, .4, .3); g.add(fl);
      g.userData = { fl, gag() { const t = G(); sfx('crackle'); t && t.to(fire.scale, { x: 1.6, y: 1.9, z: 1.6, duration: .4, yoyo: true, repeat: 3 }); t && t.fromTo(fl, { intensity: 3 }, { intensity: 9, duration: .4, yoyo: true, repeat: 3 });
        for (let i = 0; i < 8; i++) later(() => burst(V(TX + .35, .5, .3), ['#fb923c', '#fde047'], 6, { size: .04, up: 1.1, spread: .15, dur: 1.1 }), i * 220); } }; });
    // 8 pocket money — a piggy bank and a rain of coins
    const coins = [];
    mk('money', g => { const pig = group(g, [0, 0, 0]), pink = phy('#f9a8d4', { roughness: .35, clearcoat: .8 });
      add(pig, new THREE.SphereGeometry(.3, 28, 20), pink, [0, .38, 0], [0, 0, 0], [1, .95, 1.25]); add(pig, new THREE.CylinderGeometry(.1, .1, .08, 20), pink, [0, .4, .38], [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) { add(pig, new THREE.SphereGeometry(.018, 8, 6), std('#9d174d'), [s * .035, .4, .425]); add(pig, new THREE.SphereGeometry(.03, 10, 8), std('#111827'), [s * .12, .5, .3]); add(pig, new THREE.ConeGeometry(.07, .12, 4), pink, [s * .16, .66, .18], [-.3, 0, s * .4]); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(pig, new THREE.CylinderGeometry(.05, .05, .14, 12), pink, [sx * .15, .07, sz * .2]);
      add(pig, new THREE.TorusGeometry(.04, .012, 6, 16, Math.PI * 1.5), pink, [0, .45, -.38]); box(pig, .14, .02, .04, std('#111827'), [0, .665, 0], [0, 0, 0], .005);
      for (let i = 0; i < 9; i++) { const c = add(g, new THREE.CylinderGeometry(.06, .06, .015, 20), phy('#facc15', { metalness: .9, roughness: .25 }), [0, 1.6, 0], [Math.PI / 2, 0, 0], null, false); c.visible = false; coins.push(c); }
      g.userData = { pig, gag() { const t = G(); coins.forEach((c, i) => later(() => { c.visible = true; c.position.set(rnd(-.05, .05), 1.55, 0); c.rotation.set(Math.PI / 2, 0, rnd(0, 3)); t && t.to(c.position, { y: .66, duration: .45, ease: 'power2.in', onComplete: () => { c.visible = false; sfx('coin'); burst(V(TX, .9, 0), '#fde047', 4, { size: .05, spread: .1, up: .2 }); } }); t && t.to(c.rotation, { y: 6, duration: .45 }); }, i * 250));
        later(() => { t && t.to(pig.position, { y: .18, duration: .2, yoyo: true, repeat: 3, ease: 'power2.out' }); burst(V(TX, 1.0, .2), ['#fde047', '#f472b6'], 18, { ring: true, spread: .45, size: .07 }); }, 2500); },
        reset() { coins.forEach(c => { kill(c.position); kill(c.rotation); c.visible = false; }); } }; });
    // 9 mobile phone — a big smartphone rings
    mk('phone', g => { const ph = group(g, [0, .62, 0], [-.12, 0, 0]); box(ph, .46, .86, .06, phy('#111827', { roughness: .2, clearcoat: 1 }), [0, 0, 0], [0, 0, 0], .06);
      const home = canvasTex(256, 480, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7c3aed'); gr.addColorStop(1, '#ec4899'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.font = '52px sans-serif'; ['📷', '🎵', '🎮', '💬', '📚', '🌦️', '🗺️', '⚽', '🍕'].forEach((e, i) => x.fillText(e, 22 + (i % 3) * 78, 110 + Math.floor(i / 3) * 90)); x.fillStyle = '#fff'; x.font = '800 44px "Baloo 2", sans-serif'; x.fillText('12:00', 70, 52); });
      const call = canvasTex(256, 480, (x, w, h) => { x.fillStyle = '#0f172a'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.font = '120px sans-serif'; x.fillText('👩', w / 2, 190); x.fillStyle = '#fff'; x.font = '800 46px "Baloo 2", sans-serif'; x.fillText('Mum', w / 2, 260); x.fillStyle = '#94a3b8'; x.font = '700 28px Nunito, sans-serif'; x.fillText('calling…', w / 2, 300); x.fillStyle = '#22c55e'; x.beginPath(); x.arc(w / 2, 400, 40, 0, 7); x.fill(); x.font = '44px sans-serif'; x.fillText('📞', w / 2, 416); });
      const scr = add(ph, new THREE.PlaneGeometry(.4, .76), basic(home), [0, 0, .032], [0, 0, 0], null, false);
      const rings = Array.from({ length: 3 }, () => { const r = add(g, new THREE.TorusGeometry(.4, .012, 8, 48), emis('#67e8f9', 3), [0, .62, 0], [0, 0, 0], null, false); r.visible = false; return r; });
      g.userData = { gag() { const t = G(); scr.material.map = call; scr.material.needsUpdate = true; sfx('phone'); t && t.fromTo(ph.position, { x: -.02 }, { x: .02, duration: .04, yoyo: true, repeat: 29, onComplete: () => { ph.position.x = 0; } });
        for (let k = 0; k < 2; k++) rings.forEach((r, i) => later(() => { r.visible = true; r.scale.setScalar(.6); r.material.opacity = 1; t && t.to(r.scale, { x: 1.8, y: 1.8, z: 1.8, duration: .9, onComplete: () => { r.visible = false; } }); }, k * 1100 + i * 300)); },
        reset() { scr.material.map = home; scr.material.needsUpdate = true; rings.forEach(r => { kill(r.scale); r.visible = false; }); } }; });
    // 10 exciting news — a spinning newspaper and fireworks
    mk('news', g => { const np = group(g, [0, .7, 0]);
      const paper = canvasTex(512, 380, (x, w, h) => { x.fillStyle = '#f8fafc'; x.fillRect(0, 0, w, h); x.fillStyle = '#111827'; x.font = '900 52px Georgia, serif'; x.textAlign = 'center'; x.fillText('THE DAILY NEWS', w / 2, 58); x.fillRect(20, 72, w - 40, 5);
        x.fillStyle = '#dc2626'; x.font = '900 96px "Baloo 2", sans-serif'; x.fillText('WOW!!!', w / 2, 168); x.fillStyle = '#111827'; x.font = '800 34px "Baloo 2", sans-serif'; x.fillText('Kids speak English', w / 2, 212); x.fillText('like superstars!', w / 2, 250);
        x.fillStyle = '#94a3b8'; for (let i = 0; i < 6; i++) { x.fillRect(30, 280 + i * 15, 200, 6); x.fillRect(w - 230, 280 + i * 15, 200, 6); } });
      box(np, .82, .62, .015, std('#ffffff', { map: paper }), [0, 0, 0], [0, 0, 0], .005);
      g.userData = { np, gag() { const t = G(); sfx('whoosh'); t && t.fromTo(np.rotation, { y: 0 }, { y: Math.PI * 4, duration: 1.1, ease: 'power2.out' }); t && t.fromTo(np.scale, { x: .3, y: .3, z: .3 }, { x: 1.15, y: 1.15, z: 1.15, duration: 1.1, ease: 'back.out(2)' });
        for (let i = 0; i < 5; i++) later(() => { sfx('firework'); burst(V(TX + rnd(-.9, .9), rnd(1.4, 2.1), rnd(-.4, .2)), [['#f472b6', '#fde047'], ['#67e8f9', '#ffffff'], ['#86efac', '#f0abfc']][i % 3], 22, { ring: true, spread: rnd(.3, .5), size: .07, dur: 1.1 }); }, 900 + i * 380); },
        reset() { kill(np.rotation); kill(np.scale); np.rotation.set(0, 0, 0); np.scale.setScalar(1); } }; });
    // the cup — cover and final
    mk('cup', g => { const gold = phy('#facc15', { metalness: 1, roughness: .2 }); add(g, new THREE.LatheGeometry(L2([[0, 0], [.22, 0], [.22, .06], [.07, .1], [.05, .32], [.08, .36], [.3, .52], [.32, .85], [.29, .86], [.27, .55], [0, .45]]), 48), gold, [0, 0, 0]);
      for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(.13, .025, 10, 24, Math.PI * 1.2), gold, [s * .32, .66, 0], [0, 0, s > 0 ? -1.2 : Math.PI + 1.2]);
      add(g, new THREE.PlaneGeometry(.26, .1), basic(word('No. 1', '#7c2d12', 150), { transparent: true }), [0, .17, .2], [-.1, 0, 0], null, false);
      g.userData = { gag() { for (let i = 0; i < 6; i++) later(() => { sfx('firework'); burst(V(TX + rnd(-1, 1), rnd(1.5, 2.2), rnd(-.4, .2)), [['#f472b6', '#fde047'], ['#67e8f9', '#ffffff']][i % 2], 22, { ring: true, spread: .45, size: .07, dur: 1.1 }); }, i * 420); } }; });

    const ORDER = ['routine', 'homework', 'shower', 'house', 'scifi', 'comedy', 'camping', 'money', 'phone', 'news'];
    const HOSTLINE = { routine: 'Good morning! ⏰', homework: 'A+! Super!', shower: 'Splash! 🛁', house: 'So clean! ✨', scifi: 'Beam me up! 👽', comedy: 'Yawn… 😴', camping: 'Let’s go! 🏕️', money: 'Ka-ching! 💰', phone: 'Hello? 📞', news: 'WOW! 🎆' };
    let cur = null;
    function reset() { clearLater(); say.clear(); burst.clear(); Object.values(P).forEach(p => { p.visible = false; p.userData.reset && p.userData.reset(); }); drops.forEach(d => d.visible = false); P.shower.userData.water = 0;
      Object.values(host.bones).forEach(b => b && b.rotation && kill(b.rotation)); kill(host.rig.position); host.rig.position.y = 0; host.setPose(MICPOSE); host.expr('happy'); host.lookAt(spin); kill(spin.scale); spin.scale.setScalar(1.45); }
    function show(k) { const p = P[k]; p.visible = true; const g = G(); g && g.fromTo(spin.scale, { x: .01, y: .01, z: .01 }, { x: 1.45, y: 1.45, z: 1.45, duration: .6, ease: 'back.out(2)', delay: .5 }); burst(V(TX, .5, 0), ['#f0abfc', '#67e8f9', '#fde047'], 24, { ring: true, spread: .8, size: .08 }); }
    const cams = { cover: { pos: V(1.4, 1.9, 5.4), tgt: V(1.6, 1.35, -.4), fov: 46, shift: .16 }, final: { pos: V(1.6, 1.9, 5.6), tgt: V(1.75, 1.3, -.4), fov: 46, shift: .3 } };
    ORDER.forEach((k, i) => cams['t' + i] = { pos: V(1.2, 1.6, 5.4), tgt: V(1.15, 1.0, -.1), fov: 42, shift: .24 });
    return { scene: sc, exposure: .78, bloom: { strength: .32, radius: .5, threshold: 1.5 }, grade: { vig: .45, tint: '#f5f3ff', sat: 1.15 }, cams,
      mode(m) { reset(); cur = m;
        if (m === 'cover') { show('cup'); later(() => { host.act('wave', { side: 'R' }); hostSay('Welcome to the show!', 2.6); }, 1300); }
        else if (m === 'final') { show('cup'); later(() => { P.cup.userData.gag(); host.setPose('rest', .3); host.act('cheer'); hostSay('You are a star! ⭐', 3); }, 1200); }
        else { const k = ORDER[+m.slice(1)]; show(k); later(() => hostSay('What’s the English for…?', 2.4), 1100); } },
      update(dt, t) { host.update(dt, t); spin.rotation.y = Math.sin(t * .45) * .45;
        const sci = P.scifi.userData; if (P.scifi.visible) { sci.ufo.rotation.y += dt * 1.2; sci.lights.forEach((l, i) => l.material.emissiveIntensity = 1.5 + 2 * Math.max(0, Math.sin(t * 6 + i))); }
        if (P.camping.visible) flames.forEach((f, i) => { f.scale.y = 1 + .25 * Math.sin(t * 14 + i * 2); f.scale.x = 1 + .1 * Math.sin(t * 11 + i); });
        if (P.camping.visible && P.camping.userData.fl.intensity < 2.5 && !G()?.isTweening(P.camping.userData.fl)) P.camping.userData.fl.intensity = 2.5;
        if (P.routine.visible) P.routine.userData.body.rotation.y = Math.sin(t * 1.3) * .08;
        if (P.cup.visible) P.cup.rotation.y += dt * .8;
        const sh = P.shower.userData; if (P.shower.visible) { sh.duck.position.y = .38 + .01 * Math.sin(t * 3); if (sh.water > 0) { sh.water -= dt; drops.forEach(d => { d.visible = true; const k = (t * 1.6 + d.userData.ph) % 1; d.position.y = 1.3 - k * .95; }); } else drops.forEach(d => d.visible = false); } },
      react(i) { const k = ORDER[i]; if (!k) return; P[k].userData.gag(); later(() => { host.act(i % 2 ? 'clap' : 'cheer'); host.setPose(MICPOSE, .4); hostSay(HOSTLINE[k], 2.4); if (k === 'comedy') host.expr('yawn'); }, k === 'comedy' ? 900 : 1600); },
      wrong() { host.act('think'); later(() => host.setPose(MICPOSE, .3), 1700); },
      score: (n, tot) => { TOT = tot; setScore(n); }
    };
  }
};
