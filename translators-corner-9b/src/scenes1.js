/* ------------------------------------------------------------------
   Exercise 9b: ten pop-up pages. bg() = the upright page (still),
   build(svg) = the pieces that stand up from the fold: every piece is
   a group made with pop(svg, base line, delay). pose(t, now) moves the
   people: t = seconds since the phrase was right (0 = at rest).
------------------------------------------------------------------- */
const O2 = v => Math.round(clamp(v, 0, 1) * 100) / 100;
const pop = (svg, base, d = 0, html = '') => grp(svg, html, { 'data-b': base, 'data-d': d });
const arc = (A, B, u, h) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u) - Math.sin(u * Math.PI) * h];
const SPARK = (x, y, s, c = '#fff1c4') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-22Q3-3 22 0Q3 3 0 22Q-3 3-22 0Q-3-3 0-22Z" fill="${c}"/>`;
const show = (e, v) => at(e, { opacity: O2(v) });
const talk = (n, k = 0) => Math.sin(n * 11 + k) + Math.sin(n * 7.3 + k * 2) > -.1 ? 'open' : 'smile';
const YAY = (s, n, a = 6) => [s * 97, -194 + Math.sin(n * 9 + s) * a];
const REST = { py: 0, fl: [-17, 0], fr: [17, 0], lift: 0 };

/* a room: wall with a pattern, skirting board, floor */
function room(wall, floor, kind, o = {}) {
  const w2 = o.w2 || shade(wall, .16), f2 = shade(floor, -.14); let s = `<rect x="-2400" y="-1400" width="6400" height="2050" fill="${wall}"/>`;
  if (kind === 'stripe') for (let x = -1196; x < 2800; x += 92) s += `<path d="M${x} -1400H${x + 46}V640H${x}Z" fill="${w2}" opacity=".6"/>`;
  if (kind === 'drop') for (let j = -2; j < 9; j++) for (let i = -5; i < 23; i++) s += `<path d="M${i * 92 + (j & 1) * 46} ${j * 74 + 20}q9-13 0-26-9 13 0 26" fill="${w2}" opacity=".7"/>`;
  if (kind === 'dot') for (let j = -2; j < 9; j++) for (let i = -5; i < 23; i++) s += `<circle cx="${i * 92 + (j & 1) * 46}" cy="${j * 74 + 14}" r="7" fill="${w2}" opacity=".75"/>`;
  if (kind === 'tile') { let d = ''; for (let y = -560; y < 640; y += 80) d += `M-1200 ${y}H2800`; for (let x = -1200; x < 2800; x += 80) d += `M${x} -600V640`; s += `<path d="${d}" stroke="${w2}" stroke-width="5"/>`; }
  if (o.panel) { let d = ''; for (let x = -1200; x < 2800; x += 66) d += `M${x} 452V622`; s += `<path d="M-2400 440H4000V640H-2400Z" fill="${o.panel}"/><path d="${d}" stroke="${shade(o.panel, -.1)}" stroke-width="5"/><path d="M-2400 430H4000V450H-2400Z" fill="${shade(o.panel, .35)}"/>`; }
  s += `<rect x="-2400" y="640" width="6400" height="2800" fill="${floor}"/>`;
  const r = seeded(o.seed || 9);
  if (o.floor === 'check') for (let j = 0; j < 8; j++) { const y = 650 + j * 46; for (let i = -12; i < 26; i++) if ((i + j) & 1) s += `<path d="M${i * 92} ${y}h92v46h-92z" fill="${f2}" opacity=".38"/>`; }
  else for (let j = 0; j < 8; j++) { const y = 690 + j * 46; s += `<path d="M-2400 ${y}H4000" stroke="${f2}" stroke-width="3.5" opacity=".8"/>`; for (let x = -900 + r() * 200; x < 2500; x += 240 + r() * 160) s += `<path d="M${R(x)} ${y}v46" stroke="${f2}" stroke-width="3.5" opacity=".8"/>`; }
  return s + `<path d="M-2400 620H4000V648H-2400Z" fill="${o.skirt || '#f0e2d6'}"/>`;
}
/* a window: sky colours, what is outside */
function pane(x, y, w, h, cols, out = '', fr = '#f4e9dd') {
  const g = grad(cols), id = 'w' + (++gid);
  return `<defs>${g.def}</defs><rect x="${x - 18}" y="${y - 18}" width="${w + 36}" height="${h + 36}" rx="10" fill="${fr}"/><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${g.id})"/>${out}</g><path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h * .45}H${x + w}" stroke="${fr}" stroke-width="9"/><path d="M${x - 34} ${y + h + 16}H${x + w + 34}V${y + h + 34}H${x - 34}Z" fill="${shade(fr, .3)}"/>`;
}
const curtains = (x, y, w, h, c) => `<path d="M${x} ${y}h84C${x + 78} ${y + h * .36} ${x + 58} ${y + h * .7} ${x + 8} ${y + h} ${x - 6} ${y + h * .6} ${x - 4} ${y + h * .3} ${x} ${y}Z" fill="${c}"/><path d="M${x + w} ${y}h-84C${x + w - 78} ${y + h * .36} ${x + w - 58} ${y + h * .7} ${x + w - 8} ${y + h} ${x + w + 6} ${y + h * .6} ${x + w + 4} ${y + h * .3} ${x + w} ${y}Z" fill="${c}"/><path d="M${x + 24} ${y + 14}Q${x + 26} ${y + h * .6} ${x + 14} ${y + h - 44}M${x + 54} ${y + 14}Q${x + 52} ${y + h * .5} ${x + 30} ${y + h - 90}M${x + w - 24} ${y + 14}Q${x + w - 26} ${y + h * .6} ${x + w - 14} ${y + h - 44}M${x + w - 54} ${y + 14}Q${x + w - 52} ${y + h * .5} ${x + w - 30} ${y + h - 90}" stroke="${shade(c, -.14)}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x - 24} ${y - 4}H${x + w + 24}" stroke="#7d5c58" stroke-width="12" stroke-linecap="round"/>`;
const bulb = (x, y, h, c) => `<path d="M${x} -1400V${y}" stroke="#6b5870" stroke-width="5"/>` + glow(x, y + h, 250, .8) + `<path d="M${x - 62} ${y + h}Q${x - 52} ${y} ${x} ${y}T${x + 62} ${y + h}Z" fill="${c}"/><path d="M${x - 62} ${y + h}Q${x} ${y + h + 20} ${x + 62} ${y + h}Z" fill="#8d8a9e"/><path class="lit" d="M${x - 62} ${y + h}Q${x} ${y + h + 20} ${x + 62} ${y + h}Z" fill="#ffe9ae"/>`;
/* steam: curls that rise and fade */
function steam(parent, n = 3, c = '#fffaf2', w = 7) {
  const a = [...Array(n)].map(() => el('path', { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0 }, parent));
  return (x, y, h, o, now, gap = 22) => a.forEach((e, i) => { const u = (now * .42 + i * .37) % 1, X = R(x + (i - (n - 1) / 2) * gap), Y = R(y - u * h); at(e, { opacity: O2(Math.sin(u * Math.PI) * o), d: `M${X} ${Y}q-11-13 0-26t0-26` }); });
}
/* small bubbles / puffs that fly up from points: [x, y, start] */
const awning = (x0, x1, y0, y1, n, c1, c2, ins = 34) => { let s = ''; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, X = u => R(lerp(x0, x1, u)), T = u => R(lerp(x0 + ins, x1 - ins, u)); s += `<path fill="${i % 2 ? c1 : c2}" d="M${T(a)} ${y0}L${T(b)} ${y0}L${X(b)} ${y1}A${R((x1 - x0) / n / 2)} 25 0 0 1 ${X(a)} ${y1}Z"/>`; } return s + `<path d="M${x0} ${y1 - 7}H${x1}V${y1 + 2}H${x0}Z" fill="#3d3552" opacity=".13"/>`; };

