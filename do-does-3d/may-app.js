/* May I …? — Read and match (Spotlight 6b, ex. 1) — 3D interactive deck.
   reveal.js (slides) + three.js (scenes, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { MAY_SCENES } from './may-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the exercise, exactly as in the book ---------------- */
const ANS = { a: 'Not yet. It’s still very hot!', b: 'Yes, the bathroom is next to the bedroom.', c: 'No, you may not. Eat it in the kitchen, please.', d: 'Of course you may. What’s her name?', e: 'Sure, here you are.' };
const Q = [
  { q: 'May I have some more potatoes, please?',           a: 'e', sc: 'dining',  cam: 'potatoes', B: 'mum', hint: 'Тебе что-то дают → «Here you are»' },
  { q: 'May I ask my friend to come for dinner, please?',  a: 'd', sc: 'dining',  cam: 'friend',   B: 'mum', hint: 'Friend → мама спрашивает, как её зовут' },
  { q: 'May I wash my hands, please?',                     a: 'b', sc: 'hallway', cam: 'task',     B: 'mum', hint: 'Wash hands → где ванная? bathroom' },
  { q: 'May I eat my lunch in the living room, please?',   a: 'c', sc: 'living',  cam: 'task',     B: 'mum', hint: 'В гостиной есть нельзя → «Eat it in the kitchen»' },
  { q: 'May I taste the apple pie, please?',               a: 'a', sc: 'dining',  cam: 'pie',      B: 'mum', hint: 'Пирог только из духовки → «It’s still very hot!»' }
];
const LET = ['a', 'b', 'c', 'd', 'e'];

/* ---------------- sounds (WebAudio synth) ---------------- */
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  msg: () => tone(660, .18, { to: 1320, vol: .1 }), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

