/* Part 3 of the New Year snow globe: “What's your New Year's resolution? Complete, then draw.”
   Lulu and baby Betsy have come out of the globe; every promise comes alive inside the glass; the child's own card ends up there too. */
import gsap from 'gsap';
import { Globe } from '../../new-year/src/globe.js';
import { FlatGlobe } from '../../new-year/src/flat.js';
import { Frost } from '../../new-year/src/frost.js';
import { redInk } from '../../new-year/src/ink.js';
import { snd, wake } from '../../new-year/src/sound.js';
import { listen, tap, soft, dragger, tool } from './input.js';
import { WORLDS, YEAR } from './scenes.js';
import { Host, FlatHost } from './host.js';
import { CW, CH, PAD, drawCard, together, Paper, ahead } from './card.js';
import { IDEAS, I, LULU_EN, LULU_RU, BUILD, GUESS, VERBS, CRAYONS, AT, BALL } from './data.js';
import PICS from 'virtual:thumbs';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const frame = $('#frame'), stage = $('#stage'), body = document.body, bNext = $('#bNext'), arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>', pencil = '<svg viewBox="0 0 24 24"><path d="m5 19 1-4.2L15.6 5.2a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L9.2 18z"/><path d="m13.8 7 3.2 3.2"/></svg>';
const undoI = '<svg viewBox="0 0 24 24"><path d="M9 6 4.500 10.500 9 15"/><path d="M4.800 10.500H15a4.500 4.500 0 0 1 0 9h-3"/></svg>', rubI = '<svg viewBox="0 0 24 24"><path d="m4.500 14.500 8.800-8.800a2 2 0 0 1 2.800 0l2.700 2.700a2 2 0 0 1 0 2.800L11 19H8.200z"/><path d="m9 10 5.500 5.500M12 19h7.500"/></svg>', binI = '<svg viewBox="0 0 24 24"><path d="M5 7h14M9.500 7V5h5v2M7 7l.8 12h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"/></svg>';
gsap.config({ nullTargetWarn: false });
let globe, host, frost, port = false, K = 1, cur = -1, S = null, root = null, busyTill = 0;
/* Santa reads only when he is asked to: a tap on a text, or ▶ in the bar for the whole slide. Nothing is spoken by itself.
   One recording after another; the words nod when they sound */
let line = null, wait = null; const LEAD = 1.15, playI = '<svg viewBox="0 0 24 24"><path d="M8.500 5.600v12.800a.8.8 0 0 0 1.200.7l10-6.400a.8.8 0 0 0 0-1.400l-10-6.400a.8.8 0 0 0-1.200.7z"/></svg>', stopI = '<svg viewBox="0 0 24 24"><path d="M8.300 5.500v13M15.700 5.500v13"/></svg>';
function hush() { if (wait) wait.kill(); if (line) line.kill(); wait = line = null; snd.hush(); playing(false); }
const after = (s, f) => { if (wait) wait.kill(); wait = gsap.delayedCall(s, () => { wait = null; f(); }); };
function playing(on) { const b = $('#bPlay'); if (b.classList.contains('on') === !!on && b.childElementCount) return; b.classList.toggle('on', !!on); b.innerHTML = on ? stopI : playI; b.setAttribute('aria-label', on ? 'Стоп' : 'Послушать'); }
function nod(es, id, d, k = 9) { if (!es.length) return; const T = AT[id] && AT[id].length === es.length ? AT[id] : null; gsap.killTweensOf(es); gsap.fromTo(es, { opacity: 1, y: 0 }, { keyframes: { y: [0, -k, 0] }, duration: .36, stagger: T ? i => Math.max(0, T[i] - .05) : Math.min(.3, d * .8 / es.length), ease: 'sine.inOut', clearProps: 'transform,opacity' }); }
function voice(ids) { hush(); let i = 0, tries = 0; const me = S, step = () => { line = null; if (S !== me || i >= ids.length) return playing(false); const id = ids[i], d = snd.say(id);
  /* the very first touch only wakes the sound up: a moment later it can speak */
  if (!d) { if (snd.recorded(id) && tries++ < 8) line = gsap.delayedCall(.1, step); else playing(false); return; } i++; playing(true); S.words && nod(S.words(id), id, d, id in SHORT ? 12 : 9); line = gsap.delayedCall(d + (i < ids.length ? .3 : 0), step); }; step(); }
const SHORT = { promise: 1, tidy: 1, read: 1, fruit: 1, swim: 1, walk: 1, brush: 1, bed: 1, kind: 1 };
const can = () => { $('#bPlay').hidden = !(S && S.read && S.read()); };
const later = new Set(), soon = (s, f) => { const c = gsap.delayedCall(s, () => { later.delete(c); f(); }); later.add(c); return c; }, clearSoon = () => { later.forEach(c => c.kill()); later.clear(); };
const photo = new Image(); photo.src = PICS.lulu_photo || '';

/* ---------- what the child has done ---------- */
const blankQ = n => [...Array(n)].map(() => ({ done: 0, miss: 0 }));
const fresh = () => ({ build: blankQ(1), guess: blankQ(GUESS.length), verbs: blankQ(VERBS.length), idea: null, own: [], draw: [], wax: 5, fat: 1 });
let state = fresh(), dirty = true;
const stars = () => [...state.build, ...state.guess, ...state.verbs].map(q => q.done && !q.miss), first = a => { const i = a.findIndex(q => !q.done); return i < 0 ? a.length - 1 : i; };
/* the child's card as it is now */
const cardNow = () => ({ kind: 'mine', lines: I[state.idea] ? I[state.idea].l : null, own: state.idea === 'own' ? state.own : null });
const easelCv = document.createElement('canvas'); easelCv.width = 768; easelCv.height = 512;
function easel(base, paper) { if (base) { const x = easelCv.getContext('2d'), k = base.width / (CW + PAD * 2); x.fillStyle = '#fffefb'; x.fillRect(0, 0, 768, 512); x.drawImage(base, PAD * k, PAD * k, CW * k, CH * k, 0, 0, 768, 512); x.drawImage(paper, 0, 0, 768, 512); dirty = false; } else if (dirty) { together(easelCv, { ...cardNow(), draw: state.draw }); dirty = false; } const w = globe.make('mine'); w.set && w.set(easelCv); }

