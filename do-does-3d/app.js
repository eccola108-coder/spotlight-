/* Do / Does — 3D interactive deck.  reveal.js (slides) + three.js (scenes, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { SCENES } from './scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const TICK = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 25l10 10 20-22"/></svg>';
const CROSS = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M12 12l24 24M36 12L12 36"/></svg>';
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%TICK%', TICK).replaceAll('%CROSS%', CROSS).replaceAll('%STAR%', STAR);

/* ---------------- the exercise (book order) ---------------- */
const W = { do: 'do', does: 'does', dont: 'don’t', doesnt: 'doesn’t' };
const FAM = { do: 'do', dont: 'do', does: 'does', doesnt: 'does' };
const D = [
  { sc: 'spb',    q: 'you live in St&nbsp;Petersburg?',      qa: 'do',   qs: 'you',  b: 'No, I',     aa: 'dont',   as: 'I',    yes: false, B: 'leo' },
  { sc: 'wake',   q: 'he wake up early in the morning?',     qa: 'does', qs: 'he',   b: 'Yes, he',   aa: 'does',   as: 'he',   yes: true,  B: 'leo' },
  { sc: 'ball',   q: 'they like football?',                  qa: 'do',   qs: 'they', b: 'No, they',  aa: 'dont',   as: 'they', yes: false, B: 'leo' },
  { sc: 'lunch',  q: 'she have lunch at school?',            qa: 'does', qs: 'she',  b: 'Yes, she',  aa: 'does',   as: 'she',  yes: true,  B: 'leo' },
  { sc: 'tv',     q: 'they watch TV in the evenings?',       qa: 'do',   qs: 'they', b: 'Yes, they', aa: 'do',     as: 'they', yes: true,  B: 'leo' },
  { sc: 'pizza',  q: 'he eat pizza?',                        qa: 'does', qs: 'he',   b: 'No, he',    aa: 'doesnt', as: 'he',   yes: false, B: 'leo' },
  { sc: 'bed',    q: 'she go to bed late?',                  qa: 'does', qs: 'she',  b: 'No, she',   aa: 'doesnt', as: 'she',  yes: false, B: 'leo' },
  { sc: 'tennis', q: 'you play tennis?',                     qa: 'do',   qs: 'you',  b: 'Yes, I',    aa: 'do',     as: 'I',    yes: true,  B: 'ema' }
];
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------------- sounds (WebAudio synth) ---------------- */
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  type: () => [0, .1, .2].forEach(a => tone(1300, .05, { at: a, vol: .04 })), msg: () => tone(660, .18, { to: 1320, vol: .1 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

/* ---------------- 3D world ---------------- */
let world = null, portraits = {};
try { world = new World($('#gl'), SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portraits = renderPortraits([['mia', CAST.mia(), '#c4b5fd'], ['leo', CAST.leo(), '#99f6e4'], ['ema', CAST.ema(), '#99f6e4']]);
const avatar = (k, letter) => `<span class="av">${portraits[k] ? `<img src="${portraits[k]}" alt="">` : ''}<b>${letter}</b></span>`;

/* ---------------- build task slides ---------------- */
const finalSec = $('.s-final');
D.forEach((d, i) => {
  const s = document.createElement('section'); s.className = 's-task'; s.dataset.scene = d.sc; s.dataset.cam = 'task'; s.dataset.i = i;
  s.innerHTML = `<div class="hud"><span class="badge">${i + 1} / 8</span><span class="instr glass">Fill in&nbsp;<i>do</i>,&nbsp;<i class="o">does</i>,&nbsp;<i>don’t</i>&nbsp;or&nbsp;<i class="o">doesn’t</i></span></div>
    <div class="chat glass" data-prevent-swipe>
      <div class="row a">${avatar('mia', 'A')}<div class="bub"><span class="gap" data-k="q"></span> ${d.q}</div></div>
      <div class="row b hidden">${avatar(d.B, 'B')}<div class="bub">${d.b} <span class="gap" data-k="a"></span>.<span class="mark ${d.yes ? 'y' : 'n'}">${d.yes ? TICK : CROSS}</span></div><div class="typing"><i></i><i></i><i></i></div></div>
    </div>
    <div class="tray glass" data-prevent-swipe>${['do', 'does', 'dont', 'doesnt'].map(w => `<span class="chip f${FAM[w]}" data-w="${w}">${W[w]}</span>`).join('')}</div>
    <div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec);
});
$('.flist').innerHTML = D.map((d, i) => `<div class="fi"><em>${i + 1}</em><span class="f${FAM[d.qa]}"><b>${cap(W[d.qa])}</b></span> ${d.q}<br>— ${d.b} <span class="f${FAM[d.aa]}"><b>${W[d.aa]}</b></span>.</div>`).join('');

/* ---------------- drag & drop (screen-space ghost, works with reveal's scaling) ---------------- */
let dragging = false;
function drag(e, src, targets, done) {
  e.preventDefault(); e.stopPropagation();
  const r = src.getBoundingClientRect(), gh = src.cloneNode(true); gh.id = 'ghost'; gh.classList.remove('lifted', 'shake');
  const scale = Reveal.getScale ? Reveal.getScale() : 1;
  Object.assign(gh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick(); dragging = true;
  const sx = e.clientX, sy = e.clientY, id = e.pointerId; let moved = false, over = null;
  const rects = targets.map(t => t.getBoundingClientRect());
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.hypot(dx, dy) > 8) moved = true;
    gh.style.translate = `${dx}px ${dy}px`; gh.style.rotate = `${Math.max(-8, Math.min(8, dx / 30))}deg`;
    const k = rects.findIndex(b => ev.clientX > b.left - 60 && ev.clientX < b.right + 60 && ev.clientY > b.top - 60 && ev.clientY < b.bottom + 60);
    const n = k < 0 ? null : targets[k]; if (n !== over) { over && over.classList.remove('hot'); over = n; over && over.classList.add('hot'); } };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    dragging = false; over && over.classList.remove('hot'); done(over, gh, moved); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(); const cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  const tx = (cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2), ty = (cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2);
  if (!gsap) { cb(); return; } gsap.to(gh, { translate: `${tx}px ${ty}px`, rotate: '0deg', duration: .32, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.remove(); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', rotate: '0deg', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

/* ---------------- rule slide: sort pronouns into Do / Does ---------------- */
const rule = $('.s-rule'), panels = $$('.rpanel', rule), pool = $('.pool', rule);
const PR = [['I', 'do'], ['you', 'do'], ['he', 'does'], ['she', 'does'], ['it', 'does'], ['we', 'do'], ['they', 'do']];
function buildPool() { pool.innerHTML = PR.map(([p, f]) => `<span class="pr" data-f="${f}">${p}</span>`).join(''); $$('.slots', rule).forEach(s => s.innerHTML = ''); $$('.form', rule).forEach(f => f.style.display = '');
  $$('.pr', pool).forEach(p => p.addEventListener('pointerdown', e => { if (p.classList.contains('lifted')) return;
    drag(e, p, panels, (over, gh, moved) => { const right = panels.find(x => x.dataset.f === p.dataset.f);
      if (!moved) return sortInto(p, right, gh);
      if (!over) return flyHome(gh, p);
      if (over === right) return sortInto(p, right, gh);
      SFX.wrong(); again(over, 'no'); flyHome(gh, p); toast(rule, p.dataset.f === 'does' ? 'he / she / it → Does' : 'I / you / we / they → Do'); }); })); }
function sortInto(p, panel, gh) { const n = document.createElement('span'); n.className = 'pr'; n.textContent = p.textContent; n.style.visibility = 'hidden'; $('.slots', panel).appendChild(n);
  flyTo(gh, n, () => { gh.remove(); n.style.visibility = ''; p.remove(); SFX.drop(); gsap && gsap.from(n, { scale: 1.5, duration: .35, ease: 'back.out(3)' });
    S() && S().sorted && S().sorted(panel.dataset.f); if (!$('.pr', pool)) ruleDone(); }); }
function ruleDone() { SFX.right(); $$('.form', rule).forEach(f => { f.style.display = 'flex'; gsap && gsap.from(f.children, { y: 20, opacity: 0, stagger: .12, duration: .4 }); });
  S() && S().allSorted && S().allSorted(); glowNext(); }
function autoSort() { const p = $('.pr', pool); if (!p) return false; const r = p.getBoundingClientRect(); const gh = p.cloneNode(true); gh.id = 'ghost';
  const sc = Reveal.getScale(); Object.assign(gh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width / sc + 'px', height: r.height / sc + 'px', transform: `scale(${sc})`, transformOrigin: '0 0' }); document.body.appendChild(gh);
  p.classList.add('lifted'); sortInto(p, panels.find(x => x.dataset.f === p.dataset.f), gh); return true; }
buildPool();

/* ---------------- task logic ---------------- */
const st = D.map(() => ({ q: false, a: false, mq: false, ma: false }));
const S = () => world && world.cur;
function toast(sec, text, info) { const t = $('.toast', sec) || (() => { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = '<span></span>'; d.style.cssText = 'left:0;right:0;width:auto;top:650px'; sec.appendChild(d); return d; })();
  $('span', t).textContent = text; t.classList.toggle('info', !!info); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
function hintFor(d, isQ, c) { const want = isQ ? d.qa : d.aa, neg = w => w.endsWith('nt');
  if (isQ && neg(c)) return 'В вопросе — Do или Does';
  if (FAM[c] !== FAM[want]) return `${isQ ? d.qs : d.as} → ${FAM[want]}`;
  if (!isQ && neg(c) !== neg(want)) return d.yes ? 'Yes → без not' : 'No → нужно n’t';
  return ''; }
function fillGap(g, w, isQ) { g.textContent = isQ ? cap(W[w]) : W[w]; g.className = `gap fill f${FAM[w]}`; }
function activeGap(sec) { const i = +sec.dataset.i, s = st[i]; if (!s.q) return $('.gap[data-k="q"]', sec); const rb = $('.row.b', sec);
  return !s.a && !rb.classList.contains('hidden') && !rb.classList.contains('typing-on') ? $('.gap[data-k="a"]', sec) : null; }
$$('.s-task').forEach(sec => {
  const i = +sec.dataset.i, d = D[i];
  $$('.tray .chip', sec).forEach(chip => chip.addEventListener('pointerdown', e => {
    const g = activeGap(sec); if (!g || sec._busy || chip.classList.contains('lifted')) return;
    drag(e, chip, [g], (over, gh, moved) => { if (!moved || over) place(sec, g, chip, gh); else flyHome(gh, chip); });
  }));
});
function place(sec, g, chip, gh) {
  const i = +sec.dataset.i, d = D[i], isQ = g.dataset.k === 'q', want = isQ ? d.qa : d.aa, w = chip.dataset.w; sec._busy = true;
  flyTo(gh, g, () => {
    if (w === want) { gh.remove(); chip.classList.remove('lifted'); fillGap(g, w, isQ); SFX.right(); gsap && gsap.from(g, { scale: 1.6, duration: .45, ease: 'back.out(3)' });
      const r = g.getBoundingClientRect(); boom({ particleCount: 30, spread: 55, startVelocity: 24, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }, colors: [FAM[w] === 'do' ? '#3b82f6' : '#f97316', '#facc15', '#ffffff'] });
      if (isQ) { st[i].q = true; S() && S().talk && S().talk('A', 1.4); showB(sec, true); }
      else { st[i].a = true; finish(sec, true); }
    } else {
      if (isQ) st[i].mq = true; else st[i].ma = true; SFX.wrong(); again(g, 'no'); setTimeout(() => g.classList.remove('no'), 600); again(chip, 'shake'); flyHome(gh, chip);
      toast(sec, hintFor(d, isQ, w)); S() && S().wrong && S().wrong(); sec._busy = false;
    } });
}
function showB(sec, anim) { const rb = $('.row.b', sec), ga = $('.gap[data-k="a"]', sec); $('.gap[data-k="q"]', sec).classList.remove('act');
  rb.classList.remove('hidden'); if (!anim) { sec._busy = false; return; }
  rb.classList.add('typing-on'); SFX.type(); gsap && gsap.from($('.typing', rb), { scale: .4, opacity: 0, duration: .3, transformOrigin: '100% 100%' });
  setTimeout(() => { rb.classList.remove('typing-on'); SFX.msg(); gsap && gsap.from($('.bub', rb), { scale: .5, opacity: 0, duration: .45, ease: 'back.out(2)', transformOrigin: '100% 100%' });
    S() && S().talk && S().talk('B', 1.3); ga.classList.add('act'); sec._busy = false; }, 1100); }
function finish(sec, anim) { const i = +sec.dataset.i, d = D[i], mk = $('.mark', sec); $('.gap[data-k="a"]', sec).classList.remove('act'); $('.tray', sec).classList.add('done'); sec._busy = false;
  if (!anim) { if (gsap) gsap.set(mk, { opacity: 1, scale: 1 }); return; }
  gsap && gsap.fromTo(mk, { opacity: 0, scale: 2.5, rotate: -30 }, { opacity: 1, scale: 1, rotate: 0, duration: .5, ease: 'back.out(2.5)', delay: .2 });
  S() && S().react && S().react(d.yes); setTimeout(() => { boom({ particleCount: 110, spread: 90, origin: { x: .66, y: .45 } }); }, 500); glowNext(); }
function enterTask(sec) { const i = +sec.dataset.i, s = st[i], d = D[i]; sec._busy = false;
  const gq = $('.gap[data-k="q"]', sec), ga = $('.gap[data-k="a"]', sec), rb = $('.row.b', sec);
  if (s.q) fillGap(gq, d.qa, true); else { gq.className = 'gap act'; gq.textContent = ''; }
  rb.className = 'row b' + (s.q ? '' : ' hidden');
  if (s.a) { fillGap(ga, d.aa, false); finish(sec, false); } else { ga.className = 'gap' + (s.q ? ' act' : ''); ga.textContent = ''; $('.tray', sec).classList.remove('done'); gsap && gsap.set($('.mark', sec), { opacity: 0, scale: 0 }); }
  if (!s.q && gsap) { gsap.fromTo($('.row.a', sec), { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'back.out(1.6)', delay: .3 }); gsap.fromTo($$('.tray .chip', sec), { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .07, ease: 'back.out(2)', delay: .5 });
    setTimeout(() => S() && S().talk && S().talk('A', 1.6), 600); } }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const score = () => st.reduce((n, s) => n + (s.q && !s.mq ? 1 : 0) + (s.a && !s.ma ? 1 : 0), 0);
function resetAll() { st.forEach(s => { s.q = s.a = s.mq = s.ma = false; }); buildPool(); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow');
  clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam);
    /* build the next scene in the background, one at a time, so the next slide is ready */
    const nx = sec.nextElementSibling; if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
  if (sec.classList.contains('s-task')) enterTask(sec);
  if (sec.classList.contains('s-final')) { $('.sn', sec).textContent = score(); gsap && gsap.from($$('.fi', sec), { y: 30, opacity: 0, stagger: .07, duration: .45, delay: .4 });
    setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .7, y: .3 } }); }, 900); }
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', autoAnimateDuration: .9, touch: true, navigationMode: 'linear', viewDistance: 3, pdfMaxPagesPerSlide: 1 }).then(() => {
  onSlide(Reveal.getCurrentSlide());
  Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
/* Next on the rule slide first finishes the sorting, one word per press */
Reveal.addKeyBinding({ keyCode: 39, key: '→', description: 'next' }, () => nextPressed());
function nextPressed() { if (Reveal.getCurrentSlide() === rule && autoSort()) return; Reveal.next(); }
document.addEventListener('click', e => { if (e.target.closest('.navigate-right') && Reveal.getCurrentSlide() === rule && $('.pr', pool)) { e.stopPropagation(); e.preventDefault(); autoSort(); } }, true);
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { resetAll(); Reveal.slide(1); });
window.__deck = { Reveal, world, st, D };

/* ---------------- Apple Pencil: red dot + red ink; fingers never draw; pencil on a chip drags it ---------------- */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'); let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT;
function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; ig.setTransform(d, 0, 0, d, 0, 0); redraw(); }
function redraw() { ig.clearRect(0, 0, innerWidth, innerHeight); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = ig.fillStyle = '#e5232b';
  strokes.forEach(s => { for (let i = 1; i < s.length; i++) { ig.lineWidth = s[i].w; ig.beginPath(); ig.moveTo(s[i - 1].x, s[i - 1].y); ig.lineTo(s[i].x, s[i].y); ig.stroke(); } }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; redraw(); }
addEventListener('resize', sizeInk); sizeInk();
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'pen' || e.target.closest('.chip,.pr,button,.controls')) return; pid = e.pointerId; len = 0; cur = [{ x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }]; strokes.push(cur); }, true);
document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dotT); dotT = setTimeout(() => dot.classList.remove('show'), 3000); }
  if (e.pointerId !== pid || !cur) return; const p = { x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }, l = cur[cur.length - 1]; len += Math.hypot(p.x - l.x, p.y - l.y); cur.push(p); redraw(); }, true);
const penUp = e => { if (e.pointerId !== pid) return; pid = null; if (len < 10) { strokes.pop(); redraw(); } else { eat = true; setTimeout(() => eat = false, 60); } cur = null; };
document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
clr.addEventListener('click', clearInk);
/* a stylus stroke must never be read as a swipe by reveal.js */
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest('.chip,.pr,button,.controls')) e.stopPropagation(); }, { capture: true, passive: true }));
