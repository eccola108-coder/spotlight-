/* "May I…?" part 2 (workbook ex. 9) — funny lit sets:
   classroom (late for school), home (snowy window / TV / chocolate cake), birthday party (Ben arrives), icy lake (penguin!). */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, posterTex, std, phy, emis, add, box, group, kid, roomShell, windowFrame, curtain, backdrop, bookshelf, plant, lamp, wallClock } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const rnd = (a, b) => a + Math.random() * (b - a);

function door(parent, p, color = '#b45309') {
  const g = group(parent, p); const frame = std('#f8fafc', { roughness: .4 });
  box(g, .08, 2.15, .14, frame, [-.5, 1.075, 0]); box(g, .08, 2.15, .14, frame, [.5, 1.075, 0]); box(g, 1.08, .08, .14, frame, [0, 2.17, 0]);
  const hinge = group(g, [-.46, 0, .02]); box(hinge, .92, 2.08, .05, std(color, { roughness: .55 }), [.46, 1.04, 0], [0, 0, 0], .02);
  for (const y of [.55, 1.45]) box(hinge, .7, .62, .02, std(new THREE.Color(color).multiplyScalar(.85).getHex(), { roughness: .6 }), [.46, y, .03], [0, 0, 0], .01);
  add(hinge, new THREE.SphereGeometry(.035, 12, 8), phy('#fbbf24', { metalness: 1, roughness: .2 }), [.82, 1.02, .06]);
  return { g, hinge };
}
function snow(parent, box3, n = 260, size = .05) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), sp = [];
  for (let i = 0; i < n; i++) { p[i * 3] = rnd(box3[0], box3[1]); p[i * 3 + 1] = rnd(box3[2], box3[3]); p[i * 3 + 2] = rnd(box3[4], box3[5]); sp.push(rnd(.3, .8)); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, size, color: '#ffffff', transparent: true, depthWrite: false })); parent.add(pts);
  return (dt, t, k = 1) => { for (let i = 0; i < n; i++) { p[i * 3 + 1] -= sp[i] * dt * k; p[i * 3] += Math.sin(t + i) * dt * .2 * k + (k > 1 ? dt * k * .6 : 0);
      if (p[i * 3 + 1] < box3[2]) p[i * 3 + 1] = box3[3]; if (p[i * 3] > box3[1]) p[i * 3] = box3[0]; } g.attributes.position.needsUpdate = true; };
}
function snowman() { const g = new THREE.Group(), w = std('#ffffff', { roughness: .9 }), coal = std('#111827', { roughness: .4 });
  add(g, new THREE.SphereGeometry(.42, 24, 18), w, [0, .38, 0]); add(g, new THREE.SphereGeometry(.3, 24, 18), w, [0, .98, 0]); add(g, new THREE.SphereGeometry(.21, 24, 18), w, [0, 1.42, 0]);
  for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(.025, 10, 8), coal, [s * .07, 1.47, .19]);
  add(g, new THREE.ConeGeometry(.035, .2, 12), std('#f97316'), [0, 1.42, .28], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) add(g, new THREE.SphereGeometry(.018, 8, 6), coal, [(i - 2) * .045, 1.33 - Math.abs(i - 2) * -.012, .19]);
  add(g, new THREE.TorusGeometry(.2, .05, 10, 24), std('#dc2626', { roughness: .8 }), [0, 1.24, 0], [Math.PI / 2, 0, 0]);
  add(g, new THREE.CylinderGeometry(.16, .16, .03, 24), coal, [0, 1.6, 0]); add(g, new THREE.CylinderGeometry(.11, .11, .22, 24), coal, [0, 1.72, 0]);
  const stick = std('#6b3f1f', { roughness: .9 }); add(g, new THREE.CylinderGeometry(.015, .02, .6, 6), stick, [-.45, 1.05, 0], [0, 0, 1.1]);
  const arm = group(g, [.26, 1.02, 0]); add(arm, new THREE.CylinderGeometry(.015, .02, .6, 6), stick, [.22, .14, 0], [0, 0, -.9]); arm.userData.keep = true;
  g.userData.arm = arm; return g; }
function penguin() { const g = new THREE.Group(), blk = phy('#111827', { roughness: .35, clearcoat: .4 }), wht = std('#ffffff', { roughness: .6 }), org = std('#f97316', { roughness: .5 });
  add(g, new THREE.CapsuleGeometry(.1, .14, 8, 16), blk, [0, .19, 0], [0, 0, 0], [1, 1, .85]); add(g, new THREE.SphereGeometry(.085, 16, 12), wht, [0, .17, .04], [0, 0, 0], [1, 1.35, .7]);
  add(g, new THREE.SphereGeometry(.075, 18, 14), blk, [0, .36, 0]); for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(.018, 10, 8), wht, [s * .03, .38, .062]); add(g, new THREE.SphereGeometry(.009, 8, 6), blk, [s * .03, .38, .077]); }
  add(g, new THREE.ConeGeometry(.02, .06, 10), org, [0, .35, .09], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(.035, 10, 6), org, [s * .045, .015, .03], [0, 0, 0], [1, .3, 1.5]);
  const fl = []; for (const s of [-1, 1]) { const f = group(g, [s * .1, .27, 0]); add(f, new THREE.CapsuleGeometry(.025, .12, 4, 8), blk, [s * .01, -.07, 0], [0, 0, s * .2], [1, 1, .4]); f.userData.keep = true; fl.push(f); }
  g.userData.fl = fl; return g; }

