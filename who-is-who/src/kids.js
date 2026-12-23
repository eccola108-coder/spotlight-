/* ------------------------------------------------------------------
   Five children in fancy dress, exactly the clothes of the book picture,
   and Sam, who tries clothes on. Torso drawing: 0,0 = hips, shoulders at -138.
   data-m="name" marks a part that can move on its own.
------------------------------------------------------------------- */
const V = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
/* classic top: s shoulder half width, w hem half width, y hem height */
const TOP = (w, y, k = 10) => `M${-w} ${y}C${-w - 1} ${y - 50}-58-66-57-102-56-124-42-134-22-139Q0-121 22-139C42-134 56-124 57-102 58-66 ${w + 1} ${y - 50} ${w} ${y}Q0 ${y + k}${-w} ${y}Z`;
const SIDE = (w, y, k = 10) => `M22-139C42-134 56-124 57-102 58-66 ${w + 1} ${y - 50} ${w} ${y}Q${w * .7} ${y + k * .5} ${w * .42} ${y + k * .6}C${w * .8}-30 48-96 22-139Z`;
const beads = (p0, p1, p2, p3, n, f) => { let s = ''; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, q = k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]; s += f(R(q(0)), R(q(1)), t, i); } return s; };
const pearl = (x, y, r, c = '#f4ece2') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#b9a9a6" stroke-width="1"/><circle cx="${R(x - r * .3)}" cy="${R(y - r * .35)}" r="${R(r * .32)}" fill="#fff"/>`;
const PLUS = (x, y, r, c) => `<path d="M${x - r} ${y}L${x + r} ${y}M${x} ${y - r}L${x} ${y + r}" stroke="${c}" stroke-width="${R(r * .8)}" stroke-linecap="round"/>`;
const HEART = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" fill="${c}" d="M0 9C-15-1-11-13-4-12-1-12 0-9 0-8 0-9 1-12 4-12 11-13 15-1 0 9Z"/>`;

