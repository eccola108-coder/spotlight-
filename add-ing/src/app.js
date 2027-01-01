import { VERBS, BOXES, ASK, CLIPS } from './data.js';
import { Letters } from './letters.js';
import { Player, clip } from './clips.js';
import { Ink } from './ink.js';
import { gate } from './input.js';
import { sfx, unlock } from './sound.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const stage = $('#stage'), pic = $('#pic'), gl = $('#gl');
const S = { page: 'cover', i: 0, step: 'box', done: VERBS.map(() => false), bad: new Set(), key: false, pen: false };
try { const d = JSON.parse(sessionStorage.getItem('add-ing') || 'null'); if (d?.done?.length === 12) S.done = d.done; } catch (e) { /* private mode */ }
const save = () => { try { sessionStorage.setItem('add-ing', JSON.stringify({ done: S.done })); } catch (e) { /* private mode */ } };
const verb = () => VERBS[S.i];
const html = v => `<span class="s">${v.stem}</span><span class="m">${v.mark}</span><span class="g">ing</span>`;

// ───── size ─────
let K = 1, X = 0, Y = 0, H = 1000;
const ink = new Ink($('#ink'), on => { $('#wipe').hidden = !on; });
const player = new Player(pic);
let words = null;
try { words = new Letters(gl); } catch (e) { root.classList.add('nogl'); }

function size() {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  K = Math.min(w / 1600, h / 900); H = Math.round(Math.max(900, Math.min(1190, h / K)));
  X = (w - 1600 * K) / 2; Y = (h - H * K) / 2;
  root.style.setProperty('--H', H + 'px'); root.classList.toggle('tall', H > 1040);
  stage.style.transform = `translate(${X}px,${Y}px) scale(${K})`;
  const bh = H > 980 ? 212 : 190, by = H - 92 - bh, cover = S.page === 'cover';
  const boxes = $('#boxes'); boxes.style.top = by + 'px'; boxes.style.height = bh + 'px';
  // the picture
  const ph = cover ? Math.min(850, H - 110) : Math.min(by - 82, 650), pw = ph * 1.25;
  Object.assign(pic.style, { width: pw + 'px', height: ph + 'px', left: (cover ? 1600 - pw + 40 : 405 - pw / 2) + 'px', top: (cover ? (H - ph) / 2 - 20 : 84 + (by - 84 - ph) / 2) + 'px' });
  const cw = Math.min(1120, Math.round(pw * K * d)); pic.width = cw; pic.height = Math.round(cw * .8); player.dirty = true; player.full = false; player.last = -1;
  // the word
  const top = 84, mid = by - top, base = top + mid * .52;
  $('#ask').style.top = top + mid * .07 + 'px';
  $('#word').style.top = base - 120 + 'px';
  $('#help').style.top = base + 84 + 'px';
  words?.size(1600, H, K * d, { cx: 1185, w: 730, em: Math.min(205, (by - top) * .295), base, parkX: 1290, park: base + mid * .345 });
  const q = $('#ink'); ink.size(Math.round(w * d), Math.round(h * d), K * d, X * d, Y * d); q.style.width = w + 'px'; q.style.height = h + 'px';
  if (S.page === 'all' || S.page === 'table') toys();
}
const toStage = (x, y) => ({ x: (x - X) / K, y: (y - Y) / K });

