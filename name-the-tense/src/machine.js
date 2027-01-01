// The word machine: wooden reels on a brass axle, like a code lock. Right → the words jump off the reels as letters and show what happened to them.
import * as THREE from 'three';
import { Letters, geometry, adv, COL, width } from '../../add-ing/src/letters.js';
import { GOLD, rnd } from '../../add-ing/src/magic.js';
import { AUX } from './data.js';
COL.sub = '#4c7f8f';
const F8 = Math.PI / 4, T8 = Math.tan(Math.PI / 8), GAP = .30;
const ROLE = { h: 'mark', s: 'sub', v: 'base', e: 'ing' };
const mod = (a, n) => ((a % n) + n) % n;

function wood() {                                    // the whole way round the reel: eight boards with grain and dark seams
  const W = 1024, c = Object.assign(document.createElement('canvas'), { width: W, height: W }), x = c.getContext('2d'), h = W / 8;
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 8; i++) {
    x.fillStyle = ['#f1d3a2', '#ebc891', '#f4d8aa', '#e9c48b'][i % 4]; x.fillRect(0, i * h, W, h);
    for (let k = 0; k < 46; k++) { const y = i * h + r() * h, a = r() * 5, p = r() * 6; x.strokeStyle = `rgba(${r() < .5 ? '176,118,58' : '205,150,86'},${.07 + r() * .16})`; x.lineWidth = .6 + r() * 2.2; x.beginPath(); for (let u = 0; u <= W; u += 32) x.lineTo(u, y + Math.sin(u / W * Math.PI * 2 + p) * a + Math.sin(u / W * Math.PI * 4 + p * 2) * a * .4); x.stroke(); }
    for (const [y, d] of [[i * h, 1], [(i + 1) * h, -1]]) { const g = x.createLinearGradient(0, y, 0, y + d * 13); g.addColorStop(0, 'rgba(112,66,26,.55)'); g.addColorStop(1, 'rgba(112,66,26,0)'); x.fillStyle = g; x.fillRect(0, Math.min(y, y + d * 13), W, 13); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const words = {};
export function wordGeo(w) {                                // a word as one mesh, its middle at 0
  if (words[w]) return words[w];
  const P = [], N = []; let x = -width(w) / 2;
  for (const ch of w) { const g = geometry(ch), k = adv(ch), p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) P.push(p[i] + x + k / 2, p[i + 1] - .25, p[i + 2]); N.push(...n); x += k; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return words[w] = G;
}
const round = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
export const block = (w, h, d, r, b = 4) => { const g = new THREE.ExtrudeGeometry(round(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }); return g.translate(0, 0, -d / 2 + b); };

export class Machine extends Letters {
  constructor(cv) {
    super(cv);
    this.box = new THREE.Group(); this.box.visible = false; this.s.add(this.box);
    this.front = new THREE.DirectionalLight('#fff6ea', 1.25); this.s.add(this.front, this.front.target);
    this.parts = []; this.fold = { p: 0, v: 0, t: 0 }; this.grain = wood(); this.state = null;
    const paint = (c, r = .35, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .5, clearcoatRoughness: .25, ...o });
    this.mat = { side: new THREE.MeshStandardMaterial({ map: this.grain, roughness: .5 }), cap: paint('#dfb67c', .55), brass: paint('#e2ab42', .24, { metalness: .35 }), navy: paint('#3a4a86', .32), ink: paint('#26336b', .34), teal: paint('#4f8fa1', .36), cream: paint('#fffaf0', .4), red: paint('#d3281d', .35), veil: new THREE.MeshBasicMaterial({ color: '#d3281d', transparent: true, opacity: .2, depthWrite: false }) };
  }
  size(W, H, px, area) {
    super.size(W, H, px, area);
    // the eye stands right in front of the machine and a little above it; z = 0 still maps one to one onto the stage
    const D = 2700, n = 200, ex = area.cx, ey = -area.reel + 330, c = this.cam; c.position.set(ex, ey, D); c.updateMatrixWorld();
    c.projectionMatrix.makePerspective((0 - ex) * n / D, (W - ex) * n / D, (0 - ey) * n / D, (-H - ey) * n / D, n, 6000); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.front.position.set(area.cx - 150, -area.reel - 1300, 1050); this.front.target.position.set(area.cx, -area.reel, 0); this.front.target.updateMatrixWorld();
    const fy = -(area.reel + this.ap(area.fh) + area.fh * .30), k = this.key;
    this.floor.position.y = this.magic.floor = fy; k.target.position.y = fy; k.position.set(area.cx - 420, fy + 980, 980); k.target.updateMatrixWorld();
    if (this.state) this.build(this.state, true);
    this.live = true;
  }
  ap(fh) { return fh / 2 / T8; }

  // — the reels —
  scrap() { for (const p of this.parts) { this.box.remove(p.g); p.g.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); p.ink?.dispose(); } this.frame && this.box.remove(this.frame); this.parts = []; this.frame = null; }
  reelGeo(w, fh) {
    const a = this.ap(fh), R = a / Math.cos(F8 / 2), r = fh * .07, s = new THREE.Shape(), at = (i, d) => { const A = (i + .5) * F8, B = (i + 1.5) * F8, t = d / fh; return [R * (Math.cos(A) * (1 - t) + Math.cos(B) * t), R * (Math.sin(A) * (1 - t) + Math.sin(B) * t)]; };
    for (let i = 0; i < 8; i++) { const p = at(i, r), q = at(i, fh - r); s[i ? 'lineTo' : 'moveTo'](...p); s.lineTo(...q); s.quadraticCurveTo(R * Math.cos((i + 1.5) * F8), R * Math.sin((i + 1.5) * F8), ...at(i + 1, r)); }
    const b = 4, g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b * .8, bevelThickness: b, bevelOffset: -b * .8, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -w / 2 + b); g.rotateY(Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv, n = Math.random();
    for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map(j => Math.atan2(p.getY(i + j), p.getZ(i + j)) / (Math.PI * 2)), far = Math.max(...v) - Math.min(...v) > .5; v.forEach((q, j) => uv.setXY(i + j, p.getX(i + j) / 560 + n, (far && q < 0 ? q + 1 : q) + .0625)); }
    return g;
  }
  build(state, quiet) {
    this.scrap(); this.state = state; const { fh } = this.area, M = this.mat, g = state.gap;
    const need = { aux: Math.max(...AUX.map(width)), verb: Math.max(...g.forms.map(width)), sub: g.sub ? width(g.sub) : 0 };
    let em = fh * .74; const pad = fh * .50, gp = fh * .13, post = fh * .30;
    const W = e => (need.aux + need.verb + need.sub) * e + pad * (g.sub ? 3 : 2) + gp * (g.sub ? 2 : 1) + post * 2 + 10;
    while (W(em) > this.area.w && em > 20) em -= 1;
    this.rem = em; const a = this.ap(fh);
    const face = w => { const m = new THREE.Mesh(wordGeo(w), null); m.geometry.keep = true; m.scale.set(em, em, em * .40); return m; };
    for (const id of state.order) {
      const w = need[id] * em + pad, grp = new THREE.Group(), p = { id, w, g: grp, x: 0, vx: 0, z: 0 };
      p.ink = (id === 'sub' ? M.cream : M.ink).clone(); p.home = p.ink.color.clone();
      if (id === 'sub') {
        const b = new THREE.Mesh(block(w, fh + 6, fh * .8, 16, 7), M.teal); b.position.z = -fh * .4; b.castShadow = true;
        const t = face(g.sub); t.material = p.ink; t.position.z = 1.5; p.words = [t]; grp.add(b, t);
      } else {
        const list = id === 'aux' ? AUX : [...g.forms, ...g.forms], axis = p.axis = new THREE.Group(); axis.position.z = -a;
        const b = new THREE.Mesh(this.reelGeo(w, fh), [M.cap, M.side]); b.castShadow = true; axis.add(b);
        p.words = list.map((q, i) => { const piv = new THREE.Group(), t = face(q); t.material = p.ink; t.position.z = a + 1.5; piv.rotation.x = i * F8; piv.add(t); axis.add(piv); return piv; });
        p.th = -state[id] * F8; p.v = 0; p.t = p.th; p.seen = state[id]; if (!quiet) { p.th += F8 * (id === 'aux' ? 5 : 7); p.slow = id === 'aux' ? 0 : .12; }
        grp.add(axis);
      }
      const veil = p.veil = new THREE.Group(), sh = new THREE.Mesh(new THREE.ShapeGeometry(round(w - 12, fh - 8, 9)), M.veil), c = fh * .13;
      sh.position.z = 2; veil.add(sh);
      for (const s of [-1, 1]) { const l = new THREE.Mesh(block(c * 2.3, c * .42, 7, 2, 1.5), M.red); l.rotation.z = s * F8; l.position.set(w / 2 - c * 1.5, fh / 2 - c * 1.5, 12); veil.add(l); }
      veil.visible = !!state.bad?.has(id); if (veil.visible) p.ink.color.set(COL.bad);
      grp.add(veil); this.box.add(grp); this.parts.push(p);
    }
    this.total = this.parts.reduce((s, p) => s + p.w + gp, -gp); this.gp = gp; this.line(true);
    // the housing: two posts on a base, a brass axle, two rails that mark the row which is read
    const f = this.frame = new THREE.Group(), half = this.total / 2, px = half + post * .5 + 5, add = (geo, m, x, y, z, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; f.add(o); return o; };
    const axle = add(new THREE.CylinderGeometry(a * .20, a * .20, half * 2 + post * 2 + 26, 24), M.brass, 0, 0, -a); axle.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      add(block(post, a * 1.25 + fh * .30, a * 1.25, 12, 5), M.navy, s * px, -a * .44, -a);
      const k = add(new THREE.SphereGeometry(a * .25, 24, 16), M.brass, s * (px + post * .5 + 8), 0, -a); k.scale.x = .7;
      const tip = add(new THREE.ConeGeometry(fh * .12, fh * .24, 20), M.red, s * (half + post * .36), 0, -a * .30 + 12); tip.rotation.z = s * Math.PI / 2;
      add(new THREE.CylinderGeometry(3.4, 3.4, half * 2 + 12, 12), M.brass, 0, s * (fh / 2 + 3), 7, false).rotation.z = Math.PI / 2;
    }
    add(block(half * 2 + post * 2 + 24, fh * .24, a * 1.7, 10, 5), M.navy, 0, -a - fh * .17, -a);
    this.box.add(f); this.box.position.set(this.area.cx, -this.area.reel, 0); this.box.visible = true; this.live = true;
    this.fold.t = 1; if (quiet) { this.fold.p = 1; this.fold.v = 0; } else { this.fold.p = .55; this.fold.v = 0; }
  }
  line(jump) { let x = -this.total / 2; for (const p of this.state.order.map(id => this.parts.find(q => q.id === id))) { p.tx = x + p.w / 2; x += p.w + this.gp; if (jump) { p.x = p.tx; p.vx = 0; } } }
  part(id) { return this.parts.find(p => p.id === id); }
  face(id) { const p = this.part(id); return p && { x: this.area.cx + p.tx, y: this.area.reel, w: p.w }; }
  off() { this.state = null; this.fold.t = 0; this.held = null; this.live = true; }
  none() { this.scrap(); this.state = null; this.fold.t = this.fold.p = 0; this.box.visible = false; this.live = true; }
  spin(id, d) { const p = this.part(id); if (!p?.axis) return; p.slow = 0; p.t = Math.round(p.t / F8) * F8 - d * F8; this.read(p); this.live = true; }
  read(p) { const i = mod(-Math.round(p.t / F8), 8); if (this.state[p.id] !== i) { this.state[p.id] = i; this.clean(); } }
  clean() { this.state.bad = null; for (const p of this.parts) { p.veil.visible = false; p.ink.color.copy(p.home); } }
  wrong(bad) { this.state.bad = bad; for (const p of this.parts) { const b = bad.has(p.id); p.veil.visible = b; p.ink.color.copy(b ? new THREE.Color(COL.bad) : p.home); } this.live = true; }
  swap() {
    const o = this.state.order, i = o.indexOf('sub'), j = o.indexOf('aux'); if (i < 0) return; [o[i], o[j]] = [o[j], o[i]];
    this.line(); const s = this.part('sub'); s.from = s.x; this.clean(); this.live = true;
  }
  // — fingers —
  touch(p) {
    if (!this.state || this.fold.t < 1) return null;
    const a = this.ap(this.area.fh), y = p.y - this.area.reel, x = p.x - this.area.cx;
    for (const q of this.parts) if (Math.abs(x - q.tx) < q.w / 2 + this.gp / 2 && Math.abs(y) < (q.axis ? a + 10 : this.area.fh / 2 + 12)) return { p: q, zone: y < -this.area.fh / 2 ? -1 : y > this.area.fh / 2 ? 1 : 0 };
    return null;
  }
  grabReel(q, p) { q.slow = 0; this.pull = { q, y: p.y, th: q.th, last: p.y, at: performance.now(), sp: 0 }; }
  dragReel(p) { const h = this.pull; if (!h) return; const n = performance.now(), a = this.ap(this.area.fh), dt = Math.max(1, n - h.at); h.sp = h.sp * .6 + (p.y - h.last) / dt * .4; h.last = p.y; h.at = n; h.q.t = h.th + (p.y - h.y) / a; this.live = true; }
  dropReel() { const h = this.pull; this.pull = null; if (!h) return; const sp = performance.now() - h.at > 90 ? 0 : h.sp; h.q.t = Math.round((h.q.t + sp * 150 / this.ap(this.area.fh)) / F8) * F8; this.read(h.q); this.live = true; }

  turn(dt) {
    let busy = false; const n = Math.max(1, Math.ceil(dt / .0084)), h = dt / n, f = this.fold;
    if (this.parts.length) {
      for (let j = 0; j < n; j++) { f.v += ((f.t - f.p) * (f.t ? 130 : 210) - f.v * (f.t ? 15 : 26)) * h; f.p += f.v * h; }
      if (Math.abs(f.t - f.p) > .001 || Math.abs(f.v) > .01) busy = true;
      if (!f.t && f.p < .03) { this.scrap(); this.box.visible = false; f.p = 0; return true; }
      const s = Math.max(.001, f.p); this.box.scale.setScalar(s); this.box.rotation.x = (1 - f.p) * -1.1; this.box.position.y = -this.area.reel - (1 - f.p) * 60;
    }
    for (const p of this.parts) {
      for (let j = 0; j < n; j++) {
        p.vx += ((p.tx - p.x) * 150 - p.vx * 20) * h; p.x += p.vx * h;
        if (p.axis) { if (p.slow > 0) { p.slow -= h; continue; } const held = this.pull?.q === p; p.v += ((p.t - p.th) * (held ? 900 : 120) - p.v * (held ? 60 : 15.5)) * h; p.th += p.v * h; }
      }
      if (Math.abs(p.tx - p.x) > .2 || Math.abs(p.vx) > 1) busy = true;
      if (p.id === 'sub') { const d = Math.abs(p.tx - (p.from ?? p.tx)), u = d ? Math.min(1, Math.abs(p.x - p.from) / d) : 0; p.z = Math.sin(u * Math.PI) * 150; }
      p.g.position.set(p.x, p.z * .25, p.z);
      if (p.axis) {
        if (Math.abs(p.t - p.th) > .0012 || Math.abs(p.v) > .01 || p.slow > 0) busy = true;
        p.axis.rotation.x = p.th; p.words.forEach((w, i) => { w.visible = Math.cos(p.th + i * F8) > -.1; });
        const k = mod(-Math.round(p.th / F8), 8); if (k !== p.seen) { p.seen = k; this.onTick?.(); }
      }
    }
    return busy;
  }
  tick(now) { const dt = Math.min(.05, (now - (this.t2 || now)) / 1000); this.t2 = now; if (this.turn(dt)) this.live = true; super.tick(now); }

  // — the words jump off —
  fit() { const a = this.area, w = this.wide; this.em = Math.min(a.em, a.w / w); }
  slots(jump) {
    if (!this.area || !this.L.length) return;
    this.fit(); const e = this.em; let w = 0, pw = null;
    const row = this.L.filter(l => !l.free);
    for (const l of row) { if (pw !== null && l.w !== pw) w += GAP * e; w += adv(l.ch) * e; pw = l.w; }
    let x = this.area.cx - w / 2; pw = null;
    for (const l of row) { if (pw !== null && l.w !== pw) x += GAP * e; const k = adv(l.ch) * e; l.t.x = x + k / 2; l.t.y = -this.area.base; x += k; pw = l.w; if (jump) Object.assign(l.p, { x: l.t.x, y: l.t.y }); }
    this.endX = x; this.live = true;
  }
  lift(gap) {
    const o = this.state.order, big = [], spelled = gap.say.map(([s, r]) => [s, r]);
    let w = 0; for (const [s, r] of spelled) { if (s[0] === ' ') w++; for (const ch of s.trim()) big.push({ ch, r, w }); }
    const list = gap.fx === 'not' ? [...[...'is'].map(ch => ({ ch, r: 'h', w: 0 })), ...[...'not'].map(ch => ({ ch, r: 's', w: 1 })), ...big.slice(5).map(l => ({ ...l, w: 2 }))] : big.map((l, i) => i === 0 && gap.cap ? { ...l, ch: l.ch.toLowerCase() } : l);
    const text = []; list.forEach(l => { text[l.w] = (text[l.w] || '') + l.ch; }); this.wide = text.reduce((a, t) => a + width(t) + GAP, -GAP) + (gap.fx === 'ask' ? 1.1 : 0);
    this.L.forEach(l => this.kill(l)); this.L = []; const ids = o.filter(id => id !== 'aux' || gap.aux !== '–'), seen = [];
    this.L = list.map(q => { const l = this.make(q.ch, ROLE[q.r], 0, 0); l.w = q.w; return l; }); this.fit();
    this.L.forEach(l => { const p = this.part(ids[l.w]), k = this.rem, at = seen[l.w] ?? (this.area.cx + p.x - width(text[l.w]) * k / 2); Object.assign(l.p, { x: at + adv(l.ch) * k / 2, y: -this.area.reel - .25 * k, z: 6, s: k / this.em }); l.t.s = 1; seen[l.w] = at + adv(l.ch) * k; });
    this.L.forEach((l, i) => { l.v.z = 900; l.v.y = 260 + i * 20; l.v.g = 6; });
    this.slots(); this.off(); const c = this.centre(), m = this.magic;
    m.flash(c.x, c.y, 5); m.glow(c.x, c.y, c.w * .6, '#fff0bd', .6, .9); m.ring(c.x, c.y, c.w * .62, '#ffd25e', .7); m.ring(c.x, c.y, c.w * .8, '#ffffff', .9, .1);
    this.later(360, () => this['fx_' + gap.fx](gap));
    return 360 + { ing: 1250, s: 1000, ask: gap.cap ? 1500 : 1150, not: 1650, lost: 1500 }[gap.fx];
  }
  hit(l, n = 20, cols) { const c = this.mid(l), m = this.magic, e = this.em; m.flash(c.x, c.y, 6); m.glow(c.x, c.y, e * 1.3, '#ffe9a8', .45, .9); m.ring(c.x, c.y, e * 1.35, '#ffcf52', .55); m.ring(c.x, c.y, e * 1.9, '#ffffff', .75, .12); m.burst(c.x, c.y, { n, cols: cols || ['#dd4b38', '#ffc93c', '#eda21c', '#ffffff'], v: [200, 760] }); }
  of(role) { return this.L.filter(l => l.role === role); }
  // is + -ing belong together: a spark jumps from the one to the other
  fx_ing() {
    const a = this.of('mark'), b = this.of('ing'), m = this.magic, from = this.mid(a[a.length - 1]);
    a.forEach((l, i) => this.later(i * 70, () => { l.v.y += 700; l.v.g += 9; l.v.q += 3; }));
    this.later(170, () => { const c = this.mid(a[0]); m.ring(c.x + this.em * .2, c.y, this.em * 1.1, '#ffcf52', .5); m.stream(from, b.map(l => this.mid(l)), { n: 34, bend: 330, from: 20, dur: [.34, .5], spread: .2, hit: i => { const l = b[i]; l.v.g += 2; l.v.q += .7; } }); });
    b.forEach((l, i) => this.later(560 + i * 85, () => { l.v.y += 760; l.v.g += 9; l.v.q += 4; this.onNote?.(i); this.hit(l, 9); }));
  }
  // he / she / it: the -s is stamped on
  fx_s() {
    const l = this.of('ing')[0], m = this.magic, e = this.em; l.t.x = Math.min(l.t.x + e * .75, this.W - e * .5); l.t.y += e * .74; l.t.z = 120; l.t.s = 1.25; l.t.g = .9; l.t.rz = .35;
    this.later(260, () => { const c = this.mid(l); m.implode(c.x, c.y, 16, GOLD, e, .22); });
    this.later(500, () => { l.t.s = 1; l.t.g = 0; l.t.rz = 0; l.t.z = 0; this.slots(); l.v.x -= 900; l.v.y -= 700; });
    this.later(620, () => { this.onNote?.(2); this.hit(l, 34); m.ring(l.t.x, 0, e * 1.7, '#ffffff', .7, .2, true); l.v.q -= 8; this.L.forEach((q, i) => { if (q !== l) { q.v.x -= 130 * (i + 1); q.v.q -= 1.5; } }); });
  }
  // a question: the helper turns a somersault at the head of the line and a question mark drops in behind
  fx_ask(gap) {
    const a = this.of('mark'), s = this.of('sub'), m = this.magic, e = this.em, q = this.make('?', 'ing', this.endX + e * .55, -this.area.base + e * 2.6);
    a.forEach((l, i) => this.later(i * 60, () => { l.t.y += e * .62; l.t.z = 90; l.p.rx += Math.PI * 2; l.v.g += 7; }));
    for (let t = 40; t < 420; t += 40) this.later(t, () => a.forEach(l => { const c = this.mid(l); m.add({ k: 'star', x: c.x + rnd(-14, 14), y: c.y, z: 20, vx: rnd(-60, 60), vy: rnd(-120, 20), s: rnd(5, 10), life: .5, trail: true, col: GOLD[Math.random() * 4 | 0] }); }));
    this.later(400, () => { a.forEach(l => { l.t.z = 0; }); this.slots(); });
    this.later(560, () => { this.onNote?.(0); const c = this.mid(a[0]), d = this.mid(a[a.length - 1]), x = (c.x + d.x) / 2; m.flash(x, c.y, 5); m.ring(x, c.y, e * 1.3, '#ffcf52', .55); m.ring(x, 0, e * 1.2, '#ffffff', .6, .22, true); m.burst(x, c.y - e * .2, { n: 22, half: true, v: [180, 640] }); a.forEach(l => { l.v.q -= 5; }); s.forEach((l, i) => { l.v.x += 380; l.v.q -= 2; }); });
    q.free = true; q.w = 9; q.t.x = Math.min(this.endX + e * .42, this.W - 50); q.t.y = -this.area.base + e * 2.6; q.p.x = q.t.x; q.p.rz = -.5; this.L.push(q);
    this.later(640, () => { q.t.y = -this.area.base; q.v.y = -700; });
    this.later(800, () => { q.v.q -= 6; m.ring(q.t.x, 0, e * .8, '#ffffff', .5, .24, true); m.burst(q.t.x, -this.area.base + e * .2, { n: 10, v: [100, 380], half: true }); });
    if (gap.cap) this.later(880, () => {                       // the sentence begins here: a capital letter
      const o = this.L[0], n = this.make(gap.cap, o.role, o.p.x, o.p.y); n.w = o.w; n.p.s = .5; n.v.q = 7; n.v.g = 8; this.kill(o); this.L[0] = n; this.slots(); this.hit(n, 26); this.onNote?.(2);
    });
  }
  // is not → isn't: the o falls out, an apostrophe takes its place
  fx_not() {
    const i = this.L.findIndex(l => l.ch === 'o'), m = this.magic;
    this.later(120, () => { this.onNote?.(1); this.cut(i); });
    this.later(820, () => {
      const t = this.L.findIndex((l, k) => l.ch === 't' && k >= i - 1), ap = this.make('’', 'sub', (this.L[t - 1].p.x + this.L[t].p.x) / 2, this.L[t].p.y + this.em * 1.2); ap.w = 0; this.L.splice(t, 0, ap);
      this.L[t - 1].w = this.L[t + 1].w = 0; this.L.slice(t + 2).forEach(l => { l.w = 1; }); this.wide = width('isn’t') + width('working') + GAP; this.slots();
      this.later(240, () => { this.onNote?.(2); this.hit(ap, 30); this.L.slice(0, t + 2).forEach((l, k) => { l.v.q += 3; l.v.g += 6; l.v.y += 260; }); });
    });
  }
  // lose → lost: the old e is thrown out, the t of the past stays
  fx_lost() {
    const l = this.L[3], m = this.magic, e = this.em, c = this.mid(l); l.p.s = l.t.s = .01; const old = this.make('e', 'base', l.p.x, l.p.y); old.w = 0; old.t = { ...l.t, s: 1 }; old.p.s = .5; this.L[3] = old; l.t.y += e;
    this.later(260, () => { const q = this.mid(old); this.cut(3); m.vortex(q.x, q.y, e * .8, e * .5, 34, GOLD, .7); this.onNote?.(0); });
    this.later(820, () => { l.w = 0; this.L.push(l); l.t.s = 1; this.slots(); Object.assign(l.p, { s: .3, y: l.t.y + e * .9, x: l.t.x + e * .5, ry: -Math.PI * 2 }); l.v.y = -900; });
    this.later(960, () => { this.onNote?.(2); this.hit(l, 36); l.v.q -= 7; this.L.forEach((q, i) => { if (q !== l) q.v.x -= 150 * (i + 1); }); });
  }
  // the word leaves for its gap
  leave(to) { const m = this.magic; this.L.forEach((l, i) => { l.t.s = .01; l.t.y += this.em * .4; }); m.stream(this.centre(), [{ x: to.x, y: -to.y }], { n: 30, bend: 190, dur: [.45, .7], from: 160, spread: .2 }); this.later(420, () => { this.L.forEach(l => this.kill(l)); this.L = []; }); }
  land(to) { const m = this.magic; m.flash(to.x, -to.y, 4); m.ring(to.x, -to.y, 150, '#ffcf52', .55); m.burst(to.x, -to.y, { n: 24, v: [160, 560], s: [4, 10] }); this.live = true; }
}
