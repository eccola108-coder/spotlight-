/* A cartoon puppy for the 3D decks: wagging tail, floppy ears, bark (with sound), jump, spin, run, beg, catch. */
import * as THREE from 'three';
import { PhysMat } from './quality.js';

const G = () => window.gsap;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function M(geo, mat, parent, p, r, s) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; if (p) m.position.set(...p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); parent.add(m); return m; }
function grp(parent, p) { const g = new THREE.Group(); if (p) g.position.set(...p); parent.add(g); return g; }
function bark() { const t = window.__tone; if (!t) return; t(560, .09, { to: 300, type: 'square', vol: .07 }); t(500, .11, { at: .12, to: 260, type: 'square', vol: .06 }); }

export function createDog(o = {}) {
  const root = new THREE.Group(), rig = grp(root);
  root.scale.setScalar(o.scale || 1.3);
  const fur = PhysMat({ color: o.color || '#e3b06d', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#fde68a') });
  const dark = PhysMat({ color: o.ears || '#7c4a22', roughness: .8, sheen: .8, sheenColor: new THREE.Color('#d6a26b') });
  const light = new THREE.MeshStandardMaterial({ color: '#fdebd0', roughness: .85 });
  const black = PhysMat({ color: '#141414', roughness: .2, clearcoat: 1 }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const body = grp(rig, [0, .25, 0]);
  M(new THREE.CapsuleGeometry(.1, .2, 8, 16), fur, body, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, .95]);
  M(new THREE.SphereGeometry(.085, 16, 12), light, body, [0, -.035, .02], null, [1, .8, 1.5]);
  M(new THREE.SphereGeometry(.07, 14, 10), dark, body, [.03, .07, -.04], null, [1.2, .45, 1.4]);
  const head = grp(body, [0, .11, .17]);
  M(new THREE.SphereGeometry(.1, 24, 18), fur, head, [0, 0, 0]);
  M(new THREE.SphereGeometry(.055, 18, 14), light, head, [0, -.03, .08], null, [1, .8, 1.15]);
  M(new THREE.SphereGeometry(.022, 12, 10), black, head, [0, -.005, .138], null, [1.2, .9, 1]);
  for (const s of [-1, 1]) { M(new THREE.SphereGeometry(.017, 12, 10), black, head, [s * .045, .03, .085]); M(new THREE.SphereGeometry(.005, 8, 6), white, head, [s * .045 + .005, .037, .1]).castShadow = false; }
  const tongue = M(new THREE.CapsuleGeometry(.014, .02, 4, 8), new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: .5 }), head, [0, -.07, .1], [.4, 0, 0], [1, 1, .5]); tongue.visible = false;
  const ears = [-1, 1].map(s => { const e = grp(head, [s * .08, .06, -.01]); M(new THREE.CapsuleGeometry(.032, .07, 6, 10), dark, e, [s * .015, -.06, 0], [0, 0, s * .25], [1, 1, .45]); return e; });
  M(new THREE.TorusGeometry(.07, .014, 8, 24), PhysMat({ color: '#dc2626', roughness: .4, clearcoat: .6 }), body, [0, .07, .14], [Math.PI / 2 - .5, 0, 0]);
  M(new THREE.SphereGeometry(.016, 10, 8), PhysMat({ color: '#facc15', metalness: 1, roughness: .2 }), body, [0, .02, .2]);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const l = grp(body, [sx * .06, -.03, sz * .1]);
    M(new THREE.CapsuleGeometry(.03, .1, 6, 10), fur, l, [0, -.09, 0]); M(new THREE.SphereGeometry(.036, 12, 10), light, l, [0, -.18, .015], null, [1, .6, 1.3]); return l; });
  const tail = grp(body, [0, .05, -.16]); M(new THREE.CapsuleGeometry(.022, .1, 6, 10), fur, tail, [0, .06, -.02], [-.5, 0, 0]); M(new THREE.SphereGeometry(.026, 10, 8), light, tail, [0, .12, -.05]);
  root.traverse(m => { if (m.isMesh) m.userData.keep = true; });

  const st = { t: Math.random() * 9, wag: 9, amp: .5, moving: 0, beg: 0, barkT: 0, prevY: 0, ear: 0 };
  const api = {
    root, rig, head, body, mouth: () => head.localToWorld(V(0, -.04, .15)),
    update(dt) { st.t += dt; const T = st.t;
      tail.rotation.z = Math.sin(T * st.wag) * st.amp; tail.rotation.x = -.2 - st.beg * .4;
      const vy = (rig.position.y - st.prevY) / Math.max(dt, .001); st.prevY = rig.position.y; st.ear += ((-vy * .25) - st.ear) * Math.min(1, dt * 8);
      ears.forEach((e, i) => e.rotation.z = (i ? 1 : -1) * (.1 + .12 * Math.sin(T * 3 + i) + st.ear));
      if (st.barkT > 0) { st.barkT -= dt; head.rotation.x = -.25 * Math.sin((1 - st.barkT / .25) * Math.PI); tongue.visible = true; } else { head.rotation.x = .05 * Math.sin(T * 2); }
      const run = st.moving ? 1 : 0; legs.forEach((l, i) => l.rotation.x = run * Math.sin(T * 18 + (i % 3 ? Math.PI : 0)) * .7 + (st.beg && i < 2 ? -1.2 : 0));
      body.position.y = .25 + run * Math.abs(Math.sin(T * 18)) * .03 + .004 * Math.sin(T * 4);
      body.rotation.x = -st.beg * .75; body.position.z = -st.beg * .05; },
    wag(fast = true) { st.wag = fast ? 22 : 9; st.amp = fast ? .8 : .5; },
    bark(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => { st.barkT = .25; bark(); }, i * 300); setTimeout(() => tongue.visible = false, n * 300 + 400); },
    jump(h = .35, d = .5) { const g = G(); if (!g) return; g.timeline().to(rig.position, { y: h, duration: d / 2, ease: 'power2.out' }).to(rig.position, { y: 0, duration: d / 2, ease: 'power2.in' }); },
    spin(turns = 1, d = .8) { const g = G(); g && g.to(root.rotation, { y: '+=' + Math.PI * 2 * turns, duration: d, ease: 'power1.inOut' }); },
    face(x, z, d = .25) { const a = Math.atan2(x - root.position.x, z - root.position.z); let cur = root.rotation.y; let dA = ((a - cur + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; const g = G(); g ? g.to(root.rotation, { y: cur + dA, duration: d }) : root.rotation.y = a; },
    runTo(x, z, d = .8, cb) { api.face(x, z, .15); st.moving = 1; const g = G(); if (!g) { root.position.x = x; root.position.z = z; st.moving = 0; cb && cb(); return; }
      g.to(root.position, { x, z, duration: d, ease: 'power1.inOut', onComplete: () => { st.moving = 0; cb && cb(); } }); },
    /* run through waypoints (to go around furniture), speed in m/s */
    runPath(pts, speed = 2.2, cb) { const step = k => { if (k >= pts.length) { cb && cb(); return; } const [x, z] = pts[k];
        const d = Math.hypot(x - root.position.x, z - root.position.z); api.runTo(x, z, Math.max(.15, d / speed), () => step(k + 1)); }; step(0); },
    beg(on = true) { const g = G(); g ? g.to(st, { beg: on ? 1 : 0, duration: .35 }) : st.beg = on ? 1 : 0; },
    reset(p, ry) { const g = G(); g && g.killTweensOf(root.position); g && g.killTweensOf(root.rotation); g && g.killTweensOf(rig.position); g && g.killTweensOf(st);
      root.position.set(...p); root.rotation.set(0, ry, 0); rig.position.set(0, 0, 0); st.moving = 0; st.beg = 0; st.barkT = 0; tongue.visible = false; api.wag(false); }
  };
  return api;
}
