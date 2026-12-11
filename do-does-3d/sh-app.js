/* Spotlight 6 (Vaulina), Pronunciation /iː/ – /ɪ/, ex. 5 p. 42 — "Sheep or Ship?".
   Reading Rules → the table from the book (listen and tick) → listen again and repeat → the two sentences. */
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

/* the table exactly as in the book (1 = /iː/, 0 = /ɪ/) */
const LEFT = [['heat', 1], ['hit', 0], ['seek', 1], ['sick', 0]], RIGHT = [['leave', 1], ['live', 0], ['feet', 1], ['fit', 0]];
const ALL = [...LEFT, ...RIGHT];
const TR = { heat: 'hiːt', hit: 'hɪt', seek: 'siːk', sick: 'sɪk', leave: 'liːv', live: 'lɪv', feet: 'fiːt', fit: 'fɪt' };
const PAIRS = [['heat', '🔥', 'hit', '⚾'], ['seek', '🔍', 'sick', '🤒'], ['leave', '🚪', 'live', '🏠'], ['feet', '🦶', 'fit', '💪']];
const spell = w => w.replace(/(ee|ea|i)/, m => `<u class="${m === 'i' ? 's' : 'l'}">${m}</u>`);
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

/* ---------------- voice: the device's British voice (offline on iPad) ---------------- */
const TTS = window.speechSynthesis; let VOICE = null, voiceOn = true;
const PREF = ['Daniel', 'Arthur', 'Kate', 'Serena', 'Martha', 'Stephanie', 'Oliver', 'Google UK English Female', 'Google UK English Male'];
function pickVoice() { if (!TTS) return; const vs = TTS.getVoices(); if (!vs.length) return; const gb = vs.filter(v => /en[-_]GB/i.test(v.lang));
  VOICE = PREF.map(n => gb.find(v => v.name.includes(n))).find(Boolean) || gb.find(v => v.localService) || gb[0] || vs.find(v => /^en/i.test(v.lang)) || null; }
if (TTS) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
function speak(text, rate = .8) { if (!TTS || !voiceOn) return; TTS.cancel(); const u = new SpeechSynthesisUtterance(text); if (!VOICE) pickVoice(); if (VOICE) u.voice = VOICE; u.lang = VOICE ? VOICE.lang : 'en-GB'; u.rate = rate; TTS.speak(u); }
const vbtn = document.createElement('button'); vbtn.id = 'vbtn'; vbtn.textContent = '🔊'; document.body.appendChild(vbtn);
vbtn.addEventListener('click', () => { voiceOn = !voiceOn; vbtn.textContent = voiceOn ? '🔊' : '🔇'; if (!voiceOn) TTS && TTS.cancel(); });
document.addEventListener('pointerdown', () => { if (TTS && !window.__ttsOk) { window.__ttsOk = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u); } }, { capture: true, once: true });

let world = null;
try { world = new World($('#gl'), SH_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3800); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };
const sayBtn = w => `<button class="say" data-say="${w}" aria-label="listen">🔊</button>`;

/* ---------------- slides ---------------- */
const finalSec = $('.s-final');
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'harbour'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
add('s-rule', 'rule', `<div class="sea" data-prevent-swipe><div class="tag">Pronunciation <span>/iː/ – /ɪ/</span></div>
  <div class="rrbox"><div class="rrh">Reading Rules</div>
    <div class="rrl long"><b>ee, ea</b> – <span class="ipa">/iː/</span> ${['beef', 'beat'].map(w => `<span class="ex">${spell(w)}${sayBtn(w)}</span>`).join('')}<em>🐑 долгий: улыбнись и тяни</em></div>
    <div class="rrl short"><b>i</b> – <span class="ipa">/ɪ/</span> ${['kit', 'bit'].map(w => `<span class="ex">${spell(w)}${sayBtn(w)}</span>`).join('')}<em>🚢 краткий: коротко</em></div></div>
  <div class="bars"><div class="long"><span>/iː/</span><i></i></div><div class="short"><span>/ɪ/</span><i></i></div></div></div>`);
const table = add('s-table', 'game', `<div class="sea wide" data-prevent-swipe><div class="hd"><span class="badge">5</span> Listen and tick (✓) 🎧</div>
  <div class="tbl">${[LEFT, RIGHT].map(col => `<table><tr><th></th><th class="l">/iː/</th><th class="s">/ɪ/</th></tr>${col.map(([w]) => `<tr data-w="${w}"><td class="w">${sayBtn(w)}<span>${w}</span></td><td class="c" data-s="1"></td><td class="c" data-s="0"></td></tr>`).join('')}</table>`).join('')}</div>
  <div class="hint2">Нажми 🔊, послушай и поставь галочку: 🐑 /iː/ или 🚢 /ɪ/</div></div><div class="toast"><span></span></div>`);
