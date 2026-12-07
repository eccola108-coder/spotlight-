/* Translator's Corner, ex. 10b — "Give the English equivalents. Mind the prepositions" — 3D "A Day at Summer Camp".
   Pop the balloon with the right preposition; the day goes on from sunrise to the stars. */
import Reveal from 'reveal';
import { World } from './world.js';
import { PP_SCENES } from './pp-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the phrases, in the book's order ('✕' = no preposition) ---------------- */
const NONE = '✕';
const ITEMS = [
  { key: 'wake', ru: 'просыпаться', pre: 'wake', post: '', ok: 'up', opts: ['on', 'up', 'to', 'in'], time: '7:00', em: '🌅', hint: 'просыпаться = wake <b>up</b> (вверх — встаём!)' },
  { key: 'music', ru: 'слушать музыку', pre: 'listen', post: 'music', ok: 'to', opts: ['at', 'on', 'to', NONE], time: '7:30', em: '🎧', hint: 'слушать что-то = listen <b>to</b> …' },
  { key: 'tv', ru: 'смотреть по телевизору', pre: 'watch', post: 'TV', ok: 'on', also: [NONE], alt: 'а без предлога тоже верно: <b>watch TV</b> 👍', fin: 'watch TV', opts: ['in', 'on', 'at', NONE], time: '8:00', em: '📺', hint: 'по телевизору = <b>on</b> TV' },
  { key: 'jeans', ru: 'надевать джинсы', pre: 'put', post: 'jeans', ok: 'on', opts: ['up', 'in', 'on', 'to'], time: '9:00', em: '👖', hint: 'надеть одежду = put <b>on</b>' },
  { key: 'club', ru: 'отправляться в клуб', pre: 'go', post: 'the club', ok: 'to', opts: ['to', 'in', 'at', 'on'], time: '11:00', em: '🪩', hint: 'идти куда-то = go <b>to</b> …' },
  { key: 'tent', ru: 'устанавливать палатку', pre: 'put', post: 'a tent', ok: 'up', alt: 'можно сказать и <b>set up a tent</b> 👍', fin: 'set up a tent', opts: ['on', NONE, 'in', 'up'], time: '17:00', em: '⛺', hint: 'поставить палатку = put <b>up</b> (поднять вверх!)' },
  { key: 'football', ru: 'играть в футбол', pre: 'play', post: 'football', ok: NONE, opts: ['in', 'at', NONE, 'on'], time: '18:00', em: '⚽', hint: 'Ловушка! play football — <b>без предлога</b>' },
  { key: 'bed', ru: 'ложиться спать', pre: 'go', post: 'bed', ok: 'to', opts: ['in', 'to', 'on', 'at'], time: '22:00', em: '🌙', hint: 'ложиться спать = go <b>to</b> bed' }
];
const BCOL = ['#f43f5e', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];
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
  tune: () => [523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .25, vol: .07 })),
  tv: () => { tone(880, .1, { vol: .06, type: 'square' }); [0, .9, 1.8].forEach(t => tone(rndf(300, 900), .3, { at: t + .4, to: rndf(900, 1500), vol: .05 })); },
  boing: () => tone(180, .6, { to: 620, vol: .12 }),
  kick: () => { tone(110, .15, { to: 60, vol: .25, type: 'triangle' }); tone(900, .05, { vol: .05, type: 'square' }); },
  cheer: () => { for (let i = 0; i < 30; i++) tone(rndf(400, 1200), .25, { at: rndf(0, 1.2), vol: .025, type: 'sawtooth', to: rndf(500, 1400) }); },
  beat: () => { for (let i = 0; i < 12; i++) { tone(90, .12, { at: i * .25, to: 50, vol: .2, type: 'triangle' }); if (i % 2) tone(3000, .04, { at: i * .25, vol: .03, type: 'square' }); } },
  creak: () => { tone(220, .5, { to: 320, vol: .05, type: 'sawtooth' }); tone(320, .4, { at: .45, to: 260, vol: .04, type: 'sawtooth' }); },
  snore: () => [0, 1.5].forEach(t => { tone(90, .8, { at: t, to: 130, vol: .14, type: 'sawtooth' }); tone(260, .5, { at: t + .85, to: 600, vol: .04 }); }),
  firework: () => { tone(300, .5, { to: 1800, vol: .03, type: 'sawtooth' }); for (let i = 0; i < 12; i++) tone(rndf(200, 900), .1, { at: .5 + i * .02, vol: .04, type: 'square', to: 60 }); },
  pop: () => tone(500, .12, { to: 1200, vol: .1 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world ---------------- */
let world = null;
try { world = new World($('#gl'), PP_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 4000); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = ITEMS.map(() => ({ ok: false, miss: false, pick: null }));
const good = (d, o) => o === d.ok || (d.also || []).includes(o);
const phrase = (d, o) => `${d.pre} ${o === NONE ? '' : o + ' '}${d.post}`.trim();
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'camp'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
const line = () => `<div class="tline">${ITEMS.map((d, k) => `<span class="tk" data-k="${k}"><i>${d.em}</i>${d.time}</span>`).join('')}</div>`;
ITEMS.forEach((d, i) => {
  const s = add('s-p', d.key, `<div class="board" data-prevent-swipe>${line()}
    <div class="note"><div class="ru"><span class="clock">🕒 ${d.time}</span>${d.ru}</div>
      <div class="en">${d.pre} <span class="gap"><b></b></span>${d.post ? ' ' + d.post : ''}</div>
      <div class="balloons">${d.opts.map((o, k) => `<button class="bl" data-o="${o}" style="--c:${BCOL[(i + k) % 6]};--d:${(k * .37).toFixed(2)}s"><span class="bb">${o === NONE ? '✕<small>без предлога</small>' : o}</span></button>`).join('')}</div>
      <div class="res">✅ <b></b> — ${d.ru}<div class="alt"></div></div></div></div><div class="toast"><span></span></div>`);
  s.dataset.i = i; $$('.tk', s).forEach(t => { const k = +t.dataset.k; t.classList.toggle('now', k === i); t.classList.toggle('past', k < i); });
});

/* ---------------- pop the right balloon: it flies into the gap ---------------- */
function fillGap(sec, d, animate) { const gap = $('.gap', sec), o = st[+sec.dataset.i].pick || d.ok; $('.res b', sec).textContent = phrase(d, o); $('.res .alt', sec).innerHTML = d.alt && o === d.ok ? d.alt : (o !== d.ok ? 'тоже можно: <b>' + phrase(d, d.ok) + '</b> 👍' : ''); if (o === NONE) { gap.classList.add('none'); $('b', gap).textContent = '—'; } else { gap.classList.remove('none'); $('b', gap).textContent = o; } gap.classList.add('full');
  $$('.bl', sec).forEach(b => b.classList.add('gone')); $('.res', sec).classList.add('show');
  if (animate && gsap) gsap.fromTo(gap, { scale: 1.5 }, { scale: 1, duration: .55, ease: 'back.out(3)' }); }
$$('.s-p').forEach(sec => { const i = +sec.dataset.i, d = ITEMS[i];
  $$('.bl', sec).forEach(b => b.addEventListener('click', () => { if (st[i].ok || b.classList.contains('gone')) return;
    if (good(d, b.dataset.o)) { st[i].ok = true; st[i].pick = b.dataset.o; SFX.pick(); const gap = $('.gap', sec), r1 = b.getBoundingClientRect(), r2 = gap.getBoundingClientRect(), k = Reveal.getScale ? Reveal.getScale() : 1;
      b.classList.add('flying');
      const done = () => { SFX.pop(); SFX.right(); fillGap(sec, d, true); boom(Object.assign({ particleCount: 70, spread: 80, startVelocity: 30 }, { origin: center(gap) }));
        wait(() => S() && S().react(i), 300); wait(() => boom({ particleCount: 90, spread: 100, origin: { x: .74, y: .45 } }), 1100); glowNext(); };
      if (gsap) gsap.to(b, { x: (r2.left + r2.width / 2 - r1.left - r1.width / 2) / k, y: (r2.top + r2.height / 2 - r1.top - r1.height / 2) / k, scale: .6, duration: .55, ease: 'power2.in', onComplete: done }); else done(); }
    else { st[i].miss = true; SFX.pop(); SFX.wrong(); const c = center(b); boom({ particleCount: 24, spread: 360, startVelocity: 14, scalar: .7, colors: [getComputedStyle(b).getPropertyValue('--c').trim() || '#f43f5e'], origin: c });
      b.classList.add('gone'); again($('.gap', sec), 'no'); S() && S().wrong(); toast(sec, d.hint); } }));
});
function enterP(sec) { const i = +sec.dataset.i, d = ITEMS[i];
  if (st[i].ok) { fillGap(sec, d, false); return; }
  const gap = $('.gap', sec); gap.classList.remove('full', 'none'); $('b', gap).textContent = ''; $('.res', sec).classList.remove('show');
  $$('.bl', sec).forEach(b => { b.classList.remove('gone', 'flying'); gsap && gsap.set(b, { clearProps: 'transform' }); });
  gsap && gsap.fromTo($$('.bl', sec), { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .12, ease: 'back.out(1.6)', delay: .4, clearProps: 'transform,opacity' }); }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = ITEMS.map(d => `<div class="ac"><em>${d.em}</em><span class="r">${d.ru}</span><span class="e">${d.pre} ${d.ok === NONE ? '<s>—</s> ' : '<b>' + d.ok + '</b> '}${d.post}${d.fin ? '<small> / ' + d.fin + '</small>' : ''}</span></div>`).join('');
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .08, duration: .4, delay: .3 });
  wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1600); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  stopAll(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-p')) enterP(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; s.pick = null; }); Reveal.slide(1); });
window.__deck = { Reveal, world, st, ITEMS };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.bl,button,.controls', world });
