/* ============ build: the dialogue constructor ============ */
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const bye = (n, d = 340) => { if (!n) return; n.classList.add('bye'); setTimeout(() => n.remove(), d); };
const ED = { on: 0, topic: null, D: null, side: null, stage: null, busy: true, miss: 0 };
let TRAY = null; const SAY = { A: null, B: null };

/* ---- the tray ---- */
function openTray(html) { const n = el(`<section class="tray">${html}</section>`); ui.append(n); n.getBoundingClientRect(); n.classList.add('in'); return TRAY = n; }
function closeTray() { const n = TRAY; if (!n) return; TRAY = null; n.classList.remove('in'); setTimeout(() => n.remove(), 720); }
async function trayTo(side) {
  const html = headHTML(side, aboutHTML(ED.topic, ST.my)) + wallHTML(side);
  if (TRAY) { const L = $$('.brick', TRAY); L.forEach((b, i) => { b.style.animationDelay = i * .035 + 's'; b.classList.remove('deal'); b.classList.add('fold'); }); await wait(.24 + L.length * .035); TRAY.innerHTML = html; }
  else openTray(html);
  for (const id in ST.used[side]) { const b = $(`.brick[data-id="${id}"]`, TRAY); if (b) b.append(el('<i class="tick"></i>')); }   // phrases used in earlier scenes
}

/* ---- the text inside a bubble ---- */
const plugText = D => (ASKS[D.ask] && ASKS[D.ask].the ? 'the ' : '') + D.topic;
const dotsHTML = many => '<span class="dots">' + (many ? '<i></i><i></i><i></i>' : '<i></i>') + '</span>';
function sayHTML(side, D, o = {}) {
  const s = (side === 'A' ? ASKS : SAYS)[side === 'A' ? D.ask : D.say]; if (!s) return `<div class="socket">${side === 'A' ? '…?' : '…'}</div>`;
  const num = side === 'A' ? D.be : D.num, L = s.w.length - 1; let n = 0;
  return s.w.map((w, i) => {
    let h, chips = 0;
    if (w === '@') h = o.hole ? `<span class="hole" style="position:relative"><i style="visibility:hidden;font-style:normal">${plugText(D)}</i><span style="position:absolute;left:0;right:0;text-align:center">…</span></span>` : `<span class="plug">${plugText(D)}</span>`;
    else if (w === '#') { chips = !num; h = num ? `<span class="w">${num}</span>` : s.num.map(v => `<button class="chip" data-hit data-n="${v}">${v}</button>`).join(''); }
    else h = `<span class="w">${w === '*' ? D.adj : w}</span>`;
    const p = o.pop ? ` pop" style="animation-delay:${(n++ * .045).toFixed(3)}s` : '';
    return `<span class="nb${p}">${h}${i === L ? `<span class="w">${s.end}</span>` : ''}</span>`;
  }).join('');
}
/* as big as the bubble allows, then the lines are made equally long */
const linesOf = n => { let y = -1e9, k = 0; for (const x of n.children) { const t = x.offsetTop + x.offsetHeight / 2; if (t > y + 20) { k++; y = t; } } return k; };
function fitSay(n) {
  let z = 66; n.style.padding = ''; const wide = () => [...n.children].some(x => x.offsetLeft < -2 || x.offsetLeft + x.offsetWidth > n.clientWidth + 2) || n.scrollHeight > n.clientHeight + 2; do n.style.fontSize = z + 'px'; while ((wide() || linesOf(n) > 2) && (z -= 2) > 40);
  const k = linesOf(n); if (k < 2) return; let p = 0; while (p < 200) { n.style.padding = '0 ' + (p + 10) + 'px'; if (linesOf(n) > k || wide()) break; p += 10; } n.style.padding = '0 ' + p + 'px';
}
function setSay(side, html, show = 1) { const n = SAY[side]; n.innerHTML = html; if (!$('.socket', n)) fitSay(n); n.classList.toggle('in', !!show); }
function makeSays() { for (const s of ['A', 'B']) { SAY[s] = el(`<div class="say" id="say${s}" data-hit></div>`); ui.append(SAY[s]); } }

