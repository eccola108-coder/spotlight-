/* ------------------------------------------------------------------
   The cast and the seven scenes of the film (exercise 9a), the cover.
   bg() = still background; build(svg) draws the people and returns
   pose(t, now): t = seconds since the phrase was translated
   (0 = the still black-and-white frame, dur = the last frame).
------------------------------------------------------------------- */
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

/* 1. to be excited: the morning of a holiday ------------------------------------------- */
SCENES.excited = {
  dur: 7.6,
  bg() {
    let wall = ''; for (let x = -2400; x < 4000; x += 92) wall += `<path d="M${x} -1400H${x + 46}V648H${x}Z" fill="#dcb3ae" opacity=".55"/>`;
    let fl = ''; const r = seeded(9); for (let j = 0; j < 9; j++) { const y = 690 + j * 46; fl += `<path d="M-2400 ${y}H4000" stroke="#9a7068" stroke-width="3" opacity=".7"/>`; for (let x = -900 + r() * 200; x < 2500; x += 240 + r() * 160) fl += `<path d="M${R(x)} ${y}v46" stroke="#9a7068" stroke-width="3" opacity=".7"/>`; }
    const sk = grad(['#8fa9cf', '#c3cfe4', '#f4dccd']);
    return `<defs>${sk.def}</defs><rect x="-2400" y="-1400" width="6400" height="2050" fill="#d6a7a5"/>${wall}<rect x="-2400" y="640" width="6400" height="2800" fill="#b58a7c"/>${fl}<path d="M-2400 622H4000V648H-2400Z" fill="#f0dfd2"/>` +
      // window with a snowy town
      `<rect x="132" y="196" width="290" height="300" rx="10" fill="#f4e8dc"/><clipPath id="wn"><rect x="150" y="214" width="254" height="264" rx="4"/></clipPath><g clip-path="url(#wn)"><rect x="150" y="214" width="254" height="264" fill="url(#${sk.id})"/><circle cx="346" cy="272" r="26" fill="#fbe9c6"/><path d="M150 420Q210 372 270 408T404 392V480H150Z" fill="#dfe6f2"/>${[[192, 378, '#c9a3a2'], [296, 384, '#b9a5bf']].map(q => `<path d="M${q[0]} ${q[1]}h78v70h-78z" fill="${q[2]}"/><path d="M${q[0] - 10} ${q[1] + 4}l49-40 49 40z" fill="#f7f8fc"/><path d="M${q[0] + 16} ${q[1] + 18}h18v20h-18zM${q[0] + 44} ${q[1] + 18}h18v20h-18z" fill="#ffe3a0"/>`).join('')}<path d="M150 446Q250 424 404 448V480H150Z" fill="#f2f4fa"/></g><path d="M277 214V478M150 332H404" stroke="#f4e8dc" stroke-width="10"/><path d="M114 496H440V514H114Z" fill="#f7eee4"/>` +
      `<path d="M104 176H196C190 300 168 420 110 540 98 420 98 300 104 176Z" fill="#b9787f"/><path d="M450 176H358C364 300 386 420 444 540 456 420 456 300 450 176Z" fill="#b9787f"/><path d="M128 190C126 320 124 420 116 500M160 190C154 310 144 400 130 470M426 190C428 320 430 420 438 500M394 190C400 310 410 400 424 470" stroke="#9f626b" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/><path d="M84 172H470" stroke="#7d5c58" stroke-width="11" stroke-linecap="round"/>` +
      // shelf and calendar
      `<g transform="translate(0 62)"><path d="M1210 466H1500V482H1210Z" fill="#8a655f"/><path d="M1228 404h20v62h-20zM1252 392h17v74h-17zM1273 410h22v56h-22z" fill="#8296b8"/><path d="M1252 392h17v74h-17z" fill="#d9a767"/><path d="M1298 464l18-62 18 5-18 60z" fill="#8fb0a4"/><path d="M1386 466q-8-54 30-58t30 58z" fill="#c9868f"/><path d="M1404 408q-4-30 14-44 14 16 10 46" fill="#7fa48f"/><path d="M1422 410q12-32 36-34-4 28-26 40" fill="#6f9482"/></g>` +
      `<g transform="translate(0 52)"><rect x="1268" y="196" width="166" height="164" rx="12" fill="#fbf4ea"/><path d="M1268 208Q1268 196 1280 196H1422Q1434 196 1434 208V240H1268Z" fill="#b9605f"/><path d="M1308 184v26M1394 184v26" stroke="#7d5c58" stroke-width="9" stroke-linecap="round"/><text x="1351" y="334" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="92" fill="#3d3552">31</text></g>` +
      // rug, the back of the bed
      `<ellipse cx="800" cy="726" rx="470" ry="42" fill="#8fa3b8"/><ellipse cx="800" cy="724" rx="430" ry="34" fill="none" stroke="#dfe3ea" stroke-width="6" stroke-dasharray="3 20" stroke-linecap="round"/>` +
      `<path d="M470 700V470Q470 424 520 424H1080Q1130 424 1130 470V700Z" fill="#8a655f"/><path d="M500 690V478Q500 454 528 454H1072Q1100 454 1100 478V690Z" fill="#a67b70"/><path d="M600 454V690M700 454V690M800 454V690M900 454V690M1000 454V690" stroke="#8a655f" stroke-width="6" opacity=".55"/>`;
  },
  build(svg) {
    const gar = garland(svg, 21, .95);
    const pil = [[566, '#e8eaf3'], [1034, '#f3e3cf']].map(([x, c]) => ({ x, g: grp(svg, `<path d="M-74 0C-86-26-82-64-66-70-30-78 30-78 66-70 82-64 86-26 74 0 40 8-40 8-74 0Z" fill="${c}"/><path d="M-74 0C-86-26-60-22-20-18 30-14 70-20 80-34 82-20 78-8 74 0 40 8-40 8-74 0Z" fill="${shade(c, -.1)}"/>`) }));
    const k1 = new Person(svg, dress('lena', { top: '#8fa7cf', bottom: '#8fa7cf', sleeve: 1, shoe: '#f3cbad', deco: dots('#f4ecd8', 84, 30) + '<path d="M-14-86Q0-72 14-86" stroke="#f4ecd8" stroke-width="7" fill="none" stroke-linecap="round"/>', shadow: false }));
    const k2 = new Person(svg, dress('max', { top: '#d8a468', bottom: '#d8a468', sleeve: 1, shoe: '#eebd98', deco: stripes('#f0d9ad', 84, 33), shadow: false }));
    const bed = el('path', { fill: '#7f93bd' }, svg), fold = el('path', { fill: 'none', stroke: '#f2e7da', 'stroke-width': 24, 'stroke-linejoin': 'round' }, svg);
    grp(svg, [[560, 660, '#e9c58a'], [680, 668, '#c9868f'], [800, 672, '#9cc3b0'], [920, 668, '#e9c58a'], [1040, 660, '#c9868f']].map(q => STAR(q[0], q[1], .62, q[2])).join('') + `<path d="M478 690H506V724H478ZM1094 690H1122V724H1094Z" fill="#7d5c58"/>`);
    const r1 = rays(svg), r2 = rays(svg);
    const fe = [...Array(9)].map((_, i) => grp(svg, `<path d="M-15 2Q0-11 17-3 3 9-15 2Z" fill="#fffaf2"/>`, { opacity: 0 }));
    return (t, now) => {
      const act = t > 0 && t < this.dur, P = .92;
      const jump = (off, amp) => { // up and down on the mattress: h = height, d = how deep it sinks
        const T = t - off; if (!act || T < 0 || t > 6.3) return { h: 0, d: 8 };
        const u = (T % P) / P; return u < .26 ? { h: 0, d: 8 + Math.sin(u / .26 * Math.PI) * 24, sq: 1 - Math.sin(u / .26 * Math.PI) * .07 } : { h: 4 * amp * ((u - .26) / .74) * (1 - (u - .26) / .74), d: 2, fly: 1 };
      };
      const a = jump(.15, 112), b = jump(.6, 104), top = 596;
      const kid = (p, j, x, still, dir) => {
        const end = t >= 6.3, f = j.fly ? 1 : 0, k = clamp(j.h / 90, 0, 1), sw = Math.sin(now * 13 + x);
        p.set({ x, y: top + j.d - j.h, sq: j.sq || 1, lift: 0,
          ...(act || end ? { mouth: 'open', eye: end || k > .55 ? 'happy' : 'open', tilt: act && !end ? Math.sin(t * 4 + x) * 4 : dir * 3, lx: dir * .4,
            fl: [-18 - 20 * k, -4 * k - 22 * k * (dir > 0 ? 1 : .3)], fr: [18 + 20 * k, -4 * k - 22 * k * (dir > 0 ? .3 : 1)],
            hl: end ? [-76, -192] : [-72 - 12 * f, lerp(-118, -206, k) + sw * 5], hr: end ? [76, -192] : [72 + 12 * f, lerp(-118, -206, k) - sw * 5], bl: k > .2 || end ? -1 : 1, br: k > .2 || end ? 1 : -1 } : still) }, now);
      };
      kid(k1, a, 690, { mouth: 'open', eye: 'open', lx: .5, hl: [-30, -112], hr: [32, -112], fl: [-16, 0], fr: [16, 0], bl: 1, br: -1, tilt: 4 }, 1);
      kid(k2, b, 912, { mouth: 'smile', eye: 'open', lx: -.5, hl: [-22, -74], hr: [22, -74], fl: [-16, 0], fr: [16, 0], bl: 1, br: -1, tilt: -4 }, -1);
      const d1 = a.d, d2 = b.d, Y = top;
      const edge = `M492 ${Y}C590 ${Y} 606 ${R(Y + d1)} 690 ${R(Y + d1)}S760 ${Y + 2} 801 ${Y + 2}S830 ${R(Y + d2)} 912 ${R(Y + d2)}S1010 ${Y} 1108 ${Y}`;
      at(bed, { d: edge + 'C1126 620 1124 680 1116 700Q800 722 484 700C476 680 474 620 492 596Z' }); at(fold, { d: edge, transform: 'translate(0 10)' });
      pil.forEach((p, i) => { const q = i ? b : a, w = act && t < 6.3 ? Math.max(0, Math.sin(((t - (i ? .6 : .15)) % P) / P * Math.PI - .5)) * 26 : 0; at(p.g, { transform: tr(p.x, 598 - w, (i ? 7 : -7) * (1 + w * .05)) }); });
      [[r1, k1], [r2, k2]].forEach(([r, k], i) => { const w = k.world(k.hc), on = t > .3 ? clamp(wave(t, .3, .8) * (.75 + .25 * Math.sin(now * 9 + i)), 0, 1) : 0; at(r, { opacity: R(on * 10) / 10, transform: tr(w[0], w[1], 0, 1.04) }); });
      fe.forEach((f, i) => { const s = .5 + i * .55, u = wave(t, s, s + 2.4); at(f, { opacity: u > 0 && u < 1 ? R(Math.min(1, (1 - u) * 3) * 10) / 10 : 0, transform: tr((i % 2 ? 1034 : 566) + Math.sin(u * 7 + i) * 40 + (i - 4) * 9 * u, 540 - Math.sin(Math.min(1, u * 2.2) * 1.57) * 190 + u * 190, Math.sin(u * 9 + i) * 40) }); });
      gar([-160, 168], [1760, 168], 34, wave(t, 0, 1.6), t < this.dur ? now : 0);
    };
  }
};

