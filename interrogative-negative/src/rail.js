// The sentence in wood: every word is a block on a rail and is moved by hand, the mark at the end is a little drum with . and ?
// Short forms click together by themselves: I next to am shows I’m, and ’m becomes am again as soon as it is pulled away.
import * as THREE from 'three';
import { Machine, wordGeo, block } from '../../name-the-tense/src/machine.js';
import { width } from '../../add-ing/src/letters.js';
import { GOLD, rnd } from '../../add-ing/src/magic.js';
import { target, judge } from './judge.js';
const F8 = Math.PI / 4, TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;
const TINT = { wood: '#ffffff', h: '#ffc24d', e: '#e8705c', bad: '#ffb3a6' }, INK = { wood: '#26336b', h: '#26336b', e: '#fff8ec', bad: '#c9251b' };
const zero = () => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, s: 0, g: 0 });
const GOLDS = ['#ffc93c', '#eda21c', '#ffe9b0', '#ffffff'];

export class Rail extends Machine {
  constructor(cv) {
    super(cv); this.B = []; this.ex = []; this.big = null; this.grab = null; this.up = null; this.bases = null;
    Object.assign(this.key.shadow, { radius: 6, blurSamples: 12 }); this.key.shadow.mapSize.set(1536, 768);
  }
  slots() { /* the words stand on the rail, not on the letters' line */ }
  size(W, H, px, area) {
    super.size(W, H, px, { ...area, reel: area.y, base: area.y + area.fh * .5, em: area.fh * .7 });
    const fy = -(area.y + area.fh / 2 + 24), k = this.key; this.floor.position.set(area.cx, fy, 0); this.magic.floor = fy;
    k.target.position.set(area.cx, fy, 0); k.position.set(area.cx - 380, fy + 1060, 900); k.target.updateMatrixWorld();
    Object.assign(k.shadow.camera, { left: -860, right: 860, top: 430, bottom: -330, near: 200, far: 2600 }); k.shadow.camera.updateProjectionMatrix();
    if (this.big) this.stand();
  }
  ap(f) { return f * 1.2071; }

