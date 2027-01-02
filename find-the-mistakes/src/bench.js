// The repair shop. The sentence stands in wood; the pupil holds the magnifying glass over a word or taps it. Is it a mistake, the board on the wall
// turns round, the word flies up into the vice and its wrong part becomes a reel; the mallet knocks the right form in, and the word flies home.
// Everything lives in stage units (1600 wide, y upwards), z = 0 lies exactly on the page.
import * as THREE from 'three';
import { Machine, wordGeo, block } from '../../name-the-tense/src/machine.js';
import { width } from '../../add-ing/src/letters.js';
import { rnd } from '../../add-ing/src/magic.js';
import { Lens } from './lens.js';
import { word, settled } from './judge.js';
const F8 = Math.PI / 4, TAU = Math.PI * 2, GOLDS = ['#ffc93c', '#eda21c', '#ffe9b0', '#ffffff'];
const TINT = { wood: '#ffffff', h: '#ffc24d', bad: '#ffb3a6' }, INK = { wood: '#26336b', h: '#26336b', bad: '#c9251b' };
const K = { x: [170, 23], y: [210, 22], z: [210, 23], rx: [150, 17], rz: [200, 19], s: [230, 24], g: [60, 12], R: [200, 23] }, FINE = { rx: 1, rz: 1, s: 1, g: 1 };
const zero = () => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, s: 0, g: 0 }), lerp = (a, b, u) => a + (b - a) * u, mod = (a, n) => ((a % n) + n) % n, ease = u => u * u * (3 - 2 * u);
const one = () => ({ p: 0, v: 0, t: 0 });
function spring(o, n, h, held) {                     // o: p where it is, q how fast, t where it wants to be
  let busy = false;
  for (const k in o.p) {
    const [st, da] = held && (k === 'x' || k === 'y') ? [1000, 62] : K[k];
    for (let j = 0; j < n; j++) { o.q[k] += ((o.t[k] - o.p[k]) * st - o.q[k] * da) * h; o.p[k] += o.q[k] * h; }
    if (Math.abs(o.q[k]) > (FINE[k] ? .012 : 2) || Math.abs(o.t[k] - o.p[k]) > (FINE[k] ? .002 : .3)) busy = true;
  }
  return busy;
}
function cogGeo(r, teeth, d) {
  const s = new THREE.Shape(), A = TAU / teeth, r0 = r * .80; for (let i = 0; i < teeth; i++) for (const [u, q] of [[-.30, r0], [-.17, r], [.17, r], [.30, r0]]) { const a = (i + u) * A; s[i || u > -.3 ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * TAU / 4 + TAU / 8; h.absarc(Math.cos(a) * r * .46, Math.sin(a) * r * .46, r * .17, 0, TAU, true); s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -d / 2);
}

export class Bench extends Machine {
  constructor(cv, pic) {
    super(cv); this.B = []; this.out = one(); this.door = one(); this.floor.visible = false; this.q = [];
    Object.assign(this.key.shadow, { radius: 5, blurSamples: 12 }); this.key.shadow.mapSize.set(1536, 1024);
    this.lens = new Lens(this.r, pic); this.s.add(this.lens.g); const z = () => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, R: 1 }); this.L_ = { p: z(), q: z(), t: z(), mode: 'rest' }; Object.keys(this.L_.q).forEach(k => { this.L_.q[k] = 0; });
    const steel = new THREE.MeshPhysicalMaterial({ color: '#aab3c8', roughness: .34, metalness: .25, clearcoat: .5 }); this.mat.steel = steel; this.mat.lac = new THREE.MeshPhysicalMaterial({ color: '#f6ecd8', roughness: .42, clearcoat: .4, clearcoatRoughness: .3 });
    this.mat.dark = new THREE.MeshStandardMaterial({ color: '#4a4560', roughness: .8 }); this.mat.grip = new THREE.MeshPhysicalMaterial({ color: '#c98a4e', roughness: .38, clearcoat: .7 }); this.mat.head = new THREE.MeshPhysicalMaterial({ color: '#8a4b2f', roughness: .34, clearcoat: .9, clearcoatRoughness: .15 });
    this.before = () => { if (this.state && this.lens.g.visible) this.lens.see(this.s, this.cam, this.W, this.H); };
  }
  slots() { /* the words stand in wood, not on the letters' line */ }
  // area: P the picture, cab the board on the wall, row: x0 x1 top bot of the sentence, em the biggest letters
  size(W, H, px, area) {
    const st = this.state; this.state = null; super.size(W, H, px, { ...area, cx: 800, reel: 470, base: 800, w: 1400, fh: 90 }); this.state = st;
    const k = this.key; k.target.position.set(800, -H * .5, 0); k.position.set(470, -H * .5 + 900, 1250); k.target.updateMatrixWorld();
    Object.assign(k.shadow.camera, { left: -900, right: 900, top: 640, bottom: -640, near: 200, far: 3000 }); k.shadow.camera.updateProjectionMatrix();
    this.front.position.set(640, 700, 1500); this.front.target.position.set(800, -H * .55, 0); this.front.target.updateMatrixWorld(); this.magic.floor = -(area.row.bot + 10);
    this.lens.page({ pic: area.P }); if (st) this.build(st, true); this.live = true;
  }

  // — building —
  scrap() {
    for (const b of this.B || []) { b.wood.dispose(); b.ink.dispose(); } this.unit = null; this.box?.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); this.box?.clear(); this.B = []; this.held = null; this.q = []; if (this.lens) this.lens.g.visible = false; this.live = true;
  }
  add(to, g, m, x, y, z, cast) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = !!cast; to.add(o); return o; }
  cross(w, h, c = Math.min(h * .17, 15)) { const g = new THREE.Group(); for (const s of [-1, 1]) { const l = new THREE.Mesh(block(c * 2.4, c * .46, 7, 2, 1.5), this.mat.red); l.rotation.z = s * F8; g.add(l); } g.children.forEach(l => l.position.set(w / 2 - c * .9, h / 2 - c * .7, 0)); g.visible = false; return g; }
  timber(w, h, d, r = 12, b = 6) { const G = block(w, h, d, r, b), uv = G.attributes.uv, n = Math.random() * 8 | 0, u = Math.random(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 560 + u, (n + .5) / 8 + Math.max(-.5, Math.min(.5, uv.getY(i) / h)) * .1); return G; }
  pegs(c) {                                           // a tool wall: a board full of little holes
    const S = 46, v = Object.assign(document.createElement('canvas'), { width: S * 2, height: S * 2 }), x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, S * 2, S * 2);
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(S, S + 1.6, 8.4, 0, 7); x.fill(); x.fillStyle = 'rgba(60,46,70,.55)'; x.beginPath(); x.arc(S, S, 7.6, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(v); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / S, 1 / S); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.wallMap?.dispose(); this.wallMap = t; return new THREE.MeshStandardMaterial({ map: t, roughness: .78 });
  }
  wrap(W, em, L) { const pad = em * .42, gp = em * .13, rows = [[]]; let x = 0; W.forEach((v, i) => { const w = Math.max(v * em + pad, em * .95); if (x && x + w > L) { rows.push([]); x = 0; } rows[rows.length - 1].push(i); x += w + gp; }); return rows; }
  // big letters in few lines: the sentence before and after the repair must fit its place and fill the same number of rails
  fit() {
    const { it } = this.state, R = this.area.row, L = R.x1 - R.x0, H = R.bot - R.top, W = it.w.map(width), V = it.w.map((_, k) => word(it, { fixed: it.fix.map(() => true), cut: it.free || [] }, k)).filter(Boolean).map(width), all = [];
    for (let n = 1; n <= 4; n++) for (let em = this.area.em; em > 20; em -= .5) { const fh = Math.round(em / .74), pitch = fh + 13 + em * .36; if (n * pitch - em * .36 <= H && this.wrap(W, em, L).length === n && this.wrap(V, em, L).length === n) { all.push({ em, fh, pitch, n, pad: em * .42, gp: em * .13 }); break; } }
    const most = Math.max(...all.map(f => f.em)); return all.find(f => f.em >= most * .8);
  }
  build(state, quiet) {
    this.scrap(); this.state = state; const { it } = state, A = this.area, C = A.cab, R = A.row, M = this.mat, F = this.F = this.fit(), em = this.em = F.em, fh = this.fh = F.fh, d = this.dp = fh * .56;
    this.box.position.set(0, 0, 0); this.box.rotation.set(0, 0, 0); this.box.scale.setScalar(1); this.box.visible = true; Object.assign(this.out, one()); Object.assign(this.door, one()); this.turned = [];
    const cab = this.cab = new THREE.Group(), run = this.track = new THREE.Group(); this.box.add(cab, run);
    // the rails of the sentence with a little wheel at each end
    const top = R.top + Math.max(0, (R.bot - R.top - F.n * F.pitch + em * .36) * .5); this.Y = []; this.wheels = [];
    for (let i = 0; i < F.n; i++) { const y = top + i * F.pitch + fh; this.Y.push(-(y - fh / 2)); this.add(run, block(R.x1 - R.x0 + 30, 13, d + 26, 5, 3), M.navy, (R.x0 + R.x1) / 2, -y - 6.5, 0); this.add(run, block(R.x1 - R.x0 + 16, 4, 5, .9, 1.4), M.brass, (R.x0 + R.x1) / 2, -y - 6.5, d / 2 + 14); for (const s of [0, 1]) { const g = this.add(run, cogGeo(17, 10, 8), M.brass, s ? R.x1 + 15 : R.x0 - 15, -y - 6.5, d / 2 + 14); this.wheels.push(g); } }
    // the frame on the wall and the board that turns round in it
    const cx = this.cx = C.x + C.w / 2, cy = this.cy = -(C.y + C.h / 2), wall = this.pegs(it.wall), D = 74, back = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.wall).multiplyScalar(.62), roughness: .9 });
    this.add(cab, block(C.w, C.h, 8, 4, 2), back, cx, cy, -60);
    for (const s of [-1, 1]) { this.add(cab, block(C.w + 36, 18, D, 6, 4), M.lac, cx, cy + s * (C.h / 2 + 9), 0, 1); this.add(cab, block(18, C.h + 4, D, 6, 4), M.lac, cx + s * (C.w / 2 + 9), cy, 0, 1); this.add(cab, block(C.w + 6, 4, 4, .8, 1.2), M.brass, cx, cy + s * (C.h / 2 + 9), D / 2 + 2); }
    const dr = this.dr = new THREE.Group(), rear = this.rear = new THREE.Group(); dr.position.set(cx, cy, -34); rear.rotation.x = Math.PI; dr.add(rear); cab.add(dr); this.add(dr, block(C.w - 6, C.h - 6, 16, 6, 3), wall, 0, 0, 0);
    // front: the place of the glass, and one wheel for every mistake in the sentence
    const LR = this.LR = Math.min(128, C.h * .30), lx = -C.w * .18, ly = C.h * .10; this.rest = { x: lx, y: ly, z: 62, rz: .95, R: LR }; const sh = new THREE.MeshBasicMaterial({ color: '#3b2f52', transparent: true, opacity: .15, depthWrite: false });
    const ring = this.add(dr, new THREE.RingGeometry(LR * .97, LR * 1.19, 72), sh, lx, ly, 9.2), bar = this.add(dr, new THREE.ShapeGeometry(new THREE.Shape().moveTo(-LR * .15, -LR * 1.18).lineTo(LR * .15, -LR * 1.18).lineTo(LR * .17, -LR * 2.72).lineTo(-LR * .17, -LR * 2.72)), sh, lx, ly, 9.2); bar.rotation.z = .95; ring.receiveShadow = bar.receiveShadow = false;
    this.cogs = it.fix.map((_, i) => { const r = 56, n = it.fix.length, g = this.add(dr, cogGeo(r, 14, 16), M.steel, C.w / 2 - 96 - (n - 1 - i) * 138, C.h / 2 - 92, 22, 1), k = this.add(g, new THREE.CylinderGeometry(13, 13, 26, 28), M.navy, 0, 0, 0); k.rotation.x = Math.PI / 2; g.userData = { a: one(), ok: false }; if (state.fixed[i]) { g.userData.ok = true; g.material = M.brass; } return g; });
    // the back is furnished when a word comes
    it.w.forEach((_, k) => { const t = word(it, state, k); if (t) this.piece(k, t, settled(it, state, k) ? 'h' : 'wood'); }); this.seat(true);
    if (!quiet) this.B.forEach((b, i) => { b.p.y += 260 + i * 26; b.p.z = 90; b.p.rz = i % 2 ? .2 : -.2; b.fall = true; });
    this.L_.mode = 'rest'; this.lens.g.visible = true; this.lens.warm = false; this.toRest(true); this.busy = false; if (state.job != null) this.open(state.job, null, true); this.live = true;
  }
  piece(id, text, look = 'wood', em = this.em, fh = this.fh) {
    const d = this.dp, w = Math.max(width(text) * em + this.F.pad, em * .95), b = { id, text, w, g: new THREE.Group(), p: { ...zero(), s: 1 }, q: zero(), t: { ...zero(), s: 1 }, look, now: look, mix: .99 };
    b.wood = new THREE.MeshStandardMaterial({ map: this.grain, roughness: .48 }); b.ink = this.mat.ink.clone(); const k = new THREE.Mesh(this.timber(w, fh, d), b.wood); k.castShadow = k.receiveShadow = true;
    const t = new THREE.Mesh(wordGeo(text), b.ink); t.geometry.keep = true; t.scale.set(em, em, em * .36); t.position.z = d / 2 + 1; b.x = this.cross(w, fh); b.x.position.z = d / 2 + 12; b.g.add(k, t, b.x); this.B.push(b); this.B.sort((a, c) => a.id - c.id); this.box.add(b.g); return b;
  }
  drop(b) { this.box.remove(b.g); b.g.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); b.wood.dispose(); b.ink.dispose(); this.B.splice(this.B.indexOf(b), 1); }
  b(id) { return this.B.find(b => b.id === id); }
  paint(b, look) { if (!b || b.look === look) return; b.now = b.look; b.look = look; b.mix = 0; b.x.visible = look === 'bad'; this.live = true; }
  calm() { this.B.forEach(b => { if (b.look === 'bad') this.paint(b, b.up ? 'h' : 'wood'); }); }
  seat(jump) {
    const R = this.area.row; let x = R.x0, row = 0; for (const b of this.B) { if (x > R.x0 && x + b.w > R.x1 && row < this.F.n - 1) { row++; x = R.x0; } Object.assign(b, { sx: x + b.w / 2, sy: this.Y[row], row }); x += b.w + this.F.gp; if (!b.up) Object.assign(b.t, { x: b.sx, y: b.sy, z: 0, rz: 0, s: 1 }); if (jump) Object.assign(b.p, b.t); } this.live = true;
  }
  roll(a = 3) { this.wheels.forEach((w, i) => this.go(.5 + i * .04, u => { w.rotation.z = (i % 2 ? 1 : -1) * ease(u) * a * .63; })); }
  brass(i) { const g = this.cogs[i]; g.userData.ok = true; g.material = this.mat.brass; g.userData.a.t -= Math.PI * 2; const v = g.getWorldPosition(new THREE.Vector3()); this.magic.ring(v.x, v.y, 120, '#ffe9a8', .6, .14); this.magic.burst(v.x, v.y, { n: 16, kinds: ['star'], cols: GOLDS, v: [120, 420], s: [5, 10] }); this.live = true; }

  // — the glass —
  spot() { const a = this.door.p * Math.PI, r = this.rest; return { x: this.cx + r.x, y: this.cy + r.y * Math.cos(a) - r.z * Math.sin(a), z: -34 + r.y * Math.sin(a) + r.z * Math.cos(a), rx: a, rz: r.rz, R: r.R }; }
  toRest(jump) { this.L_.mode = 'rest'; Object.assign(this.L_.t, this.spot()); if (jump) { Object.assign(this.L_.p, this.L_.t); for (const k in this.L_.q) this.L_.q[k] = 0; } this.live = true; }
  over(x, y) { let hit = null, best = 1e9; for (const b of this.B) { if (b.up) continue; const dx = Math.abs(x - b.sx) - b.w / 2, dy = Math.abs(y - b.sy) - this.fh / 2; if (dx < this.F.gp && dy < 26) { const e = Math.max(dx, 0) + Math.max(dy, 0); if (e < best) { best = e; hit = b; } } } return hit; }
  hover(b) { if (this.near === b) return; if (this.near) { this.near.t.g = 0; if (!this.near.up) this.near.t.y = this.near.sy; } this.near = b; if (b) { b.t.g = .28; b.t.y = b.sy + 7; this.onTick?.(); } this.live = true; }
  grab(p) { const L = this.L_; this.calm(); L.mode = 'held'; this.held = { dx: p.x - L.p.x, dy: -p.y - L.p.y }; L.t.R = this.small(); L.t.z = this.dp / 2 + 64; L.t.rx = 0; this.drag(p); this.onPick?.(); }
  small() { return Math.max(84, Math.min(118, this.fh * 1.12)); }
  drag(p) {
    const h = this.held, L = this.L_; if (!h) return; const k = Math.min(1, Math.hypot(p.x - (h.x0 ??= p.x), p.y - (h.y0 ??= p.y)) / 160); L.t.x = Math.max(40, Math.min(1560, p.x - h.dx * lerp(1, .62, k))); L.t.y = Math.max(-this.H + 60, Math.min(-60, -p.y - h.dy * lerp(1, .62, k))); L.t.rz = .80 + Math.max(-.2, Math.min(.2, L.q.x / 9000));
    this.hover(this.over(L.t.x, L.t.y)); this.live = true;
  }
  letGo() { const b = this.near; this.held = null; this.hover(null); if (b) return b.id; this.toRest(); return null; }
  // the glass goes to word k (at once, if it is there already), then()
  look(k, then) {
    const b = this.b(k), L = this.L_; this.calm(); this.busy = true; this.seen_ = null; L.mode = 'fly'; Object.assign(L.t, { x: b.sx, y: b.sy, z: this.dp / 2 + 64, rx: 0, rz: .80, R: this.small() }); b.q.y += 90; b.q.g += 2.5; this.live = true;
    this.later(Math.hypot(L.p.x - b.sx, L.p.y - b.sy) < 70 ? 30 : 300, () => { this.busy = false; then(); });
  }
  // nothing is wrong with this word
  bad(k) { const b = this.b(k); this.paint(b, 'bad'); b.q.y -= 190; this.onBad?.(); const t = this.seen_ = {}; this.later(420, () => { if (this.seen_ === t && !this.held) this.toRest(); }); }
  // a word that may go as well
  cut(k) {
    const b = this.b(k), M = this.magic; this.paint(b, 'h'); this.busy = true; M.ring(b.p.x, b.p.y, b.w, '#ffcf52', .5); this.onNote?.(0, 3); this.toRest(); b.up = true; b.t.y += 120; b.t.z = 130; b.t.s = 1.1;
    this.later(420, () => { this.onNote?.(1, 3); M.flash(b.p.x, b.p.y, 5); M.burst(b.p.x, b.p.y, { n: 30, kinds: ['chip', 'star'], cols: ['#f1d3a2', '#e9c48b', '#ffc93c'], v: [160, 560] }); this.drop(b); this.seat(); this.roll(); this.busy = false; });
  }

  // — the vice —
  // mistake n has been found: the board turns round and the word flies up
  open(n, then, quiet) {
    const S = this.state, f = S.it.fix[n], C = this.area.cab, M = this.magic; S.job = n; this.busy = true; const U = this.unit = { f, n, a: one(), look: 'wood', now: 'wood', mix: 1 }; f.opts ? this.vice(U) : this.shelf(U); U.g.visible = false;
    const B = f.at.map(k => this.b(k)); let x = this.cx + U.x - U.w / 2;
    for (const b of B) { b.up = true; this.paint(b, 'h'); const s = f.opts ? U.em / this.em : U.s; Object.assign(b.t, { x: f.opts ? this.cx + U.x : x + b.w * s / 2, y: this.cy + U.y, z: U.front - this.dp * s / 2, rz: 0, s }); x += b.w * s + 26; }
    const ready = () => { U.g.visible = true; if (f.opts) { B.forEach(b => { b.g.visible = false; b.gone = true; }); } else B.forEach(b => { b.home = { ...b.t }; }); };
    if (quiet) { this.door.p = this.door.t = 1; this.L_.mode = 'rest'; this.toRest(true); B.forEach(b => Object.assign(b.p, b.t)); ready(); U.a.p = U.a.t; this.busy = false; return; }
    B.forEach((b, i) => { M.flash(b.p.x, b.p.y, 5); M.ring(b.p.x, b.p.y, b.w * .8 + 40, '#ffcf52', .55); M.burst(b.p.x, b.p.y, { n: 16, kinds: ['star'], cols: GOLDS, v: [150, 520] }); const t = { ...b.t }; Object.assign(b.t, { x: b.sx, y: b.sy + 26, z: 110, s: 1.06 }); this.later(330 + i * 90, () => { Object.assign(b.t, t); this.onPick?.(); }); });
    this.onNote?.(0, 3); this.onNote?.(1, 3); this.later(200, () => { this.toRest(); this.door.t = 1; this.onPick?.(); });
    this.later(1000, () => {
      ready(); const x0 = this.cx + U.x, y0 = this.cy + U.y; M.flash(x0, y0, 6); M.ring(x0, y0, U.w * .62, '#ffe9a8', .5, .14); this.onLand?.();
      if (f.opts) { U.a.p = U.a.t + TAU; U.a.v = 0; M.burst(this.cx + U.dx, y0, { n: 20, kinds: ['chip', 'star'], cols: ['#f1d3a2', '#e9c48b', '#ffc93c'], v: [140, 480] }); } this.live = true;
    });
    this.later(f.opts ? 1650 : 1250, () => { this.busy = false; then?.(); });
  }
  strip(g) { g.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); g.clear(); }
  furnish(U) { this.strip(this.rear); const g = U.g = new THREE.Group(); this.rear.add(g); return g; }
  // the wrong part of the word as a reel with the forms of the same word, the rest of the word stays beside it
  vice(U) {
    const C = this.area.cab, M = this.mat, { opts, tail } = U.f, n = opts.length * 2, F = U.F = TAU / n, lim = C.h / 2 - 20, room = C.w - 316, W1 = Math.max(...opts.map(width)), W2 = tail ? width(tail) : 0;
    let em = 124; const R_ = e => e / .74 / 2 / Math.sin(F / 2), wide = e => (W1 + W2) * e + e * .42 + (tail ? e * .34 + 8 : 0); while (em > 30 && (R_(em) > lim || wide(em) > room)) em -= 1;
    const fh = U.fh = em / .74, a = U.ap = fh / 2 / Math.tan(F / 2), w1 = W1 * em + em * .42, w2 = tail ? W2 * em + em * .34 : 0, w = U.w = w1 + (tail ? w2 + 8 : 0), x0 = U.x = -52, L = x0 - w / 2, d = Math.min(70, fh * .5), g = this.furnish(U); U.em = em; U.y = 0; U.front = 96; U.w1 = w1; U.dx = L + w1 / 2;
    const zf = U.front + 34, za = zf - a; this.add(this.rear, block(w1 + 22, Math.min(C.h - 24, 2 * R_(em) + 16), 6, 10, 2), M.dark, U.dx, 0, 9);
    // the reel
    const ax = U.ax = new THREE.Group(); ax.position.set(U.dx, 0, za); U.ink = M.ink.clone(); U.side = new THREE.MeshStandardMaterial({ map: this.grain, roughness: .5 }); const drum = new THREE.Mesh(this.drum(w1, fh, n), [M.cap, U.side]); drum.castShadow = drum.receiveShadow = true; ax.add(drum); g.add(ax);
    U.faces = []; for (let i = 0; i < n; i++) { const o = opts[i % opts.length], piv = new THREE.Group(), t = new THREE.Mesh(wordGeo(o), U.ink); t.geometry.keep = true; t.scale.set(em, em, em * .36); t.position.set(tail ? w1 / 2 - em * .11 - width(o) * em / 2 : 0, 0, a + 1.5); piv.rotation.x = i * F; piv.add(t); ax.add(piv); U.faces.push(piv); }
    U.a.p = U.a.t = -U.f.from * F; U.at = U.f.from;
    if (tail) { const o = this.add(g, this.timber(w2, fh, d, 12, 6), U.side, L + w1 + 8 + w2 / 2, 0, zf - d / 2, 1), t = new THREE.Mesh(wordGeo(tail), U.ink); t.geometry.keep = true; t.scale.set(em, em, em * .36); t.position.set(L + w1 + 8 + em * .11 + W2 * em / 2, 0, zf + 1.5); g.add(t); U.tail = o; }
    const axle = this.add(g, new THREE.CylinderGeometry(15, 15, w + 88, 24), M.brass, x0, 0, Math.max(za, 24)); axle.rotation.z = Math.PI / 2; const knob = this.add(g, new THREE.SphereGeometry(24, 28, 20), M.brass, L + w + 44, 0, Math.max(za, 24), 1); knob.scale.x = .7;
    // two buttons: one form up, one form down
    U.bx = L - 57; this.add(g, block(74, 176, 44, 20, 6), M.navy, U.bx, 0, 34, 1); U.keys = [1, -1].map(s => { const k = new THREE.Group(); this.add(k, new THREE.CylinderGeometry(27, 29, 16, 40), M.brass, 0, 0, 0, 1).rotation.x = Math.PI / 2; const t = this.add(k, new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(-12, -7).lineTo(12, -7).lineTo(0, 12), { depth: 3, bevelEnabled: true, bevelSize: 2.4, bevelThickness: 1.6, bevelSegments: 2 }), M.navy, 0, 0, 8); t.rotation.z = s > 0 ? 0 : Math.PI; k.position.set(U.bx, s * 41, 62); k.userData = { s, a: one() }; g.add(k); return k; });
    U.x_ = this.cross(w, fh, Math.min(24, fh * .17)); U.x_.position.set(x0, 0, zf + 20); g.add(U.x_);
    // the mallet
    const m = this.mallet = new THREE.Group(), hd = this.add(m, new THREE.CylinderGeometry(39, 39, 116, 40), M.head, 0, 0, 0, 1); hd.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const r = this.add(m, new THREE.CylinderGeometry(41, 41, 15, 40), M.brass, s * 47, 0, 0, 1); r.rotation.z = Math.PI / 2; }
    const st = this.add(m, new THREE.CylinderGeometry(11, 15, 214, 24), M.grip, 0, -140, 0, 1); this.add(m, new THREE.SphereGeometry(17, 20, 16), M.brass, 0, -248, 0, 1); m.userData = { x: C.w / 2 - 82, y: 112, z: 58, rz: 0 }; this.hang(0); this.rear.add(m); for (const s of [-1, 1]) { const p = this.add(this.rear, new THREE.CylinderGeometry(7, 7, 40, 16), M.brass, m.userData.x + s * 27, m.userData.y - 46, 26, 1); p.rotation.x = Math.PI / 2; }
  }
  drum(w, fh, n) {
    const F = TAU / n, a = fh / 2 / Math.tan(F / 2), R = a / Math.cos(F / 2), r = fh * .07, s = new THREE.Shape(), at = (i, d) => { const A = (i + .5) * F, B = (i + 1.5) * F, t = d / fh; return [R * (Math.cos(A) * (1 - t) + Math.cos(B) * t), R * (Math.sin(A) * (1 - t) + Math.sin(B) * t)]; };
    for (let i = 0; i < n; i++) { s[i ? 'lineTo' : 'moveTo'](...at(i, r)); s.lineTo(...at(i, fh - r)); s.quadraticCurveTo(R * Math.cos((i + 1.5) * F), R * Math.sin((i + 1.5) * F), ...at(i + 1, r)); }
    const b = 4, g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b * .8, bevelThickness: b, bevelOffset: -b * .8, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -w / 2 + b); g.rotateY(Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map(j => Math.atan2(p.getY(i + j), p.getZ(i + j)) / F), far = Math.max(...v) - Math.min(...v) > n / 2; v.forEach((q, j) => uv.setXY(i + j, p.getX(i + j) / 560, ((far && q < 0 ? q + n : q) + .5) / 8)); } return g;      // one board of the wood for every side
  }
  // one word too many: both words stand on a shelf beside a bin
  shelf(U) {
    const C = this.area.cab, M = this.mat, B = U.f.at.map(k => this.b(k)), g = this.furnish(U), room = C.w - 320; U.s = Math.min(1.5, (room - 26) / B.reduce((a, b) => a + b.w, 0)); U.w = B.reduce((a, b) => a + b.w * U.s, 0) + 26; U.x = -96; U.y = 10; U.front = 74; const fh = this.fh * U.s;
    this.add(g, block(U.w + 70, 18, 100, 6, 4), M.lac, U.x, U.y - fh / 2 - 9, 42, 1); this.add(g, block(U.w + 54, 4, 5, .9, 1.4), M.brass, U.x, U.y - fh / 2 - 9, 94); for (const s of [-1, 1]) this.add(g, block(14, 46, 60, 4, 3), M.brass, U.x + s * (U.w / 2 - 20), U.y - fh / 2 - 40, 26, 1);
    const b = U.bin = new THREE.Group(), w = 74; b.position.set(C.w / 2 - 112, -C.h / 2 + 92, 64); const pr = [[0, -76], [w * .74, -76], [w * .80, -72], [w, 62], [w + 6, 70], [w - 2, 74], [w - 8, 66], [w * .70, -60], [0, -62]].map(p => new THREE.Vector2(...p));
    const body = this.add(b, new THREE.LatheGeometry(pr, 48), M.navy.clone(), 0, 0, 0, 1); body.material.side = THREE.DoubleSide; for (const [y, r] of [[70, w + 4], [-30, w * .875 + 2]]) { const t = this.add(b, new THREE.TorusGeometry(r, 4.5, 12, 56), M.brass, 0, y, 0); t.rotation.x = Math.PI / 2; } b.rotation.x = .20;
    const lid = U.lid = new THREE.Group(); this.add(lid, new THREE.CylinderGeometry(w + 8, w + 8, 12, 48), M.navy, 0, 0, 0, 1); this.add(lid, new THREE.TorusGeometry(w + 8, 4, 10, 56), M.brass, 0, 0, 0).rotation.x = Math.PI / 2; this.add(lid, new THREE.SphereGeometry(15, 24, 16), M.brass, 0, 16, 0, 1); lid.position.set(52, 128, -14); lid.rotation.set(.5, 0, -.95); b.add(lid); g.add(b);
  }
  get value() { const U = this.unit; return mod(-Math.round(U.a.t / U.F), U.f.opts.length); }
  // — fingers —
  touch(p) {
    const S = this.state; if (!S || this.out.t || this.busy) return null; const x = p.x, y = -p.y, L = this.L_;
    if (S.job != null) {
      const U = this.unit, u = x - this.cx, v = y - this.cy; if (!U?.g?.visible) return null;
      if (!U.f.opts) { for (const b of this.B) if (b.up && Math.abs(x - b.p.x) < b.w * b.p.s / 2 + 12 && Math.abs(y - b.p.y) < this.fh * b.p.s / 2 + 16) return { part: b }; return null; }
      if (Math.abs(u - U.bx) < 46 && Math.abs(v) < 100) return { key: v > 0 ? 1 : -1 }; const m = this.mallet.userData; if (Math.abs(u - m.x) < 84 && v < m.y + 66 && v > m.y - 280) return { knock: true };
      if (Math.abs(u - U.dx) < U.w1 / 2 + 8 && Math.abs(v) < this.area.cab.h / 2) return { reel: true, v }; return null;
    }
    const dx = x - L.p.x, dy = y - L.p.y, r = Math.hypot(dx, dy), a = L.p.rz, along = dx * Math.sin(a) - dy * Math.cos(a), off = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)), o = this.over(x, y); if (r < L.p.R * 1.22 || (along > 0 && along < L.p.R * 2.85 && off < 44)) return { lens: true, b: o && !settled(S.it, S, o.id) ? o : null };      // a tap on the glass means the word under the finger
    return o && !settled(S.it, S, o.id) ? { b: o } : o ? {} : null;
  }
  clean() { const U = this.unit; if (U?.look === 'bad') this.tint('wood'); this.calm(); }
  tint(look) { const U = this.unit; U.now = U.look; U.look = look; U.mix = 0; U.x_.visible = look === 'bad'; this.live = true; }
  spin(d) { const U = this.unit; this.clean(); U.a.t = Math.round(U.a.t / U.F) * U.F - d * U.F; const k = U.keys.find(k => k.userData.s === -d); if (k) k.userData.a.v = -190; this.live = true; }
  grabReel(p) { const U = this.unit; this.clean(); this.pull = { y: p.y, th: U.a.p, last: p.y, at: performance.now(), sp: 0 }; }
  dragReel(p) { const h = this.pull, U = this.unit; if (!h || !U) return; const n = performance.now(), dt = Math.max(1, n - h.at); h.sp = h.sp * .6 + (p.y - h.last) / dt * .4; h.last = p.y; h.at = n; U.a.t = h.th + (p.y - h.y) / U.ap; this.live = true; }
  dropReel() { const h = this.pull, U = this.unit; this.pull = null; if (!h || !U) return; const sp = performance.now() - h.at > 90 ? 0 : h.sp; U.a.t = Math.round((U.a.t + sp * 150 / U.ap) / U.F) * U.F; this.live = true; }
  grabPart(b, p) { this.clean(); this.carry = { b, dx: p.x - b.p.x, dy: -p.y - b.p.y }; b.hold = true; b.t.z = 190; this.onPick?.(); this.dragPart(p); }
  dragPart(p) { const c = this.carry; if (!c) return; c.b.t.x = p.x - c.dx; c.b.t.y = -p.y - c.dy; this.live = true; }
  // has the word been carried away from its place?
  dropPart() { const c = this.carry; this.carry = null; if (!c) return null; const b = c.b; b.hold = false; const far = Math.hypot(b.t.x - b.home.x, b.t.y - b.home.y) > 90; if (!far) { Object.assign(b.t, b.home); this.live = true; return null; } return b.id; }

  // — the mallet —
  hang(u, a) { const m = this.mallet, r = m.userData; if (!a) { m.position.set(r.x, r.y, r.z); m.rotation.z = 0; return; } m.position.set(lerp(r.x, a[0], u), lerp(r.y, a[1], u) + Math.sin(u * Math.PI) * 30, lerp(r.z, a[2], u)); m.rotation.z = lerp(0, a[3], u); }
  go(d, f, hit, seq) { this.q.push({ d, f, hit, t: 0, seq }); this.live = true; }
  knock(then) {
    const U = this.unit, x = U.x + U.w / 2 - 44, top = U.fh / 2 + 62, up = [x + 22, top + 78, 150, 2.05], low = [x, top, 138, 1.50]; this.busy = true; this.clean();
    this.go(.24, u => this.hang(ease(u), up), () => this.go(.085, u => { const m = this.mallet, e = u * u; m.position.set(lerp(up[0], low[0], e), lerp(up[1], low[1], e), lerp(up[2], low[2], e)); m.rotation.z = lerp(up[3], low[3], e); }, () => {
      const X = this.cx + x, Y = this.cy + U.fh / 2; this.magic.ring(X, Y, 110, '#ffffff', .35, .2); U.g.position.y = -7; this.go(.20, u => { U.g.position.y = -7 * (1 - u); }); this.onLand?.(); then(); this.go(.40, u => this.hang(1 - ease(u), low));
    }));
  }
  wrong() { this.tint('bad'); this.onBad?.(); this.busy = false; }
  // the right form is in: the word is whole again and flies home; then(all) when it has landed
  mend(text, then) {
    const S = this.state, U = this.unit, M = this.magic, k = U.f.at[0], x = this.cx + U.x, y = this.cy; this.tint('h'); this.busy = true; M.flash(x, y, 7); M.ring(x, y, U.w * .7, '#ffcf52', .6); M.ring(x, y, U.w, '#ffffff', .8, .1); M.burst(x, y, { n: 34, cols: GOLDS, v: [220, 820], up: 220 });
    this.later(520, () => {
      this.drop(this.b(k)); const b = this.piece(k, text, 'h'); b.up = true; Object.assign(b.p, { x, y, z: U.front - this.dp / 2, s: U.w / b.w, g: .8 }); b.q.z = 500; U.g.visible = false; U.ink.dispose(); U.side.dispose(); M.burst(x, y, { n: 18, kinds: ['star'], cols: GOLDS, v: [140, 460] }); this.onPick?.(); this.back([b], then);
    });
  }
  back(L, then) {
    const S = this.state, n = this.unit.n; L.forEach(b => { b.up = false; b.hold = false; b.fall = true; b.soar = 1; }); this.seat(); this.roll(); this.later(620, () => { L.forEach(b => this.magic.ring(b.sx, b.sy, b.w * .7 + 40, '#ffe9a8', .5, .16)); S.job = null; this.door.t = 0; this.onPick?.(); });
    this.later(1120, () => { this.unit = null; this.brass(n); this.onNote?.(2, 3); }); this.later(1500, () => { this.strip(this.rear); this.busy = false; then(); });
  }
  // the pupil throws one of the two words out
  toss(k, then) {
    const U = this.unit, S = this.state, f = U.f, b = this.b(k), M = this.magic, ok = k === f.out, bx = this.cx + U.bin.position.x, by = this.cy + U.bin.position.y + 60; this.clean(); this.busy = true;
    if (!ok) { this.paint(b, 'bad'); this.onBad?.(); Object.assign(b.t, b.home); this.later(260, () => { this.busy = false; }); return then(false); }
    b.ride = true; const a = { ...b.p }; this.go(.62, u => { const e = u * (.5 + .5 * u); Object.assign(b.p, { x: lerp(a.x, bx, e), y: lerp(a.y, by + 20, e) + Math.sin(u * Math.PI) * 150, z: lerp(a.z, 96, e), rz: -e * 5.6, s: lerp(a.s, .34, e * e) }); }, () => {
      this.drop(b); this.onLand?.(); M.smoke(bx, by + 30, 7, 40); M.burst(bx, by + 20, { n: 22, kinds: ['chip', 'star'], cols: ['#f1d3a2', '#e9c48b', '#ffc93c'], v: [160, 520], up: 320 });
      const z = U.lid.position.clone(), r = U.lid.rotation.clone(); this.go(.26, u => { const e = ease(u); U.lid.position.set(lerp(z.x, 0, e), lerp(z.y, 84, e), lerp(z.z, 0, e)); U.lid.rotation.set(lerp(r.x, 0, e), 0, lerp(r.z, 0, e)); }, () => this.onLand?.());
      const c = this.b(f.at.find(x => x !== k)); this.paint(c, 'h'); M.flash(c.p.x, c.p.y, 6); M.ring(c.p.x, c.p.y, c.w, '#ffcf52', .6); this.onNote?.(1, 3); this.later(520, () => { U.g.visible = true; this.back([c], () => then(true)); });
    });
  }
  // every mistake is put right: the sentence rings, and light runs into the picture
  finish(spot, then) {
    const M = this.magic, P = this.area.P, to = { x: P.x + P.w * spot[0], y: -(P.y + P.h * spot[1]) }; this.busy = true; const gold = this.B.filter(b => b.look === 'h'), step = Math.min(52, 620 / this.B.length); this.toRest();
    this.B.forEach((b, i) => this.later(i * step, () => { b.q.y += 330; b.q.g += 6; if (i % 2 === 0) this.onNote?.(Math.floor(i / 2), Math.ceil(this.B.length / 2)); })); const t = this.B.length * step; this.roll(8);
    this.later(t + 60, () => gold.forEach(b => M.stream({ x: b.sx, y: b.sy }, [to, { x: to.x + 60, y: to.y - 40 }, { x: to.x - 60, y: to.y + 30 }], { n: 40, dur: [.42, .62], spread: .2, bend: 220 }))); this.later(t + 640, () => { M.flash(to.x, to.y, 7); M.ring(to.x, to.y, 190, '#ffffff', .6, .12); then(); });
  }
  leave() { this.out.t = 1; this.live = true; }
  none() { super.none?.(); this.state = null; this.scrap(); this.box.visible = false; this.busy = false; this.pull = this.carry = null; this.near = null; }
  sparks(x, y, n = 30) { const m = this.magic; m.flash(x, -y, 5); m.ring(x, -y, 190, '#ffe9a8', .6, .12); m.burst(x, -y, { n, cols: ['#ffc93c', '#eda21c', '#e2466f', '#ffffff'], kinds: ['star'], v: [240, 760], up: 200, life: [.9, 1.5], s: [8, 16] }); this.live = true; }

  // — one step of time —
  turn(dt) {
    if (!this.state) return false; dt = Math.max(0, dt); let busy = false; const n = Math.max(1, Math.ceil(dt / .0084)), h = dt / n, O = this.out, D = this.door, U = this.unit, L = this.L_;
    const s1 = (s, st, da, fine = .001) => { for (let j = 0; j < n; j++) { s.v += ((s.t - s.p) * st - s.v * da) * h; s.p += s.v * h; } if (Math.abs(s.v) > fine * 8 || Math.abs(s.t - s.p) > fine) busy = true; };
    s1(O, 46, 11); if (O.t) { busy = true; if (O.p > .985) { const f = this.onGone; this.none(); f?.(); return true; } }
    for (const a of [...this.q]) { a.t += dt; a.f(Math.min(1, a.t / a.d)); busy = true; if (a.t >= a.d) { this.q.splice(this.q.indexOf(a), 1); a.hit?.(); if (!this.state) return true; } }
    const ox = O.p * 1000, oy = -O.p * 620; this.cab.position.x = ox; this.track.position.y = oy; s1(D, 74, 12.5); this.dr.rotation.x = D.p * Math.PI; this.rear.visible = D.p > .02;
    for (const g of this.cogs) { const a = g.userData.a; s1(a, 14, 6.5); g.rotation.z = a.p; }
    for (const b of this.B) {
      if (!b.hold && !b.ride && !b.up) { const far = Math.abs(b.t.x - b.p.x) + Math.abs(b.t.y - b.p.y); b.t.z = far > 46 ? (b.soar ? 150 : 84) : 0; if (far < 46) b.soar = 0; }
      if (b.ride) busy = true; else if (!b.gone && spring(b, n, h, b.hold)) busy = true; const p = b.p; if (b.fall && p.y < b.t.y + 2 && Math.abs(b.q.y) > 60 && Math.abs(b.t.x - p.x) < 60) { b.fall = false; this.onLand?.(); }
      if (b.mix < 1) { b.mix = Math.min(1, b.mix + dt / .18); busy = true; b.wood.color.set(TINT[b.now]).lerp(new THREE.Color(TINT[b.look]), b.mix); b.ink.color.set(INK[b.now]).lerp(new THREE.Color(INK[b.look]), b.mix); } b.wood.emissive.set('#ff9d2e'); b.wood.emissiveIntensity = Math.max(0, Math.min(1, p.g)) * .5;
      b.g.position.set(p.x + (b.up ? ox : 0), p.y + (b.up ? 0 : oy), p.z); b.g.rotation.set(0, 0, p.rz); b.g.scale.setScalar(Math.max(.01, p.s));
    }
    if (U?.f.opts) {
      const a = U.a, held = !!this.pull; for (let j = 0; j < n; j++) { a.v += ((a.t - a.p) * (held ? 900 : 120) - a.v * (held ? 60 : 15.5)) * h; a.p += a.v * h; } if (Math.abs(a.t - a.p) > .0012 || Math.abs(a.v) > .01 || held) busy = true; U.ax.rotation.x = a.p; U.faces.forEach((w, i) => { w.visible = Math.cos(a.p + i * U.F) > -.1; });
      const k = mod(-Math.round(a.p / U.F), U.f.opts.length); if (k !== U.at) { U.at = k; if (U.g.visible) this.onTick?.(); }
      for (const k of U.keys) { s1(k.userData.a, 420, 22, .05); k.position.z = 62 + Math.max(-9, Math.min(3, k.userData.a.p)); }
      if (U.mix < 1) { U.mix = Math.min(1, U.mix + dt / .18); busy = true; U.side.color.set(TINT[U.now]).lerp(new THREE.Color(TINT[U.look]), U.mix); U.ink.color.set(INK[U.now]).lerp(new THREE.Color(INK[U.look]), U.mix); U.side.emissive.set('#ff9d2e'); U.side.emissiveIntensity = U.look === 'h' ? U.mix * .30 : 0; }
    }
    // the glass hangs on the board and turns with it
    if (L.mode === 'rest') { const r = this.spot(); if (Math.abs(D.v) > .05 && Math.abs(L.p.x - r.x) < 30) { Object.assign(L.p, r); Object.assign(L.t, r); busy = true; } else Object.assign(L.t, r); }
    if (spring(L, n, h, L.mode === 'held')) busy = true; const g = this.lens.g; g.visible = D.p < .62 || L.mode !== 'rest'; g.position.set(L.p.x + (L.mode === 'rest' ? ox : 0), L.p.y, L.p.z); g.rotation.set(L.p.rx, 0, L.p.rz); g.scale.setScalar(L.p.R);
    return busy;
  }
}
