import gsap from 'gsap';
import { Town } from './town.js';
import { FlatTown } from './flat.js';
import { film, LEAD, TAIL, PART } from './film.js';
import { SCENES, OWN } from './scenes.js';
import { LINES, TOTAL, BARS, WORDS, PICK, ASK, READY, OOPS, REPLY, MINE } from './data.js';
import { redInk } from '../../new-year/src/ink.js';
import { listen, tap, soft, dragger, tool } from '../../new-year/src/input.js';
import { snd, voice, wake } from './sound.js';
import PICS from 'virtual:thumbs';
import PHOTO from 'virtual:photos';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const mark = s => s.replace(/\*(.+?)\*/g, '<em>$1</em>'), wait = (s, f) => gsap.delayedCall(s, f), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const frame = $('#frame'), stage = $('#stage'), body = document.body, bNext = $('#bNext'), veil = $('#veil');
const I = { arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>', wave: '<svg class="wv" viewBox="0 0 24 24"><path d="M4 9.5v5h3.4L12 18.4V5.6L7.4 9.5z"/><path class="w1" d="M15 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>', play: '<svg class="pp" viewBox="0 0 24 24"><path class="a" d="M8 5.2v13.6L19 12z"/><path class="b" d="M7.2 5.4h3.2v13.2H7.2zM13.6 5.4h3.2v13.2h-3.2z"/></svg>', send: '<svg viewBox="0 0 24 24"><path d="M20.5 4 3.5 10.6l6.6 2.8 2.8 6.6zM10.1 13.4 20.5 4"/></svg>' };
let town, port = false, K = 1, cur = -1, S = null, root = null, busyTill = 0;
const later = new Set(), soon = (s, f) => { const c = wait(s, () => { later.delete(c); f(); }); later.add(c); return c; }, clearSoon = () => { later.forEach(c => c.kill()); later.clear(); };

/* ---------- what the child has done ---------- */
const blank = n => Array.from({ length: n }, () => ({ done: 0, miss: 0 }));
const fresh = () => ({ pick: blank(1), ask: {}, ready: blank(READY.length), oops: blank(OOPS.length), answer: blank(REPLY.words.length), sent: false, mine: {} });
let state = fresh();
const stars = () => ['pick', 'ready', 'oops', 'answer'].flatMap(k => state[k]).map(q => q.done && !q.miss), first = a => { const i = a.findIndex(q => !q.done); return i < 0 ? a.length - 1 : i; }, all = a => a.every(q => q.done);

/* ---------- little things ---------- */
const ring = on => bNext.classList.toggle('ring', !!on);
function sparkle(e, n = 16) { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, fx = $('#fx'); ['#c9807a', '#d9b06a', '#86ad9a', '#8fabc0', '#d3a5b0', '#ffffff'].forEach((c, k, a) => { for (let i = k; i < n; i += a.length) { const p = el('i'); p.style.background = c; fx.append(p); const q = Math.random() * Math.PI * 2, d = 50 + Math.random() * Math.min(150, b.width * .45); gsap.set(p, { left: x, top: y, rotation: Math.random() * 360 }); gsap.to(p, { x: Math.cos(q) * d * 1.3, y: Math.sin(q) * d * .8 - 30, rotation: '+=260', duration: .55, ease: 'power2.out' }); gsap.to(p, { y: '+=90', opacity: 0, duration: .8, delay: .5, ease: 'power1.in', onComplete: () => p.remove() }); } }); }
const shake = e => gsap.fromTo(e, { x: 0 }, { keyframes: { x: [0, -11, 10, -8, 6, -3, 0] }, duration: .5, ease: 'none', overwrite: true, clearProps: 'transform' });
function wrong(...L) { snd.bad(); L.forEach(e => { e.classList.add('no'); shake(e); soon(.95, () => e.classList.remove('no')); }); }
function fit(e, max, min = 54) { let s = max; const w = e.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(e.parentElement).paddingLeft); e.style.fontSize = s + 'px'; while (s > min && e.scrollWidth > w) { s -= 3; e.style.fontSize = s + 'px'; } }
const dots = (list, r) => `<div class="dots">${list.map((q, i) => `<i class="${q.done ? 'on' : ''} ${i === r ? 'me' : ''}"></i>`).join('')}</div>`;
const rise = (es, d = 0) => gsap.fromTo(es, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .07, delay: d, ease: 'power2.out', clearProps: 'transform,opacity' });
const hop = e => gsap.fromTo(e, { scale: .82 }, { scale: 1, duration: .45, ease: 'back.out(2.2)', clearProps: 'transform' });
const task = (n, t) => `<header class="task"><b>(Ex. ${n})</b><span>${t}</span><i>LISTENING</i></header>`;
/* the Russian translation is never there at once: one small button opens it */
const rus = t => `<div class="rus"><p class="ru">${t}</p><button>Перевод</button></div>`;
const setRu = r => tap($('.rus button', r), b => { if (b.disabled) return; snd.tap(); b.disabled = true; r.classList.add('open'); gsap.fromTo($$('.ru,.tr', r), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .12, ease: 'power2.out', overwrite: true, clearProps: 'transform' }); });

