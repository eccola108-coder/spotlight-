/* The lesson: a gingerbread house with twelve numbered windows, six games and a letter to Santa. */
import gsap from 'gsap';
import { House } from './house.js';
import { FlatHouse } from './flat.js';
import { WORDS, W, ELVES, RULES, PAIRS, RECIPE, MEN, LANDS, LETTER, PLACE } from './data.js';
import { redInk } from '../../new-year/src/ink.js';
import { listen, tap, soft, dragger, tool } from '../../new-year/src/input.js';
import { snd, wake } from '../../new-year/src/sound.js';
import PICS from 'virtual:thumbs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const mark = s => s.replace(/\*(.+?)\*/g, '<em>$1</em>'), wait = (s, f) => gsap.delayedCall(s, f);
const frame = $('#frame'), stage = $('#stage'), body = document.body, bNext = $('#bNext'), arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>';
let house, port = false, K = 1, cur = -1, S = null, root = null, busyTill = 0;
const later = new Set(), soon = (s, f) => { const c = wait(s, () => { later.delete(c); f(); }); later.add(c); return c; };

/* ---------- what the child has done ---------- */
const blank = a => a.map(() => ({ done: 0, miss: 0 }));
const fresh = () => ({ open: {}, seen: {}, hub: false, elves: blank(ELVES), rules: blank(RULES), pairs: blank(PAIRS), food: [...RECIPE.map(() => ({ done: 0, miss: 0, said: 0, n: 0 })), { done: 0, miss: 0 }], lands: LANDS.map(() => ({ done: 0, miss: 0 })), letter: {}, sent: 0 });
let state = fresh();
const stars = () => [...state.elves, ...state.rules, ...state.pairs, ...state.food, ...state.lands].map(q => q.done && !q.miss);
const first = a => { const i = a.findIndex(q => !q.done); return i < 0 ? a.length - 1 : i; };

/* ---------- little things ---------- */
const ring = on => bNext.classList.toggle('ring', !!on);
function sparkle(e, n = 16) { const b = e.getBoundingClientRect ? e.getBoundingClientRect() : e, x = b.left + b.width / 2, y = b.top + b.height / 2, fx = $('#fx'); ['#c9807a', '#d9b06a', '#86ad9a', '#8fabc0', '#d3a5b0', '#a796b8'].forEach((c, k, a) => { for (let i = k; i < n; i += a.length) { const p = el('i'); p.style.background = c; fx.append(p); const q = Math.random() * Math.PI * 2, d = 50 + Math.random() * Math.min(150, b.width * .45); gsap.set(p, { left: x, top: y, rotation: Math.random() * 360 }); gsap.to(p, { x: Math.cos(q) * d * 1.3, y: Math.sin(q) * d * .8 - 30, rotation: '+=260', duration: .55, ease: 'power2.out' }); gsap.to(p, { y: '+=90', opacity: 0, duration: .8, delay: .5, ease: 'power1.in', onComplete: () => p.remove() }); } }); }
const shake = e => gsap.fromTo(e, { x: 0 }, { keyframes: { x: [0, -11, 10, -8, 6, -3, 0] }, duration: .5, ease: 'none', clearProps: 'transform' });
function wrong(e) { snd.bad(); e.classList.add('no'); shake(e); soon(.95, () => e.classList.remove('no')); }
const dots = (list, r) => `<div class="dots">${list.map((q, i) => `<i class="${q.done ? 'on' : ''} ${i === r ? 'me' : ''}"></i>`).join('')}</div>`;
const rise = (es, d = 0) => gsap.fromTo(es, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .07, delay: d, ease: 'power2.out', clearProps: 'transform' });
function fit(e, max, min = 56) { const c = getComputedStyle(e.parentElement), w = e.parentElement.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); let s = max; e.style.fontSize = s + 'px'; while (s > min && $$('span', e).some(q => q.offsetWidth > w)) { s -= 2; e.style.fontSize = s + 'px'; } }
/* a word one can tap or carry to its place; drop() says what happened: 1 = it fits, 0 = back home, -1 = wrong */
function carry(e, onTap, drop) { let sx, sy; const back = bad => gsap.to(e, { x: 0, y: 0, duration: .32, ease: 'power2.inOut', clearProps: 'transform', onComplete: () => { e.classList.remove('drag'); bad && wrong(e); } }); tap(e, () => onTap(e)); dragger(e, { start(x, y) { sx = x; sy = y; gsap.killTweensOf(e); snd.pick(); e.classList.add('drag'); }, move(x, y) { gsap.set(e, { x: (x - sx) / K, y: (y - sy) / K, scale: 1.04 }); }, cancel: () => back(), end(x, y) { const b = e.getBoundingClientRect(), r = drop(e, b.left + b.width / 2, b.top + b.height / 2, x, y); if (r === 1) e.classList.remove('drag'); else back(r < 0); } }); return e; }
/* the word flies into its gap */
function land(e, to, done) { const a = e.getBoundingClientRect(), b = to.getBoundingClientRect(), x = +gsap.getProperty(e, 'x') || 0, y = +gsap.getProperty(e, 'y') || 0; e.disabled = true; e.classList.add('drag'); gsap.to(e, { x: x + (b.left + b.width / 2 - a.left - a.width / 2) / K, y: y + (b.top + b.height / 2 - a.top - a.height / 2) / K, scale: .9, duration: .34, ease: 'power2.inOut', onComplete: () => { e.style.visibility = 'hidden'; e.classList.remove('drag'); done(); } }); }

