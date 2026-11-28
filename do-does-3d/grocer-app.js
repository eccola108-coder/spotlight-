/* Spotlight 4, workbook ex. 14 — At the Greengrocer's — fill the gaps — 3D interactive deck.
   reveal.js (slides) + three.js (scene, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { GROCER_SCENES } from './grocer-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the dialogue, exactly as in the book (numbers = gaps) ---------------- */
const DLG = [
  { who: 'A', parts: ['Hello! Have you got ', 1, ' tomatoes?'] },
  { who: 'B', parts: [2, '. And we’ve got cherry tomatoes, too.'] },
  { who: 'A', parts: ['One kilo of tomatoes and two ', 3, ' of cherry tomatoes, please. And a ', 4, ' of potatoes, please.'] },
  { who: 'B', parts: ['Here you are. That’s four ', 5, ' ten pence, please.'] },
  { who: 'A', parts: [6, ' you.'] }
];
const GAPS = {
  1: { ok: 'any', o: ['some', 'any', 'a'], h: 'В вопросе «Have you got…?» → any', snd: 'pop', at: 300 },
  2: { ok: 'Yes, we have', o: ['Yes, we are', 'No, we haven’t', 'Yes, we have'], h: 'Have you got…? → Yes, we have (у нас есть!)', snd: 'pick', at: 600 },
  3: { ok: 'packets', o: ['packet', 'packets', 'bottles'], h: 'two → больше одного: packets (пачки)', snd: 'scale', at: 2100 },
  4: { ok: 'kilo', o: ['loaf', 'bottle', 'kilo'], h: 'Картошку взвешивают: a kilo of potatoes', snd: 'roll', at: 1300 },
  5: { ok: 'pounds', o: ['pounds', 'pound', 'pence'], h: 'four → больше одного: pounds (£4.10)', snd: 'ching', at: 0 },
  6: { ok: 'Thank', o: ['Please', 'Thank', 'Thanks'], h: 'Спасибо → Thank you', snd: 'coo', at: 1900 }
};
const LINE_OF = { 1: 0, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4 };
const COLORS = ['fdo', 'fdoes', 'fgreen'];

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
  pop: () => { for (let i = 0; i < 12; i++) tone(rndf(500, 900), .07, { at: .3 + i * .05, vol: .06, to: rndf(900, 1300) }); },
  scale: () => { tone(300, .6, { to: 600, vol: .06, type: 'triangle' }); tone(1200, .25, { at: .5, vol: .05 }); },
  roll: () => { for (let i = 0; i < 10; i++) tone(rndf(120, 200), .06, { at: i * .05, vol: .07, type: 'triangle' }); for (let i = 0; i < 8; i++) tone(rndf(180, 260), .05, { at: .55 + i * .11, vol: .05, type: 'triangle' }); tone(900, .12, { at: 1.6, to: 1400, vol: .06 }); },
  coo: () => { tone(420, .3, { to: 360, vol: .07 }); tone(440, .35, { at: .35, to: 340, vol: .07 }); for (let i = 0; i < 8; i++) tone(rndf(200, 400), .06, { at: .9 + i * .06, vol: .04, type: 'square' }); }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

