/* RisoFood — kawaii food & drink drawings in a two-ink "riso print" style.
   Reusable in any deck:  RisoFood.svg('cake', {face:true})  -> '<svg …>' string
                          RisoFood.el('tea', {size:160})       -> SVGElement
   Items: water orange_juice tea lemonade cola chocolate cake salad cheese
   Every drawing is 200×220 user units; outlines are printed slightly off-register
   (navy stroke shifted 3px) which gives the risograph look.                       */
(function (global) {
  const INK = '#23205A';
  const NS = 'http://www.w3.org/2000/svg';

  // filled shape + off-register outline
  function S(d, fill, o = {}) {
    const sw = o.sw ?? 5, dx = o.dx ?? 3, dy = o.dy ?? 2.5;
    return `<path d="${d}" fill="${fill}"${o.op ? ` opacity="${o.op}"` : ''}/>` +
      (o.noline ? '' : `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" transform="translate(${dx} ${dy})"/>`);
  }
  const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  const circ = (cx, cy, r) => ell(cx, cy, r, r);

  function face(x, y, s = 1, col = INK) {
    const g = 21 * s;
    return `<g class="rf-face" style="transform-box:view-box;transform-origin:${x}px ${y}px">
      <g class="rf-eyes" style="transform-box:view-box;transform-origin:${x}px ${y}px">
        <ellipse cx="${x - g}" cy="${y}" rx="${5.4 * s}" ry="${7 * s}" fill="${col}"/>
        <ellipse cx="${x + g}" cy="${y}" rx="${5.4 * s}" ry="${7 * s}" fill="${col}"/>
        <circle cx="${x - g + 1.8 * s}" cy="${y - 2.4 * s}" r="${1.9 * s}" fill="#fff"/>
        <circle cx="${x + g + 1.8 * s}" cy="${y - 2.4 * s}" r="${1.9 * s}" fill="#fff"/>
      </g>
      <path class="rf-mouth" d="M${x - 8 * s} ${y + 7 * s} Q${x} ${y + 16 * s} ${x + 8 * s} ${y + 7 * s}" fill="none" stroke="${col}" stroke-width="${3.6 * s}" stroke-linecap="round"/>
      <ellipse cx="${x - g - 7 * s}" cy="${y + 11 * s}" rx="${7.5 * s}" ry="${4.2 * s}" fill="#FF48B0" opacity=".5"/>
      <ellipse cx="${x + g + 7 * s}" cy="${y + 11 * s}" rx="${7.5 * s}" ry="${4.2 * s}" fill="#FF48B0" opacity=".5"/>
    </g>`;
  }

  const GLASS = 'M50 46 L150 46 L138 194 Q137 204 126 204 L74 204 Q63 204 62 194 Z';
  const liquid = top => `M${50 + (top - 46) * 0.081 + 4} ${top} L${150 - (top - 46) * 0.081 - 4} ${top} L134 190 Q133 198 124 198 L76 198 Q67 198 66 190 Z`;
  const glassShine = `<path d="M66 60 L74 180" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/><path d="M80 60 L82 80" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`;
  const bubbles = (n, col, seed) => { let s = seed, o = ''; for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; const r = s / 233280; s = (s * 9301 + 49297) % 233280; const q = s / 233280; o += `<circle class="rf-bub" cx="${80 + r * 44}" cy="${120 + q * 66}" r="${3 + r * 3}" fill="${col}" opacity=".8"/>`; } return o; };

  const ITEMS = {
    water: () => `
      ${S(GLASS, '#F2FAFF')}
      <path d="${liquid(96)}" fill="#8FD3FF"/>
      <path d="M58 96 Q78 88 100 96 T142 96" fill="none" stroke="#5DBEF5" stroke-width="5" stroke-linecap="round"/>
      ${S('M104 64 l26 -6 l6 26 l-26 6Z', '#E6F7FF', { sw: 4 })}
      ${glassShine}${face(100, 150, 1)}`,
    orange_juice: () => `
      <path d="M112 8 L124 10 L110 128 L98 126Z" fill="#FF48B0"/><path d="M112 8 L124 10 L110 128 L98 126Z" fill="none" stroke="${INK}" stroke-width="4" transform="translate(2 2)"/>
      ${S(GLASS, '#FFF6EC')}
      <path d="${liquid(78)}" fill="#FF8A2B"/>
      <path d="${liquid(78)}" fill="url(#rfHalf)" opacity=".35"/>
      ${S(circ(56, 56, 28), '#FFB54A')}
      <path d="M56 56 L56 30 M56 56 L80 50 M56 56 L74 76 M56 56 L40 78 M56 56 L30 52" stroke="#FFE0A6" stroke-width="4" stroke-linecap="round"/>
      ${glassShine}${face(100, 148, 1)}`,
    lemonade: () => `
      <path d="M118 6 L130 9 L112 130 L100 128Z" fill="#0078BF"/><path d="M118 6 L130 9 L112 130 L100 128Z" fill="none" stroke="${INK}" stroke-width="4" transform="translate(2 2)"/>
      ${S(GLASS, '#FFFDF0')}
      <path d="${liquid(82)}" fill="#FFE45C"/>
      ${bubbles(9, '#fff', 7)}
      ${S(circ(146, 52, 24), '#FFF06A')}
      <path d="M146 52 L146 32 M146 52 L164 46 M146 52 L160 68 M146 52 L132 68 M146 52 L128 46" stroke="#FFD21F" stroke-width="4" stroke-linecap="round"/>
      ${S('M40 70 Q30 40 56 34 Q66 60 40 70Z', '#00A95C', { sw: 4 })}
      ${glassShine}${face(100, 148, 1)}`,
    cola: () => `
      <path d="M116 4 L128 7 L112 126 L100 124Z" fill="#FFC93C"/><path d="M116 4 L128 7 L112 126 L100 124Z" fill="none" stroke="${INK}" stroke-width="4" transform="translate(2 2)"/>
      ${S(GLASS, '#FFF8F2')}
      <path d="${liquid(76)}" fill="#6A2A18"/>
      <path d="M56 78 q8 -14 18 -4 q8 -14 18 -2 q10 -14 20 -2 q10 -12 20 0 q6 -6 12 4 L140 88 L58 88Z" fill="#FFF1DE"/>
      ${bubbles(8, '#C77B57', 3)}
      ${S('M70 104 l20 -4 l4 20 l-20 4Z', '#E9F6FF', { sw: 3.5 })}
      ${glassShine}${face(104, 152, 1, '#FFFDF8')}`,
    tea: () => `
      <g class="rf-steam">
        <path class="rf-st1" d="M78 70 q-12 -16 0 -30 q12 -14 0 -30" fill="none" stroke="#B9B2E8" stroke-width="6" stroke-linecap="round"/>
        <path class="rf-st2" d="M104 66 q-12 -16 0 -30 q12 -14 0 -30" fill="none" stroke="#B9B2E8" stroke-width="6" stroke-linecap="round"/>
        <path class="rf-st3" d="M130 70 q-12 -16 0 -30 q12 -14 0 -30" fill="none" stroke="#B9B2E8" stroke-width="6" stroke-linecap="round"/>
      </g>
      ${S(ell(100, 196, 84, 16), '#0078BF')}
      ${S('M156 104 q40 -4 36 30 q-4 28 -40 26', 'none', { sw: 9 })}
      <path d="M156 104 q40 -4 36 30 q-4 28 -40 26" fill="none" stroke="#FFFDF8" stroke-width="6"/>
      ${S('M36 92 H164 V128 Q164 186 100 186 Q36 186 36 128 Z', '#FFFDF8')}
      <path d="M36 112 H164 V126 H36Z" fill="#FF48B0" opacity=".9"/>
      ${S(ell(100, 92, 64, 12), '#C8813A', { sw: 4 })}
      <path d="M132 92 L150 40" stroke="${INK}" stroke-width="2.5"/>
      ${S('M142 26 h18 v18 h-18Z', '#FFC93C', { sw: 3.5 })}
      ${face(100, 148, 1)}`,
    chocolate: () => `
      <g transform="rotate(-8 100 110)">
        ${S('M50 24 H150 Q158 24 158 32 V188 Q158 196 150 196 H50 Q42 196 42 188 V32 Q42 24 50 24Z', '#7A3B1C')}
        <g fill="#934B26">
          <rect x="54" y="36" width="40" height="30" rx="6"/><rect x="106" y="36" width="40" height="30" rx="6"/>
          <rect x="54" y="74" width="40" height="30" rx="6"/><rect x="106" y="74" width="40" height="30" rx="6"/>
        </g>
        <path d="M42 120 L52 112 L62 122 L72 112 L82 122 L92 112 L102 122 L112 112 L122 122 L132 112 L142 122 L152 112 L158 118 V196 H42Z" fill="#C9D3E6"/>
        ${S('M42 132 H158 V188 Q158 196 150 196 H50 Q42 196 42 188 Z', '#0078BF')}
        <path d="M60 150 H140 M60 166 H118" stroke="#FFC93C" stroke-width="7" stroke-linecap="round"/>
      </g>
      ${face(96, 84, 1, '#FFE9D6')}`,
    cake: () => `
      ${S('M28 120 L172 120 L172 196 Q172 202 166 202 L34 202 Q28 202 28 196Z', '#FFE1A6')}
      <path d="M28 146 H172 V158 H28Z" fill="#FF7EB6"/><path d="M28 176 H172 V184 H28Z" fill="#FFFDF8"/>
      ${S('M28 120 L172 120 L150 70 L52 70 Z', '#FFFDF8')}
      ${S('M24 122 Q30 140 40 124 Q48 146 60 124 Q70 140 80 124 Q90 150 102 124 Q112 140 122 124 Q132 146 144 124 Q154 138 164 124 Q172 136 176 122 L172 112 L28 112Z', '#FF48B0', { sw: 4 })}
      <path d="M102 50 Q104 30 118 22" fill="none" stroke="#00A95C" stroke-width="5" stroke-linecap="round"/>
      ${S(circ(100, 62, 17), '#E8244A')}
      <circle cx="94" cy="56" r="4.5" fill="#fff" opacity=".8"/>
      <g fill="#FFC93C"><circle cx="66" cy="92" r="4"/><circle cx="130" cy="88" r="4"/><circle cx="148" cy="100" r="3.5"/><circle cx="84" cy="102" r="3.5"/></g>
      ${face(100, 166, 1)}`,
    salad: () => `
      ${S('M44 108 Q30 60 70 66 Q76 34 104 46 Q128 26 144 58 Q178 56 160 104Z', '#4CC46E')}
      ${S(circ(76, 78, 15), '#E8244A', { sw: 4 })}${S(circ(136, 80, 13), '#E8244A', { sw: 4 })}
      ${S(circ(108, 64, 14), '#C6F08A', { sw: 4 })}<circle cx="108" cy="64" r="6" fill="#86C94A"/>
      <path d="M86 56 Q96 40 92 30" fill="none" stroke="#00A95C" stroke-width="5" stroke-linecap="round"/>
      ${S('M18 104 H182 Q176 196 100 196 Q24 196 18 104Z', '#00A95C')}
      <path d="M30 124 H170" stroke="#FFFDF8" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/>
      ${face(100, 152, 1, '#FFFDF8')}`,
    cheese: () => `
      ${S('M24 196 L182 196 L182 82 Q104 92 24 150 Z', '#FFC93C')}
      ${S('M24 150 Q104 92 182 82 L150 58 Q84 72 24 150Z', '#FFE07A', { sw: 4 })}
      <g fill="#F0A500"><ellipse cx="150" cy="120" rx="13" ry="11"/><ellipse cx="58" cy="182" rx="10" ry="8"/><ellipse cx="164" cy="174" rx="9" ry="10"/><ellipse cx="112" cy="104" rx="7" ry="5"/><ellipse cx="128" cy="72" rx="8" ry="4"/></g>
      ${face(112, 156, 1)}`
  };

  const DEFS = `<defs><pattern id="rfHalf" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="#fff"/></pattern></defs>`;
  const KIND = { water: 'drink', orange_juice: 'drink', tea: 'drink', lemonade: 'drink', cola: 'drink', chocolate: 'food', cake: 'food', salad: 'food', cheese: 'food' };
  const WORD = { water: 'water', orange_juice: 'orange juice', tea: 'tea', lemonade: 'lemonade', cola: 'cola', chocolate: 'chocolate', cake: 'cake', salad: 'salad', cheese: 'cheese' };

  function svg(name, o = {}) {
    const body = ITEMS[name] ? ITEMS[name]() : '';
    const size = o.size ? ` width="${o.size}" height="${o.size * 1.1}"` : '';
    return `<svg class="rf rf-${name}" viewBox="-6 -6 212 232"${size} xmlns="${NS}" aria-label="${WORD[name] || name}" role="img">${DEFS}${body}</svg>`;
  }
  function el(name, o = {}) { const t = document.createElement('div'); t.innerHTML = svg(name, o); return t.firstElementChild; }

  global.RisoFood = { svg, el, KIND, WORD, names: Object.keys(ITEMS), drinks: Object.keys(KIND).filter(k => KIND[k] === 'drink'), foods: Object.keys(KIND).filter(k => KIND[k] === 'food') };
})(window);
