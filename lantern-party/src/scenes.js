/* ------------------------------------------------------------------
   The scenes. bg() = still background; build(svg) draws the people and
   returns pose(t, now): t = seconds since the sentence was solved
   (0 = still waiting, everything stands still; dur = the last frame).
------------------------------------------------------------------- */
const wave = (t, a, b) => clamp((t - a) / (b - a), 0, 1);           // 0..1 between two moments
const bounce = (t, sp = 7) => Math.abs(Math.sin(t * sp));
const SCENES = {};

/* a toffee apple hanging from (x, y) = top of the stick; up = stick pointing down in a hand */
const APPLE = (c1, c2) => `<path d="M0 0V44" stroke="#e8d2ac" stroke-width="7" stroke-linecap="round"/><path fill="${c1}" d="M0 40C-14 32-31 42-30 62-29 84-12 94 0 88 12 94 29 84 30 62 31 42 14 32 0 40Z"/><path fill="${c2}" opacity=".55" d="M-29 66C-28 86-12 94 0 88 12 94 29 84 30 62 20 82-10 86-29 66Z"/>`;
function apple(parent) {
  const g = el('g', {}, parent);
  const raw = grp(g, APPLE('#a9b86a', '#7f9450'));
  const cl = 'c' + (++gid);
  const top = grp(g, `<clipPath id="${cl}"><rect class="cr" x="-40" y="95" width="80" height="0"/></clipPath><g clip-path="url(#${cl})">${APPLE('#b8483f', '#7f2f35')}<path d="M-17 52Q-22 62-17 74" stroke="#ffd9b8" stroke-width="6" stroke-linecap="round" fill="none"/></g>`);
  const cr = top.querySelector('.cr'); cr._c = {};
  return { g, set(x, y, r, dip) { at(g, { transform: tr(x, y, r) }); at(cr, { y: R(95 - dip * 66), height: R(dip * 70) }); } };
}

