/* Something small happens once when a thing comes into the picture: petals, paper, steam, fireworks, drum beats. Then all is still. */
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Fx = (() => {
  const cv = $('fx'), g = cv.getContext('2d');
  let id = 0, t0 = 0, parts = [], k = 1, end = 0, beat = null;
  const R = (a, b) => a + Math.random() * (b - a);
  const stop = () => { cancelAnimationFrame(id); id = 0; parts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (beat) { beat.style.scale = ''; beat = null; } };
  const draw = now => {
    const t = (now - t0) / 1000, w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    for (const p of parts) {
      const a = t - p.at;
      if (a < 0 || a > p.life) continue;
      const u = a / p.life;
      if (p.kind === 'flake') {                                     // petals and red paper
        g.save();
        g.globalAlpha = Math.min(1, a * 3, (1 - u) * 4);
        g.translate((p.x + Math.sin(a * 1.4 + p.q) * .025 + p.vx * a) * w, (p.y + p.vy * a) * h);
        g.rotate(p.q + a * p.vr);
        g.scale(1, .3 + .7 * Math.abs(Math.cos(a * 2.1 + p.q)));
        g.fillStyle = p.c;
        g.beginPath();
        if (p.petal) { g.ellipse(0, 0, p.r * k, p.r * .72 * k, 0, 0, 7); g.fill(); } else g.fillRect(-p.r * k, -p.r * .6 * k, 2 * p.r * k, 1.2 * p.r * k);
        g.restore();
      } else if (p.kind === 'spark') {
        const e = 1 - Math.pow(1 - u, 2.4);
        g.globalAlpha = (1 - u) * .95;
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x * w + Math.cos(p.q) * p.d * e * k, p.y * h + Math.sin(p.q) * p.d * e * k + 40 * u * u * k, p.r * (1 - u * .6) * k, 0, 7); g.fill();
      } else if (p.kind === 'steam') {
        g.globalAlpha = .24 * Math.sin(Math.PI * u);
        const r = (22 + 60 * u) * k, x = p.x * w + Math.sin(a * 1.1 + p.q) * 16 * k, y = p.y * h - 190 * u * k;
        const s = g.createRadialGradient(x, y, 0, x, y, r);
        s.addColorStop(0, '#fffdf4'); s.addColorStop(1, 'rgba(255,253,244,0)');
        g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      } else if (p.kind === 'burst') {                              // a rocket opens
        const e = 1 - Math.pow(1 - Math.min(1, a / 1.1), 3), f = Math.max(0, 1 - Math.max(0, a - .55) / 1.1);
        g.globalAlpha = f;
        g.lineCap = 'round';
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < p.n; i++) {
          const an = p.q + i * 2.39996, l = p.d * k * (.5 + .5 * ((i * 7919) % 97) / 97), y0 = 22 * a * a * k;
          const c = Math.cos(an), s = Math.sin(an), e0 = Math.max(0, e - .34);
          g.strokeStyle = p.cs[i % p.cs.length]; g.lineWidth = 2.6 * k;
          g.beginPath(); g.moveTo(p.x * w + c * l * e0, p.y * h + s * l * e0 + y0 * e0); g.lineTo(p.x * w + c * l * e, p.y * h + s * l * e + y0); g.stroke();
        }
        g.globalCompositeOperation = 'source-over';
      }
    }
    g.globalAlpha = 1;
    if (beat) { const b = [0, .42, .84, 1.05, 1.26, 1.68].map(q => t - .5 - q).filter(q => q >= 0 && q < .3)[0]; beat.style.scale = b === undefined ? '' : 1 + .012 * Math.sin(Math.PI * b / .3); }
    if (t < end) id = requestAnimationFrame(draw); else stop();
  };
  return {
    stop,
    size(w, h, d) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); k = d; },
    go(kind, at, pic) {                                             // at = [x, y] of the thing in the window, 0..1
      stop();
      if (calm) return;
      const [x, y] = at, P = [];
      if (kind === 'petals' || kind === 'paper') {
        const cs = kind === 'petals' ? ['#f7b3c2', '#f48fa9', '#ffd3dc', '#e9718f'] : ['#c8241c', '#e0402a', '#f2b632', '#b3161b'];
        for (let i = 0; i < 46; i++) P.push({ kind: 'flake', petal: kind === 'petals', x: R(0, 1.02), y: R(-.25, .55), vx: R(-.05, .02), vy: R(.08, .16), vr: R(-1.5, 1.5), q: R(0, 6), r: R(7, 13), c: cs[i % 4], at: R(0, 1.3), life: R(3.2, 4.8) });
      }
      if (kind === 'sparks' || kind === 'paper' || kind === 'beat') for (let i = 0; i < 34; i++) P.push({ kind: 'spark', x, y, q: R(0, 6.28), d: R(90, 330), r: R(3, 7), c: ['#fff1b8', '#ffd257', '#ffb52e'][i % 3], at: R(0, .25), life: R(.9, 1.7) });
      if (kind === 'steam') for (let i = 0; i < 30; i++) P.push({ kind: 'steam', x: x + R(-.09, .09), y: y + R(-.03, .02), q: R(0, 6), at: i * .17, life: R(2, 2.8) });
      if (kind === 'bursts') [[.5, .3, 250, ['#ffb12e', '#ff5a2a', '#ffe9a8']], [.2, .44, 180, ['#ff4a86', '#ffd45e']], [.82, .42, 180, ['#39b8f0', '#ffe28a']], [.24, .16, 140, ['#6fe070', '#ffe9a0']], [.78, .15, 140, ['#b98aff', '#ffd45e']], [.5, .2, 210, ['#fff0c0', '#ff8a3a']]]
        .forEach(([a, b, d, cs], i) => P.push({ kind: 'burst', x: a, y: b, d, cs, n: 54, q: R(0, 6), at: .1 + i * .42, life: 1.7 }));
      parts = P; beat = kind === 'beat' ? pic : null;
      t0 = performance.now(); end = Math.max(2.6, ...P.map(p => p.at + p.life));
      id = requestAnimationFrame(draw);
    },
  };
})();
