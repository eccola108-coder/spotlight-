/* Spotlight 4, Module 3, Spotlight on the UK p. 53 — "What's for pudding?" ex. 1 (read and check) + ex. 2 (ingredients).
   reveal.js (slides) + three.js (scene, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { PD_SCENES } from './pd-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* the text exactly as in the book */
const SENT = [
  ['Many British families finish their main evening meal with a dessert, or pudding as some people call it.', 'Многие британские семьи заканчивают главный вечерний приём пищи десертом, или пудингом, как его называют некоторые.'],
  ['Most puddings only need simple ingredients such as flour, fruit, milk, bread, eggs, sugar and butter.', 'Для большинства пудингов нужны только простые продукты: мука, фрукты, молоко, хлеб, яйца, сахар и масло.'],
  ['One question you almost always hear at dinner time is “What’s for pudding, Mum?”', 'Вопрос, который почти всегда звучит за ужином: «Мама, а что на десерт?»']
];
const SUGAR = '<svg viewBox="0 0 48 48" width="1em" height="1em"><g stroke="#94a3b8" stroke-width="2" fill="#fff"><rect x="6" y="22" width="16" height="16" rx="3"/><rect x="26" y="22" width="16" height="16" rx="3"/><rect x="16" y="6" width="16" height="16" rx="3"/></g></svg>';
const FLOUR = '<svg viewBox="0 0 48 48" width="1em" height="1em"><path d="M12 14 Q24 4 36 14 L40 42 Q24 46 8 42Z" fill="#f5f5f4" stroke="#a8a29e" stroke-width="2"/><path d="M14 13 Q24 18 34 13" stroke="#a8a29e" stroke-width="2" fill="none"/><text x="24" y="33" font-size="9" font-weight="900" text-anchor="middle" fill="#b45309" font-family="sans-serif">FLOUR</text></svg>';
const ING = { flour: [FLOUR, 'мука'], fruit: ['🍎', 'фрукты'], milk: ['🥛', 'молоко'], bread: ['🍞', 'хлеб'], eggs: ['🥚', 'яйца'], sugar: [SUGAR, 'сахар'], butter: ['🧈', 'сливочное масло'],
  jam: ['🍓', 'джем'], lemon: ['🍋', 'лимон'], cheese: ['🧀', 'сыр'], onion: ['🧅', 'лук'], fish: ['🐟', 'рыба'], sausage: ['🌭', 'сосиски'] };
const TEXT_ING = ['flour', 'fruit', 'milk', 'bread', 'eggs', 'sugar', 'butter'];
const PUD = [
  { L: 'A', name: 'bread pudding', ru: 'хлебный пудинг', ok: ['bread', 'milk', 'eggs', 'sugar', 'butter', 'fruit'], key: 'bread, milk, eggs, sugar, butter (+ raisins / fruit)' },
  { L: 'B', name: 'jam tart', ru: 'открытый пирог с джемом', ok: ['flour', 'butter', 'sugar', 'jam', 'eggs'], key: 'flour, butter, sugar, jam' },
  { L: 'C', name: 'lemon meringue', ru: 'лимонный пирог с безе', ok: ['lemon', 'eggs', 'sugar', 'flour', 'butter'], key: 'lemons, eggs, sugar, flour, butter' }
];
const ORDER = [['milk', 'fish', 'lemon', 'bread', 'jam', 'eggs', 'cheese', 'sugar', 'flour', 'onion', 'butter', 'fruit', 'sausage'],
  ['cheese', 'jam', 'milk', 'flour', 'fish', 'butter', 'lemon', 'eggs', 'sausage', 'sugar', 'bread', 'onion', 'fruit'],
  ['eggs', 'onion', 'bread', 'lemon', 'sausage', 'sugar', 'jam', 'fish', 'butter', 'milk', 'flour', 'cheese', 'fruit']];
