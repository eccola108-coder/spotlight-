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
const RU = { heat: 'жара, тепло', hit: 'ударять', seek: 'искать', sick: 'больной', leave: 'уходить, уезжать', live: 'жить', feet: 'ступни, ноги', fit: 'подходить (по размеру)' };
const PAIRS = [['heat', '🔥', 'hit', '⚾'], ['seek', '🔍', 'sick', '🤒'], ['leave', '🚪', 'live', '🏠'], ['feet', '🦶', 'fit', '💪']];
const spell = w => w.replace(/(ee|ea|i)/, m => `<u class="${m === 'i' ? 's' : 'l'}">${m}</u>`);
/* ---------------- sounds (WebAudio synth) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .28; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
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
  baa: () => { const c = ac(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), v = c.createGain(), trem = c.createOscillator(), tg = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(540, t); o.frequency.linearRampToValueAtTime(500, t + .9); lfo.frequency.value = 6.5; lg.gain.value = 22; lfo.connect(lg); lg.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 2.5; f2.type = 'lowpass'; f2.frequency.value = 2600; trem.frequency.value = 13; tg.gain.value = .25; trem.connect(tg); tg.connect(v.gain);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.55, t + .08); v.gain.setValueAtTime(.55, t + .6); v.gain.exponentialRampToValueAtTime(.001, t + 1.0);
    o.connect(f); f.connect(f2); f2.connect(v); v.connect(master); [o, lfo, trem].forEach(x => { x.start(t); x.stop(t + 1.05); }); },
  toot: () => { const c = ac(); if (!c) return; const t = c.currentTime, v = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 4;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.32, t + .06); v.gain.setValueAtTime(.32, t + .55); v.gain.exponentialRampToValueAtTime(.001, t + .85); f.connect(v); v.connect(master);
    [116, 146, 174].forEach((fr, i) => { const o = c.createOscillator(); o.type = i ? 'sawtooth' : 'square'; o.frequency.setValueAtTime(fr * .97, t); o.frequency.linearRampToValueAtTime(fr, t + .08); o.connect(f); o.start(t); o.stop(t + .9); }); }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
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
const table = add('s-table', 'game', `<div class="sea wide" data-prevent-swipe><div class="hd"><span class="badge">5</span> Listen and sort: 🐑 sheep or 🚢 ship?</div>
  <div class="deck">${ALL.map(([w]) => `<div class="wc" data-w="${w}"><span>${w}</span>${sayBtn(w)}</div>`).join('')}</div>
  <div class="bins"><div class="bin long" data-s="1"><div class="bt">🐑 <b>/iː/</b> <small>sheep · долгий</small></div><div class="got"></div></div>
    <div class="bin short" data-s="0"><div class="bt">🚢 <b>/ɪ/</b> <small>ship · краткий</small></div><div class="got"></div></div></div>
  <div class="hint2">Перетащи слово к овечке или на кораблик (или нажми слово, потом корзину)</div></div><div class="toast"><span></span></div>`);
const pairs = add('s-pairs', 'pairs', `<div class="sea" data-prevent-swipe><div class="hd"><span class="badge">🔁</span> Listen again and repeat</div>
  <div class="pairs">${PAIRS.map(([a, ea, b, eb]) => `<div class="prow"><button class="pc long" data-w="${a}"><em>${ea}</em><b>${spell(a)}</b><span class="tr">[${TR[a]}]<small>${RU[a]}</small></span></button><span class="vs">–</span>
    <button class="pc short" data-w="${b}"><em>${eb}</em><b>${spell(b)}</b><span class="tr">[${TR[b]}]<small>${RU[b]}</small></span></button></div>`).join('')}</div></div>`);
const sents = add('s-sent', 'final', `<div class="sea" data-prevent-swipe><div class="hd"><span class="badge">▶</span> Read and say</div>
  <button class="sn1" data-say="He leaves for work early because he lives far away.">He <u class="l">l<i>ea</i>ves</u> for work early because he <u class="s">l<i>i</i>ves</u> far away.</button>
  <button class="sn1" data-say="Fit those shoes on to your feet."><u class="s">F<i>i</i>t</u> those shoes on to your <u class="l">f<i>ee</i>t</u>.</button>
  <div class="legend"><span class="l">🐑 /iː/ leaves, feet</span><span class="s">🚢 /ɪ/ lives, fit</span></div></div>`);

/* ---------------- listen buttons ---------------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (!b) return; speak(b.dataset.say, b.classList.contains('sn1') ? .85 : .7); again(b, 'ping'); });

/* ---------------- the table: tick the right column ---------------- */
const res = {}; let score = 0, sel = null;
function drop(card, s) { const w = card.dataset.w, d = ALL.find(x => x[0] === w); res[w] = res[w] || { miss: false }; if (res[w].done) return;
  const bin = $(`.bin[data-s="${s}"]`, table);
  if (s === d[1]) { res[w].done = true; if (!res[w].miss) score++; card.classList.add('gone'); card.classList.remove('sel'); sel = null;
    const it = document.createElement('span'); it.innerHTML = `${spell(w)}<small>${RU[w]}</small>`; $('.got', bin).appendChild(it); gsap && gsap.from(it, { scale: 0, duration: .45, ease: 'back.out(3)' });
    SFX.right(); speak(w, .7); again(bin, 'yes'); boom({ particleCount: 30, spread: 60, origin: center(bin) }); S() && S().react(w, !!s);
    if (ALL.every(([x]) => res[x] && res[x].done)) wait(() => { SFX.win(); boom({ particleCount: 160, spread: 110, origin: { x: .74, y: .4 } }); glowNext(); }, 1600); }
  else { res[w].miss = true; SFX.wrong(); again(card, 'no'); again(bin, 'nope'); S() && S().wrong(!!s);
    toast(table, d[1] ? `<b>${w}</b>: ${w.includes('ee') ? 'ee' : 'ea'} → долгий /iː/ 🐑` : `<b>${w}</b>: i → краткий /ɪ/ 🚢`); } }
