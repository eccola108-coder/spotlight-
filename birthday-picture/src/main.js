/* The Birthday Picture: pages, choices, word tiles, the photo and the paragraph. */
import { inflateSync } from 'fflate'; import { unpack } from '../../musical-statues/src/pack.js'; import { Input } from '../../musical-statues/src/input.js';
import { Party, camOf, CAMS } from './party.js'; import { WHO } from './acts.js'; import { rnd } from './kit.js'; import { Sound } from './audio.js';
import { NAME, NAME_RU, GUESTS, AGES, PLACES, INSTR, INSTR_RU, PLAN, STEPS, ORDER, TITLES, YOURS, CHECK, cap, pick, solution, paragraph, full, count } from './lessons.js';
const $ = s => document.querySelector(s), stage = $('#stage'), text = $('#text'), body = document.body, { min, max, hypot, random } = Math, calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, RED = 650;
const ALL = GUESTS.map(g => g[0]), GROUPS = Object.keys(WHO), DEF = { age: 11, place: 'home', guests: new Set(ALL), acts: { lucy: 'candles', mum: 'photo', dad: 'horn', grand: 'clap', friends: 'dance', tom: 'sandwich', rex: 'hat', end: 'smile' } };
/* the birthday girl is always Nastya; every guest who is chosen gets a page */
let PAGES, N; const with_ = () => S.guests.size ? S.guests : DEF.guests, at = g => PAGES.findIndex(p => p.g === g || p.id === g), keyOf = p => p.g || p.id;
function route() { const q = with_(); PAGES = [{ id: 'cover' }, { id: 'task' }, { id: 'build', g: 'party' }, { id: 'guests' }, ...ORDER.slice(1).filter(g => !ALL.includes(g) || q.has(g)).map(g => ({ id: 'build', g })), { id: 'title' }, { id: 'photo' }, { id: 'retell' }, { id: 'yours' }]; N = PAGES.length; }
function h(tag, cls = '', kids = [], o = {}) { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of [].concat(kids)) if (k !== null && k !== undefined && k !== false) e.append(k); if (o.tap) { e._tap = o.tap; e.dataset.tap = ''; if (tag !== 'button') { e.tabIndex = 0; e.setAttribute('role', 'button'); } } if (o.v) e.dataset.v = o.v; if (o.ru) e.lang = 'ru'; if (o.on !== undefined) e.setAttribute('aria-pressed', !!o.on); return e; }
const ru = (t, tag = 'p') => h(tag, 'ru', t, { ru: 1 }), mark = id => { for (const e of document.querySelectorAll('[data-v]')) e.classList.toggle('say', e.dataset.v === id); }, say = id => Sound.say(id, mark);
const faces = [], FACES = [['mum', { p: [-.55, 1.52, 3.4], l: [-.90, 1.50, -1.0], hw: .40, hh: .40, ap: .3 }], ['dad', { p: [1.05, 1.62, 3.4], l: [1.24, 1.66, -.86], hw: .44, hh: .44, ap: .3 }], ['grand', { p: [-1.6, 1.25, 3.6], l: [-2.30, 1.02, -.94], hw: .66, hh: .66, ap: .3 }], ['friends', { p: [1.9, 1.35, 4.4], l: [2.26, 1.20, .36], hw: .64, hh: .64, ap: .3 }], ['tom', { p: [-.95, 1.15, 4.4], l: [-1.18, 1.02, .56], hw: .36, hh: .36, ap: .3 }], ['rex', { p: [.75, .75, 4.4], l: [.72, .46, .60], hw: .40, hh: .40, ap: .3 }]];
let P, S, cur = 0, tok = 0, U = 1, port = false, W = 1, H = 1, Q = 1, view = 'cover', game = null, seen = 0, shot = null;
const fresh = () => { S = { age: null, place: null, guests: new Set(), acts: {}, done: {}, at: {}, title: null, open: new Set(), plan: new Set(), ticks: new Set() }; seen = 0; shot = null; route(); }, later = (ms, f) => { const my = tok; return setTimeout(() => my === tok && f(), ms); };