/* ---------- where the globe and Lulu stand: [landscape 1600×1000, portrait 1000×1400]; feet at x, y, height h ---------- */
const LAY = {
  cover: [{ slot: [640, 190, 690], L: [1376, 950, 480] }, { slot: [120, 520, 660], L: [812, 1210, 420] }],
  word: [{ slot: [24, 92, 896] }, { slot: [140, 74, 720] }],
  lulu: [{ slot: [706, 300, 696], L: [452, 950, 560] }, { slot: [330, 90, 640], L: [205, 900, 430] }],
  gaps: [{ slot: [738, 326, 552], L: [560, 850, 440] }, { slot: [340, 474, 610], L: [212, 1060, 420] }],
  page: [{ slot: [1236, 156, 278] }, { slot: [690, 214, 296] }],
  mybook: [{ slot: [1262, 150, 246] }, { slot: [690, 214, 296] }],
  guess: [{ slot: [24, 92, 896] }, { slot: [190, 74, 620] }],
  complete: [{ slot: [42, 92, 640] }, { slot: [290, 128, 420] }],
  draw: [{ slot: [1198, 72, 380] }, { slot: [44, 800, 470] }],
  end: [{ slot: [610, 150, 720], L: [1376, 950, 470] }, { slot: [70, 50, 620], L: [826, 744, 400] }]
};
const lay = () => LAY[S.lay][port ? 1 : 0];

