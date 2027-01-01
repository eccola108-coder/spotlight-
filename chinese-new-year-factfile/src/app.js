/* Chinese New Year, the factfile: the pages, the scroll and exercise 2. */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const TASK = 3, LAST = 4;              // 0 cover, 1-2 the article, 3 the factfile, 4 the finished scroll
const ALL = GAPS.length, PW = PANO.size[0] / 2, PH = PANO.size[1] / 2;
let page = 0, gi = 0, scale = 1, W = 1600, H = 900, spoken = null, opening = 0;
const state = GAPS.map(() => ({ tried: [], done: false }));

/* ---------- quiet water drops ---------- */
const Drops = (() => {
  let ac, out;
  const wake = () => {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      ac = new C();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1500;
      out = ac.createGain(); out.gain.value = .2;
      out.connect(lp); lp.connect(ac.destination);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    return true;
  };
  const drop = (f, t = 0, v = 1) => {
    if (!wake()) return;
    const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + .01 + t;
    o.frequency.setValueAtTime(f * 1.5, at);
    o.frequency.exponentialRampToValueAtTime(f, at + .05);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v, at + .008);
    g.gain.exponentialRampToValueAtTime(.001, at + .34);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + .4);
  };
  return { wake, turn: () => drop(392, 0, .5), right: () => { drop(523); drop(659, .13); drop(784, .26, .8); }, wrong: () => { drop(330, 0, .8); drop(262, .14, .7); }, tap: () => drop(440, 0, .35), all: () => [523, 587, 659, 784, 880].forEach((f, i) => drop(f, i * .12, .8)) };
})();

/* ---------- voice: every sentence of the article, only after a tap ---------- */
const VOICE = {};                     // filled by build.mjs after the page has started
const player = new Audio();
const clip = {};                      // Safari plays a blob more reliably than a long data: address
const blob = id => clip[id] || (clip[id] = URL.createObjectURL(new Blob([Uint8Array.from(atob(VOICE[id].split(',')[1]), c => c.charCodeAt(0))], { type: 'audio/mpeg' })));
let saying = null;
const play = src => { player.src = src; player.play().catch(() => {}); };
const say = id => { player.pause(); if (VOICE[id]) { saying = id; play(blob(id)); } else Drops.tap(); };
player.addEventListener('error', () => { if (saying && player.src.startsWith('blob:')) play(VOICE[saying]); });
['ended', 'pause'].forEach(n => player.addEventListener(n, () => $('cap').classList.remove('say')));

/* ---------- a picture that fills a box; the point f comes to the point at, z = how much nearer ---------- */
function frame(el, iw, ih, box, f, at, z, soft) {
  const k = Math.max(box.w / iw, box.h / ih) * z;
  const x0 = box.x || 0, y0 = box.y || 0;
  const tx = Math.min(x0, Math.max(x0 + box.w - iw * k, x0 + at[0] - f[0] * iw * k));
  const ty = Math.min(y0, Math.max(y0 + box.h - ih * k, y0 + at[1] - f[1] * ih * k));
  el.style.transition = soft ? `transform ${soft}s cubic-bezier(.45,.05,.2,1)` : 'none';
  el.style.transform = `matrix(${k},0,0,${k},${tx},${ty})`;
}
document.querySelectorAll('.pano').forEach(p => Object.assign(p.style, { width: PW + 'px', height: PH + 'px' }));

/* the wide scroll behind the cover and beside the article */
const SIDE = .56;
function look(p, soft) {
  const el = $('wide');
  if (page === 0) return frame(el, PW, PH, { w: innerWidth, h: innerHeight }, [.765, .56], [innerWidth * .74, innerHeight * .56], 1, soft);
  const x = innerWidth && W * SIDE * scale, a = LOOK[p] || (page === 1 ? [.17, .6, 1] : [.66, .55, 1]);
  const b = { x, y: 0, w: innerWidth - x, h: innerHeight };
  frame(el, PW, PH, b, a, [b.w / 2, b.h * .4], a[2], soft);      // above the card with the Russian
}
function glide(at, soft) {            // the finished scroll
  const b = $('band').firstElementChild, a = AT[at] || AT.all;
  frame($('long'), PW, PH, { w: b.clientWidth, h: b.clientHeight }, a, [b.clientWidth / 2, b.clientHeight * (a[2] > 1 ? .52 : .5)], a[2], soft);
}

