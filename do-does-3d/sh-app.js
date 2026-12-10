/* Spotlight 6, ex. 5 p. 42 — sounds /iː/ and /ɪ/ — 3D "Sheep or Ship?" (no recorded voice: the teacher says the words). */
import Reveal from 'reveal';
import { World } from './world.js';
import { SH_SCENES } from './sh-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* the words from the book (keys: /iː/ heat, seek, leave, feet; /ɪ/ hit, sick, live, fit) */
const WORDS = [['heat', 1], ['sick', 0], ['feet', 1], ['live', 0], ['hit', 0], ['seek', 1], ['fit', 0], ['leave', 1]];
const TR = { heat: 'hiːt', hit: 'hɪt', seek: 'siːk', sick: 'sɪk', leave: 'liːv', live: 'lɪv', feet: 'fiːt', fit: 'fɪt' };
const PAIRS = [['heat', '🔥', 'hit', '⚾'], ['seek', '🔍', 'sick', '🤒'], ['leave', '🚪', 'live', '🏠'], ['feet', '🦶', 'fit', '💪']];
const spell = w => w.replace(/(ee|ea|i)/, '<u>$1</u>');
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
  baa: () => { tone(520, 1.3, { to: 470, vol: .1, type: 'sawtooth' }); for (let i = 0; i < 12; i++) tone(500 + (i % 2) * 40, .1, { at: i * .1, vol: .03, type: 'square' }); },
  toot: () => { tone(196, .22, { vol: .12, type: 'sawtooth' }); tone(247, .22, { vol: .08, type: 'sawtooth' }); }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

let world = null;
try { world = new World($('#gl'), SH_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3800); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }

/* ---------------- slides ---------------- */
const finalSec = $('.s-final');
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'harbour'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
add('s-rule', 'rule', `<div class="sea" data-prevent-swipe><h2>Two sounds: /iː/ and /ɪ/</h2>
  <div class="two">
    <div class="col long"><div class="pic">🐑</div><div class="snd">/iː/ <small>sheep</small></div><div class="bar"><i></i></div><div class="tip">долгий: улыбнись и тяни «и-и-и»</div>
      <div class="sp">пишется <b>ee</b>, <b>ea</b></div><div class="ex"><span>b<u>ee</u>f</span><span>b<u>ea</u>t</span></div></div>
    <div class="col short"><div class="pic">🚢</div><div class="snd">/ɪ/ <small>ship</small></div><div class="bar"><i></i></div><div class="tip">краткий: коротко и расслабленно</div>
      <div class="sp">пишется <b>i</b> + согласная</div><div class="ex"><span>k<u>i</u>t</span><span>b<u>i</u>t</span></div></div>
  </div></div>`);
const game = add('s-game', 'game', `<div class="sea" data-prevent-swipe><div class="hd"><span class="badge">Listen & sort</span> Скажи слово — куда оно: к овечке или на корабль?</div>
  <div class="dots">${WORDS.map(() => '<i></i>').join('')}</div>
  <div class="word"><span></span></div>
  <div class="choose"><button class="go long" data-s="1"><b>🐑</b><span>/iː/<small>sheep · долгий</small></span></button><button class="go short" data-s="0"><b>🚢</b><span>/ɪ/<small>ship · краткий</small></span></button></div>
  <div class="cols"><div class="tl long"><h4>🐑 /iː/</h4><div class="list"></div></div><div class="tl short"><h4>🚢 /ɪ/</h4><div class="list"></div></div></div></div><div class="toast"><span></span></div>`);
const pairs = add('s-pairs', 'pairs', `<div class="sea" data-prevent-swipe><div class="hd"><span class="badge">Pairs</span> Прочитай пары — нажми на карточку 👆</div>
  <div class="pairs">${PAIRS.map(([a, ea, b, eb]) => `<div class="pr"><button class="pc long" data-w="${a}"><em>${ea}</em><b>${spell(a)}</b><span class="tr">[${TR[a]}]</span><i class="bar"><i></i></i></button><span class="vs">↔</span>
    <button class="pc short" data-w="${b}"><em>${eb}</em><b>${spell(b)}</b><span class="tr">[${TR[b]}]</span><i class="bar"><i></i></i></button></div>`).join('')}</div></div>`);

/* ---------------- the sorting game ---------------- */
let gi = 0, score = 0, miss = false;
const res = [];
function showWord() { const w = WORDS[gi]; $$('.dots i', game).forEach((d, k) => { d.className = k < gi ? (res[k] ? 'ok' : 'bad') : k === gi ? 'now' : ''; });
  if (!w) { $('.word span', game).innerHTML = '🎉 All done!'; $('.choose', game).classList.add('off'); glowNext(); return; }
  $('.choose', game).classList.remove('off'); $('.word span', game).innerHTML = spell(w[0]); miss = false;
  gsap && gsap.fromTo($('.word', game), { scale: .3, opacity: 0, rotation: -8 }, { scale: 1, opacity: 1, rotation: 0, duration: .55, ease: 'back.out(2.4)' }); }
$$('.go', game).forEach(b => b.addEventListener('click', () => { const w = WORDS[gi]; if (!w || game._busy) return; const s = +b.dataset.s;
  if (s === w[1]) { game._busy = true; res[gi] = !miss; if (!miss) score++; SFX.right(); again(b, 'hit');
    const li = document.createElement('span'); li.innerHTML = spell(w[0]); $(`.tl.${s ? 'long' : 'short'} .list`, game).appendChild(li); gsap && gsap.from(li, { scale: 0, duration: .4, ease: 'back.out(3)' });
    S() && S().react(w[0], !!s); boom({ particleCount: 50, spread: 70, origin: { x: .74, y: .5 } });
    wait(() => { gi++; game._busy = false; showWord(); }, 1900); }
  else { miss = true; SFX.wrong(); again(b, 'no'); S() && S().wrong(!!s);
    toast(game, w[1] ? `<b>${w[0]}</b>: ${w[0].includes('ee') ? 'ee' : 'ea'} — это долгий /iː/ 🐑` : `<b>${w[0]}</b>: i + согласная — краткий /ɪ/ 🚢`); } }));
function enterGame() { gi = 0; score = 0; res.length = 0; game._busy = false; $$('.list', game).forEach(l => l.innerHTML = ''); showWord(); }

/* ---------------- pairs: flip to see the transcription ---------------- */
$$('.pc', pairs).forEach(c => c.addEventListener('click', () => { c.classList.toggle('on'); SFX.pick(); if ($$('.pc.on', pairs).length === 8) glowNext(); }));

/* ---------------- final ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = score;
  wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1400); }

function onSlide(sec) {
  stopAll(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec === game) enterGame();
  if (sec.classList.contains('s-rule')) { gsap && gsap.from($$('.col', sec), { y: 40, opacity: 0, stagger: .2, duration: .5, delay: .3, clearProps: 'transform,opacity' }); glowNext(); }
  if (sec === pairs) $$('.pc', pairs).forEach(c => c.classList.remove('on'));
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => Reveal.slide(2));
window.__deck = { Reveal, world, WORDS, get gi() { return gi; } };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.controls', world });
