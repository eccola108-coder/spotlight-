/* Reflexive Pronouns (Возвратные местоимения) — 3D interactive grammar deck.
   reveal.js (slides) + three.js (mirror studio, dollhouse, rigged kids) + GSAP (motion) */
import Reveal from 'reveal';
import { World } from './world.js';
import { REFLEX_SCENES } from './reflex-scenes.js';
import { renderPortraits } from './rig.js';
import { CAST } from './cast.js';
import { LOW } from './quality.js';
if (LOW) document.documentElement.classList.add('low');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const gsap = window.gsap;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
document.body.innerHTML = document.body.innerHTML.replaceAll('%STAR%', STAR);
const NONE = '∅';

/* ---------------- the lesson ---------------- */
const SL = [
  { t: 'rule', sc: 'studio', cam: 'intro', badge: '1', instr: 'Что это?', title: '🪞 Что такое <i>reflexive pronouns</i>?',
    bl: ['🪞 Слова, которые <b>«возвращают»</b> действие к тому, кто его делает', '🇷🇺 По-русски это <b>себя</b> и <b>-ся</b>: умыть<b>ся</b> = умыть <b>себя</b>', '🇬🇧 По-английски: <b>myself, himself, ourselves…</b> — у каждого лица своё слово!'],
    ex: [{ en: 'I see <b>myself</b> in the mirror.', ru: 'Я вижу <b>себя</b> в зеркале.', cam: 'intro', act: 'mirror' }] },
  { t: 'table', sc: 'studio', cam: 'table', badge: '2', instr: 'Как образуются' },
  { t: 'rule', sc: 'studio', cam: 'guitar', badge: '3', instr: 'Случай 1 · «себя»', title: '🔄 Случай 1: действие на самого себя',
    bl: ['📌 Кто делает = на кого направлено действие', '🔁 Это один и тот же человек → ставим <b>-self</b>'],
    ex: [{ en: 'I taught <b>myself</b> to play the guitar.', ru: 'Я сам научился играть на гитаре (букв. «научил себя»)', cam: 'guitar', act: 'guitar' },
      { en: 'Chris introduced <b>himself</b>.', ru: 'Крис представился (= представил себя)', cam: 'chris', act: 'chrisHi' },
      { en: 'She looked at <b>herself</b> in the mirror.', ru: 'Она посмотрела на себя в зеркало', cam: 'intro', act: 'miaLook' }] },
  { t: 'gap', sc: 'studio', cam: 'chris', badge: '🎯 A', instr: 'him или himself?', situ: '👀 Крис показывает <b>на себя</b>: «Hi! I’m Chris!»',
    s: ['Chris introduced ', 0, '.'], o: ['him', 'himself'], ok: 'himself', h: 'Крис представил СЕБЯ → himself', pre: 'chrisHi', react: 'clapChris' },
  { t: 'gap', sc: 'studio', cam: 'chris', badge: '🎯 B', instr: 'him или himself?', situ: '👀 Крис показывает <b>на друга</b>: «This is Max!»',
    s: ['Chris introduced ', 0, '.'], o: ['himself', 'him'], ok: 'him', h: 'Крис представил ДРУГОГО человека → him (его)', pre: 'chrisMax', react: 'maxWaves',
    note: '🆚 <b>himself</b> = себя (Крис представился) · <b>him</b> = его (другого)' },
  { t: 'rule', sc: 'house', cam: 'garden', badge: '4', instr: 'Случай 2 · «сам»', title: '💪 Случай 2: «сам, сама, сами»',
    bl: ['📌 <b>-self</b> = сам, без чужой помощи', '📍 Обычно стоит в конце предложения', '✂️ Убери -self — предложение не сломается, пропадёт только «сам»'],
    ex: [{ en: 'I built this house <b class="cw">myself</b>.', ru: 'Я сам построил этот домик.', cam: 'garden', act: 'build', cut: 'I built this house. ✅ Верно, но пропало «сам»' },
      { en: 'We made this cake <b>ourselves</b>.', ru: 'Мы сами испекли этот торт.', cam: 'cakeWe', act: 'cakeWe' },
      { en: 'The director <b>himself</b> called me.', ru: 'Мне позвонил сам директор.', cam: 'phone', act: 'director' }] },
  { t: 'sort', sc: 'studio', cam: 'sort', badge: '5', instr: 'Себя или сам?', title: '🔄 или 💪? Себя или сам?', sub: 'Перетащи предложение в нужную корзинку',
    bins: ['🔄 себя', '💪 сам'], hint: 'Действие на себя → 🔄. Можно убрать -self и смысл почти тот же → 💪',
    cards: [{ t: 'Chris introduced himself.', b: 0, act: 'sortSelf' }, { t: 'I built this house myself.', b: 1, act: 'sortSam' }, { t: 'She looked at herself.', b: 0, act: 'sortSelf' },
      { t: 'We made this cake ourselves.', b: 1, act: 'sortSam' }, { t: 'Don’t hurt yourself!', b: 0, act: 'sortSelf' }, { t: 'The director himself called me.', b: 1, act: 'sortSam' }] },
  { t: 'rule', sc: 'house', cam: 'morning', badge: '6', instr: 'Ловушка!', title: '⚠️ Ловушка: «-ся» ≠ «-self»', cols: true,
    bl: ['🚫 Русское <b>-ся</b> не всегда = <b>-self</b>. Часто в английском — <b>ничего!</b>'],
    ex: [{ en: 'He woke up, washed and dressed.', ru: 'Он проснулся, умылся и оделся.', cam: 'morning', act: 'morning' },
      { en: 'She feels well. <s>She feels herself well.</s>', ru: 'Она чувствует себя хорошо.', cam: 'granny', act: 'feelG' },
      { en: 'He dried <b>himself</b> with a towel.', ru: 'Он вытерся полотенцем.', cam: 'dry', act: 'dry' }], foot: '📒 Такие глаголы просто запоминаем!' },
  { t: 'sort', sc: 'house', cam: 'bedroom', badge: '7', instr: 'Нужен -self?', title: '📒 Нужен -self или нет?', sub: 'Перетащи глагол в нужную корзинку', verbs: true,
    bins: ['❌ без -self', '✅ + yourself'], hint: 'Вспомни ловушку «-ся»!',
    cards: [{ t: 'wake up', ru: 'просыпаться', b: 0, act: 'wakeup' }, { t: 'dry', ru: 'вытираться', b: 1, act: 'dry', done: 'dry yourself' }, { t: 'wash', ru: 'умываться', b: 0, act: 'wash' },
      { t: 'cut', ru: 'порезаться', b: 1, act: 'cut', done: 'cut yourself' }, { t: 'dress', ru: 'одеваться', b: 0, act: 'dress' }, { t: 'enjoy', ru: 'веселиться', b: 1, act: 'enjoy', done: 'enjoy yourself' },
      { t: 'concentrate', ru: 'сосредоточиться', b: 0, act: 'concentrate' }, { t: 'hurt', ru: 'ушибиться', b: 1, act: 'hurt', done: 'hurt yourself' }, { t: 'meet', ru: 'встречаться', b: 0, act: 'meet' },
      { t: 'feel', ru: 'чувствовать себя', b: 0, act: 'feel' }] },
  { t: 'gap', sc: 'house', cam: 'kcut', badge: '✍️ 1 / 7', situ: '🔪 Том режет огурец. Мама волнуется:', s: ['Be careful with the knife! Don’t cut ', 0, '!'],
    o: ['yourself', 'yourselves', NONE], ok: 'yourself', h: 'Мама говорит одному Тому → yourself (порезаться = cut yourself)', pre: 'chop', react: 'careful' },
  { t: 'gap', sc: 'house', cam: 'bath', badge: '✍️ 2 / 7', situ: '🪞 Том в ванной у зеркала:', s: ['Tom looked at ', 0, ' in the mirror and smiled.'],
    o: ['him', 'himself', 'herself'], ok: 'himself', h: 'Том смотрит на СЕБЯ → himself', pre: 'tomMirror', react: 'smile' },
  { t: 'gap', sc: 'house', cam: 'paint', badge: '✍️ 3 / 7', situ: '🎨 Мия и Лео красят кухню — без взрослых!', s: ['We painted the kitchen ', 0, '.'],
    o: ['myself', 'ourselves', NONE], ok: 'ourselves', h: 'We (мы) сами покрасили → ourselves', pre: 'paint', react: 'painted' },
  { t: 'gap', sc: 'house', cam: 'cake', badge: '✍️ 4 / 7', situ: '🎂 Том увидел мамин торт:', s: ['Mum, did you make this cake ', 0, '?'],
    o: ['yourselves', 'herself', 'yourself'], ok: 'yourself', h: 'Говорим одной маме → yourself (сама)', pre: 'cakeWow', react: 'cakeMum' },
  { t: 'gap', sc: 'house', cam: 'noisy', badge: '✍️ 5 / 7', situ: '🥁 Сэм играет на барабанах, а Мия делает уроки:', s: ['I can’t concentrate ', 0, ' — it’s too noisy!'],
    o: ['myself', NONE, 'me'], ok: NONE, h: 'concentrate — без -self! (ловушка «-ся»)', pre: 'drums', react: 'quiet' },
  { t: 'gap', sc: 'house', cam: 'granny', badge: '✍️ 6 / 7', situ: '👵 Бабушка болела. А сегодня…', s: ['Granny feels ', 0, ' much better today.'],
    o: ['herself', 'himself', NONE], ok: NONE, h: 'feel — без -self: She feels well', pre: 'grannySit', react: 'grannyDance' },
  { t: 'gap', sc: 'studio', cam: 'bonus', badge: '⭐ 7 / 7', situ: '👩‍🏫 В студию пришла новая учительница:', s: ['The children introduced ', 0, ' to the new teacher.'],
    o: ['theirselves', 'themselves', 'yourselves'], ok: 'themselves', h: 'they → them + selves = themselves', pre: 'teacherHi', react: 'kidsIntro' }
];
const SING = [['I', 'my', ['mia']], ['you <i>(ты)</i>', 'your', ['max']], ['he', 'him', ['chris']], ['she', 'her', ['zoe']], ['it', 'it', ['dog']]];
const PLUR = [['we', 'our', ['mia', 'zoe']], ['you <i>(вы)</i>', 'your', ['max', 'chris']], ['they', 'them', ['zoe', 'chris', 'max']]];
const COL = ['fdo', 'fdoes', 'fgreen'];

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
  sparkle: () => [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, .25, { at: i * .06, vol: .05 })),
  pop: () => tone(500, .12, { to: 1200, vol: .1 }),
  strum: () => { for (let r = 0; r < 4; r++) [196, 247, 294, 392].forEach((f, i) => tone(f * (r % 2 ? 1.12 : 1), .7, { at: r * .4 + i * .02, vol: .045, type: 'triangle' })); },
  ring: () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) tone(i % 2 ? 1320 : 1568, .06, { at: r * .8 + i * .07, vol: .05, type: 'square' }); },
  ouch: () => { tone(700, .25, { to: 300, vol: .08, type: 'triangle' }); },
  swish: () => { for (let i = 0; i < 6; i++) tone(rndf(180, 260), .25, { at: i * .22, vol: .02, type: 'sawtooth', to: rndf(300, 420) }); },
  drums: () => { for (let i = 0; i < 16; i++) { tone(i % 4 === 0 ? 70 : 180, .12, { at: i * .14, vol: i % 4 === 0 ? .2 : .07, to: i % 4 === 0 ? 40 : 90, type: i % 2 ? 'square' : 'triangle' }); if (i % 2) tone(rndf(4000, 6000), .04, { at: i * .14 + .07, vol: .02, type: 'square' }); } }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 })) };
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;   // the puppy barks through the same audio context
const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };

