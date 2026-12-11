/* Spotlight 4 workbook, ex. 7 — "Whose is this…?" (possessive 's) — the Lost & Found claw machine.
   reveal.js (slides) + three.js (scene, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { WH_SCENES, WH_CAST, PEOPLE } from './wh-scenes.js';
import { renderPortraits } from './rig.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* the exercise exactly as in the book (0 = the example) */
const T = [
  { n: 'Образец', thing: 'musical box', ru: 'мамина', who: 'mum', name: 'Mum', emo: '🎶' },
  { n: '1', thing: 'pencil case', ru: 'Майи', who: 'maya', name: 'Maya', emo: '✏️' },
  { n: '2', thing: 'jacket', ru: 'дедушкин', who: 'grandpa', name: 'Grandpa', emo: '🧥' },
  { n: '3', thing: 'T-shirt', ru: 'Ларри', who: 'larry', name: 'Larry', emo: '👕' },
  { n: '4', thing: 'doll', ru: 'Лулу', who: 'lulu', name: 'Lulu', emo: '🪆' },
  { n: '5', thing: 'ruler', ru: 'Розы', who: 'rosa', name: 'Rose', emo: '📏' }
];
const NAME = { mum: 'Mum', grandpa: 'Grandpa', maya: 'Maya', larry: 'Larry', lulu: 'Lulu', rosa: 'Rose' };
const RUN = { mum: 'мама', grandpa: 'дедушка', maya: 'Майя', larry: 'Ларри', lulu: 'Лулу', rosa: 'Роза' };
const BG = { mum: '#7dd3fc', grandpa: '#fde68a', maya: '#d8b4fe', larry: '#86efac', lulu: '#fde047', rosa: '#fca5a5' };
const FORMS = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
const ss = n => `${n}<b class="ap">'s</b>`;
/* ---------------- sounds (WebAudio synth) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .35; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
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
  whirr: () => { for (let i = 0; i < 8; i++) tone(95 + (i % 2) * 8, .14, { at: i * .11, type: 'sawtooth', vol: .025 }); },
  down: () => tone(500, .7, { to: 180, vol: .05, type: 'triangle' }),
  clunk: () => { tone(160, .12, { type: 'square', vol: .07, to: 90 }); tone(900, .06, { at: .02, vol: .05, type: 'triangle' }); },
  catch: () => [784, 1175].forEach((f, i) => tone(f, .16, { at: i * .07, vol: .1 })),
  poof: () => { for (let i = 0; i < 8; i++) tone(rndf(600, 1600), .12, { at: i * .02, vol: .03, to: 200 }); tone(1046, .4, { at: .15, vol: .06 }); },
  musicbox: () => [1319, 1175, 1047, 1175, 1319, 1319, 1319, 1175, 1175, 1175, 1319, 1568, 1568].forEach((f, i) => tone(f, .5, { at: i * .26, vol: .06, type: 'sine' })),
  boing: () => { tone(220, .4, { to: 660, vol: .08 }); for (let i = 0; i < 6; i++) tone(rndf(900, 1500), .08, { at: .1 + i * .08, vol: .04 }); },
  aww: () => tone(520, .7, { to: 390, vol: .06, type: 'sine' }),
  magic: () => [1047, 1319, 1568, 2093, 2637, 2093, 2637, 3136].forEach((f, i) => tone(f, .3, { at: i * .07, vol: .05, type: 'sine' })),
  buzz: () => tone(110, .35, { type: 'square', vol: .04 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- voice: the device's British voice (offline on iPad) ---------------- */