/* ---------- what is chosen, who is there ---------- */
const chosen = g => g === 'party' ? !!(S.age && S.place) : !!S.acts[g], sure = () => ({ ...S, guests: with_(), age: S.age || DEF.age, place: S.place || DEF.place });
const has = g => at(g) > 0 && chosen(g) && (S.done[g] || at(g) < cur), para = () => paragraph(sure(), has), ruAll = l => l.map(x => x.ru).join(' ').replace(/ , /g, ', ');
const complete = i => { const p = PAGES[i]; return p.id === 'build' ? !!S.done[p.g] : p.id === 'task' ? S.plan.size === PLAN.length : p.id === 'guests' ? S.guests.size >= 3 : p.id === 'title' ? S.title !== null : p.id === 'photo' ? !!shot : p.id === 'retell' ? S.open.size >= para().filter(s => s.v).length : false; };
/* what a person is doing now: the chosen action, or only "hello" */
const doing = g => cur === 0 ? DEF.acts[g] : at(g) > 0 && S.acts[g] ? S.acts[g] : g === 'lucy' || S.guests.has(g) ? 'hi' : null;
function people(now) { for (const g of GROUPS) P.act(g, doing(g), now); room(now); }
function room(now) { const c = cur === 0 ? DEF : S; P.setName(NAME); P.setAge(c.age); const pl = c.place || 'home'; if (pl !== P.place || now) P.setPlace(pl, now); }
const headOf = g => { const L = WHO[g] && WHO[g].length ? WHO[g].map(w => P.A[w].M ? P.A[w].point('head', [0, .25, 0]) : P.A[w].root.position.clone()) : [P.rex.position.clone().setY(.55)]; const q = L.map(p => P.project(p)); return { x: q.reduce((a, b) => a + b.x, 0) / q.length, y: min(...q.map(p => p.y)) }; };
const cheer = (g, n = 26) => { if (g === 'party' || g === 'end') { const a = P.area; for (let k = 0; k < 2; k++) later(k * 260, () => burst(W * (a[0] + a[2] * (.33 + .34 * k)), H * (a[1] + a[3] * .5), 20)); } else { const p = headOf(g); burst(p.x, p.y, n); } };

/* ---------- confetti ---------- */
const fxC = $('#fx'), g2 = fxC.getContext('2d'), bits = [], COL = ['#c0605c', '#d9b56e', '#7f9fb0', '#efe3d6', '#7fa38c', '#a5749a'];
function burst(x, y, n = 26) { if (calmMotion) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (.12 + .76 * random()), v = (240 + 330 * random()) * U; bits.push({ x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, r: random() * 6, vr: (random() - .5) * 9, s: (5 + 5 * random()) * U, c: COL[i % 6], t: 0, p: random() * 6 }); } }
function confetti(dt) { if (!bits.length) return; g2.clearRect(0, 0, W, H); for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vy += 620 * U * dt; const k = 1 - 2.3 * dt; b.vx *= k; b.vy *= k; b.x += b.vx * dt + Math.sin(b.t * 5 + b.p) * 14 * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.t > 3 || b.y > H + 20) { bits.splice(i, 1); continue; } g2.save(); g2.globalAlpha = min(1, (3 - b.t) / .7); g2.translate(b.x, b.y); g2.rotate(b.r); g2.scale(1, Math.cos(b.t * 6 + b.p)); g2.fillStyle = b.c; g2.fillRect(-b.s, -b.s * .6, b.s * 2, b.s * 1.2); g2.restore(); } if (!bits.length) g2.clearRect(0, 0, W, H); }

