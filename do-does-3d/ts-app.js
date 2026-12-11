/* Spotlight 4 workbook, ex. 6 — "Translate into English" (possessive 's: пенал Ларри → Larry's pencil case) — Whose Station.
   reveal.js (slides) + three.js (scene, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { TS_SCENES, TS_CAST, OWNERS } from './ts-scenes.js';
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
  { n: 'Образец', what: 'радио', whose: 'дедушки', own: 'Grandpa', thing: 'radio', k: 'grandpa' },
  { n: '1', what: 'медвежонок', whose: 'Чаклза', own: 'Chuckles', thing: 'teddy bear', k: 'chuckles', alt: "Chuckles'", note: "Можно и так: <b>Chuckles' teddy bear</b> (имя на -s)" },
  { n: '2', what: 'пенал', whose: 'Ларри', own: 'Larry', thing: 'pencil case', k: 'larry' },
  { n: '3', what: 'кукла', whose: 'Лулу', own: 'Lulu', thing: 'doll', k: 'lulu' },
  { n: '4', what: 'музыкальная шкатулка', whose: 'няни Шайн', own: 'Nanny Shine', thing: 'musical box', k: 'shine' },
  { n: '5', what: 'ластик', whose: 'Майи', own: 'Maya', thing: 'rubber', k: 'maya', note: '<b>rubber</b> — ластик (по-американски <b>eraser</b>)' },
  { n: '6', what: 'линейка', whose: 'Пако', own: 'Paco', thing: 'ruler', k: 'paco' },
  { n: '7', what: 'книга', whose: 'бабушки', own: 'Granny', thing: 'book', k: 'granny', note: "Можно и <b>Grandma's book</b>" }
];
const TILES = [[0, 2, 1], [2, 0, 3, 1], [1, 2, 0], [2, 1, 0], [0, 1, 2], [2, 0, 1], [1, 0, 2], [0, 2, 1]];   // 0 = own's, 1 = own, 2 = thing, 3 = alt
const tileText = (t, f) => f === 0 ? `${t.own}<b class="ap">'s</b>` : f === 3 ? `Chuckles<b class="ap">'</b>` : f === 1 ? t.own : t.thing;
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
  buzz: () => tone(110, .35, { type: 'square', vol: .04 }),
  chug: () => { for (let i = 0; i < 14; i++) { tone(rndf(180, 240), .07, { at: i * .22, type: 'triangle', vol: .05, to: 90 }); tone(rndf(1800, 2600), .05, { at: i * .22 + .11, type: 'square', vol: .008 }); } },
  toot: () => { const c = ac(); if (!c) return; const t = c.currentTime, v = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.12, t + .05); v.gain.setValueAtTime(.12, t + .35); v.gain.linearRampToValueAtTime(0, t + .45); v.gain.linearRampToValueAtTime(.12, t + .5); v.gain.setValueAtTime(.12, t + .95); v.gain.exponentialRampToValueAtTime(.001, t + 1.2); f.connect(v); v.connect(master); [523, 659, 784].forEach(fr => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 1.25); }); },
  radio: () => { [392, 440, 494, 587, 494, 440, 392, 330, 392, 440, 392].forEach((f, i) => tone(f, .3, { at: i * .22, vol: .07, type: 'square' })); for (let i = 0; i < 6; i++) tone(rndf(2000, 4000), .05, { at: i * .02, vol: .01, type: 'sawtooth' }); },
  monkey: () => { [0, .25, .5].forEach((t, i) => tone(i < 2 ? 520 : 700, i < 2 ? .2 : .45, { at: t, to: i < 2 ? 760 : 1100, vol: .07, type: 'triangle' })); },
  guitar: () => { [[196, 247, 294], [220, 277, 330], [196, 247, 294], [262, 330, 392]].forEach((ch, k) => [0, .12].forEach(o => ch.forEach((f, j) => tone(f, .35, { at: k * .5 + o + j * .015, vol: .035, type: 'sawtooth' })))); }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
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
try { world = new World($('#gl'), TS_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 4200); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };

/* portraits of the 3D owners (Chuckles is a monkey → emoji) */
const HUM = OWNERS.filter(k => k !== 'chuckles'), BG = { grandpa: '#fde68a', larry: '#86efac', lulu: '#fde047', shine: '#f9a8d4', maya: '#d8b4fe', paco: '#7dd3fc', granny: '#c4b5fd' };
let PIC = {}; try { PIC = renderPortraits(HUM.map(k => [k, TS_CAST[k](), BG[k]]), 192); } catch (e) { PIC = {}; }
const face = k => PIC[k] ? `<img src="${PIC[k]}" alt="">` : `<i>${k === 'chuckles' ? '🐵' : k === 'grandpa' ? '👴' : k === 'granny' ? '👵' : k === 'larry' || k === 'paco' ? '👦' : k === 'shine' ? '👱‍♀️' : '👧'}</i>`;

