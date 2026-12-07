/* Ex. 12 — Put in myself, yourself etc. — 3D "The Magic Mirror Theatre".
   Pick the pronoun from the mirror shards; every sentence comes alive in front of a real 3D mirror. */
import Reveal from 'reveal';
import { World } from './world.js';
import { MR_SCENES } from './mr-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the sentences, exactly as in the exercise ---------------- */
const PR = ['myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'yourselves', 'themselves'];
const Q = [
  { key: 'guitar', a: 'I’m teaching ', b: ' to play the guitar.', ok: ['myself'], who: 'I', hint: '<b>I</b> → myself' },
  { key: 'jack', a: '‘Who’s Jack talking to?’ ', b: '.', ok: ['himself'], who: 'Jack = he', hint: '<b>Jack = he</b> → himself' },
  { key: 'drink', a: 'Get a drink for ', b: '.', ok: ['yourself', 'yourselves'], who: 'you', hint: 'просьба к <b>you</b> → yourself (один) / yourselves (много)' },
  { key: 'party', a: 'We really enjoyed ', b: ' last night.', ok: ['ourselves'], who: 'we', hint: '<b>we</b> → ourselves' },
  { key: 'mary', a: 'Mary talks about ', b: ' all the time.', ok: ['herself'], who: 'Mary = she', hint: '<b>Mary = she</b> → herself' },
  { key: 'chairs', a: 'Find chairs for ', b: ' and sit down.', ok: ['yourselves'], who: 'you (много)', hint: 'chairs — стульев много, значит <b>you</b> = вы → yourselves' },
  { key: 'money', a: 'They just want to make money for ', b: '.', ok: ['themselves'], who: 'they', hint: '<b>they</b> → themselves' },
  { key: 'hair', a: 'Did you cut your hair ', b: '?', ok: ['yourself'], who: 'you (один)', hint: '<b>you</b> (одна причёска — один человек) → yourself' },
  { key: 'build', a: 'Jack and Helen built their house ', b: '.', ok: ['themselves'], who: 'Jack and Helen = they', hint: '<b>Jack and Helen = they</b> → themselves' },
  { key: 'letters', a: 'I answer all my letters ', b: '.', ok: ['myself'], who: 'I', hint: '<b>I</b> → myself' },
  { key: 'repair', a: 'Can you repair this, or must we do it ', b: '?', ok: ['ourselves'], who: 'we', hint: 'смотри, кто делает: <b>we</b> → ourselves' },
  { key: 'queen', a: 'We got a letter from the Queen ', b: '.', ok: ['herself'], who: 'the Queen = she', hint: '<b>the Queen = she</b> → herself' }
];
const RULE = [['I', 'myself'], ['you', 'yourself'], ['he', 'himself'], ['she', 'herself'], ['it', 'itself'], ['we', 'ourselves'], ['you', 'yourselves'], ['they', 'themselves']];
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
  shine: () => [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, .3, { at: i * .06, vol: .05 })),
  crack: () => { for (let i = 0; i < 10; i++) tone(rndf(1500, 4000), .04, { at: i * .02, vol: .05, type: 'square', to: rndf(300, 800) }); },
  tune: () => [523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .22, vol: .07 })),
  gulp: () => [0, .35, .7].forEach(t => tone(240, .14, { at: t, to: 120, vol: .12, type: 'triangle' })),
  yawn: () => tone(300, 1.1, { to: 140, vol: .06, type: 'triangle' }),
  boing: () => tone(180, .6, { to: 620, vol: .12 }),
  coins: () => { for (let i = 0; i < 10; i++) { tone(1976, .06, { at: .5 + i * .16, vol: .05, type: 'square' }); tone(2637, .15, { at: .56 + i * .16, vol: .04, type: 'square' }); } },
  snip: () => { for (let i = 0; i < 10; i++) tone(3200, .04, { at: i * .24, vol: .05, type: 'square', to: 1800 }); },
  knock: () => tone(150, .1, { to: 90, vol: .12, type: 'square' }),
  clank: () => { tone(900, .25, { vol: .08, type: 'square', to: 600 }); tone(1400, .2, { vol: .05, type: 'square' }); },
  beep: () => [880, 1320, 1760].forEach((f, i) => tone(f, .1, { at: i * .12, vol: .07, type: 'square' })),
  fanfare: () => [523, 523, 523, 659, 784, 1047].forEach((f, i) => tone(f, i > 2 ? .4 : .15, { at: [0, .18, .36, .6, .9, 1.25][i], vol: .09, type: 'sawtooth' })),
  pop: () => tone(500, .12, { to: 1200, vol: .1 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world ---------------- */
let world = null;
try { world = new World($('#gl'), MR_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3800); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ ok: false, miss: false, pick: null }));
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'theatre'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
add('s-rule', 'rule', `<div class="mcard" data-prevent-swipe><h2>Mirror, mirror… 🪞</h2><p class="sub">Сделал сам — «себя / сам»: смотрим, <b>кто</b> делает</p>
  <div class="rgrid">${RULE.map(([a, b], i) => `<div class="rp"><span class="who">${a}${i === 1 ? ' <small>(один)</small>' : i === 6 ? ' <small>(много)</small>' : ''}</span><span class="glass">→</span><span class="self">${b.replace(/(self|selves)$/, '<i>$1</i>')}</span></div>`).join('')}</div></div>`);
