/* Sets for "May I…?" (Spotlight 6b, ex. 1): dining room (potatoes / friend / apple pie), hallway with the bathroom door, living room. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { makeSpoon } from './rig.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, posterTex, std, phy, emis, add, box, group, shaft, aim, dust, kid, roomShell, windowFrame, curtain, backdrop, bookshelf, plant, lamp, wallClock } = H;

function sign(parent, text, p, bg = '#1d4ed8', w = .7) { return add(parent, new THREE.PlaneGeometry(w, w * .3), std('#ffffff', { map: textTex([text], { w: 512, h: 154, bg, font: 'bold 84px sans-serif', frame: '#ffffff' }), roughness: .5 }), p, [0, 0, 0], null, false); }
function door(parent, p, color = '#b45309') {   // a hinged door: returns the leaf group (rotate .rotation.y to open)
  const g = group(parent, p); const frame = std('#f8fafc', { roughness: .4 });
  box(g, .08, 2.15, .14, frame, [-.5, 1.075, 0]); box(g, .08, 2.15, .14, frame, [.5, 1.075, 0]); box(g, 1.08, .08, .14, frame, [0, 2.17, 0]);
  const hinge = group(g, [-.46, 0, .02]); box(hinge, .92, 2.08, .05, std(color, { roughness: .55 }), [.46, 1.04, 0], [0, 0, 0], .02);
  for (const y of [.55, 1.45]) box(hinge, .7, .62, .02, std(new THREE.Color(color).multiplyScalar(.85).getHex(), { roughness: .6 }), [.46, y, .03], [0, 0, 0], .01);
  add(hinge, new THREE.SphereGeometry(.035, 12, 8), phy('#fbbf24', { metalness: 1, roughness: .2 }), [.82, 1.02, .06]);
  return { g, hinge };
}

export const MAY_SCENES = {
  stage: SCENES.stage,

  /* ---------- dining room: potatoes, a friend for dinner, a hot apple pie ---------- */
  dining(world) {
    setSeed(301); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#dbeafe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#fde68a', 'stripes', [8, 3]), floor: woodTex('#a86f45', [3, 3]), holes: [[1.6, 1.85, 1.6, 1.3]], sideWall: '#fcd34d' });
    windowFrame(sc, 1.6, 1.85, 1.6, 1.3, -3.57); backdrop(sc, 'day', [1.6, 1.8, -8], 12, 6, 1.7);
    curtain(sc, .7, 2.2, '#f87171', [.5, 1.9, -3.36]); curtain(sc, .7, 2.2, '#f87171', [2.7, 1.9, -3.36]);
    H.sunLight(sc, '#ffe7c2', 4, V(4, 6, -9), V(0, .6, -1), 6);
    sc.add(new THREE.HemisphereLight('#ffffff', '#b08158', .55));
    // pendant lamp over the table
    const pend = group(sc, [0, 0, -1.0]); add(pend, new THREE.CylinderGeometry(.008, .008, 1, 6), std('#111827'), [0, 2.7, 0]);
    add(pend, new THREE.SphereGeometry(.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), phy('#f97316', { side: THREE.DoubleSide, roughness: .35 }), [0, 2.2, 0]);
    add(pend, new THREE.SphereGeometry(.07, 12, 8), emis('#fff1cc', 4), [0, 2.15, 0], [0, 0, 0], null, false);
    const pl = new THREE.PointLight('#ffd9a0', 4, 4, 1.5); pl.position.set(0, 2.05, -1.0); sc.add(pl);
    // door on the left wall (the friend comes in here)
    const d = door(sc, [-4.42, 0, -1.6], '#7c3aed'); d.g.rotation.y = Math.PI / 2;
    // table with cloth, plates, glasses
    box(sc, 2.0, .07, 1.1, std('#ffffff', { map: woodTex('#8b5a2b', [1, 1]) }), [0, .76, -1.0], [0, 0, 0], .03);
    for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.035, .03, .76, 10), std('#6b3f1f'), [s * .9, .38, -1.0 + q * .45]);
    add(sc, new THREE.PlaneGeometry(1.7, .9), std('#ffffff', { map: tex(256, 128, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#bbf7d0' : '#ffffff'; x.fillRect(i * 32, j * 32, 32, 32); } }), roughness: .9 }), [0, .797, -1.0], [-Math.PI / 2, 0, 0], null, false);
    const plateM = phy('#ffffff', { clearcoat: 1, roughness: .15 });
    const plateT = group(sc, [-.45, .8, -.8]); add(plateT, new THREE.CylinderGeometry(.17, .13, .02, 32), plateM, [0, .01, 0]);
    add(plateT, new THREE.CylinderGeometry(.04, .035, .12, 16), phy('#bfdbfe', { transparent: true, opacity: .5, roughness: .05 }), [.25, .06, -.08]);
    box(plateT, .06, .02, .03, std('#22c55e'), [-.04, .03, .02], [0, .3, 0], .01); box(plateT, .05, .02, .03, std('#ef4444'), [.05, .03, -.03], [0, .8, 0], .01);
    // potatoes dish
    const dish = group(sc, [.25, .8, -1.05]); add(dish, new THREE.LatheGeometry([[0, 0], [.14, 0], [.2, .05], [.22, .09], [.215, .09]].map(p => new THREE.Vector2(p[0], p[1])), 32), phy('#60a5fa', { roughness: .2, clearcoat: 1, side: THREE.DoubleSide }), [0, 0, 0]);
    const potM = std('#e8b45a', { roughness: .7 }); const pots = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = i ? .1 : 0; pots.push(add(dish, new THREE.SphereGeometry(.05, 14, 10), potM, [Math.cos(a) * r, .09 + (i ? 0 : .03), Math.sin(a) * r], [0, a, 0], [1.2, .85, 1])); }
    pots.forEach(p => p.userData.keep = true);
    // apple pie with lattice + steam
    const pie = group(sc, [.25, .8, -1.05]); pie.visible = false;
    add(pie, new THREE.CylinderGeometry(.26, .23, .07, 40), std('#d9984f', { roughness: .7 }), [0, .035, 0]);
    add(pie, new THREE.TorusGeometry(.25, .025, 8, 40), std('#e0a25c'), [0, .07, 0], [Math.PI / 2, 0, 0]);
    for (let i = -3; i <= 3; i++) { box(pie, .035, .015, .46 - Math.abs(i) * .05, std('#f2c46b'), [i * .065, .075, 0], [0, 0, 0], .006); box(pie, .46 - Math.abs(i) * .05, .015, .035, std('#f2c46b'), [0, .082, i * .065], [0, 0, 0], .006); }
    add(pie, new THREE.CylinderGeometry(.3, .28, .02, 40), plateM, [0, .0, 0]);
    const steam = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.15); pie.add(s); steam.push({ s, o: i / 12 }); }
    // sideboard, plant, picture, clock
    box(sc, 1.6, .9, .5, std('#9a6b46', { roughness: .55 }), [-2.3, .45, -3.2], [0, 0, 0], .03); plant(sc, [-2.8, .9, -3.2], .6); lamp(sc, [-1.8, .9, -3.2], '#fde68a', 1.2);
    add(sc, new THREE.PlaneGeometry(.8, .6), std('#ffffff', { map: posterTex('food'), roughness: .7 }), [-2.3, 1.9, -3.44]); wallClock(sc, [-.2, 2.45, -3.45], 1, 0, .22);
    // characters
    const chair = group(sc, [-.45, 0, -1.7]); box(chair, .5, .06, .45, std('#ef4444'), [0, .46, 0], [0, 0, 0], .03); box(chair, .5, .5, .06, std('#ef4444'), [0, .74, -.22], [0, 0, 0], .03);
    const tom = kid(sc, 'max', [-.45, .49 - .52 + .12, -1.65], 0, 'sitHands'); const fork = tom.attach(makeSpoon(), 'R', [0, -.07, .03], [1.2, 0, 0]);
    const mum = kid(sc, 'mum', [1.2, 0, -2.25], -.4); mum.lookAt(tom.head); tom.lookAt(mum.head);
    const mia = kid(sc, 'mia', [-6, 0, -1.6], Math.PI / 2); mia.root.visible = false;
    let mode = 'potatoes', steamK = .5;
    mergeStatic(sc);
    return { scene: sc, tom, mum, exposure: .95, bloom: { strength: .4, radius: .55, threshold: 1.2 }, grade: { vig: .32, tint: '#fff6ea', sat: 1.12 },
      cams: { task: { pos: V(1.9, 1.75, 3.6), tgt: V(.35, 1.05, -1.3), fov: 40, shift: .17 }, cover: { pos: V(1.6, 1.8, 4.2), tgt: V(-.2, 1.2, -1.3), fov: 42, shift: .12 } },
      mode(m) { mode = m === 'task' || m === 'cover' ? mode : m; dish.visible = mode === 'potatoes' || mode === 'friend'; pie.visible = mode === 'pie';
        pots.forEach((p, i) => { p.visible = true; if (p.userData.home) p.position.copy(p.userData.home); }); steamK = .5;
        if (mode !== 'friend') { mia.root.visible = false; mia.root.position.set(-6, 0, -1.6); d.hinge.rotation.y = 0; } },
      update(dt, t) { tom.update(dt, t); mum.update(dt, t); if (mia.root.visible) mia.update(dt, t);
        steam.forEach(q => { const f = (t * .4 + q.o) % 1; q.s.position.set(Math.sin(t + q.o * 9) * .06, .1 + f * .55 * (1 + steamK), Math.cos(t * .7 + q.o * 5) * .05); q.s.material.opacity = Math.min(.9, Math.sin(f * Math.PI) * .8 * steamK); q.s.scale.setScalar(.1 + f * .25 * (1 + steamK)); }); },
      talk(w, s) { (w === 'A' ? tom : mum).say(s); },
      react() { const g = G(); if (!g) return;
        if (mode === 'potatoes') { mum.act('nod'); const dst = new THREE.Vector3(); plateT.getWorldPosition(dst);
          pots.slice(0, 3).forEach((p, i) => { p.userData.home = p.userData.home || p.position.clone(); const w0 = new THREE.Vector3(); p.getWorldPosition(w0); const target = dish.worldToLocal(dst.clone().add(V((i - 1) * .06, .05, 0)));
            g.timeline({ delay: .3 + i * .25 }).to(p.position, { x: (p.position.x + target.x) / 2, y: .5, z: (p.position.z + target.z) / 2, duration: .3, ease: 'power1.out' }).to(p.position, { x: target.x, y: target.y, z: target.z, duration: .3, ease: 'bounce.out' }); });
          setTimeout(() => { tom.act('cheer', { jumps: 0 }); }, 1300); }
        if (mode === 'friend') { mum.act('nod'); g.to(d.hinge.rotation, { y: -1.4, duration: .6, ease: 'back.out(1.6)', delay: .3 });
          mia.root.visible = true; mia.root.position.set(-4.6, 0, -1.6); mia.root.rotation.y = Math.PI / 2;
          g.to(mia.root.position, { x: .35, z: -.15, duration: 2.0, delay: .7, ease: 'power2.out', onUpdate: () => { mia.rig.position.y = Math.abs(Math.sin(performance.now() / 90)) * .05; }, onComplete: () => { mia.rig.position.y = 0; mia.root.rotation.y = .1; mia.act('wave'); tom.lookAt(mia.head); tom.act('cheer', { jumps: 0 }); } }); }
        if (mode === 'pie') { tom.act('point'); setTimeout(() => { steamK = 1.6; tom.expr('surprised'); tom.act('shake'); mum.act('refuse'); }, 700); setTimeout(() => { tom.expr('happy'); steamK = .9; }, 2600); } },
      wrong() { tom.act('think'); }
    };
  },

  /* ---------- hallway: bathroom next to the bedroom ---------- */
  hallway(world) {
    setSeed(302); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 9, d: 6, h: 3.2, wallMap: wallTex('#dbeafe', 'dots', [8, 3]), floor: woodTex('#b98457', [3, 3]), sideWall: '#bfdbfe' });
    sc.add(new THREE.HemisphereLight('#ffffff', '#a37b55', .7));
    for (const x of [-2, 1.4]) { add(sc, new THREE.CylinderGeometry(.3, .3, .05, 24), emis('#fffbeb', 1.8), [x, 3.17, -1.2], [0, 0, 0], null, false); const p = new THREE.PointLight('#fff4e0', 2.2, 6, 1.5); p.position.set(x, 2.9, -1.2); sc.add(p); }
    const key = new THREE.DirectionalLight('#fff3dc', 2.2); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 4, bottom: -2 }); sc.add(key);
    const bed = door(sc, [-1.6, 0, -2.93], '#f472b6'), bath = door(sc, [.9, 0, -2.93], '#22d3ee');
    sign(sc, 'BEDROOM', [-1.6, 2.45, -2.9], '#db2777'); sign(sc, 'BATHROOM', [.9, 2.45, -2.9], '#0891b2');
    // bathroom behind the door: bright tiles + sink + mirror
    add(sc, new THREE.PlaneGeometry(1.1, 2.2), std('#ffffff', { map: tileTex('#a5f3fc', '#ecfeff', 6, [2, 4]), emissive: '#cffafe', emissiveIntensity: .15 }), [.9, 1.1, -3.4], [0, 0, 0], null, false);
    box(sc, 1.1, .1, .5, std('#bae6fd'), [.9, .05, -3.2]); for (const s of [-1, 1]) box(sc, .05, 2.2, .5, std('#bae6fd'), [.9 + s * .55, 1.1, -3.2]);
    box(sc, .5, .12, .3, phy('#ffffff', { clearcoat: 1 }), [.9, .85, -3.3], [0, 0, 0], .05); add(sc, new THREE.PlaneGeometry(.4, .5), phy('#e0f2fe', { metalness: .9, roughness: .05 }), [.9, 1.45, -3.39]);
    const bathL = new THREE.PointLight('#a5f3fc', 0, 3, 1.5); bathL.position.set(.9, 1.4, -2.9); sc.add(bathL);
    // rug, plant, pictures, coat rack
    add(sc, new THREE.PlaneGeometry(4, 1.1), std('#ffffff', { map: tex(512, 128, (x) => { x.fillStyle = '#7c3aed'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#facc15'; for (let i = 0; i < 16; i++) x.fillRect(i * 32 + 8, 0, 12, 128); }), roughness: 1 }), [-.3, .01, -1.2], [-Math.PI / 2, 0, 0]);
    plant(sc, [3.6, 0, -2.6], 1.2); add(sc, new THREE.PlaneGeometry(.6, .82), std('#ffffff', { map: posterTex('rocket'), roughness: .7 }), [2.7, 1.7, -2.95]);
    const rack = group(sc, [-3.5, 0, -2.6]); add(rack, new THREE.CylinderGeometry(.03, .03, 1.8, 8), std('#5b3a1e'), [0, .9, 0]); add(rack, new THREE.SphereGeometry(.18, 16, 12), std('#f59e0b'), [.12, 1.6, .05], [0, 0, 0], [1, 1.4, .6]);
    // bubbles
    const bub = []; for (let i = 0; i < 18; i++) { const m = add(sc, new THREE.SphereGeometry(.04 + srand() * .05, 16, 12), phy('#e0f7ff', { transparent: true, opacity: .45, roughness: .02, metalness: .2, clearcoat: 1 }), [.9, 1.0, -3.1], [0, 0, 0], null, false); m.visible = false; m.userData.keep = true; bub.push({ m, o: srand(), x: (srand() - .5) * 1.2, s: .4 + srand() * .4 }); }
    const tom = kid(sc, 'max', [-.2, 0, -1.2], .35), mum = kid(sc, 'mum', [2.0, 0, -1.6], -.6); tom.lookAt(mum.head); mum.lookAt(tom.head);
    let bubbles = 0;
    mergeStatic(sc);
    return { scene: sc, exposure: .8, bloom: { strength: .35, radius: .55, threshold: 1.4 }, grade: { vig: .32, tint: '#f8fbff', sat: 1.12 },
      cams: { task: { pos: V(2.0, 1.65, 4.0), tgt: V(.35, 1.2, -1.8), fov: 42, shift: .17 } },
      mode() { bath.hinge.rotation.y = 0; bathL.intensity = 0; bubbles = 0; bub.forEach(b => b.m.visible = false); },
      update(dt, t) { tom.update(dt, t); mum.update(dt, t);
        bub.forEach(b => { if (!bubbles) return; b.m.visible = true; const f = (t * b.s * .4 + b.o) % 1; b.m.position.set(.9 + b.x * f * 1.6 + Math.sin(t * 2 + b.o * 9) * .1, .9 + f * 1.8, -2.9 + f * 1.8); b.m.scale.setScalar(.6 + f); }); },
      talk(w, s) { (w === 'A' ? tom : mum).say(s); },
      react() { const g = G(); mum.act('point'); if (!g) return; g.to(bath.hinge.rotation, { y: 1.5, duration: .8, delay: .5, ease: 'back.out(1.4)' }); g.to(bathL, { intensity: 2.5, duration: .8, delay: .5 });
        setTimeout(() => { bubbles = 1; tom.lookAt(bath.g); tom.act('cheer', { jumps: 1 }); }, 1100); },
      wrong() { tom.act('think'); }
    };
  },

  /* ---------- living room: lunch belongs in the kitchen ---------- */
  living(world) {
    setSeed(303); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#ccfbf1', 'stripes', [8, 3]), floor: woodTex('#9a6b46', [3, 3]), holes: [[2.2, 1.85, 1.5, 1.3]], sideWall: '#99f6e4' });
    windowFrame(sc, 2.2, 1.85, 1.5, 1.3, -3.57); backdrop(sc, 'day', [2.2, 1.8, -8], 12, 6, 1.7);
    H.sunLight(sc, '#fff1d6', 3.6, V(5, 6, -9), V(0, .5, -1), 6); sc.add(new THREE.HemisphereLight('#ffffff', '#8a6a4a', .6));
    // sofa + cushions, TV, coffee table
    const sofaM = phy('#6366f1', { roughness: .85, sheen: 1, sheenColor: new THREE.Color('#a5b4fc') }); const sofa = group(sc, [.2, 0, -2.6]);
    box(sofa, 2.4, .42, .9, sofaM, [0, .32, 0], [0, 0, 0], .12); box(sofa, 2.4, .7, .28, sofaM, [0, .75, -.36], [-.08, 0, 0], .12); for (const s of [-1, 1]) box(sofa, .28, .62, .9, sofaM, [s * 1.15, .45, 0], [0, 0, 0], .12);
    box(sofa, .42, .38, .14, phy('#facc15', { roughness: .9 }), [-.7, .78, -.15], [-.2, .2, .1], .1); box(sofa, .42, .38, .14, phy('#f472b6', { roughness: .9 }), [.75, .78, -.15], [-.2, -.2, -.1], .1);
    const ct = group(sc, [.2, 0, -1.3]); box(ct, 1.1, .06, .55, phy('#e5e7eb', { roughness: .15, clearcoat: 1 }), [0, .42, 0], [0, 0, 0], .02); for (const s of [-1, 1]) box(ct, .05, .42, .5, std('#334155', { metalness: .6 }), [s * .5, .21, 0]);
    add(sc, new THREE.CircleGeometry(1.5, 48), std('#fb923c', { roughness: 1 }), [.2, .01, -1.6], [-Math.PI / 2, 0, 0]);
    bookshelf(sc, [-2.3, 1.9, -3.4], 1.4); box(sc, 1.5, .04, .3, std('#5b4636'), [-2.3, 1.88, -3.4]); plant(sc, [3.6, 0, -2.9], 1.2);
    // kitchen doorway on the left wall with a sign
    const kd = door(sc, [-4.42, 0, -1.0], '#16a34a'); kd.g.rotation.y = Math.PI / 2; kd.hinge.rotation.y = -1.2;
    add(sc, new THREE.PlaneGeometry(.8, .24), std('#ffffff', { map: textTex(['KITCHEN'], { w: 512, h: 154, bg: '#16a34a', font: 'bold 84px sans-serif', frame: '#ffffff' }) }), [-4.4, 2.45, -1.0], [0, Math.PI / 2, 0], null, false);
    // Tom with a plate of lunch
    const tom = kid(sc, 'max', [.2, 0, -.6], 0, { armR: [-.75, 0, -.15], elbowR: [-.9, 0, 0], armL: [-.75, 0, .15], elbowL: [-.9, 0, 0] });
    const plate = new THREE.Group(); add(plate, new THREE.CylinderGeometry(.15, .12, .02, 28), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, 0, 0]);
    box(plate, .14, .05, .1, std('#f2c46b'), [0, .035, 0], [0, .3, 0], .02); box(plate, .14, .015, .1, std('#22c55e'), [0, .066, 0], [0, .3, 0], .005); box(plate, .14, .025, .1, std('#f2c46b'), [0, .085, 0], [0, .3, 0], .02);
    add(plate, new THREE.SphereGeometry(.03, 10, 8), std('#ef4444'), [.08, .03, .05]);
    plate.position.set(.2, .82, -.25); sc.add(plate);
    const mum = kid(sc, 'mum', [1.8, 0, -1.0], -.7); mum.lookAt(tom.head); tom.lookAt(mum.head);
    let walking = false;
    mergeStatic(sc);
    return { scene: sc, exposure: .95, bloom: { strength: .35, radius: .5, threshold: 1.3 }, grade: { vig: .3, tint: '#fffaf2', sat: 1.12 },
      cams: { task: { pos: V(2.1, 1.65, 3.8), tgt: V(.5, 1.1, -1.4), fov: 42, shift: .17 } },
      mode() { tom.root.position.set(.2, 0, -.6); tom.root.rotation.y = 0; walking = false; },
      update(dt, t) { tom.update(dt, t); mum.update(dt, t);
        const hand = new THREE.Vector3(); tom.bones.handR.getWorldPosition(hand); const handL = new THREE.Vector3(); tom.bones.handL.getWorldPosition(handL);
        plate.position.copy(hand.add(handL).multiplyScalar(.5)).add(V(0, .02, .08)); plate.rotation.y = tom.root.rotation.y;
        if (walking) tom.rig.position.y = Math.abs(Math.sin(t * 9)) * .04; },
      talk(w, s) { (w === 'A' ? tom : mum).say(s); },
      react() { const g = G(); mum.act('refuse'); tom.expr('sad'); setTimeout(() => { mum.act('point'); }, 1300);
        if (!g) return; setTimeout(() => { tom.expr('happy'); tom.act('nod'); }, 1900);
        setTimeout(() => { walking = true; tom.lookAt(null); g.to(tom.root.rotation, { y: -Math.PI / 2 + .3, duration: .4 }); g.to(tom.root.position, { x: -2.9, z: -1.0, duration: 2.2, ease: 'none', onComplete: () => { walking = false; tom.rig.position.y = 0; } }); }, 2600); },
      wrong() { tom.act('think'); }
    };
  }
};