/* ---------- a word in the hand: it follows the finger, lands in its place or flies home ---------- */
let inHand = null;
function lifted(e) { const a = e.getBoundingClientRect(), g = e.cloneNode(true); g.classList.remove('press', 'no', 'me'); g.removeAttribute('data-t'); g.classList.add('fly'); g.style.cssText = `width:${e.offsetWidth}px;height:${e.offsetHeight}px`; gsap.set(g, { x: a.left, y: a.top, scale: K, transformOrigin: '0 0' }); body.append(g); e.classList.add('gone'); return g; }
function land(g, to, done) { inHand = g; const b = to.getBoundingClientRect(), s = Math.min(K, b.height / g.offsetHeight, Math.max(.4 * K, b.width / g.offsetWidth)); gsap.to(g, { x: b.left + (b.width - g.offsetWidth * s) / 2, y: b.top + (b.height - g.offsetHeight * s) / 2, scale: s, duration: .34, ease: 'power2.inOut', onComplete: () => { g.remove(); if (inHand === g) inHand = null; done(); } }); }
function home(g, e, bad) { inHand = g; const a = e.getBoundingClientRect(); gsap.to(g, { x: a.left, y: a.top, scale: K, duration: .34, ease: 'power2.inOut', onComplete: () => { g.remove(); if (inHand === g) inHand = null; e.classList.remove('gone'); bad && wrong(e); } }); }
function carry(e, spots, dropIt) {
  let g = null, dx, dy, over = null; const near = () => { const a = g.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2; let best = null, bd = 1e9; spots().forEach(t => { const b = t.getBoundingClientRect(), d = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)); if (d < bd) { bd = d; best = t; } }); return bd < 34 ? best : null; }, light = t => { if (t === over) return; over && over.classList.remove('over'); over = t; t && t.classList.add('over'); };
  dragger(e, { start(x, y) { if (inHand || e.classList.contains('gone')) { g = null; return; } const a = e.getBoundingClientRect(); dx = x - a.left; dy = y - a.top; snd.pick(); g = inHand = lifted(e); gsap.to(g, { scale: K * 1.05, duration: .15 }); }, move(x, y) { if (!g) return; gsap.set(g, { x: x - dx, y: y - dy }); light(near()); }, cancel() { if (!g) return; light(null); home(g, e); g = null; }, end() { if (!g) return; const t = near(), q = g; g = null; light(null); if (!t) return home(q, e); if (!dropIt(t, q)) home(q, e, true); } });
}
const dropAll = () => { $$('.fly').forEach(e => { gsap.killTweensOf(e); e.remove(); }); inHand = null; };

