/* A wax crayon on paper. Every picture of the lesson is made of lines that this crayon draws, one after another;
   the child's own drawing uses the same crayon.
   The grain belongs to the paper, not to the line: a line is stroked with a tile of grain, so it costs almost nothing. */
const { sin, cos, PI, hypot, max, min, atan2, floor } = Math;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => min(b, max(a, v));
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
const DARK = {}; export const dark = (c, k = .42) => DARK[c + k] || (DARK[c + k] = mix(mix(c, '#2c3566', k * .62), '#4a2a2a', k * .38)), pale = (c, k = .4) => mix(c, '#fffdf8', k);

/* ---------- the paper ---------- */
const N = 256; let masks = null;
function height() {
  const r = rng(7), a = new Float32Array(N * N), blur = (src, R) => { let s = src; for (const ax of [0, 1]) { const d = new Float32Array(N * N), w = []; let W = 0; for (let k = -3 * R | 0; k <= 3 * R; k++) { const g = Math.exp(-k * k / (2 * R * R)); w.push([k, g]); W += g; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [k, g] of w) v += g * (ax ? s[((y + k + N) % N) * N + x] : s[y * N + (x + k + N) % N]); d[y * N + x] = v / W; } s = d; } return s; };
  for (let i = 0; i < a.length; i++) a[i] = r(); const f = blur(a, .75), m = blur(a.slice().reverse(), 2.1), sd = q => { let s = 0, e = 0; q.forEach(v => { e += v; }); e /= q.length; q.forEach(v => { s += (v - e) ** 2; }); return [e, Math.sqrt(s / q.length)]; }, [fe, fs] = sd(f), [me, ms] = sd(m);
  const h = f.map((v, i) => (v - fe) / fs + .75 * (m[i] - me) / ms), o = Array.from(h.keys()).sort((p, q) => h[p] - h[q]), R = new Float32Array(N * N); o.forEach((i, k) => { R[i] = k / o.length; }); return R;
}
/* how much of the paper takes the wax: the soft edge, the body, the heart of a line */
const COVER = [.4, .68, .92];
function mask() { if (masks) return masks; const h = height(); return masks = COVER.map((p, l) => { const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'), im = q.createImageData(N, N); for (let i = 0; i < h.length; i++) { const v = clamp((p - h[i]) / .16 + .5, 0, 1); im.data[i * 4 + 3] = 255 * v * [.72, .85, .95][l]; } q.putImageData(im, 0, 0); return c; }); }
const tiles = new Map();
function tile(color, l) { const k = color + l; let c = tiles.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.drawImage(mask()[l], 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, N, N); tiles.set(k, c); } return c; }
const pats = new WeakMap();
/* grain of the same size on every screen and in every picture: z = pixels of the canvas in one unit of the drawing */
function wax(ctx, color, l, z) { let m = pats.get(ctx); if (!m) pats.set(ctx, m = new Map()); const k = color + l + z.toFixed(3); let p = m.get(k); if (!p) { p = ctx.createPattern(tile(color, l), 'repeat'); const g = Math.max(1, ctx.grain || 1) / z; if (p.setTransform) p.setTransform(new DOMMatrix([g, 0, 0, g, 0, 0])); m.set(k, p); } return p; }
const LAYER = [[0, 1], [1, .8], [2, .52]];
/* a piece of a line; W(i) = its width at a point */
export function rub(ctx, P, a, b, W, color, z, light) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [l, k] of light ? LAYER.slice(0, 2) : LAYER) { ctx.strokeStyle = wax(ctx, color, l, z); let i = a; while (i < b) { const w = W(i), j = min(b, i + 5); ctx.lineWidth = max(.6, w * k); ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); for (let q = i + 1; q <= j; q++) ctx.lineTo(P[q][0], P[q][1]); ctx.stroke(); i = j; } } }
export function dot(ctx, x, y, w, color, z) { rub(ctx, [[x, y], [x + .1, y + .1]], 0, 1, () => w, color, z); }