/* ---------------- slides ---------------- */
const finalSec = $('.s-final');
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'station'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
add('s-rule', 'rule', `<div class="lf" data-prevent-swipe><div class="hd"><span class="badge">'s</span> Whose thing? — Чья вещь?</div>
  <div class="swap"><div class="ln"><span class="w1">радио</span><span class="w2">дедушки</span><em>по-русски: ЧТО → ЧЕЙ</em></div>
    <svg class="arr" viewBox="0 0 400 70"><path d="M90 6 C120 40 270 30 300 64" /><path d="M300 6 C270 40 120 30 90 64" /><path d="M292 54 L300 64 L288 64" /><path d="M98 54 L90 64 L102 64" /></svg>
    <div class="ln en"><span class="w2">Grandpa<b class="ap">'s</b></span><span class="w1">radio</span><em>по-английски: ЧЕЙ<b class="ap">'s</b> → ЧТО</em></div></div>
  <button class="qa" data-say="Grandpa's radio. Larry's pencil case.">🔊 Grandpa<b class="ap">'s</b> radio · Larry<b class="ap">'s</b> pencil case</button>
  <div class="meet">👋 ${OWNERS.map(k => `<span class="mt">${face(k)}<b>${({ grandpa: 'Grandpa', chuckles: 'Chuckles', larry: 'Larry', lulu: 'Lulu', shine: 'Nanny Shine', maya: 'Maya', paco: 'Paco', granny: 'Granny' })[k]}</b></span>`).join('')}</div></div>`);
const tasks = T.map((t, i) => add('s-task', 'task', `<div class="lf" data-prevent-swipe>
  <div class="hd"><span class="badge">6</span><span>Translate into English.<small>Переведи на английский язык.</small></span></div>
  <div class="ruline"><span class="no${i ? '' : ' eg'}">${t.n}</span><span class="fc">${face(t.k)}</span><span class="ru"><span class="w1">${t.what}</span> <span class="w2">${t.whose}</span></span></div>
  <div class="anline"><span class="eq">=</span><span class="ans"></span><button class="say" aria-label="listen">🔊</button></div>
  <div class="trn"><span class="eng">🚂</span><button class="wg" data-s="0"><span>ЧЕЙ?</span></button><i class="cp"></i><button class="wg" data-s="1"><span>ЧТО?</span></button></div>
  <div class="tiles">${TILES[i].map(f => `<button class="tl" data-f="${f}">${tileText(t, f)}</button>`).join('')}</div>
  <div class="hint2">Нажимай слова — они сядут в вагончики по порядку. Нажми вагончик, чтобы вернуть слово.</div>
  <div class="dots">${T.map((_, j) => `<i class="${j === i ? 'me' : ''}"></i>`).join('')}</div></div><div class="toast"><span></span></div>`));

