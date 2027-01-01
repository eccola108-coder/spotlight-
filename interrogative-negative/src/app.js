import { ITEMS, TASK, FORMS, SIGN } from './data.js';
import { Rail } from './rail.js';
import { Theatre, clip } from './stage.js';
import { judge, target } from './judge.js';
import { Ink } from '../../add-ing/src/ink.js';
import { gate } from '../../add-ing/src/input.js';
import { sfx, unlock, drop } from '../../add-ing/src/sound.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement, N = ITEMS.length;
const stage = $('#stage'), box = $('#toy'), KEY = 'interrogative-negative';
const S = { page: 'cover', i: 0, f: 0, done: ITEMS.map(() => 0), note: null, key: false, rus: false, pen: false, rail: null };      // done: 1 the question, 2 the negative, 3 both
try { const d = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (d?.done?.length === N) S.done = d.done; } catch (e) { /* private mode */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ done: S.done })); } catch (e) { /* private mode */ } };
const item = () => ITEMS[S.i], has = (i, f) => !!(S.done[i] & (1 << f)), ready = () => S.done.every(d => d === 3);
let timers = []; const at = (ms, fn) => timers.push(setTimeout(fn, ms));
const html = p => p.map(([s, r]) => r ? `<span class="${r}">${s}</span>` : s).join('');
$$('.task').forEach(e => { e.textContent = TASK; });

// ───── the theatre and the rail of words ─────
const ink = new Ink($('#ink'), on => { $('#wipe').hidden = !on; }), toy = new Theatre($('#pic'));
let words = null;
try {
  words = new Rail($('#gl')); const calm = (ms, fn) => { let t = 0; return (...a) => { const n = performance.now(); if (n - t > ms) { t = n; fn(...a); } }; };
  words.onTick = calm(45, () => { if (!S.busy) drop(330, .16); }); words.onPick = calm(60, () => drop(392, .26)); words.onLand = calm(70, () => drop(247, .24)); words.onPop = calm(90, () => drop(587, .12));
  words.onSnap = () => drop(494, .34); words.onNote = i => drop([440, 523, 659][i] || 523, .5);
} catch (e) { root.classList.add('nogl'); }
const T = { x: 40, y: 90, w: 700, h: 483 };                            // where the theatre stands, in stage units
// the yes play, the shut curtain with the shadows, or the no play: what belongs to this place of the lesson
async function scene(from) {
  const k = S.scene = {}, it = item(), here = () => S.scene === k, yes = it.pic, no = yes + '_no', f = S.f, ok = has(S.i, f), same = S.stands === yes; S.stands = yes;
  clip(yes).catch(() => {}).then(() => here() && clip(no)).catch(() => {});
  if (f === 0 && ok || f === 1 && !ok && has(S.i, 0)) {                // the question is asked: the curtain is shut
    if (!same && from) toy.set(1); else if (toy.shut.b !== 1) toy.close(700);
    if (f === 0) words?.ask({ x: .5, y: .60, k: .46 });
    if (toy.ghost?.c.name !== yes || f === 0) await toy.shadows(yes, f ? 1 : 2); return;
  }
  const name = ok ? no : yes; if (same && toy.cur?.name === name && toy.shut.b === 0) return toy.again(2);
  if (from && toy.shut.b !== 1) { toy.close(520); await wait(560); if (!here()) return; } else if (toy.shut.b !== 1 || !from) toy.set(1);
  const c = await clip(name); if (!here()) return; if (ok) { await c.rest; if (!here()) return; }
  await toy.put(name, 2); if (here()) toy.open(1000);
}
const wait = ms => new Promise(r => setTimeout(r, ms));

// ───── size ─────
let K = 1, X = 0, Y = 0, H = 1000;
function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  K = Math.min(w / 1600, h / 900); H = Math.round(Math.max(900, Math.min(1190, h / K))); X = (w - 1600 * K) / 2; Y = (h - H * K) / 2;
  root.classList.toggle('tall', H > 1000); root.style.setProperty('--H', H + 'px'); stage.style.transform = `translate(${X}px,${Y}px) scale(${K})`;
  const cover = S.page === 'cover', more = H - 900, tw = cover ? 950 : 722, th = tw / 1.45, top = 92 + more * .10;
  Object.assign(T, cover ? { x: 622, y: (H - th) / 2 - 4, w: tw, h: th } : { x: 34, y: top, w: tw, h: th });
  Object.assign(box.style, { left: T.x + 'px', top: T.y + 'px', width: T.w + 'px', height: T.h + 'px' });
  const sx = T.x + T.w + 26; Object.assign($('#sheet').style, { left: sx + 'px', top: T.y + 12 + 'px', width: 1566 - sx + 'px', height: T.h - 14 + 'px' });
  const fh = 96 + Math.min(36, more * .15), y0 = T.y + T.h, room = H - 84 - y0, y = y0 + fh * .85 + Math.max(0, room - fh * 1.2 - 126) * .5; $('#check').style.top = y + fh * .5 + 48 + more * .07 + 'px'; $('#simple').style.top = y - 44 + 'px';
  words?.size(1600, H, K * d, { cx: 800, y, w: 1440, fh, th: T });
  const q = $('#ink'); ink.size(Math.round(w * d), Math.round(h * d), K * d, X * d, Y * d); q.style.width = w + 'px'; q.style.height = h + 'px';
}
const toStage = (x, y) => ({ x: (x - X) / K, y: (y - Y) / K });
const spot = e => { const r = e.getBoundingClientRect(); return toStage(r.left + r.width / 2, r.top + r.height / 2); };