window.__sfx = n => SFX[n] && SFX[n]();

/* ---------------- 3D world + avatars rendered from the 3D characters ---------------- */
let world = null, portraits = {};
try { world = new World($('#gl'), REFLEX_SCENES); } catch (e) { console.warn('WebGL unavailable', e); document.body.classList.add('no3d'); }
if (world) portraits = renderPortraits(['mia', 'max', 'chris', 'zoe'].map(k => [k, CAST[k](), '#c4b5fd']));
const face = k => k === 'dog' ? '<span class="av dog">🐶</span>' : `<span class="av">${portraits[k] ? `<img src="${portraits[k]}" alt="">` : ''}</span>`;
const S = () => world && world.cur;
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function toast(sec, text, info) { const t = $('.toast', sec); $('span', t).innerHTML = text; t.classList.toggle('info', !!info); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), info ? 4200 : 3000); }
function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };
let camTimer = null;
function play(sc, cam, act, delay) { if (!world) return; const changed = world.curKey !== sc || world._cam !== cam; world.show(sc, cam); world._cam = cam; clearTimeout(camTimer);
  if (act) camTimer = setTimeout(() => S() && S().react(act), delay ?? (changed ? 1300 : 150)); }

/* ---------------- build the slides ---------------- */
const finalSec = $('.s-final'); const st = [];
SL.forEach((d, i) => {
  const s = document.createElement('section'); s.className = 's-' + d.t; s.dataset.scene = d.sc; s.dataset.cam = d.cam; s.dataset.i = i;
  let h = `<div class="hud"><span class="badge">${d.badge}</span><span class="instr glass">${d.t === 'gap' ? (d.instr || 'Вставь местоимение или ∅ (ничего)') : d.instr}</span></div>`;
  if (d.t === 'rule') {
    h += `<div class="panel glass rulep" data-prevent-swipe><h2>${d.title}</h2><ul class="bl">${d.bl.map(b => `<li>${b}</li>`).join('')}</ul>`;
    if (d.cols) h += `<div class="cols"><div class="cl no"><div class="chd">❌ без -self</div><div>wake up · просыпаться</div><div>wash · умываться</div><div>dress · одеваться</div><div>concentrate · сосредоточиться</div><div>meet · встречаться</div><div>feel · чувствовать себя</div></div>
      <div class="cl yes"><div class="chd">✅ c -self</div><div>dry yourself · вытираться</div><div>cut yourself · порезаться</div><div>hurt yourself · ушибиться</div><div>enjoy yourself · веселиться</div></div></div>`;
    h += `<div class="exs">${d.ex.map((e, k) => `<div class="exc${e.act ? '' : ' still'}" data-k="${k}"><span class="pl">${e.act ? '▶' : '💬'}</span><div class="tx"><b class="en">${e.en}</b><small>${e.ru}</small>${e.cut ? `<em class="cutnote">${e.cut}</em>` : ''}</div>${e.cut ? '<button class="cut">✂️ убрать</button>' : ''}</div>`).join('')}</div>`;
    if (d.foot) h += `<div class="foot">${d.foot}</div>`;
    h += '</div>';
  }
  if (d.t === 'table') {
    const row = (r, need) => `<div class="trow" data-need="${need}">${r[2].length > 1 ? `<span class="avs">${r[2].map(face).join('')}</span>` : `<span class="avs one">${face(r[2][0])}</span>`}<span class="pr">${r[0]}</span><span class="ar">→</span><span class="w"><span class="base">${r[1]}</span><span class="tg">?</span></span></div>`;
    h += `<div class="panel glass tablep" data-prevent-swipe><h2>🧩 self или selves?</h2><p class="sub">Один → <b class="c1">self</b> · много → <b class="c2">selves</b>. Перетащи хвостик к слову (или нажми хвостик, потом слово).</p>
      <div class="tbl"><div class="col"><div class="chd">👤 Один</div>${SING.map(r => row(r, 'self')).join('')}</div>
      <div class="col"><div class="chd">👥 Много</div>${PLUR.map(r => row(r, 'selves')).join('')}<div class="tip t1">💡 self → selves,<br>как shelf → shelves 📚<br><small>(полка → полки)</small></div></div></div>
      <div class="tails"><span class="chip fdo tail" data-t="self">self</span><span class="chip fdoes tail" data-t="selves">selves</span></div>
      <div class="tip t2">⚠️ Пишем <b>him</b>self и <b>them</b>selves — не <s>hisself</s>, не <s>theirselves</s>!</div><div class="toast"><span></span></div></div>`;
  }
  if (d.t === 'sort') {
    h += `<div class="panel glass sortp${d.verbs ? ' verbs' : ''}" data-prevent-swipe><h2>${d.title}</h2><p class="sub">${d.sub}</p>
      <div class="pool">${d.cards.map((c, k) => `<span class="card sc" data-k="${k}">${c.t}${c.ru ? `<small>${c.ru}</small>` : ''}</span>`).join('')}</div>
      <div class="bins">${d.bins.map((b, k) => `<div class="bin b${k}" data-b="${k}"><div class="bh">${b}</div><div class="bl2"></div></div>`).join('')}</div><div class="toast"><span></span></div></div>`;
  }
  if (d.t === 'gap') {
    h += `<div class="panel glass gapp" data-prevent-swipe><div class="situ">${d.situ}</div><div class="sent">${d.s.map(p => p === 0 ? '<span class="gp cur">?</span>' : p).join('')}</div>
      <div class="opts">${d.o.map((w, k) => `<span class="chip ${COL[k]}" data-w="${w}">${w === NONE ? '∅ ничего' : w}</span>`).join('')}</div>${d.note ? `<div class="tip note">${d.note}</div>` : ''}<div class="toast"><span></span></div></div>`;
  }
  s.innerHTML = h; finalSec.parentNode.insertBefore(s, finalSec); st[i] = { ok: false, miss: false, done: new Set() };
});

