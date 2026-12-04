/* ==========================================================================
   kit-2d · art/characters.js
   Two rigged, kawaii 2D characters drawn in SVG: "bear" (Bobo) and "bunny" (Benny).
   Local box 0 0 400 600, feet at y≈585, centre x = 200.

   Art2D.character(kind, opts) -> <g> string with rig parts (classes):
     .c-root (bounce/squash)  .c-torso  .c-head  .c-face  .c-ear-l/.c-ear-r
     .c-arm-l/.c-arm-r (shoulder) > .c-fore-l/.c-fore-r (elbow) > .c-slot-l/.c-slot-r (hand)
     .c-leg-l/.c-leg-r  .c-eye-l/.c-eye-r  .c-brow-l/.c-brow-r  .c-mouth  .c-tongue-out
     .c-star-eyes  .c-sweat  .c-drool  .c-rumble  .c-blush
   Joint pivots are stored in data-pivot="x y" (use with GSAP svgOrigin) — see rig2d.js.
   ========================================================================== */
(function (root) {
  'use strict';
  const INK = '#2A1E3B';
  let UID = 0;
  const O = 6; // outline width

  // mouth shapes (relative to mouth centre). All filled paths -> MorphSVG between them.
  const MOUTHS = {
    smile: 'M-17 -3 Q0 13 17 -3 Q0 6 -17 -3Z',
    small: 'M-12 -3 Q0 13 12 -3 Q0 1 -12 -3Z',
    open: 'M-15 -5 Q0 25 15 -5 Q0 -1 -15 -5Z',
    wide: 'M-22 -7 Q0 34 22 -7 Q0 -3 -22 -7Z',
    o: 'M-9 1 Q-9 -10 0 -10 Q9 -10 9 1 Q9 14 0 14 Q-9 14 -9 1Z',
    ee: 'M-18 -2 Q0 12 18 -2 Q0 3 -18 -2Z',
    sad: 'M-14 8 Q0 -5 14 8 Q0 3 -14 8Z',
    flat: 'M-11 1 Q0 3 11 1 Q0 5 -11 1Z',
    chomp: 'M-16 -8 Q0 30 16 -8 Q0 -12 -16 -8Z'
  };
  const mouthPath = (name, cx, cy) => MOUTHS[name].replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (m, x, y) => `${+x + cx} ${+y + cy}`);

  const eye = (cls, x, y, lashes, side) => `
    <g class="${cls}" data-pivot="${x} ${y}">
      <ellipse cx="${x}" cy="${y}" rx="14" ry="18" fill="${INK}"/>
      <circle cx="${x + 5}" cy="${y - 7}" r="5.5" fill="#fff"/>
      <circle cx="${x - 5}" cy="${y + 7}" r="2.6" fill="#fff"/>
      ${lashes ? `<path d="M${x + side * 12} ${y - 12} l${side * 9} -7 M${x + side * 14} ${y - 4} l${side * 11} -2" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` : ''}
    </g>`;
  const star = (x, y, r, fill) => {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); }
    return `<path d="${d}Z" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  };

  // limbs: two-segment arm (stroked capsules), outlined
  const arm = (side, sh, el, ha, fur, sleeve, pad) => {
    const s = side === 'l' ? 'l' : 'r';
    // two layers that the rig rotates together: outlines underneath, fills on top (no seams at the elbow)
    return `<g class="c-arm-${s} c-arm-outline" data-pivot="${sh[0]} ${sh[1]}">
      <path d="M${sh[0]} ${sh[1]} L${el[0]} ${el[1]}" stroke="${INK}" stroke-width="${40 + O * 2}" stroke-linecap="round"/>
      <g class="c-fore-${s}" data-pivot="${el[0]} ${el[1]}"><path d="M${el[0]} ${el[1]} L${ha[0]} ${ha[1]}" stroke="${INK}" stroke-width="${38 + O * 2}" stroke-linecap="round"/></g>
    </g>
    <g class="c-arm-${s}" data-pivot="${sh[0]} ${sh[1]}">
      <path d="M${sh[0]} ${sh[1]} L${el[0]} ${el[1]}" stroke="${fur}" stroke-width="40" stroke-linecap="round"/>
      <g class="c-fore-${s}" data-pivot="${el[0]} ${el[1]}">
        <path d="M${el[0]} ${el[1]} L${ha[0]} ${ha[1]}" stroke="${fur}" stroke-width="38" stroke-linecap="round"/>
        <circle cx="${ha[0]}" cy="${ha[1] + 4}" r="25" fill="${fur}" stroke="${INK}" stroke-width="${O}"/>
        <ellipse cx="${ha[0]}" cy="${ha[1] + 10}" rx="11" ry="8" fill="${pad}"/>
        <g class="c-slot-${s}" data-pivot="${ha[0]} ${ha[1]}" transform="translate(${ha[0]} ${ha[1]})"></g>
      </g>
      <path d="M${sh[0] - 27} ${sh[1] + 4} Q${sh[0]} ${sh[1] - 30} ${sh[0] + 27} ${sh[1] + 4} Q${sh[0] + 20} ${sh[1] + 30} ${sh[0]} ${sh[1] + 30} Q${sh[0] - 20} ${sh[1] + 30} ${sh[0] - 27} ${sh[1] + 4}Z" fill="${sleeve}" stroke="${INK}" stroke-width="${O}" stroke-linejoin="round"/>
    </g>`;
  };
  const leg = (s, x, fur, pad) => `<g class="c-leg-${s}" data-pivot="${x + 23} 490">
      <rect x="${x}" y="470" width="46" height="100" rx="23" fill="${fur}" stroke="${INK}" stroke-width="${O}"/>
      <ellipse cx="${x + 23}" cy="572" rx="33" ry="18" fill="${fur}" stroke="${INK}" stroke-width="${O}"/>
      <ellipse cx="${x + 23}" cy="574" rx="15" ry="8" fill="${pad}"/></g>`;

  const fx = (cx, mouthY, u) => `
    <g class="c-tongue-out" style="opacity:0"><path d="M${cx - 13} ${mouthY + 2} Q${cx - 15} ${mouthY + 34} ${cx} ${mouthY + 36} Q${cx + 15} ${mouthY + 34} ${cx + 13} ${mouthY + 2}Z" fill="#FF7A93" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M${cx} ${mouthY + 8} V${mouthY + 24}" stroke="#E0466A" stroke-width="4" stroke-linecap="round"/></g>
    <g class="c-drool" style="opacity:0"><path d="M${cx + 20} ${mouthY + 2} Q${cx + 28} ${mouthY + 20} ${cx + 24} ${mouthY + 28} Q${cx + 18} ${mouthY + 32} ${cx + 16} ${mouthY + 24} Q${cx + 16} ${mouthY + 14} ${cx + 20} ${mouthY + 2}Z" fill="#9BE3FF" stroke="${INK}" stroke-width="3.5"/></g>
    <g class="c-sweat" style="opacity:0"><path d="M318 140 Q336 168 330 180 Q322 192 310 186 Q300 178 306 164 Q310 154 318 140Z" fill="#9BE3FF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><ellipse cx="314" cy="174" rx="3" ry="5" fill="#fff"/></g>
    <g class="c-star-eyes" style="opacity:0">${star(cx - 48, 214, 26, '#FFC93C')}${star(cx + 48, 214, 26, '#FFC93C')}</g>`;

  function bear(u) {
    const fur = '#C98A55', light = '#F6DCC0', pad = '#FFB3A7', shirt = '#2EC4A0', cx = 200, my = 284;
    return `
    <ellipse class="c-shadow" cx="200" cy="588" rx="118" ry="14" fill="${INK}" opacity=".14"/>
    <g class="c-root" data-pivot="200 590">
      ${leg('l', 146, fur, pad)}${leg('r', 208, fur, pad)}
      <g class="c-torso" data-pivot="200 540">
        <clipPath id="${u}tc"><path d="M116 440 Q110 340 200 332 Q290 340 284 440 Q288 540 200 544 Q112 540 116 440Z"/></clipPath>
        <path d="M116 440 Q110 340 200 332 Q290 340 284 440 Q288 540 200 544 Q112 540 116 440Z" fill="${fur}"/>
        <g clip-path="url(#${u}tc)">
          <ellipse class="c-belly" cx="200" cy="494" rx="62" ry="50" fill="${light}"/>
          <path d="M100 472 Q100 330 200 330 Q300 330 300 472 Q200 494 100 472Z" fill="${shirt}"/>
          <path d="M100 404 Q200 420 300 404 L300 424 Q200 440 100 424Z" fill="#fff" opacity=".9"/>
          <path d="M100 446 Q200 462 300 446 L300 462 Q200 478 100 462Z" fill="#fff" opacity=".9"/>
          <path d="M100 472 Q200 494 300 472" stroke="${INK}" stroke-width="${O}" fill="none"/>
        </g>
        <path d="M116 440 Q110 340 200 332 Q290 340 284 440 Q288 540 200 544 Q112 540 116 440Z" fill="none" stroke="${INK}" stroke-width="${O}"/>
        <path d="M168 336 Q200 362 232 336" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <g class="c-rumble" style="opacity:0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round">
          <path d="M138 486 q-14 8 -4 18"/><path d="M262 486 q14 8 4 18"/><path d="M122 476 q-20 12 -6 28"/><path d="M278 476 q20 12 6 28"/></g>
      </g>
      ${arm('r', [264, 372], [286, 424], [288, 474], fur, shirt, pad)}
      ${arm('l', [136, 372], [114, 424], [112, 474], fur, shirt, pad)}
      <g class="c-head" data-pivot="200 330">
        <g class="c-ear-l" data-pivot="140 150"><circle cx="118" cy="128" r="42" fill="${fur}" stroke="${INK}" stroke-width="${O}"/><circle cx="118" cy="128" r="24" fill="${pad}"/></g>
        <g class="c-ear-r" data-pivot="260 150"><circle cx="282" cy="128" r="42" fill="${fur}" stroke="${INK}" stroke-width="${O}"/><circle cx="282" cy="128" r="24" fill="${pad}"/></g>
        <ellipse cx="200" cy="226" rx="124" ry="110" fill="${fur}" stroke="${INK}" stroke-width="${O}"/>
        <path d="M110 160 Q140 124 190 120" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".22"/>
        <g class="c-face" data-pivot="200 230">
          <ellipse cx="200" cy="272" rx="56" ry="40" fill="${light}"/>
          <ellipse class="c-blush" cx="122" cy="262" rx="21" ry="12" fill="#FF6F91" opacity=".5"/>
          <ellipse class="c-blush" cx="278" cy="262" rx="21" ry="12" fill="#FF6F91" opacity=".5"/>
          <g class="c-eyes">${eye('c-eye-l', 152, 214, false, -1)}${eye('c-eye-r', 248, 214, false, 1)}</g>
          <path class="c-brow-l" data-pivot="152 180" d="M136 182 Q152 172 168 180" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/>
          <path class="c-brow-r" data-pivot="248 180" d="M232 180 Q248 172 264 182" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/>
          <path d="M184 252 Q200 242 216 252 Q214 264 200 268 Q186 264 184 252Z" fill="${INK}"/>
          <ellipse cx="194" cy="251" rx="5" ry="3" fill="#fff" opacity=".8"/>
          <path d="M200 268 V${my - 4}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
          ${fx(cx, my, u)}
          <clipPath id="${u}mc"><path class="c-mouth-clip" d="${mouthPath('smile', cx, my)}"/></clipPath>
          <path class="c-mouth" data-cx="${cx}" data-cy="${my}" d="${mouthPath('smile', cx, my)}" fill="#7A1F35" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <ellipse class="c-tongue" clip-path="url(#${u}mc)" cx="${cx}" cy="${my + 14}" rx="12" ry="8" fill="#FF7A93"/>
        </g>
      </g>
    </g>`;
  }

  function bunny(u) {
    const fur = '#FFF7F1', pad = '#FFB3C6', dress = '#FF7A59', shorts = '#3BA9FF', cx = 200, my = 286;
    return `
    <ellipse class="c-shadow" cx="200" cy="588" rx="112" ry="14" fill="${INK}" opacity=".14"/>
    <g class="c-root" data-pivot="200 590">
      <circle class="c-tail" cx="284" cy="486" r="28" fill="${fur}" stroke="${INK}" stroke-width="${O}"/>
      ${leg('l', 148, fur, pad)}${leg('r', 206, fur, pad)}
      <g class="c-torso" data-pivot="200 540">
        <path d="M128 446 Q200 460 272 446 L286 510 Q238 524 208 508 L200 486 L192 508 Q162 524 114 510Z" fill="${shorts}" stroke="${INK}" stroke-width="${O}" stroke-linejoin="round"/>
        <path d="M150 346 Q200 334 250 346 L274 452 Q200 468 126 452 Z" fill="${dress}" stroke="${INK}" stroke-width="${O}" stroke-linejoin="round"/>
        <path d="M136 400 Q200 412 264 400 M131 426 Q200 440 269 426" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".85"/>
        <path d="M164 450 L172 492 M236 450 L228 492" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".0"/>
        <circle cx="164" cy="470" r="7" fill="#FFC93C" stroke="${INK}" stroke-width="3.5"/><circle cx="236" cy="470" r="7" fill="#FFC93C" stroke="${INK}" stroke-width="3.5"/>
        <path d="M152 458 L164 470 M248 458 L236 470" stroke="${INK}" stroke-width="0"/>
        <g class="c-bowtie" transform="translate(200 352)">
          <path d="M0 0 L-30 -16 Q-36 0 -30 16Z M0 0 L30 -16 Q36 0 30 16Z" fill="#FFC93C" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <circle r="8" fill="#FFC93C" stroke="${INK}" stroke-width="5"/>
          <circle cx="-20" cy="-3" r="3" fill="#fff"/><circle cx="20" cy="5" r="3" fill="#fff"/><circle cx="-18" cy="8" r="2.4" fill="#fff"/></g>
        <g class="c-rumble" style="opacity:0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M118 470 q-14 8 -4 18"/><path d="M282 470 q14 8 4 18"/></g>
      </g>
      ${arm('r', [256, 376], [280, 426], [284, 476], fur, dress, pad)}
      ${arm('l', [144, 376], [120, 426], [116, 476], fur, dress, pad)}
      <g class="c-head" data-pivot="200 340">
        <g class="c-ear-l" data-pivot="158 150">
          <path d="M138 156 Q104 64 122 14 Q146 -22 172 16 Q192 76 182 152Z" fill="${fur}" stroke="${INK}" stroke-width="${O}" stroke-linejoin="round"/>
          <path d="M148 142 Q124 74 136 32 Q148 14 160 34 Q174 84 170 142Z" fill="${pad}"/></g>
        <g class="c-ear-r" data-pivot="242 150">
          <path d="M262 156 Q296 64 278 14 Q254 -22 228 16 Q208 76 218 152Z" fill="${fur}" stroke="${INK}" stroke-width="${O}" stroke-linejoin="round"/>
          <path d="M252 142 Q276 74 264 32 Q252 14 240 34 Q226 84 230 142Z" fill="${pad}"/></g>
        <ellipse cx="200" cy="236" rx="116" ry="102" fill="${fur}" stroke="${INK}" stroke-width="${O}"/>
        <path d="M184 140 q8 -20 18 -4 q8 -18 16 2" fill="${fur}" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <g class="c-face" data-pivot="200 236">
          <ellipse class="c-blush" cx="126" cy="270" rx="22" ry="12" fill="#FF6F91" opacity=".5"/>
          <ellipse class="c-blush" cx="274" cy="270" rx="22" ry="12" fill="#FF6F91" opacity=".5"/>
          <g class="c-eyes">${eye('c-eye-l', 154, 224, false, -1)}${eye('c-eye-r', 246, 224, false, 1)}</g>
          <path class="c-brow-l" data-pivot="154 188" d="M140 190 Q154 182 168 188" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" fill="none"/>
          <path class="c-brow-r" data-pivot="246 188" d="M232 188 Q246 182 260 190" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" fill="none"/>
          <path d="M190 258 Q200 252 210 258 Q208 268 200 270 Q192 268 190 258Z" fill="#FF6F91" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M200 270 V${my - 6}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
          ${fx(cx, my, u)}
          <clipPath id="${u}mc"><path class="c-mouth-clip" d="${mouthPath('smile', cx, my)}"/></clipPath>
          <path class="c-mouth" data-cx="${cx}" data-cy="${my}" d="${mouthPath('smile', cx, my)}" fill="#7A1F35" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <ellipse class="c-tongue" clip-path="url(#${u}mc)" cx="${cx}" cy="${my + 14}" rx="12" ry="8" fill="#FF7A93"/>
          <rect class="c-teeth" clip-path="url(#${u}mc)" x="${cx - 9}" y="${my - 6}" width="18" height="9" rx="2" fill="#fff"/>
        </g>
      </g>
    </g>`;
  }

  const KINDS = { bear, bunny };
  function character(kind, opts = {}) {
    const u = 'k2c' + (opts.uid || (++UID));
    return `<g class="c-char c-${kind}" data-kind="${kind}" data-uid="${u}">${KINDS[kind](u)}</g>`;
  }
  function characterSVG(kind, opts = {}) {
    return `<svg class="c-svg" viewBox="0 -30 400 640" xmlns="http://www.w3.org/2000/svg">${character(kind, opts)}</svg>`;
  }
  root.Art2D = Object.assign(root.Art2D || {}, { character, characterSVG, MOUTHS, mouthPath, characters: Object.keys(KINDS) });
})(typeof window !== 'undefined' ? window : globalThis);
