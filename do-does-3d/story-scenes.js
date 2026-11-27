/* Sets for "Translate the situations: Masha" (Spotlight ex. 11): film studio, hiking camp at dusk, dance party.
   Older sets (breakfast, bus stop, homework, cinema, stage) are reused with Masha recast as their hero. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { MATCH_SCENES } from './match-scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { makeScript } from './rig.js';
import { CAST } from './cast.js';

const { V, G, srand, setSeed, tex, woodTex, wallTex, grassTex, GLOW, textTex, posterTex, std, phy, emis, add, box, group, shaft, aim, dust, kid, roomShell, windowFrame, backdrop, bookshelf, plant } = H;

/* build an existing set with some characters swapped (e.g. anna → masha) */
const recast = (map, builder) => world => { const saved = {}; for (const [k, v] of Object.entries(map)) { saved[k] = CAST[k]; CAST[k] = CAST[v]; }
  try { return builder(world); } finally { Object.assign(CAST, saved); } };

function drape(w, h, f, a) { const g = new THREE.PlaneGeometry(w, h, f * 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * 2 * f) * a); g.computeVertexNormals(); return g; }

export const STORY_SCENES = {
  stage: SCENES.stage,
  breakfast: recast({ anna: 'masha' }, MATCH_SCENES.breakfast),
  bus: recast({ leo: 'masha' }, MATCH_SCENES.bus),
  homework: recast({ max: 'masha' }, MATCH_SCENES.homework),
  cinema: recast({ sam: 'masha', zoe: 'mia' }, MATCH_SCENES.cinema),

  /* ---------- film studio: Masha is a little actress ---------- */
  studio(world) {
    setSeed(201); const sc = new THREE.Scene(); sc.background = new THREE.Color('#07060f'); sc.environment = world.roomEnv; sc.environmentIntensity = .12;
    // cyclorama (curved backdrop) lit in colours
    const cyc = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 6, 48, 1, true, Math.PI * .65, Math.PI * .7), std('#e9e4f5', { side: THREE.BackSide, roughness: .95 }));
    cyc.position.set(0, 3, 1); cyc.receiveShadow = true; sc.add(cyc);
    add(sc, new THREE.PlaneGeometry(30, 30), std('#2b2740', { roughness: .6, metalness: .1 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
    add(sc, new THREE.CircleGeometry(2.2, 48), std('#3b3560', { roughness: .4 }), [0, .005, -1.2], [-Math.PI / 2, 0, 0]);
    sc.add(new THREE.HemisphereLight('#6d62b8', '#1a1426', .5));
    const wash = [['#f472b6', -4], ['#60a5fa', 4]].map(([c, x]) => { const s = new THREE.SpotLight(c, 40, 14, .7, .8, 1.2); s.position.set(x, 4.5, 1); s.target.position.set(x * .4, 2, -5); sc.add(s, s.target); return s; });
    const key = new THREE.SpotLight('#fff1dc', 34, 10, .38, .55, 1.2); key.position.set(1.6, 5.2, 2.2); key.target.position.set(0, .8, -1.2); key.castShadow = true; key.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024); key.shadow.bias = -.0005; sc.add(key, key.target);
    const cone = shaft('#fff3dc', .08, 1.8, 6.4, .12, 32); aim(cone, key.position, key.target.position); sc.add(cone);
    // softboxes
    for (const [x, ry] of [[-2.6, .6], [2.8, -.6]]) { const g = group(sc, [x, 0, .4], [0, ry, 0]); const m = std('#1f2937', { metalness: .6 });
      add(g, new THREE.CylinderGeometry(.03, .03, 2.2, 8), m, [0, 1.1, 0]); for (let i = 0; i < 3; i++) add(g, new THREE.CylinderGeometry(.02, .02, .7, 6), m, [Math.sin(i * 2.1) * .25, .3, Math.cos(i * 2.1) * .25], [Math.cos(i * 2.1) * .4, 0, -Math.sin(i * 2.1) * .4]);
      box(g, .9, .7, .3, std('#111827'), [0, 2.3, 0], [0, 0, 0], .04); add(g, new THREE.PlaneGeometry(.82, .62), emis('#fff7ea', 2.2), [0, 2.3, -.16], [0, Math.PI, 0], null, false);
      const p = new THREE.PointLight('#fff1dc', 3, 5, 1.6); p.position.set(0, 2.3, -.5); g.add(p); }
    // film camera on a tripod
    const cam = group(sc, [-1.7, 0, .9], [0, -.5, 0]), dark = std('#1e293b', { metalness: .5, roughness: .35 });
    for (let i = 0; i < 3; i++) add(cam, new THREE.CylinderGeometry(.025, .025, 1.45, 8), dark, [Math.sin(i * 2.1) * .25, .68, Math.cos(i * 2.1) * .25], [Math.cos(i * 2.1) * .18, 0, -Math.sin(i * 2.1) * .18]);
    box(cam, .5, .36, .3, dark, [0, 1.55, 0], [0, 0, 0], .04); add(cam, new THREE.CylinderGeometry(.11, .13, .34, 24), std('#0f172a', { metalness: .7, roughness: .2 }), [0, 1.55, -.3], [Math.PI / 2, 0, 0]);
    add(cam, new THREE.CircleGeometry(.1, 24), phy('#1e3a8a', { roughness: .05, metalness: .3 }), [0, 1.55, -.471], [0, Math.PI, 0]);
    for (const z of [-.05, .12]) add(cam, new THREE.CylinderGeometry(.16, .16, .05, 24), dark, [0, 1.86, z], [0, 0, Math.PI / 2]);
    const rec = add(cam, new THREE.SphereGeometry(.025, 10, 8), emis('#ef4444', 4), [.2, 1.7, .05], [0, 0, 0], null, false);
    // director chair + clapperboard + monitor
    const ch = group(sc, [2.3, 0, 1.4], [0, -.7, 0]); const wd = std('#8b5a2b');
    for (const s of [-1, 1]) { add(ch, new THREE.CylinderGeometry(.02, .02, .9, 6), wd, [s * .25, .45, .2], [.35, 0, 0]); add(ch, new THREE.CylinderGeometry(.02, .02, .9, 6), wd, [s * .25, .45, -.1], [-.35, 0, 0]); }
    box(ch, .55, .03, .4, std('#111827'), [0, .55, .05]); add(ch, new THREE.PlaneGeometry(.5, .28), std('#ffffff', { map: textTex(['MASHA'], { w: 512, h: 256, bg: '#111827', font: 'bold 130px sans-serif', frame: null }), side: THREE.DoubleSide }), [0, .95, -.12]);
    const clap = group(sc, [-.9, .02, .2], [0, .4, 0]); box(clap, .34, .26, .02, std('#ffffff', { map: textTex(['SCENE 1', 'TAKE 3'], { w: 512, h: 384, bg: '#111827', font: 'bold 80px sans-serif', frame: null }) }), [0, .13, 0], [-1.2, 0, 0], .005);
    const stick = group(clap, [-.17, .01, .02]); box(stick, .34, .04, .025, std('#ffffff', { map: tex(128, 16, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#111' : '#fff'; x.fillRect(i * 16, 0, 16, 16); } }) }), [.17, 0, 0], [0, 0, 0], .004);
    const mon = group(sc, [3.2, 0, -1.6], [0, -.9, 0]); add(mon, new THREE.CylinderGeometry(.03, .03, 1.2, 8), dark, [0, .6, 0]); box(mon, .9, .56, .06, std('#0b0f19'), [0, 1.4, 0], [0, 0, 0], .02);
    add(mon, new THREE.PlaneGeometry(.82, .48), new THREE.MeshBasicMaterial({ map: posterTex('music'), color: new THREE.Color(1.6, 1.6, 1.6) }), [0, 1.4, .035], [0, 0, 0], null, false);
    // cables + flight cases
    box(sc, .7, .45, .5, phy('#334155', { metalness: .6, roughness: .3 }), [3.4, .23, .6], [0, .3, 0], .04); box(sc, .5, .35, .4, phy('#475569', { metalness: .6, roughness: .3 }), [3.5, .62, .6], [0, .1, 0], .04);
    // Masha on her mark
    const masha = kid(sc, 'masha', [0, 0, -1.2], .1); const script = makeScript(); masha.attach(script, 'R', [0, -.1, .06], [-.4, 0, 0]); script.visible = false;
    let scriptMode = false;
    mergeStatic(sc);
    return { scene: sc, exposure: 1.05, bloom: { strength: .6, radius: .6, threshold: 1 }, grade: { vig: .45, tint: '#fff5f5', sat: 1.12 },
      cams: { task: { pos: V(.9, 1.5, 3.4), tgt: V(-.35, 1.1, -1.2), fov: 38, shift: .17 }, cover: { pos: V(.6, 1.7, 5.2), tgt: V(-1, 1.6, -1.2), fov: 40, shift: .12 } },
      update(dt, t) { masha.update(dt, t); rec.material.emissiveIntensity = Math.sin(t * 4) > 0 ? 5 : .3;
        wash.forEach((w, i) => { w.target.position.x = (i ? 1.6 : -1.6) + Math.sin(t * .4 + i * 2) * 1.5; w.color.setHSL((t * .03 + i * .45) % 1, .7, .65); }); },
      mode(m) { scriptMode = m === 'script'; script.visible = scriptMode; masha.setPose(scriptMode ? { armR: [-.95, .25, -.2], elbowR: [-1.25, 0, 0], armL: [-.6, -.2, .25], elbowL: [-1.3, 0, 0], head: [.25, 0, 0] } : 'rest', .5); masha.lookAt(scriptMode ? script : null); },
      talk(w, s) { masha.say(s); },
      react() { const g = G(); g && g.fromTo(stick.rotation, { z: .6 }, { z: 0, duration: .25, ease: 'power3.in' }); masha.act(scriptMode ? 'nod' : (Math.random() > .5 ? 'wave' : 'cheer')); },
      wrong() { masha.act('think'); }
    };
  },

  /* ---------- hiking camp at dusk: tent + campfire ---------- */
  camp(world) {
    setSeed(202); const sc = new THREE.Scene(); sc.background = new THREE.Color('#0b1030'); sc.fog = new THREE.Fog('#0b1030', 12, 45); sc.environment = world.roomEnv; sc.environmentIntensity = .05;
    const skyT = tex(1024, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#070a24'); g.addColorStop(.6, '#1b2463'); g.addColorStop(1, '#a8557a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${.3 + srand() * .7})`; x.fillRect(srand() * w, srand() * h * .6, 2, 2); } x.fillStyle = '#fff6cf'; x.beginPath(); x.arc(w * .72, h * .2, 26, 0, 7); x.fill(); });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })); dome.material.color.setScalar(1.3); sc.add(dome);
    add(sc, new THREE.PlaneGeometry(120, 120), std('#ffffff', { map: grassTex([30, 30]), roughness: 1, color: '#55705a' }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
    const moon = new THREE.DirectionalLight('#8ea2ff', 1.1); moon.position.set(6, 10, -8); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sc.add(moon);
    sc.add(new THREE.HemisphereLight('#3b4a9a', '#1a1208', .5));
    // pines
    const pine = [std('#1f4d33', { roughness: .9 }), std('#2a6340', { roughness: .9 })], trunk = std('#4a3020');
    for (let i = 0; i < 34; i++) { const a = srand() * Math.PI * 1.2 + Math.PI * .9, r = 6 + srand() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r - 2; if (z > 1) continue; const s = .8 + srand() * .8; const g = group(sc, [x, 0, z]); g.scale.setScalar(s);
      add(g, new THREE.CylinderGeometry(.12, .16, 1, 6), trunk, [0, .5, 0]); for (let k = 0; k < 3; k++) add(g, new THREE.ConeGeometry(1.2 - k * .3, 1.4, 8), pine[k % 2], [0, 1.3 + k * .75, 0]); }
    // tent
    const tent = group(sc, [1.9, 0, -2.2], [0, -.4, 0]); const shape = new THREE.Shape(); shape.moveTo(-1, 0); shape.lineTo(1, 0); shape.lineTo(0, 1.3); shape.lineTo(-1, 0);
    const tg = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false }); tg.translate(0, 0, -1);
    add(tent, tg, std('#f97316', { roughness: .8, side: THREE.DoubleSide }), [0, 0, 0]);
    add(tent, new THREE.ShapeGeometry((() => { const s2 = new THREE.Shape(); s2.moveTo(-.45, 0); s2.lineTo(.45, 0); s2.lineTo(0, .9); s2.lineTo(-.45, 0); return s2; })()), emis('#ffb86b', .6), [0, .01, 1.005], [0, 0, 0], null, false);
    const tentL = new THREE.PointLight('#ffb86b', 1.5, 3, 2); tentL.position.set(0, .5, 0); tent.add(tentL);
    for (const s of [-1, 1]) add(tent, new THREE.CylinderGeometry(.01, .01, 1.6, 4), std('#e5e7eb'), [s * 1.25, .55, 1.15], [.5, 0, s * -.6]);
    // campfire: stones, logs, flames, sparks, flickering light
    const fire = group(sc, [-.3, 0, -.9]);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(fire, new THREE.DodecahedronGeometry(.11, 0), std('#6b7280', { roughness: .9 }), [Math.cos(a) * .42, .07, Math.sin(a) * .42], [srand(), srand(), srand()]); }
    for (let i = 0; i < 4; i++) add(fire, new THREE.CylinderGeometry(.05, .06, .62, 8), std('#5b3a1e', { roughness: .9 }), [0, .1, 0], [Math.PI / 2 - .35, i * Math.PI / 4, 0]);
    const flames = []; [['#ffdd55', .16, .5, 0], ['#ff9a2e', .2, .42, .4], ['#ff5a1f', .14, .36, 2], ['#ff7b22', .13, .38, 4]].forEach(([c, r, h, a], i) => {
      const f = add(fire, new THREE.ConeGeometry(r, h, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), transparent: true, opacity: .9, depthWrite: false }), [Math.cos(a) * .06 * (i ? 1 : 0), .2 + h / 2, Math.sin(a) * .06 * (i ? 1 : 0)], [0, 0, 0], null, false); flames.push(f); });
    const fireL = new THREE.PointLight('#ff9a3c', 9, 9, 1.3); fireL.position.set(-.3, .7, -.9); sc.add(fireL);
    const glowF = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ff9a3c', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 })); glowF.scale.setScalar(2.2); glowF.position.set(-.3, .5, -.9); sc.add(glowF);
    const N = 50, sg = new THREE.BufferGeometry(), sp = new Float32Array(N * 3), sd = []; for (let i = 0; i < N; i++) sd.push({ o: Math.random(), x: (Math.random() - .5) * .3, z: (Math.random() - .5) * .3 });
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: GLOW, size: .06, color: '#ffb347', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sparks.position.copy(fire.position); sc.add(sparks);
    // logs to sit on + backpacks + kettle
    for (const [x, z, r] of [[-1.7, -.5, .4], [1.0, .3, -.2]]) add(sc, new THREE.CylinderGeometry(.16, .16, 1.1, 12), std('#6b4a2f', { roughness: .9 }), [x, .16, z], [0, r, Math.PI / 2]);
    box(sc, .35, .45, .22, std('#22c55e', { roughness: .6 }), [2.9, .23, -1.0], [0, .3, 0], .08);
    const masha = kid(sc, 'masha', [.45, 0, -.25], -.5), mia = kid(sc, 'mia', [-1.7, .32 - .52 + .12, -.42], .8, 'sitHands'), leo = kid(sc, 'leo', [1.0, .32 - .52 + .12, .45], -.9, 'sitHands');
    mia.lookAt(masha.head); leo.lookAt(masha.head);
    mergeStatic(sc);
    return { scene: sc, exposure: 1.25, bloom: { strength: .8, radius: .7, threshold: .9 }, grade: { vig: .5, tint: '#fff0e6', sat: 1.15 },
      cams: { task: { pos: V(1.4, 1.55, 3.6), tgt: V(-.1, .9, -1.0), fov: 40, shift: .17 } },
      update(dt, t) { masha.update(dt, t); mia.update(dt, t); leo.update(dt, t);
        flames.forEach((f, i) => { f.scale.set(1 + .15 * Math.sin(t * 13 + i), 1 + .3 * Math.sin(t * 9 + i * 2) + .1 * Math.sin(t * 23 + i), 1 + .15 * Math.cos(t * 11 + i)); f.rotation.y = t * (i % 2 ? 1.5 : -1.2); });
        const fl = .8 + .2 * Math.sin(t * 17) * Math.sin(t * 7.3) + .08 * Math.sin(t * 31); fireL.intensity = 9 * fl; glowF.material.opacity = .45 * fl + .1;
        for (let i = 0; i < N; i++) { const q = sd[i], f = (t * .5 + q.o) % 1; sp[i * 3] = q.x + Math.sin(t * 2 + i) * .1 * f; sp[i * 3 + 1] = .4 + f * 2.2; sp[i * 3 + 2] = q.z + Math.cos(t * 1.7 + i) * .1 * f; } sg.attributes.position.needsUpdate = true; },
      talk(w, s) { masha.say(s); },
      react() { masha.act(Math.random() > .5 ? 'cheer' : 'point'); setTimeout(() => { mia.act('clap'); leo.act('clap'); }, 300); },
      wrong() { masha.act('think'); }
    };
  },

  /* ---------- dance party at Masha's home ---------- */
  dance(world) {
    setSeed(203); const sc = new THREE.Scene(); sc.background = new THREE.Color('#06050d'); sc.environment = world.roomEnv; sc.environmentIntensity = .05;
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#312a5c', 'stars', [8, 2]), floor: woodTex('#5a4031', [3, 3]), holes: [[-2.6, 1.85, 1.4, 1.3]], sideWall: '#2a2350' });
    windowFrame(sc, -2.6, 1.85, 1.4, 1.3, -3.57, '#c7d2fe'); backdrop(sc, 'night', [-2.8, 1.8, -8], 12, 6, 1.3);
    sc.add(new THREE.HemisphereLight('#4b3f8f', '#140d0a', .55));
    // disco ball + coloured sweeping spots
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 2), new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 1, roughness: .12, flatShading: true, envMapIntensity: 2 }));
    ball.position.set(0, 2.7, -.8); sc.add(ball); add(sc, new THREE.CylinderGeometry(.008, .008, .5), std('#9ca3af'), [0, 3.0, -.8]);
    const spots = ['#f472b6', '#60a5fa', '#facc15', '#34d399'].map((c, i) => { const s = new THREE.SpotLight(c, 30, 9, .35, .5, 1.2); s.position.set(0, 3.1, -.8); s.target.position.set(0, 0, 0); sc.add(s, s.target);
      const b = shaft(c, .03, .9, 3.4, .18, 24); sc.add(b); return { s, b, i }; });
    spots[0].s.castShadow = true; spots[0].s.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024);
    // speakers, TV with a music video, sofa, lamp
    for (const x of [-3.4, 3.4]) { const g = group(sc, [x, 0, -2.6]); box(g, .6, 1.2, .5, std('#111827', { roughness: .5 }), [0, .6, 0], [0, 0, 0], .04);
      for (const [y, r] of [[.85, .17], [.4, .2]]) { add(g, new THREE.CircleGeometry(r, 32), std('#374151', { metalness: .5, roughness: .4 }), [0, y, .255]); add(g, new THREE.CircleGeometry(r * .35, 24), emis('#a78bfa', 1.2), [0, y, .26], [0, 0, 0], null, false); } }
    const tvG = group(sc, [1.6, 0, -3.25]); box(tvG, 1.5, .45, .45, std('#3f2d22'), [0, .23, 0], [0, 0, 0], .03); box(tvG, 1.4, .82, .06, std('#0b0f19'), [0, 1.15, .05], [0, 0, 0], .02);
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const cx = cv.getContext('2d'); const tvT = new THREE.CanvasTexture(cv); tvT.colorSpace = THREE.SRGBColorSpace;
    const scr = add(tvG, new THREE.PlaneGeometry(1.3, .72), new THREE.MeshBasicMaterial({ map: tvT }), [0, 1.15, .085], [0, 0, 0], null, false); scr.material.color.setScalar(1.8);
    bookshelf(sc, [-1.0, 2.15, -3.4], 1.3); box(sc, 1.4, .04, .3, std('#5b4636'), [-1.0, 2.13, -3.4]);
    plant(sc, [3.9, 0, -.5], 1.2);
    // notes floating up
    const noteT = tex(128, 128, (x) => { x.fillStyle = '#ffffff'; x.font = 'bold 100px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪', 64, 64); });
    const notes = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteT, transparent: true, depthWrite: false, color: ['#f472b6', '#60a5fa', '#facc15', '#34d399'][i % 4] })); s.scale.setScalar(.22); sc.add(s); notes.push({ s, o: i / 8, x: i % 2 ? -3.4 : 3.4 }); }
    // dancers
    const masha = kid(sc, 'masha', [0, 0, -.6], 0), d2 = kid(sc, 'mia', [-1.3, 0, -1.4], .3), d3 = kid(sc, 'sam', [1.3, 0, -1.5], -.3), d4 = kid(sc, 'zoe', [2.3, 0, -.6], -.5);
    const dancers = [masha, d2, d3, d4]; let beat = 0;
    mergeStatic(sc);
    return { scene: sc, exposure: 1.2, bloom: { strength: .75, radius: .65, threshold: .9 }, grade: { vig: .5, tint: '#f6efff', sat: 1.18 },
      cams: { task: { pos: V(1.2, 1.5, 3.4), tgt: V(.1, 1.0, -1.0), fov: 40, shift: .17 } },
      update(dt, t) { dancers.forEach(d => d.update(dt, t)); ball.rotation.y = t * .6;
        spots.forEach(q => { const a = t * .7 + q.i * Math.PI / 2; q.s.target.position.set(Math.cos(a) * 2.2, 0, -.8 + Math.sin(a) * 1.6); aim(q.b, q.s.position, q.s.target.position); q.b.scale.y = q.s.position.distanceTo(q.s.target.position) / 3.4; });
        beat -= dt; if (beat < 0) { beat = 2.2; dancers.forEach((d, i) => setTimeout(() => d.act('dance', { beats: 4, interrupt: true }), i * 150)); }
        notes.forEach(q => { const f = (t * .3 + q.o) % 1; q.s.position.set(q.x + Math.sin(t * 2 + q.o * 9) * .3, 1.3 + f * 1.8, -2.4); q.s.material.opacity = Math.sin(f * Math.PI); });
        cx.fillStyle = `hsl(${(t * 60) % 360},70%,35%)`; cx.fillRect(0, 0, 320, 180); for (let i = 0; i < 16; i++) { const h = 20 + Math.abs(Math.sin(t * 6 + i * .7)) * 130; cx.fillStyle = `hsl(${(i * 22 + t * 90) % 360},90%,65%)`; cx.fillRect(8 + i * 19, 170 - h, 14, h); } tvT.needsUpdate = true; },
      talk(w, s) { masha.say(s); },
      react() { beat = 2.4; dancers.forEach((d, i) => setTimeout(() => d.act('cheer', { jumps: 1 }), i * 120)); },
      wrong() { masha.act('think'); }
    };
  }
};
