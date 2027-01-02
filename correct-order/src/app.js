import { ITEMS, TASK, TENSES } from './data.js';
import { Run } from './run.js';
import { Player, House, ready, warm } from './room.js';
import { judge, sentence, cap } from './judge.js';
import { Ink } from '../../add-ing/src/ink.js';
import { gate } from '../../add-ing/src/input.js';
import { sfx, unlock, drop } from '../../add-ing/src/sound.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, N = ITEMS.length, A = 1.45;
const stage = $('#stage'), box = $('#toy'), pic = $('#pic'), KEY = 'correct-order', PICS = ITEMS.map(t => t.pic);
const S = { page: 'cover', i: 0, done: ITEMS.map(() => 0), row: ITEMS.map(() => null), note: null, ru: false, key: false, rus: false, pen: false, run: null, big: false };      // done: 1 the order, 2 the tense as well
try { const d = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (d?.done?.length === N) { S.row = d.row; S.done = d.done.map((v, i) => v && judge(ITEMS[i], d.row[i] || []).ok ? v : 0); } } catch (e) { /* private mode */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ done: S.done, row: S.row })); } catch (e) { /* private mode */ } };
const item = () => ITEMS[S.i], all = () => S.done.every(d => d === 2), text = i => sentence(ITEMS[i], S.row[i]);
let timers = []; const at = (ms, fn) => timers.push(setTimeout(fn, ms));
$$('.task').forEach(e => { e.innerHTML = TASK.map((t, i) => `<span class="t${i}">${t}</span>`).join(' '); });

const ink = new Ink($('#ink'), on => { $('#wipe').hidden = !on; }), room = new Player(pic), house = new House($('#house'));
let words = null;
try {
  words = new Run($('#gl')); const calm = (ms, fn) => { let t = 0; return (...a) => { const n = performance.now(); if (n - t > ms) { t = n; fn(...a); } }; }, SCALE = [294, 330, 370, 392, 440, 494, 554, 587, 659, 740];
  words.onTick = calm(50, () => drop(330, .16)); words.onPick = calm(60, () => drop(392, .26)); words.onPut = null; words.onLand = calm(80, () => drop(247, .24));
  words.onNote = (i, n) => drop(SCALE[Math.min(SCALE.length - 1, Math.max(0, SCALE.length - n) + i)], .5); words.onBad = () => sfx.bad();
} catch (e) { root.classList.add('nogl'); }