/* ---------- Aunt Lucy's recording ---------- */
/* the cartoon goes with the voice: whoever moves the voice, moves the film */
const reel = { tl: null, open() { this.shut(); this.tl = film(town); town.lips = null; }, see(t) { if (this.tl) { this.tl.time(t + LEAD); town.stir(.5); } }, play(a, b, end) { town.lips = voice.lip; voice.play(a, b, () => { town.lips = null; this.see(b); end && end(); }); }, stop() { voice.pause(); if (town) town.lips = null; }, shut() { voice.pause(); if (this.tl) { this.tl.kill(); this.tl = null; } if (town) town.lips = null; } };
const watch = new Set(); let lastT = -9; gsap.ticker.add(() => { if (voice.on || voice.t !== lastT) { const t = voice.now(); lastT = voice.on ? -9 : voice.t; if (reel.tl && voice.on) reel.see(t); watch.forEach(f => f(t)); } });
/* a sentence word by word: the word that sounds now is lit */
const spell = i => LINES[i].w.map(w => `<span class="w" data-a="${w.a}" data-b="${w.b}">${w.t}</span>`).join(' ');
const follow = (r, t) => $$('.w', r).forEach(e => { const on = voice.on && t >= +e.dataset.a - .03 && t < +e.dataset.b + .04; if (on !== e.classList.contains('now')) e.classList.toggle('now', on); });
const mmss = t => `0:${String(Math.floor(clamp(t, 0, 59))).padStart(2, '0')}`;
/* the voice message like in a telephone: one ▶/⏸, the line may be touched anywhere */
function player(host) {
  const bars = [...BARS].map((c, i) => { const h = 8 + (c.charCodeAt(0) - 97) * 4.8; return `<rect x="${i * 10}" y="${(84 - h) / 2}" width="6" height="${h}" rx="3"/>`; }).join(''), svg = c => `<svg class="${c}" viewBox="0 0 836 84" preserveAspectRatio="none">${bars}</svg>`;
  host.innerHTML = `<img src="${PICS.lucy}" alt=""><button class="pb" aria-label="Слушать или пауза">${I.play}</button><button class="line" aria-label="Перемотка">${svg('b0')}<u>${svg('b1')}</u></button><time>${mmss(TOTAL)}</time>`;
  const u = $('u', host), b = $('.pb', host), l = $('.line', host), tm = $('time', host), draw = t => { const k = clamp(t / TOTAL, 0, 1); u.style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`; b.classList.toggle('on', voice.on); tm.textContent = voice.on || k > .002 && k < .998 ? mmss(t) : mmss(TOTAL); }; voice.pause(); voice.t = 0; draw(0); watch.add(draw);
  const run = t => { voice.play(t, TOTAL, () => { voice.t = 0; draw(0); }); }, where = x => { const r = l.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, .985) * TOTAL; }; tap(b, () => { if (voice.on) { voice.pause(); draw(voice.t); } else run(voice.t > TOTAL - .3 ? 0 : voice.t); }); let was = false; tap(l, (e, x) => { if (x != null) run(where(x)); }); dragger(l, { start(x) { was = voice.on; voice.pause(); voice.t = where(x); draw(voice.t); }, move(x) { voice.t = where(x); draw(voice.t); }, end(x) { voice.t = where(x); draw(voice.t); if (was) run(voice.t); }, cancel() { draw(voice.t); } });
  return { off: () => watch.delete(draw), draw };
}

/* ---------- the town changes behind a breath of snow ---------- */
let scene = null, token = 0;
function show(f, { now = false, d = 1.7, then } = {}) {
  const me = ++token, set = () => { if (me !== token) return; town.frame(null); town.reset(); const s = f(town); const q = town.shotOf(s); town.shot({ ...q, w: q.w * 1.16, h: q.h * 1.16, el: q.el + 3, az: q.az - 5 }, { now: true }); place(true); town.shot(s, { d, ease: 'power2.out' }); then && then(); };
  gsap.killTweensOf(veil); if (now) { set(); gsap.set(veil, { opacity: 0, visibility: 'hidden' }); return; } gsap.to(veil, { autoAlpha: 1, duration: .2, ease: 'power1.in', onComplete: () => { set(); gsap.to(veil, { autoAlpha: 0, duration: .55, delay: .04, ease: 'power1.out' }); } });
}
const still = name => { if (town.flat) town.pic(name); };

/* ---------- slides ---------- */
const cover = { theme: 'snow', name: 'cover', scene: true, bare: true, build(r) { r.classList.add('cover'); r.innerHTML = `<div class="slot"></div><h1>${[...'A message for Sam'].map(c => `<b>${c === ' ' ? '&nbsp;' : c}</b>`).join('')}</h1><p>Aunt Lucy’s winter invitation</p><button class="go">Start ${I.arrow}</button>`; tap($('.go', r), () => snd.press(() => go(cur + 1))); gsap.fromTo($$('h1 b', r), { opacity: 0, y: -40, rotation: () => Math.random() * 20 - 10 }, { opacity: 1, y: 0, rotation: 0, duration: .6, stagger: .035, delay: .3, ease: 'back.out(1.7)', clearProps: 'transform' }); rise([$('p', r), $('.go', r)], .9); }, enter() { still('cover'); show(SCENES.cover, { now: !this.seen, d: 2.6 }); this.seen = true; } };

/* a word, its picture in the town and Aunt Lucy's own voice */
const word = w => ({ theme: w.c, name: w.id, scene: true, build(r) {
  r.classList.add('wordy'); r.style.setProperty('--c', `var(--${w.c})`); r.innerHTML = `<div class="slot"></div><div class="leaf"><h2 class="word"><span>${[...w.en].map(c => `<b>${c}</b>`).join('')}</span></h2><button class="ipa">[${w.ipa}]${I.wave}</button>${rus(w.ru)}<div class="rule"></div><p class="sen">${mark(w.s)}</p><p class="tr">${w.t}</p></div>`;
  const f = $('.leaf', r); setRu(f); soft($('.word', r), () => this.speak()); tap($('.ipa', r), () => this.speak()); fit($('.word', r), 112); rise($$('.leaf>*', r), .25); },
  enter() { still(w.id); show(SCENES[w.id]); soon(1.5, () => this.speak()); }, again() { snd.shake(); show(SCENES[w.id]); soon(1.1, () => this.speak()); },
  speak() { const [a, b] = w.cut, B = $$('.word b', root), e = $('.ipa', root); town.lips = w.id === 'aunt' ? voice.lip : null; town.p.lucy.st.say = 1; voice.play(a, b, () => { town.lips = null; e.classList.remove('on'); }); e.classList.add('on'); gsap.fromTo(B, { y: 0 }, { keyframes: { y: [0, -11, 0] }, duration: .42, ease: 'sine.inOut', stagger: Math.min(.09, (b - a) * .55 / B.length), overwrite: 'auto', clearProps: 'transform' }); } });

/* Ex. 3a */
const pick = { theme: 'paper', name: 'pick', game: 'Listen to Aunt Lucy', ex: '3a', build(r) {
  r.classList.add('ex', 'pick'); r.innerHTML = `${task('3a', 'Listen to Aunt Lucy. What does she invite Sam to do?')}<h2 class="ttl">A message for Sam</h2><div class="vm"></div><div class="three"></div><p class="band">Lucy wants Sam to <em class="hole"></em></p>`; this.v = player($('.vm', r));
  this.b = PICK.map(p => { const b = el('button', 'shot', `<img src="${PHOTO[p.p]}" alt=""><span><i>${p.l}</i><b>${p.t}</b></span>`); b.p = p; tap(b, () => this.choose(b)); $('.three', r).append(b); return b; }); rise([$('.ttl', r), $('.vm', r), ...this.b, $('.band', r)], .1); if (state.pick[0].done) this.solve(true); },
  enter() {}, choose(b) { const q = state.pick[0]; if (q.done) { if (b.p.ok) snd.tap(); return; } if (!b.p.ok) { q.miss = 1; return wrong(b); } q.done = 1; voice.pause(); this.v.draw(voice.t); this.solve(); snd.good(); sparkle(b, 24); },
  solve(now) { const b = this.b[1], h = $('.hole', root || document) || $('.pick .hole'); b.classList.add('ok'); this.b.forEach(x => x !== b && x.classList.add('dim')); const t = $$('.pick .hole').pop(); t.textContent = 'go ice skating.'; t.className = 'fill'; now || hop(t); soon(.1, () => ring(true)); }, leave() { this.v.off(); voice.pause(); } };

/* Ex. 3b: lines to write on; a finger opens the answer */
const ask = { theme: 'paper', name: 'ask', pic: 'time', game: 'Sam’s Saturday', ex: '3b', build(r) {
  r.classList.add('ex', 'ask'); r.innerHTML = `${task('3b', 'Listen again. Write short answers to questions 1–6.')}<div class="two"><h2 class="ttl">Sam’s Saturday</h2><div class="vm small"></div></div><div class="rows"></div>`; this.v = player($('.vm', r));
  this.rw = ASK.map(([q, a, l], i) => { const e = el('div', 'row', `<i>${i + 1}</i><p>${q}</p><button class="ear" aria-label="Послушать предложение ещё раз">${I.wave}</button><div class="ans" aria-label="Ответ"><span>${a}</span></div>`); tap($('.ear', e), b => { const L = LINES[l], on = b.classList.contains('on'); this.quiet(); if (on) { voice.pause(); return; } b.classList.add('on'); voice.play(L.from - .12, L.to + .12, () => { b.classList.remove('on'); voice.t = 0; this.v.draw(0); }); }); soft($('.ans', e), () => this.open(e, i)); if (state.ask[i]) e.classList.add('open'); $('.rows', r).append(e); return e; }); rise([$('.two', r), ...this.rw], .1); },
  enter() { this.w = t => { if (voice.on && voice.now() < .4) this.quiet(); }; tap($('.pb', root), ((f) => f)(() => { this.quiet(); if (voice.on) { voice.pause(); this.v.draw(voice.t); } else voice.play(voice.t > TOTAL - .3 ? 0 : voice.t, TOTAL, () => { voice.t = 0; this.v.draw(0); }); })); this.check(); },
  quiet() { this.rw.forEach(e => $('.ear', e).classList.remove('on')); }, check() { ring(ASK.every((_, i) => state.ask[i])); },
  open(e, i) { const v = !state.ask[i]; state.ask[i] = v; e.classList.toggle('open', v); if (v) { snd.fit(); gsap.fromTo($('.ans span', e), { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% 0% -10% 0)', duration: .3 + ASK[i][1].length * .028, ease: 'none', clearProps: 'clipPath' }); } else snd.tap(); this.check(); }, leave() { this.v.off(); voice.pause(); } };

/* the cartoon to the whole recording */
const movie = { theme: 'snow', name: 'film', pic: 'cover', scene: true, game: 'Watch and listen', build(r) {
  r.classList.add('film'); r.innerHTML = `<div class="slot"></div><div class="cap leaf"><button class="pb" aria-label="Смотреть или пауза">${I.play}</button><div class="cw"><p></p><div class="parts">${LINES.map((_, i) => `<button aria-label="Предложение ${i + 1}"><u></u></button>`).join('')}</div></div></div>`; tap($('.pb', r), () => this.flip()); this.pt = $$('.parts button', r); this.pt.forEach((b, i) => tap(b, () => { snd.tap(); this.run(PART[i][0]); })); rise($('.cap', r), .3); },
  enter() { still('aunt'); this.i = -1; this.ready = false; this.t = -LEAD; const me = ++token; $('.cap p', root).textContent = 'Watch and listen.'; gsap.killTweensOf(veil); gsap.to(veil, { autoAlpha: 1, duration: .2, onComplete: () => { if (me !== token) return; town.frame(null); reel.open(); town.S.snow = .25; reel.see(-LEAD); place(true); this.ready = true; if (this.go0) { this.go0 = false; this.run(-LEAD); } gsap.to(veil, { autoAlpha: 0, duration: .55, delay: .04 }); } }); watch.add(this.f = t => this.tell(t)); this.tell(-LEAD); },
  flip() { if (!this.ready) { this.go0 = true; return; } if (voice.on) { this.t = voice.now(); reel.stop(); this.t = voice.t; this.mark(); } else this.run(this.t >= TOTAL + TAIL - .05 ? -LEAD : this.t); },
  run(t) { if (!this.ready) return; ring(false); reel.see(t); reel.play(t, TOTAL + TAIL, () => { this.t = TOTAL + TAIL; this.mark(); ring(true); this.over = true; }); this.mark(); },
  mark() { $('.pb', root) && $('.pb', root).classList.toggle('on', voice.on); },
  tell(t) { if (!root || S !== this) return; if (!voice.on && !this.seenAny) { this.pt.forEach(b => { $('u', b).style.transform = 'scaleX(0)'; }); } if (voice.on) { this.seenAny = true; let i = PART.findIndex(([a, b]) => t >= a && t < b); if (i < 0) i = LINES.length - 1; if (i !== this.i) { this.i = i; $('.cap p', root).innerHTML = spell(i); town.flat && town.pic(FILMPICS[i]); } this.pt.forEach((b, j) => { const [a, z] = PART[j]; $('u', b).style.transform = `scaleX(${clamp((t - a) / (z - a), 0, 1)})`; b.classList.toggle('me', j === i); }); } follow(root, t); },
  touch() { this.flip(); return true; }, leave() { watch.delete(this.f); reel.shut(); this.seenAny = false; } };
const FILMPICS = ['aunt', 'days', 'skating', 'tree', 'scarf', 'cold', 'chocolate', 'aunt', 'cousin', 'cover'];

/* the text of the message */
const BOOK = [[0], [1, 2], [3], [4, 5], [6], [7, 8], [9]];
const read = { theme: 'paper', name: 'read', pic: 'lucy', scene: true, inset: true, game: 'Read the message', build(r) {
  r.classList.add('read'); r.innerHTML = `<div class="leaf txt"><h2 class="ttl">A message for Sam</h2>${BOOK.map(L => `<p>${L.map(i => `<button class="sn" data-i="${i}">${spell(i)}</button>`).join(' ')}</p>`).join('')}</div><div class="slot"></div><div class="tra"><button class="pb" aria-label="Слушать или пауза">${I.play}</button><div class="rus"><p class="ru"></p><button>Перевод</button></div></div>`;
  this.s = $$('.sn', r); this.s.forEach(b => soft(b, () => { this.say(+b.dataset.i); })); tap($('.tra .pb', r), () => this.flip()); tap($('.tra .rus button', r), b => { snd.tap(); this.ru(true); }); rise([$('.txt', r), $('.tra', r)], .15); },
  enter() { still('aunt'); this.i = 0; this.all = false; const me = ++token; this.ready = false; gsap.killTweensOf(veil); town.cv.style.opacity = 0; const t0 = town.off ? .05 : .22; soon(t0, () => { if (me !== token) return; town.off = false; town.cv.style.visibility = ''; place(true); reel.open(); reel.see(0); this.win(); this.ready = true; gsap.to(town.cv, { opacity: 1, duration: .4, clearProps: 'opacity' }); }); watch.add(this.f = t => this.tell(t)); this.mark(); this.ru(false); },
  win() { const s = $('.slot', root).getBoundingClientRect(); town.frame([s.left, s.top, s.width, s.height], 36 * K); },
  ru(v) { const t = $('.tra', root), e = $('.ru', t); e.textContent = LINES[this.i].ru; t.classList.toggle('open', v); if (v) gsap.fromTo(e, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .4, clearProps: 'transform' }); },
  mark() { this.s.forEach(b => b.classList.toggle('me', +b.dataset.i === this.i)); $('.tra .pb', root).classList.toggle('on', voice.on); town.flat && town.pic(FILMPICS[this.i]); },
  pickI(i) { if (i !== this.i) { this.i = i; this.ru(false); } this.mark(); },
  say(i) { if (!this.ready) return; this.all = false; this.i !== i && this.ru(false); this.i = i; reel.see(PART[i][0]); reel.play(Math.max(-.35, PART[i][0]), LINES[i].to + .35, () => { this.at = null; this.mark(); }); this.mark(); },
  flip() { if (!this.ready) return; if (voice.on) { this.at = voice.now(); reel.stop(); this.at = voice.t; this.mark(); return; } this.all = true; const a = this.at != null && this.at < TOTAL ? this.at : this.over ? -.35 : Math.max(-.35, PART[this.i][0]); this.over = false; reel.see(a); reel.play(a, TOTAL + TAIL, () => { this.over = true; this.at = null; this.mark(); ring(true); }); this.mark(); },
  tell(t) { if (!root || S !== this) return; if (voice.on) { let i = PART.findIndex(([a, b]) => t >= a + .1 && t < b + .1); if (i < 0) i = t < 1 ? 0 : LINES.length - 1; if (i !== this.i && this.all) this.pickI(i); } follow(root, t); },
  leave() { watch.delete(this.f); reel.shut(); this.at = null; town.cv.style.opacity = ''; } };

/* help Sam get ready: the town shows every answer */
const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const RS = ['days', 'places', 'time', 'bring', 'drink', 'who'];
const ready = { theme: 'pine', name: 'ready', pic: 'days', scene: true, game: 'Help Sam get ready', build(r) { r.classList.add('ready'); r.style.setProperty('--c', 'var(--pine)'); r.innerHTML = '<div class="slot"></div><div class="leaf"></div><i class="grip" hidden></i>'; },
  enter(dir) { this.r = dir < 0 ? READY.length - 1 : first(state.ready); this.round(); },
  round() { const R = READY[this.r], q = state.ready[this.r], L = $('.leaf', root); clearSoon(); reel.stop(); still(RS[this.r]); this.turning = false; this.k = 12; L.innerHTML = `<h2 class="h">Help Sam get ready!</h2><p class="q"><i>${this.r + 1}</i>${R.q}</p><div class="opts"></div>${dots(state.ready, this.r)}`; const o = $('.opts', L);
    if (R.turn) { o.innerHTML = `<p class="do">Turn the clock hand.</p><p class="big"><span>${HOURS[0]}</span> o’clock</p>`; } else R.o.forEach(t => { const b = el('button', 'opt', t); b.t = t; o.append(tap(b, () => this.choose(b))); });
    rise(L.children, .15); ring(q.done); $('.grip', root).hidden = true; show(SCENES[RS[this.r]], { then: () => { if (q.done) this.end(true); else if (R.turn) { this.turning = true; soon(1.75, () => this.grip()); } } }); if (q.done) this.paint(); },
  paint() { const R = READY[this.r], o = $('.opts', root); o.classList.add('done'); if (R.turn) $('.big span', o).textContent = 'two'; else $$('.opt', o).forEach(b => b.classList.toggle('ok', b.t === R.a)); $('.dots', root).outerHTML = dots(state.ready, this.r); },
  choose(b) { const R = READY[this.r], q = state.ready[this.r]; if (q.done) { if (b.t === R.a) this.speak(); return; } if (b.t !== R.a) { q.miss = 1; if (this.r === 0) town.to('S', { cal: b.t === 'Friday' ? 4 : 6, duration: .9 }); return wrong(b); } this.win(b); },
  win(b) { state.ready[this.r].done = 1; this.turning = false; $('.grip', root).hidden = true; snd.good(); sparkle(b, 14); this.paint(); this.end(); soon(.7, () => this.speak()); ring(true); if (all(state.ready)) soon(3.4, snd.win); },
  speak() { const L = LINES[READY[this.r].line]; town.p.lucy.st.say = 0; voice.play(L.from - .08, L.to + .1); },
  /* the town answers */
  end(now) { const d = now ? 0 : 1, { lucy, sam, ben } = town.p; if (town.flat) return; [() => { town.to('S', { cal: 5, duration: .9 * d }); d && town.jump('sam', 1).delay(.8); }, () => { Object.assign(sam.st, { wear: 1 }); town.shot({ at: [-.2, 1.08, -.85], az: 8, el: 5, w: 2.3, h: 2.35 }, { d: 1.6 * d, now }); Object.assign(lucy.st, { x: .66, z: -.72, ry: -.3 }); Object.assign(sam.st, { x: .14, z: -.66, ry: .3 }); d && town.wave('sam', 'l').delay(1.3); }, () => { town.to('S', { clock: 14, duration: .5 * d }); }, () => { if (now) { town.S.hang = 0; sam.st.wear = 1; } else { town.S.hang = 0; Object.assign(sam.st, { wear: 1, fly: 1 }); town.to('sam', { fly: 0, duration: 1 }); town.jump('sam', 1).delay(.6); } }, () => { town.to('S', { mug: 1, duration: 2.2 * d, ease: 'none' }); d && town.jump('sam', 1).delay(2); }, () => { if (now) Object.assign(ben.st, { x: -.5, z: 1.88, ry: -.2 }); else { const T = town.tl('pop'); T.to(ben.st, { up: .26, l: 2.4, r: 2.4, glad: 1, duration: .28, ease: 'power2.out' }, .1).to(ben.st, { x: -.5, z: 1.88, duration: .55, ease: 'power1.inOut' }, .1).to(ben.st, { up: 0, duration: .27, ease: 'power2.in' }, .38).to(ben.st, { l: .3, r: .3, glad: 0, ry: -.2, duration: .4 }, 1.7); town.jump('sam').delay(.6); } }][this.r](); town.stir(2); },
  /* the hand of the clock follows the finger from hour to hour */
  grip() { town.view && town.view(); const g = $('.grip', root), a = this.k % 12 / 12 * Math.PI * 2, c = town.clock.position, Y = town.clock.Y, p = town.flat ? null : town.px(c.clone().set(c.x + Math.sin(a) * .115, Y + Math.cos(a) * .115, c.z + .07)); if (!p) return; const f = frame.getBoundingClientRect(); g.hidden = false; g.style.left = (p[0] - f.left) / K + 'px'; g.style.top = (p[1] - f.top) / K + 'px'; },
  turnTo(x, y) { const c = town.clock.position, [a, b] = town.px(c.clone().setY(town.clock.Y)); let h = Math.round(Math.atan2(x - a, b - y) / (Math.PI / 6)); const k = this.k + ((h - this.k) % 12 + 18) % 12 - 6; if (k === this.k) return; this.k = k; snd.pick(); town.to('S', { clock: k, duration: .28 }); $('.big span', root).textContent = HOURS[(k % 12 + 12) % 12]; this.grip(); },
  drop() { if (!this.turning || !this.moved) return; this.moved = false; if (((this.k % 12) + 12) % 12 === 2) this.win($('.big', root)); else { state.ready[this.r].miss = 1; wrong($('.big', root)); } },
  next() { if (this.r >= READY.length - 1) return false; this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; this.r--; this.round(); return true; }, leave() { voice.pause(); this.turning = false; } };

/* one word in each sentence is wrong */
const oops = { theme: 'berry', name: 'oops', pic: 'bring', scene: true, game: 'Oops! Find the mistake', build(r) { r.classList.add('oops'); r.style.setProperty('--c', 'var(--berry)'); r.innerHTML = '<div class="slot"></div><div class="leaf"></div>'; },
  enter(dir) { this.r = dir < 0 ? OOPS.length - 1 : first(state.oops); this.ready = false; still('aunt'); const me = ++token; gsap.killTweensOf(veil); gsap.to(veil, { autoAlpha: 1, duration: .2, onComplete: () => { if (me !== token) return; town.frame(null); reel.open(); place(true); this.ready = true; this.look(); gsap.to(veil, { autoAlpha: 0, duration: .5 }); } }); this.round(); },
  look() { const [, , l] = OOPS[this.r]; reel.see(state.oops[this.r].done ? LINES[l].to : 25.9); },
  round() { const [t, a] = OOPS[this.r], q = state.oops[this.r], L = $('.leaf', root); clearSoon(); reel.stop(); L.innerHTML = `<h2 class="h">Oops!</h2><p class="do">One word is wrong. Find it.</p><p class="bub"></p><div class="ft"></div>${dots(state.oops, this.r)}`; const p = $('.bub', L); t.split(' ').forEach((s, i) => { const bad = s.includes('*'), m = s.match(/^(\*?)(.+?)(\*?)([.,!?]*)$/); if (i) p.append(' '); const b = el('button', 'wd', m[2]), n = el('span', 'nb'); b.bad = bad; n.append(soft(b, () => this.choose(b)), m[4]); p.append(n); });
    rise(L.children, .15); ring(q.done); if (q.done) this.paint(true); if (this.ready) this.look(); if (town.flat) town.pic('aunt'); },
  paint(now) { const [, a, l] = OOPS[this.r], b = $$('.wd', root).find(x => x.bad); b.classList.add('out'); const n = el('em', 'new', a); const g = b.parentElement; g.before(b, ' '); g.prepend(n); $('.bub', root).classList.add('done'); now || hop(n); $('.dots', root).outerHTML = dots(state.oops, this.r); },
  choose(b) { const q = state.oops[this.r], [, , l] = OOPS[this.r]; if (q.done) return this.play(); if (!b.bad) { q.miss = 1; return wrong(b); } q.done = 1; snd.good(); this.paint(); sparkle(b, 12); soon(.75, () => this.play()); ring(true); if (all(state.oops)) soon(5.6, snd.win); },
  play() { if (!this.ready) return; const l = OOPS[this.r][2]; reel.see(PART[l][0]); town.flat && town.pic(FILMPICS[l]); reel.play(PART[l][0], LINES[l].to + .3); },
  next() { if (this.r >= OOPS.length - 1) return false; this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; this.r--; this.round(); return true; }, leave() { reel.shut(); } };

/* Sam answers */
const answer = { theme: 'blue', name: 'answer', scene: true, game: 'Sam’s answer', build(r) { r.classList.add('answer'); r.style.setProperty('--c', 'var(--blue)'); let n = 0; r.innerHTML = `<div class="slot"></div><div class="leaf"><h2 class="h">Sam’s answer</h2><p class="do">Put the words into the message.</p><div class="bub">${REPLY.text.map(t => `<p>${t.replace(/ ?\[(.+?)\](\S*)/g, (_, w, e) => ` <span class="nb"><em class="hole" data-w="${w}"></em>${e}</span>`)}</p>`).join('')}</div><div class="box"></div></div>`;
  this.h = $$('.hole', r); this.h.forEach((h, i) => { h.q = state.answer[i]; if (h.q.done) this.sign(h, true); }); this.b = REPLY.words.map(t => { const b = el('button', 'chip', t); b.w = t; if (this.h.find(h => h.dataset.w === t).q.done) b.classList.add('gone'); tap(b, () => this.choose(b)); carry(b, () => this.h.filter(h => !h.q.done), (h, g) => this.put(b, h, g)); $('.box', r).append(b); return b; }); if (all(state.answer)) this.sendBtn(r); rise($$('.leaf>*', r), .2); },
  enter() { still('answer'); show(SCENES.answer); this.aim(); }, aim() { this.at = this.h.find(h => !h.q.done); this.h.forEach(h => h.classList.toggle('me', h === this.at)); },
  sign(h, now) { h.textContent = h.dataset.w; h.classList.add('ok'); now || hop(h); },
  choose(b) { if (inHand || !this.at || b.classList.contains('gone')) return; if (this.at.dataset.w !== b.w) { this.at.q.miss = 1; return wrong(b); } this.put(b, this.at, lifted(b)); },
  put(b, h, g) { if (h.dataset.w !== b.w) { h.q.miss = 1; wrong(h); return false; } h.q.done = 1; land(g, h, () => { this.sign(h); snd.good(); this.aim(); if (all(state.answer)) { this.sendBtn(root); rise($('.go', root), .1); } }); return true; },
  sendBtn(r) { const x = $('.box', r); x.innerHTML = ''; x.classList.add('sent'); const b = el('button', 'go', `Send ${I.send}`); tap(b, () => this.send(b)); x.append(b); if (state.sent) ring(true); },
  send(b) { if (this.flying) return; this.flying = true; snd.shake(); state.sent = true; gsap.fromTo(b, { scale: 1 }, { scale: .94, duration: .12, yoyo: true, repeat: 1, clearProps: 'transform' }); const T = town.tl('send'); T.set(town.S, { way: -1, mail: 0 }).to(town.S, { mail: 1, duration: 1.7, ease: 'sine.inOut' }); soon(1.75, () => { this.flying = false; snd.win(); ring(true); town.jump('lucy', 2); town.wave('sam', 'l').delay(.4); sparkle($('.bub', root), 30); }); }, leave() { this.flying = false; } };

/* the child's own invitation */
const own = { theme: 'plum', name: 'own', pic: 'who', scene: true, game: 'My invitation', build(r) { r.classList.add('own'); r.style.setProperty('--c', 'var(--plum)'); r.innerHTML = `<div class="slot"></div><div class="leaf"><h2 class="h">My invitation</h2><p class="do">Choose the words. Read your message.</p><div class="lines">${MINE.map(m => `<div class="ln" data-k="${m.k}"><b>${m.l}</b><span>${m.o.map(([k, t]) => `<button class="chip" data-v="${k}">${t}</button>`).join('')}</span>${m.k === 'time' ? '<b>o’clock.</b>' : ''}</div>`).join('')}</div><div class="bub"></div></div>`;
  $$('.ln', r).forEach(L => $$('.chip', L).forEach(b => tap(b, () => this.set(L.dataset.k, b.dataset.v)))); this.r0 = r; this.text(); rise($$('.leaf>*', r), .2); },
  enter() { still('cover'); show(t => { const s = SCENES.still(t); t.p.ben.st.vis = 1; Object.assign(t.p.ben.st, { x: -.35, z: 1.85 }); Object.assign(t.p.sam.st, { wear: 1 }); return s; }); if (Object.keys(state.mine).length === MINE.length) ring(true); },
  set(k, v) { const m = state.mine; m[k] = v; snd.fit(); this.text(); still({ skate: 'skating', tree: 'tree', cafe: 'cafe', scarf: 'scarf', choc: 'chocolate', tea: 'chocolate' }[v] || 'cousin'); const f = k === 'time' ? OWN.time : OWN[v]; show(t => { const s = f(t); if (m.time) t.S.clock = k === 'time' ? 12 : +m.time; if (k === 'time') t.tl('hr').to(t.S, { clock: +v, duration: 1, ease: 'power2.inOut', delay: .5 }); return s; }, { then: () => { if (v === 'camera') soon(1.3, () => { const fl = el('i', 'flash'); body.append(fl); gsap.fromTo(fl, { opacity: .85 }, { opacity: 0, duration: .7, onComplete: () => fl.remove() }); }); } }); if (Object.keys(m).length === MINE.length && !this.full) { this.full = true; ring(true); soon(.5, snd.win); soon(.5, () => sparkle($('.bub', root), 30)); } },
  text() { const m = state.mine, r = this.r0; $$('.ln', r).forEach(L => $$('.chip', L).forEach(b => b.classList.toggle('on', m[L.dataset.k] === b.dataset.v))); const T = Object.fromEntries(MINE.map(x => [x.k, (x.o.find(o => o[0] === m[x.k]) || [])[1]])), w = k => T[k] ? `<em>${T[k]}</em>` : '<em class="gap3">…</em>'; $('.bub', r).innerHTML = `Hi! Are you free on Saturday? Let’s ${w('do')}! We can meet by the ${w('at')} at ${w('time')} o’clock. Bring your ${w('bring')}. After that, we can have ${w('eat')}. Can you come? Let me know!`; }, leave() { this.full = false; } };

const end = { theme: 'dusk', name: 'end', scene: true, build(r) { const st = stars(), n = st.filter(Boolean).length, star = '<path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/>'; r.classList.add('end'); r.innerHTML = `<div class="slot"></div><h1>See you on Saturday!</h1><div class="score"><div class="stars">${st.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${star}</svg>`).join('')}</div><span>${n} / ${st.length}</span><button class="go">Play again</button></div>`; tap($('.go', r), () => snd.press(() => { state = fresh(); go(0); })); rise([$('h1', r), $('.score', r)], .3); gsap.from($$('.stars svg', r), { scale: 0, duration: .35, stagger: .03, delay: .8, ease: 'back.out(2)', transformOrigin: '50% 50%' }); }, enter() { still('end'); show(SCENES.party, { d: 3 }); soon(1, snd.win); soon(1.2, () => sparkle($('h1', root), 44)); } };

const SL = [cover, ...WORDS.map(word), pick, ask, movie, read, ready, oops, answer, own, end];

/* ---------- moving between slides ---------- */
function away(v) { const c = town.cv; if (town.flat) { c.style.visibility = v ? 'hidden' : ''; return; } gsap.killTweensOf(c, 'opacity'); if (v) gsap.to(c, { opacity: 0, duration: .25, onComplete: () => { town.off = true; c.style.visibility = 'hidden'; } }); else if (town.off || c.style.opacity) { town.off = false; c.style.visibility = ''; gsap.to(c, { opacity: 1, duration: .3, clearProps: 'opacity' }); } }
function go(i, dir = 1) {
  if (i < 0 || i >= SL.length || i === cur) return; const old = root; clearSoon(); dropAll(); if (S && S.leave) S.leave(); voice.pause(); voice.t = 0; town.lips = null; ink.clear(); ring(false); cur = i; const was = S; S = SL[i]; if (old) { gsap.killTweensOf(old.querySelectorAll('*')); gsap.to(old, { opacity: 0, x: -30 * dir, duration: .22, ease: 'power1.in', onComplete: () => old.remove() }); $$('[data-t]', old).forEach(b => { b.disabled = true; b.removeAttribute('data-t'); }); old.classList.add('bye'); }
  root = el('section', 'sl'); frame.append(root); S.build(root); gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .35, delay: old ? .16 : 0, clearProps: 'opacity' }); body.classList.toggle('cov', !!S.bare); body.classList.toggle('dusk', S.theme === 'dusk'); body.classList.toggle('paper', !S.scene || !!S.inset); if (!S.inset) { if (S.scene && was && (!was.scene || was.inset)) { gsap.set(veil, { autoAlpha: 1 }); town.frame(null); } away(!S.scene); } if (!S.scene) { token++; gsap.killTweensOf(veil); gsap.set(veil, { autoAlpha: 0 }); } S.enter(dir); if (old) snd.shake();
  $('#bList span').textContent = `${i} / ${SL.length - 1}`; $('#bAgain').hidden = !S.again; wire();
}
/* a quick double tap turns one page, not two */
const page = f => { if (performance.now() < busyTill || inHand) return; f(); busyTill = performance.now() + 380; };
const turned = () => { ink.clear(); snd.shake(); }, next = () => page(() => { if (S.next && S.next()) return turned(); if (cur < SL.length - 1) go(cur + 1, 1); }), prev = () => page(() => { if (S.prev && S.prev()) return turned(); if (cur > 0) go(cur - 1, -1); });

