/* ------------------------------------------------------------------
   Scenery: every scene is drawn at 1600 x 1000 and runs far past its
   edges, so it fills any screen. Things with class "lit" appear when
   the sentence is right and the lanterns light up.
------------------------------------------------------------------- */
const GROUND = 790;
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

/* ---------- the firefly who lights the lanterns ---------- */
class Firefly {
  constructor(parent) {
    this.g = el('g', {}, parent);
    grp(this.g, `<circle cx="-14" cy="20" r="86" fill="url(#glow)"/>`);
    this.w1 = grp(this.g, `<path d="M0 0C-16-54-66-60-62-26-58 0-24 8 0 0Z" fill="#eef1fb" opacity=".85"/><path d="M-10-8Q-30-32-46-30" stroke="#b9c0dc" stroke-width="3" fill="none"/>`);
    this.w2 = grp(this.g, `<path d="M0 0C-6-56 40-74 48-42 52-14 24 6 0 0Z" fill="#f7f8ff" opacity=".9"/><path d="M4-10Q14-38 32-42" stroke="#b9c0dc" stroke-width="3" fill="none"/>`);
    this.b = grp(this.g, `<path d="M10-6C6 26-20 44-38 34-52 24-40-4-18-16Z" fill="#6d5a74"/><path d="M-6 26C-18 40-32 40-40 32-48 22-42 6-34-4-28 10-18 20-6 26Z" fill="#ffdf8a"/><path d="M-26 20Q-34 14-36 6" stroke="#fff5cf" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      `<path d="M8-46Q-2-70-16-70M28-46Q34-70 48-72" stroke="#5b4a66" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="-17" cy="-70" r="6" fill="#ffdf8a"/><circle cx="49" cy="-72" r="6" fill="#ffdf8a"/>` +
      `<path d="M-14-20C-16-46 4-54 18-54S52-46 50-20 34 8 18 8-12 4-14-20Z" fill="#7d6886"/><path d="M-14-20C-12 4 4 8 18 8S48 4 50-20C44-2 30 0 18 0S-8-2-14-20Z" fill="#6d5a74"/><ellipse cx="-3" cy="-9" rx="7" ry="4.5" fill="#e39a92" opacity=".7"/><ellipse cx="39" cy="-9" rx="7" ry="4.5" fill="#e39a92" opacity=".7"/>`);
    this.eo = grp(this.b, `<g fill="#fff"><ellipse cx="7" cy="-24" rx="9.5" ry="11.5"/><ellipse cx="30" cy="-24" rx="9.5" ry="11.5"/></g><g fill="${INK}"><circle cx="9" cy="-23" r="6"/><circle cx="32" cy="-23" r="6"/></g><g fill="#fff"><circle cx="11" cy="-26" r="2.2"/><circle cx="34" cy="-26" r="2.2"/></g>`);
    this.eh = grp(this.b, `<path d="M-1-21Q7-32 15-21M22-21Q30-32 38-21" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`);
    this.m = el('path', { d: 'M11-5Q18 2 26-5', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, this.b);
    this.set({ mood: 'open', flap: 0 });
  }
  set({ mood, flap }) {
    if (mood) { at(this.eo, { display: mood === 'happy' ? 'none' : 'inline' }); at(this.eh, { display: mood === 'happy' ? 'inline' : 'none' }); at(this.m, { d: mood === 'oops' ? 'M12-2Q18-9 25-2' : mood === 'happy' ? 'M9-7Q18 8 28-7Z' : 'M11-5Q18 2 26-5', fill: mood === 'happy' ? '#8a3f46' : 'none' }); }
    if (flap !== undefined) { at(this.w1, { transform: `translate(4 -8) scale(${R(1 - flap * .5)} 1) rotate(${R(flap * 16)})` }); at(this.w2, { transform: `translate(4 -8) scale(${R(1 - flap * .5)} 1) rotate(${R(-flap * 16)})` }); }
  }
}

/* ---------- the cat (rule slides, cover, garden) ---------- */
class Cat {
  constructor(parent, c = '#d59f6c') {
    const d = shade(c, -.16), l = '#f6e7d2', g = this.g = el('g', {}, parent);
    this.tail = el('path', { fill: 'none', stroke: d, 'stroke-width': 22, 'stroke-linecap': 'round' }, g);
    this.bod = grp(g, `<path fill="${c}" d="M-92 0C-116-46-84-92-20-94 48-98 96-70 98-26 100-6 92 0 80 0Z"/><path fill="${d}" opacity=".6" d="M-30-94C-34-78-26-66-18-60-14-70-14-84-14-94ZM6-95C2-80 8-66 18-60 22-70 22-84 22-93ZM42-88C38-76 44-62 54-58 58-66 58-76 57-82Z"/><path fill="${l}" d="M-88-10C-70-40-24-34-8 0L-84 0Z"/>`);
    this.pawB = grp(g, `<path d="M0 0C-8 24-6 46 0 58" stroke="${c}" stroke-width="24" fill="none" stroke-linecap="round"/><circle cx="1" cy="58" r="13" fill="${l}"/>`);
    this.pawA = grp(g, `<ellipse cx="0" cy="0" rx="26" ry="13" fill="${l}"/>`);
    this.hd = grp(g, `<path fill="${c}" d="M-52-28L-48-74-14-52ZM52-28L48-74 14-52Z" stroke="${c}" stroke-width="8" stroke-linejoin="round"/><path fill="#e8a79a" d="M-44-40L-42-62-24-50ZM44-40L42-62 24-50Z"/><path fill="${c}" d="M-60-4C-60-44-30-58 0-58S60-44 60-4C60 30 30 42 0 42S-60 30-60-4Z"/><path fill="${d}" opacity=".7" d="M-8-58C-8-44-4-36 0-32 4-36 8-44 8-58ZM-34-52C-32-42-26-36-20-34-18-42-20-50-22-56ZM34-52C32-42 26-36 20-34 18-42 20-50 22-56Z"/><ellipse cx="0" cy="22" rx="27" ry="18" fill="${l}"/><path fill="#c9746c" d="M-7 10H7L0 18Z"/>` +
      `<path d="M-66 12L-38 16M-64 28L-38 24M66 12L38 16M64 28L38 24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`);
    this.eo = grp(this.hd, `<g fill="${INK}"><ellipse cx="-24" cy="-2" rx="8.5" ry="10.5"/><ellipse cx="24" cy="-2" rx="8.5" ry="10.5"/></g><g fill="#fff"><circle cx="-21" cy="-6" r="3"/><circle cx="27" cy="-6" r="3"/></g>`);
    this.ec = grp(this.hd, `<path d="M-34-2Q-24 8-14-2M14-2Q24 8 34-2" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`);
    this.m1 = grp(this.hd, `<path d="M-10 24Q-5 30 0 22 5 30 10 24" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`);
    this.m2 = grp(this.hd, `<path d="M-9 22Q0 26 9 22 9 36 0 36-9 36-9 22Z" fill="#8a3f46"/>`);
  }
  set({ x, y, s = 1, flip = 1, wake = 0, breath = 0, paw = 0, tail = 0, tilt = 0, open = wake > .4, meow = false }) {
    at(this.g, { transform: tr(x, y, 0, s * flip, s) });
    at(this.bod, { transform: `scale(1 ${Math.round((1 + breath * .025 + wake * .16) * 1000) / 1000})` });
    at(this.hd, { transform: tr(-66 + wake * 4, -38 - wake * 70 - breath * 1.5, tilt - (1 - wake) * 9) });
    at(this.pawA, { transform: tr(-44, -8) });
    at(this.pawB, { transform: tr(-52 - paw * 34, -50 - wake * 6 - paw * 26, paw * 146), opacity: wake > .1 ? 1 : 0 });
    const w = Math.sin(tail * 2.4) * 16;
    at(this.tail, { d: wake > .4 ? `M84-18C140-16 ${R(146 + w)}-60 ${R(130 + w)}-104S${R(150 + w * 1.6)}-150 ${R(166 + w * 1.8)}-146` : `M84-16C136-10 126 8 70 2 40 0 14-2-2-4` });
    at(this.eo, { display: open ? 'inline' : 'none' }); at(this.ec, { display: open ? 'none' : 'inline' });
    at(this.m1, { display: meow ? 'none' : 'inline' }); at(this.m2, { display: meow ? 'inline' : 'none' });
  }
}

/* ---------- the puppy (fireworks scene) ---------- */
class Puppy {
  constructor(parent) {
    const c = '#e9d3b4', d = '#a9775a', g = this.g = el('g', {}, parent);
    this.t = grp(g, `<path d="M0 0C-16-8-28-24-26-38" stroke="${d}" stroke-width="13" fill="none" stroke-linecap="round"/>`);
    this.l = [-34, -20, 28, 42].map((x, i) => [x, el('path', { stroke: i % 2 ? c : shade(c, -.13), 'stroke-width': 15, 'stroke-linecap': 'round', fill: 'none' }, g)]);
    grp(g, `<path fill="${c}" d="M-52-46C-54-70-30-76 0-74S50-78 54-50C56-28 36-24 0-24S-50-26-52-46Z"/><path fill="${d}" d="M-30-74C-34-54-14-48 0-56 10-62 8-74 4-74Z"/>`);
    this.h = grp(g, `<path fill="${c}" d="M-34-6C-36-36-14-46 6-46S42-34 42-8C52-6 54 10 44 16 30 24-6 24-22 16-30 12-34 4-34-6Z"/><path fill="${d}" d="M-22-40C-46-42-54-8-44 14-32 18-24 6-22-8Z"/><ellipse cx="44" cy="-2" rx="8" ry="6.5" fill="${INK}"/><circle cx="16" cy="-14" r="5.6" fill="${INK}"/><circle cx="18" cy="-16" r="2" fill="#fff"/><path d="M42 6Q34 16 20 12" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M26 13Q26 26 33 25 39 23 36 10Z" fill="#dd8a86"/>`);
  }
  set({ x, y, s = 1, flip = 1, run = 0, up = 0, wag = 0, tilt = 0 }) {
    at(this.g, { transform: `translate(${R(x)} ${R(y)}) scale(${s * flip} ${s}) rotate(${R(tilt)})` });
    this.l.forEach(([lx, e], i) => { const a = up ? (i < 2 ? -16 : 18) : Math.sin(run + (i % 2 ? Math.PI : 0) + (i > 1 ? .8 : 0)) * 14 * (run ? 1 : 0); at(e, { d: `M${lx}-34Q${R(lx + a * .3)}-18 ${R(lx + a)}${up ? -10 : -7}` }); });
    at(this.t, { transform: tr(-48, -56, Math.sin(wag) * 18) }); at(this.h, { transform: tr(50, -78, -up * 14) });
  }
}