// ───── the small moving pictures: one sheet of 12 frames each ─────
const sheets = {};
window.T = (n, kind, src) => { (sheets[n] ||= {})[kind] = src; if (S.page === 'all' || S.page === 'table') toys(); };
let live = [];
function toys() {
  live = [];
  document.querySelectorAll(`#${S.page} .toy`).forEach(e => {
    const n = e.dataset.v, on = e.dataset.on === '1', s = sheets[n]?.[on ? 'live' : 'raw']; if (!s) return;
    const b = e.parentNode, w = Math.min(b.clientWidth, b.clientHeight * 1.25) * (S.page === 'all' ? 1 : 1.1), h = w * .8;
    Object.assign(e.style, { width: w + 'px', height: h + 'px', backgroundImage: `url(${s})`, backgroundSize: on ? `${w * 4}px ${h * 3}px` : `${w}px ${h}px`, backgroundPosition: '0 0' });
    if (on) live.push({ e, w, h, k: CLIPS[n], f: -1 });
  });
}
function toysTick(now) {
  for (const t of live) {
    const k = t.k, d = k.n / k.fps, u = k.mode === 'loop' ? (now / 1000 % d) / d : Math.min(.999, (now / 1000 % (d + 1.6)) / d), f = Math.floor(u * 12);
    if (f !== t.f) { t.f = f; t.e.style.backgroundPosition = `${-(f % 4) * t.w}px ${-Math.floor(f / 4) * t.h}px`; }
  }
}
const toy = (v, on) => `<span class="toy" data-v="${v.v}" data-on="${on ? 1 : 0}"></span>`;
const paper = v => `background:radial-gradient(circle at 40% 35%,${v.bg[0]},${v.bg[1]} 75%)`;

// ───── pages ─────
const bg = c => ['--c1', '--c2', '--c3'].forEach((k, i) => $('#bg').style.setProperty(k, c[i]));
function go(page, i = S.i) {
  S.page = page; S.i = i; clearTimeout(S.timer);
  for (const p of ['cover', 'verb', 'all', 'table']) $('#' + p).classList.toggle('on', p === page);
  document.querySelectorAll('.fly').forEach(e => e.remove());
  const verbPage = page === 'verb', all = S.done.every(Boolean);
  gl.style.visibility = verbPage ? 'visible' : 'hidden';
  pic.style.visibility = verbPage || page === 'cover' ? 'visible' : 'hidden';
  $('.bar').style.visibility = page === 'cover' ? 'hidden' : 'visible';
  $('#toall').hidden = page === 'all'; $('#totable').hidden = page === 'table';
  $('#again').hidden = page !== 'table' || !S.done.some(Boolean); $('#key').hidden = page !== 'table' || all;
  $('#next').hidden = page === 'table'; $('#next').classList.remove('call');
  live = [];
  size();
  ink.page(page + (verbPage ? i : ''));
  if (page === 'cover') { bg(['#dcf0f4', '#a6d2de', '#83b8c8']); words?.clear(); player.show('cover', true); return; }
  if (verbPage) return enter();
  player.hide(); words?.clear();
  bg(['#f3f1fb', '#dcdcf2', '#c5c9e8']);
  page === 'all' ? grid() : sheet();
}
function grid() {
  $('#grid').innerHTML = VERBS.map((v, i) => `<button class="tile" data-do="verb" data-i="${i}" style="${paper(v)}"><span class="t">${toy(v, S.done[i])}</span><span class="w"><span>${S.done[i] ? html(v) : v.v}</span></span></button>`).join('');
  toys();
}
function sheet() {
  const all = S.key || S.done.every(Boolean);
  $('#key').classList.toggle('sel', S.key); $('#key').textContent = S.key ? 'Скрыть ответы' : 'Ответы';
  $('#sheet').innerHTML = BOXES.map(b => `<div><h3>${b.head}</h3><div class="rows">${VERBS.map((v, i) => [v, i]).filter(([v]) => v.box === b.id).map(([v, i]) => {
    const on = all || S.done[i];
    return `<button class="row${on ? '' : ' miss'}" ${on ? `data-do="verb" data-i="${i}"` : 'tabindex="-1"'} aria-label="${on ? v.stem + v.mark + 'ing' : 'empty'}"><span class="t" style="${paper(v)}">${toy(v, on)}</span><span class="w">${on ? html(v) : ''}</span></button>`;
  }).join('')}</div></div>`).join('');
  toys();
}