/* ---------- pictures arrive after the page has started ---------- */
const have = {};
window.PIC = (name, src) => {
  const im = new Image();
  im.onload = () => {
    have[name] = im;
    if (name === 'roller') document.documentElement.style.setProperty('--roller', `url(${src})`);
    else if (name === 'pano0' || name === 'pano') {
      if (name === 'pano0' && have.pano) return;
      let s = $('panocss');
      if (!s) { s = document.createElement('style'); s.id = 'panocss'; document.head.append(s); }
      s.textContent = `.pano{background-image:url(${src})}`;
    } else if (name[0] === 'm') { const e = $('miss').children[+name[1] - 1]; e.style.backgroundImage = `url(${src})`; }
    else if (shown === +name[1] - 1) paint(shown);
  };
  im.src = src;
};

/* ---------- build the pages ---------- */
function marked(s, parts) {           // parts = [[phrase, class]]
  let out = esc(s);
  parts.forEach(([p, c]) => { const q = esc(p); if (!out.includes(q)) throw Error('no "' + p + '"'); out = out.replace(q, `<span class="${c}">${q}</span>`); });
  return out;
}
const sent = id => TEXT.find(t => t.id === id);
$('do').textContent = DO;
$('rsheet').innerHTML = [[1, 2], [3, 4]].map(ps => `<div class="txt hide">${ps.map(p => `<p>${TEXT.filter(t => t.par === p).map(t =>
  `<span class="s${t.i ? ' it' : ''}" data-tap="s" data-id="${t.id}">${marked(t.s, t.pairs.map((q, k) => [q[0], 'pr p' + k]))}</span>`).join(' ')}</p>`).join('')}</div>`).join('');

// the article of the task: every word can be tapped; the proof of a gap is one group
let wn = 0;
const words = s => s.replace(/[A-Za-z’]+/g, w => `<span class="w" data-tap="w" data-w="${w.toLowerCase()}" data-n="${wn++}">${w}</span>`);
$('full').innerHTML = [1, 2, 3, 4].map(p => `<p>${TEXT.filter(t => t.par === p).map(t => {
  let html = '', rest = t.s;
  GAPS.forEach((q, i) => {
    if (q.s !== t.id) return;
    const at = rest.indexOf(q.proof);
    if (at < 0) throw Error('no proof ' + q.a);
    html += words(rest.slice(0, at)) + `<span class="mk" data-g="${i}">${words(q.proof).replace(new RegExp(`class="w"([^>]*data-w="${q.a}")`), 'class="w key"$1')}</span>`;
    rest = rest.slice(at + q.proof.length);
  });
  return `<span class="ss" data-id="${t.id}">${html}${words(rest)}</span>`;
}).join(' ')}</p>`).join('');

// the factfile; a gap never parts from its number or the comma after it
const line = (f, gap) => f.t.replace(/\{(\d)\}([,.]?)/g, (_, n, c) => gap(+n - 1, c));
const fact = gap => FACTS.map(f => f.head ? `<div class="f h"><b>${f.head}</b>${f.t ? `<span>${f.t}</span>` : ''}</div>`
  : `<div class="f" data-f="${f.id}">${f.label ? `<b>${f.label}</b>` : '<i class="li"></i>'}<span>${line(f, gap)}</span></div>`);
$('fact').innerHTML = fact((i, c) => `<span class="nw"><span class="n">${i + 1})</span><span class="gap" data-tap="gap" data-i="${i}"></span>${c}</span>`).join('');
{
  const r = fact((i, c) => `<u>${GAPS[i].a}</u>${c}`).map(h => h.replace('data-f=', 'data-tap="fact" data-f='));
  $('done').innerHTML = `<div>${r[0]}${r[1]}</div><div>${r.slice(2, 6).join('')}</div><div class="two"><div>${r.slice(6, 11).join('')}</div><div>${r[11]}</div></div>`;
  $('done').querySelectorAll('[data-f=f1],[data-f=f2]').forEach(e => e.classList.add('stack'));
}
$('seals').innerHTML = GAPS.map((_, i) => `<button data-tap="gap" data-i="${i}" aria-label="Пропуск ${i + 1}">${i + 1}</button>`).join('');
$('miss').innerHTML = PANO.miss.map(([x, y, w, h]) => `<i style="left:${x * PW}px;top:${y * PH}px;width:${w * PW}px;height:${h * PH}px"></i>`).join('');

