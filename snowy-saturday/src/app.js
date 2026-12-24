import gsap from 'gsap';
import { Globe } from './globe.js';
import { FlatGlobe } from './flat.js';
import { Rime } from './rime.js';
import { WORDS, W, BOX, HEAR, MEAN, DEFS, MORNING, ROWS, ODD } from './data.js';
import { paintScene, snowTitle } from './scene.js';
import { redInk } from '../../new-year/src/ink.js';
import { listen, tap, soft, dragger, tool } from '../../new-year/src/input.js';
import { snd, wake } from './sound.js';
import PICS from 'virtual:thumbs';
import PHOTO from 'virtual:photos';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const mark = s => s.replace(/\*(.+?)\*/g, '<em>$1</em>'), IPA = w => `[${w.ipa}]`, wait = (s, f) => gsap.delayedCall(s, f);
const frame = $('#frame'), stage = $('#stage'), body = document.body, bNext = $('#bNext'), arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>', wave = '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.4L12 18.4V5.6L7.4 9.5z"/><path class="w1" d="M15 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>';
let globe, frost, port = false, K = 1, cur = -1, S = null, root = null, busyTill = 0;
const later = new Set(), soon = (s, f) => { const c = wait(s, () => { later.delete(c); f(); }); later.add(c); return c; };

/* ---------- what the child has done ---------- */
const blank = n => Array.from({ length: n }, () => ({ done: 0, miss: 0 }));
const fresh = () => ({ hear: blank(4), photos: blank(12), mean: blank(8), morning: blank(4), missing: blank(3), odd: blank(4), mine: {} });
let state = fresh();
const stars = () => ['hear', 'photos', 'mean', 'morning', 'missing', 'odd'].flatMap(k => state[k]).map(q => q.done && !q.miss);
const first = a => { const i = a.findIndex(q => !q.done); return i < 0 ? a.length - 1 : i; }, all = a => a.every(q => q.done);

/* ---------- little things ---------- */
function ring(on) { bNext.classList.toggle('ring', !!on); }
function sparkle(e, n = 16) { const b = e.getBoundingClientRect ? e.getBoundingClientRect() : e, x = b.left + b.width / 2, y = b.top + b.height / 2, fx = $('#fx'); ['#c9807a', '#d9b06a', '#86ad9a', '#8fabc0', '#d3a5b0', '#ffffff'].forEach((c, k, a) => { for (let i = k; i < n; i += a.length) { const p = el('i'); p.style.background = c; fx.append(p); const q = Math.random() * Math.PI * 2, d = 50 + Math.random() * Math.min(150, b.width * .45); gsap.set(p, { left: x, top: y, rotation: Math.random() * 360 }); gsap.to(p, { x: Math.cos(q) * d * 1.3, y: Math.sin(q) * d * .8 - 30, rotation: '+=260', duration: .55, ease: 'power2.out' }); gsap.to(p, { y: '+=90', opacity: 0, duration: .8, delay: .5, ease: 'power1.in', onComplete: () => p.remove() }); } }); }
const shake = e => gsap.fromTo(e, { x: 0 }, { keyframes: { x: [0, -11, 10, -8, 6, -3, 0] }, duration: .5, ease: 'none', overwrite: true, clearProps: 'transform' });
function wrong(...L) { snd.bad(); L.forEach(e => { e.classList.add('no'); shake(e); soon(.95, () => e.classList.remove('no')); }); }
function fit(e, max, min = 60) { let s = max; const w = e.parentElement.clientWidth; e.style.fontSize = s + 'px'; while (s > min && e.scrollWidth > w) { s -= 3; e.style.fontSize = s + 'px'; } }
const dots = (list, r) => `<div class="dots">${list.map((q, i) => `<i class="${q.done ? 'on' : ''} ${i === r ? 'me' : ''}"></i>`).join('')}</div>`;
const rise = (es, d = 0) => gsap.fromTo(es, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .08, delay: d, ease: 'power2.out', clearProps: 'transform,opacity' });
const hop = e => gsap.fromTo(e, { scale: .82 }, { scale: 1, duration: .45, ease: 'back.out(2.2)', clearProps: 'transform' });
const head = (h, d) => `<h2 class="h">${h}</h2><p class="do">${d}</p>`;
const photo = (id, alt = '') => `<img src="${PHOTO[id]}" alt="${alt}">`;

/* the Russian translation is not on the slide at once: one small button opens it, with the sentence */
const rus = t => `<div class="rus"><p class="ru">${t}</p><button>Перевод</button></div>`;
const setRu = r => tap($('.rus button', r), b => { if (b.disabled) return; snd.tap(); b.disabled = true; r.classList.add('open'); gsap.fromTo($$('.ru,.tr', r), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .12, ease: 'power2.out', overwrite: true, clearProps: 'transform' }); });