// ───── one verb ─────
function enter() {
  const v = verb(), ok = S.done[S.i];
  bg(v.bg); S.bad = new Set(); S.busy = false;
  const full = v.stem + v.mark + 'ing';
  if (ok) words?.word(full, full, [...full].map((_, k) => k < v.stem.length ? 'base' : k < v.stem.length + v.mark.length ? 'mark' : 'ing'));
  else words?.word(v.v, full);
  player.show(v.v, ok);
  clip(VERBS[(S.i + 1) % 12].v).then(c => c.rest).catch(() => {});      // the next one is ready in advance
  step(ok ? 'end' : 'box'); boxes(); lamps();
}
function step(s) {
  S.step = s;
  const a = $('#ask'), v = verb();
  a.textContent = ASK[s === 'letters' ? v.box : s] || ''; a.style.opacity = s === 'end' ? 0 : 1;
  $('#help').classList.toggle('on', s === 'end'); note(null);
  $('#word').innerHTML = s === 'end' ? html(v) : v.v;
  $('#next').classList.toggle('call', s === 'end' && S.fresh); S.fresh = false;
}
function boxes() {
  $('#boxes').innerHTML = BOXES.map(b => `<button class="box${b.id === 'dbl' ? ' two' : ''}" data-do="box" data-b="${b.id}"><h3>${b.head}</h3><ul>${VERBS.map((v, i) => v.box === b.id && S.done[i] ? `<li class="w" data-i="${i}">${html(v)}</li>` : '').join('')}</ul></button>`).join('');
  if (S.step !== 'box') $(`.box[data-b=${verb().box}]`).classList.add('sel');
}
function lamps() { $('#lamps').innerHTML = VERBS.map((_, i) => `<s class="${S.done[i] ? 'ok' : ''}${i === S.i ? ' now' : ''}"></s>`).join(''); }