/* 2. to do the gardening ---------------------------------------------------------------- */
function flower(parent, c, kind) {
  const g = el('g', {}, parent);
  const stem = el('path', { stroke: '#5f8a66', 'stroke-width': 8, 'stroke-linecap': 'round', fill: 'none' }, g);
  const lv = grp(g, `<path d="M0 0C-26-4-40-20-42-34-20-34-4-20 0 0ZM0-6C22-10 36-26 38-40 18-38 4-26 0-6Z" fill="#74a078"/>`);
  const bud = grp(g, `<path d="M0 8C-13 2-13-16 0-26 13-16 13 2 0 8Z" fill="${shade(c, -.1)}"/><path d="M0 8C-13 4-13-6-8-10L0-2 8-10C13-6 13 4 0 8Z" fill="#5f8a66"/>`);
  const hd = grp(g, kind === 'tulip' ? `<path d="M0 12C-30 8-34-22-28-46L-13-26 0-52 13-26 28-46C34-22 30 8 0 12Z" fill="${c}"/><path d="M0 12C-14 2-14-24 0-52 14-24 14 2 0 12Z" fill="${shade(c, .2)}"/>`
    : [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="-22" rx="13" ry="20" transform="rotate(${a})" fill="${a % 120 ? c : shade(c, .14)}"/>`).join('') + `<circle r="12.5" fill="#f0cb78"/><circle cx="-3" cy="-3" r="4" fill="#fbe7b6"/>`);
  return (x, y, h, open, sway) => {
    const H = 34 + h * 92, tx = x + sway * h * 9;
    at(stem, { d: `M${x} ${y}Q${x} ${R(y - H * .6)} ${R(tx)} ${R(y - H)}` }); at(lv, { transform: tr(x, y - 4, 0, .45 + h * .6) });
    at(bud, { opacity: open < .25 ? 1 : 0, transform: tr(tx, y - H, sway * 4, .7 + h * .5) }); at(hd, { opacity: open > .1 ? 1 : 0, transform: tr(tx, y - H, sway * 5, Math.max(.01, open)) });
  };
}
SCENES.garden = {
  dur: 8.4,
  bg() {
    let fence = ''; for (let x = -1000; x < 2600; x += 46) fence += `<path d="M${x} 640V560L${x + 15} 542 ${x + 30} 560V640Z" fill="#f1e6d8"/><path d="M${x + 20} 640V549L${x + 30} 560V640Z" fill="#d9c8ba"/>`;
    return sky('#8db4cf', '#bcd3da', '#f4e4cc') + `<circle cx="1400" cy="236" r="118" fill="#fff3cf" opacity=".4"/><circle cx="1400" cy="236" r="66" fill="#fbe5ad"/>` + cloud(1060, 262, 1.25, '#fffaf2', .85) + cloud(470, 226, 1, '#fffaf2', .8) + cloud(-80, 300, 1.2, '#fffaf2', .7) +
      hill(610, 90, '#a8c3ae') + hill(640, 60, '#96b79c', 20) + house(96, 636, 250, 210, '#e5c0a4', '#a8696a', { door: 1, dc: '#6f8f97', n: 2, rows: 1, chim: 1, rh: 120 }) + tree(1420, 660, 1.55, '#86ad86') +
      [[1352, 380], [1400, 318], [1462, 352], [1500, 402], [1424, 410], [1372, 446], [1478, 300]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="15" fill="#c9716a"/><circle cx="${q[0] - 5}" cy="${q[1] - 5}" r="4.5" fill="#f0b5a2"/>`).join('') +
      `<path d="M-1000 578H2600V592H-1000ZM-1000 614H2600V628H-1000Z" fill="#dccbbd"/>${fence}` + ground('#8db288', '#9fc094', 'grass') + bush(60, 672, .9, '#729c7b') +
      `<path d="M420 744C430 704 560 690 740 690S1060 702 1072 744Q740 772 420 744Z" fill="#7f5d58"/><path d="M446 736C470 708 580 698 740 698S1020 708 1046 736" fill="none" stroke="#9a746a" stroke-width="7" stroke-linecap="round" stroke-dasharray="40 26"/>` +
      `<path d="M1130 742C1140 712 1200 704 1270 704S1400 714 1410 742Q1270 764 1130 742Z" fill="#7f5d58"/>`;
  },
  build(svg) {
    const gran = new Person(svg, dress('gran', { top: '#b98aa6', bottom: '#6f7fa6', skirt: '', shoe: '#7fa48f', sleeve: .6, deco: apron(106, 40, '#f4ead9'), extra: GLASSES + STRAW }));
    const can = grp(svg, `<path d="M-40-34C-78-40-82 20-38 26" fill="none" stroke="#4f7d86" stroke-width="10" stroke-linecap="round"/><path d="M34 8L92-36 104-24 38 34Z" fill="#5f919b"/><path d="M84-50L114-16 104-8 76-44Z" fill="#4f7d86"/><path d="M-40-38H36L42 40H-46Z" fill="#6fa3ad"/><path d="M14-38H36L42 40H12Z" fill="#5f919b"/><path d="M-34-38C-30-84 30-84 30-38" fill="none" stroke="#4f7d86" stroke-width="10" stroke-linecap="round"/><path d="M-28-22V22" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".4"/>`);
    const drops = [...Array(16)].map(() => el('path', { d: 'M0-11C7-1 8 3 8 6A8 8 0 0 1-8 6C-8 3-7-1 0-11Z', fill: '#a9d3e6', opacity: 0 }, svg));
    const kid = new Person(svg, dress('max', { top: '#d8a468', bottom: '#5c6f94', sleeve: .45, shoe: '#b9605f', deco: '<path d="M-22-84V-52H22V-84M-26-52H26V0H-26Z" stroke="#5c6f94" stroke-width="9" fill="#5c6f94" stroke-linejoin="round"/>' }));
    const spade = grp(svg, `<path d="M0-128V10" stroke="#b98a62" stroke-width="11" stroke-linecap="round"/><path d="M-20-130H20" stroke="#8a655f" stroke-width="12" stroke-linecap="round"/><path d="M-25 4H25V40C25 58 10 70 0 76-10 70-25 58-25 40Z" fill="#a8b0c2"/><path d="M0 4H25V40C25 58 10 70 0 76Z" fill="#8c95ab"/>`);
    const soil = [0, 1, 2, 3, 4].map(i => el('path', { d: 'M-12 4C-14-8 0-13 8-8 16-2 12 9 2 9-6 10-11 8-12 4Z', fill: i % 2 ? '#8f6b62' : '#6f4f4c', opacity: 0 }, svg));
    const FL = [[476, 'daisy', '#e0a0b4'], [566, 'tulip', '#cf6f6c'], [656, 'daisy', '#f0e3ef'], [746, 'tulip', '#e0b062'], [836, 'daisy', '#a9a0d8'], [926, 'tulip', '#d98aa4'], [1012, 'daisy', '#eeb48c']].map(q => ({ x: q[0], f: flower(svg, q[2], q[1]) }));
    const sp = [[1180, '#e0a0b4'], [1356, '#e0b062']].map(q => ({ x: q[0], f: flower(svg, q[1], 'daisy') }));
    grp(svg, `<path d="M410 762C560 776 920 776 1084 762L1076 742C900 760 580 760 420 742Z" fill="#9fc094"/>`);
    return (t, now) => {
      const act = t > 0 && t < this.dur, w = wave(t, .7, 5.6), gx = lerp(380, 880, w), walk = act && w > 0 && w < 1, pour = wave(t, .35, .8) * (1 - wave(t, 5.6, 6));
      gran.set({ x: gx, y: 694, lx: .6, ly: .5, mouth: t > 5.8 || !t ? 'smile' : 'soft', eye: t > 5.9 ? 'happy' : 'open', lean: 3 + pour * 3, tilt: 0, ...(walk ? step(t * 6, 15) : { py: 0, fl: [-18, 0], fr: [18, 0] }) }, now);
      const cx = gx + 84, cy = 560 - pour * 12, a = pour * 24; at(can, { transform: tr(cx, cy, a, .92) });
      const H = (dx, dy) => { const r = a * Math.PI / 180; return [cx + (dx * Math.cos(r) - dy * Math.sin(r)) * .92, cy + (dx * Math.sin(r) + dy * Math.cos(r)) * .92]; };
      gran.set({ hl: gran.loc(...H(-52, 24)), hr: gran.loc(...H(0, -72)), bl: 1, br: -1 }, now);
      const S0 = H(100, -32);
      drops.forEach((d, i) => { const u = (t * 1.9 + i / 16) % 1, on = pour > .9; at(d, on ? { opacity: 1, transform: tr(S0[0] + 14 + u * 46 + (i % 4) * 9, S0[1] + 4 + u * 20 + u * u * 124, -14, .8) } : { opacity: 0 }); });
      FL.forEach((q, i) => { const s = .7 + (q.x - 530) / 500 * 4.9, g = wave(t, Math.max(.9, s), Math.max(.9, s) + 1.3); q.f(q.x, 738 + Math.abs(i - 3) * -2, io(g), outBack(wave(g, .5, 1)) * (g > .5 ? 1 : 0), act ? Math.sin(now * 2 + i) : .2); });
      // the boy digs, then plants
      const D = 1.25, dig = act && t > .5 && t < 5.5, u = dig ? ((t - .5) % D) / D : 0, lift = dig ? Math.sin(wave(u, .35, .8) * Math.PI) : 0, push = dig ? Math.sin(wave(u, 0, .35) * Math.PI) : 0;
      const sx = 1236, sy = 664 + push * 20 - lift * 34, sa = 8 - lift * 22;
      kid.set({ x: 1296, y: 700, flip: -1, lx: .5, ly: .6, lean: 5 + push * 7, py: push * 6, fl: [-18, 0], fr: [20, 0], mouth: t > 5.5 ? 'open' : push > .5 ? 'flat' : 'smile', eye: t > 5.9 ? 'happy' : 'open' }, now);
      const fin = wave(t, 5.5, 6), X = lerp(sx, 1386, fin), Y = lerp(sy, 648, fin), A = lerp(sa, 6, fin); at(spade, { transform: tr(X, Y, A) });
      const r = A * Math.PI / 180, on = d => [X - Math.sin(r) * -d * -1, Y - Math.cos(r) * d];
      const h1 = [X + Math.sin(r) * 122, Y - Math.cos(r) * 122], h2 = [X + Math.sin(r) * 62, Y - Math.cos(r) * 62];
      if (fin < .5) kid.set({ hl: kid.loc(...h1), hr: kid.loc(...h2), bl: -1, br: 1 }, now); else kid.set({ hl: kid.loc(...h1), hr: act ? [70 + Math.sin(t * 9) * 8, -196] : [72, -194], bl: 1, br: 1 }, now);
      soil.forEach((s, i) => { const k = dig ? wave(u, .45 + i * .03, 1) : 0; at(s, k > 0 && k < 1 ? { opacity: 1, transform: tr(1224 - k * (30 + i * 27), 690 - Math.sin(k * Math.PI) * (44 + ((i * 3) % 5) * 17) + k * 32, k * 260, .8 + (i % 3) * .18) } : { opacity: 0 }); });
      sp.forEach((q, i) => { const g = wave(t, 5.3 + i * .25, 6.7 + i * .25); q.f(q.x, 730, io(g) * .8, g > .5 ? outBack(wave(g, .5, 1)) : 0, act ? Math.sin(now * 2 + i) : .2); });
    };
  }
};

