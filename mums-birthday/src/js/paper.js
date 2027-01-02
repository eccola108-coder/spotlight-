// Things painted once on small canvases: paper flags, twine, pins, pegs, wood, the birthday pie.
import { stage } from './stage.js';
import { rng, lerp } from './util.js';

export function sheet(w, h, paint, cls, pad = 0) {
  const q = stage.q, c = document.createElement('canvas');
  c.width = Math.ceil((w + pad * 2) * q); c.height = Math.ceil((h + pad * 2) * q);
  c.style.width = w + pad * 2 + 'px'; c.style.height = h + pad * 2 + 'px';
  if (pad) { c.style.left = c.style.top = -pad + 'px'; }
  if (cls) c.className = cls;
  const x = c.getContext('2d'); x.scale(q, q); x.translate(pad, pad); paint(x, w, h, q);
  return c;
}
const buf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

let grainTile = null;
function grain() { // paper: fine specks and short fibres
  if (grainTile) return grainTile;
  const c = buf(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256), r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 128 ? 255 : 70; d.data[i + 3] = Math.abs(v - 128) * 0.13; }
  x.putImageData(d, 0, 0);
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.28, l = 5 + r() * 11, px = r() * 256, py = r() * 256;
    x.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,.28)' : 'rgba(110,80,70,.13)'; x.lineWidth = 0.8;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l, py + Math.sin(a) * l, px + Math.cos(a + 0.5) * l * 1.7, py + Math.sin(a + 0.5) * l * 1.7); x.stroke();
  }
  return (grainTile = c);
}
export const TINTS = [
  ['#f6dcd6', '#e9c3bd'], // rose
  ['#f8e6bf', '#ecd199'], // honey
  ['#d7e6df', '#b9d2c9'], // teal
  ['#e4dcec', '#cbbfdb'], // lilac
  ['#f9ddc6', '#edc3a2'], // peach
  ['#e3e8cf', '#c9d2aa'], // sage
];
const RED = ['#d4736d', '#bf5a56'];

