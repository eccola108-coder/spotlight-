/* "Translate: пенал Ларри → Larry's pencil case" (Spotlight 4 workbook, ex. 6) — Whose Station:
   a toy-town railway. The little train brings each lost thing on its wagon; when the kids couple the words
   in the English order (WHOSE's + WHAT) the owner on the platform takes the thing. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { createCharacter } from './rig.js';
import { CAST } from './cast.js';
import { WH_CAST, HOLD, bubble, glyph, bursts, musicBox, pencilCase, doll, ruler } from './wh-scenes.js';

const { V, G, setSeed, tex, GLOW, std, phy, emis, add, box, group, sunLight, woodTex } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);

export const TS_CAST = {
  grandpa: WH_CAST.grandpa, larry: WH_CAST.larry, lulu: WH_CAST.lulu, maya: WH_CAST.maya,
  shine: () => ({ name: 'shine', girl: true, skin: '#f6d2b8', hair: '#f8d867', hairStyle: 'long', eyes: '#2f6db5', top: '#ec4899', outfit: 'dress', shoes: '#ffffff', scale: 1.3, tie: '#ffffff' }),
  paco: () => ({ name: 'paco', skin: '#c98d62', hair: '#1c1310', hairStyle: 'curly', eyes: '#3b2416', top: '#0ea5e9', outfit: 'tee', bottom: '#475569', shoes: '#facc15' }),
  granny: () => CAST.granny()
};
export const OWNERS = ['grandpa', 'chuckles', 'larry', 'lulu', 'shine', 'maya', 'paco', 'granny'];

/* ---------- Chuckles the monkey (a cuddly toy-like monkey with the same little API as the kids) ---------- */
function makeMonkey() {
  const root = new THREE.Group(), rig = group(root), fur = std('#8b5a2b', { roughness: .95 }), face = std('#f3d2a8', { roughness: .8 }), dark = std('#1f1410', { roughness: .4 });
  const hips = group(rig, [0, .32, 0]); add(hips, new THREE.SphereGeometry(.2, 20, 16), fur, [0, .05, 0], [0, 0, 0], [1, 1.05, .9]); add(hips, new THREE.SphereGeometry(.14, 18, 14), face, [0, .04, .1], [0, 0, 0], [1, 1.2, .55]);
  const chest = group(hips, [0, .2, 0]);
  const head = group(chest, [0, .2, 0]); add(head, new THREE.SphereGeometry(.2, 24, 18), fur, [0, 0, 0]);
  add(head, new THREE.SphereGeometry(.15, 20, 16), face, [0, -.03, .1], [0, 0, 0], [1.15, .9, .75]); add(head, new THREE.SphereGeometry(.07, 16, 12), face, [0, -.08, .17], [0, 0, 0], [1.3, .8, .8]);
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.085, 16, 12), fur, [s * .2, .02, 0], [0, 0, 0], [.5, 1, 1]); add(head, new THREE.SphereGeometry(.055, 14, 10), face, [s * .225, .02, .01], [0, 0, 0], [.4, 1, 1]);
    add(head, new THREE.SphereGeometry(.034, 14, 10), std('#ffffff', { roughness: .3 }), [s * .06, .04, .165]); add(head, new THREE.SphereGeometry(.02, 10, 8), dark, [s * .06, .04, .193]);
    add(head, new THREE.SphereGeometry(.009, 6, 6), std('#ffffff'), [s * .056, .05, .21]); add(head, new THREE.SphereGeometry(.008, 6, 6), dark, [s * .018, -.07, .23]); }
  const mouth = add(head, new THREE.TorusGeometry(.04, .009, 6, 16, Math.PI), std('#7f1d1d'), [0, -.12, .2], [0, 0, Math.PI]);
  add(head, new THREE.ConeGeometry(.03, .08, 8), fur, [.02, .2, 0], [0, 0, -.3]);
  const arm = s => { const a = group(chest, [s * .17, .08, 0]); add(a, new THREE.CapsuleGeometry(.045, .26, 6, 10), fur, [0, -.15, 0]); add(a, new THREE.SphereGeometry(.05, 12, 10), face, [0, -.31, 0]); a.rotation.z = s * .35; return a; };
  const armL = arm(1), armR = arm(-1);
  for (const s of [-1, 1]) { const l = group(hips, [s * .1, -.05, 0]); add(l, new THREE.CapsuleGeometry(.05, .14, 6, 10), fur, [0, -.1, 0]); add(l, new THREE.SphereGeometry(.06, 12, 10), face, [0, -.2, .04], [0, 0, 0], [1, .6, 1.4]); }
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .3, -.16), V(0, .2, -.35), V(0, .4, -.5), V(0, .6, -.42), V(0, .58, -.3)]), 24, .025, 8), fur); rig.add(tail);
  root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } });
  let talk = 0, look = null; const HOLDM = { armL: [-1.2, 0, .5], armR: [-1.2, 0, -.5] };
  const api = { root, rig, head, cfg: { scale: 1 }, bones: { chest, handR: armR, armL, armR }, monkey: true,
    say(s) { talk = s; }, lookAt(t) { look = t; }, expr() {},
    setPose(p, dur = 0) { const P = p === 'rest' || !p ? { armL: [0, 0, .35], armR: [0, 0, -.35] } : (p.armL ? HOLDM : { armL: [0, 0, .35], armR: [0, 0, -.35] });
      [['armL', armL], ['armR', armR]].forEach(([n, a]) => { const [x, y, z] = P[n]; if (!dur || !G()) a.rotation.set(x, y, z); else G().to(a.rotation, { x, y, z, duration: dur }); }); },
    act(name) { const g = G(); if (!g) return; const tl = g.timeline();
      if (name === 'shake') { [.4, -.4, .35, -.3, 0].forEach(v => tl.to(head.rotation, { y: v, duration: .12 })); }
      else if (name === 'flip') { tl.to(rig.position, { y: .7, duration: .35, ease: 'power2.out' }).to(rig.rotation, { x: -Math.PI * 2, duration: .7, ease: 'power1.inOut' }, '<').to(rig.position, { y: 0, duration: .35, ease: 'power2.in' }, '-=.35').set(rig.rotation, { x: 0 }); }
      else { tl.to(rig.position, { y: .25, duration: .2, yoyo: true, repeat: 3, ease: 'power2.out' }); [armL, armR].forEach((a, i) => tl.to(a.rotation, { z: (i ? -1 : 1) * 2.6, duration: .2, yoyo: true, repeat: 3 }, 0)); }
      return tl; },
    update(dt, t) { tail.rotation.y = Math.sin(t * 2) * .35; head.rotation.z = Math.sin(t * 1.3) * .06; if (talk > 0) { talk -= dt; mouth.scale.y = 1 + Math.abs(Math.sin(t * 14)) * 1.6; } else mouth.scale.y = 1;
      if (look) { const p = look.getWorldPosition ? look.getWorldPosition(V(0, 0, 0)) : look; const l = root.worldToLocal(p.clone()); head.rotation.x = THREE.MathUtils.clamp(-Math.atan2(l.y - .75, Math.max(.2, l.z)), -.5, .5); } else head.rotation.x *= .9; }
  };
  return api;
}