/* 3. to decorate the streets ------------------------------------------------------------- */
SCENES.street = {
  dur: 8.6,
  bg() {
    return sky('#7077ac', '#b294bd', '#f2c2a5', { stars: 20 }) + cloud(980, 250, 1, '#f5dcd6', .4) +
      `<g opacity=".7">${town(650, 23, ['#b59db8', '#c4a7a8', '#a49bbb', '#cdb0a2'])}</g>` +
      house(-60, 690, 270, 380, '#c39a9f', '#86627c', { n: 3, rows: 3, door: 1, dc: '#6f5a72', rh: 90, chim: 1 }) + house(-420, 690, 340, 330, '#a99dbd', '#6f6690', { n: 3, rows: 2, rh: 100 }) +
      house(1390, 690, 280, 390, '#9fa6c4', '#6f6690', { n: 3, rows: 3, door: 1, dc: '#8b6474', rh: 90, chim: 1 }) + house(1690, 690, 340, 320, '#c8a59a', '#86627c', { n: 3, rows: 2, rh: 100 }) +
      ground('#a08ea6', '#b8a2ac') + lamp(330, 706, 430) + lamp(1270, 706, 430);
  },
  build(svg) {
    const gar = garland(svg, 15, 1.25);
    const flags = el('g', {}, svg), FN = 17, fl = [...Array(FN)].map((_, i) => el('path', { d: 'M-17 0H17L0 38Z', fill: FEST[i % 5] }, flags)), fw = el('path', { stroke: '#6b5a72', 'stroke-width': 4, fill: 'none' }, svg);
    const stars = [[118, 330, .9], [172, 452, .7], [1436, 330, .9], [1508, 452, .8], [1376, 560, .7]].map((q, i) => ({ q, g: grp(svg, `<circle r="60" fill="url(#glow)"/>${STAR(0, 0, 1, '#f7dc9b')}`, { opacity: 0 }) }));
    const ladder = grp(svg, `<path d="M1018 712L1064 474H1108L1162 712" fill="none" stroke="#9a7060" stroke-width="13" stroke-linejoin="round"/><path d="M1094 474L1140 712" stroke="#86604f" stroke-width="10"/><path d="M1032 644H1146M1044 584H1132M1055 526H1120" stroke="#c39a72" stroke-width="12" stroke-linecap="round"/><path d="M1050 470H1122V486H1050Z" fill="#c39a72"/>`);
    const dad = new Person(svg, dress('dad', { top: '#6f8fb0', bottom: '#6a5a72', shoe: '#5d4a58', sleeve: 1, shadow: false, deco: scarf('#c9868f', 116) }));
    const boy = new Person(svg, dress('kai', { top: '#c98a62', bottom: '#5c6a84', shoe: '#efe3d3', sleeve: 1, deco: scarf('#7fa48f', 84) }));
    const wreath = grp(svg, `<circle r="38" fill="none" stroke="#5e9382" stroke-width="22"/><circle r="38" fill="none" stroke="#7fb19d" stroke-width="9" stroke-dasharray="6 13" stroke-linecap="round"/>${[20, 95, 160, 235, 305].map(a => `<circle cx="${R(Math.cos(a / 57.3) * 38)}" cy="${R(Math.sin(a / 57.3) * 38)}" r="6.5" fill="#d98079"/>`).join('')}<path d="M0 34C-22 18-38 30-30 44-20 52-8 46 0 38 8 46 20 52 30 44 38 30 22 18 0 34Z" fill="#c9605f"/><path d="M-4 40L-14 66M4 40L14 66" stroke="#c9605f" stroke-width="8" stroke-linecap="round"/>`);
    const girl = new Person(svg, dress('mia', { top: '#a5688c', bottom: '#6a5a84', shoe: '#7d5c68', sleeve: 1, skirt: '#a5688c', deco: scarf('#efd9b4', 84) }));
    const box = grp(svg, `<path d="M-62-54H62L54 24H-54Z" fill="#c39a72"/><path d="M-62-54H62L60-36H-60Z" fill="#a87f5c"/>${[[-38, -62, '#e59a8d'], [-10, -68, '#f2c879'], [20, -64, '#9cc3b0'], [42, -58, '#a9b8e2']].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="17" fill="${q[2]}"/><circle cx="${q[0] - 5}" cy="${q[1] - 5}" r="4" fill="#fff" opacity=".7"/>`).join('')}<path d="M-62-54H62L60-38H-60Z" fill="#b98d66"/>`);
    const hookL = [330, 268], hookR = [1270, 268];
    return (t, now) => {
      const act = t > 0 && t < this.dur, up = io(wave(t, .5, 1.7)), lit = wave(t, 2.2, 3.9);
      const E = [lerp(1150, hookR[0], up), lerp(452, hookR[1], up)];
      gar(hookL, E, lerp(150, 92, up), lit, t < this.dur ? now : 0);
      // the man on the ladder hooks the garland to the lamp post, then waves
      const wv = wave(t, 2.1, 2.6);
      dad.set({ x: 1106, y: 592 - up * 6, lx: lerp(.5, -.5, wv), ly: lerp(.1, -.7, up) * (1 - wv), lean: up * 7 * (1 - wv), mouth: t > 2.2 ? 'open' : 'smile', eye: t > 6.8 ? 'happy' : 'open', fl: [-20, 0], fr: [20, 0], tilt: 0 }, now);
      const wh = [-92, -236 + (act ? Math.sin(t * 9) * 12 : 0)], g1 = dad.loc(E[0] - 44 * (1 - up), E[1] + 10), g2 = dad.loc(E[0], E[1] + 4);
      dad.set({ hl: mix2(mix2([g1[0], g1[1]], [40, -210], up), wh, wv), hr: mix2(g2, [64, -116], wv), bl: wv > .5 ? -1 : 1, br: -1 }, now);
      // the boy hangs a wreath on the other lamp post
      const wu = io(wave(t, 1.1, 2.2)), hop = act ? Math.sin(wave(t, 1.5, 2.3) * Math.PI) * 26 : 0, wx = lerp(446, 330, wu), wy = lerp(606, 430, wu), free = wave(t, 2.35, 2.8);
      at(wreath, { transform: tr(wx, wy, lerp(0, 0, wu)) });
      boy.set({ x: 446 - wu * 8, y: 704 - hop, lift: -hop, flip: 1, lx: lerp(-.3, .4, free), ly: lerp(.2, -.6, wu), fl: [-17, 0], fr: [17, 0], mouth: t > 2.3 ? 'open' : 'smile', eye: t > 6.8 ? 'happy' : 'open', tilt: free * 4, lean: -4 * wu * (1 - free) }, now);
      const cl = act ? Math.abs(Math.sin(t * 9)) : .3, clap = [[-4 - cl * 20, -108], [14 + cl * 20, -108]];
      boy.set({ hl: mix2(boy.loc(wx + lerp(-40, 26, wu), wy + lerp(10, 30, wu)), clap[0], free), hr: mix2(boy.loc(wx + 42, wy + lerp(10, -4, wu)), clap[1], free), bl: 1, br: -1 }, now);
      // the girl with the box looks up at the lights
      const gu = wave(t, 2.5, 3), gh = act && t > 3 ? Math.abs(Math.sin(t * 5.2)) * 20 * (1 - wave(t, 6.4, 6.8)) : 0;
      girl.set({ x: 740, y: 708 - gh, lift: -gh, lx: lerp(.5, 0, gu), ly: lerp(.2, -.9, gu), mouth: gu > .3 ? 'open' : 'smile', eye: t > 6.8 ? 'happy' : 'open', tilt: act ? Math.sin(t * 3) * 3 : 0, fl: [-17, 0], fr: [17, 0] }, now);
      const bx = lerp(740, 866, io(gu)), by = lerp(612, 690, io(gu)) - Math.sin(gu * Math.PI) * 20; at(box, { transform: tr(bx, by, 0, .86) });
      girl.set(gu < .5 ? { hl: girl.loc(bx - 50, by - 4), hr: girl.loc(bx + 50, by - 4), bl: 1, br: -1 } : { hl: mix2([-44, -80], [-72, -196], wave(gu, .5, 1)), hr: mix2([44, -80], [72, -196], wave(gu, .5, 1)), bl: -1, br: 1 }, now);
      // flags over the street, stars on the houses
      const FA = [-120, 150], FB = [1720, 150], fo = wave(t, 3.9, 5.2); at(fw, { d: `M${FA[0]} ${FA[1]}Q800 ${150 + 2 * 62} ${FB[0]} ${FB[1]}`, opacity: fo > 0 ? 1 : 0 });
      fl.forEach((f, i) => { const p = along(FA, FB, 62, (i + .5) / FN), o = outBack(wave(fo * FN, i * .8, i * .8 + 3)); at(f, { transform: tr(p[0], p[1], act ? Math.sin(now * 2 + i) * 5 : 0, 1, Math.max(0, o)), opacity: fo > 0 ? 1 : 0 }); });
      stars.forEach((s, i) => { const o = wave(t, 4.9 + i * .22, 5.4 + i * .22); at(s.g, { opacity: o > 0 ? 1 : 0, transform: tr(s.q[0], s.q[1], (1 - o) * 120, Math.max(.01, s.q[2] * outBack(o))) }); });
    };
  }
};

/* 4. to celebrate New Year ------------------------------------------------------------------ */
SCENES.newyear = {
  dur: 9,
  bg() {
    const r = seeded(3); let ticks = ''; for (let i = 0; i < 12; i++) ticks += `<path d="M0-${i % 3 ? 84 : 78}V-94" transform="rotate(${i * 30})" stroke="#3d3552" stroke-width="${i % 3 ? 5 : 9}" stroke-linecap="round"/>`;
    const snow = y => `<path fill="#e9ecf6" d="M-2400 ${y}Q-800 ${y - 20} 0 ${y - 4}T1600 ${y - 4}T4000 ${y}V3400H-2400Z"/>`;
    return sky('#4d5388', '#7f74a8', '#d3a3b4', { stars: 50 }) + `<g opacity=".85">${town(650, 61, ['#a394b8', '#b79fb0', '#9690b6', '#c1a5a2'])}</g>` +
      // the clock tower
      glow(1110, 380, 290, .8) + `<path d="M988 700V256H1232V700Z" fill="#b893a2"/><path d="M1168 700V256H1232V700Z" fill="#a07e92"/><path d="M970 262L1110 126 1250 262Z" fill="#6f6690"/><path d="M1110 126L1250 262H1144Z" fill="#5d557d"/><path d="M1110 126V92" stroke="#5d557d" stroke-width="9" stroke-linecap="round"/><circle cx="1110" cy="88" r="10" fill="#e9c58a"/><path d="M968 258H1252V282H968ZM976 520H1244V540H976Z" fill="#d6b7b4"/><path d="M984 250Q1024 222 1068 248T1158 246T1240 252L1252 264H968Z" fill="#f2f4fb"/>` +
      `<circle cx="1110" cy="396" r="110" fill="#7d6f8c"/><circle cx="1110" cy="396" r="98" fill="#f0e6d8"/><circle class="lit" cx="1110" cy="396" r="98" fill="#ffefc4"/><g transform="translate(1110 396) scale(.9)">${ticks}</g>` +
      `<path d="M1072 700V606Q1072 566 1110 566T1148 606V700Z" fill="#6f5a72"/>` +
      `<path fill="#d5dbec" d="M-2400 672Q-800 650 0 664T1600 662T4000 672V3400H-2400Z"/>` + snow(726) + [...Array(26)].map(() => `<ellipse cx="${R(r() * 2800 - 600)}" cy="${R(760 + r() * 230)}" rx="${R(40 + r() * 60)}" ry="7" fill="#d5dbec"/>`).join('') +
      xmas(560, 700, 1.36) + `<path d="M470 704Q560 680 650 704Q560 722 470 704Z" fill="#f2f4fb"/>`;
  },
  build(svg) {
    const lights = treeLights(svg, 560, 700, 1.36), star = grp(svg, `<circle r="96" fill="url(#glow)" class="h"/>${STAR(0, 0, 1.35, '#f7dc9b')}`); const sh = star.firstChild; sh._c = {};
    const hh = el('path', { d: 'M0 16V-48', stroke: INK, 'stroke-width': 13, 'stroke-linecap': 'round' }, svg), mh = el('path', { d: 'M0 20V-76', stroke: INK, 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
    el('circle', { cx: 1110, cy: 396, r: 11, fill: '#b9605f' }, svg);
    const ring = [0, 1, 2].map(() => el('circle', { cx: 1110, cy: 396, r: 1, fill: 'none', stroke: '#fff1c9', 'stroke-width': 7, opacity: 0 }, svg));
    const coat = (c, sc, hat, h2, T = 84) => ({ top: c, sleeve: 1, deco: buttons('#f4ead9', T) + scarf(sc, T), extra: bobble(hat, h2) });
    const mum = new Person(svg, dress('mum', { ...coat('#b9747e', '#efd9b4', '#efd9b4', '#c9868f', 108), bottom: '#5f5a80', skirt: '#b9747e', shoe: '#6a4f5c' }));
    const dad = new Person(svg, dress('dad', { ...coat('#5f7f9f', '#d8a468', '#5f7f9f', '#dfe6f2', 116), bottom: '#5a5272', shoe: '#4d4058' }));
    const girl = new Person(svg, dress('lena', { ...coat('#7fa48f', '#c9868f', '#c9868f', '#f4ead9'), bottom: '#5c6a84', skirt: '#7fa48f', shoe: '#8a5a55' }));
    const boy = new Person(svg, dress('max', { ...coat('#d09a5c', '#6f8fb0', '#6f8fb0', '#f0d9ad'), bottom: '#5a5272', shoe: '#6a4f5c' }));
    // sparklers
    const sp = [0, 1, 2, 3].map(() => { const g = el('g', {}, svg); grp(g, `<path d="M0 0V-62" stroke="#8d8299" stroke-width="5" stroke-linecap="round"/>`); return { g, f: grp(g, `<circle cy="-66" r="52" fill="url(#glow)"/>`, { opacity: 0 }), r: [...Array(10)].map((_, i) => el('path', { stroke: i % 2 ? '#fff6d8' : '#f6cf82', 'stroke-width': 4.5, 'stroke-linecap': 'round', opacity: 0 }, g)) }; });
    const conf = bits(svg, 46, 17, ['#f2c879', '#e59a8d', '#9cc3b0', '#a9b8e2', '#d9a3c6'], [120, 130, 1360, 800]), sn = snowfall(svg, 46, 5, -260, 980);
    return (t, now) => {
      const act = t > 0 && t < this.dur, T12 = 2.6, k = t <= 0 ? 0 : io(wave(t, .3, T12)), go = t - T12;
      at(mh, { transform: tr(1110, 396, lerp(-30, 0, k), .92) }); at(hh, { transform: tr(1110, 396, lerp(-2.5, 0, k), .92) });
      ring.forEach((r, i) => { const u = go > 0 && act ? ((go * .8 + i / 3) % 1) : 0, on = go > i * .4 && go < 4; at(r, { r: R(110 + u * 90), opacity: on ? R((1 - u) * .7 * 10) / 10 : 0 }); });
      lights(wave(go, 0, 1.2), t < this.dur ? now : 0); const so = wave(go, .9, 1.3); at(star, { transform: tr(560, 700 - 1.36 * 372, 0, 1 + Math.sin(so * Math.PI) * .25) }); at(sh, { opacity: so });
      const cheer = wave(go, 0, .35), hop = (i, a) => act && go > .1 && go < 5.2 ? Math.abs(Math.sin(go * 5 + i)) * a : 0;
      const P = [[mum, 300, 712, 1, 60], [girl, 772, 722, 1, 50], [boy, 930, 726, -1, 50], [dad, 1354, 712, -1, 64]];
      P.forEach(([p, x, y, f, rx], i) => {
        const h = hop(i * 1.3, i === 1 || i === 2 ? 34 : 10), ad = i === 0 || i === 3, up = ad ? -250 : -198, lo = ad ? -118 : -92;
        p.set({ x, y: y - h, lift: -h, flip: f, lx: i < 1 ? .6 : i === 3 ? .6 : lerp(f > 0 ? .7 : -.6, 0, cheer), ly: lerp(-.7, -.1, cheer), mouth: cheer > .4 ? 'open' : 'soft', eye: go > 5.2 || (cheer > .5 && i % 2) ? 'happy' : 'open', tilt: act && cheer ? Math.sin(go * 4 + i) * 4 : 0,
          fl: [-17, 0], fr: [17, 0], hr: [lerp(ad ? 52 : 44, rx + 22, cheer), lerp(lo, up + (act ? Math.sin(go * 7 + i) * 10 : 0), cheer)], hl: [lerp(ad ? -50 : -42, -rx - 20, cheer), lerp(ad ? -96 : -76, ad ? -200 : -180, cheer)], br: cheer > .4 ? 1 : -1, bl: cheer > .4 ? -1 : 1 }, now);
        const w = p.world(p.HR), a = f * lerp(24, 10, cheer); at(sp[i].g, { transform: tr(w[0], w[1] - 4, a) }); at(sp[i].f, { opacity: cheer > .3 ? 1 : 0 });
        sp[i].r.forEach((r, j) => { const q = j * .6283 + Math.floor(now * 14) * .9 * (t < this.dur ? 1 : 0), L = 16 + ((j * 7 + Math.floor(now * 14) * 5) % 5) * 5; at(r, cheer > .3 ? { opacity: 1, d: `M${R(Math.cos(q) * 7)} ${R(-66 + Math.sin(q) * 7)}L${R(Math.cos(q) * L)} ${R(-66 + Math.sin(q) * L)}` } : { opacity: 0 }); });
      });
      conf(act ? go - .1 : -1); sn(t);
    };
  }
};

/* 5. to exchange gifts ------------------------------------------------------------------------- */
function gift(svg, c, rb) {
  const g = el('g', {}, svg), inn = el('g', {}, g);
  grp(g, `<path d="M-50-38H50V44H-50Z" fill="${c}"/><path d="M18-38H50V44H18Z" fill="${shade(c, -.12)}"/><path d="M-11-38H11V44H-11Z" fill="${rb}"/>`);
  const lid = grp(g, `<path d="M-57-58H57V-34H-57Z" fill="${shade(c, .1)}"/><path d="M20-58H57V-34H20Z" fill="${shade(c, -.06)}"/><path d="M-11-58H11V-34H-11Z" fill="${shade(rb, -.06)}"/><path d="M0-58C-16-92-50-86-42-68-36-58-14-56 0-58 14-56 36-58 42-68 50-86 16-92 0-58Z" fill="${rb}"/><circle cy="-61" r="8.5" fill="${shade(rb, -.14)}"/>`);
  return { g, inn, set(x, y, r, open) { at(g, { transform: tr(x, y, r) }); at(lid, { transform: open > 0 ? tr(open * 74, -Math.sin(Math.min(1, open * 1.15) * Math.PI) * 112 + open * 96, open * 72) : '' }); } };
}
SCENES.gifts = {
  dur: 8.8,
  bg() {
    let wp = ''; for (let j = 0; j < 9; j++) for (let i = -8; i < 30; i++) wp += `<path d="M${i * 92 + (j % 2) * 46} ${j * 74 + 20}q9-13 0-26-9 13 0 26" fill="#8fb0a8" opacity=".55"/>`;
    let fl = ''; for (let j = 0; j < 8; j++) fl += `<path d="M-2400 ${688 + j * 48}H4000" stroke="#7d5c58" stroke-width="3" opacity=".6"/>`;
    const nt = grad(['#4d5388', '#8a7db0']);
    return `<defs>${nt.def}</defs><rect x="-2400" y="-1400" width="6400" height="2050" fill="#7f9f99"/>${wp}<rect x="-2400" y="640" width="6400" height="2800" fill="#97706a"/>${fl}<path d="M-2400 618H4000V646H-2400Z" fill="#e6dccd"/>` +
      // window
      `<rect x="1232" y="200" width="250" height="280" rx="10" fill="#efe3d3"/><rect x="1248" y="216" width="218" height="248" rx="4" fill="url(#${nt.id})"/><path d="M1248 420Q1310 392 1370 412T1466 404V464H1248Z" fill="#dfe4f2"/>${[[1280, 250], [1330, 300], [1400, 262], [1440, 330], [1300, 352], [1376, 360], [1430, 384]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="#f7f6fb"/>`).join('')}<path d="M1357 216V464M1248 332H1466" stroke="#efe3d3" stroke-width="9"/><path d="M1216 480H1498V498H1216Z" fill="#f4ebdf"/>` +
      // fireplace
      glow(800, 560, 360, .9) + `<path d="M600 640V330H1000V640Z" fill="#a8736c"/>${[0, 1, 2, 3, 4, 5, 6].map(j => `<path d="M600 ${352 + j * 42}H1000${[0, 1, 2, 3, 4].map(i => `M${640 + i * 82 - (j % 2) * 36} ${352 + j * 42}v-42`).join('')}" stroke="#925f5b" stroke-width="4" opacity=".7"/>`).join('')}<path d="M572 300H1028V334H572Z" fill="#8a655f"/><path d="M572 300H1028V312H572Z" fill="#a67b70"/>` +
      `<path d="M672 640V470Q672 424 720 424H880Q928 424 928 470V640Z" fill="#4a3c4e"/><path d="M700 632H900" stroke="#6f4f4c" stroke-width="20" stroke-linecap="round"/>` +
      `<path d="M640 300V262h14v38zM946 300V252h14v48zM972 300V272h14v28z" fill="#f4ead9"/>${[[647, 250], [953, 240], [979, 260]].map(q => `<path class="lit" d="M${q[0]} ${q[1] + 10}c-9-8-4-16 0-24 4 8 9 16 0 24z" fill="#ffdc92"/>`).join('')}<rect x="742" y="196" width="116" height="92" rx="6" fill="#c9a468"/><rect x="753" y="207" width="94" height="70" fill="#a9c0c9"/><path d="M753 262l28-30 22 22 16-14 28 24v13h-94z" fill="#6f9482"/>` +
      `<path d="M-60 712C-60 560 30 540 60 540H190C210 540 236 560 236 620V712Z" fill="#a5687a" opacity="0"/>` +
      `<ellipse cx="800" cy="724" rx="520" ry="52" fill="#b9787f"/><ellipse cx="800" cy="722" rx="480" ry="42" fill="none" stroke="#efd9b4" stroke-width="6" stroke-dasharray="3 20" stroke-linecap="round"/>` +
      xmas(262, 704, 1.34) + `<path d="M196 704h132l-12 26h-108z" fill="#b9605f"/>` +
      `<path d="M1216 712V560Q1216 516 1262 516H1444Q1490 516 1490 560V712Z" fill="#6f7fa6"/><path d="M1186 712V612Q1186 582 1216 582T1246 612V654H1460V612Q1460 582 1490 582T1520 612V712Z" fill="#8296b8"/><path d="M1246 636H1460V668H1246Z" fill="#9dafcd"/><path d="M1204 712v18h20v-18zM1482 712v18h20v-18z" fill="#6a4f5c"/><path d="M1318 636l-20-62 62-18 20 62z" fill="#e3bd7c"/>`;
  },
  build(svg) {
    const fire = [0, 1, 2].map(i => el('path', { fill: ['#e08a5c', '#f0b36c', '#fbe2a0'][i] }, svg));
    const lights = treeLights(svg, 262, 704, 1.34); grp(svg, STAR(262, 704 - 1.34 * 372, 1.05, '#f2cf88'));
    const gar = garland(svg, 9, .8);
    const a = new Person(svg, dress('ann', { top: '#c9868f', bottom: '#5f6a92', sleeve: 1, shoe: '#e0b25e', deco: heart('#f7e3da') }));
    const b = new Person(svg, dress('kai', { top: '#5f8a8c', bottom: '#6a5a72', sleeve: 1, shoe: '#efe3d3', deco: stripes('#d8e2d6', 84, 33) }));
    const A = gift(svg, '#7f93bd', '#f2d9a0'), B = gift(svg, '#d09a5c', '#b9605f');
    // what is inside: a kite for her, a ball for him
    const tail = el('path', { fill: 'none', stroke: '#8a7090', 'stroke-width': 4 }, svg), bows = [0, 1, 2].map(i => grp(svg, `<path d="M0 0L-15-9V9ZM0 0L15-9V9Z" fill="${['#7fa48f', '#c9868f', '#8296b8'][i]}"/>`, { opacity: 0 }));
    const kite = grp(svg, `<path d="M0-62L46-10 0 66-46-10Z" fill="#e3a06f"/><path d="M0-62L46-10H0Z" fill="#8fb0a4"/><path d="M0 66L-46-10H0Z" fill="#c9868f"/><path d="M0-62V66M-46-10H46" stroke="#f4ead9" stroke-width="4.5"/>`, { opacity: 0 });
    const ball = grp(svg, `<circle r="43" fill="#f7f1e8"/><path d="M0-19L18-6 11 15H-11L-18-6Z" fill="#4f4a6c"/><path d="M0-19V-42M18-6L39-15M11 15L24 35M-11 15L-24 35M-18-6L-39-15" stroke="#4f4a6c" stroke-width="5"/><path d="M-12-41Q0-34 12-41L6-43H-6ZM33-27Q31-14 41-10L43-4 36-24ZM-33-27Q-31-14-41-10L-43-4-36-24ZM31 30Q20 31 17 39L10 42 28 34ZM-31 30Q-20 31-17 39L-10 42-28 34Z" fill="#4f4a6c"/><path d="M-26-22Q-16-34-2-36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`, { opacity: 0 });
    [kite, ball, tail].forEach(e => svg.insertBefore(e, A.g)); bows.forEach(e => svg.insertBefore(e, A.g));
    const sp = [...Array(14)].map((_, i) => grp(svg, STAR(0, 0, .34, BULB[i % 5]), { opacity: 0 }));
    return (t, now) => {
      const act = t > 0 && t < this.dur, near = io(wave(t, .3, 1.1)) * (1 - io(wave(t, 3, 3.7))), x = io(wave(t, 1.3, 2.5)), op = wave(t, 4.1, 4.9);
      const ax = 560 + near * 96, bx = 1040 - near * 96, walk = act && (t > .3 && t < 1.1 || t > 3 && t < 3.7);
      const fo = act ? now : .4; fire.forEach((f, i) => { const h = [128, 92, 54][i] + Math.sin(fo * 9 + i * 2) * 9, w = [78, 54, 30][i], s = Math.sin(fo * 6 + i) * 8; at(f, { d: `M${800 - w} 622C${800 - w - 8} ${R(622 - h * .5)} ${R(800 - w * .4 + s)} ${R(622 - h * .5)} ${R(800 + s)} ${R(622 - h)}C${R(800 + w * .5 + s)} ${R(622 - h * .5)} ${800 + w + 8} ${R(622 - h * .5)} ${800 + w} 622Z`, opacity: t > 0 ? 1 : .9 }); });
      lights(wave(t, 0, 1.4), t < this.dur ? now : 0); gar([590, 338], [1010, 338], 22, wave(t, .2, 1.6), t < this.dur ? now : 0);
      const bob = act && t > 4.3 && t < 7.6 ? Math.abs(Math.sin(t * 5)) * 16 : 0;
      a.set({ x: ax, y: 712 - bob, lift: -bob, flip: 1, lx: op > .4 ? .3 : .8, ly: op > .4 ? -.3 : .1, mouth: x > .2 ? 'open' : 'smile', eye: op > .6 && (t * .7 % 1 > .35 || t >= this.dur) ? 'happy' : 'open', tilt: op ? 4 : 0, ...(walk ? step(t * 9, 16) : { py: 0, fl: [-17, 0], fr: [17, 0] }) }, now);
      b.set({ x: bx, y: 712 - bob * .8, lift: -bob * .8, flip: -1, lx: op > .4 ? .3 : .8, ly: op > .4 ? -.3 : .1, mouth: x > .2 ? 'open' : 'smile', eye: op > .6 && (t * .7 % 1 < .7 || t >= this.dur) ? 'happy' : 'open', tilt: op ? 4 : 0, ...(walk ? step(t * 9, 16) : { py: 0, fl: [-17, 0], fr: [17, 0] }) }, now);
      // her parcel goes over, his goes under
      const hold = (p, y = 604) => [p.p.x + p.p.flip * 60, y + (p.p.y - 712)];
      const ha = hold(a), hb = hold(b), lift = near * 34;
      const pa = mix2([ha[0], ha[1] - lift], hb, x), pb = mix2([hb[0], hb[1] + near * 12], ha, x); pa[1] -= Math.sin(x * Math.PI) * 84; pb[1] += Math.sin(x * Math.PI) * 22;
      A.set(pa[0], pa[1], 0, op); B.set(pb[0], pb[1], 0, op);
      const on = (p, q, s) => p.loc(q[0] + s * 50 * p.p.flip, q[1] + 20);
      const grab = (p, q1, q2, s) => { const u = x < .5 ? 0 : 1, q = u ? q2 : q1, r = on(p, q, s); const mid = [s * 26 + 54, -104]; const w = Math.sin(clamp(x, 0, 1) * Math.PI); return mix2(r, mid, w * .8); };
      a.set({ hl: grab(a, pa, pb, -1), hr: grab(a, pa, pb, 1), bl: 1, br: -1 }, now); b.set({ hl: grab(b, pb, pa, -1), hr: grab(b, pb, pa, 1), bl: 1, br: -1 }, now);
      // the presents come out of the boxes
      const o2 = outBack(wave(t, 4.4, 5.3)), v = t > 4.4 ? 1 : 0, sw = act ? Math.sin(now * 2.4) : .3;
      const K = [pb[0] + o2 * 92 + sw * 9, pb[1] + 10 - o2 * 206]; at(kite, { opacity: v, transform: tr(K[0], K[1], 16 + sw * 7, .3 + .9 * clamp(o2, 0, 1.1)) });
      const T0 = [K[0] - 20 * o2, K[1] + 74 * o2], T1 = [pb[0] + 22, pb[1] - 34]; at(tail, { opacity: v, d: `M${R(T0[0])} ${R(T0[1])}C${R(T0[0] - 30)} ${R(T0[1] + 34)} ${R(T1[0] + 40)} ${R(T0[1] + 20)} ${R(T1[0])} ${R(T1[1])}` });
      bows.forEach((w, i) => { const u = (i + 1) / 4, q = 1 - u, P0 = T0, P1 = [T0[0] - 30, T0[1] + 34], P2 = [T1[0] + 40, T0[1] + 20]; const X = i => q * q * q * P0[i] + 3 * q * q * u * P1[i] + 3 * q * u * u * P2[i] + u * u * u * T1[i]; at(w, { opacity: v && o2 > .6 ? 1 : 0, transform: tr(X(0), X(1), sw * 20 + i * 30, .8) }); });
      const bb = act && t > 5.3 ? Math.abs(Math.sin((t - 5.3) * 5)) * 46 * (1 - wave(t, 7.4, 8)) : 0; at(ball, { opacity: v, transform: tr(pa[0] - o2 * 84, pa[1] + 16 - o2 * 104 - bb, t * 60, .35 + .65 * clamp(o2, 0, 1)) });
      sp.forEach((s, i) => { const c = i % 2 ? pa : pb, u = wave(t, 4.4 + (i >> 1) * .06, 5.8), g = (i >> 1) / 6 * Math.PI; at(s, { opacity: u > 0 && u < 1 ? R(Math.min(1, (1 - u) * 2.4) * 10) / 10 : 0, transform: tr(c[0] - Math.cos(g) * 150 * Math.sqrt(u), c[1] - 50 - Math.sin(g) * 150 * Math.sqrt(u) + u * u * 70, u * 200) }); });
    };
  }
};

/* 6. to watch the fireworks ------------------------------------------------------------------------ */
const FWC = [['#f6d08a', '#fff3d2'], ['#f0a29c', '#ffe3d8'], ['#a9c4f2', '#eef4ff'], ['#dfa6dc', '#fbe6fa'], ['#a8d8b4', '#eafbe9']];
/* one firework as a function of time: u seconds after it left the ground */
function firework(c, x, y, rr, col, u, seed, water) {
  const R0 = .55; if (u <= 0) return; const [c1, c2] = FWC[col % 5];
  if (u < R0) { const k = u / R0, yy = lerp(690, y, 1 - (1 - k) * (1 - k)); c.strokeStyle = c2; c.lineWidth = 5; c.globalAlpha = .9; c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + 54 * (1 - k) + 8); c.stroke(); c.globalAlpha = 1; return; }
  const v = u - R0, al = clamp(1.9 - v * .95, 0, 1); if (al <= 0) return;
  const r = seeded(seed * 7919 + 13), N = 72;
  const g = c.createRadialGradient(x, y, 0, x, y, rr * 1.15); g.addColorStop(0, c1 + '66'); g.addColorStop(1, c1 + '00'); c.globalAlpha = al * clamp(1.3 - v * .6, .25, 1); c.fillStyle = g; c.fillRect(x - rr * 1.2, y - rr * 1.2, rr * 2.4, rr * 2.4);
  const P = (a, s, w) => { const d = rr * s * (1 - Math.exp(-3.1 * w)); return [x + Math.cos(a) * d, y + Math.sin(a) * d + 46 * w * w]; };
  c.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + r() * .12, s = i % 3 ? .86 + r() * .16 : .45 + r() * .14, p = P(a, s, v), q = P(a, s, Math.max(0, v - .16 - v * .1));
    c.globalAlpha = al * (.75 + r() * .25); c.strokeStyle = i % 3 ? c1 : c2; c.lineWidth = i % 3 ? 5 : 4; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(p[0], p[1]); c.stroke();
    if (i % 2) { c.fillStyle = c2; c.beginPath(); c.arc(p[0], p[1], 4.2, 0, 7); c.fill(); }
    if (water && i % 3 === 1) { c.globalAlpha = al * .3; c.strokeStyle = c1; c.lineWidth = 6; c.beginPath(); const wy = clamp(612 + (612 - p[1]) * .22, 612, 690); c.moveTo(p[0] - 9, wy); c.lineTo(p[0] + 9, wy); c.stroke(); }
  }
  c.globalAlpha = 1;
}
SCENES.fireworks = {
  dur: 9, H: 704,
  // [x, y, size, colour, start, stays in the last frame]
  list: [[800, 300, 210, 0, .1], [400, 330, 170, 2, .9], [1180, 310, 190, 1, 1.5], [640, 270, 160, 3, 2.2], [980, 350, 180, 4, 2.8], [260, 300, 170, 1, 3.3], [1360, 330, 170, 2, 3.7], [780, 300, 230, 3, 4.3], [470, 290, 180, 0, 5], [1120, 290, 190, 4, 5.4], [330, 320, 180, 2, 6.9, 1], [800, 292, 225, 0, 7.1, 1], [1270, 318, 190, 1, 7, 1]],
  paint(c, t, extra) { // the sky is a canvas
    this.list.forEach(([x, y, r, k, s, hold], i) => { let u = t - s; if (hold) u = Math.min(u, 1.15); else if (t >= this.dur) return; firework(c, x, y, r, k, u, i + 1, true); });
    (extra || []).forEach(e => firework(c, e.x, e.y, e.r, e.k, e.u, e.n, true));
  },
  bg() {
    const r = seeded(5); let sk = '';
    for (let x = -900; x < 2500;) { const w = 54 + r() * 76, h = 50 + r() * 130, top = 606 - h; sk += `<rect x="${R(x)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" fill="${r() > .5 ? '#5f5886' : '#686092'}"/>`; if (r() > .7) sk += `<path d="M${R(x + w / 2)} ${R(top)}v-34" stroke="#5f5886" stroke-width="5"/>`; for (let k = 0; k < 6; k++) if (r() > .45 && 34 * (k >> 1) + 20 < h) sk += `<rect class="lit" x="${R(x + 12 + (k % 2) * w * .42)}" y="${R(top + 14 + (k >> 1) * 34)}" width="11" height="15" rx="2" fill="#f6d79a" style="--o:.85"/>`; x += w + 3; }
    const wt = grad(['#7d76a8', '#4f5387']); let rip = ''; for (let i = 0; i < 46; i++) rip += `<path d="M${R(r() * 3000 - 700)} ${R(618 + r() * 74)}h${R(20 + r() * 60)}" stroke="#a79cc9" stroke-width="3.5" stroke-linecap="round" opacity=".4"/>`;
    return sky('#3f4377', '#6a629a', '#b189a8', { stars: 60 }) + sk + `<defs>${wt.def}</defs><rect x="-2400" y="604" width="6400" height="120" fill="url(#${wt.id})"/>${rip}`;
  },
  build(svg) {
    // the embankment and the family seen from behind
    let post = ''; for (let x = -1000; x < 2600; x += 100) post += `<path d="M${x} 716V612" stroke="#56496b" stroke-width="12" stroke-linecap="round"/><circle cx="${x}" cy="606" r="10" fill="#6d5f86"/>`;
    grp(svg, `${post}<path d="M-1000 632H2600M-1000 668H2600" stroke="#56496b" stroke-width="9"/><path d="M-2400 704H4000V3400H-2400Z" fill="#7c6f92"/><path d="M-2400 704H4000V724H-2400Z" fill="#94869f"/>${[...Array(40)].map((_, i) => `<path d="M${i * 100 - 1000 + (i % 2) * 20} 724v60M${i * 130 - 1200} 784v70M${i * 160 - 1400} 854v90" stroke="#6c6084" stroke-width="4"/>`).join('')}<path d="M-2400 784H4000M-2400 854H4000M-2400 944H4000" stroke="#6c6084" stroke-width="4"/>`);
    const k = { back: true };
    const dad = new Person(svg, dress('dad', { ...k, top: '#6f8fb0', bottom: '#5a5272', sleeve: 1, shoe: '#4d4058' }));
    const mum = new Person(svg, dress('mum', { ...k, top: '#c9868f', bottom: '#c9868f', skirt: '#c9868f', sleeve: 1, pants: .5, shoe: '#6a4f5c' }));
    const girl = new Person(svg, dress('lena', { ...k, top: '#7fa48f', bottom: '#5c6a84', sleeve: 1, skirt: '#7fa48f', shoe: '#8a5a55' }));
    const boy = new Person(svg, dress('max', { ...k, top: '#d8a468', bottom: '#5f6a92', sleeve: 1, shoe: '#7d5c68' }));
    const shine = grp(svg, `<rect x="-2400" y="-1400" width="6400" height="4600" fill="#ffe9b8"/>`, { opacity: 0 });
    return (t, now) => {
      const act = t > 0 && t < this.dur, e = t > .5 ? 1 : 0;
      const pt = (p, x, y, o) => p.set({ x, y, fl: [-17, 0], fr: [17, 0], ...o }, now);
      const J = (i, a) => act ? Math.pow(Math.abs(Math.sin(t * 3 + i)), 2) * a : 0;
      pt(dad, 560, 742, { tilt: e * (act ? Math.sin(t * 1.4) * 5 : 3), hl: mix2([-62, -118], [-60, -116], e), hr: mix2([62, -118], [104, -196], 0) });
      pt(mum, 1040, 742, { tilt: e * (act ? Math.sin(t * 1.4 + 2) * 5 : -3), hl: [-57, -112], hr: e ? [78, -210] : [57, -112], bl: 1, br: e ? 1 : -1 });
      const j1 = J(0, 30), j2 = J(1.4, 34);
      pt(girl, 720, 752 - j1, { lift: -j1, tilt: e * (act ? Math.sin(t * 2) * 6 : 4), hl: e ? [-60, -186] : [-46, -72], hr: e ? [62, -192] : [46, -72], bl: e ? -1 : 1, br: e ? 1 : -1 });
      pt(boy, 890, 752 - j2, { lift: -j2, tilt: e * (act ? Math.sin(t * 2 + 1) * 6 : -4), hl: [-46, -72], hr: e ? [70, -196] : [46, -72], bl: 1, br: e ? 1 : -1 });
      let f = 0; if (act) this.list.forEach(q => { const u = t - q[4] - .55; if (u > 0 && u < .5) f = Math.max(f, (1 - u / .5) * .1); }); at(shine, { opacity: R(f * 100) / 100 });
    };
  }
};

