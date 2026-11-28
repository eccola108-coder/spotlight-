/* Lit 3D sets for "Match the questions to the answers" (Spotlight ex. 9).
   Reuses the rig, the shared helpers and two sets (bedroom at sunrise, theatre stage) from scenes.js. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { createCharacter } from './rig.js';
import { CAST } from './cast.js';

const { V, G, srand, setSeed, tex, shade, woodTex, tileTex, wallTex, stoneTex, grassTex, GLOW, clockTex, posterTex, textTex,
  std, phy, emis, add, box, group, shaft, aim, dust, sunLight, addSky, kid, windowFrame, curtain, roomShell, backdrop, bookshelf, plant, lamp, wallClock } = H;

function tree(sc, p, s = 1) { const g = group(sc, p); g.scale.setScalar(s); add(g, new THREE.CylinderGeometry(.15, .22, 2.4, 8), std('#6b4a2f'), [0, 1.2, 0]);
  const L = [std('#3f8f3a', { roughness: .9 }), std('#56a447', { roughness: .9 })]; for (let k = 0; k < 4; k++) add(g, new THREE.IcosahedronGeometry(1 + srand() * .5, 1), L[k % 2], [(srand() - .5) * 1.1, 2.8 + srand() * .9, (srand() - .5) * 1.1]); return g; }
function glassOfMilk() { const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(.045, .04, .14, 24, 1, true), phy('#e0f2fe', { transparent: true, opacity: .35, roughness: .05, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
  add(g, new THREE.CylinderGeometry(.041, .037, .11, 24), std('#fbfbf8', { roughness: .3 }), [0, -.014, 0]); return g; }

export const MATCH_SCENES = {
  wake: SCENES.wake,
  stage: SCENES.stage,

  /* ---------- 1. bus stop in front of the school, morning ---------- */
  bus(world) {
    setSeed(101); const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#d6e8f7', 40, 160);
    const sun = addSky(world, sc, 20, 130, { turbidity: 3.5, rayleigh: 1.5, env: .6 });
    sunLight(sc, '#ffe7c2', 3.3, sun.clone().multiplyScalar(40), V(0, 0, -1), 10);
    sc.add(new THREE.HemisphereLight('#cfe6ff', '#5a6b4a', .8));
    add(sc, new THREE.PlaneGeometry(300, 300), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, -.02, 0], [-Math.PI / 2, 0, 0]);
    const road = tex(1024, 256, (x, w, h) => { x.fillStyle = '#3f4450'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(255,255,255,${srand() * .06})`; x.fillRect(srand() * w, srand() * h, 2, 2); }
      x.fillStyle = '#f8fafc'; for (let i = 0; i < w; i += 128) x.fillRect(i, h / 2 - 5, 70, 10); x.fillStyle = '#e5e7eb'; x.fillRect(0, 6, w, 6); x.fillRect(0, h - 12, w, 6); }, [8, 1]);
    add(sc, new THREE.PlaneGeometry(120, 4.4), std('#ffffff', { map: road, roughness: .85 }), [0, .005, -1.9], [-Math.PI / 2, 0, 0]);
    add(sc, new THREE.PlaneGeometry(120, 3.2), std('#ffffff', { map: stoneTex([40, 2]), roughness: .8 }), [0, .02, 1.6], [-Math.PI / 2, 0, 0]);
    box(sc, 120, .16, .25, std('#cbd5e1'), [0, .06, .05], [0, 0, 0], .03);
    add(sc, new THREE.PlaneGeometry(120, 3), std('#ffffff', { map: stoneTex([40, 2]), roughness: .8 }), [0, .02, -5.6], [-Math.PI / 2, 0, 0]);
    // school
    const sch = group(sc, [-1, 0, -12]);
    const winT = tex(512, 256, (x, w, h) => { x.fillStyle = '#f2c57c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { x.fillStyle = '#ffffff'; x.fillRect(30 + i * 122, 26 + j * 120, 90, 86); x.fillStyle = '#7ab6e8'; x.fillRect(36 + i * 122, 32 + j * 120, 78, 74); x.fillStyle = '#ffffff'; x.fillRect(73 + i * 122, 32 + j * 120, 4, 74); } }, [4, 1]);
    box(sch, 22, 6, 6, std('#ffffff', { map: winT, roughness: .8 }), [0, 3, 0], [0, 0, 0], .1);
    box(sch, 22.6, .5, 6.6, std('#b45309'), [0, 6.2, 0], [0, 0, 0], .1); box(sch, 6, 7.6, 6.4, std('#f8e1b0'), [0, 3.8, .2], [0, 0, 0], .1);
    add(sch, new THREE.PlaneGeometry(4.6, 1.1), std('#ffffff', { map: textTex(['SCHOOL'], { w: 1024, h: 256, bg: '#1d4ed8', font: 'bold 150px sans-serif', frame: '#fbbf24' }), roughness: .5 }), [0, 6.4, 3.42]);
    box(sch, 2.4, 2.8, .2, std('#7c3aed'), [0, 1.4, 3.42], [0, 0, 0], .05); box(sch, .06, .6, .06, std('#e5e7eb'), [.9, 1.4, 3.56]);
    add(sch, new THREE.CylinderGeometry(.05, .05, 4, 8), std('#9ca3af', { metalness: .7 }), [5, 9.5, 0]);
    const flag = add(sch, new THREE.PlaneGeometry(1.4, .9, 12, 1), std('#ef4444', { side: THREE.DoubleSide }), [5.72, 11, 0], [0, 0, 0], null, false); flag.userData.keep = true;
    for (let i = 0; i < 9; i++) tree(sc, [-24 + i * 6 + srand() * 2, 0, -17 - srand() * 4], 1 + srand() * .3);
    for (const x of [-9, 9]) tree(sc, [x, 0, -7], 1.1);
    // bus stop
    const stop = group(sc, [2.6, 0, 2.2]), metal = std('#475569', { metalness: .7, roughness: .3 });
    for (const x of [-1.2, 1.2]) for (const z of [-.5, .5]) add(stop, new THREE.CylinderGeometry(.04, .04, 2.4, 8), metal, [x, 1.2, z]);
    box(stop, 2.7, .08, 1.3, phy('#93c5fd', { transparent: true, opacity: .45, roughness: .05 }), [0, 2.42, 0], [0, 0, 0], .02);
    box(stop, 2.5, 1.7, .04, phy('#bfdbfe', { transparent: true, opacity: .25, roughness: .05 }), [0, 1.3, .52], [0, 0, 0], .01);
    box(stop, 2, .06, .4, std('#b45309'), [0, .5, .25], [0, 0, 0], .02); for (const x of [-.8, .8]) box(stop, .05, .5, .3, metal, [x, .25, .25]);
    const pole = group(sc, [4.4, 0, .5]); add(pole, new THREE.CylinderGeometry(.04, .04, 2.6, 8), metal, [0, 1.3, 0]);
    add(pole, new THREE.CylinderGeometry(.32, .32, .04, 32), std('#ffffff', { map: textTex(['BUS'], { w: 256, h: 256, bg: '#16a34a', font: 'bold 110px sans-serif', frame: '#ffffff' }) }), [0, 2.55, 0], [Math.PI / 2, 0, 0]);
    // school bus (front = +x, it drives towards +x)
    const bus = group(sc, [-40, 0, -1.4]), yel = phy('#facc15', { roughness: .35, clearcoat: .6 });
    box(bus, 6.2, 2.0, 2.3, yel, [0, 1.35, 0], [0, 0, 0], .25);
    box(bus, 1.2, 1.2, 2.25, yel, [3.6, .95, 0], [0, 0, 0], .2);
    const glass = phy('#1e3a5f', { roughness: .1, metalness: .3 });
    for (const z of [1.16, -1.16]) for (let i = 0; i < 5; i++) box(bus, .9, .7, .04, glass, [-2.3 + i * 1.08, 1.75, z], [0, 0, 0], .05);
    box(bus, .06, .8, 1.9, glass, [3.1, 1.85, 0], [0, 0, 0], .05);
    add(bus, new THREE.PlaneGeometry(4, .45), std('#ffffff', { map: textTex(['SCHOOL BUS'], { w: 1024, h: 128, bg: '#facc15', ink: '#111827', font: 'bold 96px sans-serif', frame: null }) }), [-.6, 1.05, 1.161]);
    box(bus, 6.3, .14, 2.34, std('#111827'), [0, .72, 0], [0, 0, 0], .05);
    for (const z of [.85, -.85]) { add(bus, new THREE.SphereGeometry(.13, 16, 12), emis('#fff7d6', 4), [4.2, 1.0, z], [0, 0, 0], null, false); add(bus, new THREE.SphereGeometry(.08, 12, 8), emis('#ef4444', 2), [-3.1, 1.0, z], [0, 0, 0], null, false); }
    const wheels = []; const tyre = std('#111827', { roughness: .7 });
    for (const x of [-2, 2.8]) for (const z of [1.05, -1.05]) { const w = add(bus, new THREE.CylinderGeometry(.42, .42, .3, 24), tyre, [x, .42, z], [Math.PI / 2, 0, 0]); w.userData.keep = true; wheels.push(w);
      add(w, new THREE.CylinderGeometry(.2, .2, .32, 16), std('#cbd5e1', { metalness: .8, roughness: .3 }), [0, 0, 0]); }
    const leo = kid(sc, 'leo', [1.55, 0, 1.6], -.25); const mia = kid(sc, 'mia', [3.0, .52 - .52 + .03, 2.45], -.35, 'sitHands');
    mia.root.position.y = .5 - .52 + .1; leo.lookAt(mia.head); mia.lookAt(leo.head);
    let busX = -40, busTarget = -40;
    mergeStatic(sc);
    return { scene: sc, leo, mia, exposure: .7, bloom: { strength: .35, radius: .5, threshold: 2.2 }, grade: { vig: .3, tint: '#fffaf0', sat: 1.12 },
      cams: { cover: { pos: V(6.5, 2.6, 10.5), tgt: V(-4, 3.5, -10), fov: 42, shift: 0, from: V(4, 1.8, 7) }, task: { pos: V(4.2, 1.6, 6.8), tgt: V(-.2, 1.35, -2.2), fov: 38, shift: .17 } },
      update(dt, t) { leo.update(dt, t); mia.update(dt, t);
        const prev = busX; busX += (busTarget - busX) * (1 - Math.exp(-dt * 1.7)); if (Math.abs(busTarget - busX) < .02) busX = busTarget;
        bus.position.x = busX; bus.position.y = Math.abs(busX - prev) > .001 ? Math.sin(t * 18) * .01 : 0; wheels.forEach(w => w.rotation.y -= (busX - prev) / .42);
        const fp = flag.geometry.attributes.position; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i) + .7; fp.setZ(i, Math.sin(x * 4 - t * 5) * .08 * x); } fp.needsUpdate = true; },
      enter() { busX = busTarget = -40; },
      talk(w, s) { (w === 'A' ? mia : leo).say(s); },
      react() { busTarget = 4.5; leo.lookAt(bus); setTimeout(() => { leo.act('point'); }, 1200); setTimeout(() => { leo.act('cheer'); leo.lookAt(mia.head); }, 3200); },
      wrong() { leo.act('think'); }
    };
  },

  /* ---------- 3. evening: homework at the desk ---------- */
  homework(world) {
    setSeed(103); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .08; sc.background = new THREE.Color('#0a0c1d');
    roomShell(sc, { w: 8, d: 6, h: 3.2, wallMap: wallTex('#3f4a7a', 'stars', [6, 2]), floor: woodTex('#7a5236', [3, 3]), holes: [[-1.9, 1.85, 1.5, 1.4]], sideWall: '#38416e' });
    windowFrame(sc, -1.9, 1.85, 1.5, 1.4, -3.07, '#c7d2fe'); backdrop(sc, 'night', [-2, 1.8, -7], 12, 6, 1.4);
    curtain(sc, .7, 2.2, '#818cf8', [-2.95, 1.9, -2.86]); curtain(sc, .7, 2.2, '#818cf8', [-.85, 1.9, -2.86]);
    const moon = new THREE.DirectionalLight('#8fa8ff', 1.2); moon.position.set(-5, 5, -9); sc.add(moon);
    sc.add(new THREE.HemisphereLight('#5a66a8', '#2a1c12', .8));
    const fillH = new THREE.PointLight('#ffd9a8', 2.5, 4, 1.4); fillH.position.set(1.2, 1.6, -.6); sc.add(fillH);
    // desk + desk lamp (warm key with shadows)
    const wood = std('#c08552', { roughness: .5 }), desk = group(sc, [.9, 0, -1.7]);
    box(desk, 1.8, .07, .85, std('#ffffff', { map: woodTex('#c08552', [1, 1]), roughness: .45 }), [0, .76, 0], [0, 0, 0], .02);
    for (const s of [-1, 1]) box(desk, .07, .76, .8, wood, [s * .85, .38, 0]);
    box(desk, .5, .5, .8, wood, [.6, .38, 0], [0, 0, 0], .03);
    const lampG = group(desk, [-.6, .8, -.2]); const mtl = phy('#14b8a6', { roughness: .3, metalness: .3 });
    add(lampG, new THREE.CylinderGeometry(.1, .12, .04, 24), mtl, [0, .02, 0]); add(lampG, new THREE.CylinderGeometry(.015, .015, .5, 8), mtl, [.08, .27, 0], [0, 0, -.35]);
    add(lampG, new THREE.ConeGeometry(.13, .18, 24, 1, true), phy('#14b8a6', { side: THREE.DoubleSide, roughness: .3 }), [.2, .52, .05], [0, 0, -2.2]);
    add(lampG, new THREE.SphereGeometry(.045, 12, 8), emis('#fff1c4', 5), [.24, .5, .05], [0, 0, 0], null, false);
    const key = new THREE.SpotLight('#ffcf8a', 12, 5, 1.0, .6, 1.2); key.position.set(.25, 1.28, -1.85); key.target.position.set(1.0, .7, -1.4); key.castShadow = true; key.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024); key.shadow.bias = -.0005; sc.add(key, key.target);
    const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffcf8a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .6 })); glowS.scale.setScalar(.45); glowS.material.opacity = .4; glowS.position.set(.27, 1.28, -1.85); sc.add(glowS);
    const nb = group(desk, [.05, .8, .12], [0, -.15, 0]);
    add(nb, new THREE.BoxGeometry(.5, .012, .36), std('#ffffff', { map: tex(512, 360, (x, w, h) => { x.fillStyle = '#fdfdfb'; x.fillRect(0, 0, w, h); x.strokeStyle = '#93c5fd'; x.lineWidth = 3; for (let y = 40; y < h; y += 30) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      x.strokeStyle = '#94a3b8'; x.fillStyle = '#1e3a8a'; x.font = '26px sans-serif'; ['I do my homework', '2 + 3 = 5', 'cat, dog, fox'].forEach((l, i) => x.fillText(l, 40, 64 + i * 60)); x.fillStyle = '#ef4444'; x.fillRect(w / 2 - 2, 0, 4, h); }) }), [0, 0, 0]);
    for (let i = 0; i < 4; i++) box(desk, .34, .06, .24, std(['#ef4444', '#3b82f6', '#22c55e', '#eab308'][i]), [.55, .82 + i * .06, -.2], [0, i * .25, 0], .01);
    const pencilCup = group(desk, [-.25, .8, -.25]); add(pencilCup, new THREE.CylinderGeometry(.05, .045, .12, 16), phy('#f472b6', { roughness: .4 }), [0, .06, 0]);
    ['#f59e0b', '#22c55e', '#3b82f6'].forEach((c, i) => add(pencilCup, new THREE.CylinderGeometry(.008, .008, .2, 6), std(c), [(i - 1) * .02, .16, 0], [0, 0, (i - 1) * .15]));
    // chair + kid
    const chair = group(sc, [.95, 0, -2.4]); box(chair, .5, .06, .45, std('#2563eb'), [0, .46, 0], [0, 0, 0], .03); box(chair, .5, .5, .06, std('#2563eb'), [0, .74, -.22], [0, 0, 0], .03);
    for (const s of [-1, 1]) for (const q of [-1, 1]) add(chair, new THREE.CylinderGeometry(.02, .02, .46, 6), std('#334155', { metalness: .6 }), [s * .2, .23, q * .18]);
    const max = kid(sc, 'max', [.95, .49 - .52 + .12, -2.35], 0, 'sitHands');
    const pencil = new THREE.Group(); add(pencil, new THREE.CylinderGeometry(.008, .008, .16, 6), std('#f59e0b'), [0, 0, 0]); add(pencil, new THREE.ConeGeometry(.008, .025, 6), std('#1f2937'), [0, -.09, 0], [Math.PI, 0, 0]);
    max.attach(pencil, 'R', [0, -.07, .03], [1.1, 0, 0]); max.state.neckX = .3;
    bookshelf(sc, [2.6, 2.05, -2.88], 1.4); box(sc, 1.5, .04, .3, std('#5b4636'), [2.6, 2.03, -2.88]);
    add(sc, new THREE.PlaneGeometry(.66, .9), std('#ffffff', { map: posterTex('planets'), roughness: .7 }), [3.3, 1.75, -2.92], [0, 0, -.04]);
    wallClock(sc, [-.1, 2.45, -2.95], 7, 30, .22, 0, .4);
    plant(sc, [-3.3, 0, -2.6], 1.1);
    add(sc, new THREE.CircleGeometry(1.1, 48), std('#a78bfa', { roughness: 1 }), [.5, .01, -.6], [-Math.PI / 2, 0, 0]);
    let writing = true;
    mergeStatic(sc);
    return { scene: sc, max, exposure: 1.2, bloom: { strength: .55, radius: .6, threshold: 1 }, grade: { vig: .45, tint: '#fff3e6', sat: 1.1 },
      cams: { task: { pos: V(.6, 1.65, 1.6), tgt: V(1.2, .95, -2.0), fov: 40, shift: .17 } },
      update(dt, t) { max.update(dt, t); if (writing) { max.bones.handR.rotation.z = Math.sin(t * 9) * .25; max.bones.elbowR.rotation.y = Math.sin(t * 2.3) * .12; } },
      talk(w, s) { if (w === 'B') max.say(s); },
      react() { writing = false; max.bones.handR.rotation.z = 0; max.state.neckX = 0; max.lookAt(null); max.act('nod');
        setTimeout(() => max.act('cheer', { jumps: 0 }), 900); setTimeout(() => { max.state.neckX = .3; writing = true; }, 3200); },
      wrong() { max.act('think'); }
    };
  },

  /* ---------- 4. cinema hall ---------- */
  cinema(world) {
    setSeed(104); const sc = new THREE.Scene(); sc.background = new THREE.Color('#05040b'); sc.environment = world.roomEnv; sc.environmentIntensity = .04;
    add(sc, new THREE.PlaneGeometry(20, 20), std('#ffffff', { map: tex(256, 256, (x) => { x.fillStyle = '#6b1022'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#7f1d2d'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16); }, [10, 10]), roughness: 1 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
    add(sc, new THREE.PlaneGeometry(20, 8), std('#1c1430'), [0, 4, -7.5]); for (const s of [-1, 1]) add(sc, new THREE.PlaneGeometry(20, 8), std('#24183b'), [s * 6, 4, 0], [0, -s * Math.PI / 2, 0]);
    add(sc, new THREE.PlaneGeometry(20, 20), std('#120c22'), [0, 7, 0], [Math.PI / 2, 0, 0], null, false);
    // screen (animated canvas) + curtains
    const cv = document.createElement('canvas'); cv.width = 480; cv.height = 200; const cx = cv.getContext('2d'); const scrT = new THREE.CanvasTexture(cv); scrT.colorSpace = THREE.SRGBColorSpace;
    const scr = add(sc, new THREE.PlaneGeometry(8, 3.4), new THREE.MeshBasicMaterial({ map: scrT }), [0, 3.2, -7.4], [0, 0, 0], null, false); scr.material.color.setScalar(1.8);
    const vel = phy('#b91c3c', { roughness: .85, sheen: 1, sheenColor: new THREE.Color('#ff7a90'), side: THREE.DoubleSide });
    function drape(w, h, f, a) { const g = new THREE.PlaneGeometry(w, h, f * 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * 2 * f) * a); g.computeVertexNormals(); return g; }
    for (const s of [-1, 1]) add(sc, drape(1.6, 5, 4, .12), vel, [s * 4.9, 3.0, -7.2]); add(sc, drape(11, .8, 14, .08), vel, [0, 5.3, -7.2]);
    const scrL = new THREE.SpotLight('#9fd8ff', 30, 14, .8, .9, 1.2); scrL.position.set(0, 3.2, -7); scrL.target.position.set(0, .8, 1); sc.add(scrL, scrL.target);
    const scrGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#9fd8ff', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .25 })); scrGlow.scale.set(12, 6, 1); scrGlow.position.set(0, 3.2, -7.2); sc.add(scrGlow);
    // projector beam from the back wall
    const beam = shaft('#cfe8ff', .06, 2.6, 12, .1, 24); aim(beam, V(0, 5.6, 6.5), V(0, 3.2, -7.4)); sc.add(beam);
    const dustU = dust(sc, V(0, 4.3, 0), V(3, 1.2, 10), 220, '#dbeafe');
    // seats
    const seatM = phy('#be123c', { roughness: .8, sheen: .8, sheenColor: new THREE.Color('#fb7185') }), armM = std('#1f2937');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = -3.6 + i * .9, z = -1.6 + r * 1.3, y = r * .22; if (r === 0 && (i === 4 || i === 5)) continue;
      const g = group(sc, [x, y, z]); box(g, .72, .14, .6, seatM, [0, .45, 0], [0, 0, 0], .06); box(g, .72, .75, .14, seatM, [0, .82, .28], [-.1, 0, 0], .06); for (const s of [-1, 1]) box(g, .06, .3, .6, armM, [s * .4, .55, 0], [0, 0, 0], .02); }
    for (let r = 1; r < 4; r++) box(sc, 9, r * .22, 1.3, std('#3b0a16', { roughness: 1 }), [0, r * .11, -1.6 + r * 1.3], [0, 0, 0], .02);
    for (const i of [4, 5]) { const g = group(sc, [-3.6 + i * .9, 0, -1.6]); box(g, .72, .14, .6, seatM, [0, .45, 0], [0, 0, 0], .06); box(g, .72, .75, .14, seatM, [0, .82, .28], [-.1, 0, 0], .06); for (const s of [-1, 1]) box(g, .06, .3, .6, armM, [s * .4, .55, 0], [0, 0, 0], .02); }
    const sam = kid(sc, 'sam', [-3.6 + 4 * .9, .48 - .52 + .12, -1.65], Math.PI, 'sitHands'), zoe = kid(sc, 'zoe', [-3.6 + 5 * .9, .48 - .52 + .12, -1.65], Math.PI, 'sitHands');
    const pop = group(sc, [-3.6 + 4.5 * .9, .62, -1.5]); add(pop, new THREE.CylinderGeometry(.11, .08, .24, 20), std('#ffffff', { map: tex(256, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ef4444' : '#ffffff'; x.fillRect(i * 32, 0, 32, 64); } }) }), [0, .12, 0]);
    const kernels = []; for (let i = 0; i < 18; i++) kernels.push(add(pop, new THREE.IcosahedronGeometry(.03, 0), std('#fff7d6', { roughness: .9 }), [(srand() - .5) * .16, .25 + srand() * .06, (srand() - .5) * .16]));
    // exit signs + aisle lights
    for (const s of [-1, 1]) { add(sc, new THREE.PlaneGeometry(.6, .22), new THREE.MeshBasicMaterial({ map: textTex(['EXIT'], { w: 256, h: 96, bg: '#16a34a', font: 'bold 70px sans-serif', frame: null }), color: new THREE.Color(2, 2, 2) }), [s * 5.98, 2.6, 2], [0, -s * Math.PI / 2, 0], null, false); }
    for (let i = 0; i < 6; i++) add(sc, new THREE.SphereGeometry(.035, 8, 6), emis('#fbbf24', 3), [-4.4, .05, -2 + i * 1.1], [0, 0, 0], null, false);
    let party = 0;
    function draw(t) { const g = cx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, party > 0 ? '#1e1b4b' : '#38bdf8'); g.addColorStop(1, party > 0 ? '#6d28d9' : '#e0f2fe'); cx.fillStyle = g; cx.fillRect(0, 0, 480, 200);
      if (party > 0) { for (let i = 0; i < 7; i++) { cx.fillStyle = `hsl(${(i * 50 + t * 80) % 360},90%,65%)`; for (let k = 0; k < 14; k++) { const r = (t * 70 + i * 23) % 80, a = k / 14 * 6.283; cx.beginPath(); cx.arc(60 + i * 60 + Math.cos(a) * r, 80 + Math.sin(i) * 25 + Math.sin(a) * r, 3.5, 0, 7); cx.fill(); } } }
      else { cx.fillStyle = '#fde047'; cx.beginPath(); cx.arc(400, 40, 24, 0, 7); cx.fill(); cx.fillStyle = '#22c55e'; cx.beginPath(); cx.moveTo(0, 200); for (let i = 0; i <= 480; i += 10) cx.lineTo(i, 150 - Math.sin(i * .02 + t * .3) * 18); cx.lineTo(480, 200); cx.fill();
        const x = (t * 90) % 540 - 30, y = 140 - Math.abs(Math.sin(t * 4)) * 60; cx.fillStyle = '#a855f7'; cx.beginPath(); cx.arc(x, y, 20, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x + 8, y - 5, 6, 0, 7); cx.fill(); cx.fillStyle = '#111'; cx.beginPath(); cx.arc(x + 9, y - 5, 3, 0, 7); cx.fill(); }
      scrT.needsUpdate = true; }
    let acc = 0;
    mergeStatic(sc);
    return { scene: sc, exposure: 1.15, bloom: { strength: .7, radius: .7, threshold: .9 }, grade: { vig: .5, tint: '#f1efff', sat: 1.12 },
      cams: { task: { pos: V(.4, 1.55, -5.4), tgt: V(.5, 1.0, -1.0), fov: 42, shift: .17 } },
      update(dt, t) { sam.update(dt, t); zoe.update(dt, t); dustU(t); acc += dt; if (acc > 1 / 20) { acc = 0; draw(t); }
        const f = .85 + .15 * Math.sin(t * 6) * Math.sin(t * 2.7); scrL.intensity = 30 * f; scrL.color.setHSL(party > 0 ? (t * .3) % 1 : .55, .6, .7); scrGlow.material.color.copy(scrL.color); beam.material.uniforms.uColor.value.copy(scrL.color);
        if (party > 0) party -= dt; },
      talk(w, s) { if (w === 'B') sam.say(s); },
      react() { party = 6; sam.act('laugh'); zoe.act('laugh'); setTimeout(() => { sam.act('clap'); zoe.act('cheer', { jumps: 0 }); }, 1300);
        const g = G(); if (g) kernels.slice(0, 10).forEach((k, i) => g.to(k.position, { y: '+=.45', duration: .3, yoyo: true, repeat: 1, delay: .4 + i * .05 })); },
      wrong() { sam.act('think'); }
    };
  },

  /* ---------- 5. breakfast in a sunny kitchen ---------- */
  breakfast(world) {
    setSeed(105); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .2; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: tileTex('#ecfccb', '#f7fee7', 10, [8, 3]), floor: woodTex('#c79a6b', [3, 3]), holes: [[-1.2, 1.85, 1.8, 1.4]], sideWall: '#bef264' });
    windowFrame(sc, -1.2, 1.85, 1.8, 1.4, -3.57); backdrop(sc, 'sunrise', [-1.4, 1.8, -8], 14, 6, 1.7);
    curtain(sc, .8, 2.1, '#fda4af', [-2.45, 1.9, -3.36]); curtain(sc, .8, 2.1, '#fda4af', [.05, 1.9, -3.36]);
    sunLight(sc, '#ffd7a0', 6, V(-4.5, 4.2, -10), V(.6, .7, -1), 6);
    sc.add(new THREE.HemisphereLight('#ffffff', '#b98a5a', .5));
    const beamM = shaft('#ffe2b0', 1.0, 1.5, 5, .14, 4); aim(beamM, V(-1.2, 1.85, -3.6), V(.8, .8, -.6)); beamM.rotation.y += Math.PI / 4; sc.add(beamM);
    const dustU = dust(sc, V(-.2, 1.4, -2), V(2.2, 1.4, 2.4));
    // cabinets
    const cab = std('#fcd34d', { roughness: .45 }); for (let i = 0; i < 4; i++) { box(sc, .66, .85, .6, cab, [1.6 + i * .7, .43, -3.2], [0, 0, 0], .03); box(sc, .66, .7, .38, cab, [1.6 + i * .7, 2.4, -3.3], [0, 0, 0], .03); }
    box(sc, 2.85, .06, .64, phy('#f5f5f4', { roughness: .25, clearcoat: .6 }), [2.65, .88, -3.2]);
    const kettle = group(sc, [2.2, .91, -3.2]); add(kettle, new THREE.SphereGeometry(.15, 24, 16), phy('#ef4444', { roughness: .25, clearcoat: 1 }), [0, .12, 0], [0, 0, 0], [1, .9, 1]); add(kettle, new THREE.TorusGeometry(.08, .015, 8, 20, Math.PI), std('#111827'), [0, .27, 0]);
    plant(sc, [3.6, .91, -3.2], .6); wallClock(sc, [1.3, 2.55, -3.45], 7, 30, .22);
    // table
    box(sc, 1.7, .07, 1.0, std('#ffffff', { map: woodTex('#e7c79a', [1, 1]), roughness: .45 }), [.3, .76, -.7], [0, 0, 0], .03);
    for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.035, .03, .76, 10), std('#a16207'), [.3 + s * .75, .38, -.7 + q * .4]);
    add(sc, new THREE.PlaneGeometry(1.4, .7), std('#ffffff', { map: tex(256, 128, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fecaca' : '#ffffff'; x.fillRect(i * 32, j * 32, 32, 32); } }), roughness: .9 }), [.3, .797, -.65], [-Math.PI / 2, 0, 0], null, false);
    const bowl = group(sc, [.15, .8, -.45]); add(bowl, new THREE.LatheGeometry([[0, 0], [.08, 0], [.12, .04], [.14, .09], [.135, .09]].map(p => new THREE.Vector2(p[0], p[1])), 32), phy('#60a5fa', { roughness: .2, clearcoat: 1, side: THREE.DoubleSide }), [0, 0, 0]);
    add(bowl, new THREE.CircleGeometry(.125, 24), std('#fefce8'), [0, .08, 0], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) add(bowl, new THREE.TorusGeometry(.014, .007, 6, 10), std('#f59e0b'), [(srand() - .5) * .16, .085, (srand() - .5) * .16], [Math.PI / 2, 0, 0]);
    const carton = group(sc, [.75, .8, -.85], [0, -.4, 0]); box(carton, .16, .3, .16, std('#ffffff', { map: textTex(['MILK'], { w: 256, h: 512, bg: '#ffffff', ink: '#2563eb', font: 'bold 80px sans-serif', frame: '#93c5fd' }) }), [0, .15, 0], [0, 0, 0], .01);
    add(carton, new THREE.ConeGeometry(.12, .1, 4), std('#93c5fd'), [0, .35, 0], [0, Math.PI / 4, 0]);
    const plate = group(sc, [-.3, .8, -.5]); add(plate, new THREE.CylinderGeometry(.15, .12, .02, 32), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, .01, 0]);
    box(plate, .14, .025, .12, std('#e0b070'), [0, .035, 0], [0, .3, 0], .02); box(plate, .12, .015, .1, std('#fde68a'), [0, .052, 0], [0, .3, 0], .01);
    const milk = glassOfMilk(); milk.position.set(.5, .87, -.35); sc.add(milk);
    const chair = group(sc, [.3, 0, -1.45]); box(chair, .5, .06, .45, std('#22c55e'), [0, .46, 0], [0, 0, 0], .03); box(chair, .5, .5, .06, std('#22c55e'), [0, .74, -.22], [0, 0, 0], .03);
    const anna = kid(sc, 'anna', [.3, .49 - .52 + .12, -1.4], 0, 'sitHands'); anna.lookAt(milk);
    mergeStatic(sc);
    return { scene: sc, exposure: .95, bloom: { strength: .4, radius: .55, threshold: 1.2 }, grade: { vig: .32, tint: '#fff6ea', sat: 1.12 },
      cams: { task: { pos: V(1.15, 1.45, 1.45), tgt: V(.15, 1.0, -1.1), fov: 40, shift: .17 } },
      update(dt, t) { anna.update(dt, t); dustU(t); },
      talk(w, s) { if (w === 'B') anna.say(s); },
      react() {
        const g = G(), B = anna.bones; anna.lookAt(null); anna.state.lockNeck = true; B.neck.rotation.set(0, 0, 0);
        anna.attach(milk, 'R', [0, -.075, .03], [0, 0, 0]);
        /* tiny IK: search shoulder + elbow angles that put the glass rim right at her lips */
        const solve = (tilt) => { const keep = [B.armR.rotation.clone(), B.elbowR.rotation.clone(), B.handR.rotation.clone()];
          anna.root.updateMatrixWorld(true); const lips = anna.head.localToWorld(new THREE.Vector3(.03, -.1, .27)); const rim = new THREE.Vector3(); let best = null;
          B.handR.rotation.set(tilt, 0, 0);
          for (let ax = -1.7; ax <= -.3; ax += .1) for (let az = -.7; az <= .35; az += .07) for (let ay = -.8; ay <= .8; ay += .2) for (let ex = -2.5; ex <= -.6; ex += .1) {
            B.armR.rotation.set(ax, ay, az); B.elbowR.rotation.set(ex, 0, 0); B.armR.updateMatrixWorld(true);
            milk.localToWorld(rim.set(0, .07, .045)); const d = rim.distanceToSquared(lips); if (!best || d < best.d) best = { d, ax, ay, az, ex }; }
          B.armR.rotation.copy(keep[0]); B.elbowR.rotation.copy(keep[1]); B.handR.rotation.copy(keep[2]); anna.root.updateMatrixWorld(true); return best; };
        const near = solve(0), sip = solve(-.55);
        anna.setPose({ armR: [-.55, 0, -.2], elbowR: [-.9, 0, 0], armL: [-.75, 0, .1], elbowL: [-1.05, 0, 0] }, .3);
        if (!g) return;
        const tl = g.timeline({ delay: .45 });
        for (let k = 0; k < 2; k++) {
          tl.to(B.armR.rotation, { x: near.ax, y: near.ay, z: near.az, duration: .55, ease: 'power2.inOut' })
            .to(B.elbowR.rotation, { x: near.ex, duration: .55, ease: 'power2.inOut' }, '<')
            .to(B.armR.rotation, { x: sip.ax, y: sip.ay, z: sip.az, duration: .35 }).to(B.elbowR.rotation, { x: sip.ex, duration: .35 }, '<')
            .to(B.handR.rotation, { x: -.55, duration: .35 }, '<').to(B.head.rotation, { x: -.12, duration: .35 }, '<')
            .call(() => { anna.state.squint = .7; }).to({}, { duration: .7 })
            .call(() => { anna.state.squint = 0; }).to(B.handR.rotation, { x: 0, duration: .3 }).to(B.head.rotation, { x: 0, duration: .3 }, '<')
            .to(B.armR.rotation, { x: -.55, y: 0, z: -.2, duration: .5, ease: 'power2.inOut' }).to(B.elbowR.rotation, { x: -.9, duration: .5 }, '<');
        }
        tl.call(() => { anna.expr('big'); anna.say(.8); anna.state.lockNeck = false; }).to({}, { duration: 1.4 }).call(() => anna.expr('happy'));
      },
      wrong() { anna.act('think'); }
    };
  }
};