/* ---------- little things ---------- */
function ring(on) { bNext.classList.toggle('ring', !!on); }
function dots(list, r) { $('#bDots').innerHTML = list ? list.map((q, i) => `<i class="${q.done ? 'on' : ''}${i === r ? ' me' : ''}"></i>`).join('') : ''; }
function sparkle(e, n = 16) { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, fx = $('#fx'); ['#c9807a', '#d9b06a', '#86ad9a', '#8fabc0', '#d3a5b0', '#a796b8'].forEach((c, k, a) => { for (let i = k; i < n; i += a.length) { const p = el('i'); p.style.background = c; fx.append(p); const q = Math.random() * Math.PI * 2, d = 50 + Math.random() * Math.min(150, b.width * .45); gsap.set(p, { left: x, top: y, rotation: Math.random() * 360 }); gsap.to(p, { x: Math.cos(q) * d * 1.3, y: Math.sin(q) * d * .8 - 30, rotation: '+=260', duration: .55, ease: 'power2.out' }); gsap.to(p, { y: '+=90', opacity: 0, duration: .8, delay: .5, ease: 'power1.in', onComplete: () => p.remove() }); } }); }
const shake = e => gsap.fromTo(e, { x: 0 }, { keyframes: { x: [0, -11, 10, -8, 6, -3, 0] }, duration: .5, ease: 'none', clearProps: 'transform' });
const hear = () => { const L = S.read && S.read(); if (L) voice(L); };
function wrong(e) { snd.bad(); e.classList.add('no'); shake(e); host.no(); soon(.95, () => e.classList.remove('no')); }
const rise = (es, d = 0) => gsap.fromTo(es, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .08, delay: d, ease: 'power2.out', clearProps: 'transform,opacity' });
const popIn = (e, d = 0) => gsap.fromTo(e, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .45, delay: d, ease: 'back.out(1.4)', clearProps: 'transform,scale' });
const wordB = w => `<b class="w">${w}</b>`, split = t => t.split(' ').map(wordB).join(' ');
const say = en => `${split('My New Year’s resolution is to')} <em>${split(en).replace(/<\/b>$/, '<i>.</i></b>')}</em>`, sayRu = ru => `Моё новогоднее обещание — ${ru}.`;
/* the translation is not there at once: a small button shows it */
const rus = t => `<div class="rus"><p class="tr">${t}</p><button>Перевод</button></div>`;
function openRu(b, quiet) { const q = $('.rus', b); if (!q || q.classList.contains('open')) return; if (!quiet) snd.tap(); q.classList.add('open'); $('button', q).disabled = true; gsap.fromTo($('.tr', q), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, ease: 'power2.out', clearProps: 'transform' }); }
function fitText(e, max, min, rows) { let s = max; e.style.fontSize = s + 'px'; while (s > min && e.offsetHeight > rows * s * 1.25 + 4) { s -= 1; e.style.fontSize = s + 'px'; } }
function fit(e, max, min = 56) { let s = max; const w = e.parentElement.clientWidth; e.style.fontSize = s + 'px'; while (s > min && e.scrollWidth > w) { s -= 2; e.style.fontSize = s + 'px'; } }
/* Lulu says it: the words come one by one (or nod, if they are already there) */
/* id = with Santa's voice; no id = the words only move and Lulu's lips too */
function speak(words, first, id) { hush(); const v = id ? snd.say(id) : 0, d = v || .5 + words.length * .24; if (v) { host.rest(); playing(true); line = gsap.delayedCall(v, () => { line = null; playing(false); host.joy(1); }); if (!first) { nod(words, id, v); return v; } } else host.talk(d); gsap.killTweensOf(words); if (v) { gsap.fromTo(words, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .3, stagger: i => Math.max(0, AT[id][i] - .08), ease: 'power2.out', clearProps: 'transform,opacity' }); return v; } if (first) gsap.fromTo(words, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .3, stagger: d * .85 / words.length, ease: 'power2.out', clearProps: 'transform,opacity' }); else gsap.fromTo(words, { opacity: 1, y: 0 }, { keyframes: { y: [0, -9, 0] }, duration: .34, stagger: d * .85 / words.length, ease: 'sine.inOut', clearProps: 'transform,opacity' }); return d; }
function bubble(html, cls = '') { return el('div', `bub ${cls}`, `${html}<svg class="tail" viewBox="0 0 60 56"><path d="M4 0C10 26 8 40 8 54 34 46 50 26 56 0"/></svg>`); }
/* an invisible place over Lulu: a tap = she does something, the Pencil can still draw there */
function zone(fn) { const L = lay().L; if (!L) return; const [x, y, h] = L, z = el('div', 'who'); z.style.cssText = `left:${x - h * .32}px;top:${y - h}px;width:${h * .76}px;height:${h}px`; z.setAttribute('role', 'button'); z.setAttribute('aria-label', 'Lulu and Betsy'); root.append(soft(z, fn)); }
const greet = () => { snd.tap(); host.wave(); };
/* rounds inside a slide: “next” walks through them */
const rounds = L => ({ next() { if (this.r >= L.length - 1) return false; clearSoon(); hush(); this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; clearSoon(); hush(); this.r--; this.round(); return true; } });
const replay = () => { snd.shake(); globe.replay(); };
/* a card on the slide: x, y, width in the units of the slide */
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
function card(o, x, y, w, rot = 0) { const s = w / CW, c = el('canvas', 'cd'), box = el('div', 'cdb'); c.style.cssText = `left:${-PAD * s}px;top:${-PAD * s}px;width:${(CW + PAD * 2) * s}px;height:${(CH + PAD * 2) * s}px`; box.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${CH * s}px;transform:rotate(${rot}deg)`; box.append(c); box.cv = c; box.paint = o2 => { if (o2) o = o2; drawCard(c, s * K * dpr(), o); }; box.z = () => s * K * dpr(); box.paint(); return box; }
/* the widths of all cards of the lesson, so that they are ready before their slide opens */
const warm = () => ahead((port ? [['lulu', 700], ['mine', 760], ['mine', 836], ['mine', 920]] : [['lulu', 820], ['mine', 776], ['mine', 790], ['mine', 1130], ['lulu', 690], ['mine', 836]]).map(([k, w]) => [k, w / CW * K * dpr()]));
/* the sheet over a card: the child writes and draws here */
function sheet(box, list, change) { const c = el('canvas', 'cd ink1'); c.style.cssText = 'left:0;top:0;width:100%;height:100%'; box.append(c); const p = new Paper(c, list, change); p.size(box.z()); return p; }

/* ---------- slides ---------- */
const cover = { theme: 'evening', name: 'cover', lay: 'cover', bare: true, build(r) {
  r.classList.add('cover'); r.innerHTML = `<div class="side"><h1>Happy <i>New&nbsp;Year!</i></h1><p>What’s your New Year’s resolution?</p><button class="go">Start ${arrow}</button></div>`; tap($('.go', r), () => snd.press(() => go(cur + 1))); [['h1', ['happy']], ['p', ['q']]].forEach(([q, id]) => soft($(q, r), () => voice(id))); rise([$('h1', r), $('p', r), $('.go', r)], .2); },
  words: () => [], enter() { zone(greet); globe.show('newyear', { plate: `Happy New Year ${YEAR}` }); host.rest(); soon(1.1, () => host.wave()); }, touch: replay };

/* a big word or an idea; its letters fall into place */
const wordy = (o) => ({ theme: o.c, name: o.id, lay: 'word', pic: o.id, tag: o.tag || o.en, build(r) {
  r.classList.add('wordy'); r.style.setProperty('--c', `var(--${o.c})`); const L = port && !o.keep ? [o.b.join(' ')] : o.b;
  r.innerHTML = `<div class="side"><h2 class="word">${L.map(p => `<span>${[...p].map(c => `<b>${c}</b>`).join('')}</span>`).join('<br>')}</h2>${o.ipa ? `<p class="ipa">[${o.ipa}]</p>` : ''}<div class="rus"><p class="ru">${o.ru}</p><button>Перевод</button></div><div class="rule"></div><p class="sen">${o.s}</p><p class="tr">${o.t}</p></div>`; const s = $('.side', r);
  tap($('.rus button', s), b => { if (b.disabled) return; snd.tap(); b.disabled = true; s.classList.add('open'); gsap.fromTo($$('.ru,.tr', s), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .12, ease: 'power2.out', clearProps: 'transform' }); });
  soft($('.word', r), () => voice([o.id])); soft($('.sen', r), () => voice([o.id + '_s'])); fit($('.word', r), port ? 112 : 124); gsap.fromTo($$('.word b', r), { opacity: 0, y: -34, rotation: () => Math.random() * 24 - 12 }, { opacity: 1, y: 0, rotation: 0, duration: .55, stagger: .03, delay: .3, ease: 'back.out(1.8)', clearProps: 'transform' }); rise([$('.ipa', r), $('.rus', r), $('.rule', r), $('.sen', r)].filter(Boolean), .62); },
  words(id) { return $$(id === o.id ? '.word b' : '.sen .w', root); }, read: () => [o.id, o.id + '_s'],
  /* the bells ring out first, then Santa says it */
  enter() { globe.show(o.id, { plate: o.plate || o.en }); }, again() { hush(); replay(); nod(this.words(o.id), '', .6, 12); }, touch() { replay(); } });
const word = wordy({ id: 'promise', c: 'berry', b: ['a New Year’s', 'resolution'], keep: true, en: 'resolution', plate: 'New Year’s resolution', ipa: 'ˌnjuː ˈjɪəz ˌrezəˈluːʃn', ru: 'новогоднее обещание', s: `${split('It’s a')} <em>${split('promise')}</em> ${split('for the new year.')}`, t: 'Это обещание на новый год.' });
const SPLIT = { tidy: ['tidy', 'my room'], read: ['read', 'more books'], fruit: ['eat', 'more fruit'], swim: ['learn', 'to swim'], walk: ['walk my dog', 'every day'], brush: ['brush my teeth', 'every day'], bed: ['go to bed', 'early'], kind: ['be kind to', 'my brother'] };
const ideas = IDEAS.map(q => wordy({ ...q, b: SPLIT[q.id], s: say(q.en), t: sayRu(q.ru) }));

/* the page of the book: two cards that lie one over the other */
const SPARK = [[1000, 292, 62], [1116, 356, 40], [930, 404, 34], [1186, 262, 26], [90, 880, 56], [196, 940, 34], [300, 896, 28], [430, 938, 46], [570, 902, 30], [1574, 300, 30], [1212, 404, 24]], SPARKP = [[560, 306, 38], [640, 250, 26], [70, 1010, 60], [140, 1096, 36], [66, 1190, 44], [150, 1254, 28], [70, 1320, 32], [930, 660, 46], [856, 724, 28]];
const page = (name, mine) => ({ theme: 'pine', name, lay: name === 'mybook' ? name : 'page', tag: mine ? 'My card' : 'Exercise 3', game: 1, build(r) {
  r.classList.add('book'); r.innerHTML = `<svg class="spk" viewBox="0 0 ${port ? 1000 : 1600} ${port ? 1400 : 1000}">${(port ? SPARKP : SPARK).map(([x, y, s], i) => `<path style="opacity:${i % 3 ? .55 : .9}" d="M${x} ${y - s}Q${x} ${y} ${x + s * .72} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s * .72} ${y}Q${x} ${y} ${x} ${y - s}z"/>`).join('')}</svg><header><b class="num">3</b><h2><i class="ques">${split('What’s your New Year’s resolution?')}</i>${mine ? '' : ` <span class="todo">${split('Complete, then draw.')}</span>`}</h2></header><p class="gold">Happy New Year!</p>`;
  const A = this.A = port ? card({ kind: 'lulu', photo }, 40, 356, 700, -4.5) : mine ? card({ kind: 'lulu', photo }, 40, 246, 690, -4.5) : card({ kind: 'lulu', photo }, 56, 266, 820, -4.5), B = this.B = port ? card(mine ? cardNow() : { kind: 'mine' }, 200, 806, 760, -3) : mine ? card(cardNow(), 712, 412, 836, -3) : card({ kind: 'mine' }, 760, 446, 776, -3); r.append(B, A); if (mine) { r.append(B); this.paperM = sheet(B, state.draw); }
  photo.complete || photo.addEventListener('load', () => this.A && this.A.paint(), { once: true }); soft($('h2', r), hear); soft(A, () => mine ? voice(['lulu']) : snd.press(() => go(SL.indexOf(lulu), 1))); soft(B, () => mine ? voice([mySaid()]) : snd.press(() => go(SL.indexOf(complete), 1))); gsap.fromTo([A, B], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, stagger: .16, delay: .15, ease: 'power3.out' }); rise([$('header', r), $('.gold', r)], .1); },
  words: id => id === 'q' ? $$('.ques .w', root) : id === 'ex' ? $$('.todo .w', root) : [], read: () => mine ? ['q'] : ['q', 'ex'],
  size() { this.A.paint(); this.B.paint(); this.paperM && mine && this.paperM.size(this.B.z()); },
  enter() { if (mine) { easel(); globe.show('mine', { plate: 'Happy New Year!' }); soon(.9, () => { snd.win(); sparkle(this.B, 30); }); } else globe.show('newyear', { plate: 'Happy New Year!', play: false, at: 'end' }); }, touch: replay });
/* what Santa says about the child's card */
const mySaid = () => I[state.idea] ? state.idea + '_s' : 'own';
const ex3 = page('ex3'), mybook = page('mybook', true);

/* Lulu tells about her promise */
const lulu = { theme: 'rose', name: 'lulu', lay: 'lulu', pic: 'lulu', tag: 'Lulu', build(r) { r.classList.add('say'); const b = this.b = bubble(`<p class="en">${split(LULU_EN)}</p>${rus(LULU_RU)}`); r.append(b); fitText($('.en', b), 58, 42, port ? 4 : 1); $('.tail', b).style.left = lay().L[0] - (port ? 70 : 90) + 'px'; tap($('.rus button', b), () => openRu(b)); soft($('.en', b), () => this.tell(false)); gsap.set($$('.w', b), { opacity: 0 }); gsap.fromTo(b, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .45, delay: .15, ease: 'back.out(1.5)', transformOrigin: port ? '20% 0%' : '25% 100%', clearProps: 'transform' }); rise($('.rus', b), .9); },
  enter() { zone(() => this.tell(false)); globe.show('lulu', { plate: 'Lulu and Betsy' }); after(LEAD, () => this.tell(true, '')); }, tell(f, id = 'lulu') { speak($$('.en .w', this.b), f, id); }, read: () => ['lulu'], play() { this.tell(false); }, again() { hush(); replay(); after(LEAD, () => this.tell(false, '')); }, touch: replay };

/* the engine of the snowballs: words are dragged or tapped into the holes. x.holes = [{e, a, open}], x.pool */
const snowballs = {
  aim(h) { this.k = h && h.open ? h : this.H.find(q => q.open); this.H.forEach(q => q.e.classList.toggle('me', q === this.k)); return this.k; },
  toNext(e, t) { const k = this.k && this.k.open ? this.k : this.aim(); if (!k || this.fly) return; hush(); if (k.a !== t) { this.q().miss = 1; return wrong(e); } this.land(e, k); },
  ghost(e) { const a = e.getBoundingClientRect(), g = e.cloneNode(true); g.className = 'ball fly'; g.removeAttribute('data-t'); g.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;font-size:${parseFloat(getComputedStyle(e).fontSize) * K}px`; body.append(g); e.classList.add('used'); e.disabled = true; return g; },
  land(e, k, from) { const g = from ? this.fly : this.ghost(e), b = k.e.getBoundingClientRect(), a = g.getBoundingClientRect(); this.fly = g; k.open = false; gsap.to(g, { left: b.left + b.width / 2 - a.width / 2, top: b.top + b.height / 2 - a.height / 2, scale: .8, duration: from ? .2 : .42, ease: 'power2.inOut', onComplete: () => { g.remove(); this.fly = null; if (S !== this) return; k.e.textContent = k.a; k.e.classList.remove('me'); k.e.classList.add('ok'); snd.fit(); gsap.fromTo(k.e, { scale: 1.12 }, { scale: 1, duration: .35, ease: 'back.out(2)', clearProps: 'transform' }); if (!this.aim()) this.win(); } }); },
  drag(e, t) { let dx, dy, g; const back = bad => { const a = e.getBoundingClientRect(), f = g; gsap.to(f, { left: a.left, top: a.top, scale: 1, duration: .35, ease: 'power2.inOut', onComplete: () => { f.remove(); this.fly = null; e.classList.remove('used'); e.disabled = false; bad && wrong(e); } }); };
    return { start: (x, y) => { if (this.fly) { g = null; return; } const a = e.getBoundingClientRect(); dx = x - a.left; dy = y - a.top; hush(); snd.pick(); g = this.fly = this.ghost(e); gsap.to(g, { scale: 1.06, duration: .15 }); }, move: (x, y) => { if (g) { g.style.left = x - dx + 'px'; g.style.top = y - dy + 'px'; } }, cancel: () => g && back(),
      end: () => { if (!g) return; const a = g.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; let best = null, bd = 1e9; this.H.forEach(h => { if (!h.open) return; const q = h.e.getBoundingClientRect(), d = Math.hypot(Math.max(0, Math.abs(q.left + q.width / 2 - cx) - q.width / 2), q.top + q.height / 2 - cy); if (d < bd) { bd = d; best = h; } }); if (!best || bd > 90 * K) return back(); if (best.a !== t) { this.q().miss = 1; return back(true); } this.land(e, best, true); } }; },
  /* before it is solved ▶ reads the snowballs that are left, one by one */
  rest() { return $$('.pool .ball:not(.used):not(.fly)', root); }, heard(id) { return this.rest().filter(e => this.ball(e.textContent) === id); },
  balls(P, list) { list.forEach(t => { const e = el('button', 'ball', t); tap(e, () => this.toNext(e, t)); dragger(e, this.drag(e, t)); P.append(e); }); this.H.forEach(h => soft(h.e, () => { if (h.open) this.aim(h); else if (!this.q().done) voice([this.ball(h.a)]); else this.tell(); })); rise([...P.children], .3); },
  leave() { $$('.ball.fly').forEach(e => e.remove()); this.fly = null; }
};
const bub1 = (r, html) => { const b = bubble(html); r.append(b); $('.tail', b).style.left = lay().L[0] - (port ? 70 : 90) + 'px'; popIn(b, .1); return b; };

