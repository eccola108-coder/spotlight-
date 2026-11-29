/* art.js */
/* Art — hand-drawn SVG illustrations in the same style as the chubby-panda and chubby-cockatiel rigs
   (outline #57546A, radial-gradient fur and feathers, white highlights, glinting eyes, blush, soft ground shadow).
   Every function returns the inside of a <svg viewBox="0 0 200 200">. Gradient ids are prefixed per picture.
   Fill any <span data-art="name" data-label="…"></span> placeholder; names are listed in ReflexArt.all.
   Panda head/cub helpers come from the Pandas deck (motion-kit); cockatiel, cat, mirror and props are new. */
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


  /* the mascots themselves (PandaArt / CockatielArt from js/characters), nested into a 200 × 200 picture.
     k = scale from the mascot frame (500 × 640) to picture units */
  let nid = 0;
  const uid = p => `${p}m${++nid}`;
  const nest = (svg, x, y, k) => svg.replace('<svg ', `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(500 * k).toFixed(1)}" height="${(640 * k).toFixed(1)}" overflow="visible" `);

  /* a small panda head in the rig's style. eyes: open | closed | happy */
  function head(p, cx, cy, s, eyes = 'open', o = {}) {
    const k = 48 * s / 184;
    return nest(PandaArt.build({ id: uid(p), eyes, morph: o.morph || 'normal', mouth: o.mouth === 'o' ? 'open' : undefined, hide: ['body', 'armL', 'armR', 'feet', 'shadow', 'bow'] }), cx - 250 * k, cy - 228 * k, k);
  }

  /* a sitting cub: body + limbs + head. o.leaf: bamboo sprig in its paws, o.wave: right arm up (animated) */
  function cub(p, cx, cy, s, o = {}) {
    const k = 48 * s / 184;
    const pose = o.wave ? { armR: 'rotate(-150 350 368)' } : {};
    return nest(PandaArt.build({ id: uid(p), eyes: o.eyes || 'open', morph: o.morph || 'normal', mirror: !!o.mirror, pose, hide: o.shadow === false ? ['shadow'] : [] }), cx - 250 * k, cy - 228 * k, k);
  }

  /* ── VOCABULARY ─────────────────────────────────────────────────── */

  /* ══════════ NEW FOR "REFLEXIVE PRONOUNS" ══════════ */
  const BIRD = {
    grey: { body: ['#C4C6CF', '#9294A0', '#686A78'], wing: ['#A3A5B0', '#7E808D', '#5B5D6B'], eye: '#140F18', line: L },
    lutino: { body: ['#FFFDF2', '#FFF1C9', '#EBCF8C'], wing: ['#FFF6D9', '#F4DE9E', '#D9B868'], eye: '#7A1424', line: '#9C7A3E' },
  };
  const birdDefs = (p, m) => {
    const B = BIRD[m];
    return rg(p + 'bf', [[0, '#FFF6B8'], [0.55, '#FFDC4E'], [1, '#F0B52A']], 0.38, 0.3, 0.85) +
      rg(p + 'bb', [[0, B.body[0]], [0.55, B.body[1]], [1, B.body[2]]], 0.36, 0.25, 0.95) +
      lg(p + 'bw', [[0, B.wing[0]], [0.5, B.wing[1]], [1, B.wing[2]]]) +
      rg(p + 'bc', [[0, '#FFB07A'], [0.55, '#FF7A35'], [1, '#FF7A35', 0]], 0.5, 0.5, 0.5) +
      lg(p + 'bk', [[0, '#F4E3E1'], [1, '#B9A3A6']]);
  };
  const crestF = (x, y, rot, len, w, fill, line) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M${-w} 0C${-w * 1.3} ${-len * 0.5} ${-w * 0.6} ${-len * 0.86} ${w * 1.6} ${-len}C${w * 0.5} ${-len * 0.74} ${w * 1.2} ${-len * 0.4} ${w} 0Z" fill="${fill}" stroke="${line}" stroke-width="2.2" stroke-linejoin="round"/><path d="M0 -2C${-w * 0.3} ${-len * 0.5} ${0} ${-len * 0.8} ${w * 1.2} ${-len * 0.95}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".5"/></g>`;
  /* cockatiel head (and shoulders). m: grey (Chris, he) | lutino (Kiki, she). o.bow, o.eyes (open|happy), o.noBody */
  function birdHead(p, cx, cy, s, m = 'grey', o = {}) {
    const k = 36 * s / 142;
    return nest(CockatielArt.build({ id: uid(p), morph: m === 'lutino' ? 'lutino' : 'normal', bow: !!o.bow, eyes: o.eyes || 'open', perch: 'none', hide: ['body', 'wingL', 'wingR', 'feet', 'tail', 'shadow'] }), cx - 250 * k, cy - 236 * k, k);
  }
  /* a whole sitting cockatiel (small), wings folded */
  function bird(p, cx, cy, s, m = 'grey', o = {}) {
    const k = 36 * s / 142;
    const pose = o.wave ? { wingR: 'rotate(-80 352 352)' } : {};
    return nest(CockatielArt.build({ id: uid(p), morph: m === 'lutino' ? 'lutino' : 'normal', bow: !!o.bow, eyes: o.eyes || 'open', perch: 'none', pose, hide: o.shadow === false ? ['shadow'] : [] }), cx - 250 * k, cy - 236 * k, k);
  }
  const birdChris = () => `<defs>${birdDefs('ch', 'grey')}</defs>${shadow(100, 188, 46)}${bird('ch', 100, 82, 0.88, 'grey')}`;
  const birdKiki = () => `<defs>${birdDefs('kk', 'lutino')}</defs>${shadow(100, 188, 46)}${bird('kk', 100, 82, 0.88, 'lutino', { bow: true })}`;

  /* hand mirror: frame, glass with glare, heart on top */
  const handMirror = (p, x, y, s, rot = 0, o = {}) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
      <path d="M0 40L0 88" stroke="${L}" stroke-width="15" stroke-linecap="round"/><path d="M0 40L0 88" stroke="#F7B6CB" stroke-width="9" stroke-linecap="round"/>
      <circle r="40" fill="url(#${p}mf)" stroke="${L}" stroke-width="3.4"/>
      <circle r="31" fill="url(#${p}mg)" stroke="#C9668F" stroke-width="2.4"/>
      <path d="M-26 6L4-24L12-17L-18 13ZM-12 22L18-8L22-3L-8 26Z" fill="#fff" opacity=".7" class="glint"/>
      ${o.face || ''}
      <path d="M0-44c-5-7-14-4-12 3c1 5 12 11 12 11s11-6 12-11c2-7-7-10-12-3Z" fill="#FF6F96" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>
    </g>`;
  const mirrorDefs = p => rg(p + 'mg', [[0, '#FFFFFF'], [0.45, '#CFEFFF'], [1, '#7CC3EA']], 0.35, 0.3, 0.9) + lg(p + 'mf', [[0, '#FFE3EC'], [0.5, '#F7B6CB'], [1, '#C9668F']], 1, 1);

  /* cat (it): a cream-and-ginger kitten washing its paw */
  function cat(p, cx, cy, s, o = {}) {
    const k = `url(#${p}ct)`, by = cy + 56 * s;
    return `<g>
      <path class="tailw" style="transform-origin:${cx + 30 * s}px ${by + 30 * s}px" d="M${cx + 30 * s} ${by + 34 * s}C${cx + 70 * s} ${by + 40 * s} ${cx + 78 * s} ${by + 4 * s} ${cx + 66 * s} ${by - 20 * s}C${cx + 62 * s} ${by - 28 * s} ${cx + 52 * s} ${by - 24 * s} ${cx + 56 * s} ${by - 16 * s}C${cx + 64 * s} ${by + 2 * s} ${cx + 58 * s} ${by + 22 * s} ${cx + 28 * s} ${by + 22 * s}Z" fill="${k}" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
      <ellipse cx="${cx}" cy="${by}" rx="${38 * s}" ry="${40 * s}" fill="${k}" stroke="${L}" stroke-width="2.8"/>
      <ellipse cx="${cx}" cy="${by + 8 * s}" rx="${22 * s}" ry="${28 * s}" fill="#FFF4E6"/>
      <path d="M${cx - 34 * s} ${by - 6 * s}q8 4 12 0M${cx + 34 * s} ${by - 6 * s}q-8 4-12 0M${cx - 36 * s} ${by + 8 * s}q8 4 12 0" stroke="#D9772E" stroke-width="${3.4 * s}" stroke-linecap="round" fill="none"/>
      <ellipse cx="${cx - 18 * s}" cy="${by + 36 * s}" rx="${13 * s}" ry="${8 * s}" fill="#FFF4E6" stroke="${L}" stroke-width="2.4"/><ellipse cx="${cx + 18 * s}" cy="${by + 36 * s}" rx="${13 * s}" ry="${8 * s}" fill="#FFF4E6" stroke="${L}" stroke-width="2.4"/>
      <path d="M${cx - 34 * s} ${cy - 18 * s}L${cx - 38 * s} ${cy - 58 * s}L${cx - 10 * s} ${cy - 36 * s}Z" fill="${k}" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><path d="M${cx - 32 * s} ${cy - 28 * s}L${cx - 34 * s} ${cy - 48 * s}L${cx - 18 * s} ${cy - 36 * s}Z" fill="#FFB3C4"/>
      <path d="M${cx + 34 * s} ${cy - 18 * s}L${cx + 38 * s} ${cy - 58 * s}L${cx + 10 * s} ${cy - 36 * s}Z" fill="${k}" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><path d="M${cx + 32 * s} ${cy - 28 * s}L${cx + 34 * s} ${cy - 48 * s}L${cx + 18 * s} ${cy - 36 * s}Z" fill="#FFB3C4"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${44 * s}" ry="${38 * s}" fill="${k}" stroke="${L}" stroke-width="2.8"/>
      <path d="M${cx - 8 * s} ${cy - 37 * s}l3 ${12 * s}M${cx} ${cy - 38 * s}v${13 * s}M${cx + 8 * s} ${cy - 37 * s}l-3 ${12 * s}" stroke="#D9772E" stroke-width="${3.2 * s}" stroke-linecap="round"/>
      <ellipse cx="${cx}" cy="${cy + 14 * s}" rx="${20 * s}" ry="${14 * s}" fill="#FFF4E6"/>
      <ellipse cx="${cx - 16 * s}" cy="${cy - 22 * s}" rx="${11 * s}" ry="${5 * s}" transform="rotate(-22 ${cx - 16 * s} ${cy - 22 * s})" fill="#fff" opacity=".6"/>
      ${o.lick
        ? `<path d="M${cx - 22 * s} ${cy}Q${cx - 15 * s} ${cy - 6 * s} ${cx - 8 * s} ${cy}M${cx + 8 * s} ${cy}Q${cx + 15 * s} ${cy - 6 * s} ${cx + 22 * s} ${cy}" fill="none" stroke="${LD}" stroke-width="${2.6 * s}" stroke-linecap="round"/>`
        : `<ellipse cx="${cx - 15 * s}" cy="${cy - 2 * s}" rx="${6 * s}" ry="${7.4 * s}" fill="#2B2B1F"/><ellipse cx="${cx + 15 * s}" cy="${cy - 2 * s}" rx="${6 * s}" ry="${7.4 * s}" fill="#2B2B1F"/><circle cx="${cx - 17 * s}" cy="${cy - 5 * s}" r="${2.3 * s}" fill="#fff"/><circle cx="${cx + 13 * s}" cy="${cy - 5 * s}" r="${2.3 * s}" fill="#fff"/>`}
      <path d="M${cx - 4 * s} ${cy + 8 * s}h${8 * s}l${-4 * s} ${5 * s}Z" fill="#FF7F98" stroke="${LD}" stroke-width="1.4" stroke-linejoin="round"/>
      <ellipse cx="${cx - 28 * s}" cy="${cy + 12 * s}" rx="${7 * s}" ry="${4.4 * s}" fill="#FF97AE" opacity=".8"/><ellipse cx="${cx + 28 * s}" cy="${cy + 12 * s}" rx="${7 * s}" ry="${4.4 * s}" fill="#FF97AE" opacity=".8"/>
      <path d="M${cx - 30 * s} ${cy + 6 * s}l-16 -3M${cx - 30 * s} ${cy + 11 * s}l-16 3M${cx + 30 * s} ${cy + 6 * s}l16 -3M${cx + 30 * s} ${cy + 11 * s}l16 3" stroke="${L}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
      ${o.lick
        ? `<g class="lick" style="transform-origin:${cx + 22 * s}px ${by - 4 * s}px"><path d="M${cx + 20 * s} ${by - 2 * s}C${cx + 26 * s} ${by - 22 * s} ${cx + 22 * s} ${cy + 26 * s} ${cx + 12 * s} ${cy + 22 * s}C${cx + 4 * s} ${cy + 20 * s} ${cx + 2 * s} ${cy + 30 * s} ${cx + 8 * s} ${cy + 36 * s}C${cx + 8 * s} ${by - 14 * s} ${cx + 8 * s} ${by - 4 * s} ${cx + 20 * s} ${by - 2 * s}Z" fill="${k}" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="${cx + 8 * s}" cy="${cy + 27 * s}" rx="${8 * s}" ry="${7 * s}" fill="#FFF4E6" stroke="${L}" stroke-width="2.2"/></g>
           <path class="tongue" d="M${cx - 3 * s} ${cy + 16 * s}q${3 * s} ${9 * s} ${7 * s} ${3 * s}" fill="#FF7F98" stroke="${LD}" stroke-width="1.6"/>`
        : `<path d="M${cx - 6 * s} ${cy + 16 * s}q${3 * s} ${4 * s} ${6 * s} 0q${3 * s} ${4 * s} ${6 * s} 0" fill="none" stroke="${LD}" stroke-width="${2 * s}" stroke-linecap="round"/>`}
    </g>`;
  }
  const catDefs = p => rg(p + 'ct', [[0, '#FFE0B8'], [0.55, '#FFB36B'], [1, '#E58A3A']], 0.36, 0.26, 0.95);
  const catWash = () => `<defs>${catDefs('cw')}</defs>${shadow(100, 190, 56)}${cat('cw', 92, 66, 1, { lick: true })}
      <g fill="#BFE8FF" stroke="${L}" stroke-width="1.6"><circle class="bub" cx="150" cy="62" r="8"/><circle class="bub bub2" cx="166" cy="86" r="5"/><circle class="bub bub3" cx="140" cy="40" r="4"/></g>${star(46, 30, 7, '#FFC93C')}`;

  /* ── table avatars (viewBox 200) ── */
  const avI = () => `<defs>${fur('aI')}</defs>${head('aI', 100, 108, 1.45, 'happy')}`;
  const avYou = () => `<defs>${mirrorDefs('aY')}</defs>${handMirror('aY', 100, 86, 1.25, -12, { face: `<text x="0" y="13" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="34" fill="#2B5F86">?</text>` })}${star(158, 40, 9)}`;
  const avHe = () => `${birdHead('aH', 100, 126, 1.55, 'grey')}`;
  const avShe = () => `${birdHead('aS', 100, 126, 1.55, 'lutino', { bow: true })}`;
  const avIt = () => `<defs>${catDefs('aT')}</defs><g>${cat('aT', 100, 78, 1.05).replace(/<path class="tailw"[^>]*\/>/, '')}</g>`;
  const avWe = () => `<defs>${fur('aW')}${birdDefs('aW', 'lutino')}</defs>${birdHead('aW', 140, 104, 1.25, 'lutino', { bow: true, eyes: 'happy' })}${head('aW', 66, 116, 1.15, 'happy')}`;
  const avYous = () => `<defs>${mirrorDefs('aZ')}</defs>${handMirror('aZ', 70, 92, 0.95, -18)}${handMirror('aZ', 132, 92, 0.95, 16)}`;
  const avThey = () => `<defs>${birdDefs('aR', 'grey')}${catDefs('aR')}</defs><g transform="translate(-10 36) scale(.85)">${cat('aR', 92, 70, 1).replace(/<path class="tailw"[^>]*\/>/, '')}</g>${birdHead('aR', 142, 108, 1.2, 'grey')}`;

  /* ── example scenes ── */
  const kikiMirror = () => `<defs>${birdDefs('km', 'lutino')}${mirrorDefs('km')}${lg('km-st', [[0, '#C49167'], [1, '#8D603E']])}</defs>${shadow(100, 190, 76)}
      <g transform="translate(146 70)"><rect x="-8" y="40" width="16" height="74" rx="6" fill="url(#km-st)" stroke="${L}" stroke-width="2.4"/><path d="M-26 116h52" stroke="${L}" stroke-width="10" stroke-linecap="round"/><path d="M-26 116h52" stroke="#C49167" stroke-width="5" stroke-linecap="round"/>
      <ellipse rx="40" ry="50" fill="url(#km-mf)" stroke="${L}" stroke-width="3.2"/><ellipse rx="31" ry="41" fill="url(#km-mg)" stroke="#C9668F" stroke-width="2.2"/>
      <g opacity=".55" transform="translate(6 -4) scale(-.42 .42)">${birdHead('km', 0, 0, 1, 'lutino', { bow: true, noBody: true })}</g>
      <path class="glint" d="M-24 4L6-28L12-22L-18 10Z" fill="#fff" opacity=".65"/></g>
      ${bird('km', 64, 80, 0.86, 'lutino', { bow: true })}`;
  const theyParty = () => `${shadow(100, 190, 80)}
      <g class="hop">${cub('tp', 58, 96, 0.74, { eyes: 'happy', wave: true, morph: 'party', shadow: false })}</g>
      <g class="hop hop2">${cub('tq', 142, 96, 0.74, { eyes: 'happy', wave: true, morph: 'party', shadow: false })}</g>
      <g><rect class="conf" x="98" y="22" width="7" height="12" rx="2" fill="#FFC93C"/><rect class="conf conf2" x="20" y="40" width="7" height="12" rx="2" fill="#FF6B8B"/><rect class="conf conf3" x="176" y="44" width="7" height="12" rx="2" fill="#4CC3A5"/></g>`;

  /* ── Bao's morning (timeline badges) ── */
  const alarm = () => `<defs>${rg('al-r', [[0, '#FFB4A6'], [0.5, '#E5484D'], [1, '#A92F3A']], 0.35, 0.3, 0.9)}${rg('al-f', [[0, '#FFFFFF'], [1, '#EDE6F5']])}</defs>${shadow(100, 176, 52)}
      <g class="ring" style="transform-origin:100px 104px">
      <path d="M62 164l-12 14M138 164l12 14" stroke="${L}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="62" cy="50" r="18" fill="url(#al-r)" stroke="${L}" stroke-width="3"/><circle cx="138" cy="50" r="18" fill="url(#al-r)" stroke="${L}" stroke-width="3"/>
      <circle cx="100" cy="106" r="60" fill="url(#al-r)" stroke="${L}" stroke-width="3.4"/><circle cx="100" cy="106" r="46" fill="url(#al-f)" stroke="${L}" stroke-width="2.6"/>
      <path d="M100 106V78M100 106l18 10" stroke="${LD}" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="106" r="5" fill="${LD}"/>
      <g fill="${L}"><circle cx="100" cy="68" r="3"/><circle cx="138" cy="106" r="3"/><circle cx="100" cy="144" r="3"/><circle cx="62" cy="106" r="3"/></g>
      <ellipse cx="78" cy="66" rx="12" ry="6" transform="rotate(-30 78 66)" fill="#fff" opacity=".55"/></g>
      <path class="tw" d="M24 74l-14-6M22 96H6M168 74l14-6M172 96h16" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/>`;
  const washed = () => `<defs>${fur('wa')}${rg('wa-b', [[0, '#FFFFFF'], [0.6, '#E6F7FF'], [1, '#9FD8F5']], 0.35, 0.3, 0.85)}</defs>
      ${head('wa', 100, 110, 1.5, 'closed')}
      <g fill="url(#wa-b)" stroke="${L}" stroke-width="2"><circle class="bub" cx="44" cy="62" r="16"/><circle class="bub bub2" cx="70" cy="40" r="11"/><circle class="bub bub3" cx="150" cy="54" r="14"/><circle class="bub" cx="164" cy="150" r="10"/><circle class="bub bub2" cx="40" cy="150" r="12"/></g>
      <g fill="#9FDCF5" stroke="${L}" stroke-width="1.6"><path class="drop" d="M128 32c4 7 4 11 0 12c-4-1-4-5 0-12Z"/><path class="drop drop2" d="M100 22c4 7 4 11 0 12c-4-1-4-5 0-12Z"/></g>`;
  const dressed = () => `<defs>${lg('dr-t', [[0, '#8FD3FF'], [1, '#3E9BC9']])}</defs>${shadow(100, 186, 60)}
      <g class="sway" style="transform-origin:100px 26px">
      <path d="M100 26c0-12 16-12 16-2c0 8-16 8-16 18" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/>
      <path d="M100 44L44 72h112Z" fill="none" stroke="#A8784F" stroke-width="6" stroke-linejoin="round"/>
      <path d="M72 66C80 78 120 78 128 66L162 82L176 116L150 124L146 106V176H54V106L50 124L24 116L38 82Z" fill="url(#dr-t)" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M54 120H146M54 146H146" stroke="#fff" stroke-width="9" opacity=".75"/>
      <path d="M72 66C80 82 120 82 128 66" fill="none" stroke="${L}" stroke-width="3"/>
      <path d="M62 100V164" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/></g>`;
  const towel = () => `<defs>${fur('tw')}${lg('tw-t', [[0, '#FFC0D3'], [1, '#F06A95']], 1, 1)}</defs>
      ${head('tw', 100, 116, 1.5, 'happy')}
      <path d="M38 96C30 50 66 22 100 22C134 22 170 50 162 96C150 74 128 64 100 64C72 64 50 74 38 96Z" fill="url(#tw-t)" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M150 80C170 92 178 124 168 150L150 146C158 124 156 104 144 90Z" fill="url(#tw-t)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M56 70C70 58 92 52 112 54" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
      <path d="M44 86C60 70 80 62 100 62C120 62 140 70 156 86" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".8"/>
      ${star(30, 40, 8)}${star(176, 30, 6, '#FF8FB1')}`;

  /* ── useful phrases ── */
  const cake = () => `<defs>${lg('ck-s', [[0, '#FFF3D6'], [1, '#F2C98A']])}${lg('ck-c', [[0, '#FFE3EC'], [1, '#F7A6C2']])}${rg('ck-b', [[0, '#FF8A80'], [0.6, '#E5484D'], [1, '#B42A35']], 0.35, 0.3, 0.8)}</defs>${shadow(100, 182, 70)}
      <path d="M30 120L160 92L170 160L36 176Z" fill="url(#ck-s)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M33 140L166 118M34 158L168 140" stroke="#E5484D" stroke-width="7" opacity=".75"/>
      <path d="M30 120L160 92C166 100 162 106 152 108C148 118 138 114 136 110C128 122 116 118 114 112C104 124 90 122 90 116C80 128 64 126 64 120C52 132 36 130 30 120Z" fill="url(#ck-c)" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
      <g class="bob"><circle cx="112" cy="78" r="16" fill="url(#ck-b)" stroke="${L}" stroke-width="2.6"/><path d="M110 62c4-8 12-8 16-4" fill="none" stroke="#4F8C3E" stroke-width="4" stroke-linecap="round"/><g fill="#FFE08A"><circle cx="106" cy="74" r="1.6"/><circle cx="116" cy="82" r="1.6"/><circle cx="112" cy="72" r="1.4"/></g></g>`;
  const balloons = () => `<defs>${rg('bl-1', [[0, '#FFD2DD'], [0.55, '#FF6F96'], [1, '#D63F72']], 0.35, 0.3, 0.9)}${rg('bl-2', [[0, '#D6F3FF'], [0.55, '#59B7EA'], [1, '#2E7FB8']], 0.35, 0.3, 0.9)}${rg('bl-3', [[0, '#FFF3B8'], [0.55, '#FFC93C'], [1, '#E09A12']], 0.35, 0.3, 0.9)}</defs>
      <path d="M62 104C70 136 92 150 100 186M138 100C130 136 108 150 100 186M100 92V186" fill="none" stroke="${L}" stroke-width="2" opacity=".7"/>
      <g class="sway"><ellipse cx="60" cy="72" rx="30" ry="36" fill="url(#bl-1)" stroke="${L}" stroke-width="3"/><path d="M56 106l4 6l4-6Z" fill="#D63F72" stroke="${L}" stroke-width="2"/><ellipse cx="50" cy="56" rx="7" ry="11" transform="rotate(-20 50 56)" fill="#fff" opacity=".6"/></g>
      <g class="sway2"><ellipse cx="140" cy="68" rx="30" ry="36" fill="url(#bl-2)" stroke="${L}" stroke-width="3"/><path d="M136 102l4 6l4-6Z" fill="#2E7FB8" stroke="${L}" stroke-width="2"/><ellipse cx="130" cy="52" rx="7" ry="11" transform="rotate(-20 130 52)" fill="#fff" opacity=".6"/></g>
      <g class="sway3"><ellipse cx="100" cy="52" rx="30" ry="36" fill="url(#bl-3)" stroke="${L}" stroke-width="3"/><path d="M96 86l4 6l4-6Z" fill="#E09A12" stroke="${L}" stroke-width="2"/><ellipse cx="90" cy="36" rx="7" ry="11" transform="rotate(-20 90 36)" fill="#fff" opacity=".6"/></g>
      <g><rect class="conf" x="20" y="130" width="7" height="12" rx="2" fill="#FFC93C"/><rect class="conf conf2" x="170" y="140" width="7" height="12" rx="2" fill="#FF6B8B"/><rect class="conf conf3" x="40" y="164" width="7" height="12" rx="2" fill="#4CC3A5"/></g>`;
  const tea = () => `<defs>${lg('te-c', [[0, '#FFFFFF'], [1, '#D6D0E8']])}${lg('te-t', [[0, '#D99A5B'], [1, '#9C5F2B']])}</defs>${shadow(100, 184, 62)}
      <path d="M140 110c26-6 34 34 4 40" fill="none" stroke="${L}" stroke-width="12" stroke-linecap="round"/><path d="M140 110c26-6 34 34 4 40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      <path d="M46 92H154L146 162C144 174 134 180 122 180H78C66 180 56 174 54 162Z" fill="url(#te-c)" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
      <ellipse cx="100" cy="92" rx="54" ry="12" fill="url(#te-t)" stroke="${L}" stroke-width="3"/>
      <path d="M100 150c-12-9-17-17-10-22c4-3 8-1 10 3c2-4 6-6 10-3c7 5 2 13-10 22Z" fill="#FF6F96" stroke="${L}" stroke-width="2.2"/>
      <g fill="none" stroke="#B9AFCF" stroke-width="5" stroke-linecap="round" opacity=".85"><path class="steam" d="M80 70c-8-10 8-16 0-28"/><path class="steam steam2" d="M100 66c-8-10 8-16 0-30"/><path class="steam" d="M120 70c-8-10 8-16 0-28"/></g>`;
  const blocks = () => `<defs>${lg('bk-1', [[0, '#FFB4A6'], [1, '#E5484D']])}${lg('bk-2', [[0, '#9FE0C8'], [1, '#13826A']])}${lg('bk-3', [[0, '#B5DFFF'], [1, '#3E7CB1']])}${lg('bk-4', [[0, '#FFE58A'], [1, '#E1A21A']])}</defs>${shadow(100, 184, 66)}
      <rect x="44" y="134" width="50" height="46" rx="8" fill="url(#bk-1)" stroke="${L}" stroke-width="3"/><rect x="104" y="134" width="50" height="46" rx="8" fill="url(#bk-3)" stroke="${L}" stroke-width="3"/>
      <rect x="74" y="88" width="50" height="46" rx="8" fill="url(#bk-2)" stroke="${L}" stroke-width="3" transform="rotate(-3 99 111)"/>
      <rect x="78" y="44" width="44" height="44" rx="8" fill="url(#bk-4)" stroke="${L}" stroke-width="3" transform="rotate(4 100 66)"/>
      <text x="69" y="168" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="28" fill="#fff">A</text><text x="129" y="168" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="28" fill="#fff">B</text><text x="99" y="122" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="28" fill="#fff">C</text>
      ${star(100, 26, 16, '#FFC93C', 'tw')}${star(150, 60, 7, '#FF8FB1')}${star(48, 80, 6, '#4CC3A5')}`;
  const pandaMirror = () => `${cub('pm', 92, 78, 0.92, { mirror: true })}${star(176, 30, 7)}`;

  /* small loops inside the pictures run only while a card is being spoken (.speaking) or is marked .live:
     each one repaints its SVG, which is cheap for one picture but adds up on an iPad if every card does it */
  const css = `:is(.speaking,.live) .art .wob{animation:a-wob 2.6s ease-in-out infinite}:is(.speaking,.live) .art .sway{animation:a-sway 3.4s ease-in-out infinite}:is(.speaking,.live) .art .sway2{animation:a-sway 3s -1s ease-in-out infinite}:is(.speaking,.live) .art .sway3{animation:a-sway 3.8s -2s ease-in-out infinite}
    :is(.speaking,.live) .art .tw{animation:a-tw 1.8s ease-in-out infinite alternate}:is(.speaking,.live) .art .drift{animation:a-drift 5s ease-in-out infinite alternate}:is(.speaking,.live) .art .peek{animation:a-peek 3.2s ease-in-out infinite}
    :is(.speaking,.live) .art .wave{animation:a-wave 2.4s ease-in-out infinite}:is(.speaking,.live) .art .breathe{animation:a-breathe 2.8s ease-in-out infinite}:is(.speaking,.live) .art .climb{animation:a-climb 2.4s ease-in-out infinite}
    :is(.speaking,.live) .art .snow1{animation:a-snow 3.2s linear infinite}:is(.speaking,.live) .art .snow2{animation:a-snow 3.8s -1.4s linear infinite}:is(.speaking,.live) .art .snow3{animation:a-snow 3.5s -2.3s linear infinite}
    :is(.speaking,.live) .art .tilt{animation:a-tilt 3s ease-in-out infinite}:is(.speaking,.live) .art .hang{animation:a-hang 3s ease-in-out infinite}:is(.speaking,.live) .art .wavearm{animation:a-arm .9s ease-in-out infinite alternate}:is(.speaking,.live) .art .zz{animation:a-zz 2.6s ease-in-out infinite}:is(.speaking,.live) .art .zz2{animation-delay:-1.3s}
    :is(.speaking,.live) .art .bob{animation:a-bob 2.2s ease-in-out infinite}:is(.speaking,.live) .art .paddle{animation:a-pad .7s ease-in-out infinite alternate}:is(.speaking,.live) .art .paddle2{animation:a-pad2 .7s ease-in-out infinite alternate}
    :is(.speaking,.live) .art .ripple{animation:a-ripple 2.2s ease-out infinite}:is(.speaking,.live) .art .drop{animation:a-drop 1.6s ease-in infinite}:is(.speaking,.live) .art .drop2{animation-delay:-.8s}
    @keyframes a-wob{0%,100%{rotate:-4deg}50%{rotate:4deg}}@keyframes a-sway{0%,100%{rotate:-2.5deg}50%{rotate:2.5deg}}
    @keyframes a-tw{from{scale:.6;opacity:.5}to{scale:1.1;opacity:1}}@keyframes a-drift{from{translate:-10px 0}to{translate:12px 0}}
    @keyframes a-peek{0%,100%{translate:0 4px}40%,70%{translate:0 -3px}}@keyframes a-wave{0%,100%{rotate:-6deg}50%{rotate:6deg}}
    @keyframes a-breathe{0%,100%{scale:1 1}50%{scale:1.02 1.04}}@keyframes a-climb{0%,100%{translate:0 10px}50%{translate:0 -6px}}
    @keyframes a-snow{0%{translate:0 -20px;opacity:0}15%{opacity:1}85%{opacity:1}100%{translate:6px 60px;opacity:0}}
    @keyframes a-tilt{0%,100%{rotate:-3deg}50%{rotate:3deg}}@keyframes a-hang{0%,100%{rotate:3deg}50%{rotate:-3deg}}@keyframes a-arm{from{rotate:-14deg}to{rotate:16deg}}@keyframes a-zz{0%{translate:0 8px;opacity:0}30%{opacity:1}100%{translate:10px -14px;opacity:0}}
    @keyframes a-bob{0%,100%{translate:0 0}50%{translate:0 6px}}@keyframes a-pad{from{rotate:-14deg}to{rotate:12deg}}@keyframes a-pad2{from{rotate:14deg}to{rotate:-12deg}}
    @keyframes a-ripple{from{scale:.7;opacity:1}to{scale:1.25;opacity:0}}@keyframes a-drop{0%{translate:0 0;opacity:0}20%{opacity:1}100%{translate:0 26px;opacity:0}}
    

    :is(.speaking,.live) .art .tailw{animation:a-wob 2.2s ease-in-out infinite}:is(.speaking,.live) .art .lick{animation:a-lick .8s ease-in-out infinite alternate}:is(.speaking,.live) .art .tongue{animation:a-tongue .8s ease-in-out infinite alternate}
    :is(.speaking,.live) .art .bub{animation:a-bub 2.6s ease-in-out infinite}:is(.speaking,.live) .art .bub2{animation-delay:-.9s}:is(.speaking,.live) .art .bub3{animation-delay:-1.7s}
    :is(.speaking,.live) .art .glint{animation:a-glint 3.2s ease-in-out infinite}:is(.speaking,.live) .art .hop{animation:a-hop .9s ease-in-out infinite}:is(.speaking,.live) .art .hop2{animation-delay:-.45s}
    :is(.speaking,.live) .art .conf{animation:a-conf 2.4s linear infinite}:is(.speaking,.live) .art .conf2{animation-delay:-.8s}:is(.speaking,.live) .art .conf3{animation-delay:-1.6s}
    :is(.speaking,.live) .art .ring{animation:a-ring .5s ease-in-out infinite}:is(.speaking,.live) .art .steam{animation:a-steam 2.4s ease-in-out infinite}:is(.speaking,.live) .art .steam2{animation-delay:-1.2s}
    @keyframes a-lick{from{rotate:-6deg}to{rotate:8deg}}@keyframes a-tongue{from{opacity:.4}to{opacity:1}}
    @keyframes a-bub{0%,100%{translate:0 0;scale:1}50%{translate:0 -8px;scale:1.08}}@keyframes a-glint{0%,60%,100%{opacity:.25}75%{opacity:.85}}
    @keyframes a-hop{0%,100%{translate:0 0}50%{translate:0 -10px}}@keyframes a-conf{0%{translate:0 -20px;rotate:0deg;opacity:0}15%{opacity:1}100%{translate:8px 60px;rotate:280deg;opacity:0}}
    @keyframes a-ring{0%,100%{rotate:-5deg}50%{rotate:5deg}}@keyframes a-steam{0%{translate:0 6px;opacity:0}40%{opacity:.9}100%{translate:0 -12px;opacity:0}}
    @media (prefers-reduced-motion: reduce){.art *{animation:none!important}}`;

  const all = {
    avI, avYou, avHe, avShe, avIt, avWe, avYous, avThey,
    birdChris, birdKiki, catWash, kikiMirror, theyParty, pandaMirror,
    alarm, washed, dressed, towel, cake, balloons, tea, blocks,
  };
  const svg = (fn, label) => `<svg class="art" viewBox="0 0 200 200" role="img" aria-label="${label}">${fn()}</svg>`;
  window.ReflexArt = { all, svg, css, parts: { head, cub, bird, birdHead, cat, handMirror, fur, birdDefs, catDefs, mirrorDefs, star } };
  function boot() {
    if (!document.getElementById('art-css')) { const st = document.createElement('style'); st.id = 'art-css'; st.textContent = css; document.head.appendChild(st); }
    document.querySelectorAll('[data-art]').forEach(el => {
      const fn = all[el.dataset.art];
      if (fn && !el.firstElementChild) el.innerHTML = svg(fn, el.dataset.label || el.dataset.art);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.ReflexArt.boot = boot;
})();