/* the Russian translation is not on the slide at once: one small button opens it */
const rus = t => `<div class="rus"><p class="ru">${t}</p><button>Перевод</button></div>`;
const setRu = r => tap($('.rus button', r), b => { if (b.disabled) return; snd.tap(); b.disabled = true; r.classList.add('open'); gsap.fromTo($$('.ru,.tr', r), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .12, ease: 'power2.out', overwrite: true, clearProps: 'transform' }); });

/* ---------- the cover, the house ---------- */
const at = n => SL.findIndex(s => s.name === n);
const lively = on => { house.flakes = on ? 1 : 0; house.party = house.ride = on; };
const cover = { name: 'cover', sky: true, bare: true, spot: 'cover', build(r) { r.classList.add('cover'); r.innerHTML = `<div class="slot"></div><div class="side"><h1>The Christmas <i>House</i></h1><p>Open 12 magic windows!</p><button class="go">Start ${arrow}</button></div>`; tap($('.go', r), () => snd.press(() => go(cur + 1))); rise([$('h1', r), $('p', r), $('.go', r)], .2); }, enter() { house.leave(); house.mood('dusk', 1); lively(1); }, again() { snd.shake(); go(1); } };

const advent = { name: 'house', title: 'The house', sky: true, spot: 'all', build(r) { r.classList.add('all'); r.innerHTML = '<div class="slot"></div><div class="side"><h1></h1><p class="cnt"></p></div>'; },
  enter() { house.leave(); house.mood('dusk', 1); lively(1); const n = Object.keys(state.open).length, all = n === 12; $('h1', root).innerHTML = all ? 'All the windows are <i>open!</i>' : 'Choose a <i>window!</i>'; $('.cnt', root).innerHTML = `<b>${n}</b> / 12`; rise([$('h1', root), $('.cnt', root)], .25); if (this.nextOne() === SL.length - 1) ring(true); },
  arrived() { this.hits(); }, resized() { this.hits(); },
  /* the windows, the two big windows below and the door can be tapped */
  hits() { $$('.hit', root).forEach(e => e.remove()); const L = [...WORDS.map(w => ['w' + w.n, w.id, `Window ${w.n}`]), ['g1', 'elves', 'Game: elves'], ['g2', 'rules', 'Game: rules'], ['door', 'kitchen', 'Game: kitchen']], f = frame.getBoundingClientRect(); L.forEach(([spot, name, lab]) => { const b = house.rect(spot), e = el('button', 'hit'); e.setAttribute('aria-label', lab); e.dataset.w = spot; e.style.cssText = `left:${(b.x - f.left) / K - 8}px;top:${(b.y - f.top) / K - 8}px;width:${b.w / K + 16}px;height:${b.h / K + 16}px`; root.append(tap(e, () => page(() => { snd.tap(); state.hub = true; go(at(name)); }))); }); },
  nextOne() { const i = SL.findIndex((s, k) => k > 1 && !state.seen[k]); return i < 0 ? SL.length - 1 : i; }, next() { go(this.nextOne(), 1); return true; } };