// ───── pages ─────
const bg = c => ['--c1', '--c2', '--c3'].forEach((k, i) => $('#bg').style.setProperty(k, c[i]));
function go(page, i = S.i, f = S.f) {
  const was = S.page, old = S.i; timers.forEach(clearTimeout); timers = []; Object.assign(S, { page, i, f, busy: false, rail: null, scene: null }); grab = null; if (old !== i) S.note = null;
  for (const p of ['cover', 'play', 'all']) $('#' + p).classList.toggle('on', p === page);
  $$('.fly').forEach(e => e.remove()); words?.clear(); words?.none(); box.style.visibility = page === 'all' ? 'hidden' : 'visible';
  $('.bar').style.visibility = page === 'cover' ? 'hidden' : 'visible'; $('#toall').hidden = page === 'all'; for (const b of ['key', 'rus']) $('#' + b).hidden = page !== 'all'; if (ready()) $('#key').hidden = true;
  $('#again').hidden = page !== 'all' || !S.done.some(Boolean); $('#next').hidden = page === 'all' && ready(); $('#next').classList.remove('call');
  size(); ink.page(page + (page === 'play' ? i : ''));
  if (page === 'cover') { bg(['#fbe7cf', '#f0c596', '#dca06c']); S.stands = null; cover(); }
  else if (page === 'all') { toy.hide(); toy.set(1); S.stands = null; bg(['#f4ecf6', '#dccfe8', '#bfb0d6']); cards(); }
  else {
    bg(item().bg); sheet(); scene(was === 'play'); const done = has(i, f);
    S.rail = { it: item(), neg: f === 1, done, order: null, mark: 0 };
    if (words) words.build(S.rail, done); else { S.rail.order = item().w.map((_, k) => k); simple(); }
    $('#check').classList.toggle('on', !done); lamps();
    const q = ITEMS[i + 1]; if (q) at(1500, () => clip(q.pic).catch(() => {}));       // the next play is ready in advance
  }
}
async function cover() {                                               // somebody is behind the curtain … and here is the band
  const k = S.scene = {}, here = () => S.scene === k; toy.hide(); toy.set(1); await toy.shadows('band', Infinity); await toy.up; await wait(3600); if (!here()) return;
  await toy.put('band', Infinity); if (here()) toy.open(1300);
}
function lamps() { $('#lamps').innerHTML = ITEMS.map((_, i) => [0, 1].map(f => `<s class="${has(i, f) ? 'ok' : ''}${i === S.i && f === S.f ? ' now' : ''}${i && !f ? ' g' : ''}"></s>`).join('')).join(''); }