/* ---------- A: Jordan ---------- */
const TAN = '#cda678', TAN2 = '#bf9566', TAN3 = '#9c7449';
const feather = (a, len, c, w = 15) => `<g transform="translate(0 -30) rotate(${a})"><g data-m="fe"><path d="M0-34C${-w}-48${-w}-${34 + len * .7} 0-${34 + len} ${w}-${34 + len * .7} ${w}-48 0-34Z" fill="#f3ece0"/><path d="M${-w * .72}-${R(34 + len * .52)}C${-w * .8}-${R(34 + len * .78)}-5-${R(34 + len * .94)} 0-${34 + len} 5-${R(34 + len * .94)} ${w * .8}-${R(34 + len * .78)} ${w * .72}-${R(34 + len * .52)}L4-${R(34 + len * .6)} 0-${R(34 + len * .5)}-4-${R(34 + len * .6)}Z" fill="${c}"/><path d="M0-30L0-${R(34 + len * .9)}" stroke="#8b7762" stroke-width="2" stroke-linecap="round"/></g></g>`;
const FC = ['#b8524c', '#5f8f63', '#dba94a', '#b8524c', '#dba94a', '#b8524c', '#5f8f63', '#b8524c', '#dba94a', '#5f8f63', '#b8524c'];
const JORDAN = {
  skin: '#e6b288', hair: '#2f2a33', iris: '#5b3b2c', blush: '#d37c62',
  pose: { hl: [-98, -374], gl: 'open', tl: 1, bl: -1, wl: 172, hr: [78, -188], gr: 'relax', mouth: 'smile' },
  legs: [{ t: [.1, .97], w: [44, 42, 43, 46], c: TAN, fr: 0, sh: true }, { t: [.3, .95], w: [43], c: TAN3, fr: 12, n: 11, out: true }],
  foot: `<path d="M-14-12C-16 0-16 8-13 12L30 12C38 10 36 1 28-2 20-6 14-8 13-12Z" fill="#e6b288"/><path d="M-14 6C-14 9-14 11-13 12L30 12C34 11 35.500 9 35 6 20 9 0 9-14 6Z" fill="#c8946c"/><path d="M20 1Q23 4 21 8M26 1.500Q29 4.500 28 8" stroke="#c08a62" stroke-width="2" ${V}/>`,
  arms: [{ t: [0, .93], w: [33, 32, 31, 34], c: TAN, sh: true }, { t: [.1, .9], w: [31], c: TAN3, fr: 19, n: 11 }],
  body: `<path d="M-40 14L-6 14-9 104-38 104Z" fill="#d8b88c"/><path d="M-39 48L-8 48M-38.500 92L-9 92" stroke="#8d6a43" stroke-width="3"/><path d="M-38.500 60L-8 60-8.500 70-38 70Z" fill="#a24b45"/><path d="M-38 77L-8.500 77-8.700 84-38 84Z" fill="#5d7f86"/><path d="M-37 105l0 10M-31 105l0 11M-25 105l0 10M-19 105l0 11M-13 105l0 10" stroke="${TAN3}" stroke-width="3.400" stroke-linecap="round"/>` +
    `<path d="${TOP(50, 28)}" fill="${TAN}"/><path d="${SIDE(50, 28)}" fill="${TAN2}" opacity=".62"/>` +
    `<path d="${Array.from({ length: 17 }, (_, i) => { const x = -48 + i * 6; return `M${x} ${R(29 + 5 * (1 - (x / 50) ** 2))}l${R(x * .02)} ${15 + (i % 3) * 2}`; }).join('')}" stroke="${TAN3}" stroke-width="3.800" ${V}/>` +
    `<path d="M-50 27Q0 37 50 27" stroke="#8d6a43" stroke-width="3" ${V}/>` +
    [-1, 1].map(s => `<g transform="scale(${s} 1)"><path d="M25-138L44-129 44-70 28-70Z" fill="#7b4a5b"/><path d="M36-124l6 8-6 8-6-8ZM36-104l6 8-6 8-6-8ZM36-84l5 7-5 6-6-6Z" fill="#e8c987"/><path d="M36-120l3 4-3 4-3-4ZM36-100l3 4-3 4-3-4Z" fill="#5d7f86"/><path d="M28-68L28-48M33-68L33-44M38-68L38-46M43-68L43-50" stroke="${TAN3}" stroke-width="3" stroke-linecap="round"/></g>`).join('') +
    `<path d="M-22-139Q0-121 22-139" stroke="#8d6a43" stroke-width="4" ${V}/>`,
  over: beads([-21, -138], [-31, -58], [31, -58], [21, -138], 24, (x, y, t, i) => {
    const m = Math.abs(t - .5); return (m < .2 ? `<path d="M${x - 3.6} ${y + 3}L${x + 3.6} ${y + 3}L${R(x + (t - .5) * 26)} ${y + 19}Z" fill="#f6efe2" stroke="#a8977f" stroke-width="1.200" stroke-linejoin="round"/>` : '') +
      `<circle cx="${x}" cy="${y}" r="${m < .3 ? 4.700 : 3.700}" fill="${m < .3 ? (i % 2 ? '#a8443f' : '#33404c') : (i % 2 ? '#7a4a30' : '#f0dfb6')}"/>`; }),
  head: {
    back: `<path d="M-47-20C-54 10-50 34-40 44L40 44C50 34 54 10 47-20Z" fill="#231f28"/><g data-m="fan">` + FC.map((c, i) => feather(-84 + i * 16.8, 48 + (i % 2) * 7 - Math.abs(i - 5) * 1.2, c)).join('') + `</g>`,
    front: `<path d="M-49 2C-56-30-44-52 0-54 44-52 56-30 49 2 47-6 46-12 42-18L36-8 29-20 20-9 12-22 2-10-7-22-16-9-25-21-33-8-41-18C-46-12-47-6-49 2Z" fill="#2f2a33"/>`,
    hat: `<path d="M-52-20C-58-58-32-79 0-79S58-58 52-20C30-32-30-32-52-20Z" fill="#a94a45"/><path d="M52-20C58-58 32-79 0-79 30-70 40-46 30-27 40-25 47-23 52-20Z" fill="#8c3b39" opacity=".7"/><path d="M-34-62Q-20-72-4-72" stroke="#d58a7c" stroke-width="4" ${V}/>` +
      `<path d="M-54-14Q0-38 54-14L52-29Q0-52-52-29Z" fill="#efe0bd"/><path d="M-46-24l7-7 7 4-7 7ZM-26-31l8-5 7 6-8 5ZM-4-34l8-5 8 6-8 5ZM18-32l8-3 7 7-8 4ZM38-27l7-1 6 7-7 2Z" fill="#5d7f86"/><path d="M-33-26l5-5M-11-32l6-4M12-33l6-1M32-29l6 1" stroke="#a24b45" stroke-width="4" stroke-linecap="round"/>` +
      `<g data-m="hang" transform="translate(50 -16)"><path d="M0 0Q9 10 9 22" stroke="#f3ece0" stroke-width="3" ${V}/><path d="M9 20C2 28 2 40 10 48 17 40 17 28 9 20Z" fill="#dba94a"/><path d="M9.500 24L10 44" stroke="#9a742c" stroke-width="1.600"/></g>`
  },
  spot: { hat: [0, -480], necklace: [0, -232], trousers: [0, -90], boots: [0, -14], face: [0, -374] },
  live: (k, p) => { const w = p.sway; k.mv.fe.forEach((e, i) => at(e, { transform: `rotate(${R(Math.sin(p.ph * 9 - i * .75) * 9 * w)} 0 -30)` })); at(k.mv.hang[0], { transform: `translate(50 -16) rotate(${R(Math.sin(p.ph * 7) * 22 * w)})` }); }
};

