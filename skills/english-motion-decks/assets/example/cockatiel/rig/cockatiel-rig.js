/*!
 * chubby-cockatiel v1.0 — a rigged, procedurally animated 2D SVG cockatiel.
 * Pure SVG + vanilla JS, no dependencies, no 3D. Drop into any page:
 *
 *   <script src="cockatiel-rig.js"></script>
 *   <chubby-cockatiel morph="normal" mood="calm" track></chubby-cockatiel>
 *
 * Attributes : morph  normal | lutino | pearl | pied | cinnamon | whiteface | albino
 *              mood   calm | happy | alert | curious | angry | sleepy | love | singing
 *              perch  branch (default) | tree (long eucalyptus limb) | none (ground shadow) | bare
 *              track  (boolean) head & eyes follow the pointer
 *              idle   full (default) | low | none — amount of idle motion
 *              paused (boolean) freeze the update loop
 * Methods    : setMood(m) setMorph(name, ms) chirp() bob(sec) dance(sec) heartWings(sec)
 *              flap(sec) hop() shake() grind(sec) hiss() wave() poke() lookAt(x,y)
 *              setAudioLevel(0..1) emit(type, n) highlight(part|null)
 *              toSVG() → standalone SVG string of the current pose · toPNG(width) → Promise<dataURL>
 *              step(dt) → advance the rig manually while paused (for frame-exact sprite export)
 * Node       : const { build, PALETTES } = require('./cockatiel-rig.js')  → static SVG string
 *
 * Art & rig © the spotlight- project. Free to reuse in your own projects.
 */