/* ---------- camera ---------- */
const AREA = { land: { cover: [.37, .04, .63, .88], play: [.02, .02, .96, .94], col: [.44, .05, .55, .83], half: [.55, .05, .44, .83], album: [.02, .02, .96, .94] }, port: { cover: [.02, .36, .96, .54], play: [.01, .12, .98, .76], col: [.02, .03, .96, .42], half: [.02, .03, .96, .28], album: [.01, .12, .98, .76] } }, VIEW = { cover: 'cover', photo: 'album', retell: 'half', yours: 'half' };
/* the wide view is only as wide as the party is by now: the picture grows with it */
function wide() { const X = []; for (const g of GROUPS) if (doing(g)) { const L = WHO[g].length ? WHO[g].map(w => P.A[w].goal ? (P.A[w].next ? P.A[w].next[0] : P.A[w].act).at : null) : [P.rs.act ? P.rs.act.at : null]; X.push(...L.filter(x => x)); } if (!X.length) return 'wide'; let c = 0, w = 1.75; for (let i = 0; i < 3; i++) { const o = c * .8, S = X.map(([x, z]) => o + (x - o) * 8.1 / (7.6 - z)), a = min(-1.10, ...S) - .52, b = max(1.05, ...S) + .52; c = (a + b) / 2; w = max(1.75, (b - a) / 2); } const k = min(1, (w - 1.75) / 1.25), q = CAMS.wide; return { ...q, p: [c * .8, q.p[1], q.p[2]], l: [c, 1.16 - .02 * k, q.l[2]], hw: min(3.34, w), hh: 1.30 + .12 * k }; }
const fly = (c, t = 1.3) => P.fly(c === 'wide' && cur > 1 ? wide() : c, calmMotion ? .01 : t);
function setView(v) { view = v; stage.className = `${port ? 'port' : 'land'} v-${v}`; if (P) P.area = AREA[port ? 'port' : 'land'][v]; }
const FIRST = { party: 'room', lucy: 'candles', end: 'wide' };
function camAt(i) { const p = PAGES[i]; if (p.id === 'cover') return 'cover'; if (p.id === 'task') return 'room'; if (p.id === 'photo') return 'photo'; if (p.id !== 'build') return 'wide'; if (p.g === 'party') return S.done.party ? 'wide' : 'room'; if (S.done[p.g] || p.g === 'end') return 'wide'; return S.acts[p.g] ? camOf(p.g, S.acts[p.g]) : FIRST[p.g] || camOf(p.g, 'hi'); }

/* ---------- pieces of a page ---------- */
const pill = (t, f, go = 1) => h('button', 'pill' + (go ? ' go' : ''), t, { tap: f }), ask = (t, r) => [h('h2', 'ask', t), ru(r)];
const pickb = (t, r, on, tap) => h('button', 'pickb', [h('span', '', t), r && ru(r, 'span')], { tap, on });
function words(list, now) { const p = h('p', 'para'); list.forEach((s, k) => { p.append(h('span', 's' + (s.g === now ? ' now' : ''), [s.a, s.v && h('em', '', s.v), s.z], { v: s.id, ...(Sound.has(s.id) ? { tap: () => say(s.id) } : {}) }), k < list.length - 1 ? ' ' : ''); }); return p; }
function counter(n) { const b = h('i'), e = h('div', 'count' + (n >= 65 ? ' ok' : ''), [h('b', '', `${n} words`), h('span', 'meter', b)]), to = min(1, n / 70), from = min(1, seen / 70); b.style.transform = `scaleX(${from})`; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.transform = `scaleX(${to})`; })); seen = n; return e; }
const sheet = (list, now, head) => h('div', 'sheet', [head && h('h2', '', head), words(list, now), counter(count(full(list)))]);
const titleText = () => S.title === null ? TITLES(NAME)[0][0] : S.title < 3 ? TITLES(NAME)[S.title][0] : '';

