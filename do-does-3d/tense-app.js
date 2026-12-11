/* Spotlight 4, Module 4 — Present Simple vs Present Continuous: the rule as a 3D deck.
   🔁 Present Simple (blue): the teacher works 9 → 5, Mon–Fri light up on the board.
   🔴 Present Continuous (orange): George isn't sleeping — he is watching a film at the cinema with his friends.
   Then: compare table, sort the signal words, cheat sheet. */
import Reveal from 'reveal';
import { World } from './world.js';
import { TENSE_SCENES } from './tense-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
import { $, $$, STAR, again, SFX, boom, boomAt, toast, glowNext, hideLoader } from './tense-common.js';
if (LOW) document.documentElement.classList.add('low');
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);
const gsap = window.gsap;

let world = null;
try { world = new World($('#gl'), TENSE_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;

/* ---------------- tap the key words: the scene acts it out, then the formula appears ---------------- */
const done = new Set();
$$('.sig.tapme').forEach(b => b.addEventListener('click', () => { const sec = b.closest('section'); if (done.has(sec)) return; done.add(sec);
  SFX.tap(); b.classList.remove('tapme'); S() && S().react(); boomAt(b);
  const k = b.dataset.k, wait = k === 'simple' ? 4600 : k === 'where' ? 1800 : 900;
  setTimeout(() => { if (Reveal.getCurrentSlide() !== sec) return; $$('.form', sec).forEach(f => f.classList.add('show')); SFX.right(); glowNext(); }, wait); }));
function enterTap(sec) { if (done.has(sec)) { $$('.form', sec).forEach(f => f.classList.add('show')); glowNext(); return; }
  $$('.form', sec).forEach(f => f.classList.remove('show')); const b = $('.sig', sec); b.classList.add('tapme'); }

/* ---------------- compare: rows appear one by one ---------------- */
function enterCmp(sec) { const cells = $$('.cell', sec); cells.forEach(c => c.classList.remove('on')); cells.forEach((c, i) => setTimeout(() => { c.classList.add('on'); if (i % 2) SFX.pop(); }, 500 + i * 260)); setTimeout(glowNext, 500 + cells.length * 260); }

/* ---------------- sort the signal words ---------------- */
const WORDS = [['every day', 'S'], ['now', 'C'], ['usually', 'S'], ['at the moment', 'C'], ['never', 'S'], ['Look!', 'C'], ['on Sundays', 'S'], ['every night', 'S']];
const sortSec = $('.s-sort'), pool = $('.pool', sortSec), bins = $$('.bin', sortSec);
const st = { placed: 0, first: WORDS.map(() => true) };
let sel = null;
function buildPool() { pool.innerHTML = ''; $$('.slots', sortSec).forEach(s => s.innerHTML = ''); st.placed = 0; st.first = WORDS.map(() => true); sel = null;
  const order = WORDS.map((w, i) => i);
  order.forEach(i => { const c = document.createElement('span'); c.className = 'chip'; c.textContent = WORDS[i][0]; c.dataset.i = i; pool.appendChild(c); bindChip(c); }); }
function drop(c, bin) { const i = +c.dataset.i, k = WORDS[i][1];
  if (bin.dataset.k !== k) { st.first[i] = false; SFX.wrong(); again(bin, 'no'); again(c, 'shake'); setTimeout(() => c.classList.remove('shake'), 500); S() && S().wrong && S().wrong();
    toast(sortSec, k === 'S' ? `<b>${WORDS[i][0]}</b> — это регулярно 🔁` : `<b>${WORDS[i][0]}</b> — это прямо сейчас 🔴`); return; }
  SFX.drop(); setTimeout(() => SFX.right(), 120); $('.slots', bin).appendChild(c); c.classList.remove('sel'); c.style.cursor = 'default'; c._done = true; st.placed++;
  gsap && gsap.from(c, { scale: .4, duration: .45, ease: 'back.out(2.5)' }); S() && S().sorted && S().sorted(k === 'S' ? 'do' : 'does'); boomAt(c);
  if (st.placed === WORDS.length) { setTimeout(() => { S() && S().allSorted && S().allSorted(); boom({ particleCount: 140, spread: 110, origin: { x: .5, y: .45 } }); SFX.win(); glowNext(); }, 400); } }
function bindChip(c) {
  c.addEventListener('pointerdown', e => { if (c._done) return; e.preventDefault(); e.stopPropagation(); SFX.pick();
    const r = c.getBoundingClientRect(), k = Reveal.getScale(), x0 = e.clientX, y0 = e.clientY; let moved = false, ghost = null;
    try { c.setPointerCapture(e.pointerId); } catch (_) {}
    const mv = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; ghost = c.cloneNode(true); ghost.id = 'ghost'; Object.assign(ghost.style, { left: r.left + 'px', top: r.top + 'px', transform: `scale(${k})`, transformOrigin: '0 0' }); document.body.appendChild(ghost); c.classList.add('lifted'); }
      if (moved) { ghost.style.left = (r.left + dx) + 'px'; ghost.style.top = (r.top + dy) + 'px'; bins.forEach(b => { const q = b.getBoundingClientRect(); b.classList.toggle('hot', ev.clientX > q.left && ev.clientX < q.right && ev.clientY > q.top && ev.clientY < q.bottom); }); } };
    const up = ev => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); bins.forEach(b => b.classList.remove('hot'));
      if (!moved) { $$('.chip.sel', pool).forEach(x => x.classList.remove('sel')); sel = c; c.classList.add('sel'); return; }
      ghost.remove(); c.classList.remove('lifted'); const hit = bins.find(b => { const q = b.getBoundingClientRect(); return ev.clientX > q.left && ev.clientX < q.right && ev.clientY > q.top && ev.clientY < q.bottom; });
      if (hit) drop(c, hit); };
    c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); });
}
bins.forEach(b => b.addEventListener('click', () => { if (sel && !sel._done) { const c = sel; sel = null; drop(c, b); } }));
buildPool();

/* ---------------- final ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = $$('.slots .chip', sortSec).filter(c => st.first[+c.dataset.i]).length;
  gsap && gsap.from($$('.ln', sec), { x: -30, opacity: 0, stagger: .12, duration: .45, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .5, y: .35 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam); const nx = sec.nextElementSibling; if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
  if ($('.sig', sec)) enterTap(sec);
  if (sec.classList.contains('s-cmp')) enterCmp(sec);
  if (sec.classList.contains('s-sort') && st.placed === WORDS.length) glowNext();
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide)); hideLoader(world);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { done.clear(); buildPool(); Reveal.slide(1); });
window.__deck = { Reveal, world, st };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: 'button,.chip,.sig,.bin,.controls', world });
