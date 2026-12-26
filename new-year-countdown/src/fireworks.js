/* The fireworks at midnight: rockets on a plain canvas over the town, they open where the sky was touched. Works with 3D and with flat pictures. */
const COL = [['#ff6b5e', '#ffd9a0'], ['#ffab4a', '#fff0c4'], ['#ffd76a', '#fffbe6'], ['#6fd99a', '#e6ffd9'], ['#8fc4ff', '#f3f9ff'], ['#ff8fb4', '#fff0d9']], TAU = Math.PI * 2;
export function Fireworks(cv) {
  const g = cv.getContext('2d'), dots = {}; let W = 1, H = 1, K = 1, set = [], on = false, last = 0, n = 0;
  /* a soft round light of one colour, drawn once */
  const dot = c => { if (dots[c]) return dots[c]; const d = document.createElement('canvas'); d.width = d.height = 32; const q = d.getContext('2d'), r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.22, c); r.addColorStop(.5, c + '66'); r.addColorStop(1, c + '00'); q.fillStyle = r; q.fillRect(0, 0, 32, 32); return dots[c] = d; };
  const put = (c, x, y, s, a) => { if (a <= .01) return; g.globalAlpha = a; g.drawImage(dot(c), x - s, y - s, s * 2, s * 2); };
  function open(f) {
    const R = f.R, kind = f.kind, P = f.P = [], N = 110; for (let i = 0; i < N; i++) {
      let x, y, v = 1; const a = i / N * TAU + .3 * Math.random() / N;
      if (kind === 0) { const u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u); x = r * Math.cos(a * 3.7); y = u; v = .82 + .22 * Math.random(); }          // a ball
      else if (kind === 1) { x = Math.cos(a); y = Math.sin(a); v = i % 2 ? 1 : .52; }                                                                         // two rings
      else if (kind === 2) { const s = (a / TAU * 10) % 1, k = Math.floor(a / TAU * 10), p = j => { const b = j / 10 * TAU - TAU / 4, r = j % 2 ? .46 : 1.05; return [Math.cos(b) * r, Math.sin(b) * r]; }, A = p(k), B = p(k + 1); x = A[0] + (B[0] - A[0]) * s; y = A[1] + (B[1] - A[1]) * s; }      // a star
      else { x = Math.cos(a); y = Math.sin(a); v = .35 + .75 * Math.random(); }                                                                               // a willow
      P.push([x * v * R, y * v * R, Math.random(), f.c[i % 5 === 0 ? 1 : 0]]);
    }
  }
  function draw(f, t) {
    if (t < f.up) { const e = 1 - (1 - t / f.up) ** 2; for (let i = 0; i < 7; i++) { const q = Math.max(0, e - i * .035), x = f.x0 + (f.x - f.x0) * q + Math.sin(q * 9) * 4, y = f.y0 + (f.y - f.y0) * q; put(f.c[0], x, y, (7 - i * .7) * K, .9 - i * .12); } return true; }
    if (!f.P) { open(f); f.say?.(); } const b = t - f.up, life = f.kind === 3 ? 2.3 : 1.8; if (b > life) return false; const k = 1 - Math.exp(-b * 3.4), fall = (f.kind === 3 ? 46 : 24) * b * b * K, a = b < life * .45 ? 1 : 1 - (b - life * .45) / (life * .55);
    if (b < .5) put(f.c[1], f.x, f.y, f.R * (1.1 + b), .5 * (1 - b / .5) ** 2);
    for (const [x, y, r, c] of f.P) { const w = a > .6 ? 1 : .55 + .45 * Math.sin(b * 28 + r * 40), X = f.x + x * k, Y = f.y + y * k + fall; put(c, X, Y, (5.6 + 2.6 * r) * K * (.5 + .5 * a), a * w); const k2 = 1 - Math.exp(-Math.max(0, b - .07) * 3.4), k3 = 1 - Math.exp(-Math.max(0, b - .14) * 3.4); if (b < 1.2) { put(c, f.x + x * k2, f.y + y * k2 + fall * .86, 4.2 * K, a * .6); put(c, f.x + x * k3, f.y + y * k3 + fall * .72, 3.4 * K, a * .36); } }
    return true;
  }
  function frame(t) { if (!on) return; const now = t / 1000; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; set = set.filter(f => { f.t0 ??= now; return draw(f, now - f.t0); }); last = now; if (set.length) requestAnimationFrame(frame); else { on = false; g.clearRect(0, 0, W, H); } }
  return {
    size(w, h) { const p = Math.min(1.5, window.devicePixelRatio || 1); W = w; H = h; K = Math.max(.8, Math.min(1.5, Math.min(w, h) / 700)); cv.width = Math.round(w * p); cv.height = Math.round(h * p); g.setTransform(p, 0, 0, p, 0, 0); },
    shoot(x, y, ground, say) { if (set.length > 6) set.shift(); const R = Math.min(W * .30, H * .17, 170); y = Math.max(y, 60 + R * .3); set.push({ x, y, x0: x + (W / 2 - x) * .35, y0: ground, up: .55 + .25 * Math.min(1, (ground - y) / H), R: R * (.85 + .3 * Math.random()), kind: n % 4, c: COL[n++ % COL.length], say }); if (!on) { on = true; requestAnimationFrame(frame); } },
    stop() { set = []; on = false; g.clearRect(0, 0, W, H); }, get busy() { return set.length; }
  };
}