/* ---------- shapes: lists of points ---------- */
export const curve = (p, closed, n = 10) => { const o = [], L = p.length, g = i => closed ? p[(i + L) % L] : p[clamp(i, 0, L - 1)]; for (let i = 0; i < (closed ? L : L - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); } } o.push(closed ? o[0].slice() : p[L - 1].slice()); return o; };
export const oval = (x, y, rx, ry = rx, rot = 0, a0 = 0, a1 = PI * 2, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, p = cos(a) * rx, q = sin(a) * ry; return [x + p * cos(rot) - q * sin(rot), y + p * sin(rot) + q * cos(rot)]; });
/* corners a little round */
export const poly = (p, r = 10, closed = true) => { const o = [], L = p.length; p.forEach((c, i) => { if (!closed && (i === 0 || i === L - 1)) { o.push(c.slice()); return; } const a = p[(i - 1 + L) % L], b = p[(i + 1) % L], da = hypot(a[0] - c[0], a[1] - c[1]), db = hypot(b[0] - c[0], b[1] - c[1]), q = min(r, da / 2, db / 2), s = [lerp(c[0], a[0], q / da), lerp(c[1], a[1], q / da)], e = [lerp(c[0], b[0], q / db), lerp(c[1], b[1], q / db)]; for (let k = 0; k <= 4; k++) { const t = k / 4; o.push([0, 1].map(m => (1 - t) ** 2 * s[m] + 2 * t * (1 - t) * c[m] + t * t * e[m])); } }); if (closed) o.push(o[0].slice()); return o; };
export const box = (x, y, w, h, r = 10) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
export const star = (x, y, R, rot = -PI / 2, k = .46) => poly(Array.from({ length: 10 }, (_, i) => { const a = rot + i * PI / 5, r = i % 2 ? R * k : R; return [x + cos(a) * r, y + sin(a) * r]; }), R * .07);
export const heart = (x, y, s, rot = 0) => { const o = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * PI * 2, a = 16 * sin(t) ** 3 * s / 17, b = -(13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * s / 17; o.push([x + a * cos(rot) - b * sin(rot), y + a * sin(rot) + b * cos(rot)]); } return o; };
/* a thick line with two sides: an arm, a leg, a tail */
export const tube = (p, w0, w1 = w0, round = true) => { const c = curve(p, false, 8), n = c.length, L = [], R = []; let ang = 0; c.forEach((q, i) => { const a = c[max(0, i - 1)], b = c[min(n - 1, i + 1)]; ang = atan2(b[1] - a[1], b[0] - a[0]); const w = lerp(w0, w1, i / (n - 1)) / 2; L.push([q[0] + sin(ang) * w, q[1] - cos(ang) * w]); R.push([q[0] - sin(ang) * w, q[1] + cos(ang) * w]); }); const e = c[n - 1], cap = round ? oval(e[0], e[1], w1 / 2, w1 / 2, ang, -PI / 2, PI / 2, 8) : [], s = c[0], a0 = atan2(c[1][1] - s[1], c[1][0] - s[0]), top = round ? oval(s[0], s[1], w0 / 2, w0 / 2, a0 + PI, -PI / 2, PI / 2, 8) : []; return [...L, ...cap, ...R.reverse(), ...top, L[0]]; };

function even(p, step) { const o = [p[0]]; let rest = 0; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], d = hypot(bx - ax, by - ay); let s = step - rest; while (s <= d) { o.push([lerp(ax, bx, s / d), lerp(ay, by, s / d)]); s += step; } rest = (rest + d) % step; if (d === 0) rest = rest || 0; } const e = p[p.length - 1], l = o[o.length - 1]; if (hypot(e[0] - l[0], e[1] - l[1]) > .5) o.push(e); return o; }
/* a living hand: the line trembles slowly */
function hand(p, amp, r) { const a = r() * 9, b = r() * 9, f = .05 + r() * .03, g = .13 + r() * .05; return p.map(([x, y], i) => [x + (sin(i * f + a) * .7 + sin(i * g + b) * .4) * amp, y + (cos(i * f * 1.1 + b) * .7 + cos(i * g + a) * .4) * amp]); }
const STEP = 3.2;

