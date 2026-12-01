/* Spotlight 4, Modular Test 3B ex. 3 — Circle the correct word: some / any — 3D "Midnight Snack" deck.
   reveal.js (slides) + three.js (night kitchen, rigged Tom, Chef-Bot, puppy, mouse) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { SA_SCENES } from './sa-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the test, exactly as in the book ---------------- */
const EG = { pre: 'There is ', post: ' milk in the fridge.', ok: 'some', key: 'milk', why: '✅ утверждение → <b>some</b>' };
const Q = [
  { pre: 'Are there ', post: ' biscuits in the cupboard?', ok: 'any', key: 'biscuits', why: '❓ вопрос → <b>any</b>' },
  { pre: 'I’m sorry, but we haven’t got ', post: ' sausages.', ok: 'any', key: 'sausages', why: '❌ отрицание (haven’t) → <b>any</b>' },
  { pre: 'Can I have ', post: ' lemonade, please?', ok: 'some', key: 'lemonade', why: '🙏 просьба (Can I have…?) → <b>some</b>' },
  { pre: 'There isn’t ', post: ' water on the table.', ok: 'any', key: 'water', why: '❌ отрицание (isn’t) → <b>any</b>' },
  { pre: 'We’ve got ', post: ' chicken, but we haven’t got any chips.', ok: 'some', key: 'chicken', why: '✅ утверждение (We’ve got) → <b>some</b>' }
];
const RING = '<svg class="ring" viewBox="0 0 100 50" preserveAspectRatio="none"><path pathLength="100" d="M52,5 C80,3 98,14 96,27 C94,42 70,48 46,47 C20,46 3,38 4,24 C5,11 24,4 58,6"/></svg>';
const pick = d => `<span class="pick"><span class="w" data-w="some">some</span><span class="sl">/</span><span class="w" data-w="any">any</span></span>`;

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
  marker: () => { for (let i = 0; i < 6; i++) tone(rndf(2200, 3600), .05, { at: i * .07, vol: .02, type: 'square', to: rndf(1500, 2500) }); },
  creak: () => { tone(220, .5, { to: 320, vol: .05, type: 'sawtooth' }); tone(320, .4, { at: .45, to: 260, vol: .04, type: 'sawtooth' }); },
  gulp: () => [0, .35, .7].forEach(t => tone(240, .14, { at: t, to: 120, vol: .12, type: 'triangle' })),
  crunch: () => { for (let i = 0; i < 12; i++) tone(rndf(700, 2400), .05, { at: i * .09, vol: .04, type: 'square', to: rndf(300, 800) }); },
  squeak: () => { tone(2600, .12, { to: 3400, vol: .06 }); tone(2900, .14, { at: .16, to: 3600, vol: .06 }); },
  zoom: () => { tone(300, .9, { to: 1200, vol: .05, type: 'sawtooth' }); for (let i = 0; i < 8; i++) tone(rndf(500, 700), .05, { at: i * .1, vol: .05, type: 'square' }); },
  pour: () => { for (let i = 0; i < 16; i++) tone(rndf(500, 1100), .08, { at: i * .09, vol: .035, to: rndf(800, 1400) }); },
  fizz: () => { for (let i = 0; i < 24; i++) tone(rndf(2500, 5000), .04, { at: i * .05, vol: .025, type: 'square' }); tone(200, .6, { to: 900, vol: .06 }); },
  sigh: () => tone(400, .9, { to: 180, vol: .06, type: 'triangle' }),
  pop: () => tone(500, .12, { to: 1200, vol: .1 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world ---------------- */
let world = null;
try { world = new World($('#gl'), SA_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3400); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };
function circle(w, animate = true) { if ($('.ring', w)) return; w.insertAdjacentHTML('beforeend', RING); w.classList.add('ok'); const p = $('.ring path', w);
  if (animate && gsap) gsap.fromTo(p, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .55, ease: 'power2.out' }); else p.style.strokeDashoffset = 0; }

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ ok: false, miss: false }));
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'kitchen'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
add('s-rule', 'rule', `<div class="sheet" data-prevent-swipe><h2>some или any? 🤔</h2>
  <div class="rr"><span class="ic">✅</span><span class="en">There is <b class="s">some</b> milk.</span><span class="ru">утверждение → some</span></div>
  <div class="rr"><span class="ic">❓</span><span class="en">Are there <b class="a">any</b> biscuits?</span><span class="ru">вопрос → any</span></div>
  <div class="rr"><span class="ic">❌</span><span class="en">There isn’t <b class="a">any</b> water.</span><span class="ru">отрицание → any</span></div>
  <div class="rr"><span class="ic">🙏</span><span class="en">Can I have <b class="s">some</b> lemonade?</span><span class="ru">просьба → тоже some!</span></div></div>`);