/* ---------- exercise 2 ---------- */
let shown = -1;
const gapEl = i => $('fact').querySelector(`.gap[data-i="${i}"]`);
function paint(i) {                   // the two pictures of a place: without its thing and with it
  const p = $('show').querySelector('.pic'), w = p.clientWidth, h = p.clientHeight, [iw, ih] = PANO.close;
  [['b', i * 1 + 1 + 'b'], ['a', i * 1 + 1 + 'a']].forEach(([c, n]) => {
    const e = p.querySelector('i.' + c), im = have['p' + n];
    Object.assign(e.style, { width: iw + 'px', height: ih + 'px', backgroundImage: im ? `url(${im.src})` : 'none' });
    frame(e, iw, ih, { w, h }, PANO.mid[i], [w / 2, h * .46], 1);
    const m = new DOMMatrix(e.style.transform);
    if (c === 'a') spot = [(m.e + PANO.hot[i][0] * iw * m.a) / w, (m.f + PANO.hot[i][1] * ih * m.a) / h];
  });
}
let spot = [.5, .5];
function open(i, fresh) {             // the picture unrolls over the article; after a right answer the thing comes a moment later
  clearTimeout(opening);
  const s = $('show'), k = GAPS[i];
  s.classList.add('still');
  s.classList.toggle('full', !fresh);
  if (shown !== i) { shown = i; paint(i); }
  $('cap').innerHTML = marked(sent(k.s).s, []).replace(esc(k.proof), esc(k.proof).replace(k.a, `<b>${k.a}</b>`));
  s.offsetWidth;
  s.classList.remove('still');
  s.classList.add('on');
  if (fresh) opening = setTimeout(() => { s.classList.add('full'); Drops.right(); Fx.go(k.fx, spot, s.querySelector('.pic')); mini(); }, 1050);
}
function shut() {
  clearTimeout(opening);
  const s = $('show');
  if (s.classList.contains('on')) { s.classList.remove('on'); Fx.stop(); player.pause(); }
  mini();
}
const card = on => { $('why').classList.toggle('on', on); $('help').classList.toggle('on', on); hint(on && !state[gi].done); };
function hint(on) { document.querySelectorAll('.ss').forEach(e => e.classList.toggle('hint', on && e.dataset.id === GAPS[gi].s)); }
function mini() { [...$('miss').children].forEach((e, i) => e.classList.toggle('off', state[i].done)); }
function question() {
  const s = state[gi];
  ['b', 'a'].forEach(k => { const im = have['p' + (gi + 1) + k]; if (im && im.decode) im.decode().catch(() => {}); });   // ready before it unrolls
  GAPS.forEach((g, i) => {
    const e = gapEl(i), d = state[i].done;
    e.classList.toggle('cur', i === gi); e.classList.toggle('done', d);
    if (!d) e.textContent = ''; else if (!e.textContent) e.textContent = g.a;
    $('seals').children[i].classList.toggle('cur', i === gi);
    $('seals').children[i].classList.toggle('off', d);
  });
  document.querySelectorAll('.mk').forEach(m => m.classList.toggle('go', state[m.dataset.g].done));
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('no', !s.done && s.tried.includes(+w.dataset.n)));
  card(false);
  $('help').textContent = s.done ? 'Почему?' : 'Подсказка';
  $('why').innerHTML = s.done ? GAPS[gi].why : GAPS[gi].ru + (state.some(q => q.done) ? '' : '<small>Найдите слово в статье и нажмите на него.</small>');
  bar();
}
function fly(el, i) {                 // the word goes from the article into its gap
  const st = $('stage').getBoundingClientRect(), a = el.getBoundingClientRect(), g = gapEl(i), b = g.getBoundingClientRect(), f = $('fly');
  const fa = parseFloat(getComputedStyle(el).fontSize), fb = parseFloat(getComputedStyle(g).fontSize);
  g.textContent = '';
  f.textContent = GAPS[i].a; f.style.fontSize = fb + 'px';
  const at = (r, k) => `translate(${(r.left + r.width / 2 - st.left) / scale - f.offsetWidth / 2 * k}px, ${(r.top + r.height / 2 - st.top) / scale - f.offsetHeight / 2 * k}px) scale(${k})`;
  const land = () => { f.style.opacity = 0; if (state[i].done) g.textContent = GAPS[i].a; };
  if (calm || !f.animate) return land();
  f.style.opacity = 1;
  const an = f.animate([{ transform: at(a, fa / fb) }, { transform: at(a, fa / fb * 1.25), offset: .22 }, { transform: at(b, 1) }], { duration: 760, easing: 'cubic-bezier(.45,.05,.25,1)' });
  an.onfinish = land; an.oncancel = land;
}
function answer(el) {
  const g = GAPS[gi], s = state[gi], n = +el.dataset.n;
  if (s.done || s.tried.includes(n)) return;
  s.tried.push(n);
  if (el.dataset.w === g.a) {
    s.done = true;
    fly(el, gi);
    question();
    open(gi, true);
    if (state.every(q => q.done)) setTimeout(Drops.all, 2300);
  } else { Drops.wrong(); question(); }
}
function choose(i) {
  const on = $('show').classList.contains('on');
  Drops.tap();
  if (i === gi && on) return;
  gi = i;
  question();
  mini();
  if (state[i].done) { Fx.stop(); open(i); } else shut();
}