/* ---------------- sounds (WebAudio synth) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .14; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { thud: () => { for (let i = 0; i < 12; i++) tone(140 + Math.random() * 60, .14, { at: i * .07, vol: .09, to: 70, type: 'triangle' }); tone(300, .9, { at: .5, to: 120, vol: .04, type: 'sawtooth' }); },
  till: () => { tone(1900, .09, { at: .85, type: 'square', vol: .06 }); tone(1900, .09, { at: .98, type: 'square', vol: .06 }); [0, .08, .16].forEach(x => tone(1100 + x * 2000, .05, { at: 2.2 + x, vol: .05, type: 'square' })); },
  count: () => { tone(660, .2, { vol: .1 }); tone(880, .2, { at: .7, vol: .1 }); for (let i = 0; i < 10; i++) tone(rndf(300, 700), .1, { at: 1.6 + i * .06, vol: .05, to: 150 }); },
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
  splash: () => { for (let i = 0; i < 12; i++) tone(rndf(400, 1800), .12, { at: .02 * i, vol: .04, type: 'triangle', to: 200 }); },
  tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  msg: () => tone(660, .18, { to: 1320, vol: .1 }),
  ta: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .3, { at: i * .07, vol: .06, type: 'sine' })),
  pop: () => tone(500, .1, { to: 1000, vol: .07, type: 'sine' }),
  plop: () => tone(700, .18, { to: 220, vol: .08, type: 'sine' }),
  click: () => tone(1200, .04, { vol: .04, type: 'square' }),
  whoosh: () => { for (let i = 0; i < 6; i++) tone(rndf(300, 700), .16, { at: i * .03, vol: .02, to: 1400, type: 'sine' }); },
  mixer: () => { for (let i = 0; i < 10; i++) tone(180 + (i % 2) * 14, .13, { at: i * .1, type: 'triangle', vol: .02 }); },
  tick: () => { for (let i = 0; i < 6; i++) tone(2000, .03, { at: i * .25, vol: .025, type: 'square' }); },
  ding: () => [1568, 2093].forEach((f, i) => tone(f, 1.1, { at: i * .02, vol: .05, type: 'sine' })),
  buzz: () => tone(130, .3, { type: 'triangle', vol: .05 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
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
function speakU(text, rate = .85, onend) { if (!TTS || !voiceOn) { onend && setTimeout(onend, 1500); return null; } TTS.cancel(); const u = new SpeechSynthesisUtterance(text); if (!VOICE) pickVoice(); if (VOICE) u.voice = VOICE; u.lang = VOICE ? VOICE.lang : 'en-GB'; u.rate = rate; if (onend) u.onend = onend; setTimeout(() => TTS.speak(u), 60); return u; }
function speak(text, rate = .85, onend) { if (!TTS || !voiceOn) { onend && setTimeout(onend, 600); return; } TTS.cancel(); const u = new SpeechSynthesisUtterance(text); if (!VOICE) pickVoice(); if (VOICE) u.voice = VOICE; u.lang = VOICE ? VOICE.lang : 'en-GB'; u.rate = rate; if (onend) u.onend = onend; TTS.speak(u); }
const vbtn = document.createElement('button'); vbtn.id = 'vbtn'; vbtn.textContent = '🔊'; document.body.appendChild(vbtn);
vbtn.addEventListener('click', () => { voiceOn = !voiceOn; vbtn.textContent = voiceOn ? '🔊' : '🔇'; if (!voiceOn) { TTS && TTS.cancel(); stopRead(); } });
document.addEventListener('pointerdown', () => { if (TTS && !window.__ttsOk) { window.__ttsOk = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u); } }, { capture: true, once: true });

let world = null;
try { world = new World($('#gl'), PD_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html, info) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.toggle('info', !!info); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3800); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };
const mark = s => s.replace(/\b(flour|fruit|milk|bread|eggs|sugar|butter)\b/g, '<b class="ing" data-k="$1">$1</b>').replace(/\b(dessert|pudding)\b/g, '<u>$1</u>');

/* ---------------- slides ---------------- */
const finalSec = $('.s-final');
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'room'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
const read = add('s-read', 'read', `<div class="lf" data-prevent-swipe>
  <div class="hd"><span class="badge">1</span><span>What is pudding: a dessert or dinner? Read and check.<small>Что такое пудинг: десерт или ужин? Прочитай и проверь.</small></span></div>
  <div class="ab"><button class="ch" data-v="a"><i>a</i> dessert <small>десерт</small></button><button class="ch" data-v="b"><i>b</i> dinner <small>ужин</small></button></div>
  <div class="txt">${SENT.map((s, i) => `<p class="sn" data-i="${i}"><span class="en">${mark(s[0])}</span><span class="tr">${s[1]}</span></p>`).join('')}</div>
  <div class="tb"><button class="play">▶ Listen</button><button class="rut">RU перевод</button><span class="tip">👆 Нажми на предложение — оно станет крупным</span></div></div><div class="toast"><span></span></div>`);