/* ---------- more lost things (origin = bottom centre, userData.h) ---------- */
function radio() { const g = new THREE.Group(), body = phy('#0d9488', { roughness: .4, clearcoat: .6 }), chrome = phy('#e5e7eb', { metalness: .9, roughness: .2 });
  box(g, .36, .22, .12, body, [0, .11, 0], [0, 0, 0], .03);
  const gr = tex(128, 128, (x, w, h) => { x.fillStyle = '#134e4a'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.fillStyle = '#5eead4'; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { x.beginPath(); x.arc(16 + i * 16, 16 + j * 16, 4, 0, 7); x.fill(); } });
  const sp = add(g, new THREE.CircleGeometry(.075, 24), new THREE.MeshStandardMaterial({ map: gr, transparent: true, roughness: .6 }), [-.08, .11, .062], [0, 0, 0], null, false);
  add(g, new THREE.PlaneGeometry(.12, .05), emis('#fde68a', .8), [.09, .15, .062], [0, 0, 0], null, false);
  for (const x of [.06, .12]) add(g, new THREE.CylinderGeometry(.018, .018, .02, 14), chrome, [x, .07, .065], [Math.PI / 2, 0, 0]);
  add(g, new THREE.TorusGeometry(.12, .012, 8, 20, Math.PI), chrome, [0, .22, 0]); add(g, new THREE.CylinderGeometry(.005, .005, .3, 6), chrome, [.13, .34, -.03], [0, 0, -.35]);
  g.userData = { h: .34, sp }; return g; }
function teddy() { const g = new THREE.Group(), f = std('#c58b4a', { roughness: 1 }), m = std('#f1d3a6', { roughness: 1 });
  add(g, new THREE.SphereGeometry(.09, 16, 12), f, [0, .1, 0], [0, 0, 0], [1, 1.1, .9]); add(g, new THREE.SphereGeometry(.055, 14, 10), m, [0, .09, .06], [0, 0, 0], [1, 1.2, .5]);
  const hd = group(g, [0, .24, 0]); add(hd, new THREE.SphereGeometry(.075, 16, 12), f, [0, 0, 0]); add(hd, new THREE.SphereGeometry(.034, 12, 10), m, [0, -.02, .065], [0, 0, 0], [1.2, .9, .8]); add(hd, new THREE.SphereGeometry(.012, 8, 6), std('#1f1410'), [0, -.005, .095]);
  for (const s of [-1, 1]) { add(hd, new THREE.SphereGeometry(.03, 10, 8), f, [s * .06, .06, 0]); add(hd, new THREE.SphereGeometry(.01, 8, 6), std('#1f1410'), [s * .028, .02, .068]); add(g, new THREE.SphereGeometry(.035, 10, 8), f, [s * .09, .12, .02], [0, 0, 0], [.8, 1.3, .8]); add(g, new THREE.SphereGeometry(.038, 10, 8), f, [s * .05, .02, .04], [0, 0, 0], [1, .8, 1.3]); }
  add(hd, new THREE.TorusGeometry(.03, .01, 6, 12), std('#dc2626'), [0, -.075, .02], [Math.PI / 2, 0, 0]);
  g.userData = { h: .32 }; return g; }