/* ---------- B: Marta ---------- */
const curls = (list, c) => `<g fill="${c}">` + list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') + '</g>';
const curlLines = (list, c) => `<path d="${list.map(([x, y, r]) => `M${R(x - r * .5)} ${R(y + r * .1)}A${R(r * .5)} ${R(r * .5)} 0 1 1 ${R(x + r * .35)} ${R(y + r * .35)}`).join('')}" stroke="${c}" stroke-width="2.600" ${V}/>`;
function boa(x0, y0, x1, y1, x2, y2, seed) { // a fluffy feather strand along a curve, four tones
  const r = rng(seed), tones = ['#6d4688', '#825799', '#9a6fb4', '#b391ca'], out = ['', '', '', ''];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 120; i++) {
    const t = clamp((i + r()) / 120, 0, 1), u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
    const s = r() < .5 ? -1 : 1, a = Math.PI / 2 - s * (.55 + r() * 1.25), len = [25, 23, 18, 12][k] * (.7 + r() * .45), x3 = Math.cos(a) * len, y3 = Math.sin(a) * len;
    out[k] += `M${R(x)} ${R(y - 4)}q${R(x3 * .75)} ${R(y3 * .2 - 3)} ${R(x3)} ${R(y3)}`;
  }
  return `<path d="M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="#6d4688" stroke-width="26"/>` + tones.map((c, i) => `<path d="${out[i]}" stroke="${c}" stroke-width="${[4.4, 4, 3.6, 3][i]}" ${V}/>`).join('');
}
const HB = [[-56, -30, 21], [-62, -4, 21], [-58, 20, 19], [-46, 38, 15], [56, -30, 21], [62, -4, 21], [58, 20, 19], [46, 38, 15], [-40, -54, 22], [40, -54, 22], [0, -66, 24], [-20, -64, 20], [20, -64, 20]];
const HF = [[-46, -30, 14], [-36, -46, 16], [-19, -55, 16], [0, -57, 16], [19, -55, 16], [36, -46, 16], [46, -30, 14], [-28, -39, 11], [-10, -44, 11], [9, -44, 11], [27, -39, 11]];
const MARTA = {
  skin: '#a8714e', hair: '#33262b', iris: '#4a2d22', blush: '#b4553f', lash: true,
  pose: { hl: [-62, -192], bl: 1, gl: 'fist', wl: -58, hr: [80, -188], gr: 'relax', mouth: 'open' },
  legs: [{ t: [0, 1], w: [34, 30, 27, 22], c: '#a8714e', sh: true }, { t: [.74, 1], w: [29, 26, 26], c: '#f1ece6', sh: '#cfc6cb' }],
  foot: `<path d="M-13-6C-16 2-16 8-14 12L28 12C38 11 36 1 27-2 20-4 14-2 10-6 4 0-6 0-13-6Z" fill="#33303c"/><path d="M-11-8C-8-2 8-2 11-8L11-14-11-14Z" fill="#f1ece6"/><path d="M-13-6Q2 6 14-4" stroke="#33303c" stroke-width="5" ${V}/><path d="M16 2Q23 3 28 7" stroke="#6f6a7c" stroke-width="3" ${V}/>`,
  arms: [{ t: [0, .95], w: [33, 31, 30, 33], c: 'url(#blouse)', edge: '#3d5764', base: '#3d5764', sh: '#22333d', so: .4 }, { t: [.9, .985], w: [30, 30], c: '#5a7a88' }],
  body: `<path d="M-46-4L46-4C52 32 60 74 62 104Q0 120-62 104C-60 74-52 32-46-4Z" fill="#7d4c4d"/><path d="M20 0C26 40 30 80 30 110L62 104C60 74 52 32 46-4Z" fill="#63393d" opacity=".6"/><path d="M-26 20Q-34 66-36 106M0 24L0 112M26 20Q34 66 36 106" stroke="#63393d" stroke-width="3" opacity=".7" ${V}/><path d="M-62 104Q0 120 62 104L63 113Q0 130-63 113Z" fill="#a06a66" opacity=".75"/>` +
    `<path d="${TOP(49, 20)}" fill="url(#blouse)"/><path d="${SIDE(49, 20)}" fill="#22333d" opacity=".35"/>` +
    `<path d="M-7-122L7-122 7 27-7 27Z" fill="#4e6b79"/>` + [-98, -72, -46, -20, 6].map(y => `<circle cx="0" cy="${y}" r="3.600" fill="#e8dfd2"/>`).join('') +
    `<path d="M0-119L-25-143-37-121-13-99ZM0-119L25-143 37-121 13-99Z" fill="#5f8090" stroke="#33495a" stroke-width="2" stroke-linejoin="round"/>`,
  over: beads([-19, -146], [-15, -126], [15, -126], [19, -146], 11, (x, y) => pearl(x, y, 4.4)) + beads([-24, -140], [-20, -108], [20, -108], [24, -140], 15, (x, y) => pearl(x, y, 4.4)) +
    beads([-30, -134], [-34, 26], [34, 26], [30, -134], 44, (x, y) => pearl(x, y, 3)) +
    `<g data-m="boa">${boa(-26, -140, -66, -96, -50, 44, 11)}</g><g data-m="boa">${boa(26, -140, 66, -90, 54, 88, 29)}</g>`,
  head: {
    back: curls(HB, '#291e23') + curls([[-30, 30, 20], [30, 30, 20], [0, 30, 20]], '#291e23'),
    front: `<path d="M-49-6C-52-34-34-54 0-54S52-34 49-6C46-18 42-26 36-31-10-40-20-40-36-31-42-26-46-18-49-6Z" fill="#33262b"/>` + curls(HF, '#3a2b31') + curlLines([...HF, [-58, -24, 18], [58, -24, 18], [-60, 6, 18], [60, 6, 18], [-52, 28, 14], [52, 28, 14], [-34, -62, 14], [34, -62, 14], [0, -74, 14]], '#5d474d')
  },
  spot: { hat: [0, -462], shirt: [0, -236], trousers: [0, -108], boots: [0, -14], face: [0, -374], teddy: [0, -200] },
  live: (k, p) => { const w = p.sway; k.mv.boa.forEach((e, i) => at(e, { transform: `rotate(${R((i ? 1 : -1) * Math.abs(Math.sin(p.ph * 5 + i)) * 20 * w)} ${i ? 26 : -26} -140)` })); }
};