/* ---- one scene of the party ---- */
async function enterTopic(topic) {
  Object.assign(ED, { on: 1, topic, side: null, stage: null, busy: true, miss: 0 }); makeSays();
  const old = ST.my[topic]; ED.D = old ? { ...old } : { topic };
  await wait(old ? 1.2 : 1.55);
  if (old) { showResult(1); return; }
  tw(G.bub.A, { k: 1 }, .6, E.back); await wait(.12); tw(G.bub.B, { k: 1 }, .6, E.back); setSay('A', sayHTML('A', {})); setSay('B', sayHTML('B', {}));
  toSide('A');
}
async function toSide(side) {
  ED.side = side; ED.stage = 'build'; ED.busy = true; const o = side === 'A' ? 'B' : 'A';
  tw(G.bub[side], { hot: 1 }, .5); tw(G.bub[o], { hot: 0 }, .4); pose(side === 'A' ? KA : KB, 'think'); pose(side === 'A' ? KB : KA, 'idle');
  await trayTo(side); await wait(.3); ED.busy = false;
}
/* the brick flies into the bubble */
async function pick(side, id, word, from) {
  if (ED.busy || ED.side !== side) return; ED.busy = true; const D = ED.D, b = $(`.brick[data-id="${id}"]`, TRAY), e = EDIT[side], a = from || spot(b);
  if (side === 'A') { D.ask = id; D.be = null; } else { D.say = id; D.adj = word || null; D.num = null; }
  const g = el(`<div class="brick ${side} ghost">${brickHTML(side, id, word)}</div>`); ui.append(g); b.classList.add('lift'); SND.lift();
  glide(g, a, { x: e.x, y: e.y }, from ? .3 : .5, { arc: from ? 0 : 110, spin: from ? 0 : side === 'A' ? -.07 : .07, s0: from ? 1.04 : 1, s1: .86, look: 1 });
  await wait(from ? .16 : .3); SAY[side].classList.remove('in'); await wait(from ? .13 : .18);
  setSay(side, sayHTML(side, D, { hole: 1, pop: 1 })); bye(g, 260); SND.land(); tw(G.bub[side], { hot: 0 }, .5); G.bub[side].k = .94; tw(G.bub[side], { k: 1 }, .5, E.el);
  if (side === 'A') await plugIn();
  const s = (side === 'A' ? ASKS : SAYS)[id]; if (s.num) { await wait(.2); ED.busy = false; return; }
  finish(side);
}
/* the topic leaves the line "Ask about" and closes the gap */
async function plugIn() {
  await wait(.32); const from = $('.about b.now', TRAY), hole = $('.hole', SAY.A), a = spot(from), z = spot(hole), g = el(`<span class="plug ghost">${plugText(ED.D)}</span>`); ui.append(g); from.classList.add('gone');
  glide(g, a, z, .62, { arc: 40, spin: -.1, s0: .62, s1: 1.16 }); SND.lift(); await wait(.6);
  hole.outerHTML = `<span class="plug pop">${plugText(ED.D)}</span>`; g.remove(); SND.link(); from.classList.remove('gone'); await wait(.2);
}
/* is or are, It’s or They’re, it or them */
async function chip(node) {
  if (ED.busy) return; const n = node.dataset.n, side = SAY.A.contains(node) ? 'A' : 'B', many = MANY[ED.topic];
  if (NUMS[n] !== many) {
    ED.miss++; SND.wrong(); node.classList.remove('no'); node.getBoundingClientRect(); node.classList.add('no'); setTimeout(() => node.classList.remove('no'), 620); G.bub[side].bad = 1; tw(G.bub[side], { bad: 0 }, .7);
    const dot = (x, m) => { if (!$('.dots', x)) { x.append(el(dotsHTML(m))); x.classList.add('d'); } }; for (const x of $$('.chip', SAY[side])) dot(x, NUMS[x.dataset.n]); const p = $('.plug', SAY.A); if (p) dot(p, many);
    return;
  }
  ED.busy = true; SND.right(); node.classList.add('ok'); for (const x of $$('.chip', SAY[side])) if (x !== node) x.classList.add('go2');
  await wait(.46); ED.D[side === 'A' ? 'be' : 'num'] = n; setSay(side, sayHTML(side, ED.D)); const w = $$('.w', SAY[side]).find(x => x.textContent === n); if (w) w.classList.add('pop'); finish(side);
}
const whole = (side, D) => side === 'A' ? D.ask && (!ASKS[D.ask].num || D.be) : D.say && (!SAYS[D.say].num || D.num);
async function finish(side) {
  ED.busy = true; pose(side === 'A' ? KA : KB, side === 'A' ? 'ask' : 'good'); await wait(.75); const o = side === 'A' ? 'B' : 'A';
  if (whole(o, ED.D)) ready(); else toSide(o);
}
/* both lines are there: the set opens and the clapper waits */
async function ready() {
  ED.side = null; ED.stage = 'ready'; closeTray(); for (const s of 'AB') tw(G.bub[s], { hot: 0 }, .3); pose(KA, 'idle'); pose(KB, 'idle'); await wait(.4); clapIn(800, 806, 1.04, () => shoot()); swaps(); ED.busy = false;
}
/* a small round button on each finished bubble: build this line again */
function swaps() { for (const s of 'AB') { const e = EDIT[s], n = el(`<button class="swap" data-hit aria-label="Change" style="left:${e.x + 352}px;top:${e.y - 92}px"><svg viewBox="0 0 32 32"><path d="M6 12h18M19 6.500l5.500 5.500L19 17.500M26 21H8M13 15.500L7.500 21l5.500 5.500"/></svg></button>`); n.tapGo = () => rebuild(s); ui.append(n); } }
const swapsOff = () => { for (const n of $$('.swap', ui)) bye(n, 200); };
function clapIn(x, y, s, fn) {
  const q = G.clap = { x, y, s, o: 1, k: 0, word: 'Action!', press: 0, r: -.03 }; tw(q, { k: 1 }, .6, E.back); SND.up();
  const b = el(`<button class="clap" data-hit aria-label="Action!" style="left:${x}px;top:${y + 8}px;width:${420 * s}px;height:${330 * s}px"></button>`); b.go = fn; ui.append(b); q.btn = b;
  const nudge = () => { if (G.clap !== q || !q.btn) return; tw(q, { o: .55, r: .02 }, .22, E.out).done.then(() => tw(q, { o: 1, r: -.03 }, .5, E.el)); after(3.4, nudge); }; after(2.6, nudge);
}
function clapOut() { const q = G.clap; if (!q) return; if (q.btn) { q.btn.remove(); q.btn = null; } tw(q, { k: 0 }, .25, E.in); }
/* the film */
async function shoot() {
  if (ED.busy && ED.stage !== 'done') return; ED.busy = true; ED.stage = 'film'; setBar(); swapsOff(); if (G.clap && G.clap.btn) { G.clap.btn.remove(); G.clap.btn = null; }
  await film(ED.D, () => { for (const s of 'AB') { SAY[s].classList.remove('in'); tw(G.bub[s], { k: 0 }, .25, E.in); } });
  const D = ED.D, first = !ST.my[ED.topic]; if (first && !ED.miss) D.star = 1; else if (!first && ST.my[ED.topic].star) D.star = 1;
  ST.my[ED.topic] = { ...D }; ST.used.A[D.ask] = 1; ST.used.B[D.say] = 1; showResult();
}
function showResult(quiet) {
  ED.side = null; ED.stage = 'done'; for (const s of 'AB') { setSay(s, sayHTML(s, ED.D, { pop: !quiet })); tw(G.bub[s], { k: 1 }, .55, E.back); } swaps(); ED.busy = false; solved();
}
/* a tap on a finished bubble: build this line again */
async function rebuild(side) {
  if (ED.busy || ED.side === side || !ED.on) return; const D = ED.D; if (side === 'B' && ED.side === 'A') return; ED.busy = true; clapOut(); swapsOff(); SND.tap();
  if (side === 'A') { D.ask = null; D.be = null; } else { D.say = null; D.adj = null; D.num = null; }
  if (ED.side === 'B' && side === 'A' && !whole('B', D)) { D.say = D.adj = D.num = null; setSay('B', sayHTML('B', {})); }
  ED.stage = 'build'; setSay(side, sayHTML(side, {})); setBar(); toSide(side);
}