/* ---------------- rule slides: tap an example → it plays in 3D ---------------- */
$$('.s-rule').forEach(sec => { const d = SL[+sec.dataset.i];
  $$('.exc', sec).forEach(card => card.addEventListener('click', e => { if (e.target.closest('.cut')) return; const ex = d.ex[+card.dataset.k]; if (!ex.act) return;
    $$('.exc', sec).forEach(c => c.classList.toggle('on', c === card)); SFX.tap(); play(d.sc, ex.cam, ex.act); }));
  $$('.cut', sec).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const c = b.closest('.exc'); c.classList.toggle('cutoff'); b.textContent = c.classList.contains('cutoff') ? '↩️ вернуть' : '✂️ убрать'; SFX.pick(); }));
});
function enterRule(sec) { const d = SL[+sec.dataset.i]; $$('.exc', sec).forEach((c, k) => c.classList.toggle('on', k === 0));
  gsap && gsap.fromTo($$('.bl li, .exc, .cl', sec), { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: .45, stagger: .07, delay: .3, clearProps: 'transform,opacity' });
  const ex = d.ex[0]; if (ex && ex.act) setTimeout(() => { if (Reveal.getCurrentSlide() === sec) play(d.sc, ex.cam, ex.act, 150); }, 1900); glowNext(); }

