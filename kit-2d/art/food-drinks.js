/* ==========================================================================
   kit-2d · art/food-drinks.js
   Cute 2D food & drink illustrations (SVG), kawaii faces, animatable parts.
   No dependencies for drawing. Idle animations need GSAP (+ DrawSVGPlugin).

   Art2D.defs()              -> <defs> string (gradients). Call Art2D.installDefs() once per page.
   Art2D.item(name, opts)    -> <g> string, local box 0 0 200 220 (use inside any <svg>)
   Art2D.svg(name, opts)     -> standalone <svg viewBox="0 0 200 220"> string (for HTML)
   Art2D.idle(el, name)      -> GSAP timeline: bob, blink, steam, bubbles, flame ...
   Art2D.react(el, name)     -> one-shot "tap" reaction (squash, fizz, puff ...)
   Art2D.bite(el, n)         -> take bite n (0..2) out of a food (cake, chocolate, cheese, salad)
   Art2D.sip(el, level)      -> set liquid level 0..1 of a drink
   Art2D.names               -> list of item names
   opts: { face:true|false, uid:'custom' }
   ========================================================================== */
(function (root) {
  'use strict';
  let UID = 0;
  const INK = '#2A1E3B';

  const DEFS = `
  <linearGradient id="k2-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".25" stop-color="#E9F7FF" stop-opacity=".55"/><stop offset=".8" stop-color="#DDF1FF" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
  <linearGradient id="k2-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9BE3FF"/><stop offset="1" stop-color="#3FA8F2"/></linearGradient>
  <linearGradient id="k2-oj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC93C"/><stop offset="1" stop-color="#FF7A1A"/></linearGradient>
  <linearGradient id="k2-lemon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF7A8"/><stop offset="1" stop-color="#FFD83A"/></linearGradient>
  <linearGradient id="k2-cola" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A4424"/><stop offset="1" stop-color="#3A160A"/></linearGradient>
  <linearGradient id="k2-tea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D98945"/><stop offset="1" stop-color="#9A4E22"/></linearGradient>
  <linearGradient id="k2-cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFB3C6"/><stop offset=".6" stop-color="#FF8FAE"/><stop offset="1" stop-color="#F06D93"/></linearGradient>
  <linearGradient id="k2-choc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E5634"/><stop offset="1" stop-color="#55291A"/></linearGradient>
  <linearGradient id="k2-wrap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF5A6E"/><stop offset=".55" stop-color="#E8364F"/><stop offset="1" stop-color="#C9223D"/></linearGradient>
  <linearGradient id="k2-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".5" stop-color="#F2C94C"/><stop offset="1" stop-color="#FFE58A"/></linearGradient>
  <linearGradient id="k2-sponge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE7B8"/><stop offset=".7" stop-color="#FFD58C"/><stop offset="1" stop-color="#F2BB6A"/></linearGradient>
  <linearGradient id="k2-icing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC2DA"/><stop offset="1" stop-color="#FF8DB8"/></linearGradient>
  <linearGradient id="k2-bowl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8FE6D2"/><stop offset=".65" stop-color="#4CC9AC"/><stop offset="1" stop-color="#2FAE91"/></linearGradient>
  <linearGradient id="k2-cheese" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE680"/><stop offset="1" stop-color="#FFC21F"/></linearGradient>
  <linearGradient id="k2-cheese-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4B8"/><stop offset="1" stop-color="#FFE06A"/></linearGradient>
  <linearGradient id="k2-yog" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F4EEFF"/><stop offset="1" stop-color="#E2D6FF"/></linearGradient>
  <linearGradient id="k2-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9E4F2"/></linearGradient>
  <radialGradient id="k2-flame" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#FFF8C4"/><stop offset=".45" stop-color="#FFC93C"/><stop offset="1" stop-color="#FF6B2C"/></radialGradient>
  <radialGradient id="k2-tomato" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#FF8A7A"/><stop offset="1" stop-color="#E8303F"/></radialGradient>
  <radialGradient id="k2-orange" cx=".4" cy=".4" r=".65"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#FF9A1F"/></radialGradient>
  <radialGradient id="k2-berry" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#FF7A8C"/><stop offset="1" stop-color="#D81E45"/></radialGradient>`;

  /* ---------- helpers ---------- */
  const face = (cx, cy, s = 1, o = {}) => {
    const ex = 15 * s, ey = 0, r = 5.4 * s, ry = 6.6 * s;
    const mouth = o.mouth || 'smile';
    const m = {
      smile: `<path class="k-mouth" d="M${cx - 6 * s} ${cy + 9 * s} Q${cx} ${cy + 16 * s} ${cx + 6 * s} ${cy + 9 * s}" fill="none" stroke="${INK}" stroke-width="${2.6 * s}" stroke-linecap="round"/>`,
      open: `<path class="k-mouth" d="M${cx - 6.5 * s} ${cy + 8 * s} Q${cx} ${cy + 20 * s} ${cx + 6.5 * s} ${cy + 8 * s} Z" fill="#7A1F35" stroke="${INK}" stroke-width="${2.2 * s}" stroke-linejoin="round"/><path d="M${cx - 3.2 * s} ${cy + 13.6 * s} Q${cx} ${cy + 11 * s} ${cx + 3.2 * s} ${cy + 13.6 * s} Q${cx} ${cy + 16.5 * s} ${cx - 3.2 * s} ${cy + 13.6 * s}Z" fill="#FF7A93"/>`,
      cat: `<path class="k-mouth" d="M${cx - 8 * s} ${cy + 9 * s} Q${cx - 4 * s} ${cy + 14 * s} ${cx} ${cy + 9 * s} Q${cx + 4 * s} ${cy + 14 * s} ${cx + 8 * s} ${cy + 9 * s}" fill="none" stroke="${INK}" stroke-width="${2.6 * s}" stroke-linecap="round" stroke-linejoin="round"/>`,
    }[mouth];
    return `<g class="k-face">
      <ellipse cx="${cx - ex - 6 * s}" cy="${cy + 7 * s}" rx="${7 * s}" ry="${4.2 * s}" fill="#FF6F91" opacity=".45"/>
      <ellipse cx="${cx + ex + 6 * s}" cy="${cy + 7 * s}" rx="${7 * s}" ry="${4.2 * s}" fill="#FF6F91" opacity=".45"/>
      <g class="k-eye"><ellipse cx="${cx - ex}" cy="${cy + ey}" rx="${r}" ry="${ry}" fill="${INK}"/><circle cx="${cx - ex + 1.8 * s}" cy="${cy - 2.4 * s}" r="${2 * s}" fill="#fff"/><circle cx="${cx - ex - 1.8 * s}" cy="${cy + 2.6 * s}" r="${0.9 * s}" fill="#fff"/></g>
      <g class="k-eye"><ellipse cx="${cx + ex}" cy="${cy + ey}" rx="${r}" ry="${ry}" fill="${INK}"/><circle cx="${cx + ex + 1.8 * s}" cy="${cy - 2.4 * s}" r="${2 * s}" fill="#fff"/><circle cx="${cx + ex - 1.8 * s}" cy="${cy + 2.6 * s}" r="${0.9 * s}" fill="#fff"/></g>
      ${m}</g>`;
  };
  const shadow = (cx = 100, cy = 206, rx = 70) => `<ellipse class="k-shadow" cx="${cx}" cy="${cy}" rx="${rx}" ry="9" fill="${INK}" opacity=".13"/>`;
  // wide wave strip, period 50, to translate horizontally for a living liquid surface
  const wave = (y, amp = 5, fill) => {
    let d = `M-150 ${y} `;
    for (let i = 0; i < 10; i++) d += `q12.5 ${-amp} 25 0 t25 0 `;
    d += `V260 H-150 Z`;
    return `<path class="k-wave" d="${d}" fill="${fill}"/>`;
  };
  const bubbles = (pts, fill = '#fff', op = .7) => pts.map(([x, y, r]) => `<circle class="k-bubble" cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${op}"/>`).join('');
  const ice = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * .22}" fill="#fff" opacity=".55" stroke="#fff" stroke-width="2"/><path d="M${-s / 2 + 5} ${-s / 2 + 9} q4 -4 9 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
  const straw = (x1, y1, x2, y2, c1 = '#FF5A7A', c2 = '#fff', w = 11) => {
    const id = 'k2s' + (++UID);
    return `<g class="k-straw"><defs><pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI + 45})"><rect width="18" height="18" fill="${c2}"/><rect width="9" height="18" fill="${c1}"/></pattern></defs>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round"/></g>`;
  };
  // tumbler glass: liquid clipped inside; level group translates to "sip"
  const TUMBLER = 'M44 46 L156 46 L146 186 Q145 198 132 198 L68 198 Q55 198 54 186 Z';
  const glassDrink = (u, o) => {
    const { fill, top = 84, extras = '', back = '', front = '', amp = 4, surface, fc = '' } = o;
    return `${shadow(100, 206, 62)}
      ${back}
      <clipPath id="${u}c"><path d="${TUMBLER}"/></clipPath>
      <path d="${TUMBLER}" fill="url(#k2-glass)"/>
      <g clip-path="url(#${u}c)"><g class="k-level" data-top="${top}">
        <g class="k-wavewrap">${wave(top, amp, surface || fill)}</g>
        <rect x="30" y="${top + 6}" width="140" height="140" fill="${fill}"/>
        ${extras}
      </g></g>
      <path d="${TUMBLER}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M58 62 L66 176" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      <path d="M140 62 L138 80" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="100" cy="46" rx="56" ry="5" fill="#fff" opacity=".5"/>
      ${fc}${front}`;
  };

  /* ---------- items ---------- */
  const ITEMS = {
    water(u, f) {
      return glassDrink(u, {
        fill: 'url(#k2-water)', surface: '#B9ECFF', top: 80,
        extras: bubbles([[78, 150, 4], [118, 170, 3], [96, 125, 3.5], [128, 140, 2.5], [84, 182, 3]]) + '', fc: f ? face(100, 134, 1.25) : '',
        front: `<path class="k-sparkle" d="M166 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
      });
    },
    'orange-juice'(u, f) {
      return glassDrink(u, {
        fill: 'url(#k2-oj)', surface: '#FFD66B', top: 82,
        back: straw(112, 150, 150, 2, '#FF5A7A'),
        extras: bubbles([[76, 160, 3], [124, 176, 3.5], [100, 120, 2.5], [132, 130, 2]], '#FFF3C4', .8) + '', fc: f ? face(100, 136, 1.25) : '',
        front: `<g class="k-slice" transform="translate(150 50)">
          <circle r="30" fill="#FF9A1F" stroke="${INK}" stroke-width="5"/><circle r="23" fill="url(#k2-orange)"/>
          ${[0, 60, 120, 180, 240, 300].map(a => `<path d="M0 0 L${Math.cos((a - 22) * Math.PI / 180) * 20} ${Math.sin((a - 22) * Math.PI / 180) * 20} A20 20 0 0 1 ${Math.cos((a + 22) * Math.PI / 180) * 20} ${Math.sin((a + 22) * Math.PI / 180) * 20}Z" fill="#FFD27A" opacity=".75"/>`).join('')}
          <circle r="4" fill="#FFF3D6"/><rect x="-34" y="-3" width="20" height="6" fill="#fff" opacity="0"/></g>`
      });
    },
    lemonade(u, f) {
      const JAR = 'M52 34 Q52 26 60 26 L140 26 Q148 26 148 34 L148 186 Q148 200 134 200 L66 200 Q52 200 52 186 Z';
      return `${shadow(100, 207, 60)}
        ${straw(118, 120, 140, -6, '#3BA9FF')}
        <clipPath id="${u}c"><path d="${JAR}"/></clipPath>
        <path d="${JAR}" fill="url(#k2-glass)"/>
        <g clip-path="url(#${u}c)"><g class="k-level" data-top="62">
          <g class="k-wavewrap">${wave(62, 4, '#FFF8C8')}</g>
          <rect x="30" y="68" width="140" height="150" fill="url(#k2-lemon)"/>
          ${ice(80, 82, 26, -12)}${ice(118, 90, 24, 14)}
          ${bubbles([[72, 170, 3.5], [126, 182, 3], [96, 150, 2.5], [134, 140, 2.5], [64, 128, 2]], '#fff', .85)}
        </g></g>
        <path d="${JAR}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M52 44 H148" stroke="${INK}" stroke-width="4" opacity=".25"/>
        <path d="M64 50 L64 180" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
        ${f ? face(100, 140, 1.25) : ''}
        <g class="k-slice" transform="translate(56 34) rotate(-18)">
          <path d="M-30 0 A30 30 0 0 1 30 0 Z" fill="#FFE14D" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M-22 -1 A22 22 0 0 1 22 -1 Z" fill="#FFF7B0"/>
          ${[-60, -20, 20, 60].map(a => `<line x1="0" y1="-2" x2="${Math.sin(a * Math.PI / 180) * 20}" y2="${-Math.cos(a * Math.PI / 180) * 20}" stroke="#FFE14D" stroke-width="3"/>`).join('')}</g>
        <g class="k-leaf" transform="translate(150 30) rotate(30)"><path d="M0 0 Q14 -16 30 -4 Q14 10 0 0Z" fill="#4CC96B" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M3 -1 Q15 -4 26 -4" stroke="#2E9E4C" stroke-width="2" fill="none"/></g>`;
    },
    cola(u, f) {
      return glassDrink(u, {
        fill: 'url(#k2-cola)', surface: '#F3D7B6', top: 78, amp: 3,
        back: straw(110, 150, 136, -2, '#FF4D5E'),
        extras: `<path d="M30 84 q8 -10 16 0 q8 -12 16 0 q8 -10 16 0 q8 -12 16 0 q8 -10 16 0 q8 -12 16 0 q8 -10 16 0 q8 -10 16 0 V92 H30Z" fill="#F7E3C8"/>
          ${ice(78, 104, 26, -14)}${ice(120, 110, 24, 18)}
          ${bubbles([[70, 170, 3], [126, 180, 3.5], [96, 150, 2.5], [136, 146, 2], [82, 136, 2.5], [110, 188, 2]], '#E8B48A', .9)}
`, fc: f ? face(100, 148, 1.25) : '',
        front: `<g class="k-fizz">${bubbles([[84, 30, 3], [104, 20, 2.5], [122, 32, 2], [94, 8, 2], [116, 4, 1.8]], '#E8B48A', 1)}</g>`
      });
    },
    tea(u, f) {
      const CUP = 'M38 96 L162 96 Q162 150 132 172 Q120 180 100 180 Q80 180 68 172 Q38 150 38 96 Z';
      return `${shadow(100, 204, 78)}
        <g class="k-steam" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".95">
          <path d="M78 78 q-12 -14 0 -28 q12 -14 0 -28" /><path d="M100 72 q-12 -14 0 -28 q12 -14 0 -30" /><path d="M122 78 q-12 -14 0 -28 q12 -14 0 -28" /></g>
        <g class="k-steam2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".18">
          <path d="M78 78 q-12 -14 0 -28 q12 -14 0 -28" /><path d="M100 72 q-12 -14 0 -28 q12 -14 0 -30" /><path d="M122 78 q-12 -14 0 -28 q12 -14 0 -28" /></g>
        <ellipse cx="100" cy="190" rx="84" ry="15" fill="#fff" stroke="${INK}" stroke-width="5"/>
        <ellipse cx="100" cy="186" rx="46" ry="7" fill="#F1E8FB"/>
        <path d="M158 112 q34 -6 32 22 q-2 26 -40 26" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
        <path d="M158 112 q34 -6 32 22 q-2 26 -40 26" fill="none" stroke="#FF8FAE" stroke-width="8" stroke-linecap="round"/>
        <path d="${CUP}" fill="url(#k2-cup)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        ${[[60, 150], [138, 148], [148, 118], [52, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" opacity=".75"/>`).join('')}
        <ellipse cx="100" cy="96" rx="62" ry="11" fill="url(#k2-tea)" stroke="${INK}" stroke-width="5"/>
        <ellipse cx="86" cy="94" rx="20" ry="3" fill="#fff" opacity=".35"/>
        <path d="M134 94 Q150 110 146 134" stroke="${INK}" stroke-width="2.5" fill="none"/>
        <g class="k-tag" transform="translate(146 134)"><rect x="-11" y="0" width="22" height="24" rx="4" fill="#FFE07A" stroke="${INK}" stroke-width="3.5"/><path d="M-4 9 q4 -6 8 0 q-4 7 -8 0" fill="#4CC96B"/></g>
        <path d="M54 110 Q56 140 74 160" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/>
        ${f ? face(100, 128, 1.25) : ''}`;
    },
    chocolate(u, f) {
      const sq = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = 52 + c * 33, y = 28 + r * 30;
        sq.push(`<g class="k-sq"><rect x="${x}" y="${y}" width="29" height="26" rx="5" fill="url(#k2-choc)"/><path d="M${x + 4} ${y + 21} V${y + 5} Q${x + 4} ${y + 3} ${x + 7} ${y + 3} H${x + 25}" stroke="#B57A52" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`);
      }
      return `${shadow(100, 208, 62)}
        <mask id="${u}m"><rect x="-20" y="-20" width="260" height="260" fill="#fff"/>
          <circle class="k-bite" cx="148" cy="30" r="0" fill="#000"/><circle class="k-bite" cx="124" cy="20" r="0" fill="#000"/><circle class="k-bite" cx="70" cy="22" r="0" fill="#000"/></mask>
        <g mask="url(#${u}m)">
          <rect x="46" y="22" width="108" height="176" rx="12" fill="#4A2616" stroke="${INK}" stroke-width="5"/>
          ${sq.join('')}
          <path d="M44 100 L156 100 L156 186 Q156 200 142 200 L58 200 Q44 200 44 186 Z" fill="url(#k2-wrap)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M44 100 L56 92 L68 102 L80 92 L92 102 L104 92 L116 102 L128 92 L140 102 L156 92 L156 106 L44 106Z" fill="url(#k2-foil)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          <rect x="44" y="176" width="112" height="10" fill="#fff" opacity=".25"/>
          <path d="M56 116 V180" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>
          ${f ? face(100, 138, 1.25) : ''}
          <g class="k-shine"><rect x="20" y="-40" width="18" height="300" fill="#fff" opacity=".28" transform="rotate(24 100 110)"/></g>
        </g>`;
    },
    cake(u, f) {
      return `${shadow(100, 208, 86)}
        <ellipse cx="100" cy="194" rx="88" ry="14" fill="url(#k2-plate)" stroke="${INK}" stroke-width="5"/>
        <mask id="${u}m"><rect x="-20" y="-20" width="260" height="260" fill="#fff"/>
          <circle class="k-bite" cx="160" cy="120" r="0" fill="#000"/><circle class="k-bite" cx="150" cy="160" r="0" fill="#000"/><circle class="k-bite" cx="40" cy="128" r="0" fill="#000"/></mask>
        <g mask="url(#${u}m)">
          <g class="k-candle">
            <rect x="93" y="44" width="14" height="48" rx="4" fill="#fff" stroke="${INK}" stroke-width="4"/>
            <path d="M93 56 l14 -6 M93 70 l14 -6 M93 84 l14 -6" stroke="#3BA9FF" stroke-width="5"/>
            <path d="M100 44 v-8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
            <g class="k-flame"><path d="M100 4 Q114 22 108 32 Q104 40 100 40 Q96 40 92 32 Q86 22 100 4Z" fill="url(#k2-flame)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="100" cy="30" rx="3.5" ry="5" fill="#fff" opacity=".9"/></g>
          </g>
          <path d="M36 104 L36 172 Q36 188 100 188 Q164 188 164 172 L164 104 Z" fill="url(#k2-sponge)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M37 140 Q100 156 163 140 L163 152 Q100 168 37 152Z" fill="#fff" opacity=".95"/>
          <path d="M37 146 Q100 162 163 146" stroke="#FF6F91" stroke-width="5" fill="none" opacity=".75"/>
          <path d="M34 104 Q34 86 100 86 Q166 86 166 104 L166 112 Q158 132 150 112 Q140 128 130 114 Q118 134 106 116 Q94 130 84 116 Q72 134 62 114 Q52 126 44 114 Q36 126 34 110Z" fill="url(#k2-icing)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <ellipse cx="82" cy="96" rx="22" ry="4" fill="#fff" opacity=".55"/>
          ${[[56, 98, '#FFE14D'], [70, 92, '#3BA9FF'], [130, 96, '#4CC96B'], [146, 100, '#FFE14D'], [118, 90, '#B05CFF']].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="9" height="3.6" rx="1.8" fill="${c}" transform="rotate(${i * 37 - 50} ${x} ${y})"/>`).join('')}
          <g transform="translate(134 80)"><path d="M0 -14 Q14 -14 13 2 Q10 16 0 18 Q-10 16 -13 2 Q-14 -14 0 -14Z" fill="url(#k2-berry)" stroke="${INK}" stroke-width="3.5"/><path d="M-8 -14 L-2 -10 0 -18 2 -10 8 -14 4 -8 -4 -8Z" fill="#4CC96B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>${[[-5, -2], [4, -3], [0, 6], [-6, 8], [6, 8]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="1.8" fill="#FFE8A0"/>`).join('')}</g>
          <path d="M48 122 V170" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>
          ${f ? face(100, 166, 1.15, { mouth: 'cat' }) : ''}
        </g>`;
    },
    salad(u, f) {
      const leaf = (x, y, r, rot, c1, c2) => `<g class="k-leafy" transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 ${-r} Q${r * .6} ${-r * 1.1} ${r * .8} ${-r * .3} Q${r * 1.2} ${r * .2} ${r * .6} ${r * .6} Q${r * .1} ${r} ${-r * .5} ${r * .7} Q${-r * 1.15} ${r * .2} ${-r * .8} ${-r * .4} Q${-r * .6} ${-r * 1.1} 0 ${-r}Z" fill="${c1}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${-r * .5} ${r * .4} Q0 0 ${r * .3} ${-r * .6}" stroke="${c2}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
      const tom = (x, y) => `<g class="k-tom" transform="translate(${x} ${y})"><circle r="17" fill="url(#k2-tomato)" stroke="${INK}" stroke-width="4"/><circle r="10" fill="#FF9A8A" opacity=".8"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${Math.cos(a * Math.PI / 180) * 6}" cy="${Math.sin(a * Math.PI / 180) * 6}" rx="2" ry="3" fill="#FFF0C0" transform="rotate(${a} ${Math.cos(a * Math.PI / 180) * 6} ${Math.sin(a * Math.PI / 180) * 6})"/>`).join('')}</g>`;
      const cuc = (x, y) => `<g class="k-cuc" transform="translate(${x} ${y})"><ellipse rx="15" ry="13" fill="#3FAE5A" stroke="${INK}" stroke-width="4"/><ellipse rx="10" ry="8.5" fill="#D8F5B8"/>${[0, 120, 240].map(a => `<circle cx="${Math.cos(a * Math.PI / 180) * 4}" cy="${Math.sin(a * Math.PI / 180) * 4}" r="1.6" fill="#9FD27A"/>`).join('')}</g>`;
      return `${shadow(100, 206, 78)}
        <mask id="${u}m"><rect x="-20" y="-20" width="260" height="260" fill="#fff"/>
          <circle class="k-bite" cx="70" cy="70" r="0" fill="#000"/><circle class="k-bite" cx="130" cy="64" r="0" fill="#000"/><circle class="k-bite" cx="100" cy="88" r="0" fill="#000"/></mask>
        <g mask="url(#${u}m)">
        ${leaf(58, 92, 30, -30, '#7ED957', '#4CAF50')}${leaf(142, 90, 30, 30, '#7ED957', '#4CAF50')}${leaf(100, 74, 34, 4, '#A6E86B', '#5DBB3F')}
        ${leaf(78, 64, 24, -50, '#5CC46A', '#2E9E4C')}${leaf(124, 62, 24, 46, '#5CC46A', '#2E9E4C')}
        <g class="k-carrot" transform="translate(150 64) rotate(30)"><rect x="-5" y="-22" width="10" height="38" rx="5" fill="#FF8A2C" stroke="${INK}" stroke-width="3.5"/></g>
        ${tom(66, 76)}${tom(132, 82)}${cuc(100, 92)}${cuc(48, 104)}${cuc(152, 106)}
        </g>
        <path d="M24 108 Q24 194 100 196 Q176 194 176 108 Z" fill="url(#k2-bowl)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M20 108 Q100 120 180 108" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M24 108 Q100 118 176 108" stroke="#BFF5E8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>
        <path d="M40 126 Q46 160 72 178" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".55"/>
        ${[[60, 176], [140, 172], [158, 140], [100, 184]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" opacity=".55"/>`).join('')}
        ${f ? face(100, 146, 1.25) : ''}`;
    },
    cheese(u, f) {
      return `${shadow(100, 204, 80)}
        <mask id="${u}m"><rect x="-20" y="-20" width="260" height="260" fill="#fff"/>
          <circle class="k-bite" cx="182" cy="96" r="0" fill="#000"/><circle class="k-bite" cx="170" cy="140" r="0" fill="#000"/><circle class="k-bite" cx="120" cy="40" r="0" fill="#000"/></mask>
        <g mask="url(#${u}m)">
          <path d="M22 118 L120 46 L178 96 Z" fill="url(#k2-cheese-top)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M22 118 L178 96 L178 172 Q178 182 168 183 L32 192 Q22 192 22 182 Z" fill="url(#k2-cheese)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          ${[[104, 80, 9, 5], [140, 84, 6, 3.5], [78, 98, 5, 3]].map(([x, y, rx, ry]) => `<ellipse class="k-hole" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#F2B517"/>`).join('')}
          ${[[46, 140, 10], [158, 124, 8], [150, 166, 6], [40, 172, 5], [128, 178, 4]].map(([x, y, r]) => `<g class="k-hole"><circle cx="${x}" cy="${y}" r="${r}" fill="#E8A50F"/><path d="M${x - r * .6} ${y + r * .3} A${r * .7} ${r * .7} 0 0 0 ${x + r * .6} ${y + r * .3}" stroke="#FFE680" stroke-width="2" fill="none"/></g>`).join('')}
          <path d="M30 128 L172 106" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
          ${f ? face(96, 148, 1.25) : ''}
        </g>`;
    },
    yogurt(u, f) {
      return `${shadow(100, 206, 60)}
        <g class="k-spoon" transform="rotate(22 120 40)"><rect x="114" y="-6" width="12" height="80" rx="6" fill="#D8D2E8" stroke="${INK}" stroke-width="4"/><ellipse cx="120" cy="-10" rx="16" ry="20" fill="#E9E4F2" stroke="${INK}" stroke-width="4"/><ellipse cx="120" cy="-8" rx="10" ry="12" fill="#fff" opacity=".9"/></g>
        <path d="M46 62 L154 62 L140 192 Q139 200 130 200 L70 200 Q61 200 60 192 Z" fill="url(#k2-yog)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <ellipse cx="100" cy="62" rx="58" ry="12" fill="#FFF7FB" stroke="${INK}" stroke-width="5"/>
        <path d="M50 64 Q100 80 150 64 Q140 72 100 74 Q60 72 50 64Z" fill="#FFD6E6"/>
        <path class="k-lid" d="M150 60 Q176 30 196 46 Q186 66 160 70Z" fill="#B05CFF" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M54 110 L146 110 L141 160 L59 160Z" fill="#FF8DB8" opacity=".9"/>
        <g transform="translate(100 120)"><path d="M0 -10 Q10 -10 9 2 Q7 12 0 14 Q-7 12 -9 2 Q-10 -10 0 -10Z" fill="url(#k2-berry)" stroke="${INK}" stroke-width="3"/></g>
        <path d="M64 76 L72 186" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>
        ${f ? face(100, 140, 1.15) : ''}`;
    },
    plate(u, f) {
      return `${shadow(100, 170, 92)}<ellipse cx="100" cy="150" rx="94" ry="30" fill="url(#k2-plate)" stroke="${INK}" stroke-width="5"/><ellipse cx="100" cy="148" rx="58" ry="16" fill="#F1ECF8" stroke="#D8D0E8" stroke-width="3"/><path d="M40 140 Q50 132 66 130" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>
        
        ${f ? face(100, 140, 1, { mouth: 'open' }) : ''}`;
    },
    'empty-glass'(u, f) {
      return glassDrink(u, { fill: 'url(#k2-water)', top: 190, amp: 2, extras: '', fc: f ? face(100, 128, 1.2, { mouth: 'open' }) : '' });
    }
  };

  const NAMES = Object.keys(ITEMS);
  const LABELS = { 'orange-juice': 'orange juice', 'empty-glass': 'glass' };

  function item(name, opts = {}) {
    const u = 'k2u' + (opts.uid || (++UID));
    const f = opts.face !== false;
    return `<g class="k-item k-${name}" data-item="${name}"><g class="k-body">${ITEMS[name](u, f)}</g></g>`;
  }
  function svg(name, opts = {}) {
    const extra = opts.standalone ? `<defs>${DEFS}</defs>` : '';
    return `<svg class="k-svg ${opts.cls || ''}" viewBox="-10 -14 220 236" xmlns="http://www.w3.org/2000/svg" aria-label="${LABELS[name] || name}" role="img">${extra}${item(name, opts)}</svg>`;
  }
  function installDefs(doc = document) {
    if (doc.getElementById('k2-defs')) return;
    const d = doc.createElement('div');
    d.innerHTML = `<svg id="k2-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>${DEFS}</defs></svg>`;
    doc.body.prepend(d.firstChild);
  }

  /* ---------- animation (GSAP) ---------- */
  const R = (a, b) => a + Math.random() * (b - a);
  function blinkLoop(el) {
    const eyes = el.querySelectorAll('.k-eye');
    if (!eyes.length) return null;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: R(1.6, 3.6), delay: R(0, 2) });
    tl.to(eyes, { scaleY: .1, transformOrigin: '50% 50%', duration: .07, ease: 'power2.in' })
      .to(eyes, { scaleY: 1, duration: .12, ease: 'power2.out' });
    return tl;
  }
  function idle(el, name) {
    name = name || el.dataset.item || el.querySelector('[data-item]')?.dataset.item;
    const g = el.matches('.k-item') ? el : el.querySelector('.k-item');
    if (!g || !root.gsap) return null;
    const body = g.querySelector('.k-body');
    const master = gsap.timeline();
    const kill = [];
    const add = t => { if (t) kill.push(t); };
    add(gsap.to(body, { y: -6, rotation: R(-2, 2), transformOrigin: '50% 100%', duration: R(1.3, 1.9), ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    add(blinkLoop(g));
    g.querySelectorAll('.k-wavewrap').forEach(w => add(gsap.fromTo(w, { x: 0 }, { x: -50, duration: 1.6, ease: 'none', repeat: -1 })));
    g.querySelectorAll('.k-bubble').forEach((b, i) => add(gsap.fromTo(b, { y: 0, opacity: 0 }, { y: -R(50, 90), opacity: .9, duration: R(1.6, 2.8), ease: 'sine.in', repeat: -1, delay: i * .35, keyframes: { opacity: [0, .9, .9, 0] } })));
    g.querySelectorAll('.k-steam path').forEach((p, i) => {
      add(gsap.fromTo(p, { drawSVG: '0% 0%', y: 6, opacity: 0 }, { drawSVG: '0% 100%', y: -10, opacity: 1, duration: 1.6, ease: 'sine.inOut', repeat: -1, repeatDelay: .2, delay: i * .45, keyframes: { opacity: [0, 1, 1, 0] } }));
    });
    g.querySelectorAll('.k-steam2').forEach(s => s.style.display = 'none');
    g.querySelectorAll('.k-flame').forEach(fl => add(gsap.to(fl, { keyframes: [{ scaleX: .86, scaleY: 1.12, skewX: 4 }, { scaleX: 1.08, scaleY: .92, skewX: -5 }, { scaleX: .95, scaleY: 1.06, skewX: 2 }], transformOrigin: '50% 95%', duration: .7, ease: 'sine.inOut', repeat: -1, yoyo: true })));
    g.querySelectorAll('.k-shine rect').forEach(s => add(gsap.fromTo(s, { x: -40 }, { x: 200, duration: 1.2, ease: 'power2.inOut', repeat: -1, repeatDelay: 2.4 })));
    g.querySelectorAll('.k-leafy').forEach((l, i) => add(gsap.to(l, { rotation: '+=' + R(5, 9), duration: R(.9, 1.4), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .1 })));
    g.querySelectorAll('.k-slice, .k-leaf, .k-tag').forEach(s => add(gsap.to(s, { rotation: '+=6', duration: 1.3, yoyo: true, repeat: -1, ease: 'sine.inOut' })));
    g.querySelectorAll('.k-fizz circle').forEach((c, i) => add(gsap.fromTo(c, { y: 10, opacity: 0, scale: .4, transformOrigin: '50% 50%' }, { y: -26, scale: 1, duration: R(.9, 1.5), repeat: -1, delay: i * .25, keyframes: { opacity: [0, 1, 0] }, ease: 'sine.out' })));
    g.querySelectorAll('.k-sparkle').forEach(s => add(gsap.to(s, { rotation: 180, scale: .6, transformOrigin: '50% 50%', duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })));
    master.kill = () => kill.forEach(t => t.kill());
    g._idle = master;
    return master;
  }
  function stopIdle(el) {
    const g = el.matches('.k-item') ? el : el.querySelector('.k-item');
    if (g && g._idle) { g._idle.kill(); g._idle = null; }
  }
  function react(el, name) {
    const g = el.matches('.k-item') ? el : el.querySelector('.k-item');
    if (!g) return;
    name = name || g.dataset.item;
    const body = g.querySelector('.k-body');
    const tl = gsap.timeline();
    tl.to(body, { scaleX: 1.18, scaleY: .82, transformOrigin: '50% 100%', duration: .12, ease: 'power2.out' })
      .to(body, { scaleX: .9, scaleY: 1.14, duration: .14, ease: 'power2.out' })
      .to(body, { scaleX: 1, scaleY: 1, duration: .7, ease: 'elastic.out(1.1,.35)' });
    const eyes = g.querySelectorAll('.k-eye');
    tl.to(eyes, { scaleY: .15, transformOrigin: '50% 50%', duration: .08, yoyo: true, repeat: 1 }, 0);
    if (name === 'tea') g.querySelectorAll('.k-steam path').forEach((p, i) => tl.fromTo(p, { drawSVG: '0% 0%', opacity: 1 }, { drawSVG: '0% 100%', y: -24, scale: 1.3, duration: .6, ease: 'power2.out' }, .05 * i));
    if (name === 'cola' || name === 'lemonade') g.querySelectorAll('.k-bubble, .k-fizz circle').forEach((c, i) => tl.fromTo(c, { y: 0, opacity: 1 }, { y: -R(70, 140), x: R(-20, 20), opacity: 0, duration: R(.6, 1.1), ease: 'power2.out' }, .02 * i));
    if (name === 'cake') g.querySelectorAll('.k-flame').forEach(f => tl.fromTo(f, { scale: 1.6 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.3)', transformOrigin: '50% 95%' }, 0));
    return tl;
  }
  function bite(el, n) {
    const g = el.matches('.k-item') ? el : el.querySelector('.k-item');
    const b = g && g.querySelectorAll('.k-bite')[n];
    if (!b) return null;
    return gsap.to(b, { attr: { r: 34 }, duration: .16, ease: 'back.out(3)' });
  }
  function sip(el, level, dur = .8) {
    const g = el.matches('.k-item') ? el : el.querySelector('.k-item');
    const lv = g && g.querySelector('.k-level');
    if (!lv) return null;
    const top = +lv.dataset.top;
    return gsap.to(lv, { y: (1 - level) * (200 - top), duration: dur, ease: 'power1.inOut' });
  }

  root.Art2D = Object.assign(root.Art2D || {}, { defs: () => DEFS, item, svg, installDefs, idle, stopIdle, react, bite, sip, face, names: NAMES, labels: LABELS, INK });
})(typeof window !== 'undefined' ? window : globalThis);
