/* much / many / a lot of — choose the right word (Spotlight workbook ex. 7) over funny lit 3D scenes */
import Reveal from 'reveal';
import { World } from './world.js';
import { QUANT_SCENES } from './quant-scenes.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the exercise (book order) ---------------- */
const D = [
  { a: 'There are', b: 'potatoes in the bag.',     o: ['a lot of', 'many'], ok: 0, sc: 'shop',     cam: 'task',      n: 'cnt', kind: '+', h: 'Утверждение → a lot of' },
  { a: 'He’s got', b: 'books on his desk.',        o: ['much', 'a lot of'], ok: 1, sc: 'homework', cam: 'task',      n: 'cnt', kind: '+', h: 'Книги можно посчитать, и это утверждение → a lot of' },
  { a: 'Have they got', b: 'chocolate?',           o: ['much', 'many'],     ok: 0, sc: 'kitchen',  cam: 'chocolate', n: 'unc', kind: '?', h: 'Шоколад не посчитать → much' },
  { a: 'I like', b: 'sugar in my tea.',            o: ['much', 'a lot of'], ok: 1, sc: 'kitchen',  cam: 'sugar',     n: 'unc', kind: '+', h: 'Утверждение → a lot of (much — в вопросах и с not)' },
  { a: 'There aren’t', b: 'beans in the salad.',   o: ['a lot of', 'many'], ok: 1, sc: 'kitchen',  cam: 'beans',     n: 'cnt', kind: '–', h: 'Фасолинки можно посчитать, и есть not → many' },
  { a: 'Is there', b: 'honey in the jar?',         o: ['a lot of', 'much'], ok: 1, sc: 'kitchen',  cam: 'honey',     n: 'unc', kind: '?', h: 'Мёд не посчитать, это вопрос → much' },
  { a: 'There isn’t', b: 'apple jam on the table.', o: ['a lot of', 'much'], ok: 1, sc: 'kitchen', cam: 'jam',       n: 'unc', kind: '–', h: 'Джем не посчитать, и есть not → much' },
  { a: 'Are there', b: 'sausages for the picnic?', o: ['much', 'many'],     ok: 1, sc: 'camp',     cam: 'task',      n: 'cnt', kind: '?', h: 'Сосиски можно посчитать → many' }
];
const FUN = ['🥔 Potato rain!', '📚 Oops… that’s a LOT of books!', '🍫 Chocolate avalanche!', '🍬 Sugar, sugar, sugar…', '🔎 Only three beans?!', '🧸 Who ate the honey?', '🍞 Scrape, scrape… empty!', '🌭 Sausage party!'];
const WCOL = { 'a lot of': 'lot', much: 'much', many: 'many' };
const SORT = [['potatoes', 'cnt'], ['honey', 'unc'], ['books', 'cnt'], ['sugar', 'unc'], ['sausages', 'cnt'], ['chocolate', 'unc'], ['beans', 'cnt'], ['jam', 'unc']];

/* ---------------- sounds ---------------- */
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  boing: () => { for (let i = 0; i < 6; i++) tone(300 + i * 40, .12, { at: .3 + i * .15, to: 160, vol: .07 }); },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

