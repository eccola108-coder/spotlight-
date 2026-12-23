/* ------------------------------------------------------------------
   The theatre, the magnifying glass and what each child does when found
------------------------------------------------------------------- */
const CX = i => 190 + 305 * i, FEET = 890, KS = 1.01;       // columns A-E, the floor line, size of the children
const CAST = [JORDAN, MARTA, ANDY, CHRIS, POLLY];
const DRAPE = `<linearGradient id="fold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="64" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#7f434f"/><stop offset=".28" stop-color="#a35f69"/><stop offset=".5" stop-color="#b37079"/><stop offset=".78" stop-color="#97535e"/><stop offset="1" stop-color="#7f434f"/></linearGradient>` +
  `<linearGradient id="foldn" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="21" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#7f434f"/><stop offset=".5" stop-color="#ad6872"/><stop offset="1" stop-color="#7f434f"/></linearGradient>` +
  `<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9db4b8"/><stop offset="1" stop-color="#b9cbc9"/></linearGradient><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2a081"/><stop offset="1" stop-color="#d3b595"/></linearGradient>`;
const mix = u => `rgb(${[[104, 78], [80, 58], [97, 75]].map(([a, b]) => Math.round(lerp(a, b, u))).join()})`;
/* the still picture behind the children */
function theatre(pool = [0, 1, 2, 3, 4].map(CX), front = true) {
  let s = `<rect x="-2400" y="0" width="6400" height="806" fill="url(#wall)"/>`;
  // quiet panels along the bottom of the wall
  for (let i = 0; i < 5; i++) s += `<rect x="${CX(i) - 134}" y="566" width="268" height="190" rx="14" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-width="3" stroke-opacity=".26"/>`;
  s += `<rect x="-2400" y="530" width="6400" height="10" fill="#cddad8" opacity=".5"/>`;
  s += `<rect x="-2400" y="786" width="6400" height="22" fill="#8ea6aa"/><rect x="-2400" y="786" width="6400" height="5" fill="#cddad8"/>`;
  s += `<rect x="-2400" y="806" width="6400" height="150" fill="url(#floor)"/>`;
  let d = ''; for (let x = -3200; x <= 4800; x += 160) d += `M${R(800 + (x - 800) * .72)} 806L${x} 956`;
  s += `<path d="${d}" stroke="#ad8b6d" stroke-width="3" opacity=".55"/>`;
  s += pool.map(x => `<ellipse cx="${x}" cy="${FEET + 4}" rx="134" ry="34" fill="#fff3dc" opacity=".3"/>`).join('');
  // the edge of the stage
  s += `<rect x="-2400" y="952" width="6400" height="3000" fill="#5d4557"/><rect x="-2400" y="952" width="6400" height="9" fill="#8a6a78"/>`;
  for (let x = -2320; x < 4000; x += 160) s += `<path d="M${x - 24} 953Q${x} 925 ${x + 24} 953Z" fill="#76596a"/><ellipse cx="${x}" cy="952" rx="17" ry="4" fill="#f6dfa6"/>`;
  // the audience: seen when the tablet stands upright
  for (let r = 0; r < 8; r++) {
    const y = 1130 + r * 190, rnd = rng(r + 3); let p = `M-1300 ${y + 330}L-1300 ${y + 118}`;
    for (let x = -1300 + (r % 2) * 85; x < 2900; x += 170) { const w = 33 + rnd() * 9, h = y + rnd() * 26; p += `Q${x + 14} ${y + 84} ${x + 62} ${y + 76}L${x + 62} ${R(h + 50)}A${R(w)} ${R(w * 1.12)} 0 1 1 ${x + 108} ${R(h + 50)}L${x + 108} ${y + 76}Q${x + 156} ${y + 84} ${x + 170} ${y + 118}`; }
    s += `<path d="${p}L2900 ${y + 330}Z" fill="${mix(r / 7)}"/>`;
  }
  return s + (front ? wings() : '');
}
/* side drapes and the swag: they hang in front of the curtain */
function wings() {
  let s = `<rect x="-900" y="-1300" width="3400" height="1300" fill="url(#fold)"/><rect x="-900" y="-20" width="904" height="968" fill="url(#fold)"/><rect x="1596" y="-20" width="904" height="968" fill="url(#fold)"/><rect x="0" y="0" width="62" height="948" fill="url(#foldn)"/><rect x="1538" y="0" width="62" height="948" fill="url(#foldn)"/><path d="M62 0L62 948M1538 0L1538 948" stroke="#6d3a46" stroke-width="3" opacity=".6"/>`;
  s += `<g>${Array.from({ length: 15 }, (_, i) => { const x = -910 + i * 228; return `<path d="M${x} -30L${x + 228} -30L${x + 228} 14Q${x + 114} 106 ${x} 14Z" fill="#a35f69"/><path d="M${x + 36} -30Q${x + 60} 38 ${x + 114} 58M${x + 192} -30Q${x + 168} 38 ${x + 114} 58M${x + 80} -30Q${x + 92} 20 ${x + 114} 34M${x + 148} -30Q${x + 136} 20 ${x + 114} 34" stroke="#8b4c58" stroke-width="3" opacity=".35" fill="none"/><path d="M${x + 30} -30Q${x + 56} 34 ${x + 114} 52Q${x + 172} 34 ${x + 198} -30" fill="none" stroke="#8b4c58" stroke-width="4" opacity=".7"/><path d="M${x} 14Q${x + 114} 106 ${x + 228} 14" fill="none" stroke="#d0a564" stroke-width="7"/>`; }).join('')}</g>`;
  return s;
}
const svgLayer = (parent, html = '', cls = '') => { const s = el('svg', { viewBox: '0 0 1600 1000', class: cls }, parent); if (html) s.innerHTML = html; return s; };

