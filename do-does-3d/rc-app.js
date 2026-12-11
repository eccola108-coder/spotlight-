/* Spotlight 4 workbook, Module 4, ex. 2 "Read and choose" — Present Simple or Present Continuous, as a 3D deck.
   Tap A or B: a red marker circles the letter (like in the book), the answer drops into the gap and the scene acts the sentence out. */
import Reveal from 'reveal';
import { World } from './world.js';
import { TENSE_SCENES } from './tense-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
import { $, $$, STAR, again, SFX, boom, boomAt, toast, glowNext, hideLoader } from './tense-common.js';
if (LOW) document.documentElement.classList.add('low');
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);
const gsap = window.gsap;

/* ---------------- the exercise, exactly as in the book (order, wording, A/B) ----------------
   {…} marks the signal words; k = tense of each option: S = Present Simple, C = Present Continuous */
const Q = [
  { pre: 'Jim {usually} ', post: ' to school.', opts: ['walks', 'is walking'], k: ['S', 'C'], ok: 0, scene: 'street', cam: 'walk',
    why: '<b>usually</b> — обычно, регулярно', hint: '<b>usually</b> = обычно → это регулярно 🔁' },
  { pre: 'We ', post: ' our homework {in the afternoon}.', opts: ['are doing', 'do'], k: ['C', 'S'], ok: 1, scene: 'homework', cam: 'task',
    why: '<b>in the afternoon</b> — каждый день после обеда', hint: '<b>in the afternoon</b> — каждый день, регулярно 🔁' },
  { pre: '{Can you see} David? He ', post: ' soccer.', opts: ['is playing', 'plays'], k: ['C', 'S'], ok: 0, scene: 'soccer', cam: 'task',
    why: '<b>Can you see…?</b> — видно прямо сейчас', hint: '<b>Can you see…?</b> — смотри, это происходит сейчас 🔴' },
  { pre: '', post: ' TV {every night}?', opts: ['Are you watching', 'Do you watch'], k: ['C', 'S'], ok: 1, scene: 'tv', cam: 'task',
    why: '<b>every night</b> — каждый вечер', hint: '<b>every night</b> — каждый вечер, регулярно 🔁' },
  { pre: 'Tom ', post: ' a letter {now}.', opts: ['is writing', 'writes'], k: ['C', 'S'], ok: 0, scene: 'letter', cam: 'task',
    why: '<b>now</b> — сейчас', hint: '<b>now</b> = сейчас → прямо сейчас 🔴' },
  { pre: 'Mark {never} ', post: ' to the park {on Sundays}.', opts: ['goes', 'is going'], k: ['S', 'C'], ok: 0, scene: 'home', cam: 'window',
    why: '<b>never</b>, <b>on Sundays</b> — никогда, по воскресеньям', hint: '<b>never</b> = никогда — это про привычку 🔁' },
  { pre: '{Where are the children?} ', post: '?', opts: ['Are they sleeping', 'Do they sleep'], k: ['C', 'S'], ok: 0, scene: 'sleep', cam: 'task',
    why: '<b>Where are…?</b> — где они сейчас?', hint: '<b>Где дети?</b> Спрашиваем про сейчас 🔴' },
  { pre: 'They ', post: ' their bikes {every day}.', opts: ['aren’t riding', 'don’t ride'], k: ['C', 'S'], ok: 1, scene: 'street', cam: 'bikes',
    why: '<b>every day</b> — каждый день', hint: '<b>every day</b> — каждый день, регулярно 🔁' }
];
const TAGS = { S: '<span class="tag S"><span class="ic">🔁</span>Present Simple</span>', C: '<span class="tag C"><span class="rec"></span>&nbsp;Present Continuous</span>' };
const RING = '<svg class="mring" viewBox="0 0 100 50" preserveAspectRatio="none"><path pathLength="100" d="M52,5 C80,3 98,14 96,27 C94,42 70,48 46,47 C20,46 3,38 4,24 C5,11 24,4 58,6"/></svg>';
const sig = t => t.replace(/\{(.+?)\}/g, '<span class="sw">$1</span>');
const plain = t => t.replace(/[{}]/g, '');

