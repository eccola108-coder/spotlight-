/* Translate the situations: Masha (Spotlight ex. 11) — build each English sentence from tiles over a lit 3D scene.
   reveal.js (slides) + three.js (scenes, rig) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { STORY_SCENES } from './story-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);

/* ---------------- the text, sentence by sentence (book order) ----------------
   t: English answer split into tiles (|) · x: one grammar trap tile · h: hint when the trap is used · sp: who speaks in the dialogue */
const S = [
  { p: 'a', n: 1, sc: 'studio', ru: 'Маше двенадцать лет.', t: 'Masha|is|twelve|years old.', x: 'has', h: 'Возраст: Masha is twelve, а не has' },
  { p: 'a', n: 1, sc: 'studio', ru: 'Она красивая стройная девочка с длинными вьющимися тёмными волосами.', t: 'She is|a beautiful|slim girl|with|long curly|dark hair.', x: 'dark hairs.', h: 'hair (волосы на голове) — без -s' },
  { p: 'a', n: 1, sc: 'studio', ru: 'Маша учится в школе, в шестом классе, и работает.', t: 'Masha|goes to school.|She is|in the sixth form|and|she works.', x: 'she work.', h: 'she → works (с -s)' },
  { p: 'a', n: 1, sc: 'studio', ru: 'Маша — маленькая актриса.', t: 'Masha|is|a little|actress.', x: 'are', h: 'Masha → is' },
  { p: 'a', n: 1, sc: 'studio', ru: 'Вы можете её увидеть в программе «Ералаш» и в фильме «Если завтра в поход».', t: 'You can|see her|in the programme|“Yeralash”|and in the film|“If Tomorrow We Go Hiking”.', x: 'see she', h: 'её → her' },
  { p: 'a', n: 1, sc: 'studio', ru: 'Это очень интересный фильм.', t: 'It is|a very|interesting|film.', x: 'an very', h: 'very начинается с согласной → a very' },
  { p: 'a', n: 1, sc: 'camp', ru: 'Маша теперь любит ходить в поход.', t: 'Now|Masha|likes|going hiking.', x: 'like', h: 'Masha → likes (с -s)' },
  { p: 'a', n: 1, sc: 'camp', ru: 'Она умеет ставить палатку и разводить костёр.', t: 'She can|put up|a tent|and|build a fire.', x: 'She cans', h: 'can — всегда без -s: she can' },
  { p: 'a', n: 2, sc: 'breakfast', ru: 'Каждый день Маша встаёт рано, в семь часов утра, и завтракает.', t: 'Every day|Masha gets up|early,|at seven o’clock|in the morning,|and has breakfast.', x: 'Masha get up', h: 'Masha → gets up (с -s)' },
  { p: 'a', n: 2, sc: 'bus', ru: 'Затем она одевается и идёт в школу.', t: 'Then|she gets dressed|and|goes to school.', x: 'go to school.', h: 'she → goes (с -es)' },
  { p: 'a', n: 2, sc: 'homework', ru: 'После школы она делает уроки, иногда помогает родителям по дому.', t: 'After school|she does|her homework|and sometimes|helps her parents|about the house.', x: 'she do', h: 'she → does' },
  { p: 'a', n: 2, sc: 'dance', ru: 'Её увлечение — танцы.', t: 'Her hobby|is|dancing.', x: 'His hobby', h: 'её → her (его → his)' },
  { p: 'a', n: 2, sc: 'dance', ru: 'Она часто приглашает к себе своих друзей.', t: 'She often|invites|her friends|to her place.', x: 'invite', h: 'she → invites (с -s)' },
  { p: 'a', n: 2, sc: 'dance', ru: 'Они приходят потанцевать, посмотреть телевизор или видео, послушать современную музыку.', t: 'They come|to dance,|watch TV|or videos|and listen to|modern music.', x: 'They comes', h: 'they → come (без -s)' },
  { p: 'a', n: 3, sc: 'studio', cam: 'script', ru: 'Но когда у Маши новая роль, она не ходит в школу и не видит своих лучших друзей.', t: 'But when|Masha has|a new role,|she doesn’t go|to school|and doesn’t see|her best friends.', x: 'she don’t go', h: 'she → doesn’t' },
  { p: 'a', n: 3, sc: 'studio', cam: 'script', ru: 'Маша учит текст новой роли.', t: 'Masha|learns|the text|of her new role.', x: 'learn', h: 'Masha → learns (с -s)' },
  { p: 'a', n: 3, sc: 'studio', cam: 'script', ru: 'Она работает.', t: 'She|works.', x: 'work.', h: 'she → works (с -s)' },
  { p: 'b', sc: 'bus', sp: 'A', ru: '— Маша, ты свободна сегодня в 5 часов?', t: 'Masha,|are you|free|at five o’clock|today?', x: 'do you', h: '«ты свободна» → are you free' },
  { p: 'b', sc: 'bus', sp: 'B', ru: '— Думаю, да. А что?', t: 'I think so.|Why?', x: 'I think yes.', h: '«Думаю, да» → I think so' },
  { p: 'b', sc: 'cinema', sp: 'A', ru: '— Пойдём в кино. В кинотеатре «Россия» новая комедия.', t: 'Let’s go|to the cinema.|There is|a new comedy|at the “Rossiya” cinema.', x: 'There are', h: 'a new comedy — одна → There is' },
  { p: 'b', sc: 'cinema', sp: 'B', ru: '— Замечательно. Я очень люблю комедии, особенно комедии ситуаций.', t: 'Great!|I like|comedies|very much,|especially|sitcoms.', x: 'I likes', h: 'I → like (без -s)' },
  { p: 'b', sc: 'bus', sp: 'A', ru: '— Тогда встретимся в 4.30 у автобусной остановки.', t: 'Then|let’s meet|at half past four|at the bus stop.', x: 'let’s meeting', h: 'let’s + глагол без -ing' },
  { p: 'b', sc: 'bus', sp: 'B', ru: '— Хорошо, до встречи.', t: 'OK,|see you!', x: 'look you!', h: '«до встречи» → see you' }
];
S.forEach(s => { s.tiles = s.t.split('|'); });