/* ---------- a word in the hand: it follows the finger, lands in its place or flies home ---------- */
let inHand = null;
function lifted(e) { const a = e.getBoundingClientRect(), g = e.cloneNode(true); g.classList.remove('press', 'no', 'me'); g.removeAttribute('data-t'); g.classList.add('fly'); g.style.cssText = `--c:${getComputedStyle(e).getPropertyValue('--c')};width:${e.offsetWidth}px;height:${e.offsetHeight}px`; gsap.set(g, { x: a.left, y: a.top, scale: K, transformOrigin: '0 0' }); body.append(g); e.classList.add('gone'); return g; }
function land(g, to, done) { inHand = g; const b = to.getBoundingClientRect(), s = Math.min(K, b.height / g.offsetHeight, b.width / g.offsetWidth); gsap.to(g, { x: b.left + (b.width - g.offsetWidth * s) / 2, y: b.top + (b.height - g.offsetHeight * s) / 2, scale: s, duration: .36, ease: 'power2.inOut', onComplete: () => { g.remove(); if (inHand === g) inHand = null; done(); } }); }
function home(g, e, bad) { inHand = g; const a = e.getBoundingClientRect(); gsap.to(g, { x: a.left, y: a.top, scale: K, duration: .34, ease: 'power2.inOut', onComplete: () => { g.remove(); if (inHand === g) inHand = null; e.classList.remove('gone'); bad && wrong(e); } }); }
/* spots() = where it may be dropped; drop(spot, ghost) → true when it stays */
function carry(e, spots, drop) {
  let g = null, dx, dy, over = null; const near = () => { const a = g.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2; let best = null, bd = 1e9; spots().forEach(t => { const b = t.getBoundingClientRect(), ox = Math.max(b.left - x, 0, x - b.right), oy = Math.max(b.top - y, 0, y - b.bottom), d = Math.hypot(ox, oy); if (d < bd) { bd = d; best = t; } }); return bd < 26 ? best : null; }, light = t => { if (t === over) return; over && over.classList.remove('over'); over = t; t && t.classList.add('over'); };
  dragger(e, { start(x, y) { if (inHand || e.classList.contains('gone') || e.disabled) { g = null; return; } const a = e.getBoundingClientRect(); dx = x - a.left; dy = y - a.top; snd.pick(); g = inHand = lifted(e); gsap.to(g, { scale: K * 1.05, duration: .15 }); }, move(x, y) { if (!g) return; gsap.set(g, { x: x - dx, y: y - dy }); light(near()); }, cancel() { if (!g) return; light(null); home(g, e); g = null; }, end() { if (!g) return; const t = near(), q = g; g = null; light(null); if (!t) return home(q, e); if (!drop(t, q)) home(q, e, true); } });
}
const dropAll = () => { $$('.fly').forEach(e => { gsap.killTweensOf(e); e.remove(); }); inHand = null; };

/* ---------- slides ---------- */
const cover = { theme: 'sky', name: 'cover', bare: true, build(r) {
  r.classList.add('cover'); r.innerHTML = `<div class="slot"></div><div class="side"><h1 aria-label="A snowy Saturday"><canvas></canvas></h1><p>Twelve winter words</p><button class="go">Start ${arrow}</button></div>`; tap($('.go', r), () => snd.press(() => go(cur + 1))); this.t = snowTitle($('canvas', r), ['A snowy', 'Saturday'], port ? { w: 900, size: 166, lh: 162, color: '#2f4d7a', center: true } : { w: 760, size: 142, lh: 142, color: '#2f4d7a' }); rise([$('h1', r), $('p', r), $('.go', r)], .15);
  const p = { v: 0 }; this.g = gsap.to(p, { v: 1, duration: 3.4, delay: .7, ease: 'power1.inOut', onUpdate: () => this.t.draw(p.v) }); },
  enter() { globe.show('saturday', { plate: 'A snowy Saturday' }); flakes(true); }, leave() { this.g.kill(); flakes(false); } };

/* I. Warm-up: four sounds behind the ice; the right photo melts it */
const hear = { theme: 'blue', name: 'hear', game: 'What can you hear?', build(r) {
  r.classList.add('hear'); r.style.setProperty('--c', 'var(--blue)'); r.innerHTML = `<div class="slot"></div><div class="side">${head('What can you hear?', 'Listen. Match sounds 1–4 to the photos.')}<div class="nums"></div><div class="cards"></div></div>`;
  this.n = [1, 2, 3, 4].map(n => { const b = el('button', 'num', `<b>${n}</b>${wave}`); b.setAttribute('aria-label', 'Sound ' + n); tap(b, () => this.play(n)); carry(b, () => this.free(), (c, g) => this.drop(c, g, n)); $('.nums', r).append(b); return b; });
  this.c = HEAR.map(h => { const b = el('button', 'card', `<span class="pic"><img src="${PICS[h.world]}" alt=""></span><span class="cap"><b>${h.l}</b>${h.t}</span><i class="tag"></i>`); b.h = h; tap(b, () => this.pick(b)); $('.cards', r).append(b); return b; });
  HEAR.forEach((h, i) => state.hear[h.n - 1].done && this.solve(this.c[i], true)); rise([...this.n, ...this.c], .25); },
  enter() { this.k = 0; this.tried = false; const done = all(state.hear); if (done) return this.finish(true); frost.grow(true); globe.show('boots', { plate: '?', play: false }); this.aim(first(state.hear) + 1); },
  free() { return this.c.filter(b => !state.hear[b.h.n - 1].done); },
  aim(n) { this.k = n; this.n.forEach((b, i) => b.classList.toggle('me', i === n - 1 && !state.hear[i].done)); },
  ice() { if (frost.wet) return; globe.setPlate('?'); frost.grow(); },
  play(n) { clearSoon(); const q = state.hear[n - 1]; this.tried = true; if (q.done) return this.view(this.c.find(b => b.h.n === n)); this.aim(n); this.ice(); this.sound(n); },
  sound(n) { const d = snd.say('n' + n) || 1.2, b = this.n[n - 1]; this.n.forEach(e => e.classList.remove('on')); b.classList.add('on'); soon(d, () => b.classList.remove('on')); },
  /* a card with its picture in the globe: the action and the sound go together */
  view(c) { const h = c.h; frost.melt(.6); const w = globe.put(h.world); globe.setPlate(h.t); globe.jolt(.5); w.tl.play(0); soon(h.from, () => snd.say('n' + h.n)); },
  pick(c) { const h = c.h, q = state.hear[h.n - 1]; if (q.done) { clearSoon(); return this.view(c); } if (inHand) return; if (!this.tried) return this.play(this.k); if (state.hear[this.k - 1].done) return; if (h.n !== this.k) { state.hear[this.k - 1].miss = 1; return wrong(c); } this.drop(c, lifted(this.n[this.k - 1]), this.k); },
  drop(c, g, n) { if (state.hear[n - 1].done) return false; if (c.h.n !== n) { state.hear[n - 1].miss = 1; wrong(c); return false; } state.hear[n - 1].done = 1; clearSoon(); snd.hush(); land(g, $('.tag', c), () => { snd.good(); this.solve(c); sparkle(c, 12); soon(.45, () => this.view(c)); soon(5.4, () => all(state.hear) ? this.finish() : this.aim(first(state.hear) + 1)); }); return true; },
  solve(c, now) { const n = c.h.n; c.classList.add('ok'); $('.tag', c).textContent = n; this.n[n - 1].classList.add('gone'); this.n[n - 1].classList.remove('me', 'on'); if (!now) hop($('.tag', c)); },
  finish(now) { ring(true); const b = $('.nums', root); if (b.classList.contains('talk')) return; b.className = 'nums talk'; b.innerHTML = '<p class="say">I’m Snowy! Which sound do you like best? <em>Why?</em></p>'; rise(b); frost.melt(.2); globe.show('peek', { plate: 'I’m Snowy!', after: () => { const w = globe.make('peek'); w.look(); w.glad(); } }); },
  leave() { frost.melt(.25); } };

