/* "How much is there in the shop?" — the corner shop with a funny saleswoman.
   a lot of  → goods rain onto the counter, the last one bonks her on the head
   not much  → just two, she counts them and sighs
   not any   → she turns an empty box upside down… and a moth flies out */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { SHOP_SCENES, MAKE } from './shop-scenes.js';
import { CAST } from './cast.js';

const { V, G, srand, tex, textTex, std, phy, add, box, group } = H;
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const rnd = (a, b) => a + Math.random() * (b - a);
function lumpy(r, seed) { const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .1 * Math.sin(v.x * 60 + seed) * Math.cos(v.y * 50 + seed * 2)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
const lbl = (t, bg, ink = '#fff', w = 256, h = 128, f = 'bold 64px sans-serif') => textTex([t], { w, h, bg, ink, font: f, frame: null });

/* one unit of each product (origin at the bottom) */
const UNIT = {
  biscuits: () => { const g = MAKE.biscuits(); g.scale.setScalar(.8); return g; },
  butter: () => { const g = new THREE.Group(); box(g, .16, .06, .08, std('#ffffff', { map: lbl('BUTTER', '#fde047', '#1d4ed8', 256, 96, 'bold 54px sans-serif'), roughness: .5 }), [0, .03, 0], [0, 0, 0], .01);
    box(g, .04, .055, .075, std('#fef08a', { roughness: .4 }), [.095, .028, 0], [0, 0, 0], .008); return g; },
  tea: () => { const g = new THREE.Group(); box(g, .11, .16, .07, std('#ffffff', { map: lbl('TEA', '#166534', '#fde68a', 128, 192, 'bold 60px serif'), roughness: .5 }), [0, .08, 0], [0, 0, 0], .008); return g; },
  potatoes: () => { const g = new THREE.Group(); add(g, lumpy(.05, Math.random() * 9), std('#c9a063', { roughness: .85 }), [0, .045, 0], [0, Math.random() * 3, 0], [1.35, .9, 1]); return g; },
  lemons: () => { const g = new THREE.Group(); add(g, new THREE.SphereGeometry(.045, 20, 14), phy('#facc15', { roughness: .45, clearcoat: .4 }), [0, .042, 0], [0, 0, Math.PI / 2], [1, 1.3, 1]);
    for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(.012, .02, 10), phy('#facc15', { roughness: .45 }), [s * .062, .042, 0], [0, 0, -s * Math.PI / 2]); return g; },
  tomatoes: () => { const g = new THREE.Group(); add(g, new THREE.SphereGeometry(.05, 20, 14), phy('#dc2626', { roughness: .2, clearcoat: 1 }), [0, .045, 0], [0, 0, 0], [1, .85, 1]);
    for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(.035, .004, .01), std('#15803d'), [Math.cos(i * 1.26) * .012, .089, Math.sin(i * 1.26) * .012], [0, -i * 1.26, 0]); return g; },
  oil: () => { const g = new THREE.Group(); add(g, new THREE.LatheGeometry(L2([[0, 0], [.035, 0], [.037, .14], [.02, .19], [.013, .23], [.013, .25]]), 24), phy('#a3a635', { roughness: .05, clearcoat: 1, transparent: true, opacity: .85 }), [0, 0, 0]);
    add(g, new THREE.CylinderGeometry(.038, .038, .06, 24, 1, true), std('#ffffff', { map: lbl('OLIVE OIL', '#14532d', '#fef08a', 256, 96, 'bold 40px sans-serif') }), [0, .08, 0]); add(g, new THREE.CylinderGeometry(.015, .015, .02, 16), std('#111827'), [0, .26, 0]); return g; },
  salt: () => { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.04, .04, .14, 24), std('#ffffff', { map: lbl('SALT', '#1d4ed8', '#ffffff', 256, 128, 'bold 70px sans-serif'), roughness: .5 }), [0, .07, 0]);
    add(g, new THREE.CylinderGeometry(.041, .041, .015, 24), std('#e5e7eb'), [0, .147, 0]); return g; },
  flour: () => { const g = new THREE.Group(); const geo = new THREE.BoxGeometry(.14, .2, .08, 6, 6, 4), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 + .1 * Math.cos(y * 12))); p.setZ(i, p.getZ(i) * (1.15 - y * 1.2)); } geo.computeVertexNormals();
    add(g, geo, std('#ffffff', { map: lbl('FLOUR', '#fefce8', '#b45309', 256, 256, 'bold 64px sans-serif'), roughness: .9 }), [0, .1, 0]); box(g, .14, .02, .03, std('#fde68a', { roughness: .9 }), [0, .205, 0], [0, 0, 0], .008); return g; },
  beans: () => { const g = MAKE.beans(); g.scale.setScalar(.9); return g; }
};