/* ---------------- 3D world + chat avatars rendered from the 3D characters ---------------- */
let world = null, portraits = {};
try { world = new World($('#gl'), GROCER_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portraits = renderPortraits(['mia', 'grocer'].map(k => [k, CAST[k](), '#bbf7d0']));
const AV = { A: 'mia', B: 'grocer' };
const avatar = w => `<span class="av">${portraits[AV[w]] ? `<img src="${portraits[AV[w]]}" alt="">` : ''}<b>${w}</b></span>`;

/* ---------------- slides: one per gap, the whole dialogue always on screen ---------------- */
const N = 6, st = Array.from({ length: N }, () => ({ ok: false, miss: false }));
function gapHTML(n, cur) { if (st[n - 1].ok) return `<span class="gp ok" data-n="${n}">${GAPS[n].ok}</span>`;
  return `<span class="gp${n === cur ? ' cur' : ''}" data-n="${n}"><sup>${n}</sup>${n === cur ? '?' : ''}</span>`; }
function dlgHTML(cur) { return DLG.map(l => { const has = l.parts.includes(cur);
  return `<div class="row ${l.who === 'A' ? 'a' : 'b'}${has ? ' on' : ''}">${avatar(l.who)}<div class="bub">${l.parts.map(p => typeof p === 'number' ? gapHTML(p, cur) : p).join('')}</div></div>`; }).join(''); }
const finalSec = $('.s-final');
for (let n = 1; n <= N; n++) {
  const s = document.createElement('section'); s.className = 's-task'; s.dataset.scene = 'grocer'; s.dataset.cam = 's' + n; s.dataset.n = n;
  s.innerHTML = `<div class="hud"><span class="badge">${n} / 6</span><span class="instr glass">Заполни пропуск № ${n}</span></div>
    <div class="dlg"><div class="chat glass" data-prevent-swipe></div>
    <div class="opts glass${GAPS[n].o.some(w => w.length > 8) ? ' long' : ''}" data-prevent-swipe>${GAPS[n].o.map((w, k) => `<span class="chip ${COLORS[k]}" data-w="${w}">${w}</span>`).join('')}</div>
    <div class="toast"><span></span></div></div>`;
  finalSec.parentNode.insertBefore(s, finalSec);
}

/* ---------------- drag & drop (screen-space ghost, works with reveal's scaling) ---------------- */
let dragging = false;
function drag(e, src, targets, done) {
  e.preventDefault(); e.stopPropagation();
  const r = src.getBoundingClientRect(), gh = src.cloneNode(true); gh.id = 'ghost'; gh.classList.remove('lifted', 'shake');
  const scale = Reveal.getScale ? Reveal.getScale() : 1;
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick(); dragging = true;
  const sx = e.clientX, sy = e.clientY, id = e.pointerId; let moved = false, over = null;
  const rects = targets.map(t => t.getBoundingClientRect());
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.hypot(dx, dy) > 8) moved = true;
    gh.style.translate = `${dx}px ${dy}px`; gh.style.rotate = `${Math.max(-5, Math.min(5, dx / 40))}deg`;
    const k = rects.findIndex(b => ev.clientX > b.left - 70 && ev.clientX < b.right + 70 && ev.clientY > b.top - 70 && ev.clientY < b.bottom + 70);
    const n = k < 0 ? null : targets[k]; if (n !== over) { over && over.classList.remove('hot'); over = n; over && over.classList.add('hot'); } };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    dragging = false; over && over.classList.remove('hot'); done(over, gh, moved); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(); const cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  const tx = (cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2), ty = (cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2);
  if (!gsap) { cb(); return; } gsap.to(gh, { translate: `${tx}px ${ty}px`, rotate: '0deg', duration: .34, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.remove(); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', rotate: '0deg', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const S = () => world && world.cur;
function toast(sec, text) { const t = $('.toast', sec); $('span', t).textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }

$$('.s-task').forEach(sec => {
  const n = +sec.dataset.n;
  $$('.opts .chip', sec).forEach(chip => chip.addEventListener('pointerdown', e => {
    if (st[n - 1].ok || sec._busy || chip.classList.contains('lifted')) return;
    const gap = $('.gp.cur', sec); if (!gap) return;
    drag(e, chip, [gap], (over, gh, moved) => { if (!moved || over) place(sec, chip, gh); else flyHome(gh, chip); });
  }));
});
function place(sec, chip, gh) {
  const n = +sec.dataset.n, d = GAPS[n], w = chip.dataset.w, gap = $('.gp.cur', sec); sec._busy = true;
  flyTo(gh, gap, () => {
    if (w === d.ok) {
      st[n - 1].ok = true; gh.remove(); chip.classList.remove('lifted'); chip.classList.add('right'); $('.opts', sec).classList.add('done');
      gap.className = 'gp ok'; gap.textContent = d.ok; SFX.right(); SFX.msg();
      gsap && gsap.from(gap, { scale: .4, opacity: 0, duration: .45, ease: 'back.out(2.4)' });
      const r = gap.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } });
      S() && S().talk && S().talk(DLG[LINE_OF[n]].who, 1.8); setTimeout(() => { S() && S().react && S().react(n); }, 600);
      if (SFX[d.snd]) setTimeout(SFX[d.snd], 600 + d.at);
      setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .72, y: .45 } }), 1000); glowNext(); sec._busy = false;
    } else {
      st[n - 1].miss = true; SFX.wrong(); again(gap, 'no'); setTimeout(() => gap.classList.remove('no'), 600); again(chip, 'shake'); flyHome(gh, chip);
      toast(sec, d.h); S() && S().wrong && S().wrong(); sec._busy = false;
    } });
}
function enterTask(sec) {
  const n = +sec.dataset.n, d = GAPS[n]; sec._busy = false;
  $('.chat', sec).innerHTML = dlgHTML(n);
  $$('.opts .chip', sec).forEach(c => c.classList.toggle('right', st[n - 1].ok && c.dataset.w === d.ok));
  $('.opts', sec).classList.toggle('done', st[n - 1].ok);
  if (!st[n - 1].ok && gsap) { gsap.fromTo($('.row.on', sec), { x: -30, opacity: .2 }, { x: 0, opacity: 1, duration: .55, ease: 'back.out(1.6)', delay: .25 });
    gsap.fromTo($$('.opts .chip', sec), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .4, stagger: .07, ease: 'back.out(2)', delay: .45, clearProps: 'opacity,transform' });
    setTimeout(() => S() && S().talk && S().talk(DLG[LINE_OF[n]].who, 1.6), 600); }
}
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const score = () => st.filter(s => s.ok && !s.miss).length;

