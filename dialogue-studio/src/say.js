/* ============ say: speech bubbles that change shape and letters that act out their meaning ============ */

/* a soft box: points at equal steps along its edge, with outward normals */
const SHELL = new Map();
function shell(w, h, N) {
  const key = Math.round(w) + 'x' + Math.round(h) + 'x' + N; let v = SHELL.get(key); if (v) return v;
  const n = 4.6, M = 720, S = v => Math.sign(v) * abs(v) ** (2 / n), X = [], Y = [], D = [0]; let d = 0;
  for (let i = 0; i <= M; i++) { const b = i / M * TAU; X.push(S(cos(b)) * w / 2); Y.push(S(sin(b)) * h / 2); if (i) { d += hyp(X[i] - X[i - 1], Y[i] - Y[i - 1]); D.push(d); } }
  v = []; let j = 0;
  for (let i = 0; i < N; i++) { const q = i / N * d; while (D[j + 1] < q) j++; const u = (q - D[j]) / (D[j + 1] - D[j] || 1), x = lerp(X[j], X[j + 1], u), y = lerp(Y[j], Y[j + 1], u), p = abs(x / (w / 2)) ** (n - 1) * Math.sign(x) / w, r = abs(y / (h / 2)) ** (n - 1) * Math.sign(y) / h, m = hyp(p, r) || 1; v.push([x, y, p / m, r / m]); }
  if (SHELL.size > 60) SHELL.clear(); SHELL.set(key, v); return v;
}
/* the outline of a bubble as points; f = {spike, wave, drip, jag, sag, skew}: every value 0 = a calm soft shape */
function bubblePts(w, h, f, t, seed = 0) {
  const N = f.spike ? 68 : 120, B = shell(w, h, N), out = [];
  for (let i = 0; i < N; i++) {
    let [x, y, nx, ny] = B[i], o = 0;
    if (f.spike) o += f.spike * (i % 2 ? 1 + .42 * (i % 4 === 1 ? 1 : -.6) + .16 * sin(t * 8 + i) : -.5);
    if (f.wave) o += f.wave * sin(i / N * TAU * 6 + t * 3);
    if (f.jag) o += f.jag * (hash(i * 1.7 + Math.floor(t * 13) * 3.1 + seed) - .4);
    x += nx * o; y += ny * o;
    if (f.sag) { const u = 1 - (x / (w / 2)) ** 2; if (y < 0) y += f.sag * Math.max(0, u); else y += f.sag * .22 * Math.max(0, u); x *= 1 + f.sag / h * .16; }
    if (f.drip && y > 0) { let d = 0; for (let j = 0; j < 9; j++) { const xj = (j - 4) * w * .108 + (hash(j + 3) - .5) * 30, wj = 15 + hash(j * 3) * 15, u = (x - xj) / wj; d = Math.max(d, Math.exp(-u * u) * (30 + hash(j * 5 + 1) * 86)); } y += d * f.drip * Math.min(1, h / 340) * clamp((y / (h / 2) - .35) * 2.4); }
    if (f.skew) x -= y * f.skew;
    out.push(x, y);
  }
  return out;
}
function tracePts(P, hard) {
  const n = P.length / 2; c.beginPath();
  if (hard) { for (let i = 0; i < n; i++) i ? c.lineTo(P[i * 2], P[i * 2 + 1]) : c.moveTo(P[0], P[1]); }
  else { c.moveTo((P[0] + P[2 * n - 2]) / 2, (P[1] + P[2 * n - 1]) / 2); for (let i = 0; i < n; i++) { const j = (i + 1) % n; c.quadraticCurveTo(P[i * 2], P[i * 2 + 1], (P[i * 2] + P[j * 2]) / 2, (P[i * 2 + 1] + P[j * 2 + 1]) / 2); } }
  c.closePath();
}
/* b = {x, y, w, h, tail: [x, y], f, col, k: entrance} in the current coordinates */
function bubble(b, t) {
  const { x, y, w, h, tail, base, f = {}, col = C.paper, k = 1 } = b; if (k <= .01) return;
  const P = bubblePts(w, h, f, t), hard = f.spike > 4 || f.jag > 4, q = k;
  const tx = (tail[0] - x), ty = (tail[1] - y), d = hyp(tx, ty) || 1, ax = base ? base[0] : clamp(tx / d * w * .5, -w * .36, w * .36), ay = base ? base[1] : clamp(ty / d * h * .9, -h * .34, h * .34);
  const dt = hyp(tx - ax, ty - ay) || 1, px = -(ty - ay) / dt, py = (tx - ax) / dt;
  const tl = () => { c.beginPath(); c.moveTo(ax + px * 46, ay + py * 46); c.quadraticCurveTo(lerp(ax, tx, .62) + px * 24, lerp(ay, ty, .62) + py * 24 + 16, tx, ty); c.quadraticCurveTo(lerp(ax, tx, .5) - px * 16, lerp(ay, ty, .5) - py * 16, ax - px * 46, ay - py * 46); c.closePath(); };
  at(x, y, () => {
    c.translate(tx * (1 - q) * .8, ty * (1 - q) * .8); c.scale(q, q);
    c.save(); c.translate(hard ? 7 : 13, hard ? 9 : 16); c.fillStyle = alpha(C.ink, .2); tl(); c.fill(); tracePts(P, hard); c.fill(); c.restore();
    c.fillStyle = col; tl(); c.fill(); tracePts(P, hard); c.fill();
  });
}

