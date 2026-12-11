/* Ex. 3 — How to make porridge. Read and put the pictures in the correct order. — 3D "The Three Bears' Kitchen". */
import Reveal from 'reveal';
import { World } from './world.js';
import { PR_SCENES } from './pr-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* the four pictures exactly as in the book (A–D) and the right order: B, D, A, C */
const CARDS = { A: { em: '🔥🥄', t: 'Heat and stir for 5 minutes.' }, B: { em: '💧🌾', t: 'Put water and porridge oats in a pot.' }, C: { em: '🥣🍯', t: 'Eat it with sugar or honey.' }, D: { em: '🥛🧂', t: 'Add some milk and a little salt.' } };
const ORDER = ['B', 'D', 'A', 'C'];
const HINT = ['Сначала кладём в кастрюлю воду и овсянку 💧🌾', 'Потом добавляем молоко и немного соли 🥛🧂', 'Теперь варим и мешаем 5 минут 🔥🥄', 'И только потом — едим с сахаром или мёдом! 🍯'];
const SEQ = [['First,', 'put water and porridge oats in a pot.'], ['Then', 'add some milk and a little salt.'], ['After that,', 'heat and stir for 5 minutes.'], ['Finally,', 'eat it with sugar or honey.']];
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
  shake: () => { for (let i = 0; i < 14; i++) tone(rndf(3000, 6000), .04, { at: i * .08, vol: .02, type: 'square' }); },
  fire: () => { tone(80, 1.2, { to: 140, vol: .1, type: 'sawtooth' }); for (let i = 0; i < 20; i++) tone(rndf(200, 1200), .03, { at: rndf(0, 3), vol: .04, type: 'square', to: 80 }); },
  yum: () => [0, .3, .6].forEach(t => tone(330, .18, { at: t, to: 260, vol: .1, type: 'triangle' })), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- voice: the device's own British voice (works offline on iPad); Baby Bear speaks higher, Papa lower ---------------- */
const TTS = window.speechSynthesis; let VOICE = null, voiceOn = true;
const PREF = ['Daniel', 'Arthur', 'Kate', 'Serena', 'Martha', 'Stephanie', 'Oliver', 'Google UK English Female', 'Google UK English Male'];
function pickVoice() { if (!TTS) return; const vs = TTS.getVoices(); if (!vs.length) return;
  const gb = vs.filter(v => /en[-_]GB/i.test(v.lang)); VOICE = PREF.map(n => gb.find(v => v.name.includes(n))).find(Boolean) || gb.find(v => v.localService) || gb[0] || vs.find(v => /^en/i.test(v.lang)) || null; }
if (TTS) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
const STYLE = { narrator: { pitch: 1.0, rate: .88 }, bear: { pitch: 1.9, rate: 1.0 }, mama: { pitch: 1.35, rate: .95 }, papa: { pitch: .55, rate: .85 } };
function speak(text, who = 'narrator', now = false) { if (!TTS || !voiceOn) return; const u = new SpeechSynthesisUtterance(text.replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/5 minutes/g, 'five minutes'));
  if (!VOICE) pickVoice(); if (VOICE) u.voice = VOICE; u.lang = VOICE ? VOICE.lang : 'en-GB'; const s = STYLE[who] || STYLE.narrator; u.pitch = s.pitch; u.rate = s.rate; if (now) TTS.cancel(); TTS.speak(u); }
window.__voice = (t, who) => speak(t, who);
const vbtn = document.createElement('button'); vbtn.id = 'vbtn'; vbtn.textContent = '🔊'; document.body.appendChild(vbtn);
vbtn.addEventListener('click', () => { voiceOn = !voiceOn; vbtn.textContent = voiceOn ? '🔊' : '🔇'; if (!voiceOn) TTS && TTS.cancel(); else speak('Hello!', 'bear'); });
// iPad: speech must be unlocked by a first tap
document.addEventListener('pointerdown', () => { if (TTS && !window.__ttsOk) { window.__ttsOk = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u); } }, { capture: true, once: true });

let world = null;
try { world = new World($('#gl'), PR_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const TMR = [], wait = (f, ms) => TMR.push(setTimeout(f, ms)), stopAll = () => TMR.splice(0).forEach(clearTimeout);
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3800); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const center = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };

/* ---------------- slides ---------------- */
const finalSec = $('.s-final');
const add = (cls, cam, html) => { const s = document.createElement('section'); s.className = cls; s.dataset.scene = 'kitchen'; s.dataset.cam = cam; s.innerHTML = html; finalSec.parentNode.insertBefore(s, finalSec); return s; };
const task = add('s-task', 'cook', `<div class="rcp" data-prevent-swipe><div class="hd"><span class="badge">3</span> Read and put the pictures in the correct order 👩‍🍳</div>
  <div class="pslots">${[1, 2, 3, 4].map(n => `<div class="pslot"><i>${n}</i><span></span></div>`).join('')}</div>
  <div class="pcards">${Object.entries(CARDS).map(([k, c]) => `<button class="cd" data-k="${k}"><b>${k}</b><em>${c.em}</em><span>${c.t}</span></button>`).join('')}</div>
  <div class="done">✅ B → D → A → C · It’s yummy! 😋</div></div><div class="toast"><span></span></div>`);