/* a word and its little world */
const word = w => ({ theme: w.c, name: w.id, build(r) {
  r.classList.add('wordy'); r.style.setProperty('--c', `var(--${w.c})`);
  r.innerHTML = `<div class="slot"></div><div class="side"><h2 class="word"><span>${[...w.en].map(c => `<b>${c}</b>`).join('')}</span></h2><p class="ipa">${IPA(w)}</p>${rus(w.ru)}<div class="rule"></div><p class="sen">${mark(w.s)}</p><p class="tr">${w.t}</p></div>`;
  setRu($('.side', r)); soft($('.word', r), () => this.speak()); fit($('.word', r), 132); gsap.fromTo($$('.word b', r), { opacity: 0, y: -34, rotation: () => Math.random() * 24 - 12 }, { opacity: 1, y: 0, rotation: 0, duration: .55, stagger: .035, delay: .3, ease: 'back.out(1.8)', clearProps: 'transform' }); rise([$('.ipa', r), $('.rus', r), $('.rule', r), $('.sen', r)], .62); },
  enter() { globe.show(w.id, { plate: w.en }); this.after(.62); }, again() { snd.shake(); frost.melt(.3); globe.replay(); this.after(.5); },
  /* the bells ring out first, then the word, then – far away – the wind, the fire or the sleigh of the picture */
  after(d) { [this.t, this.a, this.f].forEach(c => c && c.kill()); this.t = soon(1.15, () => this.speak()); if (w.amb) this.a = soon(d + w.at + .6, () => snd.around(w.amb)); if (w.id === 'frosty') this.f = soon(d + 3.1, () => frost.rim()); },
  speak() { this.t && this.t.kill(); const d = snd.say(w.id), b = $$('.word b', root); if (d) gsap.fromTo(b, { y: 0 }, { keyframes: { y: [0, -12, 0] }, duration: .42, ease: 'sine.inOut', stagger: Math.min(.09, d * .55 / b.length), overwrite: 'auto', clearProps: 'transform' }); },
  leave() { frost.melt(.25); } });

/* II. Ex. 1a: twelve photos, twelve words */
const photos = { theme: 'cream', name: 'photos', game: 'Twelve winter words', noGlobe: true, build(r) {
  r.classList.add('pho'); r.style.setProperty('--c', 'var(--blue)'); r.innerHTML = `<div class="top">${head('Twelve winter words', 'Match the words to the photos. Listen and repeat.')}</div><div class="wall"></div><div class="box"></div>`;
  this.p = WORDS.map((w, i) => { const e = el('button', 'ph', `<span class="im">${photo(w.id)}<i>${i + 1}</i></span><span class="lab"></span>`); e.w = w.id; e.q = state.photos[i]; tap(e, () => this.touch(e)); $('.wall', r).append(e); if (e.q.done) this.sign(e, true); return e; });
  this.b = BOX.map(id => { const e = el('button', 'chip', id); e.w = id; if (this.p.find(p => p.w === id).q.done) e.classList.add('gone'); tap(e, () => this.pick(e)); carry(e, () => this.p.filter(p => !p.q.done), (p, g) => this.drop(e, p, g)); $('.box', r).append(e); return e; }); rise(this.p, .1); rise($('.box', r), .5); },
  enter() { this.aim(); }, aim(p) { this.at = p || this.p.find(q => !q.q.done); this.p.forEach(q => q.classList.toggle('me', q === this.at)); if (!this.at) ring(true); },
  sign(p, now) { p.classList.add('ok'); $('.lab', p).textContent = p.w; if (!now) hop($('.lab', p)); },
  touch(p) { if (!p.q.done) { snd.tap(); return this.aim(p); } if (snd.say(p.w)) gsap.fromTo($('.lab', p), { y: 0 }, { keyframes: { y: [0, -7, 0] }, duration: .5, ease: 'sine.inOut', clearProps: 'transform' }); },
  pick(e) { if (inHand || !this.at || e.classList.contains('gone')) return; if (this.at.w !== e.w) { this.at.q.miss = 1; return wrong(e); } this.drop(e, this.at, lifted(e)); },
  drop(e, p, g) { if (p.w !== e.w) { p.q.miss = 1; wrong(p); return false; } p.q.done = 1; land(g, $('.lab', p), () => { this.sign(p); snd.fit(); soon(.28, () => snd.say(p.w)); const end = this.p.every(q => q.q.done); this.aim(p === this.at ? null : this.at); if (end) { soon(1.5, snd.win); soon(1.5, () => sparkle($('.wall', root), 44)); } }); return true; } };