/* ---------- pages ---------- */
function bar() {
  const task = page === TASK;
  $('bar').style.opacity = page ? 1 : 0;
  $('back').style.visibility = page ? 'visible' : 'hidden';
  $('bar').classList.toggle('right', page === 1 || page === 2);
  $('bar').classList.toggle('ex', task);
  $('bar').classList.toggle('mid', page === 1 || page === 2);
  $('help').classList.toggle('hide', !task);
  $('score').classList.toggle('hide', page !== LAST);
  $('next').classList.toggle('hide', !page);
  $('next').classList.toggle('wait', task && !state[gi].done);
  $('next').classList.toggle('ring', task && state[gi].done);
  $('nextt').textContent = page === LAST ? 'Ещё раз' : 'Дальше';
  $('nexti').classList.toggle('hide', page === LAST);
}
function hush() {
  spoken = null;
  player.pause();
  $('rub').classList.remove('on');
  $('ru').classList.remove('on');
  document.querySelectorAll('.s.on').forEach(e => e.classList.remove('on', 'tr'));
  document.querySelectorAll('#done .on').forEach(e => e.classList.remove('on'));
}
function go(p) {
  const from = page;
  page = p;
  hush();
  const reading = p === 1 || p === 2;
  $('cover').classList.toggle('on', p === 0);
  $('read').classList.toggle('on', reading);
  $('task').classList.toggle('on', p === TASK);
  $('key').classList.toggle('on', p === LAST);
  $('world').style.visibility = p <= 2 ? 'visible' : 'hidden';
  if (reading) document.querySelectorAll('#read .txt').forEach((c, i) => c.classList.toggle('hide', i !== p - 1));
  if (p <= 2) look(null, from <= 2 && from !== p ? 1.5 : 0);
  Paper.run(p === 0);
  clearTimeout(opening);
  if (p === TASK) { question(); fit(); $('show').classList.remove('on'); mini(); } else { Fx.stop(); $('show').classList.remove('on'); }
  if (p === LAST) finish(from === TASK);
  Ink.page('p' + p);
  bar();
}
function finish(unroll) {
  $('score').textContent = `С первого раза: ${state.filter(s => s.done && s.tried.length === 1).length} из ${ALL}`;
  const b = $('band');
  layBand();
  glide('all');
  if (unroll && !calm) { b.classList.add('shut'); b.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => b.classList.remove('shut'))); }
}
function next() {
  if (page === LAST) { state.forEach(s => { s.tried = []; s.done = false; }); gi = 0; shown = -1; $('show').classList.remove('full'); Ink.reset(); Drops.turn(); return go(0); }
  if (page === TASK) {
    const left = GAPS.map((_, k) => (gi + 1 + k) % ALL).find(i => !state[i].done && i !== gi);
    if (left !== undefined) { gi = left; Drops.tap(); question(); return shut(); }
    if (!state[gi].done) return Drops.tap();
  }
  Drops.turn();
  go(page + 1);
}
function back() { if (page > 0) { Drops.turn(); go(page - 1); } }
function russian(on) {
  $('ru').classList.toggle('on', on);
  $('rub').classList.toggle('on', !on);
  const s = document.querySelector('#read .s.on');
  if (s) s.classList.toggle('tr', on);
  Drops.tap();
}
function sentence(id) {
  if (spoken === id) return say(id);          // once more
  hush();
  spoken = id;
  const t = sent(id);
  document.querySelector(`#read .s[data-id="${id}"]`).classList.add('on');
  $('ru').innerHTML = marked(t.ru, t.pairs.map((p, k) => [p[1], 'pr p' + k]));
  $('rub').classList.add('on');               // the Russian only on request
  look(id, 1.6);
  say(id);
}
function tell(id) {                           // a line of the finished factfile: its place on the scroll and its sentence
  const f = FACTS.find(q => q.id === id), e = document.querySelector(`#done [data-f="${id}"]`), same = e.classList.contains('on');
  document.querySelectorAll('#done .on').forEach(q => q.classList.remove('on'));
  if (same && !player.paused) { player.pause(); return glide('all', 1.3); }
  e.classList.add('on');
  glide(f.at, 1.5);
  say(f.s);
}