const PAGE = {
  cover() { text.append(h('p', 'eyebrow', 'Spotlight 6 · Module 5b · Exercise 9'), h('h1', '', [h('span', 's', 'The Birthday'), h('span', 'm', 'Picture')]), h('p', 'sub', 'Make a party – and\u00a0write\u00a0about\u00a0it.')); const b = pill('Start', () => go(1)); b.id = 'bStart'; b.disabled = !P; text.append(b); },
  task() {
    const L = h('div', 'plan'); PLAN.forEach(([q, qr, a, ar], k) => { const o = S.plan.has(k); L.append(h('div', '', [h('i', '', k + 1), h('div', '', [h('span', '', q), ru(qr), h('span', 'a' + (o ? '' : ' shut'), o ? a : '\u00a0', { tap: () => { if (S.plan.has(k)) return; S.plan.add(k); Sound.drop('tap'); render(true); } }), o && ru(ar)])])); });
    text.append(h('p', 'instr', [h('b', '', '9 '), INSTR]), ru(INSTR_RU), h('h2', '', 'Our plan'), L);
  },
  build(p) { p.g === 'party' ? party() : step(p.g); },
  guests,
  title() {
    const T = TITLES(NAME), L = h('div', 'picks'); [...T, ['My own title', 'Мой заголовок']].forEach(([t, r], k) => L.append(pickb(t, r, S.title === k, () => { if (S.title === k) return; S.title = k; Sound.drop('ok'); render(true); })));
    text.append(...ask('Give your paragraph a title.', 'Придумай заголовок.'), L); const l = para(); if (l.length) text.append(sheet(l, null, S.title === null ? null : titleText() || '…'));
  },
  photo() {
    const c = h('canvas'), l = para(), t = titleText(); c.width = 1280; c.height = 800; if (shot) c.getContext('2d').drawImage(shot, 0, 0); const s = sure();
    text.append(h('div', 'album', [h('div', 'pic', [c, h('p', '', `${NAME} is ${s.age}!`)]), h('div', '', [t ? h('h2', '', t) : h('span', 'own'), words(l), counter(count(full(l))), ru(ruAll(l))])]));
  },
  retell() {
    const l = para(), p = h('p', 'retell para'); let k = 0; for (const s of l) { const o = S.open.has(s.key), q = k++; const e = h('span', 's', [s.a]); if (s.v) e.append(o ? h('em', '', s.v, { tap: () => look(s) }) : h('span', 'hole', s.b, { tap: () => { S.open.add(s.key); Sound.drop('ok'); render(true); look(s); if (complete(cur)) later(500, () => cheer('end')); } })); if (s.z) e.append(s.z); p.append(e, q < l.length - 1 ? ' ' : ''); }
    text.append(...ask('Tell the story again.', 'Расскажи ещё раз: поставь глаголы в нужную форму.'), h('div', 'sheet', p), ru(ruAll(l)));
  },
  yours() {
    const L = h('div', 'starts', YOURS.map(([t, r]) => h('div', '', [h('span', '', t.split('*').map((x, i) => i % 2 ? h('em', '', x) : x)), ru(r)]))), K = h('div', 'ticks', CHECK.map(([t, r], k) => { const b = h('div', 'tick', [h('span', '', t), ru(r, 'span')], { on: S.ticks.has(k), tap: () => { const v = !S.ticks.has(k); v ? S.ticks.add(k) : S.ticks.delete(k); b.setAttribute('aria-pressed', v); Sound.drop('tap'); if (S.ticks.size === CHECK.length) cheer('end'); } }); return b; }));
    text.append(...ask('Now you! Write about your picture.', 'А теперь ты! Напиши о своей фотографии.'), h('div', 'sheet', L), K, pill('Make another party', () => go(0), 0));
  },
};
const look = s => { say(s.id); fly(s.g === 'end' ? 'wide' : camOf(s.g, S.acts[s.g]), 1.5); };

