/* Spotlight 4, workbook ex. 13 — "match the replies", acted out in lit 3D scenes.
   A flour (funny saleswoman, flour rain) · B jar of jam (corner shop, £1.10 on the till)
   C coconuts (beach: two coconuts fall, one on Max's head; puppy + crab)
   D pepper (it slides across the table… Achoo!) · E cherry pie (out of the oven; puppy begs) · F hot tea (ouch!) */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { SHOP_SCENES } from './shop-scenes.js';
import { STOCK_SCENES } from './stock-scenes.js';
import { MAY_SCENES } from './may-scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { createDog } from './dog.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, posterTex, std, phy, emis, add, box, group, kid, roomShell, windowFrame, curtain, backdrop, plant, wallClock, sunLight, addSky } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const rnd = (a, b) => a + Math.random() * (b - a);
function arc(obj, to, h, d, done, spin = .2) { const g = G(), from = obj.position.clone(), p = { k: 0 };
  if (!g) { obj.position.copy(to); done && done(); return; }
  g.to(p, { k: 1, duration: d, ease: 'none', onUpdate: () => { obj.position.lerpVectors(from, to, p.k); obj.position.y += Math.sin(p.k * Math.PI) * h; obj.rotation.x += spin; }, onComplete: () => done && done() }); }
function puffs(parent, n, color, size = .08) { const a = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(size); parent.add(s); a.push({ s, o: i / n }); } return a; }
function cherryPie() { const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(.27, .29, .03, 40), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, .015, 0]);
  add(g, new THREE.CylinderGeometry(.24, .21, .07, 40), std('#d9984f', { roughness: .7 }), [0, .065, 0]);
  add(g, new THREE.CylinderGeometry(.22, .22, .02, 40), phy('#9f1239', { roughness: .15, clearcoat: 1 }), [0, .095, 0]);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .04 + (i % 4) * .045; add(g, new THREE.SphereGeometry(.022, 12, 10), phy('#be123c', { clearcoat: 1, roughness: .1 }), [Math.cos(a) * r, .108, Math.sin(a) * r]); }
  for (let i = -2; i <= 2; i++) { box(g, .03, .014, .42 - Math.abs(i) * .07, std('#f2c46b'), [i * .075, .118, 0], [0, 0, 0], .006); box(g, .42 - Math.abs(i) * .07, .014, .03, std('#f2c46b'), [0, .124, i * .075], [0, 0, 0], .006); }
  add(g, new THREE.TorusGeometry(.235, .025, 8, 40), std('#e0a25c'), [0, .1, 0], [Math.PI / 2, 0, 0]); return g; }

