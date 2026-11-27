/* What is there in the shop? (Spotlight workbook ex. 8) — a lot of / isn't much / aren't many / isn't any / aren't any */
import Reveal from 'reveal';
import { World } from './world.js';
import { STOCK_SCENES } from './stock-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the exercise ---------------- */
const MARK = { 3: '✓✓✓', 1: '✓', 0: '✗' };
const D = [
  { w: 'biscuits', key: 'biscuits', lv: 1, c: 1, ex: 1 }, { w: 'butter', key: 'butter', lv: 3, c: 0, ex: 1 }, { w: 'tea', key: 'tea', lv: 0, c: 0, ex: 1 },
  { w: 'potatoes', key: 'potatoes', lv: 3, c: 1 }, { w: 'lemons', key: 'lemons', lv: 1, c: 1 }, { w: 'tomatoes', key: 'tomatoes', lv: 0, c: 1 },
  { w: 'olive oil', key: 'oil', lv: 0, c: 0 }, { w: 'salt', key: 'salt', lv: 1, c: 0 }, { w: 'flour', key: 'flour', lv: 3, c: 0 }, { w: 'beans', key: 'beans', lv: 1, c: 1 }
];
const OPTS = [['is a lot of', 3, 0], ['are a lot of', 3, 1], ['isn’t much', 1, 0], ['aren’t many', 1, 1], ['isn’t any', 0, 0], ['aren’t any', 0, 1]];
const answer = d => OPTS.find(o => o[1] === d.lv && o[2] === d.c)[0];
const LV = { 3: 'lot', 1: 'few', 0: 'none' };

/* ---------------- sounds ---------------- */
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })),
  wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  rain: () => { for (let i = 0; i < 9; i++) tone(500 + Math.random() * 300, .08, { at: .4 + i * .1, vol: .05, to: 200 }); tone(180, .3, { at: 1.5, to: 90, vol: .2 }); tone(900, .4, { at: 1.55, to: 1400, vol: .06 }); },
  sigh: () => tone(500, .9, { to: 220, vol: .06, at: 1.8 }), creak: () => { tone(160, .4, { at: .5, to: 120, type: 'sawtooth', vol: .03 }); for (let i = 0; i < 8; i++) tone(2200, .03, { at: 1.3 + i * .06, vol: .025 }); },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