/* ---------- C: Andy ---------- */
const COAT = '#f3f1ec', COAT2 = '#c9ccd8';
const ANDY = {
  skin: '#f2c8a6', hair: '#94643f', iris: '#5f7f8d', freckles: true,
  order: ['legs', 'body', 'armL', 'board', 'armR', 'head'],
  pose: { hl: [-41, -218], gl: 'fist', bl: 1, wl: -120, hr: [-22, -214], gr: 'relax', br: -1, wr: 96, tr: 1, mouth: 'smile' },
  legs: [{ t: [0, .95], w: [40, 38, 37, 40], c: '#4c5870', sh: true }],
  foot: `<path d="M-14-9C-17 0-17 5-16 8L36 8C37 0 30-3 23-4 17-6 14-9 12-12Z" fill="#f3f0ea"/><path d="M-17 7L37 7Q37 13 32 13L-13 13Q-17 13-17 7Z" fill="#b9bac6"/><path d="M8-6L16-9M12-2L20-6" stroke="#8d90a2" stroke-width="2.600" ${V}/><path d="M-14 0Q-6-2-4 7" stroke="#d2d1d8" stroke-width="2.600" ${V}/>`,
  arms: [{ t: [0, .95], w: [35, 34, 33, 36], c: COAT, edge: '#e2e1e2', sh: COAT2, so: .75 }, { t: [.84, .96], w: [36, 37], c: '#e6e6ea', edge: '#d3d5de' }],
  body: `<path d="M-60 88C-58 30-58-44-58-102-56-124-42-134-22-140L0-104 22-140C42-134 56-124 58-102 58-44 58 30 60 88Q34 98 5 93L1 40-5 93Q-34 98-60 88Z" fill="${COAT}" stroke="#d8d9e0" stroke-width="2.500" stroke-linejoin="round"/>` +
    `<path d="M22-140C42-134 56-124 58-102 58-44 58 30 60 88Q48 94 36 95C40 20 46-80 22-140Z" fill="${COAT2}" opacity=".7"/>` +
    `<path d="M-20-140Q0-126 20-140L1-96Z" fill="#7f9dbd"/><path d="M-13-141Q0-129 13-141" stroke="#5f7fa2" stroke-width="5" ${V}/>` +
    `<path d="M-22-140L-36-112-21-108-26-98 1-62-3-96ZM22-140L36-112 21-108 26-98 1-62 3-96Z" fill="#fbfaf7" stroke="#c3c6d2" stroke-width="2.400" stroke-linejoin="round"/>` +
    `<path d="M1-62L1 90" stroke="#c3c6d2" stroke-width="2.600" ${V}/>` + [-40, -14, 12].map(y => `<circle cx="9" cy="${y}" r="3.800" fill="#c3c6d2"/>`).join('') +
    `<path d="M-46 6L-18 6-19 38-45 38ZM22 6L50 6 49 38 23 38Z" fill="#fbfaf7" stroke="#c3c6d2" stroke-width="2.400" stroke-linejoin="round"/>` +
    `<g data-m="steth"><path d="M-23-136C-30-96-16-74-9-58M23-136C32-96 8-74-9-58C-12-30-12-6-9 14" stroke="#3b3a47" stroke-width="5.500" ${V}/><circle cx="-9" cy="22" r="10" fill="#aeb4c2"/><circle cx="-9" cy="22" r="5.500" fill="#dfe3ea"/></g>`,
  board: `<g data-m="b1"><rect x="-46" y="-112" width="92" height="106" rx="7" fill="#b98a34"/><rect x="-46" y="-114" width="92" height="104" rx="7" fill="#dfb04c"/><path d="M-40-106L-14-106-40-60Z" fill="#edcb7c" opacity=".8"/></g>` +
    `<g data-m="b2" style="display:none"><rect x="-46" y="-114" width="92" height="106" rx="7" fill="#b98a34"/><rect x="-39" y="-103" width="78" height="90" rx="3" fill="#fbfaf7"/><path d="M-28-86L28-86M-28-76L14-76" stroke="#c3c6d2" stroke-width="4" stroke-linecap="round"/><path data-m="tick" d="M-20-44L-5-28 24-62" stroke="#4d8f6c" stroke-width="10" ${V}/></g>` +
    `<rect x="-17" y="-121" width="34" height="14" rx="4" fill="#4a4856"/><circle cx="0" cy="-122" r="6" fill="#4a4856"/><circle cx="0" cy="-122" r="2.400" fill="#c9ccd8"/>`,
  head: {
    back: `<path d="M-47-22C-54 4-50 22-44 30L44 30C50 22 54 4 47-22Z" fill="#7a5133"/>`,
    front: `<path d="M-50 2C-60-40-40-70-6-72 34-76 60-46 50 2 48-10 45-18 40-24 36-34 30-42 20-46 8-32-18-24-36-28-44-20-48-10-50 2Z" fill="#94643f"/><path d="M20-46C8-32-18-24-36-28-20-32 2-42 12-56Z" fill="#7a5133" opacity=".6"/><path d="M-34-50Q-20-64 0-64M24-60Q36-54 41-42" stroke="#c2946a" stroke-width="4" opacity=".8" ${V}/>`,
    hat: `<g><circle cx="-19" cy="5" r="15.500" fill="#fff" opacity=".2"/><circle cx="19" cy="5" r="15.500" fill="#fff" opacity=".2"/><g stroke="#5d5668" stroke-width="2.800" ${V}><circle cx="-19" cy="5" r="15.500"/><circle cx="19" cy="5" r="15.500"/><path d="M-3.500 3Q0 0 3.500 3M-34.500 3L-47 0M34.500 3L47 0"/></g></g>`
  },
  spot: { hat: [0, -462], necklace: [0, -262], trousers: [0, -58], boots: [0, -12], face: [0, -374] }
};