// tap a card, then a bin
$$('.wc', table).forEach(c => c.addEventListener('click', e => { if (e.target.closest('.say') || c.classList.contains('gone') || c._dragged) return; $$('.wc', table).forEach(o => o.classList.toggle('sel', o === c && !c.classList.contains('sel'))); sel = c.classList.contains('sel') ? c : null; SFX.pick(); }));
$$('.bin', table).forEach(bn => bn.addEventListener('click', () => { if (sel) drop(sel, +bn.dataset.s); }));
// or drag it (a forgiving drag: the nearest bin under the finger counts)
$$('.wc', table).forEach(c => c.addEventListener('pointerdown', e => { if (e.target.closest('.say') || c.classList.contains('gone')) return; const sx = e.clientX, sy = e.clientY, k = Reveal.getScale(); let moved = false; c._dragged = false;
  const mv = ev => { const dx = (ev.clientX - sx) / k, dy = (ev.clientY - sy) / k; if (!moved && Math.hypot(dx, dy) < 12) return; moved = true; c.classList.add('drag'); c.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`;
    $$('.bin', table).forEach(bn => { const r = bn.getBoundingClientRect(); bn.classList.toggle('hot', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top - 40 && ev.clientY < r.bottom + 40); }); };
  const up = ev => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); c.classList.remove('drag'); c.style.transform = '';
    const hot = $('.bin.hot', table); $$('.bin', table).forEach(bn => bn.classList.remove('hot')); if (moved) { c._dragged = true; setTimeout(() => c._dragged = false, 50); if (hot) drop(c, +hot.dataset.s); } };
  addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); }));
function enterTable() { sel = null; $$('.wc', table).forEach(c => { c.classList.remove('sel'); c.classList.toggle('gone', !!(res[c.dataset.w] && res[c.dataset.w].done)); });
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
$('.again').addEventListener('click', () => { Object.keys(res).forEach(k => delete res[k]); score = 0; $$('.got', table).forEach(g => g.innerHTML = ''); Reveal.slide(2); });
window.__deck = { Reveal, world, ALL, res };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.wc,.bin,#vbtn,.controls', world });