let world = null;
try { world = new World($('#gl'), QUANT_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;

/* ---------------- build task slides ---------------- */
const st = D.map(() => ({ ok: false, miss: false }));
const finalSec = $('.s-final');
D.forEach((d, i) => {
  const s = document.createElement('section'); s.className = 's-task'; s.dataset.scene = d.sc; s.dataset.cam = d.cam; s.dataset.i = i;
  s.innerHTML = `<div class="hud"><span class="badge">${i + 1} / 8</span><span class="instr glass">Выбери правильное слово</span><span class="kind k${d.kind === '+' ? 'p' : d.kind === '?' ? 'q' : 'n'}">${d.kind === '+' ? '✓ утверждение' : d.kind === '?' ? '? вопрос' : '✗ отрицание'}</span></div>
    <div class="sent glass" data-prevent-swipe><span>${d.a}</span> <span class="gap"></span> <span>${d.b}</span></div>
    <div class="opts" data-prevent-swipe>${d.o.map((o, k) => `<span class="chip w-${WCOL[o]}" data-k="${k}">${o}</span>`).join('')}</div>
    <div class="why glass"></div><div class="fun"></div><div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec);
});

/* ---------------- drag & drop ---------------- */
let dragging = false;
function drag(e, src, targets, done) {
  e.preventDefault(); e.stopPropagation();
  const r = src.getBoundingClientRect(), gh = src.cloneNode(true); gh.id = 'ghost'; const sc = Reveal.getScale();
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / sc + 'px', height: r.height / sc + 'px', transform: `scale(${sc})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick(); dragging = true;
  const sx = e.clientX, sy = e.clientY, id = e.pointerId; let moved = false, over = null; const rects = targets.map(t => t.getBoundingClientRect());
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.hypot(dx, dy) > 8) moved = true; gh.style.translate = `${dx}px ${dy}px`;
    const k = rects.findIndex(b => ev.clientX > b.left - 70 && ev.clientX < b.right + 70 && ev.clientY > b.top - 70 && ev.clientY < b.bottom + 70); const n = k < 0 ? null : targets[k];
    if (n !== over) { over && over.classList.remove('hot'); over = n; over && over.classList.add('hot'); } };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); dragging = false; over && over.classList.remove('hot'); done(over, gh, moved); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(); const cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  if (!gsap) return cb(); gsap.to(gh, { translate: `${(cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2)}px ${(cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2)}px`, duration: .32, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.remove(); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, text) { const t = $('.toast', sec); $('span', t).textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3000); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }

/* ---------------- rule slide: sort the food — can you count it? ---------------- */
const rule = $('.s-rule'), bins = $$('.bin', rule), pool = $('.spool', rule);
function buildSort() { pool.innerHTML = SORT.map(([w, k]) => `<span class="food" data-k="${k}">${w}</span>`).join(''); $$('.bin .got', rule).forEach(b => b.innerHTML = ''); rule.classList.remove('sorted');
  $$('.food', pool).forEach(f => f.addEventListener('pointerdown', e => { if (f.classList.contains('lifted')) return;
    drag(e, f, bins, (over, gh, moved) => { const right = bins.find(b => b.dataset.k === f.dataset.k);
      if (!moved) return sortInto(f, right, gh); if (!over) return flyHome(gh, f); if (over === right) return sortInto(f, right, gh);
      SFX.wrong(); again(over, 'no'); flyHome(gh, f); toast(rule, f.dataset.k === 'cnt' ? `${f.textContent} — можно посчитать: one, two, three…` : `${f.textContent} — не посчитать (нельзя сказать «two ${f.textContent}s»)`); }); })); }
function sortInto(f, bin, gh) { const n = document.createElement('span'); n.className = 'food'; n.textContent = f.textContent; n.style.visibility = 'hidden'; $('.got', bin).appendChild(n);
  flyTo(gh, n, () => { gh.remove(); n.style.visibility = ''; f.remove(); SFX.drop(); gsap && gsap.from(n, { scale: 1.5, duration: .35, ease: 'back.out(3)' });
    if (!$('.food', pool)) { rule.classList.add('sorted'); SFX.right(); gsap && gsap.from($$('.rulebox', rule), { y: 30, opacity: 0, stagger: .15, duration: .5 }); glowNext(); } }); }
function autoSort() { const f = $('.food', pool); if (!f) return false; const r = f.getBoundingClientRect(), gh = f.cloneNode(true), sc = Reveal.getScale(); gh.id = 'ghost';
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, left: r.left + 'px', top: r.top + 'px', width: r.width / sc + 'px', height: r.height / sc + 'px', transform: `scale(${sc})`, transformOrigin: '0 0', margin: 0 }); document.body.appendChild(gh);
  f.classList.add('lifted'); sortInto(f, bins.find(b => b.dataset.k === f.dataset.k), gh); return true; }
buildSort();

/* ---------------- task logic ---------------- */
$$('.s-task').forEach(sec => { const i = +sec.dataset.i;
  $$('.opts .chip', sec).forEach(ch => ch.addEventListener('pointerdown', e => { if (st[i].ok || sec._busy || ch.classList.contains('lifted')) return; const g = $('.gap', sec);
    drag(e, ch, [g], (over, gh, moved) => { if (!moved || over) choose(sec, ch, gh); else flyHome(gh, ch); }); })); });
function choose(sec, ch, gh) { const i = +sec.dataset.i, d = D[i], g = $('.gap', sec), k = +ch.dataset.k; sec._busy = true;
  flyTo(gh, g, () => {
    if (k === d.ok) { st[i].ok = true; gh.remove(); ch.classList.remove('lifted'); g.textContent = d.o[k]; g.className = `gap fill w-${WCOL[d.o[k]]}`; $$('.opts .chip', sec).forEach(c => c.classList.add(c === ch ? 'won' : 'gone'));
      SFX.right(); SFX.boing(); gsap && gsap.from(g, { scale: 1.6, duration: .45, ease: 'back.out(3)' }); showWhy(sec, true);
      S() && S().react && S().react(); const f = $('.fun', sec); f.textContent = FUN[i]; f.classList.add('show'); gsap && gsap.fromTo(f, { scale: 0, rotate: -15 }, { scale: 1, rotate: -4, duration: .6, ease: 'elastic.out(1,.5)', delay: .8 });
      setTimeout(() => boom({ particleCount: 80, spread: 80, origin: { x: .66, y: .45 } }), 900); glowNext(); sec._busy = false;
    } else { st[i].miss = true; SFX.wrong(); again(g, 'no'); setTimeout(() => g.classList.remove('no'), 600); again(ch, 'shake'); flyHome(gh, ch); toast(sec, d.h); S() && S().wrong && S().wrong(); sec._busy = false; } }); }
