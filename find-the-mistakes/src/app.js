import { ITEMS, TASK } from './data.js';
import { Bench } from './bench.js';
import { Clock } from './clock.js';
import { Player, ready, warm } from './player.js';
import { find, fresh, done, settled, word, sentence, key, built } from './judge.js';
import { Ink } from '../../add-ing/src/ink.js';
import { gate } from '../../add-ing/src/input.js';
import { sfx, unlock, drop } from '../../add-ing/src/sound.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, N = ITEMS.length, A = 1.45, COVER = ['#fdf0cd', '#f8d99b', '#efbb78'];
const stage = $('#stage'), box = $('#toy'), pic = $('#pic'), KEY = 'find-the-mistakes', PICS = ITEMS.map(t => t.pic);
const S = { page: 'cover', i: 0, st: ITEMS.map(fresh), note: null, ru: false, key: false, rus: false, pen: false, run: null, big: false };
try { const d = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (d?.length === N) S.st = d; } catch (e) { /* private mode */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S.st)); } catch (e) { /* private mode */ } };
const item = () => ITEMS[S.i], ok = i => done(S.st[i]), all = () => S.st.every(done), begun = st => st.cut.length || st.fixed.some(Boolean);
let timers = []; const at = (ms, fn) => timers.push(setTimeout(fn, ms));
$$('.task').forEach(e => { e.innerHTML = TASK.map((t, i) => `<span class="t${i}">${t}</span>`).join(' '); });

const ink = new Ink($('#ink'), on => { $('#wipe').hidden = !on; }), room = new Player(pic), clock = new Clock($('#clock'));
let words = null;
try {
  words = new Bench($('#gl'), pic); const calm = (ms, fn) => { let t = 0; return (...a) => { const n = performance.now(); if (n - t > ms) { t = n; fn(...a); } }; }, SCALE = [294, 330, 370, 392, 440, 494, 554, 587, 659, 740];
  words.onTick = calm(50, () => drop(330, .18)); words.onPick = calm(60, () => drop(392, .26)); words.onLand = calm(70, () => drop(247, .26));
  words.onNote = (i, n) => drop(SCALE[Math.min(SCALE.length - 1, Math.max(0, SCALE.length - n) + i)], .5); words.onBad = () => sfx.bad();
  room.onDraw = () => { if (!S.big) { words.lens.again(pic); words.live = true; } };
} catch (e) { words = null; root.classList.add('nogl'); }

