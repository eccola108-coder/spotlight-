/* "Mind the prepositions" (Translator's Corner, ex. 10b) — one day at a summer camp:
   Leo wakes up at sunrise, listens to music, watches cartoons on TV, puts on jeans, goes to the club,
   puts up a tent at sunset, plays football with the puppy and goes to bed under the stars.
   The sky, the sun and the light change with the time of day on every slide. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { createCharacter } from './rig.js';
import { CAST } from './cast.js';
import { createDog } from './dog.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, srand, tex, woodTex, grassTex, GLOW, textTex, clockTex, std, phy, emis, add, box, group, sunLight } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);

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
  s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0017; s.userData.sy = c.height * .0017; s.visible = false; BUB.set(key, s); return s;
}
function bubbles(sc) { const live = new Set();
  const say = (who, text, dur = 2.4, o = {}) => { const s = bubbleSprite(text, o.bg, o.ink), g = G(); sc.add(s); live.add(s); s.visible = true; who.say && who.say(Math.min(1.6, dur * .6));
    const h = who.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x + (o.dx ?? .02), h.y + (o.dy ?? .36), h.z + (o.dz ?? 0));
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
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const emoTex = (e, bg, label) => canvasTex(512, 320, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.font = '190px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, w / 2, h * .45); if (label) { x.font = '900 52px "Baloo 2", sans-serif'; x.fillStyle = '#fff'; x.fillText(label, w / 2, h * .88); } });
const wordSprite = (txt, col, s) => { const t = canvasTex(256, 256, (x, w, h) => { x.font = '200px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(txt, w / 2, h / 2); }); const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.scale.setScalar(s); m.visible = false; return m; };

/* time of day: sky colours, sun, light */
const TIME = {
  dawn:      { top: '#3b4a8c', mid: '#f6a57a', low: '#ffd8a8', sun: [-.75, .12], sunCol: '#ffb27a', sunI: 1.6, hemi: .55, ex: .78, star: 0, fire: 0 },
  morning:   { top: '#2b8ae8', mid: '#7cc4ff', low: '#dff3ff', sun: [-.55, .55], sunCol: '#fff1d6', sunI: 3.0, hemi: .75, ex: .72, star: 0, fire: 0 },
  noon:      { top: '#1f7fe6', mid: '#6cc0ff', low: '#d8f1ff', sun: [-.1, .95], sunCol: '#ffffff', sunI: 3.3, hemi: .8, ex: .7, star: 0, fire: 0 },
  afternoon: { top: '#2a86e0', mid: '#86c8f5', low: '#fff1d6', sun: [.45, .6], sunCol: '#ffe7b8', sunI: 3.0, hemi: .75, ex: .72, star: 0, fire: 0 },
  sunset:    { top: '#4338ca', mid: '#f472b6', low: '#fdba74', sun: [.75, .1], sunCol: '#fb923c', sunI: 1.9, hemi: .5, ex: .82, star: .2, fire: 1 },
  night:     { top: '#020617', mid: '#172554', low: '#312e81', sun: [.4, .7], sunCol: '#93c5fd', sunI: .5, hemi: .22, ex: .85, star: 1, fire: 1 }
};