const GOODS = {
  apple: (c = '#c9605c') => `<path d="M0-15C-8-24-27-20-27 1-27 19-12 28 0 23 12 28 27 19 27 1 27-20 8-24 0-15Z" fill="${c}"/><path d="M0-15Q0-26 6-31" stroke="#7d5c58" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M5-24Q16-35 24-25 13-17 5-24Z" fill="#7fa06f"/><path d="M-17-4Q-15-12-8-13" class="hl"/>`,
  orange: () => `<circle r="25" fill="#e09a55"/><path d="M-15-6Q-12-15-4-16" class="hl"/><path d="M0-22Q10-32 18-25 11-17 0-22Z" fill="#7fa06f"/>`,
  bread: () => `<path d="M-12 46C-22 28-22-44-6-62 6-68 18-54 15-32 13 0 15 30 8 46Z" fill="#d9a466"/><path d="M-10-34L8-44M-12-12L10-22M-12 10L10 0" stroke="#f0cf9c" stroke-width="6" stroke-linecap="round"/>`,
  carrot: () => `<path d="M0-22Q-15-36-20-48M0-22Q-1-42 0-54M0-22Q13-38 18-47" stroke="#7fa06f" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-15-18Q0-28 15-18Q11 20 0 42Q-11 20-15-18Z" fill="#e08f55"/><path d="M-9-4h9M-1 10h8" stroke="#c87541" stroke-width="3.6" stroke-linecap="round"/>`,
  leek: () => `<path d="M-8 44C-12 20-12-6-7-20L-22-58 -4-40 2-66 8-40 24-56 8-18C12-4 12 22 8 44Z" fill="#8fb07c"/><path d="M-8 44C-11 30-11 14-10 4H10C11 14 11 30 8 44Z" fill="#f1ecd8"/>`,
  tomato: () => `<path d="M-27 2C-27-20-12-23 0-19 12-23 27-20 27 2 27 20 12 25 0 25S-27 20-27 2Z" fill="#cf6459"/><path d="M0-17L-12-26M0-17L12-26M0-17V-29M0-17L-15-15M0-17L15-15" stroke="#7fa06f" stroke-width="5" stroke-linecap="round"/><path d="M-17 0Q-15-8-9-10" class="hl"/>`,
  pepper: () => `<path d="M0-17C-10-26-28-20-26 2-24 22-12 30-4 27 0 30 4 30 6 27 16 30 25 20 26 0 28-20 10-26 0-17Z" fill="#e0b35a"/><path d="M0-17Q-1-29 8-34" stroke="#7fa06f" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-9-12Q-13 6-7 20M9-12Q13 6 8 20" stroke="#c99743" stroke-width="3.6" fill="none"/>`,
  onion: () => `<path d="M0-30C-4-16-27-14-27 5-27 21-12 27 0 27S27 21 27 5C27-14 4-16 0-30Z" fill="#c39ab0"/><path d="M0-18Q-16 2-9 24M0-18Q16 2 9 24" stroke="#a67a93" stroke-width="3.6" fill="none"/>`,
  mushroom: () => `<path d="M-10 0H10Q8 16 12 26H-12Q-8 16-10 0Z" fill="#f1e6d3"/><path d="M-30 4C-30-20-14-28 0-28S30-20 30 4Q0 12-30 4Z" fill="#b98a6c"/><path d="M-18-6Q-14-16-4-19" class="hl"/>`
};
const CHEF = '<path fill="#fbf6ec" d="M-46-36V-68C-82-74-78-122-40-117-30-148 30-148 40-117 78-122 82-74 46-68V-36Q0-52-46-36Z"/><path d="M-46-52Q0-68 46-52M-18-72V-92M18-72V-92" stroke="#dfd3c2" stroke-width="5" fill="none" stroke-linecap="round"/>';
const KERCHIEF = c => `<path fill="${c}" d="M-54-16C-58-62-34-82 0-82S58-62 54-16Q0-48-54-16Z"/><path fill="${shade(c, -.14)}" d="M50-26Q82-34 84-12 66-8 50-20ZM50-22Q74-4 62 12 48 2 46-16Z"/><g fill="#fbf3e4" opacity=".85"><circle cx="-28" cy="-54" r="5"/><circle cx="2" cy="-64" r="5"/><circle cx="30" cy="-52" r="5"/></g>`;