add('s-q eg', 'milk', `<div class="sheet" data-prevent-swipe><div class="lbl"><span class="badge">e.g.</span> Пример: смотри, как обводим ✏️</div>
  <div class="sent">${EG.pre}${pick(EG)}${EG.post}</div><div class="why show">${EG.why}</div></div>`);
Q.forEach((d, i) => { const s = add('s-q', d.key, `<div class="sheet" data-prevent-swipe><div class="lbl"><span class="badge">${i + 1} / 5</span> Обведи правильное слово ✏️</div>
  <div class="sent">${d.pre}${pick(d)}${d.post}</div><div class="why">${d.why}</div></div><div class="toast"><span></span></div>`); s.dataset.i = i; });

/* ---------------- tap the right word: a red marker circles it ---------------- */
$$('.s-q:not(.eg)').forEach(sec => { const i = +sec.dataset.i, d = Q[i];
  $$('.w', sec).forEach(w => w.addEventListener('click', () => { if (st[i].ok) return;
    if (w.dataset.w === d.ok) { st[i].ok = true; circle(w); SFX.marker(); setTimeout(() => SFX.right(), 300); boomAt(w);
      $$('.w', sec).forEach(o => { if (o !== w) o.classList.add('no'); }); $('.why', sec).classList.add('show');
      setTimeout(() => S() && S().react(), 500); setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .72, y: .55 } }), 900); glowNext(); }
    else { st[i].miss = true; SFX.wrong(); again(w, 'x'); setTimeout(() => w.classList.remove('x'), 700); S() && S().wrong();
      toast(sec, d.ok === 'any' ? (d.key === 'biscuits' ? 'Это <b>вопрос</b> → нужно <b>any</b>' : 'Тут <b>отрицание</b> (n’t) → нужно <b>any</b>') : (d.key === 'lemonade' ? 'Это <b>просьба</b> (Can I have…?) → <b>some</b>' : 'Это <b>утверждение</b> → <b>some</b>')); } }));
});
function enterQ(sec) {
  if (sec.classList.contains('eg')) { const w = $('.w[data-w="some"]', sec); $$('.ring', sec).forEach(r => r.remove()); w.classList.remove('ok'); setTimeout(() => { circle(w); SFX.marker(); }, 900); $('.w[data-w="any"]', sec).classList.add('no');
    setTimeout(() => { if (Reveal.getCurrentSlide() === sec) S() && S().react(); }, 1700); glowNext(); return; }
  const i = +sec.dataset.i, d = Q[i];
  if (st[i].ok) { const w = $(`.w[data-w="${d.ok}"]`, sec); circle(w, false); $$('.w', sec).forEach(o => o.classList.toggle('no', o !== w)); $('.why', sec).classList.add('show'); }
  else { $$('.ring', sec).forEach(r => r.remove()); $$('.w', sec).forEach(o => o.classList.remove('ok', 'no')); $('.why', sec).classList.remove('show');
    gsap && gsap.fromTo($$('.w', sec), { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, stagger: .12, ease: 'back.out(2.4)', delay: .5, clearProps: 'transform,opacity' }); } }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = [EG, ...Q].map((d, i) => `<div class="ac"><em>${i ? i : 'e.g.'}</em>${d.pre}<span class="w ok">${d.ok}${RING}</span>${d.post}</div>`).join('');
  $$('.ans .ring path', sec).forEach((p, k) => gsap ? gsap.fromTo(p, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .5, delay: .5 + k * .2 }) : p.style.strokeDashoffset = 0);
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .1, duration: .45, delay: .3 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .72, y: .35 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-q')) enterQ(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; }); Reveal.slide(3); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.w,button,.controls', world });