/* ---------- a window with a word ---------- */
const lines = s => { const i = s.lastIndexOf(' '); return port || i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)]; };
const talk = '<svg viewBox="0 0 24 24"><path d="M5 5.2h14a1.8 1.8 0 0 1 1.8 1.8v7.6a1.8 1.8 0 0 1-1.8 1.8h-6.4L8 20.2v-3.8H5a1.8 1.8 0 0 1-1.8-1.8V7A1.8 1.8 0 0 1 5 5.2z"/></svg>';
const word = w => ({ name: w.id, title: w.en, spot: 'w' + w.n, build(r) {
  r.classList.add('wordy'); r.style.setProperty('--c', `var(--${w.c})`);
  r.innerHTML = `<div class="slot"></div><div class="side card"><h2 class="word">${lines(w.en).map(p => `<span>${[...p].map(c => `<b>${c}</b>`).join('')}</span>`).join('<br>')}</h2><p class="ipa">[${w.ipa}]</p>${rus(w.ru)}<div class="rule"></div><p class="sen">${mark(w.s)}</p><p class="tr">${w.t}</p><div class="talk">${talk}<p>${w.q}</p></div></div>`;
  setRu($('.side', r)); soft($('.word', r), () => this.speak(1)); if (snd.recorded('s_' + w.id)) soft($('.sen', r), () => this.line('s_' + w.id)); if (w.a || snd.recorded('q_' + w.id)) soft($('.talk', r), () => this.ask()); this.turn = 0; fit($('.word', r), 112); gsap.fromTo($('.card', r), { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: .6, delay: .55, ease: 'power2.out', clearProps: 'transform' }); },
  enter() { lively(0); house.fold('w' + w.n); const q = house.put(w.id, 0); house.mood(q.mood, 1.2); }, arrived() { this.show(); },
  show() { state.open[w.id] = 1; snd.shake(); house.open('w' + w.n, 1.1); const c = house.cur; soon(.55, () => c && c.tl.play(0)); gsap.fromTo($$('.word b', root), { opacity: .001, y: -30, rotation: () => Math.random() * 24 - 12 }, { opacity: 1, y: 0, rotation: 0, duration: .5, stagger: .035, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }); this.after(); },
  again() { if (house.ft) return; snd.shake(); house.replay(); this.after(); },
  /* the bells first, then Santa says the word and, if it is recorded, the sentence; the letters nod along */
  after() { this.t && this.t.kill(); this.t = soon(1.3, () => this.speak()); },
  line(id) { this.t && this.t.kill(); return snd.say(id); },
  /* a tap on the question: the question itself (if it is recorded), the next tap – the answer */
  ask() { const p = $('.talk p', root), q = snd.recorded('q_' + w.id) && !(w.a && this.turn++ % 2); if (this.line((q ? 'q_' : 'a_') + w.id) || !q) { if (!q && !$('.ans', p)) { p.insertAdjacentHTML('beforeend', `<span class="ans">${w.a}</span>`); gsap.from($('.ans', p), { opacity: 0, y: 8, duration: .4, ease: 'power2.out', clearProps: 'transform' }); } } },
  speak(one) { this.t && this.t.kill(); const d = snd.say(w.id), b = $$('.word b', root); if (d) gsap.fromTo(b, { y: 0 }, { keyframes: { y: [0, -12, 0] }, duration: .42, ease: 'sine.inOut', stagger: Math.min(.09, d * .55 / b.length), overwrite: 'auto', clearProps: 'transform' }); if (d && !one && snd.recorded('s_' + w.id)) this.t = soon(d + .9, () => snd.say('s_' + w.id)); } });

/* ---------- games with rounds: the picture changes behind a blind or in the snow ---------- */
const rounds = o => ({ ...o, rounds: () => o.list().length,
  enter(dir) { lively(0); this.r = dir < 0 && first(this.list()) === this.rounds() - 1 && this.list()[this.rounds() - 1].done ? this.rounds() - 1 : first(this.list()); house.blindDown(this.spot); house.put(this.scene(this.r), 0); house.mood(house.cur.mood, 1.2); this.draw(); rise($$('.side>*', root), .5); }, arrived() { this.start(); },
  start() { const c = house.cur; house.open(this.spot, 1); c && c.tl.play(0); if (!this.solo) snd.shake(); }, again() { if (house.ft) return; const q = this.list()[this.r]; house.replay(); if (q.done) soon(1.2, () => this.finish()); },
  /* after the right answer: the little scene goes on */
  finish() { const c = house.cur; if (!c || !c.act) return; if (c.loop != null) return void c.act.play(0); const d = c.tl.duration(); c.tl.pause(); gsap.to(c.tl, { time: d, duration: Math.min(.3, (d - c.tl.time()) * .2 + .01), ease: 'none', onComplete: () => house.cur === c && c.act.play(0) }); },
  turn(k) { clearSoon(); snd.hush(); this.r += k; ink.clear(); const id = this.scene(this.r); this.draw(); rise($$('.side>*', root)); if (this.blind) { house.shut(this.spot, .3); soon(.34, () => { house.put(id, 0); house.open(this.spot, .8); house.cur.tl.play(0); }); } else { house.put(id, 0); house.cur.tl.play(0); } return true; },
  next() { return this.r < this.rounds() - 1 && this.turn(1); }, prev() { return this.r > 0 && this.turn(-1); } });

/* I. What is the elf doing? */
const elves = rounds({ name: 'elves', title: 'Santa’s workshop', pic: 'e_wrap', game: 1, spot: 'g1', blind: 1, list: () => state.elves, scene: i => 'e_' + ELVES[i].id, build(r) { r.classList.add('bay'); r.style.setProperty('--c', 'var(--pine)'); r.innerHTML = '<div class="slot"></div><div class="side card"></div>'; },
  draw() { const E = ELVES[this.r], q = state.elves[this.r], s = $('.side', root); ring(q.done); s.innerHTML = `<h2 class="h">What is the elf doing?</h2><div class="opts ${q.done ? 'done' : ''}"></div>${dots(state.elves, this.r)}`; E.o.forEach((t, i) => { const b = el('button', 'opt' + (q.done && i === E.a ? ' ok' : ''), t); $('.opts', s).append(tap(b, () => this.pick(b, i))); }); },
  pick(b, i) { const q = state.elves[this.r], v = 'e_' + ELVES[this.r].id; if (q.done && i === ELVES[this.r].a) return snd.say(v); if (q.done || house.ft) return; if (snd.recorded(v) && i === ELVES[this.r].a) soon(.9, () => snd.say(v)); if (i !== ELVES[this.r].a) { q.miss = 1; return wrong(b); } q.done = 1; snd.good(); b.classList.add('ok'); $('.opts', root).classList.add('done'); sparkle(b); $('.dots', root).outerHTML = dots(state.elves, this.r); this.finish(); ring(true); } });