/* ---------- the magnifying glass: a real one, it enlarges what is under it ---------- */
class Lens {
  constructor(parent, size, zoom) {
    this.size = size; this.zoom = zoom; this.x = 0; this.y = 0;
    this.el = div('lens', parent, `<div class="glass"></div>`); this.el.style.width = this.el.style.height = size + 'px';
    this.svg = el('svg', { width: size, height: size }, this.el.firstChild);
    const r = size / 2, k = Math.SQRT1_2, a = r + (r + 6) * k, b = r + (r + 104) * k;
    this.el.insertAdjacentHTML('beforeend', `<svg class="rim" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="M${R(a)} ${R(a)}L${R(b)} ${R(b)}" stroke="#4a3f63" stroke-width="32" stroke-linecap="round"/><path d="M${R(a + 16)} ${R(a + 6)}L${R(b)} ${R(b - 10)}" stroke="#7b6c9c" stroke-width="6" stroke-linecap="round"/><path d="M${R(a - 4)} ${R(a - 4)}L${R(a + 14)} ${R(a + 14)}" stroke="#c99d58" stroke-width="36"/>` +
      `<circle cx="${r}" cy="${r}" r="${r - 1}" fill="none" stroke="#a67c3d" stroke-width="16"/><circle cx="${r}" cy="${r}" r="${r + 1}" fill="none" stroke="#dcb672" stroke-width="8"/><path d="M${R(r * .3)} ${R(r * .72)}A${R(r * .76)} ${R(r * .76)} 0 0 1 ${R(r * .78)} ${R(r * .28)}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"/></svg><div class="mark"></div>`);
    this.mark = this.el.querySelector('.mark');
  }
  fill(html, node) { this.svg.innerHTML = html; if (node) this.svg.appendChild(node.cloneNode(true)); }
  put(x, y, off = 0) { // off: the glass lifts from the thing it shows
    this.x = x; this.y = y; this.off = off; const s = this.size, v = s / this.zoom;
    this.el.style.transform = `translate(${R(x - s / 2)}px,${R(y - s / 2 + off)}px)`;
    this.svg.setAttribute('viewBox', `${R(x - v / 2)} ${R(y - v / 2)} ${R(v)} ${R(v)}`);
  }
  show(v) { this.el.classList.toggle('show', v); }
  verdict(v) { this.mark.className = 'mark' + (v ? ' ' + v : ''); this.mark.innerHTML = v ? `<svg viewBox="0 0 24 24"><path d="${v === 'ok' ? 'M5.500 12.500L10.300 17.200 18.800 7.600' : 'M7 7L17 17M17 7L7 17'}"/></svg>` : ''; }
}