export const MAY2_SCENES = {
  stage: SCENES.stage,

  /* ---------- A. classroom: late for the lesson ---------- */
  classroom(world) {
    setSeed(601); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#e0f2fe', 'stripes', [8, 3]), floor: woodTex('#c08552', [3, 3]), holes: [[1.6, 1.06, 1.0, 2.12]], sideWall: '#bae6fd' });
    H.sunLight(sc, '#fff3dc', 3, V(4, 6, 5), V(0, .5, -1), 6); sc.add(new THREE.HemisphereLight('#ffffff', '#a37b55', .6));
    for (const x of [-2, 1.5]) { const p = new THREE.PointLight('#fff4e0', 1.8, 6, 1.5); p.position.set(x, 2.9, -1); sc.add(p); add(sc, new THREE.BoxGeometry(1.2, .05, .35), emis('#fffbeb', 1.8), [x, 3.17, -1], [0, 0, 0], null, false); }
    // corridor behind the door
    add(sc, new THREE.PlaneGeometry(4, 3.2), std('#fde68a', { roughness: .9 }), [1.6, 1.6, -5.6]);
    ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'].forEach((c, i) => { box(sc, .45, 1.8, .4, std(c, { roughness: .5 }), [.6 + i * .48, .9, -5.35], [0, 0, 0], .02); box(sc, .12, .03, .02, std('#e5e7eb'), [.6 + i * .48, 1.5, -5.14]); });
    const cl = new THREE.PointLight('#fff1d6', 3, 5, 1.5); cl.position.set(1.6, 2.6, -4.5); sc.add(cl);
    const d = door(sc, [1.6, 0, -3.43], '#2563eb');
    add(sc, new THREE.PlaneGeometry(.9, .26), std('#ffffff', { map: textTex(['CLASS 6B'], { w: 512, h: 150, bg: '#1d4ed8', font: 'bold 90px sans-serif', frame: '#ffffff' }) }), [1.6, 2.45, -3.42], [0, 0, 0], null, false);
    wallClock(sc, [2.75, 2.45, -3.45], 9, 10, .25);
    box(sc, 2.8, 1.3, .06, std('#ffffff', { map: textTex(['May I come in?', 'Lesson 6b'], { w: 1024, h: 476, bg: '#14532d', font: 'bold 90px sans-serif', frame: '#a16207' }), roughness: .9 }), [-1.6, 1.75, -3.46], [0, 0, 0], .01);
    box(sc, 2.6, .05, .1, std('#a16207'), [-1.6, 1.06, -3.42]);
    add(sc, new THREE.PlaneGeometry(.66, .9), std('#ffffff', { map: posterTex('planets'), roughness: .7 }), [-4.42, 1.8, -1.4], [0, Math.PI / 2, 0]);
    // teacher's desk
    const wood = std('#ffffff', { map: woodTex('#a16207', [1, 1]), roughness: .5 });
    box(sc, 1.4, .07, .7, wood, [2.9, .76, -1.9], [0, 0, 0], .02); box(sc, 1.3, .7, .05, std('#92400e'), [2.9, .38, -1.6]);
    for (let i = 0; i < 3; i++) box(sc, .3, .05, .22, std(['#ef4444', '#2563eb', '#16a34a'][i]), [3.3, .82 + i * .05, -2.0], [0, i * .2, 0], .01);
    add(sc, new THREE.SphereGeometry(.05, 14, 10), phy('#dc2626', { clearcoat: 1 }), [2.6, .85, -1.9]);
    // pupils at desks
    for (const [x, who] of [[-2.6, 'zoe'], [-1.1, 'anna']]) { box(sc, .9, .06, .55, wood, [x, .72, -1.0], [0, 0, 0], .02); for (const s of [-1, 1]) box(sc, .05, .72, .5, std('#64748b'), [x + s * .42, .36, -1.0]);
      box(sc, .45, .05, .42, std('#3b82f6'), [x, .45, -1.6], [0, 0, 0], .02); box(sc, .45, .45, .05, std('#3b82f6'), [x, .7, -1.82], [0, 0, 0], .02);
      box(sc, .3, .015, .22, std('#ffffff'), [x, .76, -.95], [0, .1, 0], .005); }
    const zoe = kid(sc, 'zoe', [-2.6, .09, -1.55], 0, 'sitHands'), anna = kid(sc, 'anna', [-1.1, .09, -1.55], 0, 'sitHands');
    const teacher = kid(sc, 'teacher', [2.5, 0, -1.2], -.75), max = kid(sc, 'max', [1.6, 0, -4.4], 0);
    const pack = group(max.bones.chest, [0, .05, -.17]); box(pack, .26, .3, .14, std('#f59e0b', { roughness: .6 }), [0, 0, 0], [0, 0, 0], .05);
    teacher.lookAt(zoe.head); zoe.lookAt(teacher.head); anna.lookAt(teacher.head);
    let walk = 0;
    mergeStatic(sc);
    return { scene: sc, kids: [zoe, anna], teacher, max, exposure: .92, bloom: { strength: .35, radius: .5, threshold: 1.3 }, grade: { vig: .3, tint: '#fffaf2', sat: 1.12 },
      cams: { task: { pos: V(2.2, 1.65, 3.4), tgt: V(1.05, 1.2, -2.0), fov: 42, shift: .17 }, cover: { pos: V(1.4, 1.7, 3.8), tgt: V(-.6, 1.3, -2.0), fov: 44, shift: .1 } },
      mode() { d.hinge.rotation.y = 0; max.root.position.set(1.6, 0, -4.4); max.root.rotation.y = 0; max.expr('happy'); walk = 0; teacher.lookAt(zoe.head); },
      update(dt, t) { [zoe, anna, teacher, max].forEach(k => k.update(dt, t)); max.rig.position.y = walk ? Math.abs(Math.sin(t * 9)) * .04 : 0; },
      talk(w, s) { (w === 'A' ? max : teacher).say(s); },
      react() { const g = G(); teacher.lookAt(max.head); if (!g) return; teacher.act('nod');
        g.to(d.hinge.rotation, { y: -1.45, duration: .7, ease: 'back.out(1.4)', delay: .3 });
        walk = 1; g.timeline({ delay: .9 }).to(max.root.position, { z: -2.7, duration: 1.1, ease: 'none' }).to(max.root.position, { x: 1.2, z: -1.9, duration: .7, ease: 'none' })
          .call(() => { walk = 0; max.lookAt(teacher.head); teacher.act('refuse'); max.expr('sad'); })
          .to({}, { duration: 1.2 }).call(() => { teacher.act('point'); teacher.lookAt(V(2.75, 2.45, -3.45)); })
          .to({}, { duration: 1.4 }).call(() => { max.act('nod'); max.expr('happy'); zoe.act('laugh'); anna.act('wave'); }); },
      wrong() { teacher.act('think'); }
    };
  },

  /* ---------- B / D / E. home: snowy window, TV, chocolate cake ---------- */
  home(world) {
    setSeed(602); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .2; sc.background = new THREE.Color('#dbe4ee');
    roomShell(sc, { w: 11, d: 7, h: 3.2, wallMap: wallTex('#fde2e4', 'dots', [9, 3]), floor: woodTex('#a86f45', [3, 3]), holes: [[-3, 1.8, 1.8, 1.4]], sideWall: '#fbcfe8' });
    windowFrame(sc, -3, 1.8, 1.8, 1.4, -3.57); curtain(sc, .7, 2.2, '#60a5fa', [-4.25, 1.9, -3.36]); curtain(sc, .7, 2.2, '#60a5fa', [-1.75, 1.9, -3.36]);
    // winter outside
    const wint = tex(1024, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#94a3b8'); g.addColorStop(1, '#e2e8f0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 16) x.lineTo(i, h * .62 - Math.sin(i * .012) * 40); x.lineTo(w, h); x.fill();
      for (let i = 0; i < 14; i++) { const tx = srand() * w, ty = h * .58 + srand() * 40; x.fillStyle = '#4b6b55'; x.beginPath(); x.moveTo(tx, ty - 90); x.lineTo(tx - 32, ty); x.lineTo(tx + 32, ty); x.fill(); x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(tx, ty - 90); x.lineTo(tx - 12, ty - 55); x.lineTo(tx + 12, ty - 55); x.fill(); } });
    add(sc, new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ map: wint }), [-3, 2.2, -9], [0, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(14, 6), std('#f8fafc', { roughness: 1 }), [-3, .02, -6.6], [-Math.PI / 2, 0, 0]);
    const sm = snowman(); sm.position.set(-2.8, 0, -4.7); sm.rotation.y = .2; sc.add(sm);
    const coldL = new THREE.DirectionalLight('#dbeafe', 2.2); coldL.position.set(-5, 5, -10); coldL.target.position.set(-1, 0, -1); coldL.castShadow = true; coldL.shadow.mapSize.set(1024, 1024); Object.assign(coldL.shadow.camera, { left: -6, right: 6, top: 6, bottom: -2 }); sc.add(coldL, coldL.target);
    const snowU = snow(sc, [-4.6, -1.4, 0, 3.6, -7, -3.75], LOW ? 160 : 300);
    box(sc, 1.4, .55, .12, std('#e5e7eb', { metalness: .4, roughness: .4 }), [-3, .45, -3.42], [0, 0, 0], .02); // radiator
    sc.add(new THREE.HemisphereLight('#ffffff', '#8a6a4a', .55));
    const warm = new THREE.PointLight('#ffd9a8', 3, 7, 1.4); warm.position.set(1.2, 2.6, -.8); sc.add(warm); const warm2 = new THREE.PointLight('#ffd9a8', 3, 6, 1.4); warm2.position.set(4, 2.6, -1); sc.add(warm2);
    // TV + coffee table with homework
    box(sc, 1.7, .5, .45, std('#4b3b2f', { roughness: .5 }), [1.0, .25, -3.2], [0, 0, 0], .04); box(sc, 1.55, .9, .07, phy('#0b0f19', { roughness: .2 }), [1.0, 1.0, -3.2], [0, 0, 0], .02);
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const cx = cv.getContext('2d'); const tvT = new THREE.CanvasTexture(cv); tvT.colorSpace = THREE.SRGBColorSpace;
    const scr = add(sc, new THREE.PlaneGeometry(1.45, .8), new THREE.MeshBasicMaterial({ map: tvT }), [1.0, 1.0, -3.16], [0, 0, 0], null, false); scr.material.color.setScalar(1.8);
    const tvL = new THREE.PointLight('#8bd3ff', 3, 4, 1.5); tvL.position.set(1.0, 1.0, -2.6); sc.add(tvL);
    box(sc, 1.0, .05, .55, phy('#f5f5f4', { roughness: .3, clearcoat: .6 }), [2.2, .45, -1.5], [0, 0, 0], .02); for (const s of [-1, 1]) box(sc, .05, .45, .5, std('#334155'), [2.2 + s * .45, .22, -1.5]);
    for (let i = 0; i < 4; i++) box(sc, .32, .05, .24, std(['#ef4444', '#2563eb', '#16a34a', '#eab308'][i]), [2.05, .5 + i * .05, -1.5], [0, i * .15, 0], .01);
    add(sc, new THREE.PlaneGeometry(.34, .24), std('#ffffff', { map: textTex(['HOMEWORK'], { w: 512, h: 360, bg: '#fdfdfb', ink: '#dc2626', font: 'bold 70px sans-serif', frame: '#93c5fd' }) }), [2.45, .478, -1.45], [-Math.PI / 2, 0, .3], null, false);
    const armM = phy('#f97316', { roughness: .85 }); const arm = group(sc, [-.3, 0, -2.4], [0, .5, 0]); box(arm, .9, .4, .8, armM, [0, .3, 0], [0, 0, 0], .1); box(arm, .9, .6, .2, armM, [0, .7, -.32], [0, 0, 0], .1); for (const s of [-1, 1]) box(arm, .2, .5, .8, armM, [s * .4, .45, 0], [0, 0, 0], .1);
    // dining table with the chocolate cake
    box(sc, 1.4, .07, .85, std('#ffffff', { map: woodTex('#8b5a2b', [1, 1]) }), [3.8, .76, -1.75], [0, 0, 0], .03); for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.03, .03, .76, 8), std('#6b3f1f'), [3.8 + s * .62, .38, -1.75 + q * .35]);
    const cakeG = group(sc, [3.85, .8, -1.85]); const choc = phy('#4a2511', { roughness: .45, clearcoat: .3, side: THREE.DoubleSide }), cream = std('#fef3c7', { roughness: .7, side: THREE.DoubleSide }), GAP = .8;
    add(cakeG, new THREE.LatheGeometry(L2([[0, 0], [.13, 0], [.05, .02], [.04, .1], [.24, .11], [.25, .12]]), 32), phy('#ffffff', { clearcoat: 1, roughness: .15, side: THREE.DoubleSide }), [0, 0, 0]);
    [[.12, .1, choc], [.225, .015, cream], [.24, .1, choc], [.345, .02, phy('#2b1208', { roughness: .2, clearcoat: 1, side: THREE.DoubleSide })]].forEach(([y, h, m]) => add(cakeG, new THREE.CylinderGeometry(.2, .2, h, 40, 1, false, GAP / 2, Math.PI * 2 - GAP), m, [0, y + h / 2 - .05, 0]));
    for (let i = 0; i < 16; i++) { const a = GAP / 2 + (Math.PI * 2 - GAP) * i / 15; add(cakeG, new THREE.SphereGeometry(.022, 10, 8), phy('#2b1208', { clearcoat: 1, roughness: .2 }), [Math.sin(a) * .2, .3 - (i % 3) * .02, Math.cos(a) * .2], [0, 0, 0], [1, 1.6, 1]); }
    for (let i = 0; i < 6; i++) { const a = GAP / 2 + .4 + i * .95; add(cakeG, new THREE.SphereGeometry(.025, 12, 10), phy('#dc2626', { clearcoat: 1, roughness: .1 }), [Math.sin(a) * .13, .345, Math.cos(a) * .13]); }
    const slice = group(sc, [3.85, .8, -1.85]); [[.12, .1, choc], [.225, .015, cream], [.24, .1, choc], [.345, .02, phy('#2b1208', { roughness: .2, clearcoat: 1, side: THREE.DoubleSide })]].forEach(([y, h, m]) => add(slice, new THREE.CylinderGeometry(.2, .2, h, 10, 1, false, -GAP / 2, GAP), m, [0, y + h / 2 - .05, 0]));
    add(slice, new THREE.SphereGeometry(.025, 12, 10), phy('#dc2626', { clearcoat: 1, roughness: .1 }), [0, .345, .13]);
    const plate = group(sc, [3.45, .8, -1.45]); add(plate, new THREE.CylinderGeometry(.15, .12, .02, 32), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, .01, 0]);
    add(sc, new THREE.PlaneGeometry(.7, .5), std('#ffffff', { map: posterTex('food'), roughness: .7 }), [5.42, 1.8, -1.6], [0, -Math.PI / 2, 0]);
    plant(sc, [5.0, 0, -3.0], 1.1); bookshelf(sc, [1.0, 2.25, -3.42], 1.4); box(sc, 1.5, .04, .28, std('#5b4636'), [1.0, 2.23, -3.42]);
    // people
    const max = kid(sc, 'max', [-2.4, 0, -2.0], .3), mum = kid(sc, 'mum', [-1.0, 0, -1.5], -.6);
    const remote = new THREE.Group(); box(remote, .04, .02, .14, std('#111827'), [0, 0, 0], [0, 0, 0], .008); add(remote, new THREE.SphereGeometry(.008, 8, 6), emis('#ef4444', 3), [0, .012, .05]); max.attach(remote, 'R', [0, -.07, .03], [1.2, 0, 0]); remote.visible = false;
    const smear = add(max.head, new THREE.SphereGeometry(.035, 12, 8), phy('#3b1a0c', { roughness: .3 }), [.08, -.11, .22], [0, 0, 0], [1.4, .6, .5], false); smear.visible = false;
    let mode = 'window', shiver = 0, gust = 0, tvOn = true, tvOff = 0;
    const POS = { window: [[-2.6, 0, -2.3, .55], [-1.3, 0, -1.6, -.9]], tv: [[.6, 0, -1.7, .45], [2.5, 0, -1.9, -.7]], cake: [[3.35, 0, -2.4, .25], [4.75, 0, -1.4, -.95]] };
    function drawTV(t) { if (!tvOn) { cx.fillStyle = '#05060a'; cx.fillRect(0, 0, 320, 180); if (tvOff > 0) { cx.fillStyle = '#ffffff'; const k = tvOff; cx.fillRect(160 - 150 * k, 88, 300 * k, 4); } tvT.needsUpdate = true; return; }
      const g = cx.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, '#38bdf8'); g.addColorStop(1, '#bae6fd'); cx.fillStyle = g; cx.fillRect(0, 0, 320, 180);
      cx.fillStyle = '#22c55e'; cx.fillRect(0, 140, 320, 40); const x = (t * 80) % 380 - 30, y = 120 - Math.abs(Math.sin(t * 5)) * 50;
      cx.fillStyle = '#f472b6'; cx.beginPath(); cx.arc(x, y, 18, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x + 7, y - 5, 6, 0, 7); cx.fill(); cx.fillStyle = '#111'; cx.beginPath(); cx.arc(x + 8, y - 5, 3, 0, 7); cx.fill();
      cx.fillStyle = '#fde047'; cx.beginPath(); cx.arc(270, 36, 20, 0, 7); cx.fill(); tvT.needsUpdate = true; }
    let acc = 0;
    mergeStatic(sc);
    return { scene: sc, exposure: .95, bloom: { strength: .4, radius: .55, threshold: 1.2 }, grade: { vig: .32, tint: '#fff8f2', sat: 1.12 },
      cams: { window: { pos: V(-4.3, 1.65, 1.9), tgt: V(-2.3, 1.35, -2.4), fov: 42, shift: .17 }, tv: { pos: V(2.6, 1.6, 2.6), tgt: V(1.3, 1.05, -1.9), fov: 42, shift: .17 }, cake: { pos: V(4.7, 1.7, 1.6), tgt: V(3.9, 1.05, -1.8), fov: 40, shift: .17 } },
      mode(m) { if (POS[m]) mode = m; const [a, b] = POS[mode]; max.root.position.set(a[0], a[1], a[2]); max.root.rotation.y = a[3]; mum.root.position.set(b[0], b[1], b[2]); mum.root.rotation.y = b[3];
        max.setPose('rest'); max.expr('happy'); mum.lookAt(max.head); shiver = 0; gust = 0; sm.userData.arm.rotation.z = 0; tvOn = true; tvOff = 0; remote.visible = mode === 'tv'; smear.visible = false;
        slice.position.set(3.85, .8, -1.85); slice.rotation.set(0, 0, 0); if (mode === 'tv') { max.setPose('holdR'); max.lookAt(scr); } else if (mode === 'cake') max.lookAt(cakeG); else max.lookAt(V(-3, 1.6, -4)); },
      update(dt, t) { max.update(dt, t); mum.update(dt, t); snowU(dt, t, 1 + gust * 3); if (gust > 0) gust = Math.max(0, gust - dt * .3);
        if (shiver > 0) { shiver -= dt; max.rig.position.x = Math.sin(t * 70) * .015; } else max.rig.position.x = 0;
        acc += dt; if (acc > 1 / 20) { acc = 0; if (tvOff > 0) tvOff = Math.max(0, tvOff - .12); drawTV(t); } tvL.intensity = tvOn ? 3 : 0; },
      talk(w, s) { (w === 'A' ? max : mum).say(s); },
      react() { const g = G(); if (!g) return;
        if (mode === 'window') { max.act('point'); setTimeout(() => { mum.act('refuse'); gust = 1; }, 600);
          setTimeout(() => { max.expr('surprised'); shiver = 2.2; max.setPose({ armL: [-1.1, 0, .9], elbowL: [-1.9, 0, 0], armR: [-1.1, 0, -.9], elbowR: [-1.9, 0, 0] }, .3); }, 1300);
          g.to(sm.userData.arm.rotation, { z: .6, duration: .25, yoyo: true, repeat: 7, delay: 1.6 }); setTimeout(() => { max.setPose('rest', .4); max.expr('happy'); mum.act('laugh'); }, 3800); }
        if (mode === 'tv') { mum.act('point'); mum.lookAt(V(2.2, .5, -1.5)); setTimeout(() => { tvOn = false; tvOff = 1; max.expr('sad'); max.act('shake'); }, 900);
          setTimeout(() => { remote.visible = false; max.setPose('rest', .3); max.lookAt(V(2.2, .5, -1.5)); max.act('nod'); }, 2400); setTimeout(() => max.expr('happy'), 3600); }
        if (mode === 'cake') { mum.act('nod'); const to = V(3.45, .82, -1.45), from = slice.position.clone();
          g.timeline({ delay: .5 }).to(slice.position, { x: (from.x + to.x) / 2, y: 1.5, z: (from.z + to.z) / 2, duration: .4, ease: 'power2.out' }).to(slice.position, { x: to.x + .12, y: to.y - .05, z: to.z + .2, duration: .4, ease: 'bounce.out' })
            .to(slice.rotation, { y: Math.PI * 2, duration: .8 }, 0).call(() => { max.expr('big'); max.act('cheer', { jumps: 1 }); })
            .to({}, { duration: 1 }).call(() => { max.act('eat', { times: 2 }); }).to({}, { duration: 1.6 }).call(() => { smear.visible = true; mum.act('laugh'); }); } },
      wrong() { max.act('think'); }
    };
  },

  /* ---------- C. birthday party: Ben arrives ---------- */
  party(world) {
    setSeed(603); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#ede9fe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#ede9fe', 'stars', [8, 3]), floor: woodTex('#b98457', [3, 3]), holes: [[1.8, 1.06, 1.0, 2.12]], sideWall: '#ddd6fe' });
    sc.add(new THREE.HemisphereLight('#ffffff', '#9a7a5a', .6)); H.sunLight(sc, '#fff1e0', 2.6, V(4, 6, 5), V(0, .5, -1), 6);
    const pl = new THREE.PointLight('#ffd6f0', 3, 7, 1.4); pl.position.set(-.5, 2.7, -1); sc.add(pl);
    add(sc, new THREE.PlaneGeometry(4, 3.2), std('#bae6fd'), [1.8, 1.6, -5.6]); const cl = new THREE.PointLight('#fff1d6', 3, 5, 1.5); cl.position.set(1.8, 2.6, -4.5); sc.add(cl);
    const d = door(sc, [1.8, 0, -3.43], '#db2777');
    add(sc, new THREE.PlaneGeometry(3.2, .55), std('#ffffff', { map: textTex(['HAPPY BIRTHDAY!'], { w: 1024, h: 176, bg: '#7c3aed', ink: '#fde047', font: 'bold 110px sans-serif', frame: '#f472b6' }) }), [-1.6, 2.6, -3.44], [0, 0, 0], null, false);
    for (let i = 0; i < 9; i++) add(sc, new THREE.ConeGeometry(.12, .22, 3), std(['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#ec4899'][i % 5], { side: THREE.DoubleSide }), [-3.4 + i * .45, 2.2, -3.42], [Math.PI, 0, 0], null, false);
    // table + cake with candles
    box(sc, 1.8, .07, .9, std('#ffffff', { map: tex(64, 64, (x) => { x.fillStyle = '#fce7f3'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#f472b6'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16); }, [3, 2]) }), [-1.3, .76, -1.8], [0, 0, 0], .03);
    for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.03, .03, .76, 8), std('#6b3f1f'), [-1.3 + s * .8, .38, -1.8 + q * .38]);
    const ck = group(sc, [-1.3, .8, -1.9]); add(ck, new THREE.CylinderGeometry(.24, .24, .16, 40), std('#fbcfe8', { roughness: .6 }), [0, .08, 0]); add(ck, new THREE.CylinderGeometry(.17, .17, .12, 40), std('#ffffff', { roughness: .6 }), [0, .22, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; add(ck, new THREE.SphereGeometry(.02, 8, 6), std(['#ef4444', '#3b82f6', '#22c55e', '#eab308'][i % 4]), [Math.cos(a) * .24, .12, Math.sin(a) * .24]); }
    const flames = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(ck, new THREE.CylinderGeometry(.008, .008, .08, 8), std(['#60a5fa', '#f472b6', '#facc15'][i % 3]), [Math.cos(a) * .11, .32, Math.sin(a) * .11]);
      const f = add(ck, new THREE.ConeGeometry(.012, .035, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcc55').multiplyScalar(2.2) }), [Math.cos(a) * .11, .38, Math.sin(a) * .11], [0, 0, 0], null, false); f.userData.keep = true; flames.push(f); }
    const candleL = new THREE.PointLight('#ffb347', 2, 2.5, 1.5); candleL.position.set(-1.3, 1.35, -1.9); sc.add(candleL);
    // presents
    [['#ef4444', '#fde047', -3.2, -2.6, .4], ['#22c55e', '#f472b6', -2.6, -2.9, .3], ['#3b82f6', '#ffffff', -3.0, -2.1, .28]].forEach(([c, r, x, z, s]) => { box(sc, s, s, s, std(c, { roughness: .5 }), [x, s / 2, z], [0, srand(), 0], .02); box(sc, s + .01, s + .01, .05, std(r), [x, s / 2, z], [0, 0, 0], .005); box(sc, .05, s + .01, s + .01, std(r), [x, s / 2, z], [0, 0, 0], .005); });
    // balloons
    const balloons = []; const bc = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#facc15'];
    for (let i = 0; i < 10; i++) { const b = group(sc, [-3.8 + (i % 5) * .5 + (i > 4 ? 4.6 : 0), 1.7 + srand() * .5, -3.0 + srand() * .6]);
      add(b, new THREE.SphereGeometry(.17, 20, 16), phy(bc[i % 8], { roughness: .15, clearcoat: 1 }), [0, 0, 0], [0, 0, 0], [1, 1.2, 1]); add(b, new THREE.ConeGeometry(.03, .05, 8), phy(bc[i % 8]), [0, -.22, 0], [Math.PI, 0, 0]);
      add(b, new THREE.CylinderGeometry(.003, .003, 1.2, 4), std('#e5e7eb'), [0, -.85, 0], [0, 0, 0], null, false); b.userData.home = b.position.clone(); b.userData.o = srand() * 6; balloons.push(b); }
    // people
    const max = kid(sc, 'max', [-.2, 0, -1.1], .3), mum = kid(sc, 'mum', [2.8, 0, -1.3], -.8), ben = kid(sc, 'sam', [1.8, 0, -4.4], 0);
    const hat = (k, c) => { const h = add(k.head, new THREE.ConeGeometry(.12, .3, 24), std('#ffffff', { map: tex(64, 128, (x) => { x.fillStyle = c; x.fillRect(0, 0, 64, 128); x.fillStyle = '#fde047'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(16 + (i % 2) * 32, 20 + i * 20, 6, 0, 7); x.fill(); } }) }), [.03, .4, -.02], [-.15, 0, -.15], null, false);
      add(h, new THREE.SphereGeometry(.035, 10, 8), std('#fde047'), [0, .16, 0]); return h; };
    hat(max, '#7c3aed'); hat(ben, '#16a34a');
    const gift = new THREE.Group(); box(gift, .26, .22, .22, std('#f59e0b', { roughness: .5 }), [0, 0, 0], [0, 0, 0], .02); box(gift, .27, .23, .04, std('#dc2626'), [0, 0, 0], [0, 0, 0], .005); box(gift, .04, .23, .23, std('#dc2626'), [0, 0, 0], [0, 0, 0], .005);
    ben.attach(gift, 'R', [-.05, -.12, .1], [0, 0, 0]); ben.setPose('holdR');
    max.lookAt(mum.head); mum.lookAt(max.head);
    let walk = 0, rise = 0, party = false;
    mergeStatic(sc);
    return { scene: sc, exposure: .95, bloom: { strength: .45, radius: .55, threshold: 1.1 }, grade: { vig: .3, tint: '#fff6fb', sat: 1.15 },
      cams: { task: { pos: V(1.7, 1.6, 3.3), tgt: V(.5, 1.2, -2.0), fov: 42, shift: .17 } },
      mode() { d.hinge.rotation.y = 0; ben.root.position.set(1.8, 0, -4.4); ben.root.rotation.y = 0; walk = 0; rise = 0; party = false; balloons.forEach(b => b.position.copy(b.userData.home)); max.lookAt(mum.head); },
      update(dt, t) { [max, mum, ben].forEach(k => k.update(dt, t)); ben.rig.position.y = walk ? Math.abs(Math.sin(t * 9)) * .04 : 0;
        flames.forEach((f, i) => f.scale.set(1, 1 + .25 * Math.sin(t * 15 + i * 2), 1)); candleL.intensity = 2 + .3 * Math.sin(t * 17);
        balloons.forEach(b => { b.position.y = b.userData.home.y + Math.sin(t + b.userData.o) * .05 + rise * (.4 + (b.userData.o % 1)); b.rotation.z = Math.sin(t * .8 + b.userData.o) * .1; });
        if (party) rise = Math.min(1, rise + dt * .4); },
      talk(w, s) { (w === 'A' ? max : mum).say(s); },
      react() { const g = G(); if (!g) return; mum.act('nod');
        g.to(d.hinge.rotation, { y: -1.45, duration: .7, ease: 'back.out(1.4)', delay: 1.0 }); walk = 1;
        g.timeline({ delay: 1.5 }).to(ben.root.position, { z: -2.5, duration: 1.1, ease: 'none' }).to(ben.root.position, { x: .9, z: -1.5, duration: .6, ease: 'none' })
          .call(() => { walk = 0; ben.root.rotation.y = -.4; max.lookAt(ben.head); ben.lookAt(max.head); max.act('cheer', { jumps: 1 }); ben.act('wave', { side: 'L' }); party = true; })
          .to({}, { duration: 1.6 }).call(() => { [max, ben, mum].forEach((k, i) => setTimeout(() => k.act('dance', { beats: 6 }), i * 150)); }); },
      wrong() { max.act('think'); }
    };
  },

  /* ---------- F. the icy lake (with a penguin) ---------- */
  lake(world) {
    setSeed(604); const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#c9d6e3', 28, 95);
    H.addSky(world, sc, 18, 200, { turbidity: 4, rayleigh: 1.3, mie: .005, env: .3 });
    H.sunLight(sc, '#eef4ff', 2.6, V(8, 10, 6), V(0, 0, -2), 8); sc.add(new THREE.HemisphereLight('#dbeafe', '#6b7f95', .55));
    const snowM = std('#e9eef5', { roughness: .95 }); add(sc, new THREE.PlaneGeometry(60, 30), snowM, [0, 0, 13.8], [-Math.PI / 2, 0, 0]);
    const bank = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 60, 12, 1, false, 0, Math.PI), snowM); bank.rotation.z = Math.PI / 2; bank.position.set(0, -.15, -1.2); bank.receiveShadow = true; sc.add(bank);
    add(sc, new THREE.PlaneGeometry(90, 60), phy('#2c4a66', { roughness: .22, metalness: 0 }), [0, -.08, -31], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 30; i++) { const x = -30 + i * 2.1 + srand(), z = -24 - srand() * 5; const g = group(sc, [x, 0, z]); const s = 1 + srand() * 1.5; g.scale.setScalar(s);
      add(g, new THREE.CylinderGeometry(.12, .16, .8, 6), std('#4a3020'), [0, .4, 0]); for (let k = 0; k < 3; k++) { add(g, new THREE.ConeGeometry(1 - k * .25, 1.2, 8), std('#2f5d3a', { roughness: .9 }), [0, 1.1 + k * .6, 0]); add(g, new THREE.ConeGeometry(.5 - k * .12, .4, 8), snowM, [0, 1.5 + k * .6, 0]); } }
    const floes = []; for (let i = 0; i < 7; i++) { const f = add(sc, new THREE.CylinderGeometry(.6 + srand() * .6, .65 + srand() * .6, .12, 7), phy('#f1f5f9', { roughness: .3, clearcoat: .8 }), [-3.4 + i * 1.3 + srand() * .5, -.06, -2.8 - srand() * 6], [0, srand() * 3, 0], [1, 1, .6 + srand() * .5]); f.userData.keep = true; f.userData.o = srand() * 6; floes.push(f); }
    const pfloe = floes[3]; pfloe.position.set(1.75, -.06, -4.2); pfloe.scale.set(1.1, 1, .9);
    const peng = penguin(); peng.position.set(1.75, .0, -4.2); peng.scale.setScalar(1.5); peng.rotation.y = .4; sc.add(peng); peng.traverse(o => o.isMesh && (o.userData.keep = true));
    // pier + sign
    const wood = std('#8b5a2b', { roughness: .8 }); for (let i = 0; i < 8; i++) box(sc, .9, .05, .22, wood, [-1.8, .1, -1.0 - i * .26], [0, 0, 0], .01); for (const z of [-1.1, -2.9]) for (const s of [-1, 1]) add(sc, new THREE.CylinderGeometry(.05, .05, .6, 8), wood, [-1.8 + s * .4, -.15, z]);
    const sign = group(sc, [3.7, 0, -2.4], [0, -.5, 0]); add(sign, new THREE.CylinderGeometry(.04, .04, 1.4, 8), wood, [0, .7, 0]);
    box(sign, .8, .45, .04, std('#ffffff', { map: textTex(['WATER', '+8°C  brrr!'], { w: 512, h: 288, bg: '#e0f2fe', ink: '#1d4ed8', font: 'bold 70px sans-serif', frame: '#1d4ed8' }) }), [0, 1.35, 0], [0, 0, 0], .01);
    const th = group(sign, [.5, 1.2, .03]); add(th, new THREE.CylinderGeometry(.02, .02, .4, 10), phy('#ffffff', { transparent: true, opacity: .6 }), [0, .1, 0]); add(th, new THREE.SphereGeometry(.04, 12, 10), emis('#3b82f6', 1.2), [0, -.12, 0]); add(th, new THREE.CylinderGeometry(.012, .012, .1, 8), emis('#3b82f6', 1.2), [0, -.05, 0]);
    const snowU = snow(sc, [-6, 6, 0, 4, -9, .8], LOW ? 160 : 320, .035);
    // people
    const max = kid(sc, 'max', [.9, 0, -.6], .45), mum = kid(sc, 'mum', [2.75, 0, -.9], -.95);
    const ring = add(max.bones.hips, new THREE.TorusGeometry(.2, .06, 12, 28), std('#ffffff', { map: tex(256, 16, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ef4444' : '#ffffff'; x.fillRect(i * 32, 0, 32, 16); } }), roughness: .4 }), [0, .02, 0], [Math.PI / 2, 0, 0], null, false);
    const scarf = add(mum.bones.neck, new THREE.TorusGeometry(.09, .035, 10, 20), std('#dc2626', { roughness: .8 }), [0, 0, 0], [Math.PI / 2, 0, 0], null, false);
    max.lookAt(mum.head); mum.lookAt(max.head);
    let shiver = 0, pState = 0, wave = 0;
    mergeStatic(sc);
    return { scene: sc, exposure: .6, bloom: { strength: .25, radius: .5, threshold: 2.5 }, grade: { vig: .32, tint: '#f3f8ff', sat: 1.12 },
      cams: { task: { pos: V(2.3, 1.7, 4.4), tgt: V(.95, 1.0, -1.8), fov: 44, shift: .17 } },
      mode() { max.root.position.set(.9, 0, -.6); max.root.rotation.y = .45; max.setPose('rest'); max.expr('happy'); shiver = 0; pState = 0; wave = 0; peng.position.set(1.75, .0, -4.2); peng.rotation.set(0, -.2, 0); max.lookAt(mum.head); },
      update(dt, t) { max.update(dt, t); mum.update(dt, t); snowU(dt, t);
        floes.forEach(f => { f.position.y = -.06 + Math.sin(t * 1.2 + f.userData.o) * .015; f.rotation.z = Math.sin(t + f.userData.o) * .02; });
        if (pState === 0) { peng.position.y = pfloe.position.y + .06; peng.rotation.z = Math.sin(t * 4) * .08; }
        if (wave > 0) { wave -= dt; peng.userData.fl[1].rotation.z = -1.2 + Math.sin(t * 14) * .6; } else peng.userData.fl[1].rotation.z = 0;
        if (shiver > 0) { shiver -= dt; max.rig.position.x = Math.sin(t * 70) * .015; } else max.rig.position.x = 0; },
      talk(w, s) { (w === 'A' ? max : mum).say(s); },
      react() { const g = G(); if (!g) return; mum.act('refuse');
        g.timeline({ delay: 1.2 }).call(() => { max.lookAt(V(.8, 0, -1.8)); }).to(max.root.position, { z: -1.0, duration: .5 })
          .call(() => max.setPose({ thighR: [-.7, 0, -.02], kneeR: [.3, 0, 0], armL: [0, 0, .6], armR: [0, 0, -.6] }, .35)).to({}, { duration: .6 })
          .call(() => { max.expr('surprised'); max.setPose('rest', .15); max.act('jump'); }).to(max.root.position, { z: -.4, duration: .4, ease: 'power2.out' })
          .call(() => { shiver = 2.4; max.setPose({ armL: [-1.1, 0, .9], elbowL: [-1.9, 0, 0], armR: [-1.1, 0, -.9], elbowR: [-1.9, 0, 0] }, .3); })
          .to(peng.rotation, { x: .9, duration: .3 }).call(() => { pState = 1; }).to(peng.position, { z: -3.5, y: -.45, duration: .6, ease: 'power2.in' })
          .to({}, { duration: .9 }).set(peng.rotation, { x: 0 }).to(peng.position, { y: -.18, duration: .4, ease: 'back.out(2)' }).call(() => { wave = 2.2; max.lookAt(peng); mum.act('laugh'); })
          .to({}, { duration: 2 }).call(() => { max.setPose('rest', .4); max.expr('happy'); max.act('laugh'); }); },
      wrong() { max.act('think'); }
    };
  }
};
