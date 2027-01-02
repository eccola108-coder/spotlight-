// The words in wood: they stand mixed on the shelves, the pupil puts them on the track, and a ball jumps over them from word to word.
// Where the order is wrong it slips off. When all is right the shelves turn into four planks: What tense is it?
// Everything lives in stage units (1600 wide, y upwards), z = 0 lies exactly on the page.
import * as THREE from 'three';
import { Machine, wordGeo, block } from '../../name-the-tense/src/machine.js';
import { width } from '../../add-ing/src/letters.js';
import { GOLD, rnd } from '../../add-ing/src/magic.js';
import { cap } from './judge.js';
import { TENSES } from './data.js';
const F8 = Math.PI / 4, TAU = Math.PI * 2, GOLDS = ['#ffc93c', '#eda21c', '#ffe9b0', '#ffffff'], SH = .86;          // SH: how big the words are on the shelves
const TINT = { wood: '#ffffff', good: '#b2ffe0', h: '#ffc24d', bad: '#ffb3a6' }, INK = { wood: '#26336b', good: '#1f4a3a', h: '#26336b', bad: '#c9251b' };
const zero = () => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, s: 0, g: 0 }), lerp = (a, b, u) => a + (b - a) * u;

export class Run extends Machine {
  constructor(cv) {
    super(cv); this.B = []; this.planks = []; this.out = { p: 0, v: 0, t: 0 };
    Object.assign(this.key.shadow, { radius: 5, blurSamples: 12 }); this.key.shadow.mapSize.set(1536, 1024); this.floor.visible = false;
    this.ball = this.makeBall(); this.q = []; this.squash = { p: 0, v: 0 };
  }
  slots() { /* the words stand in wood, not on the letters' line */ }
  ap(f) { return f * 1.2071; }
  // area: P the picture, cab the shelves, tube its middle, row: x0 x1 y1 y2 (tops of the two rails) fh, em the biggest letters
  size(W, H, px, area) {
    const st = this.state; this.state = null; super.size(W, H, px, { ...area, cx: 800, reel: 470, base: 800, em: area.em, w: 1400, fh: area.row.fh }); this.state = st;
    const k = this.key; k.target.position.set(800, -H * .5, 0); k.position.set(470, -H * .5 + 900, 1250); k.target.updateMatrixWorld();
    Object.assign(k.shadow.camera, { left: -900, right: 900, top: 640, bottom: -640, near: 200, far: 3000 }); k.shadow.camera.updateProjectionMatrix();
    this.front.position.set(640, 700, 1500); this.front.target.position.set(800, -H * .55, 0); this.front.target.updateMatrixWorld();
    this.magic.floor = -(area.row.y2 - 4); if (st) this.build(st, true); this.live = true;
  }

