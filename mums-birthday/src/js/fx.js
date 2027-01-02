// Small living details on the picture. All positions are fractions (0..1) of the picture, as data in scenes.json.
// Every effect has start(t), frame(t) -> is it still moving?, and comes to rest by itself.
import { clamp, lerp, rng, el } from './util.js';
import { Fireworks } from './fireworks.js';

// 'poly' may be one polygon [[x,y],...] or several (window panes) [[[x,y],...],...]
export const polysOf = (e) => (Array.isArray(e.poly[0][0]) ? e.poly : [e.poly]);
export const clipTo = (g, polys) => { g.beginPath(); polys.forEach((p) => { p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); }); g.clip(); };
const RES = 1;
const TAU = Math.PI * 2;
const COL = { rose: '#c4687f', gold: '#e0a94e', teal: '#5b9a9b', lilac: '#9a8bc0', cream: '#fff3df', orange: '#cf7a45' };
export const colour = (c) => COL[c] || c;

export function bitmap(w, h, paint, res = RES * 1.5) { const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res); const x = c.getContext('2d'); x.scale(res, res); paint(x, w, h); c.w = w; c.h = h; return c; }
export function glowSprite(r, rgb, k = 1) { return bitmap(r * 2, r * 2, (x) => { const g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, `rgba(${rgb},${k})`); g.addColorStop(0.3, `rgba(${rgb},${k * 0.42})`); g.addColorStop(0.65, `rgba(${rgb},${k * 0.1})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); }, 1); }
function draw(x, im, px, py, a, s = 1, rot = 0, sx = 1) { x.globalAlpha = a; x.save(); x.translate(px, py); if (rot) x.rotate(rot); x.scale(s * sx, s); x.drawImage(im, -im.w / 2, -im.h / 2, im.w, im.h); x.restore(); }

class Effect {
  constructor(e, env, box, blend) { // box in picture units
    this.e = e; this.env = env; this.on = false; this.t0 = 0; this.last = 0; this.dur = (e.dur || 7) * 1000;
    const [x, y, w, h] = box; this.x = x; this.y = y; this.w = w; this.h = h;
    const c = (this.cv = el('canvas', 'fxc', env.box)); c.width = Math.ceil(w * RES); c.height = Math.ceil(h * RES);
    Object.assign(c.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', mixBlendMode: blend || '' });
    this.g = c.getContext('2d'); this.r = rng(Math.floor(Math.random() * 1e6) + 1);
    if (e.poly) { this.polys = polysOf(e).map((p) => p.map(([a, b]) => [a * env.U - x, b * env.PH - y])); }
  }
  clear() { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.globalAlpha = 1; this.g.globalCompositeOperation = 'source-over'; this.g.clearRect(0, 0, this.cv.width, this.cv.height); this.g.setTransform(RES, 0, 0, RES, 0, 0); }
  begin() { this.clear(); if (this.polys) { this.g.save(); clipTo(this.g, this.polys); } }
  finish() {
    const g = this.g; if (this.polys) g.restore();
    if (this.e.mask && this.env.mask) { const { U, PH, mask } = this.env, sx = mask.naturalWidth / U, sy = mask.naturalHeight / PH; g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.drawImage(mask, this.x * sx, this.y * sy, this.w * sx, this.h * sy, 0, 0, this.w, this.h); }
  }
  start(t) { if (this.on && t - this.t0 < this.dur * 0.5) return; this.on = true; this.t0 = t; this.last = t; this.init && this.init(); }
  frame(t) {
    if (!this.on) return false; const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    this.begin(); const more = this.paint(this.g, (t - this.t0) / 1000, dt); this.finish();
    if (!more) { this.on = false; this.clear(); } return more;
  }
  free() { this.cv.width = this.cv.height = 0; }
}
const around = (env, x, y, r) => [x * env.U - r, y * env.PH - r, r * 2, r * 2];
const bounds = (env, pts, pad) => { const X = pts.map((p) => p[0] * env.U), Y = pts.map((p) => p[1] * env.PH), x = Math.min(...X) - pad, y = Math.min(...Y) - pad; return [x, y, Math.max(...X) + pad - x, Math.max(...Y) + pad - y]; };
const whole = (env) => [0, 0, env.U, env.PH];

// warm light that flickers round each candle
class Candles extends Effect {
  constructor(e, env) { const r = e.r || 70; super(e, env, bounds(env, e.points, r), 'screen'); this.p = e.points.map(([a, b]) => [a * env.U - this.x, b * env.PH - this.y, Math.random() * 9]); this.s = glowSprite(r, '255,190,100', 0.62); this.c = glowSprite(r * 0.16, '255,246,214', 0.9); }
  paint(g, t) { const k = Math.min(1, t / 0.8) * clamp((this.dur / 1000 - t) / 2, 0, 1); for (const [x, y, f] of this.p) { const n = 0.72 + 0.16 * Math.sin(t * 7.1 + f) + 0.12 * Math.sin(t * 12.7 + f * 2.3); draw(g, this.s, x, y, k * n * 0.55, 0.92 + n * 0.12); draw(g, this.c, x + Math.sin(t * 5 + f) * 0.8, y, k * n); } return t * 1000 < this.dur; }
}
// oven light and the like
class Glow extends Effect {
  constructor(e, env) { const r = (e.r || 0.1) * env.U; super(e, env, around(env, e.x, e.y, r), 'screen'); this.s = glowSprite(r, e.rgb || '255,150,70', 0.6); }
  paint(g, t) { const k = Math.min(1, t / 1.2) * clamp((this.dur / 1000 - t) / 2.4, 0, 1); draw(g, this.s, this.w / 2, this.h / 2, k * (0.7 + 0.14 * Math.sin(t * 2.1) + 0.08 * Math.sin(t * 5.3))); return t * 1000 < this.dur; }
}
// a few bits of paper confetti
class Confetti extends Effect {
  constructor(e, env) { super(e, env, whole(env)); }
  init() {
    const r = this.r, cs = ['rose', 'gold', 'teal', 'lilac', 'orange', 'cream'].map(colour), [a, b] = this.e.x || [0.15, 0.85];
    this.p = [...Array(this.e.count || 26)].map((_, i) => ({ x: lerp(a, b, r()) * this.w, y: -20 - r() * 60, d: r() * 2.4, v: 88 + r() * 62, sw: 14 + r() * 26, f: r() * 6, w: 13 + r() * 8, h: 9 + r() * 6, c: cs[i % cs.length], sp: 2.4 + r() * 2.6, end: lerp(0.62, 0.95, r()) * this.h, round: i % 4 === 0 }));
  }
  paint(g, t) {
    let more = false;
    for (const p of this.p) {
      const q = t - p.d; if (q < 0) { more = true; continue; }
      const y = p.y + p.v * q, a = clamp((p.end - y) / 90, 0, 1); if (a <= 0) continue; more = true;
      const k = Math.cos(q * p.sp + p.f); g.save(); g.translate(p.x + Math.sin(q * 1.3 + p.f) * p.sw, y); g.rotate(Math.sin(q * 0.9 + p.f) * 0.9); g.scale(1, Math.max(0.12, Math.abs(k))); g.globalAlpha = a; g.fillStyle = p.c;
      if (p.round) { g.beginPath(); g.arc(0, 0, p.h * 0.7, 0, TAU); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      if (k < 0) { g.globalAlpha = a * 0.22; g.fillStyle = '#4a2c3a'; if (p.round) { g.beginPath(); g.arc(0, 0, p.h * 0.7, 0, TAU); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      g.restore();
    }
    return more;
  }
}
// golden leaves behind the window panes
const leafSprite = (c0, c1, kind) => bitmap(34, 34, (x) => {
  x.translate(17, 17); const g = x.createLinearGradient(-12, -14, 10, 14); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath();
  if (kind) { const n = 5; for (let i = 0; i <= n * 2; i++) { const a = -Math.PI * 1.32 + (i / (n * 2)) * Math.PI * 1.64, r = i % 2 ? 7.4 : i === 5 || i === 0 || i === 10 ? 12 : 15; x.lineTo(Math.cos(a) * r, Math.sin(a) * r + 2); } x.lineTo(1, 10); x.lineTo(-1, 10); } else { x.moveTo(0, -15); x.bezierCurveTo(11, -8, 10, 6, 0, 12); x.bezierCurveTo(-10, 6, -11, -8, 0, -15); }
  x.closePath(); x.fill(); x.strokeStyle = 'rgba(110,60,20,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -11); x.quadraticCurveTo(1, 2, 0, 16); for (const s of [-1, 1]) { x.moveTo(0, 2); x.lineTo(s * 6.5, -4); x.moveTo(0, 6); x.lineTo(s * 5, 2); } x.stroke();
});
class Leaves extends Effect {
  constructor(e, env) { super(e, env, bounds(env, polysOf(e).flat(), 0)); this.s = [leafSprite('#f0c463', '#cf8a33', 1), leafSprite('#e9a24a', '#b9622d', 0), leafSprite('#e3b04f', '#c3762f', 0), leafSprite('#d98646', '#a9502e', 1)]; }
  init() { const r = this.r, n = this.e.count || 16; this.p = [...Array(n)].map((_, i) => ({ x: lerp(-0.05, 1, r()) * this.w, d: (i / n) * (this.dur / 1000) * 0.72 + r() * 0.5, v: lerp(46, 84, r()), dx: lerp(6, 26, r()), sw: lerp(14, 36, r()), f: r() * 6, w: lerp(0.7, 1.25, r()), s: lerp(0.85, 1.6, r()) * (this.e.size || 1), k: i % 4 })); }
  paint(g, t) { let more = false; for (const p of this.p) { const q = t - p.d; if (q < 0) { more = true; continue; } const a = q * p.w + p.f, y = -24 + p.v * q + Math.cos(a * 2) * p.sw * 0.28; if (y > this.h + 24) continue; more = true; draw(g, this.s[p.k], p.x + p.dx * q + Math.sin(a) * p.sw, y, 0.96, p.s, Math.sin(a + 0.6) * 1.1 + p.f, 0.35 + 0.65 * Math.abs(Math.cos(a * 0.8 + p.f))); } return more; }
}
// quiet sparkle that walks along a garland
const sparkSprite = bitmapLazy(() => bitmap(56, 56, (x) => { x.translate(28, 28); const g = x.createRadialGradient(0, 0, 0, 0, 0, 20); g.addColorStop(0, 'rgba(255,240,200,.75)'); g.addColorStop(0.35, 'rgba(255,220,150,.2)'); g.addColorStop(1, 'rgba(255,214,140,0)'); x.fillStyle = g; x.fillRect(-28, -28, 56, 56); x.fillStyle = 'rgba(255,250,232,.96)'; for (const [a, b] of [[25, 2.1], [2.1, 25]]) { x.beginPath(); x.moveTo(-a, 0); x.quadraticCurveTo(0, 0, 0, -b); x.quadraticCurveTo(0, 0, a, 0); x.quadraticCurveTo(0, 0, 0, b); x.quadraticCurveTo(0, 0, -a, 0); x.fill(); } }));
function bitmapLazy(f) { let v; return () => v || (v = f()); }
class Sparkle extends Effect {
  constructor(e, env) { super(e, env, bounds(env, e.points, 34), 'screen'); this.pts = e.points.map(([a, b]) => [a * env.U - this.x, b * env.PH - this.y]); }
  init() { const r = this.r, n = this.pts.length, rounds = this.e.rounds || 2; this.p = []; for (let k = 0; k < rounds; k++) for (let i = 0; i < n; i++) this.p.push({ p: this.pts[i], d: k * 2.6 + i * (1.9 / n) + r() * 0.3, l: 0.8 + r() * 0.7, s: (0.75 + r() * 0.65) * (this.e.size || 1), o: [(r() - 0.5) * 20, (r() - 0.5) * 16] }); }
  paint(g, t) { let more = false; for (const p of this.p) { const q = (t - p.d) / p.l; if (q >= 1) continue; more = true; if (q <= 0) continue; const k = Math.sin(q * Math.PI); draw(g, sparkSprite(), p.p[0] + p.o[0], p.p[1] + p.o[1], k * 0.9, p.s * (0.6 + 0.4 * k), q * 0.5); } return more; }
}
// steam over the hot pie: soft stretched veils that curl as they rise
class Steam extends Effect {
  constructor(e, env) { const w = e.w * env.U, h = e.h * env.PH; super(e, env, [e.x * env.U - w / 2, e.y * env.PH - h, w, h]); this.s = bitmap(120, 200, (x) => { x.scale(1, 200 / 120); const g = x.createRadialGradient(60, 60, 0, 60, 60, 60); g.addColorStop(0, 'rgba(255,250,242,.30)'); g.addColorStop(0.45, 'rgba(255,250,242,.15)'); g.addColorStop(1, 'rgba(255,250,242,0)'); x.fillStyle = g; x.fillRect(0, 0, 120, 120); }, 1); }
  init() { const r = this.r, rate = 8; this.p = []; const n = Math.round((this.dur / 1000) * rate); for (let i = 0; i < n; i++) this.p.push({ d: i / rate, c: i % 3, f: r() * 0.5, l: 2.9 + r() * 0.8, j: (r() - 0.5) * 0.05 }); }
  paint(g, t) { let more = false; const k = this.w / 260; for (const p of this.p) { const q = (t - p.d) / p.l; if (q >= 1) continue; more = true; if (q <= 0) continue; const a = q * 4.6 + p.c * 2.1 + p.f, x = this.w * (0.34 + p.c * 0.16 + p.j) + Math.sin(a) * this.w * 0.1 * (0.2 + q), y = this.h * (0.93 - q * 0.74); draw(g, this.s, x, y, Math.sin(Math.min(1, q * 1.1) * Math.PI) * 0.6, k * (0.34 + q * 0.62), Math.cos(a) * 0.32, 0.62 + q * 0.3); } return more; }
}
// folded paper stars that jump up from the table
const starSprite = (c) => bitmap(46, 46, (x) => {
  x.translate(23, 23); const P = (i, r) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let i = 0; i < 10; i++) { const a = P(i, i % 2 ? 9 : 21), b = P(i + 1, i % 2 ? 21 : 9); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.lineTo(...a); x.lineTo(...b); x.closePath(); x.fill(); x.strokeStyle = c; x.lineWidth = 0.6; x.stroke(); x.fillStyle = i % 2 ? 'rgba(255,255,255,.34)' : 'rgba(70,30,60,.20)'; x.fill(); }
});
class Stars extends Effect {
  constructor(e, env) { super(e, env, whole(env)); this.s = ['rose', 'gold', 'teal', 'lilac', 'orange'].map((c) => starSprite(colour(c))); }
  init() { const r = this.r; this.p = []; const P = this.e.points; for (let i = 0; i < (this.e.count || 15); i++) { const [a, b] = P[i % P.length]; this.p.push({ x: a * this.w + (r() - 0.5) * 50, y: b * this.h, d: 0.2 + i * 0.28 + r() * 0.15, vx: (r() - 0.5) * 120, vy: -(330 + r() * 150), s: 0.65 + r() * 0.55, w: (r() - 0.5) * 3.4, k: i % 5 }); } }
  paint(g, t) { let more = false; for (const p of this.p) { const q = t - p.d, L = 2.5; if (q >= L) continue; more = true; if (q <= 0) continue; const kx = (1 - Math.exp(-1.5 * q)) / 1.5, y = p.y + p.vy * kx + 62 * q * q * 0.5; draw(g, this.s[p.k], p.x + p.vx * kx, y, clamp((L - q) / 0.9, 0, 1), p.s * Math.min(1, 0.2 + q * 4), p.w * q); } return more; }
}
// notes, drawn as shapes (no font needed)
const noteSprite = (c, two) => bitmap(50, 56, (x) => {
  const body = () => { x.beginPath(); const head = (a, b) => { x.save(); x.translate(a, b); x.rotate(-0.35); x.moveTo(8.5, 0); x.ellipse(0, 0, 8.5, 6.2, 0, 0, TAU); x.restore(); }; if (two) { head(12, 45); head(36, 40); x.rect(17, 12, 3.4, 33); x.rect(41, 8, 3.4, 32); x.moveTo(17, 12); x.lineTo(44.4, 6); x.lineTo(44.4, 14); x.lineTo(17, 20); x.closePath(); } else { head(18, 45); x.rect(23, 8, 3.4, 37); x.moveTo(23, 8); x.bezierCurveTo(27, 18, 40, 18, 37, 32); x.bezierCurveTo(37, 24, 30, 23, 23, 21); x.closePath(); } };
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,246,232,.95)'; x.lineWidth = 5; body(); x.stroke(); x.fillStyle = c; body(); x.fill();
});
class Notes extends Effect {
  constructor(e, env) { super(e, env, whole(env)); this.s = [noteSprite('#b4506a', 0), noteSprite('#3f7f83', 1), noteSprite('#c98a2e', 0), noteSprite('#7c6aa6', 1)]; }
  init() { const r = this.r, P = this.e.points; this.p = [...Array(this.e.count || 11)].map((_, i) => ({ p: P[i % P.length], d: i * 0.62 + r() * 0.2, l: 3.1 + r() * 0.8, sx: (i % 2 ? 1 : -1) * (18 + r() * 40), a: 12 + r() * 12, f: r() * 6, s: 0.62 + r() * 0.34, k: i % 4, up: 150 + r() * 80 })); }
  paint(g, t) { let more = false; for (const p of this.p) { const q = (t - p.d) / p.l; if (q >= 1) continue; more = true; if (q <= 0) continue; const e = 1 - Math.pow(1 - q, 1.7); draw(g, this.s[p.k], p.p[0] * this.w + p.sx * e + Math.sin(q * 6 + p.f) * p.a, p.p[1] * this.h - p.up * e, Math.min(1, q * 6) * clamp((1 - q) * 2.6, 0, 1), p.s * Math.min(1, 0.4 + q * 4), Math.sin(q * 5 + p.f) * 0.16); } return more; }
}

const KIND = { candles: Candles, glow: Glow, confetti: Confetti, leaves: Leaves, sparkle: Sparkle, steam: Steam, stars: Stars, notes: Notes };
export function makeEffect(e, env) { if (e.type === 'fireworks') return new Fireworks(e, env); const K = KIND[e.type]; return K ? new K(e, env) : null; }
