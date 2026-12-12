/* Spotlight 4, 7b ex. 1 "Look, ask and answer" — Present Continuous (now) vs Present Simple (always), as a 3D deck.
   Each picture: A asks "What are the … doing?", B answers in three taps:
     1) They’re ___ .            → the -ing form (orange, a blinking LIVE dot: now) — the animals do it
     2) They always ___ …        → the simple form (blue): the week Mon–Sun lights up, the animals do it every day
     3) … ___ lunchtime          → at / in (green): the zoo clock turns to the time */
import Reveal from 'reveal';
import { World } from './world.js';
import { LOOK_SCENES } from './look-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
import { $, $$, STAR, again, SFX, boom, boomAt, toast, glowNext, hideLoader } from './tense-common.js';
if (LOW) document.documentElement.classList.add('low');
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);
const gsap = window.gsap;

/* ---------------- the exercise, exactly as in the book (pictures 1–4, the prompt under each picture) ---------------- */
const Q = [
  { n: 1, who: 'seals', cue: ['clap', 'lunchtime'], em: '🦭', ing: 'clapping', base: 'clap', third: 'claps', prep: 'at', when: 'lunchtime', clock: [12, 0], scene: 'seals',
    order: ['clap', 'clapping', 'claps'], porder: ['in', 'at', 'on'] },
  { n: 2, who: 'monkeys', cue: ['have lunch', '1 o’clock'], em: '🐒', ing: 'having lunch', base: 'have lunch', third: 'has lunch', prep: 'at', when: '1 o’clock', clock: [1, 0], scene: 'monkeys',
    order: ['has lunch', 'having lunch', 'have lunch'], porder: ['at', 'on', 'in'] },
  { n: 3, who: 'hippos', cue: ['have a bath', 'afternoon'], em: '🦛', ing: 'having a bath', base: 'have a bath', third: 'has a bath', prep: 'in', when: 'the afternoon', clock: [3, 0], scene: 'hippos',
    order: ['having a bath', 'has a bath', 'have a bath'], porder: ['on', 'in', 'at'] },
  { n: 4, who: 'dolphins', cue: ['play', 'morning'], em: '🐬', ing: 'playing', base: 'play', third: 'plays', prep: 'in', when: 'the morning', clock: [9, 0], scene: 'dolphins',
    order: ['plays', 'play', 'playing'], porder: ['at', 'in', 'on'] }
];
const KIND = ['now', 'alw', 'tim'], DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const clockSVG = ([h, m]) => { const ha = ((h % 12) + m / 60) * 30, ma = m * 6; return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff"/><g stroke="#166534" stroke-linecap="round">
  <line x1="20" y1="20" x2="20" y2="10" stroke-width="3.4" transform="rotate(${ha} 20 20)"/><line x1="20" y1="20" x2="20" y2="6" stroke-width="2.2" stroke="#e11d48" transform="rotate(${ma} 20 20)"/></g><circle cx="20" cy="20" r="2.4" fill="#166534"/></svg>`; };

let world = null;
try { world = new World($('#gl'), LOOK_SCENES); world.portraitDrop = .55; } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;

/* ---------------- rule slide: tap a card ---------------- */
$$('.rcard').forEach(c => c.addEventListener('click', () => { SFX.pop(); again(c, 'pop'); boomAt(c);
  if (c.classList.contains('alw')) $$('.wk i', c).forEach((d, k) => { d.classList.remove('on'); setTimeout(() => { d.classList.add('on'); SFX.tap(); }, 120 + k * 140); }); }));

/* ---------------- task slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ step: 0, miss: false }));
const tasks = Q.map((d, i) => { const s = document.createElement('section'); s.className = 's-q'; s.dataset.scene = d.scene; s.dataset.cam = 'task'; s.dataset.i = i;
  s.innerHTML = `<div class="sheet lk" data-prevent-swipe><div class="lbl"><span class="badge">${d.n}</span> Look, ask and answer. <span class="cnt">${i + 1} / 4</span></div>
    <div class="cue"><span class="em">${d.em}</span>${d.cue[0]} / ${d.cue[1]}</div>
    <div class="ln a"><span class="who">A:</span>What are the <span class="an">${d.who}</span> doing?</div>
    <div class="ln b"><span class="who">B:</span>They’re<span class="gap g0"></span>.</div>
    <div class="ln b2">They <span class="sig alw">always</span><span class="gap g1"></span><span class="gap g2 sm"></span> ${d.when}.</div>
    <div class="opts"></div>
    <div class="info"><span class="ib now i0"><span class="rec"></span>сейчас</span><span class="ib alw i1">всегда <span class="wk">${DAYS.map(x => `<i>${x}</i>`).join('')}</span></span><span class="ib tim i2">${clockSVG(d.clock)} ${d.prep} ${d.when}</span></div>
    </div><div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); return s; });