/* III. eight words and eight meanings */
const mean = { theme: 'plum', name: 'mean', game: 'What does it mean?', build(r) {
  r.classList.add('mean'); r.style.setProperty('--c', 'var(--plum)'); r.innerHTML = `<div class="slot"></div><div class="keys"></div><div class="side">${head('What does it mean?', 'Match each word with a meaning. Say the letter.')}<div class="defs"></div></div>`;
  this.w = MEAN.map(([id, l], i) => { const b = el('button', 'key', `<i>${i + 1}</i><b>${id}</b><s></s>`); tap(b, () => { if (this.r === i) return snd.say(id); snd.tap(); this.r = i; this.round(); }); $('.keys', r).append(b); return b; });
  this.d = DEFS.map(([l, t]) => { const b = el('button', 'def', `<i>${l}</i><span>${t}</span>`); b.l = l; tap(b, () => this.pick(b)); $('.defs', r).append(b); return b; }); rise(this.d, .2); this.mark(); },
  enter(dir) { this.r = dir < 0 ? 7 : first(state.mean); this.round(); },
  mark() { MEAN.forEach(([id, l], i) => { const q = state.mean[i]; this.w[i].classList.toggle('ok', !!q.done); $('s', this.w[i]).textContent = q.done ? l : ''; this.d.find(d => d.l === l).classList.toggle('ok', !!q.done); }); },
  round() { const [id] = MEAN[this.r], q = state.mean[this.r]; clearSoon(); this.w.forEach((b, i) => b.classList.toggle('me', i === this.r)); globe.show(id, { plate: id }); soon(1.1, () => snd.say(id)); ring(all(state.mean)); if (q.done) this.show(); },
  show() { const l = MEAN[this.r][1]; this.d.forEach(d => d.classList.toggle('me', d.l === l)); soon(1.6, () => this.d.forEach(d => d.classList.remove('me'))); },
  pick(b) { const [, l] = MEAN[this.r], q = state.mean[this.r]; if (q.done || b.classList.contains('ok')) return; if (b.l !== l) { q.miss = 1; return wrong(b); } q.done = 1; clearSoon(); snd.good(); this.mark(); hop($('s', this.w[this.r])); sparkle(b, 12); globe.jolt(.4); if (all(state.mean)) { ring(true); soon(.7, snd.win); } else soon(1.9, () => { this.r = this.nextFree(); this.round(); snd.shake(); }); },
  nextFree() { for (let i = 1; i <= 8; i++) { const j = (this.r + i) % 8; if (!state.mean[j].done) return j; } return this.r; } };

/* IV. four sentences bring a winter morning to life */
const morning = { theme: 'clay', name: 'morning', game: 'A winter morning', build(r) {
  r.classList.add('morn'); r.style.setProperty('--c', 'var(--clay)'); r.innerHTML = `<div class="slot"></div><div class="side">${head('A winter morning', 'Complete the sentences. Use each word once.')}<div class="rows"></div><div class="box"></div></div>`;
  this.p = MORNING.rows.map(([t, a, ph], i) => { const e = el('button', 'row', `<span class="im">${photo(ph)}</span><i>${i + 1}</i><p>${t.replace(/ ?___(\S*)/, ' <span class="nb"><em class="hole"></em>$1</span>')}</p>`); e.a = a; e.q = state.morning[i]; tap(e, () => { if (e.q.done) { snd.tap(); globe.jolt(.4); } else { snd.tap(); this.aim(e); } }); $('.rows', r).append(e); if (e.q.done) this.sign(e, true); return e; });
  this.b = MORNING.words.map(id => { const e = el('button', 'chip', id); if (this.p.find(p => p.a === id).q.done) e.classList.add('gone'); e.w = id; tap(e, () => { if (inHand || !this.at || e.classList.contains('gone')) return; if (this.at.a !== id) { this.at.q.miss = 1; return wrong(e); } this.drop(e, this.at, lifted(e)); }); carry(e, () => this.p.filter(p => !p.q.done), (p, g) => this.drop(e, p, g)); $('.box', r).append(e); return e; }); rise([...this.p, $('.box', r)], .2); },
  enter() { globe.show('morning', { plate: 'A winter morning', after: () => { const w = globe.make('morning'); this.p.forEach(p => w.toggle(p.a, !!p.q.done, true)); } }); this.aim(); },
  aim(p) { this.at = p || this.p.find(q => !q.q.done); this.p.forEach(q => q.classList.toggle('me', q === this.at)); if (!this.at) ring(true); },
  sign(p, now) { p.classList.add('ok'); const h = $('.hole', p); h.textContent = p.a; if (!now) hop(h); },
  drop(e, p, g) { if (p.a !== e.w) { p.q.miss = 1; wrong(p); return false; } p.q.done = 1; land(g, $('.hole', p), () => { this.sign(p); snd.good(); soon(.35, () => { globe.make('morning').toggle(p.a, true); globe.jolt(.45); if (p.a === 'snows') globe.energy = Math.max(globe.energy, .7); }); this.aim(p === this.at ? null : this.at); if (this.p.every(q => q.q.done)) { soon(1.1, snd.win); soon(1.1, () => sparkle($('.rows', root), 36)); } }); return true; } };