/* 1. to do the shopping: the market stall -------------------------------------------- */
SCENES.shop = {
  dur: 8.6,
  bg: () => sky('#8a9cc6', '#cbb0c8', '#f5d2b2', { seed: 5 }) + `<circle cx="250" cy="300" r="112" fill="#fbe3ad" opacity=".28"/><circle cx="250" cy="300" r="62" fill="#fbe3ad"/>` + cloud(540, 250, .9, '#f7ece6', .6) + cloud(1420, 220, 1.1, '#f7ece6', .5) +
    town(664, 12, ['#d3a79f', '#c99f86', '#b6a3bd', '#d9bd9a', '#a7b0c6'], -700, 2300) + ground('#cbb3a8', '#bca299'),
  build(svg) {
    pop(svg, 694, 0, `<path d="M788 694V300h20V694zM1292 694V300h20V694z" fill="#8a655f"/><path d="M808 330H1292V640H808Z" fill="#8d6880"/><path d="M808 330H1292V362H808Z" fill="#3d3552" opacity=".16"/><path d="M830 424H940V436H830zM1150 424H1270V436H1150z" fill="#b48d93"/><path d="M846 424v-38h22v38zM876 424v-30h20v30zM904 424v-44h22v44z" fill="#e3bd7c"/><path d="M1166 424v-42h26v42zM1200 424v-30h24v30zM1232 424v-38h26v38z" fill="#9cc3b0"/>`);
    const sel = new Person(pop(svg, 716, .1), dress('dad', { top: '#8296b8', bottom: '#5f6a92', sleeve: .5, deco: apron(116, 40, '#f4ead9'), shadow: false }));
    let cr = ''; [['#c9605c', 792], ['#e09a55', 968], ['#8fb07c', 1144]].forEach(([c, x], k) => {
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4 - j; i++) cr += `<circle cx="${x + 30 + i * 34 + j * 17}" cy="${532 - j * 24}" r="21" fill="${shade(c, j ? .08 : -.05)}"/>${k < 2 ? `<path d="M${x + 30 + i * 34 + j * 17} ${512 - j * 24}q2-8 8-9" stroke="#7fa06f" stroke-width="5" fill="none" stroke-linecap="round"/>` : `<path d="M${x + 16 + i * 34 + j * 17} ${532 - j * 24}q14-16 28 0" stroke="#b5cfa0" stroke-width="4" fill="none" stroke-linecap="round"/>`}`;
      cr += `<path d="M${x} 540H${x + 164}V586H${x}Z" fill="#c99f72"/><path d="M${x} 560H${x + 164}" stroke="#ab8259" stroke-width="5"/>`;
    });
    pop(svg, 708, .18, cr + `<path d="M770 580H1330V602H770Z" fill="#a67b70"/><path d="M784 602H1316V708H784Z" fill="#8a655f"/><path d="M784 636H1316M784 672H1316" stroke="#74534f" stroke-width="5"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${790 + i * 75} 602h70l-35 44z" fill="${FEST[i % 5]}"/>`).join(''));
    pop(svg, 694, .26, awning(742, 1358, 214, 304, 9, '#c06f6c', '#f7ecda'));
    const lena = new Person(pop(svg, 712, .34), dress('lena', { top: '#d9a767', bottom: '#5f6a92', skirt: '#8f6a8d', sleeve: .6, pants: .5, shoe: '#7d5c58' }));
    const pm = pop(svg, 712, .42), mum = new Person(pm, dress('mum', { top: '#6f9482', bottom: '#5f6a92', skirt: '#b9787f', sleeve: .7, pants: .4, shoe: '#7d5c58' }));
    const ba = el('g', {}, pm); grp(ba, `<path d="M-58 2C-58-70-40-92 0-92S58-70 58 2" fill="none" stroke="#a87b50" stroke-width="10"/><path d="M-62 2H62V16H-62Z" fill="#8f6743"/>`);
    const kinds = ['bread', 'apple', 'carrot', 'orange', 'leek', 'tomato'], at0 = [[-34, -18, -14], [30, 2, 8], [4, -12, 24], [-10, 2, 0], [44, -22, 16], [-40, 4, 0]];
    const it = kinds.map(k => grp(ba, GOODS[k](), { opacity: 0 }));
    grp(ba, `<path d="M-66 2H66L52 64Q0 76-52 64Z" fill="#c2935f"/><path d="M-64 22H64M-58 42H58M-40 4L-34 68M-14 4L-12 72M14 4L12 72M40 4L34 68" stroke="#a87b50" stroke-width="5"/><path d="M-70-4H70V10H-70Z" fill="#a87b50"/>`);
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .3, P = 1, T0 = .9, end = wave(t, 7, 7.5);
      const B = [654, 590 + (act ? Math.max(0, ...kinds.map((_, i) => Math.sin(wave(t, T0 + i * P + .58, T0 + i * P + .95) * Math.PI))) * 9 : 0)];
      const ph = act && t > .45 && t < T0 + 5.6 * P ? ((t - .5) / P) % 1 : .99, H = ph < .4 ? mix2([948, 528], [914, 452], io(ph / .4)) : mix2([914, 452], [948, 528], io((ph - .4) / .6));
      sel.set({ x: 1010, y: 692, lx: act ? -.8 : -.3, ly: .1, tilt: -3, mouth: act ? talk(n) : 'smile', eye: end > .5 ? 'happy' : 'open', hl: end ? mix2(sel.loc(...H), [-104, -288 + Math.sin(n * 9) * 8], end) : sel.loc(...H), hr: [72, -148], bl: 1, br: -1 }, now);
      at(ba, { transform: tr(B[0], B[1]) });
      mum.set({ x: 560, y: 712, lx: act ? .8 : .5, ly: .1, tilt: 3, mouth: t > 1 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hr: mum.loc(B[0] - 4, B[1] - 88), hl: act && !end ? [-58, -128] : [-50, -112], bl: 1, br: -1 }, now);
      const hop = act && t > 6.9 ? Math.abs(Math.sin((t - 6.9) * 6)) * 24 * (1 - wave(t, 8, 8.5)) : 0, pt = act && t < 6.9 ? 1 : 0;
      lena.set({ x: 352, y: 712 - hop, lift: -hop, lx: .8, ly: pt ? -.1 : 0, tilt: act ? Math.sin(n * 3) * 3 : 3, mouth: t > 0 ? 'open' : 'smile', eye: t >= 6.9 ? 'happy' : 'open', hr: t >= 6.9 ? YAY(1, n) : pt ? [104, -158 + Math.sin(n * 5) * 5] : [42, -78], hl: t >= 6.9 ? YAY(-1, n) : [-44, -74], bl: t >= 6.9 ? -1 : 1, br: t >= 6.9 ? 1 : -1 }, now);
      it.forEach((e, i) => {
        const s = T0 + i * P, u = wave(t, s, s + .62), q = at0[i], h0 = [H[0] - B[0] - 6, H[1] - B[1] - 30];
        const p = u > 0 ? arc([908 - B[0], 424 - B[1]], [q[0], q[1] - 4], u, 90) : h0;
        at(e, { opacity: t >= s - .36 && t > 0 ? 1 : 0, transform: tr(p[0], p[1], u > 0 ? lerp(-40, q[2] + 360 * (i % 2 ? 1 : 0), u) : -20, .92) });
      });
    };
  }
};

