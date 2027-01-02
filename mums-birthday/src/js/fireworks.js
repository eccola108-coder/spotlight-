// Fireworks in the sky inside the window, slow and deep, in muted colours. Paths are computed in closed form, so every
// spark can be drawn as a soft tapering line without a smearing buffer. Each burst also lights the room.
import { clamp, lerp, rng, el } from './util.js';
import { glowSprite, polysOf, clipTo } from './fx.js';

const TAU = Math.PI * 2;
const TINT = { gold: [236, 176, 82], rose: [218, 98, 130], teal: [84, 176, 172], lilac: [150, 126, 222] };
const WHITE = [255, 246, 226];
const css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// time (s), place in the area for the bursts (0..1), colour, second colour, size, kind
const SHOW = [
  [0.2, 0.18, 0.42, 'gold', 'rose', 1.0, 'ball'], [2.1, 0.84, 0.30, 'rose', 'gold', 1.05, 'ball'], [3.7, 0.50, 0.55, 'lilac', 'teal', 0.85, 'ball'],
  [5.2, 0.06, 0.66, 'teal', 'gold', 0.8, 'ball'], [6.3, 0.72, 0.20, 'gold', 'gold', 1.2, 'willow'], [8.3, 0.24, 0.20, 'rose', 'lilac', 1.0, 'ball'],
  [9.3, 0.95, 0.62, 'teal', 'lilac', 0.85, 'ball'], [10.9, 0.12, 0.30, 'lilac', 'gold', 1.0, 'ball'], [11.7, 0.58, 0.40, 'gold', 'rose', 1.25, 'willow'],
  [12.7, 0.92, 0.28, 'rose', 'teal', 0.95, 'ball'],
];
const STILL = [[0.10, 0.34, 'lilac', 'gold', 0.95, 'ball'], [0.5, 0.52, 'gold', 'rose', 1.1, 'willow'], [0.90, 0.30, 'rose', 'teal', 0.92, 'ball']];
const RISE = 1.15;