/* 7. to have a good time ------------------------------------------------------------------------------- */
SCENES.fair = {
  dur: 9.5,
  bg() {
    const tent = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-210L-150-96V0H150V-96Z" fill="${a}"/>${[-100, 0, 100].map(q => `<path d="M0-210L${q - 25}-96V0H${q + 25}V-96Z" fill="${b}"/>`).join('')}<path d="M-158-98${[0, 1, 2, 3, 4, 5].map(() => 'q26 34 52.600 0').join('')}Z" fill="${shade(a, -.12)}"/><path d="M0-206V-254" stroke="#7d5c68" stroke-width="7"/><path d="M0-252L44-240 0-226Z" fill="#e3bd7c"/><path d="M-34 0C-30-50-14-76 0-92 14-76 30-50 34 0Z" fill="#6f5a72"/></g>`;
    return sky('#8a86bd', '#d7a5b4', '#f7d2a4', { stars: 8 }) + `<circle cx="210" cy="510" r="150" fill="#fff0cc" opacity=".3"/><circle cx="210" cy="510" r="74" fill="#fbe3ae"/>` + cloud(420, 260, 1.1, '#fbe3d6', .6) + cloud(1020, 200, .8, '#fbe3d6', .5) +
      hill(660, 80, '#a796b4') + hill(684, 40, '#98a59c', 10) + tent(70, 694, 1, '#c9868f', '#f3e6d2') + tent(-250, 694, 1.15, '#8296b8', '#f3e6d2') + tent(1640, 694, 1.1, '#7fa48f', '#f3e6d2') + ground('#a8a68a', '#c2b596', 'grass') +
      pennants(-700, 196, 300, 210, 46, 16, FEST) + pennants(1310, 196, 2300, 210, 46, 16, FEST) +
      `<ellipse cx="800" cy="726" rx="470" ry="46" fill="#8f8477" opacity=".45"/><ellipse cx="800" cy="716" rx="250" ry="34" fill="#a5687a"/><ellipse cx="800" cy="706" rx="250" ry="32" fill="#c9868f"/>`;
  },
  build(svg) {
    // the big wheel far away
    const wh = el('g', {}, svg); grp(wh, `<path d="M1270 700L1360 400 1450 700" fill="none" stroke="#7d6f92" stroke-width="15" stroke-linejoin="round"/>`);
    const spin = grp(wh, `<circle r="182" fill="none" stroke="#9186a6" stroke-width="11"/><circle r="156" fill="none" stroke="#9186a6" stroke-width="5"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M0 0V-182" transform="rotate(${i * 45})" stroke="#9186a6" stroke-width="6"/>`).join('')}<circle r="21" fill="#7d6f92"/>`);
    const cab = [...Array(8)].map((_, i) => { const c = FEST[i % 5]; return grp(wh, `<path d="M0 0V16" stroke="#7d6f92" stroke-width="6"/><path d="M-23 14H23L19 24H-19Z" fill="${shade(c, -.2)}"/><path d="M-20 24H20V34H-20Z" fill="#ffe9b8"/><path d="M-23 34H23Q22 58 0 58T-23 34Z" fill="${c}"/>`); });
    const back = el('g', {}, svg);
    // the mast and its roof
    const mast = el('g', {}, svg); grp(mast, `<path d="M762 704V300H838V704Z" fill="#e9d6bd"/><path d="M806 704V300H838V704Z" fill="#cdb39d"/><path d="M750 704H850V640H750ZM750 470H850V492H750ZM750 300H850V330H750Z" fill="#b9787f"/>${STAR(800, 390, .9, '#e3bd7c')}${STAR(800, 560, .9, '#e3bd7c')}`);
    const front = el('g', {}, svg), CX = 800, CY = 268, RX = 310, RY = 38, NS2 = 14;
    const val = [...Array(NS2)].map((_, i) => el('path', { fill: i % 2 ? '#f3e6d2' : '#b9605f' }, svg)), roof = [...Array(NS2)].map((_, i) => el('path', { fill: i % 2 ? '#faf0df' : '#c9736f' }, svg));
    grp(svg, `<path d="M800 168V140" stroke="#7d5c68" stroke-width="8" stroke-linecap="round"/><circle cx="800" cy="140" r="13" fill="#e3bd7c"/>`);
    const lamps = [...Array(14)].map(() => el('circle', { r: 9, fill: '#ffe7ac' }, svg));
    const who = [['lena', { top: '#8fa7cf', bottom: '#5f6a92', skirt: '#8fa7cf', pants: 0 }], ['kai', { top: '#d8a468', bottom: '#5c6a84', deco: stripes('#f0d9ad', 84, 33) }], ['ann', { top: '#a5688c', bottom: '#5f6a92', deco: heart('#f7e3da') }], ['max', { top: '#6f9a8c', bottom: '#6a5a72' }]];
    const riders = who.map(([k, o], i) => { const g = el('g', {}, front), ch = el('path', { stroke: '#8d8299', 'stroke-width': 4.5, fill: 'none' }, g), seat = el('path', { stroke: ['#c9868f', '#8296b8', '#7fa48f', '#e3bd7c'][i], 'stroke-width': 19, 'stroke-linecap': 'round', fill: 'none' }, g); return { g, ch, seat, p: new Person(g, dress(k, { ...o, s: .92, shadow: false, sleeve: .5 })), a: i * Math.PI / 2 + .35 }; });
    const notes = [0, 1, 2, 3, 4].map(i => grp(svg, `<g fill="${['#5a5a86', '#a5466f', '#33785a', '#3a64a6', '#a5466f'][i]}"><ellipse cx="-9" cy="18" rx="12" ry="9"/><path d="M-3 18V-26L26-33V-18L4-12V18Z"/></g>`, { opacity: 0 }));
    // angle = the integral of a speed that grows, holds and falls
    const turn = t => { const T1 = 1.8, T2 = 7.4, T3 = 9.5, W = 1.6644; if (t <= 0) return 0; if (t < T1) return W * t * t / (2 * T1); if (t < T2) return W * (T1 / 2 + t - T1); const u = Math.min(t, T3) - T2, L = T3 - T2; return W * (T1 / 2 + T2 - T1 + u - u * u / (2 * L)) ; };
    const speed = t => t <= 0 ? 0 : t < 1.8 ? t / 1.8 : t < 7.4 ? 1 : clamp(1 - (t - 7.4) / 2.1, 0, 1);
    return (t, now) => {
      const act = t > 0 && t < this.dur, a = turn(t), sp = speed(t), out = t >= this.dur ? .55 : Math.max(io(sp), t > 7.4 ? .55 : 0);
      at(spin, { transform: tr(1360, 400, a * 16) }); cab.forEach((c, i) => { const q = (a * 16 + i * 45 + 22.5) * Math.PI / 180; at(c, { transform: tr(1360 + Math.cos(q) * 182, 400 + Math.sin(q) * 182) }); });
      for (let i = 0; i < NS2; i++) { // striped roof and its edge turn round
        const b0 = a + i * 2 * Math.PI / NS2, b1 = b0 + 2 * Math.PI / NS2, m = (b0 + b1) / 2, p = q => [CX + Math.cos(q) * RX, CY + Math.sin(q) * RY], A = p(b0), B = p(b1), vis = Math.sin(m) > -.12;
        at(roof[i], { d: `M${CX} ${CY - 104}L${R(A[0])} ${R(A[1])}L${R(B[0])} ${R(B[1])}Z`, opacity: Math.sin(m) > -.2 ? 1 : 0 });
        at(val[i], vis ? { opacity: 1, d: `M${R(A[0])} ${R(A[1])}L${R(B[0])} ${R(B[1])}V${R(B[1] + 26)}Q${R((A[0] + B[0]) / 2)} ${R((A[1] + B[1]) / 2 + 54)} ${R(A[0])} ${R(A[1] + 26)}Z` } : { opacity: 0 });
        const s = Math.sin(b0) > 0; at(lamps[i], { cx: R(A[0]), cy: R(A[1] + 6), opacity: s ? (t > 0 ? R(.6 + .4 * Math.sin(now * 6 + i * 2)) : .5) : 0 });
      }
      riders.forEach((r, i) => {
        const q = r.a + a, c = Math.cos(q), s = Math.sin(q), k = .88 + .12 * s, rr = lerp(300, 405, out), x = CX + c * rr, y = lerp(566, 520, out) + s * lerp(26, 52, out), w = act ? now : 0, dir = -s >= 0 ? 1 : -1;
        const top = [CX + c * (RX - 46), CY + 18 + s * (RY - 6)], far = s < 0;
        if (r.far !== far) { r.far = far; (far ? back : front).appendChild(r.g); }
        const S = .92 * k * 1.12; r.p.o.s = S;
        const up = act && sp > .7, wv = Math.sin(w * 6 + i * 2);
        r.p.set({ x, y: y + 70 * S, flip: dir, lx: .4, lean: 0, tilt: act ? wv * 4 : 3, py: 0, mouth: t > .3 ? 'open' : 'smile', eye: t > .3 && (i % 2 || up) ? 'happy' : 'open', fl: [6 + wv * 4, -18], fr: [44 + wv * 5, -24], kl: -1, kr: -1, wind: 0,
          hl: up && i !== 2 ? [-78, -206 + wv * 6] : [-42, -150], hr: up ? [80, -204 - wv * 6] : [42, -150], bl: -1, br: 1 }, now);
        const hip = r.p.world([0, -r.p.o.leg + 12]); at(r.ch, { d: `M${R(top[0] - 9)} ${R(top[1])}L${R(hip[0] - 40 * S)} ${R(hip[1])}M${R(top[0] + 9)} ${R(top[1])}L${R(hip[0] + 40 * S)} ${R(hip[1])}` }); at(r.seat, { d: `M${R(hip[0] - 44 * S)} ${R(hip[1] + 6)}H${R(hip[0] + 44 * S)}` });
      });
      const ord = riders.filter(r => !r.far).sort((u, v) => Math.sin(u.a + a) - Math.sin(v.a + a)), key = ord.map(r => riders.indexOf(r)).join(); if (key !== this.key || this.fr !== front) { this.key = key; this.fr = front; ord.forEach(r => front.appendChild(r.g)); }
      notes.forEach((n, i) => { const u = act ? ((t * .32 + i / 5) % 1) : 0, on = act && t > i * .6 && t < 8.6; at(n, { opacity: on ? R(Math.sin(u * Math.PI) * 10) / 10 : 0, transform: tr(800 + (i - 2) * 190 + Math.sin(u * 6 + i) * 24, 470 - u * 300, Math.sin(u * 6) * 14, 1.05) }); });
    };
  }
};

/* The cover: an old cinema on the corner of two streets ------------------------------------------------------ */
SCENES.cover = {
  dur: 1e9,
  bg() {
    const side = (x0, x1, c) => { // a wall that goes back along the street
      const Y = (x, a, b) => a + (b - a) * (x - x0) / (x1 - x0); let w = '';
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const u = x0 + (x1 - x0) * (.12 + i * .29), v = x0 + (x1 - x0) * (.12 + i * .29 + .17), t = .1 + j * .29, b = t + .17, P = (x, k) => `${R(x)} ${R(lerp(Y(x, 214, 318), Y(x, 712, 690), k))}`; w += `<path d="M${P(u, t)}L${P(v, t)} ${P(v, b)} ${P(u, b)}Z" fill="#6d6b93" stroke="#eadbd6" stroke-width="7" stroke-linejoin="round"/><path class="lit" d="M${P(u, t)}L${P(v, t)} ${P(v, b)} ${P(u, b)}Z" fill="#ffdc92"/>`; }
      return `<path d="M${x0} 214L${x1} 318V690L${x0} 712Z" fill="${c}"/>${w}<path d="M${x0} 192L${x1} 302V328L${x0} 226Z" fill="${shade(c, -.22)}"/>`;
    };
    const poster = (x, c, art) => `<rect x="${x}" y="498" width="112" height="150" rx="6" fill="#6f5a72"/><rect x="${x + 9}" y="507" width="94" height="132" fill="${c}"/>${art}`;
    return sky('#5f6199', '#a487b8', '#f0b9a4', { stars: 46, moon: [1420, 150] }) + cloud(180, 190, 1.1, '#f5dcd6', .35) + `<g opacity=".75">${town(664, 29, ['#b59db8', '#c4a7a8', '#a49bbb', '#cdb0a2'])}</g>` +
      side(470, 96, '#b58c98') + side(1130, 1504, '#a37f96') +
      `<path d="M470 712V120H1130V712Z" fill="#cfa39f"/><path d="M450 96H1150V128H450Z" fill="#8f6a80"/><path d="M590 96Q600 26 800 26T1010 96Z" fill="#b98892"/><path d="M590 96Q600 26 800 26T1010 96" fill="none" stroke="#8f6a80" stroke-width="12"/>` +
      // doors
      glow(800, 620, 380, .8) + `<path d="M654 712V500Q654 480 674 480H926Q946 480 946 500V712Z" fill="#7d5066"/><path d="M672 712V498H792V712ZM808 712V498H928V712Z" fill="#8a7fa8"/><path class="lit" d="M672 712V498H792V712ZM808 712V498H928V712Z" fill="#ffe3a6"/><path d="M780 590v44M820 590v44" stroke="#c9a468" stroke-width="9" stroke-linecap="round"/><path d="M672 660H792V712H672ZM808 660H928V712H808Z" fill="#9a667a"/>` +
      poster(512, '#e7c79a', `<circle cx="568" cy="560" r="30" fill="#b9605f"/><path d="M521 639Q568 580 615 639Z" fill="#6f8fb0"/>`) + poster(976, '#a9c4c0', `<path d="M985 639L1020 560 1046 602 1060 584 1079 639Z" fill="#6f7fa6"/><circle cx="1052" cy="540" r="15" fill="#f7e3b4"/>`) +
      ground('#a08ea6', '#8f7f9c') + `<path d="M600 712H1000L1040 738H560Z" fill="#b9605f"/><path d="M560 738H1040L1120 800H480Z" fill="#a85657"/>` + lamp(60, 716, 300) + lamp(1540, 716, 300) +
      // the lightbox with the name
      `<path d="M372 434H1228L1196 470H404Z" fill="#4f4160"/><rect x="360" y="132" width="880" height="306" rx="22" fill="#5d4a66"/><rect x="396" y="168" width="808" height="234" rx="10" fill="#d9cfd0"/><rect class="lit" x="396" y="168" width="808" height="234" rx="10" fill="#fff3d6"/>` +
      `<g text-anchor="middle" font-family="Fredoka, Trebuchet MS, sans-serif" fill="#3d3552"><text x="800" y="262" font-weight="600" font-size="92">Translator’s</text><text x="800" y="378" font-weight="700" font-size="126" letter-spacing="10">CORNER</text></g>`;
  },
  build(svg) {
    const N = 46, per = 2 * (844 + 270), bulbs = [...Array(N)].map((_, i) => { let d = i / N * per, x, y; if (d < 844) { x = 378 + d; y = 150; } else if ((d -= 844) < 270) { x = 1222; y = 150 + d; } else if ((d -= 270) < 844) { x = 1222 - d; y = 420; } else { x = 378; y = 420 - (d - 844); } const g = el('g', { transform: tr(x, y) }, svg); grp(g, `<circle r="9" fill="#a8909c"/>`); return grp(g, `<circle r="24" fill="url(#glow)"/><circle r="9.5" fill="#fff0c4"/>`, { opacity: 0 }); });
    const P = [['lena', 166, 800, 1, { top: '#c9868f', bottom: '#5f6a92', skirt: '#c9868f', pants: 0, shoe: '#7d5c68', sleeve: .5, deco: heart('#f7e3da') }], ['kai', 316, 812, 1, { top: '#d8a468', bottom: '#5c6a84', shoe: '#efe3d3', deco: stripes('#f0d9ad', 84, 33), sleeve: .45 }], ['ann', 1258, 812, -1, { top: '#6f9a8c', bottom: '#5a6189', shoe: '#e0b25e', sleeve: 1, deco: buttons('#f4ead9') }], ['max', 1412, 800, -1, { top: '#6f8fb0', bottom: '#6a5a72', shoe: '#b9605f', sleeve: .5, deco: '<path d="M-32-52H32V-36H-32Z" fill="#f4ead9"/>' }]]
      .map(([k, x, y, f, o]) => ({ x, y, f, p: new Person(svg, dress(k, { ...o, s: 1.16 })) }));
    const corn = grp(svg, `<path d="M-30-36H30L22 34H-22Z" fill="#f4ead9"/><path d="M-30-36H-16L-12 34H-22ZM-3-36H11L8 34H-1ZM24-36H30L22 34H17Z" fill="#c9605f"/>${[[-20, -42], [-4, -48], [13, -45], [25, -40], [4, -38], [-12, -36]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="10.5" fill="#fbeec6"/>`).join('')}`);
    const tick = grp(svg, `<path d="M-32-17H32V-6A7 7 0 0 0 32 8V19H-32V8A7 7 0 0 0-32-6Z" fill="#f2cf88"/><path d="M12-14V16" stroke="#b98a4a" stroke-width="3.5" stroke-dasharray="5 5"/>${STAR(-10, 1, .3, '#b9605f')}`);
    return (t, now) => {
      const on = t > 0 ? 1 : 0;
      bulbs.forEach((b, i) => at(b, { opacity: on ? ((i + Math.floor(now * 2.2)) % 3 ? 1 : .35) : 0 }));
      const w = on ? now : 0;
      P.forEach((q, i) => { const p = q.p, b = on ? Math.abs(Math.sin(w * 2 + i * 1.6)) * (i % 3 ? 3 : 8) : 0; p.set({ x: q.x, y: q.y - b, lift: -b, flip: q.f, lx: .35, ly: -.25, mouth: on && i % 2 === 0 ? 'open' : 'smile', tilt: on ? Math.sin(w * 1.3 + i) * 3 : 0, fl: [-17, 0], fr: [17, 0], hl: [-46, -72], hr: [46, -72] }, now); });
      P[0].p.set({ hr: on ? [66 + Math.sin(w * 6) * 12, -196] : [46, -72], br: on ? 1 : -1 }, now);
      const c = P[1].p.world([26, -98]); at(corn, { transform: tr(c[0], c[1], 3) }); P[1].p.set({ hl: [4, -92], hr: [50, -96], bl: 1, br: -1 }, now);
      P[2].p.set({ hl: [-44, -70], hr: [58, -128], br: -1 }, now); const k = P[2].p.world([62, -140]); at(tick, { transform: tr(k[0], k[1], -12 + (on ? Math.sin(w * 2) * 5 : 0)) });
      P[3].p.set({ hl: on ? [-64, -190 - Math.sin(w * 5) * 8] : [-46, -72], bl: on ? -1 : 1 }, now);
    };
  }
};