/* ---------- D: Chris ---------- */
const VEST = '#dcab4c', VEST2 = '#bd8a35', RED = '#a8433f';
const CHRIS = {
  skin: '#f6d0b1', hair: '#d9ab62', iris: '#5d86a0', brow: '#b98a4a', freckles: true,
  order: ['legs', 'body', 'armR', 'over', 'head', 'armL'],
  pose: { hl: [-70, -314], gl: 'fist', bl: -1, wl: 214, tl: 1, hr: [78, -184], gr: 'relax', mouth: 'soft' },
  legs: [{ t: [0, .7], w: [46, 43, 41, 40], c: '#46546d', sh: true }, { t: [.5, .99], w: [43, 40, 36, 38], c: '#728060', sh: true }, { t: [.5, .555], w: [46, 46], c: '#8d9b79' }],
  foot: `<path d="M-17-8C-19 2-19 6-18 9L36 9C38-2 28-7 20-9 17-11 16-13 16-16L-17-16Z" fill="#728060"/><path d="M-20 7L38 7Q38 13 34 13L-16 13Q-20 13-20 7Z" fill="#4b5642"/><path d="M8-6Q20-5 26 1" stroke="#9cab88" stroke-width="3.400" ${V}/>`,
  arms: [{ t: [0, .5], w: [37, 38, 40], c: RED, sh: true }, { t: [.43, .5], w: [41, 41], c: '#c2625a' }],
  body: `<path d="${TOP(50, 26)}" fill="${RED}"/><path d="${SIDE(50, 26)}" fill="#7f2f31" opacity=".6"/>` +
    `<path d="M-52 14C-53-34-54-66-50-100-48-120-40-132-24-139L0-112 24-139C40-132 48-120 50-100 54-66 53-34 52 14Q0 24-52 14Z" fill="${VEST}"/><path d="M24-139C40-132 48-120 50-100 54-66 53-34 52 14Q36 18 22 19C36-30 44-90 24-139Z" fill="${VEST2}" opacity=".6"/>` +
    `<path d="M-24-139L0-112 24-139 32-130 6-94 0-99-6-94-32-130Z" fill="#efcf88" stroke="${VEST2}" stroke-width="2" stroke-linejoin="round"/><path d="M0-99L0 19" stroke="${VEST2}" stroke-width="2.600"/>` + [-82, -60, -38, 6].map(y => `<circle cx="0" cy="${y}" r="4" fill="#7c5a2c"/><circle cx="-1" cy="${y - 1}" r="1.400" fill="#e8d2a0"/>`).join('') +
    `<path d="M-42-84L-14-84-14-58Q-28-52-42-58ZM14-84L42-84 42-58Q28-52 14-58Z" fill="none" stroke="${VEST2}" stroke-width="2.600" stroke-linejoin="round"/><path d="M-42-76L-14-76M14-76L42-76" stroke="${VEST2}" stroke-width="2.600"/>` +
    `<path d="M-53-27Q0-19 53-27L53-9Q0-1-53-9Z" fill="#33313c"/><rect x="-12" y="-27" width="24" height="23" rx="4" fill="none" stroke="#cfd2da" stroke-width="4.500"/><path d="M0-15L9-15" stroke="#cfd2da" stroke-width="3.400" stroke-linecap="round"/>`,
  over: `<g transform="translate(33 -26) rotate(4)"><path d="M-7-6Q0-20 7-6" stroke="#4c6a4a" stroke-width="3.600" ${V}/><rect x="-9" y="-8" width="18" height="38" rx="6" fill="#5f8f63"/><rect x="-6" y="2" width="12" height="15" rx="4" fill="#d9e6b8"/><rect x="-9" y="22" width="18" height="8" rx="4" fill="#4c6a4a"/></g>`,
  hold: { lb: `<g transform="translate(-2 14) rotate(-222)"><rect x="-9" y="-28" width="18" height="50" rx="6" fill="#3f3d4a"/><path d="M5-28L5-50" stroke="#3f3d4a" stroke-width="4" stroke-linecap="round"/><circle cx="5" cy="-51" r="3.400" fill="#b8524c"/><path d="M-4-20L4-20M-4-15L4-15M-4-10L4-10" stroke="#8d90a2" stroke-width="2"/></g>` },
  head: {
    back: `<path d="M-46-20C-56 0-56 18-47 28L47 28C56 18 56 0 46-20Z" fill="#b98a4a"/>`,
    front: `<path d="M-48 8C-58-18-50-44 0-46S58-18 48 8C47-2 44-12 38-18L31-8 24-20 13-9 4-21-7-9-16-20-26-8-35-19C-43-12-46-2-48 8Z" fill="#d9ab62"/><path d="M-41-12L-36-2M41-12L37-3" stroke="#f0cf96" stroke-width="3" ${V}/>`,
    hat: `<path d="M-54-18C-60-60-32-84 0-84S60-60 54-18Q0-40-54-18Z" fill="#e0b250"/><path d="M54-18C60-60 32-84 0-84 26-72 38-50 32-27 41-25 48-22 54-18Z" fill="#bd8a35" opacity=".65"/><path d="M-10-83Q0-92 10-83L9-32Q0-34-9-32Z" fill="#f0d08a"/><path d="M-36-62Q-28-70-18-74" stroke="#f6e2b4" stroke-width="5" ${V}/>` +
      `<path d="M-70-6C-68-26-34-38 0-38S68-26 70-6C71 2 62 3 56-2 40-17 20-21 0-21S-40-17-56-2C-62 3-71 2-70-6Z" fill="#cf9d3f"/><path d="M-64-9C-56-24-28-32 0-32S56-24 64-9" stroke="#efcf88" stroke-width="3.400" ${V}/>` +
      `<circle cx="0" cy="-55" r="14" fill="#a8433f" stroke="#f6e2b4" stroke-width="3"/><path d="M0-64C7-57 8-52 5-48 3-46-3-46-5-48-8-51-5-55-3-56-3-53-1-53 0-55 1-58 0-61 0-64Z" fill="#f6e2b4"/>`
  },
  spot: { hat: [0, -470], necklace: [0, -262], trousers: [0, -118], boots: [0, -46], face: [0, -374], teddy: [0, -206] }
};