/* a line of words: how big can it be? */
const fitLines = (L, w, h, lead = 1.02) => { let s = 1e9, H = 0; for (const l of L) { s = Math.min(s, w / (kwidth(l.s, 100, l.ax || AX0) / 100 * l.z)); H += l.z * lead; } return Math.min(s, h / H); };
/* the best place to break a sentence in two */
function split2(str) { const w = str.split(' '); let best = [str], bs = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(kwidth(a, 100), kwidth(b, 100)); if (m < bs) { bs = m; best = [a, b]; } } return best; }

const DK = ['#BF5A43', '#A8741F', '#2F7A78', '#6B52A0', '#3F66A6'];
const letterIn = (t, i, d = .034, len = .5) => clamp((t - i * d) / len);

/* every answer: how it is set and how it moves. L(words) -> lines; look(l, t) -> ktext options; f(t) -> bubble shape */
const ACT = {
  fantastic: {
    L: w => [{ s: w[0], z: .52, small: 1 }, { s: w[1], z: 1, ax: { w: .55, k: .8 } }], f: t => ({ spike: 30 * E.el(clamp(t / .9)) }),
    look: (l, t) => ({ ax: i => ({ w: .1 + .75 * (.5 + .5 * sin(t * 5.2 - i * .62)) * E.out(clamp(t / 1.2)), k: .85 }), col: i => DK[(i + Math.floor(t * 2.2)) % 5], tf: i => { const q = letterIn(t, abs(i - 4), .05, .75), h = t > 1 ? abs(sin(t * 5.2 - i * .45)) : 0; return { y: -h * l.size * .16 * clamp((t - 1) * 2), sx: Math.max(0, E.el(q)), r: (1 - E.out(q)) * (i % 2 ? 1.4 : -1.4) + sin(t * 5.2 - i * .45) * .05, x: (1 - E.out(q)) * (4 - i) * l.size * .4 }; } })
  },
  brilliant: {
    L: w => [{ s: w[0], z: .52, small: 1 }, { s: w[1], z: 1, ax: { w: .2, k: 1 } }], f: t => ({ wave: 3 }), rays: 1,
    look: (l, t) => ({ ax: i => { const q = E.io(letterIn(t, i, .07, .7)); return { w: .2 * q, k: lerp(-1, 1, q) }; }, col: i => { const s = ((t * .62) % 1.6) * 1.35 - .2, u = i / 10; return mix('#2F5C9E', '#86B4EC', Math.max(0, 1 - abs(u - s) * 5.5)); }, tf: i => { const q = letterIn(t, i, .07, .4); return { a: q, y: (1 - E.out(q)) * -30, sx: 1 + .07 * Math.max(0, sin(t * 4 - i * .6)) }; } }),
    after: (l, t, W) => { for (let i = 0; i < 7; i++) { const p = (t * .8 + hash(i)) % 1, sx = l.x - W / 2 + hash(i * 3 + Math.floor(t * .8 + hash(i))) * W, sy = l.y - l.size * (.05 + .75 * hash(i * 7 + Math.floor(t * .8 + hash(i)))); if (t > .7) spark(sx, sy, sin(p * PI) * l.size * .24, '#F2C75C', p); } }
  },
  cool: {
    L: w => [{ s: w[0], z: .46, small: 1 }, { s: w[1], z: 1, ax: { w: 1, k: .7 } }], f: t => ({ wave: 11, skew: .1 }),
    look: (l, t) => ({ ax: i => ({ w: lerp(-1, 1, E.back(letterIn(t, i, .1, .8))), k: .7 }), col: i => ['#2F6A6C', '#37787A'][i % 2], tf: i => { const q = E.out(letterIn(t, i, .1, .7)); return { x: (1 - q) * l.size * 1.1, a: clamp(q * 1.6 - .3), sk: -.16 * q - (1 - q) * .8, y: sin(t * 2.6 - i * .7) * l.size * .045 }; } }),
    after: (l, t, W, L) => { const q = clamp((t - .95) / .55); if (!q) return; const a = L[1], b = L[2], x0 = l.x - W / 2 + a.x + a.adv / 2, x1 = l.x - W / 2 + b.x + b.adv / 2, y = l.y - l.size * .27, R = l.size * .235; at((x0 + x1) / 2, y - (1 - E.bounce(q)) * 560 + sin(t * 2.6 - 1) * l.size * .045, () => { const d = (x1 - x0) / 2; line(-d - R * 1.9, -R * .55, d + R * 1.9, -R * .55, '#2C2845', R * .24); for (const s of [-1, 1]) at(s * d, 0, () => { c.beginPath(); c.moveTo(-R * 1.16, -R * .7); c.lineTo(R * 1.16, -R * .7); c.bezierCurveTo(R * 1.16, R * .7, R * .6, R * 1.02, 0, R * 1.02); c.bezierCurveTo(-R * .6, R * 1.02, -R * 1.16, R * .7, -R * 1.16, -R * .7); c.closePath(); c.fillStyle = '#2C2845'; c.fill(); c.save(); c.clip(); const g = ((t * .5) % 1.6) * 3.4 - 1.6; poly([g * R - R * .3, -R, g * R + R * .3, -R, g * R - R * .2, R * 1.1, g * R - R * .8, R * 1.1], 'rgba(255,255,255,.38)'); c.restore(); }); }, -.05); }
  },
  notbad: {
    L: () => [{ s: 'Not bad', z: 1, ax: { w: .3, k: .4 } }, { s: 'at all.', z: 1, ax: { w: .3, k: .4 } }], f: t => ({ wave: 4 }),
    look: (l, t) => ({ ax: { w: .3, k: .4 }, col: '#3E6B4A', tf: (i, g, L) => { const w = l.n * 2 + (l.s.slice(0, i).split(' ').length - 1), q = clamp((t - w * .22) / .42), nod = sin(clamp((t - .9 - w * .09) / 1.9) * PI * 4) * (1 - clamp((t - .9) / 2.2)); return { a: clamp(q * 2), y: (1 - E.back(q)) * -90 + abs(nod) * l.size * .09, r: nod * .13, sy: 1 - abs(nod) * .06, sx: 1 }; } })
  },
  quite: {
    L: () => [{ s: 'Quite', z: 1, ax: { w: .35, k: .5 } }, { s: 'good.', z: 1, ax: { w: .6, k: .6 } }], f: t => ({ wave: 5 }),
    look: (l, t) => ({ ax: i => ({ w: .35 + .25 * l.n, k: .5 }), col: '#2F7A57', tf: i => { const j = i + l.n * 5, q = letterIn(t, j, .085, .45), up = E.io(clamp((t - 1.1 - j * .05) / .5)), climb = (j - 4.5) * -l.size * .05 * E.out(clamp(t / .8)); return { a: clamp(q * 3), y: (1 - E.bounce(q)) * -110 + climb * (1 - up) - sin(up * PI) * 26 - (t > 2 ? Math.max(0, sin((t - 2) * 4 - j * .35)) * l.size * .05 : 0), sx: 1 }; } })
  },
  dont: {
    L: w => [{ s: 'I don’t really', z: .92, ax: { w: -.2, k: .3 } }, { s: w[0], z: 1, ax: { w: -.1, k: .3 } }], f: t => ({ wave: 3, skew: sin(t * 7) * .07 * clamp(1.6 - t * .55) }),
    look: (l, t) => ({ ax: i => { const d = l.n === 0 && i > 1 && i < 7; return d ? { w: -.1, k: 1 } : { w: -.2, k: .3 }; }, col: i => (l.n === 0 && i > 1 && i < 7) ? '#B4452F' : '#4B4569', tf: (i, g, L) => { const q = E.out(letterIn(t, i + l.n * 8, .028, .4)), sh = sin(t * 8.4 + l.n * .5) * clamp(2.1 - t * .6) * clamp(t * 1.6 - .5); return { a: q, x: sh * l.size * .15 + (1 - q) * 60, sk: sh * -.24 }; } })
  },
  awful: {
    L: w => [{ s: w[0], z: .5, small: 1 }, { s: w[1], z: 1, ax: { w: .3, k: .9 } }], f: t => ({ wave: 4, drip: E.ioq(clamp((t - .35) / 2.1)) }),
    look: (l, t) => ({ ax: { w: .3, k: .9 }, col: '#66752C', tf: i => { const q = E.out(letterIn(t, i, .05, .35)); return { a: q, y: (1 - q) * -40, sx: 1 + .04 * sin(t * 3 + i) }; }, def: i => { if (i === 5) return null;   /* the full stop stays a full stop */ const m = E.ioq(clamp((t - .4 - i * .08) / 1.8)); return m <= 0 ? null : (x, y) => { const low = clamp((y + 330) / 330), drop = Math.exp(-(((x - 130 - 90 * hash(i * 3)) / 62) ** 2)) * (150 + 130 * hash(i * 5 + 1)) + Math.exp(-(((x - 420 - 60 * hash(i)) / 58) ** 2)) * (90 + 150 * hash(i * 9 + 2)); dX = x + sin(y * .012 + t * 2.4 + i) * 13 * m; dY = y + m * low * low * (drop + 26 * sin(x * .012 + t * 1.8)); }; } })
  },
  terrible: {
    L: w => [{ s: w[0], z: .5, small: 1 }, { s: w[1], z: 1, ax: { w: -.35, k: 1 } }], f: t => ({ jag: 34 * clamp(t * 3) * (.72 + .28 * sin(t * 9)) }),
    look: (l, t) => ({ ax: i => ({ w: -.35 + .5 * (hash(i + Math.floor(t * 9)) - .5), k: 1 }), col: '#A53E2E', tf: i => { const q = E.expo(letterIn(t, i, .03, .3)), n = Math.floor(t * 16), g = .55 + .45 * sin(t * 5); return { sx: lerp(3.2, 1, q), a: clamp(q * 1.6), x: (hash(i * 3 + n) - .5) * l.size * .085 * g, y: (hash(i * 7 + n) - .5) * l.size * .12 * g, r: (hash(i * 5 + n) - .5) * .2 * g, sy: 1.08 }; } })
  },
  horrible: {
    L: w => [{ s: w[0], z: .5, small: 1 }, { s: w[1], z: 1, ax: { w: .1, k: .9 } }], f: t => ({ wave: 8, sag: 18 * clamp(t - 1) }), crack: 1,
    look: (l, t) => ({ ax: { w: .1, k: .9 }, col: i => ['#5B3F7A', '#4B3468'][i % 2], tf: i => { const q = letterIn(t, i, .06, .5), way = [-1, 0, 0, 0, 0, 0, 1, 1][i] || 0, loose = way !== 0, g = loose ? clamp((t - 1.05 - i * .07) / 1.5) : 0, a = loose ? [.2, 0, 0, 0, 0, 0, .17, .34][i] * (1 - Math.exp(-g * 4) * cos(g * 13)) * way : sin(t * 2.4 + i) * .035, s = .3; return { a: clamp(q * 3), y: (1 - E.bounce(q)) * -340 + (loose ? sin(abs(a)) * l.size * s * .55 : 0), x: loose ? Math.sign(a) * (1 - cos(a)) * -l.size * s * .5 : 0, r: a, sx: 1, sy: 1 + .05 * sin(t * 3 + i) }; } })
  },
  nothing: {
    L: () => [{ s: 'Nothing', z: 1, ax: { w: 0, k: 0 } }, { s: 'special.', z: 1, ax: { w: 0, k: 0 } }], f: t => ({ sag: 54 * E.ioq(clamp((t - .8) / 1.9)), wave: 2 }),
    look: (l, t) => { const d = E.ioq(clamp((t - .8) / 1.9)); return { ax: { w: .18 * d, k: lerp(.35, -.34, d) }, col: mix('#4B4569', '#57527A', d), tf: (i, g, L) => { const q = E.out(letterIn(t, i + l.n * 5, .03, .4)), u = (g.x + g.adv / 2) / L.width * 2 - 1; return { a: q, y: (1 - u * u) * l.size * .17 * d + d * l.size * .05, r: u * -.16 * d, sy: 1 - .3 * d, sx: 1 }; } }; }
  }
};
const FEEL = id => ACT[id];

