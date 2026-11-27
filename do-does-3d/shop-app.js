/* Make a meal of it! (Spotlight 6a) — a 3D corner shop: learn the containers, prices, then go shopping (Chit-Chat). */
import Reveal from 'reveal';
import { World } from './world.js';
import { SHOP_SCENES, PRODUCTS } from './shop-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR).replaceAll('%SPK%', SPK);

/* ---------------- data from the book ---------------- */
const SAY = { '£1.09': 'one pound nine pence', '£1.15': 'one pound fifteen pence', '£2.15': 'two pounds fifteen pence', '89p': 'eighty-nine pence',
  '£1.10': 'one pound ten pence', '95p': 'ninety-five pence', '79p': 'seventy-nine pence', '67p': 'sixty-seven pence' };
const WRONG = { '£1.09': ['one pound ninety pence', 'nine pounds ten pence'], '£1.15': ['one pound fifty pence', 'eleven pounds fifty pence'], '£2.15': ['two pounds fifty pence', 'twelve pounds fifteen pence'],
  '89p': ['ninety-eight pence', 'eight pounds nine pence'], '£1.10': ['one pound one penny', 'eleven pounds'], '95p': ['fifty-nine pence', 'nine pounds five pence'],
  '79p': ['ninety-seven pence', 'seven pounds nine pence'], '67p': ['seventy-six pence', 'six pounds seven pence'] };
const CONT = PRODUCTS.map(p => p.c);
const phrase = (p, html) => html ? `a <b class="cw">${p.c}</b> of ${p.w}` : `a ${p.c} of ${p.w}`;

/* ---------------- sounds + speech ---------------- */
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })),
  wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); }, msg: () => tone(660, .18, { to: 1320, vol: .1 }),
  ching: () => { [1568, 2093, 2637].forEach((f, i) => tone(f, .5, { at: .9 + i * .05, vol: .08, type: 'sine' })); [0, .1, .2, .3].forEach(a => tone(1200 + a * 900, .05, { at: .3 + a, vol: .04, type: 'square' })); },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
function speak(t) { try { const s = window.speechSynthesis; if (!s) return; const u = new SpeechSynthesisUtterance(t), vs = s.getVoices();
  const v = vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)); if (v) u.voice = v; u.lang = 'en-GB'; u.rate = .88; s.cancel(); s.speak(u); } catch (e) {} }
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

