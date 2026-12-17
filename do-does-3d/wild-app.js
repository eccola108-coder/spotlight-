/* Spotlight 4, Урок 32 "A walk in the wild! Animals need our help!" — Read and correct (5 cards, book order).
   Tap a mistake: the red pen strikes it out → choose the right words → the correction is written above in red,
   the animal goes home / gets its real food, and the weather on the island clears (10 corrections = rainbow). */
import Reveal from 'reveal';
import { World } from './world.js';
import { WILD_SCENES } from './wild-scenes.js';
import { LOW } from './quality.js';
import { initInput } from './wild-ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the cards, exactly as in the book ---------------- */
const PLACES = [['in the sea', 'sea', '🌊'], ['in the jungle', 'jungle', '🌴'], ['on the farm', 'farm', '🚜']];   // in the order they appear on the cards
const FOODS = [['bananas', 'bananas', '🍌'], ['corn', 'corn', '🌾'], ['grass', 'grass', '🌿'], ['other animals', 'animals', '🐾'], ['fish', 'fish', '🐟']];
const CARDS = [
  { k: 'leopard', who: 'leopards', place: 'in the sea', okPlace: 'in the jungle', food: 'bananas', okFood: 'other animals',
    hp: { 'in the sea': 'Это и есть ошибка 😉', 'on the farm': 'Леопард на ферме? Куры в панике! 😱' }, hf: 'Леопард — хищник! 🐆' },
  { k: 'cow', who: 'cows', place: 'in the jungle', okPlace: 'on the farm', food: 'corn', okFood: 'grass',
    hp: { 'in the jungle': 'Это и есть ошибка 😉', 'in the sea': 'Корова не плавает! 🐄' }, hf: 'Корова жуёт на лугу зелёное… 🐄' },
  { k: 'seal', who: 'seals', place: 'in the farm', okPlace: 'in the sea', food: 'grass', okFood: 'fish',
    hp: { 'on the farm': 'Тюлень на ферме? Нет! 😄', 'in the jungle': 'В джунглях нет моря! 🥵' }, hf: 'Тюлени ловят в море… 🌊' },
  { k: 'gorilla', who: 'gorillas', place: 'in the sea', okPlace: 'in the jungle', food: 'other animals', okFood: 'bananas',
    hp: { 'in the sea': 'Это и есть ошибка 😉', 'on the farm': 'Горилла не живёт на ферме 😄' }, hf: 'Гориллы едят фрукты! 🦍' },
  { k: 'hen', who: 'hens', place: 'in the jungle', okPlace: 'on the farm', food: 'fish', okFood: 'corn',
    hp: { 'in the jungle': 'Это и есть ошибка 😉', 'in the sea': 'Курица не умеет плавать! 🐔' }, hf: 'Курица клюёт зёрнышки… 🐔 (corn — это зерно)' }];
const NAME = { leopard: 'Leopards', cow: 'Cows', seal: 'Seals', gorilla: 'Gorillas', hen: 'Hens' };

