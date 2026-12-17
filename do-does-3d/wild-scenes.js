/* Spotlight 4, Урок 32 "A walk in the wild! Animals need our help!" — Read and correct.
   One big 3D island with three zones: the SEA (left), the JUNGLE (middle) and the FARM (right).
   At the start everything is mixed up and it is stormy: a leopard swims in the sea with a snorkel and bananas,
   a cow swings on a jungle vine with a corn cob, a seal in a straw hat sits on a hay bale chewing grass,
   a gorilla surfs holding a crab, and a hen sits on top of a palm with a huge fish in its beak.
   Every correction sends an animal home or gives it its real food — and the weather clears step by step
   (10 corrections: rain stops, sun comes out, flowers bloom, butterflies, a rainbow). */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, GLOW, std, phy, emis, add, box, group, sunLight } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);
const TAU = Math.PI * 2;
const SPH = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
const keep = g => { g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } }); return g; };

/* ---------------- small canvas helpers ---------------- */
function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function bubbleTex(text, bg, ink) { const c = document.createElement('canvas'), x = c.getContext('2d'), F = '800 64px "Baloo 2", Nunito, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 84, h = 116; c.width = w; c.height = h + 36; x.font = F;
  x.fillStyle = 'rgba(15,23,42,.25)'; rr(x, 8, 10, w - 12, h - 8, 48); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 48); x.fill(); x.beginPath(); x.moveTo(w * .5 - 22, h - 14); x.lineTo(w * .5 + 22, h - 14); x.lineTo(w * .5 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 38, h / 2 - 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, w: c.width, h: c.height }; }
function signTex(text, col) { return tex(512, 192, (x, w, h) => { x.fillStyle = col; rr(x, 6, 6, w - 12, h - 12, 34); x.fill(); x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,.85)'; rr(x, 16, 16, w - 32, h - 32, 26); x.stroke();
  x.fillStyle = '#ffffff'; x.font = '800 104px "Baloo 2", Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 6); }); }

/* particle bursts (splash, dust, feathers, sparkles) */
function bursts(sc, n = 120) {
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); s.visible = false; sc.add(s); return s; });
  let K = 0;
  const fn = (at, color, cnt = 14, o = {}) => { const g = G(); if (!g) return;
    for (let i = 0; i < cnt; i++) { const s = P[K++ % n]; s.visible = true; s.material.color.set(Array.isArray(color) ? color[i % color.length] : color); s.material.opacity = o.op ?? 1;
      s.material.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending; s.position.copy(at); s.scale.setScalar(o.size || .18);
      kill(s.position); kill(s.material); const sp = o.spread ?? .8, d = (o.dur || 1) * rnd(.75, 1.2), up = o.up ?? 1.2;
      if (o.fall) { const tx = at.x + rnd(-sp, sp), tz = at.z + rnd(-sp, sp) * .6;
        g.to(s.position, { x: tx, z: tz, duration: d, ease: 'none' }); g.to(s.position, { y: at.y + rnd(.3, up), duration: d * .4, ease: 'power2.out' }); g.to(s.position, { y: at.y - .3, duration: d * .6, delay: d * .4, ease: 'power2.in' }); }
      else g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(.1, up), z: at.z + rnd(-sp, sp) * .6, duration: d, ease: 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => P.forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn; }

/* ---------------- animal parts ---------------- */
const WHITE = std('#ffffff', { roughness: .25 }), BLACK = std('#0f172a', { roughness: .3 });
function eye(parent, p, r = .07) { const e = group(parent, p); add(e, SPH(r, 18, 14), WHITE); add(e, SPH(r * .62, 16, 12), BLACK, [0, 0, r * .48]);
  add(e, SPH(r * .22, 8, 6), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: .6 }), [r * .2, r * .25, r * .9]); return e; }
function smile(parent, p, r = .06, col = '#7f1d1d') { const m = add(parent, new THREE.TorusGeometry(r, r * .2, 6, 16, Math.PI), std(col), p, [0, 0, Math.PI]); m.userData.keep = true; return m; }
function furTex(base, spot, kind) { return tex(512, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
  if (kind === 'leo') for (let i = 0; i < 90; i++) { const X = Math.random() * w, Y = Math.random() * h, r = rnd(7, 12); x.fillStyle = '#d48a24'; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
    x.strokeStyle = spot; x.lineWidth = 4.5; x.lineCap = 'round'; for (let k = 0; k < 4; k++) { const a = k * 1.6 + Math.random() * .5; x.beginPath(); x.arc(X, Y, r + 2, a, a + 1.0); x.stroke(); } }
  if (kind === 'cow') for (let i = 0; i < 9; i++) { const X = Math.random() * w, Y = Math.random() * h; x.fillStyle = spot; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(X + rnd(-30, 30), Y + rnd(-20, 20), rnd(16, 30), 0, TAU); x.fill(); } }
  if (kind === 'seal') for (let i = 0; i < 160; i++) { x.fillStyle = spot; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, rnd(2, 5), 0, TAU); x.fill(); }
  if (kind === 'fur') for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(255,255,255,${rnd(.02, .07)})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 6); } }); }

/* base animal object: root (placement) → rig (squash/bob) → parts */
function animal(o) { const root = new THREE.Group(), rig = group(root); return Object.assign({ root, rig, eyes: [], blinkT: rnd(1, 4), chewT: 0, mode: 'home', t0: Math.random() * 10 }, o); }
function blink(A, dt) { A.blinkT -= dt; if (A.blinkT < 0) { A.blinkT = rnd(2, 5); A.eyes.forEach(e => G() && G().fromTo(e.scale, { y: 1 }, { y: .1, duration: .07, yoyo: true, repeat: 1 })); } }

function makeLeopard() {
  const A = animal({ name: 'leopard' }), fur = std('#ffffff', { map: furTex('#f2b23e', '#3b2412', 'leo'), roughness: .9 }), cream = std('#fff4dc', { roughness: .9 }), dark = std('#3b2412', { roughness: .6 });
  const body = group(A.rig, [0, .78, 0]); add(body, SPH(.5, 24, 16), fur, [0, 0, 0], [0, 0, 0], [.78, .74, 1.38]); add(body, SPH(.42, 18, 12), cream, [0, -.12, .05], [0, 0, 0], [.6, .5, 1.1]);
  A.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const l = group(body, [sx * .24, -.12, sz * .42]); add(l, new THREE.CapsuleGeometry(.1, .42, 6, 10), fur, [0, -.3, 0]); add(l, SPH(.12, 12, 10), cream, [0, -.56, .04], [0, 0, 0], [1, .6, 1.3]); return l; });
  const head = A.head = group(body, [0, .42, .72]); add(head, SPH(.36, 24, 18), fur, [0, 0, 0], [0, 0, 0], [1.05, .95, .95]);
  add(head, SPH(.17, 16, 12), cream, [-.08, -.12, .28], [0, 0, 0], [1, .8, .9]); add(head, SPH(.17, 16, 12), cream, [.08, -.12, .28], [0, 0, 0], [1, .8, .9]);
  add(head, SPH(.06, 12, 10), std('#6b2f1a', { roughness: .4 }), [0, -.04, .43], [0, 0, 0], [1.3, .8, .8]);
  for (const s of [-1, 1]) { const ear = group(head, [s * .25, .27, -.02], [0, 0, -s * .35]); add(ear, SPH(.11, 12, 10), fur, [0, 0, 0], [0, 0, 0], [1, 1, .45]); add(ear, SPH(.07, 10, 8), std('#f9a8b4'), [0, -.01, .03], [0, 0, 0], [1, 1, .3]);
    A.eyes.push(eye(head, [s * .14, .08, .29], .085)); for (let k = 0; k < 3; k++) add(head, new THREE.CylinderGeometry(.005, .005, .3, 4), dark, [s * .25, -.12 + k * .03, .3], [0, 0, Math.PI / 2 + s * (k - 1) * .15]); }
  A.mouth = smile(head, [0, -.2, .34], .055); A.holder = group(head, [0, -.24, .42]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .1, -.62), V(0, .05, -1.0), V(0, .3, -1.3), V(0, .62, -1.3)]), 24, .065, 8), fur); tail.castShadow = true;
  A.tail = group(body); A.tail.add(tail); add(A.tail, SPH(.075, 10, 8), dark, [0, .64, -1.3]);
  A.body = body; keep(A.root);
  // the sea gag: swim ring + snorkel mask
  A.ring = group(body, [0, -.05, 0]); const rt = tex(256, 32, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ef4444'; x.fillRect(i * w / 8, 0, w / 8, h); } });
  add(A.ring, new THREE.TorusGeometry(.62, .17, 14, 36), std('#ffffff', { map: rt, roughness: .3 }), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1.35, 1]);
  A.mask = group(head, [0, .08, .3]); add(A.mask, new THREE.BoxGeometry(.46, .18, .08), phy('#7dd3fc', { roughness: .05, transparent: true, opacity: .55 }), [0, 0, .04]);
  add(A.mask, new THREE.TorusGeometry(.3, .025, 8, 24), std('#f97316'), [0, 0, -.12], [Math.PI / 2, 0, 0], [1, 1.1, 1]);
  add(A.mask, new THREE.CylinderGeometry(.03, .03, .6, 10), std('#f97316'), [.26, .3, -.02]); add(A.mask, new THREE.CylinderGeometry(.045, .03, .1, 10), std('#1e293b'), [.26, .62, -.02]);
  keep(A.ring); keep(A.mask);
  A.lie = on => { A.legs.forEach((l, i) => l.rotation.x = on ? (i < 2 ? -1.35 : 1.35) : 0); body.position.y = on ? .36 : .78; };
  A.update = (dt, t) => { blink(A, dt); A.tail.rotation.y = Math.sin(t * 1.7) * .25; head.rotation.z = Math.sin(t * .9) * .05;
    if (A.mode === 'float') { A.rig.position.y = Math.sin(t * 1.8) * .07; A.rig.rotation.z = Math.sin(t * 1.3) * .08; A.legs.forEach((l, i) => l.rotation.x = Math.sin(t * 6 + i * 1.6) * .6); }
    else if (A.mode === 'home') { A.rig.position.y = 0; A.rig.rotation.z = 0; body.scale.y = 1 + Math.sin(t * 2) * .015; } };
  return A; }

