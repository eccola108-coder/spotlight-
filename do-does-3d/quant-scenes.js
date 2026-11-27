/* much / many / a lot of — funny 3D sets. New: kitchen table (chocolate, sugar, beans, honey, jam).
   Reused + extended: corner shop (potatoes rain), homework desk (book tower), camp (sausages). */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { SHOP_SCENES } from './shop-scenes.js';
import { MATCH_SCENES } from './match-scenes.js';
import { STORY_SCENES } from './story-scenes.js';
import { mergeStatic, LOW } from './quality.js';
import { makeSpoon } from './rig.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, posterTex, std, phy, emis, add, box, group, kid, roomShell, windowFrame, curtain, backdrop, plant, wallClock } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const rnd = (a, b) => a + Math.random() * (b - a);
function lumpy(r, seed) { const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .1 * Math.sin(v.x * 60 + seed) * Math.cos(v.y * 50 + seed * 2)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
const wrap = (builder, extra) => world => { const S = builder(world); extra(S, world); return S; };

/* a little teddy bear */
function teddy() { const g = new THREE.Group(), fur = phy('#b4682e', { roughness: .95, sheen: 1, sheenColor: new THREE.Color('#fcd34d') }), lt = phy('#f3c58c', { roughness: .9 });
  add(g, new THREE.SphereGeometry(.13, 20, 16), fur, [0, .14, 0], [0, 0, 0], [1, 1.1, .9]); add(g, new THREE.SphereGeometry(.07, 16, 12), lt, [0, .13, .08], [0, 0, 0], [1, 1.2, .5]);
  const head = group(g, [0, .33, 0]); add(head, new THREE.SphereGeometry(.105, 20, 16), fur, [0, 0, 0]); add(head, new THREE.SphereGeometry(.045, 14, 10), lt, [0, -.025, .085], [0, 0, 0], [1.2, .9, .8]);
  add(head, new THREE.SphereGeometry(.016, 10, 8), std('#1f130d', { roughness: .3 }), [0, -.01, .125]);
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.035, 12, 8), fur, [s * .08, .08, 0]); add(head, new THREE.SphereGeometry(.013, 10, 8), std('#111', { roughness: .2 }), [s * .04, .025, .095]);
    add(g, new THREE.CapsuleGeometry(.035, .07, 4, 10), fur, [s * .13, .17, .03], [0, 0, s * .9]); add(g, new THREE.CapsuleGeometry(.04, .06, 4, 10), fur, [s * .07, .03, .08], [Math.PI / 2, 0, 0]); }
  const smear = add(head, new THREE.SphereGeometry(.03, 12, 8), phy('#f59e0b', { roughness: .05, clearcoat: 1, transparent: true, opacity: .9 }), [.03, -.06, .1], [0, 0, 0], [1.5, .6, .5], false);
  g.userData.head = head; g.userData.smear = smear; return g; }

