/* ============ core: maths, easing, tweens, timers, colour ============ */
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; };

const E = {
  lin: t => t,
  in: t => t * t * t,
  out: t => 1 - (1 - t) ** 3,
  io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  ioq: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
  expo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t),
  ioexpo: t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2,
  back: t => { const s = 1.70158, u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; },
  back2: t => { const s = 2.6, u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u; },
  inback: t => { const s = 1.5; return (s + 1) * t * t * t - s * t * t; },
  el: t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * sin((t * 8 - .75) * TAU / 3) + 1,
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
};

/* the part of the stage that is really visible (more than 1600 x 1000 when the screen has another shape) */
const VIS = { x0: 0, y0: 0, x1: 1600, y1: 1000 };

/* scene clock: everything (tweens, timers, springs) runs on T, so a hidden tab simply pauses */
let T = 0, epoch = 0;
const TWEENS = new Set(), TIMERS = new Set();

/* tween numeric props; a tween that starts later wins over an older one on the same prop */
function tw(o, to, d = .5, e = E.out, delay = 0) {
  const w = { o, to: { ...to }, from: null, d, e, t: -delay, end: null };
  TWEENS.add(w);
  w.done = new Promise(r => w.end = r);
  return w;
}
function stepTweens(dt) {
  for (const w of TWEENS) {
    w.t += dt;
    if (w.t < 0) continue;
    if (!w.from) {
      w.from = {};
      for (const k in w.to) w.from[k] = w.o[k];
      for (const v of TWEENS) if (v !== w && v.o === w.o && v.from) for (const k in w.to) delete v.to[k];
    }
    const q = w.d ? clamp(w.t / w.d) : 1, f = w.e(q);
    for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * f;
    if (q >= 1) { TWEENS.delete(w); w.end(); }
  }
}
const killTweens = o => { for (const w of TWEENS) if (w.o === o) TWEENS.delete(w); };

/* after(s, fn) and wait(s) belong to the current slide; a slide change drops them */
function after(s, fn, keep) { const m = { at: T + s, fn, ep: keep ? -1 : epoch }; TIMERS.add(m); return m; }
const wait = s => { const ep = epoch; return new Promise(r => after(s, () => ep === epoch && r())); };
function stepTimers() {
  for (const m of TIMERS) {
    if (m.ep !== -1 && m.ep !== epoch) { TIMERS.delete(m); continue; }
    if (T >= m.at) { TIMERS.delete(m); m.fn(); }
  }
}

/* colour */
const RGB = new Map();
const rgb = h => {
  let v = RGB.get(h);
  if (!v) { v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); RGB.set(h, v); }
  return v;
};
const mix = (a, b, t) => {
  if (t <= 0) return a; if (t >= 1) return b;
  const p = rgb(a), q = rgb(b);
  return '#' + [0, 1, 2].map(i => Math.round(lerp(p[i], q[i], t)).toString(16).padStart(2, '0')).join('');
};
const alpha = (h, a) => { const p = rgb(h); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; };

/* the deck's palette: muted, warm, never neon */
const C = {
  ink: '#35304E', ink2: '#4B4569', paper: '#FCF7ED', cream: '#F4E8D3', sand: '#E5D1B0',
  teal: '#5F9F9A', tealD: '#2F6A6C', tealM: '#4C8B88', tealL: '#ABD3CA',
  mus: '#E3B55E', musD: '#BE8D3D', musM: '#D3A24C', musL: '#F4DA9C',
  cor: '#DB8067', corD: '#B45C46', corL: '#F4C3AE',
  plum: '#7E6A9E', plumD: '#544573', plumM: '#6B588A', plumL: '#CFC1E4',
  sage: '#92B085', sageD: '#577A57', sageM: '#7B9B71', sageL: '#CFE0C0',
  blue: '#6D8FBD', blueD: '#3F5D8F', blueM: '#5877A6', blueL: '#C4D6EE',
  rose: '#CE8F9C', roseD: '#A2606F', roseL: '#F0CED3',
  green: '#2F7A57', red: '#D3483F', white: '#FFFFFF'
};
