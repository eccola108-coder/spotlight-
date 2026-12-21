/* ============ draw: small helpers over Canvas 2D ============ */
let c = null;                       // the context everything draws into
const setCtx = x => { const o = c; c = x; return o; };
const PATHS = new Map();
const p2 = d => { let p = PATHS.get(d); if (!p) { p = new Path2D(d); PATHS.set(d, p); } return p; };

const fillP = (d, col) => { c.fillStyle = col; c.fill(typeof d === 'string' ? p2(d) : d); };
const strokeP = (d, col, w, cap = 'round') => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? p2(d) : d); };
function at(x, y, fn, rot = 0, sx = 1, sy = sx) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy); fn(); c.restore();
}
const fade = (a, fn) => { if (a <= 0) return; const o = c.globalAlpha; c.globalAlpha = o * clamp(a); fn(); c.globalAlpha = o; };
const circ = (x, y, r, col) => { if (r <= 0) return; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); };
const ringS = (x, y, r, w, col) => { if (r <= 0) return; c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const ell = (x, y, a, b, col, rot = 0) => { if (a <= 0 || b <= 0) return; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fillStyle = col; c.fill(); };
const line = (x1, y1, x2, y2, col, w, cap = 'round') => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.stroke(); };
const curve = (pts, col, w, cap = 'round') => { // M then quadratic pairs
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke();
};
const poly = (pts, col) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = col; c.fill(); };
function rrPath(x, y, w, h, r) {
  const q = Math.min(typeof r === 'number' ? r : 1e9, abs(w) / 2, abs(h) / 2);
  c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath();
}
const rr = (x, y, w, h, r, col) => { if (w <= 0 || h <= 0) return; rrPath(x, y, w, h, r); c.fillStyle = col; c.fill(); };
const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
/* draw inside a path */
function clipTo(d, fn) { c.save(); if (typeof d === 'function') { d(); c.clip(); } else c.clip(typeof d === 'string' ? p2(d) : d); fn(); c.restore(); }
/* four-point star, the sparkle of this deck */
const spark = (x, y, r, col, rot = 0, thin = .22) => {
  if (r <= 0) return;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = rot + i * PI / 2, b = a + PI / 4;
    i ? c.lineTo(x + cos(a) * r, y + sin(a) * r) : c.moveTo(x + cos(a) * r, y + sin(a) * r);
    c.quadraticCurveTo(x + cos(b) * r * thin * .55, y + sin(b) * r * thin * .55, x + cos(a + PI / 2) * r, y + sin(a + PI / 2) * r);
  }
  c.closePath(); c.fillStyle = col; c.fill();
};
const star5 = (x, y, r, col, rot = 0, q = .5) => {
  if (r <= 0) return; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - PI / 2 + i * PI / 5, d = i % 2 ? r * q : r; i ? c.lineTo(x + cos(a) * d, y + sin(a) * d) : c.moveTo(x + cos(a) * d, y + sin(a) * d); }
  c.closePath(); c.fillStyle = col; c.strokeStyle = col; c.lineJoin = 'round'; c.lineWidth = r * .16; c.fill(); c.stroke();
};
/* staggered entrance: item i of n, k = progress of the whole group */
const stag = (k, i, n, len = .5, ease = E.back) => { const s = n > 1 ? i / (n - 1) * (1 - len) : 0; return ease(clamp((k - s) / len)); };

/* 2-bone IK; bend is signed and continuous, so an elbow can swing through straight */
function ik(sx, sy, hx, hy, a, b, bend) {
  let dx = hx - sx, dy = hy - sy, d = hyp(dx, dy) || .001; const max = a + b - 2;
  if (d > max) { hx = sx + dx / d * max; hy = sy + dy / d * max; dx = hx - sx; dy = hy - sy; d = max; }
  const q = clamp((d * d + a * a - b * b) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - q * q)) * bend;
  return [sx + dx / d * q - dy / d * h, sy + dy / d * q + dx / d * h, hx, hy];
}
function limb(sx, sy, ex, ey, hx, hy, col, w, soft = .5) {
  c.beginPath(); c.moveTo(sx, sy);
  c.lineTo(lerp(ex, sx, soft), lerp(ey, sy, soft)); c.quadraticCurveTo(ex, ey, lerp(ex, hx, soft), lerp(ey, hy, soft)); c.lineTo(hx, hy);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