/* ---------- a teddy (centre of the tummy = 0,0; about 96 high) ---------- */
const TEDDY = (band) => `<g data-m="tarm"><path d="M-16-8Q-32-12-34-26" stroke="#8d6242" stroke-width="13" ${V}/></g><path d="M16-6Q30 0 31 12" stroke="#7a5236" stroke-width="13" ${V}/><path d="M-12 22L-16 34M12 22L16 34" stroke="#8d6242" stroke-width="16" ${V}/><circle cx="-17" cy="37" r="5" fill="#c79a72"/><circle cx="17" cy="37" r="5" fill="#c79a72"/>` +
  `<ellipse cx="0" cy="6" rx="22" ry="25" fill="#8d6242"/><ellipse cx="0" cy="9" rx="13" ry="16" fill="#c79a72"/>` +
  `<circle cx="-19" cy="-52" r="9.500" fill="#8d6242"/><circle cx="19" cy="-52" r="9.500" fill="#7a5236"/><circle cx="-19" cy="-52" r="4.600" fill="#c79a72"/><circle cx="19" cy="-52" r="4.600" fill="#c79a72"/><circle cx="0" cy="-34" r="25" fill="#976a48"/><path d="M25-34A25 25 0 0 1 0-9C14-14 20-30 14-54A25 25 0 0 1 25-34Z" fill="#7a5236" opacity=".5"/>` +
  `<ellipse cx="0" cy="-25" rx="12" ry="9.500" fill="#dcb48e"/><path d="M-4-29Q0-32 4-29 3-25 0-24-3-25-4-29Z" fill="#3d3038"/><path d="M0-24L0-21Q-4-17-7-20M0-21Q4-17 7-20" stroke="#3d3038" stroke-width="2" ${V}/><circle cx="-10" cy="-38" r="3.200" fill="#33283a"/><circle cx="10" cy="-38" r="3.200" fill="#33283a"/><circle cx="-9" cy="-39" r="1.100" fill="#fff"/><circle cx="11" cy="-39" r="1.100" fill="#fff"/>` +
  (band ? `<path d="M-24-44Q0-62 24-44L21-54Q0-70-20-55Z" fill="#f6f3ee" stroke="#cfd0da" stroke-width="1.600"/>${PLUS(0, -56, 4.4, '#b8524c')}` : `<path d="M-13-13L0-7 13-13 13-1 0-7-13-1Z" fill="#b8524c"/><circle cx="0" cy="-7" r="3.600" fill="#8c3b39"/>`);

