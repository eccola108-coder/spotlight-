// The word as real letters: extruded, glossy, with a shadow on the floor. World units = stage pixels, y upwards.
import * as THREE from 'three';
import GLYPHS from 'glyphs';
import { Magic, GOLD, rnd } from './magic.js';

export const COL = { base: '#2b3f78', mark: '#eda21c', ing: '#dd4b38', bad: '#d3281d' };
const geo = {};
export function geometry(ch) {
  if (geo[ch]) return geo[ch];
  const sp = new THREE.ShapePath(), g = GLYPHS.g[ch], E = 1 / GLYPHS.upm;
  for (const c of g.c) {
    if (c[0] === 'M') sp.moveTo(c[1] * E, c[2] * E);
    else if (c[0] === 'L') sp.lineTo(c[1] * E, c[2] * E);
    else if (c[0] === 'Q') sp.quadraticCurveTo(c[1] * E, c[2] * E, c[3] * E, c[4] * E);
    else if (c[0] === 'C') sp.bezierCurveTo(c[1] * E, c[2] * E, c[3] * E, c[4] * E, c[5] * E, c[6] * E);
  }
  const G = new THREE.ExtrudeGeometry(sp.toShapes(GLYPHS.ccw), { depth: .15, bevelEnabled: true, bevelThickness: .038, bevelSize: .020, bevelOffset: -.004, bevelSegments: 5, curveSegments: 9 });
  G.translate(-g.w * E / 2, 0, -.075);
  return geo[ch] = G;
}
export const adv = ch => GLYPHS.g[ch].w / GLYPHS.upm + .028;
export const width = s => [...s].reduce((a, c) => a + adv(c), 0);