function flagPath(x, w, h, inset) {
  const r = 7 - inset * 0.5, i = inset, n = Math.max(3, Math.round(w / 24)), d = 7;
  const b = h - d - i * 0.35, sw = (w - 2 * i) / n;
  x.beginPath();
  x.moveTo(i + r, i); x.lineTo(w - i - r, i); x.quadraticCurveTo(w - i, i, w - i, i + r); x.lineTo(w - i, b);
  for (let k = n - 1; k >= 0; k--) { const x1 = i + sw * k; x.quadraticCurveTo(x1 + sw / 2, b + d * 2 - i * 0.9, x1, b); }
  x.lineTo(i, i + r); x.quadraticCurveTo(i, i, i + r, i); x.closePath();
}
// a flag of thick paper with a scalloped lower edge
export function flag(w, h, tint, seed = 1, red = false) {
  const [c0, c1] = red ? RED : TINTS[tint % TINTS.length];
  return sheet(w, h, (x, W, H, q) => {
    const b = buf((W + 4) * q, (H + 6) * q), y = b.getContext('2d'); y.scale(q, q);
    y.save(); y.translate(0, 2.4); flagPath(y, W, H, 0); y.fillStyle = mix(c1, '#7a4a44', 0.3); y.fill(); y.restore(); // thickness
    flagPath(y, W, H, 0);
    const g = y.createLinearGradient(0, 0, W * 0.25, H); g.addColorStop(0, mix(c0, '#ffffff', 0.4)); g.addColorStop(0.55, c0); g.addColorStop(1, mix(c0, c1, 0.62));
    y.fillStyle = g; y.fill();
    y.save(); y.clip(); const r = rng(seed); y.globalAlpha = 0.75; y.translate(-r() * 200, -r() * 180);
    const p = y.createPattern(grain(), 'repeat'); y.fillStyle = p; y.fillRect(0, 0, W + 260, H + 240); y.restore();
    flagPath(y, W, H, 4.5); y.strokeStyle = red ? 'rgba(255,240,232,.5)' : 'rgba(255,253,246,.85)'; y.lineWidth = 1.5; y.stroke();
    y.save(); flagPath(y, W, H, 0); y.clip(); y.beginPath(); y.moveTo(0, 0.6); y.lineTo(W, 0.6); y.strokeStyle = 'rgba(255,255,255,.95)'; y.lineWidth = 1.6; y.stroke(); y.restore();
    x.save(); x.shadowColor = 'rgba(74,44,56,.26)'; x.shadowBlur = 9 * q; x.shadowOffsetY = 4.5 * q; x.drawImage(b, 0, 0, b.width / q, b.height / q); x.restore();
    x.save(); x.shadowColor = 'rgba(74,44,56,.20)'; x.shadowBlur = 2 * q; x.shadowOffsetY = 1 * q; x.drawImage(b, 0, 0, b.width / q, b.height / q); x.restore();
  }, 'bg', 16);
}
// a pennant of the title garland, with a pointed lower edge
export function pennant(w, h, c0, c1, seed) {
  const path = (x, i) => { const r = 6; x.beginPath(); x.moveTo(i + r, i); x.lineTo(w - i - r, i); x.quadraticCurveTo(w - i, i, w - i, i + r); x.lineTo(w - i, h * 0.76 - i * 0.3); x.quadraticCurveTo(w - i, h * 0.8 - i * 0.3, w - i - 4, h * 0.815 - i * 0.3); x.lineTo(w / 2 + 5, h - 2 - i * 1.25); x.quadraticCurveTo(w / 2, h - i * 1.25, w / 2 - 5, h - 2 - i * 1.25); x.lineTo(i + 4, h * 0.815 - i * 0.3); x.quadraticCurveTo(i, h * 0.8 - i * 0.3, i, h * 0.76 - i * 0.3); x.lineTo(i, i + r); x.quadraticCurveTo(i, i, i + r, i); x.closePath(); };
  return sheet(w, h, (x, W, H, q) => {
    const b = buf((W + 4) * q, (H + 8) * q), y = b.getContext('2d'); y.scale(q, q);
    y.save(); y.translate(0, 3); path(y, 0); y.fillStyle = mix(c1, '#3a1f2c', 0.35); y.fill(); y.restore();
    path(y, 0); const g = y.createLinearGradient(0, 0, W * 0.5, H); g.addColorStop(0, mix(c0, '#ffffff', 0.12)); g.addColorStop(0.5, c0); g.addColorStop(1, c1); y.fillStyle = g; y.fill();
    y.save(); y.clip(); const r = rng(seed); y.globalAlpha = 0.6; y.translate(-r() * 150, -r() * 150); y.fillStyle = y.createPattern(grain(), 'repeat'); y.fillRect(0, 0, W + 200, H + 200); y.restore();
    path(y, 6); y.strokeStyle = 'rgba(255,246,234,.62)'; y.lineWidth = 1.8; y.setLineDash([7, 5]); y.stroke(); y.setLineDash([]);
    const t = y.createLinearGradient(0, 0, 0, 20); t.addColorStop(0, 'rgba(50,20,35,.28)'); t.addColorStop(1, 'rgba(50,20,35,0)'); y.save(); path(y, 0); y.clip(); y.fillStyle = t; y.fillRect(0, 0, W, 20); y.fillStyle = 'rgba(255,255,255,.55)'; y.fillRect(0, 0, W, 1.4); y.restore();
    x.save(); x.shadowColor = 'rgba(30,14,32,.42)'; x.shadowBlur = 14 * q; x.shadowOffsetY = 8 * q; x.drawImage(b, 0, 0, b.width / q, b.height / q); x.restore();
  }, 'bg', 24);
}
export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}

