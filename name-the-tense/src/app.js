import { TALKS, GAPS, TENSES, ASK, AUX } from './data.js';
import { Machine } from './machine.js';
import { Player, clip } from './player.js';
import { Ink } from '../../add-ing/src/ink.js';
import { gate } from '../../add-ing/src/input.js';
import { sfx, unlock, drop } from '../../add-ing/src/sound.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement;
const stage = $('#stage'), shot = $('#shot');
const S = { page: 'cover', i: 0, step: 'word', done: GAPS.map(() => 0), key: false, rus: false, pen: false, reel: null };   // done: 1 the word, 2 its tense as well
try { const d = JSON.parse(sessionStorage.getItem('name-the-tense') || 'null'); if (d?.done?.length === GAPS.length) S.done = d.done; } catch (e) { /* private mode */ }
const save = () => { try { sessionStorage.setItem('name-the-tense', JSON.stringify({ done: S.done })); } catch (e) { /* private mode */ } };
const gap = () => GAPS[S.i], ready = () => S.done.every(d => d === 2);
const note_ = i => drop([440, 523, 659][i] || 523, .5), sound = { tick: () => drop(330, .15), flip: () => drop(392, .28), back: () => [587, 523, 494, 440, 392, 330, 294].forEach((f, i) => drop(f, .4 - i * .03, i * .17)) };
let timers = []; const at = (ms, fn) => timers.push(setTimeout(fn, ms));

// ───── the text of the book ─────
const answer = g => g.say.map(([s, r]) => `<span class="${r}">${s.replace(/^ /, '')}</span>`).map((h, k) => (g.say[k][0][0] === ' ' ? ' ' : '') + h).join('');
function talk(t, { now = -1, key = false, button = false } = {}) {
  return TALKS[t].lines.map(([who, text]) => `<div class="ln"><b>${who}:</b><span>${text.replace(/\{(\d)\} (\([^)]+\))|\[([\d,]+):([^\]]+)\]/g, (_, n, br, gs, word) => {
    if (gs) return `<u data-g="${gs}" class="${gs.split(',').some(k => key || S.done[k] === 2) ? 'lit' : ''}">${word}</u>`;
    const g = GAPS[n], d = key ? 2 : S.done[n], tag = button ? 'button' : 'span';
    return `<span class="nw"><${tag} class="gp${d ? ' ok' : ''}${+n === now ? ' now' : ''}" data-i="${n}"${button ? ` data-do="open" aria-label="gap ${+n + 1}"` : ''}>${d ? `<span>${answer(g)}</span>` : ''}${d === 2 ? `<i class="${g.tense}">${TENSES[g.tense]}</i>` : ''}</${tag}><em>${br}</em></span>`;
  })}</span></div>`).join('');
}

// ───── size ─────
let K = 1, X = 0, Y = 0, H = 1000;
const ink = new Ink($('#ink'), on => { $('#wipe').hidden = !on; });
const player = new Player($('#pic'));
let words = null;
try { words = new Machine($('#gl')); words.onTick = () => { const n = performance.now(); if (n - (S.tickAt || 0) > 45) { S.tickAt = n; if (S.reel && !S.busy) sound.tick(); } }; words.onNote = note_; } catch (e) { root.classList.add('nogl'); }
const F = { x: 400, y: 400, w: 700, h: 560 };                         // where the picture stands, in stage units