export const QUANT_SCENES = {
  stage: SCENES.stage,

  /* 1. potatoes — it starts raining potatoes onto the counter */
  shop: wrap(SHOP_SCENES.shop, (S) => {
    const pm = std('#c9a063', { roughness: .85 }), pots = [];
    for (let i = 0; i < (LOW ? 26 : 40); i++) { const m = new THREE.Mesh(lumpy(.04 + Math.random() * .018, i), pm); m.scale.set(1.35, .95, 1); m.castShadow = true; m.visible = false; S.scene.add(m); pots.push({ m, v: new THREE.Vector3(), rest: false }); }
    let rain = 0; const base = S.update.bind(S);
    S.update = (dt, t) => { base(dt, t); if (!rain) return; pots.forEach(p => { if (p.rest) return; p.v.y -= 9.8 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 4;
      const floorY = 1.11 + p.h; if (p.m.position.y < floorY && Math.abs(p.m.position.x - 1.75) < .42 && Math.abs(p.m.position.z + .9) < 1.1) { p.m.position.y = floorY; if (Math.abs(p.v.y) > .6) p.v.y *= -.35; else { p.v.set(0, 0, 0); p.rest = true; } }
      if (p.m.position.y < .04) { p.m.position.y = .04; p.rest = true; } }); };
    S.react = () => { S.buy && S.buy(2); rain = 1; pots.forEach((p, i) => { p.m.visible = true; p.rest = false; p.h = Math.random() * .25; p.m.position.set(1.75 + rnd(-.3, .3), 2.6 + i * .07, -.9 + rnd(-.5, .5)); p.v.set(rnd(-.2, .2), 0, rnd(-.2, .2)); }); };
    const baseMode = S.mode.bind(S); S.mode = m => { baseMode(m); rain = 0; pots.forEach(p => p.m.visible = false); };
  }),

  /* 2. books — a wobbly tower grows to the ceiling */
  homework: wrap(MATCH_SCENES.homework, (S) => {
    const cols = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6', '#ec4899'], books = [];
    for (let i = 0; i < 26; i++) { const m = box(S.scene, .3 + Math.random() * .06, .055, .22, std(cols[i % 8], { roughness: .6 }), [1.55, -1, -1.85], [0, (Math.random() - .5) * .4, 0], .01); m.visible = false; books.push(m); }
    let wob = 0; const base = S.update.bind(S);
    S.update = (dt, t) => { base(dt, t); if (wob) books.forEach((b, i) => { b.rotation.z = Math.sin(t * 3) * .004 * i; b.position.x = 1.55 + Math.sin(t * 3) * .0025 * i * i * .1; }); };
    S.react = () => { const g = G(); wob = 0; books.forEach((b, i) => { b.visible = true; b.position.set(1.55, 3.4, -1.85); g && g.to(b.position, { y: .83 + i * .056, duration: .4, delay: i * .09, ease: 'bounce.out' }); }); setTimeout(() => wob = 1, 26 * 90 + 400); };
    const baseMode = S.mode ? S.mode.bind(S) : () => {}; S.mode = m => { baseMode(m); wob = 0; books.forEach(b => { G() && G().killTweensOf(b.position); b.visible = false; }); };
  }),

  /* 8. sausages for the picnic — one sad sausage… then a sausage party */
  camp: wrap(STORY_SCENES.camp, (S) => {
    const fire = V(-.3, 0, -.9), stickM = std('#7c4a2a', { roughness: .9 }), sausM = phy('#b4532a', { roughness: .4, clearcoat: .6 }), sticks = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, g = group(S.scene, [fire.x + Math.cos(a) * .85, .05, fire.z + Math.sin(a) * .85]); g.lookAt(fire.x, .05, fire.z);
      add(g, new THREE.CylinderGeometry(.008, .01, .8, 6), stickM, [0, .2, .33], [Math.PI / 2 - .5, 0, 0]);
      const s = add(g, new THREE.CapsuleGeometry(.04, .16, 6, 12), sausM, [0, .37, .62], [Math.PI / 2 - .5, 0, 0]); s.userData.keep = true; g.visible = i === 0; sticks.push({ g, s }); }
    S.react = () => { const g = G(); sticks.forEach((st, i) => { if (!i) return; st.g.visible = true; g && g.fromTo(st.g.scale, { x: .01, y: .01, z: .01 }, { x: 1, y: 1, z: 1, duration: .4, delay: i * .12, ease: 'back.out(2.5)' }); }); };
    const base = S.update.bind(S); S.update = (dt, t) => { base(dt, t); sticks.forEach((st, i) => st.s.material.emissive && (st.s.rotation.z = Math.sin(t * 2 + i) * .3)); };
    S.mode = () => sticks.forEach((st, i) => { st.g.visible = i === 0; st.g.scale.set(1, 1, 1); });
    S.cams.task = { pos: V(1.1, 1.45, 2.9), tgt: V(-.4, .55, -1.0), fov: 42, shift: .17 };
  }),

  /* 3–7. the kitchen table */
  kitchen(world) {
    setSeed(501); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: tileTex('#fef9c3', '#fffbeb', 10, [8, 3]), floor: woodTex('#b98457', [3, 3]), holes: [[-1.6, 1.85, 1.6, 1.3]], sideWall: '#fde68a' });
    windowFrame(sc, -1.6, 1.85, 1.6, 1.3, -3.57); backdrop(sc, 'day', [-1.6, 1.8, -8], 12, 6, 1.7);
    curtain(sc, .7, 2.2, '#86efac', [-2.7, 1.9, -3.36]); curtain(sc, .7, 2.2, '#86efac', [-.5, 1.9, -3.36]);
    H.sunLight(sc, '#fff1d6', 3.6, V(-4, 6, -9), V(0, .7, -1), 6); sc.add(new THREE.HemisphereLight('#ffffff', '#b08158', .55));
    const pl = new THREE.PointLight('#ffe2b0', 3, 4, 1.5); pl.position.set(0, 2.2, -.8); sc.add(pl);
    const cab = std('#60a5fa', { roughness: .45 }); for (let i = 0; i < 4; i++) { box(sc, .66, .85, .6, cab, [1.2 + i * .7, .43, -3.2], [0, 0, 0], .03); box(sc, .66, .7, .38, cab, [1.2 + i * .7, 2.4, -3.3], [0, 0, 0], .03); }
    box(sc, 2.85, .06, .64, phy('#f5f5f4', { roughness: .25, clearcoat: .6 }), [2.25, .88, -3.2]); wallClock(sc, [.6, 2.55, -3.45], 4, 0, .22); plant(sc, [3.4, .91, -3.2], .6);
    add(sc, new THREE.PlaneGeometry(.66, .9), std('#ffffff', { map: posterTex('food'), roughness: .7 }), [-4.42, 1.8, -1.2], [0, Math.PI / 2, 0]);
    // table
    box(sc, 1.9, .07, 1.05, std('#ffffff', { map: woodTex('#e7c79a', [1, 1]), roughness: .45 }), [0, .76, -.8], [0, 0, 0], .03);
    for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.035, .03, .76, 10), std('#a16207'), [s * .85, .38, -.8 + q * .42]);
    add(sc, new THREE.PlaneGeometry(1.6, .8), std('#ffffff', { map: tex(256, 128, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fecaca' : '#ffffff'; x.fillRect(i * 32, j * 32, 32, 32); } }), roughness: .9 }), [0, .797, -.8], [-Math.PI / 2, 0, 0], null, false);
    for (const x of [-.45, .45]) { const ch = group(sc, [x, 0, -1.5]); box(ch, .5, .06, .45, std('#ef4444'), [0, .46, 0], [0, 0, 0], .03); box(ch, .5, .5, .06, std('#ef4444'), [0, .74, -.22], [0, 0, 0], .03); }
    const sam = kid(sc, 'sam', [-.45, .49 - .52 + .12, -1.45], 0, 'sitHands'), zoe = kid(sc, 'zoe', [.45, .49 - .52 + .12, -1.45], 0, 'sitHands');
    const mum = kid(sc, 'mum', [1.55, 0, -1.2], -.6); mum.lookAt(zoe.head);
    const T = .8, props = {};
    /* chocolate: two bars… then an avalanche */
    { const g = group(sc, [0, T, -.7]); props.chocolate = g; const wt = tex(256, 128, (x) => { x.fillStyle = '#7c3aed'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fde68a'; x.font = 'bold 54px sans-serif'; x.fillText('CHOCO', 30, 82); });
      const wm = std('#ffffff', { map: wt, roughness: .5 }), choc = phy('#5b2a12', { roughness: .35, clearcoat: .4 });
      const bars = []; for (let i = 0; i < 18; i++) { const b = group(g, [0, 0, 0]); box(b, .22, .025, .1, i % 3 ? wm : choc, [0, .013, 0], [0, 0, 0], .006); b.userData.home = [i < 2 ? (i - .5) * .3 : rnd(-.35, .35), i < 2 ? 0 : .02 + (i % 6) * .022, i < 2 ? 0 : rnd(-.25, .2), rnd(-1, 1)]; bars.push(b); }
      g.userData.reset = () => bars.forEach((b, i) => { b.visible = i < 2; const h = b.userData.home; b.position.set(h[0], i < 2 ? 0 : 2, h[2]); b.rotation.set(0, h[3], 0); });
      g.userData.react = () => bars.forEach((b, i) => { if (i < 2) return; b.visible = true; const h = b.userData.home; G() && G().to(b.position, { y: h[1], duration: .55, delay: (i - 2) * .07, ease: 'bounce.out' }); G() && G().to(b.rotation, { x: rnd(-.2, .2), duration: .55, delay: (i - 2) * .07 }); }); }
    /* sugar: cube after cube after cube… */
    { const g = group(sc, [.15, T, -.6]); props.sugar = g;
      add(g, new THREE.CylinderGeometry(.13, .1, .015, 32), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, .008, 0]);
      add(g, new THREE.LatheGeometry(L2([[0, .015], [.045, .015], [.06, .04], [.07, .1], [.072, .11]]), 32), phy('#f472b6', { clearcoat: 1, roughness: .2, side: THREE.DoubleSide }), [0, 0, 0]);
      add(g, new THREE.TorusGeometry(.03, .008, 8, 16, Math.PI), phy('#f472b6', { clearcoat: 1 }), [.075, .065, 0], [0, 0, -Math.PI / 2]);
      const tea = add(g, new THREE.CircleGeometry(.066, 28), phy('#92400e', { roughness: .05, clearcoat: 1 }), [0, .1, 0], [-Math.PI / 2, 0, 0], null, false); tea.userData.keep = true;
      const bowl = group(g, [-.38, 0, .05]); add(bowl, new THREE.LatheGeometry(L2([[0, 0], [.06, 0], [.09, .05], [.095, .08]]), 28), phy('#38bdf8', { clearcoat: 1, roughness: .2, side: THREE.DoubleSide }), [0, 0, 0]);
      const cubes = []; for (let i = 0; i < 14; i++) { const c = box(g, .028, .028, .028, std('#ffffff', { roughness: .9 }), [0, 0, 0], [0, 0, 0], .003); c.userData.keep = true; cubes.push(c); }
      g.userData.reset = () => { tea.position.y = .1; cubes.forEach((c, i) => { G() && G().killTweensOf(c.position); c.visible = true; c.position.set(-.38 + (i % 4 - 1.5) * .03, .06 + (i / 4 | 0) * .028, .05 + (i % 2) * .02); }); };
      g.userData.react = () => { const gg = G(); if (!gg) return; cubes.forEach((c, i) => gg.timeline({ delay: .2 + i * .16 }).to(c.position, { x: -.19, y: .34, z: .03, duration: .15, ease: 'power1.out' }).to(c.position, { x: rnd(-.02, .02), y: .11 + Math.min(i, 9) * .012, z: rnd(-.02, .02), duration: .15, ease: 'power1.in' })
          .call(() => { tea.position.y = Math.min(.112, .1 + i * .002); }));
        setTimeout(() => { zoe.expr('surprised'); mum.act('think'); }, 1600); setTimeout(() => { zoe.expr('big'); zoe.act('cheer', { jumps: 0 }); }, 2700); }; }
    /* beans: a huge salad… with three lonely beans */
    { const g = group(sc, [0, T, -.65]); props.beans = g; add(g, new THREE.LatheGeometry(L2([[0, 0], [.12, 0], [.24, .08], [.27, .14], [.265, .14]]), 40), phy('#ffffff', { clearcoat: 1, roughness: .15, side: THREE.DoubleSide }), [0, 0, 0]);
      const lettuce = std('#4ade80', { roughness: .6, side: THREE.DoubleSide }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; add(g, new THREE.SphereGeometry(.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lettuce, [Math.cos(a) * .13, .1 + (i % 3) * .02, Math.sin(a) * .13], [rnd(-.6, .6), a, rnd(-.6, .6)], [1, .35, .8]); }
      for (let i = 0; i < 7; i++) add(g, new THREE.SphereGeometry(.03, 12, 10), phy('#ef4444', { clearcoat: 1, roughness: .2 }), [Math.cos(i * 2) * .1, .16, Math.sin(i * 2) * .1]);
      for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(.03, .03, .01, 16), std('#bbf7d0', { roughness: .5 }), [Math.cos(i * 1.3) * .14, .17, Math.sin(i * 1.3) * .08], [rnd(-.4, .4), 0, rnd(-.4, .4)]);
      const beans = []; for (let i = 0; i < 3; i++) { const b = add(g, new THREE.CapsuleGeometry(.011, .012, 4, 8), phy('#c2410c', { roughness: .3, clearcoat: .6 }), [-.05 + i * .05, .2, .02], [0, 0, Math.PI / 2]); b.userData.keep = true; beans.push(b); }
      const lupa = group(g, [.4, 0, .1]); add(lupa, new THREE.TorusGeometry(.06, .01, 8, 24), std('#111827'), [0, .07, 0], [Math.PI / 2, 0, 0]); add(lupa, new THREE.CircleGeometry(.06, 24), phy('#e0f2fe', { transparent: true, opacity: .4, roughness: 0 }), [0, .07, 0], [-Math.PI / 2, 0, 0]); box(lupa, .1, .02, .02, std('#7c2d12'), [.1, .07, 0], [0, 0, 0], .005);
      g.userData.reset = () => beans.forEach((b, i) => b.position.set(-.05 + i * .05, .2, .02));
      g.userData.react = () => { sam.act('think'); setTimeout(() => { beans.forEach((b, i) => G() && G().to(b.position, { y: .32, duration: .2, yoyo: true, repeat: 3, delay: i * .1, ease: 'power1.out' })); sam.act('shake'); zoe.act('laugh'); }, 900); }; }
    /* honey: the jar is empty… and the teddy looks guilty */
    { const g = group(sc, [-.05, T, -.6]); props.honey = g;
      add(g, new THREE.LatheGeometry(L2([[0, 0], [.07, 0], [.085, .03], [.085, .16], [.07, .18], [.065, .19]]), 32), phy('#ffffff', { transparent: true, opacity: .15, roughness: .02, clearcoat: 1, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
      const honey = add(g, new THREE.CylinderGeometry(.08, .08, .15, 28), phy('#f59e0b', { roughness: .05, clearcoat: 1, transparent: true, opacity: .92, emissive: '#7c3a00', emissiveIntensity: .3 }), [0, .078, 0]); honey.userData.keep = true;
      add(g, new THREE.CylinderGeometry(.075, .075, .025, 28), phy('#facc15', { metalness: .5, roughness: .3 }), [.22, .012, .05], [.3, 0, 1.2]);
      add(g, new THREE.CylinderGeometry(.086, .086, .05, 32, 1, true), std('#ffffff', { map: textTex(['HONEY'], { w: 512, h: 128, bg: '#fef3c7', ink: '#b45309', font: 'bold 90px sans-serif', frame: null }) }), [0, .09, 0]);
      const dipper = group(g, [.06, .14, .03], [0, 0, -.5]); add(dipper, new THREE.CylinderGeometry(.006, .006, .18), std('#a16207'), [0, .08, 0]); for (let i = 0; i < 4; i++) add(dipper, new THREE.TorusGeometry(.016 - i * .002, .004, 6, 14), std('#a16207'), [0, -.01 + i * .008, 0], [Math.PI / 2, 0, 0]);
      const bear = teddy(); bear.position.set(.34, 0, -.05); bear.rotation.y = -.5; g.add(bear); bear.traverse(o => o.isMesh && (o.userData.keep = true));
      g.userData.reset = () => { honey.scale.y = 1; honey.position.y = .078; bear.rotation.z = 0; bear.userData.smear.visible = false; };
      g.userData.react = () => { const gg = G(); if (!gg) return; gg.to(honey.scale, { y: .04, duration: 1.4, ease: 'power2.in' }); gg.to(honey.position, { y: .006, duration: 1.4, ease: 'power2.in' });
        setTimeout(() => { bear.userData.smear.visible = true; gg.to(bear.rotation, { z: .25, duration: .25, yoyo: true, repeat: 5 }); sam.act('laugh'); zoe.act('point'); mum.act('think'); }, 1400); }; }
    /* apple jam: one tiny jar, scraped clean */
    { const g = group(sc, [.25, T, -.6]); props.jam = g;
      add(g, new THREE.LatheGeometry(L2([[0, 0], [.03, 0], [.035, .01], [.035, .05], [.03, .06]]), 24), phy('#ffffff', { transparent: true, opacity: .2, roughness: .02, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
      const jam = add(g, new THREE.CylinderGeometry(.031, .031, .008, 20), phy('#d97706', { roughness: .1, clearcoat: 1 }), [0, .006, 0]); jam.userData.keep = true;
      add(g, new THREE.CylinderGeometry(.036, .036, .02, 24, 1, true), std('#ffffff', { map: textTex(['apple'], { w: 256, h: 80, bg: '#dcfce7', ink: '#15803d', font: 'bold 56px sans-serif', frame: null }) }), [0, .03, 0]);
      add(g, new THREE.CylinderGeometry(.038, .038, .012, 24), std('#16a34a'), [.1, .006, .03]);
      const bread = box(g, .14, .02, .12, std('#f3d29b', { roughness: .85 }), [-.25, .01, .05], [0, .3, 0], .02); box(g, .16, .028, .14, std('#c2803c', { roughness: .8 }), [-.25, .005, .05], [0, .3, 0], .03);
      const smear = add(g, new THREE.CircleGeometry(.012, 12), std('#d97706'), [-.25, .022, .05], [-Math.PI / 2, 0, 0], null, false); smear.userData.keep = true;
      g.userData.reset = () => { jam.visible = true; smear.scale.setScalar(1); };
      g.userData.react = () => { zoe.act('eat', { times: 2 }); setTimeout(() => { jam.visible = false; zoe.expr('sad'); sam.act('shake'); }, 1800); setTimeout(() => zoe.expr('happy'), 3600); }; }
    const spoon = zoe.attach(makeSpoon(), 'R', [0, -.07, .03], [1.2, 0, 0]);
    let mode = 'chocolate';
    mergeStatic(sc);
    return { scene: sc, exposure: .95, bloom: { strength: .35, radius: .5, threshold: 1.3 }, grade: { vig: .3, tint: '#fffaf0', sat: 1.14 },
      cams: { task: { pos: V(1.0, 1.5, 1.55), tgt: V(.05, .95, -.85), fov: 40, shift: .17 }, cover: { pos: V(.8, 1.6, 2.4), tgt: V(-.2, 1.1, -1.0), fov: 42, shift: .12 } },
      mode(m) { if (props[m]) mode = m; for (const k in props) { props[k].visible = k === mode; props[k].userData.reset(); } zoe.expr('happy'); sam.expr('happy');
        sam.lookAt(props[mode].children[0]); zoe.lookAt(props[mode].children[0]); },
      update(dt, t) { sam.update(dt, t); zoe.update(dt, t); mum.update(dt, t); },
      talk(w, s) { zoe.say(s); },
      react() { props[mode].userData.react(); if (mode === 'chocolate') setTimeout(() => { sam.act('cheer', { jumps: 0 }); zoe.act('cheer', { jumps: 0 }); }, 700); },
      wrong() { sam.act('think'); }
    };
  }
};
