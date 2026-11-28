/* "May I …, please?" (Spotlight 4, workbook ex. 11) — once the request is polite, the wish comes true in 3D.
   park → sports ground · cinema → cinema hall · computer games → a game console lights up at the desk
   DVD → living room TV · ice cream → a giant sundae · two apples → they hop into Leo's hands at the bus stop */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { MATCH_SCENES } from './match-scenes.js';
import { MAY_SCENES } from './may-scenes.js';
import { makeApple } from './rig.js';

const { V, G, GLOW, std, phy, emis, add, box, group } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const wrap = (builder, extra) => world => { const S = builder(world); extra(S, world); return S; };

export const POLITE_SCENES = {
  stage: SCENES.stage,
  ball: SCENES.ball,
  cinema: MATCH_SCENES.cinema,
  tv: SCENES.tv,

  /* computer games: a handheld console lights up Max's face */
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
    const baseUp = S.update.bind(S); S.update = (dt, t) => { baseUp(dt, t); if (on) { acc += dt; if (acc > 1 / 15) { acc = 0; draw(t); } glow.intensity = .35 + .15 * Math.sin(t * 9); } };
    S.mode = () => { on = 0; con.visible = false; glow.intensity = 0; max.setPose('sitHands'); max.expr('happy'); };
    S.react = () => { max.state.neckX = .45; max.setPose({ armR: [-.95, 0, -.25], elbowR: [-1.1, 0, 0], armL: [-.95, 0, .25], elbowL: [-1.1, 0, 0], thighL: [-1.52, .08, .04], thighR: [-1.52, -.08, -.04], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0] }, .4);
      setTimeout(() => { con.visible = true; on = 1; G() && G().from(con.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.out(3)' }); max.expr('big'); }, 450);
      setTimeout(() => { max.state.neckX = .1; max.act('cheer', { jumps: 0 }); }, 2600); setTimeout(() => { max.state.neckX = .45; max.setPose({ armR: [-.95, 0, -.25], elbowR: [-1.1, 0, 0], armL: [-.95, 0, .25], elbowL: [-1.1, 0, 0], thighL: [-1.52, .08, .04], thighR: [-1.52, -.08, -.04], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0] }, .3); }, 3800); };
  }),

  /* ice cream: a giant sundae appears on the table */
  dining: wrap(MAY_SCENES.dining, (S) => {
    const sd = group(S.scene, [.05, .8, -.85]);
    add(sd, new THREE.LatheGeometry(L2([[0, 0], [.07, 0], [.03, .02], [.025, .1], [.12, .2], [.13, .22]]), 32), phy('#e0f2fe', { transparent: true, opacity: .5, roughness: .05, clearcoat: 1, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
    const scoops = [['#fbcfe8', 0, .24, 0], ['#fef3c7', -.06, .29, .02], ['#7c3f1d', .06, .29, -.01], ['#bbf7d0', 0, .35, 0]].map(([c, x, y, z]) => { const m = add(sd, new THREE.SphereGeometry(.07, 20, 14), std(c, { roughness: .7 }), [x, y, z], [0, 0, 0], [1, .85, 1]); m.userData.keep = true; m.userData.y = y; return m; });
    const cherry = add(sd, new THREE.SphereGeometry(.025, 14, 10), phy('#dc2626', { clearcoat: 1, roughness: .1 }), [0, .43, 0]); cherry.userData.keep = true;
    add(sd, new THREE.CylinderGeometry(.006, .006, .14, 6), std('#f59e0b'), [.05, .38, .03], [0, 0, -.4]);
    for (let i = 0; i < 10; i++) add(sd, new THREE.CapsuleGeometry(.004, .012, 3, 6), std(['#ef4444', '#3b82f6', '#22c55e', '#facc15'][i % 4]), [(Math.random() - .5) * .1, .38 + Math.random() * .04, (Math.random() - .5) * .1], [Math.random() * 3, Math.random() * 3, 0], null, false);
    const baseMode = S.mode.bind(S);
    S.mode = m => { baseMode(m); sd.visible = m === 'ice'; sd.scale.setScalar(m === 'ice' ? 1 : .01); scoops.forEach(s => s.position.y = s.userData.y); cherry.position.y = .43; S.tom.lookAt(sd); };
    S.react = () => { const g = G(); S.mum.act('nod'); if (!g) return;
      g.fromTo(sd.scale, { x: 1, y: 1, z: 1 }, { x: 1.35, y: 1.35, z: 1.35, duration: .5, ease: 'back.out(3)', delay: .4 });
      scoops.forEach((s, i) => g.to(s.position, { y: s.userData.y + .06, duration: .15, yoyo: true, repeat: 1, delay: .9 + i * .12 }));
      g.timeline({ delay: 1.6 }).to(cherry.position, { y: .7, duration: .3, ease: 'power2.out' }).to(cherry.position, { y: .43, duration: .35, ease: 'bounce.out' });
      setTimeout(() => { S.tom.expr('big'); S.tom.act('cheer', { jumps: 0 }); }, 1200); setTimeout(() => S.tom.act('eat', { times: 2 }), 2600); };
  }),

  /* two apples to school: they hop into Leo's hands, then the school bus arrives */
  bus: wrap(MATCH_SCENES.bus, (S) => {
    const apples = [makeApple(.06), makeApple(.06)]; apples[1].children[0].material = apples[1].children[0].material.clone(); apples[1].children[0].material.color.set('#65a30d');
    apples.forEach(a => { a.visible = false; S.scene.add(a); });
    const baseReact = S.react.bind(S), baseMode = S.mode ? S.mode.bind(S) : () => {};
    S.mode = m => { baseMode(m); apples.forEach(a => { G() && G().killTweensOf(a.position); a.visible = false; if (a.parent !== S.scene) S.scene.attach(a); }); S.leo.setPose('rest'); };
    S.react = () => { const g = G(); S.leo.setPose({ armR: [-.9, 0, -.15], elbowR: [-.7, 0, 0], armL: [-.9, 0, .15], elbowL: [-.7, 0, 0] }, .35);
      apples.forEach((a, i) => { a.visible = true; a.position.set(1.55 + (i ? .3 : -.3), 2.6, 1.9); const hand = S.leo.bones[i ? 'handL' : 'handR'];
        setTimeout(() => { const to = hand.getWorldPosition(V(0, 0, 0)); g && g.timeline().to(a.position, { x: to.x, y: to.y + .02, z: to.z + .04, duration: .55, ease: 'bounce.out' }).call(() => { hand.attach(a); }); }, 500 + i * 350); });
      setTimeout(() => { S.leo.expr('big'); S.leo.setPose('rest', .4); baseReact(); }, 1900); };
  })
};
