/* ============ film: clap, close-up of A, whip pan, close-up of B, the whole party, cut ============ */
const SHOT = { A: { x: 548, y: 414, z: 1.72 }, B: { x: 1052, y: 414, z: 1.72 }, W: { x: 800, y: 500, z: 1 } };
const calm = kid => { kid.talk = 0; tw(kid, { shades: 0, stars: 0, sweat: 0 }, .3); };
function act(kid, id, name) { pose(kid, name); tw(kid, { shades: id === 'cool' && kid.k.id === 'B' ? 1 : 0 }, id === 'cool' ? .9 : .2, E.lin, id === 'cool' ? .25 : 0); tw(kid, { stars: name === 'stars' ? 1 : 0, sweat: name === 'shock' || name === 'hide' ? 1 : 0 }, .3); }
const moodSound = m => m > .7 ? SND.win() : m > .3 ? SND.right() : m > -.1 ? SND.meh() : SND.down();
async function clapNow(word, x, y, s) { // the stick comes down
  let q = G.clap; if (!q || q.k < .5) { q = G.clap = { x, y, s, o: 1, k: 0, word, press: 0, r: -.03 }; tw(q, { k: 1 }, .3, E.back); await wait(.34); }
  q.word = word; tw(q, { o: 1.18, press: 0 }, .16, E.out); await wait(.17); tw(q, { o: 0 }, .07, E.in); await wait(.07); SND.clap(); q.press = 1; tw(q, { press: 0, r: .01 }, .4, E.el); G.flash = .5; tw(G, { flash: 0 }, .3); return q;
}
async function film(D, begin) {
  const q = question(D), a = answer(D), md = MOOD[a.id], S = G.show.s, sync = G.show.id === 'activities';
  S.a = 0; S.m = 0; calm(KA); calm(KB); pose(KA, 'idle'); pose(KB, 'idle');
  const cl = await clapNow('Action!', 800, 806, 1.04); begin && begin(); tw(cl, { k: 0 }, .3, E.in, .22); S.t = 0; tw(G, { box: 1 }, .65, E.io, .1);
  // A asks
  await wait(.2); tw(CAM, SHOT.A, 1, E.io); await wait(.58); pose(KA, 'ask'); pose(KB, 'listen');
  const wt = .36, f = G.ask = { q, x: 1062, y: 456, w: 900, h: 420, k: 0, t: -.3, wt }; tw(f, { k: 1 }, .5, E.back); G.sub = { who: 'A', text: q.text, k: 0 }; tw(G.sub, { k: 1 }, .4, E.out, .2);
  await wait(.3); KA.talk = 1; for (let i = 0; i < q.n; i++) { SND.word(i); await wait(wt); } KA.talk = 0; pose(KA, 'listen'); await wait(1.25);
  // whip pan
  tw(f, { k: 0 }, .16, E.in); tw(G.sub, { k: 0 }, .16); tw(G, { pan: 1 }, .16, E.out, .06).done.then(() => tw(G, { pan: 0 }, .26, E.in)); tw(CAM, { x: SHOT.B.x }, .46, E.ioexpo, .06); await wait(.5); G.ask = null;
  // B thinks, B answers
  pose(KB, 'think'); const b = G.talk = { id: null, words: a.words, x: 660, y: 390, w: 380, h: 210, k: 0, t: 0 }; tw(b, { k: 1 }, .4, E.back); await wait(1.05);
  b.id = a.id; b.t = 0; tw(b, { x: 538, y: 468, w: 900, h: 470 }, .45, E.back); act(KB, a.id, md.pose); KB.talk = 1; S.m = md.m; if (!sync) tw(S, { a: 1 }, .6); moodSound(md.m); G.sub = { who: 'B', text: a.text, k: 0 }; tw(G.sub, { k: 1 }, .35); if (md.m > .7) confetti(548, 720, 22, .9);
  await wait(.85); KB.talk = 0; await wait(2.35);
  // everybody
  tw(b, { k: 0 }, .24, E.in); tw(CAM, SHOT.W, .95, E.io); act(KA, a.id, md.other); if (sync) { S.t = 0; tw(S, { a: 1 }, .4); } await wait(.5); G.talk = null; ribOn(a.text, md.m); if (md.m > .3) { confetti(120, 880, 18, 1.15, -1.1, .4); confetti(1480, 880, 18, 1.15, -2.05, .4); }
  await wait(sync ? 3.7 : 3.4); ribOff(); await wait(.15);
  // cut
  const cu = await clapNow('Cut!', 800, 520, 1.2); await wait(.32); tw(cu, { k: 0 }, .28, E.in); tw(S, { a: 0 }, .7); tw(G, { box: 0 }, .6, E.io); tw(G.sub, { k: 0 }, .2); calm(KA); calm(KB); pose(KA, 'idle'); pose(KB, 'idle'); await wait(.4);
}