/* 2. to make tea ---------------------------------------------------------------------- */
const CUP = (c, c2) => `<ellipse cx="0" cy="2" rx="50" ry="10" fill="${c2}"/><ellipse cx="0" cy="0" rx="42" ry="7" fill="${shade(c2, -.1)}"/><path d="M30-36Q56-38 50-20 44-6 24-10" fill="none" stroke="${c}" stroke-width="8"/><path d="M-35-46H35C35-14 22 0 0 0S-35-14-35-46Z" fill="${c}"/><path d="M-35-46H35C35-38 33-30 31-24Q0-16-31-24C-33-30-35-38-35-46Z" fill="${shade(c, .28)}" opacity=".7"/><ellipse cx="0" cy="-46" rx="35" ry="9" fill="${shade(c, .5)}"/>`;
SCENES.tea = {
  dur: 9.6,
  bg: () => room('#a3b59c', '#a67f70', 'drop', { panel: '#c9b79c' }) + curtains(112, 176, 340, 330, '#c9868f') + pane(176, 200, 212, 216, ['#6f76ab', '#c9a0b4', '#f2c9a4'], hill(380, 30, '#8a7c9c') + `<circle cx="330" cy="256" r="22" fill="#fbeccb"/>`) +
    bulb(800, 150, 74, '#c97f6e') + `<path d="M1180 300H1492V316H1180Z" fill="#8a655f"/><path d="M1200 300v-62h44v62zM1256 300v-50h44v50z" fill="#d9c7a8"/><path d="M1196 238h52v-14h-52zM1252 250h52v-14h-52z" fill="#b9787f"/><path d="M1326 300Q1314 246 1350 240T1374 300Z" fill="#8296b8"/><path d="M1336 244h28v-16h-28z" fill="#6f80a4"/><path d="M1400 300v-44h62v44z" fill="#d9a767"/><path d="M1400 272h62" stroke="#f0d9ad" stroke-width="8"/>` +
    [1212, 1290, 1368, 1446].map((x, i) => `<path d="M${x} 316v22" stroke="#6b5870" stroke-width="5"/><path d="M${x - 18} 338h36v20q0 16-18 16t-18-16z" fill="${['#c9868f', '#e3bd7c', '#8fb0a4', '#a9b4cf'][i]}"/>`).join(''),
  build(svg) {
    const kai = new Person(pop(svg, 716, .1), dress('kai', { top: '#d9a767', sleeve: 1, deco: stripes('#f0d9ad', 84, 33), shadow: false, legs: false }));
    const mia = new Person(pop(svg, 716, .18), dress('mia', { top: '#a5688c', sleeve: 1, shadow: false, legs: false }));
    const gran = new Person(pop(svg, 716, .28), dress('gran', { top: '#7f93bd', bottom: '#5f6a92', sleeve: .7, extra: GLASSES, deco: apron(106, 40, '#f7ecda'), shadow: false }));
    const g = pop(svg, 724, 0);
    grp(g, `<path d="M352 604Q352 690 366 724Q410 700 454 722T546 722T640 724T734 724T828 724T922 724T1016 724T1110 724T1204 722T1234 724Q1248 690 1248 604Z" fill="#f3e6d4"/><path d="M352 604Q352 640 356 668Q800 716 1244 668Q1248 640 1248 604Z" fill="#c9868f" opacity=".32"/><ellipse cx="800" cy="604" rx="448" ry="46" fill="#fbf3e6"/><ellipse cx="800" cy="604" rx="410" ry="37" fill="none" stroke="#d9a3a0" stroke-width="5" stroke-dasharray="2 17" stroke-linecap="round"/>`);
    grp(g, `<ellipse cx="1090" cy="606" rx="62" ry="13" fill="#a9b8cf"/>` + [[1058, 594], [1088, 590], [1118, 595], [1074, 578], [1104, 578]].map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="21" ry="11" fill="#d9a466"/><circle cx="${q[0] - 5}" cy="${q[1] - 3}" r="3.4" fill="#8a5a4a"/><circle cx="${q[0] + 7}" cy="${q[1] + 1}" r="3.4" fill="#8a5a4a"/>`).join('') + `<path d="M448 608v-40q0-8 8-8h42q8 0 8 8v40q-28 9-58 0z" fill="#b9505a"/><path d="M444 566h66v-16h-66z" fill="#f4ead9"/>`);
    const C = [[590, 606, '#8296b8', '#dfe4ee'], [716, 622, '#c9868f', '#f2dcd6'], [950, 608, '#7fa48f', '#dfe9dd']];
    const cups = C.map(c => { const e = el('g', {}, g); grp(e, CUP(c[2], c[3])); const tea = el('ellipse', { cx: 0, cy: -45, rx: 30, ry: 7, fill: '#b9743f', opacity: 0 }, e); return { e, tea, st: steam(g, 2) }; });
    const jet = el('path', { fill: 'none', stroke: '#c07d45', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0 }, g);
    const pot = el('g', {}, g); grp(pot, `<path d="M52-26C104-44 108 34 50 24" fill="none" stroke="#a85f5c" stroke-width="13" stroke-linecap="round"/><path d="M-46 14C-80 10-78-30-106-42L-92-52C-62-40-62-16-44-16Z" fill="#a85f5c"/><path d="M-62-2C-62-38-34-52 0-52S62-38 62-2 34 44 0 44-62 34-62-2Z" fill="#c9706b"/><path d="M-62-2C-62 34-34 44 0 44S62 34 62-2C56 16 26 26 0 26S-56 16-62-2Z" fill="#a85f5c" opacity=".7"/><path d="M-34-46Q0-62 34-46L28-38Q0-50-28-38Z" fill="#f4ead9"/><circle cy="-62" r="10" fill="#f4ead9"/>` + [[-24, -8], [0, -2], [24, -8]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="6.5" fill="#f4ead9"/>`).join('') + `<path d="M-46-24Q-38-38-24-42" class="hl"/>`);
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, P = 2, T0 = .5;
      let px = 846, py = 560, rot = 0, gx = 706, k = -1, pour = 0;
      const stop = i => C[i][0] + 110;
      if (t > 0) {
        const i = clamp(Math.floor((t - T0) / P), 0, 2), u = (t - T0) / P - i; k = i;
        const from = i ? [stop(i - 1), 498] : [846, 560];
        const a = io(clamp(u / .3, 0, 1)), til = io(clamp((u - .28) / .12, 0, 1)) * (1 - io(clamp((u - .8) / .14, 0, 1)));
        [px, py] = mix2(from, [stop(i), 498], a); py -= Math.sin(a * Math.PI) * 20; rot = -27 * til; pour = til > .9 ? 1 : 0;
        const bk = io(wave(t, T0 + 3 * P - .1, T0 + 3 * P + .7)); if (bk) { [px, py] = mix2([stop(2), 498], [846, 560], bk); rot = 0; pour = 0; }
        gx = px - 8;
      } else gx = 838;
      at(pot, { transform: tr(px, py, rot) });
      const q = rot * Math.PI / 180, W = (x, y) => [px + x * Math.cos(q) - y * Math.sin(q), py + x * Math.sin(q) + y * Math.cos(q)], tip = W(-100, -46), hd = W(82, -2);
      const done = t >= T0 + 3 * P;
      gran.set({ x: gx, y: 656 - (act && !pour && t < 7.4 ? Math.abs(Math.sin(t * 8)) * 4 : 0), lx: pour ? -.7 : -.1, ly: .5, tilt: pour ? -5 : 0, mouth: done ? 'open' : 'smile', eye: done && (t * .6 % 1 > .3 || !act) ? 'happy' : 'open', hr: gran.loc(hd[0], hd[1]), hl: gran.loc(px - 58, py + 22), bl: 1, br: -1 }, now);
      const dr = io(wave(t, 7.5, 8.2));
      cups.forEach((c, i) => {
        const s = T0 + i * P + .8, f = wave(t, s, s + .85), own = i === 0 ? kai : i === 2 ? mia : null, to = i === 0 ? [494, 560] : [1210, 560], u = own ? dr : 0;
        const p = mix2([C[i][0], C[i][1]], to, u); at(c.e, { transform: tr(p[0], p[1], 0) }); show(c.tea, f);
        c.st(p[0], p[1] - 56, 84, act ? f * (1 - wave(t, 9.1, 9.5) * .5) : t > 0 ? .5 : 0, act ? now : 1.25);
      });
      const cx = k >= 0 ? C[k][0] : 0; at(jet, { opacity: pour, d: `M${R(tip[0] - 2)} ${R(tip[1] + 4)}Q${R(cx + 2)} ${R(tip[1] + 16)} ${cx} ${C[Math.max(k, 0)][1] - 46}` });
      const kid = (p, x, d, i) => p.set({ x, y: 694, flip: 1, lx: dr ? d * .3 : act ? clamp((px - x) / 300, -1, 1) : d * .6, ly: dr > .5 ? .5 : .2, tilt: act && !dr ? Math.sin(t * 2.4 + i) * 3 : d * 3, mouth: dr > .4 ? 'smile' : t > 0 ? talk(n * .5, i) : 'smile', eye: dr > .7 ? 'happy' : 'open', hl: dr ? p.loc(lerp(x - 34, i ? 1174 : 458, dr), lerp(574, 538, dr)) : p.loc(x - 36, 572), hr: dr ? p.loc(lerp(x + 34, i ? 1242 : 530, dr), lerp(574, 538, dr)) : p.loc(x + 36, 572), bl: 1, br: -1 }, now);
      kid(kai, 486, 1, 0); kid(mia, 1210, -1, 1);
    };
  }
};

