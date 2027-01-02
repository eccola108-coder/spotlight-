/* the cast and small drawing helpers, shared with exercise 9a */
const wave = (t, a, b) => clamp((t - a) / (b - a), 0, 1);           // 0..1 between two moments
const SCENES = {};
const stripes = (c, T, w) => [.28, .5, .72].map(k => `<path d="M${-w - 1} ${-T * k}Q0 ${-T * k + 7} ${w + 1} ${-T * k}" fill="none" stroke="${c}" stroke-width="8"/>`).join('');
const buttons = (c, T = 84) => [.3, .5, .7].map(k => `<circle cx="0" cy="${-T * k}" r="4" fill="${c}"/>`).join('');
const dots = (c, T, w) => [[-.5, .2], [.4, .3], [-.1, .46], [.6, .58], [-.6, .6], [.1, .76], [-.45, .88]].map(q => `<circle cx="${R(q[0] * w)}" cy="${R(-T * q[1])}" r="5" fill="${c}"/>`).join('');
const heart = c => `<path d="M0-44C-9-56-22-44 0-28 22-44 9-56 0-44Z" fill="${c}"/>`;
const apron = (T, w, c = '#f4ead9') => `<path fill="${c}" d="M-20${-T + 14}L20${-T + 14} 24-24 ${w + 1}-18 ${w + 6} 22-${w + 6} 22-${w + 1}-18-24-24Z"/><path d="M-20${-T + 14}L-26${-T}M20${-T + 14}L26${-T}" stroke="${c}" stroke-width="5"/><path d="M-14-30Q0-22 14-30" fill="none" stroke="#d7c6ac" stroke-width="4"/>`;
const scarf = (c, T) => `<path d="M14${-T + 2}L22${-T + 46} 38${-T + 42} 26${-T - 2}Z" fill="${shade(c, -.14)}"/><path d="M-27${-T - 6}Q0${-T + 16} 27${-T - 6}" fill="none" stroke="${c}" stroke-width="17" stroke-linecap="round"/>`;
const bobble = (c, c2) => `<path fill="${c}" d="M-53-20C-58-64-32-88 0-88S58-64 53-20Q0-40-53-20Z"/><path fill="${c2}" d="M-58-12Q0-38 58-12L57-33Q0-60-57-33Z"/><circle cx="0" cy="-92" r="15" fill="${c2}"/><path d="M-30-62Q-18-76 2-78" class="hl"/>`;
const band = c => `<path d="M-53-20C-48-66 48-66 53-20" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;
const GLASSES = `<g fill="none" stroke="#6b5870" stroke-width="3.6"><circle cx="-18" cy="4" r="13.5"/><circle cx="18" cy="4" r="13.5"/><path d="M-4.5 3Q0 0 4.5 3M-31.5 2L-44-1M31.5 2L44-1"/></g>`;
const STRAW = `<ellipse cx="0" cy="-36" rx="88" ry="17" fill="#c9a468"/><path fill="#e3c48a" d="M-88-38C-60-56 60-56 88-38 60-28-60-28-88-38Z"/><path fill="#e8cd98" d="M-46-42C-46-84-30-96 0-96S46-84 46-42Q0-30-46-42Z"/><path fill="#b9756f" d="M-46-42L-46-56Q0-42 46-56L46-42Q0-30-46-42Z"/>`;

/* the same family and friends in the whole film; clothes change with the scene */
const WHO = {
  lena: { s: 1.12, skin: '#f3cbad', hair: '#9a5a3c', hs: 'pony' },
  max: { s: 1.12, skin: '#eebd98', hair: '#4f3c3a', hs: 'spiky' },
  kai: { s: 1.12, skin: '#c98f68', hair: '#3f3236', hs: 'curly' },
  ann: { s: 1.12, skin: '#e8b48e', hair: '#3e3340', hs: 'bob' },
  mia: { s: 1.12, skin: '#f5d0b2', hair: '#d6a35f', hs: 'tails' },
  mum: { leg: 126, torso: 108, sw: 40, ww: 36, armU: 60, armL: 58, armW: 23, legW: 28, skin: '#f2cbb0', hair: '#8a5a44', hs: 'long' },
  dad: { leg: 132, torso: 116, sw: 47, ww: 40, armU: 64, armL: 62, armW: 27, legW: 32, skin: '#eebf9c', hair: '#5d463f', hs: 'dad' },
  gran: { leg: 116, torso: 106, sw: 41, ww: 40, armU: 58, armL: 56, armW: 24, legW: 28, skin: '#f0cbb0', hair: '#cfc6cb', hs: 'bun' }
};
const dress = (k, o) => ({ ...WHO[k], ...o });
/* a walk cycle: w = phase, a = length of the step */
const step = (w, a = 22) => { const s = Math.sin(w), c = Math.cos(w); return { py: -Math.abs(c) * 5, fl: [-12 + s * a, -Math.max(0, c) * 14], fr: [12 - s * a, -Math.max(0, -c) * 14] }; };
/* little rays of joy round a head */
const rays = svg => { const g = el('g', { opacity: 0 }, svg); g.innerHTML = [-62, -38, -14, 14, 38, 62].map(a => `<path d="M0-98V-122" transform="rotate(${a})" stroke="#f6dca2" stroke-width="8" stroke-linecap="round"/>`).join(''); return g; };
/* paper bits that fall: analytic, so any frame can be drawn */
function bits(svg, n, seed, cols, box) {
  const r = seeded(seed), g = el('g', {}, svg);
  const a = [...Array(n)].map((_, i) => ({ x: box[0] + r() * box[2], v: 90 + r() * 110, d: r() * 1.6, w: r() * 6, e: el('rect', { x: -7, y: -4.5, width: 14, height: 9, rx: 2, fill: cols[i % cols.length], opacity: 0 }, g) }));
  return t => a.forEach(p => { const u = t - p.d, y = box[1] + u * p.v; at(p.e, u > 0 && y < box[3] ? { opacity: 1, transform: tr(p.x + Math.sin(u * 2 + p.w) * 26, y, u * 190 + p.w * 60, 1, R(Math.cos(u * 5 + p.w))) } : { opacity: 0 }); });
}
/* snow: falls only while the film is running */
function snowfall(svg, n, seed, y0, y1) {
  const r = seeded(seed), g = el('g', {}, svg);
  const a = [...Array(n)].map(() => ({ x: r() * 2400 - 400, y: r(), v: .07 + r() * .06, s: 3 + r() * 4.5, e: el('circle', { r: 1, fill: '#fffaf2', opacity: .9 }, g) }));
  a.forEach(p => at(p.e, { r: R(p.s) }));
  return t => a.forEach(p => { const u = (p.y + t * p.v) % 1; at(p.e, { cx: R(p.x + Math.sin(t * .9 + p.y * 20) * 22), cy: R(lerp(y0, y1, u)) }); });
}
/* bulbs on a wire between two points */
const along = (A, B, sag, t) => { const u = 1 - t, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2 + sag * 2; return [u * u * A[0] + 2 * u * t * mx + t * t * B[0], u * u * A[1] + 2 * u * t * my + t * t * B[1]]; };
const BULB = ['#f2c879', '#e59a8d', '#9cc3b0', '#a9b8e2', '#d9a3c6'];
function garland(svg, n, size = 1) {
  const wire = el('path', { fill: 'none', stroke: '#6b5a72', 'stroke-width': 4 * size }, svg);
  const b = [...Array(n)].map((_, i) => { const g = el('g', {}, svg), c = BULB[i % 5]; return { g, halo: grp(g, `<circle cy="16" r="40" fill="url(#glow)"/>`, { opacity: 0 }), off: grp(g, `<path d="M-5-3H5V7H-5Z" fill="#6b5a72"/><path d="M-9 8C-13 22-5 30 0 30S13 22 9 8Z" fill="${shade(c, -.38)}"/>`), on: grp(g, `<path d="M-9 8C-13 22-5 30 0 30S13 22 9 8Z" fill="${shade(c, .2)}"/><path d="M-4 14Q-6 20-2 25" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`, { opacity: 0 }) }; });
  return (A, B, sag, lit, now = 0) => {
    at(wire, { d: `M${R(A[0])} ${R(A[1])}Q${R((A[0] + B[0]) / 2)} ${R((A[1] + B[1]) / 2 + sag * 2)} ${R(B[0])} ${R(B[1])}` });
    b.forEach((q, i) => { const p = along(A, B, sag, (i + .5) / n), o = clamp(lit * n - i, 0, 1); at(q.g, { transform: tr(p[0], p[1], 0, size) }); at(q.on, { opacity: R(o * 10) / 10 }); at(q.halo, { opacity: R(o * (.75 + .25 * Math.sin(now * 3 + i * 2)) * 10) / 10 }); });
  };
}
function xmas(x, y, s, n = 4) {
  let t = `<path d="M-15 0H15V-40H-15Z" fill="#7d5c58"/>`;
  for (let i = 0; i < n; i++) { const w = 136 - i * (96 / (n - 1)) - 4, b = -28 - i * 74, h = 118; t += `<path fill="${['#4f7f72', '#568979', '#5e9382', '#689d8b', '#72a795'][i]}" d="M0 ${b - h}C${w * .3} ${b - h * .5} ${w * .7} ${b - h * .18} ${w} ${b}Q${w * .8} ${b + 15} ${w * .58} ${b + 3}Q${w * .36} ${b + 19} ${w * .14} ${b + 6}Q${-w * .1} ${b + 21} ${-w * .34} ${b + 5}Q${-w * .6} ${b + 18} ${-w} ${b}C${-w * .7} ${b - h * .18} ${-w * .3} ${b - h * .5} 0 ${b - h}Z"/><path fill="#3d3552" opacity=".13" d="M0 ${b - h}C${w * .3} ${b - h * .5} ${w * .7} ${b - h * .18} ${w} ${b}Q${w * .8} ${b + 15} ${w * .58} ${b + 3}Q${w * .36} ${b + 19} ${w * .14} ${b + 6}C${w * .34} ${b - h * .3} ${w * .2} ${b - h * .6} 0 ${b - h}Z"/>`; }
  return `<g transform="translate(${x} ${y}) scale(${s})">${t}</g>`;
}
const STAR = (x, y, s, c, extra = '') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-30L8.5-10.5 29-9 13.5 4.8 18.2 25 0 14.2-18.2 25-13.5 4.8-29-9-8.5-10.5Z" fill="${c}" stroke="${c}" stroke-width="5" stroke-linejoin="round" ${extra}/>`;
/* lights of a Christmas tree: [x, y, colour, size], in tree units (see xmas) */
const TREELIGHTS = [[-96, -44], [-36, -40], [34, -42], [100, -44], [-66, -96], [0, -100], [64, -98], [-52, -150], [18, -158], [52, -146], [-24, -208], [28, -214], [0, -262], [-34, -250], [6, -316]];
function treeLights(svg, x, y, s) {
  const g = el('g', { transform: tr(x, y, 0, s) }, svg);
  const b = TREELIGHTS.map((p, i) => { const c = BULB[(i * 2) % 5], q = el('g', { transform: tr(p[0], p[1]) }, g); return { off: grp(q, `<circle r="10.5" fill="${shade(c, -.25)}"/>`), on: grp(q, `<circle r="34" fill="url(#glow)"/><circle r="11" fill="${shade(c, .28)}"/><circle cx="-3.5" cy="-3.5" r="3" fill="#fff" opacity=".85"/>`, { opacity: 0 }) }; });
  return (lit, now = 0) => b.forEach((q, i) => at(q.on, { opacity: R(clamp(lit * b.length - i, 0, 1) * (.8 + .2 * Math.sin(now * 2.4 + i * 1.7)) * 10) / 10 }));
}
