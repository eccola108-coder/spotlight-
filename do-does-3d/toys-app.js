/* Spotlight 4, workbook Module 4 ex. 3 — "Whose toys are these?" — 3D dialogue deck.
   reveal.js (slides) + three.js (Billy's and Tanya's rooms, rigged kids, toys) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { TOY_SCENES, TOYS, renderToys } from './toys-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the exercise, in the book's order ---------------- */
const Q = [
  { toy: 'basketball', q: 'Whose ball is this?', ok: 'Billy’s', o: ['Billy’s', 'Tanya’s', 'Billy'], ex: true },
  { toy: 'redplane', q: 'Whose plane is this?', ok: 'Tanya’s', o: ['Billy’s', 'Tanya', 'Tanya’s'] },
  { toy: 'pinkhorse', q: 'Whose rocking horse is this?', ok: 'Tanya’s', o: ['Tanya’s', 'Billy’s', 'Tanya'] },
  { toy: 'football', q: 'Whose ball is this?', ok: 'Tanya’s', o: ['Tanya', 'Tanya’s', 'Billy’s'] },
  { toy: 'redtrain', q: 'Whose train is this?', ok: 'Billy’s', o: ['Billy', 'Tanya’s', 'Billy’s'] },
  { toy: 'greyjet', q: 'Whose plane is this?', ok: 'Billy’s', o: ['Billy’s', 'Billy', 'Tanya’s'] }
];
const TURN = ['bluetrain', 'whitehorse', 'football', 'greyjet', 'redtrain', 'pinkhorse', 'redplane', 'basketball'];
const NAME = { billy: 'Billy', tanya: 'Tanya' };
const OWN = k => NAME[TOYS[k].owner] + '’s';
const chipCls = w => w.startsWith('Billy') ? 'fdo' : 'fpink';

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
  pop: () => tone(500, .12, { to: 1200, vol: .1 }),
  bounce: () => tone(160, .14, { to: 90, vol: .16, type: 'triangle' }),
  kick: () => { tone(120, .12, { to: 60, vol: .2, type: 'square' }); tone(900, .08, { at: .02, vol: .04 }); },
  whistle: () => { [[880, 0], [660, .45]].forEach(([f, t]) => tone(f, .4, { at: t, vol: .07, type: 'sawtooth', to: f * 1.02 })); for (let i = 0; i < 8; i++) tone(rndf(90, 130), .08, { at: .9 + i * .25, vol: .08, type: 'square' }); },
  hum: () => tone(110, 2.0, { to: 140, vol: .05, type: 'sawtooth' }),
  creak: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 300 : 260, .25, { at: i * .45, vol: .04, type: 'triangle', to: i % 2 ? 240 : 320 }); },
  buzz: () => tone(170, 3.2, { to: 210, vol: .05, type: 'sawtooth' }),
  jet: () => tone(300, 2.2, { to: 1600, vol: .05, type: 'sawtooth' }),
  yay: () => [784, 988, 1175].forEach((f, i) => tone(f, .25, { at: i * .09, vol: .08 })), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world, avatars and toy pictures rendered from the 3D models ---------------- */
let world = null, portraits = {}, pics = {};
try { world = new World($('#gl'), TOY_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) { portraits = renderPortraits(['max', 'mia', 'billy', 'tanya'].map(k => [k, CAST[k](), '#c4b5fd'])); pics = renderToys(Object.keys(TOYS)); }
const av = (k, letter) => `<span class="av">${portraits[k] ? `<img src="${portraits[k]}" alt="">` : ''}${letter ? `<b>${letter}</b>` : ''}</span>`;
const pic = (k, cls = 'toy') => pics[k] ? `<img class="${cls}" src="${pics[k]}" alt="">` : `<span class="${cls} ph">🧸</span>`;
const S = () => world && world.cur;
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html, info) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.toggle('info', !!info); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };
let camTimer = null;
function view(cam, act, arg, delay) { if (!world) return; const changed = world._cam !== cam; world.show('rooms', cam); world._cam = cam; clearTimeout(camTimer);
  if (cam.startsWith('c_')) S() && S().react('prep', cam.slice(2));
  $$('section.present .look button').forEach(b => b.classList.toggle('on', b.dataset.c === cam));
  if (act) camTimer = setTimeout(() => S() && S().react(act, arg), delay ?? (changed ? 1300 : 100)); }
