/* ============ reel: the premiere. The film the child has made, on a big screen, in a full hall ============ */
const SCR = { x: 56, y: 176, w: 792, h: 495 };
const PRE = { run: 0, id: null, sh: null, a: null, b: null, ask: null, talk: null, iris: 0, lead: 0, end: 0, endT: 0, m: 0, cheer: 0, spd: 0, ang: 0, light: 0, done: 0 };
const DARK = '#2B2540';

/* the strip that runs from the reel into the screen */
const STRIP = (() => {
  const B = [1218, 30, 1064, 6, 1030, 226, 868, 226], O = []; let d = 0, q = null;
  for (let i = 0; i <= 90; i++) { const u = i / 90, v = 1 - u, x = v * v * v * B[0] + 3 * v * v * u * B[2] + 3 * v * u * u * B[4] + u * u * u * B[6], y = v * v * v * B[1] + 3 * v * v * u * B[3] + 3 * v * u * u * B[5] + u * u * u * B[7]; if (q) d += hyp(x - q[0], y - q[1]); O.push(q = [x, y, d]); }
  O.L = d; O.at = s => { let i = 1; while (i < 90 && O[i][2] < s) i++; const a = O[i - 1], b = O[i], u = (s - a[2]) / (b[2] - a[2] || 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])]; }; return O;
})();
function filmStrip(k, ph) {
  const gate = E.back(clamp(k * 4)), n = Math.floor(90 * k); if (n < 2) return; c.beginPath(); for (let i = 0; i <= n; i++) i ? c.lineTo(STRIP[i][0], STRIP[i][1]) : c.moveTo(STRIP[0][0], STRIP[0][1]); c.strokeStyle = DARK; c.lineWidth = 66; c.lineCap = 'butt'; c.stroke();
  const end = STRIP.L * k; for (let s = (ph % 1) * 24; s < end; s += 24) { const [x, y, a] = STRIP.at(s); at(x, y, () => { rr(-5, -28, 10, 11, 3, '#F4E8D3'); rr(-5, 17, 10, 11, 3, '#F4E8D3'); }, a); }
  for (let s = (ph / 3 % 1) * 72; s < end - 30; s += 72) { const [x, y, a] = STRIP.at(s + 24); at(x, y, () => rr(-31, -13, 62, 26, 4, ['#DB8067', '#E3B55E', '#5F9F9A', '#7E6A9E', '#6D8FBD'][Math.abs(Math.round((s - (ph / 3 % 1) * 72) / 72) - Math.floor(ph / 3) % 5 + 5) % 5]), a); }
  at(1220, 30, () => { rr(-15, -48, 30, 96, 12, C.musD); circ(0, -34, 6, C.musL); circ(0, 34, 6, C.musL); }, .1, gate);
}

