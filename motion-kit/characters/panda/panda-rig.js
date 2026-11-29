/*!
 * chubby-panda v1.1 — a rigged, procedurally animated 2D SVG giant panda.
 * Pure SVG + vanilla JS, no dependencies, no 3D. Drop into any page:
 *
 *   <script src="mascot-rig.js"><\/script>
 *   <chubby-panda morph="normal" mood="calm" track></chubby-panda>
 *
 * Attributes : morph  normal | qinling | winter | party | teacher (round glasses + bow tie)
 *              mood   calm | happy | alert | curious | angry | sleepy | love | singing
 *              perch  none (default, soft shadow) | ground (grassy hill that runs off to the sides) | bare
 *              bamboo (boolean) holds a bamboo stalk and nibbles it now and then
 *              mirror (boolean) holds a hand mirror instead and admires itself now and then (v1.1)
 *              track  (boolean) head & eyes follow the pointer
 *              idle   full (default) | low | none — amount of idle motion
 *              paused (boolean) freeze the update loop
 * Methods    : setMood(m) setMorph(name, ms) chirp() bob(sec) dance(sec) heartWings(sec) (alias cheer)
 *              flap(sec) hop() shake() grind(sec) (alias chew) hiss() wave() munch(sec) roll() poke() lookAt(x,y)
 *              admire(sec) — looks into the hand mirror, preens and sparkles (with the mirror attribute)
 *              setAudioLevel(0..1) emit(type, n) highlight(part|null)
 *              toSVG() → standalone SVG string of the current pose · toPNG(width) → Promise<dataURL>
 *              step(dt) → advance the rig manually while paused (for frame-exact sprite export)
 * Parts      : ear, patch, eye, nose, mouth, cheek, fur, paw (whole arm), leg, tail  (for highlight())
 * Node       : const { build, PALETTES } = require('./mascot-rig.js')  → static SVG string
 *
 * Art & rig © the spotlight- project. Free to reuse in your own projects.
 */