/* ---------- a picture: a list of strokes in the order of drawing ---------- */
export class Pic {
  constructor(w = 1000, h = 700, seed = 1) { this.w = w; this.h = h; this.seed = seed; this.ops = []; this.len = 0; this.r = rng(seed); this.s = 1; this.k = 1; }
  add(o) { o.n = o.p.length - 1; if (o.n < 1) return this; o.a = this.len; this.len += o.n * (o.fast || 1) + (o.gap || 6); o.b = this.len; this.ops.push(o); return this; }
  /* a line */
  line(p, c, w = 7, o = {}) { const r = this.r; p = hand(even(p, STEP), o.amp == null ? 1.1 : o.amp, r); const n = p.length - 1, q = r() * 9, t = o.taper == null ? .55 : o.taper; return this.add({ p, c, W: i => w * (.94 + .16 * sin(i * .09 + q)) * (t ? lerp(1 - t, 1, min(1, i / 7, (n - i) / 7)) : 1), fast: o.fast || 1, k: 'l' }); }
  /* colour inside a shape: the crayon goes there and back, and never quite reaches the edge */
  fill(p, c, o = {}) { const r = this.r, g = o.gap || 8.5, w = o.w || 15, ang = o.ang == null ? -.95 + r() * .35 : o.ang, ca = cos(-ang), sa = sin(-ang), Q = p.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]), ys = Q.map(q => q[1]), y0 = min(...ys), y1 = max(...ys), z = []; let dir = 1;
    for (let y = y0 + g * .3; y < y1; y += g * (.86 + r() * .28)) { const xs = []; for (let i = 0; i < Q.length - 1; i++) { const [ax, ay] = Q[i], [bx, by] = Q[i + 1]; if ((ay <= y) !== (by <= y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax)); } xs.sort((a, b) => a - b); if (xs.length < 2) continue; for (let i = 0; i + 1 < xs.length; i += 2) { let a = xs[i] - 2, b = xs[i + 1] + 2; if (dir < 0) [a, b] = [b, a]; z.push([a, y + r() * 2 - 1, i > 0], [b, y + g * .4 + r() * 2 - 1]); } dir = -dir; }
    if (z.length < 2) return this; const back = z.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]); const path = new Path2D(); p.forEach((q, i) => i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])); path.closePath();
    const e = hand(even(back, STEP * 1.6), .8, r), q = r() * 9; return this.add({ p: e, c, under: o.under === null ? null : o.under || pale(c, o.pale == null ? .22 : o.pale), W: i => w * (.95 + .14 * sin(i * .07 + q)), clip: path, fast: o.fast || .26, k: 'f', light: o.light, uw: max(w * 1.5, g * 3.4) }); }
  /* a coloured shape with its darker edge */
  shape(p, c, o = {}) { this.fill(p, c, o); return o.line === null ? this : this.line(p, o.line || dark(c), o.lw || 6, { taper: .2, amp: o.amp }); }
  /* letters: the crayon runs along the word and leaves it behind */
  text(t, x, y, size, c, o = {}) { const q = document.createElement('canvas').getContext('2d'), font = `${o.weight || 800} ${size}px "Playpen Sans", sans-serif`; q.font = font; const w = q.measureText(t).width, x0 = o.align === 'left' ? x : x - w / 2, p = [], n = max(4, Math.round(w / (size * .11))); for (let i = 0; i <= n; i++) p.push([x0 - 6 + (w + 12) * i / n, y - size * (i % 2 ? .05 : .66)]); return this.add({ p, c, text: t, font, x: x0, y, size, dk: o.line || dark(c, .3), fast: o.fast || size * .11, k: 't' }); }
  /* draws from a to b (in lengths); z = canvas pixels in one unit */
  run(ctx, a, b, z) { let tip = null; for (const o of this.ops) { if (o.b <= a || o.a >= b) continue; const f = o.fast, i0 = clamp(floor((a - o.a) / f), 0, o.n), i1 = clamp(b >= o.b ? o.n : floor((b - o.a) / f), 0, o.n); if (i1 <= i0) continue; if (o.text) { ctx.save(); ctx.beginPath(); ctx.rect(i0 ? o.p[i0][0] : -1e4, -1e4, (i1 >= o.n ? 1e4 : o.p[i1][0]) - (i0 ? o.p[i0][0] : -1e4), 2e4); ctx.clip(); ctx.font = o.font; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.strokeStyle = wax(ctx, o.dk, 1, z); ctx.lineWidth = o.size * .075; ctx.strokeText(o.text, o.x, o.y); ctx.fillStyle = pale(o.c, .22); ctx.fillText(o.text, o.x, o.y); ctx.fillStyle = wax(ctx, o.c, 2, z); ctx.fillText(o.text, o.x, o.y); ctx.restore(); } else if (o.clip) { ctx.save(); ctx.clip(o.clip); if (o.under) { ctx.strokeStyle = o.under; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = o.uw; ctx.beginPath(); ctx.moveTo(o.p[max(0, i0 - 1)][0], o.p[max(0, i0 - 1)][1]); for (let i = i0; i <= i1; i++) ctx.lineTo(o.p[i][0], o.p[i][1]); ctx.stroke(); /* the underpaint must not hide the wax just laid */ rub(ctx, o.p, max(0, i0 - (o.back || (o.back = this.reach(o)))), i1, o.W, o.c, z, o.light); } else rub(ctx, o.p, i0, i1, o.W, o.c, z, o.light); ctx.restore(); } else rub(ctx, o.p, i0, i1, o.W, o.c, z, o.light); tip = o; tip.at = o.p[i1]; } return tip && { x: tip.at[0], y: tip.at[1], c: tip.c, k: tip.k }; }
  /* how many points back the wide underpaint may have covered the wax */
  reach(o) { let m = 0; const p = o.p, R = o.uw / 2 + 6, k = p.length >> 1; for (let i = k; i >= 0 && k - i < 400; i--) if (hypot(p[i][0] - p[k][0], p[i][1] - p[k][1]) < R) m = k - i; return min(260, m + 10); }
}