function makeCow() {
  const A = animal({ name: 'cow' }), hide = std('#ffffff', { map: furTex('#fbfbf7', '#1c1917', 'cow'), roughness: .85 }), pink = std('#f7a8b8', { roughness: .7 }), hoof = std('#3f3f46'), horn = std('#fef3c7', { roughness: .5 });
  const body = A.body = group(A.rig, [0, 1.0, 0]); add(body, SPH(.55, 24, 16), hide, [0, 0, 0], [0, 0, 0], [.9, .82, 1.5]); add(body, SPH(.16, 12, 10), pink, [0, -.4, -.2], [0, 0, 0], [1.2, .8, 1]);
  A.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const l = group(body, [sx * .28, -.2, sz * .5]); add(l, new THREE.CapsuleGeometry(.11, .5, 6, 10), hide, [0, -.42, 0]); add(l, new THREE.CylinderGeometry(.12, .13, .12, 12), hoof, [0, -.78, 0]); return l; });
  const head = A.head = group(body, [0, .4, .92]); add(head, SPH(.32, 22, 16), hide, [0, 0, 0], [0, 0, 0], [1, .95, 1.1]);
  add(head, SPH(.24, 18, 14), pink, [0, -.17, .24], [0, 0, 0], [1.25, .8, .85]); for (const s of [-1, 1]) add(head, SPH(.04, 8, 6), std('#9f1239'), [s * .1, -.12, .44]);
  for (const s of [-1, 1]) { add(head, new THREE.ConeGeometry(.06, .26, 10), horn, [s * .2, .32, -.02], [0, 0, -s * .55]); const ear = group(head, [s * .36, .1, -.02], [0, 0, -s * 1.25]); add(ear, SPH(.1, 12, 10), hide, [0, 0, 0], [0, 0, 0], [.6, 1.5, .4]); add(ear, SPH(.06, 10, 8), pink, [0, 0, .02], [0, 0, 0], [.5, 1.3, .3]);
    A.eyes.push(eye(head, [s * .15, .1, .28], .08)); }
  A.mouth = smile(head, [0, -.29, .4], .06); A.holder = group(head, [0, -.3, .48]);
  add(body, SPH(.11, 14, 10), phy('#facc15', { metalness: .8, roughness: .25 }), [0, -.04, .98]); add(body, new THREE.TorusGeometry(.25, .03, 8, 20), std('#b91c1c'), [0, .06, .9], [Math.PI / 2 - .4, 0, 0]);
  A.tail = group(body, [0, .2, -.8]); add(A.tail, new THREE.CylinderGeometry(.025, .02, .7, 6), hide, [0, -.33, -.05], [.15, 0, 0]); add(A.tail, SPH(.07, 10, 8), BLACK, [0, -.7, -.1], [0, 0, 0], [1, 1.6, 1]);
  keep(A.root);
  A.hang = on => { A.legs.forEach((l, i) => l.rotation.x = on ? (i < 2 ? -2.6 : .5) : 0); A.rig.rotation.x = on ? -.55 : 0; };
  A.update = (dt, t) => { blink(A, dt); A.tail.rotation.z = Math.sin(t * 2.2) * .4;
    if (A.mode === 'vine') { A.legs[2].rotation.x = .5 + Math.sin(t * 5) * .5; A.legs[3].rotation.x = .5 - Math.sin(t * 5) * .5; }
    else if (A.mode === 'home') { head.rotation.x = A.chewT > 0 ? .35 : Math.sin(t * .7) * .06; body.scale.y = 1 + Math.sin(t * 1.8) * .012; } };
  return A; }

function makeSeal() {
  const A = animal({ name: 'seal' }), skin = std('#ffffff', { map: furTex('#8fa3b8', '#6b7f96', 'seal'), roughness: .35, metalness: .05 }), lite = std('#d7e0ea', { roughness: .5 });
  const body = A.body = group(A.rig, [0, .42, 0]); add(body, SPH(.45, 24, 16), skin, [0, 0, -.15], [-.35, 0, 0], [.92, .82, 1.6]); add(body, SPH(.36, 18, 14), lite, [0, -.06, .12], [-.35, 0, 0], [.75, .7, 1.2]);
  const head = A.head = group(body, [0, .55, .42]); add(head, SPH(.3, 22, 16), skin, [0, 0, 0]);
  for (const s of [-1, 1]) { add(head, SPH(.1, 12, 10), lite, [s * .07, -.1, .25]); A.eyes.push(eye(head, [s * .12, .08, .22], .075));
    for (let k = 0; k < 3; k++) add(head, new THREE.CylinderGeometry(.004, .004, .28, 4), std('#f8fafc'), [s * .2, -.1 + k * .025, .27], [0, 0, Math.PI / 2 + s * (k - 1) * .2]); }
  add(head, SPH(.05, 10, 8), BLACK, [0, -.02, .32], [0, 0, 0], [1.3, .9, .9]); A.mouth = smile(head, [0, -.17, .29], .05); A.holder = group(head, [0, -.2, .36]);
  A.flips = [-1, 1].map(s => { const f = group(body, [s * .38, -.25, .25], [0, 0, s * .6]); add(f, SPH(.18, 12, 10), skin, [s * .1, -.05, 0], [0, 0, 0], [1.2, .3, .7]); return f; });
  A.tail = group(body, [0, -.3, -.9]); for (const s of [-1, 1]) add(A.tail, SPH(.16, 12, 10), skin, [s * .13, 0, -.05], [0, s * .5, 0], [.8, .25, 1.3]);
  keep(A.root);
  // the farm gag: straw hat + buzzing flies
  A.hat = group(head, [0, .25, -.02], [-.1, 0, .12]); const straw = std('#e9c46a', { roughness: .95 }); add(A.hat, new THREE.CylinderGeometry(.42, .42, .03, 28), straw); add(A.hat, new THREE.CylinderGeometry(.2, .23, .2, 22), straw, [0, .1, 0]); add(A.hat, new THREE.CylinderGeometry(.235, .235, .05, 22), std('#dc2626'), [0, .04, 0]); keep(A.hat);
  A.flies = Array.from({ length: 3 }, () => { const f = add(A.root, SPH(.035, 8, 6), BLACK, [0, 1.3, 0]); f.userData.keep = true; return f; });
  A.update = (dt, t) => { blink(A, dt); head.rotation.y = Math.sin(t * .8) * .25; A.tail.rotation.x = Math.sin(t * 2) * .2;
    A.flies.forEach((f, i) => { if (!f.visible) return; const a = t * (3 + i) + i * 2; f.position.set(Math.cos(a) * .5, 1.25 + Math.sin(a * 1.7) * .15, Math.sin(a) * .5 + .3); });
    if (A.mode === 'home') { A.rig.position.y = Math.abs(Math.sin(t * 1.2)) * .03; } };
  return A; }