/* I. Lulu's sentence */
const build = { ...snowballs, theme: 'plum', name: 'build', lay: 'gaps', game: 'Lulu’s sentence', build(r) { r.classList.add('gap3', 'many'); }, q: () => state.build[0],
  ball: t => BALL[t], words(id) { return this.heard(id); }, read() { return this.q().done ? ['lulu'] : this.rest().map(e => this.ball(e.textContent)); }, play() { this.q().done ? this.tell() : hear(); }, enter() { zone(() => this.q().done ? this.tell() : greet()); host.rest(); const q = this.q(), r = root; dots(null); ring(q.done); const b = this.b = bub1(r, `<p class="en">${BUILD.a.map(a => q.done ? split(a) : `<span class="hole" data-a="${a}"></span>`).join(' ')}${q.done ? '' : '.'}</p>${rus(LULU_RU)}`); if (q.done) $('.en', b).lastElementChild.append('.'); tap($('.rus button', b), () => openRu(b)); soft($('.en', b), () => this.q().done && this.tell()); fitText($('.en', b), port ? 52 : 46, 40, port ? 5 : 1);
    this.H = $$('.hole', b).map(e => ({ e, a: e.dataset.a, open: true })); if (!q.done) { const P = el('div', 'pool'); r.append(P); this.balls(P, BUILD.mix); } this.aim(); globe.show('lulu', { plate: 'Lulu and Betsy', play: false, at: 'end' }); },
  win() { this.q().done = 1; openRu(this.b, true); soon(.15, snd.win); sparkle(this.b, 26); ring(true); host.joy(2); soon(1.7, () => { can(); const p = $('.en', this.b); p.innerHTML = split(LULU_EN); fitText(p, port ? 54 : 58, 42, port ? 4 : 2); this.tell(''); globe.replay(); }); }, tell(id = 'lulu') { speak($$('.en .w', this.b), false, id); },
  again() { if (this.fly) return; hush(); state.build[0].done = 0; $$('.bub,.pool,.who', root).forEach(e => e.remove()); clearSoon(); snd.shake(); this.enter(); can(); }, touch: replay };