/* ---------------- final ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.fdlg', sec).innerHTML = DLG.map(l => `<div class="row ${l.who === 'A' ? 'a' : 'b'}">${avatar(l.who)}<div class="bub">${l.parts.map(p => typeof p === 'number' ? `<span class="gp ok">${GAPS[p].ok}</span>` : p).join('')}</div></div>`).join('');
  gsap && gsap.from($$('.fdlg .row', sec), { x: -40, opacity: 0, stagger: .12, duration: .45, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .75, y: .3 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-task')) enterTask(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; }); Reveal.slide(1); });
window.__deck = { Reveal, world, st, GAPS };

/* ---------------- Apple Pencil: red dot + red ink; fingers never draw; pencil on a card drags it ---------------- */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'); let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT;
function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; ig.setTransform(d, 0, 0, d, 0, 0); redraw(); }
function redraw() { ig.clearRect(0, 0, innerWidth, innerHeight); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = '#e5232b';
  strokes.forEach(s => { for (let i = 1; i < s.length; i++) { ig.lineWidth = s[i].w; ig.beginPath(); ig.moveTo(s[i - 1].x, s[i - 1].y); ig.lineTo(s[i].x, s[i].y); ig.stroke(); } }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; redraw(); }
addEventListener('resize', sizeInk); sizeInk();
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'pen' || e.target.closest('.chip,button,.controls')) return; pid = e.pointerId; len = 0; cur = [{ x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }]; strokes.push(cur); }, true);
document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dotT); dotT = setTimeout(() => dot.classList.remove('show'), 3000); }
  if (e.pointerId !== pid || !cur) return; const p = { x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }, l = cur[cur.length - 1]; len += Math.hypot(p.x - l.x, p.y - l.y); cur.push(p); redraw(); }, true);
const penUp = e => { if (e.pointerId !== pid) return; pid = null; if (len < 10) { strokes.pop(); redraw(); } else { eat = true; setTimeout(() => eat = false, 60); } cur = null; };
document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
clr.addEventListener('click', clearInk);
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest('.chip,button,.controls')) e.stopPropagation(); }, { capture: true, passive: true }));