/* 3. to make decorations -------------------------------------------------------------- */
const FLAKE = (c = '#fdf8ee') => [0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="M0 0V-44M0-26L-12-38M0-26L12-38M0-12L-9-21M0-12L9-21" stroke="${c}" stroke-width="6.5" stroke-linecap="round" fill="none"/>`).join('');
SCENES.decor = {
  dur: 9,
  bg: () => room('#a3add0', '#a5796c', 'stripe', { w2: '#b3bcda' }) + pane(118, 330, 190, 190, ['#555b94', '#9a86b4'], `<path d="M118 486Q210 452 308 484V530H118Z" fill="#e3e6f2"/>` + [[150, 370], [200, 400], [260, 356], [286, 420], [170, 446], [236, 452]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="#fff"/>`).join('')) +
    `<circle cx="196" cy="226" r="8" fill="#7d5c58"/><circle cx="1452" cy="330" r="8" fill="#7d5c58"/>`,
  build(svg) {
    const sp = pop(svg, 660, .5), tg = [[394, 404, 1], [452, 232, 1.1], [666, 246, 1], [934, 250, 1.1], [1150, 250, 1], [1128, 436, .9]];
    const wall = tg.map((q, i) => grp(sp, i % 2 ? STAR(0, 0, 1.25, ['#f0c978', '#e59a8d', '#f0c978'][i >> 1]) : FLAKE(), { opacity: 0 }));
    const ch = el('g', {}, sp), N = 30, rings = [...Array(N)].map((_, i) => el('ellipse', { rx: 23, ry: 14, fill: 'none', stroke: ['#c9706b', '#f0c978', '#7fa48f', '#8f6a8d', '#e59a6d'][i % 5], 'stroke-width': 9, opacity: 0 }, ch));
    const mia = new Person(pop(svg, 712, .1), dress('mia', { top: '#c9868f', bottom: '#6a5a72', sleeve: .6, shoe: '#7d5c58' }));
    const ann = new Person(pop(svg, 712, .18), dress('ann', { top: '#7fa48f', bottom: '#5f6a92', sleeve: .6, shoe: '#e0b25e', deco: heart('#f4ead9') }));
    const pt = pop(svg, 712, .28);
    grp(pt, `<path d="M540 618h22v94h-22zM1038 618h22v94h-22z" fill="#8a655f"/><path d="M496 594H1104V622H496Z" fill="#b98a6c"/><path d="M496 594H1104V602H496Z" fill="#d3a888"/>` +
      `<path d="M526 594l-8-20 74-6 6 26z" fill="#c9706b"/><path d="M590 594l4-24 70 6-4 18z" fill="#f0c978"/><path d="M742 594l-4-20 62-6 6 26z" fill="#8f6a8d"/><path d="M806 594l2-18 56 4-2 14z" fill="#7fa48f"/><path d="M1010 594v-46h34v46z" fill="#f4ead9"/><path d="M1016 548v-12h22v12z" fill="#c9706b"/><path d="M1064 594v-34h32v34z" fill="#8296b8"/><path d="M1070 560l-6-40M1080 560v-46M1090 560l8-38" stroke="#e3bd7c" stroke-width="6" stroke-linecap="round"/>`);
    const work = [grp(pt, `<path d="M-30-24L0-44 30-24 30 14 0 32-30 14Z" fill="#fdf8ee"/><path d="M0-44V32M-30-24L30 14M30-24L-30 14" stroke="#d9dbe8" stroke-width="3.5"/>`), grp(pt, STAR(0, 0, 1.15, '#f0c978'))];
    const sc = [grp(pt, `<path d="M0 0L34-7" stroke="#b9bccb" stroke-width="8" stroke-linecap="round"/><circle cx="-13" cy="6" r="10" fill="none" stroke="#c9605c" stroke-width="6"/>`), grp(pt, `<path d="M0 0L34 7" stroke="#d7d9e3" stroke-width="8" stroke-linecap="round"/><circle cx="-13" cy="-6" r="10" fill="none" stroke="#c9605c" stroke-width="6"/>`)];
    const brush = grp(pt, '<path d="M0 0L34-50" stroke="#a87b50" stroke-width="8" stroke-linecap="round"/><path d="M-9 12Q-9-4 3-8L9-2Q8 10-9 12Z" fill="#e59a6d"/>');
    const ps = pop(svg, 712, .38, `<path d="M1266 640h132v18h-132z" fill="#b98a6c"/><path d="M1282 658l-14 54M1382 658l14 54M1276 690h112" stroke="#8a655f" stroke-width="13" stroke-linecap="round"/>`);
    const max = new Person(ps, dress('max', { top: '#d9a767', bottom: '#5f6a92', sleeve: .6, shoe: '#7d5c58', deco: stripes('#f0d9ad', 84, 33), armsTop: true, shadow: false }));
    const gl = [...Array(12)].map((_, i) => grp(svg, SPARK(0, 0, .5, ['#fff1c4', '#ffe0a0'][i % 2]), { opacity: 0 }));
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .3, gr = wave(t, .5, 5), up = io(wave(t, 5.2, 6.1)), end = wave(t, 7, 7.5);
      // the paper chain grows ring by ring towards his hand, then goes up on the nail
      const A = [196, 226], H = mix2([1418, 470], [1452, 330], up), hb = [H[0], H[1]], sag = 74;
      rings.forEach((r, i) => { const o = clamp(gr * N - i, 0, 1), u = (i + .5) / N, p = along(A, hb, sag, u), q = along(A, hb, sag, Math.min(1, u + .01)); at(r, { opacity: O2(o * 2), transform: tr(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 57.3 + (i % 2 ? 7 : -7), .5 + .5 * outBack(o)) }); });
      const hop = act && t > 6.4 ? Math.abs(Math.sin((t - 6.4) * 5)) * 8 * (1 - wave(t, 8, 8.6)) : 0;
      const hw = t > 6.3 ? YAY(1, n) : max.loc(H[0], H[1]);
      max.set({ x: 1332, y: 640 - hop, lx: up > .5 ? -.5 : .5, ly: up > 0 && t < 6.3 ? -.5 : 0, tilt: up && t < 6.3 ? 5 : 0, mouth: t > 1 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hr: t > 0 ? hw : [44, -96], hl: t > 6.3 ? YAY(-1, n) : t > 0 ? mix2([-40, -90], max.loc(H[0] - 60, H[1] + 34), .3) : [-44, -76], bl: t > 6.3 ? -1 : 1, br: t > 6.3 ? 1 : -1 }, now);
      // flakes and stars leave the table and find their place on the wall
      let m = [0, 0];
      wall.forEach((e, j) => { const s = .9 + j * .9, u = wave(t, s, s + 1), S0 = j % 2 ? [922, 552] : [648, 548], p = arc(S0, tg[j], io(u), 90); if (u > 0 && u < 1) m[j % 2] = 1; at(e, { opacity: u > 0 ? 1 : 0, transform: tr(p[0], p[1], lerp(j % 2 ? -200 : 180, j * 9 - 20, io(u)) + (act && u >= 1 ? Math.sin(n * 2 + j) * 3 : 0), tg[j][2] * lerp(.6, 1, outBack(u))) }); });
      const cut = act && t < 6.2, sn = cut ? Math.abs(Math.sin(n * 10)) * 20 : 10, W = [[648, 560], [922, 560]], left = t >= 6.2 ? 0 : 1;
      work.forEach((w, i) => at(w, { opacity: left && !(t > 0 && ((t - .9 - i * .9 + 1.8) % 1.8) < .5 && t > .9 + i * .9) ? 1 : 0, transform: tr(W[i][0], W[i][1], i ? 0 : Math.sin(cut ? n * 2 : 0) * 8, .95) }));
      const sx = 690 + (cut ? Math.sin(n * 5) * 4 : 0); sc.forEach((e, i) => at(e, { opacity: end ? 0 : 1, transform: tr(sx, 560, 180 + (i ? sn : -sn)) }));
      const bx = 950 + (cut ? Math.sin(n * 7) * 14 : 0), by = 552 + (cut ? Math.cos(n * 9) * 6 : 0); at(brush, { opacity: end ? 0 : 1, transform: tr(bx, by) });
      const cheer = s => YAY(s, n), j1 = act && end ? Math.abs(Math.sin(t * 6)) * 14 * (1 - wave(t, 8.3, 8.8)) : 0;
      mia.set({ x: 660, y: 712 - j1, lift: -j1, lx: t > 0 && m[0] ? -.3 : .1, ly: end ? -.6 : m[0] ? -.6 : .7, tilt: act ? Math.sin(n * 2) * 3 : 0, mouth: t > .8 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hl: end ? cheer(-1) : mia.loc(622, 566), hr: end ? cheer(1) : mia.loc(sx + 12, 560), bl: end ? -1 : 1, br: end ? 1 : -1 }, now);
      ann.set({ x: 932, y: 712 - j1 * .8, lift: -j1 * .8, lx: m[1] ? .3 : -.1, ly: end ? -.6 : m[1] ? -.6 : .7, tilt: act ? Math.sin(n * 2 + 2) * 3 : 0, mouth: t > 1.6 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hl: end ? cheer(-1) : ann.loc(894, 568), hr: end ? cheer(1) : ann.loc(bx + 20, by - 30), bl: end ? -1 : 1, br: end ? 1 : -1 }, now);
      gl.forEach((e, i) => { const j = i % 6, u = wave(t, 1.9 + j * .9 + (i > 5 ? .1 : 0), 2.7 + j * .9), a = i * 2.1; at(e, { opacity: O2(u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0), transform: tr(tg[j][0] + Math.cos(a) * (36 + 40 * u), tg[j][1] + Math.sin(a) * (36 + 40 * u), u * 90) }); });
    };
  }
};

