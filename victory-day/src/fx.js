/* Something small happens once when a sentence is ready: petals, paper, sparks, soap bubbles, notes, steam, fireworks. Then all is still. */
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Fx = (() => {
  const cv = $('fx'), g = cv.getContext('2d');
  let id = 0, t0 = 0, parts = [], k = 1, end = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const stop = () => { cancelAnimationFrame(id); id = 0; parts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); };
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
      } else if (p.kind === 'rise') {                               // warm sparks go up from the flame
        g.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.15)) * .95;
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x * w + Math.sin(a * 2 + p.q) * 14 * k, (p.y - p.d * u) * h, p.r * (1 - u * .5) * k, 0, 7); g.fill();
      } else if (p.kind === 'bubble') {
        const x = (p.x + p.vx * a) * w + Math.sin(a * 1.6 + p.q) * 12 * k, y = (p.y - p.d * u) * h, r = p.r * k;
        g.globalAlpha = Math.min(1, a * 4, (1 - u) * 5) * .9;
        const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
        s.addColorStop(0, 'rgba(255,255,255,.85)'); s.addColorStop(.35, 'rgba(255,255,255,.12)'); s.addColorStop(.85, 'rgba(190,225,255,.3)'); s.addColorStop(1, 'rgba(255,255,255,.9)');
        g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      } else if (p.kind === 'note') {
        const x = p.x * w + Math.sin(a * 1.7 + p.q) * 26 * k, y = (p.y - p.d * u) * h, r = p.r * k;
        g.save(); g.globalAlpha = Math.min(1, a * 4, (1 - u) * 3); g.translate(x, y); g.rotate(Math.sin(a * 1.7 + p.q) * .16);
        g.fillStyle = g.strokeStyle = p.c; g.lineWidth = r * .26; g.lineCap = g.lineJoin = 'round';
        const head = dx => { g.beginPath(); g.ellipse(dx, 0, r * .62, r * .46, -.35, 0, 7); g.fill(); };
        head(0); g.beginPath(); g.moveTo(r * .52, -r * .1); g.lineTo(r * .52, -r * 2.5);
        if (p.two) { g.lineTo(r * 2.4, -r * 2.85); g.lineTo(r * 2.4, -r * .45); g.stroke(); g.translate(r * 1.88, -r * .35); head(0); } else { g.quadraticCurveTo(r * .7, -r * 1.9, r * 1.35, -r * 1.55); g.stroke(); }
        g.restore();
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
    if (t < end) id = requestAnimationFrame(draw); else stop();
  };
  return {
    stop,
    size(w, h, d) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); k = d; },
    go(kind) {
      stop();
      if (calm) return;
      const P = [];
      if (kind === 'petals' || kind === 'paper') {
        const cs = kind === 'petals' ? ['#fff6f3', '#ffe3e6', '#f6c9d6', '#e9d4f4'] : ['#ffffff', '#3f6fb8', '#cf3b38', '#f2c24e'];
        for (let i = 0; i < 44; i++) P.push({ kind: 'flake', petal: kind === 'petals', x: R(0, 1.02), y: R(-.25, .55), vx: R(-.05, .02), vy: R(.08, .16), vr: R(-1.5, 1.5), q: R(0, 6), r: R(7, 12), c: cs[i % 4], at: R(0, 1.3), life: R(3.2, 4.8) });
      }
      if (kind === 'sparks') for (let i = 0; i < 40; i++) P.push({ kind: 'spark', x: .5, y: .78, q: R(0, 6.28), d: R(90, 360), r: R(3, 7), c: ['#fff1b8', '#ffd257', '#ffb52e'][i % 3], at: R(0, .3), life: R(1, 1.9) });
      if (kind === 'embers') for (let i = 0; i < 46; i++) P.push({ kind: 'rise', x: R(.08, .92), y: R(.75, 1.02), d: R(.35, .8), q: R(0, 6), r: R(2.5, 5.5), c: ['#fff0bd', '#ffd367', '#ffb04a'][i % 3], at: R(0, 1.6), life: R(2.4, 3.8) });
      if (kind === 'bubbles') for (let i = 0; i < 26; i++) P.push({ kind: 'bubble', x: R(.05, .75), y: R(.7, .95), vx: R(-.01, .05), d: R(.4, .85), q: R(0, 6), r: R(9, 30), at: R(0, 1.6), life: R(2.6, 4) });
      if (kind === 'notes') for (let i = 0; i < 12; i++) P.push({ kind: 'note', two: i % 2, x: .14 + .72 * ((i * 5) % 12) / 11, y: R(.5, .62), d: R(.3, .46), q: R(0, 6), r: R(13, 18), c: ['#fff6da', '#ffd970', '#ffffff'][i % 3], at: i * .2, life: R(2.2, 3) });
      if (kind === 'steam') for (let i = 0; i < 34; i++) P.push({ kind: 'steam', x: [.3, .5, .72][i % 3] + R(-.05, .05), y: .84 + R(-.03, .02), q: R(0, 6), at: i * .14, life: R(2, 2.8) });
      if (kind === 'bursts') [[.5, .26, 250, ['#ffb12e', '#ff5a2a', '#ffe9a8']], [.2, .38, 180, ['#ff4a86', '#ffd45e']], [.82, .36, 180, ['#39b8f0', '#ffe28a']], [.24, .14, 140, ['#6fe070', '#ffe9a0']], [.78, .13, 140, ['#b98aff', '#ffd45e']], [.5, .18, 210, ['#fff0c0', '#ff8a3a']]]
        .forEach(([a, b, d, cs], i) => P.push({ kind: 'burst', x: a, y: b, d, cs, n: 54, q: R(0, 6), at: .1 + i * .42, life: 1.7 }));
      parts = P;
      t0 = performance.now(); end = Math.max(...P.map(p => p.at + p.life));
      id = requestAnimationFrame(draw);
    },
  };
})();
