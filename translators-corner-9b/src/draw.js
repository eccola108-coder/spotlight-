/* Skies, houses, trees, lamps: still backgrounds as SVG text. GROUND = the line people stand on. */
const GROUND = 700;
let gid = 0;
const grad = (stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = '') => {
  const id = 'g' + (++gid);
  return { id, def: `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}>${stops.map((c, i) => `<stop offset="${Array.isArray(c) ? c[0] : i / (stops.length - 1)}" stop-color="${Array.isArray(c) ? c[1] : c}"/>`).join('')}</linearGradient>` };
};
const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;

function sky(a, b, c, opt = {}) {
  const g = grad([[0, a], [.5, b], [1, c]], 0, 0, 0, 1);
  const rnd = seeded(opt.seed || 7);
  let s = `<defs>${g.def}</defs><rect x="-2400" y="-1400" width="6400" height="1400" fill="${a}"/><rect x="-2400" y="-2" width="6400" height="${GROUND + 30}" fill="url(#${g.id})"/>`;
  if (opt.stars) for (let i = 0; i < opt.stars; i++) s += `<circle cx="${R(rnd() * 2600 - 500)}" cy="${R(rnd() * 620 - 260)}" r="${R(1.4 + rnd() * 2)}" fill="#fff6df" opacity="${R(.35 + rnd() * .5)}"/>`;
  if (opt.moon) s += `<circle cx="${opt.moon[0]}" cy="${opt.moon[1]}" r="92" fill="#fff3d6" opacity=".13"/><circle cx="${opt.moon[0]}" cy="${opt.moon[1]}" r="50" fill="#fbeccb"/><circle cx="${opt.moon[0] - 14}" cy="${opt.moon[1] - 12}" r="9" fill="#ecd7ae" opacity=".7"/><circle cx="${opt.moon[0] + 16}" cy="${opt.moon[1] + 12}" r="13" fill="#ecd7ae" opacity=".6"/>`;
  return s;
}
const cloud = (x, y, s, c, o = .5) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity="${o}"><path d="M-120 20C-130-6-96-18-80-10-74-44-22-52-6-24 18-46 62-30 60-2 88-14 122 0 116 20Z"/></g>`;
const glow = (x, y, r, o = 1) => `<circle class="lit" cx="${x}" cy="${y}" r="${r}" fill="url(#glow)" style="--o:${o}"/>`;
const hill = (y, h, c, k = 0) => `<path fill="${c}" d="M-2400 1000V${y}C-1800 ${y - h} -1300 ${y + h * .3} -800 ${y - h * .4 + k}S100 ${y - h} 520 ${y - h * .2}S1240 ${y - h * 1.2 + k} 1700 ${y - h * .3}S2900 ${y - h} 4000 ${y}V1000Z"/>`;

/* a little house; windows light up with the lanterns */
function house(x, base, w, h, wall, roof, o = {}) {
  const top = base - h, d = shade(wall, -.12), rh = o.rh || w * .42;
  let s = `<path d="M${x} ${top}H${x + w}V${base}H${x}Z" fill="${wall}"/><path d="M${x + w * .72} ${top}H${x + w}V${base}H${x + w * .72}Z" fill="${d}" opacity=".5"/>` +
    `<path d="M${x - 16} ${top + 4}L${x + w * .5} ${top - rh}L${x + w + 16} ${top + 4}Z" fill="${roof}"/><path d="M${x + w * .5} ${top - rh}L${x + w + 16} ${top + 4}H${x + w * .66}Z" fill="${shade(roof, -.14)}"/>`;
  if (o.chim) s += `<path d="M${x + w * .74} ${top - rh * .86}h24v${rh * .5}h-24z" fill="${shade(wall, -.2)}"/><path d="M${x + w * .74 - 4} ${top - rh * .86 - 8}h32v10h-32z" fill="${shade(roof, -.2)}"/>`;
  const win = (wx, wy, ww, wh) => {
    s += `<rect x="${wx - 5}" y="${wy - 5}" width="${ww + 10}" height="${wh + 10}" rx="7" fill="${shade(wall, .45)}"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="4" fill="#6d6b93"/><rect class="lit" x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="4" fill="#ffdc92"/><path d="M${wx + ww / 2} ${wy}v${wh}M${wx} ${wy + wh * .45}h${ww}" stroke="${shade(wall, .45)}" stroke-width="4"/>`;
  };
  const n = o.n || Math.max(1, Math.floor(w / 84)), rows = o.rows || Math.max(1, Math.floor(h / 120));
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    if (o.door !== undefined && j === rows - 1 && i === o.door) {
      const dx = x + w / n * (i + .5) - 24, dy = base - 88;
      s += `<path d="M${dx} ${base}V${dy + 20}Q${dx} ${dy} ${dx + 24} ${dy}T${dx + 48} ${dy + 20}V${base}Z" fill="${o.dc || '#8b6474'}"/><circle cx="${dx + 38}" cy="${base - 40}" r="3.5" fill="#ecd08c"/>`;
    } else win(x + w / n * (i + .5) - 20, top + 28 + j * (h - 20) / rows, 40, Math.min(54, h / rows - 48));
  }
  return s;
}
function tree(x, base, s, c, o = {}) {
  const d = shade(c, -.13), l = shade(c, .16);
  return `<g transform="translate(${x} ${base}) scale(${s})"><path d="M-12 0C-8-50-8-90-10-120L10-120C8-90 10-50 14 0Z" fill="${o.trunk || '#8a6a62'}"/><path d="M-4-96L-34-134M4-90L36-126" stroke="${o.trunk || '#8a6a62'}" stroke-width="8" stroke-linecap="round"/>` +
    `<path fill="${d}" d="M-96-150C-120-196-84-232-60-230-52-280 34-290 52-240 94-244 118-196 92-156 74-116-74-112-96-150Z"/><path fill="${c}" d="M-90-168C-104-204-76-230-54-226-44-272 28-280 44-234 78-238 96-204 78-180 50-150-60-138-90-168Z"/><path fill="${l}" opacity=".7" d="M-62-196C-62-214-46-220-34-216-28-244 6-250 20-234-4-228-22-214-26-198-38-192-52-190-62-196Z"/></g>`;
}
const bush = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${c}" d="M-92 8C-108-24-72-46-54-36-46-70 4-74 14-44 40-62 78-44 72-18 96-20 104 4 92 8Z"/><path fill="${shade(c, .16)}" opacity=".6" d="M-60-20C-56-36-40-38-32-32-24-52-2-52 6-38-12-34-26-22-30-12Z"/></g>`;
const lamp = (x, y, h) => glow(x, y - h - 18, 190, .8) + `<path d="M${x - 5} ${y}V${y - h}h10V${y}Z" fill="#5d5470"/><path d="M${x - 18} ${y}q18-26 36 0Z" fill="#5d5470"/><path d="M${x - 20} ${y - h}h40l8-44h-56Z" fill="#a9a2bd"/><path class="lit" d="M${x - 20} ${y - h}h40l8-44h-56Z" fill="#ffe09a"/><path d="M${x - 32} ${y - h - 42}h64l-22-20h-20Z" fill="#5d5470"/>`;
/* ground with a path in front (that is where the word lanterns wait) */
function ground(c, c2, kind = 'stone') {
  const rnd = seeded(41);
  let s = `<path fill="${c}" d="M-2400 ${GROUND - 34}Q-800 ${GROUND - 46} 0 ${GROUND - 36}T1600 ${GROUND - 36}T4000 ${GROUND - 34}V3400H-2400Z"/><path fill="${c2}" d="M-2400 ${GROUND + 26}Q-800 ${GROUND + 14} 0 ${GROUND + 24}T1600 ${GROUND + 24}T4000 ${GROUND + 26}V3400H-2400Z"/>`;
  const d = shade(c2, -.09), l = shade(c2, .14);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 3200 - 800, y = GROUND + 44 + rnd() * 330;
    s += kind === 'stone' ? `<ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(16 + rnd() * 22)}" ry="${R(4 + rnd() * 4)}" fill="${rnd() > .5 ? d : l}" opacity=".45"/>`
      : `<path d="M${R(x)} ${R(y)}q-4-14-10-18M${R(x)} ${R(y)}q1-16 2-22M${R(x)} ${R(y)}q5-12 12-16" stroke="${rnd() > .5 ? d : l}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`;
  }
  return s;
}
const pennants = (x1, y1, x2, y2, sag, n, cols) => {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag * 2;
  let s = `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="#7b6a78" stroke-width="3"/>`;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, u = 1 - t, px = u * u * x1 + 2 * u * t * mx + t * t * x2, py = u * u * y1 + 2 * u * t * my + t * t * y2;
    s += `<path d="M${R(px - 14)} ${R(py)}h28l-14 32Z" fill="${cols[i % cols.length]}"/>`;
  }
  return s;
};
const FEST = ['#c98a8a', '#ecc98a', '#8fb0a4', '#8fa3c8', '#b893b8'];

/* a row of old-town houses in the distance */
function town(base, seed, pal, x0 = -900, x1 = 2500) {
  const rnd = seeded(seed); let s = '', x = x0;
  while (x < x1) {
    const w = 120 + rnd() * 90, h = 130 + rnd() * 150, c = pal[Math.floor(rnd() * pal.length)];
    s += house(R(x), base, R(w), R(h), c, shade(pal[Math.floor(rnd() * pal.length)], -.25), { rows: h > 210 ? 2 : 1, n: w > 165 ? 2 : 1, chim: rnd() > .5, rh: 40 + rnd() * 40 });
    x += w + 2 + rnd() * 10;
  }
  return s;
}
const note = (x, y, r, c, o) => `<g transform="translate(${R(x)} ${R(y)}) rotate(${R(r)})" fill="${c}" opacity="${R(o * 10) / 10}"><ellipse cx="-9" cy="16" rx="10" ry="7.5"/><path d="M-3 16V-22L22-28V-16L3-11V16Z"/></g>`;