const words = add('s-words', 'words', `<div class="lf" data-prevent-swipe><div class="hd"><span class="badge">🥣</span><span>Ingredients<small>Ингредиенты из текста — нажми и послушай</small></span></div>
  <div class="wgrid">${TEXT_ING.map(k => `<button class="wd" data-k="${k}"><em>${ING[k][0]}</em><b>${k}</b><small>${ING[k][1]}</small></button>`).join('')}</div>
  <p class="wl">…simple ingredients such as <b>flour, fruit, milk, bread, eggs, sugar</b> and <b>butter</b>.</p></div>`);
const bakes = PUD.map((p, i) => add('s-bake', 'bake', `<div class="lf" data-prevent-swipe>
  <div class="hd"><span class="badge">2</span><span class="q2">Can you name at least two ingredients for each pudding below? Check your answers with your teacher.<small>Назови минимум 2 ингредиента — брось их в миску! Потом проверь с учителем.</small></span></div>
  <div class="pt"><span class="L">${p.L}</span><b>${p.name}</b><button class="say" data-say="${p.name}">🔊</button><small>${p.ru}</small></div>
  <div class="bar"><span class="cn">🥣 <b>0</b> / 2+</span><button class="go" disabled>🔥 Bake it! <small>Испечь</small></button></div>
  <div class="key"></div>
  <div class="tiles">${ORDER[i].map(k => `<button class="tl" data-k="${k}"><em>${ING[k][0]}</em><b>${k}</b><small>${ING[k][1]}</small></button>`).join('')}</div>
  <div class="dots">${PUD.map((_, j) => `<i class="${j === i ? 'me' : ''}"></i>`).join('')}</div></div><div class="toast"><span></span></div>`));

/* ---------------- ex. 1: read, listen, check ---------------- */
let ex1 = { done: false, miss: false }, reading = false, zi = -1;
/* the big reading card: tap a sentence → it opens large; 🔊 reads it with word-by-word highlight */
read.insertAdjacentHTML('beforeend', `<div class="zm" data-prevent-swipe><div class="zc"><div class="zh"><span class="zn"></span><span class="zl">Read. Then listen. <small>Прочитай, потом послушай</small></span><button class="zx" aria-label="close">✕</button></div>
  <p class="zt"></p><p class="zr"></p><div class="zb"><button class="zp">‹</button><button class="zs">🔊 Listen</button><button class="zru">RU</button><button class="zq">›</button></div></div></div>`);
const ZM = $('.zm', read), ZT = $('.zt', read), ZS = $('.zs', read);
const wordsHTML = t => { let h = '', m; const re = /[A-Za-z’']+|[^A-Za-z’']+/g; while ((m = re.exec(t))) { const w = m[0]; if (/[A-Za-z]/.test(w)) { const k = w.toLowerCase(); h += `<span class="w${TEXT_ING.includes(k) ? ' ing' : ''}${/^(dessert|pudding)$/.test(k) ? ' pu' : ''}" data-c="${m.index}" data-k="${k}">${w}</span>`; } else h += w; } return h; };
const sayText = i => SENT[i][0].replace(/[“”]/g, ' ');
function openZoom(i) { zi = i; ZT.innerHTML = wordsHTML(SENT[i][0]); $('.zr', read).textContent = SENT[i][1]; $('.zn', read).textContent = `${i + 1} / ${SENT.length}`;
  $('.zp', read).disabled = i === 0; $('.zq', read).disabled = i === SENT.length - 1; ZM.classList.add('open'); again($('.zc', read), 'zin');
  $$('.sn', read).forEach((p, j) => p.classList.toggle('on', j === i)); SFX.tap(); }