/* V. memory game: one picture goes away under the snow */
const missing = { theme: 'pine', name: 'missing', game: 'What’s missing?', build(r) {
  r.classList.add('miss'); r.style.setProperty('--c', 'var(--pine)'); r.innerHTML = `<div class="top">${head('What’s missing?', 'Look at one row. Close your eyes. Which picture is missing?')}</div><div class="line4"></div><div class="slot"></div><div class="side"></div>`; },
  enter(dir) { this.r = dir < 0 ? 2 : first(state.missing); globe.show('peek', { plate: 'Look!', after: () => globe.make('peek').look() }); this.round(); },
  round() { const R = ROWS[this.r]; clearSoon(); this.out = R.out; this.step = 'look'; $('.line4', root).innerHTML = `<b class="letter">${R.l}</b>` + R.w.map(id => `<div class="ph" data-id="${id}"><span class="im">${photo(id)}<u><svg viewBox="-60 -60 120 120"><path d="${FLAKE(52)}"/></svg></u></span></div>`).join(''); rise($$('.line4 .ph', root)); ring(state.missing[this.r].done); this.look(); if (globe.id === 'peek') { globe.make('peek').look(); globe.setPlate('Look!'); } },
  look() { const s = $('.side', root); s.innerHTML = `<button class="go">Close your eyes</button>${dots(state.missing, this.r)}`; tap($('.go', s), () => this.close()); rise(s.children, .2); },
  close() { if (this.step !== 'look') return; this.step = 'shut'; snd.pick(); const w = globe.make('peek'), s = $('.side', root), P = $$('.line4 .ph', root), hid = P.find(p => p.dataset.id === this.out); globe.setPlate('Close your eyes!'); w.shut(true); gsap.to(s.children, { opacity: 0, duration: .25 }); P.forEach((p, i) => gsap.to($('u', p), { yPercent: 115, duration: .75, delay: .25 + i * .1, ease: 'power2.in' }));
    soon(2.5, () => { hid.classList.add('out'); this.step = 'ask'; snd.shake(); globe.setPlate('Open your eyes!'); w.shut(false); P.forEach((p, i) => gsap.to($('u', p), { yPercent: 236, duration: .7, delay: i * .08, ease: 'power2.out' })); this.ask(); }); },
  ask() { const s = $('.side', root); s.innerHTML = `<p class="say">I can’t see <em class="hole"></em></p><div class="opts"></div>${dots(state.missing, this.r)}`; ROWS[this.r].w.forEach(id => { const b = el('button', 'opt', id); $('.opts', s).append(tap(b, () => this.pick(b, id))); }); rise(s.children, .45); },
  pick(b, id) { if (this.step !== 'ask') return; const q = state.missing[this.r], s = $('.side', root); if (id !== this.out) { if (!q.done) q.miss = 1; return wrong(b); } this.step = 'done'; q.done = 1; b.classList.add('ok'); $('.opts', s).classList.add('done'); const h = $('.hole', s); h.textContent = `“${id}”.`; h.classList.remove('hole'); hop(h); const p = $('.ph.out', root); p.classList.remove('out'); gsap.fromTo($('img', p), { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.5)' }); snd.good(); soon(.75, () => snd.say(id)); sparkle(p, 18); globe.make('peek').glad(); globe.setPlate(id); $('.dots', s).outerHTML = dots(state.missing, this.r); const a = el('button', 'pill2', 'One more time'); tap(a, () => { snd.tap(); this.more(); }); $('.dots', s).append(a); rise(a, .5); ring(true); if (all(state.missing) && this.r === 2) soon(1.6, snd.win); },
  /* the same row again, with another picture */
  more() { const w = ROWS[this.r].w.filter(x => x !== this.out), o = w[Math.random() * w.length | 0]; this.step = 'look'; this.out = o; globe.make('peek').look(); globe.setPlate('Look!'); $$('.line4 u', root).forEach(u => gsap.set(u, { yPercent: 0 })); this.look(); },
  next() { if (this.r >= 2) return false; this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; this.r--; this.round(); return true; } };

/* VI. three belong together, one does not */
const odd = { theme: 'rose', name: 'odd', game: 'Odd one out', build(r) { r.classList.add('odd'); r.style.setProperty('--c', 'var(--rose)'); r.innerHTML = `<div class="slot"></div><div class="side">${head('Odd one out', 'Choose the odd word in each row. Explain your choice.')}<div class="opts"></div><div class="talk"></div><div class="dw"></div></div>`; },
  enter(dir) { this.r = dir < 0 ? 3 : first(state.odd); this.round(); },
  round() { const R = ODD[this.r], q = state.odd[this.r]; clearSoon(); const o = $('.opts', root); o.innerHTML = ''; o.classList.remove('done'); R.w.forEach(id => { const b = el('button', 'opt', id); b.w = id; o.append(tap(b, () => this.pick(b))); }); $('.talk', root).innerHTML = ''; this.dots(); ring(q.done); if (q.done) { this.show(true); globe.show(R.world, { plate: R.say }); } else { rise(o.children, .15); globe.show('peek', { plate: 'Odd one out?', after: () => globe.make('peek').look() }); } },
  dots() { $('.dw', root).innerHTML = dots(state.odd, this.r); },
  pick(b) { const R = ODD[this.r], q = state.odd[this.r]; if (q.done) return; if (b.w !== R.a) { q.miss = 1; return wrong(b); } q.done = 1; snd.good(); this.dots(); this.show(); sparkle(b, 14); ring(true); soon(.55, () => { globe.show(R.world, { plate: R.say }); snd.shake(); }); if (all(state.odd)) soon(2.2, snd.win); },
  show(now) { const R = ODD[this.r], o = $('.opts', root); o.classList.add('done'); const b = [...o.children].find(e => e.w === R.a); b.classList.add('ok'); gsap.to(b, { x: port ? 0 : 54, duration: now ? 0 : .5, ease: 'back.out(1.6)' }); const t = $('.talk', root); t.innerHTML = `<p class="say">I think <em>${R.a}</em> is different because …</p><button class="pill2">Why?</button>`; tap($('.pill2', t), e => { snd.tap(); e.remove(); $('.say', t).innerHTML = mark(R.why.replace(new RegExp(R.a, 'i'), '*$&*')); rise($('.say', t)); }); now || rise(t.children, .5); },
  next() { if (this.r >= 3) return false; this.r++; this.round(); snd.shake(); return true; }, prev() { if (this.r <= 0) return false; this.r--; this.round(); snd.shake(); return true; } };

/* the child's own Saturday */
const list = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0];
const mine = { theme: 'berry', name: 'mine', game: 'My snowy Saturday', build(r) { r.classList.add('mine'); r.style.setProperty('--c', 'var(--berry)'); r.innerHTML = `<div class="slot"></div><div class="side">${head('My snowy Saturday', 'Choose the words. Tell your story.')}<div class="chips"></div><div class="text"></div></div>`; BOX.forEach(id => { const b = el('button', 'chip', id); b.dataset.id = id; $('.chips', r).append(tap(b, () => this.flip(id))); }); },
  enter() { this.paint(); globe.show('mine', { plate: 'My Saturday', after: () => { BOX.forEach(id => state.mine[id] && this.put(id, true)); } }); if (state.mine.frosty) soon(1.6, () => frost.rim()); },
  put(id, v) { if (id === 'frosty') return void (v ? S === this && globe.id === 'mine' && globe.gust.v < .1 && frost.rim() : frost.melt(.4)); globe.make('mine').toggle(id, v); if (id === 'snowflake' || id === 'snowy') globe.boost = state.mine.snowy || state.mine.snowflake ? 1 : 0; },
  flip(id) { const m = state.mine, set = (k, v) => { if (!!m[k] === v) return; m[k] = v; this.put(k, v); }, v = !m[id]; v ? snd.fit() : snd.tap(); set(id, v); if (id === 'blanket' && v) set('sleigh', true); if (id === 'sleigh' && !v) set('blanket', false); if (v) { globe.jolt(.35); if (snd.recorded(id)) soon(.2, () => snd.say(id)); if (id === 'blizzard') globe.energy = Math.max(globe.energy, .7); } this.paint(); ring(Object.values(m).filter(Boolean).length > 2); },
  paint() { const m = state.mine; $$('.chip', root).forEach(b => { b.classList.toggle('on', !!m[b.dataset.id]); b.setAttribute('aria-pressed', !!m[b.dataset.id]); }); const s = [], on = (k, t) => m[k] && s.push(t); on('snowy', 'It is a <em>snowy</em> Saturday.'); on('frosty', 'It is cold and <em>frosty</em>.'); on('blizzard', 'There is a <em>blizzard</em> outside.'); on('snowflake', 'I can see a <em>snowflake</em>.'); on('icicles', '<em>Icicles</em> hang from the roof.'); if (m.scarf || m.mittens) s.push(`Snowy has got ${list([m.scarf && 'a <em>scarf</em>', m.mittens && '<em>mittens</em>'].filter(Boolean))}.`); if (m.blanket) s.push('There is a <em>blanket</em> in the <em>sleigh</em>.'); else on('sleigh', 'There is a <em>sleigh</em>.'); on('gingerbread', 'The <em>gingerbread</em> man is my friend.'); on('fireplace', 'The <em>fireplace</em> is warm.'); on('cosy', 'The house is <em>cosy</em>.'); $('.text', root).innerHTML = s.join(' ') || 'It is …'; },
  again: () => { snd.shake(); globe.jolt(1); globe.energy = 1.2; }, leave() { globe.boost = 0; frost.melt(.25); } };

const end = { theme: 'dusk', name: 'end', build(r) { const st = stars(), n = st.filter(Boolean).length, star = '<path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/>'; r.classList.add('end');
  r.innerHTML = `<div class="slot"></div><div class="side"><h1>What a snowy Saturday!</h1><p class="ask">Which winter word do you like best? <em>Why?</em></p><div class="score"><div class="stars">${st.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${star}</svg>`).join('')}</div><span>${n} / ${st.length}</span></div><button class="go">Play again</button></div>`;
  tap($('.go', r), () => snd.press(() => { state = fresh(); BOX.forEach(id => id !== 'frosty' && globe.make('mine').toggle(id, false)); go(0); })); rise([$('h1', r), $('.ask', r), $('.score', r), $('.go', r)], .3); gsap.from($$('.stars svg', r), { scale: 0, duration: .35, stagger: .03, delay: .8, ease: 'back.out(2)', transformOrigin: '50% 50%' }); },
  enter() { globe.show('evening', { plate: 'See you soon!' }); soon(1, snd.win); soon(1.2, () => sparkle($('h1', root), 40)); }, again: () => { snd.shake(); globe.replay(); } };

const SL = [cover, hear, ...WORDS.map(word), photos, mean, morning, missing, odd, mine, end];
const WORLDS_OF = { cover: ['saturday'], hear: ['boots', 'blizzard', 'sleigh', 'fireplace', 'peek'], photos: [], mean: ['snowy'], morning: ['morning'], missing: ['peek'], odd: ['peek', 'odd1', 'odd2', 'odd3', 'odd4'], mine: ['mine'], end: ['evening'] }, worldsOf = i => { const n = SL[i]; return n ? WORLDS_OF[n.name] || [n.name] : []; };

/* ---------- moving between slides ---------- */
const clearSoon = () => { later.forEach(c => c.kill()); later.clear(); };
function away(v) { if (globe.flat) { globe.cv.style.visibility = v ? 'hidden' : ''; return; } gsap.killTweensOf(globe.cv); if (v) gsap.to(globe.cv, { opacity: 0, duration: .25, onComplete: () => { globe.off = true; globe.cv.style.visibility = 'hidden'; } }); else if (globe.off || globe.cv.style.opacity) { globe.off = false; globe.cv.style.visibility = ''; gsap.to(globe.cv, { opacity: 1, duration: .4, delay: .1, clearProps: 'opacity' }); } }
function go(i, dir = 1) {
  if (i < 0 || i >= SL.length || i === cur) return; const old = root; clearSoon(); snd.hush(); dropAll(); if (S && S.leave) S.leave(); ink.clear(); ring(false); cur = i; S = SL[i]; if (old) { gsap.killTweensOf(old.querySelectorAll('*')); gsap.to(old, { opacity: 0, x: -34 * dir, duration: .25, ease: 'power1.in', onComplete: () => old.remove() }); $$('[data-t]', old).forEach(b => b.disabled = true); }
  root = el('section', 'sl'); frame.append(root); S.build(root); gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .35, delay: old ? .16 : 0, clearProps: 'opacity' }); body.classList.toggle('cov', !!S.bare); body.classList.toggle('dusk', S.theme === 'dusk'); paintBg(); away(!!S.noGlobe); place(!old); S.enter(dir); if (old) snd.shake();
  $('#bList span').textContent = `${i} / ${SL.length - 1}`; $('#bAgain').hidden = !S.again; wire(); globe.prepare(worldsOf(cur + 1), true);
}
/* a quick double tap turns one page, not two */
const page = f => { if (performance.now() < busyTill || inHand) return; f(); busyTill = performance.now() + 380; };
const next = () => page(() => { if (S.next && S.next()) return; if (cur < SL.length - 1) go(cur + 1, 1); }), prev = () => page(() => { if (S.prev && S.prev()) return; if (cur > 0) go(cur - 1, -1); });
let bgi = 0; function paintBg() { const L = $$('#bg i'), sc = $('#scene'), big = S.theme === 'sky' ? 'day' : S.theme === 'dusk' ? 'dusk' : ''; if (big) { const k = big + innerWidth + 'x' + innerHeight; if (sc.dataset.k !== k) { sc.dataset.k = k; paintScene(sc, innerWidth, innerHeight, big); } } sc.classList.toggle('on', !!big); if (big || L[bgi].dataset.c === S.theme && L[bgi].classList.contains('on')) return; L[bgi].classList.remove('on'); bgi ^= 1; L[bgi].className = S.theme + ' on'; L[bgi].dataset.c = S.theme; }
/* falling snow, only on the cover */
function flakes(v) { const s = $('#sky'); s.innerHTML = ''; if (!v) return; for (let i = 0; i < 34; i++) { const f = el('i'), z = 5 + Math.random() ** 2 * 13, d = 9 + Math.random() * 9; f.style.cssText = `left:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-duration:${d}s;animation-delay:${-Math.random() * d}s;--x:${(Math.random() * 120 - 60) | 0}px;opacity:${.55 + Math.random() * .4}`; s.append(f); } }

/* ---------- sizes ---------- */
function layout() {
  const w = innerWidth, h = innerHeight, H = h - 76; port = w / H < 1; body.classList.toggle('port', port); const [fw, fh] = port ? [1000, 1400] : [1600, 1000]; K = Math.min(w / fw, H / fh); stage.style.transform = `scale(${K})`; stage.style.width = w / K + 'px'; stage.style.height = H / K + 'px'; frame.style.cssText = `width:${fw}px;height:${fh}px;left:${(w / K - fw) / 2}px;top:${Math.max(0, (H / K - fh) / 2)}px`; globe && globe.resize(w, h); ink.size(w, h); wire(true);
}
function place(now) { const s = $('.slot', root); if (!s) return; const f = frame.getBoundingClientRect(), x = f.left + s.offsetLeft * K, y = f.top + s.offsetTop * K, z = s.offsetWidth * K; $('#bg').style.setProperty('--gx', (x + z / 2) / innerWidth * 100 + '%'); globe.slot(x, y, z, now || globe.off); }
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const was = port; layout(); if (!S) return; if (was !== port) { const i = cur; root.remove(); root = null; cur = -1; if (S.leave) S.leave(); S = null; go(i, 1); } else { place(true); paintBg(); } if (!$('#list').hidden) openList(); }, 120); });

/* a string of paper snowflakes on top shows how far we are */
const FLAKE = r => { let d = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), p = (u, v) => `${((u * c - v * s) * r).toFixed(1)} ${((u * s + v * c) * r).toFixed(1)}`; d += `M0 0L${p(1, 0)}M${p(.5, 0)}L${p(.8, .27)}M${p(.5, 0)}L${p(.8, -.27)}`; } return d; };
function wire(force) { const s = $('#wire'), n = SL.length; if (force || !s.childElementCount) { const w = stage.clientWidth || 1600, m = port ? 4 : 5, step = w / m, y0 = 12, sg = port ? 26 : 30, y = x => { const t = (x % step) / step; return y0 + sg * 4 * t * (1 - t); }; let d = ''; for (let i = 0; i <= m * 14; i++) { const x = i / (m * 14) * w; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(i % 14 ? y(x) : y0).toFixed(1)}`; } s.innerHTML = `<path class="cord" d="${d}"/>` + SL.map((q, i) => { const x = (i + .5) / n * w, Y = y(x), r = q.game ? 17 : 12; return `<g transform="translate(${x.toFixed(1)} ${(Y + r + 8).toFixed(1)})"><path class="t" d="M0 ${-r - 8}V${-r}"/><circle r="${r + 7}"/><path class="f" d="${FLAKE(r)}"/></g>`; }).join(''); }
  $$('g', s).forEach((c, i) => c.setAttribute('class', (i <= cur ? 'on' : '') + (i === cur ? ' me' : ''))); }