/* ---------- what every child does once, when their name is found ---------- */
const hop = (t, a, b, n, h) => t < a || t > b ? 0 : Math.abs(Math.sin((t - a) / (b - a) * Math.PI * n)) * h;
const env = (t, d) => kf(t, [[0, 0], [.35, 1], [d - .5, 1], [d, 0]]);
const ACT = [
  { dur: 2.9, pose(t, k) { // Jordan waves and hops, the feathers ripple
    const e = env(t, 2.9), h = hop(t, .35, 2.15, 3, 24);
    return { ph: t, sway: e, py: -h, fl: [-24, -h * .9], fr: [24, -h * .9], lift: h, hl: [-98 + Math.sin(t * 11) * 13 * e, -374 - 8 * e], wl: 172 + Math.sin(t * 11) * 17 * e, hr: kf(t, [[0, [78, -188]], [.4, [104, -250]], [2.3, [104, -250]], [2.8, [78, -188]]]), mouth: e > .3 ? 'open' : 'smile', tilt: Math.sin(t * 5.5) * 5 * e };
  } },
  { dur: 3, pose(t, k) { // Marta turns round, the boa flies
    const e = env(t, 3), u = clamp((t - .45) / 1.35, 0, 1), up = kf(t, [[0, 0], [.45, 1], [2.3, 1], [2.9, 0]]);
    return { ph: t, sway: t < 2.6 ? e : e * .5, turn: u > 0 && u < 1 ? Math.cos(io(u) * Math.PI * 4) || .02 : 1, hl: mix2([-62, -192], [-112, -372], up), hr: mix2([80, -188], [112, -372], up), gl: up > .4 ? 'open' : 'fist', gr: up > .4 ? 'open' : 'relax', wl: up > .4 ? 160 : -58, wr: up > .4 ? -160 : undefined, tl: up > .4 ? 1 : 0, tr: up > .4 ? -1 : 0, bl: up > .12 ? -1 : 1, br: up > .12 ? 1 : -1, eye: e > .5 ? 'happy' : 'open', py: -hop(t, .45, 1.8, 2, 9) };
  }, fx: { n: 6, html: i => `<path d="M0-15Q2-2 15 0Q2 2 0 15Q-2 2-15 0Q-2-2 0-15Z" fill="${['#f4dc9c', '#e6c8f0', '#fff'][i % 3]}"/>`, at: (t, i) => { const u = clamp((t - .5 - i * .16) / 1.2, 0, 1), a = -2.75 + i * .47; return [Math.cos(a) * (120 + 60 * u), -330 + Math.sin(a) * (130 + 60 * u), u * 90, Math.sin(u * Math.PI) * 1.25]; } } },
  { dur: 3.7, pose(t, k) { // Andy turns his clipboard over: a big tick
    const f = kf(t, [[.35, 1], [.6, .02], [.85, 1], [2.9, 1], [3.1, .02], [3.35, 1]]), back = t > .6 && t < 3.1, h = kf(t, [[0, 0], [.35, 1], [3.1, 1], [3.6, 0]]);
    at(k.mv.b1[0], { style: back ? 'display:none' : '' }); at(k.mv.b2[0], { style: back ? '' : 'display:none' });
    at(k.mv.tick[0], { 'stroke-dasharray': 70, 'stroke-dashoffset': R(kf(t, [[.95, 70], [1.4, 0]])) });
    return { board: [0, -6 * h, 0, f], hl: mix2([-41, -218], [-47, -204], h), hr: mix2([-22, -214], [47, -204], h), gr: h > .5 ? 'fist' : 'relax', wr: lerp(96, 120, h), tr: h > .5 ? -1 : 1, mouth: back ? 'open' : 'smile', brow: h, tilt: Math.sin(t * 4) * 4 * h, eye: t > 1.5 && t < 2.8 ? 'happy' : 'open' };
  } },
  { dur: 3.7, pose(t, k) { // Chris speaks on the radio, then lifts his helmet
    const s = kf(t, [[1.75, 0], [2.15, 1], [3, 1], [3.5, 0]]), up = kf(t, [[2.15, 0], [2.4, 1], [2.75, 1], [3, 0]]);
    return { mouth: t < 1.6 ? (Math.floor(t * 7) % 2 ? 'open' : 'soft') : 'open', hr: mix2([78, -184], [98, -386 - 20 * up], s), br: kf(t, [[1.9, -1], [2, 1], [3.2, 1], [3.3, -1]]) > 0 && s > .3 ? 1 : -1, gr: s > .5 ? 'fist' : 'relax', wr: s > .5 ? -170 : undefined, tr: s > .5 ? -1 : 0, hat: [2 * up, -17 * up, 7 * up], eye: up > .4 ? 'happy' : 'open', tilt: t < 1.6 ? -3 + Math.sin(t * 6) * 2 : 4 * s, brow: s };
  }, fx: { n: 3, html: i => `<path d="M${-18 - i * 13} ${-6 - i * 4}Q0 ${-30 - i * 17} ${18 + i * 13} ${-6 - i * 4}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`, at: (t, i) => [-64, -392, 0, 1, t < 1.7 ? clamp(Math.sin((t * 2.6 - i * .28) * Math.PI), 0, 1) : 0] } },
  { dur: 3.3, pose(t, k) { // Polly rocks the teddy, the teddy waves
    const e = env(t, 3.3), s = Math.sin(t * 4.6) * e;
    return { ph: t, sway: e, lean: s * 4, ted: [s * 5, -10 * e + Math.abs(s) * -5, s * 9], paw: e * (-34 + Math.sin(t * 13) * 26), hl: [6 + s * 5, -214 - 8 * e - Math.abs(s) * 5], tilt: -3 + (8 + s * 3) * e, ly: .5 * e, lx: .4 * e, eye: e > .5 ? 'happy' : 'open', mouth: e > .5 ? 'open' : 'smile' };
  }, fx: { n: 4, html: i => HEART(0, 0, 1.5, ['#c9706c', '#d99a94', '#c9706c', '#e0b0aa'][i]), at: (t, i) => { const u = clamp((t - .4 - i * .42) / 1.5, 0, 1); return [66 + i * 14 + Math.sin(u * 7 + i) * 9, -330 - u * 130, Math.sin(u * 6 + i) * 14, Math.sin(u * Math.PI)]; } } }
];
/* one child on the stage, able to act */
class Actor {
  constructor(svg, i, x, y, s) {
    this.i = i; this.box = el('g', {}, svg); this.k = new Kid(this.box, Object.assign({}, CAST[i], { s })); this.k.set({ x, y }); this.t0 = null; this.no = null; this.s = s;
    const f = ACT[i].fx; if (f) { this.fg = el('g', { transform: tr(x, y, 0, s) }, svg); this.fx = Array.from({ length: f.n }, (_, j) => grp(this.fg, f.html(j), { opacity: 0 })); }
  }
  act(now) { this.t0 = now; this.no = null; }
  shake(now) { this.no = now; }
  tick(now, slow) {
    const k = this.k;
    if (this.t0 !== null) {
      const t = now - this.t0, A = ACT[this.i];
      if (t >= A.dur) { this.t0 = null; A.pose(A.dur, k); k.rest(); if (this.fx) this.fx.forEach(e => at(e, { opacity: 0 })); return; }
      k.set(Object.assign({}, k.p0, { x: k.p.x, y: k.p.y }, A.pose(t, k)), now);
      if (this.fx) this.fx.forEach((e, j) => { const [x, y, r, s, o] = A.fx.at(t, j); at(e, { transform: tr(x, y, r, Math.max(s, .01)), opacity: R(o === undefined ? (s > .02 ? 1 : 0) : o) }); });
    } else if (this.no !== null) {
      const t = now - this.no; if (t > 1) { this.no = null; k.rest(); return; }
      const e = Math.sin(t * Math.PI); k.set({ lx: Math.sin(t * 17) * 1.1 * e, tilt: k.p0.tilt + Math.sin(t * 17) * 3 * e, mouth: 'flat', brow: .7 * e }, now);
    } else if (slow) k.set({}, now);
  }
}