/* ======================================================================================= */
export const PP_SCENES = {
  camp(world) {
    setSeed(808); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .45; sc.fog = new THREE.Fog('#bfdbfe', 30, 90);
    const SKY = { top: new THREE.Color('#2b8ae8'), mid: new THREE.Color('#7cc4ff'), low: new THREE.Color('#dff3ff') };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: SKY.top }, mid: { value: SKY.mid }, low: { value: SKY.low } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = max(vP.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .16, h)); c = mix(c, top, smoothstep(.16, .7, h)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    dome.renderOrder = -10; dome.frustumCulled = false; sc.add(dome);
    const sunDisk = add(sc, new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff4c2', fog: false, toneMapped: false }), [0, 40, -150], [0, 0, 0], null, false);
    const moon = add(sc, new THREE.SphereGeometry(4, 24, 16), new THREE.MeshBasicMaterial({ color: '#f1f5f9', fog: false, toneMapped: false }), [30, 55, -150], [0, 0, 0], null, false);
    const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.3 + .08; sp.push(Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); sc.add(stars);

    /* ---- the camp: meadow, lake, mountains, pine trees, paths ---- */
    add(sc, new THREE.PlaneGeometry(140, 90), std('#ffffff', { map: grassTex([50, 34]), roughness: .95 }), [3, -.01, -20], [-Math.PI / 2, 0, 0]).castShadow = false;
    add(sc, new THREE.PlaneGeometry(60, 14), phy('#38bdf8', { roughness: .08, metalness: .2 }), [4, .0, -15], [-Math.PI / 2, 0, 0], null, false);
    for (let i = 0; i < 9; i++) add(sc, new THREE.ConeGeometry(9 + (i % 3) * 3, 14 + (i % 4) * 4, 6), std(['#64748b', '#475569', '#6b7280'][i % 3], { roughness: 1, flatShading: true }), [-36 + i * 10, 6, -45 - (i % 2) * 8], [0, i, 0], null, false);
    for (let i = 0; i < 9; i++) add(sc, new THREE.ConeGeometry(3.2, 3, 6), std('#f8fafc', { roughness: 1, flatShading: true }), [-36 + i * 10, 12.4 + (i % 4) * 2, -45 - (i % 2) * 8], [0, i, 0], null, false);
    add(sc, new THREE.PlaneGeometry(16, 1.3), std('#d6b98c', { roughness: 1 }), [3.5, .002, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    const pine = (x, z, s) => { const g = group(sc, [x, 0, z]); g.scale.setScalar(s); add(g, new THREE.CylinderGeometry(.08, .12, .7, 8), std('#7c4a22'), [0, .35, 0]); for (let i = 0; i < 4; i++) add(g, new THREE.ConeGeometry(.75 - i * .14, .9, 10), std(['#166534', '#15803d', '#14532d'][i % 3], { roughness: .9, flatShading: true }), [0, .9 + i * .45, 0]); };
    for (const [x, z, s] of [[-7.5, -4, 1.6], [-6.4, -6.5, 1.9], [-1.2, -6.8, 1.7], [.6, -8, 2.1], [4.6, -6.5, 1.8], [8.4, -6.8, 2], [12.6, -5, 1.7], [13.5, -1.5, 1.5], [-8.6, 0, 1.4], [3.9, -4.6, 1.1], [-.5, -4.4, 1.0]]) pine(x, z, s);
    for (let i = 0; i < 40; i++) { const x = rnd(-8, 14), z = rnd(-5, 2); if (Math.abs(z) < .8) continue; add(sc, new THREE.SphereGeometry(.035, 6, 5), std(['#f472b6', '#facc15', '#ffffff', '#a78bfa'][i % 4]), [x, .12, z], [0, 0, 0], null, false); }
    // camp gate sign
    { const gt = group(sc, [-1.1, 0, -.9]); for (const s of [-1, 1]) add(gt, new THREE.CylinderGeometry(.07, .08, 2.3, 8), std('#92400e'), [s * .9, 1.15, 0]);
      box(gt, 2.1, .5, .08, std('#ffffff', { map: textTex(['CAMP FUN'], { w: 512, h: 128, bg: '#a16207', ink: '#fef3c7', font: 'bold 84px sans-serif', frame: '#713f12' }) }), [0, 2.1, 0], [0, 0, 0], .02); }

    /* ---- the cabin porch: bed, nightstand + alarm clock, TV, chair with jeans ---- */
    const CX = -4.2, wood = std('#ffffff', { map: woodTex('#b7834f', [2, 2]), roughness: .7 });
    box(sc, 4.0, .16, 2.6, wood, [CX, .08, -2.1], [0, 0, 0], .02);
    box(sc, 4.0, 2.6, .14, std('#ffffff', { map: woodTex('#8b5a2b', [3, 2]), roughness: .8 }), [CX, 1.4, -3.35], [0, 0, 0], .02);
    box(sc, .14, 2.6, 2.6, std('#ffffff', { map: woodTex('#8b5a2b', [2, 2]), roughness: .8 }), [CX - 1.95, 1.4, -2.1], [0, 0, 0], .02);
    for (const x of [CX - 1.9, CX + 1.9]) box(sc, .12, 2.5, .12, std('#78350f'), [x, 1.33, -.85], [0, 0, 0], .02);
    box(sc, 4.4, .12, 3.0, std('#b91c1c', { roughness: .7 }), [CX, 2.72, -2.05], [-.08, 0, 0], .03);
    // window with curtains on the back wall
    box(sc, 1.0, .8, .05, phy('#bae6fd', { roughness: .1 }), [CX + .9, 1.75, -3.27], [0, 0, 0], .02); for (const s of [-1, 1]) box(sc, .3, .9, .04, std('#f472b6'), [CX + .9 + s * .55, 1.75, -3.24], [0, 0, 0], .02);
    const bed = group(sc, [CX - .75, .16, -2.55]); box(bed, 1.7, .3, .85, std('#7c4a22'), [0, .15, 0], [0, 0, 0], .04); box(bed, 1.62, .16, .78, phy('#e0e7ff', { roughness: .9 }), [0, .38, 0], [0, 0, 0], .06);
    box(bed, .12, .7, .85, std('#7c4a22'), [-.85, .35, 0], [0, 0, 0], .03); box(bed, .4, .12, .6, phy('#ffffff', { roughness: .9 }), [-.58, .5, 0], [0, 0, .1], .05);
    const blanket = box(bed, 1.05, .14, .82, phy('#22c55e', { roughness: .9, map: tex(128, 128, (x) => { x.fillStyle = '#16a34a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#facc15'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); }, [2, 2]) }), [.3, .5, 0], [0, 0, 0], .05);
    const nstand = group(sc, [CX + .35, .16, -2.85]); box(nstand, .4, .45, .35, std('#a16207'), [0, .22, 0], [0, 0, 0], .03);
    const clock = group(nstand, [0, .45, 0]); add(clock, new THREE.CylinderGeometry(.1, .1, .06, 24), phy('#ef4444', { clearcoat: 1 }), [0, .11, 0], [Math.PI / 2, 0, 0]); add(clock, new THREE.CircleGeometry(.085, 24), std('#ffffff', { map: clockTex(7, 0) }), [0, .11, .031]); for (const s of [-1, 1]) add(clock, new THREE.SphereGeometry(.04, 10, 8), phy('#facc15', { metalness: .8 }), [s * .06, .2, 0]);
    const lampL = new THREE.PointLight('#ffd58a', 0, 3.5, 1.5); lampL.position.set(CX + .35, 1.0, -2.6); sc.add(lampL); add(nstand, new THREE.SphereGeometry(.07, 12, 8), emis('#fde68a', 1.5), [.12, .58, 0], [0, 0, 0], null, false);
    const tv = group(sc, [CX + 1.35, .16, -2.6], [0, -.55, 0]); box(tv, .7, .4, .4, std('#78350f'), [0, .2, 0], [0, 0, 0], .03); box(tv, .9, .58, .1, phy('#111827', { roughness: .3 }), [0, .72, 0], [0, 0, 0], .03);
    const tvA = emoTex('🦖', ['#22c55e', '#065f46'], 'CARTOONS'), tvB = emoTex('⚽', ['#2563eb', '#1e3a8a'], 'GOAL!!!'), tvC = emoTex('🐱', ['#f472b6', '#9d174d'], 'FUNNY CATS'), tvOff = emoTex('', ['#0f172a', '#020617']);
    const scr = add(tv, new THREE.PlaneGeometry(.82, .5), new THREE.MeshBasicMaterial({ map: tvOff, toneMapped: false }), [0, .72, .052], [0, 0, 0], null, false);
    const chair = group(sc, [CX + 1.55, .16, -1.4], [0, -.9, 0]); box(chair, .45, .05, .45, std('#facc15'), [0, .42, 0], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(chair, .04, .42, .04, std('#a16207'), [sx * .19, .21, sz * .19]); box(chair, .45, .45, .04, std('#facc15'), [0, .66, -.21], [0, 0, 0], .02);
    const jeans = group(chair, [0, .47, .02]); const den = std('#1d4ed8', { roughness: .8, map: tex(64, 64, (x) => { x.fillStyle = '#1d4ed8'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.15)'; for (let i = -64; i < 64; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); } }, [2, 2]) });
    box(jeans, .34, .05, .18, den, [0, 0, -.06], [0, 0, 0], .02); for (const s of [-1, 1]) box(jeans, .14, .04, .5, den, [s * .085, -.005, .25], [0, 0, 0], .02);

    /* ---- the camp club: neon sign, door, disco ball ---- */
    const KX = 2.6, KZ = -3.0; box(sc, 2.6, 2.3, 2.0, phy('#7c3aed', { roughness: .5 }), [KX, 1.15, KZ], [0, 0, 0], .05); box(sc, 2.8, .14, 2.2, std('#1e1b4b'), [KX, 2.36, KZ], [0, 0, 0], .03);
    const neon = add(sc, new THREE.PlaneGeometry(1.5, .5), new THREE.MeshBasicMaterial({ map: canvasTex(512, 170, (x, w, h) => { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, w, h); x.font = '900 130px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#f0abfc'; x.shadowBlur = 30; x.fillStyle = '#fdf4ff'; x.fillText('CLUB', w / 2, h / 2); }), transparent: true, toneMapped: false }), [KX, 2.0, KZ + 1.02], [0, 0, 0], null, false);
    const kdoor = group(sc, [KX - .45, 0, KZ + 1.01]); box(kdoor, .9, 1.6, .06, phy('#f472b6', { roughness: .4 }), [.45, .8, 0], [0, 0, 0], .03); add(kdoor, new THREE.SphereGeometry(.04, 10, 8), std('#facc15', { metalness: .8 }), [.8, .8, .05]);
    const kIn = add(sc, new THREE.PlaneGeometry(.9, 1.6), new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }), [KX, .8, KZ + 1.0], [0, 0, 0], null, false);
    const wins = [-1, 1].map(s => add(sc, new THREE.PlaneGeometry(.45, .45), new THREE.MeshBasicMaterial({ color: '#a78bfa', toneMapped: false }), [KX + s * .85, 1.3, KZ + 1.012], [0, 0, 0], null, false));
    const disco = group(sc, [KX + .8, 2.75, KZ + .3]); add(disco, new THREE.CylinderGeometry(.005, .005, .3, 4), std('#111827'), [0, .15, 0]); add(disco, new THREE.IcosahedronGeometry(.22, 1), phy('#e5e7eb', { metalness: 1, roughness: .1, flatShading: true }), [0, -.1, 0]);
    /* ---- the tent spot with a campfire ---- */
    const TX = 6.4, TZ = -2.2; const tent = group(sc, [TX, 0, TZ]); const tentM = phy('#f97316', { roughness: .6, side: THREE.DoubleSide });
    add(tent, new THREE.ConeGeometry(.95, 1.35, 4, 1, true), tentM, [0, .675, 0], [0, Math.PI / 4, 0]); add(tent, new THREE.PlaneGeometry(.55, .8), std('#7c2d12', { side: THREE.DoubleSide }), [0, .4, .64], [-.15, 0, 0], null, false);
    add(tent, new THREE.CylinderGeometry(.015, .015, 1.6, 6), std('#e5e7eb'), [0, .8, 0]); const tentBag = group(sc, [TX + .9, 0, TZ + 1.0]); box(tentBag, .6, .25, .25, phy('#15803d'), [0, .13, 0], [0, .4, 0], .1);
    const fireG = group(sc, [TX + 1.6, 0, TZ + .9]); for (let i = 0; i < 3; i++) box(fireG, .45, .07, .07, std('#78350f'), [0, .04, 0], [0, i * 1.05, 0], .02); for (let i = 0; i < 9; i++) add(fireG, new THREE.SphereGeometry(.06, 8, 6), std('#78716c'), [Math.cos(i * .7) * .28, .03, Math.sin(i * .7) * .28]);
    const flames = [['#f97316', .13, .38], ['#facc15', .09, .3], ['#ef4444', .07, .24]].map(([c, r, h], i) => add(fireG, new THREE.ConeGeometry(r, h, 10), emis(c, 3), [(i - 1) * .04, .08 + h / 2, 0], [0, 0, 0], null, false));
    const fireL = new THREE.PointLight('#fb923c', 0, 6, 1.4); fireL.position.set(TX + 1.6, .6, TZ + .9); sc.add(fireL);
    for (let i = 0; i < 2; i++) box(sc, .9, .22, .25, std('#92400e'), [TX + 1.6 + (i ? .7 : -.7), .11, TZ + 1.4 + (i ? -.3 : -.3)], [0, i ? -.9 : .9, 0], .08);
    /* ---- the football pitch ---- */
    const FX = 10.4, FZ = -2.4; const white = std('#ffffff', { roughness: .5 });
    for (const s of [-1, 1]) add(sc, new THREE.CylinderGeometry(.05, .05, 1.2, 10), white, [FX + s * 1.1, .6, FZ]); add(sc, new THREE.CylinderGeometry(.05, .05, 2.3, 10), white, [FX, 1.2, FZ], [0, 0, Math.PI / 2]);
    const net = add(sc, new THREE.PlaneGeometry(2.2, 1.2, 12, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: .6 }), [FX, .6, FZ - .45], [-.35, 0, 0], null, false);
    add(sc, new THREE.RingGeometry(.9, .95, 48), std('#ffffff'), [FX, .006, FZ + 2.4], [-Math.PI / 2, 0, 0], null, false);
    mergeStatic(sc);

    /* ---- light ---- */
    const sunL = sunLight(sc, '#fff1d6', 3.0, V(-10, 18, 14), V(3, 0, -2), 13);
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#a3b18a', .75); sc.add(hemi);
    const fill = new THREE.DirectionalLight('#fff7ed', .6); fill.position.set(3, 4, 12); sc.add(fill);
    const clubL = new THREE.PointLight('#e879f9', 0, 6, 1.4); clubL.position.set(KX, 1.4, KZ + 1.6); sc.add(clubL);

    /* ---- Leo (shorts in the morning, jeans after he puts them on), the puppy, props ---- */
    const mkLeo = jeansOn => { const c = createCharacter(Object.assign(CAST.leo(), jeansOn ? { legs: 'pants', bottom: '#1d4ed8' } : { acc: [] })); sc.add(c.root); c.root.visible = false; return c; };
    const leoA = mkLeo(false), leoB = mkLeo(true);
    let leo = leoA;
    const phones = new THREE.Group(); { const m = phy('#ef4444', { roughness: .3, clearcoat: 1 }); add(phones, new THREE.TorusGeometry(.17, .022, 8, 28, Math.PI), m, [0, .05, 0]); for (const s of [-1, 1]) add(phones, new THREE.CylinderGeometry(.065, .065, .05, 18), m, [s * .17, .02, 0], [0, 0, Math.PI / 2]); phones.traverse(o => o.userData.keep = true); }
    phones.visible = false;
    const notes = Array.from({ length: 6 }, (_, i) => { const s = wordSprite(i % 2 ? '♪' : '♫', ['#f472b6', '#38bdf8', '#facc15'][i % 3], .28); sc.add(s); return s; });
    const zz = Array.from({ length: 3 }, (_, i) => { const s = wordSprite('Z', '#bfdbfe', .22 + i * .06); sc.add(s); return s; });
    const dog = createDog(); sc.add(dog.root);
    const ball = group(sc, [0, 0, 0]); { const bt = tex(256, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#111827'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { x.beginPath(); const cx = i * 44 + (j % 2) * 22 + 10, cy = j * 44 + 20; for (let k = 0; k < 5; k++) x.lineTo(cx + Math.cos(k * 1.256) * 12, cy + Math.sin(k * 1.256) * 12); x.fill(); } });
      const sp = group(ball, [0, .11, 0]); add(sp, new THREE.SphereGeometry(.11, 24, 16), std('#ffffff', { map: bt, roughness: .5 }), [0, 0, 0]); ball.userData.spin = sp; ball.traverse(o => o.userData.keep = true); }
    const say = bubbles(sc), burst = bursts(sc);
    const W = o => o.getWorldPosition(V(0, 0, 0));
    const put = (c, x, z, ry, y = 0) => { [leoA, leoB].forEach(l => { if (l === c) return; }); c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); };
    const onPorch = (x, z) => (x > CX - 2 && x < CX + 2 && z > -3.4 && z < -.8) ? .16 : 0;
    function lie(c) { c.root.visible = true; bed.add(c.root); c.root.position.set(.62, .72, -.02); c.root.rotation.set(0, 0, Math.PI / 2); c.setPose('lie'); c.sleep(true); c.state.lockNeck = true; c.bones.neck.rotation.set(0, .15, -.12); }
    function stand(c, x, z, ry) { sc.attach(c.root); c.sleep(false); c.state.lockNeck = false; c.setPose('rest'); c.root.rotation.set(0, ry, 0); c.root.position.set(x, onPorch(x, z), z); c.root.visible = true; }

    /* ---- time of day ---- */
    const tv3 = new THREE.Vector3();
    function setTime(k, dur = 1.6) { const T = TIME[k], g = G(); const go = (o, v) => g ? g.to(o, Object.assign({ duration: dur, ease: 'power2.inOut' }, v)) : Object.assign(o, v);
      [['top', T.top], ['mid', T.mid], ['low', T.low]].forEach(([n, c]) => { const to = new THREE.Color(c); go(SKY[n], { r: to.r, g: to.g, b: to.b }); });
      const sc2 = new THREE.Color(T.sunCol); go(sunL.color, { r: sc2.r, g: sc2.g, b: sc2.b }); go(sunL, { intensity: T.sunI }); go(hemi, { intensity: T.hemi });
      const fc = new THREE.Color(T.low); go(sc.fog.color, { r: fc.r, g: fc.g, b: fc.b });
      const [ax, ay] = T.sun; tv3.set(ax * 120, ay * 120 + 4, -150); go(sunDisk.position, { x: tv3.x, y: k === 'night' ? -40 : tv3.y, z: tv3.z }); go(moon.position, { y: k === 'night' ? 55 : -60 });
      go(sunL.position, { x: 3 + ax * 22, y: Math.max(3, ay * 22), z: 10 }); go(stars.material, { opacity: T.star }); go(fill, { intensity: k === 'night' ? .12 : k === 'sunset' ? .4 : .6 }); go(sc, { environmentIntensity: k === 'night' ? .1 : k === 'sunset' ? .3 : .45 }); go(fireL, { intensity: T.fire * 3.2 });
      if (g) g.to(world.r, { toneMappingExposure: T.ex, duration: dur }); else world.r.toneMappingExposure = T.ex; }

    let cur = null, musicT = -1, fireOn = 0;
    function reset() { clearLater(); say.clear(); burst.clear();
      [leoA, leoB].forEach(c => { if (c.root.parent !== sc) sc.attach(c.root); c.root.visible = false; kill(c.root.position); kill(c.root.rotation); Object.values(c.bones).forEach(b => b && b.rotation && kill(b.rotation)); kill(c.rig.position); c.rig.position.y = 0; c.sleep(false); c.state.lockNeck = false; c.setPose('rest'); c.expr('happy'); c.lookAt(null); });
      if (phones.parent) phones.parent.remove(phones); phones.visible = false; musicT = -1; notes.concat(zz).forEach(s => { kill(s.position); kill(s.material); s.visible = false; });
      jeans.visible = true; kill(clock.rotation); clock.rotation.z = 0; lampL.intensity = 0; scr.material.map = tvOff; scr.material.needsUpdate = true;
      kill(kdoor.rotation); kdoor.rotation.y = 0; clubL.intensity = 0; kill(tent.scale); tent.scale.set(1, 1, 1); tentBag.visible = false; kill(ball.position); ball.position.set(FX - .2, 0, FZ + 2.3); kill(net.position); net.position.z = FZ - .45;
      dog.reset([0, -50, 0], 0); blanket.position.x = .3; }
    const STAGE = {
      cover() { leo = leoB; stand(leo, 1.2, .2, -.3); dog.reset([1.9, 0, .5], -.6); dog.wag(true); later(() => leo.act('wave'), 1000); },
      wake() { leo = leoA; lie(leo); },
      music() { leo = leoA; stand(leo, CX + .2, -1.4, .2); },
      tv() { leo = leoA; stand(leo, CX + .2, -1.55, .75); leo.lookAt(scr); scr.material.map = tvA; scr.material.needsUpdate = true; },
      jeans() { leo = leoA; stand(leo, CX + .65, -1.5, .1); leo.lookAt(jeans); },
      club() { leo = leoB; stand(leo, KX - .1, -.1, .2); kIn.visible = true; },
      tent() { leo = leoB; stand(leo, TX + .95, TZ + 1.5, -.3); tent.scale.set(1, .04, 1); tentBag.visible = true; dog.reset([TX + .2, 0, TZ + 1.9], .3); dog.wag(true); },
      football() { leo = leoB; stand(leo, FX - .55, FZ + 2.6, 2.6 - Math.PI + .3); ball.position.set(FX - .3, 0, FZ + 2.2); dog.reset([FX + .9, 0, FZ + 1.6], -1.2); dog.wag(true); },
      bed() { leo = leoA; stand(leo, CX + .2, -1.6, .2); leo.expr('yawn'); lampL.intensity = 2.2; jeans.visible = true; },
      final() { leo = leoB; stand(leo, TX + .9, TZ + 1.9, -.5); dog.reset([TX + 1.25, 0, TZ + 2.2], -.9); dog.wag(true); later(() => { leo.act('cheer'); say(leo, 'What a day!', 2.6); }, 1300);
        later(() => { for (let i = 0; i < 6; i++) later(() => { sfx('firework'); burst(V(TX + rnd(-2, 2.5), rnd(3.5, 5), TZ - 3), [['#f472b6', '#fde047'], ['#67e8f9', '#ffffff'], ['#86efac', '#f0abfc']][i % 3], 24, { ring: true, spread: rnd(.6, 1), size: .14, dur: 1.3 }); }, i * 450); }, 2200); }
    };
    const TIMEOF = { cover: 'morning', wake: 'dawn', music: 'morning', tv: 'morning', jeans: 'noon', club: 'afternoon', tent: 'sunset', football: 'sunset', bed: 'night', final: 'night' };
    const GAG = {
      wake() { const g = G(); sfx('ring'); g && g.fromTo(clock.rotation, { z: -.25 }, { z: .25, duration: .05, yoyo: true, repeat: 25, onComplete: () => { clock.rotation.z = 0; } }); burst(W(clock).add(V(0, .2, .1)), '#fde047', 12, { size: .05, spread: .2 });
        later(() => { leo.sleep(false); leo.expr('surprised'); }, 700);
        later(() => { stand(leo, CX - .45, -1.45, .25); g && g.from(leo.root.position, { y: .9, duration: .5, ease: 'bounce.out' }); leo.act('stretch'); sfx('boing'); }, 1400);
        later(() => say(leo, 'Good morning!', 2.4), 2600); },
      music() { const g = G(); leo.head.add(phones); phones.position.set(0, .17, 0); phones.rotation.set(0, 0, 0); phones.visible = true; g && g.from(phones.position, { y: 1.0, duration: .5, ease: 'bounce.out' }); sfx('pop');
        later(() => { sfx('tune'); leo.act('dance', { beats: 8 }); musicT = 0; }, 600); later(() => { musicT = -1; }, 4600); },
      tv() { const g = G(); sfx('tv'); [tvB, tvC, tvA].forEach((t, i) => later(() => { scr.material.map = t; scr.material.needsUpdate = true; burst(W(scr).add(V(0, 0, .1)), '#ffffff', 8, { size: .05, spread: .3 }); }, 500 + i * 900));
        later(() => { leo.act('laugh'); say(leo, 'Ha-ha! Cartoons!', 2.4); }, 1300); },
      jeans() { const g = G(), from = W(jeans); jeans.visible = false; sfx('whoosh');
        burst(from, '#93c5fd', 10, { size: .08, spread: .2 }); later(() => { burst(W(leo.root).add(V(0, .6, .1)), ['#ffffff', '#bfdbfe'], 30, { size: .16, spread: .35, up: .8, dur: 1.0 }); sfx('pop'); }, 350);
        later(() => { const p = leo.root.position.clone(), ry = leo.root.rotation.y; leoA.root.visible = false; leo = leoB; stand(leo, p.x, p.z, ry); leo.act('cheer'); }, 600);
        later(() => say(leo, 'Cool jeans!', 2.4), 1700); },
      club() { const g = G(); leo.act('wave'); later(() => { leo.root.rotation.y = Math.PI; g && g.to(leo.root.position, { z: KZ + 1.25, duration: 1.4, ease: 'power1.inOut' }); }, 900);
        later(() => { sfx('creak'); g && g.to(kdoor.rotation, { y: -1.6, duration: .5 }); }, 1600);
        later(() => { g && g.to(leo.root.position, { z: KZ + .4, duration: .6 }); }, 2300); later(() => { leo.root.visible = false; g && g.to(kdoor.rotation, { y: 0, duration: .4 }); sfx('beat'); clubL.intensity = 6; }, 2900); },
      tent() { const g = G(); tentBag.visible = false; sfx('boing'); g && g.to(tent.scale, { y: 1, duration: .9, ease: 'elastic.out(1, .4)' }); burst(V(TX, .3, TZ + .4), ['#fde047', '#86efac'], 20, { spread: .7, up: .9 });
        later(() => { leo.act('clap'); say(leo, 'My tent!', 2.2); dog.bark(2); dog.jump(.3); }, 900); },
      football() { const g = G(), th = leo.bones.thighR, kn = leo.bones.kneeR; g && g.timeline().to(th.rotation, { x: .7, duration: .25 }).to(kn.rotation, { x: .9, duration: .25 }, '<').to(th.rotation, { x: -1.1, duration: .12 }).to(kn.rotation, { x: 0, duration: .12 }, '<').to(th.rotation, { x: 0, duration: .4, delay: .2 });
        later(() => { sfx('kick'); g && g.to(ball.position, { x: FX + .15, z: FZ - .25, duration: .7, ease: 'power1.out' }); g && g.to(ball.position, { y: .6, duration: .35, yoyo: true, repeat: 1, ease: 'sine.out' }); g && g.to(ball.userData.spin.rotation, { x: -12, duration: .7 });
          dog.runTo(FX + .3, FZ + .3, .7); }, 380);
        later(() => { g && g.to(net.position, { z: FZ - .7, duration: .15, yoyo: true, repeat: 1 }); sfx('cheer'); burst(V(FX, 1.0, FZ - .2), ['#fde047', '#ffffff', '#22c55e'], 26, { spread: .9, up: 1 }); leo.act('cheer'); say(leo, 'GOAL!!!', 2.4); dog.bark(3); dog.jump(.3); }, 1150); },
      bed() { const g = G(); leo.act('stretch'); later(() => { lie(leo); sfx('whoosh'); g && g.to(lampL, { intensity: 0, duration: .6, delay: .4 }); }, 1600);
        later(() => { sfx('snore'); zz.forEach((z, i) => later(() => { z.visible = true; z.position.copy(W(leo.head)).add(V(.1, .2, 0)); z.material.opacity = 1; g && g.to(z.position, { x: '+=.45', y: '+=.9', duration: 1.6, ease: 'sine.out' }); g && g.to(z.material, { opacity: 0, duration: 1.6, ease: 'power2.in' }); }, i * 450)); }, 2400); }
    };
    const camAt = (x, y, z, d = 4.4, h = 1.55) => ({ pos: V(x + .3, h, z + d), tgt: V(x + .2, y, z), fov: 42, shift: .24 });
    const cams = { cover: { pos: V(.4, 2.0, 6.6), tgt: V(1.6, 1.5, -2), fov: 46, shift: .16 },
      wake: camAt(CX - .95, .8, -2.3, 3.8, 1.6), music: camAt(CX + .3, 1.0, -1.6), tv: camAt(CX + .95, 1.0, -2.0, 4.4), jeans: camAt(CX + 1.0, .9, -1.7, 4.2),
      club: camAt(KX + .1, 1.2, -1.8, 5.2, 1.7), tent: camAt(TX + .4, .9, TZ + 1.1, 5.0, 1.8), football: camAt(FX - .1, .9, FZ + 1.3, 5.6, 1.9), bed: camAt(CX - 1.0, .85, -2.2, 4.0, 1.65),
      final: { pos: V(TX + .2, 1.9, TZ + 7.2), tgt: V(TX + 1.0, 1.4, TZ + 1.0), fov: 46, shift: .26 } };
    const ORDER = ['wake', 'music', 'tv', 'jeans', 'club', 'tent', 'football', 'bed'];
    return { scene: sc, exposure: .72, bloom: { strength: .3, radius: .5, threshold: 1.6 }, grade: { vig: .3, tint: '#fffdf6', sat: 1.15 }, cams,
      mode(m) { reset(); cur = m; STAGE[m] && STAGE[m](); setTime(TIMEOF[m] || 'morning'); },
      update(dt, t) { leoA.update(dt, t); leoB.update(dt, t); dog.update(dt); disco.rotation.y += dt * .8;
        flames.forEach((f, i) => { f.scale.y = 1 + .25 * Math.sin(t * 13 + i * 2); f.scale.x = 1 + .1 * Math.sin(t * 9 + i); });
        if (clubL.intensity > 0) { const k = Math.floor(t * 4) % 3; clubL.color.set(['#e879f9', '#22d3ee', '#fde047'][k]); wins.forEach((w, i) => w.material.color.set(['#e879f9', '#22d3ee', '#fde047'][(k + i) % 3])); }
        if (musicT >= 0) { musicT += dt; notes.forEach((n, i) => { const k = (musicT * .6 + i / notes.length) % 1, h = W(leo.head); n.visible = true; n.position.set(h.x + Math.sin(k * 6 + i) * .4, h.y + .1 + k * 1.1, h.z + .1); n.material.opacity = 1 - k; }); }
        else notes.forEach(n => { if (n.visible && !G()?.isTweening(n.position)) n.visible = false; }); },
      react(i) { const k = ORDER[i]; GAG[k] && GAG[k](); },
      wrong() { leo.act('think'); dog.root.visible && dog.bark(1); }
    };
  }
};
