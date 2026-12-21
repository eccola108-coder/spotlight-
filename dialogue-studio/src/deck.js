/* ============ deck: ten slides, one long shot ============ */
const SL = [
  { id: 'cover', show: 'cover', wipe: 'iris' }, { id: 'example', show: 'band', wipe: 'burst' }, { id: 'one', show: 'one', wipe: 'bars' }, { id: 'meter', show: 'meter', wipe: 'beams' },
  { id: 'music', show: 'music', wipe: 'iris' }, { id: 'food', show: 'food', wipe: 'dots' }, { id: 'costumes', show: 'costumes', wipe: 'diamonds' }, { id: 'activities', show: 'activities', wipe: 'diag' }, { id: 'guests', show: 'guests', wipe: 'wave' },
  { id: 'reel', show: 'reel', wipe: 'drapes' }
];
const ST = { i: -1, my: {}, one: {}, met: {}, used: { A: {}, B: {} }, seen: 0 };
const isSolved = id => MANY[id] !== undefined ? !!ST.my[id] : id === 'one' ? ORDER.every(t => ST.one[t]) : id === 'meter' ? Object.keys(SAYS).every(k => ST.met[k]) : id === 'example' ? ST.seen : id === 'cover';
function setBar() {
  const i = ST.i, s = SL[i], film = ED.stage === 'film' || EX.stage === 'film';
  $('#line i').style.transform = `scaleX(${i / (SL.length - 1)})`; $('#prev').classList.toggle('off', i === 0); $('#prev').style.visibility = i ? 'visible' : 'hidden';
  $('#next').style.visibility = i === SL.length - 1 ? 'hidden' : 'visible'; $('#next span').textContent = i ? 'Дальше' : 'Начать'; $('#next').classList.toggle('pulse', !film && s.id !== 'cover' && isSolved(s.id) && ED.stage !== 'build');
  $('#again').classList.toggle('show', !film && ((ED.on && ED.stage === 'done') || (s.id === 'example' && EX.stage === 'done') || (s.id === 'reel' && PRE.done)));
}
const solved = () => setBar();