function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  K = Math.min(w / 1600, h / 900); H = Math.round(Math.max(900, Math.min(1190, h / K)));
  X = (w - 1600 * K) / 2; Y = (h - H * K) / 2;
  root.classList.toggle('tall', H > 1000); root.style.setProperty('--H', H + 'px'); root.style.setProperty('--f', (H > 1060 ? 40 : H > 960 ? 36 : 34) + 'px');
  stage.style.transform = `translate(${X}px,${Y}px) scale(${K})`;
  const cover = S.page === 'cover', low = H - 88, lh = 112;
  // the picture and the time line under it
  const room = low - lh - 8 - 84, ph = cover ? Math.min(820, H - 90) : Math.min(room, 632), pw = ph * 1.25, px = cover ? 1600 - pw + 30 : 400 - pw / 2, py = cover ? (H - ph) / 2 - 10 : 84 + (room - ph) * .46;
  Object.assign(shot.style, { width: pw + 'px', height: ph + 'px', left: px + 'px', top: py + 'px' });
  Object.assign(F, { x: px + pw / 2, y: py + ph / 2, w: pw, h: ph });
  $('#line').style.top = Math.min(low - lh, py + ph + 26) + 'px';
  Object.assign($('#time').style, { left: Math.min(790, px + pw) - 160 + 'px', top: Math.max(94, py - 8) + 'px' });
  // the right half: the dialogue, and below it the machine
  const top = 92 + ($('#talk').offsetHeight || 340), room2 = low - top, fh = Math.min(104, (room2 - 150) / 2.84), ap = fh * 1.2071, reel = top + 74 + ap + Math.max(0, room2 - 150 - fh * 2.84) * .45;
  $('#ask').style.top = top + 11 + Math.max(0, room2 - 150 - fh * 2.84) * .3 + 'px';
  Object.assign($('#check').style, { left: '1185px', top: reel + ap + fh * .30 + 12 + 'px' });
  const tb = top + 62, th = 3 * 72 + 28; $('#tenses').style.top = tb + Math.max(0, low - tb - th) * .42 + 'px';
  $('#end').style.top = top + 22 + Math.max(0, room2 - 330) * .35 + 'px'; $('#simple').style.top = top + 70 + 'px';
  words?.size(1600, H, K * d, { cx: 1185, w: 752, em: Math.min(158, room2 * .36), base: top + room2 * .58, fh, reel, parkX: 1290, park: H });
  place();
  const q = $('#ink'); ink.size(Math.round(w * d), Math.round(h * d), K * d, X * d, Y * d); q.style.width = w + 'px'; q.style.height = h + 'px';
}
function place() { const f = S.reel && words?.face('sub'); if (f) Object.assign($('#swap').style, { left: f.x + 'px', top: words.area.reel - words.area.fh / 2 - 34 + 'px' }); }
const toStage = (x, y) => ({ x: (x - X) / K, y: (y - Y) / K });
const spot = e => { const r = e.getBoundingClientRect(); return toStage(r.left + r.width / 2, r.top + r.height / 2); };