/* one spectator from behind; kind = the shape of the hair */
function fan(x, y, z, kind, i, dark, rim, arms) {
  const P = PRE, up = P.cheer * (.55 + .45 * sin(T * 9 + i * 1.7)), bob = P.cheer * abs(sin(T * 6.5 + i * .8)) * 20, no = Math.max(0, -P.m) * P.light, tilt = no * sin(T * 3.4 + i * 1.3) * .13 + P.cheer * sin(T * 4.4 + i) * .07;
  at(x, y - bob, () => {
    const body = col => {
      if (P.cheer > .02 && arms) for (const s of arms) { // an arm goes up in a bow, the hand is open
        const q = E.io(P.cheer), hx = s * (74 + 10 * sin(T * 8 + i * 2)), hy = lerp(150, -44 - 22 * up, q); c.beginPath(); c.moveTo(s * 48, 82); c.quadraticCurveTo(s * lerp(70, 104, q), lerp(120, 44, q), hx, hy); c.strokeStyle = col; c.lineWidth = 23; c.lineCap = 'round'; c.stroke();
        at(hx, hy - 8, () => { circ(0, 0, 15, col); for (let j = -1.5; j < 2; j++) line(j * 6, -4, j * 10, -27 + abs(j) * 3, col, 8); line(-s * 9, 2, -s * 22, -9, col, 8); }, s * .16 + sin(T * 8 + i * 2) * .16);
      }
      rr(-64, 46, 128, 170, 46, col); rr(-17, 20, 34, 40, 12, col);
      at(0, 34, () => { c.translate(0, -34); ell(0, 0, 42, 46, col); circ(-42, 5, 10, col); circ(42, 5, 10, col);
        if (kind === 'A') { ell(0, -4, 46, 48, col); fillP('M-12 -30 C-50 -20 -40 40 -22 66 C-8 84 16 80 22 60 C34 30 24 -24 -12 -30Z', col); }
        if (kind === 'B') fillP('M-46 6 C-54 -34 -36 -56 -20 -58 C-20 -70 2 -74 12 -66 C26 -74 46 -62 44 -48 C56 -36 50 -10 46 8Z', col);
        if (kind === 'bun') { ell(0, -6, 46, 46, col); circ(0, -58, 23, col); }
        if (kind === 'long') fillP('M-48 60 C-62 -20 -46 -54 0 -54 C46 -54 62 -20 48 60 C24 72 -24 72 -48 60Z', col);
        if (kind === 'curl') for (let j = 0; j < 9; j++) { const b = PI + (j + .0) / 8 * PI; circ(cos(b) * 40, sin(b) * 38 + 2, 19, col); }
        if (kind === 'cone') { fillP('M-30 -34 L8 -122 L34 -30Z', col); circ(8, -122, 11, col); }
        if (kind === 'cap') { fillP('M-47 -6 C-50 -48 -28 -58 0 -58 C28 -58 50 -48 47 -6Z', col); }
        if (kind === 'crown') fillP('M-36 -32 L-44 -82 L-20 -60 L0 -92 L20 -60 L44 -82 L36 -32Z', col);
      }, tilt);
    };
    c.save(); c.translate(0, -5); body(rim); c.restore(); body(dark);
    if (kind === 'A') at(0, 0, () => { c.rotate(tilt); at(-6, -26, () => { fillP('M-2 -4 C-14 -40 -40 -44 -46 -26 C-56 -8 -30 8 -2 6Z', C.blueM); fillP('M2 -4 C10 -42 40 -48 44 -28 C52 -10 28 8 2 6Z', C.blueM); circ(0, 0, 10, C.blueD); }, 0, .62); });
    if (kind === 'cone') at(0, 0, () => { c.rotate(tilt); clipTo('M-30 -34 L8 -122 L34 -30Z', () => { for (let j = 0; j < 4; j++) line(-50, -44 - j * 26, 60, -62 - j * 26, j % 2 ? C.corD : '#B78A42', 9); }); });
  }, 0, z);
}
const HALL = [ // [x, hair, arms that go up]
  [[-175, 'curl'], [-53, 'cap', [1]], [69, 'long'], [191, 'bun', [-1, 1]], [313, 'curl'], [435, 'cone'], [557, 'long', [1]], [679, 'cap', [-1, 1]], [801, 'crown']],
  [[-225, 'bun'], [-79, 'long'], [67, 'curl', [-1, 1]], [213, 'crown'], [359, 'A', [-1]], [505, 'B', [1]], [651, 'bun'], [797, 'cone', [-1]]]
];
function hall(k) {
  HALL.forEach((row, r) => { const y = r ? 884 : 792, z = r ? 1.04 : .86, w = r ? 146 : 122; row.forEach(([x, kind, arms], i) => {
    const q = E.back(clamp((k - .25 - r * .12 - i * .03) / .4)); if (q <= .01) return; at(0, (1 - q) * 420, () => { fan(x, y, z, kind, i + r * 5, r ? DARK : '#373052', r ? '#6F62A0' : '#5F5490', arms); const s = r ? '#8E4757' : '#77404F'; rr(x - w / 2, y + 70 * z, w, 260, 30, s); rr(x - w / 2 + 5, y + 70 * z, w - 10, 12, 6, r ? '#AE5C69' : '#935060'); }); });
  });
}