function closeZoom() { ZM.classList.remove('open'); zi = -1; TTS && TTS.cancel(); stopRead(); }
let sweep = [];
function readZoom(i, onend) { const ws = $$('.w', ZT); ws.forEach(w => w.classList.remove('on', 'done')); ZS.classList.add('on'); sweep.forEach(clearTimeout); sweep = [];
  const lit = c => ws.forEach(w => { const a = +w.dataset.c; w.classList.toggle('on', a === c); if (a < c) w.classList.add('done'); });
  let got = false; const u = speakU(sayText(i), .8, () => { sweep.forEach(clearTimeout); ws.forEach(w => { w.classList.remove('on'); w.classList.add('done'); }); ZS.classList.remove('on'); onend && onend(); });
  if (u) u.onboundary = e => { if (e.name && e.name !== 'word') return; got = true; const w = ws.filter(w => +w.dataset.c <= e.charIndex).pop(); w && lit(+w.dataset.c); };
  /* voices without word events: sweep the words by time */
  const per = 400; ws.forEach((w, j) => sweep.push(setTimeout(() => { if (!got && zi === i && ZS.classList.contains('on')) lit(+w.dataset.c); }, 250 + j * per))); }
function stopRead() { reading = false; $$('.sn', read).forEach(p => p.classList.remove('on')); $('.play', read).textContent = '▶ Listen'; ZS.classList.remove('on'); sweep.forEach(clearTimeout); }
function readFrom(i) { if (!reading || i >= SENT.length) { stopRead(); return; } openZoom(i); readZoom(i, () => { if (reading) wait(() => readFrom(i + 1), 900); }); }
$('.play', read).addEventListener('click', () => { if (reading) { TTS && TTS.cancel(); stopRead(); return; } reading = true; $('.play', read).textContent = '■ Stop'; readFrom(0); });
ZS.addEventListener('click', () => { if (zi < 0) return; reading = false; TTS && TTS.cancel(); readZoom(zi); });
$('.zp', read).addEventListener('click', () => { if (zi > 0) { reading = false; TTS && TTS.cancel(); ZS.classList.remove('on'); openZoom(zi - 1); } });
$('.zq', read).addEventListener('click', () => { if (zi < SENT.length - 1) { reading = false; TTS && TTS.cancel(); ZS.classList.remove('on'); openZoom(zi + 1); } });
$('.zru', read).addEventListener('click', e => { ZM.classList.toggle('ru'); e.currentTarget.classList.toggle('on'); });
$('.zx', read).addEventListener('click', closeZoom);
ZM.addEventListener('click', e => { if (e.target === ZM) closeZoom(); });
ZT.addEventListener('click', e => { const w = e.target.closest('.w'); if (!w) return; speak(w.dataset.k.replace('’', "'"), .8); again(w, 'ping'); });
$('.rut', read).addEventListener('click', e => { read.classList.toggle('ru'); e.currentTarget.classList.toggle('on'); });
$$('.sn', read).forEach(p => p.addEventListener('click', e => { const k = e.target.closest('.ing'); if (k) { speak(k.dataset.k, .8); again(k, 'ping'); return; } reading = false; TTS && TTS.cancel(); openZoom(+p.dataset.i); }));
$$('.ch', read).forEach(b => b.addEventListener('click', () => { if (ex1.done) return;
  if (b.dataset.v === 'a') { ex1.done = true; b.classList.add('ok'); SFX.right(); speak('Pudding is a dessert.'); boom({ particleCount: 70, spread: 80, origin: center(b) }); S() && S().reveal(); $$('.sn', read)[0].classList.add('hl'); toast(read, 'Да! <b>Pudding = dessert</b> — десерт после ужина 🍮', true); wait(glowNext, 2500); }
  else { ex1.miss = true; SFX.wrong(); again(b, 'no'); S() && S().wrong1(); toast(read, 'Посмотри первое предложение: <b>…finish their meal with a dessert, or pudding</b>'); $$('.sn', read)[0].classList.add('hl'); } }));
