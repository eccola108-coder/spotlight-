/* Spotlight, exercise 7 — "Read and find the right comparative" — 3D Comparison Zoo deck.
   reveal.js (slides) + three.js (zoo arena, animals, measuring tools) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { CMP_SCENES, ITEMS, WORD_COLOR } from './cmp-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the exercise, exactly as in the book ---------------- */
const OPTS = [['a', 'longer'], ['b', 'smaller'], ['c', 'older'], ['d', 'fatter'], ['e', 'colder'], ['f', 'taller'], ['g', 'shorter'], ['h', 'thinner']];
const Q = [
  { pre: 'Dogs are', post: 'than horses.', ans: 'shorter', hint: 'Собаки <b>ниже</b> лошадей 📏', alt: { smaller: 'Собаки и правда меньше! Но <b>smaller</b> нужно в другом предложении. Сравни <b>рост</b> 📏' } },
  { pre: 'Cows have got', post: 'bodies than giraffes.', ans: 'fatter', hint: 'У коров тело <b>толще</b> 🐄' },
  { pre: 'Insects have got', post: 'legs than mice.', ans: 'thinner', hint: 'У насекомых ножки <b>тоньше</b> 🔍', alt: { shorter: 'Тоже правда! Но <b>shorter</b> нужно в №1. Посмотри, какие ножки <b>тонкие</b> 🔍', smaller: 'Хм, <b>smaller</b> нужно для глаз в №4. Посмотри, какие ножки <b>тонкие</b> 🔍' } },
  { pre: 'Lizards have got', post: 'eyes than frogs.', ans: 'smaller', hint: 'У ящериц глаза <b>меньше</b> 🔍' },
  { pre: 'Monkeys have got', post: 'tails than sheep.', ans: 'longer', hint: 'У обезьян хвост <b>длиннее</b> 📏' },
  { pre: 'Giraffes are', post: 'than horses.', ans: 'taller', hint: 'Жирафы <b>выше</b> лошадей 📏' },
  { pre: 'It is', post: 'in winter than in spring.', ans: 'colder', hint: 'Зимой <b>холоднее</b>, чем весной ❄️' },
  { pre: 'Grandfathers are', post: 'than fathers.', ans: 'older', hint: 'Дедушки <b>старше</b> пап 🎈' }
];
const LET = Object.fromEntries(OPTS.map(([l, w]) => [w, l]));
const BASE = { longer: 'long', smaller: 'small', older: 'old', fatter: 'fat', colder: 'cold', taller: 'tall', shorter: 'short', thinner: 'thin' };