/* ---------------- sounds (WebAudio, no files) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null, noiseBuf = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .75; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
function voice(f0, f1, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0), os = c.createOscillator(), lp = c.createBiquadFilter(), v = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  os.type = o.type || 'sawtooth'; os.frequency.setValueAtTime(f0, t); os.frequency.linearRampToValueAtTime(f1, t + d); lfo.frequency.value = o.vib || 6; lg.gain.value = o.vibAmt || 4; lfo.connect(lg); lg.connect(os.frequency);
  lp.type = 'lowpass'; lp.frequency.value = o.lp || 900; lp.Q.value = o.q || 3; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(o.vol || .12, t + (o.att || .08)); v.gain.setValueAtTime(o.vol || .12, t + d * .75); v.gain.exponentialRampToValueAtTime(.0005, t + d);
  os.connect(lp); lp.connect(v); v.connect(master); os.start(t); lfo.start(t); os.stop(t + d + .05); lfo.stop(t + d + .05); }
function noise(d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
  s.buffer = noiseBuf; f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d); f.Q.value = o.q || 1;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(o.vol || .2, t + (o.att || .01)); v.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(f); f.connect(v); v.connect(master); s.start(t); s.stop(t + d + .05); }
const SFX = {
  tap: () => tone(740, .08, { vol: .09 }), nope: () => tone(520, .12, { to: 420, vol: .08 }),
  marker: () => { noise(.32, { f: 2600, q: 2, vol: .12, att: .02 }); noise(.2, { at: .3, f: 3200, q: 2, vol: .08 }); },
  write: () => { for (let i = 0; i < 6; i++) noise(.08, { at: i * .1, f: rndf(2200, 3800), q: 3, vol: .08 }); },
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .12 })),
  wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .11 })),
  splash: () => { noise(.7, { f: 1800, f2: 400, q: .7, vol: .35 }); noise(.4, { at: .15, f: 3000, q: 1, vol: .12 }); },
  whoosh: () => noise(.7, { f: 300, f2: 2400, q: 1.5, vol: .22, att: .25 }),
  thud: () => { tone(110, .25, { to: 50, vol: .3, type: 'sine' }); noise(.2, { f: 400, q: .8, vol: .15 }); },
  moo: () => voice(170, 120, 1.25, { lp: 700, vol: .2, vib: 5, vibAmt: 5, att: .2 }),
  purr: () => { voice(70, 66, 1.0, { lp: 300, vol: .16, vib: 24, vibAmt: 10 }); },
  cluck: () => [0, .14, .28].forEach(t => voice(640, 480, .09, { at: t, type: 'square', lp: 2400, vol: .08 })),
  honk: () => [0, .22].forEach(t => voice(380, 330, .16, { at: t, type: 'square', lp: 1300, vol: .09 })),
  drum: () => tone(95, .16, { to: 60, vol: .32, type: 'sine' }),
  bell: () => { tone(1320, .9, { vol: .07 }); tone(1980, .7, { vol: .04 }); },
  wave: () => noise(1.6, { f: 500, f2: 1500, q: .5, vol: .2, att: .6 }),
  scuttle: () => { for (let i = 0; i < 10; i++) tone(rndf(1800, 2600), .03, { at: .5 + i * .07, vol: .04, type: 'square' }); },
  pop: () => tone(500, .12, { to: 1200, vol: .1 }), drop: () => tone(900, .18, { to: 420, vol: .1 }),
  yum: () => { for (let i = 0; i < 5; i++) noise(.06, { at: i * .17, f: 900, q: 2, vol: .16 }); tone(660, .15, { at: .9, to: 990, vol: .08 }); },
  eek: () => tone(1800, .25, { to: 2600, vol: .06, type: 'sine' }),
  clap: () => { for (let i = 0; i < 4; i++) noise(.07, { at: i * .28, f: 1500, q: .8, vol: .25 }); },
  egg: () => { tone(400, .1, { to: 900, vol: .1 }); [784, 1047].forEach((f, i) => tone(f, .2, { at: .15 + i * .1, vol: .08 })); } };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__sfx = n => SFX[n] && SFX[n]();
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };
const boomAt = (el, n = 40) => { const r = el.getBoundingClientRect(); boom({ particleCount: n, spread: 60, startVelocity: 24, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };

/* ---------------- 3D ---------------- */
let world = null;
try { world = new World($('#gl'), WILD_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const SC = () => world && world.get('wild');

/* ---------------- build the card slides ---------------- */
const finalSec = $('.s-final'), st = CARDS.map(() => ({ place: false, food: false, miss: false, sel: null }));
const chip = ([txt, cls, em], type) => `<button class="chip tap c-${cls}" data-type="${type}" data-v="${txt}"><span class="em">${em}</span>${txt}</button>`;
const PEN = '<svg viewBox="0 0 24 24"><path fill="#e5232b" d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zm17.7-10.2a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';
CARDS.forEach((d, i) => { const s = document.createElement('section'); s.className = 's-card'; s.dataset.i = i;
  s.innerHTML = `<div class="card">
    <div class="hd"><span class="badge">${i + 1} / 5</span><span class="task">${PEN}Read and correct.</span><span class="found"><i>1</i><i>2</i></span></div>
    <div class="dlg">
      <div class="ln q"><span class="dash">—</span><span class="seg tap" data-r="q">Where do ${d.who} live?</span></div>
      <div class="ln a"><span class="dash">—</span><span class="seg tap" data-r="ok">They live</span> <span class="seg tap" data-r="place">${d.place}<span class="fix">${d.okPlace}</span></span>.</div>
      <div class="ln q"><span class="dash">—</span><span class="seg tap" data-r="q">What do they eat?</span></div>
      <div class="ln a"><span class="dash">—</span><span class="seg tap" data-r="ok">They eat</span> <span class="seg tap" data-r="food">${d.food}<span class="fix">${d.okFood}</span></span>.</div>
    </div>
    <div class="tray"><div class="hint0">🔍 Найди <b>2 ошибки</b> и нажми на них</div></div>
    <div class="stamp">CORRECT!</div>
    <div class="toast"><span></span></div></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); });

/* ---------------- game ---------------- */
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html, ok) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.toggle('ok', !!ok); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
const glowNext = () => $('#next').classList.add('glow');
const fixedCount = () => st.reduce((n, s) => n + s.place + s.food, 0);
function meter() { const n = fixedCount(); $$('#meter i').forEach((e, k) => e.classList.toggle('on', k < n)); SC() && SC().setHarmony(n / 10); }
$('#meter .leaves').innerHTML = '<i></i>'.repeat(10);

function openTray(sec, type) { const tray = $('.tray', sec), list = type === 'place' ? PLACES : FOODS;
  tray.innerHTML = `<div class="lbl">${type === 'place' ? '🗺️ Где они живут? Выбери:' : '🍽️ Что они едят? Выбери:'}</div><div class="chips">${list.map(c => chip(c, type)).join('')}</div>`;
  $$('.chip', tray).forEach((c, k) => { c.style.animationDelay = k * .06 + 's'; c.classList.add('in'); c.addEventListener('click', () => pickChip(sec, c)); }); }
function closeTray(sec, done) { $('.tray', sec).innerHTML = done ? '' : `<div class="hint0">🔍 Найди <b>ещё одну ошибку</b> и нажми на неё</div>`; }
function selectSeg(sec, seg) { const i = +sec.dataset.i, s = st[i], r = seg.dataset.r;
  if (r === 'q' || r === 'ok') { SFX.nope(); again(seg, 'nope'); toast(sec, 'Это верно 👍 Ищи ошибку!', true); return; }
  if (s[r]) return;   // already corrected
  $$('.seg.sel', sec).forEach(e => { e.classList.remove('sel'); if (!st[i][e.dataset.r]) e.classList.remove('struck'); });
  s.sel = r; seg.classList.add('struck', 'sel'); SFX.marker(); openTray(sec, r); }
function pickChip(sec, c) { const i = +sec.dataset.i, d = CARDS[i], s = st[i], type = c.dataset.type, v = c.dataset.v;
  if (s.sel !== type || s[type]) return;
  const ok = type === 'place' ? d.okPlace : d.okFood;
  if (v !== ok) { s.miss = true; SFX.wrong(); again(c, 'x'); setTimeout(() => c.classList.remove('x'), 600);
    toast(sec, type === 'place' ? (d.hp[v] || (v === d.place ? 'Это и есть ошибка 😉' : 'Нет! Подумай ещё 🤔')) : (v === d.food ? 'Это и есть ошибка 😉' : d.hf)); return; }
  s[type] = true; s.sel = null; const seg = $(`.seg[data-r="${type}"]`, sec); seg.classList.remove('sel');
  const fx = $('.fix', seg); fx.classList.add('show'); SFX.write(); setTimeout(SFX.right, 350); boomAt(fx, 30);
  $$('.found i', sec)[(s.place + s.food) - 1].classList.add('on');
  closeTray(sec, s.place && s.food); meter();
  const dur = SC() ? SC().fix(d.k, type, d.okFood) : 0;
  if (s.place && s.food) { wait(() => { $('.stamp', sec).classList.add('show'); SFX.win(); boom({ particleCount: 110, spread: 100, origin: { x: .72, y: .5 } }); glowNext(); }, Math.max(1200, dur * 1000)); } }
$$('section.s-card').forEach(sec => $$('.seg', sec).forEach(seg => seg.addEventListener('click', () => selectSeg(sec, seg))));

function resetCards() { st.forEach(s => Object.assign(s, { place: false, food: false, miss: false, sel: null }));
  $$('section.s-card').forEach(sec => { $$('.seg', sec).forEach(e => e.classList.remove('struck', 'sel', 'nope')); $$('.fix', sec).forEach(e => e.classList.remove('show')); $$('.found i', sec).forEach(e => e.classList.remove('on'));
    $('.stamp', sec).classList.remove('show'); $('.tray', sec).innerHTML = '<div class="hint0">🔍 Найди <b>2 ошибки</b> и нажми на них</div>'; });
  SC() && SC().reset(); meter(); }

/* ---------------- final ---------------- */
function enterFinal(sec) { const stars = st.filter(s => s.place && s.food && !s.miss).length; $('.sn', sec).textContent = stars;
  $('.keys', sec).innerHTML = CARDS.map((d, i) => `<div class="key${i === 4 ? ' wide' : ''}"><span class="nm">${i + 1}) ${NAME[d.k]}</span><div>— Where do ${d.who} live?<br>— They live <b>${d.okPlace}</b>.</div><div>— What do they eat?<br>— They eat <b>${d.okFood}</b>.</div></div>`).join('');
  gsap && gsap.from($$('.key', sec), { y: 24, opacity: 0, stagger: .12, duration: .45, delay: .3, clearProps: 'transform,opacity' });
  wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .78, y: .35 } }); }, 1600); }

/* ---------------- slides ---------------- */
function onSlide(sec) {
  stopAll(); $('#next').classList.remove('glow'); clearInk(); const idx = Reveal.getIndices().h, n = Reveal.getTotalSlides();
  $('#prog').style.width = (idx / (n - 1) * 100) + '%'; $('#prev').classList.toggle('off', idx === 0); $('#next').classList.toggle('off', idx === n - 1);
  const S = SC();
  if (sec.classList.contains('s-cover')) { world && world.show('wild', S.camFor('cover')); S && wait(() => S.allSay(false), 900); }
  if (sec.classList.contains('s-card')) { const i = +sec.dataset.i, d = CARDS[i]; if (world) world.show('wild', S.camFor(d.k)); S && wait(() => S.greet(d.k), 1200);
    if (st[i].place && st[i].food) glowNext();
    else if (!$('.chip', sec)) gsap && gsap.fromTo($$('.seg', sec), { y: 10, opacity: 0 }, { y: 0, opacity: 1, stagger: .05, duration: .35, delay: .3, clearProps: 'transform,opacity' }); }
  if (sec.classList.contains('s-final')) { world && world.show('wild', S.camFor('final')); S && wait(() => S.allSay(true), 900); enterFinal(sec); }
}
/* portrait iPad: a tall stage (card on top, the animal below) */
const isPort = () => innerHeight > innerWidth * 1.05; window.__portrait = isPort(); document.documentElement.classList.toggle('portrait', window.__portrait);
addEventListener('resize', () => { const p = isPort(); if (p === window.__portrait) return; window.__portrait = p; document.documentElement.classList.toggle('portrait', p);
  Reveal.configure({ width: p ? 900 : 1600, height: p ? 1600 : 900 }); const sec = Reveal.getCurrentSlide(), S = SC(); if (!world || !S) return;
  const key = sec.classList.contains('s-card') ? CARDS[+sec.dataset.i].k : sec.classList.contains('s-final') ? 'final' : 'cover'; world.show('wild', S.camFor(key)); });
Reveal.initialize({ width: window.__portrait ? 900 : 1600, height: window.__portrait ? 1600 : 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: false, progress: false, slideNumber: false,
  transition: 'fade', backgroundTransition: 'none', touch: false, navigationMode: 'linear', viewDistance: 3, keyboard: true }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 700 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('#next').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('#prev').addEventListener('click', () => { SFX.tap(); Reveal.prev(); });
$('.again').addEventListener('click', () => { SFX.tap(); resetCards(); Reveal.slide(1); });
meter();
window.__deck = { Reveal, world, st, CARDS };

/* ---------------- Apple Pencil, red pen, palm protection ---------------- */
const { clear: clearInk } = initInput({ ui: 'button,.tap,.seg,.chip', world });
