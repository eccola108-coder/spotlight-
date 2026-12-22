import gsap from 'gsap';
import { Globe } from './globe.js';
import { FlatGlobe } from './flat.js';
import { Frost } from './frost.js';
import { WORLDS, YEAR } from './worlds.js';
import { WORDS, W, FROST, BULBS, QUIZ, MINE } from './data.js';
import { listen, tap, soft, dragger, tool } from './input.js';
import { snd, wake } from './sound.js';
import PICS from 'virtual:thumbs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const mark = s => s.replace(/\*(.+?)\*/g, '<em>$1</em>'), IPA = w => `[${w.ipa}]`, wait = (s, f) => gsap.delayedCall(s, f);
const frame = $('#frame'), stage = $('#stage'), body = document.body, bNext = $('#bNext'), arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>';
let globe, frost, port = false, K = 1, cur = -1, S = null, root = null, busyTill = 0;
const later = new Set(), soon = (s, f) => { const c = wait(s, () => { later.delete(c); f(); }); later.add(c); return c; };

/* ---------- what the child has done ---------- */
const fresh = () => ({ frost: FROST.map(() => ({ done: 0, miss: 0 })), bulbs: BULBS.map(() => ({ done: 0, miss: 0 })), quiz: QUIZ.map(() => ({ done: 0, miss: 0 })), mine: {} });
let state = fresh();
const stars = () => [...state.frost, ...state.bulbs, ...state.quiz].map(q => q.done && !q.miss);
const first = a => { const i = a.findIndex(q => !q.done); return i < 0 ? a.length - 1 : i; };

/* ---------- little things ---------- */
function ring(on) { bNext.classList.toggle('ring', !!on); }
function sparkle(e, n = 16) { const b = e.getBoundingClientRect ? e.getBoundingClientRect() : e, x = b.left + b.width / 2, y = b.top + b.height / 2, fx = $('#fx'); ['#c9807a', '#d9b06a', '#86ad9a', '#8fabc0', '#d3a5b0', '#a796b8'].forEach((c, k, a) => { for (let i = k; i < n; i += a.length) { const p = el('i'); p.style.background = c; fx.append(p); const q = Math.random() * Math.PI * 2, d = 50 + Math.random() * Math.min(150, b.width * .45); gsap.set(p, { left: x, top: y, rotation: Math.random() * 360 }); gsap.to(p, { x: Math.cos(q) * d * 1.3, y: Math.sin(q) * d * .8 - 30, rotation: '+=260', duration: .55, ease: 'power2.out' }); gsap.to(p, { y: '+=90', opacity: 0, duration: .8, delay: .5, ease: 'power1.in', onComplete: () => p.remove() }); } }); }
const shake = e => gsap.fromTo(e, { x: 0 }, { keyframes: { x: [0, -11, 10, -8, 6, -3, 0] }, duration: .5, ease: 'none' });
function wrong(e) { snd.bad(); e.classList.add('no'); shake(e); soon(.95, () => e.classList.remove('no')); }
function fit(e, max, min = 60) { let s = max; const w = e.parentElement.clientWidth; e.style.fontSize = s + 'px'; while (s > min && e.scrollWidth > w) { s -= 3; e.style.fontSize = s + 'px'; } }
const dots = (list, r) => `<div class="dots">${list.map((q, i) => `<i class="${q.done ? 'on' : ''} ${i === r ? 'me' : ''}"></i>`).join('')}</div>`;
const rise = (es, d = 0) => gsap.fromTo(es, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .08, delay: d, ease: 'power2.out', clearProps: 'transform' });

/* ---------- slides ---------- */
const cover = { theme: 'evening', name: 'cover', bare: true, build(r) {
  r.classList.add('cover'); r.innerHTML = `<div class="slot"></div><div class="side"><h1>Christmas <i>&amp;</i> New&nbsp;Year</h1><p>Holiday vocabulary</p><button class="go">Start ${arrow}</button></div>`; tap($('.go', r), () => snd.press(() => go(cur + 1))); rise([$('h1', r), $('p', r), $('.go', r)], .2); },
  enter() { globe.show('village', { plate: `Happy New Year ${YEAR}` }); globe.orbit(true); }, leave() { globe.orbit(false); } };

