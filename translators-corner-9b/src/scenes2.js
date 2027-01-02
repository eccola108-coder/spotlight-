/* 6. to make a phone call: two rooms, one line ------------------------------------------ */
const BUB = (w, h, d) => `<path d="M${-w} ${-h + 26}Q${-w} ${-h} ${-w + 26} ${-h}H${w - 26}Q${w} ${-h} ${w} ${-h + 26}V${h - 26}Q${w} ${h} ${w - 26} ${h}H${d > 0 ? -w + 72 : w - 42}L${d > 0 ? -w + 20 : w - 20} ${h + 34}L${d > 0 ? -w + 42 : w - 72} ${h}H${-w + 26}Q${-w} ${h} ${-w} ${h - 26}Z" fill="#fdf8ee"/>`;
SCENES.phone = {
  dur: 9.6,
  bg() {
    const id = 'w' + (++gid);
    return room('#d9ad92', '#97706a', 'stripe', { w2: '#e4bfa6' }) +
      pane(1390, 196, 150, 210, ['#454b80', '#8a7db0'], [[1420, 236], [1486, 250], [1444, 300], [1510, 320], [1410, 346]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="3.6" fill="#fff6df"/>`).join('') + hill(384, 24, '#5d5f90')) +
      `<rect x="930" y="196" width="112" height="134" rx="56" fill="#a87b50"/><rect x="943" y="209" width="86" height="108" rx="43" fill="#f4ead9"/><clipPath id="ov"><rect x="943" y="209" width="86" height="108" rx="43"/></clipPath><g clip-path="url(#ov)"><path d="M944 330Q950 296 986 296T1028 330Z" fill="#d98a8a"/><g transform="translate(986 268) scale(.58)"><circle r="48" fill="#f3cbad"/><path d="M-20 2v6M20 2v6" stroke="#3d3552" stroke-width="9" stroke-linecap="round"/><path d="M-12 24Q0 34 12 24" stroke="#3d3552" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-51 4C-62-46-36-74 0-74 40-74 62-46 51 4 48-10 44-20 36-28 24-40 6-46-8-46-20-34-42-24-51 4Z" fill="#9a5a3c"/></g></g><rect x="1086" y="214" width="104" height="84" rx="6" fill="#a5687a"/><rect x="1097" y="225" width="82" height="62" fill="#a9c0c9"/><path d="M1097 272l26-26 20 18 14-12 22 20v15h-82z" fill="#6f9482"/><ellipse cx="1180" cy="724" rx="330" ry="40" fill="#a5687a"/><ellipse cx="1180" cy="722" rx="298" ry="31" fill="none" stroke="#ecd3b4" stroke-width="6" stroke-dasharray="3 20" stroke-linecap="round"/>` +
      `<clipPath id="${id}"><path d="M-2400 -1400H990L510 3400H-2400Z"/></clipPath><g clip-path="url(#${id})">` + room('#8c97c0', '#7c6a86', 'dot', { w2: '#9da7cc' }) + curtains(86, 178, 310, 350, '#6f7aa8') + pane(148, 204, 186, 226, ['#454b80', '#8a7db0'], `<circle cx="276" cy="262" r="28" fill="#fbeccb"/>` + [[180, 240], [214, 300], [176, 350], [300, 340], [236, 232]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="3.6" fill="#fff6df"/>`).join('') + hill(408, 26, '#5d5f90')) +
      `<path d="M556 330H716V344H556Z" fill="#6a5a72"/><path d="M572 330v-58h20v58zM596 330v-68h18v68zM618 330v-50h22v50z" fill="#d9a767"/><path d="M596 262h18v68h-18z" fill="#c9868f"/><circle cx="682" cy="306" r="24" fill="#e59a8d"/><path d="M682 282v48M660 300q22 10 44 0" stroke="#c9706b" stroke-width="4" fill="none"/>` +
      `<ellipse cx="380" cy="724" rx="290" ry="38" fill="#6f7aa8"/><ellipse cx="380" cy="722" rx="258" ry="29" fill="none" stroke="#dfe3ea" stroke-width="6" stroke-dasharray="3 20" stroke-linecap="round"/></g><path d="M990 -1400L510 3400" stroke="#fbf6ee" stroke-width="20"/>`;
  },
  build(svg) {
    pop(svg, 706, 0, `<path d="M90 706V560Q90 532 118 532H226Q254 532 254 560V706Z" fill="#5f6a92"/><path d="M58 706V634Q58 606 86 606T114 634V654H230V634Q230 606 258 606T286 634V706Z" fill="#7c88b2"/><path d="M114 644H230V672H114Z" fill="#93a0c6"/><path d="M134 640l-10-50 52-12 12 50z" fill="#d9a767"/><path d="M74 706v14h16v-14zM254 706v14h16v-14z" fill="#4f4160"/>`);
    pop(svg, 702, .08, `<path d="M984 700V520Q984 440 1066 440T1148 520V700Z" fill="#8a6f9a"/><path d="M1002 660V522Q1002 458 1066 458T1130 522V660Z" fill="#a086ae"/><path d="M1026 500l80 0-8 58h-64z" fill="#ecd3b4"/><path d="M956 702V622Q956 592 986 592T1016 622V644H1116V622Q1116 592 1146 592T1176 622V702Z" fill="#8a6f9a"/><path d="M1016 634H1116V664H1016Z" fill="#b39dc0"/><path d="M972 702v16h18v-16zM1142 702v16h18v-16z" fill="#5f454c"/>`);
    const pt = pop(svg, 712, .16, `<path d="M1396 574h28v122h-28z" fill="#7d5c58"/><path d="M1352 712q4-22 44-22h28q40 0 44 22z" fill="#7d5c58"/><ellipse cx="1410" cy="572" rx="86" ry="14" fill="#a67b70"/><path d="M1324 572q0 14 86 16t86-16v10q0 16-86 17t-86-17z" fill="#8a655f"/>`);
    const base = grp(pt, `<path d="M-54 0L-38-46H38L54 0Q0 10-54 0Z" fill="#4f7f84"/><path d="M-30-46V-58H-14V-46ZM14-46V-58H30V-46Z" fill="#3f686d"/><circle cy="-22" r="19" fill="#f4ead9"/><circle cy="-22" r="7" fill="#4f7f84"/>${[0, 51, 102, 153, 204, 255, 306].map(a => `<circle cx="0" cy="-35" r="2.8" transform="rotate(${a} 0 -22)" fill="#4f4160"/>`).join('')}`);
    const ring = [-1, 1].map(d => grp(pt, [26, 44, 62].map(r => `<path d="M${d * r * .8} ${-r * .55}A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${d * r * .8} ${r * .55}" fill="none" stroke="#fff1c4" stroke-width="7" stroke-linecap="round"/>`).join(''), { opacity: 0 }));
    const lena = new Person(pop(svg, 712, .1), dress('lena', { top: '#d98a8a', bottom: '#5f6a92', sleeve: .6, shoe: '#f4ead9', armsTop: true, deco: stripes('#f2d2cc', 84, 33) }));
    const mob = grp(lena.g.parentNode, '<rect x="-15" y="-29" width="30" height="58" rx="7" fill="#4f4160"/><rect x="-10" y="-22" width="20" height="40" rx="3" fill="#a9c8e2"/>');
    const pg = pop(svg, 712, .24), gran = new Person(pg, dress('gran', { top: '#6f9482', bottom: '#8a6f9a', sleeve: 1, extra: GLASSES, skirt: '#8a6f9a', pants: .4, armsTop: true, shoe: '#7d5c58' }));
    const cord = el('path', { fill: 'none', stroke: '#3f686d', 'stroke-width': 5, 'stroke-linecap': 'round' }, pg);
    const HS = '<path d="M-50 8Q-54-26-26-26H26Q54-26 50 8H24Q24-8 14-8H-14Q-24-8-24 8Z" fill="#5b8f94"/><path d="M-30-17Q0-22 30-17" class="hl"/>', hs = grp(pg, HS), fin = grp(pg, `<circle r="13" fill="#f0cbb0"/>`, { opacity: 0 });
    const dot = [...Array(9)].map((_, i) => el('circle', { r: 7, fill: '#fff1c4', opacity: 0 }, svg));
    const b1 = grp(svg, BUB(96, 54, 1) + `<path d="M-58-14H40M-58 14H8" stroke="#8c97c0" stroke-width="11" stroke-linecap="round"/>`, { opacity: 0 }), b2 = grp(svg, BUB(96, 54, -1) + `<path d="M-52-14H56M-52 14H16" stroke="#d9a08a" stroke-width="11" stroke-linecap="round"/>`, { opacity: 0 });
    const h1 = grp(svg, BUB(66, 54, 1) + `<g transform="translate(0 56) scale(1.5)">${heart('#c9605c')}</g>`, { opacity: 0 }), h2 = grp(svg, BUB(66, 54, -1) + `<g transform="translate(0 56) scale(1.5)">${heart('#c9605c')}</g>`, { opacity: 0 });
    const pops = (e, x, y, o) => at(e, { opacity: o > 0 ? 1 : 0, transform: tr(x, y, 0, Math.max(.01, outBack(o))) }), win = (t, a, b) => Math.min(wave(t, a, a + .3), 1 - wave(t, b, b + .25));
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, ear = io(wave(t, 1, 1.5)), rg = act && t > 1.3 && t < 3.3, pick = io(wave(t, 3.1, 3.7)), sp1 = t > 3.9 && t < 5.4 || t > 6.9 && t < 7.9, sp2 = t > 5.4 && t < 6.9 || t > 7.9 && t < 8.7, end = t > 8.2;
      const h = mix2([56, -112], [58, -206], ear), tap = act && t < 1 ? Math.sin(t * 18) * 5 : 0;
      lena.set({ x: 470, y: 712, lx: ear > .5 ? .3 : .6, ly: ear > .5 ? 0 : .6, tilt: ear > .5 ? 7 + (act ? Math.sin(n * 2) * 2 : 0) : 4, mouth: act && sp1 ? talk(n) : t > 1 ? 'open' : 'smile', eye: end || sp2 && Math.sin(n * 1.7) > .2 ? 'happy' : 'open', hr: h, hl: ear > .5 ? (sp1 && act ? [-74 + Math.sin(n * 5) * 9, -124 + Math.cos(n * 4) * 8] : [-50, -88]) : [34, -106 + tap], bl: ear > .5 ? 1 : -1, br: ear > .5 ? 1 : -1 }, now);
      const mw = lena.world(lena.HR); at(mob, { transform: tr(mw[0] - 2 - ear * 2, mw[1] - 12, lerp(8, -8, ear)) });
      const w = io(wave(t, 1.9, 3)), walk = act && w > 0 && w < 1, x = lerp(1222, 1296, w), sh = rg ? Math.sin(t * 46) * 3.5 : 0, ER = [x + 58, 452];
      const from = [1410 + sh, 512 - Math.abs(sh)], P = mix2(from, ER, pick), rot = lerp(0, 76, pick); P[1] -= Math.sin(pick * Math.PI) * 30;
      at(base, { transform: tr(1410 + sh, 572, sh * .6) }); at(hs, { transform: tr(P[0], P[1], rot) });
      const c0 = [1366 + sh, 566], r2 = rot * Math.PI / 180, c1 = [P[0] + Math.cos(r2) * -37 * (pick > .02 ? -1 : 1) - Math.sin(r2) * 8, P[1] + Math.sin(r2) * -37 * (pick > .02 ? -1 : 1) + Math.cos(r2) * 8];
      at(cord, { opacity: pick > .02 ? 1 : 0, d: `M${R(c0[0])} ${c0[1]}C${R(c0[0] - 46)} ${c0[1] + 60} ${R(c1[0] - 10)} ${R(c1[1] + 100)} ${R(c1[0])} ${R(c1[1])}` });
      const reach = io(wave(t, 2.6, 3.1)), gh = pick > 0 ? gran.loc(P[0] + 2, P[1] + 4) : mix2([52, -118], gran.loc(1392, 506), reach);
      gran.set({ x, y: 712, lx: walk || reach && pick < .6 ? .7 : -.4, ly: pick > .5 ? 0 : .3, tilt: pick > .6 ? -5 + (act ? Math.sin(n * 2 + 1) * 2 : 0) : 0, mouth: act && sp2 ? talk(n, 2) : t > 3.6 ? 'open' : rg && t > 1.7 ? 'wow' : 'smile', eye: end || sp1 && Math.sin(n * 1.7) > 0 ? 'happy' : 'open', ...(walk ? step(t * 9, 12) : REST), hr: gh, hl: sp2 && act && pick > .9 ? [-80 + Math.sin(n * 5) * 8, -168 + Math.cos(n * 4) * 9] : [-52, -118], bl: 1, br: pick > .6 ? 1 : -1 }, now);
      const gw = gran.world(gran.HR); at(fin, { opacity: pick > .1 || reach > .9 ? 1 : 0, transform: tr(gw[0], gw[1]) });
      ring.forEach((r, i) => at(r, { opacity: rg && t < 3.1 ? O2(.35 + .65 * Math.abs(Math.sin(t * 9))) : 0, transform: tr(1410 + (i ? 52 : -52), 512, 0, .9) }));
      dot.forEach((d, i) => { const u = i / 8, p = along([566, 404], [1222, 350], -96, u), on = act && t > 1.3 && t < 8.9, dir = sp2 ? 1 - u : u, ph = ((n * .9 - dir) % 1 + 1) % 1; at(d, { cx: R(p[0]), cy: R(p[1]), opacity: on ? O2(.25 + .75 * Math.pow(Math.max(0, 1 - ph * 2.2), 1)) : t > 0 ? .55 : 0 }); });
      pops(b1, 642, 330, win(t, 3.9, 5.2)); pops(h1, 626, 330, t > 6.9 ? wave(t, 6.9, 7.2) : 0); pops(b2, 1128, 296, win(t, 5.4, 6.8)); pops(h2, 1152, 296, t > 7.9 ? wave(t, 7.9, 8.2) : 0);
    };
  }
};

/* 7. to do the washing-up --------------------------------------------------------------- */
const DISH = c => `<circle r="42" fill="#f7f2ea"/><circle r="42" fill="none" stroke="${c}" stroke-width="8"/><circle r="23" fill="none" stroke="#ded5ca" stroke-width="5"/>`;
SCENES.wash = {
  dur: 9.4,
  bg: () => room('#9dbcb6', '#a08a80', 'tile', { w2: '#aecac4', floor: 'check' }) + curtains(604, 176, 392, 200, '#e3bd7c') + pane(686, 196, 228, 190, ['#8fa9cf', '#d3cfe0', '#f6dcc0'], hill(346, 26, '#8fa883') + tree(860, 384, .5, '#7fa077')) +
    `<path d="M150 300H480V318H150Z" fill="#8a655f"/>${[0, 1, 2].map(i => `<path d="M${176 + i * 62} 300v-40h42v40z" fill="${['#c9868f', '#f0c978', '#8296b8'][i]}"/><path d="M${218 + i * 62} 288q16-2 12-14-4-6-12-4" fill="none" stroke="${['#c9868f', '#f0c978', '#8296b8'][i]}" stroke-width="7"/>`).join('')}<path d="M376 300v-50h28v50zM412 300v-62h24v62z" fill="#f4ead9"/><path d="M372 250h36v-12h-36zM408 238h32v-12h-32z" fill="#b9787f"/>` +
    `<path d="M1150 262H1400" stroke="#8d8a9e" stroke-width="10" stroke-linecap="round"/><path d="M1180 262q-4 90 6 130h74q8-50 0-130z" fill="#f4ead9"/><path d="M1180 340h82M1182 360h80" stroke="#c9706b" stroke-width="7"/><path d="M1300 262q-4 70 4 104h62q8-44 0-104z" fill="#d9a3a0"/>`,
  build(svg) {
    const g = pop(svg, 710, 0);
    grp(g, `<path d="M760 520V428Q760 396 792 396T824 428V446" fill="none" stroke="#8d8a9e" stroke-width="15" stroke-linecap="round"/><path d="M742 506h36v22h-36z" fill="#6f6480"/>`);
    const jet = el('path', { d: 'M824 456V540', stroke: '#c5e0ee', 'stroke-width': 13, 'stroke-linecap': 'round', opacity: 0 }, g);
    const dirty = [...Array(4)].map((_, i) => grp(g, DISH(['#c9706b', '#8296b8', '#e0b35a', '#7fa48f'][i]))), stains = dirty.map(d => grp(d, `<path d="M-20-8q12-16 26-6t10 18-22 12-14-24z" fill="#b98a5c" opacity=".7"/>`));
    const scr = el('g', {}, g); grp(scr, DISH('#8296b8')); const stain = grp(scr, `<path d="M-20-8q12-16 26-6t10 18-22 12-14-24z" fill="#b98a5c" opacity=".75"/>`);
    grp(g, `<path d="M632 548H1222V572H632Z" fill="#f1e6da"/><path d="M632 548H1222V555H632Z" fill="#fffaf2"/><path d="M648 572H1206V710H648Z" fill="#6f95a3"/><path d="M664 588H836V696H664ZM852 588H1004V696H852ZM1020 588H1190V696H1020Z" fill="#7fa5b2"/><path d="M812 628v26M870 628v26M1040 628v26" stroke="#f1e6da" stroke-width="8" stroke-linecap="round"/>`);
    const foam = grp(g, [[668, 544, 24], [700, 532, 30], [738, 526, 33], [778, 530, 31], [814, 536, 28], [846, 544, 23], [720, 548, 26], [760, 548, 28], [800, 548, 26]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#fbfaf8"/>`).join('') + [[690, 528, 9], [748, 520, 11], [796, 528, 9], [826, 538, 7]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="none" stroke="#c5d8e6" stroke-width="4"/>`).join(''));
    const max = new Person(pop(svg, 712, .14), dress('max', { top: '#d9a767', bottom: '#5f6a92', sleeve: .35, shoe: '#7d5c58', deco: apron(84, 32, '#c9706b') }));
    const sponge = grp(max.g.parentNode, '<rect x="-24" y="-14" width="48" height="28" rx="8" fill="#f0c978"/><rect x="-24" y="4" width="48" height="10" rx="5" fill="#7fa48f"/><circle cx="-10" cy="-4" r="3.5" fill="#d3a858"/><circle cx="8" cy="-6" r="3" fill="#d3a858"/>');
    const pm = pop(svg, 712, .24), mia = new Person(pm, dress('mia', { top: '#a5688c', bottom: '#6a5a72', sleeve: .4, shoe: '#f4ead9', deco: apron(84, 32, '#f7ecda') }));
    const clean = [...Array(4)].map((_, i) => grp(svg, DISH(['#8296b8', '#c9706b', '#e0b35a', '#7fa48f'][i]), { opacity: 0 }));
    const towel = grp(svg, '<path d="M-26-22Q0-30 28-20L32 34Q2 42-28 32Z" fill="#f4ead9"/><path d="M-27 14Q2 22 31 15M-27 23Q2 31 31 24" stroke="#c9706b" stroke-width="5" fill="none"/>');
    const cap = grp(svg, [[-26, 4, 17], [0, -6, 23], [26, 4, 16], [8, -24, 14]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="#fbfaf8"/>`).join(''), { opacity: 0 });
    const bb = [...Array(18)].map((_, i) => { const r = 9 + (i * 5) % 14; return grp(svg, `<circle r="${r}" fill="#eaf4fa" opacity=".38"/><circle r="${r}" fill="none" stroke="#fff" stroke-width="3.4"/><path d="M${-r * .5} ${-r * .2}Q${-r * .4} ${-r * .6} 0 ${-r * .62}" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round"/>`, { opacity: 0 }); });
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, P = 1.55, T0 = .5, i0 = clamp(Math.floor((t - T0) / P), 0, 3), u = t > 0 ? (t - T0) / P - i0 : 0, work = t > 0 && t < T0 + 4 * P - .5, end = wave(t, 7.3, 7.8);
      // the dirty pile gets lower, the clean one grows
      dirty.forEach((d, i) => { const gone = t > T0 + (3 - i) * P + .1 && t > 0; at(d, { opacity: gone ? 0 : 1, transform: tr(944 + i * 3, 538 - i * 13, 0, 1.06, .2) }); show(stains[i], 0); });
      const a = act ? t * 11 : .7, hold = u < .62, S = [700, 498]; at(scr, { opacity: t <= 0 || (work || t < T0) && hold ? 1 : 0, transform: tr(S[0], S[1] + (1 - clamp(u * 6, 0, 1)) * (t > T0 ? 40 : 0), 0, .98) }); show(stain, 1 - clamp((u - .12) / .4, 0, 1));
      at(jet, { opacity: act && t < 7 ? .9 : 0 });
      const sq = [S[0] + 6 + Math.cos(a) * 17, S[1] + Math.sin(a) * 15], cheer = s => YAY(s, n);
      max.set({ x: 596, y: 712, lx: end ? .3 : .6, ly: end ? 0 : .5, tilt: act && !end ? 3 + Math.sin(a * .5) * 2 : 2, mouth: t > .6 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hr: end ? mix2([44, -140], cheer(1), end) : max.loc(sq[0] - 6, sq[1]), hl: end ? mix2([-30, -130], cheer(-1), end) : max.loc(S[0] - 42, S[1] + 14), bl: end ? -1 : 1, br: end ? 1 : -1 }, now);
      const mw = max.world(max.HR); at(sponge, { opacity: end > .1 ? 0 : 1, transform: tr(mw[0] + 8, mw[1], Math.sin(a) * 10) });
      const hc = max.world(max.hc); at(cap, { opacity: O2(wave(t, 5.2, 5.5)), transform: tr(hc[0] - 4, hc[1] - 82, 4, .6 + .5 * outBack(wave(t, 5.2, 5.7))) });
      // from the sink by air to her hands, then onto the clean pile
      const MH = [1094, 530]; let rub = 0;
      clean.forEach((c, i) => {
        const s = T0 + i * P + P * .62, f = wave(t, s, s + .5), d = wave(t, s + .5, s + 1.15), l = io(wave(t, s + 1.15, s + 1.5)); if (f >= 1 && d < 1) rub = 1;
        let p = arc([S[0], S[1]], MH, f, 130); p = mix2(p, [1188, 538 - i * 13], l); p[1] -= Math.sin(l * Math.PI) * 30;
        at(c, { opacity: f > 0 ? 1 : 0, transform: tr(p[0], p[1], f < 1 ? f * 360 : 0, lerp(.98, 1.06, l), lerp(.98, .2, l)) });
      });
      const ra = act && rub ? t * 12 : 0, T = rub ? [MH[0] + Math.cos(ra) * 15, MH[1] + Math.sin(ra) * 12] : [MH[0] + 18, MH[1] + 14];
      const up = end > .5 && act ? Math.abs(Math.sin(t * 6)) * 14 * (1 - wave(t, 8.8, 9.2)) : 0;
      mia.set({ x: 1298, y: 712 - up, lift: -up, flip: -1, lx: .6, ly: end ? 0 : .3, tilt: act ? Math.sin(n * 2.4) * 3 : 2, mouth: t > 1 ? 'open' : 'smile', eye: end > .5 ? 'happy' : 'open', hr: end ? mix2([60, -130], [54, -98], end) : [84, -142 + (act ? Math.sin(ra) * 7 : 0)], hl: end ? mix2([20, -120], cheer(-1), end) : [66, -108], bl: end ? -1 : 1, br: -1 }, now);
      const tw = mia.world(mia.HR); at(towel, { transform: tr(tw[0] - 6, tw[1] + 16, Math.sin(ra) * 10) });
      bb.forEach((e, i) => { const q = .5 + (i * .46) % 6.2, v = wave(t, q, q + 2.6); at(e, { opacity: v > 0 && v < 1 ? O2(Math.min(1, v * 6, (1 - v) * 5)) : 0, transform: tr(680 + (i * 47) % 170 + Math.sin(v * 6 + i) * 30 + (i % 5 - 2) * 40 * v, 520 - v * (230 + (i * 31) % 110)) }); });
    };
  }
};

/* 8. to make a speech ------------------------------------------------------------------- */
SCENES.speech = {
  dur: 9.4,
  bg: () => sky('#6f74ad', '#b48fb8', '#f2c4a8', { stars: 46, seed: 11 }) + cloud(260, 250, 1, '#e9c8d2', .4) + cloud(1380, 196, 1, '#e9c8d2', .35) + town(664, 29, ['#b594a6', '#a68ab0', '#c9a08f', '#8f95bd', '#c4a6a0'], -700, 2300) + ground('#a58fa5', '#b6a0ac') +
    pennants(-60, 190, 560, 250, 50, 8, FEST) + pennants(1040, 250, 1660, 190, 50, 8, FEST),
  build(svg) {
    pop(svg, 694, 0, glow(800, 430, 380, .7) + `<path d="M500 694V210h22V694zM1078 694V210h22V694z" fill="#6a5a72"/><path d="M500 214H1100V262Q800 330 500 262Z" fill="#a5566a"/><path d="M500 214H1100V232H500Z" fill="#c9868f"/><path d="M522 250Q600 420 524 620H522ZM1078 250Q1000 420 1076 620H1078Z" fill="#a5566a"/><path d="M522 268Q566 420 524 600M1078 268Q1034 420 1076 600" stroke="#c9868f" stroke-width="8" fill="none"/>` + [540, 600, 660, 720, 780, 840, 900, 960, 1020, 1060].map((x, i) => `<circle class="lit" cx="${x}" cy="${R(270 + 27 * Math.sin((x - 500) / 600 * Math.PI))}" r="9" fill="#ffe7ac"/>`).join(''));
    pop(svg, 706, .08, `<path d="M430 606H1170L1200 640H400Z" fill="#c29888"/><path d="M400 640H1200V706H400Z" fill="#8a655f"/><path d="M400 640H1200V652H400Z" fill="#a67b70"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${404 + i * 100} 652h92q-46 52-92 0z" fill="${FEST[i % 5]}"/>`).join('') + `<path d="M440 620v-150h62v150z" fill="#4f4160"/><circle cx="471" cy="510" r="21" fill="#7a6790"/><circle cx="471" cy="570" r="25" fill="#7a6790"/><circle cx="471" cy="570" r="10" fill="#4f4160"/><path d="M1098 620v-150h62v150z" fill="#4f4160"/><circle cx="1129" cy="510" r="21" fill="#7a6790"/><circle cx="1129" cy="570" r="25" fill="#7a6790"/><circle cx="1129" cy="570" r="10" fill="#4f4160"/>`);
    const wv = [-1, 1].map(d => [30, 54, 78].map(r => grp(svg, `<path d="M${d * r * .75} ${-r * .6}A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${d * r * .75} ${r * .6}" fill="none" stroke="#fff1c4" stroke-width="8" stroke-linecap="round"/>`, { opacity: 0, transform: tr(d > 0 ? 1162 : 438, 540) })));
    const ps = pop(svg, 620, .18), sp = new Person(ps, dress('dad', { top: '#4f5b86', bottom: '#454a70', sleeve: 1, deco: `<path d="M-15-121L0-84 15-121Z" fill="#f4ead9"/><path d="M-6-112H6L9-62 0-48-9-62Z" fill="#c9605c"/><path d="M-15-121L-25-92 0-62M15-121L25-92 0-62" fill="none" stroke="#3f4870" stroke-width="6"/>`, shadow: false }));
    const pap = grp(ps, '<path d="M-27-36H27V36H-27Z" fill="#fdf8ee"/><path d="M-16-20H16M-16-6H16M-16 8H16M-16 22H4" stroke="#b9a9b4" stroke-width="5"/>');
    pop(svg, 624, .26, `<path d="M732 508H868L852 624H748Z" fill="#8a5f5a"/><path d="M720 490H880V512H720Z" fill="#a87b70"/>${STAR(800, 568, .9, '#f0c978')}<path d="M836 490Q842 452 824 428" fill="none" stroke="#4f4160" stroke-width="7" stroke-linecap="round"/><ellipse cx="822" cy="420" rx="13" ry="17" transform="rotate(-24 822 420)" fill="#6a5a72"/>`);
    const bub = grp(svg, BUB(128, 74, 1)), ln = [[-92, -36, 180], [-92, -6, 150], [-92, 24, 96]].map(q => el('path', { d: `M${q[0]} ${q[1]}h0`, stroke: '#8a7aa0', 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0 }, bub));
    const AU = [['lena', 300, { top: '#c9868f', skirt: '#b9787f', bottom: '#5f6a92', pants: .4 }], ['kai', 486, { top: '#d9a767', bottom: '#5f6a92' }], ['ann', 676, { top: '#7fa48f', bottom: '#6a5a72' }], ['max', 930, { top: '#8296b8', bottom: '#6a5a72' }], ['mia', 1116, { top: '#a5688c', skirt: '#8f6a8d', bottom: '#5f6a92', pants: .4 }], ['mum', 1322, { top: '#6f9482', bottom: '#5f6a92', skirt: '#5f7f74', pants: .4 }]];
    const au = AU.map((a, i) => new Person(pop(svg, 800, .3 + i * .05), dress(a[0], { ...a[2], back: true, sleeve: .7, shoe: '#7d5c58' })));
    const cf = bits(svg, 46, 31, FEST, [120, 150, 1360, 620]);
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, say = t > .7 && t < 6, clap = t > 6.1, cu = act && clap ? t : 0;
      const g1 = kf(t, [[0, [-52, -118]], [.9, [-52, -118]], [1.4, [-118, -214]], [2.2, [-108, -196]], [2.8, [-60, -150]], [3.5, [-60, -150]], [4, [-112, -262]], [5, [-112, -262]], [5.6, [-52, -118]], [6.4, [-52, -118]], [6.9, [-20, -170]]]);
      const bow = Math.sin(wave(t, 7, 8.2) * Math.PI);
      sp.set({ x: 800, y: 626, lx: act && say ? Math.sin(n * 1.4) * .8 : 0, ly: .15 + bow * .6, lean: bow * 0, tilt: act && say ? Math.sin(n * 2.1) * 4 : 0, py: bow * 16, mouth: say && act ? talk(n) : t > 6 ? 'open' : 'smile', eye: t > 6.2 ? 'happy' : 'open', hl: g1, hr: [50, -140 + (act && say ? Math.sin(n * 3) * 4 : 0)], bl: t > .9 && t < 5.6 ? -1 : 1, br: -1 }, now);
      const w = sp.world(sp.HR); at(pap, { transform: tr(w[0] + 2, w[1] - 30, 5 + (act && say ? Math.sin(n * 3) * 3 : 0)) });
      wv.forEach(a => a.forEach((r, i) => at(r, { opacity: act && say ? O2(Math.max(0, Math.sin(n * 6 - i * 1.1))) : 0 })));
      const o = Math.min(wave(t, .7, 1), 1 - wave(t, 6.1, 6.4)); at(bub, { opacity: o > 0 ? 1 : 0, transform: tr(1034, 344, 0, Math.max(.01, outBack(o))) });
      ln.forEach((e, i) => { const u = wave(t, 1 + i * 1.5, 2.3 + i * 1.5); at(e, { opacity: u > 0 ? 1 : 0, d: `M-92 ${-36 + i * 32}h${R([180, 150, 96][i] * u)}` }); });
      au.forEach((p, i) => { const s = p.o.s === 1 ? 1 : 1, y = p.o.leg > 100 ? 1.5 : 1, j = cu ? Math.abs(Math.sin(t * 6 + i)) * 12 * (1 - wave(t, 8.6, 9.1)) : 0, c = Math.sin(t * 11 + i) * 12, up = clap ? io(wave(t, 6.1 + i * .06, 6.6 + i * .06)) : 0; p.set({ x: AU[i][1], y: 800 - j, lift: -j, tilt: act ? Math.sin(n * 1.7 + i * 1.3) * 3 : (i % 2 ? 2 : -2), lx: 0, hl: mix2([-44, -72 * y], [-84 * y - (act ? c * .5 : 0), (y > 1 ? -286 : -198) + (act ? c : 0)], up), hr: mix2([44, -72 * y], [84 * y + (act ? c * .5 : 0), (y > 1 ? -286 : -198) - (act ? c : 0)], up), bl: up > .3 ? -1 : 1, br: up > .3 ? 1 : -1 }, now); });
      cf(t > 6.2 ? t - 6.2 : -1);
    };
  }
};