const LOOK = `<div class="look" data-prevent-swipe><button data-c="billy">👦 Billy’s room</button><button data-c="overview" class="on">🏠 Both rooms</button><button data-c="tanya">👧 Tanya’s room</button></div>`;

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ ok: false, miss: false }));
{ const s = document.createElement('section'); s.className = 's-intro'; s.dataset.scene = 'rooms'; s.dataset.cam = 'overview';
  s.innerHTML = `<div class="bar glass intro" data-prevent-swipe><h2>Whose? — <span>Чей? Чья? Чьё?</span></h2>
    <div class="rules"><div class="rc">❓ <b>Whose</b> ball is this?<small>Чей это мяч?</small></div><div class="rc">✅ It’s <b>Billy<u>’s</u></b>.<small>Это мяч Билли.</small></div>
    <div class="rc">✏️ <b>’s</b> = «чей»<small>Billy<u>’s</u> train · Tanya<u>’s</u> plane</small></div></div>
    <div class="kids">${av('billy')}<b>Billy</b>${av('tanya')}<b>Tanya</b><span>🔎 Рассмотри их комнаты — игрушки похожи!</span></div></div>${LOOK}`;
  finalSec.parentNode.insertBefore(s, finalSec); }
Q.forEach((d, i) => { const s = document.createElement('section'); s.className = 's-q'; s.dataset.scene = 'rooms'; s.dataset.cam = 'overview'; s.dataset.i = i;
  s.innerHTML = `<div class="bar glass" data-prevent-swipe><div class="dlg"><div class="lbl"><span class="badge">${i + 1} / 6</span>${d.ex ? '<span class="exm">пример</span>' : ''} Чья это игрушка? Найди её в комнатах 🔎</div>
      <div class="row a">${av('max', 'A')}<div class="bub">${d.q}${pic(d.toy)}</div></div>
      <div class="row b">${av('mia', 'B')}<div class="bub">It’s <span class="gp cur">?</span>.</div></div></div>
    <div class="opts">${d.o.map(w => `<span class="chip ${chipCls(w)}" data-w="${w}">${w}</span>`).join('')}</div></div>${LOOK}<div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); });
{ const s = document.createElement('section'); s.className = 's-turn'; s.dataset.scene = 'rooms'; s.dataset.cam = 'overview';
  s.innerHTML = `<div class="bar glass" data-prevent-swipe><div class="dlg"><div class="lbl"><span class="badge">🗣</span> Your turn! Выбери игрушку и разыграй диалог</div>
      <div class="row a">${av('max', 'A')}<div class="bub tq">Whose … is this?</div></div>
      <div class="row b">${av('mia', 'B')}<div class="bub ta"><button class="check" disabled>👆 Сначала выбери игрушку</button></div></div></div>
    <div class="grid">${TURN.map(k => `<span class="tcard" data-k="${k}">${pic(k, 'tp')}</span>`).join('')}</div></div>${LOOK}`;
  finalSec.parentNode.insertBefore(s, finalSec); }

/* ---------------- look into a room ---------------- */
$$('.look button').forEach(b => b.addEventListener('click', () => { SFX.tap(); view(b.dataset.c); }));

/* ---------------- drag helpers (forgiving taps, scaled slides) ---------------- */
function dragTo(e, src, targets, onDrop) {
  e.preventDefault(); e.stopPropagation();
  const r = src.getBoundingClientRect(), gh = src.cloneNode(true); gh.id = 'ghost'; gh.classList.remove('lifted', 'shake', 'sel');
  const scale = Reveal.getScale ? Reveal.getScale() : 1;
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick();
  const sx = e.clientX, sy = e.clientY, id = e.pointerId, t0 = performance.now(); let maxD = 0, over = null; const rects = targets.map(t => t.getBoundingClientRect());
  const near = (x, y) => { let best = -1, bd = 1e9; rects.forEach((b, k) => { const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = k; } }); return best >= 0 && bd < 90 ? targets[best] : null; };
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; maxD = Math.max(maxD, Math.hypot(dx, dy));
    gh.style.translate = `${dx}px ${dy}px`; gh.style.rotate = `${Math.max(-5, Math.min(5, dx / 40))}deg`;
    const n = maxD > 24 ? near(ev.clientX, ev.clientY) : null; if (n !== over) { if (over) over.classList.remove('hot'); over = n; if (over) over.classList.add('hot'); } };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (over) over.classList.remove('hot');
    const dist = Math.hypot(ev.clientX - sx, ev.clientY - sy), tap = maxD < 24 || (performance.now() - t0 < 300 && dist < 45);
    if (tap) { gh.style.display = 'none'; gh.parentNode && gh.parentNode.removeChild(gh); src.classList.remove('lifted'); onDrop(null, null, false, ev); return; }
    onDrop(over || near(ev.clientX, ev.clientY), gh, true, ev); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function ghostFor(src) { const r = src.getBoundingClientRect(), gh = src.cloneNode(true), scale = Reveal.getScale ? Reveal.getScale() : 1; gh.id = 'ghost'; gh.classList.remove('lifted', 'shake', 'sel');
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' }); document.body.appendChild(gh); return gh; }
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(); const cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  const tx = (cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2), ty = (cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2);
  if (!gsap) { cb(); return; } gsap.to(gh, { translate: `${tx}px ${ty}px`, rotate: '0deg', duration: .34, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.style.display = 'none'; gh.parentNode && gh.parentNode.removeChild(gh); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', rotate: '0deg', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }

/* ---------------- question slides ---------------- */
$$('.s-q').forEach(sec => { const i = +sec.dataset.i, d = Q[i];
  const place = (chip, gh) => { const gap = $('.gp', sec), w = chip.dataset.w;
    flyTo(gh, gap, () => {
      if (w === d.ok) { st[i].ok = true; gh.style.display = 'none'; gh.parentNode && gh.parentNode.removeChild(gh); chip.classList.remove('lifted'); chip.classList.add('right'); $('.opts', sec).classList.add('done');
        gap.className = 'gp ok'; gap.textContent = w; SFX.right(); SFX.msg(); gsap && gsap.from(gap, { scale: .4, opacity: 0, duration: .45, ease: 'back.out(2.4)' }); boomAt(gap);
        view('c_' + d.toy, d.toy, null, 1300); setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .5, y: .6 } }), 1500); glowNext();
      } else { st[i].miss = true; SFX.wrong(); again(gap, 'no'); setTimeout(() => gap.classList.remove('no'), 600); again(chip, 'shake'); flyHome(gh, chip);
        if (!w.includes('’')) toast(sec, `Чей? → нужно <b>’s</b>: <b>${w}’s</b>`);
        else { const who = w.startsWith('Billy') ? 'billy' : 'tanya'; S() && S().no(who); toast(sec, `${NAME[who]} говорит: «No, it isn’t mine!» Посмотри в комнатах ещё раз 🔎`); } } }); };
  $$('.opts .chip', sec).forEach(chip => chip.addEventListener('pointerdown', e => { if (st[i].ok || chip.classList.contains('lifted')) return;
    dragTo(e, chip, [$('.gp', sec)], (over, gh, moved, ev) => { if (!moved) { place(chip, ghostFor(chip)); return; }
      if (over || ev.clientX < $('.opts', sec).getBoundingClientRect().left) place(chip, gh); else flyHome(gh, chip); }); }));
});
function enterQ(sec) { const i = +sec.dataset.i, d = Q[i], gap = $('.gp', sec);
  if (st[i].ok) { gap.className = 'gp ok'; gap.textContent = d.ok; } else { gap.className = 'gp cur'; gap.textContent = '?'; }
  $$('.opts .chip', sec).forEach(c => c.classList.toggle('right', st[i].ok && c.dataset.w === d.ok)); $('.opts', sec).classList.toggle('done', st[i].ok);
  if (!st[i].ok && gsap) { gsap.fromTo($$('.opts .chip', sec), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .4, stagger: .08, ease: 'back.out(2)', delay: .4, clearProps: 'opacity,transform' });
    gsap.fromTo($('.row.a .toy', sec), { scale: .3, rotate: -20 }, { scale: 1, rotate: 0, duration: .6, ease: 'back.out(2.2)', delay: .3 }); } }

/* ---------------- your turn: pick a toy, ask, answer, check ---------------- */
{ const sec = $('.s-turn'); let cur = null;
  $$('.tcard', sec).forEach(c => c.addEventListener('click', () => { cur = c.dataset.k; SFX.tap(); $$('.tcard', sec).forEach(x => x.classList.toggle('on', x === c));
    $('.tq', sec).innerHTML = `Whose ${TOYS[cur].name} is this?${pic(cur)}`; const b = $('.check', sec); b.disabled = false; b.textContent = '🗣 Скажи ответ — потом нажми, проверь!'; b.classList.remove('done');
    gsap && gsap.from($('.tq', sec), { scale: .85, opacity: .3, duration: .35, ease: 'back.out(2)' }); view('c_' + cur, 'look', cur); }));
  $('.check', sec).addEventListener('click', () => { if (!cur) return; const b = $('.check', sec); b.innerHTML = `It’s <b>${OWN(cur)}</b>.`; b.classList.add('done'); SFX.right(); boomAt(b); S() && S().react(cur);
    $(`.tcard[data-k="${cur}"]`, sec).classList.add('seen'); }); }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.ok && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = Q.map((d, i) => `<div class="ac"><em>${i + 1}</em>${pic(d.toy, 'tp')}<span>It’s ${d.ok}.</span></div>`).join('');
  gsap && gsap.from($$('.ac', sec), { y: 30, opacity: 0, stagger: .08, duration: .45, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .5, y: .35 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk(); clearTimeout(camTimer);
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam); world._cam = sec.dataset.cam; }
  $$('.look button', sec).forEach(b => b.classList.toggle('on', b.dataset.c === sec.dataset.cam));
  if (sec.classList.contains('s-q')) enterQ(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.ok = s.miss = false; }); Reveal.slide(2); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.chip,.tcard,.look,.check,button,.controls', world });