function makeGorilla() {
  const A = animal({ name: 'gorilla' }), fur = std('#ffffff', { map: furTex('#3a3a42', '#000', 'fur'), roughness: 1 }), face = std('#6b6470', { roughness: .7 }), chest = std('#575160', { roughness: .8 });
  const body = A.body = group(A.rig, [0, .7, 0]); add(body, SPH(.5, 24, 16), fur, [0, .15, -.05], [0, 0, 0], [1.15, 1.15, .9]); add(body, SPH(.36, 18, 14), chest, [0, .22, .24], [0, 0, 0], [1.05, 1, .5]);
  const head = A.head = group(body, [0, .85, .08]); add(head, SPH(.3, 22, 16), fur, [0, 0, 0], [0, 0, 0], [1, 1.05, .95]); add(head, SPH(.16, 14, 10), fur, [0, .22, -.08], [0, 0, 0], [1, .9, 1]);
  add(head, SPH(.22, 20, 14), face, [0, -.06, .17], [0, 0, 0], [1.05, .9, .7]); add(head, new THREE.CapsuleGeometry(.05, .3, 4, 8), std('#26232b'), [0, .1, .25], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { A.eyes.push(eye(head, [s * .09, .02, .3], .06)); add(head, SPH(.025, 8, 6), BLACK, [s * .04, -.07, .36]); add(head, SPH(.07, 10, 8), face, [s * .3, 0, 0], [0, 0, 0], [.5, 1, 1]); }
  A.mouth = smile(head, [0, -.16, .3], .06, '#1f1418');
  A.arms = [-1, 1].map(s => { const sh = group(body, [s * .52, .42, .05], [0, 0, s * .25]); add(sh, new THREE.CapsuleGeometry(.14, .45, 6, 10), fur, [0, -.3, 0]);
    const el = group(sh, [0, -.58, 0], [-.6, 0, 0]); add(el, new THREE.CapsuleGeometry(.13, .4, 6, 10), fur, [0, -.25, 0]); add(el, SPH(.14, 12, 10), face, [0, -.52, .03], [0, 0, 0], [1, .8, 1.1]);
    sh.userData.el = el; return sh; });
  A.holder = group(A.arms[0].userData.el, [0, -.6, .14]);
  A.legs = [-1, 1].map(s => { const l = group(body, [s * .3, -.25, .15], [-1.3, 0, 0]); add(l, new THREE.CapsuleGeometry(.15, .3, 6, 10), fur, [0, -.22, 0]); add(l, SPH(.15, 12, 10), face, [0, -.45, .05], [0, 0, 0], [1, .6, 1.4]); return l; });
  keep(A.root);
  // the sea gag: sunglasses
  A.glasses = group(head, [0, .04, .34]); const lens = phy('#111827', { roughness: .05, metalness: .6 });
  for (const s of [-1, 1]) add(A.glasses, SPH(.075, 14, 10), lens, [s * .09, 0, 0], [0, 0, 0], [1.2, .9, .35]); add(A.glasses, new THREE.BoxGeometry(.08, .015, .015), lens, [0, .02, 0]); keep(A.glasses);
  A.drum = () => { const g = G(); if (!g) return; const tl = g.timeline();
    for (let k = 0; k < 6; k++) { const a = A.arms[k % 2]; tl.to(a.rotation, { x: -1.4, duration: .09 }).to(a.userData.el.rotation, { x: -2.0, duration: .09 }, '<').to(a.rotation, { x: -.9, duration: .09 }).to(a.userData.el.rotation, { x: -1.6, duration: .09 }, '<'); if (k % 2 === 0) tl.call(() => sfx('drum')); }
    tl.to(A.arms.map(a => a.rotation), { x: 0, duration: .3 }).to(A.arms.map(a => a.userData.el.rotation), { x: -.6, duration: .3 }, '<'); return tl; };
  A.update = (dt, t) => { blink(A, dt); head.rotation.y = Math.sin(t * .6) * .2; body.scale.y = 1 + Math.sin(t * 1.5) * .015;
    if (A.mode === 'surf') { A.rig.rotation.z = Math.sin(t * 1.4) * .1; A.rig.position.y = Math.sin(t * 1.9) * .06; A.arms[1].rotation.z = 1.0 + Math.sin(t * 3) * .2; A.arms[0].rotation.set(-1.0, 0, -.55); A.arms[0].userData.el.rotation.x = -.7; }
    else if (A.mode === 'home' && !A.posed) { A.posed = true; A.rig.rotation.z = 0; A.rig.position.y = 0; A.arms[1].rotation.set(0, 0, .25); A.arms[0].rotation.set(0, 0, -.25); A.arms.forEach(a => a.userData.el.rotation.x = -.6); } if (A.mode !== 'home') A.posed = false; };
  return A; }

function makeHen() {
  const A = animal({ name: 'hen' }), feath = std('#fffaf0', { roughness: .95 }), gold = std('#f4c27a', { roughness: .9 }), red = std('#e11d48', { roughness: .5 }), yel = std('#f59e0b', { roughness: .5 });
  const body = A.body = group(A.rig, [0, .5, 0]); add(body, SPH(.32, 22, 16), feath, [0, 0, 0], [0, 0, 0], [.95, .92, 1.15]); add(body, SPH(.18, 14, 10), gold, [0, .2, .18]);
  A.wings = [-1, 1].map(s => { const w = group(body, [s * .28, .05, -.02]); add(w, SPH(.2, 14, 10), feath, [s * .02, -.02, -.02], [0, 0, 0], [.3, .7, 1]); add(w, SPH(.12, 10, 8), gold, [s * .04, -.08, -.14], [0, 0, 0], [.3, .6, .9]); return w; });
  for (let k = 0; k < 4; k++) add(body, SPH(.1, 10, 8), k % 2 ? gold : feath, [(k - 1.5) * .06, .26, -.32], [.7, 0, (k - 1.5) * .3], [.45, 1.6, .5]);
  const head = A.head = group(body, [0, .34, .2]); add(head, SPH(.17, 18, 14), feath, [0, 0, 0]);
  for (let k = 0; k < 3; k++) add(head, SPH(.055, 10, 8), red, [0, .16 + (k === 1 ? .03 : 0), -.05 + k * .06]);
  add(head, SPH(.05, 10, 8), red, [0, -.1, .14], [0, 0, 0], [.8, 1.4, .8]); add(head, new THREE.ConeGeometry(.055, .14, 10), yel, [0, -.02, .2], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) A.eyes.push(eye(head, [s * .09, .05, .12], .05));
  A.mouth = new THREE.Object3D(); A.holder = group(head, [0, -.03, .27]);
  A.legs = [-1, 1].map(s => { const l = group(A.rig, [s * .1, .26, 0]); add(l, new THREE.CylinderGeometry(.022, .022, .26, 6), yel, [0, -.13, 0]); for (const a of [-.5, 0, .5]) add(l, new THREE.CylinderGeometry(.014, .014, .12, 5), yel, [Math.sin(a) * .05, -.25, Math.cos(a) * .05], [Math.PI / 2, 0, -a]); return l; });
  keep(A.root);
  A.update = (dt, t) => { blink(A, dt);
    if (A.mode === 'palm') { A.rig.rotation.z = Math.sin(t * 38) * .03; A.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * (.2 + Math.abs(Math.sin(t * 9)) * .3)); }
    else if (A.mode === 'home') { A.rig.rotation.z = 0; const p = (t * .6) % 3; head.rotation.x = p < .4 && A.chewT <= 0 ? Math.sin(p / .4 * Math.PI) * .9 : 0; A.wings.forEach(w => w.rotation.z *= .9); } };
  return A; }

/* ---------------- food & props (origin = where it is held) ---------------- */
function bananas() { const g = new THREE.Group(), y = std('#facc15', { roughness: .55 }), br = std('#713f12');
  for (let i = 0; i < 4; i++) { const b = group(g, [0, 0, 0], [0, (i - 1.5) * .35, 0]); add(b, new THREE.TorusGeometry(.17, .045, 8, 16, 1.7), y, [0, -.17, 0], [0, Math.PI / 2, Math.PI / 2 - .3]); add(b, SPH(.03, 6, 5), br, [0, -.02, -.17]); }
  add(g, new THREE.CylinderGeometry(.035, .04, .1, 8), std('#65a30d'), [0, .02, 0]); return keep(g); }
/* corn = British "зерно": golden wheat ears (not a maize cob) */
const GOLD = std('#e2b04a', { roughness: .7 }), STRAW = std('#c8a24a', { roughness: .8 });
function ear(parent, p, r) { const e = group(parent, p, r); add(e, new THREE.CylinderGeometry(.007, .009, .34, 5), STRAW, [-.17, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) add(e, SPH(.022, 6, 5), GOLD, [.03 + i * .028, s * .016, 0], [0, 0, s * .5], [1.5, .9, .9]);
  for (let i = 0; i < 5; i++) add(e, new THREE.CylinderGeometry(.002, .002, .12, 3), STRAW, [.07 + i * .03, .05, 0], [0, 0, -.9]); return e; }
function cornCob() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) ear(g, [0, (i - 2) * .018, (i - 2) * .015], [0, (i - 2) * .12, (i - 2) * .14]);
  add(g, new THREE.TorusGeometry(.03, .008, 5, 10), std('#b91c1c'), [-.12, 0, 0], [0, Math.PI / 2, 0]); return keep(g); }
function grainPile() { const g = new THREE.Group(); for (let i = 0; i < 34; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * .2;
  add(g, SPH(.016, 6, 4), GOLD, [Math.cos(a) * r, .012 + (.2 - r) * .12 * Math.random(), Math.sin(a) * r], [0, Math.random() * 3, 0], [1.5, 1, 1]); } return keep(g); }
function grassTuft() { const g = new THREE.Group(); for (let i = 0; i < 9; i++) add(g, new THREE.ConeGeometry(.025, rnd(.25, .4), 5), std(['#16a34a', '#22c55e', '#4ade80'][i % 3]), [rnd(-.08, .08), .1, rnd(-.04, .04)], [rnd(-.5, .5), 0, rnd(-.6, .6)]);
  add(g, SPH(.03, 6, 5), std('#fde047'), [.05, .28, 0]); return keep(g); }
function fish(s = 1, col = '#60a5fa') { const g = new THREE.Group(), m = phy(col, { roughness: .25, metalness: .3, clearcoat: .6 });
  add(g, SPH(.16, 18, 12), m, [0, 0, 0], [0, 0, 0], [1.6, .9, .45]); add(g, new THREE.ConeGeometry(.14, .18, 4), m, [-.32, 0, 0], [0, 0, Math.PI / 2], [1, 1, .25]);
  add(g, new THREE.ConeGeometry(.06, .1, 4), m, [0, .14, 0], [0, 0, -.3], [1, 1, .25]); for (const z of [-1, 1]) add(g, SPH(.025, 8, 6), BLACK, [.17, .04, z * .065]);
  g.scale.setScalar(s); return keep(g); }
function drumstick() { const g = new THREE.Group(); add(g, SPH(.13, 16, 12), std('#b45309', { roughness: .6 }), [.1, 0, 0], [0, 0, 0], [1.4, 1, 1]); add(g, new THREE.CylinderGeometry(.03, .03, .22, 8), std('#fffbeb'), [-.12, 0, 0], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) add(g, SPH(.04, 8, 6), std('#fffbeb'), [-.24, s * .03, 0]); return keep(g); }
function crab() { const g = new THREE.Group(), r = phy('#ef4444', { roughness: .4, clearcoat: .5 }); add(g, SPH(.15, 16, 12), r, [0, 0, 0], [0, 0, 0], [1.3, .6, 1]);
  const cl = [-1, 1].map(s => { const c = group(g, [s * .2, .03, .12]); add(c, SPH(.07, 10, 8), r, [s * .05, 0, .06]); add(c, new THREE.ConeGeometry(.03, .09, 6), r, [s * .07, .02, .13], [Math.PI / 2, 0, 0]); return c; });
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.01, .01, .1, 5), r, [s * .05, .1, .08]); add(g, SPH(.03, 8, 6), WHITE, [s * .05, .16, .08]); add(g, SPH(.015, 6, 5), BLACK, [s * .05, .165, .105]);
    for (let k = 0; k < 3; k++) add(g, new THREE.CylinderGeometry(.012, .012, .14, 5), r, [s * .18, -.04, -.06 + k * .06], [0, 0, s * 1.1]); }
  g.userData.claws = cl; return keep(g); }