/* ---------- red ink ---------- */
const ink = redInk($('#ink'), v => { $('#bWipe').hidden = !v; });

/* ---------- all words and games ---------- */
const COVERS = { hear: 'boots', mean: 'snowy', morning: 'morning', missing: 'peek', odd: 'odd4', mine: 'mine' };
function openList() { const L = $('#list'), w = innerWidth, h = innerHeight, [sw, sh] = port ? [980, 1400] : [1560, 940], k = Math.min((w - 24) / sw, (h - 24) / sh); L.innerHTML = ''; const s = el('div', '', `<header><span>Words and games</span><button aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="grid"></div>`); s.id = 'sheet'; s.style.cssText = `width:${sw}px;height:${sh}px;left:${(w - sw * k) / 2}px;top:${(h - sh * k) / 2}px;transform:scale(${k})`;
  tap($('header button', s), close); SL.forEach((q, i) => { if (q === cover || q === end) return; const b = el('button', 'tile' + (q.game ? ' game' : '') + (i === cur ? ' me' : ''), (q === photos ? `<span class="four">${['scarf', 'mittens', 'sleigh', 'gingerbread'].map(x => photo(x)).join('')}</span>` : `<img src="${PICS[COVERS[q.name] || q.name] || ''}" alt="">`) + `<span>${q.game || q.name}</span>`); $('.grid', s).append(tap(b, () => snd.press(() => { close(); if (i !== cur) go(i, i > cur ? 1 : -1); }))); });
  L.append(s); L.hidden = false; gsap.fromTo(L, { opacity: 0 }, { opacity: 1, duration: .25 }); }