/* draws one answer into a box around (x, y); returns the letter size used */
function sayPhrase(id, words, x, y, w, h, t) {
  const A = ACT[id], L = A.L(words), size = fitLines(L, w, h), H = L.reduce((n, l) => n + l.z * 1.02, 0) * size; let yy = y - H / 2;
  L.forEach((l, n) => {
    l.n = n; l.size = l.z * size; l.x = x; l.y = yy + l.size * .8; yy += l.size * 1.02; const lt = t - (l.small ? 0 : n && L[0].small ? .22 : 0); if (lt <= 0) return;
    if (l.small) return ktext(l.s, l.x, l.y, { size: l.size, col: C.ink, ax: { w: 0, k: .3 }, tf: i => { const q = E.back(letterIn(lt, i, .03, .4)); return { sx: Math.max(0, q), y: (1 - q) * 30 }; } });
    const o = A.look(l, lt); ktext(l.s, l.x, l.y, { size: l.size, ...o });
    if (A.after) { const G = layout(l.s, l.size, o.ax); A.after(l, lt, G.width, G); }
  });
  return size;
}
/* what surrounds the bubble of an answer */
function sayAura(id, x, y, w, h, t, k) {
  if (id === 'brilliant') for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + .06, q = .5 + .5 * sin(t * 5 - i * 1.9), r0 = 1.13, r1 = 1.2 + .14 * q, X = cos(a) * w * .5, Y = sin(a) * h * .6; line(x + X * r0, y + Y * r0, x + X * r1 * k, y + Y * r1 * k, i % 2 ? C.musL : C.paper, 9); }
  if (id === 'terrible') for (let i = 0; i < 2; i++) { const on = hash(Math.floor(t * 5) + i * 9) > .55; if (on && t > .3) at(x + (i ? .58 : -.56) * w, y - h * .42, () => poly([0, -70, 34, -70, 12, -14, 40, -14, -22, 84, -4, 10, -30, 10], C.musL), i ? .2 : -.2); }
}
function sayOver(id, x, y, w, h, t) {
  if (id === 'horrible' && t > .5) { const q = clamp((t - .5) / .25); c.save(); c.translate(x + w * .33, y - h * .46 + 10); c.beginPath(); c.moveTo(4, -8); for (const [a, b] of [[-16, 22], [10, 44], [-20, 74], [2, 98]]) if (b / 98 <= q + .01) c.lineTo(a, b); c.strokeStyle = '#8B7FA6'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); if (q > .6) { c.beginPath(); c.moveTo(10, 44); c.lineTo(40, 56); c.lineTo(50, 80); c.lineWidth = 5; c.stroke(); } c.restore(); }
}

