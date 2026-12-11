/* Spotlight 4 (Английский в фокусе), ex. 4 "Выбери нужное слово" — am / is / are, as a 3D deck.
   Tap 1) am · 2) is · 3) are: a red marker circles the number (like in the book), the word drops into the gap
   and the animals act the sentence out. One colour per word: am = purple, is = blue, are = orange. */
import Reveal from 'reveal';
import { World } from './world.js';
import { ZOO_SCENES } from './zoo-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
import { $, $$, STAR, again, SFX, boom, boomAt, toast, glowNext, hideLoader } from './tense-common.js';
if (LOW) document.documentElement.classList.add('low');
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);
const gsap = window.gsap;

/* ---------------- the exercise, exactly as in the book (A–F, options 1) am 2) is 3) are) ----------------
   {…} marks who the sentence is about — that decides the word */
const OPTS = ['am', 'is', 'are'];
const Q = [
  { L: 'A', pre: '{The lizards} ', post: ' sitting in the sun.', ok: 2, scene: 'lizards', cam: 'task',
    why: '<b>The lizards</b> — их много (they)', hint: 'Ящериц <b>много</b> — это they 🦎' },
  { L: 'B', pre: '{I} ', post: ' looking at the funny animals.', ok: 0, scene: 'monkeys', cam: 'look',
    why: '<b>I</b> — я', hint: '<b>I</b> = я. У «я» своё слово!' },
  { L: 'C', pre: '{The whale} ', post: ' having a lot of fun.', ok: 1, scene: 'sea', cam: 'whale',
    why: '<b>The whale</b> — кит один (it)', hint: 'Кит <b>один</b> — это it 🐋' },
  { L: 'D', pre: '{We} ', post: ' laughing at the zoo.', ok: 2, scene: 'monkeys', cam: 'laugh',
    why: '<b>We</b> — мы', hint: '<b>We</b> = мы, нас много 👫' },
  { L: 'E', pre: '{The dolphins} ', post: ' swimming in the sea.', ok: 2, scene: 'sea', cam: 'dolphins',
    why: '<b>The dolphins</b> — их много (they)', hint: 'Дельфинов <b>много</b> — это they 🐬' },
  { L: 'F', pre: '{They} ', post: ' learning how to run.', ok: 2, scene: 'giraffes', cam: 'task',
    why: '<b>They</b> — они', hint: '<b>They</b> = они, их много' }
];
const TAG = w => `<span class="tag ${w}">${w}</span>`;
const RING = '<svg class="mring" viewBox="0 0 100 50" preserveAspectRatio="none"><path pathLength="100" d="M52,5 C80,3 98,14 96,27 C94,42 70,48 46,47 C20,46 3,38 4,24 C5,11 24,4 58,6"/></svg>';
const sig = t => t.replace(/\{(.+?)\}/g, '<span class="sw">$1</span>');
const plain = t => t.replace(/[{}]/g, '');

let world = null;
try { world = new World($('#gl'), ZOO_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;

/* ---------------- rule slide: tap a card, it pops ---------------- */
$$('.rcard').forEach(c => c.addEventListener('click', () => { SFX.pop(); again(c, 'pop'); boomAt($('.tag', c)); }));

/* ---------------- task slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ ok: false, miss: false }));
const tasks = Q.map((d, i) => { const w = OPTS[d.ok], s = document.createElement('section'); s.className = 's-q ' + w; s.dataset.scene = d.scene; s.dataset.cam = d.cam; s.dataset.i = i;
  s.innerHTML = `<div class="sheet" data-prevent-swipe><div class="lbl"><span class="badge">${d.L}</span> Выбери нужное слово ✏️ <span style="margin-left:auto">${i + 1} / 6</span></div>
    <div class="sent">${sig(d.pre)}<span class="gap"></span>${sig(d.post)}</div>
    <div class="opts">${OPTS.map((o, j) => `<button class="opt ${o}" data-j="${j}"><span class="L">${j + 1}</span>${o}</button>`).join('')}</div>
    <div class="why"><span>${d.why} →</span>${TAG(w)}</div></div><div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); return s; });

function circle(o, animate = true) { const L = $('.L', o); if ($('.mring', L)) return; L.insertAdjacentHTML('beforeend', RING); const p = $('.mring path', L);
  if (animate && gsap) gsap.fromTo(p, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .55, ease: 'power2.out' }); else p.style.strokeDashoffset = 0; }
function paint(i, animate) { const sec = tasks[i], d = Q[i], gap = $('.gap', sec), opts = $$('.opt', sec), w = OPTS[d.ok];
  if (st[i].ok) { const o = opts[d.ok]; circle(o, animate); o.classList.add('ok'); opts.forEach(x => x.classList.toggle('no', x !== o));
    gap.textContent = w; gap.className = 'gap fill ' + w; $$('.sw', sec).forEach(x => x.classList.add('on')); $('.why', sec).classList.add('show'); }
  else { $$('.mring', sec).forEach(r => r.remove()); opts.forEach(x => x.classList.remove('ok', 'no', 'x')); gap.textContent = ''; gap.className = 'gap'; $$('.sw', sec).forEach(x => x.classList.remove('on')); $('.why', sec).classList.remove('show'); } }

tasks.forEach((sec, i) => { const d = Q[i];
  $$('.opt', sec).forEach(o => o.addEventListener('click', () => { if (st[i].ok) return;
    if (+o.dataset.j === d.ok) { st[i].ok = true; SFX.marker(); paint(i, true); setTimeout(() => SFX.right(), 300); boomAt($('.gap', sec));
      gsap && gsap.from($('.gap', sec), { scale: .3, duration: .5, ease: 'back.out(2.4)' });
      setTimeout(() => { if (Reveal.getCurrentSlide() === sec) S() && S().react(); }, 500); setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .74, y: .55 } }), 900); glowNext(); }
    else { st[i].miss = true; SFX.wrong(); again(o, 'x'); setTimeout(() => o.classList.remove('x'), 600); toast(sec, d.hint); } }));
});
function enterQ(sec) { const i = +sec.dataset.i; paint(i, false); if (st[i].ok) glowNext();
  else gsap && gsap.fromTo($$('.opt', sec), { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, stagger: .12, ease: 'back.out(2.4)', delay: .4, clearProps: 'transform,opacity' }); }

/* ---------------- final: the book's answer table + every sentence ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.keyrow', sec).innerHTML = Q.map(d => `<div class="k"><span>${d.L}</span><span>${d.ok + 1}</span></div>`).join('');
  $('.ans', sec).innerHTML = Q.map(d => `<div class="ac ${OPTS[d.ok]}"><em>${d.L}</em>${plain(d.pre)}<b>${OPTS[d.ok]}</b>${plain(d.post)}</div>`).join('');
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .09, duration: .4, delay: .3 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .78, y: .35 } }); S() && S().react && S().react(); }, 900); }
function enterRule(sec) { gsap && gsap.from($$('.rcard', sec), { x: -40, opacity: 0, stagger: .18, duration: .45, delay: .3, clearProps: 'transform,opacity' }); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam); const nx = sec.nextElementSibling; if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
  if (sec.classList.contains('s-q')) enterQ(sec);
  if (sec.classList.contains('s-rule')) enterRule(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide)); hideLoader(world);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; }); Reveal.slide(2); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.opt,.rcard,.controls', world });