function showWhy(sec, anim) { const d = D[+sec.dataset.i], w = $('.why', sec);
  w.innerHTML = `<span class="nb ${d.n}">${d.n === 'cnt' ? '🔢 можно посчитать' : '🫙 нельзя посчитать'}</span><span class="pl">+</span><span class="nb k${d.kind === '+' ? 'p' : d.kind === '?' ? 'q' : 'n'}">${d.kind === '+' ? '✓ утверждение' : d.kind === '?' ? '? вопрос' : '✗ отрицание'}</span><span class="pl">→</span><b class="w-${WCOL[d.o[d.ok]]}">${d.o[d.ok]}</b>`;
  w.classList.add('show'); anim && gsap && gsap.from(w, { y: 20, opacity: 0, duration: .4, delay: .3 }); }
function enterTask(sec) { const i = +sec.dataset.i, d = D[i], g = $('.gap', sec); sec._busy = false; $('.fun', sec).classList.remove('show');
  if (st[i].ok) { g.textContent = d.o[d.ok]; g.className = `gap fill w-${WCOL[d.o[d.ok]]}`; showWhy(sec, false); $$('.opts .chip', sec).forEach(c => c.className = c.className.replace(/ (won|gone|lifted)/g, '') + (+c.dataset.k === d.ok ? ' won' : ' gone')); }
  else { g.textContent = ''; g.className = 'gap act'; $('.why', sec).classList.remove('show'); $$('.opts .chip', sec).forEach(c => c.classList.remove('won', 'gone', 'lifted'));
    gsap && gsap.fromTo($('.sent', sec), { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: .5, delay: .2 }); gsap && gsap.fromTo($$('.opts .chip', sec), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .4, stagger: .1, delay: .45, ease: 'back.out(2)' }); } }
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.flist', sec).innerHTML = D.map((d, i) => `<div class="fi"><em>${i + 1}</em>${d.a} <b class="w-${WCOL[d.o[d.ok]]}">${d.o[d.ok]}</b> ${d.b}</div>`).join('');
  gsap && gsap.from($$('.fi', sec), { x: -30, opacity: 0, stagger: .07, duration: .4, delay: .3 }); setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .7, y: .3 } }); }, 900); }

/* ---------------- reveal ---------------- */
function onSlide(sec) { $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam); let nx = sec.nextElementSibling; while (nx && nx.dataset.scene === sec.dataset.scene) nx = nx.nextElementSibling; if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
  if (sec.classList.contains('s-task')) enterTask(sec); if (sec.classList.contains('s-final')) enterFinal(sec); }
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0); });
Reveal.addKeyBinding({ keyCode: 39, key: '→', description: 'next' }, () => { if (Reveal.getCurrentSlide() === rule && autoSort()) return; Reveal.next(); });
document.addEventListener('click', e => { if (e.target.closest('.navigate-right') && Reveal.getCurrentSlide() === rule && $('.food', pool)) { e.stopPropagation(); e.preventDefault(); autoSort(); } }, true);
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; }); buildSort(); Reveal.slide(1); });
window.__deck = { Reveal, world, st, D };

/* ---------------- Apple Pencil ink ---------------- */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'); let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT;
function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; ig.setTransform(d, 0, 0, d, 0, 0); redraw(); }
function redraw() { ig.clearRect(0, 0, innerWidth, innerHeight); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = '#e5232b';
  strokes.forEach(s => { for (let i = 1; i < s.length; i++) { ig.lineWidth = s[i].w; ig.beginPath(); ig.moveTo(s[i - 1].x, s[i - 1].y); ig.lineTo(s[i].x, s[i].y); ig.stroke(); } }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; redraw(); }
addEventListener('resize', sizeInk); sizeInk();
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'pen' || e.target.closest('.chip,.food,button,.controls')) return; pid = e.pointerId; len = 0; cur = [{ x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }]; strokes.push(cur); }, true);
document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dotT); dotT = setTimeout(() => dot.classList.remove('show'), 3000); }
  if (e.pointerId !== pid || !cur) return; const p = { x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }, l = cur[cur.length - 1]; len += Math.hypot(p.x - l.x, p.y - l.y); cur.push(p); redraw(); }, true);
const penUp = e => { if (e.pointerId !== pid) return; pid = null; if (len < 10) { strokes.pop(); redraw(); } else { eat = true; setTimeout(() => eat = false, 60); } cur = null; };
document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
clr.addEventListener('click', clearInk);
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest('.chip,.food,button,.controls')) e.stopPropagation(); }, { capture: true, passive: true }));