/* two words – two lines (in landscape) */
const lines = s => { const i = s.lastIndexOf(' '); return port || i < 0 || s.length < 12 ? [s] : [s.slice(0, i), s.slice(i + 1)]; };
const word = w => ({ theme: w.c, name: w.id, build(r) {
  r.classList.add('wordy'); r.style.setProperty('--c', `var(--${w.c})`);
  r.innerHTML = `<div class="slot"></div><div class="side"><h2 class="word">${lines(w.en).map(p => `<span>${[...p].map(c => `<b>${c}</b>`).join('')}</span>`).join('<br>')}</h2><p class="ipa">${IPA(w)}</p><p class="ru">${w.ru}</p><div class="rule"></div><p class="sen">${mark(w.s)}</p><p class="tr">${w.t}</p></div>`;
  soft($('.word', r), () => this.speak()); fit($('.word', r), 124); gsap.fromTo($$('.word b', r), { opacity: 0, y: -34, rotation: () => Math.random() * 24 - 12 }, { opacity: 1, y: 0, rotation: 0, duration: .55, stagger: .035, delay: .3, ease: 'back.out(1.8)', clearProps: 'transform' }); rise([$('.ipa', r), $('.ru', r), $('.rule', r), $('.sen', r), $('.tr', r)], .62); },
  enter() { globe.show(w.id, { plate: w.en }); this.after(); }, again() { snd.shake(); globe.replay(); this.after(); },
  /* the bells ring out first, then Santa says the word; the letters nod along */
  after() { this.t && this.t.kill(); this.t = soon(1.15, () => this.speak()); },
  speak() { this.t && this.t.kill(); const d = snd.say(w.id), b = $$('.word b', root); if (d) gsap.fromTo(b, { y: 0 }, { keyframes: { y: [0, -12, 0] }, duration: .42, ease: 'sine.inOut', stagger: Math.min(.09, d * .55 / b.length), overwrite: 'auto', clearProps: 'transform' }); } });

/* I. wipe the frozen glass, name the picture */
const frozen = { theme: 'blue', name: 'g1', game: 'Frozen glass', rounds: FROST.length, list: () => state.frost, build(r) {
  r.classList.add('fro'); r.style.setProperty('--c', 'var(--blue)'); r.innerHTML = `<div class="slot"></div><div class="side"><div class="txt"></div><div class="opts"></div><div class="dw"></div></div>`;
  WORDS.slice(0, 5).forEach(w => { const b = el('button', 'opt', w.en); b.dataset.id = w.id; $('.opts', r).append(tap(b, () => this.pick(b, w.id))); }); },
  enter(dir) { this.r = dir < 0 ? this.rounds - 1 : first(state.frost); this.round(true); },
  round(start) { const q = state.frost[this.r], id = FROST[this.r], w = W[id], r = root; ring(q.done); $('.opts', r).classList.toggle('done', !!q.done); $$('.opt', r).forEach(b => b.className = 'opt' + (q.done && b.dataset.id === id ? ' ok' : '')); $('.dw', r).innerHTML = dots(state.frost, this.r); this.text(q.done && w);
    if (q.done) { frost.melt(.2); globe.show(id, { plate: w.en, play: !!WORLDS_LOOP[id], at: 'end' }); return; }
    const freeze = () => { frost.grow().then(() => { if (S !== this) return; const c = globe.put(id, 'end'); globe.setPlate('?'); if (c.loop) c.tl.play(0); globe.jolt(.5); }); }; start && globe.flat !== true && !globe.cur ? globe.put(id, 'end') : 0; soon(start ? .85 : 0, freeze); snd.shake(); },
  text(w) { $('.txt', root).innerHTML = w ? `<p class="sen">${mark(w.s)}</p>` : `<h2 class="h">What’s in the globe?</h2><p class="hint">Сотри иней и выбери слово</p>`; },
  pick(b, id) { const q = state.frost[this.r]; if (q.done || !frost.wet && !globe.cur) return; if (id !== FROST[this.r]) { q.miss = 1; return wrong(b); } q.done = 1; snd.good(); b.classList.add('ok'); $('.opts', root).classList.add('done'); sparkle(b); frost.melt(); globe.setPlate(W[id].en); globe.jolt(.6); $('.dw', root).innerHTML = dots(state.frost, this.r); this.text(W[id]); rise($('.txt', root)); ring(true); },
  next() { if (this.r >= this.rounds - 1) return false; this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; this.r--; this.round(); return true; }, leave() { frost.melt(.25); } };