/* leaving a slide: everything that belongs to it goes away by itself */
function leave() {
  closeTray(); for (const n of [...ui.children]) if (!n.classList.contains('tray')) bye(n); SAY.A = SAY.B = null; ED.on = 0; ED.stage = null; ED.side = null; ED.busy = true; EX.stage = null;
  for (const s of 'AB') { killTweens(G.bub[s]); tw(G.bub[s], { k: 0, hot: 0, bad: 0 }, .25, E.in); }
  for (const k of ['ask', 'talk']) { const o = G[k]; if (o) { killTweens(o); tw(o, { k: 0 }, .2, E.in).done.then(() => { if (G[k] === o) G[k] = null; }); } }
  if (G.clap) { G.clap.btn = null; const o = G.clap; killTweens(o); tw(o, { k: 0 }, .2, E.in).done.then(() => { if (G.clap === o) G.clap = null; }); }
  killTweens(G); tw(G, { box: 0, pan: 0, flash: 0 }, .35); G.sub = null; if (G.rib) ribOff(); G.extra = null; G.tick = null; killTweens(CAM); tw(CAM, SHOT.W, .6, E.io);
  for (const k of [KA, KB]) { calm(k); pose(k, 'idle'); } if (window.clearInk) clearInk();
}
function go(i, first) {
  i = clamp(i, 0, SL.length - 1); if (i === ST.i && !first) return; epoch++; if (!first) leave(); ST.i = i; const s = SL[i];
  changeShow(s.show, s.wipe); if (MANY[s.id] !== undefined) enterTopic(s.id); else ENTER[s.id](); setBar();
}
const EX = { stage: null };
const ENTER = {
  /* the title sequence, then a small trailer: B tries the answers on */
  async cover() {
    pose(KA, 'idle'); pose(KB, 'idle'); await wait(1); pose(KA, 'ask'); KA.talk = 1; await wait(1.5); KA.talk = 0; pose(KB, 'wave'); await wait(1.6);
    const L = ['fantastic', 'awful', 'cool', 'nothing', 'brilliant', 'terrible']; for (let i = 0; ; i++) {
      const id = L[i % L.length], md = MOOD[id], b = G.talk = { id, words: ACT[id].L.length ? ['It’s', id + '.'] : [], x: 1350, y: 156, w: 380, h: 200, tail: [1312, 318], k: 0, t: 0 }; tw(b, { k: 1 }, .45, E.back); act(KB, id, md.pose); pose(KA, md.other); await wait(3.1);
      tw(b, { k: 0 }, .22, E.in); calm(KB); pose(KB, 'idle'); pose(KA, 'idle'); await wait(1.1);
    }
  },
  /* the example of the book builds itself */
  async example() {
    EX.stage = 'build'; makeSays(); const D = { topic: 'music', ask: 'think', say: 'pos', adj: 'fantastic', num: 'It’s' }; EX.D = D; const again = ST.seen;
    await wait(1.35); openTray('<div class="task"><div class="no">6</div><div><p>Work in pairs. Imagine you are at a celebration. Use the phrases below to act out exchanges as in the example.</p><p>Ask about: <i>music, food, costumes, activities, guests</i>, etc.</p></div></div>');
    tw(G.bub.A, { k: 1 }, .6, E.back); tw(G.bub.B, { k: 1 }, .6, E.back, .15);
    if (!again) {
      await wait(.7); await fall('A', D); await wait(.55); await fall('B', D); await wait(.3);
    } else for (const s of 'AB') setSay(s, sayHTML(s, D));
    clapIn(1412, 838, .72, exFilm); EX.stage = again ? 'done' : 'ready'; setBar();
  },
  /* one or many: five topics go to two discs */
  async one() {
    G.extra = () => { const t = G.show.s.T - 1.25; if (t > 0) ['One', 'or many?'].forEach((s, n) => ktext(s, 800, 112 + n * 92, { size: 92, ax: { w: .1, k: .9 }, col: n ? '#5B4688' : C.ink, tf: i => { const q = E.back(letterIn(t - n * .2, i, .04, .45)); return { y: (1 - q) * 70, a: clamp(q * 2) }; } })); };
    await wait(1.5); const row = [['is', 'It’s', 'it'], ['are', 'They’re', 'them']];
    row.forEach((w, i) => { const d = el(`<div class="disc" data-hit data-side="${i}" style="left:${i ? 1310 : 290}px;top:420px"><div class="big">${'<i></i>'.repeat(i ? 3 : 1)}</div><div class="num">${w.map(x => `<b>${x}</b>`).join('')}</div><div class="list"></div></div>`); ui.append(d); d.getBoundingClientRect(); d.classList.add('in'); });
    for (const t of ORDER) if (ST.one[t]) $(`.disc[data-side="${MANY[t]}"] .list`).append(el(`<span class="plug">${t}</span>`));
    if (isSolved('one')) { ED.busy = false; return; }
    openTray('<header><h2>Ask about:</h2></header><div class="wall T">' + ORDER.map((t, i) => `<button class="topic brickless ${ST.one[t] ? 'used' : ''}" data-hit data-t="${t}">${t}</button>`).join('') + '</div>'); for (const n of $$('.topic', TRAY)) n.prepend(tokenPic(n.dataset.t));
    ED.busy = false;
  },
  /* the opinion meter: tap a phrase, B acts it out */
  async meter() {
    await wait(1.4); openTray(headHTML('B') + wallHTML('B')); for (const k in ST.met) { const b = $(`.brick[data-id="${k}"]`, TRAY); if (b) b.append(el('<i class="tick"></i>')); }
    await wait(.75); ED.busy = false; opine('pos', 'fantastic');
  },
  async reel() { enterReel(); }
};
const tokenPic = id => { const n = document.createElement('canvas'); n.width = n.height = 236; const o = setCtx(n.getContext('2d')); token(id, 118, 118, 112, C.paper); setCtx(o); return n; };

/* bricks of the example drop in from above */
async function fall(side, D) {
  const id = side === 'A' ? D.ask : D.say, e = EDIT[side], g = el(`<div class="brick ${side} ghost">${brickHTML(side, id, side === 'B' ? D.adj : null)}</div>`); ui.append(g);
  glide(g, { x: e.x + (side === 'A' ? -260 : 260), y: 1180 }, { x: e.x, y: e.y }, .85, { arc: 60, spin: side === 'A' ? -.16 : .16, s1: .9, ease: E.io }); SND.lift(); await wait(.82);
  setSay(side, sayHTML(side, side === 'A' ? D : { ...D, num: null }, { hole: 1, pop: 1 })); bye(g, 240); SND.land(); G.bub[side].k = .93; tw(G.bub[side], { k: 1 }, .5, E.el);
  if (side === 'A') { await wait(.4); const hole = $('.hole', SAY.A), z = spot(hole), p = el(`<span class="plug ghost">${plugText(D)}</span>`); ui.append(p); glide(p, { x: 470, y: 1120 }, z, .7, { arc: 50, spin: -.12, s1: 1.16 }); SND.lift(); await wait(.68); hole.outerHTML = `<span class="plug pop">${plugText(D)}</span>`; p.remove(); SND.link(); await wait(.35); }
  else { await wait(.7); for (const x of $$('.chip', SAY.B)) x.classList.add(x.dataset.n === D.num ? 'ok' : 'go2'); SND.right(); await wait(.5); setSay('B', sayHTML('B', D)); await wait(.3); }
}
async function exFilm() {
  if (EX.stage === 'film') return; EX.stage = 'film'; setBar(); if (G.clap && G.clap.btn) { G.clap.btn.remove(); G.clap.btn = null; } const q = G.clap; if (q) { closeTray(); tw(q, { x: 800, y: 700, s: 1.04 }, .5, E.io); await wait(.5); } else closeTray();
  await film(EX.D, () => { for (const s of 'AB') { SAY[s].classList.remove('in'); tw(G.bub[s], { k: 0 }, .25, E.in); } });
  ST.seen = 1; EX.stage = 'done'; for (const s of 'AB') { setSay(s, sayHTML(s, EX.D, { pop: 1 })); tw(G.bub[s], { k: 1 }, .55, E.back); } setBar();
}