export const STOCK_SCENES = {
  stage: SCENES.stage,
  shop(world) {
    const saved = CAST.shopkeeper; CAST.shopkeeper = CAST.saleswoman; let S; try { S = SHOP_SCENES.shop(world); } finally { CAST.shopkeeper = saved; }
    const sc = S.scene, her = S.keeper, max = S.max, stuff = group(sc, [0, 0, 0]);
    her.root.rotation.y = -.3;   // turn her towards the camera so we see her face
    const spot = (k, n) => { const cols = n > 4 ? 3 : 2, row = Math.floor(k / cols), col = k % cols; return V(1.58 + col * .17 + (row % 2) * .05, 1.065 + Math.floor(k / 6) * .09, -.95 + row * .2 - (k >= 6 ? .25 : 0)); };
    // the empty box + the moth
    const crate = group(sc, [1.75, 1.065, -.6]); box(crate, .34, .2, .26, std('#c08552', { roughness: .8 }), [0, .1, 0], [0, 0, 0], .01); box(crate, .3, .01, .22, std('#7c4a2a'), [0, .205, 0]);
    add(crate, new THREE.PlaneGeometry(.3, .1), std('#ffffff', { map: lbl('SOLD OUT', '#dc2626', '#fff', 256, 80, 'bold 44px sans-serif') }), [0, .1, .131], [0, 0, 0], null, false); crate.visible = false;
    const moth = group(sc, [0, -5, 0]); const wm = std('#a8a29e', { roughness: .9, side: THREE.DoubleSide });
    const w1 = add(moth, new THREE.CircleGeometry(.035, 12), wm, [-.03, 0, 0], [Math.PI / 2, 0, 0], null, false), w2 = add(moth, new THREE.CircleGeometry(.035, 12), wm, [.03, 0, 0], [Math.PI / 2, 0, 0], null, false);
    add(moth, new THREE.CapsuleGeometry(.008, .035, 4, 8), std('#57534e'), [0, 0, 0], [Math.PI / 2, 0, 0], null, false);
    let units = [], mothT = -1, wobble = 0;
    const clear = () => { units.forEach(u => { G() && G().killTweensOf(u.position); stuff.remove(u); }); units = []; crate.visible = false; crate.rotation.set(0, 0, 0); crate.position.set(1.75, 1.065, -.6); mothT = -1; moth.position.y = -5; };
    const fill = (key, n, drop) => { for (let k = 0; k < n; k++) { const u = UNIT[key](); const p = spot(k, n); u.position.copy(drop ? p.clone().add(V(rnd(-.1, .1), 1.6 + k * .2, rnd(-.1, .1))) : p); u.rotation.y = rnd(-.4, .4); stuff.add(u); units.push(u);
        if (drop && G()) G().to(u.position, { x: p.x, y: p.y, z: p.z, duration: .5, delay: k * .1, ease: 'bounce.out' }); } };
    const baseMode = S.mode.bind(S), baseUpdate = S.update.bind(S);
    S.mode = m => { baseMode(m); clear(); if (m === 'final') { her.act('dance', { beats: 6 }); } };
    S.update = (dt, t) => { baseUpdate(dt, t);
      if (mothT >= 0) { mothT += dt; const h = her.head.getWorldPosition(V(0, 0, 0)); moth.position.set(1.75 + Math.sin(mothT * 3) * .35, 1.35 + mothT * .35, -.6 + Math.cos(mothT * 2.3) * .3); const f = Math.sin(t * 40) * .9; w1.rotation.y = f; w2.rotation.y = -f; if (mothT > 5) { mothT = -1; moth.position.y = -5; } }
      if (wobble > 0) { wobble -= dt; her.bones.head.rotation.z = Math.sin(wobble * 30) * .25 * wobble; } };
    /* show the stock for a slide: level 3 = a lot, 1 = a little, 0 = none */
    S.stock = (key, level, animate) => { clear(); her.lookAt(world.cam); max.lookAt(her.head);
      if (level === 3) fill(key, 9, false); else if (level === 1) fill(key, 2, false); else crate.visible = true; };
    S.act = (key, level) => { const g = G(); clear(); if (!g) return S.stock(key, level);
      if (level === 3) { fill(key, 9, true); her.lookAt(null);
        const bonk = UNIT[key](); stuff.add(bonk); units.push(bonk); const h = her.head.getWorldPosition(V(0, 0, 0));
        bonk.position.set(h.x, h.y + 1.6, h.z); g.timeline({ delay: 1.1 }).to(bonk.position, { y: h.y + .28, duration: .35, ease: 'power2.in' })
          .call(() => { wobble = 1.2; her.expr('surprised'); }).to(bonk.position, { x: 1.95, y: 1.07, z: .05, duration: .5, ease: 'bounce.out' })
          .call(() => { her.act('laugh'); max.act('laugh'); setTimeout(() => her.expr('happy'), 1500); }); }
      else if (level === 1) { fill(key, 2, true); her.lookAt(units[0]); setTimeout(() => { her.act('point'); max.act('think'); }, 700); setTimeout(() => { her.expr('sad'); her.act('shake'); }, 2000); setTimeout(() => her.expr('happy'), 3600); }
      else { crate.visible = true; crate.position.set(1.75, 1.065, -.6); her.lookAt(crate);
        g.timeline({ delay: .4 }).to(crate.position, { y: 1.45, duration: .4, ease: 'power2.out' }).to(crate.rotation, { x: Math.PI, duration: .45, ease: 'power2.inOut' })
          .call(() => { mothT = 0; her.expr('surprised'); max.act('laugh'); }).to({}, { duration: .9 }).call(() => { her.act('refuse'); })
          .to(crate.rotation, { x: 0, duration: .4, delay: 1 }).to(crate.position, { y: 1.065, duration: .35 }).call(() => her.expr('happy')); } };
    S.wrong = () => { her.act('think'); };
    S.talk = (w, s) => (w === 'A' ? max : her).say(s);
    return S;
  }
};