/* II. put the missing letters into the garland – and it lights up */
const garland = { theme: 'pine', name: 'g2', game: 'Light the garland', rounds: BULBS.length, list: () => state.bulbs, build(r) { r.classList.add('gar'); r.style.setProperty('--c', 'var(--pine)'); r.innerHTML = `<div class="slot"></div><div class="side"></div><div class="line"></div><div class="pool"></div>`; },
  enter(dir) { this.r = dir < 0 ? this.rounds - 1 : first(state.bulbs); this.round(); },
  round() { const B = BULBS[this.r], q = state.bulbs[this.r], w = W[B.id], r = root, L = $('.line', r), P = $('.pool', r), n = w.en.length, Lw = port ? 940 : 1480, pitch = Math.min(port ? 112 : 150, Lw * .97 / n), size = Math.min(pitch * .86, port ? 92 : 106), sag = port ? 34 : 44, y = x => 8 + sag * 4 * (x / Lw) * (1 - x / Lw); ring(q.done); this.fly = null;
    $('.side', r).innerHTML = `<p class="ru">${w.ru}</p><p class="ipa">${IPA(w)}</p><p class="sen ${q.done ? '' : 'ask'}">${q.done ? mark(w.s) : 'Собери слово и зажги гирлянду'}</p>${dots(state.bulbs, this.r)}`; let d = ''; for (let i = 0; i <= 30; i++) { const x = -90 + i / 30 * (Lw + 180); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y(x).toFixed(1)}`; } L.innerHTML = `<svg viewBox="0 0 ${Lw} 190" preserveAspectRatio="none"><path d="${d}"/></svg>`; P.innerHTML = '';
    this.b = [...w.en].map((c, i) => { const x = Lw / 2 + (i - (n - 1) / 2) * pitch, e = el('div', 'bulb', `<s></s><b>${c}</b>`), gap = B.gap[i] === '_' && !q.done; e.style.cssText = `--w:${size}px;left:${x}px;top:${y(x) - 4}px;--g:${['#ecc06a', '#e3a49b', '#93bfa8', '#9bb9d0'][i % 4]}`; if (gap) { e.classList.add('empty'); $('b', e).textContent = ''; } if (q.done) e.classList.add('lit'); L.append(e); return { e, c, gap }; });
    if (!q.done) { const miss = this.b.filter(b => b.gap).map(b => b.c); [...miss, ...B.x].sort().forEach(c => { const e = el('button', 'bulb', `<s></s><b>${c}</b>`); e.setAttribute('aria-label', c); tap(e, () => this.toNext(e, c)); dragger(e, this.drag(e, c)); P.append(e); }); rise([...P.children], .15); } gsap.from(L.querySelectorAll('.bulb'), { y: -26, opacity: 0, duration: .45, stagger: .03, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }); this.aim();
    globe.show(w.id, { plate: q.done ? w.en : '?' }); },
  aim() { const k = this.b.find(b => b.gap); this.b.forEach(b => b.e.classList.toggle('me', b === k)); return k; },
  toNext(e, c) { const k = this.aim(); if (!k || this.fly) return; if (k.c !== c) { state.bulbs[this.r].miss = 1; return wrong(e); } this.land(e, k); },
  land(e, k, from) { const a = from || e.getBoundingClientRect(), b = k.e.getBoundingClientRect(), g = from ? this.fly : this.ghost(e); this.fly = g; k.gap = false; const s = b.width / a.width; gsap.to(g, { left: b.left, top: b.top, scale: s, duration: from ? .2 : .42, ease: 'power2.inOut', onComplete: () => { g.remove(); this.fly = null; k.e.classList.remove('empty', 'me'); $('b', k.e).textContent = k.c; snd.fit(); gsap.fromTo(k.e, { scale: 1.14 }, { scale: 1, duration: .35, ease: 'back.out(2)', clearProps: 'transform' }); if (!this.aim()) this.win(); } }); },
  ghost(e) { const a = e.getBoundingClientRect(), g = e.cloneNode(true); g.classList.remove('press', 'no'); g.removeAttribute('data-t'); g.classList.add('fly'); g.style.cssText = `--w:${a.width}px;left:${a.left}px;top:${a.top}px;transform-origin:0 0`; body.append(g); e.classList.add('used'); e.disabled = true; return g; },
  drag(e, c) { let dx, dy, g; const back = (bad) => { const a = e.getBoundingClientRect(), f = g; gsap.to(f, { left: a.left, top: a.top, duration: .35, ease: 'power2.inOut', onComplete: () => { f.remove(); this.fly = null; e.classList.remove('used'); e.disabled = false; bad && wrong(e); } }); };
    return { start: (x, y) => { if (this.fly) { g = null; return; } const a = e.getBoundingClientRect(); dx = x - a.left; dy = y - a.top; snd.pick(); g = this.fly = this.ghost(e); gsap.to(g, { scale: 1.08, duration: .15 }); }, move: (x, y) => { if (g) { g.style.left = x - dx + 'px'; g.style.top = y - dy + 'px'; } }, cancel: () => g && back(),
      end: () => { if (!g) return; const a = g.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; let best = null, bd = 1e9; this.b.forEach(b => { if (!b.gap) return; const q = b.e.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - cx, q.top + q.height / 2 - cy); if (d < bd) { bd = d; best = b; } }); if (!best || bd > a.width * 1.15) return back(); if (best.c !== c) { state.bulbs[this.r].miss = 1; return back(true); } this.land(e, best, a); } }; },
  win() { const q = state.bulbs[this.r], w = W[BULBS[this.r].id]; q.done = 1; this.b.forEach((b, i) => soon(.12 + i * .07, () => b.e.classList.add('lit'))); soon(.15, snd.win); gsap.to($$('.pool .bulb', root), { opacity: 0, duration: .3 }); const s = $('.sen', root); s.innerHTML = mark(w.s); s.classList.remove('ask'); rise(s, .35); $('.dots', root).outerHTML = dots(state.bulbs, this.r); globe.setPlate(w.en); globe.jolt(.7); soon(.5, () => sparkle($('.line', root), 24)); ring(true); },
  next() { if (this.r >= this.rounds - 1) return false; this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; this.r--; this.round(); return true; }, leave() { $$('.fly').forEach(e => e.remove()); this.fly = null; } };

/* III. ten answers – ten minutes – midnight */
const ten = { theme: 'evening', name: 'g3', game: 'Ten minutes to midnight', rounds: QUIZ.length, list: () => state.quiz, build(r) { r.classList.add('ten'); r.innerHTML = '<div class="slot"></div><div class="side"></div>'; },
  left: () => state.quiz.filter(q => !q.done).length, time() { const n = this.left(); return n ? `23:${60 - n}` : '00:00'; },
  enter(dir) { this.r = first(state.quiz); const all = !this.left(); globe.show('midnight', { plate: this.time(), play: false, at: all ? 'end' : 0, after: () => { globe.make('midnight').set(this.left()); } }); this.draw(all); },
  draw(all) { const s = $('.side', root); if (all) { s.innerHTML = `<h2 class="bye">Happy <i>New&nbsp;Year!</i></h2>`; rise(s.children); ring(true); return; } const q = QUIZ[this.r], st = state.quiz[this.r], w = W[q.a], n = this.left(); ring(st.done);
    const ask = q.ru ? `<div class="q ruq">${w.ru}</div>` : q.ipa ? `<div class="q ipaq">${IPA(w)}</div>` : q.pic ? `<div class="q picq"><span><img src="${PICS[q.a + '_big'] || ''}" alt=""></span></div>` : `<div class="q"><span>${q.gap.replace('___', st.done ? `<em>${(q.txt || {})[q.a] || w.en}</em>` : '<em class="hole"></em>')}</span></div>`;
    s.innerHTML = `<div class="top"><div class="big">${n}</div><p>${n === 1 ? 'minute' : 'minutes'}<br>to midnight</p></div><div class="card">${ask}<div class="opts ${st.done ? 'done' : ''}"></div></div>`; q.o.forEach(id => { const b = el('button', 'opt' + (st.done && id === q.a ? ' ok' : ''), (q.txt || {})[id] || W[id].en); b.dataset.id = id; $('.opts', s).append(tap(b, () => this.pick(b, id))); }); },
  pick(b, id) { const q = QUIZ[this.r], st = state.quiz[this.r]; if (st.done) return; if (id !== q.a) { st.miss = 1; return wrong(b); } st.done = 1; const n = this.left(), w = globe.make('midnight'), hole = $('.hole', root); b.classList.add('ok'); $('.opts', root).classList.add('done'); if (hole) { hole.classList.remove('hole'); hole.textContent = b.textContent; } snd.good(); sparkle(b, 12); const m = { v: n + 1 }; gsap.to(m, { v: n, duration: .9, delay: .25, ease: 'power2.inOut', onUpdate: () => w.set(m.v) });
    soon(.35, () => { const g = $('.big', root); if (!g) return; snd.tick(); g.textContent = n; globe.setPlate(this.time()); $('.top p', root).innerHTML = `${n === 1 ? 'minute' : 'minutes'}<br>to midnight`; gsap.fromTo(g, { scale: 1.3 }, { scale: 1, duration: .5, ease: 'back.out(2)' }); }); ring(true);
    if (!n) soon(1.4, () => { this.draw(true); w.tl.play(2.85); globe.energy = 1; soon(.1, snd.bell); soon(2.4, () => S === this && globe.show('fireworks', { plate: `Happy New Year ${YEAR}` })); }); else soon(1.75, () => this.step()); },
  step() { if (S !== this || !state.quiz[this.r].done || !this.left()) return; this.r = first(state.quiz); this.draw(); rise($('.card', root)); },
  next() { if (!this.left()) return false; if (state.quiz[this.r].done) { clearSoon(); this.step(); return true; } return false; }, prev: () => false };

/* the child's own globe */
const mine = { theme: 'berry', name: 'my', game: 'My globe', build(r) { r.classList.add('mine'); r.style.setProperty('--c', 'var(--berry)'); r.innerHTML = `<div class="slot"></div><div class="side"><h2 class="h">My New Year globe</h2><p class="hint">Собери свой шар и расскажи о нём</p><div class="chips"></div><div class="text"></div></div>`; MINE.forEach(id => { const b = el('button', 'chip', W[id].en); b.setAttribute('aria-pressed', 'false'); b.dataset.id = id; $('.chips', r).append(tap(b, () => this.flip(id))); }); },
  enter() { this.paint(); globe.show('mine', { plate: 'My New Year', after: () => MINE.forEach(id => state.mine[id] && this.put(id, true)) }); },
  put(id, v) { if (id === 'snowflake') { globe.boost = v ? 1 : 0; if (v) globe.energy = Math.max(globe.energy, .6); } else globe.make('mine').toggle(id, v); const night = state.mine.midnight || state.mine.fireworks, w = globe.make('mine'); w.mood = night ? 'night' : 'day'; if (globe.id === 'mine') globe.mood(w.mood); },
  flip(id) { const v = state.mine[id] = !state.mine[id]; v ? snd.fit() : snd.tap(); this.put(id, v); if (v) globe.jolt(.35); this.paint(); ring(Object.values(state.mine).filter(Boolean).length > 2); },
  paint() { const m = state.mine; $$('.chip', root).forEach(b => { b.classList.toggle('on', !!m[b.dataset.id]); b.setAttribute('aria-pressed', !!m[b.dataset.id]); }); const see = [['tree', 'a <em>Christmas tree</em>'], ['santa', '<em>Santa Claus</em>'], ['gifts', '<em>gifts</em>'], ['decorations', '<em>decorations</em>'], ['snowman', 'a <em>snowman</em>']].filter(a => m[a[0]]).map(a => a[1]), s = [];
    if (see.length) s.push(`I can see ${see.length > 1 ? see.slice(0, -1).join(', ') + ' and ' + see[see.length - 1] : see[0]}.`); if (m.midnight) s.push('It is <em>midnight</em>.'); if (m.fireworks) s.push('The <em>fireworks</em> are beautiful!'); if (m.carols) s.push('The children are singing <em>carols</em>.'); if (m.snowflake) s.push('<em>Snowflakes</em> are falling.'); $('.text', root).innerHTML = s.join(' ') || 'I can see …'; },
  again: () => { snd.shake(); globe.jolt(1); globe.energy = 1.2; }, leave() { globe.boost = 0; } };

const end = { theme: 'clay', name: 'end', build(r) { const st = stars(), n = st.filter(Boolean).length; r.classList.add('end'); const star = '<path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/>';
  r.innerHTML = `<div class="slot"></div><div class="side"><h1>Merry Christmas <small>and</small> <u>Happy New&nbsp;Year ${YEAR}!</u></h1><div class="score"><div class="stars">${st.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${star}</svg>`).join('')}</div><span>${n} / ${st.length}</span></div><button class="go">Play again</button></div>`;
  tap($('.go', r), () => snd.press(() => { state = fresh(); MINE.forEach(id => { if (id !== 'snowflake') globe.make('mine').toggle(id, false); }); go(0); })); rise([$('h1', r), $('.score', r), $('.go', r)], .3); gsap.from($$('.stars svg', r), { scale: 0, duration: .4, stagger: .05, delay: .8, ease: 'back.out(2)', transformOrigin: '50% 50%' }); },
  enter() { globe.show('rest', { plate: 'Merry Christmas' }); soon(1, snd.win); soon(1.2, () => sparkle($('h1', root), 40)); }, again: () => { snd.shake(); globe.replay(); } };

const SL = [cover, ...WORDS.slice(0, 5).map(word), frozen, ...WORDS.slice(5, 10).map(word), garland, ...WORDS.slice(10).map(word), ten, mine, end];
const WORLDS_LOOP = { fireworks: 1 }, NEXT_WORLD = { g1: 'stockings', g2: 'gifts', g3: 'midnight', my: 'mine', end: 'rest', cover: 'village' };

/* ---------- moving between slides ---------- */
const clearSoon = () => { later.forEach(c => c.kill()); later.clear(); };
function go(i, dir = 1) {
  if (i < 0 || i >= SL.length || i === cur) return; const old = root; clearSoon(); snd.hush(); if (S && S.leave) S.leave(); ink.clear(); ring(false); cur = i; S = SL[i]; if (old) { gsap.killTweensOf(old.querySelectorAll('*')); gsap.to(old, { opacity: 0, x: -34 * dir, duration: .25, ease: 'power1.in', onComplete: () => old.remove() }); $$('[data-t]', old).forEach(b => b.disabled = true); }
  root = el('section', 'sl'); frame.append(root); S.build(root); gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .35, delay: old ? .16 : 0 }); body.classList.toggle('evening', S.theme === 'evening'); body.classList.toggle('cov', !!S.bare); paintBg(); place(!old); S.enter(dir); if (old) snd.shake();
  $('#bList span').textContent = `${i} / ${SL.length - 1}`; $('#bAgain').hidden = !S.again; bulbs(); clearInterval(go.t); go.t = setInterval(() => { if (globe.busy() || document.hidden) return; clearInterval(go.t); const n = SL[cur + 1]; if (n) globe.warm(NEXT_WORLD[n.name] || n.name); if (n && n.name === 'my') globe.warm('mine'); }, 450);
}
/* a quick double tap turns one page, not two */
const page = f => { if (performance.now() < busyTill) return; f(); busyTill = performance.now() + 380; };
const next = () => page(() => { if (S.next && S.next()) return; if (cur < SL.length - 1) go(cur + 1, 1); }), prev = () => page(() => { if (S.prev && S.prev()) return; if (cur > 0) go(cur - 1, -1); });
let bgi = 0; function paintBg() { const L = $$('#bg i'); if (L[bgi].dataset.c === S.theme && L[bgi].classList.contains('on')) return; L[bgi].classList.remove('on'); bgi ^= 1; L[bgi].className = S.theme + ' on'; L[bgi].dataset.c = S.theme; }