/* 4. to make a dish ------------------------------------------------------------------- */
SCENES.dish = {
  dur: 9,
  bg: () => room('#e0b79c', '#8f7f92', 'tile', { w2: '#ecccb6', floor: 'check' }) + `<path d="M700 -1400H900V232H700Z" fill="#b9a7ae"/><path d="M640 300L694 226H906L960 300V330H640Z" fill="#cdbcc0"/><path d="M640 300H960V330H640Z" fill="#a893a0"/>` + glow(800, 400, 230, .6) +
    `<path d="M150 318H480V334H150Z" fill="#8a655f"/><path d="M172 318v-54h40v54zM224 318v-40h36v40z" fill="#f4ead9"/><path d="M168 264h48v-12h-48zM220 278h44v-12h-44z" fill="#7fa48f"/><path d="M286 318q-12-60 26-64 34 4 24 64z" fill="#c9706b"/><path d="M360 318v-70q0-10 10-10h14q10 0 10 10v70z" fill="#7fa06f"/><path d="M366 238v-22h22v22z" fill="#a87b50"/><path d="M412 318v-46h46v46z" fill="#8296b8"/>` +
    [180, 262, 344, 426].map((x, i) => `<path d="M${x} 334v26" stroke="#6b5870" stroke-width="5"/>${i % 2 ? `<path d="M${x} 360v44" stroke="#8d8a9e" stroke-width="9" stroke-linecap="round"/><ellipse cx="${x}" cy="420" rx="17" ry="20" fill="#8d8a9e"/>` : `<circle cx="${x}" cy="392" r="34" fill="#6f6480"/><path d="M${x} 426v30" stroke="#6f6480" stroke-width="12" stroke-linecap="round"/>`}`).join('') +
    pane(1210, 200, 210, 200, ['#8fa9cf', '#d3cfe0', '#f6dcc0'], hill(360, 26, '#9db08f') + `<circle cx="1260" cy="246" r="20" fill="#fbe3ad"/>`),
  build(svg) {
    pop(svg, 708, 0, `<path d="M664 566H936V708H664Z" fill="#efe3d6"/><path d="M664 566H936V590H664Z" fill="#6f6480"/><path d="M652 552H948V570H652Z" fill="#4f4160"/><path d="M700 612H900V690H700Z" fill="#5c4f6b"/><path class="lit" d="M708 620H892V682H708Z" fill="#f0a868"/><path d="M700 604H900" stroke="#b9a7ae" stroke-width="8" stroke-linecap="round"/>` + [690, 730, 870, 910].map(x => `<circle cx="${x}" cy="579" r="7" fill="#e3c48a"/>`).join(''));
    const pd = pop(svg, 712, .1), dad = new Person(pd, dress('dad', { top: '#f4ead9', bottom: '#5f6a92', sleeve: .8, deco: apron(116, 40, '#c9706b'), extra: CHEF }));
    const pp = pop(svg, 560, .2), lad = el('path', { fill: 'none', stroke: '#8d8a9e', 'stroke-width': 11, 'stroke-linecap': 'round' }, pp);
    grp(pp, `<ellipse cx="800" cy="470" rx="88" ry="17" fill="#4f6f7c"/>`); const soup = el('ellipse', { cx: 800, cy: 473, rx: 76, ry: 12, fill: '#d98f55', opacity: .25 }, pp);
    const lad2 = el('path', { fill: 'none', stroke: '#a3a0b2', 'stroke-width': 11, 'stroke-linecap': 'round' }, pp);
    const fly = el('g', {}, pp);
    grp(pp, `<path d="M712 470Q800 500 888 470V536Q888 556 868 556H732Q712 556 712 536Z" fill="#6f95a3"/><path d="M712 520V536Q712 556 732 556H868Q888 556 888 536V520Q800 546 712 520Z" fill="#587b88"/><path d="M712 488h-22q-10 0-10 10v8q0 10 10 10h22M888 488h22q10 0 10 10v8q0 10-10 10h-22" fill="none" stroke="#4f6f7c" stroke-width="10"/><path d="M734 496Q736 520 744 534" class="hl"/>`);
    const st = steam(pp, 5, '#fffaf2', 10);
    const pl = pop(svg, 712, .34), lena = new Person(pl, dress('lena', { top: '#8296b8', bottom: '#6a5a72', sleeve: .6, deco: apron(84, 32, '#f7ecda'), extra: CHEF, shadow: false }));
    const ptb = pop(svg, 712, .42, `<path d="M1064 622h22v90h-22zM1374 622h22v90h-22z" fill="#7d5c58"/><path d="M1030 598H1430V626H1030Z" fill="#a67b70"/><path d="M1030 598H1430V606H1030Z" fill="#c29888"/><path d="M1092 586H1368V600H1092Z" fill="#e3c48a"/>`);
    const V = ['carrot', 'tomato', 'mushroom', 'pepper', 'onion'], X = [1122, 1176, 1230, 1286, 1338];
    const veg = V.map(k => grp(fly, GOODS[k]())), splash = [...Array(10)].map(() => el('circle', { r: 6, fill: '#e9b27c', opacity: 0 }, pp));
    // flying vegetables must cross in front of the table, so they live in the pot's group, which is drawn before it; the table is low enough
    svg.appendChild(pp);
    const PLATE = `<ellipse cx="0" cy="6" rx="112" ry="17" fill="#dfe4ee"/><ellipse cx="0" cy="1" rx="96" ry="12" fill="#b9c2d6"/><path d="M-80 0C-78-44-40-62 0-62S78-44 80 0Q0 16-80 0Z" fill="#d98f55"/>` + [[-46, -26, '#cf6459', 15], [-16, -46, '#e0b35a', 14], [18, -44, '#cf6459', 13], [46, -24, '#e0b35a', 15], [0, -20, '#c39ab0', 15], [-28, -8, '#e08f55', 13], [30, -6, '#b98a6c', 13]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[3]}" fill="${q[2]}"/>`).join('') + `<path d="M-6-60Q-20-84-4-92 4-78 4-60Q10-82 24-80 24-64 8-56Z" fill="#7fa06f"/>`;
    const dish = grp(svg, PLATE, { opacity: 0 }), st2 = steam(svg, 3, '#fffaf2', 8), ry = grp(svg, [[-136, -6, .8], [136, -14, .9], [122, -74, .55], [-124, -60, .5]].map(q => SPARK(...q, '#fffbe9')).join(''), { opacity: 0 });
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, P = .85, T0 = .7, sv = io(wave(t, 6.1, 6.9)), D = [lerp(790, 640, sv), lerp(470, 530, sv) - Math.sin(sv * Math.PI) * 90];
      const ang = act && t < 6 ? t * 4.4 : .6, tip = [800 + Math.cos(ang) * 34, 474 + Math.sin(ang) * 7], h = [706 + Math.cos(ang) * 12, 428 + Math.sin(ang) * 6];
      const stir = t > 0 && t < 6; at(lad, { d: 'M0 0', opacity: 0 }); at(lad2, { opacity: 1, d: stir || t <= 0 ? `M${R(tip[0])} ${R(tip[1])}L${R(h[0] - 6)} ${R(h[1] - 22)}` : 'M822 474L868 372' });
      dad.set({ x: 582, y: 712, lx: sv > .5 ? .2 : .8, ly: sv > .5 ? .2 : .3, tilt: sv > .5 ? -3 : 4, mouth: t > 5.9 ? 'open' : act ? talk(n * .6) : 'smile', eye: sv > .8 ? 'happy' : 'open', hr: sv ? mix2(dad.loc(h[0], h[1]), dad.loc(D[0] + 74, D[1] + 14), clamp(sv * 1.6, 0, 1)) : dad.loc(h[0], h[1]), hl: sv ? mix2([-46, -128], dad.loc(D[0] - 84, D[1] + 14), clamp(sv * 1.6, 0, 1)) : [-64, -142], bl: 1, br: -1 }, now);
      let hx = null; veg.forEach((e, i) => {
        const s = T0 + i * P, u = wave(t, s, s + .75), p = arc([X[i], 568], [800 + (i - 2) * 16, 462], u, 210 - i * 6); if (t > s - .3 && t < s + .25) hx = [p[0], Math.max(p[1] + 16, 470)];
        at(e, { opacity: u >= 1 ? 0 : 1, transform: tr(p[0], p[1] + Math.max(0, u - .92) * 300, u * -360 + (i % 2 ? 8 : -8), .95) });
      });
      splash.forEach((c, i) => { const j = i >> 1, s = T0 + j * P + .74, u = wave(t, s, s + .5), d = i % 2 ? 1 : -1; at(c, { opacity: u > 0 && u < 1 ? 1 : 0, cx: R(800 + (j - 2) * 16 + d * 46 * u), cy: R(462 - Math.sin(u * Math.PI) * 46) }); });
      at(soup, { opacity: O2(.25 + wave(t, 1.4, 5) * .75) }); st(800, 446, 170, act ? wave(t, 1.6, 4) * (1 - wave(t, 8.2, 8.9) * .4) : t > 0 ? .5 : 0, act ? now : 1.3, 30);
      const fin = t > 6.6, hop = act && fin ? Math.abs(Math.sin(t * 6)) * 16 * (1 - wave(t, 8.2, 8.8)) : 0;
      lena.set({ x: 1230, y: 716 - hop, lx: act ? -.7 : -.2, ly: fin ? 0 : .4, tilt: act ? Math.sin(n * 2.4) * 3 : 0, mouth: t > .6 ? 'open' : 'smile', eye: fin ? 'happy' : 'open', hl: fin ? YAY(-1, n) : hx ? lena.loc(hx[0] - 4, hx[1]) : lena.loc(1180, 566), hr: fin ? YAY(1, n) : lena.loc(1288, 566), bl: fin ? -1 : 1, br: fin ? 1 : -1 }, now);
      at(dish, { opacity: sv > .02 ? 1 : 0, transform: tr(D[0], D[1], Math.sin(sv * Math.PI) * -12, lerp(.35, .94, outBack(sv))) }); st2(D[0] + 56, D[1] - 60, 90, sv > .9 ? .9 : 0, act ? now : 1.2, 34);
      const o = wave(t, 6.9, 7.3); at(ry, { opacity: O2(o * (act ? .7 + .3 * Math.sin(n * 8) : .9)), transform: tr(D[0], D[1], 0) });
    };
  }
};