// ───── size ─────
let K = 1, X = 0, Y = 0, H = 1000; const T = { x: 46, y: 104, w: 600, h: 414 }; let big = { a: 0, b: 0, t0: 0, ms: 1 };
const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, bigAt = now => big.a + (big.b - big.a) * ease((now - big.t0) / big.ms);
function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  K = Math.min(w / 1600, h / 900); H = Math.round(Math.max(900, Math.min(1190, h / K))); X = (w - 1600 * K) / 2; Y = (h - H * K) / 2; const u = (H - 900) / 290;
  root.classList.toggle('tall', H > 1020); root.style.setProperty('--H', H + 'px'); stage.style.transform = `translate(${X}px,${Y}px) scale(${K})`;
  // the picture on the left, the shelves beside it, the two rails below
  const ch = 388 + u * 102, top = 100 + u * 10; Object.assign(T, { x: 46, y: top, w: Math.round(ch * A), h: ch }); const tube = T.x + T.w + 62, cx = tube + 56, fh = 80 + u * 16, more = H - 84 - (top + ch) - 2 * fh - 166, y1 = top + ch + fh + 50 + more * .42, y2 = y1 + fh + 74 + more * .24;
  words?.size(1600, H, K * d, { P: T, tube, gate: top + ch * .067, cab: { x: cx, y: top, w: 1548 - cx, h: ch }, row: { x0: 148, x1: 1546, y1, y2, fh }, em: 60 + u * 8 });
  Object.assign($('#simple').style, { left: T.x + T.w + 40 + 'px', top: top + 'px', right: '40px', height: ch + 'px' }); Object.assign($('#line').style, { top: top + ch + 30 + 'px' });
  Object.assign($('#cap').style, { left: T.x + 'px', top: T.y + T.h - 92 + 'px', width: T.w + 'px' });
  lay(performance.now()); const cover = S.page === 'cover', hw = cover ? Math.min(900, (H - 56) * .98) : Math.min(650 + u * 110, (H - 180) * .98); house.el.style.width = hw + 'px'; house.el.style.height = hw / .98 + 'px';
  house.el.style.transform = `translate(${cover ? 34 : 24}px,${cover ? (H - hw / .98) / 2 : 84 + (H - 170 - hw / .98) / 2}px)`;
  $('#rows').style.left = 24 + hw + 24 + 'px'; const hy = (cover ? (H - hw / .98) / 2 : 84 + (H - 170 - hw / .98) / 2) + hw / .98; root.style.setProperty('--ground', hy - hw * .16 + 'px');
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
  words?.clear(); words?.none(); const play = page === 'play'; box.style.visibility = play ? 'visible' : 'hidden'; house.el.classList.toggle('on', !play);
  $('.bar').style.visibility = page === 'cover' ? 'hidden' : 'visible'; $('#toall').hidden = page === 'all'; $('#key').hidden = page !== 'all' || all(); $('#rus').hidden = page !== 'all'; $('#again').hidden = page !== 'all' || !S.done.some(Boolean);
  $('#next').hidden = page === 'all' && all(); $('#next').classList.remove('call'); ['--c1', '--c2', '--c3'].forEach((k, n) => $('#bg').style.setProperty(k, play ? item().bg[n] : ['#d9eff0', '#b5dbdc', '#f3e6c6'][n]));
  if (!play) { step(); room.off(); size(); ink.page(page); page === 'cover' ? cover() : list(); return; }
  house.off(); const solved = S.done[i] === 2; grow(solved ? 1 : 0, 1); S.big = solved; size(); ink.page('play' + i); lamps(); show(solved);
  const t = item(); if (solved) { room.put(t.pic, 'run', 10); return; }
  S.run = { it: t, place: S.done[i] ? [...S.row[i]] : [], step: S.done[i] ? 1 : 0 }; room.put(t.pic, 'still'); if (words) words.build(S.run); else simple(); step();
}
function step() {                                                       // which of the two questions is being answered
  const r = S.run, k = r?.step || 0, on = S.page === 'play' && r && !S.big; $('#play').dataset.step = on ? k : 2; $('#check').hidden = !on || !!k; $('#ru').hidden = !on; $('#ru').classList.toggle('sel', S.ru); $('#cap').textContent = item().ru; $('#cap').classList.toggle('on', !!on && S.ru); if (on && k) warm(item().pic);
}
function lamps() { $$('.lamps').forEach(e => { e.innerHTML = ITEMS.map((_, i) => `<s class="${S.done[i] === 2 ? 'ok' : ''}${i === S.i ? ' now' : ''}"></s>`).join(''); }); }
// the white card with the whole sentence, when everything is right
function show(on) {
  root.classList.toggle('big', on); $('#card').classList.toggle('on', on); if (!on) return; step(); const t = item();
  $('#say').innerHTML = text(S.i); $('#tense').textContent = TENSES[t.tense]; note(S.note);
}
function note(k) {
  S.note = k; const t = item(), e = $('#sub'), h = k === 'ru' ? `<p>${t.ru}</p>` : k === 'why' ? t.why.map(x => `<p>${x}</p>`).join('') : ''; $('#pru').classList.toggle('sel', k === 'ru'); $('#pwhy').classList.toggle('sel', k === 'why');
  e.innerHTML = h; e.hidden = !h; if (h) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
function cover() {                                                      // the ball runs down the house and the rooms wake up
  house.set(PICS, PICS.map(() => 'dark')); house.roll(i => { house.wake(i, 9); drop([392, 440, 523, 587][i], .3); }, () => drop(330, .3));
  ready(PICS[0]).catch(() => {});
}
function list() {
  const k = S.key || all(); house.run = null; house.mb.style.opacity = 0; house.set(PICS, S.done.map(d => d === 2 ? 'loop' : 'dark'), 14); $('#key').textContent = S.key ? 'Скрыть ответы' : 'Ответы'; $('#key').classList.toggle('sel', S.key); $('#rus').classList.toggle('sel', S.rus);
  $('#rows').innerHTML = ITEMS.map((t, i) => { const a = k || S.done[i] > 0, b = k || S.done[i] === 2; return `<button class="rw${S.done[i] === 2 ? ' ok' : ''}" data-do="open" data-i="${i}"><b class="no">${i + 1}</b><span><span class="st">${a ? text(i) : t.w.join('\u00a0/ ') + t.mark}</span><i class="${b ? 'tn' : 'dots'}">${b ? TENSES[t.tense] : ''}</i>${S.rus ? `<em>${t.ru}</em>` : ''}</span></button>`; }).join('');
}

// ───── the order, then the tense ─────
function check() {
  const r = S.run; if (!r || S.busy || r.step || words?.busy) return; if (words?.held) words.letGo(); const res = judge(r.it, r.place);
  const ok = () => { S.done[S.i] = 1; S.row[S.i] = [...r.place]; r.step = 1; save(); sfx.good(); if (words) { words.show(); words.busy = false; } else simple(); S.busy = false; step(); };
  S.busy = true; if (words) return words.launch(res, () => res.ok ? ok() : (S.busy = false)); r.bad = res.bad; if (res.ok) ok(); else { if (res.bad >= 0) sfx.bad(); S.busy = false; simple(); }
}
function choose(k) {
  const r = S.run; if (!r || S.busy || !r.step) return; const right = k === r.it.tense; S.busy = true;
  if (!words) { S.busy = false; if (!right) { sfx.bad(); r.wrong = k; return simple(); } return win(); }
  words.choose(k, right, ok => { if (ok) win(); else S.busy = false; });
}
async function win() {                                                  // the ball is in the room: it fills the screen and things begin to happen
  const i = S.i, t = item(), here = () => S.page === 'play' && S.i === i; S.done[i] = 2; save(); S.busy = true; S.big = true; lamps(); step(); root.classList.add('big'); words?.leave(); grow(1, 950); if (!words) S.run = null; simple();
  await Promise.all([warm(t.pic), new Promise(r => at(900, r))]); if (!here()) return; await room.put(t.pic, 'run', 10); sfx.alive(); S.run = null;
  room.onFrame = f => { if (!here()) return; if (f === 19) { const b = S.box; words?.sparks(b.px + b.cw * t.spark[0], b.py + b.ch * t.spark[1], 34); drop(587, .4); drop(784, .4, .1); } if (f === 26) { room.onFrame = null; end(); } };
  const end = () => { if (!here() || !S.busy) return; S.busy = false; show(true); $('#card').animate([{ opacity: 0, transform: 'translate(-50%,46px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); $('#next').classList.add('call'); if (all()) S.fresh = true; };
  at(5200, end);                                                        // a slow tablet still gets its card
  const q = ITEMS[i + 1]; if (q) at(3600, () => ready(q.pic).catch(() => {}));
}

// ───── without WebGL: plain word cards ─────
function simple() {
  if (words) return; const r = S.run, e = $('#simple'), l = $('#line'); if (!r) { e.innerHTML = l.innerHTML = ''; return; } const chip = (id, k) => `<button class="chip${k >= 0 && k === r.bad ? ' bad' : ''}" data-do="word" data-k="${id}">${k === 0 ? cap(r.it.w[id]) : r.it.w[id]}</button>`;
  l.innerHTML = r.place.map(chip).join('') + `<b>${r.it.mark}</b>`; e.innerHTML = r.step ? TENSES.map((t, k) => `<button class="chip wide${r.wrong === k ? ' bad' : ''}" data-do="tense" data-k="${k}">${t}</button>`).join('') : r.it.w.map((_, id) => r.place.includes(id) ? '' : chip(id, -1)).join('');
}

// ───── buttons ─────
function press(el) {
  unlock(); const d = el.dataset.do; if (d === 'check') return check(); sfx.tap();
  if (d === 'pen') { S.pen = !S.pen; $('#pen').classList.toggle('sel', S.pen); }
  else if (d === 'wipe') ink.clear();
  else if (d === 'word') { const r = S.run, k = +el.dataset.k, i = r.place.indexOf(k); if (r.step) return; r.bad = -1; if (i >= 0) r.place.splice(i, 1); else r.place.push(k); simple(); }
  else if (d === 'tense') choose(+el.dataset.k);
  else if (d === 'start' || d === 'all') { S.key = S.rus = false; go('all'); }
  else if (d === 'open') go('play', +el.dataset.i);
  else if (d === 'ru') { S.ru = !S.ru; step(); }
  else if (d === 'pru' || d === 'pwhy') { const k = d.slice(1); note(S.note === k ? null : k); }
  else if (d === 'key') { S.key = !S.key; list(); }
  else if (d === 'rus') { S.rus = !S.rus; list(); }
  else if (d === 'again') { S.done = ITEMS.map(() => 0); S.row = ITEMS.map(() => null); S.key = S.rus = false; save(); ink.clearAll(); go('all', 0); }
  else if (d === 'next') { if (S.page === 'all') go('play', S.done.findIndex(x => x < 2)); else if (S.i < N - 1) go('play', S.i + 1); else { S.key = S.rus = false; go('all'); if (S.fresh) { S.fresh = false; sfx.done(); words?.fireworks(); } } }
  else if (d === 'back') { if (S.page === 'all') go('cover'); else if (S.i) go('play', S.i - 1); else go('all'); }
}

// ───── fingers on the blocks ─────
let grab = null;
const drag = {
  start(p) { grab = null; if (S.page !== 'play' || S.busy) return false; const hit = S.run && words?.touch(p); if (hit) { grab = { hit, p }; return true; } if (S.big && !S.run) { grab = { toy: true }; return true; } return false; },
  move(p) { const g = grab; if (!g || g.toy) return; if (!g.way && Math.hypot(p.x - g.p.x, p.y - g.p.y) > 16) { g.way = g.hit.b ? 'b' : 'none'; if (g.way === 'b') words.grab(g.hit.b, g.p); } if (g.way === 'b') words.drag(p); },
  end(p, tap) { const g = grab; grab = null; if (!g) return; if (g.toy) { if (tap) room.put(item().pic, 'run', 10); return; } if (g.way === 'b') return words.letGo(); if (g.hit.b) words.tap(g.hit.b); else if (g.hit.go) check(); else if (g.hit.plank !== undefined && (tap || !g.way)) choose(g.hit.plank); },
  cancel() { if (grab?.way === 'b') words.letGo(); grab = null; },
};
gate({ toStage, press, drag, ink, penOn: () => S.pen });
addEventListener('pointerup', unlock, true);
addEventListener('keydown', e => { if (S.page === 'cover') return; if (e.key === 'ArrowRight' && !$('#next').hidden) press($('#next')); if (e.key === 'ArrowLeft') press($('#back')); });
addEventListener('resize', size); document.fonts?.ready.then(size);
function frame(now) { requestAnimationFrame(frame); if (S.page === 'play') { if (!big.laid) lay(now); room.draw(now); } else house.draw(now); words?.tick(now); }
go('cover'); requestAnimationFrame(frame);
window.__order = { S, words, go, ITEMS, room, house, ink, check, choose, judge, T };          // for the tests