/* ---------- sizes ---------- */
function layout() {
  const w = innerWidth, h = innerHeight, bar = S && S.bare ? 0 : $('#bar').offsetHeight, H = h - 76; port = w / H < 1; body.classList.toggle('port', port); const [fw, fh] = port ? [1000, 1400] : [1600, 1000]; K = Math.min(w / fw, H / fh); stage.style.transform = `scale(${K})`; stage.style.width = w / K + 'px'; stage.style.height = H / K + 'px'; frame.style.cssText = `width:${fw}px;height:${fh}px;left:${(w / K - fw) / 2}px;top:${Math.max(0, (H / K - fh) / 2)}px`; globe && globe.resize(w, h); ink.size(w, h); bulbs(true);
}
function place(now) { const s = $('.slot', root); if (!s) return; const f = frame.getBoundingClientRect(), x = f.left + s.offsetLeft * K, y = f.top + s.offsetTop * K, z = s.offsetWidth * K; $('#bg').style.setProperty('--gx', (x + z / 2) / innerWidth * 100 + '%'); globe.slot(x, y, z, now); }
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const was = port; layout(); if (!S) return; if (was !== port) { const i = cur, r = S.r; root.remove(); root = null; cur = -1; if (S.leave) S.leave(); S = null; go(i, 1); } else place(true); if (!$('#list').hidden) openList(); }, 120); });