/* ---------- E: Polly ---------- */
const DR = '#b4bfdc', DR2 = '#8f9cc2', NAVY = '#4a5480';
const POLLY = {
  skin: '#eebd98', hair: '#3f2f33', iris: '#6a4632', lash: true,
  order: ['cape', 'legs', 'body', 'armR', 'over', 'head', 'board', 'armL'],
  pose: { hl: [6, -214], gl: 'relax', wl: -84, bl: 1, hr: [84, -192], gr: 'fist', br: -1, wr: 0, mouth: 'smile', tilt: -3 },
  cape: `<path d="M-40-134C-78-118-92-50-88 6Q-60 18-40 8L40 8Q60 18 88 6C92-50 78-118 40-134Z" fill="${NAVY}"/><path d="M-70-60Q-78-20-74 9M70-60Q78-20 74 9" stroke="#39416a" stroke-width="4" ${V}/>`,
  legs: [{ t: [0, 1], w: [36, 32, 29, 23], c: '#eebd98', sh: true }, { t: [.84, 1], w: [28, 26], c: '#f1ece6', sh: '#cfc6cb' }],
  foot: `<path d="M-13-6C-16 2-16 8-14 12L28 12C38 11 36 1 27-2 20-4 14-2 10-6 4 0-6 0-13-6Z" fill="#8c4a48"/><path d="M-11-8C-8-2 8-2 11-8L11-14-11-14Z" fill="#f1ece6"/><path d="M-13-6Q2 6 14-4" stroke="#8c4a48" stroke-width="5" ${V}/><path d="M16 2Q23 3 28 7" stroke="#c58480" stroke-width="3" ${V}/>`,
  arms: [{ t: [0, .4], w: [36, 40, 37], c: DR, sh: true }, { t: [.36, .43], w: [38, 38], c: '#f6f4f1', edge: '#d8dbe6' }, { t: [0, .2], w: [41, 44], c: NAVY, sh: '#39416a' }],
  body: `<path d="M-68 66C-58 26-46-10-47-40-50-66-58-84-56-104-54-124-42-134-22-139Q0-121 22-139C42-134 54-124 56-104 58-84 50-66 47-40 46-10 58 26 68 66Q0 84-68 66Z" fill="${DR}"/><path d="M22-139C42-134 54-124 56-104 58-84 50-66 47-40 46-10 58 26 68 66Q48 72 30 74C34 30 28-20 34-60 38-90 34-120 22-139Z" fill="${DR2}" opacity=".55"/>` +
    `<path d="M-68 66Q0 84 68 66L66 58Q0 76-66 58Z" fill="#f6f4f1"/><path d="M-28-10Q-38 30-42 62M0-8L0 68M28-10Q38 30 42 62" stroke="${DR2}" stroke-width="3" opacity=".75" ${V}/>` +
    `<path d="M-47-40Q0-31 47-40L46-24Q0-15-46-24Z" fill="#f6f4f1"/><path d="M0-114L0-36" stroke="${DR2}" stroke-width="2.600"/>`,
  board: `<g data-m="ted" transform="translate(30 -62) rotate(10)">${TEDDY(true)}</g>`,
  over: `<path d="M0-121L-23-143-34-124-14-104ZM0-121L23-143 34-124 14-104Z" fill="#fbfaf7" stroke="#cdd1df" stroke-width="2" stroke-linejoin="round"/><path d="M0-114C-10-124-20-122-19-113-18-105-8-107 0-112 8-107 18-105 19-113 20-122 10-124 0-114Z" fill="#a8433f"/><path d="M-3-111L-10-88M3-111L9-90" stroke="#a8433f" stroke-width="5" ${V}/><circle cx="0" cy="-113" r="4" fill="#7f2f31"/>`,
  hold: { rb: `<g transform="translate(0 16)"><g data-m="bag"><path d="M-10 6Q0-12 10 6" stroke="#7f2f31" stroke-width="5" ${V}/><rect x="-28" y="4" width="56" height="42" rx="7" fill="#b34f4a"/><path d="M28 11L28 39Q28 46 21 46L-6 46Q18 36 20 4L21 4Q28 4 28 11Z" fill="#8c3b39" opacity=".6"/><circle cx="0" cy="25" r="12" fill="#f6f4f1"/>${PLUS(0, 25, 6, '#b34f4a')}</g></g>` },
  head: {
    back: `<path d="M-52-12C-58-52-34-74 0-74S58-52 52-12C54 10 58 30 60 44 44 54 30 50 22 42L-22 42C-30 50-44 54-60 44-58 30-54 10-52-12Z" fill="#32252a"/>`,
    front: `<path d="M-52 24C-62-44-38-73 0-73S62-44 52 24C50 6 48-10 42-22 26-20 8-28-6-42-14-28-28-20-42-20-48-8-50 8-52 24Z" fill="#3f2f33"/><path d="M-6-42C-14-28-28-20-42-20" stroke="#5d474d" stroke-width="2.600" ${V}/>`,
    hat: `<path d="M-48-32C-46-58-26-78 0-79 26-78 46-58 48-32 30-46-30-46-48-32Z" fill="#fbfaf7" stroke="#cdd1df" stroke-width="2" stroke-linejoin="round"/><path d="M48-32C46-58 26-78 0-79 22-70 32-56 30-42 38-39 44-36 48-32Z" fill="#c9cede" opacity=".6"/><path d="M-50-25C-30-41 30-41 50-25L48-36C28-51-28-51-48-36Z" fill="#fff" stroke="#cdd1df" stroke-width="2" stroke-linejoin="round"/>${PLUS(0, -59, 6.6, '#b34f4a')}`
  },
  spot: { hat: [0, -466], necklace: [0, -270], shirt: [0, -210], trousers: [0, -80], boots: [0, -14], face: [0, -374], teddy: [32, -252] },
  live: (k, p) => { const q = p.ted || [0, 0, 0]; at(k.mv.ted[0], { transform: `translate(${R(30 + q[0])} ${R(-62 + q[1])}) rotate(${R(10 + q[2])}) scale(1.16)` }); at(k.mv.tarm[0], { transform: `rotate(${R(p.paw || 0)} -16 -8)` }); at(k.mv.bag[0], { transform: `rotate(${R(Math.sin(p.ph * 6) * 12 * p.sway)})` }); }
};