function rubber() { const g = new THREE.Group(); box(g, .16, .06, .09, std('#f472b6', { roughness: .9 }), [-.035, .03, 0], [0, 0, 0], .015); box(g, .09, .062, .092, std('#38bdf8', { roughness: .9 }), [.085, .031, 0], [0, 0, 0], .015);
  g.userData = { h: .065 }; return g; }
function book() { const g = new THREE.Group(), cov = phy('#7c3aed', { roughness: .5, clearcoat: .3 }), pg = std('#fffbeb');
  box(g, .28, .05, .2, pg, [0, .03, 0], [0, 0, 0], .005); box(g, .3, .012, .22, cov, [0, .006, 0], [0, 0, 0], .004); add(g, new THREE.BoxGeometry(.012, .062, .22), cov, [-.145, .031, 0]);
  const lid = group(g, [-.145, .062, 0]); box(lid, .3, .012, .22, cov, [.15, 0, 0], [0, 0, 0], .004);
  const st = tex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#fde047'; x.font = '900 100px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', w / 2, h / 2); });
  add(lid, new THREE.PlaneGeometry(.1, .1), new THREE.MeshStandardMaterial({ map: st, transparent: true }), [.15, .0065, 0], [-Math.PI / 2, 0, 0], null, false);
  g.userData = { h: .07, lid }; return g; }