export class Letters {
  constructor(cv) {
    this.cv = cv;
    this.L = [];
    this.fx = [];
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.VSMShadowMap;
    const s = this.s = new THREE.Scene();
    s.environment = this.env(r);
    s.environmentIntensity = .34;
    s.add(new THREE.HemisphereLight('#ffffff', '#aab4de', .75));
    const k = this.key = new THREE.DirectionalLight('#fff3e2', 2.3);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 768);
    k.shadow.radius = 9; k.shadow.blurSamples = 18; k.shadow.bias = -.0004;
    s.add(k, k.target);
    const fl = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(3200, 1600), new THREE.ShadowMaterial({ color: '#1c2450', opacity: .24, depthWrite: false })); fl.renderOrder = -1;
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    s.add(fl);
    this.cam = new THREE.PerspectiveCamera();
    this.cam.matrixAutoUpdate = true;
    this.magic = new Magic(s); this.plan = []; this.clock = 0; this.slow = 0; this.auto = true;
    this.pale = new THREE.MeshStandardMaterial({ roughness: .4, transparent: true, opacity: .5, depthWrite: false });
    // every material is prepared now, so that the first effect does not stutter
    const l = this.make('o', 'base', 0, 0), g = new THREE.Mesh(l.m.geometry, this.pale); s.add(g);
    try { r.compile(s, this.cam); } catch (e) { /* only a head start */ }
    s.remove(g); this.kill(l);
  }
  env(r) {                                          // a soft studio: bright ceiling, two windows
    const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    box(30, 30, 30, 0, 0, 0, '#aeb6cf', .75);
    box(14, .2, 12, 0, 12, 2, '#fff', 5); box(.2, 9, 9, -13, 4, 5, '#fff2df', 7); box(.2, 9, 7, 13, 3, 3, '#e6efff', 3); box(20, 5, .2, 0, 5, 14, '#fff', 1.6);
    const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
  // the camera looks from above with a shifted lens: z = 0 maps one to one onto the stage
  size(W, H, px, area) {
    this.W = W; this.H = H; this.area = area;
    this.px = px; this.r.setPixelRatio(px * (this.less || 1)); this.r.setSize(W, H, false); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    const D = 2700, h = D * Math.tan(13 * Math.PI / 180), n = 200, c = this.cam, y = -H / 2 + h;
    c.position.set(W / 2, y, D); c.updateMatrixWorld();
    c.projectionMatrix.makePerspective(-W / 2 * n / D, W / 2 * n / D, (0 - y) * n / D, (-H - y) * n / D, n, 6000);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const k = this.key, cx = area.cx, fy = -(area.base + area.em * .30);
    this.floor.position.set(cx, fy, 0); this.magic.floor = fy;
    k.target.position.set(cx, fy, 0); k.position.set(cx - 400, fy + 1040, 860); k.target.updateMatrixWorld();
    Object.assign(k.shadow.camera, { left: -560, right: 560, top: 430, bottom: -330, near: 200, far: 2600 }); k.shadow.camera.updateProjectionMatrix();
    this.slots(true);
  }
  make(ch, role, x, y) {
    const m = new THREE.Mesh(geometry(ch), new THREE.MeshPhysicalMaterial({ color: COL[role], roughness: .32, clearcoat: .75, clearcoatRoughness: .16 }));
    m.castShadow = true; m.receiveShadow = false;
    m.material.emissive.set(role === 'mark' ? '#ffb52e' : role === 'ing' ? '#ff8a5c' : '#6f8fe6'); m.material.emissiveIntensity = 0;
    const l = { ch, role, m, home: new THREE.Color(COL[role]), bob: 0, p: { x, y, z: 0, rx: 0, ry: 0, rz: 0, s: 1, q: 0, g: 0 }, v: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0, q: 0, g: 0 }, t: { x, y, z: 0, rx: 0, ry: 0, rz: 0, s: 1, q: 0, g: 0 } };
    this.s.add(m); this.live = true;
    return l;
  }
  kill(l) { this.s.remove(l.m); l.m.material.dispose(); }
  clear() { [...this.L, ...(this.tail || []), ...this.fx.map(f => f.l)].forEach(l => this.kill(l)); this.L = []; this.tail = null; this.fx = []; this.plan = []; this.held = null; this.magic.clear(); this.live = true; }

  // — layout —
  fit(full) { const a = this.area; this.em = Math.min(a.em, a.w / width(full)); }
  slots(jump) {
    if (!this.area || !this.L.length) return;
    this.fit(this.full);
    let w = this.L.reduce((a, l) => a + adv(l.ch) * this.em, 0), x = this.area.cx - w / 2;
    for (const l of this.L) { const k = adv(l.ch) * this.em; l.t.x = x + k / 2; l.t.y = -this.area.base; x += k; if (jump) Object.assign(l.p, { x: l.t.x, y: l.t.y }); }
    this.endX = x;
    if (this.tail && !this.held) this.park(jump);
    this.live = true;
  }
  park(jump) {
    let w = this.tail.reduce((a, l) => a + adv(l.ch) * this.em, 0), x = this.area.parkX - w / 2;
    for (const l of this.tail) { const k = adv(l.ch) * this.em; l.t.x = x + k / 2; l.t.y = -this.area.park; x += k; if (jump) Object.assign(l.p, { x: l.t.x, y: l.t.y }); }
  }
  word(base, full, roles) {
    this.clear(); this.full = full;
    [...base].forEach((ch, i) => this.L.push(this.make(ch, roles ? roles[i] : 'base', 0, 0)));
    this.slots(true);
    this.L.forEach((l, i) => { l.p.y += 420 + i * 95; l.p.rz = (i % 2 ? .25 : -.25); });
  }
  bringTail() {                                     // three comets
    const m = this.magic;
    this.tail = [...'ing'].map(ch => this.make(ch, 'ing', 0, 0));
    this.park(true);
    this.tail.forEach((l, i) => {
      const to = { ...l.t }; Object.assign(l.p, { x: to.x + 980 + i * 60, y: to.y + 420, rz: -3.4, s: .7 }); Object.assign(l.t, l.p);
      this.later(i * 130, () => {
        l.t = { ...to, s: 1, rz: 0 }; l.comet = true; if (this.held || !this.tail) this.slots();
        this.later(250, () => {
          l.comet = false; l.v.q -= 9; l.v.g += 7; const c = { x: l.t.x, y: l.t.y + this.em * .2 };
          m.flash(c.x, c.y, 3.5); m.glow(c.x, c.y, this.em * .95, '#ffd9a0', .45, .9); m.ring(c.x, c.y, this.em * 1.05, '#ffb58a', .5); m.ring(c.x, 0, this.em * .9, '#ffffff', .55, .22, true);
          m.burst(c.x, c.y, { n: 15, cols: ['#dd4b38', '#ffc93c', '#ffe9b0', '#ffffff'], v: [160, 520] }); this.onLand?.(i);
        });
      });
    });
    this.later(700, () => this.tail?.forEach((l, i) => { l.bob = 1 + i; }));
  }

  // — touching —
  at(p, list = this.L) {
    const y = -p.y, e = this.em; let best = null, bd = 1e9;
    for (const l of list) {
      const w = Math.max(adv(l.ch) * e / 2, 30) + 6, dx = Math.abs(p.x - l.t.x);
      if (dx < w && y < l.t.y + e * .88 && y > l.t.y - e * .36 && dx < bd) { best = l; bd = dx; }
    }
    return best;
  }
  hold(list, p) { list.forEach(l => { l.comet = false; l.bob = 0; }); this.held = { list, p0: p, o: list.map(l => ({ x: l.t.x, y: l.t.y })) }; list.forEach(l => { l.t.z = 90; l.t.s = 1.06; }); this.live = true; }
  moveHeld(p) { const h = this.held; if (!h) return; h.list.forEach((l, i) => { l.t.x = h.o[i].x + p.x - h.p0.x; l.t.y = h.o[i].y - (p.y - h.p0.y); l.t.rz = Math.max(-.16, Math.min(.16, -l.v.x / 5200)); }); this.live = true; }
  letGo() { const h = this.held; this.held = null; if (!h) return; h.list.forEach((l, i) => { l.bob = h.list === this.tail ? 1 + i : 0; l.t.z = 0; l.t.s = 1; l.t.rz = 0; l.t.g = 0; }); const e = this.L[this.L.length - 1]; if (e) e.t.rz = e.t.g = 0; this.slots(); }

  // — what the rules do to the letters —
  later(ms, fn) { this.plan.push({ at: this.clock + ms / 1000, fn }); this.live = true; }
  mid(l) { return { x: l.p.x, y: l.p.y + this.em * .27 }; }
  centre() { const L = this.L, a = L[0], b = L[L.length - 1]; return { x: (a.t.x + b.t.x) / 2, y: -this.area.base + this.em * .27, w: b.t.x - a.t.x + this.em * .6 }; }
  red(l) { l.badAt = performance.now(); this.live = true; }

  // the right box: light streams from it into the word, and the word shows what is going to happen
  charm(kind, from) {
    const a = { x: from.x, y: -from.y }, L = this.L, m = this.magic;
    m.ring(a.x, a.y, 190, '#ffe9a8', .5); m.glow(a.x, a.y, 150, '#ffe9a8', .5);
    m.stream(a, L.map(l => ({ x: l.t.x, y: l.t.y + this.em * .27 })), { n: 26, hit: i => { const l = L[i]; if (l) { l.v.g += 2.4; l.v.y += 46; l.v.q += .9; } } });
    this.later(470, () => this['sign_' + kind]());
  }
  sign_dbl() {                                      // the letters see double
    const c = this.centre(); this.magic.ring(c.x, c.y, c.w * .62, '#ffd25e', .6);
    this.L.forEach((l, i) => this.later(i * 45, () => {
      l.v.q -= 5; l.v.g += 5;
      for (const d of [-1, 1]) this.ghost(l, d);
    }));
  }
  sign_e() {                                        // a gust of wind: something here is loose
    const c = this.centre(); this.magic.wind(c.x - c.w / 2, c.x + c.w / 2, c.y, this.em * .55, 24);
    this.L.forEach((l, i) => this.later(i * 55, () => { l.v.rz -= 4.6; l.v.x += 190; l.v.y += 120; this.later(190, () => { l.v.rz -= 2.4; l.v.x += 70; }); }));
  }
  sign_ie() {                                       // a whirl: something here is going to turn
    const c = this.centre(); this.magic.vortex(c.x, c.y, c.w * .62 + 40, this.em * .55, 40);
    this.L.forEach((l, i) => this.later(i * 90, () => { l.p.ry -= Math.PI * 2; l.v.y += 380; l.v.g += 4; }));
  }
  sign_ing() {                                      // light runs along the word: every letter stays
    const m = this.magic;
    this.L.forEach((l, i) => this.later(i * 75, () => {
      const c = this.mid(l); l.v.g += 9; l.v.y += 430; l.v.q += 3.2; m.glow(c.x, c.y, this.em * .55, '#fff3c4', .45, .8);
      m.burst(c.x, c.y + this.em * .45, { n: 5, kinds: ['star'], v: [60, 220], up: 180, s: [5, 10], life: [.5, .8] });
    }));
  }
  ghost(l, d) {
    const m = new THREE.Mesh(geometry(l.ch), this.pale.clone()); m.material.color.copy(l.home); this.s.add(m);
    this.fx.push({ l: { m, p: { ...l.p, z: l.p.z - 30 } }, ghost: 0, d, x0: l.p.x });
  }

  // the letter takes a breath, sparks rush into it – and there are two
  double(i, from) {
    const a = this.L[i], m = this.magic, b = this.make(a.ch, 'mark', a.p.x, a.p.y);
    this.L.splice(i + 1, 0, b); b.p.s = b.t.s = .01;
    const pop = (x, y) => {
      b.t.s = 1; b.p.s = .35; this.slots();
      m.flash(x, y, 6); m.glow(x, y, this.em * 1.5, '#ffe08a', .5, .95); m.ring(x, y, this.em * 1.7, '#ffcf52', .6); m.ring(x, y, this.em * 2.3, '#ffffff', .8, .12); m.ring(x, y, this.em * 1.5, '#ffffff', .7, .2, true);
      m.burst(x, y, { n: 38, cols: ['#eda21c', '#ffc93c', '#fff3c9', '#2b3f78'], v: [220, 760] });
      this.L.forEach((l, k) => { if (l !== a && l !== b) { const d = k - i; l.v.x += Math.sign(d) * 420 / Math.max(1, Math.abs(d)); l.v.q -= 1.5; } });
    };
    if (from) {                                     // pulled out by hand: it stretches off the letter and flies home
      Object.assign(b.p, from); this.slots(); b.v.ry = 9; a.v.q -= 6; a.v.g += 5; pop(from.x, from.y + this.em * .27); m.stream({ x: from.x, y: from.y + this.em * .27 }, [this.aim(b)], { n: 14, from: 20, bend: 60, dur: [.3, .45] });
      return;
    }
    const c = this.mid(a); a.t.s = 1.2; a.t.g = 1.1; m.implode(c.x, c.y, 26, ['#ffc93c', '#eda21c', '#ffffff'], this.em * 1.15, .30);
    for (let k = 0; k < 5; k++) this.later(k * 55, () => { a.v.q += k % 2 ? -3.4 : 3.4; });
    this.later(300, () => {
      const q = this.mid(a); a.t.s = 1; a.t.g = 0; a.v.q -= 7;
      Object.assign(b.p, { x: a.p.x + this.em * .1, y: a.p.y, z: 60, ry: -Math.PI * 2 }); b.v.y = 900; b.v.q = 6; b.v.g = 6; pop(q.x, q.y); a.v.x -= 620;
    });
  }
  aim(l) { return { x: l.t.x, y: l.t.y + this.em * .27 }; }

  // the e glows red, jumps out and falls to pieces
  cut(i, kick = 0) {
    const l = this.L.splice(i, 1)[0];
    l.m.material.color.set(COL.bad); l.m.material.emissive.set('#ff5a3c');
    this.fx.push({ l, crumble: 0, dur: kick ? .16 : .42, x0: l.p.x, y0: l.p.y, dx: kick ? 0 : Math.min(this.em * .2, this.W - 190 - l.p.x) });
    this.slots(); this.L.forEach((q, k) => { q.v.q += 1.6; q.v.x -= 60 * k; });
  }
  crumble(l) {
    const { x, y } = this.mid(l), m = this.magic, e = this.em;
    m.flash(x, y, 6); m.glow(x, y, e * 1.3, '#ffb09a', .4, .9); m.ring(x, y, e * 1.6, '#ff8f78', .55); m.smoke(x, y, 11, e * .36);
    for (let k = 0; k < 46; k++) { const a = rnd(0, 6.3), r = rnd(.1, .3) * e; m.add({ k: 'chip', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: rnd(-10, 60), vx: Math.cos(a) * rnd(60, 520), vy: Math.sin(a) * rnd(60, 420) + 260, vz: rnd(-60, 320), s: rnd(.035, .085) * e, life: rnd(.9, 1.6), g: 1500, drag: .8, bounce: true, w: rnd(-14, 14), col: ['#d3281d', '#e9563f', '#b41d14', '#f07a62'][k % 4] }); }
    this.L.forEach((q, k) => { const d = (this.L.length - k); q.v.x -= 520 / d; q.v.q -= 4 / d; q.v.rz += 2.2 / d; });
  }

  // i and e circle each other faster and faster, and y jumps out of the whirl
  merge(i, ch) {
    const [a, b] = this.L.splice(i, 2), cx = (a.p.x + b.p.x) / 2, y0 = a.p.y, y = this.make(ch, 'mark', cx, y0), m = this.magic, e = this.em;
    a.m.material.emissive.set('#ffb347'); b.m.material.emissive.set('#ffb347');
    [a, b].forEach((l, k) => this.fx.push({ l, orbit: 0, k, cx, y0, r0: Math.abs(l.p.x - cx) || e * .3 }));
    y.p.s = y.t.s = .01; this.L.splice(i, 0, y);
    m.vortex(cx, y0 + e * .5, e * .75, e * .45, 46, ['#ffc93c', '#eda21c', '#ffffff', '#35508f'], .95);
    this.later(840, () => {
      const q = { x: cx, y: y0 + e * .75 }; this.slots();
      Object.assign(y.p, { x: cx, y: y0 + e * .48, s: .4, ry: -Math.PI * 2 }); y.t.s = 1; y.v.y = 820; y.v.q = 7; y.v.g = 7;
      m.flash(q.x, q.y, 7); m.glow(q.x, q.y, e * 1.9, '#ffe08a', .55, .95); m.ring(q.x, q.y, e * 1.8, '#ffcf52', .6); m.ring(q.x, q.y, e * 2.5, '#ffffff', .85, .12); m.ring(q.x, q.y, e * 1.6, '#ffffff', .8, .2, true);
      m.burst(q.x, q.y, { n: 46, cols: ['#eda21c', '#ffc93c', '#fff3c9', '#35508f'], v: [240, 820] });
      this.L.forEach(l => { if (l !== y) { l.v.q -= 4; l.v.x -= 380; } });
      this.later(430, () => { m.smoke(y.t.x, this.floor.position.y + 12, 5, e * .2); m.ring(y.t.x, 0, e * .9, '#ffffff', .5, .25, true); });
    });
  }

  // -ing clicks on
  join() {
    this.held = null;
    const n = this.L.length, m = this.magic, e = this.em, jx = this.endX, jy = -this.area.base + e * .3;
    [...this.L, ...this.tail].forEach(l => { l.t.z = 0; l.t.s = 1; l.t.rz = l.t.g = 0; l.bob = 0; l.comet = false; });
    this.L.push(...this.tail); this.tail = null; this.slots();
    const hit = this.L[n - 1].t.x + e * .3;
    this.L.slice(0, n).forEach((l, i) => { l.v.x -= 420 * (i + 1) / n; l.v.q -= 2.5 * (i + 1) / n; });
    m.implode(jx, jy, 14, GOLD, e, .14);
    this.later(130, () => {
      m.flash(hit, jy, 8); m.glow(hit, jy, e * 2.3, '#fff0bd', .6, 1); m.ring(hit, jy, e * 2.1, '#ffd25e', .6); m.ring(hit, jy, e * 3.1, '#ffffff', .9, .12); m.ring(hit, jy, e * 2.5, '#ffffff', .9, .2, true);
      m.burst(hit, jy, { n: 58, cols: ['#dd4b38', '#ffc93c', '#eda21c', '#2b3f78', '#ffffff'], v: [260, 980], up: 260, s: [6, 14], life: [.9, 1.5] });
    });
    this.L.forEach((l, i) => this.later(190 + i * 52, () => { l.v.y += 640; l.v.g += 9; l.v.q += 3; }));
    this.later(250 + this.L.length * 52, () => this.L.forEach((l, i) => { const c = this.mid(l); if (i % 2) m.burst(c.x, c.y + e * .4, { n: 4, kinds: ['star'], v: [60, 200], up: 160, s: [5, 9], life: [.5, .8] }); }));
  }
  // light from the word (or from a box) to the wooden child
  send(from, to, n = 24) { this.magic.stream({ x: from.x, y: -from.y }, [{ x: to.x, y: -to.y }, { x: to.x + 40, y: -to.y + 70 }, { x: to.x - 30, y: -to.y - 60 }], { n, dur: [.36, .5], spread: .16, bend: 210 }); this.live = true; }
  // the finished word leaves a trail of stars on its way into the box
  trail(a, b, ms) {
    const ease = x => { let t = x; for (let i = 0; i < 6; i++) { const f = 3 * (1 - t) * (1 - t) * t * .5 + 3 * (1 - t) * t * t * .2 + t * t * t - x, d = 3 * (1 - t) * (1 - t) * .5 + 6 * (1 - t) * t * (.2 - .5) + 3 * t * t * .8; t -= f / (d || 1); } return 3 * (1 - t) * t * t + t * t * t; };
    for (let t = 60; t < ms; t += 26) this.later(t, () => { const u = ease(t / ms), w = (1 - u) * 190 + 30; for (let k = 0; k < 2; k++) this.magic.add({ k: k ? 'star' : 'ball', x: a.x + (b.x - a.x) * u + rnd(-w, w), y: -(a.y + (b.y - a.y) * u) + rnd(-14, 14), z: 40, vx: rnd(-60, 60), vy: rnd(-20, 90), s: rnd(4, 9), life: rnd(.4, .7), g: 260, drag: 1, trail: true, col: GOLD[Math.random() * 4 | 0] }); });
  }
  fireworks() {
    const W = this.W, c = ['#dd4b38', '#ffc93c', '#1f8f83', '#e2466f', '#35508f', '#ffffff'];
    for (let i = 0; i < 7; i++) this.later(i * 330, () => { const x = rnd(W * .14, W * .9), y = -rnd(150, this.area.base - 60); this.magic.flash(x, y, 4); this.magic.ring(x, y, 260, '#ffffff', .7, .14); this.magic.glow(x, y, 190, '#fff0bd', .5); this.magic.burst(x, y, { n: 34, cols: [c[i % 6], c[(i + 2) % 6], '#ffffff'], v: [200, 640], up: 120, g: 620, life: [1, 1.7], s: [6, 13] }); });
  }

  // — one step of time —
  tick(now) {
    const dt = Math.min(.1, (now - (this.t || now)) / 1000); this.t = now;
    if (!this.live) return;
    const gap = now - (this.seen || now); this.seen = now;
    if (this.auto && gap > 5 && gap < 250 && (this.slow = this.slow * .94 + gap * .06) > 34 && (this.less || 1) > .6) { this.less = (this.less || 1) * .78; this.slow = 16; this.r.setPixelRatio(this.px * this.less); }   // a slow tablet gets fewer pixels, not fewer frames
    this.clock += dt;
    if (this.plan.length) { const due = this.plan.filter(x => x.at <= this.clock); if (due.length) { this.plan = this.plan.filter(x => x.at > this.clock); due.sort((a, b) => a.at - b.at).forEach(x => x.fn()); } }
    let busy = !!this.held || this.plan.length > 0;
    if (this.tail) this.reach(dt);
    const all = this.tail ? [...this.L, ...this.tail] : this.L, n = Math.max(1, Math.ceil(dt / .0084)), h = dt / n;
    for (const l of all) {
      for (let j = 0; j < n; j++) for (const k in l.p) {
        const stiff = k === 'q' ? 420 : k === 'g' ? 130 : k === 's' || k[0] === 'r' ? 190 : 230, damp = k === 'q' ? 11 : k === 's' ? 20 : k[0] === 'r' ? 15 : 22;
        l.v[k] += ((l.t[k] - l.p[k]) * stiff - l.v[k] * damp) * h; l.p[k] += l.v[k] * h;
      }
      for (const k in l.p) { const fine = k === 's' || k === 'q' || k === 'g' || k[0] === 'r'; if (Math.abs(l.v[k]) > (fine ? .01 : 1.5) || Math.abs(l.t[k] - l.p[k]) > (fine ? .002 : .25)) busy = true; }
      if (l.bob) busy = true;
      l.m.material.emissiveIntensity = Math.max(0, Math.min(1.3, l.p.g * 1.5));
      if (l.comet) this.tailOf(l, dt);
      if (l.badAt) {
        const u = (now - l.badAt) / 750;
        l.m.material.color.copy(l.home).lerp(new THREE.Color(COL.bad), u < 1 ? Math.min(1, (1 - u) * 2.4) : 0);
        if (u >= 1) l.badAt = 0; else busy = true;
      }
      this.place(l);
    }
    for (const f of [...this.fx]) {
      const l = f.l, p = l.p; busy = true;
      const gone = () => { this.kill(l); this.fx.splice(this.fx.indexOf(f), 1); };
      if (f.ghost !== undefined) {
        f.ghost += dt / .62; const u = f.ghost; if (u >= 1) { gone(); continue; }
        p.x = f.x0 + f.d * Math.sin(u * Math.PI) * this.em * .30; l.m.material.opacity = .55 * (1 - u) * Math.min(1, u * 6);
      } else if (f.orbit !== undefined) {
        f.orbit += dt / .84; const u = Math.min(1, f.orbit), r = f.r0 * (1 + Math.sin(u * Math.PI) * 1.1) * (1 - u * u * .85), a = (f.k ? 0 : Math.PI) + u * u * 15;
        p.x = f.cx + Math.cos(a) * r; p.z = Math.sin(a) * r * 1.4 + 20; p.y = f.y0 + Math.sin(u * Math.PI / 2) * this.em * .48; p.ry = u * u * 11; p.s = 1 - .55 * u * u * u;
        l.m.material.emissiveIntensity = u * 1.2;
        if (Math.random() < dt * 60) { const c = this.mid(l); this.magic.add({ k: 'star', x: c.x, y: c.y, z: p.z, vx: rnd(-90, 90), vy: rnd(-90, 90), s: rnd(4, 9), life: .45, trail: true, col: GOLD[Math.random() * 4 | 0] }); }
        if (u >= 1) { gone(); continue; }
      } else {
        f.crumble += dt / f.dur; const u = Math.min(1, f.crumble), k = 1 - (1 - u) * (1 - u);
        p.x = f.x0 + k * f.dx; p.y = f.y0 + k * this.em * (f.dur > .3 ? .55 : .1); p.z = 60 * k; p.rz = -k * .9 + Math.sin(u * 40) * .07 * u; p.s = 1 + .28 * u;
        l.m.material.emissiveIntensity = u * 1.1;
        if (u >= 1) { this.place(l); this.crumble(l); gone(); continue; }
      }
      this.place(l);
    }
    if (this.magic.update(dt)) busy = true;
    this.before?.(); this.r.render(this.s, this.cam);
    this.live = busy;
  }
  // a comet's tail, the sparks behind a pulled -ing, and the bridge of light when it comes near the word
  tailOf(l, dt) { const c = this.mid(l); for (let i = 0; i < 3; i++) this.magic.add({ k: i ? 'soft' : 'star', x: c.x + rnd(-14, 14), y: c.y + rnd(-22, 22), z: -20, vx: -l.v.x * .04, vy: rnd(-40, 60), s: i ? rnd(26, 52) : rnd(6, 12), a: .8, grow: -.5, life: rnd(.3, .6), col: i === 1 ? '#ffb06a' : i ? '#fff0c0' : '#ffc93c', rz: 0 }); }
  reach(dt) {
    const h = this.held; if (!h || h.list !== this.tail) return;
    const a = this.tail[0], v = Math.hypot(a.v.x, a.v.y), e = this.em, m = this.magic;
    if (v > 130) for (const l of this.tail) if (Math.random() < dt * 34) { const c = this.mid(l); m.add({ k: Math.random() < .5 ? 'star' : 'ball', x: c.x + rnd(-e * .2, e * .2), y: c.y + rnd(-e * .25, e * .25), z: -10, vy: rnd(-30, 60), vx: rnd(-40, 40), s: rnd(4, 9), g: 300, life: rnd(.4, .75), trail: true, col: GOLD[Math.random() * 4 | 0] }); }
    const last = this.L[this.L.length - 1], x0 = this.endX, y0 = -this.area.base + e * .27, x1 = a.p.x - e * .1, y1 = a.p.y + e * .27, d = Math.hypot(x1 - x0, y1 - y0), near = Math.max(0, 1 - d / (e * 2.3));
    last.t.rz = -.13 * near; last.t.g = a.t.g = near * .6;
    if (near > 0 && Math.random() < dt * 60 * (near + .25)) for (let i = 0; i < 4; i++) { const u = rnd(0, 1); m.add({ k: 'soft', x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + rnd(-1, 1) * 34 * Math.sin(u * 3.14), z: 60, s: rnd(12, 26), a: .95, life: rnd(.12, .24), col: i % 2 ? '#ffffff' : '#ffd25e', rz: 0, grow: 0 }); }
  }
  place(l) {
    const p = l.p, q = Math.max(-.5, Math.min(.6, p.q || 0)), k = this.em * Math.max(.001, p.s), b = l.bob ? Math.sin(this.clock * 3.1 - l.bob * .7) * this.em * .035 : 0;
    l.m.position.set(p.x, p.y + b, p.z); l.m.rotation.set(p.rx, p.ry, p.rz); l.m.scale.set(k * (1 - q * .55), k * (1 + q), k);
  }
}
