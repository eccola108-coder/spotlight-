/* The two cards of the exercise: Lulu's one and the one the child completes and draws on.
   Everything is measured in units of a 900 × 600 card; z = how many pixels of the canvas are in one unit. */
import { Pic, star, heart, rub, dot } from './crayon.js';
import { tool } from './input.js';
const { sin, cos, PI, min, max, hypot } = Math;
export const CW = 900, CH = 600, PAD = 36;
const HAND = "'Playpen Sans','Shantell Sans',sans-serif", PRINT = "'Nunito',sans-serif", INK = '#2b2738', BLUE = '#2f4f8c';
const C = { orange: '#e59a55', yellow: '#edc561', navy: '#3a62a4', deep: '#2f4f8c', teal: '#87c9d1', mint: '#8fcfbd', plum: '#a95a9f', gold: '#efd584', green: '#69a452' };

/* a card like in the book: its sides bend in a little */
const edge = (w, h, b = 17) => { const o = [], side = (x0, y0, x1, y1, nx, ny) => { for (let i = 0; i < 30; i++) { const t = i / 30, k = 4 * t * (1 - t) * b; o.push([x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k]); } }; side(0, 0, w, 0, 0, 1); side(w, 0, w, h, -1, 0); side(w, h, 0, h, 0, -1); side(0, h, 0, 0, 1, 0); o.push([0, 0]); return o; };
const E = edge(CW, CH), path = P => { const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
/* the frame is rubbed with a crayon; stars for Lulu, hearts for the child – colours and places as in the book */
function frame(kind) {
  const w = CW, h = CH, L = kind === 'lulu', D = new Pic(w, h, L ? 5 : 8), c = L ? '#8ecbd6' : '#ecc35c', r = D.r, z = []; let n = 0;
  for (let i = 0; i < E.length - 1; i++) for (let k = 0; k < 7; k++) { const t = k / 7, x = E[i][0] + (E[i + 1][0] - E[i][0]) * t, y = E[i][1] + (E[i + 1][1] - E[i][1]) * t, s = i / 30 | 0, nx = [0, -1, 0, 1][s], ny = [1, 0, -1, 0][s], d = n++ % 2 ? 28 + 11 * sin(n * .11) + r() * 12 : -6; z.push([x + nx * d + ny * 5, y + ny * d + nx * 5]); }
  D.line(z, c, 13, { taper: 0, amp: .8 }); D.ops[0].clip = path(E); D.line(E, L ? '#3f659c' : '#6d6fa0', 3, { taper: 0, amp: .3 });
  const st = (x, y, R, q, a) => D.shape(star(x, y, R, a), q, { lw: 3, w: 10, gap: 6 }), ht = (x, y, s, q, a) => D.shape(heart(x, y, s, a), q, { lw: 3, w: 10, gap: 6 });
  if (L) [[92, 96, 46, C.orange, -1.7], [146, 64, 27, C.navy, -1.2], [112, 168, 34, C.mint, -1.45], [w - 122, 84, 44, C.yellow, -1.4], [w - 68, 58, 27, C.deep, -1.9], [w - 96, 146, 34, C.teal, -1.7], [96, h - 104, 44, C.yellow, -1.4], [112, h - 168, 26, C.deep, -1.8], [160, h - 66, 34, C.teal, -1.55], [w - 92, h - 104, 46, C.orange, -1.3], [w - 116, h - 170, 26, C.navy, -1.7], [w - 160, h - 66, 35, C.mint, -1.6]].forEach(q => st(...q));
  else { const tri = (x, y, m) => { ht(x, y + 14, 50, C.gold, .06 * m); ht(x - 60 * m, y - 6, 39, C.plum, -.12 * m); ht(x + 54 * m, y + 40, 30, C.green, .14 * m); }; tri(w - 122, 78, 1); tri(132, h - 122, -1); tri(w - 126, h - 116, 1); }
  return D;
}
const cache = {}, pics = {}, KEEP = 7;
/* one card of a given size with its shadow, frame and white paper – drawn once, then only copied. It is drawn in small steps, so that it can be prepared unnoticed */
function* paintBlank(kind, z, k) {
  const c = document.createElement('canvas'); c.width = Math.round((CW + PAD * 2) * z); c.height = Math.round((CH + PAD * 2) * z); const x = c.getContext('2d'); x.setTransform(z, 0, 0, z, PAD * z, PAD * z);
  x.save(); x.shadowColor = 'rgba(70,58,74,.34)'; x.shadowBlur = 20 * z; x.shadowOffsetX = 5 * z; x.shadowOffsetY = 9 * z; x.fillStyle = '#fffefb'; x.fill(path(E)); x.restore(); yield; const D = pics[kind] || (pics[kind] = frame(kind)); yield;
  const n = 60, l = D.len + 1; for (let i = 0; i < n; i++) { D.run(x, l * i / n, l * (i + 1) / n, z); yield; } const old = Object.keys(cache); if (old.length >= KEEP) delete cache[old[0]]; cache[k] = c;
}
const jobs = new Map(), key = (kind, z) => kind + z.toFixed(3); let busy = 0;
function blank(kind, z) { const k = key(kind, z); if (!cache[k]) { const j = jobs.get(k) || paintBlank(kind, z, k); jobs.delete(k); while (!j.next().done); } return cache[k]; }
/* cards for the next slides are made little by little, a few milliseconds at a time */
export function ahead(list) { list.forEach(([kind, z]) => { const k = key(kind, z); if (!cache[k] && !jobs.has(k)) jobs.set(k, paintBlank(kind, z, k)); }); if (!busy) busy = setTimeout(step, 60); }
function step() { busy = 0; const q = jobs.entries().next(); if (q.done) return; const [k, j] = q.value, t = performance.now(); if (!tool.ink) while (performance.now() - t < 4) if (j.next().done) { jobs.delete(k); break; } busy = setTimeout(step, 34); }
const fitFont = (x, t, w, s, f) => { do x.font = f(s--); while (x.measureText(t).width > w && s > 20); };
/* what the child has chosen: lines of the sentence after “My New Year’s resolution is” */
export function drawCard(cv, z, o) {
  cv.width = Math.round((CW + PAD * 2) * z); cv.height = Math.round((CH + PAD * 2) * z); const x = cv.getContext('2d'); x.drawImage(blank(o.kind, z), 0, 0); x.setTransform(z, 0, 0, z, PAD * z, PAD * z); x.textBaseline = 'alphabetic';
  if (o.kind === 'lulu') { const p = o.photo; if (p && p.complete && p.naturalWidth) { const H = 418, W = H * p.naturalWidth / p.naturalHeight; x.globalCompositeOperation = 'multiply'; x.drawImage(p, 152, 96, W, H); x.globalCompositeOperation = 'source-over'; } x.fillStyle = INK; x.textAlign = 'center'; x.font = `500 47px ${HAND}`; ['My New Year’s', 'resolution is to', 'help my mummy', 'with Betsy.'].forEach((t, i) => x.fillText(t, 590, 178 + i * 66)); x.font = `500 46px ${HAND}`; x.fillText('By Lulu', 654, 492); return; }
  x.textAlign = 'left'; x.fillStyle = INK; const own = o.write || o.own; x.font = `700 ${own ? 44 : 42}px ${PRINT}`; const [X0, Y0, Y1] = own ? [150, 292, 386] : [244, 392, 452]; x.fillText('My New Year’s resolution is', X0, Y0); x.fillText('to', X0, Y1); const X = X0 + x.measureText('to ').width + 4;
  /* its own idea is written by hand: two long lines to write on */
  if (own) { x.strokeStyle = 'rgba(61,79,130,.5)'; x.lineWidth = 2.6; x.setLineDash([2, 9]); x.lineCap = 'round'; [[X, Y1 + 10, 752], [232, Y1 + 104, 668]].forEach(([a, y, b]) => { x.beginPath(); x.moveTo(a, y); x.lineTo(b, y); x.stroke(); }); x.setLineDash([]); if (o.own) o.own.forEach(s => paintStroke(x, s, 0, z)); }
  else if (o.lines) { x.fillStyle = BLUE; o.lines.forEach((t, i) => { fitFont(x, t, i ? 430 : 400, 46, s => `600 ${s}px ${HAND}`); x.fillText(t, i ? 244 : X, 453 + i * 60); }); } else x.fillText('…', X, Y1);
}

/* ---------- a sheet the child writes or draws on ---------- */
const W0 = q => q.pen ? .42 + 1.05 * q.pr : 1;
export class Paper {
  /* list = strokes to keep: {c colour, w width, e rubber, k 'pen' | 'wax', p: [[x, y, width], …]} */
  constructor(cv, list, change) { this.cv = cv; this.L = list; this.change = change; this.penT = -1e6; this.s = null; this.tool = { c: BLUE, w: 5, k: 'pen' }; }
  size(z) { this.z = z; this.cv.width = Math.round(CW * z); this.cv.height = Math.round(CH * z); this.g = this.cv.getContext('2d'); this.redraw(); }
  redraw() { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height); g.setTransform(this.z, 0, 0, this.z, 0, 0); g.save(); g.clip(path(E)); this.L.forEach(s => this.stroke(g, s, 0)); g.restore(); }
  stroke(g, s, a) { paintStroke(g, s, a, this.z); }
  /* screen → card */
  at(x, y) { const r = this.box || (this.box = this.cv.getBoundingClientRect()); return [(x - r.left) / r.width * CW, (y - r.top) / r.height * CH]; }
  /* fingers draw too, but not while the Pencil is in use: then the hand lies on the glass */
  hit(x, y, type) { this.box = null; const [a, b] = this.at(x, y); if (a < -4 || b < -4 || a > CW + 4 || b > CH + 4) return false; if (type === 'pen') { this.penT = performance.now(); return true; } return performance.now() - this.penT > 60000 ? true : 'palm'; }
  start(x, y, pr, type) { const [a, b] = this.at(x, y), t = this.tool; this.pen = type === 'pen'; this.lw = this.width(pr); this.s = { c: t.c, w: t.w, e: t.e ? 1 : 0, k: t.k, p: [[a, b, this.lw]] }; const g = this.g; g.save(); g.clip(path(E)); this.stroke(g, this.s, 0); g.restore(); }
  width(pr) { return W0({ pen: this.pen, pr: pr || .4 }); }
  move(x, y, pr) { const s = this.s; if (!s) return; if (this.pen) this.penT = performance.now(); const [a, b] = this.at(x, y), p = s.p, l = p[p.length - 1]; if (hypot(a - l[0], b - l[1]) < 1.6) return; this.lw += (this.width(pr) - this.lw) * .3; p.push([a, b, this.lw]); const g = this.g; g.save(); g.clip(path(E)); this.stroke(g, s, p.length - 2); g.restore(); }
  end() { if (!this.s) return; const s = this.s; this.s = null; s.p = s.p.map(q => q.map(v => Math.round(v * 100) / 100)); this.L.push(s); if (this.pen) this.penT = performance.now(); this.change && this.change(); }
  cancel() { if (!this.s) return; this.s = null; this.redraw(); }
  undo() { if (!this.L.length) return false; this.L.pop(); this.redraw(); this.change && this.change(); return true; }
  clear() { if (!this.L.length) return false; this.L.length = 0; this.redraw(); this.change && this.change(); return true; }
}
/* a = from which point on */
function paintStroke(g, s, a, z) {
  const p = s.p; if (s.e) g.globalCompositeOperation = 'destination-out';
  if (s.e || s.k === 'pen') { g.strokeStyle = g.fillStyle = s.e ? '#000' : s.c; g.lineCap = g.lineJoin = 'round'; if (p.length < 2) { g.beginPath(); g.arc(p[0][0], p[0][1], s.w * p[0][2] * (s.e ? .5 : .62), 0, 7); g.fill(); } else for (let i = max(1, a + 1); i < p.length; i++) { const A = p[i - 1], B = p[i], Z = p[i - 2], x0 = Z ? (Z[0] + A[0]) / 2 : A[0], y0 = Z ? (Z[1] + A[1]) / 2 : A[1]; g.lineWidth = s.w * (s.e ? 1 : B[2]); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2); if (i === p.length - 1) g.lineTo(B[0], B[1]); g.stroke(); } }
  else if (p.length < 2) dot(g, p[0][0], p[0][1], s.w * p[0][2], s.c, z); else { const q = []; for (let i = max(0, a); i < p.length; i++) q.push(p[i]); rub(g, q, 0, q.length - 1, i => s.w * q[min(i + 1, q.length - 1)][2], s.c, z); }
  g.globalCompositeOperation = 'source-over';
}
/* card + drawing in one picture (without the shadow) – for the easel in the globe */
export function together(out, o) {
  const z = out.width / CW, a = document.createElement('canvas'), b = document.createElement('canvas'); drawCard(a, z, o); b.width = out.width; b.height = out.height; const g = b.getContext('2d'); g.setTransform(z, 0, 0, z, 0, 0); g.save(); g.clip(path(E)); o.draw.forEach(s => paintStroke(g, s, 0, z)); g.restore();
  const x = out.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fffefb'; x.fillRect(0, 0, out.width, out.height); x.drawImage(a, -PAD * z, -PAD * z); x.drawImage(b, 0, 0); return out;
}
