/* "May I …, please?" (Spotlight 4, workbook ex. 11) — once the request is polite, the wish comes true in 3D,
   and a puppy joins in every scene.
   park → the puppy chases the ball · cinema → puppy party · computer games → console lights up
   DVD → living room TV · ice cream → a giant sundae (the puppy catches a falling scoop!)
   two apples → mum throws them: Leo catches one, the puppy snatches the other and brings it back */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { MATCH_SCENES } from './match-scenes.js';
import { MAY_SCENES } from './may-scenes.js';
import { makeApple } from './rig.js';
import { createDog } from './dog.js';

const { V, G, std, phy, add, box, group, kid } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const wrap = (builder, extra) => world => { const S = builder(world); extra(S, world); return S; };
/* add the puppy to a built scene: keeps its update / mode / react chained */
function withDog(S, home, ry, act) {
  const dog = createDog(); S.scene.add(dog.root); dog.reset(home, ry);
  const up = S.update.bind(S), md = S.mode ? S.mode.bind(S) : null, rc = S.react ? S.react.bind(S) : () => {};
  S.update = (dt, t) => { up(dt, t); dog.update(dt); };
  S.mode = m => { md && md(m); dog.reset(home, ry); };
  S.react = () => { rc(); act && act(dog, S); };
  S.dog = dog; return dog;
}
/* throw something along an arc, then call done */
function arc(obj, to, h, d, done) { const g = G(), from = obj.position.clone(), p = { k: 0 };
  if (!g) { obj.position.copy(to); done && done(); return; }
  g.to(p, { k: 1, duration: d, ease: 'none', onUpdate: () => { obj.position.lerpVectors(from, to, p.k); obj.position.y += Math.sin(p.k * Math.PI) * h; obj.rotation.x += .25; }, onComplete: () => done && done() }); }