const TTS = window.speechSynthesis; let VOICE = null, voiceOn = true;
const PREF = ['Daniel', 'Arthur', 'Kate', 'Serena', 'Martha', 'Stephanie', 'Oliver', 'Google UK English Female', 'Google UK English Male'];
function pickVoice() { if (!TTS) return; const vs = TTS.getVoices(); if (!vs.length) return;
  const score = v => { const id = (v.name + ' ' + (v.voiceURI || '')).toLowerCase(); let s = 0; if (/en[-_]gb/i.test(v.lang)) s += 1000; else if (/^en/i.test(v.lang)) s += 100; else return -1;
    if (id.includes('premium')) s += 300; if (id.includes('enhanced')) s += 200; if (id.includes('siri')) s += 150; const k = PREF.findIndex(n => id.includes(n.toLowerCase())); if (k >= 0) s += 50 - k; if (v.localService) s += 10; if (/compact|novelty|bells|bubbles|whisper|zarvox|trinoids|bad news|good news|albert|jester|organ|cellos/i.test(id)) s -= 900; return s; };
  VOICE = vs.slice().sort((a, b) => score(b) - score(a))[0]; if (VOICE && score(VOICE) < 0) VOICE = null; window.__voiceName = VOICE && VOICE.name; }
if (TTS) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
function speak(text, rate = .85) { if (!TTS || !voiceOn) return; TTS.cancel(); const u = new SpeechSynthesisUtterance(text); if (!VOICE) pickVoice(); if (VOICE) u.voice = VOICE; u.lang = VOICE ? VOICE.lang : 'en-GB'; u.rate = rate; TTS.speak(u); }
const vbtn = document.createElement('button'); vbtn.id = 'vbtn'; vbtn.textContent = '🔊'; document.body.appendChild(vbtn);
vbtn.addEventListener('click', () => { voiceOn = !voiceOn; vbtn.textContent = voiceOn ? '🔊' : '🔇'; if (!voiceOn) TTS && TTS.cancel(); });
document.addEventListener('pointerdown', () => { if (TTS && !window.__ttsOk) { window.__ttsOk = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u); } }, { capture: true, once: true });

let world = null;
try { world = new World($('#gl'), WH_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 4200); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };

/* portraits of the 3D owners for the buttons */
let PIC = {}; try { PIC = renderPortraits(PEOPLE.map(k => [k, WH_CAST[k](), BG[k]]), 192); } catch (e) { PIC = {}; }
const face = k => PIC[k] ? `<img src="${PIC[k]}" alt="">` : `<i>${k === 'mum' ? '👩' : k === 'grandpa' ? '👴' : k === 'larry' ? '👦' : '👧'}</i>`;

/* ---------------- slides ---------------- */
const finalSec = $('.s-final');
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'hall'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
add('s-rule', 'rule', `<div class="lf" data-prevent-swipe><div class="hd"><span class="badge">'s</span> Whose…? — Чей? Чья? Чьё?</div>
  <div class="rule"><div class="eq"><span class="nm">Mum</span> + <b class="ap">'s</b> = <span class="nm">Mum<b class="ap">'s</b></span> <em>мамин(а)</em></div>
    <div class="eq"><span class="nm">Grandpa</span> + <b class="ap">'s</b> = <span class="nm">Grandpa<b class="ap">'s</b></span> <em>дедушкин</em></div>
    <div class="eq"><span class="nm">Maya</span> + <b class="ap">'s</b> = <span class="nm">Maya<b class="ap">'s</b></span> <em>Майин (Майи)</em></div></div>
  <button class="qa" data-say="Whose is this musical box? It's Mum's."><span class="q">Whose is this musical box?</span><span class="a">— It's Mum<b class="ap">'s</b>.</span></button>
  <div class="meet">👋 Meet the owners: ${PEOPLE.map(k => `<span class="mt" data-k="${k}">${face(k)}<b>${NAME[k]}</b></span>`).join('')}</div></div>`);
