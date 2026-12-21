/* ============ fx: transitions, clapper, paper confetti, letterbox ============ */
const wipeR = (x, y) => Math.max(hyp(x - VIS.x0, y - VIS.y0), hyp(x - VIS.x1, y - VIS.y0), hyp(x - VIS.x0, y - VIS.y1), hyp(x - VIS.x1, y - VIS.y1)) + 40;
/* each wipe adds its shape to the current path; q runs 0..1; o = {x, y} the place it starts from */
const WIPE = {
  iris(q, o) { c.arc(o.x, o.y, Math.max(0, E.ioq(q) * wipeR(o.x, o.y)), 0, TAU); },
  burst(q, o) { const R = E.ioq(q) * wipeR(o.x, o.y) * 1.32, n = 22; for (let i = 0; i < n * 2; i++) { const b = i * PI / n + q * .7, r = i % 2 ? R * .76 : R; i ? c.lineTo(o.x + cos(b) * r, o.y + sin(b) * r) : c.moveTo(o.x + cos(b) * r, o.y + sin(b) * r); } c.closePath(); },
  bars(q) { const n = 10, w = (VIS.x1 - VIS.x0) / n, H = VIS.y1 - VIS.y0; for (let i = 0; i < n; i++) { const h = H * E.io(clamp((q - i / n * .45) / .55)); if (h <= 0) continue; i % 2 ? c.rect(VIS.x0 + i * w - 1, VIS.y0, w + 2, h) : c.rect(VIS.x0 + i * w - 1, VIS.y1 - h, w + 2, h); } },
  diag(q) { const W = VIS.x1 - VIS.x0, H = VIS.y1 - VIS.y0, n = 9, w = (W + H) / n; for (let i = 0; i < n; i++) { const u = E.io(clamp((q - i / n * .4) / .6)) * w + (q > 0 ? 1 : 0), x = VIS.x0 - H + i * w; if (u <= 1) continue; c.moveTo(x, VIS.y1); c.lineTo(x + u, VIS.y1); c.lineTo(x + u + H, VIS.y0); c.lineTo(x + H, VIS.y0); c.closePath(); } },
  wave(q) { const H = VIS.y1 - VIS.y0, A = 74 * sin(clamp(q) * PI), y = VIS.y1 + 80 - (H + 170) * E.ioq(q); c.moveTo(VIS.x0 - 5, VIS.y1 + 5); for (let x = VIS.x0 - 5; x <= VIS.x1 + 30; x += 26) c.lineTo(x, y + sin(x * .0052 + q * 9) * A + sin(x * .011 - q * 13) * A * .35); c.lineTo(VIS.x1 + 30, VIS.y1 + 5); c.closePath(); },
  diamonds(q) { const s = 124, W = VIS.x1 - VIS.x0, H = VIS.y1 - VIS.y0; for (let y = VIS.y0 - s; y <= VIS.y1 + s; y += s) { const r = Math.round((y - VIS.y0) / s); for (let x = VIS.x0 - s + (r % 2 ? s : 0); x <= VIS.x1 + s * 2; x += s * 2) { const u = E.ioq(clamp((q * 1.5 - ((x - VIS.x0) / W * .35 + (y - VIS.y0) / H * .15)) / .95)) * s * 1.06; if (u <= 0) continue; c.moveTo(x, y - u); c.lineTo(x + u, y); c.lineTo(x, y + u); c.lineTo(x - u, y); c.closePath(); } } },
  dots(q, o) { const s = 128, m = wipeR(o.x, o.y); for (let y = VIS.y0; y <= VIS.y1 + s; y += s) { const r = Math.round((y - VIS.y0) / s); for (let x = VIS.x0 - (r % 2 ? s / 2 : 0); x <= VIS.x1 + s; x += s) { const u = E.ioq(clamp((q * 1.55 - hyp(x - o.x, y - o.y) / m * .6) / .9)) * s * .78; if (u > 0) { c.moveTo(x + u, y); c.arc(x, y, u, 0, TAU); } } } },
  beams(q, o) { const n = 12, R = wipeR(o.x, o.y) * 1.1; for (let i = 0; i < n; i++) { const w = TAU / n * E.io(clamp((q - (i % 3) * .1) / .8)) * 1.004, a = i * TAU / n - .3; if (w <= 0) continue; c.moveTo(o.x, o.y); for (let j = 0; j <= 6; j++) c.lineTo(o.x + cos(a + w * j / 6) * R, o.y + sin(a + w * j / 6) * R); c.closePath(); } },
  drapes(q) { const W = VIS.x1 - VIS.x0, m = (VIS.x0 + VIS.x1) / 2, u = (W / 2 + 60) * E.io(q), H = VIS.y1 - VIS.y0, b = 90 * sin(clamp(q) * PI); for (const s of [-1, 1]) { const e = s < 0 ? VIS.x0 : VIS.x1; c.moveTo(e, VIS.y0); c.lineTo(e - s * u, VIS.y0); c.bezierCurveTo(e - s * (u - b), VIS.y0 + H * .3, e - s * (u + b), VIS.y0 + H * .7, e - s * (u - b * .4), VIS.y1); c.lineTo(e, VIS.y1); c.closePath(); } },
  split(q) { const H = VIS.y1 - VIS.y0, m = (VIS.y0 + VIS.y1) / 2, u = (H / 2 + 190) * E.io(q), n = 8, w = (VIS.x1 - VIS.x0) / n; c.moveTo(VIS.x0, m - u + (u > 0 ? 40 : 0)); for (let i = 0; i <= n; i++) c.lineTo(VIS.x0 + i * w, m - u + (i % 2 ? -46 : 40)); for (let i = n; i >= 0; i--) c.lineTo(VIS.x0 + i * w, m + u + (i % 2 ? -46 : 40)); c.closePath(); }
};
/* old picture below, coloured stripes run ahead, the new picture follows */
function wipeLayers(name, q, o, cols, drawNew) {
  const n = cols.length;
  cols.forEach((col, i) => { const u = clamp((q * (1 + n * .1) - i * .1)); if (u <= 0) return; c.beginPath(); WIPE[name](u, o); c.fillStyle = col; c.fill(); });
  const u = clamp(q * (1 + n * .1) - n * .1); if (u <= 0) return; c.save(); c.beginPath(); WIPE[name](u, o); c.clip(); drawNew(); c.restore();
}