/* ---------- red and gold paper falls on the first page ---------- */
const Paper = (() => {
  const cv = $('paper'), g = cv.getContext('2d');
  let id = 0, t0 = 0;
  const C = ['#c8241c', '#e0402a', '#f2b632', '#ffd970', '#b3161b'];
  const fl = Array.from({ length: 40 }, (_, i) => ({ x: .4 + Math.random() * .62, y: Math.random(), w: 6 + Math.random() * 8, h: 4 + Math.random() * 5, v: .03 + Math.random() * .035, p: Math.random() * 6, c: C[i % C.length] }));
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  const draw = t => {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    g.clearRect(0, 0, cv.width, cv.height);
    fl.forEach(f => {
      f.y += f.v * dt; if (f.y > 1.03) { f.y = -.03; f.x = .4 + Math.random() * .62; }
      g.save();
      g.translate((f.x + Math.sin(t / 1900 + f.p) * .014) * cv.width, f.y * cv.height);
      g.rotate(f.p + t / 1600);
      g.scale(1, .25 + .75 * Math.abs(Math.sin(t / 700 + f.p * 2)));
      g.fillStyle = f.c;
      g.fillRect(-f.w * scale, -f.h * scale, f.w * 2 * scale, f.h * 2 * scale);
      g.restore();
    });
    id = requestAnimationFrame(draw);
  };
  return { size, run(on) { cancelAnimationFrame(id); id = 0; if (on && !calm) { t0 = performance.now(); id = requestAnimationFrame(draw); } else g.clearRect(0, 0, cv.width, cv.height); } };
})();

/* ---------- size: the pages always fill the whole screen, nothing is cut off ---------- */
const CUT = PH / PW;                    // the small scroll shows the whole town, never more than that
function fit() {
  // the factfile takes the largest type that leaves room for the small scroll
  const side = $('side'), fa = $('fact'), sw = side.clientWidth - 46, free = H - 84 - 16, want = Math.min(sw * .415, 290);
  const minH = H > 1000 ? want : 180;
  let f = H > 1300 ? 38 : 34;
  fa.style.lineHeight = 1.38;
  do { fa.style.fontSize = f + 'px'; f -= .5; } while (free - 30 - fa.offsetHeight < minH && f > 25);
  const mh = Math.min(free - 30 - fa.offsetHeight, (sw - 20) * CUT + 12);
  let lh = 1.38;                         // what is left gives the lines more air
  fa.style.lineHeight = lh;
  while (lh < 1.62 && free - 34 - mh - fa.offsetHeight > 20) fa.style.lineHeight = lh += .02;
  if (free - 30 - mh - fa.offsetHeight < 0) fa.style.lineHeight = lh -= .02;
  $('mini').style.flex = `0 0 ${mh}px`;
  side.style.justifyContent = 'center';
  const mi = $('mini').querySelector('.in'), mp = mi.querySelector('.pano'), w = mi.clientWidth, h = mi.clientHeight;
  const k = Math.max(w / PW, h / PH), tx = (w - PW * k) / 2, ty = Math.min(0, Math.max(h - PH * k, h * .5 - .56 * PH * k));
  mp.style.transform = $('miss').style.transform = `matrix(${k},0,0,${k},${tx},${ty})`;
  [...$('seals').children].forEach((b, i) => { const x = mi.offsetLeft + tx + PANO.seal[i][0] * PW * k; b.style.left = Math.max(44, Math.min(mi.offsetWidth - 8, x)) + 'px'; b.style.top = mi.offsetTop + (mi.offsetHeight - 2) + 'px'; });
  // the article: the largest type with which the whole text stays in sight
  const grow = (el, top, low, room) => { let q = top; do { el.style.fontSize = q + 'px'; q -= .5; } while (el.offsetHeight > room && q > low); };
  const tall = H > 1300;
  grow($('full'), tall ? 48 : 38, 20, H - 36);
  document.querySelectorAll('#read .txt').forEach(c => { const hid = c.classList.contains('hide'); c.classList.remove('hide'); grow(c, tall ? 54 : 42, 26, H - 76); c.classList.toggle('hide', hid); });
  const show = $('show');
  show.style.setProperty('--W', show.clientWidth + 'px');
  Fx.size(show.clientWidth, show.clientHeight, Math.min(2, scale * (devicePixelRatio || 1)));
  if (shown >= 0) paint(shown);
}
function layBand() {
  const d = $('done'), b = $('band');
  let f = 36;
  const w = W - 88 - 32;
  do { d.style.fontSize = f + 'px'; f -= .5; } while (H - 92 - d.offsetHeight - 24 - 34 < Math.min(w / 2.4 * .98, H > 1000 ? 620 : 470) && f > 26);
  b.style.height = Math.min(H - 92 - d.offsetHeight - 24 - 34, w / 2.4) + 'px';
  b.style.top = Math.max(24, (H - 92 - d.offsetHeight - 10 - b.offsetHeight) / 2) + 'px';
  b.style.setProperty('--W', b.clientWidth + 'px');
}
function size() {
  scale = Math.min(innerWidth / 1600, innerHeight / 900);
  W = innerWidth / scale; H = innerHeight / scale;
  Object.assign($('stage').style, { width: W + 'px', height: H + 'px', transform: `scale(${scale})` });
  Paper.size(); Ink.size(scale); fit(); layBand(); look(spoken); glide('all');
}