/* what is on the screen */
function onScreen() {
  const P = PRE;
  if (P.lead > 0) { // the leader: 3, 2, 1
    const n = Math.ceil(P.lead), u = n - P.lead; full('#EBDDC4'); c.beginPath(); c.moveTo(800, 500); c.arc(800, 500, 1100, -PI / 2, -PI / 2 + u * TAU); c.closePath(); c.fillStyle = '#D8C6A4'; c.fill(); line(0, 500, 1600, 500, C.ink2, 5); line(800, 0, 800, 1000, C.ink2, 5); ringS(800, 500, 380, 12, C.paper); ringS(800, 500, 316, 12, C.paper); at(800, 500, () => digit(String(n), 0, 158, 450, C.ink), 0, 1 + .16 * (1 - E.out(clamp(u * 3)))); return;
  }
  if (P.end) {
    const t = P.endT; full('#E3B55E'); rays(800, 620, 16, '#EBC26F', t * .12, 1); floorBand(862, '#CF9F48', '#C1913C'); ell(800, 966, 700, 60, '#D9AB54'); P.a.draw(); P.b.draw();
    ktext('The End', 800, 268, { size: 250, ax: i => { const v = .5 + .5 * sin(t * 2.2 - i * .6), g = E.el(letterIn(t, i, .09, 1.1)); return { w: lerp(1.6, .1 + v * .4, clamp(g)), k: lerp(-1, .55 + v * .45, clamp(g)) }; }, col: C.ink, tf: i => { const q = letterIn(t, i, .09, .5); return { a: clamp(q * 3), y: (1 - E.back(q)) * 190 }; } }); return;
  }
  if (!P.sh) { full('#4B4369'); return; }
  const s = P.sh.s, W = P.sh.W, [x, y] = DISC[P.sh.id]; W.back(s); if (W.under) W.under(s, x, y, 1); ringsAt(x, y, RINGS[P.sh.id]); W.over(s, x, y, 1); W.front(s); P.a.draw(); P.b.draw();
  drawAsk(P.ask, [410, 392]); drawTalk(P.talk, [1190, 392]);
}
function premiereView(s) {
  const P = PRE, k = s.k, u = E.back(clamp((k - .05) / .6)), { x, y, w, h } = SCR; if (k <= .01) return;
  filmStrip(E.io(clamp((k - .45) / .5)), P.ang * 1.9);
  at(x + w / 2, y + h / 2 + (1 - u) * 900, () => {
    c.translate(-x - w / 2, -y - h / 2); rr(x - 14, y - 6, w + 44, h + 48, 34, alpha(C.ink, .25)); rr(x - 26, y - 26, w + 52, h + 52, 32, DARK); rr(x - 20, y - 20, w + 40, h + 40, 27, '#413962');
    c.save(); rrPath(x, y, w, h, 14); c.clip(); const v = { ...VIS }; Object.assign(VIS, { x0: 0, y0: 0, x1: 1600, y1: 1000 }); c.translate(x, y); c.scale(w / 1600, h / 1000); onScreen();
    if (P.iris < 1) { c.beginPath(); c.rect(-20, -20, 1640, 1040); c.arc(800, 500, Math.max(0, P.iris) * 960, 0, TAU, true); c.fillStyle = DARK; c.fill(); } Object.assign(VIS, v); c.restore();
    // bulbs run round the frame while the film is on
    const a = w + 23, b = h + 23, per = 2 * (a + b), n = 44; for (let i = 0; i < n; i++) { let d = (i + .5) / n * per, X, Y; if (d < a) { X = d; Y = 0; } else if (d < a + b) { X = a; Y = d - a; } else if (d < 2 * a + b) { X = a - (d - a - b); Y = b; } else { X = 0; Y = b - (d - 2 * a - b); } const on = P.light * (.5 + .5 * sin(P.ang * 7 - i * 1.047)); circ(x - 11.5 + X, y - 11.5 + Y, 7.5, mix('#A48B5B', '#FFF1C4', on)); }
  });
  // the sign above
  const q = E.back(clamp((k - .3) / .5)); if (q > .01) at(452, 82 - (1 - q) * 300, () => {
    line(-190, -190, -190, -40, DARK, 9); line(190, -190, 190, -40, DARK, 9); rr(-290, -44, 592, 104, 26, alpha(C.ink, .25)); rr(-298, -52, 596, 104, 26, C.musD); rr(-298, -52, 596, 97, 26, C.mus); rr(-274, -36, 548, 66, 18, C.paper);
    ktext('What do you think?', 0, 16, { size: 53, ax: { w: .2, k: .75 }, col: C.ink, tf: i => { const g = letterIn(s.T - 1.7, i, .04, .45); return { a: clamp(g * 3), y: (1 - E.back(g)) * -50 }; } });
  }, 0);
  if (P.light > .01) fade(P.light * (.075 + .012 * sin(P.ang * 23)), () => poly([404, 1130, 500, 1130, x + w, y + h, x, y + h], C.paper));
  hall(k);
}
function stepPre(dt) {
  const P = PRE; P.ang += dt * P.spd; if (P.sh) P.sh.step(dt); if (P.end) P.endT += dt; for (const f of [P.ask, P.talk]) if (f) f.t += dt; if (P.a) { P.a.step(dt); P.b.step(dt); }
}