$$('.wd', words).forEach(b => b.addEventListener('click', () => { b.classList.add('on'); speak(b.dataset.k, .8); again(b, 'ping'); S() && S().word(b.dataset.k); if ($$('.wd.on', words).length === TEXT_ING.length) glowNext(); }));

/* ---------------- ex. 2: the pudding workshop ---------------- */
const st = PUD.map(() => ({ picked: [], miss: 0, done: false })); let named = 0;
function paint(i) { const sec = bakes[i], s = st[i], p = PUD[i];
  $('.cn b', sec).textContent = s.picked.length; $('.go', sec).disabled = s.picked.length < 2 || s.done; sec.classList.toggle('done', s.done); sec.classList.toggle('ready', s.picked.length >= 2 && !s.done);
  $$('.tl', sec).forEach(t => t.classList.toggle('ok', s.picked.includes(t.dataset.k)));
  $('.key', sec).innerHTML = s.done ? `✅ Usually: <b>${p.key}</b>` : '';
  $$('.dots i', sec).forEach((d, j) => d.classList.toggle('got', st[j].done)); }
bakes.forEach((sec, i) => {
  $$('.tl', sec).forEach(t => t.addEventListener('click', () => { const s = st[i], k = t.dataset.k; if (s.done || sec._busy || s.picked.includes(k)) return;
    if (PUD[i].ok.includes(k)) { s.picked.push(k); named++; SFX.pick(); speak(k, .8); again(t, 'ping'); S() && S().drop(k); paint(i); if (s.picked.length === 2) { again($('.go', sec), 'ping'); toast(sec, 'Отлично! Можно печь 🔥 — или добавь ещё', true); } }
    else { s.miss++; SFX.wrong(); again(t, 'no'); S() && S().nope(k); toast(sec, ['cheese', 'onion', 'fish', 'sausage'].includes(k) ? `<b>${k}</b> в пудинг? Нет-нет! 😄` : `<b>${k}</b> обычно не кладут в ${PUD[i].name}`); } }));
  $('.go', sec).addEventListener('click', () => { const s = st[i]; if (s.done || s.picked.length < 2 || sec._busy) return; s.done = true; sec._busy = true; SFX.tap(); paint(i);
    S() ? S().cook(i, () => { sec._busy = false; SFX.win(); boom({ particleCount: 120, spread: 100, origin: { x: .72, y: .45 } }); speak(`${PUD[i].name}. Yummy!`); glowNext(); }) : (sec._busy = false); wait(() => { sec._busy = false; }, 11000); });
});
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (!b) return; speak(b.dataset.say, .8); again(b, 'ping'); });

function enterFinal(sec) { $('.sn', sec).textContent = named; $('.ex1', sec).textContent = ex1.done ? (ex1.miss ? '✓' : '✓ ★') : '—'; wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1300); }
function onSlide(sec) {
  stopAll(); TTS && TTS.cancel(); closeZoom(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  const i = bakes.indexOf(sec);
  if (i >= 0) { sec._busy = false; paint(i); S() && S().bake(i, st[i].done, st[i].picked); if (st[i].done) glowNext(); }
  if (sec === read && ex1.done) { $('.ch[data-v="a"]', read).classList.add('ok'); S() && setTimeout(() => S().reveal(), 400); glowNext(); }
  if (sec === words) $$('.wd', words).forEach(b => b.classList.remove('on'));
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => Object.assign(s, { picked: [], miss: 0, done: false })); named = 0; ex1 = { done: false, miss: false }; $$('.ch', read).forEach(b => b.classList.remove('ok')); bakes.forEach((_, i) => paint(i)); Reveal.slide(1); });
window.__deck = { Reveal, world, PUD, st, ex1: () => ex1 };
/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.tl,.wd,.ch,.sn,.zt .w,#vbtn,.controls', world });