/* ---------- a step: choose → the person comes and does it → make the sentence ---------- */
function party() {
  const set = (k, v) => () => { if (S[k] === v) return; S[k] = v; S.done.party = false; S.at.party = null; Sound.drop('tap'); room(); fly(k === 'age' ? 'cake' : 'wide', 1.3); if (k === 'age') later(500, () => burst(W * (P.area[0] + P.area[2] / 2), H * (P.area[1] + P.area[3] * .5), 14)); shot = null; render(true); }, row = (k, L) => h('div', 'picks line3', L.map(([v, t, r]) => pickb(t, r, S[k] === v, set(k, v))));
  text.append(...ask(`It’s ${NAME}’s birthday!`, `У Насти день рождения!`), h('p', 'lab', 'How old is she today?'), ru('Сколько ей сегодня лет?'), row('age', AGES.map(a => [a, String(a)])), h('p', 'lab', 'Where is the party?'), ru('Где праздник?'), row('place', PLACES.map(([v, t, r]) => [v, t, r]))); rest('party');
}
/* who has come: a tap on a portrait, and the guest walks in and waves; one more tap, and the guest is gone */
function guests() {
  const L = h('div', 'guests', GUESTS.map(([g, t, r], k) => h('button', 'guest', [h('span', 'face', faces[k]), h('span', 'nm', t), ru(r, 'span')], { on: S.guests.has(g), tap: () => { const v = !S.guests.has(g); v ? S.guests.add(g) : S.guests.delete(g); if (S.guests.size) route(); S.open.clear(); shot = null; Sound.drop(v ? 'ok' : 'tap'); P.act(g, doing(g)); fly('wide', 1.2); if (v) later(650, () => cheer(g, 12)); render(true); } })));
  text.append(...ask('Who is at the party?', 'Кто на празднике?'), h('p', 'sub w', 'Choose three guests or more.'), ru('Выбери трёх гостей или больше.'), L);
}
function step(g) {
  const s = STEPS[g], n = NAME, L = h('div', 'picks'); s.A.forEach(a => L.append(pickb(a[1], a[2], S.acts[g] === a[0], () => { if (S.acts[g] === a[0]) return; S.acts[g] = a[0]; S.done[g] = false; S.at[g] = null; S.open.clear(); shot = null; Sound.drop('tap'); if (g === 'end') cheer('end'); else { P.act(g, a[0]); fly(camOf(g, a[0]), 1.2); } render(true); })));
  text.append(...ask(s.ask(n), s.askRu(NAME_RU)), L); rest(g);
}
function rest(g) { if (!chosen(g)) return; if (S.done[g]) { const l = para(); text.append(sheet(l, g), ru(ruAll(l.filter(x => x.g === g)).replace(/^, а /, '… а '))); } else tiles(g); }
function solved(g) { S.done[g] = true; render(true); fly('wide', 1.7); later(350, () => cheer(g)); if (Sound.has(solution(g, sure()).id)) say(solution(g, sure()).id); }

