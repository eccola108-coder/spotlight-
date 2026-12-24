/* The little winter town where the message comes to life. One scene for the whole lesson: the camera flies from place to place.
   A slide only says which shot it wants (SHOTS) and where on the screen its middle is (slot). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { V, G, U, flake, rng } from '../../new-year/src/toys.js';
import { tool } from '../../new-year/src/input.js';
import { person, pose, LOOK, rest } from './people.js';
import * as P from './places.js';

const { PI, sin, cos, min, max, abs } = Math, FOV = 24, TAN = Math.tan(FOV * PI / 360), lerp = (a, b, k) => a + (b - a) * k;
/* day 0 → late afternoon 1 → dusk 2 → night 3 */
const TOD = [
  { top: '#86b0cf', low: '#eef0ec', sun: '#fff6e2', far: '#a9c0d6', key: '#fff2de', kp: 2.75, hs: '#dfeaf4', hg: '#dcdce2', hp: 1.25, env: .42, glow: 0, stars: 0, au: 0, k: [-3.2, 4.6, 3.4] },
  { top: '#8fb0cd', low: '#f1dfcd', sun: '#fbe6c6', far: '#a3b4cf', key: '#ffe6c4', kp: 2.35, hs: '#d6e0ee', hg: '#ddd0ca', hp: 1.08, env: .36, glow: .16, stars: 0, au: 0, k: [-4.2, 3.4, 2.7] },
  { top: '#56679c', low: '#eeb9a4', sun: '#ffcf9f', far: '#7d8ab2', key: '#ffc6a0', kp: 1.65, hs: '#a9b5da', hg: '#c9a5a6', hp: .98, env: .3, glow: .85, stars: .15, au: 0, k: [-4.4, 2.8, 2.4] },
  { top: '#1f2d58', low: '#6f7db0', sun: '#8d92c0', far: '#4d5c8f', key: '#c4d2fa', kp: 1.25, hs: '#7f90c8', hg: '#5f6690', hp: .82, env: .24, glow: 1, stars: 1, au: .62, k: [-2.6, 4.8, 3.2] }
].map(m => { ['top', 'low', 'sun', 'far', 'key', 'hs', 'hg'].forEach(k => { m[k] = new THREE.Color(m[k]); }); m.k = V(...m.k); return m; });

/* at = what we look at, az / el = from where (degrees), w × h = how much of the town must fit into the slot */
export const SHOTS = {
  cover: { at: [0, 1.02, .2], az: 5, el: 5.5, w: 5.6, h: 3.3 }, wide: { at: [0, .8, -.1], az: 0, el: 13, w: 6.4, h: 3.4 },
  rink: { at: [0, .42, .35], az: 8, el: 14, w: 3.1, h: 1.8 }, skate: { at: [.05, .42, .55], az: 10, el: 9, w: 2.1, h: 1.35 }, tree: { at: [-.5, 1.18, -1.15], az: 9, el: 4, w: 2.2, h: 2.65 }, meet: { at: [-.12, .92, -.85], az: 8, el: 5, w: 2.0, h: 1.95 },
  clock: { at: [.42, 1.32, -1.07], az: 3, el: 3, w: .74, h: .74 }, day: { at: [-3.03, .57, 1.02], az: 25, el: 5, w: 1.0, h: .95 }, scarf: { at: [-2.0, .42, .3], az: -6, el: 4, w: 1.15, h: .98 }, home: { at: [-2.3, .66, .1], az: -4, el: 6, w: 2.1, h: 1.6 },
  cold: { at: [-1.25, .5, 1.72], az: 10, el: 5, w: 1.5, h: 1.2 }, cafe: { at: [2.5, .82, -.15], az: -20, el: 7, w: 2.5, h: 2.0 }, mugs: { at: [1.98, .54, 1.03], az: -14, el: 20, w: .72, h: .5 }, table: { at: [1.98, .56, .9], az: -14, el: 10, w: 1.9, h: 1.3 },
  lucy: { at: [.62, .56, 1.75], az: 10, el: 3, w: 1.0, h: 1.0 }, ben: { at: [-1.16, .5, 1.6], az: 6, el: 5, w: 1.6, h: 1.25 }, all: { at: [0, .55, .4], az: 4, el: 8, w: 2.5, h: 1.6 }, hill: { at: [1.9, .52, -2.2], az: -20, el: 11, w: 2.3, h: 1.5 }, pals: { at: [-1.98, .42, .75], az: -4, el: 4, w: 1.35, h: 1.02 }, kids: { at: [-1.16, .5, 1.72], az: 2, el: 5, w: 1.9, h: 1.3 }, party: { at: [0, 1.0, .1], az: -4, el: 5, w: 4.6, h: 3.1 }
};

