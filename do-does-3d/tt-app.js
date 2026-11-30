/* Spotlight 4, workbook Module 4 ex. 2 — This is a(n) / That is a(n) — 3D Toy Museum deck.
   reveal.js (slides) + three.js (museum, rigged guide and doll, exhibits) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { TT_SCENES } from './tt-scenes.js';
import { LOW } from './quality.js';
import { initInk } from './ink.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the exercise, in the book's order ---------------- */
const Q = [
  { item: 'doll', noun: 'doll', where: 'near', art: 'a', snd: 'd' },
  { item: 'aeroplane', noun: 'aeroplane', where: 'far', art: 'an', snd: 'eə' },
  { item: 'musicbox', noun: 'musical box', where: 'near', art: 'a', snd: 'm' },
  { item: 'elephant', noun: 'elephant', where: 'far', art: 'an', snd: 'e' },
  { item: 'horse', noun: 'rocking horse', where: 'near', art: 'a', snd: 'r' },
  { item: 'ball', noun: 'ball', where: 'far', art: 'a', snd: 'b' }
];
const W = q => q.where === 'near' ? 'This' : 'That';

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
  bounce: () => tone(160, .14, { to: 90, vol: .16, type: 'triangle' }),
  giggle: () => [1320, 1480, 1320, 1660].forEach((f, i) => tone(f, .09, { at: i * .09, vol: .05 })),
  buzz: () => { tone(150, 3.6, { to: 230, vol: .05, type: 'sawtooth' }); tone(230, 3.9, { at: 3.6, to: 140, vol: .05, type: 'sawtooth' }); tone(300, 7.5, { to: 340, vol: .012, type: 'square' }); },
  musicbox: () => [784, 784, 1175, 1175, 1319, 1319, 1175, 1047, 1047, 988, 988, 880, 880, 784].forEach((f, i) => tone(f * 1.5, .5, { at: i * .32, vol: .06, type: 'sine' })),
  trumpet: () => { tone(220, .7, { to: 440, vol: .09, type: 'sawtooth' }); tone(330, .5, { at: .25, to: 660, vol: .06, type: 'square' }); },
  creak: () => { for (let i = 0; i < 8; i++) tone(i % 2 ? 300 : 260, .25, { at: i * .45, vol: .04, type: 'triangle', to: i % 2 ? 240 : 320 }); }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world ---------------- */
let world = null;
try { world = new World($('#gl'), TT_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
const S = () => world && world.cur;
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, html) { const t = $('.toast', sec); $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3400); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };
let camTimer = null;
function stage(cam, item, where, delay = 300) { if (!world) return; world.show('museum', cam); clearTimeout(camTimer); camTimer = setTimeout(() => S() && S().react('show', { item, where }), delay); }

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'), st = Q.map(() => ({ w: false, a: false, miss: false }));
{ const s = document.createElement('section'); s.className = 's-rule'; s.dataset.scene = 'museum'; s.dataset.cam = 'show';
  s.innerHTML = `<div class="plaque" data-prevent-swipe><h2>📏 Рядом или далеко?</h2>
    <div class="rules">
      <button class="rc demo" data-d="near"><span class="ic">👉</span><b>This is a</b> teddy.<small>рядом — <b>This</b></small></button>
      <button class="rc demo" data-d="far"><span class="ic">👉 · · ·</span><b>That is an</b> orange.<small>далеко — <b>That</b></small></button>
      <div class="rc art"><b>a</b> + согласный звук<small>a doll · a ball</small></div>
      <div class="rc art"><b>an</b> + гласный звук<small>an aeroplane · an elephant</small></div>
    </div><p class="tap">▶ Нажми на This или That — посмотри в музее</p></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); }
Q.forEach((d, i) => { const s = document.createElement('section'); s.className = 's-q'; s.dataset.scene = 'museum'; s.dataset.cam = 'show'; s.dataset.i = i;
  s.innerHTML = `<div class="plaque" data-prevent-swipe><div class="lbl"><span class="badge">${i + 1} / 6</span> Экспонат рядом или далеко? Какое начало: a или an?</div>
    <div class="sent"><span class="gp cur" data-k="w">?</span> is <span class="gp" data-k="a">?</span> ${d.noun}.</div>
    <div class="opts"><div class="grp"><span class="chip fthis" data-k="w" data-v="This">This</span><span class="chip fthat" data-k="w" data-v="That">That</span></div>
      <div class="grp"><span class="chip fgreen" data-k="a" data-v="a">a</span><span class="chip fgreen" data-k="a" data-v="an">an</span></div></div></div><div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(s, finalSec); });