Q.forEach((d, i) => { const s = add('s-m', d.key, `<div class="mcard" data-prevent-swipe><div class="hd"><span class="badge">${i + 1} / 12</span> Put in myself, yourself etc. 🪞</div>
    <div class="sent">${d.a}<span class="gap"><b></b></span>${d.b}</div><div class="why"></div>
    <div class="shards">${PR.map(p => `<button class="sh" data-p="${p}">${p}</button>`).join('')}</div></div><div class="toast"><span></span></div>`); s.dataset.i = i; });

/* ---------------- tap a mirror shard ---------------- */
function fill(sec, d, p, animate) { const gap = $('.gap', sec); $('b', gap).textContent = p; gap.classList.add('full'); $$('.sh', sec).forEach(b => { b.classList.toggle('right', b.dataset.p === p); b.classList.toggle('dim', b.dataset.p !== p); });
  const other = d.ok.find(x => x !== p); $('.why', sec).innerHTML = `✅ ${d.who} → <b>${p}</b>${other ? ` <span>(можно и <b>${other}</b>)</span>` : ''}`; $('.why', sec).classList.add('show');
  if (animate && gsap) gsap.fromTo(gap, { scale: 1.4, rotationY: 180 }, { scale: 1, rotationY: 0, duration: .7, ease: 'back.out(2)' }); }
$$('.s-m').forEach(sec => { const i = +sec.dataset.i, d = Q[i];
  $$('.sh', sec).forEach(b => b.addEventListener('click', () => { if (st[i].ok || b.classList.contains('dim')) return;
    if (d.ok.includes(b.dataset.p)) { st[i].ok = true; st[i].pick = b.dataset.p; SFX.shine(); setTimeout(() => SFX.right(), 250); fill(sec, d, b.dataset.p, true);
      boom({ particleCount: 70, spread: 80, startVelocity: 30, colors: ['#e0f2fe', '#fde047', '#f0abfc', '#ffffff'], origin: center($('.gap', sec)) });
      wait(() => S() && S().react(i), 500); wait(() => boom({ particleCount: 90, spread: 100, origin: { x: .74, y: .45 } }), 1300); glowNext(); }
    else { st[i].miss = true; SFX.crack(); b.classList.add('dim', 'crack'); again($('.gap', sec), 'no'); S() && S().wrong(); toast(sec, d.hint); } }));
});
function enterM(sec) { const i = +sec.dataset.i, d = Q[i];
  if (st[i].ok) { fill(sec, d, st[i].pick, false); return; }
  const gap = $('.gap', sec); gap.classList.remove('full'); $('b', gap).textContent = ''; $('.why', sec).classList.remove('show'); $$('.sh', sec).forEach(b => b.classList.remove('right', 'dim', 'crack'));
  gsap && gsap.fromTo($$('.sh', sec), { y: 30, opacity: 0, rotationX: 90 }, { y: 0, opacity: 1, rotationX: 0, duration: .45, stagger: .05, ease: 'back.out(2)', delay: .4, clearProps: 'transform,opacity' }); }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = Q.map((d, i) => `<div class="ac"><em>${i + 1}</em>${d.a}<b>${d.ok.join(' / ')}</b>${d.b}</div>`).join('');
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .05, duration: .35, delay: .3 });
  wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1500); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  stopAll(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-m')) enterM(sec);
  if (sec.classList.contains('s-rule')) { gsap && gsap.from($$('.rp', sec), { x: -40, opacity: 0, stagger: .08, duration: .4, delay: .4, clearProps: 'transform,opacity' }); glowNext(); }
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; s.pick = null; }); Reveal.slide(2); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.sh,button,.controls', world });