/* the clapper board: o = 0 closed .. 1 open */
function clapper(x, y, s, o, word, rot = 0, press = 0) {
  at(x, y, () => {
    rr(-186, -112, 392, 262, 26, alpha(C.ink, .22));
    rr(-196, -126, 392, 262, 24, '#3F3A5E'); rr(-180, -58, 360, 178, 14, C.paper);
    const stripes = () => { for (let i = -1; i < 6; i++) poly([-196 + i * 78, 34, -156 + i * 78, 34, -120 + i * 78, -34, -160 + i * 78, -34], C.paper); };
    clipTo(() => rrPath(-196, -126, 392, 58, 16), () => at(0, -97, stripes));
    at(-180, -132, () => { c.save(); rrPath(-16, -58, 392, 58, 16); c.fillStyle = '#3F3A5E'; c.fill(); c.clip(); at(180, -29, () => { c.scale(-1, 1); stripes(); }); c.restore(); circ(0, -28, 9, C.mus); }, -.5 * o);
    circ(-180, -97, 9, C.mus);
    if (word) { const z = fitLines([{ s: word, z: 1, ax: { w: .2, k: .9 } }], 316, 120); ktext(word, 0, 31 + z * .36, { size: z, ax: { w: .2, k: .9 }, col: '#B9543E' }); }
  }, rot, s * (1 - press * .05));
}

/* paper confetti: few pieces, slow */
const BITS = [], BITC = ['#DB8067', '#E3B55E', '#5F9F9A', '#7E6A9E', '#6D8FBD', '#FCF7ED'];
function confetti(x, y, n = 36, pow = 1, dir = -PI / 2, spread = 1.1) { for (let i = 0; i < n; i++) { const a = dir + (Math.random() - .5) * spread * 2, v = (420 + Math.random() * 620) * pow; BITS.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 9, f: Math.random() * 6, vf: 5 + Math.random() * 7, col: BITC[i % 6], k: i % 4, z: .8 + Math.random() * .7, t: 0 }); } }
function stepBits(dt) { for (let i = BITS.length - 1; i >= 0; i--) { const b = BITS[i]; b.t += dt; b.vx *= 1 - 1.5 * dt; b.vy = b.vy * (1 - 1.5 * dt) + 560 * dt; b.x += (b.vx + sin(b.t * 3 + b.f) * 42) * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.f += b.vf * dt; if (b.y > VIS.y1 + 40 || b.t > 7) BITS.splice(i, 1); } }
function drawBits() { for (const b of BITS) at(b.x, b.y, () => { if (b.k === 0) circ(0, 0, 9, b.col); else if (b.k === 1) rr(-9, -9, 18, 18, 3, b.col); else if (b.k === 2) poly([-11, 9, 11, 9, 0, -11], b.col); else rr(-5, -14, 10, 28, 5, b.col); }, b.r, b.z, b.z * (.25 + .75 * abs(cos(b.f)))); }