/* ---------- taps ---------- */
const near = (e, root, sel, far) => {          // between two lines: the nearest word or sentence
  let best = null, d0 = far * scale;
  root.querySelectorAll(sel).forEach(s => [...s.getClientRects()].forEach(r => {
    const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
    if (d < d0) { d0 = d; best = s; }
  }));
  return best;
};
let held = null;
Input.init({
  ink: Ink,
  target(e) {
    const t = e.type === 'pointerdown' ? e.target : document.elementFromPoint(e.clientX, e.clientY);
    if (!t || !t.closest) return null;
    const el = t.closest('[data-tap]');
    if (el) return el;
    if (t.closest('#sheet')) return near(e, $('full'), '.w', 22);
    if (t.closest('#rsheet')) return near(e, $('rsheet'), '.txt:not(.hide) .s', 26);
    return null;
  },
  hold(el, e) {                                // the word under the finger, large above it
    if (held && held !== el) held.classList.remove('hold');
    held = el;
    const l = $('lens'), on = el && !state[gi].done;
    if (on) {
      el.classList.add('hold');
      l.textContent = el.textContent;
      const w = l.offsetWidth, x = e.clientX / scale - w / 2, y = e.clientY / scale - (e.pointerType === 'mouse' ? 92 : 128);
      l.style.transform = `translate(${Math.max(8, Math.min(W - w - 8, x))}px, ${Math.max(6, y)}px)`;
    }
    l.classList.toggle('on', !!on);
  },
  onTap(el) {
    Drops.wake();
    const k = el.dataset.tap, was = $('why').classList.contains('on');
    if (was && k !== 'w') card(false);
    if (k === 'start') { Drops.turn(); go(1); }
    if (k === 'next') next();
    if (k === 'back') back();
    if (k === 's') sentence(el.dataset.id);
    if (k === 'rub' || k === 'ru') russian(k === 'rub');
    if (k === 'w') answer(el);
    if (k === 'gap') choose(+el.dataset.i);
    if (k === 'show') { shut(); Drops.tap(); }
    if (k === 'cap') { $('cap').classList.add('say'); say(GAPS[gi].s); if (!VOICE[GAPS[gi].s]) $('cap').classList.remove('say'); }
    if (k === 'help' && !was) { Drops.tap(); if (state[gi].done) shut(); card(true); }
    if (k === 'fact') tell(el.dataset.f);
    if (k === 'pen') { const on = Ink.toggle(); $('pen').classList.toggle('on', on); $('pen').setAttribute('aria-pressed', on); }
    if (k === 'wipe') Ink.clear();
  },
});
Ink.watch(n => $('wipe').classList.toggle('hide', !n));
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') page ? next() : go(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') back();
});
addEventListener('resize', size);
size();
go(0);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