/* II. the globe is frozen: wipe it and choose the promise */
const guess = { theme: 'blue', name: 'guess', lay: 'guess', game: 'What’s the resolution?', build(r) { r.classList.add('fro'); r.style.setProperty('--c', 'var(--blue)'); r.innerHTML = '<div class="side"><div class="txt"></div><div class="opts"></div></div>'; }, enter(dir) { this.r = dir < 0 ? GUESS.length - 1 : first(state.guess); this.round(true); },
  words(id) { return id === 'what' ? $$('.txt .w', root) : I[id] ? $$('.opt', root).filter(e => e.textContent === I[id].en) : $$('.sen .w', root); }, read() { const [id, o] = GUESS[this.r]; return state.guess[this.r].done ? [id + '_s'] : ['what', ...o]; },
  round(start) { const q = state.guess[this.r], [id, o] = GUESS[this.r], O = $('.opts', root); can(); dots(state.guess, this.r); ring(q.done); O.innerHTML = ''; O.classList.toggle('done', !!q.done); o.forEach(k => { const b = el('button', 'opt' + (q.done && k === id ? ' ok' : ''), I[k].en); O.append(tap(b, () => this.pick(b, k))); }); rise([...O.children], start ? .3 : .05); this.text(q.done && id);
    if (q.done) { frost.melt(.2); globe.show(id, { plate: I[id].en }); return; } snd.shake(); soon(start ? .85 : 0, () => frost.grow().then(() => { if (S !== this) return; globe.put(id, 'end'); globe.setPlate('?'); globe.jolt(.5); })); },
  text(id) { $('.txt', root).innerHTML = id ? `<p class="sen">${say(I[id].en)}</p>` : `<h2 class="h">${split('What’s the resolution?')}</h2>`; soft($('.txt', root).firstElementChild, hear); },
  pick(b, k) { const q = state.guess[this.r], id = GUESS[this.r][0]; if (q.done || (!frost.wet && globe.id !== id)) return; hush(); if (k !== id) { q.miss = 1; return wrong(b); } q.done = 1; snd.good(); b.classList.add('ok'); $('.opts', root).classList.add('done'); sparkle(b); frost.melt(); globe.setPlate(I[id].en); globe.jolt(.6); globe.cur.tl.play(0); dots(state.guess, this.r); this.text(id); rise($('.txt', root)); ring(true); },
  touch() { if (state.guess[this.r].done) replay(); }, ...rounds(GUESS), leave() { frost.melt(.25); } };

/* III. the missing word */
const verbs = { ...snowballs, theme: 'clay', name: 'verbs', lay: 'gaps', game: 'The missing word', build(r) { r.classList.add('gap3'); }, q() { return state.verbs[this.r]; }, enter(dir) { this.r = dir < 0 ? VERBS.length - 1 : first(state.verbs); zone(() => this.q().done ? this.tell() : greet()); host.rest(); this.round(); },
  ball: t => 'v_' + t, words(id) { return id.startsWith('v_') ? this.heard(id) : $$('.en .w,.en .hole', this.b); }, read() { return this.q().done ? [VERBS[this.r][0] + '_s'] : this.rest().map(e => this.ball(e.textContent)); },
  round() { const [id, opts] = VERBS[this.r], q = this.q(), w = I[id], r = root; can(); this.fly = null; dots(state.verbs, this.r); ring(q.done); $$('.bub,.pool', r).forEach(e => e.remove()); const b = this.b = bub1(r, `<p class="en">${split('My New Year’s resolution is to')} <span class="hole${q.done ? ' ok' : ''}">${q.done ? w.v : ''}</span> ${split(w.en.slice(w.v.length + 1) + '.')}</p>${rus(sayRu(w.ru))}`); $('.tail', b).style.display = 'none'; tap($('.rus button', b), () => openRu(b)); soft($('.en', b), () => this.q().done && this.tell()); fitText($('.en', b), port ? 54 : 58, 42, port ? 4 : 1);
    this.H = [{ e: $('.hole', b), a: w.v, open: !q.done }]; if (!q.done) { const P = el('div', 'pool'); r.append(P); this.balls(P, opts.map(k => I[k] ? I[k].v : k)); } this.aim(); globe.show(id, { plate: q.done ? w.en : '?' }); },
  win() { const [id] = VERBS[this.r]; this.q().done = 1; openRu(this.b, true); dots(state.verbs, this.r); gsap.to($$('.ball:not(.fly)', root), { opacity: 0, duration: .3 }); soon(.15, snd.win); sparkle(this.b, 24); globe.setPlate(I[id].en); ring(true); host.joy(1); soon(1.5, () => { nod(this.words(''), '', 1.6); globe.replay(); }); }, tell() { hear(); }, touch: replay, ...rounds(VERBS) };