const tasks = T.map((t, i) => add('s-task', 'game', `<div class="lf" data-prevent-swipe>
  <div class="hd"><span class="badge">7</span><span>Read and write whose things these are.<small>Прочитай вопрос и напиши, кому принадлежат эти вещи.</small></span></div>
  <div class="qline"><span class="no${i ? '' : ' eg'}">${t.n}</span><span class="qt">Whose is this <b>${t.thing}</b>? <span class="ru">(${t.ru})</span></span><button class="say" data-say="Whose is this ${t.thing}?" aria-label="listen">🔊</button></div>
  <div class="aline">— It's <span class="aslot">&nbsp;</span>.</div>
  <div class="step s1"><div class="sl"><span>1</span> Who? <small>Кто хозяин?</small></div>
    <div class="ppl">${PEOPLE.map(k => `<button class="pp" data-k="${k}">${face(k)}<b>${NAME[k]}</b><small>${RUN[k]}</small></button>`).join('')}</div></div>
  <div class="step s2"><div class="sl"><span>2</span> It's … ? <small>Выбери правильно</small></div>
    <div class="forms">${FORMS[i].map(f => `<button class="fm" data-f="${f}">${f === 1 ? ss(t.name) : f === 2 ? t.name + 's' : t.name}</button>`).join('')}</div></div>
  <div class="dots">${T.map((_, j) => `<i class="${j === i ? 'me' : ''}"></i>`).join('')}</div></div><div class="toast"><span></span></div>`));

/* ---------------- listen buttons ---------------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (!b) return; speak(b.dataset.say); again(b, 'ping'); });

/* ---------------- the game ---------------- */
const st = T.map(() => ({ step: 1, miss: false, done: false })); let score = 0;
function paint(i) { const sec = tasks[i], s = st[i], t = T[i];
  sec.classList.toggle('st2', s.step >= 2); sec.classList.toggle('done', s.done);
  $('.aslot', sec).innerHTML = s.done ? ss(t.name) : s.step >= 2 ? `${t.name}<b class="ghost">?</b>` : '&nbsp;';
  $$('.pp', sec).forEach(b => b.classList.toggle('ok', s.step >= 2 && b.dataset.k === t.who));
  $$('.fm', sec).forEach(b => { b.classList.remove('no'); b.classList.toggle('ok', s.done && +b.dataset.f === 1); });
  $$('.dots i', sec).forEach((d, j) => d.classList.toggle('got', st[j].done)); }
tasks.forEach((sec, i) => {
  $$('.pp', sec).forEach(b => b.addEventListener('click', () => { const s = st[i], t = T[i]; if (s.step !== 1 || sec._busy) return; const k = b.dataset.k;
    if (k === t.who) { s.step = 2; SFX.pick(); speak(NAME[k]); S() && S().who(k, true); paint(i); again($('.aslot', sec), 'ping'); }
    else { s.miss = true; SFX.wrong(); again(b, 'no'); S() && S().who(k, false); toast(sec, `(${t.ru}) — это <b>${RUN[t.who]}</b>, а не ${RUN[k]} 🙂`); } }));
  $$('.fm', sec).forEach(b => b.addEventListener('click', () => { const s = st[i], t = T[i]; if (s.step !== 2 || s.done || sec._busy) return; const f = +b.dataset.f;
    if (f === 1) { s.done = true; if (!s.miss) score++; sec._busy = true; SFX.right(); paint(i); again($('.aslot', sec), 'ping');
      boom({ particleCount: 50, spread: 70, origin: center($('.aslot', sec)) }); speak(`Whose is this ${t.thing}? It's ${t.name}'s.`);
      S() && S().right(i, () => { sec._busy = false; glowNext(); }); wait(() => { sec._busy = false; }, 6000); }
    else { s.miss = true; SFX.wrong(); again(b, 'no'); S() && S().buzz();
      toast(sec, f === 0 ? `Чей? → добавь <b>'s</b>: ${t.name} → <b>${t.name}'s</b>` : `Нужен апостроф: <b>${t.name}'s</b>, а не ${t.name}s`); } }));
});

function enterFinal(sec) { $('.sn', sec).textContent = score; wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1300); }
function onSlide(sec) {
  stopAll(); TTS && TTS.cancel(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  const i = tasks.indexOf(sec);
  if (i >= 0) { sec._busy = false; paint(i); S() && S().task(i, st.map(s => s.done)); if (st[i].done) glowNext(); }
  if (sec.classList.contains('s-rule')) { wait(() => S() && S().intro(), 900); glowNext(); }
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => Object.assign(s, { step: 1, miss: false, done: false })); score = 0; tasks.forEach((_, i) => paint(i)); Reveal.slide(2); });
window.__deck = { Reveal, world, T, st };
/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.pp,.fm,#vbtn,.controls', world });