/* a string of bulbs on top shows how far we are */
function bulbs(force) { const s = $('#wire'), n = SL.length; if (force || !s.childElementCount) { const w = stage.clientWidth || 1600, m = port ? 4 : 5, step = w / m, y0 = 14, sg = port ? 30 : 34, y = x => { const t = (x % step) / step; return y0 + sg * 4 * t * (1 - t); }; let d = ''; for (let i = 0; i <= m * 14; i++) { const x = i / (m * 14) * w; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(i % 14 ? y(x) : y0).toFixed(1)}`; } s.innerHTML = `<path d="${d}"/>` + SL.map((q, i) => { const x = (i + .5) / n * w, Y = y(x), r = q.game ? 11.5 : 8; return `<circle class="h" cx="${x}" cy="${Y + r + 7}" r="${r * 2.1}"/><rect class="s" x="${x - 4.5}" y="${Y - 2}" width="9" height="9" rx="2"/><circle class="l" cx="${x}" cy="${Y + r + 6}" r="${r}"/>`; }).join(''); }
  $$('.l', s).forEach((c, i) => c.setAttribute('class', 'l' + (i <= cur ? ' on' : '') + (i === cur ? ' me' : ''))); $$('.h', s).forEach((c, i) => c.setAttribute('class', 'h' + (i === cur ? ' me' : ''))); }

/* ---------- red ink ---------- */
const ink = (() => { const c = $('#ink'), g = c.getContext('2d'); let d = 1, w = 0, h = 0, p = null, snap = null, has = false; const show = v => { has = v; $('#bWipe').hidden = !v; };
  return { size(W, H) { if (W === w && H === h) return; w = W; h = H; d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; g.scale(d, d); g.lineCap = g.lineJoin = 'round'; show(false); }, clear() { g.clearRect(0, 0, w, h); show(false); },
    start(x, y) { snap = document.createElement('canvas'); snap.width = c.width; snap.height = c.height; snap.getContext('2d').drawImage(c, 0, 0); snap.has = has; p = [x, y, x, y]; g.fillStyle = g.strokeStyle = '#cf3f3b'; g.lineWidth = 4.6; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); },
    move(x, y) { if (!p) return; const mx = (p[0] + x) / 2, my = (p[1] + y) / 2; g.beginPath(); g.moveTo(p[2], p[3]); g.quadraticCurveTo(p[0], p[1], mx, my); g.stroke(); p = [x, y, mx, my]; }, end() { if (!p) return; g.beginPath(); g.moveTo(p[2], p[3]); g.lineTo(p[0], p[1]); g.stroke(); p = null; snap = null; show(true); }, cancel() { if (!snap) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(snap, 0, 0); g.restore(); show(!!snap.has); p = snap = null; } }; })();

/* ---------- all words ---------- */
const ICON = { g1: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 6.5l-2.2-2M12 6.5l2.2-2M12 17.5l-2.2 2M12 17.5l2.2 2M7.3 9.3 4.5 8.8M7.3 9.3 6.3 6.6M16.7 14.7l2.8.5M16.7 14.7l1 2.7M16.7 9.3l1-2.7M16.7 9.3l2.8-.5M7.3 14.7l-1 2.7M7.3 14.7l-2.8.5"/>', g2: '<path d="M2.5 5c5 4.5 14 4.5 19 0"/><path d="M7 8v1.8M12 8.7v1.8M17 8v1.8"/><circle cx="7" cy="12.3" r="2.4"/><circle cx="12" cy="13" r="2.4"/><circle cx="17" cy="12.3" r="2.4"/>', g3: '<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5V12l-1.7-4.8M12 3.5v1.2M12 19.3v1.2M3.5 12h1.2M19.3 12h1.2"/>' };
function openList() { const L = $('#list'), w = innerWidth, h = innerHeight, [sw, sh] = port ? [980, 1420] : [1560, 940], k = Math.min((w - 24) / sw, (h - 24) / sh); L.innerHTML = ''; const s = el('div', '', `<header><span>Words and games</span><button aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="grid"></div>`); s.id = 'sheet'; s.style.cssText = `width:${sw}px;height:${sh}px;left:${(w - sw * k) / 2}px;top:${(h - sh * k) / 2}px;transform:scale(${k})`;
  tap($('header button', s), close); SL.forEach((q, i) => { if (q === cover || q === end) return; const b = el('button', 'tile' + (q.game ? ' game' : '') + (i === cur ? ' me' : ''), q.game && ICON[q.name] ? `<span class="ic"><svg viewBox="0 0 24 24">${ICON[q.name]}</svg></span>${q.game}` : `<img src="${PICS[q.name === 'my' ? 'mine' : q.name] || ''}" alt="">${q.game || W[q.name].en}`); $('.grid', s).append(tap(b, () => snd.press(() => { close(); if (i !== cur) go(i, i > cur ? 1 : -1); }))); });
  L.append(s); L.hidden = false; gsap.fromTo(L, { opacity: 0 }, { opacity: 1, duration: .25 }); }
const close = () => { $('#list').hidden = true; };

/* ---------- touches ---------- */
let gx = 0, lastTap = 0;
const hooks = { wake, modal: () => !$('#list').hidden, ink, globe: { hit: (x, y) => globe.hit(x, y), wipes: () => frost.wet && S === frozen, down(x, y) { if (this.wipes()) { this.w = true; frost.wipe(x, y); } else { this.w = false; globe.held = true; globe.pull = 0; } }, move(x, y, dx) { if (this.w) { if (this.wipes()) frost.wipe(x, y); } else globe.pull = Math.max(-1.1, Math.min(1.1, dx / globe.circle().r * .85)); }, up(x, y, still) { globe.held = false; if (this.w) { frost.lift(); return; } if (still && performance.now() - lastTap > 900) { lastTap = performance.now(); if (S.again) S.again(); else if (S === cover) { snd.shake(); globe.jolt(1); globe.energy = 1.2; } else { snd.shake(); globe.jolt(.7); } } }, cancel() { globe.held = false; frost.lift(); } } };

async function start() {
  layout(); try { await Promise.race([Promise.all(["800 40px 'Shantell Sans'", "700 40px 'Shantell Sans'", "800 40px 'Nunito'", "700 40px 'Andika'"].map(f => document.fonts.load(f, 'aПˈ'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const mem = navigator.deviceMemory || 8, low = mem <= 3; try { globe = new Globe($('#globe'), { low }); } catch (e) { globe = new FlatGlobe($('#globe'), PICS); } frost = new Frost($('#frost'), globe); WORLDS.onTick = () => { if (S && S.name === 'countdown') snd.tick(); };
  listen(hooks); tap(bNext, () => snd.press(next)); tap($('#bBack'), () => snd.press(prev)); tap($('#bAgain'), () => S.again && S.again()); tap($('#bList'), () => { snd.tap(); openList(); }); tap($('#bPen'), () => { tool.pen = !tool.pen; $('#bPen').classList.toggle('on', tool.pen); snd.tap(); }); tap($('#bWipe'), () => { ink.clear(); snd.tap(); }); tap($('#list'), close);
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (!$('#list').hidden) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); wake(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); wake(); prev(); } });
  layout(); go(0); window.__deck = { go, next, prev, globe, frost, SL, get state() { return state; }, get cur() { return cur; }, get S() { return S; } }; document.documentElement.dataset.ready = '1';
}
start();