let world = null, portrait = '';
try { world = new World($('#gl'), STOCK_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portrait = renderPortraits([['s', CAST.saleswoman(), '#fbcfe8']]).s || '';
const S = () => world && world.cur;
$$('.sw').forEach(e => e.innerHTML = portrait ? `<img src="${portrait}" alt="">` : '');

/* ---------------- task slides ---------------- */
const st = D.map(d => ({ ok: !!d.ex, miss: false }));
const finalSec = $('.s-final');
D.forEach((d, i) => {
  const s = document.createElement('section'); s.className = 's-task'; s.dataset.scene = 'shop'; s.dataset.cam = 'task'; s.dataset.i = i;
  s.innerHTML = `<div class="hud"><span class="badge">${i + 1} / 10</span><span class="instr glass">${d.ex ? 'Example' : 'Сколько этого в магазине?'}</span></div>
    <div class="item glass"><span class="nm">${i + 1}. ${d.w}</span><span class="mk m-${LV[d.lv]}">${MARK[d.lv]}</span></div>
    <div class="sent glass" data-prevent-swipe>There <span class="gap"></span> ${d.w}.</div>
    <div class="opts" data-prevent-swipe>${OPTS.map(o => `<span class="chip q-${LV[o[1]]}" data-v="${o[0]}">${o[0]}</span>`).join('')}</div>
    <div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec);
});

function toast(sec, text) { const t = $('.toast', sec); $('span', t).textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); }
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
function fill(sec, d) { const g = $('.gap', sec), a = answer(d); g.textContent = a; g.className = `gap fill q-${LV[d.lv]}`; $$('.opts .chip', sec).forEach(c => c.classList.add(c.dataset.v === a ? 'won' : 'gone')); }
function react(d) { S() && S().act && S().act(d.key, d.lv); d.lv === 3 ? SFX.rain() : d.lv === 1 ? SFX.sigh() : SFX.creak(); }

/* tap or drag a phrase into the gap */
let dragging = false;
function drag(e, src, target, done) { e.preventDefault(); e.stopPropagation(); const r = src.getBoundingClientRect(), gh = src.cloneNode(true), sc = Reveal.getScale(); gh.id = 'ghost';
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / sc + 'px', height: r.height / sc + 'px', transform: `scale(${sc})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick(); dragging = true; const sx = e.clientX, sy = e.clientY, id = e.pointerId; let moved = false;
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.hypot(dx, dy) > 8) moved = true; gh.style.translate = `${dx}px ${dy}px`; };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); dragging = false;
    const b = target.getBoundingClientRect(), over = ev.clientX > b.left - 80 && ev.clientX < b.right + 80 && ev.clientY > b.top - 80 && ev.clientY < b.bottom + 80; done(!moved || over, gh); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); }
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(), cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  if (!gsap) return cb(); gsap.to(gh, { translate: `${(cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2)}px ${(cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2)}px`, duration: .3, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.remove(); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }
$$('.s-task').forEach(sec => { const i = +sec.dataset.i, d = D[i];
  $$('.opts .chip', sec).forEach(ch => ch.addEventListener('pointerdown', e => { if (st[i].ok || sec._busy) return; const g = $('.gap', sec);
    drag(e, ch, g, (hit, gh) => { if (!hit) return flyHome(gh, ch); sec._busy = true; flyTo(gh, g, () => {
      const v = ch.dataset.v, o = OPTS.find(x => x[0] === v);
      if (v === answer(d)) { gh.remove(); ch.classList.remove('lifted'); st[i].ok = true; fill(sec, d); SFX.right(); gsap && gsap.from(g, { scale: 1.6, duration: .45, ease: 'back.out(3)' }); react(d);
        setTimeout(() => boom({ particleCount: 70, spread: 80, origin: { x: .68, y: .45 } }), 1200); glowNext(); }
      else { st[i].miss = true; SFX.wrong(); again(g, 'no'); again(ch, 'shake'); flyHome(gh, ch); S() && S().wrong && S().wrong();
        toast(sec, o[1] !== d.lv ? `${MARK[d.lv]} → ${d.lv === 3 ? 'a lot of' : d.lv === 1 ? 'much / many' : 'any'}` : d.c ? `${d.w} — можно посчитать (много штук) → are / aren’t` : `${d.w} — нельзя посчитать → is / isn’t`); }
      sec._busy = false; }); }); })); });
function enterTask(sec) { const i = +sec.dataset.i, d = D[i], g = $('.gap', sec);
  if (st[i].ok) { fill(sec, d); if (d.ex) setTimeout(() => react(d), 900); else S() && S().stock(d.key, d.lv); }
  else { g.textContent = ''; g.className = 'gap act'; $$('.opts .chip', sec).forEach(c => c.classList.remove('won', 'gone', 'lifted')); S() && S().stock(d.key, d.lv);
    gsap && gsap.fromTo($$('.opts .chip', sec), { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: .05, duration: .35, delay: .4, ease: 'back.out(2)' }); }
  gsap && gsap.fromTo($('.item', sec), { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .5, ease: 'back.out(2)', delay: .2 }); }
const score = () => st.filter((s, i) => !D[i].ex && s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.flist', sec).innerHTML = D.map((d, i) => `<div class="fi"><em>${i + 1}</em>There <b class="q-${LV[d.lv]}">${answer(d)}</b> ${d.w}. <span class="mk m-${LV[d.lv]}">${MARK[d.lv]}</span></div>`).join('');
  gsap && gsap.from($$('.fi', sec), { x: -30, opacity: 0, stagger: .06, duration: .4, delay: .3 }); setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .7, y: .3 } }); }, 900); }

/* ---------------- reveal ---------------- */
const rule = $('.s-rule');
function onSlide(sec) { $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec === rule && gsap) gsap.fromTo($$('.lrow', rule), { x: -40, opacity: 0 }, { x: 0, opacity: 1, stagger: .18, duration: .5, delay: .3, ease: 'back.out(1.6)' });
  if (sec.classList.contains('s-task')) enterTask(sec); if (sec.classList.contains('s-final')) enterFinal(sec); }
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0); });
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach((s, i) => { s.ok = !!D[i].ex; s.miss = false; }); Reveal.slide(2); });
window.__deck = { Reveal, world, st, D, answer };

/* ---------------- Apple Pencil ink ---------------- */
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