// ───── the little world wakes up ─────
const PAINT = ['#f0a01e', '#1f8f83', '#e2466f', '#35508f', '#d93a2b', '#ffffff'];
function hop(high) { shot.animate([{ transform: 'none', easing: 'ease-out' }, { transform: `translateY(${high * .1}px) scale(1.03,.96)`, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translateY(${-high}px) scale(.99,1.02)`, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: 'translateY(0) scale(1.025,.97)', easing: 'ease-out' }, { transform: 'none' }], { duration: 700 }); }
function aura(k, ms) {
  const a = $('#aura'), d = F.h * 1.4; Object.assign(a.style, { width: d + 'px', height: d + 'px', left: F.x - d / 2 + 'px', top: F.y - d / 2 + 'px' });
  a.animate([{ transform: 'scale(.25)', opacity: 0 }, { opacity: .95, offset: .22 }, { transform: `scale(${k})`, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.2,.6,.3,1)' });
}
function alive() {
  sfx.alive(); player.wake(); aura(1.25, 1100); hop(26); if (!words) return;
  const m = words.magic, ox = F.x + F.w * .48, oy = F.y; m.flash(F.x + 120, -F.y, 3); m.ring(F.x, -F.y, F.h * .6, '#ffffff', .8, .12);
  for (let k = 1; k < 20; k++) words.later(k * 45, () => {            // drops fly off the edge of the wave
    const u = k * 45 / 900, R = u * u * (3 - 2 * u) * F.w * 1.1;
    for (let i = 0; i < 4; i++) { const a = (Math.random() - .5) * 1.5, x = ox - Math.cos(a) * R, y = oy + Math.sin(a) * R * .8; if (x > F.x - F.w * .42 && y > F.y - F.h * .46 && y < F.y + F.h * .42) m.add({ k: 'ball', x, y: -y, z: 60, vx: -Math.random() * 260 - 40, vy: Math.random() * 420 + 60, s: 5 + Math.random() * 9, life: .6 + Math.random() * .5, g: 1000, col: PAINT[Math.random() * 6 | 0] }); }
  });
}

// ───── pages ─────
const bg = c => ['--c1', '--c2', '--c3'].forEach((k, i) => $('#bg').style.setProperty(k, c[i]));
function go(page, i = S.i) {
  timers.forEach(clearTimeout); timers = []; S.page = page; S.i = i; S.busy = false; S.reel = null; grab = null;
  for (const p of ['cover', 'gap', 'all']) $('#' + p).classList.toggle('on', p === page);
  $$('.fly').forEach(e => e.remove());
  words?.clear(); words?.none(); clockOff(); shot.classList.remove('past'); shot.style.visibility = page === 'all' ? 'hidden' : 'visible';
  [shot, $('#aura')].forEach(e => e.getAnimations().forEach(a => a instanceof CSSTransition || a.cancel()));
  $('.bar').style.visibility = page === 'cover' ? 'hidden' : 'visible';
  $('#toall').hidden = page === 'all'; for (const b of ['key', 'rus']) $('#' + b).hidden = page !== 'all'; if (ready()) $('#key').hidden = true;
  $('#again').hidden = page !== 'all' || !S.done.some(Boolean); $('#next').hidden = page === 'all' && ready(); $('#next').classList.remove('call');
  if (page === 'gap') enter();
  size(); ink.page(page + (page === 'gap' ? i : ''));
  if (page === 'cover') { bg(['#e3f0f8', '#b1d2e8', '#8bb3d2']); player.show('cover', 'live'); }
  else if (page === 'all') { player.hide(); bg(['#f1f1fa', '#d9dcf0', '#c0c7e6']); cards(); }
  else {
    const g = gap(); bg(TALKS[g.t].bg); player.show(g.pic, S.done[i] ? 'live' : 'wood', g.wood);
    if (S.done[i] === 2) { time(g, true); line(g); }
    if (S.step === 'word') { S.reel = { gap: g, order: g.sub ? ['sub', 'aux', 'verb'] : ['aux', 'verb'], aux: 0, verb: 0, bad: null }; words ? words.build(S.reel) : simple(); place(); }
    buttons();
    const q = GAPS[i + 1]; if (q) clip(q.wood || q.pic).catch(() => {});      // the next world is ready in advance
  }
}
function enter() {
  const g = gap(), d = S.done[S.i]; S.step = ['word', 'tense', 'end'][d];
  $('#talk').innerHTML = talk(g.t, { now: S.i }); $('#line').innerHTML = ''; lamps(); ask(); ending(d === 2);
  $('#tenses').innerHTML = Object.entries(TENSES).map(([k, n]) => `<button class="tn ${k}" data-do="tense" data-t="${k}">${n}</button>`).join('');
  $('#tenses').classList.toggle('on', d === 1);
}
function ask() { const a = $('#ask'); a.textContent = ASK[S.step] || ''; }
function buttons() { const on = S.step === 'word' && !S.busy; $('#check').classList.toggle('on', on); $('#swap').classList.toggle('on', on && !!gap().sub); $('#swap').classList.remove('bad'); $('#simple').classList.toggle('on', on); }
function lamps() { $('#lamps').innerHTML = GAPS.map((g, i) => `<s class="${['', 'half', 'ok'][S.done[i]]}${i === S.i ? ' now' : ''}${i && GAPS[i - 1].t !== g.t ? ' g' : ''}"></s>`).join(''); }
function ending(on) { const g = gap(); $('#end').classList.toggle('on', on); $('#end h3').textContent = TENSES[g.tense]; $('#end h3').className = g.tense; note(null); }
function note(k) {
  const n = $('#note'), g = gap(); S.note = k; $('#ru').classList.toggle('sel', k === 'ru'); $('#why').classList.toggle('sel', k === 'why'); n.classList.toggle('on', !!k);
  if (k) n.innerHTML = `<div>${k === 'ru' ? TALKS[g.t].lines.map(l => '— ' + l[2]).join('<br>') : g.why}</div>`;
}
const thumbs = {}; window.T = (n, kind, src) => { thumbs[n + kind] = src; if (S.page === 'all') cards(); };
const THUMB = ['park', 'tv', 'went', 'home'];
function cards() {
  const key = S.key || ready(); $('#key').textContent = S.key ? 'Скрыть ответы' : 'Ответы'; $('#key').classList.toggle('sel', S.key); $('#rus').classList.toggle('sel', S.rus);
  $('#cards').innerHTML = TALKS.map((t, k) => { const on = key || GAPS.some((g, i) => g.t === k && S.done[i]), src = thumbs[THUMB[k] + (on ? 'live' : 'wood')], tx = `<div class="tx">${talk(k, { key, button: true })}</div>`;
    return S.rus ? `<div class="card rus">${tx}<div class="ru">${t.lines.map(l => `<div>— ${l[2]}</div>`).join('')}</div></div>` : `<div class="card"><div class="th" style="background:radial-gradient(circle at 45% 35%,${t.bg[0]},${t.bg[1]} 80%)">${src ? `<img src="${src}" alt="">` : ''}</div>${tx}</div>`; }).join('');
}

// ───── the word ─────
function check() {
  const g = gap(), r = S.reel; if (!r || S.busy) return;
  const bad = new Set(); if (AUX[r.aux] !== g.aux) bad.add('aux'); if (r.verb % 4 !== g.key) bad.add('verb'); if (g.sub && r.order[0] !== 'aux') bad.add('sub');
  if (bad.size) { sfx.bad(); words ? words.wrong(bad) : (r.bad = bad, simple()); $('#swap').classList.toggle('bad', bad.has('sub')); return; }
  S.busy = true; S.done[S.i] = 1; save(); sfx.good(); buttons(); $('#ask').textContent = '';
  const ms = words ? words.lift(g) : 300; S.reel = null; at(320, alive); if (words) at(200, () => words.send({ x: 1185, y: words.area.base - 50 }, F, 26));
  words ? words.later(ms, () => fly(g)) : at(ms, () => fly(g));
}
function fly(g) {                                                     // the finished word goes into its gap
  const e = $(`#talk .gp[data-i="${S.i}"]`), to = spot(e), f = document.createElement('div'), fs = parseFloat(getComputedStyle(e).fontSize);
  e.classList.add('ok'); e.innerHTML = `<span style="visibility:hidden">${answer(g)}</span>`;
  f.className = 'fly'; f.innerHTML = answer(g); stage.append(f);
  const w = f.offsetWidth, h = f.offsetHeight, k = words ? words.em / fs * .98 : 2, c = words ? words.centre() : { x: 1185, y: -600 };
  words?.leave(to);
  const an = f.animate([{ transform: `translate(${c.x - w / 2}px,${-c.y - h / 2}px) scale(${k})`, opacity: 0 }, { opacity: 1, offset: .28 }, { transform: `translate(${to.x - w / 2}px,${to.y - h / 2}px) scale(1)`, opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
  at(770, () => {
    an.cancel(); f.remove(); e.innerHTML = `<span>${answer(g)}</span>`; e.firstChild.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(.94)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    sfx.tap(); words?.land(to); lamps(); S.step = 'tense'; S.busy = false; ask(); const t = $('#tenses'); t.classList.add('on');
    [...t.children].forEach((b, i) => b.animate([{ transform: 'translateY(46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 90, easing: 'cubic-bezier(.2,1.3,.5,1)', fill: 'backwards' }));
  });
}
// ───── the tense ─────
function tense(el) {
  const g = gap(); if (S.step !== 'tense' || S.busy) return;
  if (el.dataset.t !== g.tense) { el.classList.add('bad'); sfx.bad(); return; }
  S.busy = true; S.done[S.i] = 2; save(); sfx.good(); $$('.tn').forEach(b => { b.classList.remove('bad'); b.classList.add(b === el ? 'good' : 'rest'); });
  const e = $(`#talk .gp[data-i="${S.i}"]`), from = spot(el), tag = document.createElement('i'); tag.className = g.tense; tag.textContent = TENSES[g.tense]; e.append(tag);
  const to = spot(tag), k = 1.7; tag.animate([{ transform: `translateX(-50%) translate(${from.x - to.x}px,${from.y - to.y}px) scale(${k})`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 640, easing: 'cubic-bezier(.5,0,.2,1)' });
  $$('#talk u').forEach(u => { if (u.dataset.g.split(',').includes(String(S.i))) at(500, () => u.classList.add('lit')); });
  at(640, () => { words?.land(to); sfx.tap(); lamps(); line(g); time(g); });
  at(900, () => { $('#tenses').classList.remove('on'); S.step = 'end'; S.busy = false; ask(); ending(true); $('#end').animate([{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out' }); });
  at(ready() ? 2600 : 1500, () => { $('#next').classList.add('call'); if (ready()) { S.fresh = true; } });
}
// — the line of time: a pulse now, the same thing again and again, or a point in the past —
function line(g) {
  const C = { pc: '#1d8d82', ps: '#c9790f', past: '#a54680' }[g.tense], y = 62, dot = (x, r, i) => `<circle class="pop" style="animation-delay:${i * 90}ms" cx="${x}" cy="${y}" r="${r}" fill="${C}"/>`, D = [70, 168, 266, 365, 464, 562, 660];
  const cap = (x, s) => s === 'now' ? '' : `<text class="cap" x="${x}" y="27" style="fill:${C}">${s}</text>`;
  const what = g.tense === 'pc' ? `<circle class="beat" cx="365" cy="${y}" r="15" fill="${C}"/>${dot(365, 15, 0)}${cap(365, g.when)}` : g.tense === 'ps' ? D.map((x, i) => dot(x, 12, i)).join('') + cap(365, g.when)
    : `<path d="M350 52C310 35 240 35 182 53" fill="none" stroke="${C}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>${dot(158, 15, 4)}${cap(158, g.when)}`;
  $('#line').innerHTML = `<svg viewBox="0 0 730 112"><path d="M14 ${y}H706" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".75"/><path d="M14 ${y}H700M690 ${y - 10}l12 10-12 10" fill="none" stroke="#4a5687" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M365 ${y - 17}v34" stroke="#4a5687" stroke-width="5" stroke-linecap="round"/>${what}<text x="60" y="104">PAST</text><text x="365" y="104"${g.when === 'now' ? ` class="cap" style="fill:${C}"` : ''}>NOW</text><text x="660" y="104">FUTURE</text></svg>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $('#line svg')?.classList.add('on')));
}
// — what the tense does to the little world —
let clock = null;
const dial = () => `<svg viewBox="0 0 150 150"><circle cx="75" cy="79" r="68" fill="rgba(35,42,77,.18)"/><circle cx="75" cy="75" r="68" fill="#3a4a86"/><circle cx="75" cy="75" r="58" fill="#fffdf8"/>${[...Array(12)].map((_, i) => `<path d="M75 ${i % 3 ? 24 : 22}v${i % 3 ? 6 : 11}" stroke="${i % 3 ? '#8a93b5' : '#d9543f'}" stroke-width="${i % 3 ? 3 : 5}" stroke-linecap="round" transform="rotate(${i * 30} 75 75)"/>`).join('')}<path id="hh" d="M75 79V46" stroke="#232a4d" stroke-width="8" stroke-linecap="round"/><path id="mh" d="M75 81V32" stroke="#232a4d" stroke-width="5.5" stroke-linecap="round"/><path id="sh" d="M75 88V28" stroke="#d9543f" stroke-width="2.6" stroke-linecap="round"/><circle cx="75" cy="75" r="6" fill="#e2ab42"/></svg>`;
function hands(h, m, s) { const set = (id, a) => $(id)?.setAttribute('transform', `rotate(${a} 75 75)`); set('#hh', h); set('#mh', m); set('#sh', s); }
function clockOff() { clock = null; $('#time').classList.remove('on'); }
function clockTick(now) {
  if (!clock) return; const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
  if (clock.back) { const u = Math.min(1, (now - clock.t0) / clock.ms), e = u * u * (3 - 2 * u); hands(h * 30 - e * 300, m * 6 - e * 2160, s * 6 - e * 3960); if (u >= 1 && !clock.end) { clock.end = true; } return; }
  if (clock.s !== s) { clock.s = s; hands(h * 30, m * 6, s * 6); }
}
function time(g, quiet) {
  const t = $('#time');
  if (g.tense === 'pc') { t.innerHTML = dial(); clock = {}; t.classList.add('on'); clockTick(0); if (!quiet) { aura(1.35, 1300); player.again(); if (words) { words.magic.ring(F.x, -F.y, F.h * .7, '#ffffff', .9, .1); words.live = true; } } return; }
  if (g.tense === 'ps') {
    t.innerHTML = '<div class="cal"><div class="leaf">Sunday</div></div>'; t.classList.add('on'); if (quiet) return;
    at(650, () => player.seasons(['park', 'park_autumn', 'park_winter', 'park_spring'], 2, () => {            // every Sunday of the year
      if (S.page !== 'gap') return; const old = $('.leaf'); if (!old) return; const neu = old.cloneNode(true); old.before(neu); old.classList.add('off'); sound.flip(); setTimeout(() => old.remove(), 640);
    }));
    return;
  }
  if (quiet) { shot.classList.add('past'); player.tint = .24; return; }
  t.innerHTML = dial(); clock = { back: true, t0: performance.now(), ms: 2300 }; t.classList.add('on'); sound.back();
  player.rewind(2300, .24); at(500, () => shot.classList.add('past')); at(3000, clockOff);
}

// ───── without WebGL: plain reels ─────
function simple() {
  const r = S.reel, g = r.gap, col = id => id === 'sub' ? `<div class="col fix${r.bad?.has('sub') ? ' bad' : ''}"><span>${g.sub}</span></div>` : `<div class="col${r.bad?.has(id) ? ' bad' : ''}"><button data-do="spin" data-r="${id}" data-d="-1">▲</button><span>${id === 'aux' ? AUX[r.aux] : g.forms[r.verb % 4]}</span><button data-do="spin" data-r="${id}" data-d="1">▼</button></div>`;
  $('#simple').innerHTML = r.order.map(col).join('');
}
function swap() {
  if (!S.reel || S.busy) return; sfx.tap(); $('#swap').classList.remove('bad');
  if (words) { words.swap(); place(); } else { const o = S.reel.order, i = o.indexOf('sub'), j = o.indexOf('aux');[o[i], o[j]] = [o[j], o[i]]; S.reel.bad = null; simple(); }
}

// ───── buttons ─────
function press(el) {
  unlock(); const d = el.dataset.do;
  if (d === 'check') return check();
  if (d === 'tense') return tense(el);
  if (d === 'swap') return swap();
  sfx.tap();
  if (d === 'pen') { S.pen = !S.pen; $('#pen').classList.toggle('sel', S.pen); }
  else if (d === 'wipe') ink.clear();
  else if (d === 'spin') { const r = S.reel, k = el.dataset.r; r[k] = (r[k] + +el.dataset.d + 8) % 8; r.bad = null; simple(); }
  else if (d === 'start' || d === 'all') { S.key = S.rus = false; go('all'); }
  else if (d === 'open') go('gap', +el.dataset.i);
  else if (d === 'key') { S.key = !S.key; cards(); }
  else if (d === 'rus') { S.rus = !S.rus; cards(); }
  else if (d === 'again') { S.done = GAPS.map(() => 0); S.key = S.rus = false; save(); ink.clearAll(); go('all', 0); }
  else if (d === 'ru' || d === 'why') note(S.note === d ? null : d);
  else if (d === 'next') {
    if (S.page === 'all') go('gap', Math.max(0, S.done.findIndex(x => x < 2)));
    else if (S.i < GAPS.length - 1) go('gap', S.i + 1);
    else { S.key = S.rus = false; go('all'); if (S.fresh && ready()) { S.fresh = false; sfx.done(); words?.fireworks(); } }
  } else if (d === 'back') { if (S.page === 'all') go('cover'); else if (S.i > 0) go('gap', S.i - 1); else go('all'); }
}

// ───── fingers on the reels ─────
let grab = null;
const drag = {
  start(p) {
    grab = null; if (S.page !== 'gap') return false;
    const hit = S.reel && !S.busy && words?.touch(p); if (hit) { grab = { hit, p }; return true; }
    if (player.mode === 'live' && Math.abs(p.x - F.x) < F.w * .46 && Math.abs(p.y - F.y) < F.h * .48) { grab = { fig: true, p }; return true; }
    return false;
  },
  move(p) {
    const g = grab; if (!g || g.fig) return; const dx = p.x - g.p.x, dy = p.y - g.p.y;
    if (!g.way && Math.hypot(dx, dy) > 16) { g.way = S.reel.order.includes('sub') && g.hit.p.id !== 'verb' && Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : g.hit.p.axis ? 'y' : 'none'; if (g.way === 'y') words.grabReel(g.hit.p, g.p); }
    if (g.way === 'y') words.dragReel(p);
    if (g.way === 'x' && Math.abs(dx) > 48) { const left = S.reel.order[0] === g.hit.p.id; if (left === dx > 0) swap(); g.way = 'none'; }
  },
  end(p, tap) {
    const g = grab; grab = null; if (!g) return;
    if (g.fig) { if (tap) { if (player.clip?.mode === 'replay') player.again(); else player.toggle(); } return; }
    if (g.way === 'y') { words.dropReel(); $('#swap').classList.remove('bad'); return; }
    if (g.way) return;
    if (g.hit.p.axis) { words.spin(g.hit.p.id, g.hit.zone || 1); $('#swap').classList.remove('bad'); } else swap();
  },
  cancel() { if (grab?.way === 'y') words.dropReel(); grab = null; },
};
gate({ toStage, press, drag, ink, penOn: () => S.pen });
addEventListener('pointerup', unlock, true);
addEventListener('keydown', e => { if (S.page === 'cover') return; if (e.key === 'ArrowRight' && !$('#next').hidden) press($('#next')); if (e.key === 'ArrowLeft') press($('#back')); });
addEventListener('resize', size);
document.fonts?.ready.then(size);

function frame(now) { requestAnimationFrame(frame); player.draw(now); words?.tick(now); clockTick(now); }
go('cover');
requestAnimationFrame(frame);
window.__tense = { S, words, go, GAPS, TALKS, AUX, player, ink, check };        // for the tests