export const QUIZ_SCENES = {
  stage: SCENES.stage,

  /* A. How much flour is there? — A lot! */
  stock(world) { const S = STOCK_SCENES.shop(world); S.react = () => S.act('flour', 3); return S; },

  /* B. Can I have a jar of jam? — Here you are. That's one pound ten pence, please. */
  corner(world) { const S = SHOP_SCENES.shop(world);
    S.react = () => { S.buy(4); setTimeout(() => S.pay('£1.10'), 1300); };
    S.talk = (w, s) => (w === 'A' ? S.max : S.keeper).say(s); return S; },

  /* D. Can you pass me the pepper, please? — Sure. Here you are. (…Achoo!) */
  dining(world) { const S = MAY_SCENES.dining(world), sc = S.scene;
    const pep = group(sc, [.7, .8, -1.2]); add(pep, new THREE.CylinderGeometry(.03, .035, .11, 20), phy('#1f2937', { roughness: .3, clearcoat: .6 }), [0, .055, 0]);
    add(pep, new THREE.SphereGeometry(.031, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), phy('#d1d5db', { metalness: 1, roughness: .2 }), [0, .11, 0]);
    add(pep, new THREE.PlaneGeometry(.04, .03), std('#ffffff', { map: textTex(['P'], { w: 64, h: 48, bg: '#111827', font: 'bold 40px sans-serif', frame: null }) }), [0, .055, .036], [0, 0, 0], null, false);
    const dots = puffs(sc, 18, '#57534e', .05); let pt = -1;
    S.cams.pepper = S.cams.task;
    const bm = S.mode.bind(S), bu = S.update.bind(S);
    S.mode = m => { bm(m); pep.visible = m === 'pepper'; G() && G().killTweensOf(pep.position); pep.position.set(.7, .8, -1.2); pep.rotation.set(0, 0, 0); pt = -1; S.tom.expr('happy'); S.tom.lookAt(S.mum.head); };
    S.update = (dt, t) => { bu(dt, t); if (pt >= 0) { pt += dt; const n = S.tom.head.localToWorld(V(0, -.04, .3));
        dots.forEach((q, i) => { const a = i / 18 * 6.28 + t; q.s.position.set(n.x + Math.cos(a) * pt * .25, n.y + Math.sin(i) * .05 + pt * .1, n.z + Math.sin(a) * pt * .2); q.s.material.opacity = Math.max(0, .7 - pt * .5); }); if (pt > 1.5) { pt = -1; dots.forEach(q => q.s.material.opacity = 0); } } };
    S.react = () => { const g = G(); if (!g) return; S.mum.act('nod');
      g.timeline({ delay: .5 }).to(pep.position, { x: -.25, z: -.85, duration: 1.0, ease: 'power2.inOut' }).to(pep.rotation, { y: Math.PI * 4, duration: 1.0, ease: 'power2.inOut' }, 0)
        .to(pep.position, { y: 1.0, duration: .18, yoyo: true, repeat: 1 }).call(() => { pt = 0; S.tom.lookAt(pep); })
        .call(() => { S.tom.expr('surprised'); }, null, '+=.3')
        .to(S.tom.bones.head.rotation, { x: -.35, duration: .35, ease: 'power2.out' }).to(S.tom.bones.head.rotation, { x: .35, duration: .1, ease: 'power4.in' })
        .call(() => { S.tom.expr('big'); S.mum.act('laugh'); }).to(S.tom.bones.head.rotation, { x: 0, duration: .4 }).call(() => { S.tom.expr('happy'); S.tom.act('laugh'); }, null, '+=.4'); };
    return S; },

  /* C. How many coconuts are there? — Two. */
  beach(world) {
    setSeed(801); const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#bfe8ff', 40, 140);
    const sun = addSky(world, sc, 38, 160, { turbidity: 2.5, rayleigh: 1.2, env: .6 });
    sunLight(sc, '#fff3d6', 3.4, sun.clone().multiplyScalar(40), V(1.5, 0, -1), 8); sc.add(new THREE.HemisphereLight('#bae6fd', '#e9cf9a', .8));
    const sandT = tex(512, 512, (x, w, h) => { x.fillStyle = '#f2d59b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${150 + srand() * 90},${120 + srand() * 70},${70 + srand() * 50},.35)`; x.fillRect(srand() * w, srand() * h, 2, 2); } }, [24, 12]);
    add(sc, new THREE.PlaneGeometry(80, 40), std('#ffffff', { map: sandT, roughness: 1 }), [0, 0, 8], [-Math.PI / 2, 0, 0]);
    const seaG = new THREE.PlaneGeometry(160, 80, LOW ? 40 : 70, LOW ? 20 : 35), sp = seaG.attributes.position, base = sp.array.slice();
    const sea = add(sc, seaG, phy('#0ea5b7', { roughness: .12, clearcoat: 1, clearcoatRoughness: .1 }), [0, -.05, -52], [-Math.PI / 2, 0, 0], null, false); sea.receiveShadow = false; sea.userData.keep = true;
    const foam = add(sc, new THREE.PlaneGeometry(80, .5), std('#ffffff', { roughness: .8, transparent: true, opacity: .8 }), [0, .02, -11.8], [-Math.PI / 2, 0, 0], null, false); foam.userData.keep = true;
    // palm tree (crown leans towards the kids)
    const palm = group(sc, [3.1, 0, -1.6]), bark = std('#8b5e34', { roughness: .9 }), segs = 9; let p = V(0, 0, 0);
    for (let i = 0; i < segs; i++) { const k = i / segs, q = V(-Math.pow(k, 1.6) * 1.1, (i + 1) * .37, Math.pow(k, 1.6) * .35); const m = add(palm, new THREE.CylinderGeometry(.11 - k * .04, .13 - k * .04, .4, 10), bark, [0, 0, 0]); m.position.copy(p.clone().add(q).multiplyScalar(.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); p = q; }
    const crown = group(palm, [p.x, p.y, p.z]); const leafM = std('#22a04b', { roughness: .7, side: THREE.DoubleSide }), leafM2 = std('#178a3e', { roughness: .7, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, lg = new THREE.PlaneGeometry(.35, 1.6, 1, 8), lp = lg.attributes.position;
      for (let k = 0; k < lp.count; k++) { const y = lp.getY(k) + .8; lp.setZ(k, Math.pow(y / 1.6, 2) * .7); lp.setX(k, lp.getX(k) * Math.sin((y / 1.6) * Math.PI) * 1.2); } lg.computeVertexNormals(); lg.translate(0, .8, 0);
      const l = add(crown, lg, i % 2 ? leafM : leafM2, [0, 0, 0], [0, 0, 0], null, true); l.rotation.set(1.15, a, 0, 'YXZ'); l.userData.keep = true; }
    const cocoM = std('#5b3a1e', { roughness: .85 }), cocos = [V(.13, -.12, .1), V(-.1, -.14, .14)].map(o => { const c = add(sc, new THREE.SphereGeometry(.11, 18, 14), cocoM, [0, 0, 0], [0, 0, 0], [1, 1.1, 1]); c.userData.keep = true; c.userData.o = o; return c; });
    const crownW = () => crown.getWorldPosition(V(0, 0, 0));
    // beach props
    const umb = group(sc, [-.6, 0, -2.6]); add(umb, new THREE.CylinderGeometry(.03, .03, 2.2, 8), std('#e5e7eb'), [0, 1.1, 0], [0, 0, .08]);
    add(umb, new THREE.ConeGeometry(1.3, .5, 12, 1, true), std('#ffffff', { side: THREE.DoubleSide, map: tex(512, 64, x => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#f97316' : '#ffffff'; x.fillRect(i * 512 / 12, 0, 512 / 12, 64); } }) }), [.1, 2.25, 0], [0, 0, .08]);
    add(sc, new THREE.PlaneGeometry(.9, 1.8), std('#ffffff', { map: tex(64, 128, x => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#3b82f6', '#ffffff', '#facc15', '#ffffff'][i % 4]; x.fillRect(0, i * 16, 64, 16); } }), roughness: .9 }), [-.3, .012, -1.6], [-Math.PI / 2, 0, .3]);
    const ballM = std('#ffffff', { map: tex(256, 128, x => { const c = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ffffff', '#f97316']; for (let i = 0; i < 6; i++) { x.fillStyle = c[i]; x.fillRect(i * 256 / 6, 0, 256 / 6, 128); } }), roughness: .35 });
    const bball = add(sc, new THREE.SphereGeometry(.2, 24, 16), ballM, [4.1, .2, -.9]); bball.userData.keep = true;
    const bucket = group(sc, [.6, 0, .5]); add(bucket, new THREE.CylinderGeometry(.12, .09, .18, 18, 1, true), phy('#ef4444', { side: THREE.DoubleSide, roughness: .4 }), [0, .09, 0]); add(bucket, new THREE.TorusGeometry(.12, .006, 6, 20, Math.PI), std('#111827'), [0, .18, 0]);
    add(sc, new THREE.CylinderGeometry(.15, .2, .12, 20), std('#e6c27f', { roughness: 1 }), [1.0, .05, .3]);
    // crab
    const crab = group(sc, [2.4, 0, .6]), cm = phy('#f97316', { roughness: .35, clearcoat: .6 });
    add(crab, new THREE.SphereGeometry(.09, 18, 12), cm, [0, .07, 0], [0, 0, 0], [1.4, .6, 1]); for (const s of [-1, 1]) { add(crab, new THREE.SphereGeometry(.035, 12, 8), cm, [s * .16, .08, .08]); add(crab, new THREE.SphereGeometry(.015, 8, 6), std('#111'), [s * .035, .13, .07]);
      for (let k = 0; k < 3; k++) add(crab, new THREE.CylinderGeometry(.008, .008, .1, 6), cm, [s * .1, .03, -.04 + k * .04], [0, 0, s * 1.1]); }
    crab.traverse(o => o.isMesh && (o.userData.keep = true));
    const max = kid(sc, 'max', [1.75, 0, -.55], .55), zoe = kid(sc, 'zoe', [2.75, 0, -.15], -.7);
    const dog = createDog(); sc.add(dog.root); const DH = [1.05, 0, .9]; dog.reset(DH, .5);
    let crabRun = 0, dizzy = 0;
    const hang = () => cocos.forEach(c => { G() && G().killTweensOf(c.position); c.position.copy(crownW().add(c.userData.o)); c.rotation.set(0, 0, 0); });
    mergeStatic(sc);
    return { scene: sc, exposure: .62, bloom: { strength: .3, radius: .5, threshold: 2.2 }, grade: { vig: .28, tint: '#fffaf0', sat: 1.15 },
      cams: { task: { pos: V(2.5, 1.7, 5.6), tgt: V(2.15, 1.6, -1.0), fov: 44, shift: .17 } },
      mode() { hang(); max.expr('happy'); zoe.expr('happy'); max.lookAt(zoe.head); zoe.lookAt(max.head); dog.reset(DH, .5); crab.position.set(2.4, 0, .6); crabRun = 0; dizzy = 0; max.bones.head.rotation.z = 0; },
      update(dt, t) { max.update(dt, t); zoe.update(dt, t); dog.update(dt);
        for (let i = 0; i < sp.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; sp.setZ(i, Math.sin(x * .25 + t * 1.2) * .08 + Math.sin(y * .3 + t * .9) * .06); } sp.needsUpdate = true;
        foam.position.z = -11.8 + Math.sin(t * .8) * .3; crown.rotation.z = Math.sin(t * .9) * .03;
        crab.position.x = 2.4 + Math.sin(t * (crabRun ? 3.5 : .8)) * (crabRun ? .7 : .25);
        if (dizzy > 0) { dizzy -= dt; max.bones.head.rotation.z = Math.sin(t * 9) * .18 * Math.min(1, dizzy); } },
      talk(w, s) { (w === 'A' ? max : zoe).say(s); },
      react() { const g = G(); if (!g) return; zoe.lookAt(cocos[0]); max.lookAt(cocos[0]); zoe.act('point');
        g.to(crown.rotation, { z: .14, duration: .2, yoyo: true, repeat: 5, delay: .5 });
        setTimeout(() => arc(cocos[0], V(2.35, .11, -.95), .1, .55, () => { zoe.expr('big'); zoe.say(.5); g.to(cocos[0].position, { y: .3, duration: .15, yoyo: true, repeat: 1 }); }), 1100);
        setTimeout(() => { const h = max.head.getWorldPosition(V(0, 0, 0)); arc(cocos[1], h.clone().add(V(0, .3, 0)), .05, .45, () => {
            max.expr('surprised'); dizzy = 2.2; arc(cocos[1], V(1.35, .11, -.35), .35, .5, () => { dog.runTo(1.55, -.05, .5, () => { dog.bark(2); dog.wag(true); dog.beg(true); }); }); zoe.act('laugh'); }); }, 2200);
        setTimeout(() => { crabRun = 1; dog.beg(false); dog.runPath([[2.0, .7], [2.9, .8]], 2.6, () => dog.bark(2)); }, 4200);
        setTimeout(() => { max.expr('happy'); max.act('laugh'); crabRun = 0; }, 5200); },
      wrong() { max.act('think'); }
    };
  },

  /* E. The cherry pie is ready. — It looks great!   F. May I have a cup of tea? — Not yet. It's still very hot. */
  bake(world) {
    setSeed(802); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: tileTex('#fee2e2', '#fff1f2', 10, [8, 3]), floor: woodTex('#b98457', [3, 3]), holes: [[-1.9, 1.85, 1.4, 1.2]], sideWall: '#fecdd3' });
    windowFrame(sc, -1.9, 1.85, 1.4, 1.2, -3.57); backdrop(sc, 'day', [-1.9, 1.8, -8], 12, 6, 1.7); curtain(sc, .6, 2.1, '#fb7185', [-2.85, 1.9, -3.36]); curtain(sc, .6, 2.1, '#fb7185', [-.95, 1.9, -3.36]);
    sunLight(sc, '#fff1d6', 3.2, V(-4, 6, -9), V(.5, .8, -1), 6); sc.add(new THREE.HemisphereLight('#ffffff', '#a37b55', .6));
    const lamp = new THREE.PointLight('#ffe4b5', 2.5, 5, 1.5); lamp.position.set(.4, 2.6, -.4); sc.add(lamp);
    // cabinets, counter, oven, stove + kettle
    const cab = std('#93c5fd', { roughness: .45 });
    for (const x of [.05, .75, 2.25, 2.95]) { box(sc, .66, .85, .6, cab, [x, .43, -3.2], [0, 0, 0], .03); box(sc, .66, .7, .38, cab, [x, 2.4, -3.3], [0, 0, 0], .03); }
    box(sc, 3.6, .06, .64, phy('#f5f5f4', { roughness: .25, clearcoat: .6 }), [1.5, .88, -3.2]);
    const steel = phy('#cbd5e1', { metalness: .9, roughness: .3 }), ov = group(sc, [1.5, 0, -3.2]);
    box(ov, .78, .86, .6, steel, [0, .43, 0], [0, 0, 0], .03);
    const inside = add(ov, new THREE.BoxGeometry(.62, .46, .05), new THREE.MeshStandardMaterial({ color: '#7c2d12', emissive: '#f97316', emissiveIntensity: 1.2 }), [0, .42, .26], [0, 0, 0], null, false); inside.userData.keep = true;
    const door = group(ov, [0, .12, .31]); box(door, .72, .6, .04, steel, [0, .3, 0], [0, 0, 0], .02);
    add(door, new THREE.PlaneGeometry(.52, .34), phy('#1f2937', { transparent: true, opacity: .45, roughness: .05 }), [0, .32, .022], [0, 0, 0], null, false);
    box(door, .5, .03, .03, phy('#e5e7eb', { metalness: 1, roughness: .2 }), [0, .56, .05], [0, 0, 0], .01);
    for (let i = 0; i < 4; i++) add(ov, new THREE.CylinderGeometry(.025, .025, .03, 14), std('#111827'), [-.27 + i * .18, .78, .31], [Math.PI / 2, 0, 0]);
    const ovenL = new THREE.PointLight('#fb923c', 1.2, 2, 1.6); ovenL.position.set(1.5, .5, -2.6); sc.add(ovenL);
    const kettle = group(sc, [2.6, .91, -3.15]); add(kettle, new THREE.SphereGeometry(.14, 24, 16), phy('#ef4444', { roughness: .25, clearcoat: 1 }), [0, .12, 0], [0, 0, 0], [1, .85, 1]);
    add(kettle, new THREE.CylinderGeometry(.018, .03, .16, 10), phy('#ef4444', { clearcoat: 1 }), [.15, .14, 0], [0, 0, -1.0]); add(kettle, new THREE.TorusGeometry(.08, .014, 8, 20, Math.PI), std('#111827'), [0, .24, 0]);
    const jet = puffs(sc, 14, '#ffffff', .1);
    wallClock(sc, [.4, 2.5, -3.45], 4, 0, .22); plant(sc, [3.6, .91, -3.2], .6);
    add(sc, new THREE.PlaneGeometry(.66, .9), std('#ffffff', { map: posterTex('food'), roughness: .7 }), [-4.42, 1.8, -1.0], [0, Math.PI / 2, 0]);
    // table, plates, tea cup
    box(sc, 1.6, .07, .9, std('#ffffff', { map: woodTex('#e7c79a', [1, 1]), roughness: .45 }), [.4, .76, -.6], [0, 0, 0], .03);
    for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.03, .03, .76, 8), std('#a16207'), [.4 + s * .7, .38, -.6 + q * .38]);
    add(sc, new THREE.PlaneGeometry(1.4, .75), std('#ffffff', { map: tex(256, 128, x => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fecdd3' : '#ffffff'; x.fillRect(i * 32, j * 32, 32, 32); } }), roughness: .9 }), [.4, .797, -.6], [-Math.PI / 2, 0, 0], null, false);
    const cup = group(sc, [.4, .8, -.3]); add(cup, new THREE.CylinderGeometry(.1, .08, .012, 28), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, .006, 0]);
    add(cup, new THREE.LatheGeometry(L2([[0, .012], [.035, .012], [.05, .04], [.055, .09], [.053, .09]]), 28), phy('#f472b6', { clearcoat: 1, roughness: .2, side: THREE.DoubleSide }), [0, 0, 0]);
    add(cup, new THREE.TorusGeometry(.022, .007, 8, 16, Math.PI), phy('#f472b6', { clearcoat: 1 }), [.058, .055, 0], [0, 0, -Math.PI / 2]);
    add(cup, new THREE.CircleGeometry(.05, 24), phy('#92400e', { roughness: .05, clearcoat: 1 }), [0, .08, 0], [-Math.PI / 2, 0, 0], null, false);
    const steam = puffs(sc, 12, '#ffffff', .07);
    const pie = cherryPie(); sc.add(pie); pie.traverse(o => o.isMesh && (o.userData.keep = true)); const pieSteam = puffs(sc, 12, '#ffffff', .1);
    // people + puppy
    const max = kid(sc, 'max', [.3, 0, .18], 2.5), mum = kid(sc, 'mum', [1.15, 0, -2.1], -.35);
    const dog = createDog(); sc.add(dog.root); const DH = [1.55, 0, .2]; dog.reset(DH, -.4);
    let mode = 'pie', tea = 1, whistle = 0, pieHot = 0, ouch = 0;
    mergeStatic(sc);
    const PIE_IN = V(1.5, .3, -3.05), PIE_TABLE = V(.55, .8, -.7);
    return { scene: sc, exposure: .95, bloom: { strength: .4, radius: .55, threshold: 1.2 }, grade: { vig: .3, tint: '#fff8f2', sat: 1.12 },
      cams: { pie: { pos: V(1.6, 1.65, 3.4), tgt: V(.75, 1.05, -1.3), fov: 42, shift: .17 }, tea: { pos: V(1.35, 1.45, 2.7), tgt: V(.55, 1.0, -.6), fov: 40, shift: .17 }, cover: { pos: V(1.6, 1.7, 3.8), tgt: V(.6, 1.2, -1.4), fov: 44, shift: .12 } },
      mode(m) { if (m === 'pie' || m === 'tea') mode = m; const g = G(); g && [pie.position, pie.rotation, door.rotation].forEach(o => g.killTweensOf(o));
        door.rotation.x = 0; pie.visible = mode === 'pie'; pie.position.copy(PIE_IN); pie.scale.setScalar(.8); pie.rotation.set(0, 0, 0); pieHot = 0;
        cup.visible = mode === 'tea'; tea = mode === 'tea' ? 1 : 0; whistle = 0; ouch = 0;
        dog.reset(DH, -.4); dog.root.visible = mode === 'pie'; max.setPose('rest'); max.expr('happy'); max.lookAt(mode === 'pie' ? mum.head : cup); mum.lookAt(max.head); },
      update(dt, t) { max.update(dt, t); mum.update(dt, t); if (dog.root.visible) dog.update(dt);
        ovenL.intensity = 1.2 + .3 * Math.sin(t * 5) * Math.sin(t * 2.1) + (door.rotation.x > .2 ? 2 : 0);
        steam.forEach(q => { const f = (t * .4 + q.o) % 1; q.s.position.set(.4 + Math.sin(t + q.o * 9) * .03 * (1 + ouch * 3), .9 + f * .45, -.3 + Math.cos(t * .7 + q.o * 5) * .03); q.s.material.opacity = tea ? Math.sin(f * Math.PI) * (.5 + ouch * .4) : 0; q.s.scale.setScalar(.06 + f * .14 * (1 + ouch)); });
        pieSteam.forEach(q => { const f = (t * .35 + q.o) % 1; q.s.position.set(pie.position.x + Math.sin(t + q.o * 9) * .08, pie.position.y + .15 + f * .55, pie.position.z + Math.cos(t * .7 + q.o * 5) * .06); q.s.material.opacity = pieHot ? Math.sin(f * Math.PI) * .55 : 0; q.s.scale.setScalar(.08 + f * .2); });
        jet.forEach(q => { const f = (t * 1.5 + q.o) % 1; q.s.position.set(2.79 + f * .5, 1.13 + f * .25, -3.15 + Math.sin(t * 9 + q.o * 6) * .03); q.s.material.opacity = whistle ? Math.sin(f * Math.PI) * .7 : 0; q.s.scale.setScalar(.05 + f * .18); });
        if (whistle) kettle.rotation.z = Math.sin(t * 40) * .03; else kettle.rotation.z = 0; },
      talk(w, s) { mode === 'pie' ? (w === 'A' ? mum : max).say(s) : (w === 'A' ? max : mum).say(s); },
      react() { const g = G(); if (!g) return;
        if (mode === 'pie') { mum.lookAt(V(1.5, .5, -3)); g.to(door.rotation, { x: 1.4, duration: .5, ease: 'back.out(1.5)', delay: .2 });
          setTimeout(() => { pieHot = 1; arc(pie, PIE_TABLE, .7, .9, () => { mum.lookAt(max.head); mum.act('nod'); max.expr('big'); max.act('cheer', { jumps: 1 }); }, 0); g.to(pie.scale, { x: 1, y: 1, z: 1, duration: .9 }); g.to(pie.rotation, { y: Math.PI * 2, duration: .9 }); }, 800);
          setTimeout(() => { max.lookAt(pie); dog.wag(true); dog.runTo(1.05, -.02, .5, () => { dog.face(.55, -.7); dog.beg(true); dog.bark(2); }); }, 1900);
          setTimeout(() => { g.to(door.rotation, { x: 0, duration: .4 }); mum.act('laugh'); }, 3300); setTimeout(() => { dog.beg(false); dog.bark(1); }, 4600); }
        else { whistle = 1; max.lookAt(cup); max.setPose({ armR: [-1.1, .2, -.1], elbowR: [-.4, 0, 0] }, .5);
          setTimeout(() => { ouch = 1; max.expr('surprised'); max.act('jump'); max.setPose({ armR: [-2.4, 0, -.4], elbowR: [-.6, 0, 0] }, .15); }, 900);
          setTimeout(() => { mum.act('refuse'); g.to(max.bones.elbowR.rotation, { z: -.6, duration: .08, yoyo: true, repeat: 7 }); }, 1250);
          setTimeout(() => { max.setPose('rest', .4); max.say(1); ouch = 2; }, 2600); setTimeout(() => { ouch = 0; whistle = 0; max.expr('happy'); max.act('laugh'); }, 4000); } },
      wrong() { max.act('think'); }
    };
  }
};