/* ---------------- sounds (WebAudio synth, no files) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .35; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = {
  tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })), ding: () => { tone(1568, .8, { vol: .08 }); tone(2093, .8, { at: .12, vol: .06 }); },
  pop: () => tone(500, .12, { to: 900, vol: .08 }), measure: () => { for (let i = 0; i < 10; i++) tone(900 + i * 60, .04, { at: i * .07, vol: .04, type: 'square' }); },
  neigh: () => { tone(900, .7, { to: 500, vol: .05, type: 'sawtooth' }); for (let i = 0; i < 7; i++) tone(700 - i * 40, .08, { at: .1 + i * .08, vol: .03, type: 'sawtooth' }); },
  moo: () => { tone(160, 1.0, { to: 120, vol: .1, type: 'sawtooth' }); tone(165, .9, { at: .05, to: 125, vol: .05, type: 'triangle' }); },
  squeak: () => { tone(2600, .08, { to: 3200, vol: .05 }); tone(2800, .08, { at: .12, to: 3400, vol: .05 }); },
  hiss: () => { for (let i = 0; i < 12; i++) tone(rndf(3000, 6000), .06, { at: i * .03, vol: .015, type: 'square' }); },
  croak: () => [0, .22].forEach(a => { for (let i = 0; i < 6; i++) tone(120, .04, { at: a + i * .03, vol: .1, type: 'square', to: 90 }); }),
  monkey: () => [0, .25, .5].forEach((a, i) => tone(500 + i * 120, .2, { at: a, to: 900 + i * 150, vol: .07 })),
  baa: () => { for (let i = 0; i < 9; i++) tone(i % 2 ? 330 : 360, .06, { at: i * .05, vol: .06, type: 'sawtooth' }); },
  tiptoe: () => { for (let i = 0; i < 8; i++) tone(rndf(1800, 2400), .03, { at: i * .08, vol: .04, type: 'square' }); },
  brr: () => { for (let i = 0; i < 14; i++) tone(i % 2 ? 180 : 200, .05, { at: i * .05, vol: .05, type: 'square' }); },
  bloom: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .25, { at: i * .09, vol: .06 })),
  balloon: () => tone(300, .5, { to: 900, vol: .07 }), munch: () => { for (let i = 0; i < 5; i++) tone(rndf(200, 300), .06, { at: i * .14, vol: .07, type: 'square', to: 120 }); },
  wind: () => { for (let i = 0; i < 10; i++) tone(300 + Math.sin(i) * 120, .4, { at: i * .12, type: 'sawtooth', vol: .012, to: 500 }); },
  party: () => [784, 988, 1175, 988, 1319, 1175, 1568].forEach((f, i) => tone(f, .16, { at: i * .13, vol: .07 }))
};
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone; window.__sfx = n => SFX[n] && SFX[n]();
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

/* ---------------- 3D world ---------------- */
let world = null;
try { world = new World($('#gl'), CMP_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
if (world) world.__ndcTop = () => { const c = $('section.present .card'); if (!c) return .5; const r = c.getBoundingClientRect(); return 1 - 2 * (r.bottom + 12) / innerHeight; };
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html, info) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.toggle('info', !!info); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 4200); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 46, spread: 70, startVelocity: 26, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };
/* taps fire when the finger lifts (iPad Safari sometimes loses the late native click) */
function onTap(el, fn) { let id = null, x = 0, y = 0;
  el.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; y = e.clientY; });
  el.addEventListener('pointerup', e => { if (e.pointerId !== id) return; id = null; if (Math.hypot(e.clientX - x, e.clientY - y) < 24) { e.preventDefault(); fn(e); } });
  el.addEventListener('click', e => { if (e.detail === 0) fn(e); }); }

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ done: false, miss: false }));
const chipHTML = ([l, w]) => `<span class="chip" data-w="${w}" style="--c:${WORD_COLOR[w]}"><b>${l}</b>${w}<i class="no"></i></span>`;
const keyHTML = () => `<div class="keyrow">${Q.map((q, k) => `<div class="k" data-k="${k}"><span>${k + 1}</span><span class="kl"></span></div>`).join('')}</div>`;
{ const s = document.createElement('section'); s.className = 's-rule'; s.dataset.scene = 'zoo'; s.dataset.cam = 'rule';
  s.innerHTML = `<div class="card rule" data-prevent-swipe><h2>Сравниваем! <span>+ er</span></h2>
    <div class="tiles">${OPTS.map(([l, w]) => `<button class="tile" data-w="${w}" style="--c:${WORD_COLOR[w]}"><span class="b">${BASE[w]}</span><span class="x">${w.slice(BASE[w].length, w.length - 2)}</span><span class="er">er</span></button>`).join('')}</div>
    <div class="note"><span class="ex">Dogs are short<b>er</b> <u>than</u> horses.</span><span class="ru">than = <b>чем</b></span></div>
    <p class="tap">👆 Нажми на каждое слово</p></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); }
Q.forEach((d, i) => { const s = document.createElement('section'); s.className = 's-q'; s.dataset.scene = 'zoo'; s.dataset.cam = 'q' + i; s.dataset.i = i;
  s.innerHTML = `<div class="card q" data-prevent-swipe><div class="top"><span class="badge">${i + 1} / 8</span>${keyHTML()}</div>
    <div class="sent">${d.pre} <span class="gap">?</span> ${d.post}</div></div>
    <div class="opts" data-prevent-swipe>${OPTS.map(chipHTML).join('')}</div>
    <div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); });

