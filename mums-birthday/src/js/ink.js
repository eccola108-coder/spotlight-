// Red ink on a canvas over the whole window. Every page keeps its own lines.
import { stage, onFit } from './stage.js';
let cv, cx, dpr = 1, key = '', cur = null, pend = 0, changed = () => {};
const pages = new Map();
const list = () => { if (!pages.has(key)) pages.set(key, []); return pages.get(key); };
const COLOR = '#c9303c', SIZE = 6;
let anchorY = () => 0; // lines that begin below this height hang on the lower edge of the window

export function initInk(canvas, onChange, sheetTop) { cv = canvas; cx = cv.getContext('2d'); changed = onChange; anchorY = sheetTop; size(); onFit(() => { size(); redraw(); }); }
function size() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(stage.W * stage.k * dpr); cv.height = Math.round(stage.H * stage.k * dpr);
  const s = stage.k * dpr; cx.setTransform(s, 0, 0, s, 0, 0); cx.lineCap = cx.lineJoin = 'round';
}
// points are kept from the middle (x) and from the top or the bottom edge (y)
const X = (p) => p[0] + stage.W / 2, Y = (s, p) => (s.low ? stage.H + p[1] : p[1]);
function seg(s, i) {
  const a = s.pts[i - 1], b = s.pts[i], z = s.pts[i - 2] || a;
  cx.strokeStyle = COLOR; cx.lineWidth = SIZE * (0.72 + 0.56 * b[2]);
  cx.beginPath();
  cx.moveTo((X(z) + X(a)) / 2, (Y(s, z) + Y(s, a)) / 2);
  cx.quadraticCurveTo(X(a), Y(s, a), (X(a) + X(b)) / 2, (Y(s, a) + Y(s, b)) / 2);
  cx.stroke();
}
function whole(s) {
  if (s.pts.length === 1) { cx.fillStyle = COLOR; cx.beginPath(); cx.arc(X(s.pts[0]), Y(s, s.pts[0]), SIZE * 0.62, 0, 7); cx.fill(); return; }
  for (let i = 1; i < s.pts.length; i++) seg(s, i);
}
export function redraw() { cx.clearRect(0, 0, stage.W, stage.H); list().forEach(whole); }
export function setPage(k) { if (cur) end(); key = k; redraw(); changed(list().length > 0); }
export function begin(p, pr) {
  const low = p.y > anchorY();
  cur = { low, pts: [] }; pend = 0; add(p, pr);
}
function add(p, pr) { cur.pts.push([p.x - stage.W / 2, cur.low ? p.y - stage.H : p.y, pr > 0 && pr < 1 ? pr : 0.5]); }
export function move(p, pr) {
  if (!cur) return;
  const l = cur.pts[cur.pts.length - 1];
  if (Math.hypot(l[0] + stage.W / 2 - p.x, Y(cur, l) - p.y) < 2) return;
  add(p, pr);
  const f = cur.pts[0];
  if (!pend && Math.hypot(X(f) - p.x, Y(cur, f) - p.y) > 7) { pend = 1; for (let i = 1; i < cur.pts.length; i++) seg(cur, i); } else if (pend) seg(cur, cur.pts.length - 1);
}
export function end() {
  if (!cur) return;
  list().push(cur); if (!pend) whole(cur);
  cur = null; changed(true);
}
export function cancel() { if (!cur) return; cur = null; if (pend) redraw(); }
export function clear(k = key) { pages.delete(k); if (k === key) { redraw(); changed(false); } }
export const count = () => list().length;