/* ---------------- 3D ---------------- */
let world = null, portraits = {};
try { world = new World($('#gl'), SHOP_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portraits = renderPortraits([['max', CAST.max(), '#c4b5fd'], ['shopkeeper', CAST.shopkeeper(), '#86efac']]);
const avatar = (k, l) => `<span class="av">${portraits[k] ? `<img src="${portraits[k]}" alt="">` : ''}<b>${l}</b></span>`;
const S = () => world && world.cur;

/* ---------------- slides ---------------- */
const learn = $('.s-learn'), finalSec = $('.s-final');
$('.plist', learn).innerHTML = PRODUCTS.map((p, i) => `<button class="pbtn" data-i="${i}"><span>${phrase(p, true)}</span><em>${p.price}</em></button>`).join('');
const st = PRODUCTS.map(() => ({ c: false, p: false, mc: false, mp: false }));
const shuffle = a => a.slice().sort(() => Math.random() - .5);
PRODUCTS.forEach((p, i) => {
  const s = document.createElement('section'); s.className = 's-task'; s.dataset.scene = 'shop'; s.dataset.cam = 'task'; s.dataset.i = i;
  s.innerHTML = `<div class="hud"><span class="badge">${i + 1} / 8</span><span class="instr glass">Chit-Chat: go shopping!</span><span class="tagb">🏷️ ${p.price}</span></div>
    <div class="chat glass" data-prevent-swipe>
      <div class="row a">${avatar('max', 'A')}<div class="bub">Can I have a <span class="gap" data-k="c"></span> of ${p.w}, please?<button class="spk" data-say="Can I have a ${p.c} of ${p.w}, please?">${SPK}</button></div></div>
      <div class="row b hidden">${avatar('shopkeeper', 'B')}<div class="bub">Yes, of course. Here you are. That’s <span class="gap wide" data-k="p"></span>, please.<button class="spk" data-say="Yes, of course. Here you are. That's ${SAY[p.price]}, please.">${SPK}</button></div><div class="typing"><i></i><i></i><i></i></div></div>
    </div>
    <div class="tray glass" data-prevent-swipe></div>
    <div class="toast"><span></span></div>`;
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
function toast(sec, text) { const t = $('.toast', sec); $('span', t).textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
document.addEventListener('click', e => { const b = e.target.closest('.spk'); if (b) { e.stopPropagation(); speak(b.dataset.say); } });

/* ---------------- learn slide: tap a product (in the list or on the 3D shelf) ---------------- */
const seen = new Set();
function showProduct(i) { const p = PRODUCTS[i]; seen.add(i); $$('.pbtn', learn).forEach(b => b.classList.toggle('on', +b.dataset.i === i)); $$('.pbtn', learn)[i].classList.add('seen');
  const card = $('.pcard', learn); card.innerHTML = `<div class="ph">${phrase(p, true)}</div><div class="pp"><span class="tag">${p.price}</span>${SAY[p.price]}</div><button class="spk big" data-say="${phrase(p)}. ${SAY[p.price]}">${SPK}</button>`;
  card.classList.add('show'); gsap && gsap.fromTo(card, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .4 });
  if (world) { world.show('shop', 'item' + i); S() && S().select && S().select(i); } SFX.tap();
  if (seen.size === PRODUCTS.length) glowNext(); }
$$('.pbtn', learn).forEach(b => b.addEventListener('click', () => showProduct(+b.dataset.i)));
document.addEventListener('pointerup', e => { if (Reveal.getCurrentSlide() !== learn || !world || dragging || e.target.closest('.glass,button,.controls,.pcard')) return;
  const ndc = { x: e.clientX / innerWidth * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 }; const i = S() && S().pickAt ? S().pickAt(ndc, world.cam) : -1; if (i >= 0) showProduct(i); });
function nextUnseen() { const i = PRODUCTS.findIndex((p, k) => !seen.has(k)); if (i < 0) return false; showProduct(i); return true; }

/* ---------------- shopping rounds ---------------- */
function trayChips(sec) { const i = +sec.dataset.i, p = PRODUCTS[i], s = st[i], tray = $('.tray', sec);
  if (!s.c) { tray.className = 'tray glass words'; tray.innerHTML = CONT.map(c => `<span class="chip cw" data-v="${c}">${c}</span>`).join(''); }
  else if (!s.p) { tray.className = 'tray glass prices'; tray.innerHTML = shuffle([SAY[p.price], ...WRONG[p.price]]).map(v => `<span class="chip pr" data-v="${v}">${v}</span>`).join(''); }
  else { tray.className = 'tray glass done'; tray.innerHTML = `<div class="paid">✓ ${phrase(p, true)} — <b>${p.price}</b></div>`; }
  $$('.chip', tray).forEach(ch => ch.addEventListener('pointerdown', e => { const g = $(`.gap[data-k="${s.c ? 'p' : 'c'}"]`, sec); if (sec._busy || ch.classList.contains('lifted') || s.p) return;
    drag(e, ch, [g], (over, gh, moved) => { if (!moved || over) place(sec, g, ch, gh); else flyHome(gh, ch); }); }));
  if (gsap) gsap.fromTo($$('.chip', tray), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .35, stagger: .04, ease: 'back.out(2)' }); }
function place(sec, g, ch, gh) {
  const i = +sec.dataset.i, p = PRODUCTS[i], s = st[i], isC = g.dataset.k === 'c', want = isC ? p.c : SAY[p.price], v = ch.dataset.v; sec._busy = true;
  flyTo(gh, g, () => {
    if (v === want) { gh.remove(); ch.classList.remove('lifted'); g.textContent = v; g.className = 'gap fill' + (isC ? ' cw' : ''); SFX.right(); gsap && gsap.from(g, { scale: 1.5, duration: .4, ease: 'back.out(3)' });
      if (isC) { s.c = true; speak(`Can I have a ${p.c} of ${p.w}, please?`); S() && S().talk('A', 1.6); S() && S().buy && S().buy(i); showB(sec); }
      else { s.p = true; S() && S().talk('B', 1.4); S() && S().pay && S().pay(p.price); SFX.ching(); trayChips(sec); boom({ particleCount: 90, spread: 90, origin: { x: .68, y: .5 } }); glowNext(); sec._busy = false; }
    } else { if (isC) s.mc = true; else s.mp = true; SFX.wrong(); again(g, 'no'); setTimeout(() => g.classList.remove('no'), 600); again(ch, 'shake'); flyHome(gh, ch);
      toast(sec, isC ? `${p.w} — это ${({ packet: 'пачка', bar: 'плитка', kilo: 'килограмм', loaf: 'буханка', jar: 'банка', carton: 'пакет', bottle: 'бутылка', tin: 'консервная банка' })[p.c]}: a ${p.c}` : `${p.price} → ${SAY[p.price]}`);
      S() && S().wrong && S().wrong(); sec._busy = false; } });
}
function showB(sec) { const rb = $('.row.b', sec); $('.gap[data-k="c"]', sec).classList.remove('act'); rb.classList.remove('hidden'); rb.classList.add('typing-on'); $('.tray', sec).innerHTML = '';
  setTimeout(() => { rb.classList.remove('typing-on'); SFX.msg(); gsap && gsap.from($('.bub', rb), { scale: .5, opacity: 0, duration: .45, ease: 'back.out(2)', transformOrigin: '100% 100%' }); $('.gap[data-k="p"]', sec).classList.add('act'); sec._busy = false; trayChips(sec); }, 1200); }
function enterTask(sec) { const i = +sec.dataset.i, p = PRODUCTS[i], s = st[i], gc = $('.gap[data-k="c"]', sec), gp = $('.gap[data-k="p"]', sec), rb = $('.row.b', sec); sec._busy = false;
  gc.textContent = s.c ? p.c : ''; gc.className = s.c ? 'gap fill cw' : 'gap act'; gp.textContent = s.p ? SAY[p.price] : ''; gp.className = s.p ? 'gap fill' : 'gap wide' + (s.c ? ' act' : '');
  rb.className = 'row b' + (s.c ? '' : ' hidden'); trayChips(sec);
  if (!s.c && gsap) gsap.fromTo($('.row.a', sec), { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'back.out(1.6)', delay: .3 }); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const score = () => st.reduce((n, s) => n + (s.c && !s.mc ? 1 : 0) + (s.p && !s.mp ? 1 : 0), 0);

/* ---------------- final: the receipt ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = score();
  const pence = PRODUCTS.reduce((n, p) => n + (p.price.startsWith('£') ? Math.round(parseFloat(p.price.slice(1)) * 100) : parseInt(p.price)), 0);
  const fmt = n => n >= 100 ? '£' + (n / 100).toFixed(2) : n + 'p';
  $('.receipt', sec).innerHTML = `<div class="rh">CORNER SHOP</div><div class="rd">${new Date().toLocaleDateString('en-GB')}</div>` + PRODUCTS.map(p => `<div class="rl"><span>${phrase(p, true)}</span><span>${p.price}</span></div>`).join('') +
    `<div class="rt"><span>TOTAL</span><span>${fmt(pence)}</span></div><div class="rs">eight pounds seventy-nine pence</div><div class="rty">Thank you!</div>`;
  gsap && gsap.fromTo($('.receipt', sec), { yPercent: 100 }, { yPercent: 0, duration: 1.6, ease: 'steps(18)' });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .7, y: .3 } }); }, 1600); }

/* ---------------- reveal ---------------- */
function onSlide(sec) { $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk(); window.speechSynthesis && speechSynthesis.cancel();
  if (world) world.show(sec.dataset.scene, sec === learn ? 'shop' === 'shop' && (seen.size ? 'item' + [...seen].pop() : 'cover') : sec.dataset.cam);
  if (sec.classList.contains('s-task')) enterTask(sec);
  if (sec.classList.contains('s-final')) enterFinal(sec);
  if (sec.classList.contains('s-price')) gsap && gsap.from($$('.prow', sec), { x: -40, opacity: 0, stagger: .15, duration: .5, delay: .3 }); }
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0); });
Reveal.addKeyBinding({ keyCode: 39, key: '→', description: 'next' }, () => { if (Reveal.getCurrentSlide() === learn && nextUnseen()) return; Reveal.next(); });
document.addEventListener('click', e => { if (e.target.closest('.navigate-right') && Reveal.getCurrentSlide() === learn && seen.size < PRODUCTS.length) { e.stopPropagation(); e.preventDefault(); nextUnseen(); } }, true);
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { st.forEach(s => { s.c = s.p = s.mc = s.mp = false; }); Reveal.slide(3); });
window.__deck = { Reveal, world, st, PRODUCTS };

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