const answer = (d, k) => [d.ing, d.base, d.prep][k];
const options = (d, k) => k < 2 ? d.order : d.porder;
function hint(d, k, w) {
  if (k === 0) return w === d.third ? 'Сейчас (Look!) — нужна форма с <b>-ing</b>' : 'Что они делают <b>сейчас</b>? → глагол + <b>-ing</b>';
  if (k === 1) return w === d.ing ? '<b>always</b> = всегда, а не сейчас → без <b>-ing</b>' : '<b>They</b> → без <b>-s</b> (‑s только he / she / it)';
  if (w === 'on') return '<b>on</b> — с днями недели: on Monday';
  return d.prep === 'at' ? 'Время по часам и lunchtime → <b>at</b>' : 'Части дня → <b>in</b> the morning / <b>in</b> the afternoon';
}
function fillGap(sec, d, k, animate) { const g = $('.g' + k, sec), w = answer(d, k); g.className = 'gap g' + k + ' fill ' + KIND[k]; g.innerHTML = w + (k === 0 ? '<span class="rec"></span>' : '');
  if (animate && gsap) gsap.from(g, { scale: .3, duration: .5, ease: 'back.out(2.4)' }); }
function showInfo(sec, k, animate) { const b = $('.i' + k, sec); b.classList.add('show');
  if (k === 1) $$('.wk i', b).forEach((x, j) => { if (!animate) x.classList.add('on'); else setTimeout(() => { x.classList.add('on'); SFX.tap(); }, 300 + j * 330); }); }
function buildOpts(i, animate) { const sec = tasks[i], d = Q[i], k = st[i].step, box = $('.opts', sec);
  $$('.gap', sec).forEach((g, j) => g.classList.toggle('act', j === k));
  if (k > 2) { box.classList.add('done'); box.innerHTML = ''; return; }
  box.classList.remove('done'); box.innerHTML = options(d, k).map(w => `<button class="opt">${w}</button>`).join('');
  $$('.opt', box).forEach(o => o.addEventListener('click', () => pick(i, o)));
  if (animate && gsap) gsap.fromTo($$('.opt', box), { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, stagger: .1, ease: 'back.out(2.4)', delay: .15, clearProps: 'transform,opacity' }); }
function paint(i) { const sec = tasks[i], d = Q[i], k = st[i].step;
  $$('.gap', sec).forEach((g, j) => { if (j < k) fillGap(sec, d, j, false); else { g.className = 'gap g' + j + (j === 2 ? ' sm' : ''); g.innerHTML = ''; } });
  $$('.ib', sec).forEach((b, j) => { b.classList.toggle('show', j < k); $$('.wk i', b).forEach(x => x.classList.toggle('on', j < k)); });
  $('.sig', sec).classList.toggle('on', k >= 2); buildOpts(i, true); }
function pick(i, o) { const sec = tasks[i], d = Q[i], k = st[i].step, w = o.textContent; if (k > 2) return;
  if (w === answer(d, k)) { SFX.right(); o.classList.add('ok'); $$('.opt', sec).forEach(x => x !== o && x.classList.add('no')); fillGap(sec, d, k, true); boomAt($('.g' + k, sec));
    if (k === 1) $('.sig', sec).classList.add('on');
    st[i].step = k + 1; showInfo(sec, k, true);
    setTimeout(() => { if (Reveal.getCurrentSlide() === sec) S() && S().react(k + 1); }, 350);
    setTimeout(() => buildOpts(i, true), 700);
    if (k === 2) { setTimeout(() => boom({ particleCount: 110, spread: 100, origin: { x: .74, y: .5 } }), 2600); setTimeout(() => SFX.win(), 2500); glowNext(); } }
  else { st[i].miss = true; SFX.wrong(); again(o, 'x'); setTimeout(() => o.classList.remove('x'), 600); toast(sec, hint(d, k, w)); } }
function enterQ(sec) { const i = +sec.dataset.i; paint(i); if (st[i].step > 2) glowNext(); }

/* ---------------- final: the four dialogues ---------------- */
const score = () => st.filter(s => s.step > 2 && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = Q.map(d => `<div class="ac"><em>${d.n}</em><span class="q">A: What are the ${d.who} doing?</span><br><em></em>B: They’re <b class="now">${d.ing}</b>. They <b class="alw">always ${d.base}</b> <b class="tim">${d.prep} ${d.when}</b>.</div>`).join('');
  gsap && gsap.from($$('.ac', sec), { x: -30, opacity: 0, stagger: .12, duration: .4, delay: .3 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .8, y: .35 } }); S() && S().react && S().react(4); }, 900); }
function enterRule(sec) { gsap && gsap.from($$('.rcard', sec), { x: -40, opacity: 0, stagger: .2, duration: .45, delay: .3, clearProps: 'transform,opacity' }); }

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
$('.again').addEventListener('click', () => { st.forEach(s => { s.step = 0; s.miss = false; }); Reveal.slide(2); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.opt,.rcard,.controls', world });
