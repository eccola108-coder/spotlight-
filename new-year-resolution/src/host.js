/* Lulu with baby Betsy has come out of the snow globe: she stands on the table next to it, talks, waves and is glad.
   Her own little scene and camera, as in part 2: a slide only says where her feet are and how tall she stands (in screen pixels). */
import * as THREE from 'three';
import gsap from 'gsap';
import { G, V, M, add, cap, ring, bake, keep, paint, ball } from '../../new-year/src/toys.js';
import { kid, reach, betsy, say } from './kit.js';
import { LULU } from './scenes.js';
const { PI, sin, cos, max, abs } = Math, PPU = 300, DIST = 15, PITCH = .15;
/* hands: H – both arms hold the baby (as in the book), W – the left one is free */
const HOLD = [.135, .375, .335], BASE = [.315, .335, .235];

export class Host {
  constructor(globe) {
    this.globe = globe; const s = this.s = new THREE.Scene(); s.environment = globe.s.environment; s.environmentIntensity = .42; this.cam = new THREE.PerspectiveCamera(20, 1, 2, 40); this.cam.position.set(0, sin(PITCH) * DIST, cos(PITCH) * DIST); this.cam.lookAt(0, 0, 0);
    const key = this.key = new THREE.DirectionalLight('#fff0dc', 2.3); key.position.set(-3, 6, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .5, far: 18 }); key.shadow.bias = -.0008; key.shadow.normalBias = .014; key.shadow.radius = 4; s.add(key, key.target); this.hemi = new THREE.HemisphereLight('#e9f0f5', '#e6d3c0', 1.25); s.add(this.hemi);
    const g = this.g = G(s), d = this.d = kid({ ...LULU, h: 1, long: 1.36, top: '#7c9b50', low: '#8d91bd', shoe: '#4f608c' }), u = d.userData; g.add(d); g.visible = false;
    const b = this.b = betsy(1.2, true); u.k.add(b); b.position.set(.292, .465, .2); b.rotation.set(-.08, .08, -.14);
    /* closed happy eyes, brows, lashes */
    const dark = M('#3a2f3a', { roughness: .3 }), R = .235, at = (az, el, r) => [sin(az) * cos(el) * r, .2 + sin(el) * r, cos(az) * cos(el) * r];
    this.lids = keep(G(u.head)); [-1, 1].forEach(q => { const e = G(this.lids, ...at(q * .36, .045, R * .985)); e.lookAt(...at(q * .36, .045, 5)); const l = ring(e, .028, .0055, dark, 0, -.008, .004, PI * .86); l.rotation.z = PI * .07; }); bake(this.lids); this.lids.visible = false;
    this.brow = keep(G(u.head)); [-1, 1].forEach(q => { const e = G(this.brow, ...at(q * .37, .25, R * .985)); e.lookAt(...at(q * .37, .25, 5)); const l = ring(e, .042, .0052, M('#7c3a24'), 0, -.034, 0, PI * .5); l.rotation.z = PI * .25; }); bake(this.brow);
    [-1, 1].forEach(q => [-.6, 0, .6].forEach(a => { const l = cap(u.eyes, .0032, .014, dark, sin(q * .36) * R * .985 + q * (.021 + .005 * cos(a)), .027 - abs(a) * .004 + a * .012, cos(q * .36) * R * .985 - .004); l.rotation.z = -q * (1 - a * .7); }));
    const tex = paint(256, 256, x => { const q = x.createRadialGradient(128, 128, 14, 128, 128, 128); q.addColorStop(0, 'rgba(66,44,52,.55)'); q.addColorStop(.45, 'rgba(66,44,52,.34)'); q.addColorStop(1, 'rgba(66,44,52,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); });
    const m = this.sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set(.03, .002, .02); m.renderOrder = -1; g.add(m);
    /* own copies of the materials: the globe's scene has other lights, so nothing is recompiled from frame to frame */
    const mm = new Map(); s.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material = mm.get(o.material) || mm.set(o.material, o.material.clone()).get(o.material); });
    this.p = { x: 0, y: 0, h: 10 }; this.st = { x: HOLD[0], y: HOLD[1], z: HOLD[2], turn: 0, nod: 0, tilt: 0, lean: 0, up: 0, sq: 0, say: 0, glad: 0, rock: 1 }; this.t = 0; this.v = V(); this.blink = 2; this.hand = V(); this.base = V(...BASE); globe.extra = this;
  }
  mood(evening) { gsap.to(this.key, { intensity: evening ? 1.75 : 2.3, duration: .6 }); gsap.to(this.hemi, { intensity: evening ? 1.0 : 1.25, duration: .6 }); this.key.color.set(evening ? '#ffe2c4' : '#fff0dc'); this.hemi.color.set(evening ? '#b9b6da' : '#e9f0f5'); }
  /* feet at (x, y), height h – screen pixels; nothing = she is not on this slide */
  place(P, now) { const p = this.p, g = this.g; gsap.killTweensOf(p); if (!P) { if (!g.visible) return; if (now) { g.visible = false; return; } this.stir(.6); gsap.to(p, { h: 1, duration: .35, ease: 'power2.in', onComplete: () => { g.visible = false; } }); return; }
    const [x, y, h] = P; if (now || !g.visible) { const pop = !now && !g.visible; g.visible = true; Object.assign(p, { x, y, h }); if (pop) { this.stir(1); gsap.fromTo(p, { h: 1 }, { h, duration: .6, delay: .15, ease: 'back.out(1.4)' }); } } else { this.stir(1); gsap.to(p, { x, y, h, duration: .8, ease: 'power3.inOut' }); } }
  busy() { return this.g.visible && (!!this.live || this.t < (this.awake || 0)); }
  stir(d = 1.6) { this.awake = max(this.awake || 0, this.t + d); }
  arm(p, o = {}) { return { x: p[0], y: p[1], z: p[2], ...o }; }
  rest() { gsap.killTweensOf(this.st); this.quiet(); this.stir(.9); gsap.to(this.st, this.arm(HOLD, { turn: 0, nod: 0, tilt: 0, lean: 0, up: 0, sq: 0, say: 0, glad: 0, duration: .45 })); }
  quiet() { if (this.tl) this.tl.kill(); this.tl = null; if (this.live) { this.st.say = 0; this.live = false; } }
  /* speaks for d seconds: the mouth moves, the free hand explains, then goes back to Betsy */
  talk(d) { this.quiet(); gsap.killTweensOf(this.st); this.live = true; this.from = this.t; const st = this.st, n = max(1, Math.round(d / 1.1)), tl = this.tl = gsap.timeline({ onComplete: () => { this.live = false; this.stir(2); } }), A = [[-.3, .5, .3], [-.36, .36, .26], [-.2, .42, .36]]; tl.to(st, { say: 1, duration: .12 }, 0); for (let i = 0; i < n - 1; i++) tl.to(st, this.arm(A[i % 3], { tilt: i % 2 ? .05 : -.05, turn: i % 2 ? .1 : -.06, duration: .45, ease: 'back.out(1.3)' }), i * d / n).to(st, { up: .018, duration: .2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, i * d / n); tl.to(st, this.arm(HOLD, { turn: .16, tilt: -.1, duration: .5 }), d * (n - 1) / n).to(st, { say: 0, duration: .15 }, d).to(st, { turn: 0, tilt: 0, duration: .5 }, d + .3); }
  wave() { const q = this.st; this.quiet(); this.stir(2.6); gsap.killTweensOf(q); this.tl = gsap.timeline().to(q, this.arm([-.42, .74, .12], { glad: 1, tilt: .05, duration: .35, ease: 'back.out(1.7)' })).to(q, { x: -.3, y: .79, duration: .17, yoyo: true, repeat: 5, ease: 'sine.inOut' }).to(q, this.arm(HOLD, { tilt: 0, glad: 0, duration: .5, ease: 'power2.inOut' })); }
  joy(n = 2) { const q = this.st; this.quiet(); this.stir(2.6); gsap.killTweensOf(q); q.say = 0; this.tl = gsap.timeline().to(q, this.arm([-.36, .82, .06], { glad: 1, duration: .28, ease: 'back.out(1.6)' })).to(q, { sq: .06, duration: .1 }, 0).to(q, { sq: 0, duration: .1 }, .1).to(q, { up: .1, duration: .22, ease: 'power2.out', yoyo: true, repeat: n * 2 - 1 }, .1).to(q, this.arm(HOLD, { glad: 0, nod: 0, tilt: 0, turn: 0, duration: .5, ease: 'power2.inOut' }), .4 + n * .44); }
  no() { const q = this.st; this.quiet(); this.stir(1.6); gsap.killTweensOf(q); q.say = 0; this.tl = gsap.timeline().to(q, { keyframes: { turn: [q.turn, -.38, .38, -.3, .22, 0] }, duration: .8, ease: 'sine.inOut' }); }
  draw(r, dt) {
    if (!this.g.visible) return; this.t += dt; const { W, H } = this.globe, c = this.cam; if (this.w !== W || this.hh !== H) { this.w = W; this.hh = H; c.aspect = W / H; c.fov = Math.atan(H / 2 / PPU / DIST) * 360 / PI; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    const p = this.p, q = this.st, d = this.d, u = d.userData, t = this.t, v = this.v.set(p.x / W * 2 - 1, 1 - p.y / H * 2, .5).unproject(c).sub(c.position), k = -c.position.z / v.z; v.multiplyScalar(k).add(c.position); this.g.position.copy(v); const h = p.h / PPU; this.g.scale.setScalar(h); this.key.position.set(v.x - 3, v.y + 6, 7); this.key.target.position.set(v.x, v.y + h * .5, 0); const S = this.key.shadow.camera, z = max(.3, h * .85); if (abs(S.right - z) > .02) { S.right = S.top = z; S.left = S.bottom = -z; S.updateProjectionMatrix(); }
    const rk = sin(t * 1.5) * q.rock, br = sin(t * 1.7); u.k.position.y = q.up; u.k.scale.set(1 + q.sq * .5, 1 - q.sq + br * .003, 1 + q.sq * .5); u.k.rotation.set(0, -.04 + q.turn * .4, q.lean + rk * .018); u.head.rotation.set(q.nod + sin(t * .9) * .012, q.turn * .9 + .04, q.tilt - .04 + sin(t * .63) * .02); this.sh.scale.setScalar(1 - q.up * 1.6);
    this.hand.set(q.x, q.y + br * .003, q.z); reach(d, 'L', this.hand); reach(d, 'R', this.base);
    const m = this.live && q.say > 0 ? q.say * (.3 + .7 * abs(sin(t * 8.3) * .7 + sin(t * 13.1) * .45)) : 0; if (q.glad > .3) say(d, q.glad, 1); else say(d, m);
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3.2; const shut = q.glad > .6; this.lids.visible = shut; u.eyes.visible = !shut; u.eyes.scale.y = this.blink < 0 ? .1 : 1; this.brow.position.y = q.glad * .012 + m * .006;
    const b = this.b.userData; b.head.rotation.set(0, -.25 + sin(t * .7) * .3, sin(t * 1.3) * .08); b.eyes.scale.y = (t + 1.3) % 3.9 < .14 ? .1 : 1; this.b.position.y = .465 + br * .003; this.b.rotation.z = -.14 + rk * .03;
    r.autoClear = false; r.clearDepth(); r.render(this.s, c); r.autoClear = true;
  }
}
/* no WebGL on this device: a still picture */
export class FlatHost {
  constructor(pics) { const i = this.im = new Image(); i.src = pics.host || ''; i.style.cssText = 'position:absolute;pointer-events:none'; i.hidden = true; document.querySelector('#frost').before(i); }
  place(P) { this.im.hidden = !P; if (!P) return; const [x, y, h] = P; Object.assign(this.im.style, { left: x - h * .55 + 'px', top: y - h * 1.05 + 'px', height: h * 1.1 + 'px', width: h * 1.1 + 'px' }); }
  mood() {} talk() {} quiet() {} rest() {} wave() {} joy() {} no() {} busy() { return false; }
}