/* one dialogue on the screen */
async function roll(topic, my) {
  const P = PRE, D = ST.my[topic], q = question(D), a = answer(D), md = MOOD[a.id], ok = () => P.run === my, wt = .24;
  tw(P, { iris: 0, cheer: 0 }, .3, E.in); if (P.ask) killTweens(P.ask); if (P.talk) killTweens(P.talk); await wait(.32); if (!ok()) return;
  P.sh = new Show(topic); P.sh.s.k = 1; P.end = 0; P.lead = 0; P.ask = P.talk = null; P.m = 0; for (const [k, h] of [[P.a, P.sh.W.hats[0]], [P.b, P.sh.W.hats[1]]]) { killTweens(k); k.hat = h; k.hatK = h ? 1 : 0; k.shades = k.stars = k.sweat = 0; k.talk = 0; pose(k, 'idle'); k.x = k === P.a ? 300 : 1300; k.snap(); }
  for (const n of $$('.ticket', ui)) n.classList.toggle('now', n.dataset.t === topic); tw(P, { iris: 1, light: 1, spd: 1 }, .5, E.out); await wait(.3); if (!ok()) return;
  pose(P.a, 'ask'); pose(P.b, 'listen'); const f = P.ask = { q, x: 606, y: 190, w: 1010, h: 320, k: 0, t: -.12, wt }; tw(f, { k: 1 }, .42, E.back); P.a.talk = 1;
  for (let i = 0; i < q.n; i++) { SND.word(i); await wait(wt); if (!ok()) return; } P.a.talk = 0; pose(P.a, 'listen'); await wait(.75); if (!ok()) return;
  tw(f, { k: 0 }, .18, E.in); pose(P.b, 'think'); await wait(.34); if (!ok()) return; P.ask = null;
  const b = P.talk = { id: a.id, words: a.words, x: 994, y: 200, w: 940, h: 340, k: 0, t: 0 }, S = P.sh.s; tw(b, { k: 1 }, .45, E.back); act(P.b, a.id, md.pose); act(P.a, a.id, md.other); P.b.talk = 1; S.m = P.m = md.m; S.t = 0; tw(S, { a: 1 }, .45); moodSound(md.m); if (md.m > .3) tw(P, { cheer: 1 }, .5, E.out, .25);
  await wait(.8); if (!ok()) return; P.b.talk = 0; await wait(2.6); if (!ok()) return; tw(P, { cheer: 0 }, .6);
}
const calmPre = () => { const P = PRE; tw(P, { spd: 0, light: 0 }, .8); if (P.sh) tw(P.sh.s, { a: 0 }, .7); if (P.a) for (const k of [P.a, P.b]) { k.talk = 0; if (!P.end) pose(k, 'idle'); } P.done = 1; setBar(); };
/* the whole show: leader, five dialogues, The End */
async function premiere() {
  const P = PRE, L = ORDER.filter(t => ST.my[t]), my = ++P.run, ok = () => P.run === my; P.done = 0; setBar(); for (const n of $$('.ticket.now', ui)) n.classList.remove('now');
  if (L.length) {
    tw(P, { iris: 0, cheer: 0 }, .25, E.in); await wait(.28); if (!ok()) return; P.end = 0; P.sh = null; P.lead = 3; tw(P, { iris: 1, light: 1, spd: 1 }, .35); tw(P, { lead: .001 }, 2.1, E.lin);
    for (let i = 0; i < 3; i++) { drop(440, 0, .3); await wait(.7); if (!ok()) return; } P.lead = 0;
    for (const t of L) { await roll(t, my); if (!ok()) return; }
  }
  tw(P, { iris: 0 }, .3, E.in); await wait(.32); if (!ok()) return; for (const n of $$('.ticket.now', ui)) n.classList.remove('now');
  P.sh = null; P.lead = 0; P.ask = P.talk = null; P.end = 1; P.endT = 0; P.m = 1; for (const k of [P.a, P.b]) { killTweens(k); k.hat = null; k.hatK = 0; k.shades = k.stars = k.sweat = 0; pose(k, 'wave'); k.x = k === P.a ? 566 : 1034; k.snap(); } tw(P, { iris: 1 }, .5, E.out); tw(P, { cheer: 1, light: 1, spd: 1 }, .5); SND.win();
  if (L.length) { confetti(-30, 940, 24, 1.3, -1.0, .45); confetti(1630, 940, 24, 1.3, -2.1, .45); } await wait(3.4); if (!ok()) return; tw(P, { cheer: 0 }, .8); calmPre();
}
async function showOne(topic) { const my = ++PRE.run; PRE.done = 0; setBar(); await roll(topic, my); if (PRE.run === my) calmPre(); }