/* 5. to do the dusting ---------------------------------------------------------------- */
SCENES.dust = {
  dur: 9,
  bg: () => room('#dcb583', '#8a6a74', 'dot', { w2: '#e9cca2' }) + curtains(104, 172, 300, 340, '#8fa08a') + pane(164, 196, 180, 220, ['#8fa9cf', '#c3cfe4', '#f4dccd'], cloud(240, 260, .5, '#fff', .8) + hill(390, 24, '#9db08f')) +
    `<rect x="700" y="182" width="230" height="160" rx="8" fill="#a87b50"/><rect x="716" y="198" width="198" height="128" fill="#a9c0c9"/><path d="M716 300l58-60 44 42 34-28 62 46v26H716z" fill="#6f9482"/><circle cx="870" cy="228" r="15" fill="#fbe3ad"/><rect x="986" y="214" width="116" height="128" rx="8" fill="#a5687a"/><rect x="999" y="227" width="90" height="102" fill="#f4ead9"/>` + `<g transform="translate(1044 336) scale(.9)">${heart('#c9706b')}</g>`,
  build(svg) {
    const X = [468, 604, 744, 886, 1024], g = pop(svg, 708, 0);
    grp(g, `<path d="M400 540H1092V708H400Z" fill="#9a6f66"/><path d="M382 520H1110V544H382Z" fill="#b98a7c"/><path d="M382 520H1110V527H382Z" fill="#d3a898"/>` + [0, 1, 2, 3].map(i => `<path d="M${418 + i * 168} 562h152v126h-152z" fill="#a97d72"/><path d="M${418 + i * 168} 562h152v126h-152z" fill="none" stroke="#85605a" stroke-width="5"/><circle cx="${i % 2 ? 436 + i * 168 : 552 + i * 168}" cy="624" r="7" fill="#e3c48a"/>`).join(''));
    const O = [
      `<path d="M-30 0C-52-30-34-62-16-78V-96H16V-78C34-62 52-30 30 0Z" fill="#7f93bd"/><path d="M-38-34Q0-22 38-34" stroke="#dfe4ee" stroke-width="8" fill="none"/><path d="M0-96C-6-124-30-130-36-142M0-96C2-130 4-140 2-158M0-96C8-122 28-128 36-138" stroke="#7fa06f" stroke-width="6" fill="none"/><circle cx="-38" cy="-146" r="15" fill="#e59a8d"/><circle cx="2" cy="-162" r="16" fill="#f0c978"/><circle cx="38" cy="-142" r="15" fill="#c9868f"/>`,
      `<path d="M-44 0V-20H44V0Z" fill="#7d5c58"/><path d="M-50-20V-62Q-50-112 0-112T50-62V-20Z" fill="#a5687a"/><circle cy="-62" r="33" fill="#fbf3e6"/><path d="M0-62V-84M0-62L15-54" stroke="#3d3552" stroke-width="6" stroke-linecap="round"/><path d="M-36-96Q-20-108-4-108" class="hl"/>`,
      `<path d="M-30 0H30L20-14H-20Z" fill="#8a655f"/><path d="M0-14V-24" stroke="#8a655f" stroke-width="9"/><path d="M-50-72A50 50 0 0 0 36-36" fill="none" stroke="#c9a468" stroke-width="8"/><circle cy="-72" r="44" fill="#8fb0c9"/><path d="M-26-104Q-8-100-12-84T-34-62Q-44-74-41-84-36-98-26-104ZM8-52Q26-60 36-50 26-34 8-34 2-44 8-52ZM10-108Q28-104 36-88 24-82 16-92Z" fill="#8fb07c"/><path d="M-26-94Q-18-104-8-107" class="hl"/>`,
      `<path d="M-24 0H24V-14H-24Z" fill="#7d5c58"/><path d="M-6-14H6V-36H-6Z" fill="#d9a767"/><path d="M-32-104H32C32-60 20-34 0-34S-32-60-32-104Z" fill="#e3bd7c"/><path d="M-32-96C-58-98-54-60-24-60M32-96C58-98 54-60 24-60" fill="none" stroke="#d9a767" stroke-width="8"/>${STAR(0, -74, .55, '#fbf3e0')}`,
      `<rect x="-44" y="-112" width="88" height="108" rx="6" fill="#8296b8" transform="rotate(-4)"/><rect x="-33" y="-101" width="66" height="86" fill="#f4ead9" transform="rotate(-4)"/><circle cx="-6" cy="-66" r="17" fill="#c98f68"/><path d="M-30-16Q-4-54 22-20Z" fill="#c9706b"/>`];
    const ob = X.map((x, i) => { const e = grp(g, O[i], { transform: tr(x, 521) }); return e; });
    const veil = X.map((x, i) => grp(g, `<path d="M-46 0C-54-40-44-${[130, 92, 92, 84, 88][i]} -20-${[150, 108, 110, 100, 108][i]} 0-${[172, 120, 122, 110, 118][i]} 24-${[150, 108, 108, 100, 108][i]} 46-${[120, 86, 86, 80, 84][i]} 56-70 52-40 48 0Z" fill="#b3a5a0" opacity=".62"/>`, { transform: tr(x, 521) }));
    const spk = X.map((x, i) => grp(g, SPARK(-30, -96, .95, '#fffbe9') + SPARK(28, -46, .6, '#fffbe9'), { opacity: 0, transform: tr(x, 521) }));
    pop(svg, 712, .12, `<path d="M1384 712V700h148v12zM1396 700V372h124V700z" fill="#8a5f5a"/><path d="M1384 372H1532V350Q1458 272 1384 350Z" fill="#a67064"/><circle cx="1458" cy="404" r="44" fill="#fbf3e6"/><path d="M1458 404V376M1458 404L1478 414" stroke="#3d3552" stroke-width="7" stroke-linecap="round"/><path d="M1418 478H1498V660H1418Z" fill="#5f454c"/><path d="M1458 478V600" stroke="#e3c48a" stroke-width="6"/><circle cx="1458" cy="612" r="19" fill="#e3bd7c"/>`);
    const kai = new Person(pop(svg, 712, .24), dress('kai', { top: '#7f93bd', bottom: '#6a5a72', sleeve: .5, shoe: '#efe3d3', deco: apron(84, 32, '#f7ecda') }));
    const cloth = grp(kai.g.parentNode, '<path d="M-26-20Q0-32 26-18 34 4 22 24-4 32-26 22-34 0-26-20Z" fill="#f0c978"/><path d="M-12-14Q-4 4-14 18M10-16Q16 2 8 20" stroke="#d3a858" stroke-width="4" fill="none" stroke-linecap="round"/>');
    const pa = pop(svg, 712, .34), ann = new Person(pa, dress('ann', { top: '#c9706b', bottom: '#5f6a92', sleeve: .6, shoe: '#e0b25e', deco: apron(84, 32, '#f7ecda'), extra: KERCHIEF('#7fa48f') }));
    const du = grp(pa, `<path d="M0 0L58-26" stroke="#a87b50" stroke-width="10" stroke-linecap="round"/>` + `<g transform="translate(56 -25) rotate(66)">` + [[0, -16, 17], [-12, -36, 21], [13, -38, 21], [-16, -62, 24], [17, -64, 24], [-12, -90, 23], [13, -92, 22], [0, -110, 18], [0, -64, 30]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#6f9fa8"/>`).join('') + `<path d="M-24-38q7 9 15 4M8-44q8 8 17 2M-30-64q8 10 17 4M12-72q9 9 19 1M-24-92q8 9 16 4M6-98q7 8 16 2M-8-62q8 8 16 1M-8-28q7 7 15 1" stroke="#a5cbd0" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-9 6L-10-10H10L9 6Z" fill="#8a5f5a"/></g>`);
    const puff = [...Array(20)].map((_, i) => el('circle', { r: 12 + (i * 7) % 11, fill: '#cfc2ba', opacity: 0 }, svg));
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, w = wave(t, .5, 6.1), x = t > 0 ? lerp(318, 930, w) : 318, walk = act && w > 0 && w < 1, end = wave(t, 6.5, 7);
      const sw = walk ? Math.sin(t * 13) * 16 : 0, h = [x + 74, 498 + (walk ? Math.cos(t * 13) * 10 : 6)], D = x + 166;
      ann.set({ x, y: 712, flip: 1, lx: end ? 0 : .8, ly: end ? 0 : -.1, tilt: end ? -4 : walk ? Math.sin(t * 6.5) * 3 : 3, mouth: t > .4 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', ...(walk ? step(t * 7, 14) : REST), hr: end ? mix2(ann.loc(...h), [64, -168], end) : ann.loc(...h), hl: end ? mix2([-46, -86], [-52, -92], end) : [-48, -90], bl: 1, br: -1 }, now);
      const hw = ann.world(ann.HR); at(du, { transform: tr(hw[0], hw[1], sw * 1.2 + (end ? -46 * end : 0)) });
      X.forEach((ox, i) => { const c = t > 0 ? clamp((D - ox + 20) / 76, 0, 1) : 0; show(veil[i], 1 - c); const s = c >= 1 ? (act ? .55 + .45 * Math.sin(n * 4 + i * 1.9) : .9) : 0; show(spk[i], s); });
      puff.forEach((c, i) => { const j = i >> 2, s = .5 + (X[j] - 484 + (i % 4) * 14) / 612 * 5.6, u = wave(t, s, s + 1.7), a = (i % 4 - 1.5) * 44; at(c, { opacity: O2(u > 0 && u < 1 ? .75 * Math.sin(Math.pow(u, .5) * Math.PI) : 0), cx: R(X[j] + a * (.4 + u) + Math.sin(u * 5 + i) * 14), cy: R(440 - u * 170 - (i % 3) * 22) }); });
      const ka = act && t < 6.5 ? t * 7 : .5, C = end ? [1262, 470] : [1362 + Math.cos(ka) * 15, 486 + Math.sin(ka) * 40];
      kai.set({ x: 1274, y: 712, lx: end ? -.3 : .8, ly: end ? 0 : -.3, tilt: act && !end ? Math.sin(ka) * 3 : 0, mouth: t > .8 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hr: end ? YAY(1, n) : kai.loc(C[0] - 8, C[1]), hl: end ? YAY(-1, n) : [-46, -88], bl: end ? -1 : 1, br: end ? 1 : -1 }, now);
      const kw = kai.world(kai.HR); at(cloth, { transform: tr(kw[0] + (end ? 0 : 8), kw[1], end ? Math.sin(n * 8) * 14 : Math.sin(ka) * 12) });
    };
  }
};