/* IV. complete: the child chooses a promise – or writes its own */
const complete = { theme: 'berry', name: 'complete', lay: 'complete', game: 'Complete', build(r) { r.classList.add('comp'); r.innerHTML = `<h2 class="ask">${split('What’s your New Year’s resolution?')}</h2>`; soft($('.ask', r), () => voice(['q'])); this.B = port ? card({ kind: 'mine' }, 82, 546, 836) : card({ kind: 'mine' }, 736, 172, 790); r.append(this.B); this.paper = null;
    const C = el('div', 'chips'); [...IDEAS, { id: 'own', en: `${pencil}my own idea` }].forEach(q => { const b = el('button', 'chip' + (q.id === 'own' ? ' own' : ''), q.en); b.dataset.id = q.id; C.append(tap(b, () => this.pick(q.id))); }); r.append(C); const u = this.u = el('button', 'tl undo', undoI); u.setAttribute('aria-label', 'Убрать последнюю линию'); this.B.append(tap(u, () => { this.paper && this.paper.undo() && snd.tap(); })); rise([$('.ask', r), this.B], .1); rise([...C.children], .25); },
  words: id => id === 'q' ? $$('.ask .w', root) : [], read: () => [state.idea ? mySaid() : 'q'],
  enter() { this.show(); globe.show(state.idea || 'promise', { plate: this.plate() }); }, plate: () => state.idea === 'own' ? 'my own idea' : state.idea ? I[state.idea].en : 'My New Year’s resolution',
  show() { const own = state.idea === 'own'; this.B.paint({ ...cardNow(), own: null, write: own }); $$('.chip', root).forEach(b => { const on = b.dataset.id === state.idea; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); if (own && !this.paper) { this.paper = sheet(this.B, state.own, () => { dirty = true; this.pens(); }); this.B.append(this.u); } if (!own && this.paper) { this.paper.cv.remove(); this.paper = null; } this.pens(); },
  pens() { this.u.hidden = !(this.paper && state.own.length); ring(state.idea && (state.idea !== 'own' || state.own.length)); },
  pick(id) { hush(); if (id === state.idea) return globe.replay(); state.idea = id; dirty = true; snd.fit(); this.show(); if (id !== 'own') sparkle(this.B, 14); gsap.fromTo(this.B, { scale: 1.025 }, { scale: 1, duration: .4, ease: 'back.out(2)' }); globe.show(id, { plate: this.plate() }); }, size() { this.show(); this.paper && this.paper.size(this.B.z()); }, touch: replay, leave() { this.paper = null; } };

/* V. then draw: crayons, a rubber, one step back; the picture stands on the easel in the globe */
const draw = { theme: 'clay', name: 'draw', lay: 'draw', game: 'Then draw', build(r) { r.classList.add('drw'); this.B = port ? card(cardNow(), 40, 96, 920) : card(cardNow(), 46, 98, 1130); r.append(this.B); this.paper = sheet(this.B, state.draw, () => { dirty = true; this.pens(); clearTimeout(this.tm); this.tm = setTimeout(() => S === this && easel(this.B.cv, this.paper.cv), 260); }); r.append(soft(el('h2', 'ask', split('Then draw.')), () => voice(['then']))); const T = el('div', 'tools');
    CRAYONS.forEach(([c, n], i) => { const b = el('button', 'wax'); b.style.setProperty('--w', c); b.setAttribute('aria-label', n); b.dataset.i = i; T.append(tap(b, () => { state.wax = i; this.rub = false; snd.pick(); this.pens(); })); });
    [['fat', '<i></i>', 'Толщина'], ['rub', rubI, 'Ластик'], ['undo', undoI, 'Назад на один шаг'], ['bin', binI, 'Всё сначала']].forEach(([k, h, n]) => { const b = el('button', 'tl ' + k, h); b.setAttribute('aria-label', n); T.append(tap(b, () => this.tool(k))); }); r.append(T); rise([this.B, $('.ask', r)], .1); rise([...T.children], .2); this.rub = false; this.last = null; },
  tool(k) { if (k === 'fat') { state.fat = (state.fat + 1) % 3; snd.tap(); } if (k === 'rub') { this.rub = !this.rub; snd.tap(); } if (k === 'undo') { if (this.last) { state.draw.push(...this.last); this.last = null; this.paper.redraw(); this.paper.change(); snd.tap(); } else this.paper.undo() && snd.tap(); } if (k === 'bin' && state.draw.length) { this.last = state.draw.slice(); this.paper.clear(); snd.pick(); } this.pens(); },
  pens() { const f = [8, 15, 30][state.fat]; if (state.draw.length) this.last = null; this.paper.tool = this.rub ? { e: 1, c: '#000', w: f * 2.2, k: 'wax' } : { c: CRAYONS[state.wax][0], w: f, k: 'wax' }; $$('.wax', root).forEach((b, i) => { const on = !this.rub && i === state.wax; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('.rub', root).classList.toggle('on', this.rub); const d = $('.fat i', root); d.style.width = d.style.height = [13, 23, 38][state.fat] + 'px'; $('.undo', root).classList.toggle('off', !state.draw.length && !this.last); $('.bin', root).classList.toggle('off', !state.draw.length); ring(state.draw.length); },
  words: id => id === 'then' ? $$('.ask .w', root) : [], read: () => [state.idea ? mySaid() : 'then'], enter() { this.pens(); easel(this.B.cv, this.paper.cv); globe.show('mine', { plate: 'My resolution' }); }, size() { this.B.paint(); this.paper.size(this.B.z()); }, touch: replay, leave() { clearTimeout(this.tm); } };

const end = { theme: 'evening', name: 'end', lay: 'end', build(r) { const st = stars(), n = st.filter(Boolean).length, star = '<path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z"/>'; r.classList.add('end');
  r.innerHTML = `<div class="side"><h1>Happy <u>New&nbsp;Year!</u></h1><p>Keep your promise!</p><div class="score"><div class="stars">${st.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${star}</svg>`).join('')}</div><span>${n} / ${st.length}</span></div><button class="go">Play again</button></div>`;
  tap($('.go', r), () => snd.press(() => { state = fresh(); dirty = true; go(0); })); rise([$('h1', r), $('p', r), $('.score', r), $('.go', r)], .3); gsap.from($$('.stars svg', r), { scale: 0, duration: .4, stagger: .05, delay: .8, ease: 'back.out(2)', transformOrigin: '50% 50%' }); },
  enter() { zone(() => { snd.tap(); host.joy(2); }); easel(); const w = globe.make('mine'); w.party && w.party(1); globe.show('mine', { plate: 'My New Year’s resolution' }); soon(1, () => { snd.win(); host.joy(3); }); soon(1.2, () => sparkle($('h1', root), 40)); }, read: () => ['happy', 'keep'], words: () => [], leave() { const w = globe.make('mine'); w.party && w.party(0); }, again() { hush(); replay(); host.joy(2); }, touch: replay };

const SL = [cover, word, ex3, lulu, build, ...ideas, guess, verbs, complete, draw, mybook, end];
const WARM = { cover: ['newyear'], ex3: ['newyear'], lulu: ['lulu'], build: ['lulu'], guess: [GUESS[0][0]], verbs: [VERBS[0][0]], complete: ['promise', 'own'], draw: ['mine'], mybook: ['mine'], end: ['mine'] };
const worldsOf = i => { const n = SL[i]; return n ? WARM[n.name] || (n.pic ? [n.pic] : []) : []; };

/* ---------- moving between slides ---------- */
function go(i, dir = 1) {
  if (i < 0 || i >= SL.length || i === cur) return; const old = root; clearSoon(); hush(); host.quiet(); if (S && S.leave) S.leave(); ink.clear(); ring(false); dots(null); cur = i; S = SL[i]; if (old) { gsap.killTweensOf(old.querySelectorAll('*')); gsap.to(old, { opacity: 0, x: -34 * dir, duration: .25, ease: 'power1.in', onComplete: () => old.remove() }); $$('[data-t]', old).forEach(b => { b.disabled = true; b.removeAttribute('data-t'); }); }
  root = el('section', 'sl'); frame.append(root); S.build(root); gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .35, delay: old ? .16 : 0 }); body.classList.toggle('evening', S.theme === 'evening'); body.classList.toggle('cov', !!S.bare); paintBg(); host.mood(S.theme === 'evening'); place(!old); if (old) snd.shake(); S.enter(dir);
  $('#bList span').textContent = `${i} / ${SL.length - 1}`; $('#bAgain').hidden = !S.again; bNext.style.visibility = i === SL.length - 1 ? 'hidden' : ''; can(); bulbs(); globe.prepare([...worldsOf(cur), ...worldsOf(cur + 1)], true);
}
/* a quick double tap turns one page, not two */
const turn = f => { if (performance.now() < busyTill) return; f(); busyTill = performance.now() + 380; };
const next = () => turn(() => { if (S.next && S.next()) return; if (cur < SL.length - 1) go(cur + 1, 1); }), prev = () => turn(() => { if (S.prev && S.prev()) return; if (cur > 0) go(cur - 1, -1); });
let bgi = 0; function paintBg() { const L = $$('#bg i'); if (L[bgi].dataset.c === S.theme && L[bgi].classList.contains('on')) return; L[bgi].classList.remove('on'); bgi ^= 1; L[bgi].className = S.theme + ' on'; L[bgi].dataset.c = S.theme; }

/* ---------- sizes ---------- */
function layout() { const w = innerWidth, h = innerHeight, H = h - 76; port = w / H < 1; body.classList.toggle('port', port); const [fw, fh] = port ? [1000, 1400] : [1600, 1000]; K = Math.min(w / fw, H / fh); stage.style.transform = `scale(${K})`; stage.style.width = w / K + 'px'; stage.style.height = H / K + 'px'; frame.style.cssText = `width:${fw}px;height:${fh}px;left:${(w / K - fw) / 2}px;top:${Math.max(0, (H / K - fh) / 2)}px`; globe && globe.resize(w, h); ink.size(w, h); bulbs(true); }
function place(now) { const L = lay(), f = frame.getBoundingClientRect(), X = x => f.left + x * K, Y = y => f.top + y * K, [x, y, z] = L.slot; $('#bg').style.setProperty('--gx', X(x + z / 2) / innerWidth * 100 + '%'); globe.slot(X(x), Y(y), z * K, now); host.place(L.L ? [X(L.L[0]), Y(L.L[1]), L.L[2] * K] : null, now); }
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const was = port; layout(); if (!S) return; if (was !== port) { const i = cur; root.remove(); root = null; cur = -1; if (S.leave) S.leave(); S = null; go(i, 1); } else { place(true); S.size && S.size(); } if (!$('#list').hidden) openList(); warm(); }, 120); });

/* a string of bulbs on top shows how far we are; the lamp of this slide shines much brighter than the others */
function bulbs(force) { const s = $('#wire'), n = SL.length; if (force || !s.childElementCount) { const w = stage.clientWidth || 1600, m = port ? 4 : 5, step = w / m, y0 = 12, sg = port ? 26 : 30, y = x => { const t = (x % step) / step; return y0 + sg * 4 * t * (1 - t); }; let d = ''; for (let i = 0; i <= m * 14; i++) { const x = i / (m * 14) * w; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(i % 14 ? y(x) : y0).toFixed(1)}`; }
    s.innerHTML = `<defs><radialGradient id="gl"><stop offset="0" stop-color="#ffc13d" stop-opacity=".95"/><stop offset=".34" stop-color="#ffb52e" stop-opacity=".6"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient><radialGradient id="gc"><stop offset="0" stop-color="#fffef4"/><stop offset=".45" stop-color="#fff0ad"/><stop offset="1" stop-color="#ffc02f"/></radialGradient></defs><path d="${d}"/>` + SL.map((q, i) => { const x = (i + .5) / n * w, Y = y(x), r = q.game && q.game !== 1 ? 11 : 8.5; return `<g data-r="${r}"><circle class="h" cx="${x}" cy="${Y + 21}" r="46"/><rect class="s" x="${x - 4.5}" y="${Y - 2}" width="9" height="9" rx="2"/><circle class="l" cx="${x}" cy="${Y + r + 6}" r="${r}"/></g>`; }).join(''); }
  $$('g', s).forEach((g, i) => { const me = i === cur, c = $('.l', g), r = +g.dataset.r, R = me ? 16 : r; c.setAttribute('class', 'l' + (i < cur ? ' on' : '') + (me ? ' me' : '')); c.setAttribute('cy', +c.getAttribute('cy') - +c.getAttribute('r') + R); c.setAttribute('r', R); $('.h', g).setAttribute('class', 'h' + (me ? ' me' : '')); }); }

