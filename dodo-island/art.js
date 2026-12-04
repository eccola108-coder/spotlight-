/* Dodo Island art library: hand-built SVG illustrations (reusable).
   ART.<name>  → inner SVG markup.  Sizes: words 270×240 · food 200×200 · verbs 200×160 · story 520×340 · map 1000×700 */
'use strict';
const INK = '#3A2B5C', S = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const EGG_D = 'M100 10C150 10 185 100 185 150C185 205 148 235 100 235C52 235 15 205 15 150C15 100 50 10 100 10Z';
const ZIG = 'L18 110 L40 128 L66 106 L92 130 L118 104 L145 128 L170 105 L200 120';
const fruitArt = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 -62C40 -64 66 -30 64 8C62 48 34 70 0 70C-34 70 -62 48 -64 8C-66 -30 -40 -64 0 -62Z" fill="#FF8A3D" ${S}/>
  <path d="M-34 -30C-26 -44 -14 -50 -2 -52" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7"/>
  <path d="M2 -62C2 -78 8 -88 16 -94" fill="none" ${S}/><path d="M8 -80C24 -100 54 -98 62 -84C44 -70 22 -70 8 -80Z" fill="#3BB57C" ${S}/></g>`;
const footprint = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M0 0V-30M0 0L-18 -24M0 0L18 -24M0 0V12"/></g>`;

