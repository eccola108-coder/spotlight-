/* The Dodo: lesson scenes. Uses engine.js (deck, sfx, transitions, helpers), art.js (ART) and dodo.js (<chubby-dodo>). */
'use strict';
const D = id => document.getElementById(id);
const B = id => document.getElementById(id);
const pts = {};               // first-try points per game
const MAX = { tf: 4, could: 6, gram: 4, quiz: 5 };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dots = (box, n) => { box.innerHTML = '<i></i>'.repeat(n); return [...box.children]; };
const happy = (d, ms = 1600, back = 'calm') => { d.setMood('happy'); d.nod(); clearTimeout(d._mt); d._mt = setTimeout(() => d.setMood(back), ms); };
const oops = (d, ms = 1300, back = 'calm') => { d.setMood('sad'); d.shake(); sfx.boing(); clearTimeout(d._mt); d._mt = setTimeout(() => d.setMood(back), ms); };
const right = () => sfx.ding();
$$('chubby-dodo').forEach(d => d.addEventListener('pointerdown', () => d.hasAttribute('pokeable') && tone(700, 1100, .12, 'sine', .15)));

/* ═════ 1 · hero ═════ */
const SCENES = {};
SCENES['s-hero'] = {
  async enter() {
    const d = D('d-hero'); d.setMood('calm', true);
    const a = d.animate([{ transform: 'translateX(980px)' }, { transform: 'none' }], { duration: 2300, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards', delay: 200 });
    d.lookAt(-1, 0); d.walk(2.5); await a.finished.catch(() => {}); d.lookAt(null);
    d.setMood('happy'); d.hop(70); await wait(700); d.wave(); bubble(B('b-hero'), 'Hello! I’m Dodo.', 2600); speak('Hello! I am Dodo.', d);
    setTimeout(() => d.setMood('calm'), 2600);
  },
};

/* ═════ 2 · true / false ═════ */
const TF = [
  ['The dodo was a bird.', 1, 'Yes! The dodo was a big bird.'],
  ['Dodos could fly.', 0, 'No — dodos couldn’t fly. Their wings were small.'],
  ['Dodos lived on an island.', 1, 'Yes! They lived on Mauritius.'],
  ['You can see dodos in the forest today.', 0, 'No. There are no dodos today.'],
];
let tfI = 0, tfLock = false, tfD = [];
SCENES['s-tf'] = {
  enter() { tfI = 0; pts.tf = 0; tfD = dots(B('tfDots'), TF.length); tfShow(); D('d-tf').setMood('curious'); },
};
function tfShow() {
  tfLock = false; const [q] = TF[tfI]; B('tfQ').textContent = q; B('tfFb').textContent = '';
  $$('[data-tf]').forEach(b => b.classList.remove('good', 'bad'));
  tfD.forEach((d, i) => d.classList.toggle('on', i === tfI));
  B('tfQ').animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
}
$$('[data-tf]').forEach(b => b.addEventListener('click', async () => {
  if (tfLock) return; const [, ans, fb] = TF[tfI], ok = +b.dataset.tf === ans, d = D('d-tf');
  if (!b._tried) b._tried = new Set();
  if (ok) {
    tfLock = true; b.classList.add('good'); right(); squishEl(b);
    if (!tfD[tfI].classList.contains('no')) { tfD[tfI].classList.add('ok'); pts.tf++; }
    B('tfFb').textContent = fb; happy(d, 1500, 'curious'); bubble(B('b-tf'), ans ? 'True!' : 'False!', 1400);
    await wait(1900);
    if (++tfI < TF.length) tfShow();
    else { tfD.forEach(x => x.classList.remove('on')); B('tfQ').textContent = `Great start! ${pts.tf} of ${TF.length} right.`; B('tfFb').textContent = '';
      d.cheer(); sfx.tada(); confetti(1580, 500, 90); }
  } else { b.classList.add('bad'); shakeEl(b); oops(d, 1200, 'curious'); tfD[tfI].classList.add('no'); bubble(B('b-tf'), 'Hmm… try again!', 1400);
    setTimeout(() => b.classList.remove('bad'), 700); }
}));

/* ═════ 3 · key words ═════ */
const WORDS = ['island', 'beach', 'forest', 'nest', 'egg', 'fruit'];
WORDS.forEach((w, i) => {
  const c = document.createElement('div'); c.className = 'wcard small card stitch'; c.dataset.a = 'pop'; c.dataset.d = 150 + i * 90;
  c.style.left = (470 + (i % 3) * 370) + 'px'; c.style.top = (210 + Math.floor(i / 3) * 370) + 'px';
  c.innerHTML = `<span class="num">0${i + 1}</span><div class="face front"><svg class="icon" viewBox="0 0 270 240">${ART[w]}</svg><span class="hint">Tap to flip</span></div>
    <div class="face back"><span class="word">${w}</span><span class="say">● listen</span></div>`;
  c.addEventListener('click', async () => {
    if (c._b) return; c._b = true; sfx.flip(); const d = D('d-words');
    d.lookAt(.5 + (i % 3) * .25, i < 3 ? -.6 : 0);
    await c.animate([{ transform: 'none' }, { transform: 'scale(0.02,1.06) rotate(-2deg)' }], { duration: 190, easing: 'cubic-bezier(.6,0,.9,.4)' }).finished;
    c.classList.toggle('flipped');
    await c.animate([{ transform: 'scale(0.02,1.06) rotate(2deg)' }, { transform: 'scale(1.06,.96)', offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished;
    if (c.classList.contains('flipped')) { speak(w, d); happy(d, 1400, 'curious'); bubble(B('b-words'), w + '!', 1500); }
    setTimeout(() => d.lookAt(null), 1500); c._b = false;
  });
  B('wordGrid').appendChild(c);
});
SCENES['s-words'] = { enter() { $$('#wordGrid .wcard').forEach(c => c.classList.remove('flipped')); const d = D('d-words'); d.setMood('curious'); setTimeout(() => bubble(B('b-words'), 'Tap a card!', 1800), 900); } };

/* ═════ 4 · body ═════ */
const BODY = [ // word, rig part, rig point, label side, label y
  ['head', 'crest', [250, 40], 'L', 270], ['wings', 'wings', [92, 430], 'L', 600], ['legs', 'legs', [290, 560], 'L', 800],
  ['eyes', 'eyes', [300, 176], 'R', 390], ['beak', 'beak', [262, 292], 'R', 540], ['tail', 'tail', [462, 410], 'R', 690],
];
(() => {
  const L0 = 660, T0 = 180, k = 600 / 580, svg = B('bodyLines');
  BODY.forEach(([w, part, [px, py], side, ly], i) => {
    const X = L0 + (px + 40) * k, Y = T0 + (py + 70) * k;
    const lab = document.createElement('button'); lab.className = 'label'; lab.textContent = w; lab.dataset.a = 'pop'; lab.dataset.d = 300 + i * 100;
    lab.style.top = ly + 'px'; if (side === 'L') lab.style.right = (1920 - 560) + 'px'; else lab.style.left = '1340px';
    const lx = side === 'L' ? 560 : 1340;
    const line = el('line', { x1: lx, y1: ly + 34, x2: X, y2: Y }, svg); el('circle', { cx: X, cy: Y, r: 11 }, svg);
    lab.addEventListener('click', () => {
      $$('#bodyLabels .label').forEach(x => x.classList.toggle('on', x === lab)); $$('#bodyLines line').forEach(x => x.classList.toggle('on', x === line));
      const d = D('d-body'); d.highlight(part); speak(w, null); bubble(B('b-body'), `My ${w}!`, 1500); sfx.pop(i);
    });
    B('bodyLabels').appendChild(lab);
  });
})();
SCENES['s-body'] = { enter() { $$('#bodyLabels .label,#bodyLines line').forEach(x => x.classList.remove('on')); D('d-body').setMood('happy');
  $$('#bodyLines line').forEach((l, i) => { const len = Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value);
    l.animate([{ strokeDashoffset: len, opacity: 0 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 700, delay: 500 + i * 100, easing: 'ease-out', fill: 'backwards' }); }); } };

/* ═════ 5 · home ═════ */
B('mapSvg').innerHTML = ART.map;
let zoomed = false;
function setZoom(z) {
  zoomed = z; const m = B('mapInner'), t = D('d-tiny');
  m.animate([{ transform: `scale(${z ? 1 : 3.2})` }, { transform: `scale(${z ? 3.2 : 1})` }], { duration: 1100, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
  t.animate([{ opacity: z ? 0 : 1 }, { opacity: z ? 1 : 0 }], { duration: 500, delay: z ? 700 : 0, fill: 'forwards' });
  B('pinLabel').animate([{ opacity: z ? 1 : 0 }, { opacity: z ? 0 : 1 }], { duration: 300, fill: 'forwards' });
  B('pin').animate([{ opacity: z ? 1 : 0 }, { opacity: z ? 0 : 1 }], { duration: 300, fill: 'forwards' });
  B('zoomBtn').textContent = z ? 'Zoom out' : 'Zoom in'; sfx.whoosh();
  if (z) setTimeout(() => { t.setMood('happy'); t.hop(40); speak('Mauritius', null); }, 1200);
}
B('zoomBtn').addEventListener('click', () => setZoom(!zoomed));
B('pin').addEventListener('click', () => setZoom(true));
SCENES['s-home'] = { enter() {
  if (zoomed) { zoomed = false; B('mapInner').getAnimations().forEach(a => a.cancel()); D('d-tiny').getAnimations().forEach(a => a.cancel()); ['pin', 'pinLabel'].forEach(id => B(id).getAnimations().forEach(a => a.cancel())); B('zoomBtn').textContent = 'Zoom in'; }
  B('pin').animate([{ transform: 'translateY(-300px)', opacity: 0 }, { transform: 'translateY(0) scale(1.2,.8)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 900, easing: 'ease-in', fill: 'backwards' });
  $$('#facts .fact').forEach((f, i) => popEl(f, 900 + i * 220));
  const ring = $('#mauritius .ring'); ring.animate([{ transform: 'scale(.4)', opacity: .9 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 1600, iterations: Infinity });
} };

/* ═════ 6 · food ═════ */
const FOODS = [['fruit', 'f_fruit', 1], ['seeds', 'f_seeds', 1], ['nuts', 'f_nuts', 1], ['pizza', 'f_pizza', 0], ['ice cream', 'f_icecream', 0], ['a burger', 'f_burger', 0]];
const FOOD_POS = [[150, 330], [400, 330], [650, 330], [150, 580], [400, 580], [650, 580]];
let fed = 0;
function foodReset() {
  fed = 0; B('foods').innerHTML = ''; B('ate').innerHTML = '';
  shuffle(FOODS).forEach(([name, art, ok], i) => {
    const f = document.createElement('button'); f.className = 'food'; f.innerHTML = `<svg viewBox="0 0 200 200">${ART[art]}</svg>`;
    f.style.left = FOOD_POS[i][0] + 'px'; f.style.top = FOOD_POS[i][1] + 'px'; popEl(f, 500 + i * 90);
    f.addEventListener('click', async () => {
      if (f._busy) return; const d = D('d-food');
      if (!ok) { shakeEl(f); oops(d, 1200, 'curious'); bubble(B('b-food'), `No ${name.replace('a ', '')}, thank you!`, 1700); return; }
      f._busy = true; sfx.pop(fed); d.lookAt(-.8, .2); d.setMood('alert');
      await flyTo(f, 1335, 562, { arc: 260, dur: 700, spin: 200, endScale: .15 });
      f.classList.add('used'); d.lookAt(null); d.munch(1.6); bubble(B('b-food'), 'Yum!', 1200); tone(220, 180, .1, 'square', .08); setTimeout(() => tone(240, 190, .1, 'square', .08), 180);
      const s = document.createElement('span'); s.className = 'fact'; s.textContent = `Dodos ate ${name}.`; B('ate').appendChild(s); popEl(s); speak(`Dodos ate ${name}.`, null);
      if (++fed === 3) { setTimeout(() => { d.setMood('love'); d.cheer(); sfx.tada(); confetti(1430, 500, 100); bubble(B('b-food'), 'I’m full!', 2000); }, 1700); }
      else setTimeout(() => d.setMood('curious'), 1700);
    });
    B('foods').appendChild(f);
  });
}
SCENES['s-food'] = { enter() { foodReset(); D('d-food').setMood('curious'); setTimeout(() => bubble(B('b-food'), 'I’m hungry!', 1800), 900); } };

/* ═════ 7 · could / couldn't ═════ */
const VERBS = [['walk', 'v_walk', 1, 'walk'], ['fly', 'v_fly', 0, 'flap'], ['run', 'v_run', 1, 'walk'], ['climb trees', 'v_climb', 0, 'shake'], ['eat fruit', 'v_eat', 1, 'munch'], ['make nests', 'v_nest', 1, 'nod']];
let vOrder = [], vI = 0, vLock = false, vMiss = false;
function vShow() {
  const c = B('vcard'); if (vI >= vOrder.length) { c.style.visibility = 'hidden'; const d = D('d-could'); d.setMood('love'); d.cheer(); sfx.tada(); confetti(960, 500, 110);
    bubble(B('b-could'), `${pts.could} of 6 first time!`, 2600); return; }
  c.style.visibility = 'visible'; const [w, art] = vOrder[vI]; $('svg', c).innerHTML = ART[art]; $('b', c).textContent = w; vLock = false; vMiss = false;
  c.animate([{ transform: 'translateY(-260px) rotate(-8deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.1,.9)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'ease-in' });
}
async function vPick(yes) {
  if (vLock || vI >= vOrder.length) return; const [w, , ok, act] = vOrder[vI], d = D('d-could'), bk = B(yes ? 'bkYes' : 'bkNo');
  if (+yes !== ok) { vMiss = true; shakeEl(bk); shakeEl(B('vcard')); oops(d, 1100); bubble(B('b-could'), 'Hmm, no…', 1200); return; }
  vLock = true; right(); if (!vMiss) pts.could++;
  const c = B('vcard'), ghost = c.cloneNode(true); ghost.id = ''; ghost.style.zIndex = 15; c.parentNode.appendChild(ghost); c.style.visibility = 'hidden';
  await flyTo(ghost, yes ? 190 : 1330, 600, { arc: 160, dur: 620, spin: yes ? -30 : 30, endScale: .3 }); ghost.remove();
  const chip = document.createElement('span'); chip.textContent = w; $('.in', bk).appendChild(chip); popEl(chip); squishEl(bk);
  const line = `Dodos ${ok ? 'could' : 'couldn’t'} ${w}.`; bubble(B('b-could'), line, 1800); speak(line, null);
  if (act === 'flap') { d.flap(); setTimeout(() => d.setMood('sad'), 900); setTimeout(() => d.setMood('calm'), 2200); }
  else if (act === 'shake') { d.shake(); } else d[act](act === 'walk' ? 1.6 : undefined);
  await wait(1900); vI++; vShow();
}
B('bkYes').addEventListener('click', () => vPick(true)); B('bkNo').addEventListener('click', () => vPick(false));
SCENES['s-could'] = { enter() { pts.could = 0; vOrder = shuffle(VERBS); vI = 0; $$('#s-could .in').forEach(x => x.innerHTML = ''); D('d-could').setMood('curious'); vShow(); } };

/* ═════ 8 · life cycle ═════ */
B('lifeEgg').innerHTML = ART.egg;
(() => { const s = B('lifeArrows'); [[560, 760], [1180, 1380]].forEach(([a, b]) =>
  el('path', { d: `M${a} 420 Q${(a + b) / 2} 330 ${b} 420`, fill: 'none', stroke: '#3A2B5C', 'stroke-width': 7, 'stroke-dasharray': '4 16', 'stroke-linecap': 'round', class: 'arr' }, s));
  [[760, 420], [1380, 420]].forEach(([x, y]) => el('path', { d: `M${x - 26} ${y - 22} L${x} ${y} L${x - 32} ${y + 6}`, fill: 'none', stroke: '#3A2B5C', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'arr' }, s)); })();
const LIFE = ['The mum laid one big egg.', 'A chick hatched. It was small and fluffy.', 'It grew big — about 1 metre tall!'];
let lifeI = 0;
$$('#s-life .plate').forEach(p => p.addEventListener('click', () => {
  const i = +p.dataset.st; if (i !== lifeI) { if (i > lifeI) shakeEl(p); return; }
  lifeI++; const cap = $('.cap', p.parentNode); cap.textContent = LIFE[i]; popEl(cap); squishEl(p); sfx.pop(i * 2); speak(LIFE[i], null);
  [...p.children].forEach(c => c.style.opacity = 1);
  if (i === 0) $('svg', p).animate([{ transform: 'none' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(9deg)' }, { transform: 'none' }], { duration: 700, iterations: 2 });
  if (i === 1) { const d = D('d-chick'); d.animate([{ transform: 'translateY(200px)' }, { transform: 'translateY(-30px)', offset: .7 }, { transform: 'none' }], { duration: 800, easing: 'ease-out' }); d.setMood('happy'); d.hop(40); }
  if (i === 2) { const d = D('d-adult'); d.animate([{ transform: 'scale(.4)', transformOrigin: '50% 100%' }, { transform: 'scale(1.1)', offset: .7 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' }); d.setMood('happy'); setTimeout(() => d.cheer(), 600); setTimeout(sfx.tada, 700); }
  if (i > 0) { const arr = $$('#lifeArrows .arr'); [arr[i - 1], arr[i + 1]].forEach(a => a && a.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 500, fill: 'forwards' })); }
  $$('#s-life .plate')[lifeI] && $$('#s-life .plate')[lifeI].animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 900, iterations: 3, delay: 1200 });
}));
SCENES['s-life'] = { enter() {
  lifeI = 0; $$('#s-life .cap').forEach(c => c.textContent = ''); $$('#lifeArrows .arr').forEach(a => { a.getAnimations().forEach(x => x.cancel()); a.style.opacity = .2; });
  $$('#s-life .plate').forEach(p => [...p.children].forEach(c => c.style.opacity = .12));
  D('d-chick').setMood('calm', true); D('d-adult').setMood('calm', true);
  $$('#s-life .plate')[0].animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 900, iterations: 3, delay: 1200 });
} };

/* ═════ 9 · story ═════ */
['ship', 'animals', 'empty'].forEach((k, i) => $(`#s-story .panel[data-p="${i}"] svg`).innerHTML = ART[k]);
let storyI = 0;
$$('#s-story .panel').forEach(p => p.addEventListener('click', () => {
  const i = +p.dataset.p; if (i !== storyI) return; storyI++;
  p.classList.remove('hide'); squishEl(p); sfx.flip(); speak($('p', p).textContent, null);
  ['svg', 'p', '.yr'].forEach((s, k) => $(s, p).animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: k * 150, easing: 'ease-out', fill: 'backwards' }));
  if (i === 2) setTimeout(() => {
    const b = B('banner'), d = D('d-story');
    b.animate([{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    d.animate([{ opacity: 0, transform: 'translateY(80px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 500, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    setTimeout(() => { d.setMood('love'); d.emit('heart', 4); speak(b.textContent.trim(), null); }, 1100);
  }, 2600);
}));
SCENES['s-story'] = { enter() { storyI = 0; $$('#s-story .panel').forEach(p => p.classList.add('hide'));
  ['banner', 'd-story'].forEach(id => { B(id).getAnimations().forEach(a => a.cancel()); B(id).style.opacity = 0; }); } };

/* ═════ 10 · grammar ═════ */
const GRAM = [['The dodo', 'a bird.', ['was', 'were'], 0], ['Dodos', 'big and round.', ['was', 'were'], 1], ['They', 'walk and run.', ['could', 'couldn’t'], 0], ['They', 'fly.', ['could', 'couldn’t'], 1]];
GRAM.forEach(([a, b, opts, ans], i) => {
  const ln = document.createElement('div'); ln.className = 'gline'; ln.dataset.a = 'rise'; ln.dataset.d = 250 + i * 120;
  ln.innerHTML = `<span>${a} <span class="gap">?</span> ${b}</span><span class="opts">${opts.map((o, k) => `<button class="chip" data-k="${k}">${o}</button>`).join('')}</span>`;
  $$('.chip', ln).forEach(ch => ch.addEventListener('click', () => {
    if (ln._done) return; const d = D('d-gram');
    if (+ch.dataset.k !== ans) { ln._miss = true; shakeEl(ch); oops(d, 1000); return; }
    ln._done = true; if (!ln._miss) pts.gram++; const g = $('.gap', ln); g.textContent = opts[ans]; g.classList.add('done'); popEl(g); right(); ch.classList.add('on');
    happy(d); speak(`${a} ${opts[ans]} ${b}`, null);
    if ($$('#glines .gline').every(x => x._done)) setTimeout(() => { d.cheer(); sfx.tada(); bubble(B('b-gram'), 'Brilliant!', 1800); confetti(1650, 480, 90); }, 1200);
  }));
  B('glines').appendChild(ln);
});
SCENES['s-gram'] = { enter() { pts.gram = 0; $$('#glines .gline').forEach(l => { l._done = l._miss = false; const g = $('.gap', l); g.textContent = '?'; g.classList.remove('done'); $$('.chip', l).forEach(c => c.classList.remove('on')); });
  D('d-gram').setMood('curious'); setTimeout(() => bubble(B('b-gram'), 'Help me!', 1600), 900); } };

/* ═════ 11 · quiz ═════ */
const QUIZ = [
  ['Where did dodos live?', ['in Africa', 'on Mauritius', 'in Madagascar'], 1],
  ['Could dodos fly?', ['Yes, they could.', 'Yes, very high!', 'No, they couldn’t.'], 2],
  ['What did dodos eat?', ['fruit and seeds', 'pizza', 'fish and chips'], 0],
  ['How many eggs did a dodo mum lay?', ['ten', 'one', 'five'], 1],
  ['How tall was a dodo?', ['about 10 cm', 'about 3 metres', 'about 1 metre'], 2],
];
let qI = 0, qLock = false, qD = [];
function qShow() {
  qLock = false; const [q, as] = QUIZ[qI]; B('qTag').textContent = `Question ${qI + 1} of ${QUIZ.length}`; B('qQ').textContent = q; B('qFb').textContent = '';
  qD.forEach((d, i) => d.classList.toggle('on', i === qI));
  B('qAns').innerHTML = as.map((a, k) => `<button class="ans" data-k="${k}" style="min-width:620px;justify-content:flex-start"><span class="k">${'ABC'[k]}</span>${a}</button>`).join('');
  $$('#qAns .ans').forEach((b, k) => { b.animate([{ transform: 'translateX(-80px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: k * 90, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
    b.addEventListener('click', () => qPick(b, k)); });
}
async function qPick(b, k) {
  if (qLock) return; const ans = QUIZ[qI][2], d = D('d-quiz');
  if (k !== ans) { b.classList.add('bad'); shakeEl(b); oops(d); qD[qI].classList.add('no'); return; }
  qLock = true; b.classList.add('good'); right(); squishEl(b); if (!qD[qI].classList.contains('no')) { qD[qI].classList.add('ok'); pts.quiz++; }
  happy(d); bubble(B('b-quiz'), 'Yes!', 1100); const r = b.getBoundingClientRect(); const [x, y] = toStage(r.right, r.top); confetti(x - 40, y, 40, .6);
  await wait(1500);
  if (++qI < QUIZ.length) qShow();
  else { qD.forEach(x => x.classList.remove('on')); B('qQ').textContent = `You got ${pts.quiz} of ${QUIZ.length}!`; B('qAns').innerHTML = ''; d.cheer(); sfx.tada(); confetti(960, 400, 140); }
}
SCENES['s-quiz'] = { enter() { qI = 0; pts.quiz = 0; qD = dots(B('qDots'), QUIZ.length); qShow(); D('d-quiz').setMood('curious'); } };

/* ═════ 12 · build the word (ElevenLabs Elliot says it) ═════ */
const WORD = 'DODO', POOL = ['D', 'O', 'D', 'O', 'A', 'K'];
const SLOT_X = i => 560 + i * 180, SLOT_Y = 300;
const TILE_POS = [[500, 540], [660, 580], [820, 530], [980, 590], [1140, 540], [1290, 590]];
let step = 0;
WORD.split('').forEach((_, i) => { const s = document.createElement('div'); s.className = 'slot'; s.style.left = SLOT_X(i) + 'px'; s.style.top = SLOT_Y + 'px'; B('slots').appendChild(s); });
function buildReset() {
  step = 0; B('tiles').innerHTML = ''; B('replay').style.display = 'none';
  shuffle(POOL).forEach((L, i) => {
    const t = document.createElement('button'); t.className = 'tile'; t.innerHTML = `<span class="in" style="animation-delay:${-i * .53}s">${L}</span>`;
    const [x, y] = TILE_POS[i]; t.style.left = x + 'px'; t.style.top = y + 'px'; t.dataset.l = L; t._rot = (i % 2 ? 1 : -1) * (3 + i); t.style.transform = `rotate(${t._rot}deg)`;
    t.animate([{ transform: 'translateY(240px) scale(.4)', opacity: 0 }, { transform: `rotate(${t._rot}deg)`, opacity: 1 }], { duration: 700, delay: 500 + i * 80, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
    t.addEventListener('click', () => pick(t)); B('tiles').appendChild(t);
  });
  const d = D('d-build'); d.setMood('curious'); d.lookAt(-.8, .3); setTimeout(() => d.lookAt(null), 1500);
}
async function pick(t) {
  if (t.classList.contains('placed') || t._busy || step >= WORD.length) return; const d = D('d-build');
  if (t.dataset.l !== WORD[step]) { oops(d, 1100, 'curious'); shakeEl(t); return; }
  t._busy = true; t.classList.add('placed'); const i = step++; sfx.pop(i);
  const x1 = SLOT_X(i) + 5, y1 = SLOT_Y + 6; d.lookAt(clamp((x1 - 1600) / 700, -1, 1), -.4);
  t.style.transform = `rotate(${t._rot}deg)`;
  await flyTo(t, x1, y1, { arc: 220, dur: 620, spin: 360 - t._rot });
  t.getAnimations().forEach(a => a.cancel()); t.style.left = x1 + 'px'; t.style.top = y1 + 'px'; t.style.transform = 'none'; squishEl(t);
  const sl = $$('.slot')[i]; sl.classList.remove('glow'); void sl.offsetWidth; sl.classList.add('glow');
  d.lookAt(null); happy(d, 900, 'curious'); t._busy = false;
  if (step === WORD.length) win();
}
async function win() {
  const d = D('d-build'); await wait(250); sfx.tada(); confetti(900, 380, 160); d.cheer();
  $$('.tile.placed').forEach((t, i) => t.animate([{ transform: 'none' }, { transform: 'translateY(-60px) scale(1.12,.92)' }, { transform: 'translateY(0) scale(1.1,.9)' }, { transform: 'none' }], { duration: 700, delay: i * 90, easing: 'ease-out' }));
  await wait(1200); d.setMood('love'); bubble(B('b-build'), 'Dodo!', 1600); playVoice('dodo', d); pts.build = 1;
  B('replay').style.display = 'inline-flex'; popEl(B('replay'));
}
B('replay').addEventListener('click', () => { const d = D('d-build'); playVoice('dodo', d); d.nod(); bubble(B('b-build'), 'Dodo!', 1400); });
B('reset').addEventListener('click', () => { sfx.whoosh(); buildReset(); });
SCENES['s-build'] = { enter() { buildReset(); } };

/* ═════ 13 · finale ═════ */
B('nestBack').innerHTML = NEST_BACK; B('nestFront').innerHTML = NEST_FRONT; B('egg').innerHTML = EGG_CRACK('fin');
const STAR = '<svg viewBox="-50 -50 100 100"><path d="M0 -44L13 -14L46 -12L20 9L29 42L0 24L-29 42L-20 9L-46 -12L-13 -14Z" fill="FILL" stroke="#3A2B5C" stroke-width="6" stroke-linejoin="round"/></svg>';
let hatchRun = 0;
async function hatch() {
  const run = ++hatchRun, alive = () => run === hatchRun && slides[cur].id === 's-end';
  const egg = B('egg'), top = $('.eggTop', egg), crack = $('.crack', egg), baby = D('baby'), a = D('d-endA'), b = D('d-endB');
  [egg, top, baby].forEach(x => x.getAnimations().forEach(y => y.cancel()));
  crack.style.strokeDashoffset = 320; baby.style.opacity = 0;
  a.setMood('happy'); b.setMood('curious'); a.lookAt(.8, .5); b.lookAt(-.8, .5);
  await wait(1300);
  for (let k = 0; k < 3 && alive(); k++) { tone(300 + k * 60, 260, .12, 'triangle', .15);
    await egg.animate([{ transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' }).finished;
    crack.style.strokeDashoffset = 320 - (k + 1) * 107; await wait(220); }
  if (!alive()) return;
  sfx.pop(5); top.style.transformBox = 'fill-box'; top.style.transformOrigin = '50% 100%';
  top.animate([{ transform: 'none' }, { transform: 'translate(70px,-260px) rotate(160deg)', opacity: 1, offset: .7 }, { transform: 'translate(110px,-160px) rotate(260deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
  egg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 350, fill: 'forwards' });
  baby.style.opacity = 1; baby.setMood('alert', true);
  baby.animate([{ transform: 'translateY(330px)' }, { transform: 'translateY(-40px)', offset: .6 }, { transform: 'translateY(12px)', offset: .82 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  confetti(960, 640, 140, .8); sfx.tada();
  await wait(700); if (!alive()) return;
  baby.setMood('happy'); baby.hop(60); a.lookAt(null); b.lookAt(null); a.setMood('love'); b.setMood('happy'); a.dance(4); b.dance(4);
  await wait(1200); if (!alive()) return; baby.wave(); speak('Goodbye!', baby);
}
SCENES['s-end'] = { enter() {
  const got = (pts.tf || 0) + (pts.could || 0) + (pts.gram || 0) + (pts.quiz || 0), max = MAX.tf + MAX.could + MAX.gram + MAX.quiz;
  const played = ['tf', 'could', 'gram', 'quiz'].some(k => k in pts), n = !played ? 3 : got / max >= .8 ? 3 : got / max >= .5 ? 2 : 1;
  B('endSub').textContent = played ? `You are a dodo expert! ${got} of ${max} right the first time.` : 'You are a dodo expert!';
  B('stars').innerHTML = [0, 1, 2].map(i => STAR.replace('FILL', i < n ? '#FFC93C' : 'rgba(255,255,255,.25)')).join('');
  $$('#stars svg').forEach((s, i) => s.animate([{ transform: 'scale(0) rotate(-180deg)' }, { transform: 'scale(1.3) rotate(10deg)', offset: .7 }, { transform: 'none' }], { duration: 800, delay: 900 + i * 220, easing: 'ease-out', fill: 'backwards' }));
  setTimeout(() => [0, 1, 2].forEach(i => setTimeout(() => i < n && tone(660 + i * 220, 900 + i * 220, .2, 'triangle', .14), i * 220)), 900);
  hatch();
} };

/* ═════ start ═════ */
let last = performance.now();
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  updateWorld(dt, t); ChubbyDodo.tick(dt, t); updateConfetti(dt); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
go(Math.max(0, Math.min(slides.length - 1, (+new URLSearchParams(location.search).get('s') || 1) - 1)), true);