  // — building —
  makeBall() {
    const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial({ color: '#d2382c', roughness: .14, clearcoat: 1, clearcoatRoughness: .08 })), b = new THREE.MeshPhysicalMaterial({ color: '#f3c250', roughness: .22, clearcoat: .8, metalness: .2 });
    s.castShadow = true; const in_ = this.ballIn = new THREE.Group(); in_.add(s); for (const r of [0, Math.PI / 2]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.985, .085, 12, 48), b); t.rotation.x = r; in_.add(t); }
    in_.rotation.set(.5, .5, 0); g.add(in_); g.visible = false; this.s.add(g); return { g, x: 0, y: 0, z: 0, s: 1 };
  }
  scrap() {
    for (const b of this.B || []) { b.wood.dispose(); b.ink.dispose(); } for (const p of this.planks || []) { p.wood.dispose(); p.ink.dispose(); }
    this.box?.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); this.box?.clear(); this.B = []; this.planks = []; this.held = null; this.q = []; if (this.ball) this.ball.g.visible = false; this.live = true;
  }
  add(to, g, m, x, y, z, cast) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = !!cast; to.add(o); return o; }
  cross(w, h, c = Math.min(h * .17, 15)) { const g = new THREE.Group(); for (const s of [-1, 1]) { const l = new THREE.Mesh(block(c * 2.4, c * .46, 7, 2, 1.5), this.mat.red); l.rotation.z = s * F8; g.add(l); } g.children.forEach(l => l.position.set(w / 2 - c * .9, h / 2 - c * .7, 0)); g.visible = false; return g; }
  timber(w, h, d, r = 12, b = 6, board = Math.random() * 8 | 0, u = Math.random()) { const G = block(w, h, d, r, b), uv = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 560 + u, (board + .5) / 8 + Math.max(-.5, Math.min(.5, uv.getY(i) / h)) * .1); return G; }
  // the biggest letters with which the words fit the four shelves and, in any order, the two rails
  fit() {
    const { it } = this.state, A = this.area, R = A.row, L = R.x1 - R.x0, cw = A.cab.w - 44, W = it.w.map(t => Math.max(width(t), width(cap(t))));
    for (let em = A.em; em > 20; em -= .5) {
      const pad = em * .46, gp = em * .13, w = W.map(x => Math.max(x * em + pad, em * 1.05)), rows = [[]]; let x = 0;
      w.forEach((v, i) => { const q = v * SH; if (x && x + q > cw) { rows.push([]); x = 0; } rows[rows.length - 1].push(i); x += q + gp * 1.5; });
      const all = w.reduce((a, b) => a + b + gp, 0) + em * 1.25 + 20; if (rows.length > 4 || all + Math.max(...w) > L * 2) continue;
      return { em, pad, gp, w, rows };
    }
  }
  build(state, quiet) {
    this.scrap(); this.state = state; const { it } = state, A = this.area, C = A.cab, R = A.row, M = this.mat, F = this.F = this.fit(), fh = this.fh = R.fh, d = this.dp = fh * .58, em = this.em = F.em; this.br = Math.min(25, fh * .27);
    const cab = this.cab = new THREE.Group(), run = this.track = new THREE.Group(); this.box.add(cab, run); this.box.position.set(0, 0, 0); this.box.rotation.set(0, 0, 0); this.box.scale.setScalar(1); this.box.visible = true;
    Object.assign(this.out, { p: 0, v: 0, t: 0 }); const cream = M.lac ||= new THREE.MeshPhysicalMaterial({ color: '#f6ecd8', roughness: .42, clearcoat: .4, clearcoatRoughness: .3 });
    // the shelves: a cream frame, a back wall in the colour of the room
    const ph = C.h / 4, x0 = C.x, x1 = C.x + C.w, y = s => -(C.y + s), D = d + 46, wall = new THREE.MeshStandardMaterial({ color: it.wall, roughness: .8 }); this.ph = ph;
    this.add(cab, block(C.w, C.h, 10, 4, 2), wall, C.x + C.w / 2, y(C.h / 2), -d / 2 - 20);
    this.add(cab, block(C.w + 34, 17, D, 5, 4), cream, C.x + C.w / 2, y(-8), 0, 1); this.add(cab, block(17, C.h + 2, D, 5, 4), cream, x1 + 8, y(C.h / 2), 0, 1);
    for (let i = 0; i < 4; i++) { this.add(cab, block(C.w + (i === 3 ? 34 : 6), i === 3 ? 17 : 11, D, 4, 3), cream, C.x + C.w / 2, y(ph * (i + 1) + (i === 3 ? 8 : 0)), 0, 1); this.add(cab, block(C.w - 2, 4, 4, .8, 1.2), M.brass, C.x + C.w / 2, y(ph * (i + 1)), D / 2 + 2); }
    // the left post has four round doors for the ball, each leads into the glass pipe
    const gap = this.br * 2 + 10, top = this.gate = ph - 6 - this.plankH() - gap, seg = [[0, top]]; for (let i = 0; i < 4; i++) seg.push([ph * i + top + gap, i < 3 ? ph * (i + 1) + top : C.h]); seg[4][1] = C.h;
    for (const [a, b] of seg.slice(0, 5)) this.add(cab, block(17, Math.max(8, b - a), D, 4, 3), cream, x0 - 8, y((a + b) / 2), 0, 1);
    this.pipe(cab, C, top + gap / 2, ph);
    // two rails for the words, and the post from which the ball starts
    for (const [i, ry] of [R.y1, R.y2].entries()) { const a = R.x0 - 12, b = R.x1 + 12; this.add(run, block(b - a, 18, d + 30, 5, 4), M.navy, (a + b) / 2, -ry - 9, 0); this.add(run, block(b - a - 20, 5, 5, .9, 1.5), M.brass, (a + b) / 2, -ry - 9, d / 2 + 16); if (!i) this.add(run, new THREE.SphereGeometry(12, 20, 14), M.brass, b, -ry - 9, 0); }
    const px = this.padX = R.x0 - 62, py = this.padY = -(R.y1 - fh * .5); this.add(run, block(46, R.y2 + 18 - (R.y1 - fh * .5) - 12, 46, 9, 5), cream, px, (py - 12 - R.y2 - 18) / 2, 0);
    for (const q of [.5]) this.add(run, block(50, 9, 50, 4, 3), M.brass, px, lerp(py, -R.y2, q), 0); this.add(run, block(78, 18, d + 30, 5, 4), M.navy, px, -R.y2 - 9, 0, 1);
    this.cup(run, px, py);
    // the words
    F.rows.forEach((r, k) => { const w = r.reduce((s, i) => s + F.w[i] * SH, 0) + F.gp * 1.5 * (r.length - 1); let x = C.x + (C.w - w) / 2; r.forEach(i => { const b = this.piece(i, it.w[i]); b.home = { x: x + b.w * SH / 2, y: -(C.y + ph * (k + 1) - 6) + fh * SH / 2 }; x += b.w * SH + F.gp * 1.5; }); });
    this.mark = this.sign(run, it.mark); this.seat(true);
    if (!quiet) this.B.forEach((b, i) => { b.p.y += 300 + i * 40; b.p.z = 98; b.p.rz = i % 2 ? .25 : -.25; b.fall = true; });
    this.ballAt(px, py + this.br); if (state.step) { this.B.forEach(b => this.paint(b, 'good')); const m = this.mark; this.ballAt(m.t.x, this.cupY(m)); this.show(true); }
    this.busy = false; this.live = true;
  }
  plankH() { return Math.min(64, this.ph * .52); }
  cup(to, x, y, k = 1) { const M = this.mat, r = this.br; const c = this.add(to, new THREE.CylinderGeometry(r * .95 * k, r * .62 * k, 12, 32), M.brass, x, y - 5, 0); const t = this.add(to, new THREE.TorusGeometry(r * .92 * k, 4, 10, 36), M.brass, x, y + 1, 0); t.rotation.x = Math.PI / 2; return [c, t]; }
  // a glass pipe with brass rings: from the four doors up and into the room
  pipe(to, C, off, ph) {
    const r = this.br + 7, x = this.area.tube, yb = -(C.y + ph * 3 + off + r + 14), yt = -this.area.gate, pr = this.area.P.x + this.area.P.w, L = [[x, yb], [x, yt - 60], null, null, [x - 46, yt], [pr - 8, yt]].map(p => p && new THREE.Vector3(p[0], p[1], 0));
    const V = (a, b) => new THREE.Vector3(a, b, 0), bend = new THREE.CubicBezierCurve3(L[1], V(x, yt - 14), V(x - 14, yt), L[4]), cv = this.way = new THREE.CatmullRomCurve3([...new THREE.LineCurve3(L[0], L[1]).getPoints(8), ...bend.getPoints(10).slice(1), L[5]]);
    const glass = this.mat.glass ||= new THREE.MeshPhysicalMaterial({ color: '#dff1fb', roughness: .06, transparent: true, opacity: .34, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    const t = new THREE.Mesh(new THREE.TubeGeometry(cv, 60, r, 24, false), glass); t.renderOrder = 3; to.add(t);
    const ring = (px, py, turn) => { const q = this.add(to, new THREE.TorusGeometry(r + 1, 5, 12, 40), this.mat.brass, px, py, 0); q.rotation[turn ? 'y' : 'x'] = Math.PI / 2; return q; };
    ring(x, yb); ring(x, yt - 62); ring(x - 46, yt, 1); ring(pr + 4, yt, 1); for (let i = 0; i < 4; i++) { const py = -(C.y + ph * i + off); ring(C.x - 18, py, 1); if (i) { ring(x, py + r + 10); ring(x, py - r - 10); } }
    this.add(to, new THREE.SphereGeometry(r * .9, 24, 16), this.mat.navy, x, yb - 4, 0).scale.y = .5;
  }
  piece(id, text) {
    const em = this.em, fh = this.fh, d = this.dp, w = this.F.w[id], b = { id, w, g: new THREE.Group(), p: { ...zero(), s: 1 }, q: zero(), t: { ...zero(), s: 1 }, look: 'wood', now: 'wood', mix: 1 };
    b.wood = new THREE.MeshStandardMaterial({ map: this.grain, roughness: .48 }); b.ink = this.mat.ink.clone(); const k = new THREE.Mesh(this.timber(w, fh, d), b.wood); k.castShadow = k.receiveShadow = true; b.g.add(k);
    b.face = [text, cap(text)].map((s, i) => { const t = new THREE.Mesh(wordGeo(s), b.ink); t.geometry.keep = true; t.scale.set(em, em, em * .36); t.position.z = d / 2 + 1; t.visible = !i; b.g.add(t); return t; });
    b.x = this.cross(w, fh); b.x.position.z = d / 2 + 12; b.g.add(b.x); this.B.push(b); this.box.add(b.g); return b;
  }
  // the mark at the end: navy, with a brass cup for the ball
  sign(to, ch) {
    const em = this.em, fh = this.fh, d = this.dp, w = em * 1.1, g = new THREE.Group(), m = { w, g, p: { ...zero(), s: 1 }, q: zero(), t: { ...zero(), s: 1 } }, k = new THREE.Mesh(block(w, fh, d, 12, 6), this.mat.navy); k.castShadow = k.receiveShadow = true;
    const t = new THREE.Mesh(wordGeo(ch), this.mat.cream); t.geometry.keep = true; t.scale.set(em * 1.06, em * 1.06, em * .4); t.position.set(0, ch === '.' ? em * .10 : -em * .04, d / 2 + 1); g.add(k, t); this.cup(g, 0, fh / 2 + 5, Math.min(1, w / (this.br * 2.1))); to.add(g); return m;
  }
  cupY(m) { return m.t.y + this.fh / 2 + 5 + this.br; }
  b(id) { return this.B.find(b => b.id === id); }
  paint(b, look) { if (b.look === look) return; b.now = b.look; b.look = look; b.mix = 0; b.x.visible = look === 'bad'; this.live = true; }

  // — where everything stands —
  seat(jump) {
    const S = this.state, R = this.area.row, gp = this.F.gp, fh = this.fh, m = this.mark; let x = R.x0, row = 0; const Y = [-(R.y1 - fh / 2), -(R.y2 - fh / 2)], lim = [R.x1, R.x1 - (S.step || S.joined ? 0 : m.w + gp * 2)];
    S.place.forEach((id, i) => { const b = this.b(id); if (x > R.x0 && x + b.w > lim[row] && row < 1) { row = 1; x = R.x0; } b.row = row; b.sx = x + b.w / 2; x += b.w + gp; b.up = i === 0; if (!b.held) Object.assign(b.t, { x: b.sx, y: Y[row], z: 0, rz: 0, s: 1 }); });
    for (const b of this.B) { const on = S.place.includes(b.id); if (!on) { b.up = false; b.row = -1; if (!b.held) Object.assign(b.t, { x: b.home.x, y: b.home.y, z: 0, rz: 0, s: SH }); } b.face[0].visible = !b.up; b.face[1].visible = b.up; }
    if (S.step || S.joined) { if (x + m.w > R.x1 && row < 1) { row = 1; x = R.x0; } Object.assign(m.t, { x: x + m.w / 2, y: Y[row] }); } else Object.assign(m.t, { x: R.x1 - m.w / 2, y: Y[1] });
    if (jump) for (const b of [...this.B, m]) Object.assign(b.p, b.t); this.live = true;
  }
  clean() { const S = this.state; if (!S || S.step) return; this.B.forEach(b => this.paint(b, 'wood')); }

  // — fingers —
  touch(p) {
    const S = this.state; if (!S || this.out.t || this.busy) return null; const x = p.x, y = -p.y;
    if (S.step) { for (const k of this.planks) if (Math.abs(x - k.x) < k.w / 2 + 16 && Math.abs(y - k.y - 12) < this.ph / 2) return { plank: k.i }; return null; }
    let hit = null, best = 1e9; for (const b of this.B) { const dx = Math.abs(x - b.p.x) - b.w * b.p.s / 2, dy = Math.abs(y - b.p.y) - this.fh * b.p.s / 2; if (dx < 9 && dy < 14 && Math.max(dx, 0) + Math.max(dy, 0) < best) { best = Math.max(dx, 0) + Math.max(dy, 0); hit = b; } }
    if (hit) return { b: hit }; if (Math.abs(x - this.padX) < 56 && y < this.padY + 90 && y > -(this.area.row.y2 + 20)) return { go: true };
    return null;
  }
  grab(b, p) { this.clean(); b.held = true; this.held = { b, dx: p.x - b.p.x, dy: -p.y - b.p.y }; b.t.z = 130; b.t.s = 1.04; this.drag(p); this.onPick?.(); }
  drag(p) {
    const h = this.held; if (!h) return; const b = h.b, o = this.state.place, R = this.area.row, x = p.x - h.dx, y = -p.y - h.dy; b.t.x = x; b.t.y = y; b.t.rz = Math.max(-.13, Math.min(.13, -b.q.x / 9000));
    const near = -y > R.y1 - this.fh * 1.65, row = -y > (R.y1 + R.y2 - this.fh) / 2 ? 1 : 0, was = o.join(), i = o.indexOf(b.id); if (i >= 0) o.splice(i, 1);
    if (near) { let k = 0; for (const id of o) { const q = this.b(id); if (q.row < row || (q.row === row && q.sx < x)) k++; } o.splice(k, 0, b.id); }
    if (o.join() !== was) { this.seat(); this.onTick?.(); } this.live = true;
  }
  letGo() { const h = this.held; this.held = null; if (!h) return; h.b.held = false; h.b.fall = true; this.seat(); this.onPut?.(); }
  tap(b) { this.clean(); const o = this.state.place, i = o.indexOf(b.id); if (i >= 0) o.splice(i, 1); else o.push(b.id); b.fall = true; b.q.z = 2400; this.seat(); this.onPick?.(); this.onPut?.(); }

  // — the ball —
  ballAt(x, y, z = 0) { Object.assign(this.ball, { x, y, z, s: 1 }); this.ball.g.visible = true; this.live = true; }
  go(d, f, hit) { this.q.push({ d, f, hit, t: 0 }); this.live = true; }
  hop(a, b, d, h, hit, out = 0) { this.go(d, u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 4 * h * u * (1 - u), 4 * out * u * (1 - u)], hit); }
  top(b) { return [b.t.x, b.t.y + this.fh / 2 + this.br - 1]; }
  dip(b, k = 1) { b.q.y -= 420 * k; b.q.g += 7 * k; b.q.rz += rnd(-.5, .5); }
  // res: what judge() said. The ball starts from its post and jumps over the words; then() when it has come to rest
  launch(res, then) {
    const S = this.state, o = S.place.map(id => this.b(id)), m = this.magic, last = res.bad >= 0 ? res.bad : o.length - 1, pad = [this.padX, this.padY + this.br]; this.clean(); this.busy = true; this.seat(); let from = pad;
    if (!o.length) { this.hop(pad, pad, .5, 120, () => { this.busy = false; this.onLand?.(); this.B.forEach((b, i) => this.later(i * 50, () => { b.q.y += 260; })); then(); }); return; }
    for (let i = 0; i <= last; i++) {
      const b = o[i], to = this.top(b), far = Math.hypot(to[0] - from[0], to[1] - from[1]), down = to[1] < from[1] - this.fh;
      this.hop(from, to, .20 + Math.min(.36, far / 2600), down ? 90 : 34 + Math.min(40, far * .12), () => {
        this.squash.v = -7; if (i === res.bad) return this.slip(b, pad, then); this.dip(b); this.paint(b, 'good'); this.onNote?.(i, o.length); m.ring(to[0], to[1] - this.br, this.fh * .7, '#fff3c4', .4, .16); if (res.ok && i === last) this.home(then);
      }, down ? 130 : b.row ? 85 : 0); from = to;
    }
    if (res.bad < 0 && !res.ok) { const t = from; for (const h of [30, 16]) this.hop(t, t, .26, h, () => { this.dip(o[last], .4); this.onLand?.(); }); this.hop(t, pad, .62, 120, () => { this.busy = false; this.onLand?.(); then(); }, 150); }
  }
  slip(b, pad, then) {                              // this word is in the wrong place: it tips, the ball rolls off, a new one comes
    this.paint(b, 'bad'); b.t.rz = -.15; b.q.y -= 300; this.onBad?.(); const [x, y] = this.top(b), H = this.H;
    this.go(.16, u => [x + 34 * u, y - 6 * u, 70 * u]); this.go(.62, u => [x + 34 + 110 * u, y - 6 + 60 * u - (H + y + 120) * u * u, 70 + 130 * u], () => this.fresh(pad, then)); this.later(620, () => { b.t.rz = 0; });
  }
  fresh(pad, then) { this.hop([pad[0], 60], pad, .42, 0, () => { this.squash.v = -6; this.busy = false; this.onLand?.(); then(); }); }
  home(then) {                                      // all right: the mark comes up to the last word and catches the ball
    const S = this.state, m = this.mark; S.joined = true; this.seat(); const from = [this.ball.x, this.ball.y];
    this.hop(from, [m.t.x, this.cupY(m)], .46, 130, () => {
      this.squash.v = -6; m.q.y -= 380; const x = m.t.x, y = this.cupY(m), M = this.magic; M.flash(x, y, 6); M.ring(x, y, this.fh * 1.3, '#ffcf52', .6); M.ring(x, y, this.fh * 2, '#ffffff', .8, .12); M.burst(x, y, { n: 34, cols: GOLDS, v: [200, 760], up: 260 });
      S.place.forEach((id, i) => this.later(120 + i * 60, () => { const b = this.b(id); b.q.y += 430; b.q.g += 7; })); this.later(620 + S.place.length * 60, then);
    }, 120);
  }

  // — What tense is it? Four planks on the empty shelves —
  show(quiet) {
    const S = this.state, C = this.area.cab, h = this.plankH(), d = this.dp, w = C.w - 74, em = Math.min(h * .78, (w - 60) / width('Present Continuous')); S.step = 1;
    TENSES.forEach((t, i) => {
      const k = { i, w, h, x: C.x + w / 2 + 4, y: -(C.y + this.ph * (i + 1) - 6) + h / 2, g: new THREE.Group(), look: 'wood', now: 'wood', mix: 1, a: { p: quiet ? 0 : -1.7, v: 0, t: 0 }, rz: { p: 0, v: 0, t: 0 }, y_: { p: 0, v: 0, t: 0 }, glow: 0, wait: quiet ? 0 : i * .09 };
      k.wood = new THREE.MeshStandardMaterial({ map: this.grain, roughness: .48 }); k.ink = this.mat.ink.clone(); const o = new THREE.Mesh(this.timber(w, h, d, 9, 5, i * 2), k.wood); o.castShadow = o.receiveShadow = true;
      const l = new THREE.Mesh(wordGeo(t), k.ink); l.geometry.keep = true; l.scale.set(em, em, em * .34); l.position.z = d / 2 + 1; k.x_ = this.cross(w, h); k.x_.position.z = d / 2 + 12; k.g.add(o, l, k.x_); k.g.position.set(k.x, k.y, 0); this.cab.add(k.g); this.planks.push(k);
      if (!quiet) this.later(i * 90 + 160, () => this.onTick?.());
    }); this.live = true;
  }
  tint(k, look) { k.now = k.look; k.look = look; k.mix = 0; k.x_.visible = look === 'bad'; this.live = true; }
  // the ball flies onto the plank; then(): it is back in its cup, or it has gone up the pipe into the room
  choose(i, right, then) {
    const k = this.planks[i], m = this.mark, cup = [m.t.x, this.cupY(m)], y = k.y + k.h / 2 + this.br - 1, x1 = k.x + k.w / 2 - 34, M = this.magic; this.busy = true; if (k.look === 'bad') this.tint(k, 'wood');
    this.hop(cup, [x1, y], .58, 70, () => {
      this.squash.v = -6; k.y_.v -= 260;
      if (!right) { this.tint(k, 'bad'); k.rz.v = 0; k.rz.t = -.035; this.later(700, () => { k.rz.t = 0; this.live = true; }); this.onBad?.(); this.hop([x1, y], [x1 - 40, y], .22, 20); this.hop([x1 - 40, y], cup, .62, 90, () => { this.squash.v = -5; m.q.y -= 260; this.busy = false; this.onLand?.(); then(false); }, 170); return; }
      this.tint(k, 'h'); this.onNote?.(0, 3); M.ring(x1, y, 120, '#ffcf52', .5); const T = this.area.tube, L = this.way.getLength(), a = this.way.getPoint(0), at = (y - a.y) / L;
      this.go(.62, u => [lerp(x1, T, u * (.4 + .6 * u)), y, 0], () => { this.onNote?.(1, 3); M.ring(T, y, 60, '#ffffff', .4, .2); });
      this.go(.66, u => { const q = this.way.getPointAt(Math.min(1, lerp(at, 1, u * (.55 + .45 * u)))); return [q.x, q.y, 0]; }, () => { const e = this.way.getPoint(1); this.ball.g.visible = false; M.flash(e.x, e.y, 7); this.onNote?.(2, 3); then(true); });
      for (let q = 0; q < 6; q++) this.later(q * 80, () => { const x = lerp(k.x + k.w / 2, k.x - k.w / 2, q / 5); M.burst(x, k.y + k.h / 2, { n: 4, kinds: ['star'], cols: GOLDS, v: [60, 220], up: 160, s: [5, 10], life: [.5, .8] }); });
    }, 190);
  }
  leave() { this.out.t = 1; this.live = true; }
  none() { super.none?.(); this.state = null; this.scrap(); this.box.visible = false; this.busy = false; }
  sparks(x, y, n = 30) { const m = this.magic; m.flash(x, -y, 5); m.ring(x, -y, 190, '#ffe9a8', .6, .12); m.burst(x, -y, { n, cols: ['#ffc93c', '#eda21c', '#e2466f', '#ffffff'], kinds: ['star'], v: [240, 760], up: 200, life: [.9, 1.5], s: [8, 16] }); this.live = true; }

  // — one step of time —
  turn(dt) {
    if (!this.state) return false; dt = Math.max(0, dt); let busy = false; const n = Math.max(1, Math.ceil(dt / .0084)), h = dt / n, O = this.out, B = this.ball, R = this.area.row;
    for (let j = 0; j < n; j++) { O.v += ((O.t - O.p) * 46 - O.v * 11) * h; O.p += O.v * h; }
    if (O.t) { busy = true; if (O.p > .985) { const f = this.onGone; this.none(); f?.(); return true; } }
    const ox = O.p * 1000, oy = -O.p * 620; this.cab.position.x = ox; this.track.position.y = oy;
    for (const b of [...this.B, this.mark]) {
      const p = b.p, q = b.q, t = b.t, low = t.y; if (b.wood && !b.held) { const far = Math.abs(t.x - p.x) + Math.abs(t.y - p.y); t.z = far > 46 ? 98 : 0; }
      for (let j = 0; j < n; j++) for (const k in p) {
        const grip = b.held && (k === 'x' || k === 'y'), st = grip ? 900 : k === 's' || k === 'rz' ? 260 : k === 'g' ? 60 : k === 'x' ? 170 : 210, da = grip ? 58 : k === 's' ? 24 : k === 'rz' ? 17 : k === 'g' ? 12 : k === 'x' ? 23 : 22; q[k] += ((t[k] - p[k]) * st - q[k] * da) * h; p[k] += q[k] * h;
        if (k === 'y' && b.fall && !b.held && p.y < low + 2 && Math.abs(q.y) > 60 && Math.abs(t.x - p.x) < 60) { b.fall = false; this.onLand?.(); }
      }
      for (const k in p) { const fine = k === 's' || k === 'g' || k[0] === 'r'; if (Math.abs(q[k]) > (fine ? .012 : 2) || Math.abs(t[k] - p[k]) > (fine ? .002 : .3)) busy = true; }
      if (b.wood) { if (b.mix < 1) { b.mix = Math.min(1, b.mix + dt / .18); busy = true; b.wood.color.set(TINT[b.now]).lerp(new THREE.Color(TINT[b.look]), b.mix); b.ink.color.set(INK[b.now]).lerp(new THREE.Color(INK[b.look]), b.mix); } b.wood.emissive.set('#ff9d2e'); b.wood.emissiveIntensity = Math.max(0, Math.min(1, p.g)) * .5; }
      b.g.position.set(p.x, p.y + (b.wood ? oy : 0), p.z); b.g.rotation.set(0, 0, p.rz); b.g.scale.setScalar(Math.max(.01, p.s));
    }
    for (const k of this.planks) {
      if (k.wait > 0) { k.wait -= dt; k.g.visible = false; busy = true; continue; } k.g.visible = true;
      for (let j = 0; j < n; j++) for (const [s, st, da] of [[k.a, 90, 11], [k.rz, 260, 15], [k.y_, 300, 17]]) { s.v += ((s.t - s.p) * st - s.v * da) * h; s.p += s.v * h; }
      for (const s of [k.a, k.rz]) if (Math.abs(s.v) > .01 || Math.abs(s.t - s.p) > .001) busy = true; if (Math.abs(k.y_.v) > 2 || Math.abs(k.y_.p) > .3) busy = true;
      if (k.mix < 1) { k.mix = Math.min(1, k.mix + dt / .18); busy = true; k.wood.color.set(TINT[k.now]).lerp(new THREE.Color(TINT[k.look]), k.mix); k.ink.color.set(INK[k.now]).lerp(new THREE.Color(INK[k.look]), k.mix); k.wood.emissive.set('#ff9d2e'); k.wood.emissiveIntensity = k.look === 'h' ? k.mix * .28 : 0; }
      k.g.rotation.set(k.a.p, 0, k.rz.p); k.g.position.y = k.y + k.y_.p;
    }
    // the ball
    let left = dt; const bx = B.x; while (this.q.length && left > 0) { const s = this.q[0], r = s.d - s.t, d = Math.min(left, r); s.t += d; left -= d; const c = s.f(Math.min(1, s.t / s.d)); [B.x, B.y, B.z] = c; if (s.t >= s.d - 1e-6) { this.q.shift(); s.hit?.(); } busy = true; }
    const sq = this.squash; for (let j = 0; j < n; j++) { sq.v += (-sq.p * 420 - sq.v * 15) * h; sq.p += sq.v * h; } if (Math.abs(sq.v) > .02 || Math.abs(sq.p) > .002) busy = true;
    if (this.q.length && dt) this.ballIn.rotation.z -= (B.x - bx) / this.br; const sy = 1 + Math.max(-.3, Math.min(.25, sq.p)), r = this.br;
    let yy = B.y; if (this.state.step && !this.busy && !this.q.length) { yy = this.mark.p.y + this.fh / 2 + 5 + r; B.x = this.mark.p.x; }
    B.g.position.set(B.x, yy + oy * (this.q.length ? 0 : 1) - r * (1 - sy), B.z); B.g.scale.set(r / Math.sqrt(sy), r * sy, r / Math.sqrt(sy));
    return busy;
  }
}