function pick(el) {
  if (S.step !== 'box') return;
  const v = verb(), b = el.dataset.b;
  if (b !== v.box) { el.classList.add('bad'); sfx.bad(); return; }
  document.querySelectorAll('.box.bad').forEach(e => e.classList.remove('bad'));
  el.classList.add('sel'); sfx.good();
  if (v.hit.length && words) step('letters'); else tail();
}
function tail() { step('ing'); words?.bringTail(); if (!words) attach(); }
function change(k, from) {
  const v = verb(); if (S.busy) return; S.busy = true; sfx.letter();
  if (v.box === 'dbl') words.double(k, from);
  else if (v.box === 'e') words.cut(k, from ? 160 : 0);
  else words.merge(1, 'y');
  S.timer = setTimeout(() => { S.busy = false; tail(); }, v.box === 'ie' ? 900 : 620);
}
function attach() {
  if (S.step !== 'ing') return;
  const v = verb(), i = S.i;
  words?.join(); sfx.alive(); player.wake();
  S.done[i] = true; S.fresh = true; save(); step('end'); lamps();
  // the finished word flies into its box
  const ul = $(`.box[data-b=${v.box}] ul`), li = document.createElement('li');
  li.className = 'w wait'; li.dataset.i = i; li.innerHTML = html(v);
  ul.insertBefore(li, [...ul.children].find(c => +c.dataset.i > i) || null);
  S.timer = setTimeout(() => {
    const r = li.getBoundingClientRect(), to = toStage(r.left, r.top), f = document.createElement('div');
    f.className = 'fly w'; f.innerHTML = html(v); stage.append(f);
    const k = 3.4, w = f.offsetWidth * k, y0 = (words ? words.area.base : 400) - 105;
    const an = f.animate([{ transform: `translate(${1185 - w / 2}px,${y0}px) scale(${k})`, opacity: 0 }, { opacity: .95, offset: .25 }, { transform: `translate(${to.x}px,${to.y + 1}px) scale(1)`, opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.5,0,.2,1)' });
    an.onfinish = () => { f.remove(); li.classList.remove('wait'); sfx.tap(); if (S.done.every(Boolean)) sfx.done(); };
  }, 950);
}
function note(k) {
  const n = $('#note'), v = verb(); S.note = k;
  $('#ru').classList.toggle('sel', k === 'ru'); $('#why').classList.toggle('sel', k === 'why');
  n.classList.toggle('on', !!k);
  if (k) n.innerHTML = `<div>${k === 'ru' ? `${v.v} — ${v.ru}` : v.why}</div>`;
}

// ───── buttons ─────
function press(el) {
  unlock();
  const d = el.dataset.do;
  if (d === 'box') return pick(el);
  if (d === 'pen') { S.pen = !S.pen; $('#pen').classList.toggle('sel', S.pen); return sfx.tap(); }
  if (d === 'wipe') { ink.clear(); return sfx.tap(); }
  sfx.tap();
  if (d === 'start') go('all');
  else if (d === 'verb') go('verb', +el.dataset.i);
  else if (d === 'all') go('all');
  else if (d === 'table') { S.key = false; go('table'); }
  else if (d === 'key') { S.key = !S.key; sheet(); }
  else if (d === 'again') { S.done = VERBS.map(() => false); S.key = false; save(); ink.clearAll(); go('all', 0); }
  else if (d === 'ru' || d === 'why') note(S.note === d ? null : d);
  else if (d === 'next') {
    if (S.page === 'all') { const k = S.done.indexOf(false); go(k < 0 ? 'table' : 'verb', Math.max(0, k)); }
    else if (S.i < 11) go('verb', S.i + 1); else go('table');
  } else if (d === 'back') {
    if (S.page === 'all') go('cover'); else if (S.page === 'table') go('verb', 11); else if (S.i > 0) go('verb', S.i - 1); else go('all');
  }
}

// ───── letters under the finger ─────
let grab = null;
const drag = {
  start(p) {
    grab = null;
    if (S.page === 'cover') return false;
    if (S.page !== 'verb') return false;
    if (words && S.step === 'letters' && !S.busy) {
      const l = words.at(p); if (!l) return figure(p);
      const k = words.L.indexOf(l), ok = verb().hit.includes(k);
      grab = { kind: 'letter', l, k, ok, p };
      if (ok && verb().box !== 'ie') words.hold([l], p);
      return true;
    }
    if (words && S.step === 'ing' && words.tail) {
      const l = words.at(p, words.tail); if (!l) return figure(p);
      grab = { kind: 'ing', p }; words.hold(words.tail, p); return true;
    }
    return figure(p);
  },
  move(p) {
    if (!grab) return;
    grab.q = p;
    if (words.held) words.moveHeld(p);
    if (grab.kind === 'ing') {                         // the magnet: near enough and it clicks on
      const l = words.tail[0];
      if (Math.hypot(l.t.x - words.endX - 40, l.t.y + words.area.base) < 95) { grab = null; attach(); }
    }
  },
  end(p, tap) {
    const g = grab; grab = null; if (!g) return;
    if (g.kind === 'figure') { if (tap) player.toggle(); return; }
    if (g.kind === 'ing') {
      if (tap || Math.abs(p.y - words.area.base) < 190) return attach();
      words.letGo(); return;
    }
    const far = Math.hypot(p.x - g.p.x, p.y - g.p.y) > 45, at = { ...g.l.p };
    words.letGo();
    if (!g.ok) { words.red(g.l); sfx.bad(); return; }
    if (tap || far || verb().box === 'ie') {
      if (far && !tap && verb().box === 'dbl') { const a = g.l; Object.assign(a.p, { x: a.t.x, y: a.t.y, z: 0 }); change(g.k, { x: at.x, y: at.y, z: at.z }); }
      else change(g.k, far && !tap ? at : null);
    }
  },
  cancel() { if (grab && words?.held) words.letGo(); grab = null; },
};
function figure(p) {
  const r = pic.getBoundingClientRect(), a = toStage(r.left, r.top), b = toStage(r.right, r.bottom);
  if (S.step !== 'end' || p.x < a.x + 60 || p.x > b.x - 60 || p.y < a.y || p.y > b.y) return false;
  grab = { kind: 'figure', p }; return true;
}

gate({ toStage, press, drag, ink, penOn: () => S.pen });
addEventListener('pointerup', unlock, true);
addEventListener('keydown', e => { if (e.key === 'ArrowRight' && S.page !== 'table' && S.page !== 'cover') press($('#next')); if (e.key === 'ArrowLeft' && S.page !== 'cover') press($('#back')); });
addEventListener('resize', size);
document.fonts?.ready.then(size);

function frame(now) {
  player.draw(now); if (S.page === 'verb') words?.tick(now); toysTick(now);
  requestAnimationFrame(frame);
}
go('cover');
requestAnimationFrame(frame);
window.__ing = { S, words, go, VERBS, player, ink };        // for the tests