const pairs = add('s-pairs', 'pairs', `<div class="sea" data-prevent-swipe><div class="hd"><span class="badge">🔁</span> Listen again and repeat</div>
  <div class="pairs">${PAIRS.map(([a, ea, b, eb]) => `<div class="prow"><button class="pc long" data-w="${a}"><em>${ea}</em><b>${spell(a)}</b><span class="tr">[${TR[a]}]</span></button><span class="vs">–</span>
    <button class="pc short" data-w="${b}"><em>${eb}</em><b>${spell(b)}</b><span class="tr">[${TR[b]}]</span></button></div>`).join('')}</div></div>`);
const sents = add('s-sent', 'final', `<div class="sea" data-prevent-swipe><div class="hd"><span class="badge">▶</span> Read and say</div>
  <button class="sn1" data-say="He leaves for work early because he lives far away.">He <u class="l">l<i>ea</i>ves</u> for work early because he <u class="s">l<i>i</i>ves</u> far away.</button>
  <button class="sn1" data-say="Fit those shoes on to your feet."><u class="s">F<i>i</i>t</u> those shoes on to your <u class="l">f<i>ee</i>t</u>.</button>
  <div class="legend"><span class="l">🐑 /iː/ leaves, feet</span><span class="s">🚢 /ɪ/ lives, fit</span></div></div>`);

/* ---------------- listen buttons ---------------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (!b) return; speak(b.dataset.say, b.classList.contains('sn1') ? .85 : .7); again(b, 'ping'); });

/* ---------------- the table: tick the right column ---------------- */
const res = {}; let score = 0;
$$('.c', table).forEach(c => c.addEventListener('click', () => { const tr = c.closest('tr'), w = tr.dataset.w, d = ALL.find(x => x[0] === w); if (res[w] !== undefined && res[w].done) return;
  const s = +c.dataset.s; res[w] = res[w] || { miss: false };
  if (s === d[1]) { res[w].done = true; if (!res[w].miss) score++; c.classList.add('ok'); c.innerHTML = '✓'; tr.classList.add('done'); SFX.right(); speak(w, .7);
    gsap && gsap.fromTo(c, { scale: 1.8 }, { scale: 1, duration: .45, ease: 'back.out(3)' }); boom({ particleCount: 30, spread: 60, origin: center(c) }); S() && S().react(w, !!s);
    if (ALL.every(([x]) => res[x] && res[x].done)) wait(() => { SFX.win(); boom({ particleCount: 160, spread: 110, origin: { x: .74, y: .4 } }); glowNext(); }, 1600); }
  else { res[w].miss = true; SFX.wrong(); c.classList.add('no'); c.innerHTML = '✗'; setTimeout(() => { c.classList.remove('no'); c.innerHTML = ''; }, 900); S() && S().wrong(!!s);
    toast(table, d[1] ? `<b>${w}</b>: ${w.includes('ee') ? 'ee' : 'ea'} → долгий /iː/ 🐑` : `<b>${w}</b>: i → краткий /ɪ/ 🚢`); } }));
function enterTable() { $$('tr[data-w]', table).forEach(tr => { const w = tr.dataset.w; if (res[w] && res[w].done) return; tr.classList.remove('done'); $$('.c', tr).forEach(c => { c.classList.remove('ok', 'no'); c.innerHTML = ''; }); });
  const done = ALL.filter(([w]) => res[w] && res[w].done); done.forEach(([w, s], i) => setTimeout(() => S() && S().react(w, !!s), 200 + i * 150)); }
$$('.pc', pairs).forEach(c => c.addEventListener('click', () => { c.classList.add('on'); speak(c.dataset.w, .7); if ($$('.pc.on', pairs).length === 8) glowNext(); }));

function enterFinal(sec) { $('.sn', sec).textContent = score; wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1300); }
function onSlide(sec) {
  stopAll(); TTS && TTS.cancel(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec === table) enterTable();
  if (sec === pairs) $$('.pc', pairs).forEach(c => c.classList.remove('on'));
  if (sec.classList.contains('s-rule') || sec === sents) glowNext();
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { Object.keys(res).forEach(k => delete res[k]); score = 0; Reveal.slide(2); });
window.__deck = { Reveal, world, ALL, res };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,td.c,#vbtn,.controls', world });
