/* The two friends who have come out of the snow globe. They stand on the table next to it and talk.
   Their own little scene and camera: a slide only says where the feet are and how tall they stand (in screen pixels). */
import * as THREE from 'three';
import gsap from 'gsap';
import { G, V, C, M, Gold, add, box, ball, egg, cyl, cap, ring, tube, lathe, bake, keep, paint, rng, extrude } from '../../new-year/src/toys.js';

const { PI, sin, cos } = Math, PPU = 300, DIST = 15, PITCH = .15;
const SP = [[52, 36], [30, 20], [20, 14]].map(q => new THREE.SphereGeometry(1, ...q)), orb = (p, rx, ry, rz, m, x, y, z) => { const b = Math.max(rx, ry, rz), o = add(p, SP[b > .15 ? 0 : b > .045 ? 1 : 2], m, x, y, z); o.scale.set(rx, ry, rz); return o; };
/* soft fur: a ring with a slightly uneven surface */
function fur(p, r, t, mat, x, y, z, seed = 1) { const g = new THREE.TorusGeometry(r, t, 14, r > .1 ? 110 : 44), a = g.attributes.position, n = g.attributes.normal, q = rng(seed); for (let i = 0; i < a.count; i++) { const k = (q() - .5) * t * .22; a.setXYZ(i, a.getX(i) + n.getX(i) * k, a.getY(i) + n.getY(i) * k, a.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); const m = add(p, g, mat, x, y, z); m.rotation.x = PI / 2; return m; }

function friend(o) {
  const g = new THREE.Group(), k = G(g), body = G(k), hd = G(k, 0, .55, 0), S = M(o.skin, { roughness: .5 }), coat = M(o.coat, { roughness: .78 }), white = M('#f7f1e8', { roughness: 1 }), dark = M('#372c38', { roughness: .28 }), seam = M(new THREE.Color(o.coat).multiplyScalar(.82).getStyle(), { roughness: .85 });
  /* coat, boots, buttons, pockets */
  lathe(body, [[0, .055], [.2, .055], [.238, .07], [.26, .11], [.25, .23], [.216, .37], [.168, .485], [.12, .545], [0, .56]], coat, 0, 0, 0, 72);
  [-1, 1].forEach(s => { orb(body, .086, .052, .118, M('#6a4c3d', { roughness: .6 }), s * .098, .036, .115); orb(body, .088, .016, .12, M('#4b352b'), s * .098, .012, .117); });
  fur(body, .247, .04, white, 0, .085, 0, 3); tube(body, [[0, .13, .262], [0, .24, .252], [0, .35, .226], [0, .44, .19]], .0045, seam, 20);
  [.2, .3, .4].forEach((y, i) => { const b = cyl(body, .021, .021, .016, M(o.scarf), .032, y, .257 - i * .021 - (i > 1 ? .012 : 0), 20); b.rotation.x = PI / 2 - .16 - i * .1; });
  [-1, 1].forEach(s => { const p = box(body, .085, .02, .018, seam, s * .132, .245, .212, .006); p.rotation.set(-.1, s * .56, 0); });
  /* scarf with a fringe */
  const W = M(o.scarf, { roughness: .95 }), W2 = M(new THREE.Color(o.scarf).lerp(new THREE.Color('#fff8ee'), .5).getStyle(), { roughness: .95 }), nk = add(body, new THREE.TorusGeometry(.15, .054, 18, 64), W, 0, .528, .008); nk.rotation.x = PI / 2 + .06; nk.scale.y = .96;
  const e = G(body, o.side * .075, .49, .185); e.rotation.set(-.26, o.side * .22, o.side * .1); box(e, .088, .24, .03, W, 0, -.115, 0, .012); [-.055, -.185].forEach(y => box(e, .09, .024, .032, W2, 0, y, 0, .006)); for (let i = 0; i < 5; i++) cyl(e, .0065, .005, .036, W, -.034 + i * .017, -.25, 0, 8); orb(body, .046, .04, .032, W, o.side * .078, .505, .192);
  bake(body);
  /* head */
  const R = .237, cy = .2, at = (az, el, r = R) => [sin(az) * cos(el) * r, cy + sin(el) * r, cos(az) * cos(el) * r], still = G(hd); orb(still, R, R * .985, R * .97, S, 0, cy, 0);
  [-1, 1].forEach(s => { const c = orb(still, .046, .031, .01, M('#e89d92', { roughness: .95 }), ...at(s * .66, -.23, R * .975)); c.lookAt(...at(s * .66, -.23, 5)); });
  orb(still, .021, .018, .018, M(new THREE.Color(o.skin).multiplyScalar(.93).getStyle()), ...at(0, -.1, R * 1.0));
  if (o.freckles) [-1, 1].forEach(s => [[.3, -.13], [.4, -.19], [.47, -.11]].forEach(([a, b]) => ball(still, .0062, M('#cf8a62'), ...at(s * a, b, R * .972))));
  const H = M(o.hair, { roughness: .72 }), top = add(still, new THREE.SphereGeometry(R * 1.075, 60, 30, 0, PI * 2, 0, PI * .5), H, 0, cy + .005, -.008); top.rotation.x = -.5;
  if (o.style === 'bob') { orb(still, .268, .208, .205, H, 0, .148, -.072); [-1, 1].forEach(s => { const l = orb(still, .062, .165, .125, H, s * .212, .152, .012); l.rotation.z = s * .07; });
    [[-.42, .5, .3], [-.14, .56, .12], [.16, .56, -.14], [.44, .5, -.3]].forEach(([a, b, z]) => { const f = orb(still, .085, .05, .03, H, ...at(a, b + .1, R * 1.03)); f.rotation.set(-.62, a * .9, z); });
    const bw = G(still, -.2, .4, .09); bw.rotation.set(-.3, -.5, .5); [-1, 1].forEach(s => { const q = orb(bw, .05, .034, .02, M(C.berry, { roughness: .5 }), s * .046, 0, 0); q.rotation.z = s * .35; }); ball(bw, .02, M('#93423e'), 0, 0, .012); }
  else { [-1, 1].forEach(s => { const f = orb(still, .122, .07, .034, H, ...at(s * .5, .6, R * 1.0)); f.rotation.set(-.55, s * .5, -s * .5); const p = G(still, s * .238, .19, -.035); p.rotation.z = s * .32; ring(p, .026, .015, M(o.scarf), 0, 0, 0).rotation.x = PI / 2; [[.05, -.045], [.047, -.108], [.041, -.166], [.03, -.215]].forEach(([r, y], i) => { const b = orb(p, r, r * .86, r * .92, H, (i % 2 ? .008 : -.008), y, 0); b.rotation.z = (i % 2 ? .3 : -.3); }); ring(p, .021, .011, M(o.scarf), 0, -.243, 0).rotation.x = PI / 2; orb(p, .02, .034, .02, H, 0, -.272, 0); }); }
  bake(still);
  /* the face moves: eyes, brows, mouth */
  const eyes = [-1, 1].map(s => { const q = keep(G(hd, ...at(s * .36, .045, R * .955))); q.lookAt(...at(s * .36, .045, 5)); orb(q, .031, .036, .02, dark, 0, 0, 0); ball(q, .0105, M('#ffffff'), .011, .013, .017); ball(q, .005, M('#ffffff'), -.01, -.011, .018); [-.5, 0, .5].forEach(a => { const l = cap(q, .0032, .014, dark, s * (.023 + .004 * cos(a)), .026 - Math.abs(a) * .004 + a * .013, .004); l.rotation.z = -s * (1 - a * .7); }); bake(q); return q; });
  const lids = [-1, 1].map(s => { const q = keep(G(hd, ...at(s * .36, .04, R * .985))); q.lookAt(...at(s * .36, .04, 5)); const l = ring(q, .027, .0052, dark, 0, .008, .004, PI * .86); l.rotation.z = PI * 1.07; q.visible = false; return q; });
  const brow = [-1, 1].map(s => { const q = keep(G(hd, ...at(s * .37, .27, R * .985))); q.lookAt(...at(s * .37, .27, 5)); const b = ring(q, .044, .0052, M(new THREE.Color(o.hair).multiplyScalar(.85).getStyle()), 0, -.036, 0, PI * .5); b.rotation.z = PI * .25; return q; });
  const mouth = keep(G(hd, ...at(0, -.27, R * .975))); mouth.lookAt(...at(0, -.27, 5)); const smile = ring(mouth, .05, .0078, M('#8a3b40'), 0, .034, 0, PI * .72); smile.rotation.z = PI * 1.14;
  const open = G(mouth, 0, -.004, 0); orb(open, .04, .034, .012, M('#7d3339', { roughness: .4 }), 0, 0, .002); orb(open, .026, .014, .008, M('#d98084'), 0, -.016, .0085); box(open, .04, .009, .006, M('#fffaf2'), 0, .021, .008, .003); bake(open); open.scale.setScalar(.001);
  /* arms with fur cuffs and mittens; z lifts outwards, x swings forward */
  const arm = s => { const a = G(k, s * .182, .468, .02), i = G(a); cap(i, .058, .2, coat, 0, -.12, 0); fur(i, .05, .027, white, 0, -.232, 0, 5); orb(i, .058, .064, .052, W, 0, -.292, 0); orb(i, .022, .034, .024, W, -s * .046, -.272, .022).rotation.z = -s * .5; bake(i); a.userData.s = s; return a; };
  const L = arm(-1), Rr = arm(1);
  return { g, k, body, hd, L, R: Rr, eyes, lids, brow, smile, open, st: { l: .3, lx: 0, r: .3, rx: 0, turn: 0, nod: 0, tilt: 0, lean: 0, up: 0, sq: 0, say: 0, glad: 0 }, blink: 1 + Math.random() * 3, id: o.id, home: o.turn };
}

export const LOOK = {
  A: { id: 'A', coat: C.pineL, hair: C.hairD, skin: '#eabd98', scarf: '#ecd9b4', style: 'bob', side: -1, turn: .42 },
  B: { id: 'B', coat: C.rose, hair: C.hairR, skin: C.skin1, scarf: C.pineL, style: 'pony', side: -1, turn: -.42, freckles: true }
};

export class Cast {
  constructor(globe) {
    this.globe = globe; const s = this.s = new THREE.Scene(); s.environment = globe.s.environment; s.environmentIntensity = .42; this.cam = new THREE.PerspectiveCamera(20, 1, 2, 40); this.cam.position.set(0, sin(PITCH) * DIST, cos(PITCH) * DIST); this.cam.lookAt(0, 0, 0);
    const key = this.key = new THREE.DirectionalLight('#fff0dc', 2.3); key.position.set(-3, 6, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 1024); Object.assign(key.shadow.camera, { left: -4.4, right: 4.4, top: 2.6, bottom: -2.6, near: .5, far: 18 }); key.shadow.bias = -.0008; key.shadow.normalBias = .016; key.shadow.radius = 4; s.add(key, key.target); this.hemi = new THREE.HemisphereLight('#e9f0f5', '#e6d3c0', 1.25); s.add(this.hemi);
    const tex = paint(256, 256, x => { const q = x.createRadialGradient(128, 128, 14, 128, 128, 128); q.addColorStop(0, 'rgba(66,44,52,.55)'); q.addColorStop(.45, 'rgba(66,44,52,.34)'); q.addColorStop(1, 'rgba(66,44,52,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); });
    this.f = {}; this.p = {}; ['A', 'B'].forEach(id => { const f = this.f[id] = friend(LOOK[id]); s.add(f.g); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .8), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set(.03, .002, .02); m.renderOrder = -1; f.g.add(m); f.sh = m; this.p[id] = { x: 0, y: 0, h: 10 }; });
    /* own copies of the materials: the globe's scene has other lights, so nothing is recompiled from frame to frame */
    const mm = new Map(); s.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material = mm.get(o.material) || mm.set(o.material, o.material.clone()).get(o.material); });
    this.t = 0; this.v = V(); this.eye = null; this.idleT = 0; globe.extra = this;
  }
  mood(evening) { gsap.to(this.key, { intensity: evening ? 1.75 : 2.3, duration: .6 }); gsap.to(this.hemi, { intensity: evening ? 1.0 : 1.25, duration: .6 }); this.key.color.set(evening ? '#ffe2c4' : '#fff0dc'); this.hemi.color.set(evening ? '#b9b6da' : '#e9f0f5'); }
  /* feet at (x, y), height h – all in screen pixels */
  place(P, now) { for (const id in P) { const [x, y, h] = P[id], p = this.p[id]; gsap.killTweensOf(p); now ? Object.assign(p, { x, y, h }) : gsap.to(p, { x, y, h, duration: .8, ease: 'power3.inOut' }); } }
  rect(id) { const { x, y, h } = this.p[id]; return { left: x - h * .34, top: y - h * 1.02, width: h * .68, height: h * 1.05 }; }
  busy() { return !!this.live || this.t < (this.awake || 0); }
  stir(d = 1.6) { this.awake = Math.max(this.awake || 0, this.t + d); }

  /* ---------- acting ---------- */
  to(id, o) { this.stir((o.duration || .4) + (o.delay || 0) + .4); return gsap.to(this.f[id].st, { overwrite: 'auto', duration: .4, ease: 'power2.out', ...o }); }
  rest(id) { const f = this.f[id]; gsap.killTweensOf(f.st); this.to(id, { l: .3, lx: 0, r: .3, rx: 0, turn: 0, nod: 0, tilt: 0, lean: 0, up: 0, sq: 0, say: 0, glad: 0, duration: .45 }); }
  /* she speaks for `d` seconds: the mouth follows the recording (lips: 25 numbers a second, 0 shut … 9 wide), the hand near the listener explains */
  talk(id, d, how = 0, lips = '') {
    const o = id === 'A' ? 'B' : 'A', f = this.f[id], near = id === 'A' ? 'r' : 'l', far = id === 'A' ? 'l' : 'r', sg = id === 'A' ? 1 : -1; this.quiet(); this.live = id; this.lips = lips; this.from = performance.now(); const st = f.st, n = Math.max(1, Math.round(d / .9));
    this.tl = gsap.timeline({ onComplete: () => { this.live = null; this.stir(2); } }); this.tl.to(st, { say: 1, duration: .12 }, 0).to(st, { turn: sg * .1, tilt: -sg * .03, duration: .4 }, 0);
    for (let i = 0; i < n; i++) { const a = i * d / n, w = d / n, m = (i + how) % 3; this.tl.to(st, m === 0 ? { [near]: 1.15, [near + 'x']: -.75, [far]: .32, [far + 'x']: 0, tilt: -sg * .07, duration: w * .5, ease: 'back.out(1.4)' } : m === 1 ? { [near]: .75, [near + 'x']: -1.05, [far]: .75, [far + 'x']: -1.0, tilt: sg * .05, duration: w * .5, ease: 'back.out(1.4)' } : { [near]: 1.5, [near + 'x']: -.3, [far]: .5, [far + 'x']: -.5, tilt: -sg * .02, duration: w * .5, ease: 'back.out(1.4)' }, a).to(st, { up: .022, duration: w * .22, yoyo: true, repeat: 1, ease: 'sine.inOut' }, a); }
    this.tl.to(st, { say: 0, duration: .15 }, d).to(st, { l: .3, lx: 0, r: .3, rx: 0, tilt: 0, turn: 0, duration: .5, ease: 'power2.inOut' }, d + .1);
    const q = this.f[o].st; this.tl.to(q, { l: .3, r: .3, lx: 0, rx: 0, turn: -sg * -.0, nod: 0, glad: 0, duration: .4 }, 0); for (let i = 0; i < Math.max(1, Math.round(d / 1.7)); i++) this.tl.to(q, { nod: .13, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, .7 + i * 1.7).to(q, { tilt: (i % 2 ? 1 : -1) * .07, duration: .5, ease: 'sine.inOut' }, .5 + i * 1.7); this.tl.to(q, { tilt: 0, duration: .4 }, d);
  }
  mouth(t) { if (!this.lips) return .35 + .65 * Math.abs(sin(t * 8.3) * .7 + sin(t * 13.1) * .45); const k = (performance.now() - this.from) / 40, i = Math.floor(k), a = +(this.lips[i] || 0), b = +(this.lips[i + 1] || 0); return (a + (b - a) * (k - i)) / 9; }
  quiet() { if (this.tl) this.tl.kill(); this.tl = null; if (this.live) { this.f[this.live].st.say = 0; this.live = null; } }
  wave(id) { const s = id === 'A' ? 'l' : 'r', q = this.f[id].st; this.stir(2.4); gsap.killTweensOf(q); gsap.timeline().to(q, { [s]: 2.45, [s + 'x']: 0, glad: 1, tilt: id === 'A' ? -.06 : .06, duration: .35, ease: 'back.out(1.7)' }).to(q, { [s]: 2.05, duration: .17, yoyo: true, repeat: 5, ease: 'sine.inOut' }).to(q, { [s]: .3, tilt: 0, glad: 0, duration: .4, ease: 'power2.inOut' }); }
  joy(id, n = 2) { const q = this.f[id].st; this.stir(2.6); gsap.killTweensOf(q); q.say = 0; gsap.timeline().to(q, { l: 2.5, r: 2.5, lx: 0, rx: 0, glad: 1, duration: .28, ease: 'back.out(1.6)' }).to(q, { sq: .07, duration: .1 }, 0).to(q, { sq: 0, duration: .1 }, .1).to(q, { up: .13, duration: .22, ease: 'power2.out', yoyo: true, repeat: n * 2 - 1 }, .1).to(q, { l: .3, r: .3, glad: 0, nod: 0, tilt: 0, turn: 0, duration: .45, ease: 'power2.inOut' }, .35 + n * .44); }
  no(id) { const q = this.f[id].st; this.stir(1.6); gsap.killTweensOf(q); q.say = 0; gsap.timeline().to(q, { keyframes: { turn: [q.turn, -.38, .38, -.3, .22, 0] }, duration: .8, ease: 'sine.inOut' }).to(q, { l: .62, r: .62, lx: -.35, rx: -.35, duration: .25, yoyo: true, repeat: 1, repeatDelay: .25 }, 0); }

  draw(r, dt) {
    this.t += dt; const { W, H } = this.globe, c = this.cam; if (this.w !== W || this.hh !== H) { this.w = W; this.hh = H; c.aspect = W / H; c.fov = Math.atan(H / 2 / PPU / DIST) * 360 / PI; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    for (const id in this.f) { const f = this.f[id], p = this.p[id], q = f.st, v = this.v.set(p.x / W * 2 - 1, 1 - p.y / H * 2, .5).unproject(c).sub(c.position), k = -c.position.z / v.z; v.multiplyScalar(k).add(c.position); f.g.position.copy(v); const h = p.h / PPU; f.g.scale.setScalar(h);
      const t = this.t + (id === 'A' ? 0 : 2.3), br = sin(t * 1.7); f.k.position.y = q.up; f.k.scale.set(1 + q.sq * .5, 1 - q.sq + br * .0035, 1 + q.sq * .5); f.k.rotation.set(0, f.home + q.turn * .5, q.lean + sin(t * .8) * .008); f.hd.rotation.set(q.nod + sin(t * .9) * .012, q.turn * .9 + f.home * .12, q.tilt + sin(t * .63) * .018); f.sh.scale.setScalar(1 - q.up * 1.6);
      f.L.rotation.set(q.lx, 0, -q.l - br * .012); f.R.rotation.set(q.rx, 0, q.r + br * .012);
      const m = q.say > 0 ? q.say * this.mouth(t) : 0, big = Math.max(m, q.glad * .95); f.open.scale.set(Math.max(.001, big > .02 ? .75 + .3 * big : .001), Math.max(.001, big > .02 ? .3 + .95 * big : .001), big > .02 ? 1 : .001); f.smile.visible = big < .1;
      f.blink -= dt; if (f.blink < -.13) f.blink = 1.6 + Math.random() * 3.2; const shut = f.blink < 0 || q.glad > .6; f.eyes.forEach(e => e.visible = !shut); f.lids.forEach(e => e.visible = shut); f.brow.forEach(b => b.position.y = .2 + sin(.27) * .2335 + q.say * .004 * (1 + sin(t * 3)) + q.glad * .012); }
    r.autoClear = false; r.clearDepth(); r.render(this.s, c); r.autoClear = true;
  }
}

/* no WebGL on this device: two still pictures */
export class FlatCast {
  constructor(pics) { this.im = {}; ['A', 'B'].forEach(id => { const i = this.im[id] = new Image(); i.src = pics['friend' + id] || ''; i.style.cssText = 'position:absolute;pointer-events:none'; document.querySelector('#frost').before(i); }); }
  place(P) { for (const id in P) { const [x, y, h] = P[id]; Object.assign(this.im[id].style, { left: x - h * .55 + 'px', top: y - h * 1.05 + 'px', height: h * 1.1 + 'px', width: h * 1.1 + 'px' }); } }
  mood() {} talk() {} quiet() {} rest() {} to() {} wave() {} joy() {} no() {} busy() { return false; }
}