export const TS_SCENES = {
  station(world) {
    setSeed(21); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .45;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = max(vP.y, 0.); vec3 c = mix(vec3(.9,.97,1.), vec3(.5,.78,1.), smoothstep(0., .2, h)); c = mix(c, vec3(.2,.55,.95), smoothstep(.2, .7, h)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    dome.frustumCulled = false; dome.renderOrder = -10; sc.add(dome);
    const grassT = tex(256, 256, (x, w, h) => { x.fillStyle = '#7cc95a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? '#6bb84c' : '#8fd66a'; x.fillRect(Math.random() * w, Math.random() * h, 2, 5); } }, [40, 20]);
    add(sc, new THREE.PlaneGeometry(120, 60), std('#ffffff', { map: grassT, roughness: 1 }), [0, 0, -10], [-Math.PI / 2, 0, 0], null, false);
    for (const [x, r, c] of [[-30, 16, '#4ade80'], [-6, 12, '#22c55e'], [16, 18, '#86efac'], [40, 14, '#4ade80']]) add(sc, new THREE.SphereGeometry(r, 24, 12), std(c, { roughness: 1 }), [x, -r * .55, -40], [0, 0, 0], null, false);
    for (const [x, y, z, s] of [[-20, 14, -60, 3], [6, 17, -70, 4], [26, 13, -55, 3]]) { const g = group(sc, [x, y, z]); g.scale.setScalar(s); [[0, 0, 1], [1, -.2, .75], [-1, -.2, .7], [.4, .4, .7]].forEach(([a, b, r]) => add(g, new THREE.SphereGeometry(r, 14, 10), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: .35 }), [a, b, 0], [0, 0, 0], null, false)); }
    /* the track: ballast, sleepers, rails */
    add(sc, new THREE.BoxGeometry(60, .04, 1.0), std('#a8a29e', { roughness: 1 }), [0, .02, 0], [0, 0, 0], null, false);
    { const n = 100, sl = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .05, .9), std('#8b5a2b', { roughness: .9 }), n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m.makeTranslation(-30 + i * .6, .06, 0); sl.setMatrixAt(i, m); } sl.receiveShadow = true; sc.add(sl); }
    for (const z of [-.3, .3]) add(sc, new THREE.BoxGeometry(60, .05, .05), phy('#9ca3af', { metalness: .9, roughness: .3 }), [0, .11, z], [0, 0, 0], null, false);
    /* the platform */
    box(sc, 9.5, .32, 1.6, std('#d6d3d1', { roughness: .9 }), [.4, .16, -1.35], [0, 0, 0], .02); add(sc, new THREE.BoxGeometry(9.5, .015, .12), std('#facc15', { roughness: .6 }), [.4, .325, -.62]);
    /* the station house */
    { const h = group(sc, [.4, 0, -3.4]); box(h, 5.2, 2.2, 1.6, std('#fde4c8', { roughness: .9 }), [0, 1.1, 0], [0, 0, 0], .03); { const sh = new THREE.Shape(); sh.moveTo(-2.9, 0); sh.lineTo(2.9, 0); sh.lineTo(0, 1.0); sh.closePath(); const rg = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false }); rg.translate(0, 0, -.95); add(h, rg, std('#dc2626', { roughness: .7 }), [0, 2.2, 0]); }
      for (const x of [-1.8, -.6, .6, 1.8]) { box(h, .7, .8, .05, std('#bae6fd', { roughness: .1, metalness: .2 }), [x, 1.2, .81], [0, 0, 0], .02); box(h, .78, .07, .07, std('#ffffff'), [x, .78, .82], [0, 0, 0], .01); }
      const s = tex(1024, 192, (x, w, hh) => { x.fillStyle = '#1e3a8a'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#facc15'; x.lineWidth = 12; x.strokeRect(8, 8, w - 16, hh - 16); x.fillStyle = '#ffffff'; x.font = '900 120px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("WHOSE STATION", w / 2, hh / 2 + 8); });
      add(h, new THREE.PlaneGeometry(2.8, .52), std('#ffffff', { map: s, roughness: .6 }), [0, 1.95, .82], [0, 0, 0], null, false);
      const ck = tex(256, 256, (x, w) => { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.strokeStyle = '#1e293b'; x.lineWidth = 10; x.stroke(); x.lineWidth = 12; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 50); x.moveTo(128, 128); x.lineTo(185, 128); x.stroke(); });
      add(h, new THREE.CircleGeometry(.26, 32), std('#ffffff', { map: ck }), [0, 2.52, .96], [Math.PI / 4 * 0, 0, 0], null, false); }
    for (const x of [-4.75, 5.3]) { add(sc, new THREE.CylinderGeometry(.04, .05, 2.2, 10), std('#1e293b'), [x, 1.4, -1.9]); add(sc, new THREE.SphereGeometry(.12, 14, 10), emis('#fef3c7', 1.2), [x, 2.55, -1.9]); }
    { const b = group(sc, [3.6, .32, -1.85]); box(b, 1.0, .06, .35, std('#ffffff', { map: woodTex('#b45309', [1, 1]) }), [0, .42, 0]); box(b, 1.0, .3, .05, std('#ffffff', { map: woodTex('#b45309', [1, 1]) }), [0, .65, -.16]); for (const x of [-.4, .4]) add(b, new THREE.BoxGeometry(.05, .42, .3), std('#1e293b'), [x, .21, 0]); }
    for (const [x, z, s] of [[-6.5, -3, 1.2], [6.5, -3.2, 1.4], [-8.5, -6, 1.6], [9, -6.5, 1.5], [-4.8, -5.5, 1.1], [5.2, -5.8, 1.2]]) { const t = group(sc, [x, 0, z]); t.scale.setScalar(s); add(t, new THREE.CylinderGeometry(.1, .14, 1.1, 10), std('#7c4a22'), [0, .55, 0]); add(t, new THREE.SphereGeometry(.65, 16, 12), std('#22c55e', { roughness: .9 }), [0, 1.5, 0]); add(t, new THREE.SphereGeometry(.45, 14, 10), std('#4ade80', { roughness: .9 }), [.3, 1.9, .2]); }
    { const fl = ['#f472b6', '#facc15', '#ffffff', '#a78bfa', '#fb7185']; for (let i = 0; i < 40; i++) add(sc, new THREE.SphereGeometry(.05, 8, 6), std(fl[i % 5]), [rnd(-6, 7), .05, rnd(.8, 2.4) * (i % 2 ? 1 : -1) + (i % 2 ? 0 : -2.6)], [0, 0, 0], null, false); }
    mergeStatic(sc);
    sunLight(sc, '#fff1d6', 2.8, V(-5, 10, 8), V(.5, 0, -1), 8); sc.add(new THREE.HemisphereLight('#e0f2fe', '#4d7c0f', .9));

    /* ---------- the train (travels to +x; wagon centre = train origin) ---------- */
    const train = group(sc, [-14, 0, 0]); const red = phy('#dc2626', { roughness: .35, clearcoat: .8 }), black = std('#1f2937', { roughness: .5 }), gold = phy('#facc15', { metalness: .85, roughness: .25 }), green = phy('#16a34a', { roughness: .35, clearcoat: .8 });
    const loco = group(train, [1.45, 0, 0]);
    box(loco, 1.4, .16, .66, black, [0, .3, 0], [0, 0, 0], .03); add(loco, new THREE.CylinderGeometry(.27, .27, .85, 28), red, [.22, .62, 0], [0, 0, Math.PI / 2]);
    add(loco, new THREE.CylinderGeometry(.28, .28, .06, 28), gold, [.65, .62, 0], [0, 0, Math.PI / 2]); for (const x of [0, .3]) add(loco, new THREE.TorusGeometry(.275, .018, 8, 28), gold, [x, .62, 0], [0, Math.PI / 2, 0]);
    add(loco, new THREE.CylinderGeometry(.07, .1, .3, 16), black, [.5, 1.0, 0]); add(loco, new THREE.CylinderGeometry(.12, .07, .1, 16), black, [.5, 1.18, 0]); add(loco, new THREE.SphereGeometry(.09, 16, 12), gold, [.12, .9, 0]);
    box(loco, .55, .7, .7, green, [-.45, .75, 0], [0, 0, 0], .05); box(loco, .7, .08, .8, black, [-.45, 1.14, 0], [0, 0, 0], .03);
    for (const z of [-.351, .351]) box(loco, .3, .25, .01, std('#bae6fd', { roughness: .1 }), [-.45, .85, z], [0, 0, 0], .005);
    const lamp = add(loco, new THREE.SphereGeometry(.07, 14, 10), emis('#fef9c3', 2.4), [.7, .78, 0]);
    { const cc = new THREE.Mesh(new THREE.ConeGeometry(.3, .25, 4), red); cc.rotation.set(0, Math.PI / 4, -Math.PI / 2); cc.scale.set(1, 1, .5); cc.position.set(.78, .3, 0); loco.add(cc); }
    const wheels = []; const wheel = (parent, x, r) => { for (const z of [-.33, .33]) { const w = group(parent, [x, r + .1, z]); add(w, new THREE.CylinderGeometry(r, r, .06, 20), red, [0, 0, 0], [Math.PI / 2, 0, 0]); add(w, new THREE.BoxGeometry(r * 1.7, .03, .07), gold, [0, 0, z > 0 ? .01 : -.01]); wheels.push(w); } };
    wheel(loco, .45, .14); wheel(loco, .05, .17); wheel(loco, -.4, .17);
    const wagon = group(train, [0, 0, 0]); box(wagon, 1.1, .14, .66, phy('#2563eb', { roughness: .35, clearcoat: .8 }), [0, .38, 0], [0, 0, 0], .03);
    for (const z of [-.33, .33]) box(wagon, 1.1, .14, .04, phy('#facc15', { roughness: .4 }), [0, .5, z], [0, 0, 0], .015);
    wheel(wagon, -.32, .13); wheel(wagon, .32, .13); add(train, new THREE.BoxGeometry(.4, .05, .05), black, [.7, .32, 0]);
    train.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } });
    const smoke = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#f1f5f9', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; sc.add(s); return s; });
    let sk = 0, puffT = 0, lastX = train.position.x, speed = 0;
    const DECK = .46;

    /* ---------- the owners on the platform ---------- */
    const XS = { grandpa: -3.25, chuckles: -2.35, larry: -1.5, lulu: -.7, shine: .15, maya: 1.05, paco: 1.85, granny: 2.75 };
    const P = {}; OWNERS.forEach(k => { const c = k === 'chuckles' ? makeMonkey() : createCharacter(TS_CAST[k]()); c.root.position.set(XS[k], .32, -1.15); c.root.rotation.y = 0; sc.add(c.root); P[k] = c; c.home = c.root.position.clone(); });
    { const g = P.grandpa, wm = std('#f5f5f4', { roughness: .9 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.026, .07, 4, 10), wm); m.position.set(s * .05, -.078, .245); m.rotation.set(0, s * .25, s * (Math.PI / 2 - .35)); g.head.add(m); } }

    /* ---------- the things ---------- */
    const IS = 1.35, ITEMS = [radio(), teddy(), pencilCase(), doll(), musicBox(), rubber(), ruler(), book()];
    ITEMS.forEach(it => { it.userData.h *= IS; it.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } }); });
    ITEMS[6].rotation.set(0, 0, 0);

    /* fx */
    const burst = bursts(sc), bubs = {}; const say = (k, text, d = 2.4, bg) => { const key = k + text; let s = bubs[key]; if (!s) { s = bubble(text, bg); sc.add(s); bubs[key] = s; }
      const g = G(), c = P[k], h = c.head.getWorldPosition(V(0, 0, 0)); s.position.set(h.x - .05, h.y + .32 * (c.cfg.scale || 1), h.z); s.visible = true; c.say(Math.min(1.6, d * .6));
      if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return; } kill(s.scale); s.scale.set(.01, .01, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .3, ease: 'back.out(2)' }); later(() => g.to(s.scale, { x: .01, y: .01, duration: .2, onComplete: () => s.visible = false }), d * 1000); };
    const floaters = (ch, cols, n = 8) => Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyph(ch[i % ch.length], cols[i % cols.length]), transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(.17); s.visible = false; sc.add(s); return s; });
    const notes = floaters(['♪', '♫'], ['#db2777', '#7c3aed', '#0284c7']), hearts = floaters(['♥'], ['#f43f5e', '#ec4899']), stars = floaters(['★', '✦'], ['#facc15', '#a855f7', '#38bdf8'], 10);
    const W = o => o.getWorldPosition(V(0, 0, 0));
    function fly(list, from, o = {}) { const g = G(); list.forEach((s, i) => later(() => { const p = from(); s.visible = true; s.position.copy(p).add(V(rnd(-.12, .12), .15, .08)); s.material.opacity = 1;
      g.to(s.position, { y: '+=' + (o.up || .9), x: '+=' + rnd(-.35, .35), duration: o.d || 1.6 }); g.to(s.material, { opacity: 0, duration: o.d || 1.6, ease: 'power2.in', onComplete: () => s.visible = false }); }, (o.at || 0) + i * (o.gap || 260))); }

    /* ---------- camera ---------- */
    function camTo(pos, tgt, fov = 44, dur = 1.6) { const g = G(), v = world.view; if (!g) { v.pos.copy(pos); v.tgt.copy(tgt); v.fov = fov; return; }
      g.to(v.pos, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power2.inOut', overwrite: true }); g.to(v.tgt, { x: tgt.x, y: tgt.y, z: tgt.z, duration: dur, ease: 'power2.inOut', overwrite: true });
      g.to(v, { fov, shift: .3, duration: dur, ease: 'power2.inOut', overwrite: true }); }
    const ownerCam = (k, dur) => { const x = XS[k]; camTo(V(x + 1.75, 2.0, 4.9), V(x + .75, 1.0, -.8), 44, dur); };

    /* ---------- state ---------- */
    let cur = -1;
    function holdLocal(k, it) { const c = P[k], s = c.cfg.scale || 1, h = it.userData.h;
      if (c.monkey) return { bone: c.bones.chest, p: V(0, .02 - h / 2, .22), r: new THREE.Euler(0, 0, 0) };
      if (it === ITEMS[6]) return { bone: c.bones.handR, p: V(0, -.05, .03), r: new THREE.Euler(1.15, 0, 0) };
      return { bone: c.bones.chest, p: V(0, -.03 - h / 2 / s, .27), r: new THREE.Euler(0, 0, 0) }; }
    const restOf = it => it === ITEMS[6] ? { armR: [-.75, 0, -.2], elbowR: [-.6, 0, 0] } : HOLD;
    function settle(i, k) { const it = ITEMS[i], c = P[k], L = holdLocal(k, it); L.bone.attach(it); it.position.copy(L.p); it.rotation.copy(L.r); it.scale.setScalar(IS / (c.cfg.scale || 1)); it.visible = true; c.setPose(restOf(it)); }
    function resetPerson(k) { const c = P[k]; if (c.monkey) { [c.rig.position, c.rig.rotation, c.head.rotation, c.bones.armL.rotation, c.bones.armR.rotation].forEach(kill); c.rig.position.set(0, 0, 0); c.rig.rotation.set(0, 0, 0); c.setPose('rest'); c.lookAt(null); return; }
      Object.values(c.bones).forEach(b => b && b.rotation && kill(b.rotation)); kill(c.rig.position); kill(c.rig.rotation); c.rig.position.set(0, 0, 0); c.rig.rotation.set(0, 0, 0); c.root.position.copy(c.home); c.setPose('rest'); c.expr && c.expr('happy'); c.lookAt(null); }
    function reset() { clearLater(); burst.clear(); Object.values(bubs).forEach(s => { kill(s.scale); s.visible = false; }); [...notes, ...hearts, ...stars, ...smoke].forEach(s => { kill(s.position); kill(s.material); s.visible = false; });
      kill(train.position); kill(train.rotation); train.position.set(-14, 0, 0); train.rotation.set(0, 0, 0); lastX = -14; speed = 0;
      ITEMS.forEach(it => { [it.position, it.rotation, it.scale].forEach(kill); sc.attach(it); it.visible = false; const u = it.userData;
        if (u.lid) { kill(u.lid.rotation); u.lid.rotation.set(0, 0, 0); } if (u.bal) { kill(u.bal.position); kill(u.bal.rotation); u.bal.position.y = .06; }
        if (u.pens) u.pens.forEach(p => { kill(p.position); kill(p.rotation); p.visible = false; p.position.y = .06; }); if (u.arms) { kill(u.arms[1].rotation); u.arms[1].rotation.z = .4; } });
      OWNERS.forEach(resetPerson); }
    function loadWagon(i) { const it = ITEMS[i]; wagon.attach(it); it.position.set(0, DECK, 0); it.rotation.set(0, i === 6 ? 0 : -.3, i === 6 ? Math.PI / 2 : 0); if (i === 6) it.position.set(-.21 * IS, DECK + .03, 0); it.scale.setScalar(IS); it.visible = true; }
    function arrive(i, then) { const g = G(), x = XS[OWNERS[i]]; loadWagon(i); if (!g) { train.position.x = x; then && then(); return; }
      train.position.x = x - 13; sfx('chug'); g.to(train.position, { x, duration: 3.4, ease: 'power2.out', onComplete: () => { sfx('toot'); P[OWNERS[i]].lookAt(ITEMS[i]); then && then(); } }); }
    function leave() { const g = G(); sfx('toot'); later(() => { sfx('chug'); g && g.to(train.position, { x: '+=15', duration: 3.4, ease: 'power2.in' }); }, 500); }
    /* the funny bit for every owner */
    const GAG = [
      () => { const u = ITEMS[0].userData; say('grandpa', 'My radio! Thank you!', 2.6, '#ccfbf1'); sfx('radio'); P.grandpa.act('dance'); fly(notes, () => W(ITEMS[0]), { gap: 300 }); G().fromTo(u.sp.scale, { x: 1, y: 1 }, { x: 1.2, y: 1.2, duration: .15, yoyo: true, repeat: 15 }); },
      () => { say('chuckles', 'Ooh-ooh! My teddy!', 2.6, '#fef3c7'); sfx('monkey'); later(() => P.chuckles.act('flip'), 300); fly(hearts, () => W(ITEMS[1]), { at: 900 }); },
      () => { const g = G(), u = ITEMS[2].userData; sfx('boing'); say('larry', 'My pencil case!', 2.4, '#dcfce7'); P.larry.act('cheer');
        u.pens.forEach((p, i) => { p.visible = true; p.position.y = .06; g.to(p.position, { y: .35 + (i % 3) * .07, duration: .45, delay: i * .08, ease: 'power2.out', yoyo: true, repeat: 1, repeatDelay: .5 }); g.to(p.rotation, { y: Math.PI * 4, duration: 1.4, delay: i * .08, onComplete: () => { p.visible = false; } }); }); },
      () => { const g = G(), u = ITEMS[3].userData; say('lulu', 'My doll! I love her!', 2.6, '#fce7f3'); sfx('aww'); g.to(P.lulu.rig.rotation, { z: .12, duration: .35, yoyo: true, repeat: 5, ease: 'sine.inOut' });
        g.to(u.arms[1].rotation, { z: 2.4, duration: .3, delay: .5 }); g.to(u.arms[1].rotation, { z: 1.9, duration: .2, delay: .8, yoyo: true, repeat: 5 }); later(() => g.to(u.arms[1].rotation, { z: .4, duration: .3 }), 2600); fly(hearts, () => W(ITEMS[3]), { at: 200 }); },
      () => { const g = G(), u = ITEMS[4].userData; g.to(u.lid.rotation, { x: -1.9, duration: .5, ease: 'back.out(2)' }); g.to(u.bal.position, { y: .15, duration: .6, delay: .2 }); g.to(u.bal.rotation, { y: Math.PI * 8, duration: 4, delay: .3, ease: 'none' });
        sfx('musicbox'); say('shine', 'My musical box!', 2.4, '#fdf2f8'); later(() => P.shine.act('dance'), 600); fly(notes, () => W(ITEMS[4]), { at: 300, gap: 320 }); },
      () => { const g = G(), it = ITEMS[5], y0 = it.position.y; say('maya', 'My rubber! Boing!', 2.4, '#f3e8ff'); P.maya.act('laugh');
        [0, 1, 2].forEach(j => later(() => { sfx('boing'); g.to(it.position, { y: y0 + .5 - j * .12, duration: .28, ease: 'power2.out', yoyo: true, repeat: 1 }); g.to(it.rotation, { x: '+=' + Math.PI * 2, duration: .56 }); }, 200 + j * 620)); },
      () => { const g = G(), c = P.paco, it = ITEMS[6]; say('paco', "My ruler! Let's rock!", 2.6, '#e0f2fe'); sfx('guitar');
        g.to(c.bones.armR.rotation, { x: -.9, z: -.5, duration: .3 }); g.to(c.bones.elbowR.rotation, { x: -1.2, duration: .3 }); g.to(it.rotation, { x: 0, z: 1.2, duration: .3 });
        g.to(c.bones.armL.rotation, { x: -.7, z: .9, duration: .3 }); later(() => g.to(c.bones.armL.rotation, { z: .5, duration: .12, yoyo: true, repeat: 9 }), 350); later(() => c.act('jump'), 500); fly(notes, () => W(c.head), { at: 300, gap: 200 });
        later(() => { c.setPose(restOf(it), .4); g.to(it.rotation, { x: 1.15, y: 0, z: 0, duration: .4 }); }, 2700); },
      () => { const g = G(), u = ITEMS[7].userData; say('granny', 'My book! Thank you, dear!', 2.8, '#f5f3ff'); sfx('magic'); g.to(u.lid.rotation, { z: Math.PI * .92, duration: .6, ease: 'back.out(1.6)' });
        fly(stars, () => W(ITEMS[7]), { at: 400, gap: 180, up: 1.1 }); later(() => P.granny.act('nod'), 500); later(() => g.to(u.lid.rotation, { z: 0, duration: .5 }), 3200); }
    ];
    const cams = { cover: { pos: V(1.4, 2.0, 6.2), tgt: V(.3, 1.0, -1.2), fov: 44, shift: .26 }, rule: { pos: V(-1.2, 1.8, 4.4), tgt: V(-2.2, 1.0, -.9), fov: 44, shift: .3 },
      task: { pos: V(1.4, 2.0, 6.2), tgt: V(.3, 1.0, -1.2), fov: 44, shift: .3 }, final: { pos: V(.9, 2.2, 7.4), tgt: V(-.1, 1.0, -1.2), fov: 46, shift: .3 } };
    return { scene: sc, exposure: .82, bloom: { strength: .2, radius: .5, threshold: 1.6 }, grade: { vig: .25, tint: '#fffdf6', sat: 1.15 }, cams,
      mode(m) { reset(); cur = -1;
        if (m === 'cover') { train.position.x = -9; G() && G().to(train.position, { x: 1.2, duration: 5, ease: 'power2.out', onComplete: () => sfx('toot') }); }
        if (m === 'rule') { loadWagon(0); train.position.x = XS.grandpa; }
        if (m === 'final') { ITEMS.forEach((_, i) => settle(i, OWNERS[i])); later(() => OWNERS.forEach((k, j) => later(() => P[k].act(j % 2 ? 'cheer' : 'dance'), j * 150)), 1000);
          train.position.x = -10; G() && G().to(train.position, { x: 14, duration: 7, ease: 'none', onStart: () => sfx('chug') }); later(() => sfx('toot'), 2500);
          later(() => { for (let i = 0; i < 6; i++) later(() => burst(V(rnd(-3, 3), rnd(2.2, 3.2), -1.2), ['#f472b6', '#fde047', '#67e8f9'], 20, { ring: true, spread: .6 }), i * 380); }, 1800); } },
      task(i, done) { reset(); cur = i; done.forEach((d, j) => { if (d && j !== i) settle(j, OWNERS[j]); }); ownerCam(OWNERS[i], 1.8);
        if (done[i]) { settle(i, OWNERS[i]); train.position.x = 20; later(() => P[OWNERS[i]].act('cheer'), 600); } else arrive(i); },
      wrong() { const g = G(), k = OWNERS[cur]; sfx('buzz'); if (!g) return; g.fromTo(train.rotation, { z: -.03 }, { z: .03, duration: .08, yoyo: true, repeat: 5, onComplete: () => train.rotation.z = 0 }); P[k].act('shake'); },
      right(i, then) { const g = G(), k = OWNERS[i], it = ITEMS[i], c = P[k]; sfx('toot'); burst(W(it).add(V(0, .2, 0)), ['#fde047', '#ffffff', '#86efac'], 18, { ring: true, spread: .4 });
        if (!g) { settle(i, k); then && then(); return; }
        g.killTweensOf(train.position); train.position.x = XS[k];
        later(() => { const L = holdLocal(k, it), tmp = new THREE.Object3D(); c.setPose(restOf(it), .4); c.root.updateMatrixWorld(true); L.bone.add(tmp); tmp.position.copy(L.p); tmp.updateMatrixWorld(true); const e = W(tmp); L.bone.remove(tmp);
          sc.attach(it); const st = it.position.clone(), mid = V((st.x + e.x) / 2, Math.max(st.y, e.y) + .7, (st.z + e.z) / 2), o = { t: 0 }; sfx('whoosh');
          g.to(o, { t: 1, duration: .9, ease: 'power1.inOut', onUpdate: () => { const t = o.t, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), cc = t * t; it.position.set(st.x * a + mid.x * b + e.x * cc, st.y * a + mid.y * b + e.y * cc, st.z * a + mid.z * b + e.z * cc); },
            onComplete: () => { settle(i, k); c.lookAt(null); sfx('catch'); GAG[i](); leave(); later(() => then && then(), 2600); } }); }, 600); },
      update(dt, t) { OWNERS.forEach(k => P[k].update(dt, t));
        const dx = train.position.x - lastX; lastX = train.position.x; speed = dt > 0 ? dx / dt : 0; wheels.forEach(w => w.rotation.z -= dx / .16);
        puffT -= dt; if (Math.abs(speed) > .3 && puffT <= 0 && train.position.x > -12 && train.position.x < 12) { puffT = .14; const s = smoke[sk++ % smoke.length], g = G(); if (g) { s.visible = true; s.position.copy(W(loco)).add(V(.5, 1.25, 0)); s.material.opacity = .85; s.scale.setScalar(.25);
          kill(s.position); kill(s.material); kill(s.scale); g.to(s.position, { y: '+=1', x: '-=.7', duration: 1.3 }); g.to(s.scale, { x: .8, y: .8, duration: 1.3 }); g.to(s.material, { opacity: 0, duration: 1.3, onComplete: () => s.visible = false }); } }
        lamp.material.emissiveIntensity = 1.8 + Math.sin(t * 4) * .6; }
    };
  }
};