/* the question: words come one by one, the topic sits in its yellow plug. wt = seconds per word */
function sayQuestion(q, x, y, w, h, t, wt = .3) {
  const lines = q.lines, L = lines.map(s => ({ s, z: 1 })), size = fitLines(L.map(l => ({ ...l, ax: { w: 0, k: .55 } })), w, h, 1.2); let yy = y - lines.length * size * 1.2 / 2, wi = 0;
  const words = lines.map(s => s.split(' ')), total = words.flat().length, topicAt = q.topic;
  lines.forEach((s, n) => {
    const by = yy + size * .88; yy += size * 1.2; const idx = []; let w0 = wi; for (const ch of s) { if (ch === ' ') { w0++; idx.push(-1); } else idx.push(w0); } wi = w0 + 1;
    const cur = Math.floor(t / wt), kk = i => { const a = idx[i]; if (a < 0) return .2; const u = t / wt - a; return u < 0 ? .2 : lerp(1, .32, clamp((u - .85) / .8)); };
    const on = i => idx[i] >= topicAt[0] && idx[i] <= topicAt[1] && !/[?.,]/.test(s[i]) || (s[i] === ' ' && i && idx[i - 1] >= topicAt[0] && idx[i + 1] <= topicAt[1]), ax = i => ({ w: 0, k: kk(i), pad: i && on(i) !== on(i - 1) ? .13 : 0 }), G = layout(s, size, ax), X0 = x - G.width / 2;
    // the plug under the topic word
    const tp = G.filter(l => idx[l.i] >= topicAt[0] && idx[l.i] <= topicAt[1] && !/[?.,]/.test(l.ch));
    if (tp.length) { const u = clamp((t - topicAt[0] * wt) / .4), a = X0 + tp[0].x, b = X0 + tp[tp.length - 1].x + tp[tp.length - 1].adv, m = (a + b) / 2, hw = (b - a) / 2 + size * .16; if (u > 0) rr(m - hw * E.back(u), by - size * .83, hw * 2 * E.back(u), size * 1.12, size * .26, C.musL); }
    ktext(s, x, by, { size, ax, col: i => { const u = t / wt - idx[i]; return mix('#2F5C9E', C.ink, clamp((u - .8) / .7)); }, tf: (i, l) => { const u = clamp((t - idx[i] * wt) / .32), Q = l.ch === '?'; if (Q) { const v = clamp((t - total * wt) / .8); return { a: u, sx: E.back(u) * (1 + .2 * sin(v * PI)), r: sin(v * PI * 3) * .3 * (1 - v), y: -sin(v * PI) * size * .03 }; } return { a: clamp(u * 2.4), y: (1 - E.back(u)) * size * .42, sx: lerp(.6, 1, E.back(u)) }; } });
  });
  return total * wt;
}