/* ---------- red ink ---------- */
const ink = redInk($('#ink'), v => { $('#bWipe').hidden = !v; });

/* ---------- all slides ---------- */
const ICON = { ex3: '<rect x="3" y="4.500" width="12" height="9" rx="1.200"/><path d="M9.500 13.500v5a1.200 1.200 0 0 0 1.200 1.200H20a1.200 1.200 0 0 0 1.200-1.200v-7A1.200 1.200 0 0 0 20 10.300h-5"/><path d="M12.500 16.500h5.500"/>', build: '<circle cx="7.500" cy="8" r="4"/><circle cx="16.500" cy="8" r="4"/><circle cx="12" cy="16" r="4"/>', guess: '<circle cx="12" cy="10" r="7"/><path d="M6.500 18h11l1 2.500h-13zM12 6v8M8.600 8l6.800 4M15.400 8l-6.800 4"/>', verbs: '<path d="M3 17h4.500M16.500 17H21"/><circle cx="12" cy="9.500" r="4.500"/><path d="M9.500 17h5" stroke-dasharray="1.500 1.700"/>', complete: '<rect x="3.500" y="5" width="17" height="14" rx="1.600"/><path d="M7 11h10M7 15h5.500"/>', draw: '<path d="m5 19 1-4.200L15.600 5.200a1.700 1.700 0 0 1 2.400 0l.8.8a1.700 1.700 0 0 1 0 2.400L9.200 18z"/><path d="m13.800 7 3.200 3.200M13 19.500c2-1.800 3.500 1.200 7-.8"/>', mybook: '<rect x="4" y="4.500" width="16" height="13" rx="1.500"/><path d="M12 14.200c-2.500-1.700-3.600-3-3.600-4.400a1.800 1.800 0 0 1 3.600-.6 1.800 1.800 0 0 1 3.600.6c0 1.400-1.100 2.700-3.600 4.400zM9 21l1.500-3.500M15 21l-1.500-3.500"/>' };
function openList() { const L = $('#list'), w = innerWidth, h = innerHeight, [sw, sh] = port ? [980, 1300] : [1560, 900], k = Math.min((w - 24) / sw, (h - 24) / sh); L.innerHTML = ''; const s = el('div', '', `<header><span>New Year’s resolutions</span><button aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="grid"></div>`); s.id = 'sheet'; s.style.cssText = `width:${sw}px;height:${sh}px;left:${(w - sw * k) / 2}px;top:${(h - sh * k) / 2}px;transform:scale(${k})`;
  tap($('header button', s), close); SL.forEach((q, i) => { if (q === cover || q === end) return; const b = el('button', 'tile' + (q.game ? ' game' : '') + (i === cur ? ' me' : ''), ICON[q.name] ? `<span class="ic"><svg viewBox="0 0 24 24">${ICON[q.name]}</svg></span><span>${q.tag || q.game}</span>` : `<img src="${PICS[q.pic] || ''}" alt=""><span>${q.tag}</span>`); $('.grid', s).append(tap(b, () => snd.press(() => { close(); if (i !== cur) go(i, i > cur ? 1 : -1); }))); });
  L.append(s); L.hidden = false; gsap.fromTo(L, { opacity: 0 }, { opacity: 1, duration: .25 }); }
