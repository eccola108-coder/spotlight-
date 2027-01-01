/* Something small happens once when a sentence is ready: steam of the samovar, snow, petals, paper flags, honey, sparks, hearts. Then all is still. */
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
      if (p.kind === 'flake') {                                     // petals and bits of paper
        g.save();
        g.globalAlpha = Math.min(1, a * 3, (1 - u) * 4);
        g.translate((p.x + Math.sin(a * 1.4 + p.q) * .025 + p.vx * a) * w, (p.y + p.vy * a) * h);
        g.rotate(p.q + a * p.vr);
        g.scale(1, .3 + .7 * Math.abs(Math.cos(a * 2.1 + p.q)));
        g.fillStyle = p.c;
        g.beginPath();
        if (p.petal) { g.ellipse(0, 0, p.r * k, p.r * .72 * k, 0, 0, 7); g.fill(); } else g.fillRect(-p.r * k, -p.r * .6 * k, 2 * p.r * k, 1.2 * p.r * k);
        g.restore();
      } else if (p.kind === 'snow') {
        g.globalAlpha = Math.min(1, a * 3, (1 - u) * 4) * .95;
        g.fillStyle = '#fff';
        g.beginPath(); g.arc((p.x + Math.sin(a * 1.2 + p.q) * .02) * w, (p.y + p.vy * a) * h, p.r * k, 0, 7); g.fill();
      } else if (p.kind === 'drop') {                               // honey
        const r = p.r * k, x = p.x * w, y = (p.y + p.vy * a * a) * h;
        g.globalAlpha = Math.min(1, a * 4, (1 - u) * 5) * .95;
        g.fillStyle = p.c;
        g.beginPath(); g.moveTo(x, y - r * 2.1); g.bezierCurveTo(x + r * .3, y - r * 1.1, x + r, y - r * .7, x + r, y); g.arc(x, y, r, 0, Math.PI); g.bezierCurveTo(x - r, y - r * .7, x - r * .3, y - r * 1.1, x, y - r * 2.1); g.fill();
        g.fillStyle = 'rgba(255,250,225,.85)'; g.beginPath(); g.ellipse(x - r * .35, y - r * .1, r * .18, r * .34, .3, 0, 7); g.fill();
      } else if (p.kind === 'heart') {
        const r = p.r * k, x = p.x * w + Math.sin(a * 1.6 + p.q) * 14 * k, y = (p.y - p.d * u) * h;
        g.save(); g.globalAlpha = Math.min(1, a * 4, (1 - u) * 4) * .95; g.translate(x, y); g.rotate(Math.sin(a * 1.3 + p.q) * .2);
        g.fillStyle = p.c;
        g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.5, -r * .1, -r * .95, -r * 1.15, 0, -r * .4); g.bezierCurveTo(r * .95, -r * 1.15, r * 1.5, -r * .1, 0, r); g.fill();
        g.restore();
      } else if (p.kind === 'ring') {                               // light of the sun
        const e = 1 - Math.pow(1 - u, 2);
        g.globalAlpha = (1 - u) * .8;
        g.strokeStyle = '#fff3c4'; g.lineWidth = (7 - 5 * u) * k;
        g.beginPath(); g.arc(p.x * w, p.y * h, (p.s + p.d * e) * k, 0, 7); g.stroke();
      } else if (p.kind === 'rise') {                               // warm sparks go up
        g.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.15)) * .95;
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x * w + Math.sin(a * 2 + p.q) * 14 * k, (p.y - p.d * u) * h, p.r * (1 - u * .5) * k, 0, 7); g.fill();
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
    go(kind, f = [.5, .5], at = []) {
      stop();
      if (calm) return;
      const P = [];
      // places in the picture (1300 x 1480) -> places in the window, which shows only a part of it
      const z = Math.max(cv.width / 1300, cv.height / 1480), on = (v, side, all, q) => (v * side * z - (side * z - all) * q) / all;
      const spot = at.map(([x, y]) => [on(x, 1300, cv.width, f[0]), on(y, 1480, cv.height, f[1])]);
      if (kind === 'petals') for (let i = 0; i < 44; i++) P.push({ kind: 'flake', petal: true, x: R(0, 1.02), y: R(-.25, .55), vx: R(-.05, .02), vy: R(.08, .16), vr: R(-1.5, 1.5), q: R(0, 6), r: R(7, 12), c: ['#fffafa', '#ffe9ec', '#fbe3a0', '#f9ccd8'][i % 4], at: R(0, 1.3), life: R(3.2, 4.8) });
      if (kind === 'paper') for (let i = 0; i < 46; i++) P.push({ kind: 'flake', x: R(0, 1), y: R(-.3, .35), vx: R(-.03, .03), vy: R(.12, .2), vr: R(-2, 2), q: R(0, 6), r: R(7, 11), c: ['#b8323a', '#2f7f7a', '#e8b24a', '#fff6e2', '#35599a'][i % 5], at: R(0, 1.2), life: R(2.8, 4.2) });
      if (kind === 'snow') for (let i = 0; i < 70; i++) P.push({ kind: 'snow', x: R(0, 1), y: R(-.3, .6), vy: R(.07, .15), q: R(0, 6), r: R(3, 7.5), at: R(0, 1.2), life: R(3, 4.6) });
      if (kind === 'honey') for (let i = 0; i < 16; i++) P.push({ kind: 'drop', x: R(.06, .94), y: R(-.02, .2), vy: R(.1, .2), r: R(8, 15), c: ['#f0a92e', '#e7931f', '#f6c04a'][i % 3], at: R(0, 1.3), life: R(1.8, 2.5) });
      if (kind === 'hearts') for (let i = 0; i < 18; i++) P.push({ kind: 'heart', x: R(.1, .9), y: R(.5, .95), d: R(.35, .7), q: R(0, 6), r: R(11, 20), c: ['#c23a44', '#d9626b', '#f3b9bd'][i % 3], at: R(0, 1.6), life: R(2.6, 4) });
      if (kind === 'sparks') {
        for (let i = 0; i < 4; i++) P.push({ kind: 'ring', x: spot[0][0], y: spot[0][1], s: 120, d: 260, at: i * .45, life: 1.9 });
        for (let i = 0; i < 30; i++) P.push({ kind: 'rise', x: R(.08, .92), y: R(.5, 1), d: R(.3, .7), q: R(0, 6), r: R(3, 6), c: ['#fff6cf', '#ffe08a', '#ffc95a'][i % 3], at: R(0, 1.6), life: R(2.2, 3.4) });
      }
      if (kind === 'embers') for (let i = 0; i < 46; i++) P.push({ kind: 'rise', x: R(.14, .86), y: R(.6, .85), d: R(.35, .7), q: R(0, 6), r: R(2.5, 5.5), c: ['#fff0bd', '#ffd367', '#ffa04a'][i % 3], at: R(0, 1.6), life: R(2.4, 3.8) });
      if (kind === 'steam') for (let i = 0; i < 30; i++) { const s = spot[i % spot.length]; P.push({ kind: 'steam', x: s[0] + R(-.03, .03), y: s[1], q: R(0, 6), at: i * .14, life: R(2, 2.8) }); }
      parts = P;
      t0 = performance.now(); end = Math.max(...P.map(p => p.at + p.life));
      id = requestAnimationFrame(draw);
    },
  };
})();