const close = () => { $('#list').hidden = true; };

/* ---------- touches ---------- */
let lastTap = 0;
const wipes = () => frost.wet && S.name === 'frosty';
const hooks = { wake, modal: () => !$('#list').hidden, ink, globe: { hit: (x, y) => !globe.off && !(S && S.noGlobe) && globe.hit(x, y), wipes, down(x, y) { if (wipes()) { this.w = true; frost.wipe(x, y); } else { this.w = false; globe.held = true; globe.pull = 0; } }, move(x, y, dx) { if (this.w) { if (wipes()) frost.wipe(x, y); } else globe.pull = Math.max(-1.1, Math.min(1.1, dx / globe.circle().r * .85)); }, up(x, y, still) { globe.held = false; if (this.w) { frost.lift(); return; } if (still && performance.now() - lastTap > 900) { lastTap = performance.now(); if (S.again) S.again(); else { snd.shake(); globe.jolt(S === cover ? 1 : .7); if (S === cover) globe.energy = 1.2; } } }, cancel() { globe.held = false; frost.lift(); } } };

async function start() {
  layout(); try { await Promise.race([Promise.all(["800 40px 'Shantell Sans'", "700 40px 'Shantell Sans'", "800 40px 'Nunito'", "700 40px 'Andika'"].map(f => document.fonts.load(f, 'aПˈ'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const low = (navigator.deviceMemory || 8) <= 3; try { globe = new Globe($('#globe'), { low }); } catch (e) { globe = new FlatGlobe($('#globe'), PICS); } frost = new Rime($('#frost'), globe); setTimeout(() => frost.ahead(), 1200);
  listen(hooks); tap(bNext, () => snd.press(next)); tap($('#bBack'), () => snd.press(prev)); tap($('#bAgain'), () => S.again && S.again()); tap($('#bList'), () => { snd.tap(); openList(); }); tap($('#bPen'), () => { tool.pen = !tool.pen; $('#bPen').classList.toggle('on', tool.pen); snd.tap(); }); tap($('#bWipe'), () => { ink.clear(); snd.tap(); }); tap($('#list'), close);
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (!$('#list').hidden) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); wake(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); wake(); prev(); } });
  layout(); go(0); globe.prepare(SL.flatMap((_, i) => worldsOf(i))); window.__deck = { go, next, prev, globe, frost, snd, SL, get state() { return state; }, get cur() { return cur; }, get S() { return S; } }; document.documentElement.dataset.ready = '1';
}
start();