/* ---------------- rule slide: tap a word, it grows -er ---------------- */
$$('.s-rule .tile').forEach(b => onTap(b, () => { if (b.classList.contains('on')) { again(b, 'wig'); SFX.tap(); return; } b.classList.add('on'); SFX.pop(); setTimeout(() => SFX.ding(), 260);
  if (gsap) { gsap.fromTo($('.er', b), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, ease: 'back.out(2.6)', delay: .15 }); const x = $('.x', b); if (x.textContent) gsap.fromTo(x, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, ease: 'back.out(3)' }); }
  if ($$('.s-rule .tile.on').length === OPTS.length) { setTimeout(() => { $('.s-rule .note').classList.add('show'); SFX.right(); boom({ particleCount: 80, spread: 90, origin: { x: .35, y: .6 } }); glowNext(); }, 500); } }));

/* ---------------- drag helpers (forgiving taps, scaled slides) ---------------- */
function dragTo(e, src, targets, onDrop) {
  e.preventDefault(); e.stopPropagation();
  const r = src.getBoundingClientRect(), gh = src.cloneNode(true); gh.id = 'ghost'; gh.classList.remove('lifted', 'shake');
  const scale = Reveal.getScale ? Reveal.getScale() : 1;
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick();
  const sx = e.clientX, sy = e.clientY, id = e.pointerId, t0 = performance.now(); let maxD = 0, over = null; const rects = targets.map(t => t.getBoundingClientRect());
  const near = (x, y) => { let best = -1, bd = 1e9; rects.forEach((b, k) => { const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = k; } }); return best >= 0 && bd < 110 ? targets[best] : null; };
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; maxD = Math.max(maxD, Math.hypot(dx, dy));
    gh.style.translate = `${dx}px ${dy}px`; gh.style.rotate = `${Math.max(-6, Math.min(6, dx / 40))}deg`;
    const n = maxD > 24 ? near(ev.clientX, ev.clientY) : null; if (n !== over) { if (over) over.classList.remove('hot'); over = n; if (over) over.classList.add('hot'); } };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (over) over.classList.remove('hot');
    if (ev.type === 'pointercancel') { flyHome(gh, src); return; }
    const dist = Math.hypot(ev.clientX - sx, ev.clientY - sy), tap = maxD < 24 || (performance.now() - t0 < 300 && dist < 45);
    if (tap) { onDrop(null, gh, false, ev); return; }
    onDrop(over || near(ev.clientX, ev.clientY), gh, true, ev); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(); const cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  const tx = (cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2), ty = (cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2);
  if (!gsap) { cb(); return; } gsap.to(gh, { translate: `${tx}px ${ty}px`, rotate: '0deg', duration: .38, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.remove(); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', rotate: '0deg', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }

/* ---------------- question slides ---------------- */
const usedBy = {};   // word -> question index it was used for
function fill(sec, i) { const gap = $('.gap', sec), w = Q[i].ans; gap.className = 'gap ok'; gap.textContent = w; gap.style.setProperty('--c', WORD_COLOR[w]); }
function refreshChips(sec) { const i = +sec.dataset.i; $$('.opts .chip', sec).forEach(c => { const w = c.dataset.w, u = usedBy[w];
  c.classList.toggle('used', u !== undefined); c.classList.toggle('mine', u === i); $('.no', c).textContent = u !== undefined ? u + 1 : ''; });
  $$('.keyrow .k', sec).forEach(k => { const j = +k.dataset.k; $('.kl', k).textContent = st[j].done ? LET[Q[j].ans] : ''; k.classList.toggle('cur', j === i); k.classList.toggle('ok', st[j].done); }); }
$$('.s-q').forEach(sec => { const i = +sec.dataset.i, d = Q[i], gap = $('.gap', sec);
  const answer = (chip, gh) => { const w = chip.dataset.w; flyTo(gh, gap, () => {
      if (w === d.ans) { st[i].done = true; usedBy[w] = i; gh.remove(); chip.classList.remove('lifted'); fill(sec, i); SFX.right(); gsap && gsap.from(gap, { scale: .4, opacity: 0, duration: .5, ease: 'back.out(2.4)' }); boomAt(gap);
        refreshChips(sec); fit(sec); const k = $(`.keyrow .k[data-k="${i}"]`, sec); gsap && gsap.from(k, { scale: 1.6, duration: .5, ease: 'back.out(3)' });
        S() && S().react('right'); setTimeout(() => boom({ particleCount: 120, spread: 110, origin: { x: .42, y: .55 } }), 1900); glowNext(); }
      else { const soft = d.alt && d.alt[w]; if (!soft) st[i].miss = true; SFX.wrong(); again(gap, 'no'); setTimeout(() => gap.classList.remove('no'), 600); again(chip, 'shake'); flyHome(gh, chip);
        toast(sec, soft || d.hint, !!soft); S() && S().react('measure'); } }); };
  $$('.opts .chip', sec).forEach(chip => chip.addEventListener('pointerdown', e => { if (st[i].done || chip.classList.contains('used') || chip.classList.contains('lifted') || $('#ghost')) return;
    dragTo(e, chip, [gap], (over, gh, moved, ev) => { if (!moved) { answer(chip, gh); return; }
      const o = $('.opts', sec).getBoundingClientRect(); if (over || ev.clientX < o.left - 30) answer(chip, gh); else flyHome(gh, chip); }); }));
  onTap($('.card', sec), e => { if (!e.target.closest('.chip,.gap')) { SFX.tap(); S() && S().react('voice'); } });
});
function fit(sec) { const sn = $('.sent', sec), card = $('.card', sec); let fs = 66; sn.style.fontSize = fs + 'px'; const max = card.clientWidth - 56;
  while (sn.scrollWidth > max && fs > 40) { fs -= 2; sn.style.fontSize = fs + 'px'; } }
function enterQ(sec) { const i = +sec.dataset.i, gap = $('.gap', sec);
  if (st[i].done) fill(sec, i); else { gap.className = 'gap act'; gap.textContent = '?'; gap.style.removeProperty('--c'); }
  refreshChips(sec); fit(sec);
  if (gsap) gsap.fromTo($$('.opts .chip', sec), { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .45, stagger: .05, ease: 'back.out(1.8)', delay: .3, clearProps: 'opacity,transform' });
  if (st[i].done) { setTimeout(() => S() && S().react('right'), 2600); glowNext(); } }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.done && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.tbl', sec).innerHTML = Q.map((d, k) => `<div class="k ok"><span>${k + 1}</span><span class="kl">${LET[d.ans]}</span></div>`).join('');
  $('.ans', sec).innerHTML = Q.map((d, k) => `<div class="ac"><em>${k + 1}</em>${d.pre} <b style="--c:${WORD_COLOR[d.ans]}">${d.ans}</b> ${d.post}</div>`).join('');
  gsap && gsap.from($$('.ac, .tbl .k', sec), { y: 24, opacity: 0, stagger: .05, duration: .4, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 200, spread: 130, origin: { x: .5, y: .45 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk(); $('#ghost')?.remove();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-q')) enterQ(sec);
  if (sec.classList.contains('s-rule') && $$('.tile.on', sec).length === OPTS.length) glowNext();
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 700 : 0);
});
onTap($('.start'), () => { SFX.tap(); Reveal.next(); });
onTap($('.again'), () => { st.forEach(s => { s.done = s.miss = false; }); Object.keys(usedBy).forEach(k => delete usedBy[k]); Reveal.slide(2); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil + red pen button + palm rejection (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.chip,.tile,.gap,button,.controls', world, penBtn: '#pen', palm: true });