/* one or many */
let SEL = null;
const selTopic = n => { for (const x of $$('.topic.sel', TRAY)) if (x !== n) x.classList.remove('sel'); SEL = n; if (n) n.classList.add('sel'); };
async function putTopic(n, side, from) {
  const t = n.dataset.t; if (ST.one[t] || !TRAY) return; const a = from || spot(n); selTopic(null);
  const g = el(`<div class="topic ghost">${t}</div>`); g.prepend(tokenPic(t)); ui.append(g); n.classList.add('lift');
  if (MANY[t] !== side) { SND.wrong(); n.classList.remove('lift'); if (from) { n.classList.add('lift'); glide(g, a, spot(n), .4, { s0: 1.03 }); await wait(.38); n.classList.remove('lift'); } g.remove(); n.classList.remove('no'); n.getBoundingClientRect(); n.classList.add('no'); setTimeout(() => n.classList.remove('no'), 640); return; }
  ST.one[t] = 1; const list = $(`.disc[data-side="${side}"] .list`), p = el(`<span class="plug" style="visibility:hidden">${t}</span>`); list.append(p); const z = spot(p); SND.lift();
  if (side) for (const d of [-1, 1]) { const m = g.cloneNode(true); $('canvas', m).replaceWith(tokenPic(t)); ui.append(m); glide(m, a, { x: z.x + d * 60, y: z.y }, from ? .34 : .56, { arc: from ? 10 : 90 + d * 34, spin: d * .2, s0: from ? 1 : .8, s1: .3 }); setTimeout(() => m.remove(), from ? 340 : 560); }   // many: it multiplies
  glide(g, a, z, from ? .34 : .56, { arc: from ? 10 : 90, s1: .34 }); await wait(from ? .33 : .55); g.remove(); n.classList.add('used'); p.style.visibility = ''; p.classList.add('pop'); SND.right();
  $$(`.disc[data-side="${side}"] .num b`).forEach((x, i) => { x.classList.remove('pop'); x.getBoundingClientRect(); x.style.animationDelay = i * .09 + 's'; x.classList.add('pop'); }); pose(side ? KB : KA, 'good');
  if (ORDER.every(x => ST.one[x])) { await wait(.5); pose(KA, 'clap'); pose(KB, 'joy'); SND.win(); confetti(800, 640, 34); solved(); await wait(.7); closeTray(); await wait(2.4); } else await wait(1.4); pose(KA, 'idle'); pose(KB, 'idle');
}

/* the opinion meter */
async function opine(id, word) {
  if (!TRAY || ED.busy) return; const key = word || id, md = MOOD[key], z = md.m <= -.9 ? 0 : md.m < -.1 ? 1 : md.m < .3 ? 2 : md.m < .7 ? 3 : 4, s = G.show.s, my = opine.n = (opine.n || 0) + 1;
  for (const x of $$('.sel', TRAY)) x.classList.remove('sel'); const b = $(`.brick[data-id="${id}"]`, TRAY), u = word && $(`u[data-w="${word}"]`, b); (u || b).classList.add('sel');
  act(KB, key, md.pose); KB.talk = 1; s.on = z; killTweens(s); s.k = 1; tw(s, { v: (z - 2) / 2 }, .95, E.el); moodSound(md.m);
  const o = G.talk, n = { id: key, words: id === 'dont' ? ['like it.'] : ['It’s', key + '.'], x: 1262, y: 344, w: 592, h: 460, tail: [892, 478], base: [-268, 74], k: 0, t: 0 }; if (o) { tw(o, { k: 0 }, .12, E.in); await wait(.13); if (my !== opine.n) return; } G.talk = n; tw(n, { k: 1 }, .5, E.back);
  if (md.m > .7) confetti(540, 560, 20, .8); if (!ST.met[id]) { ST.met[id] = 1; b.append(el('<i class="tick"></i>')); if (isSolved('meter')) solved(); }
  await wait(.9); if (my === opine.n) KB.talk = 0; await wait(2.6); if (my === opine.n) pose(KB, 'idle');
}
