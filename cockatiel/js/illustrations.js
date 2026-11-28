/* Illustrations — hand-drawn SVG art in the same style as the cockatiel rig
   (soft gradients, #57546A outline, glints, blush). Used by the life-cycle slide and the brand mark. */
(function () {
  'use strict';
  const L = '#57546A';
  const FEATHER = 'M-7 4C-12-40-10-86 14-120C18-126 27-125 25-117C8-88 4-44 7 4Z';
  const star = (x, y, s, fill = '#FFC93C', cls = 'twinkle') =>
    `<path class="${cls}" style="transform-origin:${x}px ${y}px" d="M${x} ${y - s}C${x + s * 0.15} ${y - s * 0.3} ${x + s * 0.3} ${y - s * 0.15} ${x + s} ${y}C${x + s * 0.3} ${y + s * 0.15} ${x + s * 0.15} ${y + s * 0.3} ${x} ${y + s}C${x - s * 0.15} ${y + s * 0.3} ${x - s * 0.3} ${y + s * 0.15} ${x - s} ${y}C${x - s * 0.3} ${y - s * 0.15} ${x - s * 0.15} ${y - s * 0.3} ${x} ${y - s}Z" fill="${fill}"/>`;
  const eye = (x, y, rx = 7, ry = 8.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#1B1420"/><circle cx="${x - rx * 0.35}" cy="${y - ry * 0.38}" r="${rx * 0.42}" fill="#fff"/><circle cx="${x + rx * 0.4}" cy="${y + ry * 0.35}" r="${rx * 0.17}" fill="#fff" opacity=".9"/>`;
  const shadow = (cx = 100, cy = 184, rx = 62) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="8" fill="#2B2140" opacity=".12"/>`;
  const crestF = (x, y, rot, sc, id) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})"><path d="${FEATHER}" fill="url(#${id})" stroke="${L}" stroke-width="${(3.4 / sc).toFixed(1)}" stroke-linejoin="round"/></g>`;
  const eggGrad = id => `<radialGradient id="${id}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#FFF3DD"/><stop offset="1" stop-color="#E6CFA8"/></radialGradient>`;
  const crestGrad = (id, base = '#FFD64A', tip = '#A2A4AE') => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-122"><stop offset="0" stop-color="${base}"/><stop offset=".5" stop-color="${base}"/><stop offset="1" stop-color="${tip}"/></linearGradient>`;

  /* 1 · egg in a nest */
  const egg = () => `<defs>${eggGrad('il-egg1')}
      <linearGradient id="il-nest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9AE7E"/><stop offset=".5" stop-color="#A9764C"/><stop offset="1" stop-color="#7A5236"/></linearGradient></defs>
    ${shadow(100, 182, 70)}
    <ellipse cx="100" cy="128" rx="70" ry="19" fill="#5E3D27"/>
    <path d="M42 126C64 114 136 114 158 126" fill="none" stroke="#8D603E" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="100" cy="134" rx="40" ry="8" fill="#2B1A10" opacity=".35"/>
    <g class="wob" style="transform-origin:100px 140px">
      <path d="M100 30C130 30 148 74 148 100C148 128 127 146 100 146C73 146 52 128 52 100C52 74 70 30 100 30Z" fill="url(#il-egg1)" stroke="${L}" stroke-width="4"/>
      <ellipse cx="79" cy="68" rx="9" ry="16" transform="rotate(22 79 68)" fill="#fff" opacity=".9"/>
      <g fill="#D8BC92"><ellipse cx="120" cy="80" rx="4.2" ry="3.2"/><ellipse cx="130" cy="106" rx="3.2" ry="2.5"/><ellipse cx="86" cy="120" rx="3.6" ry="2.7"/><ellipse cx="110" cy="128" rx="2.6" ry="2"/><ellipse cx="70" cy="98" rx="2.5" ry="2"/><ellipse cx="104" cy="96" rx="2" ry="1.6"/></g>
      <path d="M103 44L111 55 105 61 115 71 109 78" fill="none" stroke="${L}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path d="M26 124C34 150 66 168 100 168C134 168 166 150 174 124C160 140 132 148 100 148C68 148 40 140 26 124Z" fill="url(#il-nest)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
    <g fill="none" stroke-linecap="round">
      <path d="M38 134C70 154 130 156 164 133" stroke="#6E4A32" stroke-width="3" opacity=".6"/>
      <path d="M46 146C80 160 124 162 156 143" stroke="#F0CFA4" stroke-width="2.6" opacity=".85"/>
      <path d="M32 129C52 141 72 147 96 150M108 151C132 149 150 141 168 129" stroke="#F0CFA4" stroke-width="2" opacity=".7"/>
      <path d="M60 156C84 164 116 164 142 155" stroke="#5E3D27" stroke-width="2.4" opacity=".5"/>
      <path d="M28 121l-14-6M172 121l14-8M38 131l-15 3M162 135l15 1M52 150l-10 8M150 151l9 8" stroke="#A9764C" stroke-width="3.6"/>
    </g>
    ${star(160, 48, 10)}${star(42, 64, 7)}${star(150, 82, 5, '#FFE07A')}`;

  /* 2 · hatchling peeping out of its shell */
  const hatchling = () => `<defs>${eggGrad('il-egg2')}
      <radialGradient id="il-skin" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#FFE6DE"/><stop offset=".55" stop-color="#F8BDB2"/><stop offset="1" stop-color="#E79A90"/></radialGradient></defs>
    ${shadow(100, 184, 58)}
    <g class="wob" style="transform-origin:100px 150px">
      <ellipse cx="60" cy="118" rx="10" ry="17" transform="rotate(26 60 118)" fill="#F2A99F" stroke="${L}" stroke-width="3"/>
      <ellipse cx="140" cy="118" rx="10" ry="17" transform="rotate(-26 140 118)" fill="#F2A99F" stroke="${L}" stroke-width="3"/>
      <circle cx="100" cy="104" r="44" fill="url(#il-skin)" stroke="${L}" stroke-width="4"/>
      <ellipse cx="86" cy="80" rx="14" ry="8" transform="rotate(-24 86 80)" fill="#fff" opacity=".45"/>
      <g fill="none" stroke-linecap="round"><path d="M84 66C76 56 80 46 88 44M96 62C96 50 102 44 110 44M76 74C66 70 62 62 66 56" stroke="${L}" stroke-width="8.5"/>
        <path d="M84 66C76 56 80 46 88 44M96 62C96 50 102 44 110 44M76 74C66 70 62 62 66 56" stroke="#FFE070" stroke-width="5"/></g>
      <g fill="#FFE070" opacity=".9"><circle cx="70" cy="128" r="3"/><circle cx="128" cy="132" r="2.6"/><circle cx="118" cy="140" r="2.2"/></g>
      <ellipse cx="82" cy="98" rx="12.5" ry="10" fill="#C98E98" opacity=".5"/><ellipse cx="118" cy="98" rx="12.5" ry="10" fill="#C98E98" opacity=".5"/>
      <path d="M72 99Q82 106 92 99M108 99Q118 106 128 99" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="72" cy="114" rx="9" ry="5.5" fill="#FF8E7A" opacity=".55"/><ellipse cx="128" cy="114" rx="9" ry="5.5" fill="#FF8E7A" opacity=".55"/>
      <path d="M91 108C93 101 107 101 109 108C107 118 102 123 100 125C98 123 93 118 91 108Z" fill="#FBE9CF" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="100" cy="106" r="2.2" fill="#fff"/>
      <g transform="translate(112 62) rotate(18)"><path d="M-30 6C-30-22 30-24 32 4L24-2 16 6 6-4-4 6-14-2-22 6Z" fill="url(#il-egg2)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/><ellipse cx="-12" cy="-10" rx="7" ry="4" fill="#fff" opacity=".85"/></g>
    </g>
    <path d="M42 124L55 111 67 124 80 109 92 124 104 109 116 124 128 109 140 124 152 111 158 124C158 158 132 178 100 178C68 178 42 158 42 124Z" fill="url(#il-egg2)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="66" cy="144" rx="7" ry="13" transform="rotate(24 66 144)" fill="#fff" opacity=".8"/>
    <g fill="#D8BC92"><ellipse cx="120" cy="150" rx="3.5" ry="2.6"/><ellipse cx="92" cy="162" rx="3" ry="2.2"/><ellipse cx="136" cy="138" rx="2.4" ry="2"/></g>
    ${star(158, 58, 8)}${star(40, 84, 6, '#FFE07A')}`;

  /* 3 · pin-feather chick */
  const pins = () => {
    const pin = (x, y, rot, len = 24) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-4.5" y="${-len}" width="9" height="${len}" rx="4.5" fill="#8F97B3" stroke="${L}" stroke-width="2.6"/><path d="M-4.5 ${-len + 7}C-4 ${-len - 6} 4 ${-len - 6} 4.5 ${-len + 7}Z" fill="#FFE07A" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
    let back = '';
    [[-118, 50], [-100, 54], [-82, 56], [100, 54], [118, 50], [82, 56], [-136, 46], [136, 46]].forEach(([a, r]) => {
      const rad = (a - 90) * Math.PI / 180; back += pin(100 + Math.cos(rad) * r, 124 + Math.sin(rad) * r * 0.9, a, 22);
    });
    return `<defs><radialGradient id="il-pb" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#F6ECE8"/><stop offset=".6" stop-color="#DDCBC8"/><stop offset="1" stop-color="#BFA9A8"/></radialGradient>
        <radialGradient id="il-ph" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="#FFF6CC"/><stop offset=".6" stop-color="#FCE39A"/><stop offset="1" stop-color="#EFC870"/></radialGradient></defs>
      ${shadow(100, 184, 56)}
      <g class="wob" style="transform-origin:100px 172px">
        ${back}
        <path d="M84 170c-2 8 2 12 8 10M116 170c2 8-2 12-8 10" fill="none" stroke="#E0A49C" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="100" cy="128" rx="50" ry="44" fill="url(#il-pb)" stroke="${L}" stroke-width="4"/>
        <ellipse cx="100" cy="142" rx="30" ry="24" fill="#fff" opacity=".35"/>
        <g><ellipse cx="54" cy="130" rx="12" ry="22" transform="rotate(14 54 130)" fill="#CDB8B6" stroke="${L}" stroke-width="3"/><path d="M50 116l-6-6M52 128l-8-4M54 140l-8-2" stroke="#8F97B3" stroke-width="3.4" stroke-linecap="round"/></g>
        <g><ellipse cx="146" cy="130" rx="12" ry="22" transform="rotate(-14 146 130)" fill="#CDB8B6" stroke="${L}" stroke-width="3"/><path d="M150 116l6-6M148 128l8-4M146 140l8-2" stroke="#8F97B3" stroke-width="3.4" stroke-linecap="round"/></g>
        ${pin(92, 56, -18, 26)}${pin(100, 52, 0, 30)}${pin(109, 56, 18, 26)}
        <circle cx="100" cy="84" r="34" fill="url(#il-ph)" stroke="${L}" stroke-width="4"/>
        <ellipse cx="88" cy="68" rx="11" ry="6" transform="rotate(-24 88 68)" fill="#fff" opacity=".55"/>
        ${eye(87, 84)}${eye(113, 84)}
        <ellipse cx="79" cy="98" rx="8" ry="6" fill="#FF9A4C" opacity=".7"/><ellipse cx="121" cy="98" rx="8" ry="6" fill="#FF9A4C" opacity=".7"/>
        <path d="M93 94C94 88 106 88 107 94C107 102 102 108 100 110C98 108 93 102 93 94Z" fill="#C2B8BF" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
      </g>
      ${star(160, 54, 7, '#FFE07A')}`;
  };

  /* 4 · fledgling: first flight */
  const fledgling = () => `<defs>
      <radialGradient id="il-fb" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#B9BBC4"/><stop offset=".55" stop-color="#9294A0"/><stop offset="1" stop-color="#686A78"/></radialGradient>
      <linearGradient id="il-fw" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#9A9CA7"/><stop offset="1" stop-color="#5C5E6A"/></linearGradient>
      <radialGradient id="il-ff" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#FFF4C4"/><stop offset=".7" stop-color="#FCE7A0"/><stop offset="1" stop-color="#FCE7A0" stop-opacity="0"/></radialGradient>
      ${crestGrad('il-fc', '#F7E39A', '#A2A4AE')}</defs>
    ${shadow(96, 186, 46)}
    <g class="fly">
      <path d="M22 90h24M14 108h28M26 126h18" stroke="${L}" stroke-width="4.5" stroke-linecap="round" opacity=".22"/>
      <path d="M94 100C82 72 66 50 42 38C46 60 54 80 70 104Z" fill="#6E707C" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M68 128L28 152 34 160 74 140ZM72 134L40 166 48 170 78 142Z" fill="#6E707C" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
      <ellipse cx="96" cy="120" rx="42" ry="29" transform="rotate(-16 96 120)" fill="url(#il-fb)" stroke="${L}" stroke-width="4"/>
      <ellipse cx="100" cy="132" rx="24" ry="13" transform="rotate(-16 100 132)" fill="#C9CBD3" opacity=".6"/>
      <path d="M92 146c-2 6 2 10 7 8M104 144c-1 6 3 9 8 6" fill="none" stroke="#C9A3A0" stroke-width="4.5" stroke-linecap="round"/>
      <g class="wing" style="transform-origin:100px 108px">
        <path d="M88 108C82 78 92 46 118 22C122 34 120 46 114 56C126 48 136 48 142 52C134 60 126 68 120 76C130 74 138 76 142 82C128 92 112 102 104 114Z" fill="url(#il-fw)" stroke="${L}" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M96 100C95 82 101 66 111 54" stroke="#F6F4EE" stroke-width="7" stroke-linecap="round" fill="none"/>
        <path d="M112 78C120 76 128 78 134 82M106 92C114 90 122 92 126 96" stroke="#4A4C58" stroke-width="2" stroke-linecap="round" fill="none" opacity=".5"/>
      </g>
      ${crestF(126, 66, -42, 0.32, 'il-fc')}${crestF(132, 62, -26, 0.36, 'il-fc')}${crestF(138, 62, -10, 0.3, 'il-fc')}
      <circle cx="136" cy="86" r="27" fill="url(#il-fb)" stroke="${L}" stroke-width="4"/>
      <circle cx="140" cy="88" r="22" fill="url(#il-ff)"/>
      ${eye(144, 82, 6, 7.5)}
      <ellipse cx="142" cy="98" rx="8" ry="6" fill="#FFB27A" opacity=".85"/>
      <path d="M158 84C167 84 172 91 169 99C164 96 159 96 155 97Z" fill="#C2B8BF" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
    </g>
    ${star(52, 150, 6, '#FFE07A')}`;

  /* 5 · weaned: cracking millet on its own */
  const weaned = () => {
    let seeds = '';
    let k = 3;
    const r = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 46; i++) {
      const t = i / 46, y = 32 + t * 96, half = 6 + Math.sin(t * Math.PI) * 15, x = 146 + (t - 0.5) * 14 + (r() - 0.5) * 2 * half;
      seeds += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.6" ry="5.6" transform="rotate(${((r() - 0.5) * 50).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="url(#il-seed)" stroke="#A97B2C" stroke-width="1.2"/>`;
    }
    return `<defs><radialGradient id="il-seed" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF0B0"/><stop offset=".6" stop-color="#EBC163"/><stop offset="1" stop-color="#CC9A3C"/></radialGradient>
        <radialGradient id="il-wb" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#B9BBC4"/><stop offset=".55" stop-color="#9294A0"/><stop offset="1" stop-color="#686A78"/></radialGradient>
        <linearGradient id="il-ww" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#9A9CA7"/><stop offset="1" stop-color="#5C5E6A"/></linearGradient>
        <radialGradient id="il-wf" cx=".5" cy=".42" r=".58"><stop offset="0" stop-color="#FFF4C4"/><stop offset=".7" stop-color="#FCE7A0"/><stop offset="1" stop-color="#FCE7A0" stop-opacity="0"/></radialGradient>
        <linearGradient id="il-twig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C49167"/><stop offset="1" stop-color="#7A5236"/></linearGradient>
        ${crestGrad('il-wc', '#F7E39A', '#A2A4AE')}</defs>
      ${shadow(100, 188, 70)}
      <path d="M180 186C164 152 156 118 148 30" stroke="#B88A3E" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <g class="sway" style="transform-origin:178px 186px">${seeds}</g>
      <path d="M58 146L26 182 34 188 66 156ZM66 150L44 190 53 192 74 158Z" fill="#6E707C" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M14 172C60 166 110 166 150 170L150 180C110 177 60 177 14 182Z" fill="url(#il-twig)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M70 160c-2 8 2 12 8 12M86 160c-1 8 3 12 9 11" fill="none" stroke="#C9A3A0" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="80" cy="134" rx="36" ry="30" transform="rotate(-12 80 134)" fill="url(#il-wb)" stroke="${L}" stroke-width="4"/>
      <ellipse cx="88" cy="146" rx="20" ry="12" transform="rotate(-12 88 146)" fill="#C9CBD3" opacity=".6"/>
      <path d="M50 120C68 108 94 112 104 128C98 148 78 162 52 166C44 150 44 132 50 120Z" fill="url(#il-ww)" stroke="${L}" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M56 124C68 117 82 117 94 126" stroke="#F6F4EE" stroke-width="6.5" stroke-linecap="round" fill="none"/>
      <path d="M58 146C66 142 76 142 84 146M60 156C68 153 76 153 82 156" stroke="#4A4C58" stroke-width="2" stroke-linecap="round" fill="none" opacity=".45"/>
      <g class="peck" style="transform-origin:96px 118px">
        ${crestF(96, 66, -46, 0.33, 'il-wc')}${crestF(102, 62, -30, 0.37, 'il-wc')}${crestF(109, 62, -14, 0.31, 'il-wc')}
        <circle cx="108" cy="90" r="29" fill="url(#il-wb)" stroke="${L}" stroke-width="4"/>
        <circle cx="114" cy="93" r="24" fill="url(#il-wf)"/>
        <ellipse cx="98" cy="74" rx="10" ry="5.5" transform="rotate(-28 98 74)" fill="#fff" opacity=".55"/>
        <path d="M108 86Q115 77 122 86" fill="none" stroke="#1B1420" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="116" cy="102" rx="8.5" ry="6.5" fill="#FF9A4C" opacity=".85"/>
        <path d="M132 88C142 88 148 95 145 104C140 101 134 101 129 102Z" fill="#C2B8BF" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
      </g>
      <g fill="#D9B062" class="husk"><path d="M150 100q5-5 10 0q-5-2-10 0Z"/><path d="M142 112q4-6 9-2q-5 0-9 2Z"/><path d="M154 118q5-3 8 2q-4-2-8-2Z"/></g>
      ${star(38, 56, 8)}${star(60, 30, 5, '#FFE07A')}`;
  };

  /* 6 · first moult: the adult face arrives (the real rig, as a bust) + old feathers drifting away */
  const moult = () => {
    const bust = window.CockatielArt ? CockatielArt.build({ id: 'il-moult', palette: 'normal', perch: 'bare', viewBox: '60 -40 380 380', attrs: 'x="18" y="14" width="164" height="164"' }).replace(/<\?xml[^>]*>/, '') : '';
    const f = (x, y, rot, col, cls) => `<g class="${cls}" style="transform-origin:${x}px ${y}px"><g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 16C-9 6-9-8 0-18C9-8 9 6 0 16Z" fill="${col}" stroke="${L}" stroke-width="2.4"/><path d="M0 18V-14" stroke="${L}" stroke-width="1.6" opacity=".6"/></g></g>`;
    return `${shadow(100, 186, 54)}${bust}
      ${f(30, 130, -30, '#A2A4AE', 'drift1')}${f(172, 116, 24, '#9294A0', 'drift2')}${f(160, 160, 60, '#F7E39A', 'drift3')}
      ${star(150, 40, 9)}${star(44, 58, 7, '#FFE07A')}${star(166, 76, 5)}`;
  };

  /* brand mark: the real rig's head and shoulders */
  const mark = id => (window.CockatielArt ? CockatielArt.build({ id: id || 'mark', palette: 'normal', perch: 'bare', viewBox: '55 -45 390 390' }) : '');

  const css = `.life-node .wob{animation:il-wob 2.6s ease-in-out infinite}
    .life-node .fly{animation:il-fly 2.2s ease-in-out infinite}.life-node .wing{animation:il-flap .5s ease-in-out infinite alternate}
    .life-node .peck{animation:il-peck 1.4s ease-in-out infinite}.life-node .sway{animation:il-sway 3s ease-in-out infinite}
    .life-node .husk{animation:il-husk 1.4s ease-out infinite}.life-node .twinkle{animation:il-tw 1.8s ease-in-out infinite alternate}
    .life-node .drift1{animation:il-drift 3.4s ease-in-out infinite}.life-node .drift2{animation:il-drift 3.9s -1.2s ease-in-out infinite}.life-node .drift3{animation:il-drift 4.3s -2.4s ease-in-out infinite}
    @keyframes il-wob{0%,100%{rotate:-5deg}50%{rotate:5deg}}@keyframes il-fly{0%,100%{translate:0 0}50%{translate:0 -7px}}
    @keyframes il-flap{from{rotate:6deg}to{rotate:-14deg}}@keyframes il-peck{0%,60%,100%{rotate:0deg}75%{rotate:9deg}}
    @keyframes il-sway{0%,100%{rotate:0deg}50%{rotate:-3deg}}@keyframes il-husk{0%,60%{opacity:0;translate:0 0}75%{opacity:1}100%{opacity:0;translate:14px -12px}}
    @keyframes il-tw{from{scale:.6;opacity:.5}to{scale:1.1;opacity:1}}@keyframes il-drift{0%,100%{translate:0 0;rotate:0deg}50%{translate:6px 12px;rotate:16deg}}`;

  window.Illustrations = { life: [egg, hatchling, pins, fledgling, weaned, moult], mark, css };
})();