const close = () => { $('#list').hidden = true; };

/* ---------- touches ---------- */
let lastTap = 0; const paper = () => S && S.paper;
const hooks = { wake, modal: () => !$('#list').hidden, ink, paint: { on: (x, y, type) => paper() ? paper().hit(x, y, type) : false, start: (...a) => paper().start(...a), move: (...a) => paper() && paper().move(...a), end: () => paper() && paper().end(), cancel: () => paper() && paper().cancel() },
  globe: { hit: (x, y) => globe.hit(x, y), wipes: () => frost.wet && S === guess, down(x, y) { if (this.wipes()) { this.w = true; frost.wipe(x, y); } else { this.w = false; globe.held = true; globe.pull = 0; } }, move(x, y, dx) { if (this.w) { if (this.wipes()) frost.wipe(x, y); } else globe.pull = Math.max(-1.1, Math.min(1.1, dx / globe.circle().r * .85)); }, up(x, y, still) { globe.held = false; if (this.w) { frost.lift(); return; } if (still && performance.now() - lastTap > 900) { lastTap = performance.now(); if (S.touch) S.touch(); else { snd.shake(); globe.jolt(1); globe.energy = 1.2; } } }, cancel() { globe.held = false; frost.lift(); } } };

async function start() {
  layout(); try { await Promise.race([Promise.all(["800 40px 'Shantell Sans'", "700 40px 'Shantell Sans'", "800 40px 'Nunito'", "700 40px 'Nunito'", "500 40px 'Playpen Sans'", "600 40px 'Playpen Sans'"].map(f => document.fonts.load(f, 'aП'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const mem = navigator.deviceMemory || 8, low = mem <= 3; try { globe = new Globe($('#globe'), { low }); host = new Host(globe); } catch (e) { globe = new FlatGlobe($('#globe'), { ...PICS, village: PICS.newyear }); host = new FlatHost(PICS); } frost = new Frost($('#frost'), globe); setTimeout(() => frost.ahead(), 700);
  listen(hooks); tap(bNext, () => snd.press(next)); tap($('#bBack'), () => snd.press(prev)); tap($('#bAgain'), () => S.again && S.again()); tap($('#bList'), () => { snd.tap(); openList(); }); tap($('#bPlay'), () => { if (line) return hush(); hush(); S.play ? S.play() : hear(); }); tap($('#bPen'), () => { tool.pen = !tool.pen; $('#bPen').classList.toggle('on', tool.pen); snd.tap(); }); tap($('#bWipe'), () => { ink.clear(); snd.tap(); }); tap($('#list'), close);
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (!$('#list').hidden) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); wake(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); wake(); prev(); } });
  layout(); playing(false); go(0); setTimeout(warm, 900); globe.prepare([...SL.flatMap((_, i) => worldsOf(i)), ...IDEAS.map(q => q.id), 'own']); window.__deck = { go, next, prev, globe, host, frost, snd, SL, get state() { return state; }, get cur() { return cur; }, get S() { return S; } }; document.documentElement.dataset.ready = '1';
}
start();