// — the sheet: the sentence and, as in the book, two dotted lines under it —
function sheet() {
  const it = item(); $('#num').textContent = S.i + 1; $('#say').textContent = it.text;
  [0, 1].forEach(f => { const r = $('#r' + f), on = has(S.i, f); r.classList.toggle('now', f === S.f); r.classList.toggle('ok', on); r.querySelector('.dots').innerHTML = on ? `<span>${html(f ? it.n : it.q)}</span>` : ''; });
  note(S.note);
}
function note(k) {
  const it = item(); if (!S.done[S.i]) k = null; S.note = k; $('#ru').classList.toggle('sel', k === 'ru'); $('#why').classList.toggle('sel', k === 'why'); $('#pills').classList.toggle('on', !!S.done[S.i]);
  $('#say_ru').textContent = k === 'ru' ? it.ru[0] : '';
  [0, 1].forEach(f => { const e = $(`#r${f} .sub`), on = k && has(S.i, f), t = on ? k === 'ru' ? it.ru[f + 1] : it.why[f] : FORMS[f]; if (e.innerHTML !== t) { e.innerHTML = t; e.classList.toggle('note', !!on); if (on) e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' }); } });
}
const thumbs = {}; window.P = (n, src) => { thumbs[n] = src; if (S.page === 'all') cards(); };
function cards() {
  const key = S.key || ready(); $('#key').textContent = S.key ? 'Скрыть ответы' : 'Ответы'; $('#key').classList.toggle('sel', S.key); $('#rus').classList.toggle('sel', S.rus);
  const line = (it, i, f) => { const on = key || has(i, f); return `<button class="ln${on ? ' ok' : ''}" data-do="open" data-i="${i}" data-f="${f}"><i class="sg s${f}">${SIGN[f]}</i><span class="tx"><span class="dots">${on ? `<span>${html(f ? it.n : it.q)}</span>` : ''}</span>${S.rus && on ? `<em>${it.ru[f + 1]}</em>` : ''}</span></button>`; };
  $('#cards').innerHTML = ITEMS.map((it, i) => `<div class="row"><button class="th" data-do="open" data-i="${i}" data-f="0" aria-label="${i + 1}" style="background-color:${it.bg[1]}${thumbs[it.pic] ? `;background-image:url(${thumbs[it.pic]})` : ''}"></button><div class="st"><b>${i + 1}</b><span>${it.text}</span>${S.rus ? `<em>${it.ru[0]}</em>` : ''}</div>${line(it, i, 0)}${line(it, i, 1)}</div>`).join('');
}

// ───── is it right? ─────
function check() {
  const r = S.rail; if (!r || S.busy || r.done) return;
  const bad = judge(r.it, r.neg, r.order, r.mark); if (bad.size) { sfx.bad(); words ? words.wrong(bad) : (r.bad = bad, simple()); return; }
  const { i, f } = S, it = r.it; S.busy = true; S.done[i] |= 1 << f; save(); sfx.good(); $('#check').classList.remove('on');
  const ms = words ? words.win() : 200; if (!words) r.done = true;
  if (!words) simple();
  const k = S.scene = {}, here = () => S.scene === k;
  if (!f) {                                                            // the question: the curtain falls, somebody moves behind it
    at(420, () => toy.close(1100)); at(1250, () => { toy.shadows(it.pic, 3); });
    at(1700, () => { words?.ask({ x: .5, y: .60, k: .46 }); drop(523, .5); drop(659, .45, .16); }); at(2500, () => { words?.burstOut(it.extra[0]); });
  } else (async () => {                                                // the negative: the same people are not doing it
    await wait(300); if (!here()) return; if (toy.shut.b !== 1 || toy.moving) { toy.close(700); await wait(740); } else await wait(500);
    const c = await clip(it.pic + '_no'); await c.rest; if (!here()) return; await toy.put(it.pic + '_no', 2); if (!here()) return; toy.open(1000); sfx.alive();
    await wait(it.pic === 'clowns' ? 700 : 420); if (here()) words?.burstOut(it.extra[1]);
  })();
  words ? words.later(ms, () => fly(it, i, f)) : at(ms, () => fly(it, i, f));
}
function fly(it, i, f) {                                               // the finished sentence flies onto its dotted line
  if (S.page !== 'play' || S.i !== i) return; const row = $('#r' + f), e = row.querySelector('.dots'), h = html(f ? it.n : it.q), fl = document.createElement('div');
  e.innerHTML = `<span style="visibility:hidden">${h}</span>`; const to = spot(e.firstChild); fl.className = 'fly'; fl.innerHTML = h; stage.append(fl);
  const w = fl.offsetWidth, hh = fl.offsetHeight, c = words ? words.centre() : { x: 800, y: -680, w: 700 }, k = Math.min(1.9, c.w / w); words?.leave(to);
  const an = fl.animate([{ transform: `translate(${c.x - w / 2}px,${-c.y - hh / 2}px) scale(${k})`, opacity: 0 }, { opacity: 1, offset: .28 }, { transform: `translate(${to.x - w / 2}px,${to.y - hh / 2}px) scale(1)`, opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
  at(770, () => {
    an.cancel(); fl.remove(); e.innerHTML = `<span>${h}</span>`; e.firstChild.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(.98)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    row.classList.add('ok'); sfx.tap(); words?.land(to); lamps(); note(S.note); S.busy = false; if (ready()) S.fresh = true;
  });
  at(1900, () => $('#next').classList.add('call'));
}

// ───── without WebGL: plain word cards ─────
function simple() {
  const r = S.rail, { it } = r, out = r.neg && !r.order.includes('not'), text = (id, k) => { if (id === 'not') return 'not'; if (r.done && !r.neg && it.caps[id]) return it.caps[id]; return it.full && id === it.aux && r.order[k - 1] !== it.aux - 1 ? it.full : it.w[id]; };
  const chip = (id, k) => `<button class="chip${r.sel === id ? ' sel' : ''}${r.bad?.has(id) ? ' bad' : ''}" data-do="chip" data-k="${id}">${text(id, k)}</button>`, slot = k => r.sel === undefined || r.done ? '' : `<button class="slot" data-do="slot" data-k="${k}" aria-label="сюда"></button>`;
  $('#simple').innerHTML = r.order.map((id, k) => slot(k) + chip(id, k)).join('') + slot(r.order.length) + `<button class="chip mark${r.bad?.has('mark') ? ' bad' : ''}" data-do="mark">${r.mark ? '?' : '.'}</button>${out ? `<span class="park">${chip('not')}</span>` : ''}`;
}
function plain(d, el) {
  const r = S.rail; if (!r || r.done) return; r.bad = null; const id = el.dataset.k === 'not' ? 'not' : +el.dataset.k;
  if (d === 'mark') r.mark = 1 - r.mark; else if (d === 'chip') r.sel = r.sel === id ? undefined : id; else { const i = r.order.indexOf(r.sel); if (i >= 0) r.order.splice(i, 1); r.order.splice(id - (i >= 0 && i < id ? 1 : 0), 0, r.sel); r.sel = undefined; }
  simple();
}

// ───── buttons ─────
function press(el) {
  unlock(); const d = el.dataset.do; if (d === 'check') return check(); sfx.tap();
  if (d === 'pen') { S.pen = !S.pen; $('#pen').classList.toggle('sel', S.pen); }
  else if (d === 'wipe') ink.clear();
  else if (d === 'chip' || d === 'slot' || d === 'mark') plain(d, el);
  else if (d === 'start' || d === 'all') { S.key = S.rus = false; go('all'); }
  else if (d === 'open') { S.note = null; go('play', +el.dataset.i, +el.dataset.f); }
  else if (d === 'form') { if (+el.dataset.f !== S.f) go('play', S.i, +el.dataset.f); }
  else if (d === 'key') { S.key = !S.key; cards(); }
  else if (d === 'rus') { S.rus = !S.rus; if (S.rus && !ready()) S.key = true; cards(); }
  else if (d === 'again') { S.done = ITEMS.map(() => 0); S.key = S.rus = false; save(); ink.clearAll(); go('all', 0, 0); }
  else if (d === 'ru' || d === 'why') note(S.note === d ? null : d);
  else if (d === 'next') {
    if (S.page === 'all') { const i = S.done.findIndex(x => x < 3); go('play', i, S.done[i] & 1); }
    else if (!S.f) go('play', S.i, 1); else if (S.i < N - 1) go('play', S.i + 1, 0);
    else { S.key = S.rus = false; go('all'); if (S.fresh) { S.fresh = false; sfx.done(); words?.fireworks(); } }
  } else if (d === 'back') { if (S.page === 'all') go('cover'); else if (S.f) go('play', S.i, 0); else if (S.i) go('play', S.i - 1, 1); else go('all'); }
}

// ───── fingers on the blocks ─────
let grab = null;
const drag = {
  start(p) {
    grab = null; if (S.page !== 'play') return false; const hit = S.rail && !S.busy && words?.touch(p); if (hit) { grab = { hit, p }; return true; }
    if (p.x > T.x && p.x < T.x + T.w && p.y > T.y && p.y < T.y + T.h) { grab = { toy: true, p }; return true; }
    return false;
  },
  move(p) {
    const g = grab; if (!g || g.toy) return; if (!g.way && Math.hypot(p.x - g.p.x, p.y - g.p.y) > 16) { g.way = g.hit.b ? 'b' : g.hit.drum ? 'd' : 'none'; if (g.way === 'b') words.grabBlock(g.hit.b, g.p); if (g.way === 'd') words.grabDrum(g.p); }
    if (g.way === 'b') words.drag(p); if (g.way === 'd') words.dragDrum(p);
  },
  end(p, tap) {
    const g = grab; grab = null; if (!g) return;
    if (g.toy) { if (tap && !S.busy) { if (toy.shut.b === 0) toy.again(2); else toy.shadows(item().pic, 2); } return; }
    if (g.way === 'b') words.letGo(); else if (g.way === 'd') words.dropDrum(); else if (!g.way) words.tap(g.hit);
  },
  cancel() { if (grab?.way === 'b') words.letGo(); if (grab?.way === 'd') words.dropDrum(); grab = null; },
};
gate({ toStage, press, drag, ink, penOn: () => S.pen });
addEventListener('pointerup', unlock, true);
addEventListener('keydown', e => { if (S.page === 'cover') return; if (e.key === 'ArrowRight' && !$('#next').hidden) press($('#next')); if (e.key === 'ArrowLeft') press($('#back')); });
addEventListener('resize', size);
document.fonts?.ready.then(size);
function frame(now) { requestAnimationFrame(frame); toy.draw(now); words?.tick(now); }
go('cover'); requestAnimationFrame(frame);
window.__forms = { S, words, go, ITEMS, toy, ink, check, target, T };          // for the tests