/* the answer runs along the back wall on a ribbon; a, b = where it starts and ends (0..1), m = mood */
function ribbon(R) {
  const xa = VIS.x0 - 70, W = VIS.x1 - VIS.x0 + 140, x0 = xa + W * (1 - R.a), x1 = xa + W * (1 - R.b), bad = R.m < -.1, dull = !bad && R.m < .3; if (x1 - x0 < 20) return;
  const amp = bad ? 9 : dull ? 5 : 19, v = bad ? 120 : dull ? 95 : 230, H = 42, col = bad ? '#5F5780' : dull ? '#CFC1E4' : '#DB8067', edge = bad ? '#4A4369' : dull ? '#A995C9' : '#B9604A', ink2 = dull ? C.ink : C.paper;
  const Y = x => 176 + sin(x * .0082 + R.t * (bad ? 1.2 : dull ? .8 : 2.9)) * amp + (bad ? sin(x * .05 + R.t * 26) * 2.6 : 0) + (dull ? Math.abs((((x - 400) / 800 % 1) + 1) % 1 - .5) * -30 : 0), S = x => (Y(x + 6) - Y(x - 6)) / 12;
  const band = (dx, dy, h) => { c.beginPath(); c.moveTo(x0 + dx, Y(x0) - h + dy); for (let x = x0; x <= x1; x += 22) c.lineTo(x + dx, Y(x) - h + dy); c.lineTo(x1 + dx, Y(x1) - h + dy); c.lineTo(x1 + dx, Y(x1) + h + dy); for (let x = x1; x >= x0; x -= 22) c.lineTo(x + dx, Y(x) + h + dy); c.lineTo(x0 + dx, Y(x0) + h + dy); c.lineTo(x0 + dx + (R.a < 1 ? 34 : 0), Y(x0) + dy); c.closePath(); };
  band(8, 13, H); c.fillStyle = alpha(C.ink, .18); c.fill(); band(0, 0, H); c.fillStyle = col; c.fill(); c.save(); c.clip();
  for (const q of [-H + 7, H - 7]) { c.beginPath(); for (let x = x0; x <= x1 + 22; x += 22) x === x0 ? c.moveTo(x, Y(x) + q) : c.lineTo(x, Y(x) + q); c.strokeStyle = edge; c.lineWidth = 4; c.stroke(); }
  if (!R.L) { R.L = layout(R.text, 56, { w: .35, k: .75 }); R.P = R.L.width + 96; }
  for (let b = x0 - R.P + ((((xa - x0) - v * R.t) % R.P) + R.P) % R.P; b < x1; b += R.P) {
    for (const l of R.L) { if (l.ch === ' ') continue; const x = b + l.x + l.adv / 2; if (x < x0 - 30 || x > x1 + 30) continue; c.save(); c.translate(x, Y(x) + 19); c.rotate(Math.atan(S(x))); c.translate(-l.adv / 2, 0); c.scale(.056, .056); c.beginPath(); glyph(l.ch, l.w, l.k); c.fillStyle = ink2; c.fill(); c.restore(); }
    const x = b + R.L.width + 48; if (x > x0 - 30 && x < x1 + 30) spark(x, Y(x), 19, bad ? '#8E86B2' : dull ? '#7E6A9E' : C.musL, bad ? 0 : R.t * 2);
  }
  c.restore();
}
const ribOn = (text, m) => { const r = G.rib = { text: text.replace(/\.$/, ''), m, a: 0, b: 0, t: 0 }; tw(r, { a: 1 }, 1, E.io); };
const ribOff = () => { const r = G.rib; if (!r) return; tw(r, { b: 1 }, .55, E.ioq).done.then(() => { if (G.rib === r) G.rib = null; }); };

/* quick streaks for the whip pan: v = -1..1 */
function streaks(v) { const q = abs(v); if (q < .03) return; for (let i = 0; i < 24; i++) { const y = VIS.y0 + (i + hash(i)) / 24 * (VIS.y1 - VIS.y0), w = 500 + hash(i * 3) * 1100, x = 800 + (hash(i * 7) - .5) * 1700; rr(x - w / 2, y, w, 8 + hash(i * 5) * 26, 20, alpha(i % 3 ? '#FCF7ED' : '#35304E', .2 * q)); } }