const ART = {
  /* ── key words (270×240) ── */
  island: `<path d="M18 186Q135 162 252 186L252 236L18 236Z" fill="#19A7B5"/>
    <path d="M30 196Q80 188 120 198M140 206Q190 196 240 206" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M50 190Q135 112 222 190Z" fill="#FFE3B0" ${S}/><path d="M132 160Q128 100 150 52" stroke="#9A6A45" stroke-width="16" fill="none" stroke-linecap="round"/>
    <g transform="translate(150 52)" ${S}><path d="M0 0C30 -26 74 -16 96 18C66 2 34 0 0 0Z" fill="#3BB57C"/><path d="M0 0C-30 -26 -74 -16 -96 18C-66 2 -34 0 0 0Z" fill="#2E9E6A"/><path d="M0 0C14 -36 50 -52 76 -40C46 -34 20 -18 0 0Z" fill="#2E9E6A"/><path d="M0 0C-14 -36 -50 -52 -76 -40C-46 -34 -20 -18 0 0Z" fill="#3BB57C"/></g>
    <circle cx="222" cy="52" r="22" fill="#FFC93C" ${S}/>`,
  beach: `<circle cx="200" cy="66" r="34" fill="#FFC93C" ${S}/>
    <path d="M10 110Q70 96 135 108Q200 120 260 104V160H10Z" fill="#19A7B5"/><path d="M24 126Q60 116 96 126M150 134Q190 124 230 132" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M10 160Q70 140 135 152Q200 164 260 146V230H10Z" fill="#FFE3B0" ${S}/>
    <g transform="translate(80 196) rotate(-12)"><path d="M0 -22L6 -6L22 -6L9 4L14 20L0 10L-14 20L-9 4L-22 -6L-6 -6Z" fill="#FF8A6B" ${S} stroke-width="4"/></g>
    <g transform="translate(186 192)"><path d="M0 14C-22 10 -24 -16 0 -22C24 -16 22 10 0 14Z" fill="#FFF3F0" ${S} stroke-width="4"/><path d="M0 12V-18M-10 10L-14 -12M10 10L14 -12" stroke="${INK}" stroke-width="3" fill="none"/></g>`,
  forest: `<rect x="10" y="196" width="250" height="34" rx="17" fill="#4DB47C" ${S}/>
    <path d="M70 200V150M135 200V130M200 200V150" stroke="#8A5530" stroke-width="16" stroke-linecap="round"/>
    <circle cx="70" cy="118" r="50" fill="#3BB57C" ${S}/><circle cx="200" cy="118" r="50" fill="#3BB57C" ${S}/><circle cx="135" cy="84" r="62" fill="#2E9E6A" ${S}/>
    <path d="M100 60C110 44 124 36 138 34" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".5"/>
    <circle cx="176" cy="100" r="9" fill="#FF8A3D"/><circle cx="56" cy="104" r="8" fill="#FF8A3D"/><circle cx="148" cy="120" r="8" fill="#FF8A3D"/>`,
  nest: `<ellipse cx="135" cy="130" rx="112" ry="34" fill="#7A4A28"/>
    <g ${S} stroke-width="5"><ellipse cx="108" cy="114" rx="30" ry="38" fill="#FFF6E6"/><ellipse cx="160" cy="110" rx="32" ry="42" fill="#FFF6E6"/></g>
    <circle cx="170" cy="96" r="6" fill="#C9B7E8"/><circle cx="100" cy="104" r="5" fill="#C9B7E8"/>
    <path d="M22 128C24 186 80 214 135 214C190 214 246 186 248 128C214 156 176 162 135 162C94 162 56 156 22 128Z" fill="#C07F45" ${S}/>
    <g fill="none" stroke-linecap="round" stroke-width="6"><path d="M40 160C80 178 130 186 200 170" stroke="#8A5530"/><path d="M60 186C100 198 160 200 216 178" stroke="#E0A060"/><path d="M34 140C60 150 90 156 120 156" stroke="#E0A060"/><path d="M150 158C190 154 220 146 240 134" stroke="#8A5530"/></g>`,
  egg: `<ellipse cx="135" cy="214" rx="90" ry="14" fill="${INK}" opacity=".12"/>
    <path d="M135 26C185 26 214 108 214 152C214 196 180 222 135 222C90 222 56 196 56 152C56 108 85 26 135 26Z" fill="#FFF6E6" ${S}/>
    <path d="M90 92C100 64 116 46 132 42" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
    <g fill="#C9B7E8"><circle cx="160" cy="110" r="9"/><circle cx="110" cy="150" r="7"/><circle cx="170" cy="168" r="11"/><circle cx="132" cy="190" r="6"/><circle cx="96" cy="112" r="5"/></g>`,
  fruit: `<ellipse cx="135" cy="214" rx="80" ry="12" fill="${INK}" opacity=".12"/>${fruitArt(135, 132, 1.25)}`,

  /* ── food (200×200) ── */
  f_fruit: fruitArt(100, 110, 1.05),
  f_seeds: `<ellipse cx="100" cy="168" rx="74" ry="14" fill="${INK}" opacity=".12"/>` +
    [[60, 140, -30], [92, 150, 10], [126, 142, 40], [76, 112, -10], [112, 116, 25], [96, 86, 0], [140, 112, 60]].map(([x, y, r]) =>
      `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 -22C14 -10 14 12 0 20C-14 12 -14 -10 0 -22Z" fill="#B57A3E" ${S} stroke-width="4"/>`).join(''),
  f_nuts: `<ellipse cx="100" cy="170" rx="74" ry="14" fill="${INK}" opacity=".12"/>` +
    [[70, 120, -14], [130, 124, 16]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -40C30 -40 40 0 38 18C36 40 18 50 0 50C-18 50 -36 40 -38 18C-40 0 -30 -40 0 -40Z" fill="#C98A4B" ${S}/>
      <path d="M-40 -8C-30 -36 30 -36 40 -8C20 -18 -20 -18 -40 -8Z" fill="#7A4A28" ${S}/><path d="M-14 6C-12 -2 -6 -8 0 -10" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/></g>`).join(''),
  f_pizza: `<path d="M30 40Q100 10 170 40L100 186Z" fill="#FFD66B" ${S}/><path d="M30 40Q100 10 170 40L160 60Q100 34 40 60Z" fill="#E0A060" ${S}/>
    <circle cx="80" cy="76" r="14" fill="#E2573D" ${S} stroke-width="4"/><circle cx="124" cy="84" r="12" fill="#E2573D" ${S} stroke-width="4"/><circle cx="100" cy="126" r="11" fill="#E2573D" ${S} stroke-width="4"/>`,
  f_icecream: `<path d="M64 96L100 190L136 96Z" fill="#E8B06A" ${S}/><path d="M76 120L112 110M84 146L118 134M70 104L104 150M96 100L124 132" stroke="#B77A3A" stroke-width="4"/>
    <circle cx="78" cy="88" r="32" fill="#FF9EBB" ${S}/><circle cx="122" cy="88" r="32" fill="#8EE0C6" ${S}/><circle cx="100" cy="56" r="32" fill="#FFF3D9" ${S}/>
    <circle cx="100" cy="26" r="9" fill="#E2573D" ${S} stroke-width="4"/>`,
  f_burger: `<path d="M30 92C30 40 170 40 170 92Z" fill="#E8A24E" ${S}/><g fill="#fff"><ellipse cx="80" cy="62" rx="5" ry="3"/><ellipse cx="110" cy="56" rx="5" ry="3"/><ellipse cx="130" cy="72" rx="5" ry="3"/></g>
    <path d="M24 104Q40 92 56 104Q72 116 88 104Q104 92 120 104Q136 116 152 104Q168 92 176 104" fill="none" stroke="#3BB57C" stroke-width="14" stroke-linecap="round"/>
    <rect x="28" y="112" width="144" height="30" rx="15" fill="#7A4A28" ${S}/><path d="M30 150H170C170 172 150 180 100 180C50 180 30 172 30 150Z" fill="#E8A24E" ${S}/>`,

  /* ── verbs (200×160) ── */
  v_walk: footprint(60, 120, -12) + footprint(110, 80, 10) + footprint(150, 44, -8),
  v_run: footprint(70, 120, -20) + footprint(140, 70, 0) + `<path d="M14 60H54M24 84H60M30 36H66" stroke="#FF6F59" stroke-width="8" stroke-linecap="round"/>`,
  v_fly: `<path d="M100 120C60 120 30 90 26 50C54 70 70 66 82 56C84 80 92 96 100 100" fill="#93A1D1" ${S}/><path d="M100 120C140 120 170 90 174 50C146 70 130 66 118 56C116 80 108 96 100 100" fill="#93A1D1" ${S}/>
    <path d="M60 20Q70 10 80 20M120 16Q130 6 140 16" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  v_climb: `<path d="M70 150V70" stroke="#8A5530" stroke-width="18" stroke-linecap="round"/><circle cx="70" cy="56" r="44" fill="#3BB57C" ${S}/>
    <path d="M150 140V30M126 56L150 30L174 56" fill="none" stroke="#FF6F59" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
  v_eat: fruitArt(100, 84, .85),
  v_nest: `<g transform="translate(-35 -40) scale(1)">${'' }</g><g transform="translate(-35 -50)">` + `<ellipse cx="135" cy="130" rx="112" ry="34" fill="#7A4A28"/>
    <path d="M22 128C24 186 80 214 135 214C190 214 246 186 248 128C214 156 176 162 135 162C94 162 56 156 22 128Z" fill="#C07F45" ${S}/>
    <ellipse cx="135" cy="116" rx="30" ry="36" fill="#FFF6E6" ${S} stroke-width="5"/></g>`,

  /* ── story panels (520×340) ── */
  ship: `<rect width="520" height="340" fill="#FFD9B8"/><circle cx="420" cy="90" r="46" fill="#FFC93C"/>
    <path d="M0 230Q130 214 260 230Q390 246 520 228V340H0Z" fill="#19A7B5"/>
    <g class="bob"><path d="M150 230H370L340 280H180Z" fill="#9A6A45" ${S}/><path d="M162 244H360" stroke="#7A4E31" stroke-width="5"/>
      <path d="M220 230V70M300 230V100" ${S}/><path d="M226 80Q290 120 226 200Z" fill="#FFF8EC" ${S}/><path d="M306 108Q356 140 306 200Z" fill="#FFF8EC" ${S}/>
      <path d="M220 70L252 80L220 90Z" fill="#FF6F59" ${S} stroke-width="4"/></g>
    <path d="M30 264Q60 254 90 264M400 270Q440 260 480 270" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  animals: `<rect width="520" height="340" fill="#CDEFD9"/><path d="M0 250Q260 226 520 250V340H0Z" fill="#FFE3B0"/>
    <g transform="translate(230 182) scale(.85)">${''}<ellipse cx="135" cy="130" rx="112" ry="34" fill="#7A4A28"/><ellipse cx="110" cy="112" rx="28" ry="36" fill="#FFF6E6" ${S} stroke-width="5"/>
      <path d="M22 128C24 186 80 214 135 214C190 214 246 186 248 128C214 156 176 162 135 162C94 162 56 156 22 128Z" fill="#C07F45" ${S}/></g>
    <g class="sneak"><ellipse cx="110" cy="262" rx="52" ry="34" fill="#A9A6B8" ${S}/><circle cx="154" cy="246" r="24" fill="#A9A6B8" ${S}/><circle cx="148" cy="222" r="12" fill="#D9C6D6" ${S} stroke-width="4"/>
      <circle cx="162" cy="242" r="4" fill="${INK}"/><circle cx="178" cy="250" r="5" fill="#FF8FAB"/><path d="M60 270Q20 280 26 236" fill="none" ${S}/></g>
    <g transform="translate(400 210)"><ellipse cx="0" cy="40" rx="66" ry="46" fill="#FFB3C1" ${S}/><circle cx="-50" cy="24" r="30" fill="#FFB3C1" ${S}/>
      <ellipse cx="-70" cy="30" rx="12" ry="9" fill="#FF8FAB" ${S} stroke-width="4"/><circle cx="-46" cy="14" r="4" fill="${INK}"/><path d="M-40 -2L-30 -18L-24 0Z" fill="#FFB3C1" ${S} stroke-width="4"/></g>`,
  empty: `<rect width="520" height="340" fill="#E8D9F2"/><circle cx="260" cy="200" r="70" fill="#FFB27A" opacity=".8"/>
    <path d="M0 200Q260 186 520 200V340H0Z" fill="#8C87C9"/><path d="M0 250Q260 230 520 250V340H0Z" fill="#FFE3B0"/>
    ${footprint(120, 310, -20)}${footprint(170, 290, 10)}${footprint(220, 300, -14)}
    <g transform="translate(360 290) rotate(-24)"><path d="M0 0C20 -30 70 -40 100 -30C70 -20 30 -10 0 0Z" fill="#FFF8EC" ${S} stroke-width="4"/><path d="M0 0L-16 8" ${S} stroke-width="4"/></g>`,

  /* ── map (1000×700) ── */
  map: `<defs><radialGradient id="ocean" cx="60%" cy="55%" r="80%"><stop offset="0" stop-color="#6FD6DA"/><stop offset="1" stop-color="#1A93A8"/></radialGradient></defs>
    <rect width="1000" height="700" fill="url(#ocean)"/>
    <g stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".45"><path d="M460 120q20 -10 40 0t40 0"/><path d="M700 200q20 -10 40 0t40 0"/><path d="M640 620q20 -10 40 0t40 0"/><path d="M880 330q20 -10 40 0t40 0"/><path d="M420 560q20 -10 40 0t40 0"/></g>
    <path d="M-20 -20H350C340 60 300 110 330 170C360 230 400 260 380 330C362 392 320 420 300 490C280 560 240 620 210 720H-20Z" fill="#FFE3B0" ${S}/>
    <path d="M40 120C120 100 200 150 240 230C260 280 230 340 180 380C120 420 60 400 30 340Z" fill="#4DB47C" opacity=".55"/>
    <path d="M600 330C640 350 660 410 650 470C640 540 610 610 575 620C545 625 535 580 540 530C545 470 550 400 570 355C578 336 590 326 600 330Z" fill="#FFE3B0" ${S}/>
    <path d="M592 380C612 400 616 450 604 500C596 540 580 560 570 540C566 500 572 430 592 380Z" fill="#4DB47C" opacity=".6"/>
    <g id="mauritius" transform="translate(840 440)"><circle r="46" fill="#FFF8EC" opacity=".35" class="ring"/><path d="M-14 -16C4 -22 18 -10 16 6C14 20 0 24 -10 18C-22 10 -24 -10 -14 -16Z" fill="#4DB47C" ${S} stroke-width="4"/></g>
    <path d="M770 470C776 462 788 464 790 474C792 484 780 488 774 482Z" fill="#FFE3B0" ${S} stroke-width="3"/>
    <text x="80" y="470" font-family="Bricolage Grotesque" font-weight="800" font-size="64" fill="${INK}" opacity=".55" letter-spacing="6">AFRICA</text>
    <text x="470" y="660" font-family="Fredoka" font-weight="600" font-size="30" fill="${INK}" opacity=".7">Madagascar</text>
    <text x="520" y="200" font-family="Fredoka" font-weight="600" font-size="38" fill="#fff" opacity=".9" font-style="italic">Indian Ocean</text>
    <g transform="translate(900 110)"><circle r="54" fill="#FFF8EC" ${S}/><path d="M0 -40L12 0L0 40L-12 0Z" fill="#FF6F59" ${S} stroke-width="4"/><path d="M0 0L12 0L0 40L-12 0Z" fill="${INK}"/><text y="-60" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="26" fill="${INK}">N</text></g>`,
};

/* finale nest + cracking egg */
const NEST_BACK = `<ellipse cx="230" cy="64" rx="206" ry="50" fill="#6E4124"/><ellipse cx="230" cy="70" rx="170" ry="34" fill="#4E2C17" opacity=".6"/>`;
const NEST_FRONT = `<path d="M18 64C18 150 120 196 230 196C340 196 442 150 442 64C402 108 330 122 230 122C130 122 58 108 18 64Z" fill="#C07F45" ${S}/>
  <g fill="none" stroke-linecap="round" stroke-width="7"><path d="M40 104C110 140 220 150 360 130" stroke="#8A5530"/><path d="M80 150C150 172 280 176 400 120" stroke="#E0A060"/><path d="M30 80C90 112 170 120 250 120" stroke="#E0A060"/><path d="M270 122C340 118 400 100 436 76" stroke="#8A5530"/><path d="M120 176C200 190 300 184 370 160" stroke="#8A5530"/></g>`;
const EGG_CRACK = (id) => `<defs><clipPath id="${id}T"><path d="M0 -40 H200 V120 L170 105 L145 128 L118 104 L92 130 L66 106 L40 128 L18 110 L0 122Z"/></clipPath>
  <clipPath id="${id}B"><path d="M0 122 ${ZIG} V260 H0Z"/></clipPath></defs>
  <g clip-path="url(#${id}B)"><path d="${EGG_D}" fill="#FFF6E6" ${S}/><circle cx="130" cy="170" r="10" fill="#C9B7E8"/><circle cx="70" cy="190" r="7" fill="#C9B7E8"/></g>
  <g class="eggTop"><g clip-path="url(#${id}T)"><path d="${EGG_D}" fill="#FFF6E6" ${S}/><path d="M60 70C70 46 84 30 98 26" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
    <circle cx="128" cy="70" r="9" fill="#C9B7E8"/><circle cx="76" cy="96" r="6" fill="#C9B7E8"/></g></g>
  <path class="crack" d="M0 122 ${ZIG}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-dasharray="320" stroke-dashoffset="320"/>`;