/* 9. to make a report -------------------------------------------------------------------- */
SCENES.report = {
  dur: 9.8,
  bg: () => room('#c9b2c6', '#9a7a72', 'plain', { panel: '#b79bb4' }) + pane(96, 206, 190, 214, ['#8fa9cf', '#c3cfe4', '#f4dccd'], cloud(200, 270, .55, '#fff', .8) + hill(396, 22, '#9db08f')) +
    `<rect x="1342" y="196" width="156" height="118" rx="6" fill="#f4ead9"/><path d="M1356 210h128v90h-128z" fill="#a9c8dc"/><path d="M1364 250q10-26 34-22 14-12 22 6-8 22-26 18-4 20-16 16-4-12-14-18zM1436 226q22-10 38 8 2 20-14 24-4 22-16 18-10-24-8-50z" fill="#9dbb8c"/><circle cx="1420" cy="372" r="36" fill="#fbf3e6"/><circle cx="1420" cy="372" r="36" fill="none" stroke="#7d5c58" stroke-width="8"/><path d="M1420 372V350M1420 372L1434 380" stroke="#3d3552" stroke-width="6" stroke-linecap="round"/>`,
  build(svg) {
    const g = pop(svg, 660, 0);
    grp(g, `<path d="M548 540l-34 122M1012 540l34 122" stroke="#7d5c58" stroke-width="15" stroke-linecap="round"/><rect x="470" y="160" width="620" height="390" rx="14" fill="#a87b50"/><rect x="488" y="178" width="584" height="354" rx="6" fill="#3f4a74"/>` + [[520, 210], [580, 480], [640, 206], [1030, 220], [1040, 470], [980, 500], [700, 510], [900, 200], [526, 400], [1052, 340]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="3.6" fill="#fff6df" opacity=".8"/>`).join(''));
    const C = [780, 355], OR = [[92, 42], [146, 76], [204, 112], [262, 150]], PL = [['#c9a08f', 13], ['#e3bd7c', 19], ['#8fb0d9', 22], ['#d98a6d', 17]];
    const orb = OR.map(o => el('ellipse', { cx: C[0], cy: C[1], rx: o[0], ry: o[1], fill: 'none', stroke: '#a9b0d6', 'stroke-width': 4, 'stroke-dasharray': '2 12', 'stroke-linecap': 'round', opacity: 0 }, g));
    const sun = grp(g, `<circle class="lit" r="74" fill="url(#glow)"/><circle r="32" fill="#f3c566"/><path d="M-16-8Q-12-20 0-21" class="hl"/>`);
    const pl = PL.map((p, i) => grp(g, `<circle r="${p[1]}" fill="${p[0]}"/>${i === 2 ? '<path d="M-14-8q10-10 18-4t2 12-10 4-10-12zM4 8q10-4 10 4-8 8-10-4z" fill="#8fb98a"/>' : `<path d="M${-p[1]} 2Q0 ${p[1] * .5} ${p[1]} 2" stroke="${shade(p[0], -.16)}" stroke-width="5" fill="none"/>`}<path d="M${-p[1] * .5} ${-p[1] * .3}Q${-p[1] * .3} ${-p[1] * .7} 2 ${-p[1] * .7}" class="hl"/>`, { opacity: 0 }));
    const sat = [0, 1].map(i => grp(g, SPARK(i ? 1016 : 556, i ? 250 : 262, .8, '#fff1c4'), { opacity: 0 }));
    const mum = new Person(pop(svg, 712, .12), dress('mum', { top: '#7f93bd', bottom: '#5f6a92', skirt: '#5f6a92', pants: .4, sleeve: .8, shoe: '#7d5c58', extra: GLASSES, deco: buttons('#f4ead9', 108) }));
    const pa = pop(svg, 712, .2), ann = new Person(pa, dress('ann', { top: '#c9706b', bottom: '#5f6a92', skirt: '#6a5a72', pants: .4, sleeve: .7, shoe: '#4f4160', deco: '<path d="M-14-86L0-68 14-86" fill="none" stroke="#f4ead9" stroke-width="8" stroke-linejoin="round"/>' }));
    const stick = el('path', { stroke: '#e3c48a', 'stroke-width': 8, 'stroke-linecap': 'round', fill: 'none' }, pa);
    const KD = [['kai', 560, { top: '#d9a767', bottom: '#5f6a92' }], ['mia', 800, { top: '#7fa48f', bottom: '#6a5a72' }], ['max', 1040, { top: '#8296b8', bottom: '#6a5a72' }]];
    const kd = KD.map((k, i) => { const q = pop(svg, 830, .3 + i * .08), p = new Person(q, dress(k[0], { ...k[2], back: true, sleeve: .7, shadow: false })); grp(q, `<path d="M${k[1] - 54} 836V706Q${k[1] - 54} 690 ${k[1] - 38} 690H${k[1] + 38}Q${k[1] + 54} 690 ${k[1] + 54} 706V836H${k[1] + 38}V778H${k[1] - 38}V836Z" fill="#b98a6c"/><path d="M${k[1] - 38} 706H${k[1] + 38}V762H${k[1] - 38}Z" fill="#a67858"/><path d="M${k[1] - 38} 734H${k[1] + 38}" stroke="#b98a6c" stroke-width="9"/>`); return p; });
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, T0 = .8, P = 1.25, spin = wave(t, T0 + 4 * P, T0 + 4 * P + 1), clap = t > 7.2;
      const pos = i => { const a0 = [2.9, 3.5, 2.75, 3.75][i], tt = Math.max(0, t - T0 - 4 * P), a = a0 + tt * tt / (tt + .8) * [1.9, 1.35, 1, .72][i]; return [C[0] + Math.cos(a) * OR[i][0], C[1] + Math.sin(a) * OR[i][1]]; };
      pl.forEach((e, i) => { const u = wave(t, T0 + i * P, T0 + i * P + .5), p = pos(i); at(e, { opacity: u > 0 ? 1 : 0, transform: tr(p[0], p[1], 0, Math.max(.01, outBack(u))) }); show(orb[i], u); });
      at(sun, { transform: tr(C[0], C[1], 0, 1 + (act ? Math.sin(n * 2.4) * .04 : 0)) }); sat.forEach((s, i) => show(s, spin * (act ? .55 + .45 * Math.sin(n * 4 + i * 2) : .9)));
      const k = clamp(Math.floor((t - T0 + .3) / P), 0, 3), tg = t <= 0 ? [560, 420] : spin > 0 ? [540, 300] : pos(k), pv = t <= 0 || k === 0 ? [560, 420] : pos(k - 1), m = t > 0 && !spin ? io(clamp((t - T0 + .3 - k * P) / .4, 0, 1)) : 1, aim = mix2(pv, tg, m);
      const S0 = [412 + 31, 712 - 149 * 1.12], d = Math.hypot(aim[0] - S0[0], aim[1] - S0[1]), h = [S0[0] + (aim[0] - S0[0]) / d * 84, S0[1] + (aim[1] - S0[1]) / d * 84], L = Math.min(d - 84, 210), q = clap ? 1 : 0;
      ann.set({ x: 412, y: 712, lx: act && !clap ? (Math.sin(n * 1.3) > 0 ? .7 : -.2) : .5, ly: clap ? .1 : -.2, tilt: act ? Math.sin(n * 2.2) * 3 : 0, mouth: act && !clap ? talk(n) : t > 7 ? 'open' : 'smile', eye: clap ? 'happy' : 'open', hr: clap ? [42, -92] : ann.loc(...h), hl: clap ? [-42, -92] : act && t < 7 ? [-64 + Math.sin(n * 3) * 9, -124 + Math.cos(n * 4) * 9] : [-46, -84], bl: 1, br: -1 }, now);
      const w = ann.world(ann.HR), e = clap ? [w[0] + 60, w[1] + 110] : [w[0] + (aim[0] - w[0]) / Math.hypot(aim[0] - w[0], aim[1] - w[1]) * L, w[1] + (aim[1] - w[1]) / Math.hypot(aim[0] - w[0], aim[1] - w[1]) * L];
      at(stick, { d: `M${R(w[0])} ${R(w[1])}L${R(e[0])} ${R(e[1])}` });
      const c = act && clap ? Math.sin(t * 19) * 9 * (1 - wave(t, 9.2, 9.6)) : 6;
      mum.set({ x: 1246, y: 712, lx: -.7, ly: 0, tilt: act ? Math.sin(n * 1.6) * 3 : -2, mouth: clap ? 'open' : 'smile', eye: clap ? 'happy' : 'open', hl: clap ? [-10 - c, -170] : [-16, -140], hr: clap ? [10 + c, -170] : [16, -132], bl: 1, br: -1 }, now);
      kd.forEach((p, i) => { const up = i === 1 ? 0 : 0, u = clap ? io(wave(t, 7.2 + i * .08, 7.7 + i * .08)) : up, cc = act && clap ? Math.sin(t * 11 + i * 2) * 12 * (1 - wave(t, 9.2, 9.6)) : 4; p.set({ x: KD[i][1], y: 846, tilt: act ? Math.sin(n * 1.5 + i * 1.7) * 3 + (k - 1.5) * 1.2 : 0, hl: mix2([-44, -76], [-90, -196 + cc], u), hr: mix2([44, -76], [90, -196 - cc], u), bl: u > .3 ? -1 : 1, br: u > .3 ? 1 : -1 }, now); });
    };
  }
};

/* 10. to do homework --------------------------------------------------------------------- */
SCENES.homework = {
  dur: 9.6,
  bg: () => room('#6f7aa8', '#7a6278', 'stripe', { w2: '#7c87b4', skirt: '#d9d0dd' }) + curtains(148, 170, 340, 352, '#b9787f') + pane(216, 196, 204, 230, ['#3f4478', '#7f74aa'], `<circle cx="354" cy="256" r="30" fill="#fbeccb"/><circle cx="344" cy="248" r="6" fill="#ecd7ae"/>` + [[250, 232], [286, 300], [244, 352], [392, 344], [310, 222], [330, 340]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="3.8" fill="#fff6df"/>`).join('') + hill(404, 28, '#55588a')) +
    `<path d="M1180 556H1500V574H1180Z" fill="#8a655f"/><path d="M1204 556v-84h28v84zM1236 556v-98h24v98zM1264 556v-76h30v76zM1298 556v-92h22v92z" fill="#c9868f"/><path d="M1236 556v-98h24v98z" fill="#e3bd7c"/><path d="M1298 556v-92h22v92z" fill="#8fb0a4"/><path d="M1204 496h28M1264 502h30" stroke="#f4ead9" stroke-width="6"/><circle cx="1400" cy="514" r="40" fill="#8fb0c9"/><path d="M1376 494q14-16 34-8t2 26-30 8-6-26zM1410 528q16-8 20 2-12 16-20-2z" fill="#9dbb8c"/><path d="M1376 556h48" stroke="#a87b50" stroke-width="10" stroke-linecap="round"/>`,
  build(svg) {
    pop(svg, 706, 0, `<path d="M716 706V480Q716 452 744 452H856Q884 452 884 480V706Z" fill="#a67858"/><path d="M740 560V492Q740 476 756 476H844Q860 476 860 492V560Z" fill="#b98a6c"/>`);
    const kai = new Person(pop(svg, 716, .1), dress('kai', { top: '#d98a6d', bottom: '#5f6a92', sleeve: 1, deco: stripes('#f0c9a8', 84, 33), shadow: false }));
    const pd = pop(svg, 716, .2);
    grp(pd, `<path d="M440 622H1160V716H440Z" fill="#8a5f5a"/><path d="M462 636H660V716H462ZM940 636H1138V716H940Z" fill="#a67064"/><path d="M540 668h42M1018 668h42" stroke="#e3c48a" stroke-width="9" stroke-linecap="round"/><path d="M660 636H940V716H660Z" fill="#6f4c4e"/><path d="M462 572H1138L1180 616H420Z" fill="#c29070"/><path d="M420 616H1180V632H420Z" fill="#a87358"/>`);
    grp(pd, glow(560, 470, 260, .9) + `<path d="M520 598q0-14 40-14t40 14z" fill="#4f7f84"/><path d="M560 586L528 498 586 424" fill="none" stroke="#4f7f84" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path class="lit" d="M560 452L706 590H520Z" fill="#ffe9ae" style="--o:.3"/><path d="M556 398L646 432 594 480Q556 462 556 398Z" fill="#5b8f94"/><path class="lit" d="M646 432L594 480Q640 482 646 432Z" fill="#ffe9ae"/>`);
    // three exercise books: to do on the right, done on the left
    const CO = ['#c9706b', '#e3bd7c', '#8fb0a4'], bk = CO.map(c => grp(pd, `<path d="M-60 0H60V-15H-60Z" fill="${c}"/><path d="M-56-3H60V-10H-56Z" fill="#f7f0e4"/><path d="M-60-15H60V-19H-60Z" fill="${shade(c, -.14)}"/>`));
    const nb = grp(pd, `<path d="M-98 10L-84-26H0V12ZM98 10L84-26H0V12Z" fill="#fdf8ee"/><path d="M0-26V12" stroke="#cfc2c8" stroke-width="5"/><path d="M-98 10H0L0 15H-98ZM98 10H0L0 15H98Z" fill="#c9bcc4"/>`, { transform: tr(800, 604) });
    const sl = [0, 1, 2, 3, 4, 5].map(i => el('path', { stroke: '#7f8fc0', 'stroke-width': 4.4, 'stroke-linecap': 'round', fill: 'none', opacity: 0 }, pd));
    const pen = grp(pd, '<path d="M0 0L9-14 40-58 50-51 19-7Z" fill="#f0c978"/><path d="M0 0L9-14 19-7Z" fill="#4f4160"/><path d="M40-58L46-67 56-60 50-51Z" fill="#c9706b"/>');
    // what he writes, large: a page that stands up from the fold
    const pg = pop(svg, 560, .3), PX = 962, PY = 190;
    grp(pg, `<g transform="translate(${PX} ${PY}) rotate(3)"><path d="M0 0H262Q272 0 272 10V264Q272 274 262 274H0Z" fill="#fdf8ee"/><path d="M0 0H26V274H0Z" fill="#e6dce0"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="13" cy="${28 + i * 44}" r="6" fill="#8a7aa0"/>`).join('')}</g>`);
    const big = el('g', { transform: `translate(${PX} ${PY}) rotate(3)` }, pg), bl = [0, 1, 2, 3].map(i => el('path', { stroke: '#7f8fc0', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', opacity: 0 }, big)), ok = [0, 1, 2].map(i => grp(big, `<path d="M-15 0L-4 12 17-15" fill="none" stroke="#4f9170" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`, { opacity: 0 }));
    const sp = [...Array(10)].map((_, i) => grp(svg, STAR(0, 0, .4, BULB[i % 5]), { opacity: 0 }));
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2, P = 2.1, T0 = .5, i0 = t > 0 ? clamp(Math.floor((t - T0) / P), 0, 2) : 0, u = t > 0 ? clamp((t - T0) / P - i0, 0, 1) : 0, done = t > T0 + 3 * P, wr = t > 0 && !done && u < .78 && t > T0;
      bk.forEach((b, i) => { const s = T0 + i * P + P * .8, m = io(wave(t, s, s + .45)), A = [1050, 600 - (2 - i) * 19], B = [700 - 20, 600 - i * 19], p = arc(A, [1050 - 0, 600 - (2 - i) * 19], 0, 0); const q = m ? arc(A, [664, 600 - i * 19], m, 150) : p; at(b, { transform: tr(q[0], q[1], Math.sin(m * Math.PI) * -14, .84) }); });
      const pu = clamp(u / .74, 0, 1), row = Math.min(2, Math.floor(pu * 3)), f = clamp(pu * 3 - row, 0, 1), ph = t > 0 && !done ? pu : done ? 1 : 0;
      sl.forEach((l, i) => { const c = i % 3, L = i < 3, v = clamp(ph * 3 - c, 0, 1), on = L ? (i0 > 0 || done ? 1 : 0) : v; at(l, { opacity: on > 0 && t > 0 ? 1 : 0, d: L ? `M${724 - c * 4} ${586 + c * 9}H${790}` : `M${810} ${586 + c * 9}H${R(810 + (64 + c * 5) * v)}` }); });
      const tip = wr ? [814 + (62 + row * 5) * f, 586 + row * 9 + Math.sin(t * 24) * 2.6] : [862, 606], end = io(wave(t, T0 + 3 * P + .2, T0 + 3 * P + .7)), ch = s => YAY(s, n);
      at(pen, { opacity: end > .3 ? 0 : 1, transform: tr(tip[0], tip[1], 0, .8) });
      const jy = act && end > .5 ? Math.abs(Math.sin(t * 6)) * 12 * (1 - wave(t, 8.9, 9.4)) : 0;
      kai.set({ x: 800, y: 702 - jy, lx: end ? 0 : .35, ly: end ? -.1 : .9, tilt: end ? 0 : 5 + (act ? Math.sin(n * 1.8) * 2 : 0), mouth: end > .3 ? 'open' : u > .78 ? 'smile' : act ? 'soft' : 'smile', eye: end > .3 ? 'happy' : 'open', hr: end ? mix2(kai.loc(880, 560), ch(1), end) : kai.loc(tip[0] + 18, tip[1] - 26), hl: end ? mix2(kai.loc(736, 572), ch(-1), end) : kai.loc(738, 578), bl: end > .3 ? -1 : 1, br: end > .3 ? 1 : -1 }, now);
      bl.forEach((l, i) => { const a = i / 4, v = t <= 0 ? 0 : done ? 1 : clamp(ph * 4 - i, 0, 1), W = [[150, 190, 120, 170], [196, 130, 176, 100], [170, 200, 150, 120]][i0][i], y = 46 + i * 50; let d = `M48 ${y}`; const st = 5, N = Math.floor(W * v / st); for (let k = 1; k <= N; k++) d += `L${48 + k * st} ${R(y + Math.sin(k * 1.05 + i) * (5 + 2.5 * Math.sin(k * .37 + i0 * 2 + i)))}`; at(l, { opacity: N > 0 ? 1 : 0, d }); });
      ok.forEach((e, i) => { const s = T0 + i * P + P * .8, o = wave(t, s, s + .3); at(e, { opacity: o > 0 ? 1 : 0, transform: tr(86 + i * 62, 244, 0, Math.max(.01, outBack(o))) }); });
      sp.forEach((s, i) => { const v = wave(t, T0 + 3 * P + .3, T0 + 3 * P + 1.9), a = i / 9 * Math.PI; at(s, { opacity: v > 0 && v < 1 ? O2((1 - v) * 2.4) : 0, transform: tr(800 - Math.cos(a) * 230 * Math.sqrt(v), 430 - Math.sin(a) * 220 * Math.sqrt(v) + v * v * 60, v * 200) }); });
    };
  }
};

/* the cover: a pop-up book with a little town -------------------------------------------- */
SCENES.cover = {
  dur: 8,
  bg: () => sky('#5f659f', '#a98abb', '#f0bfa8', { stars: 60, seed: 17, moon: [1394, 150] }) + cloud(240, 190, 1.1, '#e9c8d2', .4) + cloud(1180, 250, .8, '#e9c8d2', .3) + hill(640, 70, '#8d7fa8') +
    `<path d="M-2400 690H4000V3400H-2400Z" fill="#f3e8d8"/><path d="M-2400 690H4000V716H-2400Z" fill="#d6c4b4"/><path d="M-2400 690H4000V697H-2400Z" fill="#a68f92"/>` + [[150, 800, 330], [150, 840, 260], [1120, 800, 330], [1190, 840, 260]].map(q => `<path d="M${q[0]} ${q[1]}h${q[2]}" stroke="#e2d2bf" stroke-width="9" stroke-linecap="round"/>`).join(''),
  build(svg) {
    pop(svg, 694, 0, house(-130, 694, 190, 330, '#a68ab0', '#6f5a86', { rows: 2, n: 2, chim: 1 }) + house(60, 694, 170, 260, '#c9a08f', '#8d5f6c', { rows: 2, n: 2 }) + house(230, 694, 150, 330, '#8f95bd', '#5d6390', { rows: 2, n: 1, chim: 1 }) + house(1210, 694, 160, 320, '#c4a0a8', '#8a5f7a', { rows: 2, n: 1, chim: 1 }) + house(1372, 694, 176, 250, '#9aa3c4', '#66709c', { rows: 2, n: 2 }) + house(1548, 694, 200, 340, '#b594a6', '#7a5a7c', { rows: 2, n: 2 }));
    pop(svg, 700, .12, house(392, 700, 210, 250, '#d9b296', '#a5687a', { rows: 1, n: 2, door: 0, dc: '#6f5a72' }) + house(1000, 700, 210, 250, '#a9b89c', '#6f8a7c', { rows: 1, n: 2, door: 1, dc: '#8a5f5a' }));
    pop(svg, 704, .24, `<path d="M566 704V190h26V704zM1008 704V190h26V704z" fill="#6a5a72"/><circle cx="579" cy="184" r="17" fill="#e3bd7c"/><circle cx="1021" cy="184" r="17" fill="#e3bd7c"/>` + glow(800, 300, 400, .7) + `<path d="M500 168Q800 116 1100 168V416Q800 364 500 416Z" fill="#a5566a"/><path d="M518 190Q800 140 1082 190V394Q800 344 518 394Z" fill="#fdf3df"/><path d="M500 416L470 444 500 372ZM1100 416L1130 444 1100 372Z" fill="#7d3f52"/><text x="800" y="246" text-anchor="middle" font-family="Fredoka, Trebuchet MS, sans-serif" font-weight="600" font-size="78" fill="#3d3552">Translator’s</text><text x="800" y="338" text-anchor="middle" font-family="Fredoka, Trebuchet MS, sans-serif" font-weight="700" font-size="100" letter-spacing="3" fill="#3d3552">CORNER</text>`);
    pop(svg, 708, .34, lamp(452, 708, 250) + lamp(1148, 708, 250) + bush(470, 706, .7, '#7f9c86') + bush(1130, 706, .7, '#7f9c86'));
    const W = [['lena', 192, { top: '#c9868f', bottom: '#5f6a92', skirt: '#b9787f', pants: .4, sleeve: .6, shoe: '#7d5c58', deco: heart('#f7e3da') }], ['kai', 348, { top: '#d9a767', bottom: '#5f6a92', sleeve: .6, shoe: '#efe3d3', deco: stripes('#f0d9ad', 84, 33) }], ['ann', 1254, { top: '#7fa48f', bottom: '#5f6a92', sleeve: .6, shoe: '#e0b25e', deco: buttons('#f4ead9') }], ['max', 1410, { top: '#8296b8', bottom: '#6a5a72', sleeve: .6, shoe: '#7d5c58', deco: '<path d="M-34-50H34V-32H-34Z" fill="#f4ead9"/>' }]];
    const P = W.map((w, i) => new Person(pop(svg, 760, .44 + i * .07), dress(w[0], w[2])));
    return (t, now) => {
      const act = t > 0 && t < this.dur, n = act ? now : .2;
      P.forEach((p, i) => { const s = i < 2 ? 1 : -1, h = act ? Math.max(0, Math.sin(t * 5 + i * 1.6)) * 20 * Math.sin(wave(t, .4, 4.5) * Math.PI) : 0, wv = i === 0 || i === 3; p.set({ x: W[i][1], y: 760 - h, lift: -h, lx: s * .6, ly: -.1, tilt: act ? Math.sin(n * 2 + i) * 3 : s * 2, mouth: t > 0 && i !== 1 ? 'open' : 'smile', eye: t > .6 && (i + Math.floor(n * .8)) % 3 === 0 ? 'happy' : 'open', hl: i === 0 ? [-96, -196 + Math.sin(n * 8) * 9] : [-46, -84], hr: i === 3 ? [96, -196 + Math.sin(n * 8) * 9] : [46, -84], bl: i === 0 ? -1 : 1, br: i === 3 ? 1 : -1 }, now); });
    };
  }
};