/* II. must or mustn’t */
const rules = rounds({ name: 'rules', title: 'Santa’s rules', pic: 'r_open', game: 1, spot: 'g2', blind: 1, list: () => state.rules, scene: i => 'r_' + RULES[i].id, build(r) { r.classList.add('bay', 'rul'); r.style.setProperty('--c', 'var(--berry)'); r.innerHTML = '<div class="slot"></div><div class="side card"></div>'; },
  draw() { const R = RULES[this.r], q = state.rules[this.r], s = $('.side', root); ring(q.done); s.innerHTML = `<h2 class="h">Santa’s rules</h2><p class="q">You <em class="${q.done ? '' : 'hole'}">${q.done ? this.w(R.m) : ''}</em> ${R.t}</p><div class="opts two ${q.done ? 'done' : ''}"></div>${dots(state.rules, this.r)}`; [1, 0].forEach(m => { const b = el('button', 'opt big' + (q.done && m === R.m ? ' ok' : ''), this.w(m)); $('.opts', s).append(tap(b, () => this.pick(b, m))); }); },
  w: m => m ? 'must' : 'mustn’t', pick(b, m) { const q = state.rules[this.r], R = RULES[this.r]; if (q.done || house.ft) return; if (m !== R.m) { q.miss = 1; return wrong(b); } q.done = 1; snd.good(); b.classList.add('ok'); $('.opts', root).classList.add('done'); const h = $('.hole', root); h.classList.remove('hole'); h.textContent = this.w(m); gsap.from(h, { scale: .6, duration: .4, ease: 'back.out(2.4)' }); $('.dots', root).outerHTML = dots(state.rules, this.r); this.finish(); ring(true); } });

/* III. two things side by side */
const pairs = rounds({ name: 'pairs', title: 'Bigger or smaller?', pic: 'c_tree', game: 1, spot: 'g3', solo: 1, list: () => state.pairs, scene: i => 'c_' + PAIRS[i].id, build(r) { r.classList.add('yard'); r.style.setProperty('--c', 'var(--blue)'); r.innerHTML = '<div class="slot"></div><div class="side card"></div>'; },
  draw() { const P = PAIRS[this.r], q = state.pairs[this.r], s = $('.side', root); ring(q.done); s.innerHTML = `<p class="q">${P.s.replace('___', q.done ? `<em>${P.a}</em>` : '<em class="hole"></em>')}</p><div class="opts ${q.done ? 'done' : ''}"></div>${dots(state.pairs, this.r)}`; P.o.forEach(t => { const b = el('button', 'opt tag' + (q.done && t === P.a ? ' ok' : ''), t); b.dataset.w = t; $('.opts', s).append(carry(b, () => this.pick(b, t), (e, x, y) => this.drop(b, t, x, y))); if (q.done) b.disabled = true; }); },
  drop(b, t, x, y) { const h = $('.hole', root); if (!h || state.pairs[this.r].done) return 0; const a = h.getBoundingClientRect(); if (Math.hypot(a.left + a.width / 2 - x, (a.top + a.height / 2 - y) * 1.3) > 190 * K) return 0; if (t !== PAIRS[this.r].a) { state.pairs[this.r].miss = 1; return -1; } this.yes(b, t); return 1; },
  pick(b, t) { const q = state.pairs[this.r]; if (q.done || house.ft) return; if (t !== PAIRS[this.r].a) { q.miss = 1; return wrong(b); } this.yes(b, t); },
  yes(b, t) { const q = state.pairs[this.r], h = $('.hole', root), r = this.r; q.done = 1; land(b, h, () => { if (S !== this || this.r !== r) return; h.classList.remove('hole'); h.textContent = t; snd.good(); sparkle(h, 12); $('.opts', root).classList.add('done'); $('.dots', root).outerHTML = dots(state.pairs, r); this.finish(); ring(true); }); } });