/* ---------------- sounds ---------------- */
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
const SFX = { tap: () => tone(740, .09, { vol: .1 }), put: () => tone(620, .1, { to: 900, vol: .1 }), back: () => tone(700, .1, { to: 420, vol: .08 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })), wrong: () => { tone(220, .22, { type: 'square', vol: .05 }); tone(175, .28, { type: 'square', vol: .05, at: .12 }); },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

/* ---------------- 3D world ---------------- */
let world = null, portraits = {};
try { world = new World($('#gl'), STORY_SCENES); world.shiftAdd = .06; } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portraits = renderPortraits([['masha', CAST.masha(), '#f9a8d4'], ['mia', CAST.mia(), '#c4b5fd']]);
const face = k => portraits[k] ? `<img src="${portraits[k]}" alt="">` : '';
const W = () => world && world.cur;

/* ---------------- slides ---------------- */
const st = S.map(() => ({ ok: false, miss: false }));
const finalSec = $('.s-final');
const shuffle = a => { let b; do { b = a.slice().sort(() => Math.random() - .5); } while (b.length > 2 && b.every((v, i) => v === a[i])); return b; };
S.forEach((d, i) => {
  const sec = document.createElement('section'); sec.className = 's-task'; sec.dataset.scene = d.sc; sec.dataset.cam = d.cam || 'task'; sec.dataset.i = i;
  const lab = d.p === 'a' ? `a) ${d.n}` : 'b) dialogue';
  const who = d.p === 'b' ? `<span class="who">${face(d.sp === 'A' ? 'mia' : 'masha')}</span>` : '';
  sec.innerHTML = `<div class="hud"><span class="badge">${i + 1} / ${S.length}</span><span class="instr glass">${d.p === 'a' ? 'Translate the situations into English' : 'Translate the dialogue'}</span><span class="part">${lab}</span>
      <button class="oral" title="Сначала устно"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Сначала устно</span></button></div>
    <div class="work" data-prevent-swipe>
      <div class="ru glass">${who}<span>${d.ru}</span></div>
      <div class="line glass"><span class="ph">Собери перевод: нажимай на слова</span></div>
      <div class="pool glass"><div class="cover-oral"><b>Переведи вслух</b><span>потом нажми здесь, чтобы собрать из слов</span></div></div>
    </div>
    <div class="toast"><span></span></div>`;
  finalSec.parentNode.insertBefore(sec, finalSec);
});