/* ---------------- rule slide demos ---------------- */
$$('.s-rule .demo').forEach(b => b.addEventListener('click', () => { SFX.tap(); $$('.s-rule .demo').forEach(x => x.classList.toggle('on', x === b));
  const near = b.dataset.d === 'near'; stage('show', near ? 'teddy' : 'orange', b.dataset.d, 200); setTimeout(() => S() && S().react('alive'), 2600); }));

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
  if (!gsap) { cb(); return; } gsap.to(gh, { translate: `${tx}px ${ty}px`, rotate: '0deg', duration: .32, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.style.display = 'none'; gh.parentNode && gh.parentNode.removeChild(gh); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', rotate: '0deg', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }
const drop = gh => { gh.style.display = 'none'; gh.parentNode && gh.parentNode.removeChild(gh); };

/* ---------------- question slides: two gaps — This/That and a/an ---------------- */
$$('.s-q').forEach(sec => { const i = +sec.dataset.i, d = Q[i];
  const place = (chip, gh) => { const k = chip.dataset.k, v = chip.dataset.v, gap = $(`.gp[data-k="${k}"]`, sec); if (st[i][k]) { drop(gh); chip.classList.remove('lifted'); return; }
    flyTo(gh, gap, () => {
      const ok = k === 'w' ? v === W(d) : v === d.art;
      if (ok) { st[i][k] = true; drop(gh); chip.classList.remove('lifted'); gap.className = 'gp ok'; gap.textContent = v; SFX.right(); gsap && gsap.from(gap, { scale: .4, opacity: 0, duration: .45, ease: 'back.out(2.4)' }); boomAt(gap);
        $$(`.chip[data-k="${k}"]`, sec).forEach(c => c.classList.toggle('used', true)); chip.classList.add('right');
        const other = $(`.gp[data-k="${k === 'w' ? 'a' : 'w'}"]`, sec); if (!other.classList.contains('ok')) other.classList.add('cur');
        if (st[i].w && st[i].a) { SFX.msg(); setTimeout(() => S() && S().react('alive'), 350); setTimeout(() => boom({ particleCount: 110, spread: 100, origin: { x: .62, y: .55 } }), 600); glowNext(); }
      } else { st[i].miss = true; SFX.wrong(); again(gap, 'no'); setTimeout(() => gap.classList.remove('no'), 600); again(chip, 'shake'); flyHome(gh, chip);
        if (k === 'w') { toast(sec, d.where === 'near' ? 'Экспонат <b>рядом</b> — Сэм касается его рукой 👉 → <b>This</b>' : 'Экспонат <b>далеко</b>, в конце зала 👉 · · · → <b>That</b>'); S() && S().hint(); }
        else toast(sec, d.art === 'an' ? `<b>${d.noun}</b> начинается с гласного звука [${d.snd}] → <b>an</b>` : `<b>${d.noun}</b> начинается с согласного звука [${d.snd}] → <b>a</b>`); } }); };
  $$('.opts .chip', sec).forEach(chip => chip.addEventListener('pointerdown', e => { if (st[i][chip.dataset.k] || chip.classList.contains('lifted')) return;
    const gap = $(`.gp[data-k="${chip.dataset.k}"]`, sec);
    dragTo(e, chip, [gap], (over, gh, moved, ev) => { if (!moved) { place(chip, ghostFor(chip)); return; }
      if (over || ev.clientY < $('.opts', sec).getBoundingClientRect().top) place(chip, gh); else flyHome(gh, chip); }); }));
});
function enterQ(sec) { const i = +sec.dataset.i, d = Q[i];
  for (const k of ['w', 'a']) { const gap = $(`.gp[data-k="${k}"]`, sec); if (st[i][k]) { gap.className = 'gp ok'; gap.textContent = k === 'w' ? W(d) : d.art; } else { gap.className = 'gp'; gap.textContent = '?'; } }
  const first = $('.gp:not(.ok)', sec); first && first.classList.add('cur');
  $$('.opts .chip', sec).forEach(c => { const k = c.dataset.k; c.classList.toggle('used', st[i][k]); c.classList.toggle('right', st[i][k] && c.dataset.v === (k === 'w' ? W(d) : d.art)); });
  if (gsap) gsap.fromTo($$('.opts .chip', sec), { y: 24, opacity: 0 }, { y: 0, opacity: (k, el) => el.classList.contains('used') && !el.classList.contains('right') ? .3 : 1, duration: .4, stagger: .06, ease: 'back.out(2)', delay: .35, clearProps: 'opacity,transform' });
  stage('show', d.item, d.where, 500); if (st[i].w && st[i].a) setTimeout(() => S() && S().react('alive'), 2200); }

/* ---------------- final ---------------- */
const score = () => st.filter(s => s.w && s.a && !s.miss).length;
function enterFinal(sec) { $('.sn', sec).textContent = score();
  $('.ans', sec).innerHTML = Q.map((d, i) => `<div class="ac"><em>${i + 1}</em><b class="${W(d) === 'This' ? 'tw' : 'tt'}">${W(d)}</b> is <b class="ta">${d.art}</b> ${d.noun}.</div>`).join('');
  gsap && gsap.from($$('.ac', sec), { y: 24, opacity: 0, stagger: .08, duration: .45, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .62, y: .4 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk(); clearTimeout(camTimer);
  if (world) world.show(sec.dataset.scene, sec.dataset.cam);
  if (sec.classList.contains('s-q')) enterQ(sec);
  if (sec.classList.contains('s-rule')) { $$('.demo', sec).forEach(x => x.classList.remove('on')); }
  if (sec.classList.contains('s-final')) enterFinal(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.w = s.a = s.miss = false; }); Reveal.slide(2); });
window.__deck = { Reveal, world, st, Q };

/* ---------------- Apple Pencil: red dot + red ink (ink.js) ---------------- */
const { clear: clearInk } = initInk({ skip: '.chip,.demo,button,.controls', world });