/* IV. the Christmas kitchen: much or many, then count the things into the bowl */
const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
const kitchen = { name: 'kitchen', title: 'Christmas kitchen', pic: 'kitchen', game: 1, spot: 'g4', list: () => state.food, build(r) { r.classList.add('kit'); r.style.setProperty('--c', 'var(--clay)'); r.innerHTML = '<div class="slot"></div><div class="side card"></div>'; },
  before: i => Math.min(9, RECIPE.slice(0, i).reduce((a, q, k) => a + (state.food[k].n || 0), 0)),
  enter(dir) { lively(0); this.r = first(state.food); if (dir < 0 && state.food[6].done) this.r = 6; const c = house.put('kitchen', 0); house.mood(c.mood, 1.4); this.stage(true); this.draw(); rise($$('.side>*', root), .9); }, arrived() { house.cur && house.cur.tl.play(0); this.hits(); }, resized() { this.hits(); },
  stage(now) { const c = house.cur, q = state.food[this.r], R = RECIPE[this.r]; if (!c.show) return; if (!R) return void c.oven(now && q.done); c.show(R.id, q.n); c.level(this.before(this.r) + q.n); },
  draw() { const R = RECIPE[this.r], q = state.food[this.r], s = $('.side', root); ring(q.done);
    if (!R) { s.innerHTML = `<p class="q">${MEN.q}</p><div class="opts ${q.done ? 'done' : ''}"></div>${dots(state.food, this.r)}`; MEN.o.forEach((t, i) => { const b = el('button', 'opt big' + (q.done && i === MEN.a ? ' ok' : ''), t); $('.opts', s).append(tap(b, () => { if (q.done || house.ft) return; if (i !== MEN.a) { q.miss = 1; return wrong(b); } q.done = 1; snd.win(); b.classList.add('ok'); $('.opts', s).classList.add('done'); $('.dots', s).outerHTML = dots(state.food, this.r); sparkle(b, 26); ring(true); })); }); return; }
    s.innerHTML = `<p class="q">How <em class="${q.said ? '' : 'hole'}">${q.said ? this.w(R.much) : ''}</em> ${R.en} do we need?</p>${q.said ? `<p class="say">${R.r}</p><div class="count">${NUM.slice(1, R.n + 1).map((_, i) => `<i class="${i < q.n ? 'on' : ''}">${i + 1}</i>`).join('')}</div>` : '<div class="opts two"></div>'}${dots(state.food, this.r)}`;
    if (!q.said) [1, 0].forEach(m => { const b = el('button', 'opt big', this.w(m)); $('.opts', s).append(tap(b, () => { if (house.ft) return; if (m !== R.much) { q.miss = 1; return wrong(b); } q.said = 1; snd.good(); b.classList.add('ok'); const h = $('.hole', s); h.classList.remove('hole'); h.textContent = this.w(m); soon(.7, () => { this.draw(); rise([$('.say', s), $('.count', s)]); this.hits(); }); })); }); },
  w: m => m ? 'much' : 'many',
  /* the food on the tray can be tapped as soon as the question is right */
  hits() { $$('.hit', root).forEach(e => e.remove()); const R = RECIPE[this.r], q = state.food[this.r], c = house.cur; if (!R || !q.said || q.done || !c || !c.item || house.ft) return; const f = frame.getBoundingClientRect(); c.item(R.id).forEach((o, i) => { if (o.used || i < q.n && !o.visible) return; const p = house.local('g4', o.home[0], o.home[1] + .09, o.home[2]), e = el('button', 'hit it'); e.setAttribute('aria-label', R.en + ' ' + (i + 1)); const z = R.n > 3 ? 104 : 140; e.style.cssText = `left:${(p[0] - f.left) / K - z / 2}px;top:${(p[1] - f.top) / K - z / 2}px;width:${z}px;height:${z}px`; root.append(tap(e, () => { e.remove(); this.pour(i); })); }); },
  pour(i) { const R = RECIPE[this.r], q = state.food[this.r], n = ++q.n; house.cur.add(R.id, i); soon(.5, () => { snd.fit(); const d = $$('.count i', root)[n - 1]; if (d) { d.classList.add('on'); gsap.fromTo(d, { scale: 1.45 }, { scale: 1, duration: .45, ease: 'back.out(2)', clearProps: 'transform' }); } }); if (n < R.n) return; q.done = 1; soon(.75, () => { snd.good(); sparkle($('.count', root)); $('.dots', root).outerHTML = dots(state.food, this.r); ring(true); }); },
  again() { house.replay(); }, turn(k) { clearSoon(); $$('.hit', root).forEach(e => e.remove()); const q = state.food[this.r], R = RECIPE[this.r]; if (R && q.said && !q.done) q.n = 0; this.r += k; ink.clear(); this.stage(k < 0); this.draw(); rise($$('.side>*', root), this.r === 6 && !state.food[6].done ? 2.4 : 0); this.hits(); return true; }, next() { return this.r < 6 && this.turn(1); }, prev() { return this.r > 0 && this.turn(-1); } };