/* ---------- Sam tries clothes on: every piece can be hidden ---------- */
const PLAID = '#7394ad';
const SHIRT = `<path d="M-50 24C-51-26-58-66-57-102-56-124-42-134-22-139L0-108 22-139C42-134 56-124 57-102 58-66 51-26 50 24Q0 34-50 24Z" fill="url(#plaid)"/><path d="${SIDE(50, 24)}" fill="#3f5f78" opacity=".32"/><path d="M-7-104L7-104 7 30-7 30Z" fill="#86a5bb"/>` + [-84, -58, -32, -6, 18].map(y => `<circle cx="0" cy="${y}" r="3.800" fill="#f4ece0"/>`).join('') + `<path d="M0-106L-22-142-37-120-14-90ZM0-106L22-142 37-120 14-90Z" fill="#8fadc2" stroke="#567790" stroke-width="2.200" stroke-linejoin="round"/><path d="M16-76L42-76 42-50 29-44 16-50Z" fill="none" stroke="#567790" stroke-width="2.400" stroke-linejoin="round"/>`;
const NECK = beads([-22, -138], [-34, -66], [34, -66], [22, -138], 15, (x, y, t, i) => `<circle cx="${x}" cy="${y}" r="${R(6.6 - Math.abs(t - .5) * 4)}" fill="${['#b8524c', '#dba94a', '#5f8f63', '#7a63a0'][i % 4]}"/><circle cx="${R(x - 1.8)}" cy="${R(y - 2)}" r="1.800" fill="#fff" opacity=".7"/>`);
const TOPHAT = `<path d="M-37-34C-36-60-38-84-42-104Q0-116 42-104C38-84 36-60 37-34Q0-46-37-34Z" fill="#6a5a8c"/><path d="M42-104C38-84 36-60 37-34 28-38 20-40 12-41 22-60 24-88 18-109Q32-107 42-104Z" fill="#514472" opacity=".7"/><path d="M-38-54Q0-66 38-54L37-38Q0-50-37-38Z" fill="#c98f8a"/><path d="M-68-30C-60-44-30-48 0-48S60-44 68-30C60-24 40-34 0-34S-60-24-68-30Z" fill="#5d4e7e"/><path d="M-58-32C-44-41-22-43 0-43" stroke="#8f80b0" stroke-width="3" ${V}/>`;
const SAM = {
  skin: '#f3c9a6', hair: '#b8693f', iris: '#5f8f63', freckles: true,
  order: ['legs', 'body', 'board', 'armL', 'armR', 'over', 'head'],
  pose: { hl: [-76, -188], hr: [76, -188], mouth: 'smile' },
  legs: [{ t: [0, 1], w: [36, 32, 30, 25], c: '#f3c9a6', sh: true }, { t: [.8, 1], w: [31, 28], c: '#f1ece6', sh: '#cfc6cb' }, { t: [0, .42], w: [44, 45], c: '#8f9aa6', sh: true },
    { t: [0, .6], w: [46, 44, 42], c: '#7d8a5e', sh: true, id: 'trousers' }, { t: [.56, .96], w: [42.500, 41, 44], c: '#7d8a5e', sh: true, id: 'trlow' }, { t: [.52, 1], w: [46, 42, 37, 39], c: '#a8584a', sh: true, id: 'boots' }, { t: [.52, .58], w: [49, 49], c: '#cf8d78', id: 'boots' }],
  foot: `<g data-w="socks"><path d="M-13-12C-16 0-16 8-13 12L28 12C36 11 35 1 27-2 19-5 14-7 13-12Z" fill="#f1ece6"/><path d="M-14 6L-13 12 28 12Q34 11 34 6 14 10-14 6Z" fill="#cfc6cb"/></g><g data-w="boots"><path d="M-17-8C-19 2-19 6-18 9L36 9C38-2 28-7 20-9 17-11 16-13 16-16L-17-16Z" fill="#a8584a"/><path d="M-20 7L38 7Q38 13 34 13L-16 13Q-20 13-20 7Z" fill="#6d3a35"/><path d="M8-6Q20-5 26 1" stroke="#d99a86" stroke-width="3.400" ${V}/></g>`,
  arms: [{ t: [0, .36], w: [35, 36], c: '#efe3cd', sh: true }, { t: [0, .93], w: [37, 34, 32, 35], c: 'url(#plaid)', edge: PLAID, base: PLAID, sh: '#3f5f78', so: .35, id: 'shirt' }, { t: [.86, .95], w: [36, 37], c: '#8fadc2', id: 'shirt' }],
  body: `<path d="M-44-14L44-14 46 14Q0 26-46 14Z" fill="#8f9aa6"/><g data-w="trousers"><path d="M-45-16L45-16 46 14Q0 28-46 14Z" fill="#7d8a5e"/></g><path d="${TOP(48, 8)}" fill="#efe3cd"/><path d="${SIDE(48, 8)}" fill="#cfbd9f" opacity=".6"/><path d="M0-88l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2Z" fill="#dba94a"/><path d="M-22-139Q0-121 22-139" stroke="#d2bf9f" stroke-width="5" ${V}/><g data-w="shirt">${SHIRT}</g>`,
  board: `<g data-w="teddy" transform="translate(30 -36) rotate(8)">${TEDDY(false)}</g>`,
  over: `<g data-w="necklace">${NECK}</g>`,
  head: {
    back: '',
    front: `<g data-w="tuft"><path d="M-46-40L-44-70-26-66-18-82-4-70 12-84 20-70 38-76 38-56 0-40Z" fill="#b8693f"/></g><path d="M-50 4C-60-30-50-68 0-69 50-68 60-28 50 4 48-8 45-16 39-22L31-12 22-24 11-13 1-25-10-13-19-24-29-12-38-22C-44-16-48-8-50 4Z" fill="#b8693f"/><path d="M-32-52Q-18-64 0-63M18-60Q32-56 40-44" stroke="#dc9a6c" stroke-width="4" ${V}/>`,
    hat: `<g data-w="hat">${TOPHAT}</g>`
  },
  spot: {}
};
const DEFS = `<pattern id="blouse" width="34" height="30" patternUnits="userSpaceOnUse"><rect width="34" height="30" fill="#3d5764"/><path d="M4 8q6-6 11-1-6 5-11 1ZM21 4q7-3 9 3-6 3-9-3ZM12 20q3-7 9-4-2 6-9 4ZM26 20q6-3 7 3-5 3-7-3ZM1 24q5-4 8 1-4 4-8-1Z" fill="#7fa0ab"/><path d="M14 13q5-3 7 1-4 3-7-1ZM30 12l3 4M6 15l4 2M22 27l4 1" stroke="#22333d" stroke-width="2" stroke-linecap="round" fill="#22333d"/></pattern>` +
  `<pattern id="plaid" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="${PLAID}"/><path d="M0 6L28 6M6 0L6 28" stroke="#567790" stroke-width="7" opacity=".5"/><path d="M0 19L28 19M19 0L19 28" stroke="#d6e2ea" stroke-width="2" opacity=".75"/></pattern>`;