export const POLITE_SCENES = {
  stage: SCENES.stage,

  /* park: the ball rolls towards the kids — the puppy chases it */
  ball: wrap(SCENES.ball, S => withDog(S, [1.45, 0, -.5], -.3, dog => {
    dog.bark(2); dog.wag(true); dog.jump(.3);
    setTimeout(() => dog.runTo(.5, -.55, .6, () => { dog.face(.6, -1.0); dog.jump(.4, .55); dog.bark(1); }), 900);
    setTimeout(() => dog.spin(1, .7), 2300);
    setTimeout(() => dog.runPath([[-.3, -.8], [-.9, -2.6]], 2.2, () => dog.bark(1)), 3300);
    setTimeout(() => dog.runPath([[-.5, -.55], [1.45, -.5]], 2.2, () => { dog.face(2.6, 2.6); dog.wag(false); }), 5200); })),

  /* cinema: the puppy watches too and goes wild at the funny bit */
  cinema: wrap(MATCH_SCENES.cinema, S => withDog(S, [1.45, 0, -2.55], Math.PI - .35, dog => {
    dog.wag(true); setTimeout(() => { dog.bark(2); dog.jump(.4); }, 600); setTimeout(() => dog.spin(2, 1.1), 1600); setTimeout(() => { dog.jump(.3); dog.bark(1); }, 3000); })),

  /* DVD: the puppy dances on the rug */
  tv: wrap(SCENES.tv, S => withDog(S, [-.35, 0, -.75], .6, dog => {
    dog.wag(true); dog.bark(2); setTimeout(() => dog.spin(1, .7), 500); setTimeout(() => dog.jump(.35), 1400); setTimeout(() => dog.spin(-1, .7), 2100); setTimeout(() => { dog.jump(.35); dog.bark(1); }, 3000); })),

  /* computer games: a handheld console lights up Max's face; the puppy jumps around */
  homework: wrap(MATCH_SCENES.homework, (S) => {
    const max = S.max, con = new THREE.Group();
    box(con, .2, .022, .1, phy('#1e293b', { roughness: .35, clearcoat: .5 }), [0, 0, 0], [0, 0, 0], .02);
    for (const s of [-1, 1]) add(con, new THREE.CylinderGeometry(.012, .012, .01, 12), std(s < 0 ? '#ef4444' : '#22c55e'), [s * .075, .014, 0]);
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 96; const cx = cv.getContext('2d'); const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace;
    const scr = add(con, new THREE.PlaneGeometry(.1, .06), new THREE.MeshBasicMaterial({ map: t2 }), [0, .0125, 0], [-Math.PI / 2, 0, 0], null, false); scr.material.color.setScalar(1.15);
    const glow = new THREE.PointLight('#7dd3fc', 0, .8, 2); glow.position.set(0, .15, .05); con.add(glow);
    max.attach(con, 'R', [.07, -.08, .06], [0, 0, 0]); con.visible = false;
    let on = 0, acc = 0;
    const draw = t => { cx.fillStyle = '#0f172a'; cx.fillRect(0, 0, 160, 96); cx.fillStyle = '#22c55e'; cx.fillRect(0, 80, 160, 16);
      const x = 20 + (t * 60) % 120, y = 70 - Math.abs(Math.sin(t * 6)) * 35; cx.fillStyle = '#facc15'; cx.fillRect(x, y, 12, 12);
      for (let i = 0; i < 4; i++) { cx.fillStyle = `hsl(${(i * 90 + t * 120) % 360},90%,60%)`; cx.beginPath(); cx.arc((i * 47 + t * 40) % 170, 20 + i * 8, 5, 0, 7); cx.fill(); } t2.needsUpdate = true; };
    const sitHold = { armR: [-.95, 0, -.25], elbowR: [-1.1, 0, 0], armL: [-.95, 0, .25], elbowL: [-1.1, 0, 0], thighL: [-1.52, .08, .04], thighR: [-1.52, -.08, -.04], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0] };
    const baseUp = S.update.bind(S); S.update = (dt, t) => { baseUp(dt, t); if (on) { acc += dt; if (acc > 1 / 15) { acc = 0; draw(t); } glow.intensity = .35 + .15 * Math.sin(t * 9); } };
    S.mode = () => { on = 0; con.visible = false; glow.intensity = 0; max.setPose('sitHands'); max.expr('happy'); };
    S.react = () => { max.state.neckX = .45; max.setPose(sitHold, .4);
      setTimeout(() => { con.visible = true; on = 1; G() && G().from(con.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.out(3)' }); max.expr('big'); }, 450);
      setTimeout(() => { max.state.neckX = .1; max.act('cheer', { jumps: 0 }); }, 2600); setTimeout(() => { max.state.neckX = .45; max.setPose(sitHold, .3); }, 3800); };
    withDog(S, [1.5, 0, -.72], -.37, dog => { dog.wag(true); setTimeout(() => { dog.bark(2); dog.jump(.35); }, 800); setTimeout(() => dog.spin(1, .7), 1800); setTimeout(() => { dog.beg(true); dog.bark(1); }, 2700); setTimeout(() => dog.beg(false), 4200); });
  }),

  /* ice cream: a giant sundae — the top scoop tumbles off and the puppy catches it */
  dining: wrap(MAY_SCENES.dining, (S) => {
    const sd = group(S.scene, [.05, .8, -.85]);
    add(sd, new THREE.LatheGeometry(L2([[0, 0], [.07, 0], [.03, .02], [.025, .1], [.12, .2], [.13, .22]]), 32), phy('#e0f2fe', { transparent: true, opacity: .5, roughness: .05, clearcoat: 1, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
    const scoops = [['#fbcfe8', 0, .24, 0], ['#fef3c7', -.06, .29, .02], ['#7c3f1d', .06, .29, -.01], ['#bbf7d0', 0, .35, 0]].map(([c, x, y, z]) => { const m = add(sd, new THREE.SphereGeometry(.07, 20, 14), std(c, { roughness: .7 }), [x, y, z], [0, 0, 0], [1, .85, 1]); m.userData.keep = true; m.userData.home = [x, y, z]; return m; });
    const cherry = add(sd, new THREE.SphereGeometry(.025, 14, 10), phy('#dc2626', { clearcoat: 1, roughness: .1 }), [0, .43, 0]); cherry.userData.keep = true;
    add(sd, new THREE.CylinderGeometry(.006, .006, .14, 6), std('#f59e0b'), [.05, .38, .03], [0, 0, -.4]);
    for (let i = 0; i < 10; i++) add(sd, new THREE.CapsuleGeometry(.004, .012, 3, 6), std(['#ef4444', '#3b82f6', '#22c55e', '#facc15'][i % 4]), [(Math.random() - .5) * .1, .38 + Math.random() * .04, (Math.random() - .5) * .1], [Math.random() * 3, Math.random() * 3, 0], null, false);
    const top = scoops[3]; let dog;
    const baseMode = S.mode.bind(S);
    S.mode = m => { baseMode(m); sd.visible = m === 'ice'; sd.scale.setScalar(m === 'ice' ? 1 : .01);
      if (top.parent !== sd) { sd.add(top); } scoops.forEach(s => { G() && G().killTweensOf(s.position); s.position.set(...s.userData.home); s.scale.set(1, .85, 1); s.rotation.set(0, 0, 0); });
      cherry.position.y = .43; S.tom.lookAt(sd); };
    S.react = () => { const g = G(); S.mum.act('nod'); if (!g) return;
      g.fromTo(sd.scale, { x: 1, y: 1, z: 1 }, { x: 1.35, y: 1.35, z: 1.35, duration: .5, ease: 'back.out(3)', delay: .4 });
      scoops.slice(0, 3).forEach((s, i) => g.to(s.position, { y: s.userData.home[1] + .06, duration: .15, yoyo: true, repeat: 1, delay: .9 + i * .12 }));
      g.timeline({ delay: 1.3 }).to(cherry.position, { y: .7, duration: .3, ease: 'power2.out' }).to(cherry.position, { y: .43, duration: .35, ease: 'bounce.out' });
      setTimeout(() => { S.tom.expr('big'); S.tom.act('cheer', { jumps: 0 }); }, 1100);
      setTimeout(() => { S.scene.attach(top); g.to(top.rotation, { z: -2, duration: .3 }); g.to(top.position, { x: top.position.x + .12, y: top.position.y + .06, duration: .25, ease: 'power1.out' }); dog.beg(true); dog.bark(1); }, 2000);
      setTimeout(() => { dog.jump(.25, .45); arc(top, dog.mouth(), .15, .45, () => { dog.head.attach(top); top.position.set(0, -.04, .16); top.scale.setScalar(.6); dog.wag(true); S.tom.expr('surprised'); S.mum.act('laugh'); }); }, 2300);
      setTimeout(() => { S.tom.expr('big'); S.tom.act('laugh'); dog.beg(false); }, 3300); setTimeout(() => S.tom.act('eat', { times: 2 }), 4300); };
    dog = withDog(S, [.7, 0, .08], .15, null);
    S.cams.ice = { pos: V(1.55, 1.35, 2.1), tgt: V(.15, .85, -.75), fov: 40, shift: .17 };
  }),

  /* two apples to school: mum throws them — the puppy snatches one in mid-air and brings it back */
  bus: wrap(MATCH_SCENES.bus, (S) => {
    const mum = kid(S.scene, 'mum', [2.75, 0, 3.95], -1.35), leo = S.leo; mum.lookAt(leo.head);
    const place = () => { leo.root.position.set(.95, 0, 3.75); leo.root.rotation.y = 1.25; S.mia.root.position.x = 1.85; };
    place(); S.cams.apples = { pos: V(2.0, 1.45, 8.3), tgt: V(1.7, 1.0, 3.8), fov: 40, shift: .17 };
    const apples = [makeApple(.06), makeApple(.06)]; apples[1].children[0].material = apples[1].children[0].material.clone(); apples[1].children[0].material.color.set('#65a30d');
    apples.forEach(a => { a.visible = false; S.scene.add(a); });
    const baseUp = S.update.bind(S); S.update = (dt, t) => { baseUp(dt, t); mum.update(dt, t); };
    const baseReact = S.react.bind(S), baseMode = S.mode ? S.mode.bind(S) : () => {};
    const dog = createDog(); S.scene.add(dog.root); const DH = [1.8, 0, 4.45]; dog.reset(DH, .1);
    const up2 = S.update; S.update = (dt, t) => { up2(dt, t); dog.update(dt); };
    S.mode = m => { baseMode(m); place(); dog.reset(DH, .1); apples.forEach(a => { G() && G().killTweensOf(a.position); a.visible = false; S.scene.attach(a); }); leo.setPose('rest'); mum.setPose('rest'); mum.lookAt(leo.head); };
    const hand = (k, s) => k.bones['hand' + s].getWorldPosition(V(0, 0, 0));
    const throwOne = (a, cb) => { mum.setPose({ armR: [-2.5, 0, -.25], elbowR: [-.5, 0, 0] }, .25);
      setTimeout(() => { mum.setPose({ armR: [-1.3, 0, -.15], elbowR: [-.1, 0, 0] }, .12); a.visible = true; a.position.copy(hand(mum, 'R')); cb(); }, 330);
      setTimeout(() => mum.setPose('rest', .4), 900); };
    S.react = () => { leo.setPose({ armR: [-.9, 0, -.15], elbowR: [-.7, 0, 0], armL: [-.9, 0, .15], elbowL: [-.7, 0, 0] }, .35); leo.lookAt(mum.head); dog.wag(true);
      setTimeout(() => throwOne(apples[0], () => arc(apples[0], hand(leo, 'R').add(V(0, .02, .04)), .6, .7, () => { leo.bones.handR.attach(apples[0]); leo.expr('big'); })), 300);
      setTimeout(() => throwOne(apples[1], () => { const mid = hand(mum, 'R').lerp(hand(leo, 'L'), .45); dog.runTo(mid.x, mid.z + .05, .3, () => { dog.face(2.75, 3.95, .1); dog.jump(.75, .6); dog.bark(1); });
        arc(apples[1], V(mid.x, .95, mid.z + .2), .45, .55, () => { dog.head.attach(apples[1]); apples[1].position.set(0, -.04, .16); leo.expr('surprised'); mum.act('laugh'); S.mia.act('laugh'); }); }), 1700);
      setTimeout(() => dog.runTo(2.4, 5.1, .6), 3000); setTimeout(() => dog.runTo(1.2, 5.0, .6), 3650); setTimeout(() => dog.runTo(1.5, 4.25, .5), 4300);
      setTimeout(() => { dog.face(leo.root.position.x, leo.root.position.z); dog.beg(true); }, 4900);
      setTimeout(() => { arc(apples[1], hand(leo, 'L').add(V(0, .02, .04)), .25, .4, () => { leo.bones.handL.attach(apples[1]); leo.expr('big'); leo.act('laugh'); dog.beg(false); dog.bark(2); }); S.scene.attach(apples[1]); }, 5400);
      setTimeout(() => { leo.setPose('rest', .4); baseReact(); }, 6400); };
  })
};
