/* Something small happens once when a sentence is ready: petals, sprinkles, the rings of the bells, soap bubbles, sparks of candles, steam, rolling eggs. Then all is still. */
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
      } else if (p.kind === 'sprinkle') {                           // coloured sugar
        g.save();
        g.globalAlpha = Math.min(1, a * 5, (1 - u) * 4);
        g.translate((p.x + p.vx * a) * w, (p.y + p.vy * a + .05 * a * a) * h);
        g.rotate(p.q + a * p.vr);
        g.strokeStyle = p.c; g.lineWidth = p.r * k; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-p.r * .9 * k, 0); g.lineTo(p.r * .9 * k, 0); g.stroke();
        g.restore();
      } else if (p.kind === 'ring') {                               // the sound of a bell
        const e = 1 - Math.pow(1 - u, 2);
        g.globalAlpha = (1 - u) * .8;
        g.strokeStyle = '#fff3c4'; g.lineWidth = (7 - 5 * u) * k;
        g.beginPath(); g.arc(p.x * w, p.y * h, (24 + p.d * e) * k, 0, 7); g.stroke();
      } else if (p.kind === 'egg') {                                // painted eggs roll by
        const r = p.r * k, x = (p.x + p.vx * a) * w, y = p.y * h - Math.abs(Math.sin(a * 3.2 + p.q)) * 26 * k * (1 - u * .7);
        g.save(); g.globalAlpha = Math.min(1, a * 5, (1 - u) * 6); g.translate(x, y); g.rotate(p.vx * a * w / r);
        g.beginPath(); g.moveTo(0, -r * 1.32); g.bezierCurveTo(r * .7, -r * 1.32, r, -r * .3, r, r * .18); g.bezierCurveTo(r, r * .72, r * .55, r, 0, r); g.bezierCurveTo(-r * .55, r, -r, r * .72, -r, r * .18); g.bezierCurveTo(-r, -r * .3, -r * .7, -r * 1.32, 0, -r * 1.32);
        g.fillStyle = p.c; g.fill(); g.clip();
        g.strokeStyle = '#fffaf0'; g.lineWidth = r * .2;
        g.beginPath(); for (let q = -6; q <= 6; q++) g.lineTo(q * r / 5, r * (.02 + (q % 2 ? .16 : -.16))); g.stroke();
        g.fillStyle = '#fffaf0';
        for (let q = -2; q <= 2; q++) for (const z of [-.62, .6]) { g.beginPath(); g.arc(q * r * .42, r * z, r * .1, 0, 7); g.fill(); }
        g.restore();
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
      } else if (p.kind === 'steam') {
        g.globalAlpha = .24 * Math.sin(Math.PI * u);
        const r = (22 + 60 * u) * k, x = p.x * w + Math.sin(a * 1.1 + p.q) * 16 * k, y = p.y * h - 190 * u * k;
        const s = g.createRadialGradient(x, y, 0, x, y, r);
        s.addColorStop(0, '#fffdf4'); s.addColorStop(1, 'rgba(255,253,244,0)');
        g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
    g.globalAlpha = 1;
    if (t < end) id = requestAnimationFrame(draw); else stop();
  };
  return {
    stop,
    size(w, h, d) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); k = d; },
    go(kind, f = [.5, .5]) {
      stop();
      if (calm) return;
      const P = [];
      if (kind === 'petals') for (let i = 0; i < 44; i++) P.push({ kind: 'flake', petal: true, x: R(0, 1.02), y: R(-.25, .55), vx: R(-.05, .02), vy: R(.08, .16), vr: R(-1.5, 1.5), q: R(0, 6), r: R(7, 12), c: ['#fffafa', '#ffe9ec', '#f9ccd8', '#fff3ee'][i % 4], at: R(0, 1.3), life: R(3.2, 4.8) });
      if (kind === 'sprinkles') for (let i = 0; i < 70; i++) P.push({ kind: 'sprinkle', x: R(0, 1), y: R(-.2, .25), vx: R(-.02, .02), vy: R(.2, .34), vr: R(-3, 3), q: R(0, 6), r: R(6, 9), c: ['#d8434a', '#4b86c6', '#f4c443', '#67a853', '#ee94ae', '#f08c42'][i % 6], at: R(0, 1.1), life: R(2, 3) });
      // the mouths of three bells, in parts of the picture (1300 x 1480), then in parts of the window
      const z = Math.max(cv.width / 1300, cv.height / 1480), on = (v, side, all, q) => (v * side * z - (side * z - all) * q) / all;
      const bell = [[.287, .4, 230], [.545, .335, 170], [.647, .285, 120]].map(([x, y, d]) => ({ x: on(x, 1300, cv.width, f[0]), y: on(y, 1480, cv.height, f[1]), d }));
      if (kind === 'rings') for (let i = 0; i < 12; i++) P.push({ kind: 'ring', ...bell[i % 3], at: i * .28, life: 1.5 });
      if (kind === 'eggs') for (let i = 0; i < 9; i++) P.push({ kind: 'egg', x: R(-.16, -.06), y: .955 - .03 * (i % 3), vx: R(.24, .4), q: R(0, 3), r: R(20, 27), c: ['#c8323a', '#3f78b5', '#e8a93c', '#5d9a4a', '#8f62ad'][i % 5], at: i * .3, life: 3.9 });
      if (kind === 'embers') for (let i = 0; i < 46; i++) P.push({ kind: 'rise', x: R(.08, .92), y: R(.75, 1.02), d: R(.35, .8), q: R(0, 6), r: R(2.5, 5.5), c: ['#fff0bd', '#ffd367', '#ffb04a'][i % 3], at: R(0, 1.6), life: R(2.4, 3.8) });
      if (kind === 'bubbles') for (let i = 0; i < 26; i++) P.push({ kind: 'bubble', x: R(.05, .75), y: R(.7, .95), vx: R(-.01, .05), d: R(.4, .85), q: R(0, 6), r: R(9, 30), at: R(0, 1.6), life: R(2.6, 4) });
      if (kind === 'steam') for (let i = 0; i < 34; i++) P.push({ kind: 'steam', x: [.3, .5, .72][i % 3] + R(-.05, .05), y: .84 + R(-.03, .02), q: R(0, 6), at: i * .14, life: R(2, 2.8) });
      parts = P;
      t0 = performance.now(); end = Math.max(...P.map(p => p.at + p.life));
      id = requestAnimationFrame(draw);
    },
  };
})();