/* ---------------- drag helpers (screen-space ghost, works with reveal's scaling) ---------------- */
let selected = null;
function select(el) { $$('.sel').forEach(x => x.classList.remove('sel')); selected = el; el && el.classList.add('sel'); }
function dragTo(e, src, targets, onDrop) {
  e.preventDefault(); e.stopPropagation();
  const r = src.getBoundingClientRect(), gh = src.cloneNode(true); gh.id = 'ghost'; gh.classList.remove('lifted', 'shake', 'sel');
  const scale = Reveal.getScale ? Reveal.getScale() : 1;
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' });
  document.body.appendChild(gh); src.classList.add('lifted'); SFX.pick();
  const sx = e.clientX, sy = e.clientY, id = e.pointerId; let moved = false, over = null; const rects = targets.map(t => t.getBoundingClientRect());
  const mv = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.hypot(dx, dy) > 8) moved = true;
    gh.style.translate = `${dx}px ${dy}px`; gh.style.rotate = `${Math.max(-5, Math.min(5, dx / 40))}deg`;
    let k = rects.findIndex(b => ev.clientX > b.left && ev.clientX < b.right && ev.clientY > b.top && ev.clientY < b.bottom);
    if (k < 0) k = rects.findIndex(b => ev.clientX > b.left - 50 && ev.clientX < b.right + 50 && ev.clientY > b.top - 50 && ev.clientY < b.bottom + 50);
    const n = k < 0 ? null : targets[k]; if (n !== over) { over && over.classList.remove('hot'); over = n; over && over.classList.add('hot'); } };
  const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    over && over.classList.remove('hot');
    if (!moved) { gh.remove(); src.classList.remove('lifted'); onDrop(null, null, false); return; }
    if (!over) { flyHome(gh, src); onDrop(null, null, true); return; }
    onDrop(over, gh, true); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function ghostFor(src) { const r = src.getBoundingClientRect(), gh = src.cloneNode(true), scale = Reveal.getScale ? Reveal.getScale() : 1; gh.id = 'ghost'; gh.classList.remove('lifted', 'shake', 'sel');
  Object.assign(gh.style, { position: 'fixed', zIndex: 50, pointerEvents: 'none', margin: 0, left: r.left + 'px', top: r.top + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px', transform: `scale(${scale})`, transformOrigin: '0 0' }); document.body.appendChild(gh); return gh; }
function flyTo(gh, target, cb) { const a = gh.getBoundingClientRect(), b = target.getBoundingClientRect(); const cur = (gh.style.translate || '0px 0px').split(' ').map(parseFloat);
  const tx = (cur[0] || 0) + (b.left + b.width / 2) - (a.left + a.width / 2), ty = (cur[1] || 0) + (b.top + b.height / 2) - (a.top + a.height / 2);
  if (!gsap) { cb(); return; } gsap.to(gh, { translate: `${tx}px ${ty}px`, rotate: '0deg', duration: .34, ease: 'power3.inOut', onComplete: cb }); }
function flyHome(gh, src) { const done = () => { gh.remove(); src.classList.remove('lifted'); }; if (!gsap) return done(); gsap.to(gh, { translate: '0px 0px', rotate: '0deg', duration: .35, ease: 'back.out(1.7)', onComplete: done }); }

/* ---------------- table: drag the tail -self / -selves ---------------- */
$$('.s-table').forEach(sec => { const i = +sec.dataset.i;
  const tryFill = (row, tail, gh) => { const tg = $('.tg', row);
    const finish = ok => { gh && gh.remove(); $$('.tail', sec).forEach(t => t.classList.remove('lifted')); if (ok === null) return; };
    if (row.classList.contains('ok')) { finish(null); return; }
    if (tail === row.dataset.need) { row.classList.add('ok'); tg.textContent = tail; tg.className = 'tg ' + (tail === 'self' ? 'f1' : 'f2'); st[i].done.add(row);
      gsap && gsap.from(tg, { scale: .3, opacity: 0, duration: .45, ease: 'back.out(2.4)' }); SFX.right(); boomAt(tg); S() && S().react(tail === 'self' ? 'self' : 'selves');
      if (tail === 'selves') $('.t1', sec).classList.add('show');
      if (st[i].done.size === 8) { st[i].ok = true; $('.t2', sec).classList.add('show'); setTimeout(() => { SFX.win(); boom({ particleCount: 140, spread: 110, origin: { x: .7, y: .4 } }); }, 500); glowNext(); }
      finish(true); }
    else { SFX.wrong(); again(row, 'no'); setTimeout(() => row.classList.remove('no'), 600); toast(sec, tail === 'self' ? 'Это «много» → нужен хвостик <b>selves</b>' : 'Это «один» → нужен хвостик <b>self</b>'); S() && S().wrong(); finish(false); } };
  $$('.tail', sec).forEach(tail => tail.addEventListener('pointerdown', e => {
    const rows = $$('.trow:not(.ok)', sec); if (!rows.length) return;
    dragTo(e, tail, rows, (over, gh, moved) => { if (!moved) { select(selected === tail ? null : tail); SFX.tap(); return; } if (!over) return;
      flyTo(gh, $('.tg', over), () => tryFill(over, tail.dataset.t, gh)); }); }));
  $$('.trow', sec).forEach(row => row.addEventListener('click', () => { if (row.classList.contains('ok')) return;
    if (!selected || !selected.classList.contains('tail')) { toast(sec, 'Сначала выбери хвостик: <b>self</b> или <b>selves</b>', true); return; }
    const t = selected.dataset.t, gh = ghostFor(selected); select(null); flyTo(gh, $('.tg', row), () => tryFill(row, t, gh)); }));
});
function enterTable(sec) { select(null); gsap && gsap.fromTo($$('.trow', sec), { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: .4, stagger: .06, delay: .3, clearProps: 'transform,opacity' }); }

/* ---------------- sort: drag cards into two bins ---------------- */
$$('.s-sort').forEach(sec => { const i = +sec.dataset.i, d = SL[i];
  const drop = (card, bin, gh) => { const c = d.cards[+card.dataset.k], b = +bin.dataset.b;
    if (c.b === b) { st[i].done.add(card); card.classList.add('used'); const chip = document.createElement('span'); chip.className = 'mini'; chip.innerHTML = c.done || c.t; $('.bl2', bin).appendChild(chip);
      gsap && gsap.from(chip, { scale: .3, opacity: 0, duration: .4, ease: 'back.out(2.4)' }); SFX.right(); boomAt(chip); gh && gh.remove(); card.classList.remove('lifted');
      if (c.done) toast(sec, `✅ ${c.t} → <b>${c.done}</b>`, true);
      if (world) { const same = world._cam === d.cam && world.curKey === d.sc; if (!same) play(d.sc, d.cam, c.act); else S() && S().react(c.act); }
      if (st[i].done.size === d.cards.length) { st[i].ok = true; setTimeout(() => { SFX.win(); boom({ particleCount: 140, spread: 110, origin: { x: .7, y: .4 } }); }, 400); glowNext(); } }
    else { SFX.wrong(); again(bin, 'no'); setTimeout(() => bin.classList.remove('no'), 600); again(card, 'shake'); gh ? flyHome(gh, card) : 0; card.classList.remove('lifted');
      toast(sec, c.done ? `«${c.ru}» → <b>${c.done}</b>: нужен -self` : (d.verbs ? `«${c.ru}» → просто <b>${c.t}</b>, без -self!` : d.hint)); S() && S().wrong(); } };
  $$('.card', sec).forEach(card => card.addEventListener('pointerdown', e => { if (card.classList.contains('used')) return;
    dragTo(e, card, $$('.bin', sec), (over, gh, moved) => { if (!moved) { select(selected === card ? null : card); SFX.tap(); return; } if (!over) return; flyTo(gh, over, () => drop(card, over, gh)); }); }));
  $$('.bin', sec).forEach(bin => bin.addEventListener('click', () => { if (!selected || !selected.classList.contains('card') || selected.closest('section') !== sec) { toast(sec, 'Сначала выбери карточку, потом корзинку', true); return; }
    const card = selected, gh = ghostFor(card); select(null); flyTo(gh, bin, () => drop(card, bin, gh)); }));
});
function enterSort(sec) { select(null); gsap && gsap.fromTo($$('.card:not(.used)', sec), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .35, stagger: .05, delay: .3, clearProps: 'transform,opacity' }); }

/* ---------------- gap slides ---------------- */
$$('.s-gap').forEach(sec => { const i = +sec.dataset.i, d = SL[i];
  const place = (chip, gh) => { const gap = $('.gp', sec), w = chip.dataset.w;
    flyTo(gh, gap, () => {
      if (w === d.ok) { st[i].ok = true; gh.remove(); chip.classList.remove('lifted'); chip.classList.add('right'); $('.opts', sec).classList.add('done');
        gap.className = 'gp ok' + (w === NONE ? ' none' : ''); gap.textContent = w === NONE ? '∅' : w; SFX.right(); SFX.msg();
        gsap && gsap.from(gap, { scale: .4, opacity: 0, duration: .45, ease: 'back.out(2.4)' }); boomAt(gap);
        if (w === NONE) setTimeout(() => gap.classList.add('gone'), 1300);
        setTimeout(() => S() && S().react(d.react), 500); if (d.note) setTimeout(() => $('.note', sec).classList.add('show'), 900);
        setTimeout(() => boom({ particleCount: 90, spread: 90, origin: { x: .72, y: .45 } }), 1000); glowNext();
      } else { st[i].miss = true; SFX.wrong(); again(gap, 'no'); setTimeout(() => gap.classList.remove('no'), 600); again(chip, 'shake'); flyHome(gh, chip); toast(sec, d.h); S() && S().wrong(); } }); };
  $$('.opts .chip', sec).forEach(chip => chip.addEventListener('pointerdown', e => { if (st[i].ok || chip.classList.contains('lifted')) return;
    dragTo(e, chip, [$('.gp', sec)], (over, gh, moved) => { if (!moved) { place(chip, ghostFor(chip)); return; } if (over) place(chip, gh); }); }));
});
function enterGap(sec) { const i = +sec.dataset.i, d = SL[i];
  const gap = $('.gp', sec); if (st[i].ok) { gap.className = 'gp ok' + (d.ok === NONE ? ' none gone' : ''); gap.textContent = d.ok === NONE ? '∅' : d.ok; } else { gap.className = 'gp cur'; gap.textContent = '?'; }
  $$('.opts .chip', sec).forEach(c => c.classList.toggle('right', st[i].ok && c.dataset.w === d.ok)); $('.opts', sec).classList.toggle('done', st[i].ok);
  if (d.note) $('.note', sec).classList.toggle('show', st[i].ok);
  if (!st[i].ok) { gsap && gsap.fromTo($$('.opts .chip', sec), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .4, stagger: .07, ease: 'back.out(2)', delay: .45, clearProps: 'opacity,transform' });
    if (d.pre) setTimeout(() => { if (Reveal.getCurrentSlide() === sec) S() && S().react(d.pre); }, 1700); } }
const GAPS = SL.map((d, i) => d.t === 'gap' ? i : -1).filter(i => i >= 0);
const score = () => GAPS.filter(i => st[i].ok && !st[i].miss).length;

/* ---------------- final ---------------- */
function enterFinal(sec) { $('.sn', sec).textContent = score(); $('.sd', sec).textContent = GAPS.length;
  gsap && gsap.from($$('.cheat > div', sec), { x: -40, opacity: 0, stagger: .12, duration: .45, delay: .4 });
  setTimeout(() => { SFX.win(); boom({ particleCount: 180, spread: 120, origin: { x: .75, y: .3 } }); }, 900); }

/* ---------------- reveal.js ---------------- */
function onSlide(sec) {
  $('.reveal .controls .navigate-right')?.classList.remove('glow'); clearInk(); clearTimeout(camTimer);
  if (world) { world.show(sec.dataset.scene, sec.dataset.cam); world._cam = sec.dataset.cam; if (!world.cache.house) world.prewarm(['house']); }
  const t = sec.className.match(/s-(\w+)/)[1];
  ({ rule: enterRule, table: enterTable, sort: enterSort, gap: enterGap, final: enterFinal })[t]?.(sec);
}
Reveal.initialize({ width: 1600, height: 900, margin: 0, minScale: .1, maxScale: 4, center: false, hash: false, controls: true, controlsTutorial: false, controlsLayout: 'bottom-right',
  progress: true, slideNumber: false, transition: 'fade', backgroundTransition: 'none', touch: true, navigationMode: 'linear', viewDistance: 3 }).then(() => {
  onSlide(Reveal.getCurrentSlide()); Reveal.on('slidechanged', e => onSlide(e.currentSlide));
  setTimeout(() => { $('#loader').style.opacity = 0; setTimeout(() => $('#loader').remove(), 700); }, world ? 600 : 0);
});
$('.start').addEventListener('click', () => { SFX.tap(); Reveal.next(); });
$('.again').addEventListener('click', () => { GAPS.forEach(i => { st[i].ok = st[i].miss = false; }); Reveal.slide(1); });
window.__deck = { Reveal, world, st, SL, GAPS };

/* ---------------- Apple Pencil: red dot + red ink; fingers never draw; pencil on a card drags it ---------------- */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'); let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT;
function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = innerWidth * d; ink.height = innerHeight * d; ig.setTransform(d, 0, 0, d, 0, 0); redraw(); }
function redraw() { ig.clearRect(0, 0, innerWidth, innerHeight); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = '#e5232b';
  strokes.forEach(s => { for (let i = 1; i < s.length; i++) { ig.lineWidth = s[i].w; ig.beginPath(); ig.moveTo(s[i - 1].x, s[i - 1].y); ig.lineTo(s[i].x, s[i].y); ig.stroke(); } }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; redraw(); }
addEventListener('resize', sizeInk); sizeInk();
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'pen' || e.target.closest('.card,.chip,.trow,.bin,.exc,button,.controls')) return; pid = e.pointerId; len = 0; cur = [{ x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }]; strokes.push(cur); }, true);
document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dotT); dotT = setTimeout(() => dot.classList.remove('show'), 3000); }
  if (e.pointerId !== pid || !cur) return; const p = { x: e.clientX, y: e.clientY, w: 2 + 5 * (e.pressure || .5) }, l = cur[cur.length - 1]; len += Math.hypot(p.x - l.x, p.y - l.y); cur.push(p); redraw(); }, true);
const penUp = e => { if (e.pointerId !== pid) return; pid = null; if (len < 10) { strokes.pop(); redraw(); } else { eat = true; setTimeout(() => eat = false, 60); } cur = null; };
document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
clr.addEventListener('click', clearInk);
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest('.card,.chip,.trow,.bin,.exc,button,.controls')) e.stopPropagation(); }, { capture: true, passive: true }));