/* 1. Marge's toffee-apple stall ------------------------------------------------ */
SCENES.stall = {
  dur: 8.6,
  bg() {
    const aw = []; for (let i = 0; i < 9; i++) { const x = 470 + i * 73.4; aw.push(`<path d="M${R(x + 18)} 316H${R(x + 91 - (i > 4 ? 6 : 0))}L${R(x + 73.4)} 400H${R(x)}Z" fill="${i % 2 ? '#f3e6d2' : '#c2797a'}"/><path d="M${R(x)} 398h73.4v14q-36.7 38-73.4 0Z" fill="${i % 2 ? '#e4d3ba' : '#ab6467'}"/>`); }
    return sky('#8a86b4', '#c4a1b8', '#f2cdab', { stars: 16 }) + cloud(260, 380, 1.1, '#fbe3d6', .5) + cloud(1380, 340, .9, '#fbe3d6', .45) +
      `<g opacity=".8">${town(GROUND - 30, 11, ['#b7a0b6', '#c7a9ab', '#a99ab8', '#cfb3a6'])}</g>` + ground('#a98f9d', '#c0a5a5') +
      lamp(230, GROUND + 6, 270) + lamp(1410, GROUND + 6, 270) +
      glow(800, 520, 430, .75) +
      `<path d="M506 402H526V800H506ZM1074 402H1094V800H1074Z" fill="#8a6a66"/><path d="M526 404H1074V642H526Z" fill="#6f5a72" opacity=".55"/>` +
      `<g>${aw.join('')}</g>`;
  },
  build(svg) {
    const kid = new Person(svg, CAST.mia), kid2 = new Person(svg, CAST.leo);
    const m = new Person(svg, { ...CAST.marge, s: 1.15, shadow: false, legs: false, armU: 70, armL: 66 });
    // counter, crate with raw apples, pot
    grp(svg, `<path d="M478 640H1122V668H478Z" fill="#a67b68"/><path d="M492 668H1108V806H492Z" fill="#8f6a62"/><path d="M492 668H1108V684H492Z" fill="#6f5157" opacity=".5"/><path d="M478 640H1122V648H478Z" fill="#c39a80"/>` +
      [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${492 + i * 88} 668V806" stroke="#7a5856" stroke-width="4"/>`).join('') +
      `<g transform="translate(800 742)"><ellipse rx="104" ry="46" fill="#f3e6d2"/><ellipse rx="94" ry="37" fill="none" stroke="#c2797a" stroke-width="4"/><g transform="translate(0 -40) scale(.86)">${APPLE('#b8483f', '#7f2f35')}</g></g>` +
      `<path d="M596 640L606 620H760L770 640Z" fill="#d9d2df"/><path d="M596 634H770V642H596Z" fill="#b9b0c6"/>`);
    const crate = grp(svg, `<g>${[[990, 594], [1026, 590], [1062, 595]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24" fill="#a9b86a"/><path d="M${x - 10} ${y - 8}q4-8 12-8" stroke="#dbe3a8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x} ${y - 22}V${y - 52}" stroke="#e8d2ac" stroke-width="7" stroke-linecap="round"/>`).join('')}</g><path d="M964 598H1088L1080 640H972Z" fill="#c09a74"/><path d="M964 598H1088V610H964ZM969 620H1084L1082 630H970Z" fill="#a88060"/>`);
    const potB = grp(svg, `<g transform="translate(34 0)"><ellipse cx="862" cy="574" rx="62" ry="15" fill="#8a4f45"/><ellipse cx="862" cy="578" rx="54" ry="11" fill="#d08a4c"/><path d="M826 577Q846 570 866 576" stroke="#f3c78a" stroke-width="4" fill="none" stroke-linecap="round"/></g>`);
    const ap = [0, 1, 2].map(() => apple(svg));
    const potF = grp(svg, `<g transform="translate(34 0)"><path d="M800 574C802 590 836 594 862 594S922 590 924 574L916 626C914 640 892 642 862 642S810 640 808 626Z" fill="#b9735f"/><path d="M802 584C806 598 838 602 862 602 880 602 900 600 912 594L908 626C904 640 892 642 862 642S810 640 808 626Z" fill="#9b5a50" opacity=".55"/><path d="M822 604Q822 622 830 630" stroke="#efb79a" stroke-width="6" fill="none" stroke-linecap="round"/></g>`);
    const steam = [0, 1, 2].map(i => el('path', { fill: 'none', stroke: '#fff7ea', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0 }, svg));
    const front = el('g', {}, svg);
    [m.AL.G, m.AR.G].forEach(a => { /* arms work in front of the counter */ });
    const armG = el('g', {}, svg); armG.appendChild(m.AL.G); armG.appendChild(m.AR.G);
    svg.insertBefore(armG, potB);
    const spark = [0, 1, 2, 3, 4].map(() => el('path', { d: 'M0-14Q2-2 14 0 2 2 0 14-2 2-14 0-2-2 0-14Z', fill: '#fff1c4', opacity: 0 }, front));
    const place = [724, 680, 636], C = 2.7;
    return (t, now) => {
      const i = Math.min(2, Math.floor(t / C)), u = t <= 0 ? -1 : t - i * C, done = t >= C * 3;
      let hr = [940, 600], hl = [690, 600], lx = .3, ly = .5, mouth = 'smile', eye = 'open', tilt = 0, lean = 0;
      const rest = [1000, 545];
      if (u >= 0 && !done) {
        hr = kf(u, [[0, [940, 600]], [.35, rest], [.75, [900, 470]], [1.02, [896, 526]], [1.28, [900, 530]], [1.58, [936, 420]], [1.72, [936, 424]], [2, [796, 566]], [2.3, [940, 600]]]);
        hl = kf(u, [[1.5, [690, 600]], [1.95, [784, 568]], [2.08, [784, 568]], [2.45, [place[i], 540]], [2.7, [690, 600]]]);
        lx = kf(u, [[0, .4], [.35, 1], [1.2, .6], [1.6, .8], [2.3, -.8], [2.7, .3]]); ly = kf(u, [[0, .5], [1.2, .9], [1.6, -.5], [2.1, .8]]); lean = kf(u, [[0, 0], [.35, 6], [.8, 2], [1.7, 2], [2.45, -5], [2.7, 0]]);
        if (u > 1.4 && u < 2) { mouth = 'open'; eye = 'happy'; } tilt = kf(u, [[0, 0], [1.2, 5], [1.6, -5], [2.5, 0]]);
      }
      if (done) { hr = [945, 470]; hl = [685, 470]; mouth = 'open'; eye = 'happy'; lx = 0; ly = 0; }
      m.set({ x: 815, y: 842, lx, ly, mouth, eye, tilt, lean, elbow: 1 }, now);
      m.set({ hl: m.loc(...hl), hr: m.loc(...hr) }, now);
      at(armG, { transform: m.g._c.transform });
      ap.forEach((a, k) => {
        const v = t <= 0 ? -1 : t - k * C;
        a.g.style.display = v < .33 && t < k * C + .33 ? 'none' : '';
        const W = v < 2.02 ? m.world(m.HR) : m.world(m.HL);
        const dip = kf(v, [[.95, 0], [1.15, 1]], x => x);
        if (v >= 2.45 || t >= C * (k + 1)) a.set(place[k], 532, 0, 1); else a.set(W[0], W[1] - 6, kf(v, [[.35, 0], [.6, -10], [1, 0], [1.6, 8], [1.95, 0]]), dip);
      });
      steam.forEach((s, k) => { const ph = (now * .45 + k / 3) % 1, x = 872 + k * 26, y = 560 - ph * 90; at(s, { d: `M${R(x)} ${R(y)}q${R(10 * Math.sin(ph * 6))}-14 0-26t0-24`, opacity: t > 0 && t < this.dur ? R(Math.sin(ph * Math.PI) * 4) / 10 : 0 }); });
      const sp = u >= 1.45 && !done ? wave(u, 1.45, 2.05) : 0;
      spark.forEach((s, k) => { const a = k * 1.26 + 1, W = m.world(m.HR); at(s, { opacity: sp > 0 && sp < 1 ? R(Math.sin(sp * Math.PI) * 10) / 10 : 0, transform: tr(W[0] + Math.cos(a) * (40 + sp * 40), W[1] + 58 + Math.sin(a) * (40 + sp * 40), sp * 60, .7 + sp * .6) }); });
      const j = t > 0 ? bounce(t, 5) * (done ? .0 : 1) : 0;
      kid.set({ x: 350, y: GROUND + 14 - j * 16, lift: -j * 16, lx: .8, ly: -.1, mouth: t > 0 ? 'open' : 'soft', eye: t > 0 && done ? 'happy' : 'open', hl: t > 0 ? [-86, -196 + j * 14] : [-20, -96], hr: t > 0 ? [86, -196 + j * 14] : [16, -98], bl: t > 0 ? -1 : 1, br: t > 0 ? 1 : -1 }, now);
      kid2.set({ x: 1235, y: GROUND + 14, flip: -1, lx: .7, mouth: t > 1.4 ? 'open' : 'smile', eye: t > 4 ? 'happy' : 'open', tilt: t > 0 && !done ? Math.sin(t * 3) * 4 : 0, hr: t > 0 ? [40, -118 + Math.sin(t * 9) * 5] : [47, -70], hl: t > 0 ? [28, -122 - Math.sin(t * 9) * 5] : [-47, -70] }, now);
    };
  }
};

/* 2. Ben and the photo booth ---------------------------------------------------- */
SCENES.booth = {
  dur: 7,
  bg() {
    const b = []; for (let i = 0; i < 8; i++) b.push(`<circle cx="${574 + i * 44}" cy="357" r="8" fill="#b9a9b4"/><circle class="lit" cx="${574 + i * 44}" cy="357" r="8" fill="#ffe9ae"/>`);
    return sky('#7f8db8', '#b4a6ca', '#efc9b4', { stars: 14, moon: [250, 392] }) + cloud(1290, 372, 1, '#f3dcdc', .45) +
      `<g opacity=".8">${town(GROUND - 30, 23, ['#a6a3c2', '#b9a9c0', '#c9b0b2', '#9fa6bf'])}</g>` + ground('#a097ad', '#bfaab0') +
      lamp(150, GROUND + 6, 280) + pennants(-300, 420, 548, 372, 46, 15, FEST) + pennants(912, 372, 1800, 420, 46, 15, FEST) + glow(730, 560, 380, .7) +
      `<path d="M548 336Q548 322 562 322H898Q912 322 912 336V806H548Z" fill="#6d95a0"/><path d="M850 322H898Q912 322 912 336V806H850Z" fill="#567c89" opacity=".6"/><rect x="560" y="342" width="340" height="30" rx="15" fill="#4f7280"/>${b.join('')}` +
      `<path d="M580 392H800V806H580Z" fill="#4a4763"/><path d="M580 392H800V806H580Z" class="lit" fill="#8a7690"/><rect x="822" y="420" width="68" height="196" rx="8" fill="#f4ead9"/>` +
      ['#c98a8a', '#8fa3c8', '#8fb0a4'].map((c, i) => `<rect x="831" y="${430 + i * 60}" width="50" height="50" rx="5" fill="${c}"/><circle cx="856" cy="${452 + i * 60}" r="11" fill="#f5dcc6"/><path d="M838 ${480 + i * 60}q18-26 36 0Z" fill="#f4ead9"/>`).join('') + `<rect x="836" y="650" width="42" height="12" rx="6" fill="#3f5a66"/>`;
  },
  build(svg) {
    const back = el('g', {}, svg), ben = new Person(back, CAST.ben);
    const cur = el('g', {}, svg);
    const folds = []; for (let i = 0; i < 7; i++) folds.push(`<path d="M${i * 31.6} 0H${(i + 1) * 31.6}V${318 + (i % 2) * 8}Q${i * 31.6 + 16} ${334 + (i % 2) * 6} ${i * 31.6} ${318 + (i % 2) * 8}Z" fill="${i % 2 ? '#c17a7c' : '#b1686d'}"/>`);
    grp(cur, folds.join(''));
    grp(svg, `<path d="M572 384H808V400H572Z" fill="#d9c3a0"/><path d="M548 800H912V812H548Z" fill="#567c89"/><path d="M572 392H586V806H572ZM794 392H808V806H794Z" fill="#7fa7b1"/>`);
    const strip = grp(svg, `<rect x="0" y="0" width="34" height="96" rx="4" fill="#f9f2e4"/><rect x="5" y="6" width="24" height="25" fill="#5b7fb2"/><rect x="5" y="35" width="24" height="25" fill="#c4635d"/><rect x="5" y="64" width="24" height="25" fill="#ecc873"/>`);
    svg.appendChild(el('g', {}));
    const mask = grp(svg, `<path d="M826 612H888V664H826Z" fill="#6d95a0"/><rect x="836" y="650" width="42" height="12" rx="6" fill="#3f5a66"/><path d="M850 612H888V664H850Z" fill="#567c89" opacity=".35"/>`);
    const zoe = new Person(svg, CAST.zoe), front = el('g', {}, svg);
    const flash = el('rect', { x: 586, y: 400, width: 208, height: 404, fill: '#fffbe8', opacity: 0 }, back);
    const dust = [0, 1, 2, 3].map(() => el('circle', { fill: '#f3e6da', opacity: 0, r: 10 }, front));
    return (t, now) => {
      const o = io(wave(t, .25, .9));
      at(cur, { transform: `translate(${R(586 + o * 164)} 396) scale(${R((1 - o * .8) * 100) / 100} 1)` });
      const out = t > .95; if (out !== (ben.g.parentNode === front)) (out ? front : back).appendChild(ben.g);
      const j = wave(t, .95, 1.9), x = lerp(690, 1130, io(j) * .4 + j * .6), y = GROUND + 14 - Math.sin(j * Math.PI) * 235;
      const land = t > 1.9, sq = land ? 1 - Math.sin(wave(t, 1.9, 2.25) * Math.PI) * .12 : 1;
      const fly = j > 0 && j < 1, fist = t > 4.3;
      const hop = fist ? Math.sin(wave(t, 4.3, 5) * Math.PI) * 70 : 0;
      ben.set({
        x, y: out ? y - hop : GROUND + 6, py: land ? Math.sin(wave(t, 1.9, 2.25) * Math.PI) * 26 : 0, sq, lift: out ? GROUND + 14 - y + hop : 0,
        lean: fly ? 16 : 0, tilt: fly ? -8 : land ? Math.sin(wave(t, 2.4, 3.4) * Math.PI) * 5 : 0, wind: t < .95 ? .12 : clamp(.9 - wave(t, 2, 3) * .35, .3, 1), cw: Math.min(t, this.dur),
        hl: fly ? [-46, -84] : fist ? [-42, -78] : [-42, -84], hr: fly ? [84, -214] : fist ? [44, -232] : [42, -84],
        bl: 1, br: fly || fist ? 1 : -1, fl: fly ? [-52, -14] : land ? [-27, hop ? 4 : 0] : [-17, 0], fr: fly ? [4, 22] : [land ? 27 : 17, 0], kl: fly ? 1 : 1, kr: fly ? -1 : -1,
        eye: t > 4.3 ? 'happy' : 'open', mouth: t > .9 ? 'open' : 'smile', lx: land ? -.3 : .3
      }, now);
      dust.forEach((d, k) => { const u = wave(t, 1.9, 2.5); at(d, { cx: R(1130 + [-1, 1, -1.5, 1.5][k] * (40 + u * 46)), cy: R(GROUND + 8 - u * 18 * (k % 2 + 1)), r: R(8 + u * 14), opacity: u > 0 && u < 1 ? R((1 - u) * 6) / 10 : 0 }); });
      const f = [2.7, 3.1, 3.5].reduce((m, s) => Math.max(m, t > s && t < s + .22 ? 1 - (t - s) / .22 : 0), 0);
      at(flash, { opacity: R(f * 9) / 10 });
      const sd = io(wave(t, 3.7, 4.6)); at(strip, { transform: tr(840, 562 + sd * 92), opacity: t > 3.6 ? 1 : 0 });
      const c = t > 1.6 ? Math.sin(t * 13) : 0, cl = t > 1.6;
      zoe.set({ x: 350, y: GROUND + 14 - (cl && t < this.dur ? bounce(t, 6) * 12 : 0), lx: .9, mouth: cl ? 'open' : t > .3 ? 'wow' : 'soft', eye: t > 4.4 ? 'happy' : 'open', hl: cl ? [8 - Math.abs(c) * 24, -138] : [-47, -70], hr: cl ? [30 + Math.abs(c) * 24, -138] : [47, -70] }, now);
    };
  }
};

/* 3. Fireworks, and nobody looks ------------------------------------------------- */
SCENES.fireworks = {
  dur: 9,
  bg() {
    const r = seeded(5); let sk = '';
    for (let x = -900; x < 2500;) { const w = 50 + r() * 70, h = 60 + r() * 150; sk += `<rect x="${R(x)}" y="${R(700 - h)}" width="${R(w)}" height="${R(h + 60)}" fill="#6a628f"/>`; for (let k = 0; k < 4; k++) if (r() > .35) sk += `<rect class="lit" x="${R(x + 10 + (k % 2) * w * .42)}" y="${R(716 - h + (k >> 1) * 34)}" width="10" height="14" rx="2" fill="#f6d79a" style="--o:.8"/>`; x += w + 4; }
    return sky('#4f5387', '#7a6fa2', '#c596ac', { stars: 60 }) + sk + hill(730, 60, '#6c7a86') + ground('#76907f', '#8aa386', 'grass') +
      bush(110, 772, 1.1, '#5f7c70') + bush(1500, 770, 1.2, '#5f7c70') +
      `<path d="M330 852L470 786H1130L1270 852Z" fill="#c98a86"/><path d="M330 852L470 786H1130L1270 852Z" fill="none" stroke="#f0ddcc" stroke-width="6" stroke-linejoin="round"/><path d="M436 852L556 786M590 852L664 786M744 852L776 786M900 852L886 786M1056 852L998 786M1170 852L1092 786M400 820H1200" stroke="#f0ddcc" stroke-width="5" opacity=".55"/>`;
  },
  build(svg) {
    // [x, y, size, colour, start, hold: this one stays in the sky at the end]
    const FW = [[330, 430, 180, '#f3cf8e', .1], [1250, 410, 200, '#eea9a6', .6], [790, 420, 220, '#b9cdf0', 1.2], [520, 470, 150, '#e3b4dc', 1.9], [1080, 450, 180, '#f3cf8e', 2.5], [260, 400, 170, '#c4e0b9', 3.1], [1370, 450, 180, '#b9cdf0', 3.7], [760, 410, 220, '#eea9a6', 4.3], [1130, 420, 180, '#e3b4dc', 5], [450, 440, 180, '#b9cdf0', 5.6], [800, 440, 200, '#f3cf8e', 6.2], [250, 420, 170, '#eea9a6', 7.5, 1], [800, 410, 215, '#f3cf8e', 7.7, 1], [1330, 420, 190, '#b9cdf0', 7.6, 1]];
    const fw = FW.map(([x, y, rr, c]) => { const g = el('g', { opacity: 0 }, svg); return { g, halo: el('circle', { cx: x, cy: y, r: 1, fill: c, opacity: .16 }, g), tail: el('path', { stroke: c, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0 }, svg), rays: [...Array(28)].map((_, i) => el('path', { stroke: i % 2 ? c : '#fff4d8', 'stroke-width': i % 2 ? 7 : 5, 'stroke-linecap': 'round' }, g)), dots: [...Array(14)].map(() => el('circle', { r: 5, fill: '#fff4d8' }, g)) }; });
    const zoe = new Person(svg, CAST.zoe), sam = new Person(svg, CAST.sam), mia = new Person(svg, CAST.mia), pup = new Puppy(svg);
    const ball = grp(svg, `<circle r="21" fill="#c4635d"/><path d="M-20-6Q0 6 20-6M-20 6Q0-6 20 6" stroke="#f4ead9" stroke-width="5" fill="none"/>`);
    const sit = { py: 62, fl: [14, 2], fr: [-14, 2], knL: [-92, -20], knR: [92, -20] };
    return (t, now) => {
      FW.forEach(([x, y, rr], i) => {
        const f = fw[i], s = FW[i][4], up = wave(t, s, s + .55), b = FW[i][5] ? Math.min(.42, wave(t, s + .55, s + 2.2)) : wave(t, s + .55, s + 2.2);
        at(f.tail, up > 0 && up < 1 ? { d: `M${x} ${R(lerp(720, y, up))}V${R(lerp(720, y, up) + 60 * (1 - up) + 10)}`, opacity: .9 } : { opacity: 0 });
        if (b > 0 && b < 1) {
          const e = 1 - Math.pow(1 - b, 3), q = R(clamp((1 - b) * 1.7, 0, 1) * 10) / 10;
          at(f.g, { opacity: q }); at(f.halo, { r: R(rr * e) });
          f.rays.forEach((r, k) => { const a = k / 28 * 6.283, R1 = rr * e * (k % 2 ? 1 : .62), R0 = R1 * lerp(.35, .86, b), dr = b * b * 40; at(r, { d: `M${R(x + Math.cos(a) * R0)} ${R(y + Math.sin(a) * R0 + dr * .7)}L${R(x + Math.cos(a) * R1)} ${R(y + Math.sin(a) * R1 + dr)}` }); });
          f.dots.forEach((d, k) => { const a = (k + .5) / 14 * 6.283; at(d, { cx: R(x + Math.cos(a) * rr * e * 1.12), cy: R(y + Math.sin(a) * rr * e * 1.12 + b * b * 50) }); });
        } else at(f.g, { opacity: 0 });
      });
      // the ball goes sam -> puppy -> mia -> puppy -> sam
      const P = 2.25, n = Math.floor(t / P), u = (t % P) / P, dir = n % 2 ? -1 : 1, act = t > 0 && t < this.dur;
      const A = [650, 742], B = [1010, 742];
      let bx = 806, by = 826, px = 806, py = GROUND + 56, run = 0, up = 0;
      if (act) {
        const p = dir > 0 ? A : B, q = dir > 0 ? B : A, w = wave(u, .12, .78);
        bx = lerp(p[0], q[0], w); by = lerp(p[1], q[1], w) - Math.sin(w * Math.PI) * 150;
        px = 806 + dir * lerp(-70, 90, io(wave(u, .1, .8))); const J = wave(u, .3, .72); py -= Math.sin(J * Math.PI) * 62; up = J > 0 && J < 1 ? 1 : 0; run = up ? 0 : now * 18;
      }
      if (t >= this.dur) { bx = 878; by = 826; }
      pup.set({ x: px, y: py, s: 1, flip: dir, run, up, wag: t > 0 ? now * 16 : 0, tilt: up ? -10 : 0 });
      at(ball, { transform: tr(bx, by, bx * 1.4) });
      const L = [(bx - 640) / 260, (by - 700) / 160], look = x => ({ lx: clamp((bx - x) / 220, -1, 1), ly: clamp((by - 660) / 160, -.4, 1) });
      const e = t > 0 ? 'open' : 'smile', hap = act ? 'open' : t >= this.dur ? 'happy' : 'open';
      const catchA = act && dir > 0 && u < .3 || act && dir < 0 && u > .6, catchB = act && dir < 0 && u < .3 || act && dir > 0 && u > .6;
      const hd = (P1, on, sd) => on ? [P1.loc(bx - 14, by + 4), P1.loc(bx + 14, by + 4)] : [[-36, -44], [36, -44]];
      sam.set({ x: 560, y: GROUND + 34, ...sit, ...look(560), mouth: e, eye: hap }, now); const hs = hd(sam, catchA); sam.set({ hl: hs[0], hr: hs[1] }, now);
      mia.set({ x: 1070, y: GROUND + 34, ...sit, ...look(1070), mouth: e, eye: hap }, now); const hm = hd(mia, catchB); mia.set({ hl: hm[0], hr: hm[1] }, now);
      const cl = Math.abs(Math.sin(t * 10));
      zoe.set({ x: 352, y: GROUND + 30, ...sit, ...look(372), mouth: e, eye: hap, hl: act ? [4 - cl * 20, -92] : [-34, -44], hr: act ? [26 + cl * 20, -92] : [34, -44], tilt: act ? Math.sin(t * 4) * 4 : 0 }, now);
    };
  }
};

/* 4. Friends, a samovar and pancakes ----------------------------------------------- */
SCENES.table = {
  dur: 8.4,
  bg() {
    const birch = (x, h) => `<path d="M${x - 13} 800L${x - 9} ${800 - h}H${x + 9}L${x + 13} 800Z" fill="#f1ebe6"/>` + [.12, .3, .42, .58, .74, .88].map((k, i) => `<path d="M${x + (i % 2 ? -10 : 2)} ${R(800 - h * k)}q6-5 11 0" stroke="#6b6275" stroke-width="6" stroke-linecap="round" fill="none"/>`).join('');
    const leaves = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` + `<path fill="#b9a45e" d="M-120 30C-150-40-96-90-46-84-30-140 60-138 76-84 134-84 152-10 112 34 70 74-88 78-120 30Z"/><path fill="#d3bd78" opacity=".8" d="M-96 4C-104-44-66-66-32-60-16-104 44-102 56-66 20-60-6-40-16-14-46 10-76 14-96 4Z"/></g>`;
    let carve = ''; for (let i = 0; i < 13; i++) carve += `<path d="M${566 + i * 36} 420l18 20 18-20Z" fill="#f2e2cc"/>`;
    return sky('#7fa1ae', '#bab8bf', '#f2d2b2', { stars: 8 }) + cloud(420, 360, 1, '#fbeade', .55) + cloud(1220, 330, 1.2, '#fbeade', .5) + hill(740, 90, '#a3aa97') + ground('#a9ac86', '#bdb58c', 'grass') +
      `<path d="M560 420H1040V780H560Z" fill="#a87c66"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M560 ${440 + i * 48}H1040" stroke="#8d6555" stroke-width="5"/>`).join('') +
      `<path d="M520 426L800 262 1080 426Z" fill="#8f6a72"/><path d="M800 262L1080 426H930Z" fill="#7a5863"/><path d="M520 426L800 262 1080 426" stroke="#f2e2cc" stroke-width="13" fill="none" stroke-linejoin="round"/>${carve}` +
      [640, 880].map(x => `<path d="M${x - 14} 480H${x + 94}V610H${x - 14}Z" fill="#f2e2cc"/><path d="M${x} 494H${x + 80}V598H${x}Z" fill="#6d6b93"/><path class="lit" d="M${x} 494H${x + 80}V598H${x}Z" fill="#ffdc92"/><path d="M${x + 40} 494v104M${x} 536h80" stroke="#f2e2cc" stroke-width="6"/>`).join('') +
      glow(800, 560, 440, .7) + birch(250, 520) + birch(1370, 540) + leaves(240, 330, 1.25) + leaves(1378, 320, 1.35) + pennants(262, 430, 560, 440, 34, 6, FEST) + pennants(1040, 440, 1360, 430, 34, 6, FEST);
  },
  build(svg) {
    const Y = 752, zoe = new Person(svg, { ...CAST.zoe, s: 1.12, armsTop: true, shadow: false }), sam = new Person(svg, { ...CAST.sam, s: 1.12, armsTop: true, shadow: false }), mia = new Person(svg, { ...CAST.mia, s: 1.12, armsTop: true, shadow: false });
    let em = ''; for (let x = 372; x < 1230; x += 44) em += `<path d="M${x} 742l12 12-12 12-12-12Z" fill="#bd6a68"/><path d="M${x + 22} 748l6 6-6 6-6-6Z" fill="#bd6a68"/>`;
    grp(svg, `<path d="M340 660L372 644H1228L1260 660V782Q1240 796 1220 782 1200 768 1180 782 1160 796 1140 782 1120 768 1100 782 1080 796 1060 782 1040 768 1020 782 1000 796 980 782 960 768 940 782 920 796 900 782 880 768 860 782 840 796 820 782 800 768 780 782 760 796 740 782 720 768 700 782 680 796 660 782 640 768 620 782 600 796 580 782 560 768 540 782 520 796 500 782 480 768 460 782 440 796 420 782 400 768 380 782 360 796 340 782Z" fill="#f6eee2"/><path d="M340 660L372 644H1228L1260 660Z" fill="#fffaf0"/><path d="M340 660H1260V674H340Z" fill="#e6d8c6"/><path d="M340 728H1260M340 780H340" stroke="#bd6a68" stroke-width="4"/>${em}`);
    // samovar
    grp(svg, `<g transform="translate(672 652)"><path d="M-44 0H44L34-16H-34Z" fill="#b08a45"/><path d="M-34-16C-60-60-56-128-40-142H40C56-128 60-60 34-16Z" fill="#dcb765"/><path d="M-34-16C-60-60-56-128-40-142H-20C-34-110-34-50-14-16Z" fill="#f1d690"/><path d="M20-142H40C56-128 60-60 34-16H14C32-50 34-110 20-142Z" fill="#bd9548"/><path d="M-46-142H46V-152H-46Z" fill="#b08a45"/><path d="M-22-152C-22-166 22-166 22-152Z" fill="#dcb765"/><path d="M-52-96C-78-100-78-70-54-74M52-96C78-100 78-70 54-74" stroke="#8a6a55" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-6-46H6V-30H-6ZM-4-36H-20" fill="#b08a45" stroke="#b08a45" stroke-width="8" stroke-linecap="round"/><g fill="none" stroke="#c98d55" stroke-width="10"><circle cx="-26" cy="-64" r="0"/></g><path d="M-26-170C-30-200 30-200 26-170 24-156-24-156-26-170Z" fill="#f6eee2"/><path d="M-26-176C-48-190-42-164-24-166" stroke="#f6eee2" stroke-width="6" fill="none"/><path d="M24-178L44-192" stroke="#f6eee2" stroke-width="9" stroke-linecap="round"/><circle cx="0" cy="-174" r="8" fill="#bd6a68"/><circle cx="0" cy="-198" r="6" fill="#bd6a68"/></g>`);
    // pancakes on a plate, jam, pies
    grp(svg, `<ellipse cx="930" cy="652" rx="92" ry="15" fill="#dfe4ec"/><ellipse cx="930" cy="649" rx="92" ry="13" fill="#fbfbfa"/>`);
    const pan = [0, 1, 2, 3, 4, 5].map(i => grp(svg, `<ellipse cx="${930 + (i % 2 ? 4 : -3)}" cy="${640 - i * 9}" rx="66" ry="12" fill="#c98f4e"/><ellipse cx="${930 + (i % 2 ? 4 : -3)}" cy="${637 - i * 9}" rx="66" ry="11" fill="#eabf78"/><path d="M${896 + i * 6} ${638 - i * 9}q20-6 42-2" stroke="#d59f58" stroke-width="4" fill="none" stroke-linecap="round"/>`));
    grp(svg, `<g transform="translate(1150 652)"><path d="M-34-34H34C34-8 20 0 0 0S-34-8-34-34Z" fill="#8fa3c8"/><ellipse cy="-34" rx="34" ry="9" fill="#a5466f"/><path d="M8-36L26-66" stroke="#dcb765" stroke-width="7" stroke-linecap="round"/></g>` +
      `<g transform="translate(464 652)"><ellipse rx="70" ry="12" fill="#fbfbfa"/><path d="M-52-6C-52-30-10-30-8-6ZM6-6C6-30 48-30 50-6Z" fill="#cf9555"/><path d="M-34-22C-34-44 26-44 28-22Z" fill="#dba564"/><path d="M-24-28q24-12 44 0" stroke="#f0cd98" stroke-width="5" fill="none" stroke-linecap="round"/></g>`);
    const cake = grp(svg, `<path d="M-30 14Q0-34 30 14Q0 26-30 14Z" fill="#eabf78"/><path d="M-30 14Q0 26 30 14L26 6Q0 16-26 6Z" fill="#c98f4e"/><path d="M-6-8Q4-2 8 10" stroke="#d59f58" stroke-width="4" fill="none"/><path d="M-12 14Q0 22 14 14" stroke="#a5466f" stroke-width="6" stroke-linecap="round" fill="none"/>`);
    const cup = grp(svg, `<path d="M-24-20H24C24 8 14 18 0 18S-24 8-24-20Z" fill="#f9f6f0"/><path d="M23-14C44-18 42 8 17 6" stroke="#f9f6f0" stroke-width="7" fill="none"/><path d="M-20-6H20" stroke="#7f9fc4" stroke-width="5"/><ellipse cy="-20" rx="24" ry="6" fill="#b5743f"/>`);
    const pie = grp(svg, `<path d="M-30 6C-34-22 32-22 30 6 24 14-24 14-30 6Z" fill="#dba564"/><path d="M-18-6q18-10 34 0" stroke="#f0cd98" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    const st = [0, 1, 2, 3].map(() => el('path', { fill: 'none', stroke: '#fffaf0', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0 }, svg));
    [cake, cup, pie].forEach(x => { x._o = 1; });
    return (t, now) => {
      const act = t > 0 && t < this.dur;
      const mouthOf = (P, dy = 30) => { const w = P.world([P.hc[0], P.hc[1] + dy]); return w; };
      const eat = (T0, per) => { const u = ((t - T0) % per) / per; return t > T0 && act ? { k: Math.sin(clamp(wave(u, 0, .3) - wave(u, .55, .85), 0, 1) * Math.PI / 2), u } : { k: 0, u: 0 }; };
      const a = eat(.2, 2.7), b = eat(1.1, 2.9), c = eat(.8, 2.6);
      const go = (P, x, e, prop, home, off) => {
        const chew = act && e.u > .5, sm = e.k > .75;
        P.set({ x, y: Y, tilt: e.k * 3 * (x > 800 ? -1 : 1), ly: e.k > .5 ? .5 : 0, mouth: sm ? 'wow' : chew ? (Math.sin(now * 16) > 0 ? 'chew' : 'soft') : t > 0 ? 'open' : 'smile', eye: chew || t >= this.dur ? 'happy' : 'open', lx: 0 }, now);
        const m = mouthOf(P), at2 = mix2(home, [m[0] + off, m[1] + 12], e.k);
        P.set({ hl: P.loc(at2[0] - 30, at2[1] + 8), hr: P.loc(at2[0] + 30, at2[1] + 8), bl: 1, br: -1 }, now);
        at(prop, { transform: tr(at2[0], at2[1], e.k * -4) });
      };
      go(zoe, 520, c, pie, [548, 628], 0); go(sam, 800, b, cup, [796, 628], 0); go(mia, 1062, a, cake, [1050, 626], 0);
      const eaten = t > 5.6 ? 3 : t > 2.9 ? 2 : t > .2 ? 1 : 0;
      pan.forEach((p, i) => { p._c = p._c || {}; at(p, { opacity: i >= 6 - eaten ? 0 : 1 }); });
      st.forEach((s, k) => { const ph = (now * .4 + k / 4) % 1, x = k < 2 ? 660 + k * 22 : 920 + (k - 2) * 30, y = (k < 2 ? 440 : 580) - ph * 70; at(s, { d: `M${x} ${R(y)}q${R(12 * Math.sin(ph * 6))}-12 0-24t0-20`, opacity: act ? R(Math.sin(ph * Math.PI) * 5) / 10 : 0 }); });
    };
  }
};

/* 5. The lazy garden ---------------------------------------------------------------- */
SCENES.garden = {
  dur: 9,
  bg() {
    let fence = ''; for (let x = -1200; x < 2800; x += 46) fence += `<path d="M${x} 772V676l15-16 15 16V772Z" fill="#e9dccb"/>`;
    return sky('#8aa6bc', '#c5bcc6', '#f4d7b4', { stars: 6 }) + cloud(300, 350, 1.1, '#fdeee2', .6) + cloud(1050, 330, .9, '#fdeee2', .55) + hill(720, 80, '#9fb0a0') +
      house(1230, 764, 300, 330, '#d9b7a0', '#a06f74', { rows: 2, n: 3, door: 1, chim: 1, rh: 120 }) + `<path d="M-1200 704H2800M-1200 740H2800" stroke="#d8c8b5" stroke-width="12"/>${fence}` + ground('#93ab86', '#a8bb92', 'grass') +
      bush(90, 780, 1, '#7f9c7b') + bush(1530, 782, 1.1, '#7f9c7b') + `<g fill="#d79a9a"><circle cx="60" cy="744" r="9"/><circle cx="104" cy="730" r="9"/><circle cx="136" cy="756" r="8"/><circle cx="1500" cy="742" r="9"/><circle cx="1556" cy="732" r="9"/><circle cx="1580" cy="760" r="8"/></g>` +
      tree(410, 806, 2.05, '#84a383') + tree(930, 806, 2.15, '#8cab84') + glow(1380, 600, 300, .6);
  },
  build(svg) {
    // ladder and the box of decorations nobody has opened
    grp(svg, `<path d="M196 808L236 560M262 808L276 560" stroke="#b98f6d" stroke-width="11" stroke-linecap="round"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${204 + i * 7} ${764 - i * 44}H${265 + i * 2}" stroke="#a27a5b" stroke-width="9" stroke-linecap="round"/>`).join('')}`);
    const ham = el('g', {}, svg);
    const back = grp(ham, `<path d="M-250-128C-190-20-90 6 0 6S190-20 250-128" stroke="#b9796f" stroke-width="10" fill="none"/>`);
    const dadB = el('g', {}, ham);
    const dad = new Person(dadB, { ...CAST.dad, shadow: false, s: 1 });
    const feet = grp(ham, `<g transform="translate(176 -52) rotate(28)"><path d="M-46 14L10 0" stroke="#8c7560" stroke-width="30" stroke-linecap="round"/><path d="M4 16C-2-4 4-34 16-36 30-36 30-10 24 16Z" fill="#6a5563"/><path d="M-14 18C-20-2-14-30-2-32 12-32 12-8 6 18Z" fill="#7d6676"/></g>`);
    const cloth = grp(ham, `<path d="M-250-128C-196-34-96-8 0-8S196-34 250-128C214 6 110 62 0 62S-214 6-250-128Z" fill="#d99a7f"/><path d="M-222-78C-160 14-80 30 0 30S160 14 222-78C190 22 100 62 0 62S-190 22-222-78Z" fill="#c4816d"/><path d="M-196-44C-130 20-70 40 0 40S130 20 196-44" stroke="#f1d3b8" stroke-width="7" fill="none"/>`);
    const arm = el('path', { stroke: '#eebf9c', 'stroke-width': 20, 'stroke-linecap': 'round', fill: 'none' }, ham), slv = el('path', { stroke: '#7f9bb8', 'stroke-width': 27, 'stroke-linecap': 'round', fill: 'none' }, ham), hand = el('circle', { r: 13, fill: '#eebf9c' }, ham);
    const bub = el('circle', { fill: '#eaf3fb', opacity: .75, stroke: '#fff', 'stroke-width': 3 }, svg);
    const zz = [0, 1, 2].map(i => grp(svg, `<path d="M-13-14H13L-13 14H13" fill="none" stroke="#fdf3dc" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`));
    // mum in a deckchair with a book
    grp(svg, `<path d="M1010 808L1150 560M1230 808L1080 640" stroke="#a27a5b" stroke-width="13" stroke-linecap="round"/><path d="M1108 566L1190 560 1220 700 1236 742 1120 746 1090 700Z" fill="#8fb0b4"/><path d="M1130 566L1150 563 1176 700 1190 744 1160 745 1140 700ZM1172 561L1190 560 1220 700 1236 742 1214 743 1196 700Z" fill="#dcebe8"/>`);
    const mum = new Person(svg, { ...CAST.mum, shadow: false, armsTop: true });
    grp(svg, `<path d="M1086 812L1246 700" stroke="#b98f6d" stroke-width="13" stroke-linecap="round"/>`);
    const book = grp(svg, `<path d="M-42-26L0-18 42-26V26L0 34-42 26Z" fill="#7d8fbd"/><path d="M-36-30L0-22 36-30V-20L0-12-36-20Z" fill="#fbf5e8"/><path d="M0-18V34" stroke="#62739f" stroke-width="4"/><path d="M-16 4Q-8-8 0 2 8-8 16 4 12 16 0 22-12 16-16 4Z" fill="#f1d3b8" transform="translate(-20 0) scale(.6)"/>`);
    // cat in the box
    const catG = el('g', {}, svg), cat = new Cat(catG, '#c99a72'); [cat.bod, cat.tail, cat.pawA, cat.pawB].forEach(e => { e.style.display = 'none'; });
    const tin = grp(svg, `<path d="M0 0C-10-22 30-34 60-28S112-8 98 6 30 22 0 0Z" fill="none" stroke="#dcb765" stroke-width="13" stroke-linecap="round" stroke-dasharray="4 12"/><path d="M0 0C-10-22 30-34 60-28S112-8 98 6 30 22 0 0Z" fill="none" stroke="#f3dc9d" stroke-width="5"/>`);
    const boxy = grp(svg, `<path d="M36 712H180V812H36Z" fill="#c39a74"/><path d="M36 712H180V726H36Z" fill="#a67f5c"/><path d="M150 712H180V812H150Z" fill="#a67f5c" opacity=".6"/><path d="M36 712L10 736 26 744 52 716ZM180 712L206 736 190 744 166 716Z" fill="#d8b28b"/><g transform="translate(94 772)"><path d="M0-22L6-7 22-6 10 4 14 20 0 11-14 20-10 4-22-6-6-7Z" fill="#c4635d"/></g>`);
    const baub = grp(svg, `<circle cx="60" cy="700" r="17" fill="#c4635d"/><circle cx="96" cy="698" r="19" fill="#dcb765"/><circle cx="134" cy="700" r="17" fill="#7f9bb8"/><circle cx="160" cy="704" r="13" fill="#8fb0a4"/><path d="M52 694q3-7 9-7M88 690q4-7 10-7M126 693q3-6 9-6" stroke="#fff" opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    svg.insertBefore(baub, boxy); svg.insertBefore(catG, baub); svg.insertBefore(tin, baub);
    return (t, now) => {
      const act = t > 0, br = act ? Math.sin(t * 2.1) : 0, sw = act ? Math.sin(t * 1.5) * 3.2 * (1 - wave(t, 7.5, 9)) : 0;
      at(ham, { transform: `translate(670 660) rotate(${R(sw)} 0 -128)` });
      dad.set({ x: -40 + 30, y: 0, eye: 'closed', mouth: br > 0 && act ? 'wow' : 'soft' }, now);
      at(dadB, { transform: `translate(-16 -26) rotate(-74) translate(10 126)` });
      const h = [-44 + sw * 1.5, 118];
      at(slv, { d: 'M-96 4Q-92 30-78 44' }); at(arm, { d: `M-78 44Q${R(-62)} 84 ${R(h[0])} ${h[1]}` }); at(hand, { cx: R(h[0]), cy: h[1] + 4 });
      const w = dad.world([0, 0]);
      at(bub, { cx: 476 + sw * 2, cy: 560, r: act && t < this.dur ? R(9 + (br + 1) * 9) : 0 });
      zz.forEach((z, k) => { const ph = act ? (t * .42 + k / 3) % 1 : 0; at(z, { opacity: act && t < this.dur ? R(Math.sin(ph * Math.PI) * 10) / 10 : (act ? [.9, .7, .5][k] : 0), transform: t < this.dur ? tr(500 + ph * 70 + Math.sin(ph * 7) * 8, 520 - ph * 130, 8, .7 + ph * .8) : tr(505 + k * 34, 505 - k * 48, 8, .8 + k * .28) }); });
      const turn = wave(t % 3.2, 2.4, 3);
      mum.set({ x: 1158, y: 836, px: 0, py: 34, lean: 7, tilt: 2, ly: .9, lx: -.5, fl: [-108, -34], fr: [-84, -18], kl: 1, kr: 1, fdl: -1, fdr: -1, eye: act && t % 3.2 > 1.7 && t % 3.2 < 2.3 ? 'happy' : 'open', mouth: act ? 'open' : 'smile' }, now);
      const B = [1096, 640 + (act ? Math.sin(t * 2) * 3 : 0)];
      mum.set({ hl: mum.loc(B[0] - 36, B[1] + 14), hr: mum.loc(B[0] + 40, B[1] + 14), bl: 1, br: -1 }, now);
      at(book, { transform: tr(B[0], B[1], -4 + turn * 3) });
      const c = act ? outBack(wave(t, 1.6, 2.3)) : 0;
      cat.set({ x: 172, y: 862 - c * 98, s: 1.02, wake: 1, open: true, meow: t > 2.3 && t < 3.1 || t > 6 && t < 6.7, tilt: c > .5 ? Math.sin(t * 2.3) * 7 * (t < this.dur ? 1 : 0) : 0, tail: 0 });
      at(catG, { opacity: c > .02 ? 1 : 0 });
      const ct = c > .5 ? Math.sin(t * 2.3) * 7 : 0; at(tin, { opacity: c > .02 ? 1 : 0, transform: tr(46, 712 - c * 24 - 6, ct * .6) });
    };
  }
};

/* 6. Musical chairs -------------------------------------------------------------------- */
SCENES.chairs = {
  dur: 8.6,
  bg() {
    return sky('#7b7fb2', '#b79cc0', '#f0c6a8', { stars: 22, moon: [250, 390] }) + cloud(1150, 340, 1.1, '#f5dcd6', .45) +
      `<g opacity=".82">${town(GROUND - 40, 47, ['#b59db8', '#c4a7a8', '#a49bbb', '#d0b4a0'])}</g>` + ground('#a393ab', '#bca4ae') +
      pennants(-700, 420, 90, 455, 40, 13, FEST) + pennants(90, 455, 1540, 455, 44, 24, FEST) + pennants(1540, 455, 2300, 420, 40, 13, FEST) + lamp(90, GROUND, 290) + lamp(1540, GROUND, 290) + glow(800, 640, 480, .6) +
      `<ellipse cx="770" cy="770" rx="520" ry="66" fill="#a9708a" opacity=".75"/><ellipse cx="770" cy="768" rx="486" ry="56" fill="#c68d98"/><ellipse cx="770" cy="768" rx="452" ry="46" fill="none" stroke="#f0d9c8" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round"/>`;
  },
  build(svg) {
    const CX = [610, 770, 930], cy = 776, layer = el('g', {}, svg);
    const chairs = CX.map((x, i) => {
      const c = ['#6f9a9c', '#d8a45f', '#8f86bd'][i], d = shade(c, -.18);
      return { y: cy - 6, g: grp(layer, `<path d="M${x - 40} ${cy}V${cy - 160}M${x + 40} ${cy}V${cy - 160}" stroke="${d}" stroke-width="13" stroke-linecap="round"/><path d="M${x - 46} ${cy - 164}Q${x} ${cy - 184} ${x + 46} ${cy - 164}V${cy - 118}Q${x} ${cy - 134} ${x - 46} ${cy - 118}Z" fill="${c}"/><path d="M${x - 42} ${cy - 100}Q${x} ${cy - 112} ${x + 42} ${cy - 100}V${cy - 84}Q${x} ${cy - 96} ${x - 42} ${cy - 84}Z" fill="${c}"/><path d="M${x - 48} ${cy - 66}H${x + 48}L${x + 56} ${cy - 44}H${x - 56}Z" fill="${shade(c, .14)}"/><path d="M${x - 56} ${cy - 44}H${x + 56}V${cy - 32}H${x - 56}Z" fill="${d}"/><path d="M${x - 48} ${cy - 32}V${cy + 14}M${x + 48} ${cy - 32}V${cy + 14}" stroke="${d}" stroke-width="13" stroke-linecap="round"/>`) };
    });
    const kids = ['leo', 'mia', 'sam', 'zoe'].map(k => ({ P: new Person(layer, { ...CAST[k], s: .98 }), y: 0 }));
    // gramophone
    grp(svg, `<path d="M1262 660H1398L1410 806H1250Z" fill="#8f6a62"/><path d="M1262 660H1398L1400 684H1260Z" fill="#a67b68"/><path d="M1284 636H1376V660H1284Z" fill="#7a5856"/>`);
    const disc = grp(svg, `<ellipse cx="1330" cy="634" rx="42" ry="10" fill="#4a4560"/><ellipse cx="1330" cy="633" rx="14" ry="4" fill="#c4635d"/>`);
    const horn = grp(svg, `<path d="M8 6C-6-30 2-62-10-86" stroke="#bd9548" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M-10-80C-34-92-92-104-104-168-74-196-8-190 14-160 0-138-2-104-10-80Z" fill="#dcb765"/><path d="M-104-168C-74-196-8-190 14-160-16-142-78-144-104-168Z" fill="#8f6a3f"/><path d="M-26-94C-50-110-78-124-90-154" stroke="#f3dc9d" stroke-width="7" fill="none" stroke-linecap="round"/>`);
    const notes = [0, 1, 2, 3].map(i => el('g', {}, svg));
    const nc = ['#5a5a86', '#a5466f', '#33785a', '#3a64a6'];
    notes.forEach((n, i) => { n.innerHTML = `<g fill="${nc[i]}"><ellipse cx="-9" cy="18" rx="12" ry="9"/><path d="M-3 18V-26L26-33V-18L4-12V18Z"/></g>`; });
    const RX = 330, RY = 46, STOP = 4.6, start = [.62, .1, -.42, 2.6];
    const seat = [[1, 0], [0, 2], [2, 1]]; // kid -> chair
    let last = '';
    const path = a => [770 + Math.cos(a) * RX, cy + 6 + Math.sin(a) * RY];
    return (t, now) => {
      const sp = 1.55, run = Math.min(t, STOP), items = [...chairs];
      const angAt = i => i * Math.PI / 2 + .55 + run * sp;
      const goal = { 0: 2, 1: 1, 2: 0 };
      const u = wave(t, STOP + .15, STOP + .8), end = t > STOP + .8;
      // who sits: the three kids; zoe is left without a chair
      kids.forEach((k, i) => {
        const a = angAt(i), p = path(a), dx = -Math.sin(a), P = k.P, walk = t > 0 && t < STOP;
        const f = dx >= 0 ? 1 : -1, w = now * 9 + i, st = Math.sin(w), c2 = Math.cos(w);
        let o = { x: p[0], y: p[1], flip: f, lx: .7, lean: walk ? 4 : 0, py: walk ? -Math.abs(c2) * 5 : 0, fl: [-17, 0], fr: [17, 0], hl: [-47, -70], hr: [47, -70], mouth: walk ? 'open' : 'smile', eye: 'open', tilt: 0, br: -1, bl: 1 };
        if (walk) { o.fl = [-12 + st * 22, -Math.max(0, c2) * 14]; o.fr = [12 - st * 22, -Math.max(0, -c2) * 14]; o.hl = [-40 - st * 16, -92 + st * 6]; o.hr = [40 - st * 16, -92 - st * 6]; o.tilt = st * 2.5; }
        if (t >= STOP) {
          const sitter = i !== 3, ci = this.map[i];
          const T = sitter ? [CX[ci], cy + 12] : [i === 3 ? 1090 : p[0], cy + 34], q = mix2(p, T, io(u)); const d = T[0] - p[0];
          Object.assign(o, { x: q[0], y: q[1] - Math.sin(u * Math.PI) * 22, flip: end ? 1 : (d >= 0 ? 1 : -1), lx: end ? 0 : .6, mouth: 'open' });
          if (u < 1) { o.fl = [-24, -8]; o.fr = [24, 0]; o.hl = [-76, -150]; o.hr = [76, -150]; }
          else if (sitter) { const h = t < this.dur ? bounce(t + i, 6) : 0; Object.assign(o, { py: 24, fl: [-20, 6], fr: [20, 6], kl: 1, kr: -1, hl: i === 1 ? [-84, -168 - h * 14] : [-26, -48], hr: i === 1 ? [84, -168 - h * 14] : [26, -48], bl: i === 1 ? -1 : 1, br: i === 1 ? 1 : -1, eye: 'happy' }); }
          else { const la = t > 6.6; Object.assign(o, { mouth: la ? 'open' : 'wow', eye: la ? 'happy' : 'open', hl: la ? [-64, -98] : [-44, -214], hr: la ? [64, -98] : [44, -214], bl: la ? 1 : -1, br: la ? -1 : 1, lx: la ? 0 : -.8, tilt: la && t < this.dur ? Math.sin(t * 5) * 4 : 0 }); }
        }
        P.set(o, now); k.y = (t >= STOP && i !== 3 && u > .5) ? cy + 12 : o.y; k.g = P.g; items.push(k);
      });
      items.sort((a, b) => a.y - b.y); const key = items.map(i => R(i.g ? (i.g._n = i.g._n || ++gid) : 0)).join();
      if (key !== last) { last = key; items.forEach(i => layer.appendChild(i.g)); }
      const music = t > 0 && t < STOP;
      at(horn, { transform: tr(1330, 630, music ? Math.sin(t * 8) * 2.5 : 0, 1) }); disc._c = disc._c || {};
      notes.forEach((n, k) => { const ph = (t * .5 + k / 4) % 1; at(n, { opacity: music ? R(Math.sin(ph * Math.PI) * 10) / 10 : 0, transform: tr(1236 - ph * 170, 450 - ph * 60 + Math.sin(ph * 9 + k) * 20, Math.sin(ph * 8) * 14, .9 + ph * .3) }); });
    };
  },
  map: { 0: 2, 1: 0, 2: 1 }
};

/* Rule slides: a cat on the wall -------------------------------------------------------- */
SCENES.cat = {
  dur: 7,
  bg() {
    return sky('#8583b2', '#bda3bf', '#f2ccae', { stars: 26, moon: [430, 408] }) + cloud(1230, 400, 1, '#f8dfd8', .45) +
      `<g opacity=".8">${town(GROUND - 60, 77, ['#b19db8', '#c3a8aa', '#a59cbb', '#cdb3a4'])}</g>` + ground('#a48f9e', '#bfa6a6') +
      `<path d="M-2400 690H4000V760H-2400Z" fill="#a67d78"/><path d="M-2400 676H4000V702H-2400Z" fill="#c9a195"/>` +
      [...Array(60)].map((_, i) => `<path d="M${-1400 + i * 74 + (i % 2) * 0} 702V730M${-1363 + i * 74} 730V760" stroke="#8e6866" stroke-width="4"/>`).join('') + `<path d="M-2400 730H4000" stroke="#8e6866" stroke-width="4"/>` +
      `<path d="M560 676C560 640 600 634 780 634S1040 640 1040 676Z" fill="#8f86a8"/><path d="M560 676C560 640 600 634 780 634 900 634 980 636 1016 648 940 662 700 656 560 676Z" fill="#a69dbd"/>` + lamp(240, 700, 200) + glow(800, 600, 360, .6);
  },
  build(svg, slide) {
    const cat = new Cat(svg);
    const zz = [0, 1, 2].map(() => grp(svg, `<path d="M-13-14H13L-13 14H13" fill="none" stroke="#5a5a86" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>`));
    const wool = grp(svg, `<path stroke="#7b6a78" stroke-width="3"/><circle cy="24" r="25" fill="#a5466f"/><path d="M-22 14Q0 30 22 12M-24 28Q0 46 20 38M-10 2Q8 22 6 48" stroke="#d58aa8" stroke-width="4" fill="none"/>`);
    return (t, now) => {
      const awake = slide.awake;
      if (!awake) {
        cat.set({ x: 812, y: 646, s: 1.5, breath: t > 0 && t < this.dur ? Math.sin(t * 2) : 0 });
        zz.forEach((z, k) => { const ph = (t * .42 + k / 3) % 1; at(z, t > 0 && t < this.dur ? { opacity: R(Math.sin(ph * Math.PI) * 10) / 10, transform: tr(690 + ph * 70 + Math.sin(ph * 7) * 8, 520 - ph * 130, 8, .8 + ph * .9) } : { opacity: [.95, .75, .55][k], transform: tr(690 + k * 38, 510 - k * 52, 8, .85 + k * .3) }); });
        at(wool, { opacity: 0 }); return;
      }
      const w = outBack(wave(t, .1, .7)), act = t < this.dur && t > 0, hit = t > 1.2 ? Math.sin((t - 1.2) * 3.4) : 0, sw = act && t > 1.2 ? Math.sin((t - 1.35) * 3.4) * 25 : 0;
      cat.set({ x: 860, y: 646, s: 1.5, wake: w, paw: act && t > 1 ? clamp(hit, 0, 1) : .15 * w, tail: act ? t : 0, tilt: act ? hit * -6 : 0, meow: act && t > .5 && t < 1.2, open: w > .4 });
      zz.forEach((z, k) => at(z, { opacity: t > 0 ? 0 : [.95, .75, .55][k], transform: tr(738 + k * 38, 510 - k * 52, 8, .85 + k * .3) }));
      const drop = R(lerp(30, 214, outBack(wave(t, .5, 1.2)))); // the string is tied to the lantern above
      wool.firstChild.setAttribute('d', `M0 0V${-drop}`);
      at(wool, { opacity: w > .5 ? 1 : 0, transform: `translate(619 ${286 + drop}) rotate(${R(sw)} 0 ${-drop})` });
    };
  }
};

/* Cover -------------------------------------------------------------------------------------- */
SCENES.cover = {
  dur: 1e9,
  bg() {
    return sky('#7a7db0', '#b79cc0', '#f4caa6', { stars: 44, moon: [1390, 210] }) + cloud(240, 560, 1.2, '#f8ddd4', .5) + cloud(1220, 520, 1, '#f8ddd4', .45) + hill(720, 120, '#a893b2') +
      town(GROUND - 24, 19, ['#c0a0ad', '#cfad9f', '#ab9cbc', '#d8ba9f', '#b4a3b0']) + ground('#a48e9d', '#bfa5a6') + lamp(20, GROUND + 6, 260) + lamp(1580, GROUND + 6, 260) + glow(800, 740, 420, .5);
  },
  build(svg) {
    const ben = new Person(svg, CAST.ben), mia = new Person(svg, CAST.mia), leo = new Person(svg, CAST.leo), zoe = new Person(svg, CAST.zoe), cat = new Cat(svg);
    return (t, now) => {
      const s = Math.sin(now * 1.6), y = GROUND + 20;
      ben.set({ x: 170, y, lx: .4, ly: -.8, mouth: 'open', wind: .45, cw: now * .6, hl: [-42, -84], hr: [42, -84], fl: [-25, 0], fr: [25, 0] }, now);
      zoe.set({ x: 368, y, lx: .4, ly: -.7, tilt: s * 2, hl: [-10, -104], hr: [14, -104], mouth: 'smile' }, now);
      leo.set({ x: 1236, y, lx: -.4, ly: -.8, mouth: 'smile', hl: [-84, -200 + s * 5], br: -1, bl: -1, tilt: -s * 2 }, now);
      mia.set({ x: 1440, y, lx: -.5, ly: -.8, mouth: 'open', hl: [-86, -194 - s * 5], hr: [86, -194 - s * 5], bl: -1, br: 1 }, now);
      cat.set({ x: 1088, y: y + 112, s: .78, wake: 1, tail: now * .8, open: (now % 5) > .16 });
    };
  }
};

/* The end: everybody at the party -------------------------------------------------------------- */
SCENES.end = {
  dur: 1e9,
  bg() {
    return sky('#6f73a8', '#a992bf', '#f1c4a8', { stars: 60 }) + hill(760, 90, '#9c8bb0') + `<g opacity=".85">${town(GROUND + 10, 63, ['#b7a0b6', '#c7a9ab', '#a99ab8', '#cfb3a6'])}</g>` + `<g transform="translate(0 44)">${ground('#a48e9d', '#bfa5a6')}</g>`;
  },
  build(svg) {
    const rise = [...Array(9)].map((_, i) => ({ g: grp(svg, `<circle r="70" fill="url(#glow)"/><path d="M-24-30H24C32-10 30 16 18 30H-18C-30 16-32-10-24-30Z" fill="#ffe3a0"/><path d="M-24-30H24L22-36H-22ZM-18 30H18V36H-18Z" fill="${FEST[i % 5]}"/><path d="M-8 30Q0 8 8 30Z" fill="#fff6da"/>`), x: [90, 250, 420, 610, 800, 980, 1170, 1350, 1510][i], k: (i * .37) % 1, s: .7 + (i % 3) * .2 }));
    const who = ['dad', 'mum', 'marge', 'ben', 'mia', 'leo', 'zoe', 'sam'], X = [150, 330, 1440, 520, 690, 960, 1120, 1280];
    const P = who.map(k => new Person(svg, CAST[k])), cat = new Cat(svg), ap = apple(svg);
    return (t, now) => {
      rise.forEach(r => { const ph = (now * .035 + r.k) % 1; at(r.g, { transform: tr(r.x + Math.sin(now * .5 + r.k * 9) * 16, 820 - ph * 1050, 0, r.s), opacity: R(clamp(ph * 8, 0, 1) * 10) / 10 }); });
      P.forEach((p, i) => {
        const h = Math.max(0, Math.sin(now * 3.2 + i * 1.7)), kid = i > 2, y = 954 - h * (kid ? 20 : 0), sh = -(p.o.leg + p.o.torso);
        const up = kid && i !== 3 || i === 0;
        p.set({ x: X[i], y, lift: h * (kid ? 20 : 0), mouth: 'open', eye: Math.sin(now * .9 + i) > .2 ? 'happy' : 'open', tilt: Math.sin(now * 1.6 + i) * 3, wind: .5, cw: now * .6,
          hl: up ? [-p.o.sw - 52, sh - 34 + h * 12] : i === 3 ? [-42, -84] : undefined || [-p.o.sw - 13, -p.o.leg * .87], hr: up ? [p.o.sw + 52, sh - 34 + h * 12] : i === 3 ? [46, -230] : i === 2 ? [56, sh + 30] : i === 1 ? [92, sh - 40 + h * 10] : [p.o.sw + 13, -p.o.leg * .87], bl: up ? -1 : 1, br: up || i === 3 || i === 1 ? 1 : -1 }, now);
      });
      const w = P[2].world(P[2].HR); at(ap.g, {}); ap.set(w[0] + 4, w[1] + 6, 180, 1);
      cat.set({ x: 838, y: 960, s: .85, wake: 1, tail: now * .8, open: (now % 5) > .16 });
    };
  }
};
