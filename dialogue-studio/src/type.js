/* ============ type: letters as living outlines ============
   GLYPHS[ch] = [ops, base, wide, narrow, black, thin, advances]; wide..thin are deltas from the base.
   ax.w: -1 narrow .. 1 wide, ax.k: -1 thin .. 1 black. A deform function may move every outline point. */
const AX0 = { w: 0, k: 0 };
function advance(ch, w, k) {
  const a = (GLYPHS[ch] || GLYPHS['n'])[6];
  return a[0] + (w > 0 ? a[1] * w : a[2] * -w) + (k > 0 ? a[3] * k : a[4] * -k);
}
let dX = 0, dY = 0;                  // a deform function writes its result here
function glyph(ch, w, k, def) {      // adds the outline of one letter to the current path, 1000 units per em
  const g = GLYPHS[ch]; if (!g || !g[0]) return;
  const ops = g[0], b = g[1], D1 = w > 0 ? g[2] : g[3], u = abs(w), D2 = k > 0 ? g[4] : g[5], v = abs(k);
  let i = 0;
  const X = () => { const j = i; i += 2; dX = b[j] + D1[j] * u + D2[j] * v; dY = b[j + 1] + D1[j + 1] * u + D2[j + 1] * v; };
  if (def) {                         // bend the outline smoothly: cut every segment into small steps
    let px = 0, py = 0, mx = 0, my = 0; const P = () => { const j = i; i += 2; return [b[j] + D1[j] * u + D2[j] * v, b[j + 1] + D1[j + 1] * u + D2[j + 1] * v]; }, to = (x, y) => { def(x, y); c.lineTo(dX, dY); };
    const seg = (x, y) => { const m = Math.min(12, Math.ceil(hyp(x - px, y - py) / 50)); for (let q = 1; q <= m; q++) to(lerp(px, x, q / m), lerp(py, y, q / m)); px = x; py = y; };
    for (const o of ops) {
      if (o === 'Z') { seg(mx, my); c.closePath(); continue; }
      const [x1, y1] = P();
      if (o === 'M') { def(x1, y1); c.moveTo(dX, dY); px = mx = x1; py = my = y1; } else if (o === 'L') seg(x1, y1);
      else if (o === 'Q') { const [x2, y2] = P(); for (let q = 1; q <= 5; q++) { const e = q / 5, r = 1 - e; to(r * r * px + 2 * r * e * x1 + e * e * x2, r * r * py + 2 * r * e * y1 + e * e * y2); } px = x2; py = y2; }
      else { const [x2, y2] = P(), [x3, y3] = P(); for (let q = 1; q <= 6; q++) { const e = q / 6, r = 1 - e; to(r * r * r * px + 3 * r * r * e * x1 + 3 * r * e * e * x2 + e * e * e * x3, r * r * r * py + 3 * r * r * e * y1 + 3 * r * e * e * y2 + e * e * e * y3); } px = x3; py = y3; }
    }
    return;
  }
  for (let n = 0; n < ops.length; n++) {
    const o = ops[n];
    if (o === 'Z') { c.closePath(); continue; }
    X(); const x1 = dX, y1 = dY;
    if (o === 'M') c.moveTo(x1, y1);
    else if (o === 'L') c.lineTo(x1, y1);
    else { X(); const x2 = dX, y2 = dY; if (o === 'Q') c.quadraticCurveTo(x1, y1, x2, y2); else { X(); c.bezierCurveTo(x1, y1, x2, y2, dX, dY); } }
  }
}
/* positions of the letters of a string, in stage units */
function layout(str, size, ax) {
  const out = []; let x = 0; const s = size / 1000;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], a = typeof ax === 'function' ? ax(i, ch) : ax || AX0, adv = advance(ch, a.w, a.k) * s;
    if (i) x += (KERN[str[i - 1] + ch] || 0) * s; if (a.pad) x += a.pad * size;
    out.push({ ch, x, adv, w: a.w, k: a.k, i }); x += adv;
  }
  out.width = x;
  return out;
}
/* kinetic text. o: {size, align, col, ax(i), tf(i,l) -> {x,y,r,sx,sy,a}, def(i,l) -> deform, only(i)} */
function ktext(str, x, y, o) {
  const L = layout(str, o.size, o.ax), s = o.size / 1000, x0 = x - (o.align === 'left' ? 0 : o.align === 'right' ? L.width : L.width / 2);
  for (const l of L) {
    if (l.ch === ' ' || (o.only && !o.only(l.i))) continue;
    const f = o.tf ? o.tf(l.i, l, L) : null;
    if (f && (f.a !== undefined && f.a <= .01)) continue;
    c.save();
    c.translate(x0 + l.x + l.adv / 2 + (f && f.x || 0), y + (f && f.y || 0));
    if (f) { c.translate(0, -o.size * .26); if (f.r) c.rotate(f.r); if (f.sk) c.transform(1, 0, f.sk, 1, 0, 0); if (f.sx !== undefined) c.scale(f.sx, f.sy === undefined ? f.sx : f.sy); c.translate(0, o.size * .26); if (f.a !== undefined) c.globalAlpha *= f.a; }
    c.translate(-l.adv / 2, 0); c.scale(s, s);
    c.beginPath(); glyph(l.ch, l.w, l.k, o.def ? o.def(l.i, l, L) : null);
    c.fillStyle = typeof o.col === 'function' ? o.col(l.i, l, L) : o.col || C.ink;
    c.fill(); c.restore();
  }
  return L.width;
}
const kwidth = (str, size, ax) => layout(str, size, ax).width;
