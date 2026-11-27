/* may / have to / can (Spotlight 4, workbook ex. 10) — funny lit sets.
   Reused + extended: classroom (magic school uniforms), home window (snow), dining (salt slides across).
   New: kitchen island (the brother and a tower of dishes), hallway in a thunderstorm. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { MAY_SCENES } from './may-scenes.js';
import { MAY2_SCENES } from './may2-scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, posterTex, std, phy, emis, add, box, group, kid, roomShell, windowFrame, curtain, backdrop, plant, lamp, wallClock } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = (builder, extra) => world => { const S = builder(world); extra(S, world); return S; };
function door(parent, p, color) { const g = group(parent, p); const frame = std('#f8fafc', { roughness: .4 });
  box(g, .08, 2.15, .14, frame, [-.5, 1.075, 0]); box(g, .08, 2.15, .14, frame, [.5, 1.075, 0]); box(g, 1.08, .08, .14, frame, [0, 2.17, 0]);
  const hinge = group(g, [-.46, 0, .02]); box(hinge, .92, 2.08, .05, std(color, { roughness: .55 }), [.46, 1.04, 0], [0, 0, 0], .02);
  for (const y of [.55, 1.45]) box(hinge, .7, .62, .02, std(new THREE.Color(color).multiplyScalar(.85).getHex(), { roughness: .6 }), [.46, y, .03], [0, 0, 0], .01);
  add(hinge, new THREE.SphereGeometry(.035, 12, 8), phy('#fbbf24', { metalness: 1, roughness: .2 }), [.82, 1.02, .06]); return { g, hinge }; }

export const MODAL_SCENES = {
  stage: SCENES.stage,
  home: MAY2_SCENES.home,

  /* 1. We have to wear a school uniform — the girls spin and their clothes turn into a uniform */
  classroom: wrap(MAY2_SCENES.classroom, (S) => {
    const navy = new THREE.Color('#1e3a8a'), saved = [];
    S.kids.forEach(k => { const top = new THREE.Color(k.cfg.top); k.root.traverse(o => { if (o.isMesh && o.material && o.material.color && !o.material.map && o.material.color.getHex() === top.getHex()) saved.push({ m: o.material, c: o.material.color.clone() }); });
      const tie = group(k.bones.chest, [0, .14, .125]); add(tie, new THREE.BoxGeometry(.05, .03, .02), std('#dc2626'), [0, .03, 0], [0, 0, 0], null, false);
      add(tie, new THREE.ConeGeometry(.035, .14, 4), std('#dc2626'), [0, -.06, 0], [Math.PI, Math.PI / 4, 0], null, false); tie.scale.setScalar(0); k.userData = { tie }; });
    const tag = add(S.scene, new THREE.PlaneGeometry(1.4, .4), std('#ffffff', { map: textTex(['SCHOOL UNIFORM'], { w: 768, h: 220, bg: '#1e3a8a', ink: '#fde047', font: 'bold 80px sans-serif', frame: '#fde047' }) }), [-1.85, 2.75, -3.4], [0, 0, 0], null, false);
    S.cams.uniform = { pos: V(.4, 1.55, 2.5), tgt: V(-1.8, 1.0, -1.6), fov: 42, shift: .17 };
    const baseMode = S.mode.bind(S);
    S.mode = m => { baseMode(m); saved.forEach(s => s.m.color.copy(s.c)); S.kids.forEach(k => { k.userData.tie.scale.setScalar(0); k.root.rotation.y = 0; k.lookAt(S.teacher.head); }); };
    S.react = () => { const g = G(); if (!g) { saved.forEach(s => s.m.color.copy(navy)); return; }
      S.kids.forEach((k, i) => { g.timeline({ delay: .3 + i * .35 }).to(k.root.rotation, { y: Math.PI * 2, duration: .9, ease: 'power2.inOut' })
        .call(() => { saved.forEach(s => s.m.color.copy(navy)); }, null, .45).to(k.userData.tie.scale, { x: 1, y: 1, z: 1, duration: .4, ease: 'back.out(3)' }, .5)
        .call(() => { k.root.rotation.y = 0; k.expr('big'); k.act('cheer', { jumps: 0 }); }); });
      setTimeout(() => { S.teacher.act('clap'); }, 1800); setTimeout(() => S.kids.forEach(k => k.expr('happy')), 3600); };
    S.wrong = () => S.kids[0].act('think');
  }),

  /* 5. Can you pass me the salt, please? — the salt slides across the table */
  dining: wrap(MAY_SCENES.dining, (S) => {
    const salt = group(S.scene, [-.15, .8, -.75]); add(salt, new THREE.CylinderGeometry(.03, .035, .1, 20), phy('#ffffff', { transparent: true, opacity: .75, roughness: .05, clearcoat: 1 }), [0, .05, 0]);
    add(salt, new THREE.CylinderGeometry(.027, .032, .07, 20), std('#ffffff', { roughness: .9 }), [0, .038, 0]); add(salt, new THREE.SphereGeometry(.031, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), phy('#d1d5db', { metalness: 1, roughness: .2 }), [0, .1, 0]);
    add(salt, new THREE.PlaneGeometry(.04, .03), std('#ffffff', { map: textTex(['S'], { w: 64, h: 48, bg: '#1d4ed8', font: 'bold 40px sans-serif', frame: null }) }), [0, .05, .036], [0, 0, 0], null, false);
    const puff = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.05); S.scene.add(s); puff.push(s); }
    const baseMode = S.mode.bind(S), baseUp = S.update.bind(S);
    let pt = -1; S.update = (dt, t) => { baseUp(dt, t); if (pt >= 0) { pt += dt; puff.forEach((s, i) => { const a = i / 14 * 6.28; s.position.set(salt.position.x + Math.cos(a) * pt * .3, salt.position.y + .15 + pt * .4 - pt * pt * .6, salt.position.z + Math.sin(a) * pt * .3); s.material.opacity = Math.max(0, .8 - pt); }); if (pt > 1) pt = -1; } };
    S.mode = m => { baseMode(m); salt.visible = m === 'salt'; salt.position.set(-.15, .8, -.75); salt.rotation.set(0, 0, 0); S.mum.lookAt(salt); };
    S.react = () => { const g = G(); if (!g) return; S.tom.act('point'); S.tom.lookAt(salt);
      g.timeline({ delay: .5 }).to(salt.position, { x: .75, z: -1.25, duration: 1.1, ease: 'power2.inOut' }).to(salt.rotation, { y: Math.PI * 4, duration: 1.1, ease: 'power2.inOut' }, 0)
        .to(salt.position, { y: 1.05, duration: .2, yoyo: true, repeat: 1, ease: 'power1.out' }).call(() => { pt = 0; S.mum.act('nod'); S.mum.lookAt(S.tom.head); S.tom.lookAt(S.mum.head); })
        .to({}, { duration: .8 }).call(() => { S.tom.act('cheer', { jumps: 0 }); }); };
    S.wrong = () => S.tom.act('think');
  }),

  /* 3. Does your brother have to wash the dishes? — yes… and here come MORE dishes */
  dishes(world) {
    setSeed(701); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .22; sc.background = new THREE.Color('#dbeafe');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: tileTex('#e0f2fe', '#f0f9ff', 10, [8, 3]), floor: tileTex('#fde68a', '#fef3c7', 6, [6, 6]), holes: [[-1.4, 1.85, 1.6, 1.2]], sideWall: '#bae6fd' });
    windowFrame(sc, -1.4, 1.85, 1.6, 1.2, -3.57); backdrop(sc, 'day', [-1.4, 1.8, -8], 12, 6, 1.7);
    H.sunLight(sc, '#fff1d6', 3.4, V(-4, 6, -9), V(.5, .8, -1), 6); sc.add(new THREE.HemisphereLight('#ffffff', '#a37b55', .6));
    const pl = new THREE.PointLight('#fff1d6', 2.5, 5, 1.5); pl.position.set(.6, 2.6, -.4); sc.add(pl);
    const cab = std('#f472b6', { roughness: .45 }); for (let i = 0; i < 4; i++) { box(sc, .66, .85, .6, cab, [1.0 + i * .7, .43, -3.2], [0, 0, 0], .03); box(sc, .66, .7, .38, cab, [1.0 + i * .7, 2.4, -3.3], [0, 0, 0], .03); }
    box(sc, 2.85, .06, .64, phy('#f5f5f4', { roughness: .25, clearcoat: .6 }), [2.05, .88, -3.2]); wallClock(sc, [.2, 2.55, -3.45], 6, 30, .22); plant(sc, [3.3, .91, -3.2], .6);
    // kitchen island with a sink, facing the camera
    box(sc, 1.9, .88, .75, std('#60a5fa', { roughness: .45 }), [.6, .44, -1.0], [0, 0, 0], .04); box(sc, 2.0, .05, .8, phy('#f8fafc', { roughness: .2, clearcoat: .8 }), [.6, .905, -1.0], [0, 0, 0], .02);
    box(sc, .7, .012, .45, phy('#94a3b8', { metalness: .9, roughness: .25 }), [.45, .936, -1.0], [0, 0, 0], .005);
    const foam = []; for (let i = 0; i < 18; i++) { const f = add(sc, new THREE.SphereGeometry(.03 + Math.random() * .03, 10, 8), std('#ffffff', { roughness: .4, transparent: true, opacity: .9 }), [.45 + rnd(-.3, .3), .95, -1.0 + rnd(-.18, .18)], [0, 0, 0], [1, .6, 1], false); f.userData.keep = true; foam.push(f); }
    const tap = group(sc, [.45, .93, -1.32]); const steel = phy('#cbd5e1', { metalness: 1, roughness: .2 }); add(tap, new THREE.CylinderGeometry(.02, .025, .32, 12), steel, [0, .16, 0]); add(tap, new THREE.CylinderGeometry(.016, .016, .18, 12), steel, [0, .31, .08], [Math.PI / 2, 0, 0]);
    // the stack of plates
    const plateM = phy('#ffffff', { clearcoat: 1, roughness: .15 }), rimM = std('#3b82f6'), stack = group(sc, [1.25, .93, -1.0]), plates = [];
    for (let i = 0; i < 26; i++) { const p = group(stack, [0, i * .022, 0]); add(p, new THREE.CylinderGeometry(.14, .11, .016, 28), plateM, [0, .008, 0]); add(p, new THREE.TorusGeometry(.13, .005, 6, 28), rimM, [0, .016, 0], [Math.PI / 2, 0, 0], null, false); p.visible = i < 5; plates.push(p); }
    const bubbles = []; for (let i = 0; i < 16; i++) { const b = add(sc, new THREE.SphereGeometry(.03 + Math.random() * .04, 14, 10), phy('#e0f7ff', { transparent: true, opacity: .45, roughness: .02, clearcoat: 1 }), [0, -5, 0], [0, 0, 0], null, false); b.userData.keep = true; bubbles.push({ b, o: Math.random(), x: rnd(-.3, .3) }); }
    // the brother, washing up
    const leo = kid(sc, 'leo', [.45, 0, -1.65], 0, { armR: [-.9, 0, -.25], elbowR: [-.9, 0, 0], armL: [-.9, 0, .25], elbowL: [-.9, 0, 0] });
    const sponge = new THREE.Group(); box(sponge, .09, .04, .06, std('#facc15', { roughness: .9 }), [0, 0, 0], [0, 0, 0], .01); box(sponge, .09, .012, .06, std('#16a34a', { roughness: .9 }), [0, .026, 0], [0, 0, 0], .004); leo.attach(sponge, 'R', [0, -.08, .03]);
    const max = kid(sc, 'max', [-1.0, 0, -.7], .7); max.lookAt(leo.head); leo.lookAt(max.head);
    let scrub = 1, bub = 0, wob = 0, count = 5;
    mergeStatic(sc);
    return { scene: sc, exposure: .92, bloom: { strength: .35, radius: .5, threshold: 1.3 }, grade: { vig: .3, tint: '#fffaf2', sat: 1.12 },
      cams: { task: { pos: V(2.0, 1.65, 2.6), tgt: V(.75, 1.1, -1.2), fov: 42, shift: .17 } },
      mode() { count = 5; plates.forEach((p, i) => { G() && G().killTweensOf(p.position); p.visible = i < 5; p.position.set(0, i * .022, 0); }); scrub = 1; bub = 0; wob = 0; leo.expr('happy'); leo.lookAt(max.head); },
      update(dt, t) { leo.update(dt, t); max.update(dt, t); if (scrub) { leo.bones.elbowR.rotation.z = Math.sin(t * (scrub > 1 ? 18 : 8)) * .35; }
        foam.forEach((f, i) => f.scale.set(1 + .1 * Math.sin(t * 3 + i), .6, 1 + .1 * Math.cos(t * 3 + i)));
        bubbles.forEach(q => { if (!bub) { q.b.position.y = -5; return; } const f = (t * .35 + q.o) % 1; q.b.position.set(.45 + q.x + Math.sin(t * 2 + q.o * 9) * .08, 1.0 + f * 1.4, -1.0 + f * .4); q.b.scale.setScalar(.6 + f); });
        if (wob) stack.rotation.z = Math.sin(t * 4) * .02 * wob; },
      talk(w, s) { leo.say(s); },
      react() { const g = G(); if (!g) return; leo.lookAt(V(1.25, 1.4, -1.0)); max.act('point');
        plates.forEach((p, i) => { if (i < 5) return; p.visible = true; p.position.set(rnd(-.04, .04), 2.6 + i * .05, rnd(-.04, .04)); g.to(p.position, { y: i * .022, x: rnd(-.015, .015), duration: .45, delay: .4 + (i - 5) * .09, ease: 'bounce.out' }); });
        setTimeout(() => { wob = 1; leo.expr('surprised'); max.act('laugh'); }, 2400); setTimeout(() => { leo.expr('sad'); leo.act('shake'); }, 3200);
        setTimeout(() => { leo.expr('happy'); leo.lookAt(max.head); scrub = 2; bub = 1; }, 4400); },
      wrong() { leo.act('think'); }
    };
  },

  /* 4. May I go out? — No, you may not! (a thunderstorm outside) */
  storm(world) {
    setSeed(702); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .15; sc.background = new THREE.Color('#0f172a');
    roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#fef3c7', 'stripes', [8, 3]), floor: woodTex('#8b5a2b', [3, 3]), holes: [[-1.6, 1.85, 1.6, 1.3]], sideWall: '#fde68a' });
    windowFrame(sc, -1.6, 1.85, 1.6, 1.3, -3.57); curtain(sc, .7, 2.2, '#16a34a', [-2.75, 1.9, -3.36]); curtain(sc, .7, 2.2, '#16a34a', [-.45, 1.9, -3.36]);
    const sky = tex(1024, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1020'); g.addColorStop(1, '#334155'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(100,116,139,${.3 + srand() * .4})`; x.beginPath(); x.ellipse(srand() * w, srand() * h * .5, 60 + srand() * 90, 25 + srand() * 30, 0, 0, 7); x.fill(); }
      x.fillStyle = '#1e293b'; for (let i = 0; i < 20; i++) { const bx = i * 55, bh = 80 + srand() * 140; x.fillRect(bx, h - bh, 48, bh); } });
    const skyM = new THREE.MeshBasicMaterial({ map: sky }); add(sc, new THREE.PlaneGeometry(16, 8), skyM, [-1.6, 2, -8], [0, 0, 0], null, false);
    const bolt = new THREE.Mesh(new THREE.PlaneGeometry(.8, 3), new THREE.MeshBasicMaterial({ map: tex(64, 256, (x) => { x.strokeStyle = '#fefce8'; x.lineWidth = 6; x.beginPath(); let px = 32; x.moveTo(px, 0); for (let y = 20; y <= 256; y += 22) { px += (Math.random() - .5) * 30; x.lineTo(px, y); } x.stroke(); }), transparent: true, opacity: 0, depthWrite: false, color: new THREE.Color(3, 3, 3) }));
    bolt.position.set(-1.2, 2.6, -7.5); sc.add(bolt);
    const rg = new THREE.BufferGeometry(), RN = LOW ? 160 : 320, rp = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = rnd(-3.2, 0), y = rnd(0, 3.6), z = rnd(-7, -3.8); rp.set([x, y, z, x - .03, y - .25, z], i * 6); }
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#93c5fd', transparent: true, opacity: .55 })); sc.add(rain);
    const d = door(sc, [1.5, 0, -3.43], '#b91c1c');
    sc.add(new THREE.HemisphereLight('#fff7ed', '#6b4f3a', .45));
    const lampL = new THREE.PointLight('#ffcf8a', 5, 7, 1.4); lampL.position.set(.4, 2.6, -1); sc.add(lampL);
    const flash = new THREE.DirectionalLight('#dbeafe', 0); flash.position.set(-2, 4, -8); flash.target.position.set(0, 0, 0); sc.add(flash, flash.target);
    lamp(sc, [3.4, 0, -2.8], '#fde68a', 1.5); add(sc, new THREE.PlaneGeometry(.66, .9), std('#ffffff', { map: posterTex('football'), roughness: .7 }), [3.0, 1.8, -3.44]);
    const rack = group(sc, [2.7, 0, -3.1]); add(rack, new THREE.CylinderGeometry(.03, .03, 1.8, 8), std('#5b3a1e'), [0, .9, 0]); add(rack, new THREE.SphereGeometry(.2, 16, 12), std('#facc15'), [.12, 1.5, .05], [0, 0, 0], [1, 1.6, .6]);
    add(rack, new THREE.ConeGeometry(.05, .8, 12), std('#2563eb'), [-.2, .4, .1], [0, 0, .2]);
    for (const s of [-1, 1]) box(sc, .1, .22, .25, phy('#facc15', { roughness: .3, clearcoat: .6 }), [2.2 + s * .07, .11, -3.1], [0, 0, 0], .03);
    const max = kid(sc, 'max', [.1, 0, -1.7], .45), mum = kid(sc, 'mum', [1.5, 0, -2.55], -.25);
    const ball = add(sc, new THREE.SphereGeometry(.11, 24, 18), phy('#ffffff', { map: tex(256, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#111827'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const cx = i * 43 + (j % 2) * 21 + 10, cy = j * 45 + 20; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; x.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); } x.fill(); } }), roughness: .35 }), [.3, .11, -1.4], [0, 0, 0], null, true); ball.userData.keep = true;
    max.lookAt(mum.head); mum.lookAt(max.head);
    let fl = 0, fl2 = 0;
    mergeStatic(sc);
    return { scene: sc, exposure: 1.0, bloom: { strength: .55, radius: .6, threshold: 1.0 }, grade: { vig: .4, tint: '#f5f3ff', sat: 1.1 },
      cams: { task: { pos: V(1.9, 1.6, 2.8), tgt: V(.75, 1.15, -2.0), fov: 42, shift: .17 } },
      mode() { mum.setPose('rest'); max.setPose('rest'); max.expr('happy'); ball.position.set(.3, .11, -1.4); fl = 0; mum.lookAt(max.head); },
      update(dt, t) { max.update(dt, t); mum.update(dt, t); for (let i = 0; i < RN; i++) { let y = rp[i * 6 + 1] - dt * 7; if (y < 0) y += 3.6; rp[i * 6 + 1] = y; rp[i * 6 + 4] = y - .25; rp[i * 6] = rp[i * 6 + 3] + .03; } rg.attributes.position.needsUpdate = true;
        if (Math.random() < dt * .12 && fl <= 0) fl = .25;
        if (fl > 0) { fl -= dt; const k = Math.max(0, Math.sin(fl * 40)); flash.intensity = k * 6; bolt.material.opacity = k; skyM.color.setScalar(1 + k * 2); } else { flash.intensity = 0; bolt.material.opacity = 0; skyM.color.setScalar(1); } },
      talk(w, s) { (w === 'A' ? max : mum).say(s); },
      react() { const g = G(); max.act('point'); setTimeout(() => { mum.act('refuse'); }, 500);
        setTimeout(() => { mum.setPose({ armL: [0, 0, 1.45], armR: [0, 0, -1.45], elbowL: [-.1, 0, 0], elbowR: [-.1, 0, 0] }, .3); }, 1600);
        setTimeout(() => { fl = .45; max.expr('surprised'); max.act('jump'); g && g.to(ball.position, { x: -.6, duration: 1.2, ease: 'power2.out' }); }, 2200);
        setTimeout(() => { mum.setPose('rest', .4); max.expr('happy'); max.act('nod'); }, 3600); },
      wrong() { max.act('think'); }
    };
  }
};
