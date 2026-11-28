/* Art — hand-drawn SVG illustrations in the same style as the chubby-panda rig
   (outline #57546A, radial-gradient fur, white highlights, big glinting eyes, pink blush, soft ground shadow).
   Every function returns the inside of a <svg viewBox="0 0 200 200">. Gradient ids are prefixed per picture.
   Used by: vocabulary cards, the life-cycle badges, the "What do pandas do?" cards. */
(function () {
  'use strict';
  const L = '#57546A', LD = '#1E1A26', PATCH = '#2F2A39';
  const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const rg = (id, list, cx = 0.36, cy = 0.28, r = 0.9) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
  const lg = (id, list, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const fur = p => rg(p + 'w', [[0, '#FFFFFF'], [0.6, '#FBFAFC'], [1, '#D6D0DD']]) + rg(p + 'k', [[0, '#665E76'], [0.45, '#3B3546'], [1, '#221E2B']], 0.34, 0.22, 0.95) + rg(p + 'pad', [[0, '#D2BBCB'], [1, '#9C8597']], 0.4, 0.3, 0.8);
  const shadow = (cx = 100, cy = 184, rx = 62) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="8" fill="#2B2140" opacity=".13"/>`;
  const star = (x, y, s, fill = '#FFC93C', cls = 'tw') =>
    `<path class="${cls}" style="transform-origin:${x}px ${y}px" d="M${x} ${y - s}C${x + s * 0.15} ${y - s * 0.3} ${x + s * 0.3} ${y - s * 0.15} ${x + s} ${y}C${x + s * 0.3} ${y + s * 0.15} ${x + s * 0.15} ${y + s * 0.3} ${x} ${y + s}C${x - s * 0.15} ${y + s * 0.3} ${x - s * 0.3} ${y + s * 0.15} ${x - s} ${y}C${x - s * 0.3} ${y - s * 0.15} ${x - s * 0.15} ${y - s * 0.3} ${x} ${y - s}Z" fill="${fill}"/>`;
  const leafP = (x, y, rot, l, fill, cls = '') => `<g${cls ? ` class="${cls}" style="transform-origin:${x}px ${y}px"` : ''}><g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${l * 0.14} ${-l * 0.25} ${l * 0.13} ${-l * 0.7} 0 ${-l}C${-l * 0.14} ${-l * 0.7} ${-l * 0.14} ${-l * 0.25} 0 0Z" fill="${fill}" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><path d="M0 -3V${(-l * 0.88).toFixed(1)}" stroke="#3E7A34" stroke-width="1.3" stroke-linecap="round" opacity=".55"/></g></g>`;

  /* a small panda head in the rig's style. eyes: open | closed | happy */
  function head(p, cx, cy, s, eyes = 'open', o = {}) {
    const e = (x, y) => {
      if (eyes === 'open') return `<ellipse cx="${x}" cy="${y}" rx="${6.6 * s}" ry="${7.6 * s}" fill="#5D5670"/><ellipse cx="${x}" cy="${y}" rx="${5.4 * s}" ry="${6.3 * s}" fill="#0E0B13"/><circle cx="${x - 1.9 * s}" cy="${y - 2.5 * s}" r="${2.3 * s}" fill="#fff"/><circle cx="${x + 2 * s}" cy="${y + 2.1 * s}" r="${1 * s}" fill="#fff" opacity=".9"/>`;
      const dy = eyes === 'happy' ? -4 : 3.5;
      return `<path d="M${x - 5 * s} ${y}Q${x} ${y + dy * s} ${x + 5 * s} ${y}" fill="none" stroke="#F6F3FA" stroke-width="${2.2 * s}" stroke-linecap="round"/>`;
    };
    const ex = 17.5 * s, ey = cy + 1 * s;
    return `<g>
      <circle cx="${cx - 35 * s}" cy="${cy - 31 * s}" r="${15 * s}" fill="url(#${p}k)" stroke="${LD}" stroke-width="${Math.max(2.4, 3 * s)}"/><circle cx="${cx + 35 * s}" cy="${cy - 31 * s}" r="${15 * s}" fill="url(#${p}k)" stroke="${LD}" stroke-width="${Math.max(2.4, 3 * s)}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${48 * s}" ry="${41 * s}" fill="url(#${p}w)" stroke="${o.line || L}" stroke-width="${Math.max(2.6, 3.4 * s)}"/>
      <ellipse cx="${cx - 20 * s}" cy="${cy - 24 * s}" rx="${13 * s}" ry="${6 * s}" transform="rotate(-25 ${cx - 20 * s} ${cy - 24 * s})" fill="#fff" opacity=".85"/>
      <ellipse cx="${cx}" cy="${cy + 15 * s}" rx="${17 * s}" ry="${12 * s}" fill="#F4EFF2" opacity=".9"/>
      <ellipse cx="${cx - ex}" cy="${ey}" rx="${11.5 * s}" ry="${15 * s}" transform="rotate(32 ${cx - ex} ${ey})" fill="${o.patch || PATCH}"/>
      <ellipse cx="${cx + ex}" cy="${ey}" rx="${11.5 * s}" ry="${15 * s}" transform="rotate(-32 ${cx + ex} ${ey})" fill="${o.patch || PATCH}"/>
      ${e(cx - 16 * s, cy - 1 * s)}${e(cx + 16 * s, cy - 1 * s)}
      <ellipse cx="${cx - 30 * s}" cy="${cy + 17 * s}" rx="${7 * s}" ry="${4.4 * s}" fill="#FF97AE" opacity=".85"/><ellipse cx="${cx + 30 * s}" cy="${cy + 17 * s}" rx="${7 * s}" ry="${4.4 * s}" fill="#FF97AE" opacity=".85"/>
      <path d="M${cx - 6 * s} ${cy + 10 * s}C${cx - 6 * s} ${cy + 6.5 * s} ${cx + 6 * s} ${cy + 6.5 * s} ${cx + 6 * s} ${cy + 10 * s}C${cx + 6 * s} ${cy + 13 * s} ${cx + 2 * s} ${cy + 15 * s} ${cx} ${cy + 15.5 * s}C${cx - 2 * s} ${cy + 15 * s} ${cx - 6 * s} ${cy + 13 * s} ${cx - 6 * s} ${cy + 10 * s}Z" fill="#2B2633"/>
      <ellipse cx="${cx - 2 * s}" cy="${cy + 9 * s}" rx="${2 * s}" ry="${1.1 * s}" fill="#fff" opacity=".6"/>
      ${o.mouth === 'o' ? `<ellipse cx="${cx}" cy="${cy + 21 * s}" rx="${3.6 * s}" ry="${4 * s}" fill="#5B2232"/><ellipse cx="${cx}" cy="${cy + 23 * s}" rx="${2.2 * s}" ry="${1.6 * s}" fill="#FF7F98"/>`
        : `<path d="M${cx - 5 * s} ${cy + 18.5 * s}Q${cx - 2.5 * s} ${cy + 22 * s} ${cx} ${cy + 18.5 * s}Q${cx + 2.5 * s} ${cy + 22 * s} ${cx + 5 * s} ${cy + 18.5 * s}" fill="none" stroke="${LD}" stroke-width="${Math.max(1.4, 1.5 * s)}" stroke-linecap="round"/>`}
    </g>`;
  }

  /* a sitting cub: body + limbs + head. o.leaf: bamboo sprig in its paws, o.wave: right arm up (animated) */
  function cub(p, cx, cy, s, o = {}) {
    const by = cy + 48 * s;
    const arm = (side, up) => {
      const x = cx + side * 28 * s, y = by - 6 * s;
      if (up) return `<g class="wavearm" style="transform-origin:${x}px ${y - 4 * s}px"><path d="M${x - 9 * s} ${y}C${x - 6 * s} ${y - 26 * s} ${x + 4 * s} ${y - 40 * s} ${x + 14 * s} ${y - 40 * s}C${x + 24 * s} ${y - 38 * s} ${x + 22 * s} ${y - 26 * s} ${x + 12 * s} ${y - 6 * s}Z" fill="url(#${p}k)" stroke="${LD}" stroke-width="2.6" stroke-linejoin="round"/></g>`;
      return `<ellipse cx="${x}" cy="${y + 12 * s}" rx="${10 * s}" ry="${19 * s}" transform="rotate(${-side * 18} ${x} ${y + 12 * s})" fill="url(#${p}k)" stroke="${LD}" stroke-width="2.6"/>`;
    };
    const foot = side => { const x = cx + side * 21 * s, y = by + 27 * s; return `<ellipse cx="${x}" cy="${y}" rx="${15 * s}" ry="${11.5 * s}" fill="url(#${p}k)" stroke="${LD}" stroke-width="2.6"/><ellipse cx="${x}" cy="${y + 1 * s}" rx="${7.5 * s}" ry="${6 * s}" fill="url(#${p}pad)"/><g fill="url(#${p}pad)"><circle cx="${x - 7 * s}" cy="${y - 6 * s}" r="${2.4 * s}"/><circle cx="${x}" cy="${y - 8 * s}" r="${2.4 * s}"/><circle cx="${x + 7 * s}" cy="${y - 6 * s}" r="${2.4 * s}"/></g>`; };
    return `<g>
      <ellipse cx="${cx}" cy="${by + 4 * s}" rx="${36 * s}" ry="${33 * s}" fill="url(#${p}w)" stroke="${L}" stroke-width="3"/>
      <path d="M${cx - 30 * s} ${by - 16 * s}C${cx - 16 * s} ${by - 26 * s} ${cx + 16 * s} ${by - 26 * s} ${cx + 30 * s} ${by - 16 * s}C${cx + 18 * s} ${by - 20 * s} ${cx - 18 * s} ${by - 20 * s} ${cx - 30 * s} ${by - 16 * s}Z" fill="url(#${p}k)"/>
      ${o.leaf ? `<g><path d="M${cx + 2 * s} ${by + 8 * s}L${cx + 58 * s} ${by - 50 * s}" stroke="${L}" stroke-width="${11 * s}" stroke-linecap="round"/><path d="M${cx + 2 * s} ${by + 8 * s}L${cx + 58 * s} ${by - 50 * s}" stroke="#9CC965" stroke-width="${6.5 * s}" stroke-linecap="round"/><path d="M${cx + 38 * s} ${by - 34 * s}l${5 * s} ${5 * s}" stroke="#5F9442" stroke-width="2.2" stroke-linecap="round"/>${leafP(cx + 58 * s, by - 50 * s, 10, 28 * s, '#7DBA5A', 'sway')}${leafP(cx + 58 * s, by - 50 * s, 62, 24 * s, '#4F8C3E')}${leafP(cx + 56 * s, by - 48 * s, -40, 20 * s, '#7DBA5A')}</g>` : ''}
      ${arm(-1)}${arm(1, o.wave)}
      ${foot(-1)}${foot(1)}
      ${o.leaf ? `<ellipse cx="${cx - 6 * s}" cy="${by + 2 * s}" rx="${9 * s}" ry="${8 * s}" fill="url(#${p}k)" stroke="${LD}" stroke-width="2.2"/><ellipse cx="${cx + 9 * s}" cy="${by - 4 * s}" rx="${9 * s}" ry="${8 * s}" fill="url(#${p}k)" stroke="${LD}" stroke-width="2.2"/>` : ''}
      ${head(p, cx, cy, s, o.eyes || 'open', o)}
    </g>`;
  }

  /* ── VOCABULARY ─────────────────────────────────────────────────── */
  const mountain = () => `<defs>${lg('vm-a', [[0, '#B9D8E8'], [1, '#6E9DB8']])}${lg('vm-b', [[0, '#A7CFE0'], [1, '#5A89A6']])}${lg('vm-g', [[0, '#A9D98A'], [1, '#5E9E5A']])}${lg('vm-s', [[0, '#FFFFFF'], [1, '#E3EEF6']])}
      ${rg('vm-sun', [[0, '#FFF3B8'], [0.6, '#FFD45A'], [1, '#FFB04F']], 0.4, 0.35, 0.7)}</defs>
    ${shadow(100, 186, 80)}
    <g class="tw" style="transform-origin:154px 46px"><circle cx="154" cy="46" r="26" fill="#FFD45A" opacity=".25"/></g>
    <circle cx="154" cy="46" r="17" fill="url(#vm-sun)" stroke="${L}" stroke-width="3"/>
    <path d="M14 170L70 58C74 50 82 50 86 58L132 150Z" fill="url(#vm-a)" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M58 82L70 58C74 50 82 50 86 58L97 80L88 76L80 86L71 76L64 86Z" fill="url(#vm-s)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M78 170L124 86C128 78 136 78 140 86L190 170Z" fill="url(#vm-b)" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M113 106L124 86C128 78 136 78 140 86L151 106L143 101L135 111L126 101L119 110Z" fill="url(#vm-s)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M44 96L56 74M118 116L128 98" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>
    <g class="drift"><path d="M28 132C44 124 70 126 84 132C98 126 128 124 150 132C130 140 54 142 28 132Z" fill="#fff" opacity=".85"/></g>
    <path d="M6 176C40 150 80 148 110 160C140 148 172 150 196 172L196 182C150 186 50 186 6 182Z" fill="url(#vm-g)" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
    ${[[34, 160, 1], [52, 156, 0.8], [150, 158, 0.9], [168, 162, 0.75]].map(([x, y, k]) => `<path d="M${x} ${y - 26 * k}L${x + 10 * k} ${y - 6 * k}H${x + 5 * k}L${x + 13 * k} ${y + 6 * k}H${x - 13 * k}L${x - 5 * k} ${y - 6 * k}H${x - 10 * k}Z" fill="#3F7F52" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>`).join('')}`;

  const forest = () => {
    const tree = (x, y, r, a, b) => `<g class="sway" style="transform-origin:${x}px ${y + r * 1.6}px"><path d="M${x - 4} ${y + r * 0.6}V${y + r * 1.7}H${x + 4}V${y + r * 0.6}Z" fill="#8D603E" stroke="${L}" stroke-width="2.4"/>
      <path d="M${x - r} ${y + r * 0.35}C${x - r * 1.15} ${y - r * 0.4} ${x - r * 0.6} ${y - r * 1.05} ${x} ${y - r}C${x + r * 0.6} ${y - r * 1.05} ${x + r * 1.15} ${y - r * 0.4} ${x + r} ${y + r * 0.35}C${x + r * 0.7} ${y + r * 0.85} ${x - r * 0.7} ${y + r * 0.85} ${x - r} ${y + r * 0.35}Z" fill="url(#${a})" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="${x - r * 0.38}" cy="${y - r * 0.45}" rx="${r * 0.32}" ry="${r * 0.18}" transform="rotate(-25 ${x - r * 0.38} ${y - r * 0.45})" fill="#fff" opacity=".45"/>
      <path d="M${x - r * 0.5} ${y + r * 0.1}q${r * 0.25} ${r * 0.2} ${r * 0.5} 0M${x + r * 0.05} ${y + r * 0.35}q${r * 0.25} ${r * 0.2} ${r * 0.5} 0" fill="none" stroke="${b}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/></g>`;
    const stalk = (x, top, lean) => `<g class="sway2" style="transform-origin:${x}px 176px"><path d="M${x - 4} 176L${x - 4 + lean} ${top}H${x + 4 + lean}L${x + 4} 176Z" fill="url(#vf-st)" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>${[0.3, 0.55, 0.8].map(k => `<path d="M${(x - 5 + lean * k).toFixed(1)} ${(176 - (176 - top) * k).toFixed(1)}h10" stroke="#5F9442" stroke-width="2.4" stroke-linecap="round"/>`).join('')}${leafP(x + lean, top + 4, -50, 24, '#7DBA5A')}${leafP(x + lean, top + 6, 40, 22, '#4F8C3E')}</g>`;
    return `<defs>${rg('vf-a', [[0, '#B5E08F'], [0.6, '#7DBA5A'], [1, '#4E8A44']], 0.38, 0.3, 0.85)}${rg('vf-b', [[0, '#9FD3A0'], [0.6, '#5FA778'], [1, '#3E7A5C']], 0.38, 0.3, 0.85)}${lg('vf-st', [[0, '#D7EBA0'], [0.5, '#9CC965'], [1, '#5F9442']], 1, 0)}${lg('vf-g', [[0, '#B7DC8E'], [1, '#6AA65A']])}</defs>
      ${shadow(100, 184, 84)}
      ${tree(58, 74, 34, 'vf-b', '#2E6A4C')}${tree(144, 66, 38, 'vf-a', '#3E7A34')}
      <path d="M100 20L126 70H116L132 104H120L136 136H64L80 104H68L84 70H74Z" fill="url(#vf-b)" stroke="${L}" stroke-width="3" stroke-linejoin="round" class="sway" style="transform-origin:100px 160px"/>
      <path d="M97 136V160H103V136Z" fill="#8D603E" stroke="${L}" stroke-width="2.4"/>
      ${stalk(34, 96, -6)}${stalk(176, 92, 6)}
      <path d="M8 176C50 160 150 160 192 176L192 184C150 188 50 188 8 184Z" fill="url(#vf-g)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M40 170q4-10 8-12q-1 8 2 12M150 172q3-9 8-11q-1 7 1 11" fill="#4E8A44"/>`;
  };

  const bamboo = () => {
    const stalk = (x, top, w, lean, cls, leaves) => {
      const nodes = [0.22, 0.46, 0.7, 0.9].map(k => { const yy = 178 - (178 - top) * k, xx = x + lean * k; return `<path d="M${(xx - w / 2 - 1).toFixed(1)} ${yy.toFixed(1)}H${(xx + w / 2 + 1).toFixed(1)}" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/><path d="M${(xx - w / 2).toFixed(1)} ${(yy + 3).toFixed(1)}H${(xx + w / 2).toFixed(1)}" stroke="#5F9442" stroke-width="2" opacity=".6"/>`; }).join('');
      return `<g class="${cls}" style="transform-origin:${x}px 178px"><path d="M${x - w / 2} 178L${x - w / 2 + lean} ${top + 4}Q${x + lean} ${top - 4} ${x + w / 2 + lean} ${top + 4}L${x + w / 2} 178Z" fill="url(#vb-st)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M${x - w / 2 + 3} 172L${x - w / 2 + 3 + lean * 0.95} ${top + 10}" stroke="#F1F8D6" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>${nodes}${leaves}</g>`;
    };
    return `<defs>${lg('vb-st', [[0, '#D7EBA0'], [0.45, '#9CC965'], [1, '#5F9442']], 1, 0)}${lg('vb-g', [[0, '#B7DC8E'], [1, '#6AA65A']])}</defs>
      ${shadow(100, 184, 70)}
      ${stalk(62, 40, 14, -10, 'sway', leafP(52, 80, -62, 34, '#7DBA5A') + leafP(52, 82, -24, 28, '#4F8C3E') + leafP(56, 44, -30, 30, '#7DBA5A') + leafP(56, 46, 28, 26, '#4F8C3E'))}
      ${stalk(138, 54, 14, 10, 'sway2', leafP(148, 96, 64, 34, '#7DBA5A') + leafP(147, 98, 28, 28, '#4F8C3E') + leafP(146, 58, 34, 30, '#7DBA5A') + leafP(146, 60, -20, 24, '#4F8C3E'))}
      ${stalk(100, 18, 17, 2, 'sway3', leafP(101, 62, -56, 36, '#7DBA5A') + leafP(101, 64, 54, 32, '#4F8C3E') + leafP(102, 22, -26, 30, '#7DBA5A') + leafP(102, 22, 30, 28, '#4F8C3E'))}
      <path d="M26 182C56 170 144 170 174 182C150 188 50 188 26 182Z" fill="url(#vb-g)" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M44 178q3-10 9-13q-2 8 1 13M150 178q3-9 9-12q-2 8 0 12" fill="#4E8A44"/>
      ${star(30, 44, 7, '#FFE07A')}${star(176, 30, 6)}`;
  };

  const cave = () => `<defs>${rg('vc-r', [[0, '#E5DACB'], [0.55, '#BBA992'], [1, '#8C7660']], 0.36, 0.25, 0.9)}${rg('vc-in', [[0, '#3A2F4A'], [1, '#17121F']], 0.5, 0.8, 0.8)}${fur('vc')}${lg('vc-g', [[0, '#B7DC8E'], [1, '#6AA65A']])}</defs>
    ${shadow(100, 186, 86)}
    <path d="M12 178C14 120 44 56 100 50C156 44 188 116 190 178Z" fill="url(#vc-r)" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M54 66C72 54 92 50 110 52C96 58 84 60 70 72Z" fill="#fff" opacity=".9"/><path d="M118 52C140 54 158 66 168 80C154 72 140 66 122 62Z" fill="#fff" opacity=".8"/>
    <path d="M30 120q10-6 20 0M150 112q10-6 20 0M44 150q8-5 16 0M150 146q9-5 18 0" fill="none" stroke="#8C7660" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
    <path d="M58 178C58 128 76 98 100 98C124 98 142 128 142 178Z" fill="url(#vc-in)" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
    <g class="peek" style="transform-origin:100px 178px">
      <g opacity=".96">${head('vc', 100, 156, 0.5, 'open', { line: '#8F86A3' })}</g>
    </g>
    <path d="M58 178C58 166 60 158 64 150C80 160 120 160 136 150C140 158 142 166 142 178Z" fill="#17121F" opacity=".35"/>
    <path d="M6 180C40 168 160 168 196 180L196 188H6Z" fill="url(#vc-g)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 176q4-10 9-12q-2 8 1 12M164 176q3-9 9-12q-2 8 0 12M48 177q3-7 7-9q-1 6 1 9" fill="#4E8A44"/>
    <g><path d="M142 176C140 164 150 156 162 158C174 160 178 170 176 178Z" fill="#B9B3C2" stroke="${L}" stroke-width="2.6"/><path d="M150 164c4-3 9-4 13-3" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>`;

  const cubWord = () => `<defs>${fur('vu')}</defs>${shadow(100, 186, 50)}
    <g class="wob" style="transform-origin:100px 180px">${cub('vu', 100, 74, 1.05, { leaf: true })}</g>
    ${star(36, 40, 7)}${star(166, 54, 6, '#FFE07A')}${star(160, 128, 4)}`;

  const paw = () => `<defs>${fur('vp')}${lg('vp-st', [[0, '#D7EBA0'], [0.5, '#9CC965'], [1, '#5F9442']], 1, 0)}</defs>${shadow(100, 186, 50)}
    <g class="sway" style="transform-origin:100px 176px">
      <path d="M118 18L106 182" stroke="${L}" stroke-width="20" stroke-linecap="round"/><path d="M118 18L106 182" stroke="url(#vp-st)" stroke-width="14" stroke-linecap="round"/>
      <path d="M113 70h14M109 124h14" stroke="#5F9442" stroke-width="3" stroke-linecap="round"/>
      ${leafP(118, 26, -48, 30, '#7DBA5A')}${leafP(118, 26, 32, 26, '#4F8C3E')}
    </g>
    <g class="wave" style="transform-origin:96px 176px">
      <path d="M52 112C46 82 64 62 96 60C130 58 150 78 150 108C150 140 132 164 100 166C70 168 56 144 52 112Z" fill="url(#vpk)" stroke="${LD}" stroke-width="3.5"/>
      <path d="M66 80C74 70 86 66 98 66" fill="none" stroke="#7A7290" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="100" cy="128" rx="27" ry="23" fill="url(#vppad)"/>
      ${[[68, 96], [82, 82], [100, 78], [118, 82], [132, 96]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="9.5" fill="url(#vppad)"/><path d="M${x} ${y - 10}q2-7 0-11" fill="none" stroke="#EDE8F2" stroke-width="3" stroke-linecap="round"/>`).join('')}
      <ellipse cx="57" cy="126" rx="7.5" ry="11" transform="rotate(-20 57 126)" fill="url(#vppad)"/>
      <ellipse cx="92" cy="120" rx="8" ry="5" fill="#fff" opacity=".35"/>
    </g>
    ${star(40, 50, 7)}${star(166, 140, 5, '#FFE07A')}`;

  const furWord = () => {
    /* a curled-up panda asleep in the snow: soft scalloped fur outline, black shoulder band, ears, legs */
    let edge = 'M30 140';
    const bumps = [[34, 112], [46, 92], [64, 78], [86, 70], [110, 68], [132, 72], [152, 82], [168, 98], [176, 118], [176, 140]];
    let prev = [30, 140];
    bumps.forEach(([x, y]) => { const mx = (prev[0] + x) / 2, my = (prev[1] + y) / 2, nx = -(y - prev[1]), ny = x - prev[0], k = 0.22; edge += `Q${(mx + nx * k).toFixed(1)} ${(my + ny * k).toFixed(1)} ${x} ${y}`; prev = [x, y]; });
    edge += 'C178 162 156 176 104 176C56 176 30 166 30 140Z';
    const flake = (x, y, s, cls) => `<g class="${cls}" style="transform-origin:${x}px ${y}px"><g transform="translate(${x} ${y}) scale(${s})" stroke="#8DB9DE" stroke-width="2.6" stroke-linecap="round"><path d="M0-10V10M-8.7-5L8.7 5M-8.7 5L8.7-5"/><path d="M-3-8L0-5L3-8M-3 8L0 5L3 8" fill="none"/></g></g>`;
    return `<defs>${fur('vr')}</defs>${shadow(102, 182, 76)}
      <g class="breathe" style="transform-origin:100px 176px">
        <path d="${edge}" fill="url(#vrw)" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M92 96q8 6 16 0M120 92q8 6 16 0M142 108q8 6 16 0M110 124q8 6 16 0M138 134q8 6 16 0" fill="none" stroke="#D6D0DD" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M70 84C92 72 104 96 98 122C94 140 84 154 70 162C62 146 62 126 66 108Z" fill="url(#vrk)" stroke="${LD}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M128 172C134 152 152 144 170 150C180 160 176 174 164 178C152 180 138 178 128 172Z" fill="url(#vrk)" stroke="${LD}" stroke-width="3"/>
        <path d="M150 116C160 102 180 104 184 120C186 134 176 142 164 140C152 138 146 126 150 116Z" fill="url(#vrk)" stroke="${LD}" stroke-width="3"/>
        ${head('vr', 60, 136, 0.62, 'closed')}
        <ellipse cx="124" cy="80" rx="18" ry="7" transform="rotate(-10 124 80)" fill="#fff" opacity=".95"/>
      </g>
      ${flake(40, 40, 1, 'snow1')}${flake(100, 24, 0.8, 'snow2')}${flake(160, 42, 1.1, 'snow3')}${flake(132, 18, 0.6, 'snow2')}`;
  };

  const climb = () => `<defs>${fur('vl')}${lg('vl-t', [[0, '#A8784F'], [0.5, '#8D603E'], [1, '#5E3D27']], 1, 0)}${rg('vl-c', [[0, '#B5E08F'], [0.6, '#7DBA5A'], [1, '#4E8A44']], 0.38, 0.3, 0.85)}</defs>
    ${shadow(100, 186, 60)}
    <path d="M30 34C26 10 60 -2 82 10C96 -6 136 -4 146 16C176 14 190 44 172 60C160 72 40 74 30 56C20 50 22 40 30 34Z" fill="url(#vl-c)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="68" cy="22" rx="16" ry="7" transform="rotate(-15 68 22)" fill="#fff" opacity=".45"/>
    <path d="M84 186V50H116V186Z" fill="url(#vl-t)" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M94 60v24M106 98v20M92 132v26M108 150v22" stroke="#5E3D27" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <path d="M116 80C132 70 144 66 158 66" stroke="${L}" stroke-width="9" stroke-linecap="round"/><path d="M116 80C132 70 144 66 158 66" stroke="#8D603E" stroke-width="5" stroke-linecap="round"/>
    ${leafP(158, 66, 60, 22, '#7DBA5A')}
    <g class="climb">
      <ellipse cx="100" cy="132" rx="30" ry="34" fill="url(#vlw)" stroke="${L}" stroke-width="3"/>
      <ellipse cx="78" cy="152" rx="13" ry="18" transform="rotate(30 78 152)" fill="url(#vlk)" stroke="${LD}" stroke-width="2.6"/>
      <ellipse cx="122" cy="152" rx="13" ry="18" transform="rotate(-30 122 152)" fill="url(#vlk)" stroke="${LD}" stroke-width="2.6"/>
      <path d="M68 104C60 116 70 132 86 128L116 124C130 126 140 114 132 102C124 96 112 100 100 104C88 100 76 98 68 104Z" fill="url(#vlk)" stroke="${LD}" stroke-width="2.8" stroke-linejoin="round"/>
      ${head('vl', 100, 82, 0.64, 'open')}
    </g>
    ${star(170, 100, 6)}${star(30, 110, 5, '#FFE07A')}`;

  /* ── LIFE CYCLE BADGES ─────────────────────────────────────────── */
  const newborn = () => `<defs>${rg('l1-pink', [[0, '#FFF0EE'], [0.55, '#FFC9C4'], [1, '#EFA39F']], 0.4, 0.3, 0.85)}${rg('l1-ap', [[0, '#FF8A80'], [0.6, '#E5484D'], [1, '#B42A35']], 0.35, 0.3, 0.8)}${lg('l1-m', [[0, '#E9E4F2'], [1, '#B7AFC6']])}</defs>
    ${shadow(100, 186, 50)}
    <path d="M86 184L92 96H108L114 184Z" fill="url(#l1-m)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="100" cy="184" rx="32" ry="7" fill="url(#l1-m)" stroke="${L}" stroke-width="3"/>
    <g class="tilt" style="transform-origin:100px 92px">
      <path d="M26 92H174" stroke="${L}" stroke-width="7" stroke-linecap="round"/><path d="M26 92H174" stroke="#D9D3E6" stroke-width="3" stroke-linecap="round"/>
      <circle cx="100" cy="92" r="8" fill="#FFD45A" stroke="${L}" stroke-width="3"/>
      <g class="hang" style="transform-origin:46px 92px">
        <path d="M46 92L22 130M46 92L70 130" stroke="${L}" stroke-width="2.2"/>
        <path d="M14 128H78C76 142 64 148 46 148C28 148 16 142 14 128Z" fill="url(#l1-m)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
        <g transform="translate(46 116)">
          <path d="M-22 10C-24-6-12-16 2-16C16-16 24-6 22 8C20 16 12 18 0 18C-12 18-20 16-22 10Z" fill="url(#l1-pink)" stroke="${L}" stroke-width="2.8"/>
          <circle cx="-13" cy="-14" r="5" fill="url(#l1-pink)" stroke="${L}" stroke-width="2.2"/><circle cx="13" cy="-14" r="5" fill="url(#l1-pink)" stroke="${L}" stroke-width="2.2"/>
          <path d="M-12-2Q-8 1-4-2M4-2Q8 1 12-2" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/>
          <ellipse cx="0" cy="4" rx="2.6" ry="2" fill="#B98A92"/>
          <ellipse cx="-14" cy="6" rx="4" ry="2.6" fill="#FF8E9E" opacity=".6"/><ellipse cx="14" cy="6" rx="4" ry="2.6" fill="#FF8E9E" opacity=".6"/>
          <ellipse cx="-8" cy="-9" rx="6" ry="3" transform="rotate(-20 -8 -9)" fill="#fff" opacity=".7"/>
        </g>
      </g>
      <g class="hang" style="transform-origin:154px 92px">
        <path d="M154 92L130 130M154 92L178 130" stroke="${L}" stroke-width="2.2"/>
        <path d="M122 128H186C184 142 172 148 154 148C136 148 124 142 122 128Z" fill="url(#l1-m)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M154 108C142 98 130 104 132 116C134 126 144 132 154 128C164 132 174 126 176 116C178 104 166 98 154 108Z" fill="url(#l1-ap)" stroke="${L}" stroke-width="2.8"/>
        <path d="M154 108c0-6 2-10 6-13" fill="none" stroke="#6E4A32" stroke-width="3" stroke-linecap="round"/>
        <path d="M158 100c6-6 14-6 18-2c-6 5-12 5-18 2Z" fill="#7DBA5A" stroke="${L}" stroke-width="1.8"/>
        <ellipse cx="140" cy="112" rx="4" ry="7" transform="rotate(20 140 112)" fill="#fff" opacity=".55"/>
      </g>
    </g>
    ${star(100, 40, 9)}${star(60, 52, 5, '#FFE07A')}${star(142, 54, 6, '#FFE07A')}`;

  const month1 = () => `<defs>${fur('l2')}</defs>${shadow(100, 176, 70)}
    <g class="breathe" style="transform-origin:100px 170px">
      <ellipse cx="114" cy="138" rx="54" ry="32" fill="url(#l2w)" stroke="${L}" stroke-width="3.2"/>
      <path d="M86 112C96 106 112 106 122 110C116 124 104 134 90 136C84 128 82 120 86 112Z" fill="url(#l2k)"/>
      <ellipse cx="150" cy="160" rx="16" ry="11" fill="url(#l2k)" stroke="${LD}" stroke-width="2.6"/><ellipse cx="124" cy="164" rx="15" ry="10" fill="url(#l2k)" stroke="${LD}" stroke-width="2.6"/>
      <ellipse cx="80" cy="160" rx="16" ry="10" fill="url(#l2k)" stroke="${LD}" stroke-width="2.6"/>
      <circle cx="166" cy="134" r="9" fill="url(#l2w)" stroke="${L}" stroke-width="2.4"/>
      ${head('l2', 66, 122, 0.72, 'closed')}
    </g>
    <text class="zz" x="96" y="72" font-family="ui-rounded, system-ui, sans-serif" font-weight="900" font-size="26" fill="#6A5C9C">z</text>
    <text class="zz zz2" x="116" y="54" font-family="ui-rounded, system-ui, sans-serif" font-weight="900" font-size="18" fill="#6A5C9C">z</text>`;

  const eyesOpen = () => `<defs>${fur('l3')}</defs>${shadow(100, 184, 56)}
    <g class="wob" style="transform-origin:100px 176px">${cub('l3', 100, 82, 0.95, { mouth: 'o' })}</g>
    ${star(40, 50, 9)}${star(164, 44, 7, '#FFE07A')}${star(170, 96, 4)}${star(30, 96, 5, '#FFE07A')}`;

  const firstBamboo = () => `<defs>${fur('l4')}</defs>${shadow(100, 184, 56)}
    <g class="wob" style="transform-origin:100px 176px">${cub('l4', 100, 80, 1, { leaf: true, eyes: 'happy' })}</g>
    ${star(36, 56, 7)}${star(166, 50, 6, '#FFE07A')}`;

  const leavesMum = () => `<defs>${fur('l5')}${lg('l5-g', [[0, '#B7DC8E'], [1, '#6AA65A']])}</defs>
    ${shadow(100, 184, 60)}
    <path d="M14 182C40 168 160 168 186 182Z" fill="url(#l5-g)" stroke="${L}" stroke-width="2.6"/>
    <g>${cub('l5', 100, 82, 1, { wave: true, eyes: 'happy' })}</g>
    ${star(158, 48, 7)}${star(40, 60, 5, '#FFE07A')}`;

  /* ── BEHAVIOUR: swimming ───────────────────────────────────────── */
  const swim = () => `<defs>${fur('vs')}${lg('vs-wa', [[0, '#9FDCF5'], [1, '#3E9BC9']])}</defs>
    <g class="bob">
      <g class="paddle" style="transform-origin:76px 120px"><ellipse cx="64" cy="128" rx="14" ry="20" transform="rotate(40 64 128)" fill="url(#vsk)" stroke="${LD}" stroke-width="2.6"/></g>
      <g class="paddle2" style="transform-origin:124px 120px"><ellipse cx="136" cy="128" rx="14" ry="20" transform="rotate(-40 136 128)" fill="url(#vsk)" stroke="${LD}" stroke-width="2.6"/></g>
      <ellipse cx="100" cy="132" rx="38" ry="24" fill="url(#vsw)" stroke="${L}" stroke-width="3"/>
      ${head('vs', 100, 92, 0.78, 'happy')}
    </g>
    <path d="M14 132C30 124 48 140 66 132S106 124 126 132S166 140 186 130C194 146 192 166 176 176C140 194 60 194 24 176C8 166 6 146 14 132Z" fill="url(#vs-wa)" stroke="${L}" stroke-width="3" stroke-linejoin="round" opacity=".94"/>
    <path d="M22 150c10-4 20-4 30 0M120 160c12-4 24-4 36 0M60 176c10-3 20-3 30 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <g class="ripple" style="transform-origin:100px 134px"><ellipse cx="100" cy="134" rx="64" ry="9" fill="none" stroke="#fff" stroke-width="2.6" opacity=".8"/></g>
    <g fill="#9FDCF5" stroke="${L}" stroke-width="1.8"><path class="drop" d="M40 104c3 5 3 8 0 9c-3-1-3-4 0-9Z"/><path class="drop drop2" d="M164 98c3 5 3 8 0 9c-3-1-3-4 0-9Z"/></g>`;

  const css = `.art .wob{animation:a-wob 2.6s ease-in-out infinite}.art .sway{animation:a-sway 3.4s ease-in-out infinite}.art .sway2{animation:a-sway 3s -1s ease-in-out infinite}.art .sway3{animation:a-sway 3.8s -2s ease-in-out infinite}
    .art .tw{animation:a-tw 1.8s ease-in-out infinite alternate}.art .drift{animation:a-drift 5s ease-in-out infinite alternate}.art .peek{animation:a-peek 3.2s ease-in-out infinite}
    .art .wave{animation:a-wave 2.4s ease-in-out infinite}.art .breathe{animation:a-breathe 2.8s ease-in-out infinite}.art .climb{animation:a-climb 2.4s ease-in-out infinite}
    .art .snow1{animation:a-snow 3.2s linear infinite}.art .snow2{animation:a-snow 3.8s -1.4s linear infinite}.art .snow3{animation:a-snow 3.5s -2.3s linear infinite}
    .art .tilt{animation:a-tilt 3s ease-in-out infinite}.art .hang{animation:a-hang 3s ease-in-out infinite}.art .wavearm{animation:a-arm .9s ease-in-out infinite alternate}.art .zz{animation:a-zz 2.6s ease-in-out infinite}.art .zz2{animation-delay:-1.3s}
    .art .bob{animation:a-bob 2.2s ease-in-out infinite}.art .paddle{animation:a-pad .7s ease-in-out infinite alternate}.art .paddle2{animation:a-pad2 .7s ease-in-out infinite alternate}
    .art .ripple{animation:a-ripple 2.2s ease-out infinite}.art .drop{animation:a-drop 1.6s ease-in infinite}.art .drop2{animation-delay:-.8s}
    @keyframes a-wob{0%,100%{rotate:-4deg}50%{rotate:4deg}}@keyframes a-sway{0%,100%{rotate:-2.5deg}50%{rotate:2.5deg}}
    @keyframes a-tw{from{scale:.6;opacity:.5}to{scale:1.1;opacity:1}}@keyframes a-drift{from{translate:-10px 0}to{translate:12px 0}}
    @keyframes a-peek{0%,100%{translate:0 4px}40%,70%{translate:0 -3px}}@keyframes a-wave{0%,100%{rotate:-6deg}50%{rotate:6deg}}
    @keyframes a-breathe{0%,100%{scale:1 1}50%{scale:1.02 1.04}}@keyframes a-climb{0%,100%{translate:0 10px}50%{translate:0 -6px}}
    @keyframes a-snow{0%{translate:0 -20px;opacity:0}15%{opacity:1}85%{opacity:1}100%{translate:6px 60px;opacity:0}}
    @keyframes a-tilt{0%,100%{rotate:-3deg}50%{rotate:3deg}}@keyframes a-hang{0%,100%{rotate:3deg}50%{rotate:-3deg}}@keyframes a-arm{from{rotate:-14deg}to{rotate:16deg}}@keyframes a-zz{0%{translate:0 8px;opacity:0}30%{opacity:1}100%{translate:10px -14px;opacity:0}}
    @keyframes a-bob{0%,100%{translate:0 0}50%{translate:0 6px}}@keyframes a-pad{from{rotate:-14deg}to{rotate:12deg}}@keyframes a-pad2{from{rotate:14deg}to{rotate:-12deg}}
    @keyframes a-ripple{from{scale:.7;opacity:1}to{scale:1.25;opacity:0}}@keyframes a-drop{0%{translate:0 0;opacity:0}20%{opacity:1}100%{translate:0 26px;opacity:0}}
    @media (prefers-reduced-motion: reduce){.art *{animation:none!important}}`;

  const svg = (fn, label) => `<svg class="art" viewBox="0 0 200 200" role="img" aria-label="${label}">${fn()}</svg>`;
  window.PandaArtwork = {
    vocab: { mountain, forest, bamboo, cave, cub: cubWord, paw, fur: furWord, climb },
    life: [newborn, month1, eyesOpen, firstBamboo, leavesMum],
    swim, climb, svg, css,
  };
  /* inject the idle-motion CSS once, and fill every <span data-art="name"> placeholder */
  function boot() {
    if (!document.getElementById('art-css')) { const st = document.createElement('style'); st.id = 'art-css'; st.textContent = css; document.head.appendChild(st); }
    document.querySelectorAll('[data-art]').forEach(el => {
      const k = el.dataset.art, fn = window.PandaArtwork.vocab[k] || window.PandaArtwork[k];
      if (fn && !el.firstElementChild) el.innerHTML = svg(fn, el.dataset.label || k);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.PandaArtwork.boot = boot;
})();