const read = add('s-read', 'read', `<div class="rcp" data-prevent-swipe><div class="hd"><span class="badge">📖</span> How to make porridge — read the recipe</div>
  <div class="seq">${SEQ.map(([w, t], i) => `<button class="sq"><i>${i + 1}</i><b>${w}</b> ${t}</button>`).join('')}</div>
  <p class="tryit">Try it at home. It’s yummy! 🐻</p></div>`);

/* ---------------- ordering game ---------------- */
let step = 0, miss = 0;
function fillSlot(k, key, animate) { const sl = $$('.pslot', task)[k]; sl.classList.add('full'); $('span', sl).innerHTML = `<b>${key}</b> ${CARDS[key].em}`; $(`.cd[data-k="${key}"]`, task).classList.add('used');
  if (animate && gsap) gsap.fromTo(sl, { scale: 1.3 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); }
$$('.cd', task).forEach(b => b.addEventListener('click', () => { if (step >= 4 || b.classList.contains('used') || task._busy) return;
  if (b.dataset.k === ORDER[step]) { const k = step; step++; task._busy = true; SFX.right(); const r1 = b.getBoundingClientRect(), sl = $$('.pslot', task)[k], r2 = sl.getBoundingClientRect(), sc = Reveal.getScale();
    gsap ? gsap.to(b, { x: (r2.left - r1.left) / sc, y: (r2.top - r1.top) / sc, scale: .45, opacity: .2, duration: .5, ease: 'power2.in', onComplete: () => { gsap.set(b, { clearProps: 'transform,opacity' }); fillSlot(k, b.dataset.k, true); } }) : fillSlot(k, b.dataset.k);
    boom({ particleCount: 40, spread: 60, origin: center(sl) }); speak(CARDS[b.dataset.k].t, 'narrator', true); S() && S().step(k); wait(() => { task._busy = false; }, 900);
    if (step === 4) wait(() => { $('.done', task).classList.add('show'); SFX.win(); boom({ particleCount: 160, spread: 110, origin: { x: .74, y: .4 } }); glowNext(); }, 3600); }
  else { miss++; SFX.wrong(); again(b, 'no'); S() && S().wrong(); toast(task, HINT[step]); } }));
function enterTask() { if (!step) wait(() => speak('Read and put the pictures in the correct order.', 'narrator', true), 900); if (step) { for (let k = 0; k < step; k++) fillSlot(k, ORDER[k], false); S() && S().restore(step); if (step === 4) $('.done', task).classList.add('show'); return; }
  gsap && gsap.fromTo($$('.cd', task), { y: 40, opacity: 0, rotation: () => rnd(-6, 6) }, { y: 0, opacity: 1, rotation: 0, duration: .5, stagger: .1, ease: 'back.out(2)', delay: .4, clearProps: 'transform,opacity' }); }
const rnd = (a, b) => a + Math.random() * (b - a);
/* ---------------- reading with sequence words ---------------- */
$$('.sq', read).forEach(b => b.addEventListener('click', () => { b.classList.add('on'); SFX.pick(); speak(b.innerText.replace(/^\d+\s*/, ''), 'narrator', true); if ($$('.sq.on', read).length === 4) glowNext(); }));
function enterRead() { wait(() => speak('How to make porridge. Read the recipe.', 'narrator', true), 800); $$('.sq', read).forEach(b => b.classList.remove('on')); gsap && gsap.from($$('.sq', read), { x: -40, opacity: 0, stagger: .15, duration: .45, delay: .3, clearProps: 'transform,opacity' }); }

function enterFinal(sec) { $('.sn', sec).textContent = Math.max(0, 4 - miss); wait(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .74, y: .35 } }); }, 1300); }
function onSlide(sec) {
  stopAll(); TTS && TTS.cancel(); $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec === task) enterTask(); if (sec === read) enterRead(); if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); speak('How to make porridge!', 'bear'); Reveal.next(); });
$('.again').addEventListener('click', () => { step = 0; miss = 0; $$('.pslot', task).forEach(s => { s.classList.remove('full'); $('span', s).innerHTML = ''; }); $$('.cd', task).forEach(c => c.classList.remove('used')); $('.done', task).classList.remove('show'); Reveal.slide(1); });
window.__deck = { Reveal, world, ORDER, get step() { return step; } };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,#vbtn,.controls', world });