/* V. Christmas in Britain, New Year in Russia */
const lands = { name: 'lands', title: 'Britain and Russia', pic: 'countries', game: 1, spot: 'g5', list: () => state.lands, build(r) { r.classList.add('lands'); r.style.setProperty('--c', 'var(--plum)'); r.innerHTML = '<div class="slot"></div><button class="isle uk"><b>Christmas in Britain</b></button><button class="isle ru"><b>New Year in Russia</b></button><div class="pool"></div>'; tap($('.uk', r), () => this.put(1)); tap($('.ru', r), () => this.put(0)); },
  enter() { lively(0); const c = house.put('countries', 0); house.mood(c.mood, 1.4); c.show && c.show(LANDS.filter((_, i) => state.lands[i].done).map(l => l.id)); this.sel = null; this.draw(); rise($$('.isle,.pool>*', root), .8); }, arrived() { house.cur && house.cur.tl.play(0); this.signs(); }, resized() { this.signs(); },
  signs() { const f = frame.getBoundingClientRect(); [['.uk', -1.02], ['.ru', 1.02]].forEach(([s, x]) => { const a = house.local('g5', x - .95, 1.72, 0), b = house.local('g5', x + .95, -.62, 0), e = $(s, root); e.style.cssText = `left:${(a[0] - f.left) / K}px;top:${(a[1] - f.top) / K}px;width:${(b[0] - a[0]) / K}px;height:${(b[1] - a[1]) / K}px`; }); },
  all: () => state.lands.every(q => q.done), draw() { const P = $('.pool', root); P.innerHTML = ''; ring(this.all()); if (this.all()) { P.classList.add('sum'); [1, 0].forEach(u => P.append(el('div', 'sumc', LANDS.filter(l => l.uk === u).map(l => `<span>${l.en}</span>`).join('')))); return; } P.classList.remove('sum'); LANDS.forEach((l, i) => { const b = el('button', 'chip', l.en); b.dataset.id = l.id; if (state.lands[i].done) b.style.visibility = 'hidden'; else carry(b, () => this.choose(b, i), (e, x, y) => this.drop(b, i, x, y)); P.append(b); }); },
  choose(b, i) { snd.pick(); const same = this.sel && this.sel.b === b; $$('.chip', root).forEach(c => c.classList.toggle('sel', c === b && !same)); this.sel = same ? null : { b, i }; $$('.isle', root).forEach(e => e.classList.toggle('ask', !!this.sel)); },
  put(uk) { const s = this.sel; if (!s) return; if (LANDS[s.i].uk !== uk) { state.lands[s.i].miss = 1; return wrong(s.b); } this.yes(s.b, s.i); },
  drop(b, i, x, y) { const e = $$('.isle', root).find(q => { const a = q.getBoundingClientRect(); return x > a.left && x < a.right && y > a.top && y < a.bottom + 30; }); if (!e) return 0; if (LANDS[i].uk !== +e.classList.contains('uk')) { state.lands[i].miss = 1; return -1; } this.yes(b, i); return 1; },
  yes(b, i) { const l = LANDS[i]; state.lands[i].done = 1; this.sel = null; $$('.isle', root).forEach(e => e.classList.remove('ask')); b.classList.remove('sel'); land(b, $(l.uk ? '.uk b' : '.ru b', root), () => { if (S !== this) return; snd.good(); house.cur && house.cur.pop && house.cur.pop(l.id); if (this.all()) soon(1, () => { snd.win(); this.draw(); rise($$('.sumc', root)); }); }); } };

/* VI. a letter to Santa */
const letter = { name: 'letter', title: 'A letter to Santa', pic: 'post', game: 1, spot: 'g6', build(r) { r.classList.add('let'); r.style.setProperty('--c', 'var(--berry)'); r.innerHTML = '<div class="slot"></div><div class="paper"></div><div class="pick"></div>'; },
  enter() { lively(0); const c = house.put('post', 0); house.mood(c.mood, 1.4); this.k = (LETTER.find(l => !state.letter[l.k]) || { k: null }).k; if (state.sent) { c.send && c.send(state.letter.like, true); this.reply(true); } else { this.draw(); rise([$('.paper', root), ...$$('.pick>*', root)], .8); } }, arrived() { house.cur && house.cur.tl.play(0); },
  say: l => (l.o.find(o => o[0] === state.letter[l.k]) || [0, ''])[1],
  draw() { const P = $('.paper', root), B = $('.pick', root), full = LETTER.every(l => state.letter[l.k]); P.innerHTML = `<p>Dear Santa,</p>${LETTER.map(l => `<p>${l.pre} <button class="gap ${state.letter[l.k] ? 'full' : ''} ${l.k === this.k ? 'me' : ''}" data-k="${l.k}">${this.say(l)}</button>${l.post === '.' || l.post[0] === ',' ? '' : ' '}${l.post}</p>`).join('')}<p class="love">Love, <i></i></p>`; $$('.gap', P).forEach(g => soft(g, () => { snd.tap(); this.k = g.dataset.k; this.draw(); }));
    B.innerHTML = ''; const l = LETTER.find(q => q.k === this.k); if (l) l.o.forEach(([id, t]) => { const b = el('button', 'chip' + (state.letter[l.k] === id ? ' on' : ''), t); b.dataset.id = id; B.append(tap(b, () => { state.letter[l.k] = id; snd.fit(); this.k = (LETTER.find(q => !state.letter[q.k]) || { k: null }).k; this.draw(); const g = $(`.gap[data-k=${l.k}]`, root); gsap.from(g, { scale: .8, duration: .35, ease: 'back.out(2.2)', clearProps: 'transform' }); rise($$('.pick>*', root)); })); }); B.classList.toggle('send', !l); B.dataset.n = l ? l.o.length : 1; if (!l && full) B.append(tap(el('button', 'go', `Send ${arrow}`), () => this.send())); },
  send() { if (state.sent || house.ft) return; state.sent = 1; const P = $('.paper', root), a = P.getBoundingClientRect(), t = house.local('g6', .55, .5, .8); ink.clear(); snd.tap(); gsap.to($('.pick', root), { opacity: 0, duration: .2 }); gsap.to(P, { x: (t[0] - a.left - a.width / 2) / K, y: (t[1] - a.top - a.height / 2) / K, scale: .16, rotation: -4, duration: .7, ease: 'power2.in', onComplete: () => { P.style.visibility = 'hidden'; if (S !== this) return; house.cur.send && house.cur.send(state.letter.like); soon(1.25, snd.fit); soon(2.3, snd.shake); soon(3.7, snd.win); soon(4.7, () => this.reply()); } }); },
  reply(now) { const P = $('.paper', root); P.className = 'paper reply'; P.style.cssText = ''; gsap.set(P, { clearProps: 'all' }); P.innerHTML = `<p class="ho">Ho, ho, ho!</p><p>Thank you for your letter!</p><p class="love">Love, <b>Santa</b></p>`; $('.pick', root).innerHTML = ''; soft($('.ho', P), () => snd.say('letter')); rise(P); ring(true); if (!now) soon(.3, () => snd.say('letter')); },
  again() { const c = house.cur; if (house.ft || !c) return; if (state.sent) { snd.shake(); state.sent = 0; ring(false); c.reset && c.reset(); root.remove(); const i = cur; cur = -1; S = null; root = null; go(i, 1, 0); } else c.tl.play(0); } };

