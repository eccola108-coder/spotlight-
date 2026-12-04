/* ================================================================
   FoodArt — rigged kawaii food characters (pure SVG, no libraries)
   ----------------------------------------------------------------
   FoodArt.svg(id, opts?)  -> SVG markup string (viewBox 0 0 200 200,
                              ground line y = 186, centre x = 100)
   FoodArt.icon(cat)       -> small SVG for a category badge
   FoodArt.FOODS           -> [{id, word, cat, n}]
   FoodArt.CATS            -> {dairy:{label,color,dark,light}, ...}

   Every character has the same rig contract, read by rig.js:
     [data-rig=shadow]            ground shadow
     [data-rig=root]              translated for jumps
     [data-rig=body]  data-pivot  squash / stretch / lean
     [data-rig=armL|armR] data-pivot data-base   arms (deg, 0 = down)
     [data-rig=sway]  data-pivot  springy leaves, stems, curls
     [data-rig=swing] data-pivot  pendulum parts (cherries)
     [data-face]                  face groups (one or more)
       [data-rig=look] [data-rig=eye] [data-rig=joy] [data-rig=brows]
       [data-m=smile|open|sad|o]  mouth shapes
   ================================================================ */
(function () {
  const INK = '#3a2440';          // outline colour shared by all art
  const BLUSH = '#ff7d9c';
  let UID = 0;

  const FOODS = [
    { n: 1, id: 'yogurt', word: 'yogurt', cat: 'dairy' },
    { n: 2, id: 'onion', word: 'onion', cat: 'vegetable' },
    { n: 3, id: 'chicken', word: 'chicken', cat: 'meat' },
    { n: 4, id: 'beef', word: 'beef', cat: 'meat' },
    { n: 5, id: 'cheese', word: 'cheese', cat: 'dairy' },
    { n: 6, id: 'milk', word: 'milk', cat: 'dairy' },
    { n: 7, id: 'carrot', word: 'carrot', cat: 'vegetable' },
    { n: 8, id: 'banana', word: 'banana', cat: 'fruit' },
    { n: 9, id: 'potato', word: 'potato', cat: 'vegetable' },
    { n: 10, id: 'lamb', word: 'lamb', cat: 'meat' },
    { n: 11, id: 'mango', word: 'mango', cat: 'fruit' },
    { n: 12, id: 'cherry', word: 'cherry', cat: 'fruit' },
  ];
  const CATS = {
    dairy: { label: 'dairy', color: '#3d8bfd', dark: '#1f5fc4', light: '#dceaff' },
    meat: { label: 'meat', color: '#f0505f', dark: '#b52a3a', light: '#ffe0e3' },
    fruit: { label: 'fruit', color: '#ff9f1c', dark: '#c66d00', light: '#fff0d6' },
    vegetable: { label: 'vegetable', color: '#2fb36d', dark: '#1a7d48', light: '#d9f5e5' },
  };

  /* ---------- shared pieces ---------- */
  function face(cx, cy, s = 1, o = {}) {
    const ex = o.ex || 17, ey = 0, cheekX = o.cheekX || 30;
    const eye = (x) => `
      <g data-rig="eye" data-pivot="${x},${ey}">
        <ellipse cx="${x}" cy="${ey}" rx="7.2" ry="9.2" fill="${INK}"/>
        <circle cx="${x + 2.6}" cy="${ey - 3.6}" r="3" fill="#fff"/>
        <circle cx="${x - 2.4}" cy="${ey + 3.4}" r="1.4" fill="#fff" opacity=".9"/>
      </g>`;
    return `
    <g data-face transform="translate(${cx} ${cy}) scale(${s})">
      <g data-rig="look">
        <g data-rig="eyesOpen">${eye(-ex)}${eye(ex)}</g>
        <g data-rig="joy" opacity="0" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round">
          <path d="M${-ex - 7} 2 Q${-ex} -8 ${-ex + 7} 2"/><path d="M${ex - 7} 2 Q${ex} -8 ${ex + 7} 2"/>
        </g>
      </g>
      <g data-rig="brows" opacity="0" stroke="${INK}" stroke-width="3" stroke-linecap="round">
        <path d="M${-ex - 8} -12 L${-ex + 6} -16"/><path d="M${ex + 8} -12 L${ex - 6} -16"/>
      </g>
      <ellipse cx="${-cheekX}" cy="9" rx="7.5" ry="4.6" fill="${BLUSH}" opacity=".55"/>
      <ellipse cx="${cheekX}" cy="9" rx="7.5" ry="4.6" fill="${BLUSH}" opacity=".55"/>
      <g transform="translate(0 10)">
        <path data-m="smile" d="M-7 0 Q0 7.5 7 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
        <g data-m="open" opacity="0">
          <path d="M-9 -1 Q0 1 9 -1 Q9 13 0 14 Q-9 13 -9 -1Z" fill="#6b1f3a" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M-5 10 Q0 6 5 10 Q0 14 -5 10Z" fill="#ff8fa3"/>
        </g>
        <path data-m="sad" opacity="0" d="M-7 5 Q0 -2 7 5" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse data-m="o" opacity="0" cx="0" cy="4" rx="4.5" ry="5.5" fill="#6b1f3a" stroke="${INK}" stroke-width="2.4"/>
      </g>
    </g>`;
  }
  // stick arm, drawn pointing straight down from the shoulder, rotated by rig
  function arm(side, x, y, base, len = 22) {
    return `<g data-rig="arm${side}" data-pivot="${x},${y}" data-base="${base}" transform="rotate(${base} ${x} ${y})">
      <path d="M${x} ${y} q${side === 'L' ? -3 : 3} ${len * .5} 0 ${len}" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>
      <circle cx="${x}" cy="${y + len + 3}" r="5.6" fill="#fff" stroke="${INK}" stroke-width="3"/>
    </g>`;
  }
  function feet(x1, x2, y, fill = INK) {
    return `<ellipse cx="${x1}" cy="${y}" rx="9" ry="5.5" fill="${fill}"/><ellipse cx="${x2}" cy="${y}" rx="9" ry="5.5" fill="${fill}"/>`;
  }
  const lin = (id, x1, y1, x2, y2, stops) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rad = (id, cx, cy, r, stops, fx, fy) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  const S = `stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"`;
  const shine = (d, op = .55) => `<path d="${d}" fill="#fff" opacity="${op}"/>`;

  /* ---------- characters ---------- */
  const ART = {
    yogurt(u) {
      return {
        defs: lin(u + 'b', 0, 0, 0, 1, [[0, '#a6e1f2'], [1, '#4fa9c9']]) + rad(u + 'c', .4, .3, .8, [[0, '#ffffff'], [.7, '#f6f3ee'], [1, '#e4ddd2']]),
        shadow: 58,
        back: arm('L', 40, 122, 35) + arm('R', 160, 122, -35),
        body: `
          ${feet(84, 116, 183)}
          <path d="M80 170 L120 170 L116 184 L84 184Z" fill="#5fb7d4" ${S}/>
          <path d="M34 100 C36 150 70 177 100 177 C130 177 164 150 166 100Z" fill="url(#${u}b)" ${S}/>
          ${[[56, 118], [72, 150], [92, 162], [124, 156], [146, 128], [140, 112], [64, 136], [110, 168], [152, 118], [48, 110], [130, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#2c6f8c" opacity=".55"/>`).join('')}
          ${shine('M46 112 C50 136 62 152 74 160 C62 150 52 134 50 112Z', .5)}
          <ellipse cx="100" cy="100" rx="67" ry="14" fill="#d79a4a" ${S}/>
          <ellipse cx="100" cy="99" rx="59" ry="9.5" fill="#f3efe8"/>
          <path d="M50 100 C52 82 78 74 94 78 C104 62 128 64 126 78 C142 78 152 90 150 100 C130 108 70 108 50 100Z" fill="url(#${u}c)" ${S}/>
          <path d="M74 92 Q100 82 126 92" fill="none" stroke="#d8d0c4" stroke-width="3" stroke-linecap="round"/>
          <g data-rig="sway" data-pivot="110,72"><path d="M106 72 C104 60 114 54 120 58 C114 58 110 64 114 70Z" fill="#fff" ${S}/></g>
          ${face(100, 132, 1)}`,
      };
    },
    onion(u) {
      return {
        defs: rad(u + 'o', .42, .38, .7, [[0, '#ffd08a'], [.55, '#f59a3a'], [1, '#c8661b']]),
        shadow: 50,
        back: arm('L', 52, 130, 30) + arm('R', 148, 130, -30),
        body: `
          ${feet(84, 116, 183)}
          <g data-rig="sway" data-pivot="100,184">${[[-14, 8], [-6, 12], [2, 13], [10, 10], [16, 7]].map(([dx, l]) => `<path d="M${100 + dx * .6} 180 q${dx * .3} ${l * .5} ${dx * .7} ${l}" stroke="#b08a5a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}</g>
          <path d="M100 54 C70 70 40 100 46 136 C52 168 80 181 100 181 C120 181 148 168 154 136 C160 100 130 70 100 54Z" fill="url(#${u}o)" ${S}/>
          <g fill="none" stroke="#b9560f" stroke-width="2.2" opacity=".45" stroke-linecap="round">
            <path d="M100 58 C80 90 76 140 92 178"/><path d="M100 58 C120 90 124 140 108 178"/>
            <path d="M98 60 C62 92 58 140 72 170"/><path d="M102 60 C138 92 142 140 128 170"/>
          </g>
          ${shine('M62 104 C66 86 80 74 92 70 C82 82 72 94 68 112Z', .45)}
          <g data-rig="sway" data-pivot="100,58"><path d="M92 60 C94 46 98 34 106 24 C107 36 109 48 108 60Z" fill="#cf7420" ${S}/></g>
          ${face(100, 128, 1)}`,
      };
    },
    chicken(u) {
      const stick = (side, x, y, base) => `<g data-rig="arm${side}" data-pivot="${x},${y}" data-base="${base}" transform="rotate(${base} ${x} ${y})">
          <path d="M${x - 15} ${y + 2} C${x - 20} ${y + 20} ${x - 8} ${y + 34} ${x} ${y + 34} C${x + 8} ${y + 34} ${x + 20} ${y + 20} ${x + 15} ${y + 2}Z" fill="url(#${u}d)" ${S}/>
          <rect x="${x - 3.5}" y="${y + 32}" width="7" height="12" rx="3" fill="#fff6e6" stroke="${INK}" stroke-width="3"/>
          <circle cx="${x - 4}" cy="${y + 46}" r="4.6" fill="#fff6e6" stroke="${INK}" stroke-width="3"/><circle cx="${x + 4}" cy="${y + 46}" r="4.6" fill="#fff6e6" stroke="${INK}" stroke-width="3"/>
        </g>`;
      return {
        defs: rad(u + 'c', .45, .35, .75, [[0, '#ffd98a'], [.5, '#e9a23f'], [1, '#a85b1c']]) + rad(u + 'd', .4, .3, .8, [[0, '#ffd27a'], [1, '#b8661f']]),
        shadow: 70,
        under: `<ellipse cx="100" cy="178" rx="84" ry="14" fill="#c8323a" ${S}/><ellipse cx="100" cy="176" rx="68" ry="9" fill="#f6d258"/>
                <g fill="#2a62c9">${[-50, -25, 0, 25, 50].map(dx => `<circle cx="${100 + dx * 1.35}" cy="${178 + Math.abs(dx) * -.06 + 8}" r="2.4"/>`).join('')}</g>`,
        back: '',
        body: `
          <path d="M40 140 C36 100 70 72 108 74 C146 76 170 104 162 140 C158 162 130 172 100 172 C66 172 44 162 40 140Z" fill="url(#${u}c)" ${S}/>
          ${[[64, 100], [84, 88], [130, 92], [146, 116], [58, 150], [140, 154], [120, 82], [70, 124], [150, 136], [100, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#5a2a0c" opacity=".55"/>`).join('')}
          ${shine('M66 96 C80 82 100 78 116 80 C98 84 82 92 72 104Z', .5)}
          ${stick('L', 62, 104, 145)}${stick('R', 146, 104, -145)}
          ${face(104, 122, 1)}`,
      };
    },
    beef(u) {
      const P = 'M30 122 C28 94 52 80 80 84 C100 72 140 68 160 86 C178 102 172 132 156 150 C140 168 100 176 70 170 C42 164 32 144 30 122Z';
      return {
        defs: rad(u + 'm', .45, .4, .75, [[0, '#d98058'], [.7, '#b5582f'], [1, '#8a3a18']]) + `<clipPath id="${u}k"><path d="${P}"/></clipPath>`,
        shadow: 66,
        back: arm('L', 36, 128, 35) + arm('R', 166, 120, -35),
        body: `
          ${feet(80, 124, 183)}
          <path d="${P}" fill="#f6dfba" ${S}/>
          <g transform="translate(100 124) scale(.9) translate(-100 -124)">
            <path d="${P}" fill="url(#${u}m)"/>
            <g clip-path="url(#${u}k)" stroke="#4a1d0c" stroke-width="5" stroke-linecap="round" opacity=".7">
              ${[-80, -40, 40, 80].map(d => `<path d="M${30 + d} 60 L${110 + d} 190"/>`).join('')}
              ${[-60, 60].map(d => `<path d="M${170 - d} 60 L${90 - d} 190"/>`).join('')}
            </g>
          </g>
          <path d="M60 102 C72 94 86 96 94 104 M124 150 C134 146 144 140 150 132" stroke="#f6dfba" stroke-width="2.6" fill="none" opacity=".7" stroke-linecap="round"/>
          ${shine('M48 104 C58 90 76 84 92 86 C76 92 62 100 54 112Z', .4)}
          ${face(102, 124, 1)}`,
      };
    },
    cheese(u) {
      return {
        defs: lin(u + 'f', 0, 0, 0, 1, [[0, '#ffe066'], [1, '#f5b800']]) + lin(u + 't', 0, 0, 1, 1, [[0, '#fff3a8'], [1, '#ffd84a']]),
        shadow: 72,
        back: arm('L', 34, 132, 35) + arm('R', 166, 132, -35),
        body: `
          ${feet(70, 130, 183)}
          <path d="M30 104 L168 104 L140 56Z" fill="url(#${u}t)" ${S}/>
          <ellipse cx="128" cy="84" rx="9" ry="4.5" fill="#f2c21d"/><ellipse cx="146" cy="96" rx="6" ry="3" fill="#f2c21d"/><ellipse cx="108" cy="96" rx="7" ry="3.4" fill="#f2c21d"/>
          <path d="M30 104 L168 104 L168 178 L30 178Z" fill="url(#${u}f)" ${S}/>
          ${[[48, 124, 9, 10], [154, 128, 7, 9], [54, 162, 7, 6], [150, 164, 10, 7], [100, 172, 6, 3.5]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#e6a800"/><ellipse cx="${x}" cy="${y - ry * .35}" rx="${rx * .75}" ry="${ry * .55}" fill="#c98f00" opacity=".6"/>`).join('')}
          ${shine('M38 110 L76 110 L72 116 L38 116Z', .45)}
          ${face(100, 136, 1)}`,
      };
    },
    milk(u) {
      return {
        defs: lin(u + 'g', 0, 0, 1, 0, [[0, '#ffffff'], [.6, '#f4f8fc'], [1, '#d9e4f1']]),
        shadow: 50,
        back: arm('L', 56, 124, 30) + arm('R', 144, 124, -30),
        body: `
          ${feet(82, 118, 184)}
          <path d="M80 44 L120 44 L120 60 C120 72 146 82 146 106 L146 168 C146 178 138 184 128 184 L72 184 C62 184 54 178 54 168 L54 106 C54 82 80 72 80 60Z" fill="url(#${u}g)" ${S}/>
          ${[[70, 108, 6], [132, 114, 5], [64, 160, 5], [138, 164, 6], [100, 96, 4], [112, 172, 4], [86, 170, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6aa8ff"/>`).join('')}
          ${shine('M62 108 C62 92 70 84 78 80 L78 170 C70 170 62 164 62 156Z', .9)}
          <rect x="76" y="30" width="48" height="16" rx="5" fill="#3d8bfd" ${S}/>
          <rect x="82" y="33" width="14" height="4" rx="2" fill="#fff" opacity=".6"/>
          ${face(100, 132, 1)}`,
      };
    },
    carrot(u) {
      return {
        defs: lin(u + 'c', 0, 0, 1, 0, [[0, '#ffb35c'], [.5, '#ff8a26'], [1, '#e2630f']]) + lin(u + 'l', 0, 0, 0, 1, [[0, '#7ed957'], [1, '#2f9a44']]),
        shadow: 30,
        back: arm('L', 66, 106, 35) + arm('R', 134, 106, -35),
        body: `
          <g data-rig="sway" data-pivot="100,64">
            <path d="M100 66 C86 52 70 40 64 22 C80 26 94 40 100 62Z" fill="url(#${u}l)" ${S}/>
            <path d="M100 66 C114 52 130 40 138 24 C122 26 106 40 100 62Z" fill="url(#${u}l)" ${S}/>
            <path d="M100 66 C96 48 96 28 104 10 C112 28 108 48 102 66Z" fill="url(#${u}l)" ${S}/>
          </g>
          <path d="M60 72 C62 58 138 58 140 72 C138 112 114 160 103 186 C100 191 97 189 96 185 C84 152 62 112 60 72Z" fill="url(#${u}c)" ${S}/>
          <g stroke="#c4520c" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7">
            <path d="M70 120 Q78 122 84 118"/><path d="M118 132 Q124 128 130 128"/><path d="M84 152 Q90 154 95 150"/><path d="M110 160 Q114 158 118 156"/><path d="M68 92 Q74 94 78 90"/>
          </g>
          ${shine('M70 78 C72 70 80 66 88 66 C82 72 78 82 76 96Z', .5)}
          ${face(100, 96, .92)}`,
      };
    },
    banana(u) {
      return {
        defs: lin(u + 'b', 0, 0, .3, 1, [[0, '#fff27a'], [.55, '#ffd93b'], [1, '#f2b705']]),
        shadow: 70,
        back: arm('L', 78, 150, 40) + arm('R', 152, 156, -30),
        body: `
          ${feet(96, 136, 183)}
          <path d="M46 72 L43 52 C45 46 53 46 55 52 L56 72Z" fill="#8a6b2a" ${S}/>
          <path d="M46 70 C40 120 66 172 112 172 C142 172 164 152 176 118 C152 132 120 134 98 124 C74 112 58 94 56 70Z" fill="url(#${u}b)" ${S}/>
          <path d="M60 94 C70 132 100 156 152 150" fill="none" stroke="#e0a800" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>
          <circle cx="175" cy="120" r="4.5" fill="#6b4a1a"/>
          ${shine('M52 84 C52 110 62 132 76 146 C64 128 58 108 58 86Z', .55)}
          ${face(112, 146, .82, { cheekX: 28 })}`,
      };
    },
    potato(u) {
      return {
        defs: rad(u + 'p', .42, .36, .75, [[0, '#f6d9a0'], [.6, '#ddb26a'], [1, '#b58644']]),
        shadow: 60,
        back: arm('L', 50, 128, 35) + arm('R', 156, 128, -35),
        body: `
          ${feet(84, 120, 183)}
          <path d="M50 110 C44 80 76 62 104 66 C136 64 162 86 158 118 C162 150 140 180 104 177 C70 181 46 156 50 110Z" fill="url(#${u}p)" ${S}/>
          ${[[66, 92], [140, 96], [62, 150], [146, 152], [120, 74], [104, 168]].map(([x, y]) => `<path d="M${x - 3} ${y} q3 -3 6 0" stroke="#8a5e2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}
          ${[[80, 80], [132, 136], [70, 128], [150, 120], [94, 158]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#9a6b34" opacity=".6"/>`).join('')}
          ${shine('M62 100 C64 84 78 72 94 70 C82 78 72 88 68 104Z', .45)}
          ${face(104, 124, 1)}`,
      };
    },
    lamb(u) {
      return {
        defs: rad(u + 'r', .5, .5, .6, [[0, '#ffb3bd'], [.6, '#ea8592'], [1, '#c9606f']]) + rad(u + 'k', .5, .5, .6, [[.75, '#a85a2a'], [1, '#6f3412']]),
        shadow: 60,
        back: arm('L', 46, 130, 35) + arm('R', 154, 136, -35),
        body: `
          ${feet(82, 118, 183)}
          <g data-rig="sway" data-pivot="146,84">
            <path d="M140 92 L162 52" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>
            <path d="M140 92 L162 52" stroke="#fbf3e4" stroke-width="9" stroke-linecap="round"/>
            <circle cx="158" cy="46" r="8" fill="#fbf3e4" ${S}/><circle cx="169" cy="54" r="8" fill="#fbf3e4" ${S}/>
            <path d="M156 50 L166 56" stroke="#fbf3e4" stroke-width="8"/>
          </g>
          <path d="M44 122 C40 90 70 76 100 80 C132 78 156 96 156 124 C158 156 130 177 100 177 C68 177 46 156 44 122Z" fill="url(#${u}k)" ${S}/>
          <path d="M58 124 C56 100 78 90 100 92 C124 92 142 104 142 126 C142 150 122 164 100 164 C76 164 58 148 58 124Z" fill="url(#${u}r)"/>
          <path d="M74 112 C86 104 110 104 124 114" stroke="#fff" stroke-width="2.4" fill="none" opacity=".5" stroke-linecap="round"/>
          <g data-rig="sway" data-pivot="70,84"><path d="M70 86 C66 70 70 58 80 50" stroke="#2f7d3c" stroke-width="3" fill="none" stroke-linecap="round"/>
            ${[[68, 76, -40], [70, 68, -30], [74, 60, -20], [72, 74, 30], [75, 64, 40], [79, 56, 50]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="7" fill="#3fa34d" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>
          ${face(100, 128, .95)}`,
      };
    },
    mango(u) {
      return {
        defs: lin(u + 'm', 0, 0, 1, 1, [[0, '#8fd14f'], [.35, '#ffd23f'], [.7, '#ff8a3d'], [1, '#ff3f6c']]) + lin(u + 'l', 0, 0, 1, 1, [[0, '#7ed957'], [1, '#22863a']]),
        shadow: 58,
        back: arm('L', 46, 128, 35) + arm('R', 158, 128, -35),
        body: `
          ${feet(82, 118, 183)}
          <path d="M100 58 C140 56 164 96 160 132 C156 166 128 181 98 180 C62 179 40 152 42 120 C44 84 66 58 100 58Z" fill="url(#${u}m)" ${S}/>
          ${shine('M58 104 C62 84 78 68 96 66 C82 76 70 90 64 110Z', .5)}
          <path d="M110 60 C112 50 116 44 122 40" stroke="#6b4a1a" stroke-width="5" fill="none" stroke-linecap="round"/>
          <g data-rig="sway" data-pivot="118,44"><path d="M118 44 C130 26 156 22 172 30 C160 46 136 52 118 44Z" fill="url(#${u}l)" ${S}/><path d="M122 42 Q146 34 166 32" stroke="#1d6b2f" stroke-width="2" fill="none"/></g>
          ${face(100, 124, 1)}`,
      };
    },
    cherry(u) {
      const berry = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}c)" ${S}/>
          ${shine(`M${cx - r * .62} ${cy - r * .2} C${cx - r * .6} ${cy - r * .62} ${cx - r * .25} ${cy - r * .8} ${cx + r * .05} ${cy - r * .78} C${cx - r * .3} ${cy - r * .6} ${cx - r * .45} ${cy - r * .35} ${cx - r * .5} ${cy - r * .05}Z`, .6)}`;
      return {
        defs: rad(u + 'c', .4, .35, .75, [[0, '#ff7d93'], [.55, '#e0284f'], [1, '#8c0a2e']]) + lin(u + 'l', 0, 0, 1, 1, [[0, '#7ed957'], [1, '#22863a']]),
        shadow: 72,
        back: '',
        body: `
          <g data-rig="swing" data-pivot="112,34" data-amp="1.2">
            <path d="M112 34 C100 60 80 90 66 118" stroke="#2e6b2a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
            ${berry(64, 146, 36)}${face(64, 148, .74, { cheekX: 28, ex: 16 })}
          </g>
          <g data-rig="swing" data-pivot="112,34" data-amp="-1">
            <path d="M112 34 C120 64 130 90 136 114" stroke="#2e6b2a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
            ${berry(138, 142, 34)}${face(138, 144, .7, { cheekX: 28, ex: 16 })}
          </g>
          <g data-rig="sway" data-pivot="112,34"><path d="M112 34 C124 14 150 10 166 18 C154 34 130 40 112 34Z" fill="url(#${u}l)" ${S}/><path d="M116 32 Q140 22 160 20" stroke="#1d6b2f" stroke-width="2" fill="none"/></g>
          <circle cx="112" cy="34" r="4" fill="#2e6b2a"/>`,
      };
    },
  };

  function svg(id, opts = {}) {
    const u = 'fa' + (++UID) + id[0];
    const a = ART[id](u);
    const cls = opts.cls ? ` class="${opts.cls}"` : '';
    return `<svg${cls} data-food="${id}" viewBox="0 0 200 200" overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <defs>${a.defs || ''}</defs>
      <ellipse data-rig="shadow" cx="100" cy="186" rx="${a.shadow}" ry="7" fill="#3a2440" opacity=".16"/>
      <g data-rig="root">
        ${a.under || ''}
        <g data-rig="body" data-pivot="100,186">${a.back || ''}${a.body}</g>
      </g>
    </svg>`;
  }

  /* ---------- category icons (new examples, not from the exercise) ---------- */
  const ICONS = {
    // dairy: a glass of milk with a splash + cow spots
    dairy: `<path d="M34 30 L66 30 L62 86 C62 90 58 92 54 92 L46 92 C42 92 38 90 38 86Z" fill="#fff" ${S}/>
            <path d="M36 46 C44 42 56 50 64 44 L62 86 C62 90 58 92 54 92 L46 92 C42 92 38 90 38 86Z" fill="#eaf3ff"/>
            <path d="M40 60 c4 -4 10 -2 10 3 c0 5 -8 6 -10 2z M52 74 c3 -3 8 -1 8 3 c0 3 -6 4 -8 1z" fill="${INK}"/>
            <path d="M28 26 C34 16 40 22 44 14 C48 22 56 14 58 22 C66 18 72 24 70 30" fill="#fff" ${S}/>`,
    // meat: a sausage
    meat: `<path d="M18 60 C18 40 40 30 60 40 C74 46 84 52 86 64 C88 78 74 84 60 76 C46 68 32 72 24 74 C20 72 18 66 18 60Z" fill="#d9573e" ${S}/>
           <path d="M30 52 C40 44 56 44 66 50" stroke="#fff" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/>
           <path d="M84 64 l8 -4 M84 66 l8 4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    // fruit: an apple
    fruit: `<path d="M50 36 C36 26 16 34 18 58 C20 82 38 94 50 88 C62 94 80 82 82 58 C84 34 64 26 50 36Z" fill="#ff4d5e" ${S}/>
            <path d="M50 36 C50 26 54 20 58 16" stroke="#6b4a1a" stroke-width="4" fill="none" stroke-linecap="round"/>
            <path d="M54 26 C62 14 76 14 82 20 C74 30 62 30 54 26Z" fill="#43b34a" ${S}/>
            <path d="M28 52 C30 44 36 40 42 40" stroke="#fff" stroke-width="4" opacity=".6" fill="none" stroke-linecap="round"/>`,
    // vegetable: broccoli
    vegetable: `<path d="M42 60 L40 90 L60 90 L58 60Z" fill="#9fd36b" ${S}/>
            <circle cx="34" cy="50" r="15" fill="#3aa655" ${S}/><circle cx="66" cy="50" r="15" fill="#3aa655" ${S}/>
            <circle cx="50" cy="34" r="17" fill="#45b862" ${S}/><circle cx="50" cy="56" r="13" fill="#3aa655" ${S}/>
            <circle cx="44" cy="30" r="3" fill="#7fdc8f"/><circle cx="28" cy="46" r="3" fill="#7fdc8f"/><circle cx="62" cy="44" r="3" fill="#7fdc8f"/>`,
  };
  function icon(cat) {
    return `<svg viewBox="0 0 100 100" overflow="visible" xmlns="http://www.w3.org/2000/svg">${ICONS[cat]}</svg>`;
  }

  window.FoodArt = { FOODS, CATS, INK, svg, icon, byId: Object.fromEntries(FOODS.map(f => [f.id, f])) };
})();