export class Town {
  constructor(canvas, { low = false } = {}) {
    this.cv = canvas; this.low = low; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    const s = this.s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); s.fog = new THREE.Fog('#fff', 6, 17);
    this.cam = new THREE.PerspectiveCamera(FOV, 1, .3, 60); this.key = new THREE.DirectionalLight('#fff', 2.4); this.key.castShadow = true; const c = this.key.shadow; c.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); Object.assign(c.camera, { left: -3.9, right: 3.9, top: 3, bottom: -3, near: .5, far: 15 }); c.bias = -.0007; c.normalBias = .02; c.radius = 4; s.add(this.key, this.key.target); this.key.target.position.set(0, 0, .1);
    this.hemi = new THREE.HemisphereLight('#fff', '#ccc', 1.2); s.add(this.hemi); this.pts = [[-.5, .8, -.3, '#ffc88c', 1.4, 2.6], [2.25, .7, .45, '#ffbe7a', 1.4, 2.3]].map(([x, y, z, q, p, d]) => { const l = new THREE.PointLight(q, 0, d, 1.7); l.position.set(x, y, z); l.p = p; s.add(l); return l; }); [this.key, this.hemi, ...this.pts].forEach(l => l.layers.enable(1));
    this.mir = new THREE.WebGLRenderTarget(low ? 384 : 640, low ? 256 : 420, { type: THREE.HalfFloatType }); /* the mirror is drawn with the same colours as the screen, so that no material has to change its program twice a frame */ this.mir.isXRRenderTarget = true; this.mir.texture.colorSpace = THREE.SRGBColorSpace; this.mcam = new THREE.PerspectiveCamera(); this.mcam.layers.set(1); this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    const h = this.halo = new P.Halo(), w = this.w = G(s); this.sky = P.sky(w); this.land = P.land(w); this.ice = P.rink(w, this.mir); P.lights(w, h); this.tree = P.bigTree(w, h); this.clock = P.clock(w, h); this.cal = P.calendar(w); this.home = P.samHouse(w, h); this.cafe = P.cafe(w, h); this.table = P.table(w); P.woods(w);
    [[-.25, -3.9, .05, 1.0, .62, '#c9a78f', '#5f6f8f'], [.75, -4.6, -.1, 1.05, .62, '#cfd3cf', '#8f574d'], [-1.9, -4.4, .3, 1.0, .6, '#d9c39a', '#6f5a58'], [4.7, -1.6, -.7, 1.0, .6, '#c5b3a3', '#5f7a86'], [-4.4, -2.2, .6, 1.05, .62, '#bcc8cc', '#8f574d']].forEach(a => P.hut(w, a[0], a[1], a[2], a[3], a[4], a[5], a[6], h, { door: '#7d5648' }));
    [[-3.55, .5], [1.75, -1.0], [-1.45, -.95], [2.95, .75]].forEach(([x, z]) => P.lampPost(w, x, z, h)); P.bench(w, .98, -1.72, -.3); this.sledge = P.sledge(w, null); P.skis(w, 2.95, -1.95); this.mail = P.letter(w); this.snowman = P.snowman(w); this.hang = P.hangScarf(this.home); h.done(w);
    this.p = {}; ['lucy', 'sam', 'ben'].forEach(id => { const q = this.p[id] = person(LOOK[id]); w.add(q.g); });
    this.flakes(); this.puff(); w.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o !== this.land && o !== this.ice && !o.isPoints) o.layers.enable(1); });
    /* what never moves is counted only once */
    const live = new Set([this.tree.star, this.cafe.smoke, this.hang, this.clock, this.cal, this.table, this.sledge, this.mail, this.snowman, ...Object.values(this.p).map(q => q.g)]), calm = o => { if (live.has(o)) return; o.updateMatrix(); o.matrixAutoUpdate = false; o.children.forEach(calm); }; calm(w); s.matrixWorldAutoUpdate = false;
    /* everything that can be told with a number */
    this.S = { tod: 1, clock: 12, cal: 0, mug: 0, snow: .25, hang: 1, wind: 0, mail: 0, way: 1, sled: 0, star: 0, hop: 0 }; this.t = 0; this.last = 0; this.fr = 0; this.slow = 0; this.sum = this.cnt = 0; this.dpr = 1; this.off = false; this.lively = 0; this.lips = null; this.c = { x: 0, y: .6, z: 0, az: 0, el: 12, w: 4, h: 2.5 }; this.slotR = { x: 0, y: 0, w: 800, h: 600 }; this.acts = {};
    this.reset(); this.resize(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  /* where everybody is when nothing special happens */
  reset() {
    const { lucy, sam, ben } = this.p; this.stopActs(); this.rider = null; gsap.killTweensOf(this.S); gsap.killTweensOf(this.c); this.yaw = 0; Object.assign(this.S, { tod: 1, clock: 12, cal: 0, mug: 0, snow: .25, hang: 1, wind: 0, mail: 0, way: 1, sled: 0, star: 0, hop: 0 }); [lucy, sam, ben].forEach(p => { gsap.killTweensOf(p.st); Object.assign(p.st, rest, { vis: 1, tel: 0, on: 0, ph: 0, y: 0 }); });
    Object.assign(lucy.st, { x: .62, z: 1.75, ry: .2, s: .62 }); Object.assign(sam.st, { x: -1.96, z: .72, ry: .4, s: .5, wear: 0 }); Object.assign(ben.st, { x: -1.16, z: 1.35, ry: .1, s: .49, vis: 0 }); this.lips = null; this.table.brew('#6a4031', true); this.stir();
  }
  put(id, o) { const p = this.p[id]; gsap.killTweensOf(p.st); Object.assign(p.st, o); this.stir(); }
  to(id, o) { this.stir((o.duration || .5) + (o.delay || 0)); return gsap.to(id === 'S' ? this.S : this.p[id].st, { duration: .5, ease: 'power2.out', overwrite: 'auto', ...o }); }

  /* ---------- small actions (named, so a new slide can stop them) ---------- */
  act(name, f) { this.acts[name] = f; } stopActs() { this.acts = {}; Object.values(this.tls || {}).forEach(t => t.kill()); this.tls = {}; }
  tl(name) { if (this.tls && this.tls[name]) this.tls[name].kill(); return (this.tls = this.tls || {})[name] = gsap.timeline({ onUpdate: () => this.stir(.2) }); }
  /* skating round the rink: u = where on the oval */
  glide(id, { u = 0, v = .55, k = .66 } = {}) { const q = this.p[id].st; Object.assign(q, { on: 1, tel: 0, ov: 1, u, ok: k, lean: -.08 * Math.sign(v) }); this.act('skate' + id, dt => { q.u += v * dt; q.sk = min(1, q.sk + dt * 2); q.ph += dt * 3.4; this.lively = this.t + .2; }); this.oval(q, v); }
  /* u = the place on the ice, as an angle; ov = 1 forwards, −1 the other way round */
  oval(q) { const R = P.RINK; q.x = R.x + cos(q.u) * R.rx * q.ok; q.z = R.z + sin(q.u) * R.rz * q.ok; q.y = .02; q.ry = Math.atan2(-sin(q.u) * R.rx * q.ov, cos(q.u) * R.rz * q.ov); }
  halt(id) { delete this.acts['skate' + id]; this.p[id].st.ov = 0; this.to(id, { sk: 0, lean: 0, duration: .4 }); }
  jump(id, n = 2) { const q = this.p[id].st, T = this.tl('jump' + id), y0 = q.y; T.to(q, { l: 2.45, r: 2.45, lx: 0, rx: 0, glad: 1, duration: .26, ease: 'back.out(1.6)' }).to(q, { sq: .07, duration: .1 }, 0).to(q, { sq: 0, duration: .1 }, .1).to(q, { up: .16, duration: .22, ease: 'power2.out', yoyo: true, repeat: n * 2 - 1 }, .1).to(q, { l: .3, r: .3, glad: 0, up: 0, duration: .4, ease: 'power2.inOut' }, .35 + n * .44); q.y = y0; return T; }
  wave(id, side = 'r') { const q = this.p[id].st, T = this.tl('wave' + id), x = side + 'x'; return T.to(q, { [side]: 2.4, [x]: 0, glad: 1, duration: .32, ease: 'back.out(1.7)' }).to(q, { [side]: 2.0, duration: .17, yoyo: true, repeat: 5, ease: 'sine.inOut' }).to(q, { [side]: .3, glad: 0, duration: .4, ease: 'power2.inOut' }); }

  /* ---------- snow in the air, breath ---------- */
  flakes() { const n = this.low ? 150 : 260, r = rng(5), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a.set([r(), r(), r()], i * 3); b.set([.5 + r() * r() * 1.2, r()], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('b', new THREE.BufferAttribute(b, 2)); this.fu = { t: { value: 0 }, k: { value: .3 }, w: { value: 0 }, px: { value: 300 }, o: { value: V() } };
    const m = this.fl = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.fu, vertexShader: 'attribute vec2 b;uniform float t,k,w,px;uniform vec3 o;varying float a;void main(){vec3 B=vec3(6.,3.6,5.);vec3 q=position*B;q.y-=t*(.16+b.x*.12)*(1.+w*.8);q.x+=sin(t*.6+b.y*30.)*.12+t*w*1.6;q.z+=cos(t*.5+b.y*20.)*.1;vec3 c=o-B*.5;q=c+mod(q-c,B);q.y=mod(position.y*B.y-t*(.16+b.x*.12)*(1.+w*.8),B.y);a=step(b.y,k)*smoothstep(0.,.12,q.y)*smoothstep(B.y,B.y-.5,q.y);vec4 e=modelViewMatrix*vec4(q,1.);a*=smoothstep(.7,1.6,-e.z);gl_Position=projectionMatrix*e;gl_PointSize=min(px*.03*b.x/-e.z,px*.02);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*smoothstep(1.,.3,d)*.92);}' })); m.frustumCulled = false; m.renderOrder = 7; this.s.add(m); }
  puff() { this.br = {}; ['lucy', 'sam', 'ben'].forEach(id => { this.br[id] = [0, 1, 2].map(() => P.cloud(this.s)); }); }
  breath() { for (const id in this.br) { const p = this.p[id], k = p.st.cold; this.br[id].forEach((m, i) => { m.visible = k > .05 && p.g.visible; if (!m.visible) return; const q = (this.t * .5 + i * .12) % 1, h = p.hd.localToWorld(V(.02 + q * .16, .14 + q * .1, .27 + q * .3)); m.position.copy(h); m.scale.setScalar(.05 + q * .19); m.material.opacity = .5 * k * sin(PI * min(1, q * 1.45)) * (q < .69 ? 1 : 0); }); } }
  /* the message flies in a curve from one telephone to the other */
  post() { const k = this.S.mail, m = this.mail; m.visible = k > .001 && k < .999; if (!m.visible) return; const a = this.hand('lucy'), b = this.hand('sam'), [p, q] = this.S.way > 0 ? [a, b] : [b, a], c = p.clone().lerp(q, .5); c.y += .5 + p.distanceTo(q) * .22; c.z += .25; const e = 1 - k; m.position.set(e * e * p.x + 2 * e * k * c.x + k * k * q.x, e * e * p.y + 2 * e * k * c.y + k * k * q.y, e * e * p.z + 2 * e * k * c.z + k * k * q.z); m.rotation.set(-.1, sin(k * PI * 2) * .5, (q.x > p.x ? -1 : 1) * (.32 - k * .64)); m.scale.setScalar(1.5 * Math.max(.01, min(1, k * 6, (1 - k) * 6))); this.lively = this.t + .2; }
  hand(id) { const p = this.p[id]; return p.g.visible ? p.R.userData.hand.getWorldPosition(V()).add(V(0, .06, .06)) : V(0, .5, 1); }
  /* the sledge under the hill, or coming down with somebody on it */
  slide() { const k = this.S.sled, x = 2.05 - .75 * k, z = -2.75 + 1.75 * k, g = this.sledge, e = .04; const y = P.height(x, z), y2 = P.height(x - .75 * e, z + 1.75 * e); g.position.set(x, y + .005, z); g.rotation.set(0, -Math.atan2(1.75, -.75), 0); g.children.length && (g.rotation.order = 'YXZ', g.rotation.z = -Math.atan2(y - y2, 1.9 * e)); if (this.rider) { const q = this.p[this.rider].st; Object.assign(q, { x: x + .05, y: y - .03, z: z - .1, ry: Math.atan2(-.75, 1.75), sit: 1 }); } }

  /* ---------- light of the day ---------- */
  mood() {
    const v = this.S.tod; if (this.mv === v) return; this.mv = v; const i = min(2, Math.floor(v)), k = v - i, a = TOD[i], b = TOD[i + 1], C = (o, n) => o.copy(a[n]).lerp(b[n], k), N = n => lerp(a[n], b[n], k), y = this.sky;
    C(y.top.value, 'top'); C(y.low.value, 'low'); C(y.sun.value, 'sun'); C(y.far.value, 'far'); y.stars.value = N('stars'); y.au.value = N('au'); C(this.s.fog.color, 'low'); this.s.fog.color.lerp(y.far.value, .18); C(this.key.color, 'key'); this.key.intensity = N('kp'); C(this.hemi.color, 'hs'); C(this.hemi.groundColor, 'hg'); this.hemi.intensity = N('hp'); this.s.environmentIntensity = N('env'); this.key.position.copy(a.k).lerp(b.k, k); this.glow = N('glow'); this.stir(.1);
  }

  /* ---------- the camera ---------- */
  shotOf(s) { return typeof s === 'string' ? SHOTS[s] : s; }
  shot(name, { now = false, d = 1.5, ease = 'power2.inOut' } = {}) { const s = this.shotOf(name), o = { x: s.at[0], y: s.at[1], z: s.at[2], az: s.az, el: s.el, w: s.w, h: s.h }; this.at = name; gsap.killTweensOf(this.c); if (now) { Object.assign(this.c, o); this.stir(); return; } this.stir(d); gsap.to(this.c, { ...o, duration: d, ease }); }
  slot(x, y, w, h, now = false) { gsap.killTweensOf(this.slotR); if (now) { Object.assign(this.slotR, { x, y, w, h }); this.stir(); } else { this.stir(.9); gsap.to(this.slotR, { x, y, w, h, duration: .9, ease: 'power2.inOut' }); } }
  view() {
    const c = this.c, s = this.slotR, W = this.W, H = this.H, d = max(c.w / 2 / (TAN * s.w / H), c.h / 2 / (TAN * s.h / H)), a = (c.az - (this.yaw || 0)) * PI / 180, e = c.el * PI / 180, m = this.cam; m.position.set(c.x + sin(a) * cos(e) * d, max(.12, c.y + sin(e) * d), c.z + cos(a) * cos(e) * d); m.lookAt(c.x, c.y, c.z); m.near = max(.05, min(.4, d * .08)); m.setViewOffset(W, H, W / 2 - s.x - s.w / 2, H / 2 - s.y - s.h / 2, W, H); m.updateMatrixWorld(); this.dist = d;
    const px = H / 2 / TAN * this.dpr; this.halo.u.px.value = px; this.fu.px.value = px; U.px.value = px; this.fu.o.value.set(c.x, 1.8, c.z + min(1.6, d * .2)); this.s.fog.near = max(6, d * 1.05); this.s.fog.far = max(20, d * 1.5 + 12);
  }
  resize(W = innerWidth, H = innerHeight) { this.W = W; this.H = H; const cap = Math.sqrt((this.low ? 1.5e6 : 2.5e6) / (W * H)), top = min(window.devicePixelRatio || 1, 2, cap); this.dpr = max(1, min(top, 1.15), top - this.slow); this.r.setPixelRatio(this.dpr); this.r.setSize(W, H, false); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; if (this.win) this.frame(null); this.cam.aspect = W / H; this.stir(); }
  /* the town seen through a window in the page (null = the whole screen) */
  frame(b, r = 30) { const s = this.cv.style; this.win = b; if (!b) { s.clipPath = ''; this.r.setScissorTest(false); } else { const [x, y, w, h] = b; s.clipPath = `inset(${y}px ${this.W - x - w}px ${this.H - y - h}px ${x}px round ${r}px)`; this.r.setScissor(x, this.H - y - h, w, h); this.r.setScissorTest(true); } this.stir(); }
  inside(x, y) { const b = this.win; return !b || (x > b[0] && y > b[1] && x < b[0] + b[2] && y < b[1] + b[3]); }
  /* what lies under the finger */
  poke(x, y) { const L = []; const see = (n, v, r) => { const [a, b] = this.px(v), [, c] = this.px(v.clone().add(V(0, r, 0))), d = Math.hypot(a - x, b - y) / Math.max(30, Math.abs(b - c)); if (d < 1.25) L.push([d, n]); }; for (const id in this.p) if (this.p[id].g.visible) { const p = this.p[id]; see(id, p.g.localToWorld(V(0, .62, 0)), .62 * p.st.s); } see('snowman', V(-1.16, .42, 1.78), .4); see('tree', V(-.7, 1.3, -1.1), .7); see('clock', V(.42, 1.32, -1.0), .25); see('mugs', V(1.98, .52, 1.05), .22); L.sort((a, b) => a[0] - b[0]); const n = L[0] && L[0][1]; if (!n) return null;
    if (this.p[n]) { const q = this.p[n].st; if (q.ov || q.sit) this.tl('hi' + n).to(q, { l: 2.3, r: 2.3, glad: 1, duration: .3 }).to(q, { l: .3, r: .3, glad: 0, duration: .4 }, 1); else (Math.random() < .5 ? this.wave(n, q.tel ? 'l' : 'r') : this.jump(n, 1)); } else if (n === 'snowman') gsap.fromTo(this.S, { hop: 0 }, { hop: 1, duration: .8, ease: 'sine.inOut', onUpdate: () => this.stir(.2) }); else if (n === 'tree') { gsap.fromTo(this.S, { star: 0 }, { star: PI * 2, duration: 1.4, ease: 'power2.inOut', onUpdate: () => this.stir(.2) }); } else if (n === 'mugs') gsap.fromTo(this.S, { mug: 0 }, { mug: 1, duration: 2, ease: 'none', onUpdate: () => this.stir(.2) }); return n; }
  px(v) { const q = v.clone().project(this.cam); return [(q.x + 1) / 2 * this.W, (1 - q.y) / 2 * this.H]; }
  headPx(id) { const p = this.p[id]; return this.px(p.hd.localToWorld(V(0, .62, 0))); }

  /* ---------- the mirror in the ice ---------- */
  mirror() {
    const c = this.cam, m = this.mcam, y = .02, f = V(0, 0, -1).applyQuaternion(c.quaternion), u = V(0, 1, 0).applyQuaternion(c.quaternion), r = this.r, h = this.halo.u.px, k = h.value;
    /* the same camera under the ice: everything is looked at from the mirrored place, left and right change sides */
    m.position.set(c.position.x, 2 * y - c.position.y, c.position.z); m.up.set(u.x, -u.y, u.z); m.lookAt(m.position.x + f.x, m.position.y - f.y, m.position.z + f.z); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrix.elements[8] *= -1; m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); m.updateMatrixWorld();
    this.ice.u.mm.value.copy(this.bias).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); h.value = k * this.mir.height / (this.H * this.dpr); r.setRenderTarget(this.mir); r.clear(); r.render(this.s, m); r.setRenderTarget(null); h.value = k;
  }

  /* ---------- pictures ---------- */
  stir(s = .4) { this.awake = max(this.awake || 0, (this.t || 0) + s); }
  busy() { return this.t < (this.awake || 0) || this.t < this.lively || !!this.lips; }
  loop(now) {
    requestAnimationFrame(this.loop); if (this.stop || this.off || document.hidden) { this.last = now; this.still0 = true; return; }
    /* while someone writes, the line goes first */
    const raw = now - this.last, busy = this.busy(), pen = tool.ink || performance.now() - tool.inkT < 350; if (raw < (pen ? 62 : busy ? 11 : 30)) return; this.last = now; if (busy && !pen && !this.still0) this.pace(raw); this.still0 = !busy || pen; this.draw(min(.05, raw / 1000), busy, pen);
  }
  draw(dt, busy = true, pen = false) { const n = this.fr++; this.step(dt); this.r.info.reset(); this.r.shadowMap.needsUpdate = n < 2 || (!pen && n % (busy ? 2 : 3) === 1); if (this.seesIce()) { if (n < 2 || n % 2 === 0 || !busy) this.mirror(); this.ice.u.mk.value = 1; } this.r.render(this.s, this.cam); }
  seesIce() { return this.at !== 'clock' && this.at !== 'mugs' && this.at !== 'hook'; }
  pace(raw) { if (raw > 150) return; this.sum += raw; if (++this.cnt < 45) return; const a = this.sum / this.cnt; this.sum = this.cnt = 0; if (a < 21 || this.dpr <= min(window.devicePixelRatio || 1, 1.15)) return; this.slow += .25; this.resize(this.W, this.H); }
  step(dt) {
    this.t += dt; const t = this.t, S = this.S; for (const k in this.acts) this.acts[k](dt); this.mood(); P.light(this.glow); this.halo.u.k.value = this.glow * .55; this.halo.u.t.value = this.sky.t.value = this.fu.t.value = t; this.fu.k.value = S.snow; this.fu.w.value = S.wind; this.pts.forEach(l => { l.intensity = l.p * this.glow * .9; });
    this.clock.set(S.clock); this.cal.set(S.cal); this.table.fill(S.mug, t); this.cafe.smoke.step(t * .5, .8); this.hang.visible = S.hang > .5; if (this.hang.visible) this.hang.step(t); this.snowman.userData.live(t); const lip = this.lips ? this.lips() : 0; for (const id in this.p) if (this.p[id].st.ov) this.oval(this.p[id].st); this.slide(); this.tree.star.rotation.y = S.star; const sn = this.snowman; sn.position.y = abs(sin(S.hop * PI * 2)) * .1; sn.scale.set(1, 1 - .06 * abs(cos(S.hop * PI * 2)) * (S.hop % 1 ? 1 : 0), 1); for (const id in this.p) pose(this.p[id], t + id.length, dt, lip); this.view(); this.w.updateMatrixWorld(); this.breath(); this.post(); this.s.updateMatrixWorld();
  }
}