function rabbit() { const g = new THREE.Group(), f = std('#f5f5f4', { roughness: 1 }), p = std('#fda4af');
  add(g, SPH(.16, 14, 10), f, [0, .16, 0], [0, 0, 0], [1, 1.1, 1.1]); const h = group(g, [0, .36, .08]); add(h, SPH(.11, 14, 10), f);
  for (const s of [-1, 1]) { const e = group(h, [s * .05, .1, -.02], [0, 0, -s * .15]); add(e, new THREE.CapsuleGeometry(.03, .16, 4, 8), f, [0, .1, 0]); add(e, new THREE.CapsuleGeometry(.015, .12, 4, 6), p, [0, .1, .02]); eye(h, [s * .045, .02, .09], .03); }
  add(h, SPH(.02, 6, 5), p, [0, -.02, .11]); add(g, SPH(.06, 8, 6), f, [0, .14, -.17]); return keep(g); }
function egg() { const g = new THREE.Group(); add(g, SPH(.08, 14, 10), std('#fef3c7', { roughness: .4 }), [0, .09, 0], [0, 0, 0], [1, 1.3, 1]); return keep(g); }
const FOOD = { bananas, corn: cornCob, grass: grassTuft, fish: () => fish(1), 'other animals': () => drumstick() };

/* ---------------- decor ---------------- */
function palm(parent, p, h = 4, lean = .25, ry = 0) { const g = group(parent, p, [0, ry, 0]), bark = std('#8b5e34', { roughness: 1 }), leaf = std('#22a34a', { roughness: .8, side: THREE.DoubleSide });
  const N = 9; let top = V(0, 0, 0);
  for (let i = 0; i < N; i++) { const k = i / N, x = Math.pow(k, 2) * lean * h, y = k * h; add(g, new THREE.CylinderGeometry(.13 - k * .04, .16 - k * .04, h / N + .02, 10), i % 2 ? bark : std('#7a5230', { roughness: 1 }), [x, y + h / N / 2, 0], [0, 0, -lean * k * 1.2]); top = V(lean * h, h, 0); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const f = group(g, [top.x, top.y, 0], [0, a, 0]);
    for (let k = 0; k < 4; k++) add(f, SPH(.32, 10, 6), leaf, [.32 + k * .42, .05 - k * k * .07, 0], [0, 0, -.2 - k * .18], [1.05, .12, .45 - k * .07]); }
  for (let i = 0; i < 3; i++) add(g, SPH(.11, 12, 10), std('#6b3f1d'), [top.x + Math.cos(i * 2) * .16, top.y - .16, Math.sin(i * 2) * .16]);
  return { g, top: V(p[0], p[1], p[2]).add(top.clone().applyAxisAngle(V(0, 1, 0), ry)) }; }
function bush(parent, p, s = 1, col = '#15803d') { const g = group(parent, p); g.scale.setScalar(s); const m = std(col, { roughness: .9 });
  [[0, .35, 0, .5], [.4, .28, .1, .38], [-.4, .3, -.05, .4], [.1, .6, -.1, .34]].forEach(([x, y, z, r]) => add(g, SPH(r, 12, 10), m, [x, y, z])); return g; }