(function (root) {
  'use strict';

  /* ───────────────────────────── palettes ───────────────────────────── */
  const BASE = {
    fur: '#FBFAFC', furLight: '#FFFFFF', furDark: '#D9D3E0', belly: '#FFFFFF',
    black: '#3B3546', blackLight: '#625A72', blackDark: '#221E2B', patch: '#2F2A39', earIn: '#544C63',
    eye: '#0E0B13', iris: '#4B3B3A', eyeRing: '#5D5670', eyeLine: '#F6F3FA',
    nose: '#2B2633', noseLight: '#77708A', muzzle: '#F4EFF2',
    pad: '#9C8597', padLight: '#C9B1C2', cheek: '#FF97AE', cheekLight: '#FFC7D3', cheekA: 1,
    mouth: '#5B2232', tongue: '#FF7F98',
    scarf: '#E5484D', scarfLight: '#FF8A7A', scarfDark: '#A92F3A', scarfA: 0,
    hat: '#7A5AD9', hatLight: '#B7A2FF', hatStripe: '#FFD45A', hatA: 0,
    line: '#57546A', lineDark: '#1E1A26',
    glassesA: 0, rim: '#3E3352', rimLight: '#8C7BB0', bowA: 0, bow: '#E5484D', bowLight: '#FF8A7A', bowDark: '#A92F3A',
    mirrorFrame: '#F7B6CB', mirrorFrameDark: '#C9668F', mirrorGlass: '#CFEFFF', mirrorGlassDark: '#7CC3EA',
    grassLight: '#B7DC8E', grass: '#86BF68', grassDark: '#5C9A4E', soil: '#8D6A4A',
    stalkLight: '#D7EBA0', stalk: '#9CC965', stalkDark: '#5F9442', leaf: '#7DBA5A', leafDark: '#4F8C3E',
  };
  const PALETTES = {
    normal: Object.assign({}, BASE),
    qinling: Object.assign({}, BASE, {
      fur: '#F7EFE6', furLight: '#FFFBF5', furDark: '#DCCBB9', belly: '#FFF8EF',
      black: '#76533F', blackLight: '#9B7660', blackDark: '#4D3326', patch: '#5E4032', earIn: '#8F6B56',
      iris: '#6A4A35', eyeRing: '#8A6A57', muzzle: '#F3E6DA', nose: '#3C2A22', noseLight: '#8E7364',
      line: '#6A5444', lineDark: '#3A271E', pad: '#A88C80', padLight: '#D4B9AC',
    }),
    winter: Object.assign({}, BASE, { scarfA: 1 }),
    party: Object.assign({}, BASE, { hatA: 1 }),
    teacher: Object.assign({}, BASE, { glassesA: 1, bowA: 1, bow: '#6C4BD1', bowLight: '#A88BFF', bowDark: '#46309A' }),
  };
  const MORPH_INFO = {
    normal: { name: 'Giant panda', note: 'The classic look: white fur with black ears, eye patches, arms and legs.' },
    qinling: { name: 'Qinling panda', note: 'A rare panda from the Qinling Mountains, with brown and light-brown fur.' },
    winter: { name: 'Winter panda', note: 'Thick fur keeps pandas warm in the snow. The scarf is just for fun!' },
    party: { name: 'Party panda', note: 'Ready to celebrate the end of the lesson.' },
    teacher: { name: 'Teacher panda', note: 'Round glasses and a bow tie: ready to explain the grammar.' },
  };
  const COLOR_KEYS = Object.keys(BASE).filter(k => typeof BASE[k] === 'string');
  const ALPHA_KEYS = Object.keys(BASE).filter(k => typeof BASE[k] === 'number');

  /* ───────────────────────────── geometry (viewBox 0 0 500 640) ───────────────────────────── */
  const PIVOT = {
    root: [250, 556], upper: [250, 548], head: [250, 340], tail: [384, 528], roll: [250, 380],
    armL: [146, 344], armR: [354, 344], earL: [158, 150], earR: [342, 150],
    eyeL: [199, 232], eyeR: [301, 232], nose: [250, 270], cheekL: [160, 306], cheekR: [340, 306],
  };
  const EXPORT_VIEWBOX = '-40 -50 580 700'; // padded so ears, raised arms and particles are never cropped
  const HEAD = 'M250 90C358 90 414 158 414 236C414 314 344 364 250 364C156 364 86 314 86 236C86 158 142 90 250 90Z';
  const BODY = 'M250 292C356 292 414 372 418 446C422 516 354 552 250 552C146 552 78 516 82 446C86 372 144 292 250 292Z';
  const ARM = 'M136 316C106 326 90 366 90 410C90 448 106 474 134 476C162 478 180 456 180 424C180 384 174 352 168 334C162 318 150 310 136 316Z';
  const LEG = 'M100 486C80 512 90 552 130 564C170 576 222 562 234 532C244 504 222 476 188 468C154 460 116 466 100 486Z';
  const PATCH = 'M210 184C238 188 246 224 236 254C226 284 194 298 170 288C146 278 146 246 158 220C168 198 188 180 210 184Z';
  const STALK_REST = -34; // arm angle while holding bamboo (negative = inward)

  /* soft fur strokes on the belly */
  function furStrokes(c) {
    let s = '';
    const rows = [[418, 4], [444, 5], [470, 5], [496, 4]];
    rows.forEach(([y, n]) => {
      const w = 34, x0 = 250 - ((n - 1) * w) / 2;
      for (let i = 0; i < n; i++) s += `M${x0 + i * w - 8} ${y}q8 7 16 0`;
    });
    return `<path d="${s}" fill="none" stroke="${c('furDark')}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`;
  }

  /* ───────────────────────────── perches ───────────────────────────── */
  const tuftG = (x, y, s, c) => `<path d="M${x - 12 * s} ${y}C${x - 10 * s} ${y - 14 * s} ${x - 8 * s} ${y - 20 * s} ${x - 12 * s} ${y - 28 * s}C${x - 4 * s} ${y - 20 * s} ${x - 2 * s} ${y - 12 * s} ${x} ${y - 4 * s}C${x + 1 * s} ${y - 16 * s} ${x + 4 * s} ${y - 24 * s} ${x + 2 * s} ${y - 34 * s}C${x + 10 * s} ${y - 22 * s} ${x + 9 * s} ${y - 12 * s} ${x + 8 * s} ${y - 4 * s}C${x + 11 * s} ${y - 12 * s} ${x + 15 * s} ${y - 16 * s} ${x + 20 * s} ${y - 18 * s}C${x + 16 * s} ${y - 10 * s} ${x + 15 * s} ${y - 5 * s} ${x + 15 * s} ${y}Z" fill="${c('grassDark')}"/>`;
  const shoot = (x, y, h, c) => `<g><path d="M${x - 5} ${y}C${x - 5} ${y - h * 0.6} ${x - 3} ${y - h} ${x} ${y - h - 8}C${x + 3} ${y - h} ${x + 5} ${y - h * 0.6} ${x + 5} ${y}Z" fill="${c('stalk')}" stroke="${c('stalkDark')}" stroke-width="1.8"/><path d="M${x - 5} ${y - h * 0.45}h10" stroke="${c('stalkDark')}" stroke-width="2"/><path d="M${x} ${y - h * 0.7}C${x + 10} ${y - h * 0.9} ${x + 22} ${y - h * 0.9} ${x + 30} ${y - h * 0.8}C${x + 20} ${y - h * 0.66} ${x + 8} ${y - h * 0.64} ${x} ${y - h * 0.7}Z" fill="${c('leaf')}"/></g>`;
  const stone = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-20 4C-22-8-10-16 2-15C14-14 22-6 20 4Z" fill="#B9B3C2" stroke="${c('line')}" stroke-width="2.4"/><path d="M-10-8C-6-11 0-12 4-11" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>`;
  function perchMarkup(mode, c, u) {
    if (mode === 'bare') return '';
    if (mode === 'ground') {
      return `<g data-rig="perch">
      <path d="M-420 640C-400 590-300 560-160 552C-20 544 120 548 250 550C400 552 560 546 720 548C900 550 1080 566 1240 600L1240 700L-420 700Z" fill="${u('grass')}" stroke="${c('line')}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-330 586C-200 562-40 556 120 557M380 558C560 554 760 556 940 566" fill="none" stroke="${c('grassLight')}" stroke-width="4" stroke-linecap="round" opacity=".9"/>
      <path d="M-240 610C-120 596 0 592 120 594M420 600C560 596 700 598 860 606M-60 640C80 630 220 630 330 634" fill="none" stroke="${c('grassDark')}" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>
      ${tuftG(-150, 556, 1.1, c)}${tuftG(-30, 553, 0.9, c)}${tuftG(560, 552, 1.2, c)}${tuftG(700, 552, 0.9, c)}${tuftG(880, 560, 1, c)}
      ${shoot(-90, 556, 46, c)}${shoot(640, 552, 58, c)}${shoot(820, 556, 40, c)}
      ${stone(-220, 572, 1.1, c)}${stone(760, 574, 0.8, c)}
      <ellipse cx="250" cy="560" rx="170" ry="15" fill="#1a1424" opacity=".2"/>
    </g>`;
    }
    return `<ellipse data-rig="shadow" cx="250" cy="562" rx="160" ry="14" fill="#1a1424" opacity=".16"/>`;
  }

  /* ───────────────────────────── SVG builder ───────────────────────────── */
  function build(opts) {
    opts = opts || {};
    const id = opts.id || 'pd';
    const pal = opts.palette ? Object.assign({}, BASE, typeof opts.palette === 'string' ? PALETTES[opts.palette] : opts.palette) : null;
    const c = k => (pal ? pal[k] : `var(--ck-${k})`);
    const a = k => (pal ? pal[k] : `var(--ck-${k})`);
    const u = n => `url(#${id}-${n})`;
    const stop = (o, col, op) => `<stop offset="${o}" style="stop-color:${col};stop-opacity:${op == null ? 1 : op}"/>`;
    const perchMode = ['ground', 'none', 'bare'].includes(opts.perch) ? opts.perch : 'none';
    const L = c('line'), LD = c('lineDark');
    const holding = opts.bamboo || opts.mirror ? 1 : 0;

    const ear = side => `
        <g data-rig="ear${side}" data-part="ear">
          <g transform="${side === 'R' ? 'matrix(-1 0 0 1 500 0)' : ''}">
            <circle cx="126" cy="122" r="52" fill="${u('black')}" stroke="${LD}" stroke-width="4"/>
            <ellipse cx="136" cy="132" rx="26" ry="24" fill="${c('earIn')}" opacity=".85"/>
            <ellipse cx="112" cy="102" rx="14" ry="8" transform="rotate(-35 112 102)" fill="#fff" opacity=".22"/>
          </g>
        </g>`;

    const eye = side => `
        <g data-rig="eye${side}" data-part="eye" transform="translate(${PIVOT['eye' + side][0]} ${PIVOT['eye' + side][1]})">
          <g data-rig="eyeOpen${side}">
            <g clip-path="${u('ringclip')}"><ellipse rx="22" ry="25" fill="${c('eyeRing')}"/></g>
            <ellipse rx="18" ry="21" fill="${u('eye')}"/>
            <path d="M-12 10C-6 17 6 17 12 10" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".22"/>
            <g data-rig="glint${side}">
              <circle cx="-6" cy="-8" r="7.5" fill="#fff"/>
              <circle cx="7" cy="7" r="3.2" fill="#fff" opacity=".9"/>
            </g>
            <g clip-path="${u('ringclip')}"><path data-rig="lid${side}" d="M-34-80H34V-27H-34Z" fill="${c('patch')}"/></g>
          </g>
          <path data-rig="eyeHappy${side}" d="M-15 6Q0-15 15 6" fill="none" stroke="${c('eyeLine')}" stroke-width="6" stroke-linecap="round" opacity="0"/>
          <path data-rig="eyeClosed${side}" d="M-15-2Q0 12 15-2" fill="none" stroke="${c('eyeLine')}" stroke-width="5.5" stroke-linecap="round" opacity="0"/>
        </g>`;

    const cheek = side => `
        <g data-rig="cheek${side}" data-part="cheek" transform="translate(${PIVOT['cheek' + side][0]} ${PIVOT['cheek' + side][1]})" style="opacity:${a('cheekA')}">
          <ellipse rx="24" ry="15" fill="${u('cheek')}"/>
          <ellipse cx="-7" cy="-5" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-20 -7 -5)"/>
        </g>`;

    const arm = side => `
        <g data-rig="arm${side}" data-part="paw">
          <g transform="${side === 'R' ? 'matrix(-1 0 0 1 500 0)' : ''}">
            <path d="${ARM}" fill="${u('black')}" stroke="${LD}" stroke-width="4" stroke-linejoin="round"/>
            <path d="M120 334C108 350 103 372 102 396" fill="none" stroke="${c('blackLight')}" stroke-width="5" stroke-linecap="round" opacity=".55"/>
            <g><path d="M110 464l-3 8M123 469l-1 9M137 469l1 9M151 464l3 8" stroke="${c('furDark')}" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>
          </g>
        </g>`;

    const leg = side => `
        <g transform="${side === 'R' ? 'matrix(-1 0 0 1 500 0)' : ''}">
          <path d="${LEG}" fill="${u('black')}" stroke="${LD}" stroke-width="4" stroke-linejoin="round"/>
          <ellipse cx="156" cy="526" rx="33" ry="26" fill="${u('pad')}"/>
          <g fill="${u('pad')}"><ellipse cx="118" cy="500" rx="10" ry="11"/><ellipse cx="136" cy="486" rx="10" ry="11"/><ellipse cx="158" cy="481" rx="10" ry="11"/><ellipse cx="180" cy="488" rx="10" ry="11"/><ellipse cx="197" cy="502" rx="9" ry="10"/></g>
          <ellipse cx="146" cy="517" rx="10" ry="6" fill="#fff" opacity=".28"/>
        </g>`;

    /* bamboo stalk: drawn in final rest coordinates (arm at STALK_REST), then counter-rotated, so it sits in the paw
       with its cut end at the mouth and its leaves sticking out sideways (never over the eyes) */
    const M = [262, 306], B = [312, 506], P = [298, 448];
    const len = Math.hypot(B[0] - M[0], B[1] - M[1]), d = [(B[0] - M[0]) / len, (B[1] - M[1]) / len], n = [d[1], -d[0]];
    const at = (k, w) => [(M[0] + d[0] * len * k + n[0] * w).toFixed(1), (M[1] + d[1] * len * k + n[1] * w).toFixed(1)].join(' ');
    let rings = '';
    [0.3, 0.62, 0.9].forEach(k => { rings += `<path d="M${at(k, -10)}L${at(k, 10)}" stroke="${c('stalkDark')}" stroke-width="3.4" stroke-linecap="round"/>`; });
    const bambooLeaf = (x, y, rot, l, fill) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${l * 0.13} ${-l * 0.25} ${l * 0.12} ${-l * 0.7} 0 ${-l}C${-l * 0.13} ${-l * 0.7} ${-l * 0.13} ${-l * 0.25} 0 0Z" fill="${fill}" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 -4V${-l * 0.9}" stroke="${c('leafDark')}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></g>`;
    const [lx, ly] = at(0.07, 4).split(' ');
    const [bx, by] = at(0.98, 0).split(' ');

    /* hand mirror (v1.1): same paw position as the bamboo, the glass faces the panda's own face */
    const MC = [404, 318], MR = 50;
    const mirrorProp = `
          <path d="M${P[0] - 4} ${P[1] + 6}L${MC[0] - 26} ${MC[1] + 50}" stroke="${L}" stroke-width="22" stroke-linecap="round"/>
          <path d="M${P[0] - 4} ${P[1] + 6}L${MC[0] - 26} ${MC[1] + 50}" stroke="${c('mirrorFrame')}" stroke-width="14" stroke-linecap="round"/>
          <path d="M${P[0] + 2} ${P[1] - 6}L${MC[0] - 30} ${MC[1] + 42}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
          <circle cx="${MC[0]}" cy="${MC[1]}" r="${MR + 12}" fill="${u('mframe')}" stroke="${L}" stroke-width="4"/>
          <circle cx="${MC[0]}" cy="${MC[1]}" r="${MR}" fill="${u('mglass')}" stroke="${c('mirrorFrameDark')}" stroke-width="3"/>
          <g clip-path="${u('mclip')}">
            <path data-rig="glare" d="M${MC[0] - 70} ${MC[1] + 10}L${MC[0] - 10} ${MC[1] - 60}L${MC[0] + 6} ${MC[1] - 44}L${MC[0] - 54} ${MC[1] + 26}Z M${MC[0] - 40} ${MC[1] + 40}L${MC[0] + 20} ${MC[1] - 30}L${MC[0] + 28} ${MC[1] - 22}L${MC[0] - 32} ${MC[1] + 48}Z" fill="#fff" opacity=".7"/>
          </g>
          <circle cx="${MC[0] - 30}" cy="${MC[1] - 38}" r="5" fill="#fff" opacity=".9"/>
          <path d="M${MC[0]} ${MC[1] - MR - 4}c-6-8-17-5-15 4c2 6 15 13 15 13s13-7 15-13c2-9-9-12-15-4Z" fill="#FF6F96" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
          <ellipse cx="${P[0]}" cy="${P[1]}" rx="27" ry="24" fill="${u('black')}" stroke="${LD}" stroke-width="4"/>
          <path d="M${P[0] - 16} ${P[1] - 12}C${P[0] - 8} ${P[1] - 19} ${P[0] + 6} ${P[1] - 19} ${P[0] + 14} ${P[1] - 13}" fill="none" stroke="${c('blackLight')}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    const prop = opts.mirror ? `
      <g data-rig="prop" style="opacity:${holding}">
        <g transform="rotate(${STALK_REST} ${PIVOT.armR[0]} ${PIVOT.armR[1]})">${mirrorProp}
        </g>
      </g>` : `
      <g data-rig="prop" style="opacity:${holding}">
        <g transform="rotate(${STALK_REST} ${PIVOT.armR[0]} ${PIVOT.armR[1]})">
          ${bambooLeaf(bx, by, 156, 44, c("leafDark"))}
          <path d="M${at(0, -9.5)}L${at(1, -9.5)}L${at(1, 9.5)}L${at(0, 9.5)}Z" fill="${u('stalk')}" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M${at(0.04, -3)}L${at(0.97, -3)}" stroke="${c('stalkLight')}" stroke-width="3" stroke-linecap="round" opacity=".9"/>
          ${rings}
          <ellipse cx="${M[0]}" cy="${M[1]}" rx="9.5" ry="4" transform="rotate(${(Math.atan2(n[1], n[0]) * 180 / Math.PI).toFixed(1)} ${M[0]} ${M[1]})" fill="${c('stalkLight')}" stroke="${L}" stroke-width="2.4"/>
          ${bambooLeaf(lx, ly, 62, 62, c('leaf'))}${bambooLeaf(lx, ly, 100, 70, c('leafDark'))}${bambooLeaf(lx, ly, 134, 50, c('leaf'))}
          <ellipse cx="${P[0]}" cy="${P[1]}" rx="27" ry="24" fill="${u('black')}" stroke="${LD}" stroke-width="4"/>
          <path d="M${P[0] - 16} ${P[1] - 12}C${P[0] - 8} ${P[1] - 19} ${P[0] + 6} ${P[1] - 19} ${P[0] + 14} ${P[1] - 13}" fill="none" stroke="${c('blackLight')}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
        </g>
      </g>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${opts.viewBox || '0 0 500 640'}"${opts.width ? ` width="${opts.width}" height="${Math.round(opts.width * (opts.viewBox ? +opts.viewBox.split(' ')[3] / +opts.viewBox.split(' ')[2] : 1.28))}"` : ''} role="img" aria-label="Chubby cartoon panda"${opts.attrs ? ' ' + opts.attrs : ''}>
  <defs>
    <radialGradient id="${id}-body" cx=".38" cy=".24" r=".9" fx=".34" fy=".18">${stop(0, c('furLight'))}${stop(0.55, c('fur'))}${stop(1, c('furDark'))}</radialGradient>
    <radialGradient id="${id}-head" cx=".38" cy=".3" r=".8">${stop(0, c('furLight'))}${stop(0.6, c('fur'))}${stop(1, c('furDark'))}</radialGradient>
    <radialGradient id="${id}-belly" cx=".5" cy=".42" r=".55">${stop(0, c('belly'), 0.95)}${stop(0.7, c('belly'), 0.5)}${stop(1, c('belly'), 0)}</radialGradient>
    <radialGradient id="${id}-black" cx=".34" cy=".22" r=".95" fx=".3" fy=".18">${stop(0, c('blackLight'))}${stop(0.45, c('black'))}${stop(1, c('blackDark'))}</radialGradient>
    <radialGradient id="${id}-patch" cx=".55" cy=".35" r=".8">${stop(0, c('black'))}${stop(1, c('patch'))}</radialGradient>
    <radialGradient id="${id}-muzzle" cx=".5" cy=".45" r=".55">${stop(0, c('muzzle'))}${stop(0.75, c('muzzle'), 0.6)}${stop(1, c('muzzle'), 0)}</radialGradient>
    <radialGradient id="${id}-cheek" cx=".5" cy=".5" r=".5">${stop(0, c('cheekLight'))}${stop(0.45, c('cheek'))}${stop(0.8, c('cheek'), 0.8)}${stop(1, c('cheek'), 0)}</radialGradient>
    <radialGradient id="${id}-eye" cx=".5" cy=".74" r=".62">${stop(0, c('iris'))}${stop(0.72, c('eye'))}${stop(1, c('eye'))}</radialGradient>
    <radialGradient id="${id}-pad" cx=".4" cy=".3" r=".8">${stop(0, c('padLight'))}${stop(1, c('pad'))}</radialGradient>
    <radialGradient id="${id}-nose" cx=".4" cy=".25" r=".8">${stop(0, c('noseLight'))}${stop(0.5, c('nose'))}${stop(1, c('nose'))}</radialGradient>
    <radialGradient id="${id}-ao" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#1a1424" stop-opacity=".2"/><stop offset="1" stop-color="#1a1424" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-shine" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-scarf" x1="0" y1="0" x2="0" y2="1">${stop(0, c('scarfLight'))}${stop(0.5, c('scarf'))}${stop(1, c('scarfDark'))}</linearGradient>
    <linearGradient id="${id}-hat" x1="0" y1="0" x2="1" y2="1">${stop(0, c('hatLight'))}${stop(1, c('hat'))}</linearGradient>
    <linearGradient id="${id}-stalk" x1="0" y1="0" x2="1" y2="0">${stop(0, c('stalkLight'))}${stop(0.5, c('stalk'))}${stop(1, c('stalkDark'))}</linearGradient>
    <linearGradient id="${id}-grass" x1="0" y1="0" x2="0" y2="1">${stop(0, c('grassLight'))}${stop(0.35, c('grass'))}${stop(1, c('grassDark'))}</linearGradient>
    <pattern id="${id}-knit" width="14" height="12" patternUnits="userSpaceOnUse"><path d="M0 2l7 6 7-6" fill="none" stroke="${c('scarfDark')}" stroke-width="2" opacity=".45"/></pattern>
    <radialGradient id="${id}-mglass" cx=".35" cy=".3" r=".9">${stop(0, '#FFFFFF')}${stop(0.45, c('mirrorGlass'))}${stop(1, c('mirrorGlassDark'))}</radialGradient>
    <linearGradient id="${id}-mframe" x1="0" y1="0" x2="1" y2="1">${stop(0, '#FFE3EC')}${stop(0.5, c('mirrorFrame'))}${stop(1, c('mirrorFrameDark'))}</linearGradient>
    <linearGradient id="${id}-bow" x1="0" y1="0" x2="0" y2="1">${stop(0, c('bowLight'))}${stop(0.5, c('bow'))}${stop(1, c('bowDark'))}</linearGradient>
    <clipPath id="${id}-mclip"><circle cx="404" cy="318" r="50"/></clipPath>
    <clipPath id="${id}-ringclip"><ellipse rx="23" ry="26"/></clipPath>
    <clipPath id="${id}-headclip"><path d="${HEAD}"/></clipPath>
  </defs>

  <g data-rig="root">
   <g data-rig="spin">
    <g data-rig="tail" data-part="tail">
      <path d="M380 506C398 494 424 500 430 520C436 542 418 558 398 556C380 554 368 536 372 520C373 514 376 509 380 506Z" fill="${u('body')}" stroke="${L}" stroke-width="4"/>
      <path d="M392 512C404 508 416 512 420 522" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
    </g>
    ${perchMarkup(perchMode, c, u)}
    <g data-rig="upper">
      <g data-rig="body" data-part="fur">
        <path d="${BODY}" fill="${u('body')}" stroke="${L}" stroke-width="4.5"/>
        <path d="M106 384C132 336 186 310 250 310C314 310 368 336 394 384C360 362 310 352 250 352C190 352 140 362 106 384Z" fill="${u('black')}"/>
        <ellipse cx="250" cy="452" rx="128" ry="88" fill="${u('belly')}"/>
        ${furStrokes(c)}
        <path d="M398 404C414 436 414 476 398 506" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>
        <ellipse cx="250" cy="372" rx="132" ry="34" fill="${u('ao')}"/>
      </g>
      ${arm('L')}${arm('R')}
      <g data-rig="scarf" style="opacity:${a('scarfA')}">
        <path d="M118 346C160 384 340 384 382 346C396 360 398 390 384 406C336 430 164 430 116 406C102 390 104 360 118 346Z" fill="${u('scarf')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M118 346C160 384 340 384 382 346C396 360 398 390 384 406C336 430 164 430 116 406C102 390 104 360 118 346Z" fill="${u('knit')}"/>
        <path d="M300 404C304 432 300 462 290 488L330 498C342 468 344 436 336 402Z" fill="${u('scarf')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M322 404C334 428 344 452 358 470L382 452C366 436 352 418 344 398Z" fill="${u('scarf')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M296 398C306 390 330 390 340 398C344 412 334 424 318 424C302 424 292 412 296 398Z" fill="${u('scarf')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M291 490l-4 13M303 493l-2 14M316 496l0 14M328 498l2 13M362 470l-1 13M372 464l2 12M381 456l5 11" stroke="${c('scarfDark')}" stroke-width="4" stroke-linecap="round"/>
        <path d="M132 368C184 396 316 396 368 368" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
      </g>
      <g data-rig="bow" style="opacity:${a('bowA')}">
        <path d="M250 372L196 346C184 342 176 352 178 372C180 392 188 402 198 398L250 378Z" fill="${u('bow')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M250 372L304 346C316 342 324 352 322 372C320 392 312 402 302 398L250 378Z" fill="${u('bow')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M192 360C200 356 214 358 226 364M308 360C300 356 286 358 274 364" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
        <rect x="234" y="358" width="32" height="30" rx="10" fill="${u('bow')}" stroke="${L}" stroke-width="3.5"/>
        <path d="M242 366h12" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>
      </g>
      <g data-rig="head">
        ${ear('L')}${ear('R')}
        <path d="${HEAD}" fill="${u('head')}" stroke="${L}" stroke-width="4.5"/>
        <g clip-path="${u('headclip')}">
          <g data-rig="face">
            <path d="M120 300C136 330 170 350 206 356M380 300C364 330 330 350 294 356" fill="none" stroke="${c('furDark')}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
            <ellipse cx="250" cy="292" rx="58" ry="42" fill="${u('muzzle')}"/>
            <g data-part="patch">
              <path d="${PATCH}" fill="${u('patch')}"/>
              <path d="${PATCH}" transform="matrix(-1 0 0 1 500 0)" fill="${u('patch')}"/>
            </g>
          </g>
        </g>
        <g data-rig="tuft"><path d="M244 94C240 80 250 70 262 74C254 76 252 84 256 92" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
        <ellipse cx="186" cy="140" rx="44" ry="20" transform="rotate(-28 186 140)" fill="${u('shine')}" opacity=".7"/>
        ${cheek('L')}${cheek('R')}
        ${eye('L')}${eye('R')}
        <g data-rig="glasses" style="opacity:${a('glassesA')}">
          <path d="M120 220C106 214 96 214 88 218M380 220C394 214 404 214 412 218" fill="none" stroke="${c('rim')}" stroke-width="6" stroke-linecap="round"/>
          <circle cx="199" cy="232" r="42" fill="#fff" fill-opacity=".12" stroke="${c('rim')}" stroke-width="7"/>
          <circle cx="301" cy="232" r="42" fill="#fff" fill-opacity=".12" stroke="${c('rim')}" stroke-width="7"/>
          <path d="M235 222C243 214 257 214 265 222" fill="none" stroke="${c('rim')}" stroke-width="7" stroke-linecap="round"/>
          <path d="M172 206C180 198 192 195 202 196M274 206C282 198 294 195 304 196" fill="none" stroke="${c('rimLight')}" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>
        </g>
        <g data-rig="nose" data-part="nose" transform="translate(250 270)">
          <g data-rig="mouthG" data-part="mouth">
            <ellipse data-rig="mouth" cx="0" cy="32" rx="12" ry="0" fill="${c('mouth')}"/>
            <ellipse data-rig="tongue" cx="0" cy="38" rx="7" ry="0" fill="${c('tongue')}"/>
            <path data-rig="smile" d="M-15 22Q-7 31 0 22Q7 31 15 22" fill="none" stroke="${LD}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M0 12V22" stroke="${LD}" stroke-width="3.6" stroke-linecap="round"/>
          </g>
          <path d="M-19-6C-20-16 20-16 19-6C18 4 8 12 0 14C-8 12-18 4-19-6Z" fill="${u('nose')}" stroke="${LD}" stroke-width="2.6" stroke-linejoin="round"/>
          <ellipse cx="-6" cy="-8" rx="6" ry="3.4" fill="#fff" opacity=".6"/>
        </g>
        <g data-rig="hat" style="opacity:${a('hatA')}">
          <g transform="rotate(-10 250 96)">
            <path d="M206 102L250 2L294 102C278 110 222 110 206 102Z" fill="${u('hat')}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
            <path d="M232 44L268 44M222 70L278 70M214 92L286 92" stroke="${c('hatStripe')}" stroke-width="9" stroke-linecap="round" opacity=".9" clip-path="none"/>
            <circle cx="250" cy="2" r="14" fill="${c('hatStripe')}" stroke="${L}" stroke-width="3"/>
            <path d="M238 28L250 6" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>
          </g>
        </g>
      </g>
    </g>
    <g data-rig="legs" data-part="leg">${leg('L')}${leg('R')}</g>
    ${prop}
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
  const sa = (el, k, v) => { if (!el) return; const m = el.__ck || (el.__ck = {}); if (m[k] !== v) { m[k] = v; el.setAttribute(k, v); } };
  const bell = t => Math.sin(clamp(t, 0, 1) * Math.PI);
  const hex2rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const rgb2hex = r => '#' + r.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');

  class Spring {
    constructor(v, k, d) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
  }

  /* ear: 0 = relaxed; negative = perked up/in; positive = droop/flat. earSY squashes the ears flat. */
  const MOODS = {
    calm: { ear: 0, earSY: 1, eye: 'open', lid: 0, mouth: 0, puff: 0, stretch: 0, blush: 0.35, eyeScale: 1, tilt: 0, breath: 0.3 },
    happy: { ear: -6, earSY: 1.04, eye: 'happy', lid: 0, mouth: 0.25, puff: 0.1, stretch: 0.01, blush: 1, eyeScale: 1, tilt: -5, breath: 0.4 },
    alert: { ear: -16, earSY: 1.1, eye: 'open', lid: 0, mouth: 0, puff: -0.12, stretch: 0.04, blush: 0.2, eyeScale: 1.16, tilt: 0, breath: 0.5 },
    curious: { ear: -8, earSY: 1.05, eye: 'open', lid: 0, mouth: 0, puff: 0, stretch: 0.02, blush: 0.35, eyeScale: 1.08, tilt: 12, breath: 0.36 },
    angry: { ear: 26, earSY: 0.8, eye: 'open', lid: 0.85, mouth: 0.35, puff: 0.32, stretch: -0.02, blush: 0, eyeScale: 0.94, tilt: 0, breath: 0.7 },
    sleepy: { ear: 18, earSY: 0.94, eye: 'closed', lid: 0, mouth: 0, puff: 1, stretch: -0.02, blush: 0.5, eyeScale: 1, tilt: 9, breath: 0.2 },
    love: { ear: -4, earSY: 1.02, eye: 'happy', lid: 0, mouth: 0.2, puff: 0.16, stretch: 0.01, blush: 1.35, eyeScale: 1, tilt: -8, breath: 0.42 },
    singing: { ear: -6, earSY: 1.03, eye: 'open', lid: 0, mouth: 0, puff: 0, stretch: 0.02, blush: 0.5, eyeScale: 1.04, tilt: -3, breath: 0.45 },
  };

  const FX = {
    note: '<g><ellipse cx="-4" cy="0" rx="6" ry="4.6" transform="rotate(-22 -4 0)"/><rect x="1" y="-22" width="2.6" height="22" rx="1"/><path d="M3.6-22Q13-18 12-8Q10-14 3.6-15Z"/></g>',
    heart: '<path d="M0 6C-10-1-13-11-6-14C-2-15 0-12 0-10C0-12 2-15 6-14C13-11 10-1 0 6Z"/>',
    sparkle: '<path d="M0-10C1.4-3 3-1.4 10 0C3 1.4 1.4 3 0 10C-1.4 3-3 1.4-10 0C-3-1.4-1.4-3 0-10Z"/>',
    z: '<text x="0" y="0" text-anchor="middle" font-family="ui-rounded, \'Nunito\', system-ui, sans-serif" font-weight="900" font-size="30">z</text>',
    leaf: '<path d="M0-18C5-9 5 8 0 18C-5 8-5-9 0-18Z"/><path d="M0 16V-15" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/>',
    feather: '<path d="M0-18C5-9 5 8 0 18C-5 8-5-9 0-18Z"/><path d="M0 16V-15" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/>',
    puff: '<circle r="6"/>',
  };
  const FX_COLORS = { note: '#3A2C55', heart: '#FF5C86', sparkle: '#FFC93C', z: '#5A4F7C', leaf: '#6FAE52', feather: '#6FAE52', puff: '#FFFFFF' };

  /* ───────────────────────────── shared ticker + pointer ───────────────────────────── */
  const pandas = new Set();
  let last = 0, rafId = 0;
  const pointer = { x: -1, y: -1, t: -1e9 };
  window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); }, { passive: true });
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016));
    last = now;
    pandas.forEach(b => { if (!b.paused && b.isConnected) b._update(dt, now / 1000); });
    rafId = requestAnimationFrame(loop);
  }
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uid = 0;

  /* ───────────────────────────── the custom element ───────────────────────────── */
  class ChubbyPanda extends HTMLElement {
    static get observedAttributes() { return ['morph', 'mood', 'perch', 'paused', 'idle', 'bamboo', 'mirror']; }

    constructor() {
      super();
      this._id = 'pd' + (++uid);
      this.attachShadow({ mode: 'open' });
      this._actions = [];
      this._particles = [];
      this._audio = 0;
      this._time = 0;
      this._highlight = null;
      const S = (v, k, d) => new Spring(v, k, d);
      this._s = {
        turn: S(0, 70, 13), tilt: S(0, 55, 10), lookX: S(0, 260, 28), lookY: S(0, 260, 28),
        ear: S(0, 90, 8), earSY: S(1, 80, 12), lid: S(0, 120, 16), mouth: S(0, 300, 24),
        puff: S(0, 40, 9), stretch: S(0, 90, 10), blush: S(0.35, 40, 10), eyeScale: S(1, 160, 14),
        open: S(1, 90, 16), happy: S(0, 90, 16), closed: S(0, 90, 16), armL: S(0, 120, 12), armR: S(0, 120, 12), prop: S(0, 60, 12),
      };
      this._blinkAt = rnd(1, 3); this._blinkT = -1; this._saccadeAt = 0.5; this._tiltAt = 2; this._nibbleAt = rnd(3, 6);
      this._idleLook = [0, 0]; this._idleTilt = 0; this._breath = 0; this._fxAt = 0; this._lastHeadRot = 0;
      this._rect = null; this._rectAt = 0;
    }

    connectedCallback() {
      if (!this._built) this._render();
      pandas.add(this);
      if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(loop); }
    }
    disconnectedCallback() { pandas.delete(this); }

    attributeChangedCallback(name, oldV, newV) {
      if (!this._built) return;
      if (name === 'morph') this.setMorph(newV || 'normal', oldV ? 900 : 0);
      else if (name === 'mood') this.setMood(newV || 'calm');
      else if (name === 'perch') this._render();
      else if (name === 'bamboo') this._holdRest();
      else if (name === 'mirror') this._render();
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
        .hl{filter:drop-shadow(0 0 7px var(--ck-glow,#FFC93C)) brightness(1.12)}
      </style>${build({ id: this._id, perch: this.getAttribute('perch') || 'none', bamboo: this.hasAttribute('bamboo'), mirror: this.hasAttribute('mirror') })}`;
      const q = n => this.shadowRoot.querySelector(`[data-rig="${n}"]`);
      this._g = {};
      ['root', 'spin', 'tail', 'upper', 'body', 'armL', 'armR', 'head', 'face', 'tuft', 'nose', 'mouthG', 'mouth', 'tongue', 'smile',
        'eyeL', 'eyeR', 'eyeOpenL', 'eyeOpenR', 'eyeHappyL', 'eyeHappyR', 'eyeClosedL', 'eyeClosedR', 'lidL', 'lidR',
        'glintL', 'glintR', 'cheekL', 'cheekR', 'fx', 'legs', 'earL', 'earR', 'prop', 'hat', 'scarf'].forEach(n => { this._g[n] = q(n); });
      this._built = true;
      this.setMorph(this.getAttribute('morph') || 'normal', 0);
      this.setMood(this.getAttribute('mood') || 'calm', true);
      this._holdRest(true);
      if (this._highlight) this.highlight(this._highlight);
      if (!this._pokeWired) { this._pokeWired = true; this.addEventListener('pointerdown', () => this.poke()); }
    }
    _holdRest(instant) {
      const h = this.hasAttribute('bamboo') || this.hasAttribute('mirror');
      this._s.armR.t = h ? STALK_REST : 0; this._s.prop.t = h ? 1 : 0;
      if (instant) { this._s.armR.v = this._s.armR.t; this._s.prop.v = this._s.prop.t; }
    }

    /* ── palettes ── */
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
      s.ear.t = M.ear; s.earSY.t = M.earSY; s.lid.t = M.lid; s.puff.t = M.puff;
      s.stretch.t = M.stretch; s.blush.t = M.blush; s.eyeScale.t = M.eyeScale;
      s.open.t = M.eye === 'open' ? 1 : 0; s.happy.t = M.eye === 'happy' ? 1 : 0; s.closed.t = M.eye === 'closed' ? 1 : 0;
      this._moodMouth = M.mouth; this._moodTilt = M.tilt; this._breathRate = M.breath;
      if (instant) Object.keys(s).forEach(k => { if (k !== 'armR' && k !== 'prop') { s[k].v = s[k].t; s[k].vel = 0; } });
      else if (m === 'alert') s.ear.vel -= 160;
      else if (m === 'angry') s.ear.vel += 120;
      if (this.getAttribute('mood') !== this._mood) this.setAttribute('mood', this._mood);
    }
    _act(dur, fn, name) {
      if (name) this._actions = this._actions.filter(a => a.name !== name);
      this._actions.push({ t0: this._time, dur, fn, name });
      return new Promise(r => setTimeout(r, dur * 1000));
    }
    /* a happy little squeak: mouth pops open, ears perk */
    chirp() {
      this.emit('note', 1);
      this._s.ear.vel -= 120;
      return this._act(0.34, (p, t, ch) => { ch.mouth += bell(p) * 0.9; ch.squash += bell(p) * 0.03; ch.headY -= bell(p) * 6; }, 'chirp');
    }
    bob(sec = 2.4) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), ph = t * Math.PI * 2 * 2.3;
        ch.headY += Math.max(0, Math.sin(ph)) * 13 * env; ch.headRot += Math.sin(ph) * 4 * env;
        ch.squash -= Math.max(0, Math.sin(ph)) * 0.025 * env; ch.ear += Math.sin(ph - 0.8) * 6 * env;
      }, 'bob');
    }
    dance(sec = 3.2) {
      this.emit('note', 2);
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5), ph = t * Math.PI * 2 * 2;
        ch.sway += Math.sin(ph / 2) * 7 * env; ch.headRot += Math.sin(ph / 2 + 0.6) * 7 * env;
        ch.headY += Math.max(0, Math.sin(ph)) * 11 * env; ch.squash -= Math.max(0, Math.sin(ph)) * 0.03 * env;
        ch.ear += Math.sin(ph - 0.9) * 8 * env; ch.armL += (30 + Math.sin(ph) * 40) * Math.max(0, Math.sin(ph / 2)) * env; ch.armR += (30 + Math.sin(ph) * 40) * Math.max(0, -Math.sin(ph / 2)) * env;
        ch.happyMix += env;
        if (Math.random() < 0.02 * env) this.emit('note', 1);
      }, 'dance');
    }
    /* both arms up: "hooray!" */
    heartWings(sec = 1.8) {
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 4)), easeOut(Math.min(1, (1 - p) * 4)));
        ch.armL += 128 * e + Math.sin(t * 9) * 6 * e; ch.armR += 128 * e + Math.sin(t * 9 + 1) * 6 * e; ch.stretch += 0.03 * e; ch.ear -= 8 * e; ch.happyMix += e; ch.prop -= e;
      }, 'arms');
    }
    /* flap = wiggle both arms quickly */
    flap(sec = 1.2) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), f = (Math.sin(t * Math.PI * 2 * 5) * 0.5 + 0.5);
        ch.armL += (30 + f * 70) * env; ch.armR += (30 + f * 70) * env; ch.lift -= f * 6 * env; ch.ear += f * 5 * env; ch.prop -= env;
      }, 'arms');
    }
    hop() {
      return this._act(0.75, (p, t, ch) => {
        if (p < 0.2) ch.squash -= bell(p / 0.2 / 2) * 0.12;
        else if (p < 0.75) { const q = (p - 0.2) / 0.55; ch.lift -= Math.sin(q * Math.PI) * 50; ch.squash += Math.sin(q * Math.PI) * 0.05; ch.armL += Math.sin(q * Math.PI) * 40; ch.armR += Math.sin(q * Math.PI) * 40; ch.ear -= Math.sin(q * Math.PI) * 10; }
        else ch.squash -= bell((p - 0.75) / 0.25) * 0.09;
      }, 'hop');
    }
    shake() {
      this.emit('leaf', 3); this.emit('puff', 4);
      return this._act(1.1, (p, t, ch) => {
        const env = bell(p);
        ch.headRot += Math.sin(t * 40) * 9 * env; ch.sway += Math.sin(t * 36 + 1) * 4 * env; ch.puff += 0.5 * env; ch.ear += Math.sin(t * 40) * 12 * env; ch.closedMix += 0.7 * env;
      }, 'shake');
    }
    /* slow, contented chewing */
    grind(sec = 2.6) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5);
        ch.mouth += (Math.sin(t * 12) * 0.5 + 0.5) * 0.3 * env; ch.mouthX += Math.sin(t * 12) * 1.6 * env; ch.closedMix += 0.85 * env; ch.puff += 0.2 * env;
      }, 'grind');
    }
    hiss() {
      const prev = this.mood; this.setMood('angry');
      return this._act(1.4, (p, t, ch) => { ch.headY += 6 * bell(p); ch.sway += Math.sin(t * 6) * 1.5; ch.mouth += 0.4 * bell(p); }, 'hiss').then(() => this.setMood(prev === 'angry' ? 'calm' : prev));
    }
    wave() {
      return this._act(1.8, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 5)), easeOut(Math.min(1, (1 - p) * 5)));
        ch.armR += (138 + Math.sin(t * 14) * 18) * e; ch.prop -= e; ch.headRot -= 6 * e; ch.happyMix += e * 0.8; ch.ear -= 5 * e;
      }, 'wave');
    }
    /* look into the hand mirror: head turns to it, happy eyes, blush, sparkles pop off the glass */
    admire(sec = 2.4) {
      this.lookAt(0.9, 0.1);
      setTimeout(() => this.lookAt(null), sec * 1000);
      let fx = 0;
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 4)), easeOut(Math.min(1, (1 - p) * 4)));
        ch.headRot += 9 * e; ch.happyMix += 0.9 * e; ch.blush += 0.6 * e; ch.armR -= 10 * e + Math.sin(t * 6) * 3 * e; ch.ear -= 4 * e;
        if (p > 0.25 && fx === 0) { fx = 1; this._emitAt('sparkle', 3, 410, 300); }
      }, 'admire');
    }
    _emitAt(type, n, x, y) {
      const before = this._particles.length;
      this.emit(type, n);
      this._particles.slice(before).forEach(q => { q.x = x + rnd(-40, 40); q.y = y + rnd(-40, 30); q.vx = rnd(-20, 50); });
    }
    /* eat bamboo: the stalk comes up, the mouth chews, bits of leaf fly */
    munch(sec = 2.8) {
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 5)), easeOut(Math.min(1, (1 - p) * 5)));
        const chew = Math.sin(t * 14) * 0.5 + 0.5;
        ch.prop += e; ch.armR += (STALK_REST - this._s.armR.v) * e - Math.sin(t * 7) * 4 * e;
        ch.mouth += chew * 0.45 * e; ch.mouthX += Math.sin(t * 7) * 2 * e; ch.headY += chew * 3 * e; ch.headRot += Math.sin(t * 7) * 2 * e;
        ch.happyMix += 0.85 * e; ch.blush += 0.4 * e;
        if (Math.random() < 0.04 * e) this.emit('leaf', 1);
      }, 'munch');
    }
    /* a playful forward roll */
    roll() {
      this.emit('sparkle', 2);
      return this._act(1.5, (p, t, ch) => {
        const q = clamp((p - 0.12) / 0.76, 0, 1), e = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        ch.spin += e * 360; ch.lift -= Math.sin(q * Math.PI) * 70; ch.squash -= bell(p / 0.12 / 2) * 0.1 * (p < 0.12 ? 1 : 0); ch.closedMix += bell(q);
        ch.armL += 60 * bell(q); ch.armR += 60 * bell(q); ch.prop -= bell(q) * 2;
      }, 'roll');
    }
    poke() {
      const r = Math.random();
      this.chirp();
      if (r < 0.34) { this.emit('heart', 3); this._act(1.2, (p, t, ch) => { ch.happyMix += bell(p); }, 'pokeface'); }
      else if (r < 0.67) { this.emit('sparkle', 3); this.hop(); }
      else if (this.hasAttribute('mirror')) this.admire(2.2);
      else if (this.hasAttribute('bamboo')) this.munch(2);
      else { this.emit('note', 2); this.bob(1.6); }
      this.dispatchEvent(new CustomEvent('mascot-poke', { bubbles: true, composed: true }));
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
        let x = 250, y = 300, vx = rnd(-60, 60), vy = rnd(-120, -70), life = rnd(1.4, 2.2), sc = rnd(0.8, 1.2), vr = rnd(-60, 60);
        if (type === 'z') { x = 350 + rnd(-6, 6); y = 110; vx = rnd(25, 45); vy = rnd(-50, -38); life = 2.6; sc = rnd(0.7, 0.9); vr = rnd(-10, 10); }
        if (type === 'heart' || type === 'sparkle') { x = 250 + rnd(-120, 120); y = 130 + rnd(-40, 40); vy = rnd(-110, -60); }
        if (type === 'note') { x = 250 + rnd(-10, 10); y = 300; vx = rnd(-90, 90); vy = rnd(-130, -90); }
        if (type === 'leaf' || type === 'feather') { x = 250 + rnd(-60, 60); y = 300 + rnd(-30, 30); vx = rnd(-70, 70); vy = rnd(-90, -30); life = 2.4; vr = rnd(-160, 160); }
        if (type === 'puff') { x = 250 + rnd(-150, 150); y = 380 + rnd(-90, 90); vx = rnd(-40, 40); vy = rnd(-40, -10); life = 1.1; sc = rnd(0.6, 1.4); }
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
        if (p.type === 'leaf' || p.type === 'feather') { p.vy += 60 * dt; p.vx = Math.sin(p.ph + k * 8) * 50; }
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
      const ch = { headY: 0, headRot: 0, squash: 0, stretch: 0, armL: 0, armR: 0, mouth: 0, mouthX: 0, ear: 0, sway: 0, lift: 0, puff: 0, closedMix: 0, happyMix: 0, prop: 0, spin: 0, blush: 0 };
      for (let i = this._actions.length - 1; i >= 0; i--) {
        const a = this._actions[i], el = t - a.t0, p = el / a.dur;
        if (p >= 1) { this._actions.splice(i, 1); continue; }
        a.fn(p, el, ch);
      }

      /* holding bamboo: nibble now and then */
      if (this.hasAttribute('bamboo') && amp > 0 && t > this._nibbleAt) { this._nibbleAt = t + rnd(5, 9); if (!this._actions.length) this.munch(rnd(1.8, 2.6)); }
      else if (this.hasAttribute('mirror') && amp > 0 && t > this._nibbleAt) { this._nibbleAt = t + rnd(6, 10); if (!this._actions.length) this.admire(rnd(1.8, 2.4)); }

      /* look target: forced → pointer → idle saccades */
      let lx, ly;
      const tracking = this.hasAttribute('track') && now * 1000 - pointer.t < 4000;
      if (this._forcedLook) { [lx, ly] = this._forcedLook; }
      else if (tracking) {
        if (!this._rect || now - this._rectAt > 0.25) { this._rect = this.getBoundingClientRect(); this._rectAt = now; }
        const r = this._rect, hx = r.left + r.width * 0.5, hy = r.top + r.height * 0.36;
        const sc = Math.max(240, r.width * 1.1);
        lx = clamp((pointer.x - hx) / sc, -1, 1); ly = clamp((pointer.y - hy) / sc, -1, 1);
      } else {
        if (t > this._saccadeAt) {
          this._saccadeAt = t + rnd(1.1, 3.4);
          this._idleLook = Math.random() < 0.3 ? [0, 0] : [rnd(-0.7, 0.7) * amp, rnd(-0.35, 0.3) * amp];
        }
        if (t > this._tiltAt) { this._tiltAt = t + rnd(2.5, 6); this._idleTilt = Math.random() < 0.45 ? rnd(-9, 9) * amp : 0; }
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
      let mouthT = this._moodMouth;
      if (this._mood === 'singing') mouthT = Math.max(this._audio * 1.1, 0.12 + Math.max(0, Math.sin(t * 9)) * 0.25 * (this._audio > 0.02 ? 0 : 1));
      s.mouth.t = clamp(mouthT, 0, 1);

      /* mood particles */
      if (this._mood === 'sleepy' && t > this._fxAt) { this._fxAt = t + 1.5; this.emit('z'); }
      if (this._mood === 'love' && t > this._fxAt) { this._fxAt = t + 0.75; this.emit('heart'); }
      if (this._mood === 'singing' && this._audio > 0.15 && t > this._fxAt) { this._fxAt = t + 0.45; this.emit('note'); }

      /* ear follow-through from head rotation velocity */
      const headRotNow = s.tilt.v + ch.headRot;
      const hv = (headRotNow - this._lastHeadRot) / dt; this._lastHeadRot = headRotNow;
      s.ear.vel += clamp(hv, -400, 400) * 0.35 * dt * 60 * 0.08;

      for (const k in s) s[k].step(dt);

      /* breathing */
      this._breath += dt * Math.PI * 2 * this._breathRate;
      const br = Math.sin(this._breath) * (0.5 + 0.5 * amp);

      const puff = s.puff.v + ch.puff, stretch = s.stretch.v + ch.stretch + ch.squash;
      const sx = 1 + br * 0.011 + puff * 0.05 - stretch * 0.5, sy = 1 + br * 0.015 + puff * 0.03 + stretch;
      const [ux, uy] = PIVOT.upper;

      /* root: hop lift, roll spin, sway */
      sa(g.root, 'transform', `translate(0 ${ch.lift.toFixed(2)})`);
      sa(g.spin, 'transform', ch.spin ? `rotate(${ch.spin.toFixed(2)} ${PIVOT.roll[0]} ${PIVOT.roll[1]})` : 'translate(0 0)');
      sa(g.legs, 'transform', ch.lift < -1 ? `translate(0 ${(-ch.lift * 0.06).toFixed(2)})` : 'translate(0 0)');
      const sway = ch.sway + Math.sin(t * 0.7) * 0.8 * amp;
      sa(g.upper, 'transform', `rotate(${sway.toFixed(2)} ${ux} ${uy}) translate(${ux} ${uy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-ux} ${-uy})`);
      sa(g.tail, 'transform', `rotate(${(Math.sin(t * 1.6) * 3 * amp - sway * 0.6).toFixed(2)} ${PIVOT.tail[0]} ${PIVOT.tail[1]})`);

      /* arms (positive = outward/up) */
      const al = s.armL.v + ch.armL + puff * 4, ar = s.armR.v + ch.armR + puff * 4;
      const armRT = `rotate(${(-ar).toFixed(2)} ${PIVOT.armR[0]} ${PIVOT.armR[1]})`;
      sa(g.armL, 'transform', `rotate(${al.toFixed(2)} ${PIVOT.armL[0]} ${PIVOT.armL[1]})`);
      sa(g.armR, 'transform', armRT);
      /* the bamboo prop follows the right arm (it lives in a group drawn above the head, so we compose upper + arm) */
      const pv = clamp(s.prop.v + ch.prop, 0, 1);
      sa(g.prop, 'style', `opacity:${pv.toFixed(3)}`);
      if (pv > 0.001) sa(g.prop, 'transform', `rotate(${sway.toFixed(2)} ${ux} ${uy}) translate(${ux} ${uy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-ux} ${-uy}) ${armRT}`);

      /* head */
      const turn = s.turn.v, look = [s.lookX.v, s.lookY.v];
      const headY = ch.headY + br * 1.6 + look[1] * 5 + puff * 4;
      const tilt = s.tilt.v + ch.headRot;
      sa(g.head, 'transform', `translate(${(turn * 6).toFixed(2)} ${headY.toFixed(2)}) rotate(${tilt.toFixed(2)} ${PIVOT.head[0]} ${PIVOT.head[1]})`);
      sa(g.face, 'transform', `translate(${(turn * 13).toFixed(2)} ${(look[1] * 5).toFixed(2)})`);
      sa(g.tuft, 'transform', `translate(${(turn * 8).toFixed(2)} 0)`);

      /* ears: rotate around their base; positive droops outward, earSY squashes them flat */
      const earA = s.ear.v + ch.ear, esy = s.earSY.v;
      ['L', 'R'].forEach((side, i) => {
        const [px, py] = PIVOT['ear' + side], sign = i === 0 ? -1 : 1;
        const wob = Math.sin(t * 2.2 + i * 1.7) * 1.5 * amp;
        const rot = sign * (earA + wob) + turn * 5;
        sa(g['ear' + side], 'transform', `translate(${(turn * -4).toFixed(2)} 0) rotate(${rot.toFixed(2)} ${px} ${py}) translate(${px} ${py}) scale(${(2 - esy).toFixed(3)} ${esy.toFixed(3)}) translate(${-px} ${-py})`);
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
        sa(g['eyeClosed' + side], 'opacity', clamp((s.closed.v + ch.closedMix + closedFromBlink) * (1 - clamp(ch.happyMix, 0, 1)), 0, 1).toFixed(3));
        sa(g['glint' + side], 'transform', `translate(${(-look[0] * 1.6).toFixed(2)} ${(-look[1] * 1.2).toFixed(2)})`);
        const lid = s.lid.v;
        sa(g['lid' + side], 'transform', `translate(0 ${(lid * 17).toFixed(2)}) rotate(${(sign * -lid * 17).toFixed(2)})`);
        const [cx, cy] = PIVOT['cheek' + side];
        const bl = s.blush.v + ch.blush;
        const cs = 0.85 + bl * 0.22 + Math.sin(t * 3) * 0.02 * bl;
        sa(g['cheek' + side], 'transform', `translate(${(cx + turn * 16).toFixed(2)} ${(cy + look[1] * 4).toFixed(2)}) scale(${(cs * compress).toFixed(3)} ${cs.toFixed(3)})`);
        sa(g['cheek' + side], 'opacity', clamp(0.45 + bl * 0.5, 0, 1).toFixed(3));
      });

      /* nose + mouth */
      const mo = clamp(s.mouth.v + ch.mouth, 0, 1.2);
      sa(g.nose, 'transform', `translate(${(PIVOT.nose[0] + turn * 25 + look[0] * 2 + ch.mouthX).toFixed(2)} ${(PIVOT.nose[1] + look[1] * 6).toFixed(2)})`);
      sa(g.mouth, 'ry', (mo * 13).toFixed(2));
      sa(g.mouth, 'cy', (28 + mo * 7).toFixed(2));
      sa(g.tongue, 'ry', (mo * 6).toFixed(2));
      sa(g.tongue, 'cy', (30 + mo * 12).toFixed(2));
      sa(g.smile, 'opacity', clamp(1 - mo * 2.2, 0, 1).toFixed(3));

      this._updateParticles(dt);
    }
  }
  /* friendly aliases for the panda's own vocabulary */
  ChubbyPanda.prototype.cheer = ChubbyPanda.prototype.heartWings;
  ChubbyPanda.prototype.chew = ChubbyPanda.prototype.grind;

  customElements.define('chubby-panda', ChubbyPanda);
  root.PandaArt = { build, PALETTES, MORPH_INFO, MOODS, PIVOT, EXPORT_VIEWBOX };
})(typeof window !== 'undefined' ? window : globalThis);