// ───── size ─────
let K = 1, X = 0, Y = 0, H = 1000; const T = { x: 46, y: 104, w: 600, h: 414 }; let big = { a: 0, b: 0, t0: 0, ms: 1 };
const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, bigAt = now => big.a + (big.b - big.a) * ease((now - big.t0) / big.ms);
function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  K = Math.min(w / 1600, h / 900); H = Math.round(Math.max(900, Math.min(1190, h / K))); X = (w - 1600 * K) / 2; Y = (h - H * K) / 2; const u = (H - 900) / 290;
  root.classList.toggle('tall', H > 1020); root.style.setProperty('--H', H + 'px'); stage.style.transform = `translate(${X}px,${Y}px) scale(${K})`;
  // the picture on the left, the board on the wall beside it, the sentence below
  const ch = 424 + u * 14, top = 104 + u * 8; Object.assign(T, { x: 46, y: top, w: Math.round(ch * A), h: ch }); const cx = T.x + T.w + 56, row = top + ch + 40 + u * 8;
  words?.size(1600, H, K * d, { P: T, cab: { x: cx, y: top, w: 1536 - cx, h: ch }, row: { x0: 62, x1: 1538, top: row, bot: H - 102 }, em: 78 + u * 10 });
  words?.lens.page({ win: [X, Y, w, h], K, cols: S.page === 'play' ? item().bg : COVER });
  Object.assign($('#simple').style, { left: T.x + T.w + 40 + 'px', top: top + 'px', right: '40px', height: ch + 'px' }); Object.assign($('#line').style, { top: row - 6 + 'px' });
  Object.assign($('#cap').style, { left: T.x + 'px', top: T.y + T.h - 92 + 'px', width: T.w + 'px' });
  lay(performance.now()); const cover = S.page === 'cover', cw = cover ? Math.min(860, (H - 30) * .9) : Math.min(560 + u * 70, (H - 190) * .9), chh = cw / .9, cy = cover ? (H - chh) / 2 : 84 + (H - 170 - chh) / 2, c = clock.el.style;
  c.width = cw + 'px'; c.height = chh + 'px'; c.transform = `translate(${cover ? 1600 - 40 - cw : 1600 - 16 - cw}px,${cy}px)`; $('#rows').style.right = cw + 30 + 'px'; root.style.setProperty('--ground', cy + chh * .945 + 'px');
  const q = $('#ink'); ink.size(Math.round(w * d), Math.round(h * d), K * d, X * d, Y * d); q.style.width = w + 'px'; q.style.height = h + 'px';
}
function lay(now) {                                                    // the picture between its frame (0) and the whole screen (1)
  big.laid = now >= big.t0 + big.ms; const k = bigAt(now), m = (a, b) => a + (b - a) * k, W = innerWidth / K, full = innerHeight / K, h = Math.min(full, W / 1.2), r = { x: m(T.x, -X / K), y: m(T.y, h < full ? (H - h) / 2 - 40 : -Y / K), w: m(T.w, W), h: m(T.h, h) }, cw = Math.max(r.w, r.h * A) + 1, chh = cw / A, e = 1 - k;
  Object.assign(box.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', borderRadius: 10 * e + 'px', boxShadow: e > .01 ? `0 0 0 ${5 * e}px #36457f,0 0 0 ${16 * e}px #f6ecd8,0 ${14 * e}px 34px ${10 * e}px rgba(35,42,77,.22)` : 'none' });
  Object.assign(pic.style, { width: cw + 'px', height: chh + 'px', left: (r.w - cw) / 2 + 'px', top: -(chh - r.h) * .2 + 'px' }); S.box = { ...r, cw, ch: chh, px: r.x + (r.w - cw) / 2, py: r.y - (chh - r.h) * .2 };
}
function grow(to, ms) { const n = performance.now(); big = { a: bigAt(n), b: to, t0: n, ms: Math.max(1, ms) }; }
const toStage = (x, y) => ({ x: (x - X) / K, y: (y - Y) / K });

// ───── pages ─────
function go(page, i = S.i) {
  const old = S.i; timers.forEach(clearTimeout); timers = []; if (old !== i || page !== 'play') { S.note = null; S.ru = false; } Object.assign(S, { page, i, run: null, busy: false }); grab = null;
  for (const p of ['cover', 'play', 'all']) { $('#' + p).classList.toggle('on', p === page); root.classList.toggle('p-' + p, p === page); }
  words?.clear(); words?.none(); const play = page === 'play'; box.style.visibility = play ? 'visible' : 'hidden'; clock.el.classList.toggle('on', !play);
  $('.bar').style.visibility = page === 'cover' ? 'hidden' : 'visible'; $('#toall').hidden = page === 'all'; $('#key').hidden = page !== 'all' || all(); $('#rus').hidden = page !== 'all'; $('#again').hidden = page !== 'all' || !S.st.some(begun);
  $('#next').hidden = page === 'all' && all(); $('#next').classList.remove('call'); ['--c1', '--c2', '--c3'].forEach((k, n) => $('#bg').style.setProperty(k, (play ? item().bg : COVER)[n]));
  if (!play) { S.big = false; step(); room.off(); grow(0, 1); size(); ink.page(page); page === 'cover' ? cover() : list(); return; }
  clock.off(); const solved = ok(i); grow(solved ? 1 : 0, 1); S.big = solved; size(); ink.page('play' + i); lamps(); show(solved);
  const t = item(); if (solved) { room.put(t.pic, 'run', 10); return; }
  S.run = { it: t, job: null, ...S.st[i] }; room.put(t.pic, 'still'); if (words) words.build(S.run); else simple(); step();
}
function step() {                                                       // looking for a mistake (0) or putting it right (1)
  const r = S.run, on = S.page === 'play' && r && !S.big, f = on && r.job != null ? r.it.fix[r.job] : null; $('#play').dataset.step = on ? (f ? 1 : 0) : 2; $('#check').hidden = !f?.opts; $('#ru').hidden = !on; $('#ru').classList.toggle('sel', S.ru); $('#cap').textContent = item().ru; $('#cap').classList.toggle('on', !!on && S.ru); if (f) warm(item().pic);
}
function lamps() { $$('.lamps').forEach(e => { e.innerHTML = ITEMS.map((_, i) => `<s class="${ok(i) ? 'ok' : ''}${i === S.i ? ' now' : ''}"></s>`).join(''); }); }
// the white card with the whole sentence, when everything is right
function show(on) {
  root.classList.toggle('big', on); $('#card').classList.toggle('on', on); if (!on) return; $('#card').classList.toggle('high', !!item().high); step(); $('#say').innerHTML = sentence(item(), S.st[S.i]); $('#say').classList.toggle('long', item().w.length > 12); note(S.note);
}
function note(k) {
  S.note = k; const t = item(), e = $('#sub'), h = k === 'ru' ? `<p>${t.ru}</p>` : k === 'why' ? t.why.map(x => `<p>${x}</p>`).join('') : ''; $('#pru').classList.toggle('sel', k === 'ru'); $('#pwhy').classList.toggle('sel', k === 'why');
  e.innerHTML = h; e.hidden = !h; if (h) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
function cover() {                                                      // the hand goes round once and the windows wake up
  clock.set(PICS, PICS.map(() => 'dark')); clock.round(i => { clock.wake(i, 9); drop([392, 440, 494, 523, 587][i], .3); }); ready(PICS[0]).catch(() => {});
}
function list() {
  const k = S.key || all(); clock.set(PICS, S.st.map(d => done(d) ? 'loop' : 'dark'), 14); clock.point(Math.max(0, S.st.findIndex(d => !done(d)))); $('#key').textContent = S.key ? 'Скрыть ответы' : 'Ответы'; $('#key').classList.toggle('sel', S.key); $('#rus').classList.toggle('sel', S.rus); $('#rows').classList.toggle('two', S.rus);
  $('#rows').innerHTML = ITEMS.map((t, i) => `<button class="rw${ok(i) ? ' ok' : ''}" data-do="open" data-i="${i}"><b class="no">${i + 1}</b><span><span class="st">${sentence(t, ok(i) || !k ? S.st[i] : key(t))}</span>${S.rus ? `<em>${t.ru}</em>` : ''}</span></button>`).join('');
}

// ───── find, then correct ─────
const keep = () => { const r = S.run; S.st[S.i] = { fixed: [...r.fixed], cut: [...r.cut] }; save(); };
const here = i => () => S.page === 'play' && S.i === i && !!S.run;
function pick(k) {
  const r = S.run; if (!r || S.busy || r.job != null || words?.busy) return; const on = here(S.i), v = () => {
    if (!on()) return; const f = find(r.it, r, k); r.wrong = null;
    if (!f) { if (words) words.bad(k); else { sfx.bad(); r.wrong = k; simple(); } return; }
    if (f.free) { r.cut.push(k); keep(); if (words) words.cut(k); else simple(); return; }
    r.job = f.n; if (words) { words.open(f.n, step); step(); } else { r.at = r.it.fix[f.n].from ?? null; sfx.good(); simple(); step(); }
  }; if (words) words.look(k, v); else v();
}
function right() {                                                      // mistake number job is put right
  const r = S.run, n = r.job; r.fixed[n] = true; keep(); return () => { r.job = null; if (r.fixed.every(Boolean)) win(); else { S.busy = false; step(); simple(); } };
}
function check() {
  const r = S.run; if (!r || S.busy || r.job == null || words?.busy) return; const f = r.it.fix[r.job], on = here(S.i); if (!f.opts) return; S.busy = true;
  const judge = v => { if (!on()) return; if (v === f.to) { if (words) { r.job = null; step(); r.job = r.it.fix.indexOf(f); const end = right(); words.mend(built(f, f.to), () => on() && end()); } else { sfx.good(); right()(); } } else { S.busy = false; if (words) words.wrong(); else { sfx.bad(); r.wrong = -1; simple(); } } };
  if (words) words.knock(() => judge(words.value)); else judge(r.at);
}
function toss(k) {
  const r = S.run; if (!r || S.busy || r.job == null || words?.busy) return; const f = r.it.fix[r.job], on = here(S.i), good = k === f.out; S.busy = true; if (good) warm(r.it.pic);
  if (!words) { if (good) { r.cut.push(k); sfx.good(); right()(); } else { S.busy = false; sfx.bad(); r.wrong = k; simple(); } return; }
  if (good) { const end = right(); words.toss(k, () => on() && end()); } else words.toss(k, () => { S.busy = false; });
}
async function win() {                                                  // everything is right: light runs into the picture, it fills the screen and comes to life
  const i = S.i, t = item(), on = () => S.page === 'play' && S.i === i; S.busy = true; lamps(); const p = warm(t.pic);
  if (words) await new Promise(r => words.finish(t.spark, r)); if (!on()) return; S.big = true; step(); root.classList.add('big'); words?.leave(); grow(1, 950); S.run = words ? S.run : null; simple();
  await Promise.all([p, new Promise(r => at(900, r))]); if (!on()) return; await room.put(t.pic, 'run', 10); sfx.alive(); S.run = null;
  room.onFrame = f => { if (!on()) return; if (f === 15) { const b = S.box; words?.sparks(b.px + b.cw * t.spark[0], b.py + b.ch * t.spark[1], 30); drop(587, .4); drop(784, .4, .1); } if (f === 26) { room.onFrame = null; end(); } };
  const end = () => { if (!on() || !S.busy) return; S.busy = false; show(true); $('#card').animate([{ opacity: 0, transform: 'translate(-50%,46px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); $('#next').classList.add('call'); if (all()) S.fresh = true; };
  at(5200, end);                                                        // a slow tablet still gets its card
  const q = ITEMS[i + 1]; if (q) at(3600, () => ready(q.pic).catch(() => {}));
}
function alarm() { S.fresh = false; clock.ring(); words?.fireworks(); for (let i = 0; i < 18; i++) drop(i % 2 ? 659 : 784, .34, i * .085); at(1700, () => sfx.done()); }

// ───── without WebGL: plain word cards ─────
function simple() {
  if (words) return; const r = S.run, e = $('#simple'), l = $('#line'); if (!r) { e.innerHTML = l.innerHTML = ''; return; } const f = r.job != null ? r.it.fix[r.job] : null, chip = (d, k, t, bad) => `<button class="chip${bad ? ' bad' : ''}" data-do="${d}" data-k="${k}">${t}</button>`;
  l.innerHTML = r.it.w.map((_, k) => { const t = word(r.it, r, k); return t ? chip('word', k, t, r.wrong === k).replace('"chip', settled(r.it, r, k) || f?.at.includes(k) ? '"chip good' : '"chip') : ''; }).join('');
  e.innerHTML = !f ? '' : f.opts ? f.opts.map((_, i) => chip('opt', i, built(f, i), r.wrong === -1 && r.at === i).replace('"chip', r.at === i ? '"chip on' : '"chip')).join('') : f.at.map(k => chip('toss', k, '✕ ' + r.it.w[k], r.wrong === k)).join('');
}

// ───── buttons ─────
function press(el) {
  unlock(); const d = el.dataset.do; if (d === 'check') return check(); sfx.tap();
  if (d === 'pen') { S.pen = !S.pen; $('#pen').classList.toggle('sel', S.pen); }
  else if (d === 'wipe') ink.clear();
  else if (d === 'word') pick(+el.dataset.k);
  else if (d === 'opt') { S.run.at = +el.dataset.k; S.run.wrong = null; simple(); }
  else if (d === 'toss') toss(+el.dataset.k);
  else if (d === 'start' || d === 'all') { S.key = S.rus = false; go('all'); }
  else if (d === 'open') go('play', +el.dataset.i);
  else if (d === 'ru') { S.ru = !S.ru; step(); }
  else if (d === 'pru' || d === 'pwhy') { const k = d.slice(1); note(S.note === k ? null : k); }
  else if (d === 'key') { S.key = !S.key; list(); }
  else if (d === 'rus') { S.rus = !S.rus; list(); }
  else if (d === 'again') { S.st = ITEMS.map(fresh); S.key = S.rus = false; save(); ink.clearAll(); go('all', 0); }
  else if (d === 'next') { if (S.page === 'all') go('play', S.st.findIndex(x => !done(x))); else if (S.i < N - 1) go('play', S.i + 1); else { S.key = S.rus = false; go('all'); if (S.fresh && all()) alarm(); } }
  else if (d === 'back') { if (S.page === 'all') go('cover'); else if (S.i) go('play', S.i - 1); else go('all'); }
}

// ───── fingers: the glass, the reel, the mallet, a word ─────
let grab = null; const way = () => grab.hit.lens ? 'lens' : grab.hit.reel ? 'reel' : grab.hit.part ? 'part' : 'none';
const drag = {
  start(p) { grab = null; if (S.page !== 'play' || S.busy) return false; const hit = S.run && words?.touch(p); if (hit) { grab = { hit, p }; return true; } if (S.big && !S.run) { grab = { toy: true }; return true; } return false; },
  move(p) {
    const g = grab; if (!g || g.toy) return; if (!g.way && Math.hypot(p.x - g.p.x, p.y - g.p.y) > (g.hit.reel ? 10 : 16)) { g.way = way(); if (g.way === 'lens') words.grab(g.p); if (g.way === 'reel') words.grabReel(p); if (g.way === 'part') words.grabPart(g.hit.part, g.p); }
    if (g.way === 'lens') words.drag(p); else if (g.way === 'reel') words.dragReel(p); else if (g.way === 'part') words.dragPart(p);
  },
  end(p, tap) {
    const g = grab; grab = null; if (!g) return; const h = g.hit; if (g.toy) { if (tap) room.put(item().pic, 'run', 10); return; }
    if (g.way === 'lens') { const k = words.letGo(); if (k != null && !settled(S.run.it, S.run, k)) pick(k); else words.toRest(); return; }
    if (g.way === 'reel') return words.dropReel(); if (g.way === 'part') { const k = words.dropPart(); if (k != null) toss(k); return; }
    if (h.b) pick(h.b.id); else if (h.key) { words.spin(-h.key); drop(330, .2); } else if (h.reel) words.spin(h.v > words.unit.fh / 2 ? -1 : 1); else if (h.knock) check(); else if (h.part) toss(h.part.id);
  },
  cancel() { const g = grab; grab = null; if (g?.way === 'lens') { words.letGo(); words.toRest(); } if (g?.way === 'reel') words.dropReel(); if (g?.way === 'part') { const b = g.hit.part; words.dropPart(); Object.assign(b.t, b.home); } },
};
gate({ toStage, press, drag, ink, penOn: () => S.pen });
addEventListener('pointerup', unlock, true);
addEventListener('keydown', e => { if (S.page === 'cover') return; if (e.key === 'ArrowRight' && !$('#next').hidden) press($('#next')); if (e.key === 'ArrowLeft') press($('#back')); });
addEventListener('resize', () => S.page === 'play' && !S.big && (S.busy || words?.busy) ? go('play') : size()); document.fonts?.ready.then(size);
function frame(now) { requestAnimationFrame(frame); if (S.page === 'play') { if (!big.laid) lay(now); room.draw(now); } else clock.draw(now); words?.tick(now); }
go('cover'); requestAnimationFrame(frame);
window.__mend = { S, words, go, ITEMS, room, clock, ink, pick, check, toss, T };          // for the tests