export class Fireworks {
  constructor(e, env) {
    this.e = e; this.env = env; const all = polysOf(e).flat(), X = all.map((p) => p[0] * env.U), Y = all.map((p) => p[1] * env.PH);
    this.x = Math.min(...X); this.y = Math.min(...Y); this.w = Math.max(...X) - this.x; this.h = Math.max(...Y) - this.y;
    this.polys = polysOf(e).map((p) => p.map(([a, b]) => [a * env.U - this.x, b * env.PH - this.y]));
    const c = (this.cv = el('canvas', 'fxc', env.box)); this.res = Math.min(1.2, 980 / this.w); c.width = Math.ceil(this.w * this.res); c.height = Math.ceil(this.h * this.res);
    Object.assign(c.style, { left: this.x + 'px', top: this.y + 'px', width: this.w + 'px', height: this.h + 'px', mixBlendMode: 'screen' });
    const A = e.area || [(this.x + this.w * 0.14) / env.U, this.y / env.PH + (this.h / env.PH) * 0.36, (this.x + this.w * 0.86) / env.U, (this.y + this.h * 0.6) / env.PH];
    this.area = [A[0] * env.U - this.x, A[1] * env.PH - this.y, A[2] * env.U - this.x, A[3] * env.PH - this.y];
    this.g = c.getContext('2d'); this.unit = Math.min(this.w / 640, this.h / 430) * (e.size || 1);
    if (e.mask && env.mask) { const { U, PH, mask } = env, sx = mask.naturalWidth / U, sy = mask.naturalHeight / PH, m = (this.cut = document.createElement('canvas')); m.width = c.width; m.height = c.height; m.getContext('2d').drawImage(mask, this.x * sx, this.y * sy, this.w * sx, this.h * sy, 0, 0, m.width, m.height); }
    this.sky = {}; this.dot = {}; for (const k in TINT) { this.sky[k] = glowSprite(128, TINT[k].join(','), 0.62); this.dot[k] = glowSprite(9, mix(TINT[k], WHITE, 0.34).map(Math.round).join(','), 0.9); }
    this.rocket = glowSprite(10, '255,226,170', 0.9);
    // light of the bursts in the room: three layers, painted anew for every burst
    this.layers = [0, 1, 2].map(() => { const l = el('canvas', 'layer light', null); if (!env.gl) env.box.insertBefore(l, env.box.firstChild); l.width = 800; l.height = Math.round(800 * env.PH / env.U); l.style.opacity = 0; return { cv: l, g: l.getContext('2d'), o: 0 }; });
    // pictures are drawn once on canvases now, so that no frame has to decode anything later
    this.room = env.lights.map((l) => { const c = document.createElement('canvas'); c.width = 800; c.height = this.layers[0].cv.height; c.getContext('2d').drawImage(l.im, 0, 0, c.width, c.height); return { im: c, at: l.at }; });
    this.nextLayer = 0; this.on = false; this.bursts = []; this.stillA = 0; this.stillTo = 0; this.stillSet = STILL.map(([x, y, a, b, s, k], i) => this.make(x, y, a, b, s, k, 77 + i * 5));
  }
  make(x, y, a, b, s, kind, seed) {
    const r = rng(seed || Math.floor(Math.random() * 1e6) + 3), willow = kind === 'willow', n = willow ? 66 : 96, u = this.unit * s;
    const A = this.area, B = { x: lerp(A[0], A[2], x), y: lerp(A[1], A[3], y), a, b, u, willow, k: willow ? 1.05 : 1.55, gy: (willow ? 46 : 27) * u, life: willow ? 4.1 : 3.0, tail: willow ? 0.95 : 0.6, p: [], id: -1 };
    const ring = (m, v, second) => { for (let i = 0; i < m; i++) { const z = 1 - (2 * (i + 0.5)) / m, q = i * 2.39996 + r() * 0.35, l = Math.sqrt(1 - z * z), vv = v * (0.93 + r() * 0.12); B.p.push({ vx: Math.cos(q) * l * vv, vy: (Math.sin(q) * l) * vv, z, l: 0.74 + r() * 0.26, second, f: r() * 6 }); } };
    ring(n, (willow ? 168 : 232) * u, false); if (!willow) ring(34, 118 * u, true);
    return B;
  }
  // how the bursts light the room now: red, green, blue
  flashRGB() { const c = [0, 0, 0]; for (const L of this.layers) if (L.owner && L.o > 0) { const q = TINT[L.owner.a]; for (let i = 0; i < 3; i++) c[i] += (q[i] / 255) * L.o * 0.30; } return c; }
  at(B, t) { const k = B.k, d = (1 - Math.exp(-k * t)) / k; return [d, (B.gy * (t - d)) / k * 1.5]; } // how far every spark has flown, and fallen
  light(B, I) { // I 0..1
    if (B.id < 0) return; const L = this.layers[B.id]; if (L.owner !== B) return; const o = Math.round(I * 50) / 50; if (o !== L.o) { L.o = o; L.cv.style.opacity = o; }
  }
  takeLight(B, hold) {
    const i = hold ? 0 : this.nextLayer; if (!hold) this.nextLayer = (this.nextLayer + 1) % 3; const L = this.layers[i], g = L.g, W = L.cv.width, H = L.cv.height; L.owner = B; B.id = i; L.o = -1;
    const fx = (this.x + B.x) / this.env.U, list = this.room, c = mix(TINT[B.a], WHITE, 0.12);
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    if (list.length) {
      let best = list[0]; for (const l of list) if (Math.abs(l.at[0] - fx) < Math.abs(best.at[0] - fx)) best = l;
      g.drawImage(best.im, 0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = css(c, 1); g.fillRect(0, 0, W, H);
    } else {
      const cx = fx * W, cy = (this.y + this.h * 0.7) / this.env.PH * H, q = g.createRadialGradient(cx, cy, 10, cx, cy, W * 0.62); q.addColorStop(0, css(c, 0.34)); q.addColorStop(0.5, css(c, 0.13)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    }
  }
  burst(g, B, t, still) {
    const L = B.life, head = still ? L * 0.62 : t, fade = still ? 1 : Math.min(1, clamp(1 - t / L, 0, 1) * 1.7), c1 = TINT[B.a], c2 = TINT[B.b];
    const glow = still ? 0.34 : t < 0.1 ? t / 0.1 : Math.exp(-(t - 0.1) * 0.95), sz = 470 * B.u;
    g.globalAlpha = glow * 0.85; g.drawImage(this.sky[B.a], B.x - sz / 2, B.y - sz / 2, sz, sz);
    if (!still && t < 0.5) { const q = 1 - t / 0.5; g.globalAlpha = q * 0.9; const s2 = 130 * B.u * (0.6 + 0.4 * q); g.drawImage(this.dot.gold, B.x - s2 / 2, B.y - s2 / 2, s2, s2); }
    const cuts = still ? 12 : 5, tail = still ? head * 0.9 : Math.min(B.tail * (0.5 + t * 0.55), t), hot = still ? 0.16 : clamp(1 - t * 1.5, 0, 1);
    for (const second of [false, true]) {
      const c = mix(second ? c2 : c1, WHITE, 0.04 + hot * 0.6);
      for (let i = 0; i < cuts; i++) {
        const [d0, f0] = this.at(B, Math.max(0, head - (tail * (i + 1)) / cuts)), [d1, f1] = this.at(B, Math.max(0, head - (tail * i) / cuts)), q = 1 - i / cuts; let any = false; g.beginPath();
        for (const p of B.p) { if (p.second !== second || (!still && t > L * p.l)) continue; g.moveTo(B.x + p.vx * d0, B.y + p.vy * d0 + f0); g.lineTo(B.x + p.vx * d1, B.y + p.vy * d1 + f1); any = true; }
        if (!any) continue; g.strokeStyle = css(c, 1); g.globalAlpha = fade * (still ? 0.1 + 0.62 * q * q : 0.95 * Math.pow(q, 1.35)); g.lineWidth = (B.willow ? 1.7 : 2.3) * B.u * (0.35 + 0.65 * q); g.stroke();
      }
    }
    const [d, f] = this.at(B, head);
    for (const p of B.p) {
      if (!still && t > L * p.l) continue; const A = [B.x + p.vx * d, B.y + p.vy * d + f], late = clamp((t / L - 0.45) * 3, 0, 1), tw = still ? 0.8 : lerp(1, 0.45 + 0.55 * Math.sin(t * 13 + p.f * 9), late);
      const s = (B.willow ? 9 : 11.5) * B.u * (0.8 + 0.25 * p.z); g.globalAlpha = clamp(fade * tw * 1.05, 0, 1); g.drawImage(this.dot[p.second ? B.b : B.a], A[0] - s / 2, A[1] - s / 2, s, s);
    }
  }
  start(t) { if (this.on && t - this.t0 < 8000) return; this.on = true; this.t0 = t; this.last = t; this.stillTo = 0; this.nextLayer = 0; const j = () => (Math.random() - 0.5) * 0.07; this.bursts = SHOW.map(([at, x, y, a, b, s, k]) => { const B = this.make(x + j(), y + j(), a, b, s, k); B.at = at + RISE; return B; }); }
  frame(t) {
    if (!this.on && Math.abs(this.stillA - this.stillTo) < 0.004) return false;
    const s = (t - this.t0) / 1000, dt = Math.min(0.05, (t - (this.last || t)) / 1000); this.last = t;
    let more = false;
    if (this.on) { for (const B of this.bursts) if (s < B.at + B.life) { more = true; break; } if (s > SHOW[SHOW.length - 1][0] + RISE + 1.3) this.stillTo = 1; if (!more) this.on = false; }
    this.stillA += clamp(this.stillTo - this.stillA, -dt * 1.1, dt * 0.55); if (Math.abs(this.stillA - this.stillTo) >= 0.004) more = true; else this.stillA = this.stillTo;
    this.paint(s); return more;
  }
  paint(s) {
    const g = this.g, r = this.res; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, this.cv.width, this.cv.height); g.setTransform(r, 0, 0, r, 0, 0);
    g.save(); clipTo(g, this.polys); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt';
    if (this.on) for (const B of this.bursts) {
      const t = s - B.at; if (t < -RISE || t > B.life) { if (t > B.life && B.id >= 0) { this.light(B, 0); B.id = -1; } continue; }
      if (t < 0) { const q = 1 + t / RISE, e = 1 - Math.pow(1 - q, 2.3), x0 = B.x + (B.x < this.w / 2 ? -16 : 16), y0 = this.h * 1.02, px = lerp(x0, B.x, e), py = lerp(y0, B.y, e), e2 = 1 - Math.pow(1 - Math.max(0, q - 0.13), 2.3), qx = lerp(x0, B.x, e2), qy = lerp(y0, B.y, e2); const l = g.createLinearGradient(px, py, qx, qy); l.addColorStop(0, 'rgba(255,222,164,.75)'); l.addColorStop(1, 'rgba(255,190,120,0)'); g.globalAlpha = 1 - Math.pow(q, 6) * 0.7; g.strokeStyle = l; g.lineWidth = 2.1 * this.unit; g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); const z = 15 * this.unit; g.drawImage(this.rocket, px - z / 2, py - z / 2, z, z); continue; }
      if (B.id < 0) this.takeLight(B); this.burst(g, B, t, false);
      this.light(B, t < 0.12 ? t / 0.12 : Math.exp(-(t - 0.12) * (B.willow ? 0.95 : 1.35)) * (1 - 0.15 * Math.random() * (t < 1 ? 1 : 0)));
    }
    if (this.stillA > 0) {
      if (!this.stillPic) { const c = (this.stillPic = document.createElement('canvas')); c.width = this.cv.width; c.height = this.cv.height; const x = c.getContext('2d'); x.scale(r, r); x.globalCompositeOperation = 'lighter';  for (const B of this.stillSet) this.burst(x, B, 1, true); }
      g.globalAlpha = this.stillA * 0.9; g.drawImage(this.stillPic, 0, 0, this.w, this.h);
      const H = this.stillSet[1]; if (!this.on || this.layers[0].owner === H || this.bursts.every((B) => B.id !== 0)) { if (this.layers[0].owner !== H) this.takeLight(H, true); this.light(H, this.stillA * 0.34); }
    } else if (this.layers[0].owner === this.stillSet[1]) { this.light(this.stillSet[1], 0); }
    g.restore();
    if (this.cut) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.drawImage(this.cut, 0, 0);
    }
  }
  still(on) { this.stillTo = on ? 1 : 0; this.stillA = this.stillTo; this.paint(0); }
  free() { this.room.forEach((l) => (l.im.width = 0)); this.cv.width = this.cv.height = 0; this.layers.forEach((l) => (l.cv.width = l.cv.height = 0)); if (this.stillPic) this.stillPic.width = 0; if (this.cut) this.cut.width = 0; }
}