/* ---------------- the game ---------------- */
const st = T.map(() => ({ slots: [null, null], miss: false, done: false })); let score = 0;
const phrase = t => `${t.own}'s ${t.thing}`;
function paint(i) { const sec = tasks[i], s = st[i], t = T[i];
  sec.classList.toggle('done', s.done);
  $$('.wg', sec).forEach((w, j) => { const f = s.slots[j]; w.classList.toggle('full', f !== null); w.innerHTML = f === null ? `<span>${j ? 'ЧТО?' : 'ЧЕЙ?'}</span>` : `<b>${tileText(t, f)}</b>`; });
  $$('.tl', sec).forEach(b => b.classList.toggle('used', s.slots.includes(+b.dataset.f) || s.done));
  $('.ans', sec).innerHTML = s.done ? `${tileText(t, s.slots[0])} ${t.thing}` : '';
  $$('.dots i', sec).forEach((d, j) => d.classList.toggle('got', st[j].done)); }
function check(i) { const sec = tasks[i], s = st[i], t = T[i], [a, b] = s.slots;
  if ((a === 0 || a === 3) && b === 2) { s.done = true; if (!s.miss) score++; sec._busy = true; paint(i); SFX.right(); again($('.anline', sec), 'ping'); again($('.trn', sec), 'go');
    boom({ particleCount: 60, spread: 80, origin: center($('.trn', sec)) }); speak(`${a === 3 ? "Chuckles'" : t.own + "'s"} ${t.thing}`);
    if (t.note) wait(() => toast(sec, t.note), 1200); $('.toast', sec).classList.add('info');
    S() && S().right(i, () => { sec._busy = false; glowNext(); }); wait(() => { sec._busy = false; }, 6500); return; }
  s.miss = true; SFX.wrong(); again($('.trn', sec), 'no'); S() && S().wrong(); $('.toast', sec).classList.remove('info');
  toast(sec, a === 2 ? `В английском наоборот: сначала <b>ЧЕЙ</b>, потом <b>ЧТО</b> → ${t.own}'s ${t.thing}` : a === 1 ? `Не забудь <b>'s</b>: ${t.own} → <b>${t.own}'s</b>` : `Сначала <b>ЧЕЙ ('s)</b>, потом <b>ЧТО</b>`);
  sec._busy = true; wait(() => { s.slots = [null, null]; sec._busy = false; paint(i); }, 1100); }
tasks.forEach((sec, i) => {
  $$('.tl', sec).forEach(b => b.addEventListener('click', () => { const s = st[i]; if (s.done || sec._busy) return; const f = +b.dataset.f; if (s.slots.includes(f)) return;
    const j = s.slots.indexOf(null); if (j < 0) return; s.slots[j] = f; SFX.pick(); paint(i); again($$('.wg', sec)[j], 'ping'); if (!s.slots.includes(null)) wait(() => check(i), 350); }));
  $$('.wg', sec).forEach((w, j) => w.addEventListener('click', () => { const s = st[i]; if (s.done || sec._busy || s.slots[j] === null) return; s.slots[j] = null; SFX.tap(); paint(i); }));
  $('.say', sec).addEventListener('click', e => { const s = st[i], t = T[i]; again(e.currentTarget, 'ping'); if (s.done) speak(`${s.slots[0] === 3 ? "Chuckles'" : t.own + "'s"} ${t.thing}`); else toast(sec, 'Сначала собери ответ 🙂'); });
});
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (!b) return; speak(b.dataset.say); again(b, 'ping'); });

function enterFinal(sec) { $('.sn', sec).textContent = score; wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1300); }
function onSlide(sec) {
  stopAll(); TTS && TTS.cancel(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  const i = tasks.indexOf(sec);
  if (i >= 0) { sec._busy = false; if (!st[i].done) st[i].slots = [null, null]; paint(i); S() && S().task(i, st.map(s => s.done)); if (st[i].done) glowNext(); }
  if (sec.classList.contains('s-rule')) glowNext();
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => Object.assign(s, { slots: [null, null], miss: false, done: false })); score = 0; tasks.forEach((_, i) => paint(i)); Reveal.slide(2); });
window.__deck = { Reveal, world, T, st, TILES };
/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.tl,.wg,#vbtn,.controls', world });