let world = null;
try { world = new World($('#gl'), TENSE_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ ok: false, miss: false }));
const tasks = Q.map((d, i) => { const s = document.createElement('section'); s.className = 's-q ' + d.k[d.ok]; s.dataset.scene = d.scene; s.dataset.cam = d.cam; s.dataset.i = i;
  s.innerHTML = `<div class="sheet" data-prevent-swipe><div class="lbl"><span class="badge">${i + 1} / 8</span> Read and choose ✏️</div>
    <div class="sent">${sig(d.pre)}<span class="gap"></span>${sig(d.post)}</div>
    <div class="opts">${d.opts.map((o, j) => `<button class="opt ${d.k[j]}" data-j="${j}"><span class="L">${'AB'[j]}</span>${o}</button>`).join('')}</div>
    <div class="why"><span>${d.why} →</span>${TAGS[d.k[d.ok]]}</div></div><div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); return s; });

function circle(o, animate = true) { const L = $('.L', o); if ($('.mring', L)) return; L.insertAdjacentHTML('beforeend', RING); const p = $('.mring path', L);
  if (animate && gsap) gsap.fromTo(p, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .55, ease: 'power2.out' }); else p.style.strokeDashoffset = 0; }
function paint(i, animate) { const sec = tasks[i], d = Q[i], gap = $('.gap', sec), opts = $$('.opt', sec);
  if (st[i].ok) { const o = opts[d.ok]; circle(o, animate); o.classList.add('ok'); opts.forEach(x => x.classList.toggle('no', x !== o));
    gap.textContent = d.opts[d.ok]; gap.className = 'gap fill ' + d.k[d.ok]; $$('.sw', sec).forEach(w => w.classList.add('on')); $('.why', sec).classList.add('show'); }
  else { $$('.mring', sec).forEach(r => r.remove()); opts.forEach(x => x.classList.remove('ok', 'no', 'x')); gap.textContent = ''; gap.className = 'gap'; $$('.sw', sec).forEach(w => w.classList.remove('on')); $('.why', sec).classList.remove('show'); } }

tasks.forEach((sec, i) => { const d = Q[i];
  $$('.opt', sec).forEach(o => o.addEventListener('click', () => { if (st[i].ok) return;
    if (+o.dataset.j === d.ok) { st[i].ok = true; SFX.marker(); paint(i, true); setTimeout(() => SFX.right(), 300); boomAt($('.gap', sec));
      gsap && gsap.from($('.gap', sec), { scale: .3, duration: .5, ease: 'back.out(2.4)' });
      setTimeout(() => { if (Reveal.getCurrentSlide() === sec) S() && S().react(); }, 500); setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .74, y: .55 } }), 900); glowNext(); }
    else { st[i].miss = true; SFX.wrong(); again(o, 'x'); setTimeout(() => o.classList.remove('x'), 600); S() && S().wrong && S().wrong(); toast(sec, d.hint); } }));
});
function enterQ(sec) { const i = +sec.dataset.i; paint(i, false); if (st[i].ok) glowNext();
  else gsap && gsap.fromTo($$('.opt', sec), { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, stagger: .12, ease: 'back.out(2.4)', delay: .4, clearProps: 'transform,opacity' }); }

/* ---------------- final: the book's answer table + every sentence ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.keyrow', sec).innerHTML = Q.map((d, i) => `<div class="k"><span>${i + 1}</span><span>${'AB'[d.ok]}</span></div>`).join('');
  $('.ans', sec).innerHTML = Q.map((d, i) => `<div class="ac ${d.k[d.ok]}"><em>${i + 1}</em>${plain(d.pre)}<b>${d.opts[d.ok]}</b>${plain(d.post)}</div>`).join('');
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .09, duration: .4, delay: .3 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .78, y: .35 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam); const nx = sec.nextElementSibling; if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
  if (sec.classList.contains('s-q')) enterQ(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide)); hideLoader(world);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; }); Reveal.slide(1); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.opt,.controls', world });