function bigLeaf(parent, p, ry, s = 1, col = '#16a34a') { const g = group(parent, p, [0, ry, 0]); g.scale.setScalar(s); const m = std(col, { roughness: .7, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * .45; const l = group(g, [0, 0, 0], [0, a, 0]); add(l, new THREE.CylinderGeometry(.015, .02, .7, 5), std('#166534'), [0, .35, .1], [.3, 0, 0]); add(l, SPH(.3, 12, 8), m, [0, .68, .32], [.9, 0, 0], [.8, .1, 1.1]); } return g; }
function rock(parent, p, s, col = '#78716c') { return add(parent, new THREE.DodecahedronGeometry(s, 1), std(col, { roughness: .95, flatShading: true }), p, [rnd(0, 3), rnd(0, 3), 0], [1, .65, 1]); }

/* ---------------- the island ---------------- */
export const WILD_SCENES = {
  wild(world) {
    setSeed(32); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .45;
    const decor = group(sc); const fogCol = new THREE.Color('#7b8494'); sc.fog = new THREE.Fog(fogCol, 50, 170);
    /* sky dome: stormy grey → bright blue as the animals get home */
    const skyU = { uMood: { value: 0 } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uMood; varying vec3 vP; void main(){ float h = max(vP.y, 0.);
        vec3 lo = mix(vec3(.55,.56,.62), vec3(.86,.95,1.), uMood), hi = mix(vec3(.26,.27,.36), vec3(.2,.55,.97), uMood);
        vec3 c = mix(lo, hi, smoothstep(0., .5, h)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    dome.frustumCulled = false; dome.renderOrder = -10; sc.add(dome);
    const sunDisc = add(sc, SPH(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff4c2', fog: false, transparent: true, opacity: 0, toneMapped: false }), [60, 20, -220], [0, 0, 0], null, false);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(90); halo.position.copy(sunDisc.position); sc.add(halo);
    /* rainbow */
    const rbow = new THREE.Mesh(new THREE.RingGeometry(46, 54, 96, 1, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uOp: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uOp; varying vec2 vP; vec3 hsv(float h){ vec3 k = clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); return k; }
        void main(){ float r = (length(vP) - 46.) / 8.; float a = smoothstep(0., .12, r) * smoothstep(1., .88, r); gl_FragColor = vec4(hsv(.8 * (1. - r)), a * uOp * .75); }` }));
    rbow.position.set(4, -6, -95); sc.add(rbow);

    /* ground: sand at the sea, dark jungle green, light meadow green */
    const gt = tex(2048, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#e9cf8f'); gr.addColorStop(.07, '#e7cb88'); gr.addColorStop(.11, '#4b7f2d'); gr.addColorStop(.3, '#3f7a2a'); gr.addColorStop(.38, '#6aa84f'); gr.addColorStop(1, '#79b85a');
      x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const X = Math.random() * w; x.fillStyle = X < 160 ? `rgba(160,120,60,${rnd(.05, .15)})` : `hsla(${90 + Math.random() * 30},50%,${25 + Math.random() * 25}%,.35)`; x.fillRect(X, Math.random() * h, 2, 4); }
      x.fillStyle = 'rgba(180,140,80,.55)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(1420 + i * 9, 300 + Math.sin(i * .4) * 30, 30, 10, 0, 0, TAU); x.fill(); } });
    add(decor, new THREE.PlaneGeometry(60, 36), std('#ffffff', { map: gt, roughness: 1 }), [21, 0, -4], [-Math.PI / 2, 0, 0], null, false).receiveShadow = true;
    add(decor, new THREE.PlaneGeometry(3, 36), std('#e5c37e', { roughness: 1 }), [-10.3, -.35, -4], [-Math.PI / 2, -.24, 0], null, false);
    /* sea */
    const wt = tex(256, 256, (x, w, h) => { x.fillStyle = '#2b8fd6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { const X = Math.random() * w, Y = Math.random() * h; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 14, Y - 7, X + 28, Y); x.stroke(); } }, [30, 22]);
    const seaMat = std('#ffffff', { map: wt, roughness: .12, metalness: .15, emissive: '#075985', emissiveIntensity: .18 });
    add(sc, new THREE.PlaneGeometry(240, 160), seaMat, [-90, -.12, -20], [-Math.PI / 2, 0, 0], null, false).receiveShadow = true;
    const foam = add(sc, new THREE.PlaneGeometry(.5, 36, 1, 30), std('#ffffff', { transparent: true, opacity: .35, roughness: .4 }), [-9.7, -.1, -4], [-Math.PI / 2, 0, 0], null, false);
    for (const [x, z, s] of [[-11.4, -2.2, .9], [-12.2, -3.2, .6], [-19, -6, 1.2], [-14.5, 4.8, .5], [-22, 1, .8]]) rock(decor, [x, -.32, z], s);
    { const isl = group(decor, [-34, -.3, -30]); add(isl, SPH(5, 24, 12), std('#e9cf8f'), [0, -3.6, 0], [0, 0, 0], [1.4, 1, 1]); palm(isl, [0, 1.2, 0], 3.6, .3).g; palm(isl, [1.4, 1, .6], 3, -.25, 1); }
    const buoy = group(sc, [-17, -.1, 3.4]); add(buoy, new THREE.CylinderGeometry(.22, .3, .6, 16), std('#ef4444'), [0, .2, 0]); add(buoy, new THREE.CylinderGeometry(.23, .23, .14, 16), std('#ffffff'), [0, .3, 0]); add(buoy, SPH(.08, 8, 6), emis('#fde047', 2), [0, .62, 0]);
    /* jungle */
    const palms = [palm(decor, [-4.6, 0, -4.2], 4.3, .05), palm(decor, [-6.2, 0, -1.6], 3.8, -.3), palm(decor, [5.6, 0, -4.8], 4.6, .28, 2), palm(decor, [-1, 0, -7.5], 5, .2, 1), palm(decor, [3.6, 0, -8], 4.4, -.2)];
    const henPalm = palms[0];
    // the big jungle tree with a branch (for the cow's vine)
    const tree = group(decor, [0.2, 0, -5.4]); const bark = std('#6b4a2b', { roughness: 1 });
    add(tree, new THREE.CylinderGeometry(.45, .7, 6, 14), bark, [0, 3, 0]); add(tree, new THREE.CylinderGeometry(.18, .3, 3.4, 10), bark, [1.6, 5.3, .3], [0, 0, -1.25]);
    for (const [x, y, z, r] of [[0, 6.6, 0, 2], [1.9, 6.6, .6, 1.5], [-1.4, 6.2, -.2, 1.5], [3.2, 6.2, .2, 1.3], [.4, 7.4, -.8, 1.4]]) add(tree, SPH(r, 14, 10), std('#166534', { roughness: .9 }), [x, y, z]);
    for (const [x, l] of [[-.8, 3.4], [2.4, 2.8], [3.4, 2.2], [-1.6, 2.6]]) add(tree, new THREE.CylinderGeometry(.03, .03, l, 6), std('#3f6212'), [x, 6 - l / 2, .9]);
    for (const [x, z, s] of [[-3, -2.6, 1], [4.6, -2.4, 1.2], [-5.6, -6, 1.3], [6.8, -7, 1.4], [1.8, -3.6, .8], [-2.4, -6.6, 1.1]]) bush(decor, [x, 0, z], s, ['#15803d', '#166534', '#1e7a3a'][Math.floor(Math.random() * 3)]);
    for (const [x, z, ry, s] of [[-3.8, .4, .4, 1.1], [5.4, -.6, -.6, 1.2], [-.4, -2.8, 0, 1], [6.6, 1.4, -1, .9], [-5.2, 2.2, .9, .9]]) bigLeaf(decor, [x, 0, z], ry, s);
    const log = group(decor, [-2.2, 0, -1.2], [0, .45, 0]); add(log, new THREE.CylinderGeometry(.32, .36, 2.6, 16), std('#7c4a22', { roughness: 1 }), [0, .3, 0], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) add(log, new THREE.CircleGeometry(.33, 16), std('#d6a76c'), [s * 1.31, .3, 0], [0, s * Math.PI / 2, 0]);
    /* farm */
    const barn = group(decor, [15, 0, -5.2], [0, -.15, 0]); const red = std('#b91c1c', { roughness: .8 }), trim = std('#ffffff', { roughness: .6 }), roof = std('#44403c', { roughness: .9 });
    box(barn, 4, 2.6, 3, red, [0, 1.3, 0], [0, 0, 0], .04); const rs = new THREE.Shape(); rs.moveTo(-2.1, 0); rs.lineTo(0, 1.5); rs.lineTo(2.1, 0); rs.closePath();
    add(barn, new THREE.ExtrudeGeometry(rs, { depth: 3.0, bevelEnabled: false }), red, [0, 2.6, -1.5]); for (const s of [-1, 1]) box(barn, 2.6, .12, 3.3, roof, [s * 1.04, 3.33, 0], [0, 0, -s * .62], .02);
    box(barn, 1.6, 1.8, .08, trim, [0, .9, 1.52], [0, 0, 0], .02); box(barn, 1.4, 1.6, .1, red, [0, .9, 1.55], [0, 0, 0], .02);
    for (const s of [-1, 1]) add(barn, new THREE.BoxGeometry(.12, 2.1, .05), trim, [0, .9, 1.61], [0, 0, s * .72]); box(barn, .7, .7, .1, trim, [0, 3.2, 1.52], [0, 0, 0], .02); box(barn, .55, .55, .12, std('#3f2a14'), [0, 3.2, 1.53], [0, 0, 0], .02);
    const fence = std('#f5f0e6', { roughness: .8 });
    for (let i = 0; i <= 16; i++) { const x = 8.4 + i * .85; add(decor, new THREE.BoxGeometry(.12, .9, .12), fence, [x, .45, 9.6]); }
    for (const y of [.35, .7]) add(decor, new THREE.BoxGeometry(13.7, .09, .06), fence, [15.2, y, 9.6]);
    for (let i = 0; i < 15; i++) add(decor, new THREE.BoxGeometry(.12, .9, .12), fence, [22, .45, 9.6 - i * .9]);
    for (const y of [.35, .7]) add(decor, new THREE.BoxGeometry(.06, .09, 12.8), fence, [22, y, 3.3]);
    const strawT = tex(256, 128, (x, w, h) => { x.fillStyle = '#e2b84d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${150 + Math.random() * 80},${110 + Math.random() * 60},30,.6)`; x.beginPath(); const X = Math.random() * w, Y = Math.random() * h; x.moveTo(X, Y); x.lineTo(X + rnd(-12, 12), Y + rnd(-3, 3)); x.stroke(); } }, [2, 1]);
    const straw = std('#ffffff', { map: strawT, roughness: 1 });
    for (const [x, z, ry] of [[14, -1.4, .2], [18.6, -2.2, -.3], [19.4, -1.1, .9]]) add(decor, new THREE.CylinderGeometry(.55, .55, 1.1, 22), straw, [x, .55, z], [Math.PI / 2, ry, 0]);
    const coop = group(decor, [18.6, 0, .2], [0, -.5, 0]); for (const [x, z] of [[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]]) add(coop, new THREE.CylinderGeometry(.05, .05, .6, 6), std('#7c4a22'), [x, .3, z]);
    box(coop, 1.5, .9, 1.1, std('#facc15', { roughness: .8 }), [0, 1.05, 0], [0, 0, 0], .03); box(coop, .4, .45, .05, std('#3f2a14'), [0, .95, .56], [0, 0, 0], .02);
    for (const s of [-1, 1]) box(coop, .95, .07, 1.3, std('#dc2626'), [s * .4, 1.68, 0], [0, 0, -s * .55], .02); add(coop, new THREE.BoxGeometry(.3, .04, 1), std('#a16207'), [0, .45, .9], [.75, 0, 0]);
    { const cf = group(decor, [9, 0, -6.6]); const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(.02, .03, 1.3, 4), std('#c9a646', { roughness: .8 }), 66), lf = new THREE.InstancedMesh(SPH(.14, 6, 4), std('#b5a43c', { roughness: .8 }), 66), cb = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.05, .2, 3, 6), std('#e2b04a', { roughness: .7 }), 66);
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); let k = 0;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 11; c++, k++) { const x = c * .55 + rnd(-.1, .1), z = r * .6 + rnd(-.1, .1);
        const tilt = rnd(-.12, .12); Q.setFromEuler(E.set(0, 0, tilt)); M.compose(V(x, .65, z), Q, V(1, rnd(.9, 1.1), 1)); st.setMatrixAt(k, M); E.set(rnd(-.3, .3), rnd(0, 3), 1.1); Q.setFromEuler(E); M.compose(V(x + .1, .5, z), Q, V(1.8, .18, .5)); lf.setMatrixAt(k, M);
        Q.setFromEuler(E.set(0, 0, tilt + .15)); M.compose(V(x - tilt * 1.3, 1.42, z), Q, V(1, 1, 1)); cb.setMatrixAt(k, M); }
      [st, lf, cb].forEach(m => { m.castShadow = true; m.receiveShadow = true; cf.add(m); }); }
    add(decor, new THREE.BoxGeometry(1.6, .35, .5), std('#8b5e34'), [12.2, .18, -2.2]); add(decor, new THREE.BoxGeometry(1.45, .05, .38), std('#38bdf8', { roughness: .1 }), [12.2, .34, -2.2]);
    for (const [x, z] of [[20.6, -3.4], [21.2, -2.8], [8.2, -3.6]]) { const sf = group(decor, [x, 0, z]); add(sf, new THREE.CylinderGeometry(.04, .05, 2.2, 6), std('#4d7c0f'), [0, 1.1, 0]); add(sf, new THREE.CylinderGeometry(.34, .34, .06, 16), std('#facc15'), [0, 2.2, .06], [Math.PI / 2 - .3, 0, 0]); add(sf, new THREE.CylinderGeometry(.17, .17, .08, 14), std('#78350f'), [0, 2.2, .09], [Math.PI / 2 - .3, 0, 0]); }
    /* signposts (same colours as the answer chips) */
    for (const [txt, col, x, z, ry] of [['SEA', '#0284c7', -8.6, 3.2, .35], ['JUNGLE', '#16a34a', -6.9, 2.4, .2], ['FARM', '#c2410c', 9.4, 3.4, -.3]]) {
      const s = group(decor, [x, 0, z], [0, ry, 0]); add(s, new THREE.CylinderGeometry(.06, .07, 1.5, 8), std('#7c4a22'), [0, .75, 0]); box(s, 1.5, .56, .08, std('#8b5e34'), [0, 1.35, 0], [0, 0, 0], .02);
      add(s, new THREE.PlaneGeometry(1.42, .5), std('#ffffff', { map: signTex(txt, col), roughness: .6 }), [0, 1.35, .045], [0, 0, 0], null, false); }
    mergeStatic(decor);

    /* light */
    const sun = sunLight(sc, '#fff1d6', 1, V(-10, 22, 16), V(2, 0, -2), 24); const hemi = new THREE.HemisphereLight('#dbeafe', '#3f6212', .7); sc.add(hemi);
    /* storm: dark clouds + rain + lightning (they go away as the island gets fixed) */
    const cloudM = std('#4b5563', { roughness: 1, transparent: true }); const clouds = [];
    for (const [x, y, z, s] of [[-14, 11, -6, 1.6], [-2, 13, -10, 2], [10, 11.5, -7, 1.7], [20, 12, -12, 1.5], [-24, 12, -14, 1.6], [4, 14.5, -20, 2.2]]) {
      const c = group(sc, [x, y, z]); c.scale.setScalar(s); [[0, 0, 0, 1.5], [1.6, -.3, .2, 1.1], [-1.5, -.3, -.1, 1.2], [.6, .6, -.3, 1.1], [-.6, .5, .3, .9]].forEach(([a, b, d, r]) => add(c, SPH(r, 14, 10), cloudM, [a, b, d], [0, 0, 0], null, false));
      c.userData.base = c.position.clone(); clouds.push(c); }
    const RN = LOW ? 260 : 600, rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6);
    for (let i = 0; i < RN; i++) { const x = rnd(-26, 26), y = rnd(0, 13), z = rnd(-14, 9); rp.set([x, y, z, x + .05, y - .45, z], i * 6); }
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: .55 })); rain.frustumCulled = false; sc.add(rain);
    /* flowers bloom one by one, butterflies come at half way */
    const FN = 110, fl = { st: new THREE.InstancedMesh(new THREE.CylinderGeometry(.015, .015, .3, 4), std('#15803d'), FN), pe: new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.11, 0), std('#ffffff', { roughness: .6 }), FN), ce: new THREE.InstancedMesh(SPH(.05, 6, 4), std('#fde047', { emissive: '#f59e0b', emissiveIntensity: .25 }), FN) };
    const FL = Array.from({ length: FN }, (_, i) => { let x, z; do { x = rnd(-8, 22); z = rnd(-6, 5.5); } while ((x > 13 && x < 20 && z < -2.5) || (x > 8.6 && x < 15 && z < -3.6)); return { x, z, th: Math.random(), s: rnd(.7, 1.25), c: ['#f472b6', '#fb7185', '#c084fc', '#60a5fa', '#ffffff', '#fb923c', '#facc15'][i % 7] }; });
    FL.forEach((f, i) => fl.pe.setColorAt(i, new THREE.Color(f.c))); Object.values(fl).forEach(m => { m.castShadow = false; m.receiveShadow = true; sc.add(m); });
    const MM = new THREE.Matrix4(), QQ = new THREE.Quaternion();
    function setFlowers(m) { FL.forEach((f, i) => { const k = THREE.MathUtils.smoothstep(m, f.th * .9, f.th * .9 + .1) * f.s, s = Math.max(k, .0001);
      MM.compose(V(f.x, .15 * s, f.z), QQ.identity(), V(s, s, s)); fl.st.setMatrixAt(i, MM); MM.compose(V(f.x, .3 * s, f.z), QQ.identity(), V(s, s * .45, s)); fl.pe.setMatrixAt(i, MM); MM.compose(V(f.x, .34 * s, f.z + .02), QQ.identity(), V(s, s, s)); fl.ce.setMatrixAt(i, MM); });
      Object.values(fl).forEach(m => m.instanceMatrix.needsUpdate = true); }
    const flies = Array.from({ length: 7 }, (_, i) => { const b = group(sc, [0, 0, 0]), c = ['#f472b6', '#facc15', '#60a5fa', '#a78bfa', '#fb923c', '#34d399', '#f87171'][i], m = std(c, { side: THREE.DoubleSide, roughness: .6, emissive: c, emissiveIntensity: .25 });
      const w = [-1, 1].map(s => { const g = group(b); add(g, new THREE.CircleGeometry(.12, 10), m, [s * .1, 0, 0], [-Math.PI / 2, 0, 0], [1, 1.3, 1], false); return g; }); b.userData = { w, cx: rnd(-6, 20), cz: rnd(-4, 4), r: rnd(.8, 2), sp: rnd(.4, .9), ph: rnd(0, 6) }; b.visible = false; return b; });

    /* ---------------- the five animals ---------------- */
    const pop = bursts(sc);
    const A = { leopard: makeLeopard(), cow: makeCow(), seal: makeSeal(), gorilla: makeGorilla(), hen: makeHen() };
    A.cow.root.scale.setScalar(1.05); A.hen.root.scale.setScalar(1.35); A.seal.root.scale.setScalar(1.15); A.gorilla.root.scale.setScalar(1.15);
    Object.values(A).forEach(a => sc.add(a.root));
    // the cow's vine swing + the gorilla's surfboard
    const swing = group(sc, [2.0, 5.25, -4.6]); const vine = add(swing, new THREE.CylinderGeometry(.035, .035, 2.6, 6), std('#3f6212'), [0, -1.3, 0]); vine.userData.keep = true;
    const board = group(sc, [-16.5, -.08, -1]); add(board, new THREE.CapsuleGeometry(.36, 1.9, 6, 12), std('#ffffff', { roughness: .3 }), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, .14]);
    add(board, new THREE.BoxGeometry(.2, .05, 2.4), std('#f97316'), [0, .045, 0]); keep(board); board.rotation.x = 0;
    const W = n => n.getWorldPosition(V(0, 0, 0));

    /* where each animal is wrong / right (book order) */
    const SPOT = {
      leopard: { bad: { p: V(-13.2, -.55, 2.0), ry: .5, mode: 'float' }, good: { p: V(-2.15, .22, -1.0), ry: .25 }, place: 'jungle' },
      cow: { bad: { p: V(0, 0, 0), ry: 0, mode: 'vine' }, good: { p: V(11.2, 0, 1.0), ry: -.6 }, place: 'farm' },
      seal: { bad: { p: V(14.0, 1.0, -1.4), ry: -.3, mode: 'bale' }, good: { p: V(-11.35, .32, -2.1), ry: .7 }, place: 'sea' },
      gorilla: { bad: { p: V(-16.5, -.02, -1), ry: .8, mode: 'surf' }, good: { p: V(2.9, 0, -.6), ry: -.35 }, place: 'jungle' },
      hen: { bad: { p: henPalm.top.clone().add(V(0, .05, .1)), ry: 1.0, mode: 'palm' }, good: { p: V(16.2, 0, 2.0), ry: -.4 }, place: 'farm' } };
    const ORDER = ['leopard', 'cow', 'seal', 'gorilla', 'hen'];
    const state = {}; let held = {};
    const bub = {}; ORDER.forEach(k => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.center.set(.5, 0); s.renderOrder = 40; s.visible = false; sc.add(s); bub[k] = s; });
    const HEAD = { leopard: 1.75, cow: 2.35, seal: 1.85, gorilla: 2.65, hen: 1.6 };
    function say(k, text, ms = 2600, bg = '#ffffff', ink = '#1e293b', big = 1) { const s = bub[k], { t, w, h } = bubbleTex(text, bg, ink); if (s.material.map) s.material.map.dispose(); s.material.map = t; s.material.needsUpdate = true;
      s.userData.sx = w * .0042 * big; s.userData.sy = h * .0042 * big; s.visible = true; s.scale.set(.01, .01, 1); clearTimeout(s.userData.h);
      G() && G().to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .4, ease: 'back.out(2.2)' }); if (ms) s.userData.h = setTimeout(() => hush(k), ms); }
    function hush(k) { const s = bub[k]; if (!s.visible) return; G() ? G().to(s.scale, { x: .01, y: .01, duration: .2, onComplete: () => { s.visible = false; } }) : (s.visible = false); }
    function setFood(k, name, animate) { const a = A[k]; if (held[k]) { a.holder.remove(held[k]); held[k] = null; }
      const f = FOOD[name](); if (k === 'hen') f.scale.setScalar(name === 'fish' ? 1.05 : .6); if (k === 'gorilla' && name === 'other animals') { const c = crab(); f.visible = false; f.add(c); a.crab = c; c.scale.setScalar(1.5); c.position.set(0, -.04, .1); c.rotation.set(-.2, 0, 0); }
      if (name === 'fish' && k === 'hen') { f.rotation.set(0, -Math.PI / 2, -.3); f.position.z = .17; } if (name === 'grass' || name === 'other animals') f.rotation.set(0, Math.PI / 2, 0);
      if (k === 'gorilla' && name === 'bananas') { f.rotation.set(Math.PI, 0, 0); f.scale.setScalar(1.7); } if (name === 'corn' && k !== 'hen') f.scale.setScalar(1.9);
      a.holder.add(f); held[k] = f; if (k === 'gorilla' && name === 'other animals') { f.visible = true; f.children.forEach(c => { if (c !== a.crab) c.visible = false; }); }
      if (animate && G()) { f.position.set(0, 2.2, 0); f.scale.multiplyScalar(.01); const s = f.scale.x * 100; G().to(f.position, { y: 0, duration: .7, ease: 'bounce.out' }); G().to(f.scale, { x: s, y: s, z: s, duration: .5, ease: 'back.out(2)' }); } return f; }
    function place(k, good) { const a = A[k], S = good ? SPOT[k].good : SPOT[k].bad; [a.root.position, a.root.rotation, a.rig.position, a.rig.rotation].forEach(kill);
      a.rig.position.set(0, 0, 0); a.rig.rotation.set(0, 0, 0); a.root.rotation.set(0, S.ry, 0); a.mode = good ? 'home' : S.mode;
      if (k === 'cow') { if (good) { sc.add(a.root); a.root.position.copy(S.p); a.hang(false); } else { swing.add(a.root); a.root.position.set(.3, -3.95, -.6); a.root.rotation.set(0, Math.PI / 2 - .2, 0); a.hang(true); } }
      else a.root.position.copy(S.p);
      if (k === 'leopard') { a.ring.visible = a.mask.visible = !good; a.lie(good); a.ring.scale.setScalar(1); a.mask.scale.setScalar(1); }
      if (k === 'seal') { a.hat.visible = !good; a.hat.position.set(0, .25, -.02); a.flies.forEach(f => f.visible = !good); }
      if (k === 'gorilla') { a.glasses.visible = !good; board.position.set(-16.5, -.08, -1); board.rotation.set(0, .8, 0); board.visible = true; if (!good) { a.root.position.copy(board.position).add(V(0, .06, 0)); } else { board.position.set(-9.2, -.1, -.2); board.rotation.set(0, 1.2, .1); } }
      if (k === 'hen') { a.wings.forEach(w => w.rotation.set(0, 0, 0)); } }
    const extras = []; const clearExtras = () => extras.splice(0).forEach(o => { kill(o.position); kill(o.scale); kill(o.rotation); o.parent && o.parent.remove(o); });
    function reset() { clearExtras(); pop.clear(); ORDER.forEach(k => { state[k] = { place: false, food: false }; place(k, false); setFood(k, { leopard: 'bananas', cow: 'corn', seal: 'grass', gorilla: 'other animals', hen: 'fish' }[k]); A[k].mouth.rotation.z = 0; hush(k); }); }
    reset();

    /* ---------------- camera ---------------- */
    const BASE = { cover: { pos: V(-31, 8.5, 15), tgt: V(1, 1.2, -3), fov: 38, shift: .26 }, final: { pos: V(-31, 9, 15), tgt: V(1, 1.6, -3), fov: 38, shift: .3 } }, cams = {};
    /* portrait iPad: the card sits on top, so move the camera back and up — the animal appears in the lower half */
    const fit = c => { if (!window.__portrait) return c; const dir = c.pos.clone().sub(c.tgt), D = dir.length() * 1.3, up = D * .17;
      return { pos: c.tgt.clone().add(dir.normalize().multiplyScalar(D)).add(V(0, up, 0)), tgt: c.tgt.clone().add(V(0, up, 0)), fov: 44, shift: 0 }; };
    const camOf = (k, at) => { const a = A[k], p = at ? at.clone() : W(a.root), hen = k === 'hen' && !state[k].place, cow = k === 'cow' && !state[k].place;
      if (hen) return { pos: p.clone().add(V(1.8, .5, 7.6)), tgt: p.clone().add(V(0, .7, 0)), fov: 36, shift: .2 };
      if (cow) return { pos: p.clone().add(V(1.0, 1.5, 8.4)), tgt: p.clone().add(V(0, 1.0, 0)), fov: 38, shift: .2 };
      const d = { leopard: 7.2, cow: 8.6, seal: 7.2, gorilla: 8.2, hen: 6.4 }[k];
      return { pos: p.clone().add(V(1.1, d * .32, d)), tgt: p.clone().add(V(0, { hen: 1.0, gorilla: 1.7 }[k] ?? 1.25, 0)), fov: 36, shift: .2 }; };
    const S = { scene: sc, exposure: 1.0, bloom: { strength: .25, radius: .5, threshold: .92 }, grade: { vig: .25, sat: 1.06 }, cams };
    S.camFor = k => { cams['v_' + k] = fit(BASE[k] ? { ...BASE[k], pos: BASE[k].pos.clone(), tgt: BASE[k].tgt.clone() } : camOf(k)); return 'v_' + k; };
    let follow = null; const view = world.view;
    function flyCam(k, dur) { const c = fit(camOf(k, SPOT[k].good.p)); [view.pos, view.tgt].forEach(kill); G() && G().to(view.pos, { x: c.pos.x, y: c.pos.y, z: c.pos.z, duration: dur, ease: 'power2.inOut' }); follow = { k, until: performance.now() + dur * 1000, tgt: c.tgt }; }

    /* fly an animal along an arc (with a spin) */
    function arc(a, to, { apex = 3.5, dur = 1.8, spin = 1, ry = 0, onLand } = {}) { const g = G(); const from = W(a.root); if (a.root.parent !== sc) { sc.add(a.root); a.root.position.copy(from); a.root.rotation.set(0, a.root.rotation.y, 0); }
      const mid = from.clone().lerp(to, .5); mid.y = Math.max(from.y, to.y) + apex; const o = { k: 0 }, P = V(0, 0, 0); a.mode = 'fly';
      if (!g) { a.root.position.copy(to); onLand && onLand(); return; }
      g.to(a.root.rotation, { y: ry, duration: dur, ease: 'power1.inOut' });
      g.to(o, { k: 1, duration: dur, ease: 'power1.inOut', onUpdate: () => { const t = o.k, u = 1 - t; P.set(u * u * from.x + 2 * u * t * mid.x + t * t * to.x, u * u * from.y + 2 * u * t * mid.y + t * t * to.y, u * u * from.z + 2 * u * t * mid.z + t * t * to.z); a.root.position.copy(P); a.rig.rotation.x = -spin * TAU * t; },
        onComplete: () => { a.rig.rotation.x = 0; a.root.position.copy(to); g.fromTo(a.rig.scale, { x: 1.25, y: .7, z: 1.25 }, { x: 1, y: 1, z: 1, duration: .6, ease: 'elastic.out(1,.4)' }); onLand && onLand(); } }); }
    const later = (f, ms) => { const h = setTimeout(f, ms); TM.push(h); }; const TM = [];

    /* ---------------- corrections ---------------- */
    function fixPlace(k) { const a = A[k], to = SPOT[k].good.p, g = G(); state[k].place = true; hush(k); let dur = 2.0;
      if (k === 'leopard') { sfx('splash'); pop(W(a.root).add(V(0, .4, 0)), ['#bae6fd', '#ffffff', '#38bdf8'], 22, { spread: 1, up: 1.6, fall: true, dur: 1.1 });
        [a.ring, a.mask].forEach((m0, i) => { const m = m0.clone(); m0.parent.add(m); sc.attach(m); m0.visible = false; const wp = W(m); extras.push(m); g && g.to(m.position, { x: wp.x + (i ? 2 : -2.5), y: wp.y + 5, z: wp.z + 1, duration: 1.4, ease: 'power2.out' }); g && g.to(m.rotation, { x: 6, z: 4, duration: 1.4 }); g && g.to(m.scale, { x: .01, y: .01, z: .01, duration: .5, delay: 1 }); });
        a.legs.forEach(l => l.rotation.x = 0);
        later(() => { sfx('whoosh'); arc(a, to, { apex: 5, dur: 2.0, spin: 1, ry: SPOT[k].good.ry, onLand: () => { a.mode = 'home'; a.lie(true); sfx('thud'); pop(W(a.root), '#a16207', 12, { spread: .8, up: .5 }); say(k, 'Ahh… the jungle!'); sfx('purr'); } }); }, 350); dur = 2.4; }
      if (k === 'cow') { sfx('moo'); say(k, 'Moooo!', 1600); const sw = swing.rotation; kill(sw); g && g.to(sw, { z: -.7, duration: .5, ease: 'power2.in' });
        later(() => { sfx('whoosh'); a.hang(false); arc(a, to, { apex: 6, dur: 2.3, spin: 1, ry: SPOT[k].good.ry, onLand: () => { a.mode = 'home'; sfx('thud'); pop(W(a.root), ['#a16207', '#84cc16'], 16, { spread: 1, up: .6 }); say(k, 'Moo! My farm!'); later(() => sfx('bell'), 300); } }); g && g.to(sw, { z: 0, duration: 3, ease: 'elastic.out(1,.3)' }); }, 500); dur = 2.8; }
      if (k === 'seal') { sfx('honk'); const hat = a.hat.clone(); a.hat.parent.add(hat); sc.attach(hat); a.hat.visible = false; const hp = W(hat); extras.push(hat); g && g.to(hat.position, { y: hp.y + 3, x: hp.x + 1.5, duration: 1.2, ease: 'power2.out' }); g && g.to(hat.rotation, { y: 8, duration: 1.2 }); g && g.to(hat.scale, { x: .01, y: .01, z: .01, duration: .4, delay: .9 }); a.flies.forEach(f => f.visible = false);
        later(() => { sfx('whoosh'); say(k, 'Wheee!', 1500); arc(a, to, { apex: 6, dur: 2.6, spin: 2, ry: SPOT[k].good.ry, onLand: () => { a.mode = 'home'; sfx('splash'); pop(W(a.root), ['#bae6fd', '#ffffff', '#38bdf8'], 24, { spread: 1.1, up: 1.8, fall: true, dur: 1.2 }); later(() => { say(k, 'Splash! The sea!'); sfx('honk'); }, 400); } }); }, 300); dur = 3.0; }
      if (k === 'gorilla') { sfx('wave'); const beach = V(-9.4, -.05, -.4); const o = { x: a.root.position.x, z: a.root.position.z };
        g && g.to([board.position, a.root.position], { x: beach.x, z: beach.z, duration: 1.4, ease: 'power2.in', onUpdate: () => { if (Math.random() < .5) pop(W(board), '#ffffff', 2, { spread: .5, up: .5, dur: .6 }); } });
        g && g.to(board.rotation, { y: 1.2, z: .1, duration: 1.4 });
        later(() => { sfx('whoosh'); a.glasses.visible = false; pop(W(a.head), '#111827', 6, { spread: .4, up: .6 }); arc(a, to, { apex: 3.5, dur: 1.6, spin: 0, ry: SPOT[k].good.ry, onLand: () => { a.mode = 'home'; sfx('thud'); pop(W(a.root), '#a16207', 12, { spread: .8, up: .5 }); later(() => { a.drum(); say(k, 'Home, sweet jungle!', 3000); }, 300); } }); }, 1450); dur = 3.2; }
      if (k === 'hen') { sfx('cluck'); say(k, 'Cluck! Help!', 1400); a.mode = 'fly';
        const flap = g && g.to(a.wings.map(w => w.rotation), { z: (i) => (i ? -1.2 : 1.2), duration: .08, yoyo: true, repeat: 40 });
        later(() => { arc(a, to, { apex: 2, dur: 2.4, spin: 0, ry: SPOT[k].good.ry, onLand: () => { flap && flap.kill(); a.wings.forEach(w => w.rotation.z = 0); a.mode = 'home'; sfx('cluck'); pop(W(a.root), ['#ffffff', '#fde68a'], 10, { spread: .5, up: .6 }); say(k, 'Cluck! My farm!'); } });
          for (let i = 0; i < 6; i++) later(() => pop(W(a.root).add(V(0, .6, 0)), '#ffffff', 3, { spread: .4, up: -.4, dur: 1.4, size: .14 }), i * 350); }, 500); dur = 3.0; }
      flyCam(k, dur); return dur; }
    function fixFood(k, name) { const a = A[k], g = G(); state[k].food = true; hush(k); const old = held[k];
      if (old) { const wp = W(old); sc.attach(old); extras.push(old); held[k] = null; const side = k === 'hen' || k === 'seal' ? 1 : -1;
        if (k === 'gorilla' && a.crab) { const c = a.crab; old.visible = true; g && g.to(old.position, { y: wp.y - .2, x: wp.x - 1.2, duration: .5, ease: 'power2.in' }); g && g.to(old.scale, { x: 1, y: 1, z: 1, duration: .3 });
          later(() => { if (c.userData.claws) g && g.to(c.userData.claws.map(q => q.rotation), { z: .6, duration: .12, yoyo: true, repeat: 7 }); g && g.to(old.position, { x: wp.x - 4, duration: 2.2, ease: 'none' }); g && g.to(old.rotation, { y: -1.2, duration: .3 }); }, 520); sfx('scuttle'); }
        else { sfx('pop'); g && g.to(old.position, { x: wp.x + side * 2.2, y: wp.y + 2.4, z: wp.z + 1, duration: 1, ease: 'power2.out' }); g && g.to(old.rotation, { x: 7, y: 5, duration: 1 }); g && g.to(old.scale, { x: .01, y: .01, z: .01, duration: .4, delay: .7 }); } }
      later(() => { sfx('drop'); const f = setFood(k, name, true); pop(W(a.holder).add(V(0, .2, 0)), ['#fde047', '#ffffff', '#86efac'], 14, { spread: .5, up: .7, add: true, size: .14 });
        later(() => { a.chewT = 2.2; sfx('yum'); say(k, { leopard: 'Mmm… dinner!', cow: 'Mmm, grass!', seal: 'Fish! Yummy!', gorilla: 'Bananas! Yum!', hen: 'Corn! Cluck-cluck!' }[k], 2800); a.mouth.rotation.z = Math.PI;
          if (k === 'leopard') { const r = rabbit(); const p = W(a.root); r.position.copy(p).add(V(-1.1, -.22, 1.3)); r.rotation.y = .5; r.scale.setScalar(.01); sc.add(r); extras.push(r);
            g && g.to(r.scale, { x: 1.2, y: 1.2, z: 1.2, duration: .35, ease: 'back.out(2)', delay: .6 });
            later(() => { sfx('eek'); g && g.to(r.rotation, { y: 1.5, duration: .15 }); g && g.to(r.position, { x: '+=7', z: '+=1.5', duration: 1.6, ease: 'power1.in' }); g && g.to(r.position, { y: '+=.4', duration: .16, yoyo: true, repeat: 9, ease: 'power1.out' }); g && g.to(r.scale, { x: .01, y: .01, z: .01, duration: .3, delay: 1.5 }); }, 1500); }
          if (k === 'seal') { g && g.fromTo(a.flips.map(f => f.rotation), { x: 0 }, { x: -.9, duration: .14, yoyo: true, repeat: 7 }); later(() => sfx('clap'), 100); }
          if (k === 'hen') { const gp = grainPile(), p = W(a.root); gp.position.copy(p).add(V(Math.sin(a.root.rotation.y) * .45, 0, Math.cos(a.root.rotation.y) * .45)); gp.scale.setScalar(.01); sc.add(gp); extras.push(gp); g && g.to(gp.scale, { x: 1.3, y: 1.3, z: 1.3, duration: .5, ease: 'back.out(2)' }); }
          if (k === 'hen') later(() => { const e = egg(), p = W(a.root); e.position.copy(p).add(V(-.35, 0, -.25)); e.scale.setScalar(.01); sc.add(e); extras.push(e); sfx('egg'); g && g.to(e.scale, { x: 1.3, y: 1.3, z: 1.3, duration: .5, ease: 'back.out(3)' }); pop(e.position.clone().add(V(0, .2, 0)), ['#fde047', '#ffffff'], 10, { add: true, size: .12, spread: .4 }); }, 1600);
          if (k === 'gorilla' && a.mode === 'home') { g && g.to(a.arms[0].rotation, { x: -2.3, z: -.05, duration: .5, ease: 'back.out(1.6)' }); g && g.to(a.arms[0].userData.el.rotation, { x: -1.2, duration: .5 }); }
          if (k === 'cow') later(() => sfx('moo'), 1400); }, 650); }, old ? 420 : 0);
      return 2.5; }
    S.fix = (k, what, name) => what === 'place' ? fixPlace(k) : fixFood(k, name);
    S.state = state; S.reset = () => { TM.splice(0).forEach(clearTimeout); reset(); };
    S.greet = k => { const st = state[k]; if (!st.place || !st.food) say(k, { leopard: 'Glub… Help!', cow: 'Moo! Help!', seal: 'Ork? A farm?!', gorilla: 'Surf? Me?!', hen: 'Cluck! Too high!' }[k], 3200, '#fee2e2', '#9f1239'); };
    S.allSay = (happy) => ORDER.forEach((k, i) => later(() => { const done = state[k].place && state[k].food; if (happy && done) say(k, ['Thank you!', 'Moo! Thanks!', 'Yay!', 'Thanks!', 'Cluck!'][i], 5000, '#ffffff', '#1e293b', 2.6); else if (!happy || !done) say(k, 'Help!', 5000, '#fee2e2', '#9f1239', 2.6); }, 300 + i * 350));
    S.hushAll = () => ORDER.forEach(hush);
    S.leave = () => { TM.splice(0).forEach(clearTimeout); };
    S.mode = cam => { follow = null; if (cam !== 'v_final' && cam !== 'v_cover') S.hushAll(); };

    /* harmony 0..1: the weather and the decorations */
    let mood = 0, moodT = 0, flash = 0, flashT = 3; S.setHarmony = h => { moodT = h; };
    setFlowers(0); let lastFl = -1;
    S.update = (dt, t) => {
      mood += (moodT - mood) * (1 - Math.exp(-dt * 1.2)); const m = mood;
      skyU.uMood.value = m; fogCol.set('#7b8494').lerp(new THREE.Color('#cfe8ff'), m); sc.fog.color.copy(fogCol);
      sun.intensity = .55 + 2.3 * m; hemi.intensity = .75 + .25 * m; sunDisc.material.opacity = THREE.MathUtils.smoothstep(m, .25, .8); halo.material.opacity = .6 * sunDisc.material.opacity;
      cloudM.color.set('#3f4655').lerp(new THREE.Color('#ffffff'), m); cloudM.opacity = 1 - THREE.MathUtils.smoothstep(m, .7, 1) * .55;
      clouds.forEach((c, i) => { const b = c.userData.base; c.position.set(b.x + Math.sin(t * .05 + i) * 1.5 + (b.x > 0 ? 1 : -1) * m * 10, b.y + m * 4, b.z - m * 8); });
      rain.material.opacity = .55 * Math.max(0, 1 - m * 1.8); rain.visible = rain.material.opacity > .01;
      if (rain.visible) { for (let i = 0; i < RN; i++) { let y = rp[i * 6 + 1] - dt * 16; if (y < 0) y += 13; rp[i * 6 + 1] = y; rp[i * 6 + 4] = y - .45; } rg.attributes.position.needsUpdate = true; }
      if (m < .3) { flashT -= dt; if (flashT < 0) { flashT = rnd(4, 8); flash = 1; } } flash = Math.max(0, flash - dt * 5); hemi.intensity += flash * 1.6 * (Math.sin(t * 60) > 0 ? 1 : .4);
      rbow.material.uniforms.uOp.value = THREE.MathUtils.smoothstep(m, .82, 1);
      if (Math.abs(m - lastFl) > .004) { setFlowers(m); lastFl = m; }
      flies.forEach((b, i) => { const u = b.userData, on = m > .45 + i * .05; b.visible = on; if (!on) return; const a = t * u.sp + u.ph; b.position.set(u.cx + Math.cos(a) * u.r, 1 + Math.sin(a * 2.3) * .4, u.cz + Math.sin(a) * u.r); b.rotation.y = -a; u.w.forEach((w, j) => w.rotation.z = (j ? -1 : 1) * Math.abs(Math.sin(t * 14 + i)) * 1.1); });
      wt.offset.x = t * .012; wt.offset.y = t * .006; foam.material.opacity = .25 + Math.sin(t * 1.4) * .1;
      buoy.position.y = -.1 + Math.sin(t * 1.6) * .06; buoy.rotation.z = Math.sin(t * 1.2) * .1;
      if (!state.cow.place) swing.rotation.z = Math.sin(t * 1.3) * .32; if (!state.gorilla.place) { board.position.y = -.08 + Math.sin(t * 1.9) * .06; board.rotation.z = Math.sin(t * 1.4) * .06; }
      if (A.gorilla.crab && held.gorilla && A.gorilla.crab.userData.claws) A.gorilla.crab.userData.claws.forEach((c, i) => c.rotation.z = Math.sin(t * 9 + i) * .4);
      ORDER.forEach(k => { const a = A[k]; a.update(dt, t + a.t0); if (a.chewT > 0) { a.chewT -= dt; if (a.mouth.scale) a.mouth.scale.y = 1 + Math.abs(Math.sin(t * 12)) * 1.4; if (k === 'hen') a.head.rotation.x = Math.abs(Math.sin(t * 10)) * .5; } else if (a.mouth.scale) a.mouth.scale.y = 1;
        const s = bub[k]; if (s.visible) s.position.copy(W(a.root)).add(V(0, HEAD[k] * a.root.scale.y * (k === 'leopard' && a.mode === 'home' ? .75 : 1), 0)); });
      if (follow) { const a = A[follow.k];
        if (performance.now() > follow.until) { const T = follow.tgt; follow = null; G() ? G().to(view.tgt, { x: T.x, y: T.y, z: T.z, duration: .9, ease: 'power2.out' }) : view.tgt.copy(T); }
        else view.tgt.lerp(W(a.root).add(V(0, .75, 0)), 1 - Math.exp(-dt * 4)); }
    };
    S.enter = () => {};
    return S;
  }
};