async function enterReel() {
  const P = PRE; if (!P.a) { P.a = new Kid('A', 300, 1); P.b = new Kid('B', 1300, -1); } P.run++; Object.assign(P, { sh: null, ask: null, talk: null, iris: 0, lead: 0, end: 0, cheer: 0, light: 0, spd: 0, m: 0, done: 0 }); G.tick = stepPre;
  await wait(1.5);
  ORDER.forEach((t, i) => {
    const D = ST.my[t], n = el(D ? `<button class="ticket" data-hit data-t="${t}" style="top:${196 + i * 128}px"><span><b>A</b>${question(D).text}</span><span><b class="B">B</b>${answer(D).text}</span>${D.star ? '<i class="st"></i>' : ''}</button>` : `<button class="ticket todo" data-hit data-t="${t}" style="top:${196 + i * 128}px"><span><b>A</b>…?</span><span><b class="B">B</b>…</span></button>`);
    n.prepend(tokenPic(t)); n.tapGo = () => { SND.tap(); if (ST.my[t]) showOne(t); else go(SL.findIndex(s => s.id === t)); }; ui.append(n); n.style.transitionDelay = i * .09 + 's'; n.getBoundingClientRect(); n.classList.add('in'); setTimeout(() => n.style.transitionDelay = '', 1300);
  });
  const f = el(`<div class="foot"><div class="stars">${ORDER.map(t => `<i class="${ST.my[t] && ST.my[t].star ? 'on' : ''}"></i>`).join('')}</div><button class="replay" data-hit>Play again</button></div>`); $('.replay', f).tapGo = () => { SND.tap(); ST.my = {}; ST.one = {}; ST.met = {}; ST.used = { A: {}, B: {} }; ST.seen = 0; go(0); }; ui.append(f); f.getBoundingClientRect(); f.classList.add('in');
  await wait(.8); premiere();
}
