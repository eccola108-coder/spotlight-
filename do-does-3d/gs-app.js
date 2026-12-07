/* Translator's Corner, ex. 10a — "What's the English for…?" — 3D TV game show "TRANSLATE IT!".
   Build the English phrase from word tiles; every right answer brings a little 3D scene to life on the turntable. */
import Reveal from 'reveal';
import { World } from './world.js';
import { GS_SCENES } from './gs-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the phrases, in the book's order ---------------- */
const ITEMS = [
  { ru: 'распорядок дня', ans: [['daily', 'routine']], tiles: ['routine', 'daily', 'day', 'plan'], hint: 'распорядок = <b>routine</b>, на каждый день = <b>daily</b>' },
  { ru: 'делать уроки', ans: [['do', 'homework']], tiles: ['homework', 'make', 'do', 'lessons'], hint: 'уроки дома = <b>homework</b>, «делать» здесь — <b>do</b>' },
  { ru: 'принимать душ', ans: [['take', 'a', 'shower'], ['have', 'a', 'shower']], tiles: ['shower', 'a', 'take', 'make', 'the'], hint: 'душ «берут»: <b>take a shower</b>' },
  { ru: 'помогать по дому', ans: [['help', 'around', 'the', 'house']], tiles: ['house', 'the', 'help', 'around', 'home', 'on'], hint: 'по дому = <b>around the house</b>' },
  { ru: 'научная фантастика', ans: [['science', 'fiction']], tiles: ['fiction', 'scientific', 'science', 'fantasy'], hint: 'наука = <b>science</b>, фантастика = <b>fiction</b>' },
  { ru: 'скучная комедия', ans: [['boring', 'comedy']], tiles: ['comedy', 'bored', 'boring', 'funny'], hint: '<b>bored</b> — мне скучно 😴, а скучный фильм — <b>boring</b>' },
  { ru: 'пойти в поход', ans: [['go', 'camping'], ['go', 'hiking']], tiles: ['camping', 'walk', 'go', 'to'], hint: 'пойти в поход = <b>go camping</b>' },
  { ru: 'карманные деньги', ans: [['pocket', 'money']], tiles: ['money', 'bag', 'pocket', 'coins'], hint: 'карман = <b>pocket</b>' },
  { ru: 'мобильный телефон', ans: [['mobile', 'phone']], tiles: ['phone', 'moving', 'mobile', 'call'], hint: 'мобильный = <b>mobile</b>' },
  { ru: 'волнующие новости', ans: [['exciting', 'news']], tiles: ['news', 'excited', 'new', 'exciting'], hint: '<b>excited</b> — я взволнован, а волнующие новости — <b>exciting news</b> (news всегда с -s)' }
];
const EMO = ['⏰', '📚', '🚿', '🧹', '👽', '😴', '⛺', '💰', '📱', '📰'];
/* ---------------- sounds (WebAudio synth) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { thud: () => { for (let i = 0; i < 12; i++) tone(140 + Math.random() * 60, .14, { at: i * .07, vol: .09, to: 70, type: 'triangle' }); tone(300, .9, { at: .5, to: 120, vol: .04, type: 'sawtooth' }); },
  till: () => { tone(1900, .09, { at: .85, type: 'square', vol: .06 }); tone(1900, .09, { at: .98, type: 'square', vol: .06 }); [0, .08, .16].forEach(x => tone(1100 + x * 2000, .05, { at: 2.2 + x, vol: .05, type: 'square' })); },
  count: () => { tone(660, .2, { vol: .1 }); tone(880, .2, { at: .7, vol: .1 }); for (let i = 0; i < 10; i++) tone(rndf(300, 700), .1, { at: 1.6 + i * .06, vol: .05, to: 150 }); },
  ding: () => { tone(1568, 1.0, { vol: .1 }); tone(1568, 1.0, { at: .25, vol: .08 }); },
  pour: () => { for (let i = 0; i < 16; i++) tone(rndf(500, 1100), .08, { at: i * .1, vol: .035, to: rndf(800, 1400) }); tone(240, .25, { at: 2.0, to: 500, vol: .1, type: 'square' }); },
  rain: () => { for (let i = 0; i < 9; i++) tone(500 + Math.random() * 300, .08, { at: .4 + i * .1, vol: .05, to: 200 }); tone(180, .3, { at: 1.5, to: 90, vol: .2 }); },
  ching: () => { [1568, 2093, 2637].forEach((f, i) => tone(f, .5, { at: .9 + i * .05, vol: .08 })); [0, .1, .2, .3].forEach(x => tone(1200 + x * 900, .05, { at: .3 + x, vol: .04, type: 'square' })); },
  bonk: () => { tone(220, .2, { to: 110, vol: .2 }); for (let i = 0; i < 5; i++) tone(1400 + i * 300, .12, { at: .15 + i * .1, vol: .04 }); },
  sneeze: () => { tone(500, .45, { to: 900, vol: .05, type: 'triangle' }); for (let i = 0; i < 10; i++) tone(rndf(1500, 3500), .1, { at: .55 + i * .01, vol: .04, type: 'square', to: 300 }); },
  whistle: () => tone(1850, 2.4, { vol: .06, to: 2100 }),
  knock: () => [0, .18, .36].forEach(t => tone(140, .12, { at: t, type: 'square', vol: .12, to: 90 })),
  bell: () => { tone(988, .6, { vol: .12 }); tone(784, .9, { at: .45, vol: .12 }); },
  wind: () => { for (let i = 0; i < 10; i++) tone(300 + Math.sin(i) * 120, .4, { at: i * .12, type: 'sawtooth', vol: .015, to: 500 }); },
  off: () => tone(1200, .25, { to: 80, type: 'square', vol: .05 }),
  whoosh: () => tone(300, .5, { to: 1400, vol: .06 }),
  splash: () => { for (let i = 0; i < 12; i++) tone(rndf(400, 1800), .12, { at: .02 * i, vol: .04, type: 'triangle', to: 200 }); },
  tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  msg: () => tone(660, .18, { to: 1320, vol: .1 }),
  ring: () => { for (let i = 0; i < 22; i++) tone(i % 2 ? 1760 : 1568, .06, { at: i * .065, vol: .05, type: 'square' }); },
  scribble: () => { for (let i = 0; i < 14; i++) tone(rndf(2500, 4200), .06, { at: i * .1, vol: .02, type: 'sawtooth', to: rndf(1500, 3000) }); },
  water: () => { for (let i = 0; i < 40; i++) tone(rndf(1500, 5000), .04, { at: i * .08, vol: .018, type: 'square' }); },
  sweep: () => { for (let i = 0; i < 8; i++) tone(rndf(500, 900), .2, { at: i * .44, to: rndf(1500, 2200), vol: .03, type: 'sawtooth' }); },
  ufo: () => { tone(400, 2.2, { to: 900, vol: .05, type: 'sine' }); for (let i = 0; i < 10; i++) tone(700 + (i % 2) * 300, .15, { at: i * .2, vol: .03 }); },
  snore: () => [0, 1.5].forEach(t => { tone(90, .8, { at: t, to: 130, vol: .14, type: 'sawtooth' }); tone(260, .5, { at: t + .85, to: 600, vol: .04 }); }),
  crackle: () => { for (let i = 0; i < 30; i++) tone(rndf(200, 1400), .03, { at: rndf(0, 2.4), vol: .05, type: 'square', to: 80 }); },
  coin: () => { tone(1976, .08, { vol: .07, type: 'square' }); tone(2637, .25, { at: .07, vol: .06, type: 'square' }); },
  phone: () => { for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) tone(i % 2 ? 1320 : 1100, .05, { at: k * .9 + i * .05, vol: .05, type: 'square' }); },
  firework: () => { tone(300, .5, { to: 1800, vol: .03, type: 'sawtooth' }); for (let i = 0; i < 12; i++) tone(rndf(200, 900), .1, { at: .5 + i * .02, vol: .04, type: 'square', to: 60 }); },
  buzz: () => { tone(140, .45, { type: 'sawtooth', vol: .08 }); tone(147, .45, { type: 'square', vol: .05 }); },
  pop: () => tone(500, .12, { to: 1200, vol: .1 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world ---------------- */