// baker's twine along y(x)
export function twine(x, x0, x1, yOf, q, th = 6) {
  const step = 4, path = (dy) => { x.beginPath(); for (let t = x0; t <= x1; t += step) { const Y = yOf(t) + dy; t === x0 ? x.moveTo(t, Y) : x.lineTo(t, Y); } x.lineTo(x1, yOf(x1) + dy); };
  x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
  x.shadowColor = 'rgba(74,44,56,.30)'; x.shadowBlur = 5 * q; x.shadowOffsetY = 4 * q;
  path(0); x.lineWidth = th; x.strokeStyle = '#efe0cc'; x.stroke(); x.restore();
  x.save();
  for (let t = x0 + 2; t < x1 - 4; t += 10.5) {
    const y = yOf(t);
    x.beginPath(); x.moveTo(t, y + th * 0.5); x.bezierCurveTo(t + 2.4, y + th * 0.2, t + 3.2, y - th * 0.2, t + 5.8, y - th * 0.5);
    x.lineWidth = 3.3; x.strokeStyle = '#bb5f78'; x.stroke();
    x.beginPath(); x.moveTo(t + 5, y + th * 0.5); x.bezierCurveTo(t + 7.4, y + th * 0.2, t + 8.2, y - th * 0.2, t + 10.8, y - th * 0.5);
    x.lineWidth = 0.8; x.strokeStyle = 'rgba(120,80,70,.28)'; x.stroke();
  }
  path(-th * 0.28); x.lineWidth = 1.1; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke();
  path(th * 0.42); x.lineWidth = 1.1; x.strokeStyle = 'rgba(90,45,60,.28)'; x.stroke();
  x.restore();
}
export function pin(x, px, py, q, r = 13, c = ['#f7d58e', '#d99a3d', '#9a6420']) {
  x.save(); x.shadowColor = 'rgba(74,44,56,.42)'; x.shadowBlur = 7 * q; x.shadowOffsetY = 5 * q; x.shadowOffsetX = 2 * q;
  const g = x.createRadialGradient(px - r * 0.35, py - r * 0.42, r * 0.1, px, py, r); g.addColorStop(0, c[0]); g.addColorStop(0.55, c[1]); g.addColorStop(1, c[2]);
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.restore();
  x.fillStyle = 'rgba(255,255,255,.78)'; x.beginPath(); x.ellipse(px - r * 0.34, py - r * 0.44, r * 0.26, r * 0.17, -0.6, 0, 7); x.fill();
}
// a tiny clothes peg, 14 x 44
export function peg() {
  return sheet(14, 44, (x, W, H, q) => {
    x.save(); x.shadowColor = 'rgba(74,44,56,.38)'; x.shadowBlur = 4 * q; x.shadowOffsetY = 2.5 * q; x.shadowOffsetX = 1 * q;
    const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#f0cf9b'); g.addColorStop(0.45, '#dcae70'); g.addColorStop(0.5, '#a87640'); g.addColorStop(0.56, '#e6be86'); g.addColorStop(1, '#b98449');
    x.fillStyle = g; x.beginPath(); x.moveTo(2.4, 1.5); x.quadraticCurveTo(W / 2, -0.8, W - 2.4, 1.5); x.lineTo(W - 0.6, H * 0.42); x.lineTo(W - 2, H - 1.6); x.quadraticCurveTo(W / 2, H + 0.8, 2, H - 1.6); x.lineTo(0.6, H * 0.42); x.closePath(); x.fill(); x.restore();
    x.strokeStyle = 'rgba(110,68,30,.25)'; x.lineWidth = 0.7;
    for (const a of [3.4, 5, 9.4, 11]) { x.beginPath(); x.moveTo(a, 3); x.lineTo(a + 0.3, H - 3); x.stroke(); }
    const y = H * 0.44; const m = x.createLinearGradient(0, y - 3, 0, y + 4); m.addColorStop(0, '#f4f1ee'); m.addColorStop(0.5, '#a9a3a8'); m.addColorStop(1, '#6d6570');
    x.fillStyle = m; x.beginPath(); x.roundRect ? x.roundRect(-0.6, y - 3, W + 1.2, 6.6, 2.6) : x.rect(-0.6, y - 3, W + 1.2, 6.6); x.fill();
    x.strokeStyle = 'rgba(60,50,64,.45)'; x.lineWidth = 0.7; for (let i = 1.4; i < W; i += 2.5) { x.beginPath(); x.moveTo(i, y - 2.6); x.lineTo(i + 0.9, y + 3.2); x.stroke(); }
  }, 'pegc', 8);
}
// a polished board of light wood, grain running along x
export function plank(w, h, seed, tones = ['#e9bd84', '#d9a264', '#bd8044'], round = true) {
  return sheet(w, h, (x, W, H) => {
    const r = rng(seed), g = x.createLinearGradient(0, 0, W, 0); // no knots: near a word they look like punctuation
    g.addColorStop(0, tones[1]); g.addColorStop(0.3, tones[0]); g.addColorStop(0.62, mix(tones[0], tones[1], 0.5)); g.addColorStop(1, tones[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const ph = r() * 9, f = 0.006 + r() * 0.004, f2 = 0.017 + r() * 0.01;
    const bend = (px, y) => Math.sin(px * f + ph + y * 0.03) * 3.4 + Math.sin(px * f2 + ph * 2 - y * 0.05) * 1.1;
    for (let y = -6; y < H + 6; y += 1.5 + r() * 2.7) {
      const dark = r(); x.strokeStyle = dark > 0.42 ? `rgba(126,72,28,${0.07 + r() * 0.19})` : `rgba(255,236,200,${0.12 + r() * 0.22})`; x.lineWidth = 0.5 + r() * 1.5;
      x.beginPath(); for (let px = -4; px <= W + 8; px += 9) { const Y = y + bend(px, y); px < 0 ? x.moveTo(px, Y) : x.lineTo(px, Y); } x.stroke();
    }
    for (let i = 0; i < W * 0.5; i++) { x.fillStyle = `rgba(112,62,26,${r() * 0.18})`; x.fillRect(r() * W, r() * H, 2 + r() * 7, 0.6); }
    if (round) {
      const e = x.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(255,246,222,.85)'); e.addColorStop(0.03, 'rgba(255,244,214,.5)'); e.addColorStop(0.13, 'rgba(255,240,205,.08)'); e.addColorStop(0.85, 'rgba(110,60,24,.03)'); e.addColorStop(0.96, 'rgba(96,50,20,.34)'); e.addColorStop(1, 'rgba(70,34,14,.75)');
      x.fillStyle = e; x.fillRect(0, 0, W, H);
    }
  }, 'wood');
}
export function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export { buf };