const end = { name: 'end', sky: true, spot: 'end', build(r) { const st = stars(), n = st.filter(Boolean).length, star = '<path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/>'; r.classList.add('cover', 'end'); r.innerHTML = `<div class="slot"></div><div class="side"><h1>Merry Christmas <small>and a</small> <i>Happy New&nbsp;Year!</i></h1><div class="score"><div class="stars">${st.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${star}</svg>`).join('')}</div><span>${n} / ${st.length}</span></div><button class="go">Play again</button></div>`;
  tap($('.go', r), () => snd.press(() => { state = fresh(); house.closeAll(); go(0, -1); })); rise([$('h1', r), $('.score', r), $('.go', r)], .5); gsap.from($$('.stars svg', r), { scale: 0, duration: .4, stagger: .035, delay: 1.2, ease: 'back.out(2)', transformOrigin: '50% 50%' }); },
  enter() { house.leave(); house.mood('night', 1.4); lively(1); }, arrived() { snd.shake(); WORDS.forEach((w, i) => soon(.1 + i * .09, () => house.open('w' + w.n, .8))); soon(1.2, () => { house.fire(true); snd.win(); }); soon(2.7, () => snd.say('end')); }, leave() { house.fire(false); }, again() { snd.hush(); snd.shake(); soon(1.3, () => snd.say('end')); } };

const SL = [cover, advent, ...WORDS.slice(0, 4).map(word), elves, ...WORDS.slice(4, 8).map(word), rules, ...WORDS.slice(8).map(word), pairs, kitchen, lands, letter, end], HOME = 1;
const worldsOf = i => { const s = SL[i]; if (!s) return []; return W[s.name] ? [s.name] : s.scene ? s.list().map((_, k) => s.scene(k)) : { kitchen: ['kitchen'], lands: ['countries'], letter: ['post'] }[s.name] || []; };

/* ---------- moving between slides ---------- */
const clearSoon = () => { later.forEach(c => c.kill()); later.clear(); };
function go(i, dir = 1, time) {
  if (i < 0 || i >= SL.length || i === cur) return; const old = root, was = S; clearSoon(); snd.hush(); if (S && S.leave) S.leave(); ink.clear(); ring(false); cur = i; S = SL[i]; if (i > HOME) state.seen[i] = 1; if (old) { gsap.killTweensOf(old.querySelectorAll('*')); gsap.to(old, { opacity: 0, x: -34 * dir, duration: .25, ease: 'power1.in', onComplete: () => old.remove() }); $$('[data-t]', old).forEach(b => b.disabled = true); }
  root = el('section', 'sl' + (S.sky ? ' sky' : '')); frame.append(root); S.build(root); gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .35, delay: old ? .16 : 0 }); body.classList.toggle('cov', !!S.bare); S.enter(dir); house.rest(S.spot); place(time != null ? time : was ? (was.sky && S.sky ? 1 : 1.55) : 0);
  $('#bList span').textContent = `${i} / ${SL.length - 1}`; $('#bAgain').hidden = !S.again || S === cover; house.prepare(worldsOf(cur + 1), true);
}
/* a quick double tap turns one page, not two */
const page = f => { if (performance.now() < busyTill) return; f(); busyTill = performance.now() + 420; };
const inside = () => cur > HOME && cur < SL.length - 1;
const next = () => page(() => { if (S.next && S.next()) return; if (state.hub && inside()) return go(HOME, 1); if (cur < SL.length - 1) go(cur + 1, 1); }), prev = () => page(() => { if (S.prev && S.prev()) return; if (state.hub && inside() || S === end && state.hub) return go(HOME, -1); if (cur > 0) go(cur - 1, -1); });

/* ---------- sizes ---------- */
function layout() { const w = innerWidth, h = innerHeight, H = h - 76; port = w / H < 1; body.classList.toggle('port', port); const [fw, fh] = port ? [1000, 1400] : [1600, 1000]; K = Math.min(w / fw, H / fh); stage.style.transform = `scale(${K})`; stage.style.width = w / K + 'px'; stage.style.height = H / K + 'px'; frame.style.cssText = `width:${fw}px;height:${fh}px;left:${(w / K - fw) / 2}px;top:${Math.max(0, (H / K - fh) / 2)}px`; house && house.resize(w, h); ink.size(w, h); }
function place(d) { const s = $('.slot', root), f = frame.getBoundingClientRect(), me = S; house.go(S.spot, [f.left + s.offsetLeft * K, f.top + s.offsetTop * K, s.offsetWidth * K], d, () => { if (S !== me) return; house.clear(house.cur); if (me.arrived) soon(.02, () => me.arrived()); }); }
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const was = port; layout(); if (!S) return; if (was !== port) { const i = cur; root.remove(); root = null; cur = -1; if (S.leave) S.leave(); S = null; go(i, 1); } else if (!house.ft) { const s = $('.slot', root), f = frame.getBoundingClientRect(); house.go(S.spot, [f.left + s.offsetLeft * K, f.top + s.offsetTop * K, s.offsetWidth * K], 0); S.resized && S.resized(); } if (!$('#list').hidden) openList(); }, 120); });

/* ---------- red ink ---------- */
const ink = redInk($('#ink'), v => { $('#bWipe').hidden = !v; });

/* ---------- everything on one page, for the teacher ---------- */
function openList() { const L = $('#list'), w = innerWidth, h = innerHeight, [sw, sh] = port ? [980, 1420] : [1560, 960], k = Math.min((w - 24) / sw, (h - 24) / sh); L.innerHTML = ''; const s = el('div', '', `<header><span>Windows and games</span><button aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="grid"></div>`); s.id = 'sheet'; s.style.cssText = `width:${sw}px;height:${sh}px;left:${(w - sw * k) / 2}px;top:${(h - sh * k) / 2}px;transform:scale(${k})`; tap($('header button', s), close);
  SL.forEach((q, i) => { if (!q.title) return; const x = W[q.name], b = el('button', 'tile' + (q.game ? ' game' : '') + (i === cur ? ' me' : ''), `<span class="im"><img src="${PICS[x ? q.name : q.pic || 'house'] || ''}" alt="">${x ? `<i style="--c:var(--${x.c})">${x.n}</i>` : ''}</span><b>${q.title}</b>`); $('.grid', s).append(tap(b, () => snd.press(() => { close(); if (i !== cur) go(i, i > cur ? 1 : -1); }))); });
  L.append(s); L.hidden = false; gsap.fromTo(L, { opacity: 0 }, { opacity: 1, duration: .25 }); }
const close = () => { $('#list').hidden = true; };

/* ---------- touches: a finger on the picture plays the little scene again ---------- */
let lastTap = 0; const hooks = { wake, modal: () => !$('#list').hidden, ink, globe: { hit(x, y) { if (!S || !$('.slot', root)) return false; const b = $('.slot', root).getBoundingClientRect(); return x > b.left && x < b.right && y > b.top && y < b.bottom; }, wipes: () => false, down() {}, move() {}, up(x, y, still) { if (!still || !S.again || performance.now() - lastTap < 900 || S === end || S === letter || S === kitchen || S === advent) return; lastTap = performance.now(); S.again(); }, cancel() {} } };

async function start() {
  layout(); try { await Promise.race([Promise.all(["800 40px 'Shantell Sans'", "700 40px 'Shantell Sans'", "800 40px 'Nunito'", "700 40px 'Andika'"].map(f => document.fonts.load(f, 'aПˈ'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const low = (navigator.deviceMemory || 8) <= 3; try { house = new House($('#house'), { low, pics: PICS, place: PLACE }); } catch (e) { house = new FlatHouse($('#house'), PICS, PLACE); }
  listen(hooks); tap(bNext, () => snd.press(next)); tap($('#bBack'), () => snd.press(prev)); tap($('#bAgain'), () => S.again && S.again()); tap($('#bList'), () => { snd.tap(); openList(); }); tap($('#bPen'), () => { tool.pen = !tool.pen; $('#bPen').classList.toggle('on', tool.pen); snd.tap(); }); tap($('#bWipe'), () => { ink.clear(); snd.tap(); }); tap($('#list'), close);
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (!$('#list').hidden) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); wake(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); wake(); prev(); } });
  layout(); go(0); house.prepare(SL.flatMap((_, i) => worldsOf(i))); window.__deck = { go, next, prev, house, SL, get state() { return state; }, get cur() { return cur; }, get S() { return S; } }; document.documentElement.dataset.ready = '1';
}
start();