/* ---------- the sentence from words ---------- */
const flip = (els, fn) => { const a = els.map(e => e.getBoundingClientRect()); fn(); els.forEach((e, k) => { const b = e.getBoundingClientRect(), dx = a[k].left - b.left, dy = a[k].top - b.top; if ((dx || dy) && e.animate) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); };
const mixed = (a, id) => { let s = 7; for (const c of id) s = (s * 31 + c.charCodeAt(0)) | 0; const R = rnd(s), b = a.map(x => [R(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); return b[0] === a[0] ? [...b.slice(1), b[0]] : b; };
function tiles(g) {
  const c = solution(g, sure()), n = c.sol.length, row = h('div', 'row'), tray = h('div', 'tray'), slots = [], T = mixed([...c.sol, ...c.extra], c.id).map(t => ({ t, at: -1 })), all = T.map(o => o.el = h('button', 'tile', o.t)); let lock = false; if (c.lead) row.append(h('span', 'lead', c.lead));
  for (let k = 0; k < n; k++) { const s = h('span', 'slot'); slots.push(s); row.append(s); if (c.comma && c.comma.includes(k)) row.append(h('b', 'p', ',')); } row.append(h('b', 'p', '.')); for (const o of T) { o.cell = h('span', 'cell', o.el); o.el._tap = () => tapped(o); o.el.dataset.tap = o.el.dataset.drag = ''; tray.append(o.cell); } text.append(row, tray, ru(paragraph(sure(), q => q === g || (q === 'mum' && g === 'dad' && chosen('mum'))).slice(-1)[0].ru.replace(/^, а /, '… а '))); const fix = () => { for (const o of T) o.cell.style.width = o.el.getBoundingClientRect().width + 'px'; }; fix(); refix = () => { for (const o of T) o.cell.style.width = ''; const back = T.map(o => o.at); T.forEach(o => { if (o.at >= 0) o.cell.append(o.el); }); fix(); T.forEach((o, k) => { o.at = back[k]; }); show(); };
  const show = () => { for (const o of T) { const p = o.at < 0 ? o.cell : slots[o.at]; if (o.el.parentNode !== p) p.append(o.el); o.el.textContent = o.at === 0 && !c.lead ? cap(o.t) : o.t; } slots.forEach((s, k) => s.classList.toggle('full', T.some(o => o.at === k))); S.at[g] = T.map(o => o.at); }, by = k => T.find(o => o.at === k), move = f => { flip(all, () => { f(); show(); }); if (slots.every((_, k) => by(k))) { lock = true; later(420, check); } };
  function put(o, k) { move(() => { const p = by(k); if (p && p !== o) p.at = o.at; o.at = k; }); }
  function tapped(o) { if (lock) return; Sound.drop('tap'); if (o.at >= 0) move(() => { o.at = -1; }); else { const k = slots.findIndex((_, q) => !by(q)); if (k >= 0) put(o, k); } }
  function check() {
    const wrong = T.filter(o => o.at >= 0 && o.t !== c.sol[o.at]); if (wrong.length) { Sound.drop('no'); wrong.forEach(o => o.el.classList.add('bad')); later(RED + 60, () => { wrong.forEach(o => o.el.classList.remove('bad')); lock = false; move(() => wrong.forEach(o => { o.at = -1; })); }); return; }
    all.forEach((e, k) => T[k].at >= 0 && e.classList.add('good')); Sound.drop('ok'); later(750, () => solved(g));
  }
  const near = (x, y) => { let b = -1, d = 78 * U; slots.forEach((s, k) => { const r = s.getBoundingClientRect(), q = hypot(max(r.left - x, 0, x - r.right), max(r.top - y, 0, y - r.bottom)); if (q < d) { d = q; b = k; } }); return b; }, off = el => { el.classList.remove('lift'); el.style.transform = ''; slots.forEach(s => s.classList.remove('near')); }, of = el => T[all.indexOf(el)];
  game = { start(el) { if (!lock) el.classList.add('lift'); }, move(el, dx, dy, x, y) { if (lock) return; el.style.transform = `translate(${dx}px,${dy}px)`; const k = near(x, y); slots.forEach((s, q) => s.classList.toggle('near', q === k)); }, end(el, x, y) { if (lock) return off(el); const k = near(x, y), o = of(el), r = el.getBoundingClientRect(); off(el); if (k >= 0) { Sound.drop('tap'); put(o, k); } else if (o.at >= 0) move(() => { o.at = -1; }); const e = el.getBoundingClientRect(); el.animate && el.animate([{ transform: `translate(${r.left - e.left}px,${r.top - e.top}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' }); }, cancel: off };
  const old = S.at[g]; if (old && old.length === T.length) { T.forEach((o, k) => { o.at = old[k]; }); show(); if (slots.every((_, k) => by(k))) { lock = true; later(420, check); } }
}

/* ---------- pages ---------- */
let refix = null;
function render(same) { const n = same ? text.children.length : 0; text.textContent = ''; game = refix = null; text.classList.toggle('calm', !!same); PAGE[PAGES[cur].id](PAGES[cur]); if (same) [...text.children].forEach((e, k) => { if (k >= n) e.classList.add('new'); }); fit(); buttons(); }
/* a long page (with the translation, or on a small screen) gets slightly smaller letters */
function fit() { const lim = $('#bPen').getBoundingClientRect().top - 6; let k = 1; for (;;) { text.style.setProperty('--u', U * k + 'px'); let b = 0; for (const e of text.children) b = max(b, e.offsetHeight + e.offsetTop); const over = getComputedStyle(text).justifyContent === 'center' ? text.scrollHeight > text.clientHeight + 2 : text.offsetTop + b > lim; if (!over || k < .60) break; k *= .965; } if (refix && k !== fit.k) refix(); fit.k = k; }
function buttons() { $('#bBack').disabled = cur <= 0; $('#bNext').disabled = cur >= N - 1; $('#bNext').classList.toggle('ring', cur > 0 && cur < N - 1 && complete(cur)); const q = $('#prog'); if (q.children.length !== N - 1) q.replaceChildren(...PAGES.slice(1).map(() => h('i'))); [...q.children].forEach((e, k) => { e.classList.toggle('on', k < cur - 1); e.classList.toggle('cur', k === cur - 1); }); $('#num').textContent = cur ? `${cur} / ${N - 1}` : ''; q.setAttribute('aria-valuemax', N - 1); q.setAttribute('aria-valuenow', cur); }
function go(i, t = 1.3) {
  if (i < 0 || i >= N || !P) return; const from = cur; tok++; Sound.hush(); $('#big').classList.remove('on'); body.classList.remove('tr'); $('#bRu').setAttribute('aria-pressed', false); if (i === 0) { fresh(); Input.eraseAll(); pen(false); }
  cur = i; if (i > at('end') && !GROUPS.some(g => S.acts[g])) { Object.assign(S, { guests: new Set(with_()), age: S.age || DEF.age, place: S.place || DEF.place, acts: { ...DEF.acts } }); for (const g of ORDER) S.done[g] = true; } if (i === at('retell') && from < i) S.open.clear();
  text.classList.add('out'); game = null; const cheese = PAGES[i].id === 'photo' && !shot && t > 0; setView(cheese ? 'play' : VIEW[PAGES[i].id] || 'col'); people(!t || (i === 0 && !from)); Input.page(keyOf(PAGES[i])); buttons(); fly(camAt(i), cheese ? 1.5 : t);
  if (cheese) { later(1500, () => $('#big').classList.add('on')); later(2700, () => { shot = P.snap(1280, 800); if (!calmMotion) P.flash(1); Sound.drop('tap'); }); later(3300, () => { setView('album'); render(); text.classList.remove('out'); }); return; }
  later(t ? 230 : 0, () => { if (PAGES[i].id === 'photo' && !shot) shot = P.snap(1280, 800); render(); text.classList.remove('out'); });
}
function pen(v) { Input.pen(v); $('#bPen').setAttribute('aria-pressed', v); }
const fullscreen = () => { const d = document, e = d.documentElement, r = (d.fullscreenElement || d.webkitFullscreenElement) ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (r && r.catch) r.catch(() => { }); };
const play = () => { if (Sound.busy) Sound.hush(); else Sound.say(para().map(s => s.id), mark); };
const ACT = { ru() { const v = !body.classList.contains('tr'); body.classList.toggle('tr', v); $('#bRu').setAttribute('aria-pressed', v); fit(); }, full: fullscreen, play, pen: () => pen(!Input.penOn), erase: () => Input.erase(), back: () => go(cur - 1), next: () => go(cur + 1) };
Input.onTap = (el, x, y) => { if (el.disabled || (text.classList.contains('out') && text.contains(el))) return; Sound.unlock(); if (el._tap) el._tap(x, y); else ACT[el.dataset.tap] && ACT[el.dataset.tap](); };
Input.onInk = v => { $('#bErase').hidden = !v; }; Input.onSwipe = d => { if (cur > 0 && view !== 'play' && !(d < 0 && cur === 1)) go(cur + d); };
Input.drag = { start: e => game && game.start(e), move: (...a) => game && game.move(...a), end: (...a) => game && game.end(...a), cancel: e => game && game.cancel(e) };
addEventListener('keydown', e => { const k = e.key, b = document.activeElement; if (e.metaKey || e.ctrlKey || e.altKey) return; if ((k === 'Enter' || k === ' ') && b && b !== body && b.dataset.tap !== undefined) { if (b.tagName !== 'BUTTON') { e.preventDefault(); b._tap && b._tap(0, 0); } return; } if (cur === 0) { if (['ArrowRight', ' ', 'Enter', 'PageDown'].includes(k) && P) { e.preventDefault(); go(1); } return; } const m = { ArrowRight: cur + 1, PageDown: cur + 1, ArrowLeft: cur - 1, PageUp: cur - 1, Home: 0, End: N - 1 }[k]; if (m !== undefined) { e.preventDefault(); go(m); } });

/* ---------- size, frames ---------- */
function size() { W = innerWidth; H = innerHeight; port = H > W; U = port ? max(.5, min(2, W / 760, H / 1090)) : max(.44, min(2.2, W / 1180, H / 820)); document.documentElement.style.setProperty('--u', U + 'px'); setView(view); const d = devicePixelRatio || 1; fxC.width = W * min(2, d); fxC.height = H * min(2, d); g2.setTransform(min(2, d), 0, 0, min(2, d), 0, 0); if (P) P.size(W, H, max(.45, min(1.7, d, Math.sqrt(2350000 / (W * H))) * Q)); Input.size(W, H); }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const w = W, hh = H; size(); if (view !== 'play' && (w !== W || hh !== H)) render(true); }, 120); });
let lastT = 0, acc = 0, cnt = 0, warm = 0;
function frame(t) { requestAnimationFrame(frame); if (document.hidden) { lastT = t; return; } const raw = t - lastT; lastT = t; const dt = min(.05, raw / 1000); P.update(dt); P.draw(); confetti(dt); if (++warm > 30 && raw < 400) { acc += raw; if (++cnt === 36) { if (acc / cnt > 44 && Q > .55) { Q *= .84; size(); } acc = cnt = 0; } } }
/* no 3D on this device: the task, one paragraph and the plan as plain text */
function plain() { body.innerHTML = `<div id="plain"><h2>The Birthday Picture</h2><p>${INSTR}</p>${PLAN.map(p => `<p><b>${p[0]}</b> ${p[2]}</p>`).join('')}<h2>${NAME}’s Big Day</h2><p>${full(paragraph(DEF, () => true))}</p></div>`; }
function boot() {
  const B = {}; for (const k in window.BP.B) { const b = atob(window.BP.B[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); B[k] = unpack(inflateSync(u)); } window.BP.B = null;
  P = new Party($('#gl'), B); if (calmMotion) P.drift = 0; P.onflash = () => { if (!calmMotion && P.camName === 'photoMum') P.flash(.16); }; const F = P.portraits(FACES), n = F.length; F.forEach((c, k) => faces.push(c)); size(); people(1); fly('cover', 0); P.fly('cover', 0); P.update(.016); P.draw(); $('#bStart').disabled = false; body.classList.add('ready'); lastT = performance.now(); requestAnimationFrame(frame); const m = /^#(\d+)$/.exec(location.hash); if (m && +m[1] < N && +m[1]) go(+m[1], 0);
}
fresh(); size(); render(); $('#bPlay').hidden = !Sound.any; if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('#bFull').hidden = true; window.__bp = { act: k => ACT[k](), get P() { return P; }, go, get S() { return S; }, get cur() { return cur; }, Input, Sound, route, solution: g => solution(g, sure()), get PAGES() { return PAGES; }, get text() { return full(para()); } };
(document.fonts ? Promise.all([document.fonts.load('900 40px Nunito'), document.fonts.ready]) : Promise.resolve()).then(() => requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { console.error(e); plain(); } }, 30)));