let world = null;
try { world = new World($('#gl'), GS_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 4200); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 60, spread: 70, startVelocity: 28, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = ITEMS.map(() => ({ ok: false, miss: false, sel: [], words: null }));
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'studio'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
ITEMS.forEach((d, i) => { const n = d.ans[0].length;
  const s = add('s-t', 't' + i, `<div class="gsc" data-prevent-swipe><div class="bulbs"></div>
    <div class="hd"><span class="badge">${i + 1} / 10</span><span class="q">What’s the English for…?</span></div>
    <div class="ru"><span class="em">${EMO[i]}</span>${d.ru}</div>
    <div class="slots">${Array.from({ length: n }, (_, k) => `<button class="slot" data-k="${k}"></button>`).join('')}</div>
    <div class="tiles">${d.tiles.map((w, k) => `<button class="tile c${k % 6}" data-t="${k}">${w}</button>`).join('')}</div>
    <div class="res">✅ <b></b> — ${d.ru}</div></div><div class="toast"><span></span></div>`); s.dataset.i = i; });

/* ---------------- tap a tile: it flies into the next free slot; tap a filled slot: the word goes back ---------------- */
function render(sec) { const i = +sec.dataset.i, s = st[i], d = ITEMS[i];
  $$('.slot', sec).forEach((sl, k) => { const t = s.sel[k]; sl.textContent = t === undefined ? '' : d.tiles[t]; sl.classList.toggle('full', t !== undefined); });
  $$('.tile', sec).forEach(b => b.classList.toggle('used', s.sel.includes(+b.dataset.t))); }
function solved(sec, animate) { const i = +sec.dataset.i, d = ITEMS[i], s = st[i]; const words = s.words || d.ans[0];
  $$('.slot', sec).forEach((sl, k) => { sl.textContent = words[k]; sl.classList.add('full', 'good'); }); $$('.tile', sec).forEach(b => b.classList.add('used'));
  $('.res b', sec).textContent = words.join(' '); $('.res', sec).classList.add('show');
  if (animate && gsap) gsap.fromTo($$('.slot', sec), { scale: 1.25 }, { scale: 1, duration: .5, stagger: .08, ease: 'back.out(3)' }); }
function check(sec) { const i = +sec.dataset.i, d = ITEMS[i], s = st[i], words = s.sel.map(k => d.tiles[k]);
  if (d.ans.some(a => a.join(' ') === words.join(' '))) { s.ok = true; s.words = words; SFX.right(); solved(sec, true); boomAt($('.slots', sec));
    wait(() => S() && S().react(i), 400); wait(() => S() && S().score && S().score(st.filter(x => x.ok).length, ITEMS.length), 900); wait(() => boom({ particleCount: 90, spread: 100, origin: { x: .74, y: .45 } }), 1200); glowNext(); }
  else { s.miss = true; SFX.buzz(); again($('.slots', sec), 'no'); S() && S().wrong(); toast(sec, d.hint); wait(() => { s.sel = []; render(sec); }, 900); } }
$$('.s-t').forEach(sec => { const i = +sec.dataset.i, d = ITEMS[i];
  $$('.tile', sec).forEach(b => b.addEventListener('click', () => { const s = st[i]; if (s.ok || s.sel.length >= d.ans[0].length || s.sel.includes(+b.dataset.t)) return;
    s.sel.push(+b.dataset.t); SFX.pick(); render(sec); const sl = $$('.slot', sec)[s.sel.length - 1]; gsap && gsap.fromTo(sl, { scale: .6, y: 30 }, { scale: 1, y: 0, duration: .35, ease: 'back.out(2.5)' });
    if (s.sel.length === d.ans[0].length) wait(() => check(sec), 350); }));
  $$('.slot', sec).forEach(sl => sl.addEventListener('click', () => { const s = st[i], k = +sl.dataset.k; if (s.ok || s.sel[k] === undefined || s.sel.length === d.ans[0].length) return; s.sel.splice(k, 1); SFX.drop(); render(sec); }));
});
function enterT(sec) { const i = +sec.dataset.i, s = st[i];
  if (s.ok) { solved(sec, false); return; }
  s.sel = []; render(sec); $('.res', sec).classList.remove('show'); $$('.slot', sec).forEach(sl => sl.classList.remove('good'));
  gsap && gsap.fromTo($('.ru', sec), { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(2.2)', delay: .3, clearProps: 'transform,opacity' });
  gsap && gsap.fromTo($$('.tile', sec), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .07, ease: 'back.out(2)', delay: .6, clearProps: 'transform,opacity' }); }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = ITEMS.map((d, i) => `<div class="ac"><em>${EMO[i]}</em><span class="r">${d.ru}</span><span class="e">${(st[i].words || d.ans[0]).join(' ')}</span></div>`).join('');
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .07, duration: .4, delay: .3 });
  wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1400); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  stopAll(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-t')) enterT(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; s.sel = []; s.words = null; }); S() && S().score && S().score(0, ITEMS.length); Reveal.slide(1); });
window.__deck = { Reveal, world, st, ITEMS };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.tile,.slot,button,.controls', world });