function toast(sec, text, info) { const t = $('.toast', sec); $('span', t).textContent = text; t.classList.toggle('info', !!info); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
function makeTile(txt, trap) { const b = document.createElement('span'); b.className = 'tile'; b.textContent = txt; if (trap) b.dataset.trap = 1; return b; }
function moveTile(tile, dest, before = null) {   // FLIP: the tile glides from where it was to its new place
  const a = tile.getBoundingClientRect(); dest.insertBefore(tile, before); const b = tile.getBoundingClientRect();
  if (gsap) gsap.fromTo(tile, { x: a.left - b.left, y: a.top - b.top, scale: 1 }, { x: 0, y: 0, duration: .35, ease: 'power3.out', clearProps: 'transform' }); }
function buildTask(sec) {
  const i = +sec.dataset.i, d = S[i], line = $('.line', sec), pool = $('.pool', sec);
  $$('.tile', sec).forEach(t => t.remove()); line.classList.remove('done', 'bad');
  if (st[i].ok) { d.tiles.forEach(t => line.appendChild(makeTile(t))); line.classList.add('done'); pool.classList.add('empty'); return; }
  pool.classList.remove('empty');
  shuffle([...d.tiles.map(t => [t, 0]), [d.x, 1]]).forEach(([t, trap]) => pool.appendChild(makeTile(t, trap)));
}
function lineTiles(sec) { return $$('.line .tile', sec); }
$$('.s-task').forEach(sec => {
  const i = +sec.dataset.i, d = S[i], line = $('.line', sec), pool = $('.pool', sec);
  sec.addEventListener('click', e => {
    const tile = e.target.closest('.tile'); if (!tile || st[i].ok || sec._busy) return;
    if (tile.parentNode === pool) { SFX.put(); moveTile(tile, line); line.classList.remove('bad'); if (lineTiles(sec).length === d.tiles.length) setTimeout(() => check(sec), 250); }
    else { SFX.back(); moveTile(tile, pool); }
  });
  $('.oral', sec).addEventListener('click', () => { sec.classList.toggle('oralmode'); SFX.tap(); });
  $('.cover-oral', sec).addEventListener('click', () => { sec.classList.remove('oralmode'); SFX.tap(); });
});
function check(sec) {
  const i = +sec.dataset.i, d = S[i], tiles = lineTiles(sec), got = tiles.map(t => t.textContent);
  if (got.join(' ') === d.tiles.join(' ')) {
    st[i].ok = true; const line = $('.line', sec); line.classList.add('done'); $('.pool', sec).classList.add('empty');
    $$('.pool .tile', sec).forEach(t => gsap ? gsap.to(t, { opacity: 0, scale: .6, duration: .3, onComplete: () => t.remove() }) : t.remove());
    SFX.right(); gsap && gsap.fromTo(tiles, { y: 0 }, { y: -14, duration: .18, yoyo: true, repeat: 1, stagger: .05, ease: 'sine.out' });
    const r = line.getBoundingClientRect(); boom({ particleCount: 60, spread: 70, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } });
    const sc = W(); if (sc) { if (sc.talk) sc.talk(d.sp || 'B', 1.6); setTimeout(() => sc.react && sc.react(), 400); }
    glowNext(); return;
  }
  st[i].miss = true; SFX.wrong(); sec._busy = true;
  const first = got.findIndex((g, k) => g !== d.tiles[k]); const trap = tiles.find(t => t.dataset.trap);
  tiles.forEach((t, k) => { if (k >= first) t.classList.add('wrongt'); });
  $('.line', sec).classList.add('bad'); toast(sec, trap ? d.h : 'Проверь порядок слов — красные вернутся назад');
  W() && W().wrong && W().wrong();
  setTimeout(() => { tiles.slice(first).forEach(t => { t.classList.remove('wrongt'); moveTile(t, $('.pool', sec)); }); sec._busy = false; }, 1100);
}
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
function enterTask(sec) { buildTask(sec); sec.classList.remove('oralmode');
  if (gsap && !st[+sec.dataset.i].ok) { gsap.fromTo($('.ru', sec), { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: .5, delay: .2 }); gsap.fromTo($$('.pool .tile', sec), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .35, stagger: .04, delay: .4, ease: 'back.out(2)' }); } }