(function (root) {
  'use strict';

  /* ───────────────────────────── palettes (colour morphs) ───────────────────────────── */
  const BASE = {
    bodyLight: '#B9BBC4', body: '#9294A0', bodyDark: '#686A78', belly: '#ACAEB8',
    wing: '#83858F', wingDark: '#5C5E6A', wingbar: '#F6F4EE',
    face: '#FFD64A', faceLight: '#FFEE9A', crestTip: '#A2A4AE',
    cheek: '#FF8E3C', cheekLight: '#FFC184', cheekA: 1,
    beak: '#968B93', beakLight: '#CFC5CB', feet: '#CDA9A6', feetDark: '#9F7F7D',
    eye: '#1B1420', iris: '#40292F',
    pearl: '#F8E6A0', pearlA: 0, pied: '#FFF7DC', piedA: 0,
    line: '#57546A', beakLine: '#6E6370',
    perchLight: '#C49167', perch: '#8D603E', perchDark: '#5E3D27', leaf: '#8DB89C', leafDark: '#5F9478',
  };
  const PALETTES = {
    normal: Object.assign({}, BASE),
    lutino: Object.assign({}, BASE, {
      bodyLight: '#FFFCEE', body: '#FFF1C6', bodyDark: '#EDD597', belly: '#FFF6DA',
      wing: '#FCEBB4', wingDark: '#E5CB82', wingbar: '#FFFDF5',
      face: '#FFDF5A', faceLight: '#FFF09E', crestTip: '#FFE58E',
      beak: '#E6C9B9', beakLight: '#F7E6DC', feet: '#F3C3BC', feetDark: '#D29C95',
      eye: '#5E0E1C', iris: '#B12A40', line: '#C9A04E', beakLine: '#B98F80',
    }),
    pearl: Object.assign({}, BASE, { pearlA: 0.95, bodyLight: '#BDBDC2', body: '#97969F', wing: '#888690' }),
    pied: Object.assign({}, BASE, { piedA: 1 }),
    cinnamon: Object.assign({}, BASE, {
      bodyLight: '#CDBBAA', body: '#A99280', bodyDark: '#7A6454', belly: '#BDA897',
      wing: '#98836F', wingDark: '#6D594A', wingbar: '#F7F0E4', crestTip: '#AE9481',
      eye: '#24140F', iris: '#5A2E22', line: '#5E4A3C',
    }),
    whiteface: Object.assign({}, BASE, {
      face: '#F7F7F4', faceLight: '#FFFFFF', crestTip: '#A9ABB4', cheekA: 0,
    }),
    albino: Object.assign({}, BASE, {
      bodyLight: '#FFFFFF', body: '#F7F6F3', bodyDark: '#DCD9D2', belly: '#FBFAF8',
      wing: '#F2F0EB', wingDark: '#D8D4CC', wingbar: '#FFFFFF',
      face: '#FFFFFF', faceLight: '#FFFFFF', crestTip: '#ECEAE4', cheekA: 0,
      beak: '#EBD2C6', beakLight: '#FAEDE6', feet: '#F3C3BC', feetDark: '#D29C95',
      eye: '#5E0E1C', iris: '#B12A40', line: '#BDB4A6', beakLine: '#B98F80',
    }),
  };
  const MORPH_INFO = {
    normal: { name: 'Normal Grey', note: 'The wild colour: slate-grey body, sunny face, orange cheeks.' },
    lutino: { name: 'Lutino', note: 'No grey pigment at all: buttery white-yellow with red eyes.' },
    pearl: { name: 'Pearl', note: 'Every wing feather edged with a golden scallop.' },
    pied: { name: 'Pied', note: 'Random patches of clear feathers — no two look alike.' },
    cinnamon: { name: 'Cinnamon', note: 'Warm, brownish-grey plumage instead of cool grey.' },
    whiteface: { name: 'Whiteface', note: 'No yellow or orange: a crisp white face, no cheek patches.' },
    albino: { name: 'Albino', note: 'Whiteface + lutino combined: pure white with red eyes.' },
  };
  const COLOR_KEYS = Object.keys(BASE).filter(k => typeof BASE[k] === 'string');
  const ALPHA_KEYS = Object.keys(BASE).filter(k => typeof BASE[k] === 'number');

  /* ───────────────────────────── geometry (viewBox 0 0 500 640) ───────────────────────────── */
  const CREST = [ // base x, base y, base rotation, scale
    [234, 112, -18, 0.82],
    [242, 106, -7, 1.0],
    [251, 104, 3, 1.14],
    [259, 106, 13, 1.02],
    [267, 111, 23, 0.84],
    [274, 118, 33, 0.68],
  ];
  const PIVOT = {
    root: [250, 532], upper: [250, 524], head: [250, 304], tail: [250, 480],
    wingL: [138, 300], wingR: [362, 300], eyeL: [195, 212], eyeR: [305, 212], beak: [250, 232],
    cheekL: [174, 262], cheekR: [326, 262],
  };
  const FEATHER = 'M-7 4C-12-40-10-86 14-120C18-126 27-125 25-117C8-88 4-44 7 4Z';
  const EXPORT_VIEWBOX = '-40 -90 580 740'; // padded so the crest, wings and particles are never cropped
  const WING = 'M140 286C94 304 70 372 78 442C84 488 116 518 162 532C149 488 141 432 147 380C151 338 162 300 140 286Z';
  const BODY = 'M250 224C364 224 422 310 422 398C422 480 346 522 250 522C154 522 78 480 78 398C78 310 136 224 250 224Z';

  /* scallop rows on the chest */
  function chestScallops(c) {
    let s = '';
    const rows = [[356, 5], [382, 6], [408, 7], [434, 7], [460, 6], [486, 5]];
    rows.forEach(([y, n]) => {
      const w = 27, x0 = 250 - ((n - 1) * w) / 2;
      for (let i = 0; i < n; i++) s += `M${x0 + i * w - 10} ${y}q10 8 20 0`;
    });
    return `<path d="${s}" fill="none" stroke="${c('bodyDark')}" stroke-width="2.2" stroke-linecap="round" opacity=".16"/>`;
  }

  /* ───────────────────────────── perches ───────────────────────────── */
  const leaf = (x, y, rot, len, fill, vein) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${len * 0.16} ${-len * 0.3} ${len * 0.12} ${-len * 0.74} ${-len * 0.04} ${-len}C${-len * 0.2} ${-len * 0.68} ${-len * 0.17} ${-len * 0.26} 0 0Z" fill="${fill}"/><path d="M0 -4C${len * 0.02} ${-len * 0.4} 0 ${-len * 0.7} ${-len * 0.04} ${-len * 0.94}" fill="none" stroke="${vein}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></g>`;
  const gumnut = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0-14V-2" stroke="${c('perchDark')}" stroke-width="2.4"/><path d="M-8 0C-8-6 8-6 8 0C8 8 4 12 0 12C-4 12-8 8-8 0Z" fill="${c('perch')}"/><ellipse cy="-1" rx="7" ry="2.6" fill="${c('perchLight')}"/><path d="M-3 7C-1 9 1 9 3 7" stroke="${c('perchDark')}" stroke-width="1.6" fill="none"/></g>`;
  function perchMarkup(mode, c, u) {
    if (mode === 'bare') return '';
    if (mode === 'none') return `<ellipse data-rig="shadow" cx="250" cy="538" rx="130" ry="13" fill="#1a1424" opacity=".16"/>`;
    if (mode === 'tree') {
      return `<g data-rig="perch">
      <path d="M-160 520C-176 494-196 474-226 456" fill="none" stroke="${c('perch')}" stroke-width="8" stroke-linecap="round"/>
      <path d="M-196 478C-214 476-232 488-246 500" fill="none" stroke="${c('perch')}" stroke-width="5" stroke-linecap="round"/>
      ${leaf(-226, 456, -38, 78, c('leaf'), c('leafDark'))}${leaf(-246, 500, -96, 62, c('leafDark'), c('leaf'))}${leaf(-200, 470, 28, 66, c('leafDark'), c('leaf'))}${leaf(-176, 494, -74, 56, c('leaf'), c('leafDark'))}
      <path d="M-236 510C-120 520 40 524 200 527C330 530 470 525 600 515C680 509 740 501 812 492L820 538C740 546 680 552 600 557C470 563 330 562 200 558C40 554-120 540-234 522Z" fill="${u('perch')}" stroke="${c('line')}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-200 513C-100 521 60 525 200 529C340 532 480 527 640 515" fill="none" stroke="${c('perchLight')}" stroke-width="3.2" stroke-linecap="round" opacity=".8"/>
      <path d="M-120 529C-80 531-40 532 0 532M60 541C100 542 140 543 170 543M300 546C360 547 420 546 470 543M520 541C560 540 600 538 650 534M690 529C720 527 750 524 790 519" fill="none" stroke="${c('perchDark')}" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>
      <ellipse cx="440" cy="544" rx="13" ry="6.5" fill="${c('perchDark')}" opacity=".55"/><ellipse cx="440" cy="543" rx="7" ry="3" fill="none" stroke="${c('perchLight')}" stroke-width="1.6" opacity=".55"/>
      ${gumnut(-118, 538, c)}${gumnut(-100, 542, c)}
      <path d="M700 508C712 484 730 468 756 456" fill="none" stroke="${c('perch')}" stroke-width="6" stroke-linecap="round"/>
      ${leaf(756, 456, 40, 70, c('leaf'), c('leafDark'))}${leaf(732, 472, -30, 58, c('leafDark'), c('leaf'))}
      ${leaf(540, 556, 172, 64, c('leafDark'), c('leaf'))}${leaf(560, 554, 140, 52, c('leaf'), c('leafDark'))}
      <ellipse cx="250" cy="530" rx="106" ry="6.5" fill="#1a1424" opacity=".24"/>
    </g>`;
    }
    return `<g data-rig="perch">
      <path d="M44 524C34 504 26 490 10 474" fill="none" stroke="${c('perch')}" stroke-width="7" stroke-linecap="round"/>
      <path d="M22 488C4 486-6 472-4 456C12 458 24 472 22 488Z" fill="${c('leaf')}"/>
      <path d="M36 500C42 480 58 472 74 476C70 492 54 502 36 500Z" fill="${c('leafDark')}"/>
      <path d="M-30 528C110 516 380 518 520 530C526 532 528 550 520 554C380 544 110 544-30 554Z" fill="${u('perch')}"/>
      <path d="M40 536C80 532 110 534 140 533M300 538C340 535 380 536 420 539M180 545C220 542 260 543 290 544" fill="none" stroke="${c('perchDark')}" stroke-width="2" stroke-linecap="round" opacity=".45"/>
      <path d="M-10 530C120 521 380 523 510 533" fill="none" stroke="${c('perchLight')}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="420" cy="541" rx="11" ry="5" fill="${c('perchDark')}" opacity=".5"/>
      <ellipse cx="250" cy="529" rx="120" ry="7" fill="#1a1424" opacity=".22"/>
    </g>`;
  }

  /* ───────────────────────────── SVG builder ───────────────────────────── */
  function build(opts) {
    opts = opts || {};
    const id = opts.id || 'ck';
    const pal = opts.palette ? Object.assign({}, BASE, typeof opts.palette === 'string' ? PALETTES[opts.palette] : opts.palette) : null;
    const c = k => (pal ? pal[k] : `var(--ck-${k})`);
    const a = k => (pal ? pal[k] : `var(--ck-${k})`);
    const u = n => `url(#${id}-${n})`;
    const stop = (o, col, op) => `<stop offset="${o}" style="stop-color:${col};stop-opacity:${op == null ? 1 : op}"/>`;
    const perchMode = ['branch', 'tree', 'none', 'bare'].includes(opts.perch) ? opts.perch : 'branch';

    const L = c('line');
    const wingInner = side => `
        <path d="${WING}" fill="${u('wing')}" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
        <path d="${WING}" fill="${u('pearl')}" style="opacity:${a('pearlA')}"/>
        <path d="M108 334C120 322 134 316 146 316M98 368C112 356 128 350 144 350M92 404C106 394 122 388 140 388" fill="none" stroke="${c('wingDark')}" stroke-width="2.4" stroke-linecap="round" opacity=".3"/>
        <path data-part="wingbar" d="M132 302C106 322 90 362 92 408C108 396 124 371 134 343C140 324 141 309 132 302Z" fill="${u('bar')}"/>
        <g data-part="primaries">
          <path d="M86 448C96 478 120 506 154 522C136 500 112 476 86 448Z" fill="${c('wingDark')}" opacity=".5"/>
          <path d="M98 474C112 498 134 518 162 532C144 510 124 492 98 474Z" fill="${c('wingDark')}"/>
          <path d="M126 504C138 516 150 526 162 532" fill="none" stroke="${c('bodyLight')}" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>
        </g>
        ${side === 'L' ? `<path d="M90 456C98 442 118 438 128 450C134 466 122 484 106 482C94 478 88 468 90 456Z" fill="${c('pied')}" style="opacity:${a('piedA')}"/>` : `<path d="M104 352C116 340 138 344 142 362C144 380 128 394 114 390C102 384 98 364 104 352Z" fill="${c('pied')}" style="opacity:${a('piedA')}"/>`}`;

    const eye = side => `
        <g data-rig="eye${side}" data-part="eye" transform="translate(${PIVOT['eye' + side][0]} ${PIVOT['eye' + side][1]})">
          <g data-rig="eyeOpen${side}">
            <ellipse rx="18" ry="21" fill="${u('eye')}"/>
            <path d="M-12 10C-6 17 6 17 12 10" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".2"/>
            <g data-rig="glint${side}">
              <circle cx="-6" cy="-8" r="7" fill="#fff"/>
              <circle cx="7" cy="7" r="3" fill="#fff" opacity=".9"/>
            </g>
            <g clip-path="${u('eyeclip')}">
              <path data-rig="lid${side}" d="M-30-70H30V-23H-30Z" fill="${c('face')}"/>
            </g>
          </g>
          <path data-rig="eyeHappy${side}" d="M-15 6Q0-15 15 6" fill="none" stroke="${c('eye')}" stroke-width="6" stroke-linecap="round" opacity="0"/>
          <path data-rig="eyeClosed${side}" d="M-15-2Q0 12 15-2" fill="none" stroke="${c('eye')}" stroke-width="5.5" stroke-linecap="round" opacity="0"/>
        </g>`;

    const cheek = side => `
        <g data-rig="cheek${side}" data-part="cheek" transform="translate(${PIVOT['cheek' + side][0]} ${PIVOT['cheek' + side][1]})" style="opacity:${a('cheekA')}">
          <ellipse rx="32" ry="27" fill="${u('cheek')}"/>
          <ellipse cx="-10" cy="-9" rx="7" ry="4.2" fill="#fff" opacity=".5" transform="rotate(-25 -10 -9)"/>
        </g>`;

    let crest = '';
    CREST.forEach(([x, y, r, s], i) => {
      crest += `<g data-rig="crest${i}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="${FEATHER}" fill="${u('crest')}" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/><path d="M0 2C-2-44 0-86 17-117" fill="none" stroke="${c('crestTip')}" stroke-width="1.6" stroke-linecap="round" opacity=".5"/></g>`;
    });

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${opts.viewBox || '0 0 500 640'}"${opts.width ? ` width="${opts.width}" height="${Math.round(opts.width * (opts.viewBox ? +opts.viewBox.split(' ')[3] / +opts.viewBox.split(' ')[2] : 1.28))}"` : ''} role="img" aria-label="Chubby cartoon cockatiel"${opts.attrs ? ' ' + opts.attrs : ''}>
  <defs>
    <radialGradient id="${id}-body" cx=".36" cy=".26" r=".9" fx=".32" fy=".2">${stop(0, c('bodyLight'))}${stop(0.5, c('body'))}${stop(1, c('bodyDark'))}</radialGradient>
    <radialGradient id="${id}-head" cx=".38" cy=".3" r=".78">${stop(0, c('bodyLight'))}${stop(0.62, c('body'))}${stop(1, c('bodyDark'))}</radialGradient>
    <radialGradient id="${id}-face" cx=".47" cy=".4" r=".55">${stop(0, c('faceLight'))}${stop(0.52, c('face'))}${stop(0.86, c('face'))}${stop(1, c('face'), 0)}</radialGradient>
    <radialGradient id="${id}-belly" cx=".5" cy=".42" r=".55">${stop(0, c('belly'), 0.95)}${stop(0.7, c('belly'), 0.55)}${stop(1, c('belly'), 0)}</radialGradient>
    <radialGradient id="${id}-cheek" cx=".5" cy=".5" r=".5">${stop(0, c('cheekLight'))}${stop(0.42, c('cheek'))}${stop(0.8, c('cheek'), 0.85)}${stop(1, c('cheek'), 0)}</radialGradient>
    <radialGradient id="${id}-eye" cx=".5" cy=".74" r=".62">${stop(0, c('iris'))}${stop(0.75, c('eye'))}${stop(1, c('eye'))}</radialGradient>
    <radialGradient id="${id}-ao" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#1a1424" stop-opacity=".24"/><stop offset="1" stop-color="#1a1424" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-shine" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-wing" x1="0" y1="0" x2=".35" y2="1">${stop(0, c('wing'))}${stop(1, c('wingDark'))}</linearGradient>
    <linearGradient id="${id}-bar" x1="0" y1="0" x2=".6" y2="1">${stop(0, c('wingbar'))}${stop(1, c('wingbar'), 0.8)}</linearGradient>
    <linearGradient id="${id}-crest" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-122">${stop(0, c('face'))}${stop(0.45, c('face'))}${stop(0.8, c('crestTip'))}${stop(1, c('crestTip'))}</linearGradient>
    <linearGradient id="${id}-beak" x1="0" y1="0" x2=".2" y2="1">${stop(0, c('beakLight'))}${stop(1, c('beak'))}</linearGradient>
    <linearGradient id="${id}-tail" x1="0" y1="0" x2="0" y2="1">${stop(0, c('wingDark'))}${stop(1, c('bodyDark'))}</linearGradient>
    <linearGradient id="${id}-feet" x1="0" y1="0" x2="0" y2="1">${stop(0, c('feet'))}${stop(1, c('feetDark'))}</linearGradient>
    <linearGradient id="${id}-perch" x1="0" y1="0" x2="0" y2="1">${stop(0, c('perchLight'))}${stop(0.45, c('perch'))}${stop(1, c('perchDark'))}</linearGradient>
    <pattern id="${id}-pearl" width="18" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><path d="M2 5Q9 14 16 5Q9 10 2 5Z" fill="${c('pearl')}"/><path d="M11 12.5Q18 21 25 12.5Q18 17.5 11 12.5ZM-7 12.5Q0 21 7 12.5Q0 17.5-7 12.5Z" fill="${c('pearl')}"/></pattern>
    <clipPath id="${id}-eyeclip"><ellipse rx="18.5" ry="21.5"/></clipPath>
    <clipPath id="${id}-headclip"><ellipse cx="250" cy="208" rx="123" ry="113"/></clipPath>
  </defs>

  <g data-rig="root">
    <g data-rig="tail" data-part="tail">
      <path d="M216 476C212 540 226 600 252 638C278 600 290 540 284 476Z" fill="${u('tail')}" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M250 486C251 540 252 590 252 630" fill="none" stroke="${c('bodyDark')}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
      <path d="M232 500C234 548 240 586 248 616M268 500C266 548 262 586 256 616" fill="none" stroke="${c('bodyLight')}" stroke-width="1.6" stroke-linecap="round" opacity=".3"/>
    </g>
    ${perchMarkup(perchMode, c, u)}
    <g data-rig="feet" data-part="feet">
      ${[212, 229, 271, 288].map(x => `<path d="M${x - 8} 506C${x - 9} 524 ${x - 9} 538 ${x - 5} 547C${x - 2} 551 ${x + 2} 551 ${x + 5} 547C${x + 9} 538 ${x + 9} 524 ${x + 8} 506Z" fill="${u('feet')}" stroke="${c('feetDark')}" stroke-width="1.6"/><path d="M${x - 3} 546C${x - 2} 555 ${x + 3} 557 ${x + 7} 550C${x + 2} 551 ${x} 550 ${x - 3} 546Z" fill="${c('line')}"/><path d="M${x - 5} 523h10M${x - 5} 534h10" stroke="${c('feetDark')}" stroke-width="1.4" stroke-linecap="round" opacity=".5"/>`).join('')}
    </g>
    <g data-rig="upper">
      <g data-rig="body" data-part="belly">
        <path d="${BODY}" fill="${u('body')}" stroke="${L}" stroke-width="4.5"/>
        <ellipse cx="250" cy="420" rx="132" ry="98" fill="${u('belly')}"/>
        ${chestScallops(c)}
        <path d="M398 336C418 376 420 430 398 470" fill="none" stroke="${c('bodyLight')}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
        <path d="M322 436C340 424 366 430 368 452C368 472 348 486 330 478C316 470 312 448 322 436Z" fill="${c('pied')}" style="opacity:${a('piedA')}"/>
        <ellipse cx="250" cy="312" rx="134" ry="36" fill="${u('ao')}"/>
      </g>
      <g data-rig="wingL" data-part="wing">${wingInner('L')}</g>
      <g data-rig="wingR" data-part="wing"><g transform="matrix(-1 0 0 1 500 0)">${wingInner('R')}</g></g>
      <g data-rig="head">
        <g data-rig="crest" data-part="crest">${crest}</g>
        <ellipse cx="250" cy="208" rx="124" ry="114" fill="${u('head')}" stroke="${L}" stroke-width="4.5"/>
        <path d="M192 118C204 102 226 98 236 110C238 126 220 138 204 134C194 130 188 124 192 118Z" fill="${c('pied')}" style="opacity:${a('piedA')}"/>
        <g clip-path="${u('headclip')}">
          <g data-rig="face">
            <ellipse cx="250" cy="200" rx="116" ry="108" fill="${u('face')}"/>
            <path d="M136 230C140 262 152 286 170 302M364 230C360 262 348 286 330 302" fill="none" stroke="${c('bodyDark')}" stroke-width="2" stroke-linecap="round" opacity=".12"/>
          </g>
        </g>
        <g data-rig="tuft"><path d="M224 112C228 96 236 88 243 83C243 95 247 102 251 108C255 96 262 88 271 84C269 98 267 106 272 116C256 122 238 122 224 112Z" fill="${c('face')}"/></g>
        <ellipse cx="196" cy="136" rx="38" ry="18" transform="rotate(-30 196 136)" fill="${u('shine')}" opacity=".55"/>
        ${cheek('L')}${cheek('R')}
        ${eye('L')}${eye('R')}
        <g data-rig="beak" data-part="beak" transform="translate(250 232)">
          <path data-rig="beakLower" d="M-12 16C-6 28 6 28 12 16C11 29 5 38 0 41C-5 38-11 29-12 16Z" fill="${c('beak')}" stroke="${c('beakLine')}" stroke-width="2"/>
          <ellipse data-rig="mouth" cx="0" cy="32" rx="11" ry="0" fill="#5B2232"/>
          <g data-rig="beakUpper">
            <path d="M-19 0C-20-10 20-10 19 0C19 18 10 33 0 45C-10 33-19 18-19 0Z" fill="${u('beak')}" stroke="${c('beakLine')}" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M-11-2C-8-6 0-7 5-5C-2-2-7 5-9 12C-11 7-12 2-11-2Z" fill="#fff" opacity=".45"/>
            <path d="M0-5C1 11 1 26 0 41" fill="none" stroke="${c('beak')}" stroke-width="1.4" opacity=".5"/>
          </g>
        </g>
      </g>
    </g>
  </g>
  <g data-rig="fx"></g>
</svg>`;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { build, PALETTES, MORPH_INFO, PIVOT, EXPORT_VIEWBOX };
  }
  if (typeof window === 'undefined' || !window.customElements) return;

  /* ───────────────────────────── helpers ───────────────────────────── */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const sa = (el, k, v) => { const m = el.__ck || (el.__ck = {}); if (m[k] !== v) { m[k] = v; el.setAttribute(k, v); } };
  const bell = t => Math.sin(clamp(t, 0, 1) * Math.PI);
  const hex2rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const rgb2hex = r => '#' + r.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');

  class Spring {
    constructor(v, k, d) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
  }

  const MOODS = {
    calm: { crest: 18, crestSY: 1, spread: 1, eye: 'open', lid: 0, beak: 0, puff: 0, stretch: 0, blush: 0, eyeScale: 1, tilt: 0, breath: 0.32 },
    happy: { crest: 8, crestSY: 1, spread: 1.05, eye: 'happy', lid: 0, beak: 0, puff: 0.12, stretch: 0.01, blush: 1, eyeScale: 1, tilt: -4, breath: 0.4 },
    alert: { crest: -15, crestSY: 1.07, spread: 0.6, eye: 'open', lid: 0, beak: 0, puff: -0.15, stretch: 0.04, blush: 0, eyeScale: 1.16, tilt: 0, breath: 0.5 },
    curious: { crest: -5, crestSY: 1.03, spread: 0.8, eye: 'open', lid: 0, beak: 0, puff: 0, stretch: 0.02, blush: 0, eyeScale: 1.07, tilt: 13, breath: 0.36 },
    angry: { crest: 64, crestSY: 0.62, spread: 0.55, eye: 'open', lid: 0.85, beak: 0.6, puff: 0.38, stretch: -0.02, blush: 0, eyeScale: 0.94, tilt: 0, breath: 0.7 },
    sleepy: { crest: 34, crestSY: 0.92, spread: 1.2, eye: 'closed', lid: 0, beak: 0, puff: 1, stretch: -0.02, blush: 0.2, eyeScale: 1, tilt: 8, breath: 0.2 },
    love: { crest: 4, crestSY: 1, spread: 1.05, eye: 'happy', lid: 0, beak: 0, puff: 0.18, stretch: 0.01, blush: 1.3, eyeScale: 1, tilt: -7, breath: 0.42 },
    singing: { crest: -4, crestSY: 1.02, spread: 0.85, eye: 'open', lid: 0, beak: 0, puff: 0, stretch: 0.02, blush: 0.3, eyeScale: 1.04, tilt: -3, breath: 0.45 },
  };

  const FX = {
    note: '<g><ellipse cx="-4" cy="0" rx="6" ry="4.6" transform="rotate(-22 -4 0)"/><rect x="1" y="-22" width="2.6" height="22" rx="1"/><path d="M3.6-22Q13-18 12-8Q10-14 3.6-15Z"/></g>',
    heart: '<path d="M0 6C-10-1-13-11-6-14C-2-15 0-12 0-10C0-12 2-15 6-14C13-11 10-1 0 6Z"/>',
    sparkle: '<path d="M0-10C1.4-3 3-1.4 10 0C3 1.4 1.4 3 0 10C-1.4 3-3 1.4-10 0C-3-1.4-1.4-3 0-10Z"/>',
    z: '<text x="0" y="0" text-anchor="middle" font-family="ui-rounded, \'Nunito\', system-ui, sans-serif" font-weight="900" font-size="30">z</text>',
    feather: '<path d="M0 12C-5 4-5-6 0-14C5-6 5 4 0 12Z"/><path d="M0 14V-12" stroke="rgba(0,0,0,.25)" stroke-width="1"/>',
    puff: '<circle r="6"/>',
  };
  const FX_COLORS = { note: '#3A2C55', heart: '#FF5C86', sparkle: '#FFC93C', z: '#5A4F7C', feather: '#B9BBC4', puff: '#FFFFFF' };

  /* ───────────────────────────── shared ticker + pointer ───────────────────────────── */
  const birds = new Set();
  let last = 0, rafId = 0;
  const pointer = { x: -1, y: -1, t: -1e9 };
  window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); }, { passive: true });
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
    last = now;
    birds.forEach(b => { if (!b.paused && b.isConnected) b._update(dt, now / 1000); });
    rafId = requestAnimationFrame(loop);
  }
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uid = 0;

  /* ───────────────────────────── the custom element ───────────────────────────── */
  class ChubbyCockatiel extends HTMLElement {
    static get observedAttributes() { return ['morph', 'mood', 'perch', 'paused', 'idle']; }

    constructor() {
      super();
      this._id = 'ck' + (++uid);
      this.attachShadow({ mode: 'open' });
      this._actions = [];
      this._particles = [];
      this._audio = 0;
      this._time = 0;
      this._highlight = null;
      const S = (v, k, d) => new Spring(v, k, d);
      this._s = {
        turn: S(0, 70, 13), tilt: S(0, 55, 10), lookX: S(0, 260, 28), lookY: S(0, 260, 28),
        crest: S(18, 90, 7.5), crestSY: S(1, 80, 12), spread: S(1, 80, 12), lid: S(0, 120, 16), beak: S(0, 300, 24),
        puff: S(0, 40, 9), stretch: S(0, 90, 10), blush: S(0, 40, 10), eyeScale: S(1, 160, 14),
        open: S(1, 90, 16), happy: S(0, 90, 16), closed: S(0, 90, 16), wingL: S(0, 120, 12), wingR: S(0, 120, 12),
      };
      this._blinkAt = rnd(1, 3); this._blinkT = -1; this._saccadeAt = 0.5; this._tiltAt = 2;
      this._idleLook = [0, 0]; this._idleTilt = 0; this._breath = 0; this._fxAt = 0; this._lastHeadRot = 0;
      this._rect = null; this._rectAt = 0;
    }

    connectedCallback() {
      if (!this._built) this._render();
      birds.add(this);
      if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(loop); }
    }
    disconnectedCallback() { birds.delete(this); }

    attributeChangedCallback(name, oldV, newV) {
      if (!this._built) return;
      if (name === 'morph') this.setMorph(newV || 'normal', oldV ? 900 : 0);
      else if (name === 'mood') this.setMood(newV || 'calm');
      else if (name === 'perch') this._render();
    }

    get paused() { return this.hasAttribute('paused'); }
    set paused(v) { if (v) this.setAttribute('paused', ''); else this.removeAttribute('paused'); }
    get mood() { return this._mood || 'calm'; }
    set mood(v) { this.setMood(v); }

    _render() {
      this.shadowRoot.innerHTML = `<style>
        :host{display:inline-block;position:relative;aspect-ratio:500/640;line-height:0;-webkit-tap-highlight-color:transparent;contain:layout style}
        svg{width:100%;height:100%;overflow:visible;display:block}
        [data-part]{transition:filter .35s ease}
        .hl{filter:drop-shadow(0 0 6px var(--ck-glow,#FFC93C)) brightness(1.08)}
      </style>${build({ id: this._id, perch: this.getAttribute('perch') || 'branch' })}`;
      const q = n => this.shadowRoot.querySelector(`[data-rig="${n}"]`);
      this._g = {};
      ['root', 'tail', 'upper', 'body', 'wingL', 'wingR', 'head', 'face', 'tuft', 'beak', 'beakLower', 'beakUpper', 'mouth',
        'eyeL', 'eyeR', 'eyeOpenL', 'eyeOpenR', 'eyeHappyL', 'eyeHappyR', 'eyeClosedL', 'eyeClosedR', 'lidL', 'lidR',
        'glintL', 'glintR', 'cheekL', 'cheekR', 'fx', 'feet', 'crest'].forEach(n => { this._g[n] = q(n); });
      this._crest = CREST.map((_, i) => q('crest' + i));
      this._built = true;
      this.setMorph(this.getAttribute('morph') || 'normal', 0);
      this.setMood(this.getAttribute('mood') || 'calm', true);
      if (this._highlight) this.highlight(this._highlight);
      this.addEventListener('pointerdown', () => this.poke());
    }

    /* ── colour morphs ── */
    setMorph(name, ms) {
      const pal = PALETTES[name] || PALETTES.normal;
      this._morph = name;
      const from = this._pal || pal;
      this._pal = pal;
      if (!ms || reduceMotion) { this._applyPal(pal); return; }
      const t0 = performance.now(), fromC = {}, toC = {};
      COLOR_KEYS.forEach(k => { fromC[k] = hex2rgb(from[k]); toC[k] = hex2rgb(pal[k]); });
      cancelAnimationFrame(this._morphRaf);
      const tick = now => {
        const p = clamp((now - t0) / ms, 0, 1), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const mixed = {};
        COLOR_KEYS.forEach(k => { mixed[k] = rgb2hex(fromC[k].map((v, i) => lerp(v, toC[k][i], e))); });
        ALPHA_KEYS.forEach(k => { mixed[k] = lerp(from[k], pal[k], e); });
        this._applyPal(mixed);
        if (p < 1) this._morphRaf = requestAnimationFrame(tick);
      };
      this._morphRaf = requestAnimationFrame(tick);
    }
    _applyPal(p) {
      let css = '';
      COLOR_KEYS.concat(ALPHA_KEYS).forEach(k => { css += `--ck-${k}:${p[k]};`; });
      this.style.cssText = this.style.cssText.replace(/--ck-[^;]+;?/g, '') + css;
    }

    /* ── moods & actions ── */
    setMood(m, instant) {
      const M = MOODS[m] || MOODS.calm;
      this._mood = MOODS[m] ? m : 'calm';
      const s = this._s;
      s.crest.t = M.crest; s.crestSY.t = M.crestSY; s.spread.t = M.spread; s.lid.t = M.lid; s.puff.t = M.puff;
      s.stretch.t = M.stretch; s.blush.t = M.blush; s.eyeScale.t = M.eyeScale;
      s.open.t = M.eye === 'open' ? 1 : 0; s.happy.t = M.eye === 'happy' ? 1 : 0; s.closed.t = M.eye === 'closed' ? 1 : 0;
      this._moodBeak = M.beak; this._moodTilt = M.tilt; this._breathRate = M.breath;
      if (instant) Object.values(s).forEach(sp => { sp.v = sp.t; sp.vel = 0; });
      else if (m === 'alert' || m === 'angry') { s.crest.vel -= m === 'alert' ? 260 : -120; }
      if (this.getAttribute('mood') !== this._mood) this.setAttribute('mood', this._mood);
    }
    _act(dur, fn, name) {
      if (name) this._actions = this._actions.filter(a => a.name !== name);
      this._actions.push({ t0: this._time, dur, fn, name });
      return new Promise(r => setTimeout(r, dur * 1000));
    }
    chirp() {
      this.emit('note', 1);
      this._s.crest.vel -= 180;
      return this._act(0.32, (p, t, ch) => { ch.beak += bell(p) * 0.9; ch.squash += bell(p) * 0.03; ch.headY -= bell(p) * 6; }, 'chirp');
    }
    bob(sec = 2.4) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), ph = t * Math.PI * 2 * 2.3;
        ch.headY += Math.max(0, Math.sin(ph)) * 15 * env; ch.headRot += Math.sin(ph) * 3 * env;
        ch.squash -= Math.max(0, Math.sin(ph)) * 0.025 * env; ch.crest += Math.sin(ph - 0.8) * 7 * env;
      }, 'bob');
    }
    dance(sec = 3.2) {
      this.emit('note', 2);
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5), ph = t * Math.PI * 2 * 2;
        ch.sway += Math.sin(ph / 2) * 7 * env; ch.headRot += Math.sin(ph / 2 + 0.6) * 6 * env;
        ch.headY += Math.max(0, Math.sin(ph)) * 11 * env; ch.squash -= Math.max(0, Math.sin(ph)) * 0.03 * env;
        ch.crest += Math.sin(ph - 0.9) * 9 * env; ch.wingL += Math.max(0, Math.sin(ph / 2)) * 10 * env; ch.wingR += Math.max(0, -Math.sin(ph / 2)) * 10 * env;
        if (Math.random() < 0.02 * env) this.emit('note', 1);
      }, 'dance');
    }
    heartWings(sec = 1.8) {
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 4)), easeOut(Math.min(1, (1 - p) * 4)));
        ch.wingL += 46 * e + Math.sin(t * 9) * 2 * e; ch.wingR += 46 * e + Math.sin(t * 9 + 1) * 2 * e; ch.stretch += 0.03 * e; ch.crest -= 10 * e;
      }, 'wings');
    }
    flap(sec = 1.2) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), f = (Math.sin(t * Math.PI * 2 * 7) * 0.5 + 0.5);
        ch.wingL += (16 + f * 64) * env; ch.wingR += (16 + f * 64) * env; ch.lift -= 10 * env + f * 4 * env; ch.crest += f * 6 * env;
      }, 'wings');
    }
    hop() {
      return this._act(0.75, (p, t, ch) => {
        if (p < 0.2) ch.squash -= bell(p / 0.2 / 2) * 0.12;
        else if (p < 0.75) { const q = (p - 0.2) / 0.55; ch.lift -= Math.sin(q * Math.PI) * 46; ch.squash += Math.sin(q * Math.PI) * 0.05; ch.wingL += Math.sin(q * Math.PI) * 26; ch.wingR += Math.sin(q * Math.PI) * 26; ch.crest -= Math.sin(q * Math.PI) * 10; }
        else ch.squash -= bell((p - 0.75) / 0.25) * 0.09;
      }, 'hop');
    }
    shake() {
      this.emit('feather', 3); this.emit('puff', 4);
      return this._act(1.1, (p, t, ch) => {
        const env = bell(p);
        ch.headRot += Math.sin(t * 42) * 10 * env; ch.sway += Math.sin(t * 38 + 1) * 4 * env; ch.puff += 0.6 * env; ch.crest += Math.sin(t * 40) * 14 * env;
      }, 'shake');
    }
    grind(sec = 2.6) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5);
        ch.beak += (Math.sin(t * 34) * 0.5 + 0.5) * 0.12 * env; ch.beakX += Math.sin(t * 34) * 1.4 * env; ch.closedMix += 0.85 * env; ch.puff += 0.25 * env;
      }, 'grind');
    }
    hiss() {
      const prev = this.mood; this.setMood('angry');
      return this._act(1.4, (p, t, ch) => { ch.headY += 6 * bell(p); ch.sway += Math.sin(t * 6) * 1.5; }, 'hiss').then(() => this.setMood(prev === 'angry' ? 'calm' : prev));
    }
    wave() {
      return this._act(1.6, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 5)), easeOut(Math.min(1, (1 - p) * 5)));
        ch.wingR += (40 + Math.sin(t * 16) * 16) * e; ch.headRot -= 6 * e;
      }, 'wave');
    }
    poke() {
      const r = Math.random();
      this.chirp();
      if (r < 0.34) { this.emit('heart', 3); this._act(1.2, (p, t, ch) => { ch.happyMix += bell(p); }, 'pokeface'); }
      else if (r < 0.67) { this.emit('sparkle', 3); this.hop(); }
      else { this.emit('note', 2); this.bob(1.6); }
      this.dispatchEvent(new CustomEvent('mascot-poke', { bubbles: true, composed: true }));
      this.dispatchEvent(new CustomEvent('cockatiel-poke', { bubbles: true, composed: true }));
    }
    lookAt(x, y) { this._forcedLook = x == null ? null : [clamp(x, -1, 1), clamp(y || 0, -1, 1)]; }
    setAudioLevel(v) { this._audio = clamp(v, 0, 1); }
    highlight(part) {
      this._highlight = part;
      if (!this._built) return;
      this.shadowRoot.querySelectorAll('.hl').forEach(n => n.classList.remove('hl'));
      if (part) this.shadowRoot.querySelectorAll(`[data-part="${part}"]`).forEach(n => n.classList.add('hl'));
    }

    /* ── export ── */
    toSVG(opts = {}) {
      const svg = this.shadowRoot.querySelector('svg').cloneNode(true);
      const vb = opts.viewBox || EXPORT_VIEWBOX, [, , w, h] = vb.split(' ').map(Number);
      svg.setAttribute('viewBox', vb);
      svg.setAttribute('width', opts.width || w); svg.setAttribute('height', Math.round((opts.width || w) * h / w));
      svg.querySelectorAll('.hl').forEach(n => n.classList.remove('hl'));
      let s = new XMLSerializer().serializeToString(svg);
      const cs = this.style;
      s = s.replace(/var\(--ck-([a-zA-Z]+)\)/g, (m, k) => cs.getPropertyValue('--ck-' + k).trim() || m);
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + s;
    }
    toPNG(width = 1024) {
      const svg = this.toSVG({ width });
      return new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
          c.getContext('2d').drawImage(img, 0, 0); res(c.toDataURL('image/png'));
        };
        img.onerror = rej;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }
    step(dt = 1 / 30) { this._full = true; this._update(dt, performance.now() / 1000); }

    /* ── particles ── */
    emit(type, n = 1) {
      if (!this._built || !FX[type]) return;
      const fx = this._g.fx;
      for (let i = 0; i < n; i++) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = FX[type];
        g.setAttribute('fill', type === 'note' ? (getComputedStyle(this).getPropertyValue('--ck-note').trim() || FX_COLORS.note) : FX_COLORS[type]);
        fx.appendChild(g);
        let x = 250, y = 290, vx = rnd(-60, 60), vy = rnd(-120, -70), life = rnd(1.4, 2.2), sc = rnd(0.8, 1.2), vr = rnd(-60, 60);
        if (type === 'z') { x = 330 + rnd(-6, 6); y = 110; vx = rnd(25, 45); vy = rnd(-50, -38); life = 2.6; sc = rnd(0.7, 0.9); vr = rnd(-10, 10); }
        if (type === 'heart' || type === 'sparkle') { x = 250 + rnd(-110, 110); y = 140 + rnd(-40, 40); vy = rnd(-110, -60); }
        if (type === 'note') { x = 250 + rnd(-10, 10); y = 270; vx = rnd(-90, 90); vy = rnd(-130, -90); }
        if (type === 'feather') { x = 250 + rnd(-120, 120); y = 330 + rnd(-60, 60); vx = rnd(-50, 50); vy = rnd(-60, -10); life = 2.4; vr = rnd(-120, 120); }
        if (type === 'puff') { x = 250 + rnd(-140, 140); y = 360 + rnd(-90, 90); vx = rnd(-40, 40); vy = rnd(-40, -10); life = 1.1; sc = rnd(0.6, 1.4); }
        const rot = rnd(-20, 20);
        g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(sc * 0.4).toFixed(3)})`);
        g.setAttribute('opacity', '0');
        this._particles.push({ g, type, x, y, vx, vy, life, max: life, sc, rot, vr, ph: rnd(0, 6) });
      }
    }
    _updateParticles(dt) {
      for (let i = this._particles.length - 1; i >= 0; i--) {
        const p = this._particles[i];
        p.life -= dt;
        if (p.life <= 0) { p.g.remove(); this._particles.splice(i, 1); continue; }
        const k = 1 - p.life / p.max;
        if (p.type === 'feather') { p.vy += 40 * dt; p.vx = Math.sin(p.ph + k * 8) * 40; }
        else if (p.type === 'z') { p.vx = 30 + Math.sin(k * 7) * 20; }
        else p.vy *= 1 - 0.6 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const pop = Math.min(1, k * 6), sc = p.sc * (p.type === 'z' ? 0.6 + k * 0.9 : 0.4 + easeOut(pop) * 0.6);
        sa(p.g, 'transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
        sa(p.g, 'opacity', (Math.min(1, k * 8) * Math.min(1, p.life / (p.max * 0.4))).toFixed(3));
      }
    }

    /* ── per-frame rig solve ── */
    _update(dt, now) {
      if (!this._built) return;
      if (!this._full) {
        if (!this._wAt || now - this._wAt > 1) { this._w = this.offsetWidth; this._wAt = now; }
        if (this._w && this._w < 210) { this._acc = (this._acc || 0) + dt; this._odd = !this._odd; if (this._odd) return; dt = this._acc; this._acc = 0; }
      }
      this._time += dt;
      const t = this._time, s = this._s, g = this._g;
      const idle = this.getAttribute('idle') || 'full';
      const amp = reduceMotion ? 0.35 : idle === 'none' ? 0 : idle === 'low' ? 0.35 : 1;

      /* additive action channels */
      const ch = { headY: 0, headRot: 0, squash: 0, stretch: 0, wingL: 0, wingR: 0, beak: 0, beakX: 0, crest: 0, sway: 0, lift: 0, puff: 0, closedMix: 0, happyMix: 0 };
      for (let i = this._actions.length - 1; i >= 0; i--) {
        const a = this._actions[i], el = t - a.t0, p = el / a.dur;
        if (p >= 1) { this._actions.splice(i, 1); continue; }
        a.fn(p, el, ch);
      }

      /* look target: forced → pointer → idle saccades */
      let lx, ly;
      const tracking = this.hasAttribute('track') && now * 1000 - pointer.t < 4000;
      if (this._forcedLook) { [lx, ly] = this._forcedLook; }
      else if (tracking) {
        if (!this._rect || now - this._rectAt > 0.25) { this._rect = this.getBoundingClientRect(); this._rectAt = now; }
        const r = this._rect, hx = r.left + r.width * 0.5, hy = r.top + r.height * 0.33;
        const sc = Math.max(240, r.width * 1.1);
        lx = clamp((pointer.x - hx) / sc, -1, 1); ly = clamp((pointer.y - hy) / sc, -1, 1);
      } else {
        if (t > this._saccadeAt) {
          this._saccadeAt = t + rnd(1.1, 3.4);
          this._idleLook = Math.random() < 0.3 ? [0, 0] : [rnd(-0.7, 0.7) * amp, rnd(-0.35, 0.3) * amp];
        }
        if (t > this._tiltAt) { this._tiltAt = t + rnd(2.5, 6); this._idleTilt = Math.random() < 0.45 ? rnd(-11, 11) * amp : 0; }
        [lx, ly] = this._idleLook;
      }
      s.lookX.t = lx; s.lookY.t = ly;
      s.turn.t = lx * 0.85;
      s.tilt.t = this._moodTilt + (tracking || this._forcedLook ? -lx * 6 : this._idleTilt) + ly * 3;

      /* blink */
      if (t > this._blinkAt && this._blinkT < 0) { this._blinkT = 0; this._double = Math.random() < 0.2; }
      let blink = 1;
      if (this._blinkT >= 0) {
        this._blinkT += dt;
        const d = 0.17, p = this._blinkT / d;
        blink = 1 - bell(p) * 0.94;
        if (p >= 1) { if (this._double) { this._double = false; this._blinkT = 0; } else { this._blinkT = -1; this._blinkAt = t + rnd(1.8, 5.2); } }
      }

      /* singing / audio lip-sync */
      let beakT = this._moodBeak;
      if (this._mood === 'singing') beakT = Math.max(this._audio * 1.1, 0.12 + Math.max(0, Math.sin(t * 9)) * 0.25 * (this._audio > 0.02 ? 0 : 1));
      s.beak.t = clamp(beakT, 0, 1);

      /* mood particles */
      if (this._mood === 'sleepy' && t > this._fxAt) { this._fxAt = t + 1.5; this.emit('z'); }
      if (this._mood === 'love' && t > this._fxAt) { this._fxAt = t + 0.75; this.emit('heart'); }
      if (this._mood === 'singing' && this._audio > 0.15 && t > this._fxAt) { this._fxAt = t + 0.45; this.emit('note'); }

      /* crest follow-through from head rotation velocity */
      const headRotNow = s.tilt.v + ch.headRot;
      const hv = (headRotNow - this._lastHeadRot) / dt; this._lastHeadRot = headRotNow;
      s.crest.vel += clamp(hv, -400, 400) * 0.35 * dt * 60 * 0.12;

      for (const k in s) s[k].step(dt);

      /* breathing */
      this._breath += dt * Math.PI * 2 * this._breathRate;
      const br = Math.sin(this._breath) * (0.5 + 0.5 * amp);

      const puff = s.puff.v + ch.puff, stretch = s.stretch.v + ch.stretch + ch.squash;
      const sx = 1 + br * 0.011 + puff * 0.055 - stretch * 0.5, sy = 1 + br * 0.016 + puff * 0.035 + stretch;
      const [ux, uy] = PIVOT.upper;

      /* root: hop lift + sway */
      sa(g.root, 'transform', `translate(0 ${ch.lift.toFixed(2)})`);
      if (g.feet) sa(g.feet, 'transform', ch.lift < -1 ? `translate(250 520) scale(1 ${(1 + ch.lift * 0.002).toFixed(3)}) translate(-250 -520)` : 'translate(0 0)');
      const sway = ch.sway + Math.sin(t * 0.7) * 0.8 * amp;
      sa(g.upper, 'transform', `rotate(${sway.toFixed(2)} ${ux} ${uy}) translate(${ux} ${uy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-ux} ${-uy})`);
      sa(g.tail, 'transform', `rotate(${(Math.sin(t * 1.3) * 1.6 * amp - sway * 0.6 + ch.lift * -0.05).toFixed(2)} ${PIVOT.tail[0]} ${PIVOT.tail[1]})`);

      /* wings */
      const wl = s.wingL.v + ch.wingL + puff * 3, wr = s.wingR.v + ch.wingR + puff * 3;
      sa(g.wingL, 'transform', `rotate(${wl.toFixed(2)} ${PIVOT.wingL[0]} ${PIVOT.wingL[1]})`);
      sa(g.wingR, 'transform', `rotate(${(-wr).toFixed(2)} ${PIVOT.wingR[0]} ${PIVOT.wingR[1]})`);

      /* head */
      const turn = s.turn.v, look = [s.lookX.v, s.lookY.v];
      const headY = ch.headY + br * 1.6 + look[1] * 5 + puff * 4;
      const tilt = s.tilt.v + ch.headRot;
      sa(g.head, 'transform', `translate(${(turn * 6).toFixed(2)} ${headY.toFixed(2)}) rotate(${tilt.toFixed(2)} ${PIVOT.head[0]} ${PIVOT.head[1]})`);
      sa(g.face, 'transform', `translate(${(turn * 13).toFixed(2)} ${(look[1] * 5).toFixed(2)})`);
      sa(g.tuft, 'transform', `translate(${(turn * 8).toFixed(2)} 0)`);

      /* crest feathers */
      const crestA = s.crest.v + ch.crest + turn * 7, csy = s.crestSY.v, spread = s.spread.v;
      this._crest.forEach((el, i) => {
        const [bx, by, r, sc] = CREST[i];
        const wob = Math.sin(t * 2.6 + i * 0.9) * 1.4 * amp;
        const rot = r * spread + crestA * (0.82 + i * 0.07) + wob;
        sa(el, 'transform', `translate(${(bx + turn * 6).toFixed(2)} ${by}) rotate(${rot.toFixed(2)}) scale(${sc} ${(sc * csy).toFixed(3)})`);
      });

      /* eyes */
      const eyeSc = s.eyeScale.v;
      ['L', 'R'].forEach((side, i) => {
        const [ex, ey] = PIVOT['eye' + side];
        const sign = i === 0 ? -1 : 1;
        const compress = 1 - Math.max(0, turn * sign) * 0.24 + Math.max(0, -turn * sign) * 0.05;
        const x = ex + turn * 19 + look[0] * 5, y = ey + look[1] * 4.5;
        sa(g['eye' + side], 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(eyeSc * compress).toFixed(3)} ${eyeSc.toFixed(3)})`);
        const openMix = clamp(s.open.v * (1 - ch.happyMix) * (1 - ch.closedMix), 0, 1);
        const closedFromBlink = clamp((0.32 - blink) / 0.25, 0, 1) * openMix;
        sa(g['eyeOpen' + side], 'transform', `scale(1 ${Math.max(0.06, blink * openMix + (1 - openMix) * 0.06).toFixed(3)})`);
        sa(g['eyeOpen' + side], 'opacity', clamp(openMix * 1.4 - closedFromBlink, 0, 1).toFixed(3));
        sa(g['eyeHappy' + side], 'opacity', clamp(s.happy.v + ch.happyMix, 0, 1).toFixed(3));
        sa(g['eyeClosed' + side], 'opacity', clamp(s.closed.v + ch.closedMix + closedFromBlink, 0, 1).toFixed(3));
        sa(g['glint' + side], 'transform', `translate(${(-look[0] * 1.6).toFixed(2)} ${(-look[1] * 1.2).toFixed(2)})`);
        const lid = s.lid.v;
        sa(g['lid' + side], 'transform', `translate(0 ${(lid * 17).toFixed(2)}) rotate(${(sign * -lid * 17).toFixed(2)})`);
        const [cx, cy] = PIVOT['cheek' + side];
        const cs = 1 + s.blush.v * 0.1 + Math.sin(t * 3) * 0.02 * s.blush.v;
        sa(g['cheek' + side], 'transform', `translate(${(cx + turn * 16).toFixed(2)} ${(cy + look[1] * 4).toFixed(2)}) scale(${(cs * compress).toFixed(3)} ${cs.toFixed(3)})`);
      });

      /* beak */
      const bo = clamp(s.beak.v + ch.beak, 0, 1.2);
      sa(g.beak, 'transform', `translate(${(PIVOT.beak[0] + turn * 25 + look[0] * 2 + ch.beakX).toFixed(2)} ${(PIVOT.beak[1] + look[1] * 6).toFixed(2)})`);
      sa(g.beakUpper, 'transform', `translate(0 ${(-bo * 3).toFixed(2)})`);
      sa(g.beakLower, 'transform', `translate(0 ${(bo * 13).toFixed(2)})`);
      sa(g.mouth, 'ry', (bo * 10).toFixed(2));
      sa(g.mouth, 'cy', (30 + bo * 6).toFixed(2));

      this._updateParticles(dt);
    }
  }

  customElements.define('chubby-cockatiel', ChubbyCockatiel);
  root.CockatielArt = { build, PALETTES, MORPH_INFO, MOODS, PIVOT, EXPORT_VIEWBOX };
})(typeof window !== 'undefined' ? window : globalThis);