/* ---------------- 3D world + chat avatars rendered from the 3D characters ---------------- */
let world = null, portraits = {};
try { world = new World($('#gl'), MAY_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portraits = renderPortraits(['max', 'mum'].map(k => [k, CAST[k](), '#c4b5fd']));
const avatar = (k, letter) => `<span class="av">${portraits[k] ? `<img src="${portraits[k]}" alt="">` : ''}<b>${letter}</b></span>`;

/* ---------------- slides ---------------- */
const st = Q.map(() => ({ ok: false, miss: false }));
const keyHTML = cur => Q.map((q, i) => `<span class="k${i === cur ? ' cur' : ''}" data-i="${i}"><span>${i + 1}</span><span class="kl">${st[i].ok ? q.a : ''}</span></span>`).join('');
const finalSec = $('.s-final');
Q.forEach((d, i) => {
  const s = document.createElement('section'); s.className = 's-task'; s.dataset.scene = d.sc; s.dataset.cam = d.cam || 'task'; s.dataset.i = i;
  s.innerHTML = `<div class="hud"><span class="badge">${i + 1} / 5</span><span class="instr glass">Read and match. Then act out.</span><span class="keyrow"></span></div>
    <div class="chat glass m" data-prevent-swipe>
      <div class="row a">${avatar('max', 'A')}<div class="bub">${d.q}</div></div>
      <div class="row b">${avatar(d.B, 'B')}<div class="bub ans"><span class="slot">?</span></div></div>
    </div>
    <div class="cards glass" data-prevent-swipe>${LET.map(l => `<span class="card" data-l="${l}"><b>${l}</b>${ANS[l]}</span>`).join('')}</div>
    <div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec);
});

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
  const i = +sec.dataset.i;
  $$('.card', sec).forEach(card => card.addEventListener('pointerdown', e => {
    if (st[i].ok || sec._busy || card.classList.contains('lifted') || card.classList.contains('used')) return;
    const slot = $('.slot', sec);
    drag(e, card, [slot], (over, gh, moved) => { if (!moved || over) place(sec, card, gh); else flyHome(gh, card); });
  }));
});
function place(sec, card, gh) {
  const i = +sec.dataset.i, d = Q[i], l = card.dataset.l, slot = $('.slot', sec); sec._busy = true;
  flyTo(gh, slot, () => {
    if (l === d.a) {
      st[i].ok = true; gh.remove(); card.classList.remove('lifted'); card.classList.add('right'); $('.cards', sec).classList.add('done');
      const bub = $('.bub.ans', sec); bub.innerHTML = `<span class="let">${l}</span>${ANS[l]}`; SFX.right(); SFX.msg();
      gsap && gsap.from(bub, { scale: .6, opacity: 0, duration: .45, ease: 'back.out(2)', transformOrigin: '100% 100%' });
      const r = bub.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } });
      S() && S().talk && S().talk('B', 1.6); setTimeout(() => { S() && S().react && S().react(); }, 700);
      $$('.keyrow', sec).forEach(k => { k.innerHTML = keyHTML(i); const kl = $(`.k[data-i="${i}"] .kl`, k); gsap && gsap.from(kl, { scale: 3, opacity: 0, duration: .5, ease: 'back.out(2)' }); });
      setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .66, y: .45 } }), 900); glowNext(); sec._busy = false;
    } else {
      st[i].miss = true; SFX.wrong(); again(slot, 'no'); setTimeout(() => slot.classList.remove('no'), 600); again(card, 'shake'); flyHome(gh, card);
      toast(sec, d.hint); S() && S().wrong && S().wrong(); sec._busy = false;
    } });
}
function enterTask(sec) {
  const i = +sec.dataset.i, d = Q[i]; sec._busy = false;
  $('.keyrow', sec).innerHTML = keyHTML(i);
  const used = new Set(Q.filter((q, k) => k !== i && st[k].ok).map(q => q.a));
  $$('.card', sec).forEach(c => { c.classList.toggle('used', used.has(c.dataset.l)); c.classList.toggle('right', st[i].ok && c.dataset.l === d.a); });
  $('.cards', sec).classList.toggle('done', st[i].ok);
  const bub = $('.bub.ans', sec); bub.innerHTML = st[i].ok ? `<span class="let">${d.a}</span>${ANS[d.a]}` : '<span class="slot">?</span>';
  if (!st[i].ok && gsap) { gsap.fromTo($('.row.a', sec), { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'back.out(1.6)', delay: .3 });
    gsap.fromTo($$('.card', sec), { x: -50, opacity: 0 }, { x: 0, opacity: (k, el) => el.classList.contains('used') ? .35 : 1, duration: .4, stagger: .06, ease: 'back.out(2)', delay: .5, clearProps: 'opacity' });
    setTimeout(() => S() && S().talk && S().talk('A', 1.6), 600); }
}
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const score = () => st.filter(s => s.ok && !s.miss).length;

/* ---------------- final ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.keyrow', sec).innerHTML = Q.map((q, i) => `<span class="k"><span>${i + 1}</span><span>${q.a}</span></span>`).join('');
  $('.flist', sec).innerHTML = Q.map((q, i) => `<div class="fi"><em>${i + 1}</em>${q.q}<br>— <span class="let">${q.a}</span>${ANS[q.a]}</div>`).join('');
  gsap && gsap.from($$('.fi,.keyrow .k', sec), { y: 30, opacity: 0, stagger: .06, duration: .45, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .7, y: .3 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam);
    const nx = sec.nextElementSibling; if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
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
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink; fingers never draw; pencil on a card drags it ---------------- */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'); let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT;
function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; ig.setTransform(d, 0, 0, d, 0, 0); redraw(); }
function redraw() { ig.clearRect(0, 0, innerWidth, innerHeight); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = '#e5232b';
  strokes.forEach(s => { for (let i = 1; i < s.length; i++) { ig.lineWidth = s[i].w; ig.beginPath(); ig.moveTo(s[i - 1].x, s[i - 1].y); ig.lineTo(s[i].x, s[i].y); ig.stroke(); } }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; redraw(); }
addEventListener('resize', sizeInk); sizeInk();
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'pen' || e.target.closest('.card,button,.controls')) return; pid = e.pointerId; len = 0; cur = [{ x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }]; strokes.push(cur); }, true);
document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dotT); dotT = setTimeout(() => dot.classList.remove('show'), 3000); }
  if (e.pointerId !== pid || !cur) return; const p = { x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }, l = cur[cur.length - 1]; len += Math.hypot(p.x - l.x, p.y - l.y); cur.push(p); redraw(); }, true);
const penUp = e => { if (e.pointerId !== pid) return; pid = null; if (len < 10) { strokes.pop(); redraw(); } else { eat = true; setTimeout(() => eat = false, 60); } cur = null; };
document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
clr.addEventListener('click', clearInk);
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest('.card,button,.controls')) e.stopPropagation(); }, { capture: true, passive: true }));