const score = () => st.filter(s => s.ok && !s.miss).length;

/* ---------------- final: the whole text in English ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = score(); $('.sn-t', sec).textContent = S.length;
  const para = n => S.filter(s => s.p === 'a' && s.n === n).map(s => s.tiles.join(' ')).join(' ');
  const dlg = S.filter(s => s.p === 'b').map(s => `<div>— ${s.tiles.join(' ')}</div>`).join('');
  $('.story', sec).innerHTML = `<h3>a)</h3><p><b>1.</b> ${para(1)}</p><p><b>2.</b> ${para(2)}</p><p><b>3.</b> ${para(3)}</p><h3>b)</h3><div class="dlg">${dlg}</div>`;
  gsap && gsap.from($$('.story > *', sec), { y: 20, opacity: 0, stagger: .08, duration: .4, delay: .3 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .5, y: .3 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk();
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam);
    let nx = sec.nextElementSibling; while (nx && nx.dataset.scene === sec.dataset.scene) nx = nx.nextElementSibling;
    if (nx && nx.dataset.scene && !world.cache[nx.dataset.scene]) world.prewarm([nx.dataset.scene]); }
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
window.__deck = { Reveal, world, st, S };

/* ---------------- Apple Pencil ink ---------------- */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'); let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT;
function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; ig.setTransform(d, 0, 0, d, 0, 0); redraw(); }
function redraw() { ig.clearRect(0, 0, innerWidth, innerHeight); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = '#e5232b';
  strokes.forEach(s => { for (let i = 1; i < s.length; i++) { ig.lineWidth = s[i].w; ig.beginPath(); ig.moveTo(s[i - 1].x, s[i - 1].y); ig.lineTo(s[i].x, s[i].y); ig.stroke(); } }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; redraw(); }
addEventListener('resize', sizeInk); sizeInk();
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'pen' || e.target.closest('.tile,button,.controls,.cover-oral')) return; pid = e.pointerId; len = 0; cur = [{ x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }]; strokes.push(cur); }, true);
document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dotT); dotT = setTimeout(() => dot.classList.remove('show'), 3000); }
  if (e.pointerId !== pid || !cur) return; const p = { x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }, l = cur[cur.length - 1]; len += Math.hypot(p.x - l.x, p.y - l.y); cur.push(p); redraw(); }, true);
const penUp = e => { if (e.pointerId !== pid) return; pid = null; if (len < 10) { strokes.pop(); redraw(); } else { eat = true; setTimeout(() => eat = false, 60); } cur = null; };
document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
clr.addEventListener('click', clearInk);
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest('.tile,button,.controls')) e.stopPropagation(); }, { capture: true, passive: true }));