/* ---------- sizes ---------- */
function layout() {
  const w = innerWidth, h = innerHeight, H = h - 76; port = w / H < 1; body.classList.toggle('port', port); const [fw, fh] = port ? [1000, 1400] : [1600, 1000]; K = Math.min(w / fw, H / fh); stage.style.transform = `scale(${K})`; stage.style.width = w / K + 'px'; stage.style.height = H / K + 'px'; frame.style.cssText = `width:${fw}px;height:${fh}px;left:${(w / K - fw) / 2}px;top:${Math.max(0, (H / K - fh) / 2)}px`; town && town.resize(w, h); ink.size(w, h); wire(true);
}
function place(now) { const s = $('.slot', root); if (!s || !town) return; const f = frame.getBoundingClientRect(); town.slot(f.left + s.offsetLeft * K, f.top + s.offsetTop * K, s.offsetWidth * K, s.offsetHeight * K, now); }
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const was = port; layout(); if (!S) return; if (was !== port) { const i = cur; if (S.leave) S.leave(); root.remove(); root = null; cur = -1; S = null; go(i, 1); } else { place(true); if (S.win && S.ready) S.win(); if (S.turning) S.grip(); } if (!$('#list').hidden) openList(); }, 120); });

/* a string of little lamps on top shows how far we are */
function wire(force) { const s = $('#wire'), n = SL.length; if (force || !s.childElementCount) { const w = stage.clientWidth || 1600, m = port ? 4 : 5, step = w / m, y0 = 6, sg = port ? 20 : 24, y = x => { const t = (x % step) / step; return y0 + sg * 4 * t * (1 - t); }; let d = ''; for (let i = 0; i <= m * 14; i++) { const x = i / (m * 14) * w; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(i % 14 ? y(x) : y0).toFixed(1)}`; } s.innerHTML = `<path class="cord" d="${d}"/>` + SL.map((q, i) => { const x = (i + .5) / n * w; return `<g class="c${i % 4}" transform="translate(${x.toFixed(1)} ${(y(x) + 2).toFixed(1)}) scale(${q.game ? 1.25 : 1})"><rect x="-5" y="0" width="10" height="9" rx="2.5"/><path d="M0 8C9 12 10.500 21 0 29C-10.500 21 -9 12 0 8Z"/></g>`; }).join(''); }
  $$('g', s).forEach((c, i) => c.setAttribute('class', `c${i % 4}${i <= cur ? ' on' : ''}${i === cur ? ' me' : ''}`)); }

/* ---------- red ink ---------- */
const ink = redInk($('#ink'), v => { $('#bWipe').hidden = !v; });

/* ---------- all pages ---------- */
function openList() { reel.stop(); const L = $('#list'), w = innerWidth, h = innerHeight, [sw, sh] = port ? [980, 1400] : [1560, 940], k = Math.min((w - 24) / sw, (h - 24) / sh); L.innerHTML = ''; const s = el('div', '', `<header><span>Words, exercises and games</span><button aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="grid"></div>`); s.id = 'sheet'; s.style.cssText = `width:${sw}px;height:${sh}px;left:${(w - sw * k) / 2}px;top:${(h - sh * k) / 2}px;transform:scale(${k})`;
  tap($('header button', s), close); SL.forEach((q, i) => { if (q === cover || q === end) return; const b = el('button', 'tile' + (q.game ? ' game' : '') + (i === cur ? ' me' : ''), `<img src="${q === pick ? PHOTO.skate : PICS[q.pic || q.name] || PICS.cover}" alt=""><span>${q.ex ? `<i>Ex. ${q.ex}</i> ` : ''}${q.game || WORDS[i - 1].en}</span>`); $('.grid', s).append(tap(b, () => snd.press(() => { close(); if (i !== cur) go(i, i > cur ? 1 : -1); }))); });
  L.append(s); L.hidden = false; gsap.fromTo(L, { opacity: 0 }, { opacity: 1, duration: .25 }); if (S.mark) S.mark(); }
const close = () => { $('#list').hidden = true; };

/* ---------- touches ---------- */
let lastPoke = 0; const onLeaf = (x, y) => $$('.leaf,.tra,.score', root).some(e => { const b = e.getBoundingClientRect(); return x > b.left && x < b.right && y > b.top && y < b.bottom; }), byClock = (x, y) => { if (!S.turning || town.flat) return false; const c = town.clock.position, [a, b] = town.px(c.clone().setY(town.clock.Y)), [, t] = town.px(c.clone().setY(town.clock.Y + .24)); return Math.hypot(x - a, y - b) < Math.abs(b - t) * 1.25; };
const hooks = { wake, modal: () => !$('#list').hidden, ink, globe: {
  hit(x, y) { this.near = false; if (!S || !S.scene || town.off || town.flat && !S.touch || y > innerHeight - (S.bare ? 0 : 76) || !town.inside(x, y) || onLeaf(x, y)) return false; this.near = byClock(x, y); return true; }, wipes() { return this.near; },
  down(x, y) { this.turn = this.near; this.d = 0; if (this.turn) { S.moved = true; S.turnTo(x, y); } }, move(x, y, dx) { if (this.turn) { if (S.turning) S.turnTo(x, y); } else if (Math.abs(dx) > 10) { this.d = dx; if (!town.flat) { town.yaw = clamp(dx / innerWidth * 60, -16, 16); town.stir(); } } },
  up(x, y, still) { if (this.turn) { S.turning && S.drop(); return; } this.back(); if (!still || performance.now() - lastPoke < 500) return; lastPoke = performance.now(); if (S.touch && S.touch()) return; if (voice.on && reel.tl) return; if (S.inset) return; if (!town.flat && town.poke(x, y)) snd.tap(); }, cancel() { if (this.turn) S.turning && S.drop(); else this.back(); }, back() { if (!town.flat && town.yaw) gsap.to(town, { yaw: 0, duration: .8, ease: 'power2.out', onUpdate: () => town.stir(.2) }); } } };

async function start() {
  layout(); try { await Promise.race([Promise.all(["800 40px 'Shantell Sans'", "700 40px 'Shantell Sans'", "800 40px 'Nunito'", "700 40px 'Andika'"].map(f => document.fonts.load(f, 'aПˈ'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const low = (navigator.deviceMemory || 8) <= 3; try { town = new Town($('#town'), { low }); } catch (e) { town = new FlatTown($('#town'), PICS); }
  listen(hooks); tap(bNext, () => snd.press(next)); tap($('#bBack'), () => snd.press(prev)); tap($('#bAgain'), () => S.again && S.again()); tap($('#bList'), () => { snd.tap(); openList(); }); tap($('#bPen'), () => { tool.pen = !tool.pen; $('#bPen').classList.toggle('on', tool.pen); snd.tap(); }); tap($('#bWipe'), () => { ink.clear(); snd.tap(); }); tap($('#list'), close);
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (!$('#list').hidden) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); wake(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); wake(); prev(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && voice.on) { if (S.flip) S.flip(); else voice.pause(); } });
  layout(); go(0); window.__deck = { gsap, go, next, prev, town, snd, voice, reel, SL, get state() { return state; }, get cur() { return cur; }, get S() { return S; } }; document.documentElement.dataset.ready = '1';
}
start();