  // — building —
  scrap() { for (const b of this.B || []) { b.g.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); b.wood.dispose(); b.ink.dispose(); } this.box.clear(); this.B = []; this.drum = null; this.grab = this.up = null; this.live = true; }
  // item: one sentence of data.js; neg: the word not waits at the side
  build(state, quiet) {
    this.scrap(); this.state = state; const { it, neg } = state, A = this.area, M = this.mat;
    const all = [...it.w.map((t, i) => [t, i === it.aux && it.full, it.caps[i]].filter(Boolean)), ...(neg ? [['not', 'n’t']] : [])], need = all.map(l => Math.max(...l.map(width)));
    const pad = .46, gap = .13, W = e => need.reduce((s, w) => s + Math.max(w + pad, .95) * e + gap * e, 0) + 1.5 * e + (neg ? 1.1 * e : 0) + 30; let em = A.fh * .72; while (W(em) > A.w && em > 20) em -= .5;
    const fh = this.fh = Math.max(A.fh * .8, Math.min(A.fh, em * 1.5)), d = this.dp = fh * .62; this.em = this.rem = em; this.gp = gap * em; this.pad = pad * em;
    it.w.forEach((t, i) => this.piece(i, t, i === it.aux ? 'h' : 'wood')); if (neg) this.piece('not', 'not', 'e');
    if (state.done) { state.order = target(it, neg); state.mark = neg ? 0 : 1; state.said = {}; if (!neg) for (const i in it.caps) state.said[i] = it.caps[i]; else if (it.fx === 'nt' && it.full) state.said[it.aux] = it.full; }
    state.order ||= it.w.map((_, i) => i); state.mark ||= 0; state.bad = null; state.loose = false; state.glued = !!state.done && neg && it.fx === 'nt'; state.said ||= {};
    for (const i in state.said) this.say(this.b(+i), state.said[i]); if (state.glued) this.say(this.b('not'), 'n’t');
    // the rail
    const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; this.box.add(o); return o; }, L = A.w / 2 + 14, y0 = -fh / 2;
    add(block(L * 2, 22, d + 34, 5, 4), M.navy, 0, y0 - 13, 0); add(block(L * 2 - 26, 5, 5, .9, 1.5), M.brass, 0, y0 - 12, d / 2 + 18);
    for (const s of [-1, 1]) { add(block(20, fh * .62, d * .7, 7, 4), M.navy, s * (L - 10), y0 + fh * .30, 0); add(new THREE.SphereGeometry(15, 24, 16), M.brass, s * (L - 10), y0 + fh * .62 + 10, 0); }
    // the drum
    const f = fh * .58, a = this.ap(f), w = em * .98, D = this.drum = { w, a, f, g: new THREE.Group(), axis: new THREE.Group(), x: 0, vx: 0, tx: 0, th: -state.mark * F8, t: -state.mark * F8, v: 0, seen: state.mark };
    const body = new THREE.Mesh(this.reelGeo(w, f), [M.cap, M.side]); body.castShadow = body.receiveShadow = true; D.axis.add(body); D.ink = M.ink.clone(); D.home = D.ink.color.clone();
    for (let i = 0; i < 8; i++) { const piv = new THREE.Group(), t = new THREE.Mesh(wordGeo(i % 2 ? '?' : '.'), D.ink); t.geometry.keep = true; const q = Math.min(em, f * 1.18); t.scale.set(q, q, q * .36); t.position.set(0, i % 2 ? -q * .11 : q * .10, a + 1); piv.rotation.x = i * F8; piv.add(t); D.axis.add(piv); }
    D.axis.position.z = d / 2 - a; D.g.add(D.axis);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(block(11, fh * 1.16, a * 1.25, 5, 3), M.navy); p.position.set(s * (w / 2 + 8), y0 + fh * .56, d / 2 - a); p.castShadow = true; const k = new THREE.Mesh(new THREE.SphereGeometry(a * .2, 20, 14), M.brass); k.position.set(s * (w / 2 + 15), 0, d / 2 - a); k.scale.x = .6; D.g.add(p, k); }
    D.cross = this.cross(w + 14, fh * .74, 13); D.cross.position.z = d / 2 + 10; D.g.add(D.cross); this.box.add(D.g);
    if (neg) { const s = add(new THREE.CylinderGeometry(em * .66, em * .74, 12, 40), M.brass, 0, y0 + 5, 0); s.scale.z = .55; this.plinth = s; } else this.plinth = null;
    this.box.position.set(A.cx, -A.y, 0); this.box.visible = true;
    this.fold.t = 1; this.fold.p = quiet ? 1 : .6; this.fold.v = 0; this.seat(true);
    if (!quiet) this.B.forEach((b, i) => { b.p.y = 340 + i * 46; b.p.rz = (i % 2 ? .22 : -.22); b.fall = true; });
    if (neg && !state.order.includes('not')) this.b('not').bob = 1; this.live = true;
    if (state.done) { this.paint(this.b(it.aux), 'h'); if (neg) this.paint(this.b('not'), 'e'); else this.drum.ink.color.set('#d9452f'); }
  }
  cross(w, h, c = Math.min(h * .17, 15)) { const g = new THREE.Group(); for (const s of [-1, 1]) { const l = new THREE.Mesh(block(c * 2.4, c * .46, 7, 2, 1.5), this.mat.red); l.rotation.z = s * F8; g.add(l); } g.children.forEach(l => l.position.set(w / 2 - c * .9, h / 2 - c * .7, 0)); g.visible = false; return g; }
  piece(id, text, role) {
    const b = { id, role, text, g: new THREE.Group(), v: {}, p: { ...zero(), s: 1 }, q: zero(), t: { ...zero(), s: 1 }, board: Math.random() * 8 | 0, u: Math.random() };
    b.wood = new THREE.MeshStandardMaterial({ map: this.grain, roughness: .48 }); b.ink = this.mat.ink.clone(); b.look = b.now = 'wood'; b.mix = 1; this.B.push(b); this.box.add(b.g); this.say(b, text); return b;
  }
  say(b, text) {                                    // the block shows another word and takes its width
    if (b.shown === text) return; b.shown = text; for (const k in b.v) b.v[k].g.visible = k === text; if (b.v[text]) { b.w = b.v[text].w; return; }
    const em = this.rem, fh = this.fh, d = this.dp, w = Math.max(width(text) * em + this.pad, em * .95), g = new THREE.Group(), G = block(w, fh, d, 12, 6), uv = G.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 560 + b.u, (b.board + .5) / 8 + Math.max(-.5, Math.min(.5, uv.getY(i) / fh)) * .1);
    const k = new THREE.Mesh(G, b.wood), t = new THREE.Mesh(wordGeo(text), b.ink), x = this.cross(w, fh); k.castShadow = k.receiveShadow = true; t.geometry.keep = true; t.scale.set(em, em, em * .36); t.position.z = d / 2 + 1; x.position.z = d / 2 + 12;
    g.add(k, t, x); b.g.add(g); b.v[text] = { g, w, x }; b.w = w;
  }
  b(id) { return this.B.find(b => b.id === id); }
  paint(b, look) { if (b.look === look) return; b.now = b.look; b.look = look; b.mix = 0; for (const k in b.v) b.v[k].x.visible = look === 'bad'; this.live = true; }

  // — where everything stands —
  close(a, b) {                                     // do these two neighbours stand close together?
    const { it } = this.state, A = this.b(a), B = this.b(b); if (A?.held || B?.held || A?.lift || B?.lift) return false;
    return (it.full && !this.state.loose && a === it.aux - 1 && b === it.aux) || (this.state.glued && b === 'not');
  }
  seat(jump) {                                      // (Letters already has a plan: its timetable)
    const S = this.state, o = S.order, it = S.it, gp = this.gp, n = this.b('not'), out = n && !o.includes('not'), A = this.area, D = this.drum;
    if (it.full) { const i = o.indexOf(it.aux), b = this.b(it.aux), want = S.said[it.aux] || (i > 0 && this.close(o[i - 1], it.aux) ? it.w[it.aux] : it.full), was = b.shown; if (was !== want) { this.say(b, want); if (!jump) this.snap(b, want === it.full); } }
    const side = out ? n.w + gp * 7 : 0; let total = D.w + gp * 1.8 + 16; o.forEach((id, i) => { total += this.b(id).w + (i ? this.close(o[i - 1], id) ? -2 : gp : 0); });
    let x = -A.w / 2 + Math.max(0, (A.w - side - total) / 2);
    o.forEach((id, i) => { const b = this.b(id); if (i) x += this.close(o[i - 1], id) ? -2 : gp; b.sx = x + b.w / 2; x += b.w; if (!b.held) { b.t.x = b.sx; b.t.y = b.lift ? this.fh * .34 : 0; b.t.z = b.lift ? 70 : 0; b.t.rz = 0; } });
    D.tx = x + gp * 1.8 + 8 + D.w / 2; if (n) { const px = A.w / 2 - n.w / 2 - gp * 2 - 16; if (this.plinth) { this.plinth.position.x = px; this.plinth.visible = out; } if (out && !n.held) { n.t.x = n.sx = px; n.t.y = 16 + (n.lift ? this.fh * .3 : 0); n.t.z = n.lift ? 70 : 0; n.t.rz = 0; } }
    if (jump) { for (const b of this.B) { Object.assign(b.p, { x: b.t.x, y: b.t.y }); } D.x = D.tx; } this.live = true;
  }
  spotOf(b) { return { x: this.area.cx + b.p.x, y: -this.area.y + b.p.y }; }
  snap(b, apart) { const c = this.spotOf(b), m = this.magic, x = c.x - b.w / 2 - 2; m.flash(x, c.y, 3); m.ring(x, c.y, this.fh * .7, '#ffcf52', .45); m.burst(x, c.y, { n: apart ? 20 : 10, cols: GOLDS, v: [120, 480] }); b.q.g += 5; b.q.s += apart ? 2.4 : 1; this.onSnap?.(apart); }

  // — fingers —
  touch(p) {
    if (!this.state || this.fold.t < 1 || this.state.done) return null; const x = p.x - this.area.cx, y = -(p.y - this.area.y), D = this.drum, h = this.fh / 2;
    let hit = null, best = 1e9; for (const b of this.B) { const dx = Math.abs(x - b.p.x) - b.w / 2, dy = Math.abs(y - b.p.y) - h; if (dx < 10 && dy < 16 && dx < best) { best = dx; hit = b; } }
    if (Math.abs(x - D.tx) < D.w / 2 + 16 && Math.abs(y) < D.a + 14 && best > -4) return { drum: true };
    return hit ? { b: hit, x } : Math.abs(y) < h + 30 && Math.abs(x) < this.area.w / 2 + 20 ? { rail: x } : null;
  }
  clean() { const S = this.state; if (!S.bad) return; S.bad = null; this.B.forEach(b => this.paint(b, 'wood')); this.drum.cross.visible = false; this.drum.ink.color.copy(this.drum.home); }
  grabBlock(b, p) {
    this.clean(); if (this.up && this.up !== b) this.up.lift = false; b.lift = false; this.up = null; b.held = true; b.bob = 0; this.grab = { b, dx: p.x - this.area.cx - b.p.x, dy: -(p.y - this.area.y) - b.p.y }; b.t.z = 120; b.t.s = 1.05; this.seat(); this.drag(p); this.onPick?.();
  }
  drag(p) {
    const h = this.grab; if (!h) return; const b = h.b, o = this.state.order, x = p.x - this.area.cx - h.dx, y = -(p.y - this.area.y) - h.dy; b.t.x = x; b.t.y = y; b.t.rz = Math.max(-.14, Math.min(.14, -b.q.x / 9000));
    const near = Math.abs(y) < this.fh * 1.7, i = o.indexOf(b.id); let moved = false;
    if (i < 0) { if (near && x < this.drum.tx + this.drum.w) { o.splice(o.filter(id => this.b(id).sx < x).length, 0, b.id); moved = true; } }
    else if (b.id === 'not' && !near) { o.splice(i, 1); moved = true; }
    else if (near) for (let j = i; ;) { const r = this.b(o[j + 1]), l = this.b(o[j - 1]); if (r && x > r.sx) { [o[j], o[j + 1]] = [o[j + 1], o[j]]; j++; } else if (l && x < l.sx) { [o[j], o[j - 1]] = [o[j - 1], o[j]]; j--; } else break; moved = true; this.seat(); }
    if (moved) { this.seat(); this.onTick?.(); } this.live = true;
  }
  letGo() { const h = this.grab; this.grab = null; if (!h) return; h.b.held = false; h.b.t.s = 1; h.b.fall = true; if (!this.state.order.includes('not')) { const n = this.b('not'); if (n) n.bob = 1; } this.seat(); }
  tap(hit) {                                        // without dragging: a touch lifts a word, the next touch says where it goes
    const o = this.state.order, u = this.up; if (hit.drum) return this.turnDrum(1);
    if (hit.b && (!u || u === hit.b)) { this.clean(); const b = hit.b; b.lift = !b.lift; b.bob = 0; this.up = b.lift ? b : null; if (!b.lift) b.fall = true; this.seat(); this.onPick?.(); return; }
    if (!u) return; const i = o.indexOf(u.id), x = hit.b ? hit.x : hit.rail; if (i >= 0) o.splice(i, 1);
    let k = hit.b?.id === 'not' && !o.includes('not') ? o.length : o.filter(id => this.b(id).sx < x).length; if (k === i && hit.b) k += hit.b.sx > u.sx ? 1 : -1;      // left half: in front of that word, right half: behind it
    o.splice(Math.max(0, Math.min(k, o.length)), 0, u.id); u.lift = false; u.fall = true; this.up = null; this.seat(); this.onTick?.();
  }
  turnDrum(d) { this.clean(); const D = this.drum; D.t = Math.round(D.t / F8) * F8 - d * F8; this.readDrum(); this.live = true; }
  grabDrum(p) { this.clean(); this.pull = { y: p.y, th: this.drum.th }; }
  dragDrum(p) { if (!this.pull) return; this.drum.t = this.pull.th + (p.y - this.pull.y) / this.drum.a; this.live = true; }
  dropDrum() { if (!this.pull) return; this.pull = null; const D = this.drum; D.t = Math.round(D.t / F8) * F8; this.readDrum(); this.live = true; }
  readDrum() { this.state.mark = mod(-Math.round(this.drum.t / F8), 8) % 2; }

  // — right or wrong —
  check() { const S = this.state; return judge(S.it, S.neg, S.order, S.mark); }
  wrong(bad) { this.state.bad = bad; if (this.up) { this.up.lift = false; this.up = null; this.seat(); } this.B.forEach(b => this.paint(b, bad.has(b.id) ? 'bad' : 'wood')); const D = this.drum, w = bad.has('mark'); D.cross.visible = w; D.ink.color.copy(w ? new THREE.Color(INK.bad) : D.home); this.live = true; }

  // — what happens when it is right —
  flip(b, text) { b.next = text; b.p.rx = -TAU; b.q.rx = 2; b.q.g += 4; b.slow = true; }
  win() {
    const S = this.state, { it, neg } = S, m = this.magic, o = S.order.map(id => this.b(id)), e = this.em; S.done = true; this.up = null; this.B.forEach(b => { b.lift = b.held = false; b.bob = 0; }); if (S.bad) this.clean();
    if (neg) return this['fx_' + it.fx](); this.seat();
    // the question: the helper verb turns to gold and leaps, light runs along the row, the first letters change, the drum whirls
    const a = o[0]; this.paint(a, 'h'); a.q.y = 1150; a.q.g = 9; a.t.z = 60; const c = this.spotOf(a); m.flash(c.x, c.y, 6); m.glow(c.x, c.y, e * 2, '#ffe9a8', .55, .9); m.ring(c.x, c.y, e * 2.2, '#ffcf52', .6); m.ring(c.x, c.y, e * 3, '#ffffff', .8, .12); m.burst(c.x, c.y, { n: 36, cols: GOLDS, v: [220, 820], up: 220 });
    this.later(300, () => { a.t.z = 0; }); this.later(330, () => { this.onNote?.(0); this.flip(a, it.caps[it.aux]); m.ring(a.p.x + this.area.cx, 0, e * 1.6, '#ffffff', .6, .22, true); });
    o.slice(1).forEach((b, i) => this.later(140 + i * 80, () => { b.q.y = 520; b.q.g = 6; const s = this.spotOf(b); m.burst(s.x, s.y + this.fh * .4, { n: 5, kinds: ['star'], v: [60, 220], up: 200, s: [5, 10], life: [.5, .8] }); }));
    const low = it.w.findIndex((_, i) => i !== it.aux && it.caps[i]); if (low >= 0) this.later(640, () => { this.onNote?.(1); this.flip(this.b(low), it.caps[low]); });
    this.later(520, () => { const D = this.drum; D.t -= TAU; D.v = -14; });
    this.later(1080, () => { const D = this.drum, x = this.area.cx + D.x, y = -this.area.y; D.ink.color.set('#d9452f'); this.onNote?.(2); m.flash(x, y, 6); m.glow(x, y, e * 1.7, '#ffd9a0', .5, .95); m.ring(x, y, e * 2, '#ffb58a', .6); m.burst(x, y, { n: 32, cols: ['#dd4b38', '#ffc93c', '#ffe9b0', '#ffffff'], v: [200, 760], up: 160 }); });
    return 1420;
  }
  // are + not: they draw apart, clash, the o is knocked out and n’t sticks to its helper
  fx_nt() {
    const S = this.state, it = S.it, m = this.magic, e = this.em; S.loose = true; this.seat(); const a = this.b(it.aux), n = this.b('not'); this.paint(a, 'h'); this.paint(n, 'e');
    a.t.x -= 20; a.t.rz = .07; n.t.x += 34; n.t.rz = -.10; n.t.z = a.t.z = 46; a.q.g = n.q.g = 5; const c = this.spotOf(n); m.implode(c.x - n.w / 2, c.y, 26, GOLDS, e * 1.6, .32);
    this.later(340, () => { a.q.x += 900; n.q.x -= 2100; a.t.rz = n.t.rz = 0; });
    this.later(420, () => {
      const x = this.area.cx + n.p.x, y = -this.area.y; this.onNote?.(0); S.glued = true; this.say(n, 'n’t'); this.seat(); n.q.s = 3; a.q.s = 2; const q = this.spotOf(n), l = this.make('o', 'ing', x, y - e * .25); l.p.z = l.t.z = this.dp / 2 + 30; l.t.x = l.p.x; l.t.y = l.p.y; this.L = [l]; this.cut(0);
      const hx = q.x - n.w / 2; m.flash(hx, y, 8); m.glow(hx, y, e * 2.2, '#fff0bd', .6, 1); m.ring(hx, y, e * 2.3, '#ffd25e', .6); m.ring(hx, y, e * 3.2, '#ffffff', .9, .12); m.ring(hx, y, e * 2.4, '#ffffff', .9, .2, true); m.burst(hx, y, { n: 46, cols: ['#dd4b38', '#ffc93c', '#eda21c', '#ffffff'], v: [260, 940], up: 260, life: [.8, 1.4] });
      const k = S.order.indexOf('not'); S.order.forEach((id, i) => { const b = this.b(id); if (b !== a && b !== n) { b.q.x += (i < k ? -1 : 1) * 700; b.q.y += 260; } });
    });
    this.later(900, () => { this.onNote?.(2); for (const b of [a, n]) { b.q.y = 720; b.q.g = 7; } m.stream(this.spotOf(a), [this.spotOf(n)], { n: 14, bend: 90, from: 30, dur: [.25, .4] }); });
    return 1420;
  }
  // I’m + not: no short form here, so not comes down like a stamp
  fx_stamp() {
    const S = this.state, m = this.magic, e = this.em, n = this.b('not'), a = this.b(S.it.aux), i = this.b(S.it.aux - 1); S.loose = false; this.seat(); this.paint(a, 'h'); this.paint(n, 'e'); a.q.g = 5;
    n.t.y = this.fh * 1.15; n.t.z = 110; n.t.s = 1.16; n.t.rz = .12; this.later(300, () => { const c = this.spotOf(n); m.implode(c.x, c.y, 24, GOLDS, e * 1.5, .25); });
    this.later(520, () => { n.t.y = 0; n.t.z = 0; n.t.s = 1; n.t.rz = 0; n.q.y = -3000; });
    this.later(600, () => {
      const c = { x: this.area.cx + n.t.x, y: -this.area.y }; this.onNote?.(0); m.flash(c.x, c.y, 8); m.ring(c.x, c.y, e * 2.6, '#ffd25e', .6); m.ring(c.x, 0, e * 3, '#ffffff', .9, .22, true); m.smoke(c.x - n.w / 2, this.floor.position.y + 26, 7, e * .26); m.smoke(c.x + n.w / 2, this.floor.position.y + 26, 7, e * .26); m.burst(c.x, c.y, { n: 40, cols: ['#dd4b38', '#ffc93c', '#ffffff'], v: [240, 860], up: 240 }); n.q.s = -3;
      S.order.forEach(id => { const b = this.b(id); if (b !== n) { const k = Math.abs(b.p.x - n.p.x); this.later(k * .22, () => { b.q.y = 760 - k * .3; b.q.rz = (b.p.x < n.p.x ? 1 : -1) * 2; }); } });
    });
    this.later(1000, () => { this.onNote?.(2); for (const b of [i, a, n]) { b.q.y = 560; b.q.g = 7; } });
    return 1460;
  }
  centre() { const o = this.state ? this.state.order.map(id => this.b(id)) : [], a = o[0], b = o[o.length - 1]; return a ? { x: this.area.cx + (a.t.x - a.w / 2 + b.t.x + b.w / 2) / 2, y: -this.area.y, w: b.t.x - a.t.x + (a.w + b.w) / 2 } : { x: this.area.cx, y: -this.area.y, w: 400 }; }
  leave(to) { const m = this.magic, o = this.state.order.map(id => this.b(id)); o.forEach((b, i) => this.later(i * 26, () => { b.q.g = 7; })); m.stream(this.centre(), [{ x: to.x - 120, y: -to.y }, { x: to.x + 120, y: -to.y }], { n: 30, bend: 190, dur: [.45, .7], from: 320, spread: .2 }); }

  // — the big question mark in front of the curtain —
  stand() { const T = this.area.th, h = this.bigAt; this.big.home = { x: T.x + T.w * h.x, y: -(T.y + T.h * h.y), k: T.h * h.k }; }
  ask(at) {
    this.unask(true); const o = new THREE.Mesh(wordGeo('?'), new THREE.MeshPhysicalMaterial({ color: '#f2b32e', roughness: .28, clearcoat: .8, clearcoatRoughness: .15, emissive: '#ff9a1f', emissiveIntensity: .22 })); o.geometry.keep = true; this.s.add(o);
    this.bigAt = at; this.big = { o, y: 420, vy: 0, a: -.5, va: 0, s: 1, vs: 0, end: 0 }; this.stand(); this.live = true; this.later(300, () => { const B = this.big; if (!B) return; const m = this.magic; m.flash(B.home.x, B.home.y, 4); m.glow(B.home.x, B.home.y, B.home.k * .8, '#ffe2a0', .6, .9); m.ring(B.home.x, B.home.y, B.home.k * .9, '#ffe9b0', .7, .1); m.burst(B.home.x, B.home.y, { n: 20, cols: GOLDS, v: [120, 460], kinds: ['star'] }); });
  }
  unask(now) { const B = this.big; if (!B) return; if (now) { this.s.remove(B.o); B.o.material.dispose(); this.big = null; } else B.end = 1; this.live = true; }

  // — things that fly out of the theatre: every sentence has its own —
  shape(kind, i) {
    const M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .24, clearcoat: .8, clearcoatRoughness: .2, ...o }), g = new THREE.Group(), add = (G, m, x = 0, y = 0, z = 0, s) => { const o = new THREE.Mesh(G, m); o.position.set(x, y, z); if (s) o.scale.set(...s); g.add(o); return o; };
    if (kind === 'balloon') { const m = M(['#d9534a', '#4f8fc4', '#f0bd46', '#5aa873', '#e2813a', '#8a73c4'][i % 6], { roughness: .12 }); add(new THREE.SphereGeometry(40, 28, 20), m, 0, 0, 0, [.9, 1.08, .9]); add(new THREE.ConeGeometry(7, 12, 12), m, 0, -46, 0); add(new THREE.CylinderGeometry(1.1, 1.1, 92, 6), M('#6a5560'), 0, -98, 0); }
    else if (kind === 'note') { const m = M(['#f0bd46', '#d9534a', '#4f8fc4', '#8a73c4'][i % 4]), two = i % 2; add(new THREE.SphereGeometry(13, 18, 12), m, 0, 0, 0, [1.25, .9, .6]).rotation.z = .35; add(new THREE.CylinderGeometry(2.6, 2.6, 52, 10), m, 13, 27); if (two) { add(new THREE.SphereGeometry(13, 18, 12), m, 40, 5, 0, [1.25, .9, .6]).rotation.z = .35; add(new THREE.CylinderGeometry(2.6, 2.6, 52, 10), m, 53, 32); const b = add(block(44, 10, 7, 2, 2), m, 33, 55); b.rotation.z = .12; } else { const b = add(block(20, 9, 6, 2, 2), m, 21, 44); b.rotation.z = -.7; } }
    else if (kind === 'bubble') { add(new THREE.SphereGeometry(20, 24, 16), M('#ffffff', { transparent: true, opacity: .30, roughness: .04, depthWrite: false })); add(new THREE.SphereGeometry(4, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9 }), -8, 9, 14); }
    else { add(block(74, 88, 5, 5, 2), M('#fffdf6', { roughness: .5 })); add(block(58, 56, 3, 2, 1), M('#9fb4c9', { roughness: .35 }), 0, 9, 3); }
    return g;
  }
  burstOut(kind) {
    const T = this.area.th, m = this.magic, x0 = T.x + T.w / 2, y0 = -(T.y + T.h * .55);
    if (kind === 'star') { for (let k = 0; k < 3; k++) this.later(k * 300, () => { const x = x0 + rnd(-.3, .3) * T.w, y = y0 + rnd(-.1, .3) * T.h; m.flash(x, y, 4); m.ring(x, y, 170, '#ffe9a8', .6, .12); m.burst(x, y, { n: 20, cols: ['#ffc93c', '#eda21c', '#e2466f', '#ffffff'], kinds: ['star'], v: [240, 760], up: 200, life: [.9, 1.5], s: [8, 17] }); }); return; }
    const n = { balloon: 10, note: 9, bubble: 16, card: 7 }[kind];
    for (let i = 0; i < n; i++) this.later(i * (kind === 'bubble' ? 70 : 90), () => {
      const g = this.shape(kind, i), q = { g, kind, x: x0 + rnd(-.34, .34) * T.w, y: y0 + rnd(-.1, .2) * T.h, z: 70 + i * 9, vx: rnd(-90, 90), vy: 0, a: rnd(-.3, .3), va: 0, t: 0, ph: rnd(0, 6), k: rnd(.72, 1.05), s: .01, life: 9 };
      if (kind === 'balloon') { q.y = -(T.y + T.h * .20) - rnd(0, 40); q.vy = rnd(190, 300); q.vx = rnd(-60, 200); q.life = 6; } else if (kind === 'bubble') { q.vy = rnd(120, 250); q.vx = rnd(-120, 210); q.k = rnd(.5, 1.7); q.life = rnd(1.3, 2.9); } else { q.vx = rnd(-240, 420); q.vy = rnd(380, 760); q.va = rnd(-3, 3); q.life = kind === 'card' ? 3.4 : 2.8; }
      this.s.add(g); this.ex.push(q); this.live = true;
    });
  }
  drop(q) { this.s.remove(q.g); q.g.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
  clear() { super.clear(); this.ex.forEach(q => this.drop(q)); this.ex = []; this.unask(true); }
  off() { this.fold.t = 0; if (this.state) this.state.done = true; this.live = true; }
  none() { super.none(); this.scrap(); }

  // — one step of time —
  turn(dt) {
    let busy = false; const n = Math.max(1, Math.ceil(dt / .0084)), h = dt / n, f = this.fold, D = this.drum;
    if (this.state) {
      for (let j = 0; j < n; j++) { f.v += ((f.t - f.p) * (f.t ? 130 : 210) - f.v * (f.t ? 16 : 26)) * h; f.p += f.v * h; } if (Math.abs(f.t - f.p) > .001 || Math.abs(f.v) > .01) busy = true;
      if (!f.t && f.p < .03) { this.scrap(); this.state = null; this.box.visible = false; f.p = 0; this.onGone?.(); return true; }
      this.box.scale.setScalar(Math.max(.001, f.p)); this.box.rotation.x = (1 - f.p) * -1.1; this.box.position.y = -this.area.y - (1 - f.p) * 60;
      for (const b of this.B) {
        const p = b.p, q = b.q, t = b.t;
        for (let j = 0; j < n; j++) for (const k in p) {
          const grip = b.held && (k === 'x' || k === 'y'), st = grip ? 900 : k === 'rx' ? 62 : k === 'y' && b.fall ? 240 : k === 's' || k === 'rz' ? 260 : k === 'g' ? 60 : 190, da = grip ? 58 : k === 'rx' ? 11.5 : k === 's' || k === 'rz' ? 17 : k === 'g' ? 12 : 21;
          q[k] += ((t[k] - p[k]) * st - q[k] * da) * h; p[k] += q[k] * h;
          if (k === 'y' && !b.held && !b.lift && t.y === 0 && p.y < 0) { p.y = 0; if (q.y < -260) { if (b.fall) { b.fall = false; const c = this.spotOf(b); if (q.y < -420) { this.magic.smoke(c.x - b.w * .4, this.floor.position.y + 24, 2, 11); this.magic.smoke(c.x + b.w * .4, this.floor.position.y + 24, 2, 11); } this.onLand?.(); q.s -= 1.1; } q.y *= -.24; } else q.y = 0; }   // it lands on the rail with a little bounce
        }
        for (const k in p) { const fine = k === 's' || k === 'g' || k[0] === 'r'; if (Math.abs(q[k]) > (fine ? .012 : 2) || Math.abs(t[k] - p[k]) > (fine ? .002 : .3)) busy = true; }
        if (b.next && p.rx > -Math.PI) { this.state.said[b.id] = b.next; this.say(b, b.next); b.next = null; this.seat(); this.magic.ring(this.area.cx + p.x - b.w * .3, -this.area.y, this.fh * .6, '#ffe2a0', .5); }
        if (b.mix < 1) { b.mix = Math.min(1, b.mix + dt / .22); busy = true; b.wood.color.set(TINT[b.now]).lerp(new THREE.Color(TINT[b.look]), b.mix); b.ink.color.set(INK[b.now]).lerp(new THREE.Color(INK[b.look]), b.mix); }
        const gl = Math.max(0, Math.min(1, p.g)); b.wood.emissive.set('#ff9d2e'); b.wood.emissiveIntensity = gl * .55; let y = p.y; if (b.bob) { y += (1 + Math.sin(this.clock * 3.2)) * 4; busy = true; }
        b.g.position.set(p.x, y, p.z); b.g.rotation.set(p.rx, 0, p.rz); b.g.scale.setScalar(Math.max(.01, p.s));
      }
      for (let j = 0; j < n; j++) { D.vx += ((D.tx - D.x) * 190 - D.vx * 21) * h; D.x += D.vx * h; const held = !!this.pull; D.v += ((D.t - D.th) * (held ? 900 : 120) - D.v * (held ? 60 : 15.5)) * h; D.th += D.v * h; }
      if (Math.abs(D.tx - D.x) > .3 || Math.abs(D.vx) > 2 || Math.abs(D.t - D.th) > .0012 || Math.abs(D.v) > .01) busy = true;
      D.g.position.x = D.x; D.axis.rotation.x = D.th; const k = mod(-Math.round(D.th / F8), 8); if (k !== D.seen) { D.seen = k; this.onTick?.(); }
    }
    const B = this.big;
    if (B) {
      for (let j = 0; j < n; j++) { B.vy += (-B.y * 90 - B.vy * 11) * h; B.y += B.vy * h; B.va += (-B.a * 26 - B.va * 2.6) * h; B.a += B.va * h; if (B.end) { B.vs += ((-.1 - B.s) * 150 - B.vs * 16) * h; B.s += B.vs * h; B.a += 9 * h; } }
      if (B.end && B.s < .03) this.unask(true); else { B.o.position.set(B.home.x, B.home.y + B.y, 110); B.o.rotation.set(0, B.end ? B.a * 3 : B.a * .9, B.a * .35); B.o.scale.setScalar(B.home.k * Math.max(.01, B.s)); }
      if (B.end || Math.abs(B.y) > .3 || Math.abs(B.vy) > 2 || Math.abs(B.a) > .003 || Math.abs(B.va) > .01) busy = true;
    }
    for (const q of [...this.ex]) {
      q.t += dt; busy = true; q.s = Math.min(q.k, q.s + dt * 5); const end = q.life - q.t;
      if (q.kind === 'balloon') { q.x += (q.vx * .5 + Math.sin(q.t * 2 + q.ph) * 34) * dt; q.vy += 46 * dt; q.y += q.vy * dt; q.a = Math.sin(q.t * 2 + q.ph) * .13; } else if (q.kind === 'bubble') { q.x += (q.vx * .6 + Math.sin(q.t * 3 + q.ph) * 40) * dt; q.y += q.vy * dt; }
      else { const card = q.kind === 'card'; q.vy -= (card ? 620 : 980) * dt; if (card && q.vy < -170) q.vy = -170; q.x += (q.vx + (card ? Math.sin(q.t * 3.4 + q.ph) * 190 : 0)) * dt; q.y += q.vy * dt; q.a = card ? Math.sin(q.t * 3.4 + q.ph) * .5 : q.a + q.va * dt; }
      const gone = end <= 0 || q.y > 140 || q.y < -this.H - 120, s = q.s * (q.kind === 'bubble' ? 1 : Math.min(1, Math.max(.01, end / .5)));
      if (gone) { if (q.kind === 'bubble' && end <= 0) { this.magic.burst(q.x, q.y, { n: 6, cols: ['#ffffff', '#dff3f7'], v: [60, 220], s: [3, 6], life: [.25, .45] }); this.magic.ring(q.x, q.y, 34 * q.k, '#ffffff', .28, .12); this.onPop?.(); } this.drop(q); this.ex.splice(this.ex.indexOf(q), 1); continue; }
      q.g.position.set(q.x, q.y, q.z); q.g.rotation.set(q.kind === 'card' ? Math.sin(q.t * 2.6 + q.ph) * .6 : 0, q.kind === 'note' ? Math.sin(q.t * 4 + q.ph) * .7 : 0, q.a); q.g.scale.setScalar(s);
    }
    return busy;
  }
  wiggle() { this.B.forEach((b, i) => this.later(i * 70, () => { if (!b.held && !b.lift) { b.q.y = 300; b.q.rz = i % 2 ? .8 : -.8; } })); }
}
