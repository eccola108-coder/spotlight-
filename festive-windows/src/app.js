/* Five Festive Windows: lesson logic */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const stage = $('#stage'), wait = ms => new Promise(r => setTimeout(r, ms)), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- the exercise, in the book's words and order ---------- */
const ITEMS = [
  { s: 'We make colourful _ for Christmas day.', o: ['gifts', 'displays', 'decorations'], a: 2, ru: 'Мы делаем яркие украшения к Рождеству.', p: 'make decorations' },
  { s: 'In Britain, people love to watch the _ on Guy Fawkes Night.', o: ['preparations', 'lamps', 'fireworks'], a: 2, ru: 'В Британии люди любят смотреть фейерверк в Ночь Гая Фокса.', p: 'watch the fireworks' },
  { s: 'When we _ the house for Christmas, it looks really beautiful.', o: ['build', 'decorate', 'make'], a: 1, ru: 'Когда мы украшаем дом к Рождеству, он выглядит очень красиво.', p: 'decorate the house' },
  { s: 'On Thanksgiving Day we have a big festive _.', o: ['meal', 'festival', 'game'], a: 0, ru: 'В День благодарения у нас большой праздничный обед.', p: 'have a festive meal' },
  { s: "It’s exciting when you _ gifts. You never know what you are going to get!", o: ['have', 'exchange', 'wrap'], a: 1, ru: 'Так интересно обмениваться подарками. Никогда не знаешь, что получишь!', p: 'exchange gifts' }
];
const RU = { gifts: 'подарки', displays: 'показы, выставки', decorations: 'украшения', preparations: 'приготовления', lamps: 'лампы', fireworks: 'фейерверк', build: 'строить', decorate: 'украшать', make: 'делать', meal: 'обед, еда', festival: 'фестиваль', game: 'игра', have: 'иметь', exchange: 'обмениваться', wrap: 'заворачивать' };
const CHIPS = [4, 0, 3, 1, 2];                                        // order of the phrases in the matching game
const TALK = [[2, 'How do you decorate your house?', 'We put … on the …'], [1, 'When do you watch fireworks?', 'We watch fireworks on …'], [3, 'What do you eat for a festive meal?', 'We eat … and …'], [4, 'Who do you exchange gifts with?', 'I exchange gifts with …']];
const SLIDES = ['cover', 'words', 'q0', 'q1', 'q2', 'q3', 'q4', 'match', 'talk', 'final'];

/* ---------- files packed into the page ---------- */
const bin = (b, a = 0, z = b.length) => { const s = atob(b.slice(a, z)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const url = b => URL.createObjectURL(new Blob([bin(b)], { type: 'image/webp' }));
const U = {}; for (const k in DATA.img) { U[k] = url(DATA.img[k]); DATA.img[k] = null; }
for (const [v, k] of [['day', 'day'], ['open', 'open'], ['night', 'night'], ['wallpic', 'wall']]) document.documentElement.style.setProperty('--' + v, `url("${U[k]}")`);

/* ---------- sound: quiet water drops and the recorded voice ---------- */
const Snd = (() => {
  let ac, out, buf, cur = [], timers = [];
  function on() {
    if (!ac) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      ac = new (window.AudioContext || window.webkitAudioContext)(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; out = ac.createGain(); out.gain.value = .3; lp.connect(out).connect(ac.destination); ac.drops = lp;
      const d = ac.createDelay(); d.delayTime.value = .11; const f = ac.createGain(); f.gain.value = .22; lp.connect(d); d.connect(f).connect(d); f.connect(out);
      buf = ac.decodeAudioData(bin(DATA.voice).buffer);
    }
    if (ac.state !== 'running') ac.resume();
    return buf;
  }
  for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, on, { passive: true });
  function drop(f, t = 0, v = .5) {
    if (!ac) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(f * 1.5, T); o.frequency.exponentialRampToValueAtTime(f, T + .07);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .008); g.gain.exponentialRampToValueAtTime(.001, T + .34); o.connect(g).connect(ac.drops); o.start(T); o.stop(T + .36);
  }
  function stop() { cur.forEach(s => { try { s.onended = null; s.stop(); } catch (e) {} }); cur = []; timers.forEach(clearTimeout); timers = []; }
  /* plays pieces [from, to] of the voice file; word marks call mark(i) */
  async function say(key, { skip, mark, end } = {}) {
    const b = await on(); stop(); const c = DATA.clips[key]; if (!c || !b) return end?.();
    let t = ac.currentTime + .04; const t0 = t, parts = skip ? [[c[0], c[0] + skip[0]], [c[0] + skip[1], c[1]]] : [[c[0], c[1]]]; let shift = 0;
    parts.forEach(([a, z], i) => {
      if (z - a < .05) return;
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g).connect(ac.destination);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .02); g.gain.setValueAtTime(1, t + z - a - .03); g.gain.linearRampToValueAtTime(0, t + z - a);
      s.start(t, a, z - a); cur.push(s); t += z - a;
      if (skip && i === 0) { drop(523, t - ac.currentTime + .1, .4); shift = .62 - (skip[1] - skip[0]); t += .62; }
    });
    if (mark) DATA.words[key].forEach(([a], i) => { const later = skip && a >= skip[1] - .02; timers.push(setTimeout(() => mark(i), (a + (later ? shift : 0) + .04) * 1000)); });
    timers.push(setTimeout(() => { cur = []; mark?.(-1); end?.(); }, (t - t0) * 1000 + 60));
  }
  return { say, stop, drop, good() { drop(523); drop(659, .13); drop(784, .27); }, bad() { drop(330, 0, .4); drop(262, .16, .4); }, soft(f = 392) { drop(f, 0, .32); } };
})();

/* ---------- layout ---------- */
let W = 1600, H = 900, K = 1, port = false, now = 0, busy = false, flight = 0;
const HO = { x: 0, y: 0, w: 1600, h: 1200 };                              // where the house picture lies on the stage
const DOORS = [[-3.15, 4.3], [0, 4.3], [3.15, 4.3], [-3.15, .95], [3.15, .95]], DW = 2.5, VW = 80 / 3;
const fx_ = x => (x + 5 + VW / 2) / VW, fz_ = z => (15.6 - z) / 20;
const doorRect = (i, m = 0) => { const [x, z] = DOORS[i]; return { l: fx_(x - DW / 2 - m), t: fz_(z + DW + m * .3), w: (DW + 2 * m) / VW, h: (DW + m * .6) / 20 }; };
function place(el, r, bg) {
  el.style.cssText += `;left:${r.l * HO.w}px;top:${r.t * HO.h}px;width:${r.w * HO.w}px;height:${r.h * HO.h}px`;
  if (bg) { el.style.backgroundSize = `${HO.w}px ${HO.h}px`; el.style.backgroundPosition = `${-r.l * HO.w}px ${-r.t * HO.h}px`; }
}
function layout() {
  const vw = innerWidth, vh = innerHeight; port = vw < vh * 1.02;
  if (port) { H = Math.max(1360, Math.min(1950, 900 * vh / vw)); W = Math.max(900, H * vw / vh); } else { H = 900; W = H * vw / vh; if (W < 1600) { W = 1600; H = Math.min(1250, 1600 * vh / vw); } W = Math.min(W, 1960); }
  K = Math.min(vw / W, vh / H); stage.className = stage.className.replace(/\b(land|port)\b/, port ? 'port' : 'land');
  stage.style.cssText = `width:${W}px;height:${H}px;transform:translate(${(vw - W * K) / 2}px,${(vh - H * K) / 2}px) scale(${K})`;
  HO.w = port ? Math.max(1420, W * 1.12) : Math.max(W, H * 4 / 3); HO.x = W - HO.w;
  HO.h = HO.w * .75; HO.y = port ? H - HO.h + 100 : -(HO.h - H) * .33;
  const cam = $('#cam'); cam.style.width = HO.w + 'px'; cam.style.height = HO.h + 'px'; setCam(0, 0, 1, 0);
  const ww = Math.max(W, (H - 118) / .74 * 4 / 3), wh = ww * .75; $('#wall').style.backgroundSize = `${ww}px ${wh}px`; $('#wall').style.backgroundPosition = `0 ${H - 118 - .74 * wh}px`;
  const pic = port ? Math.min(804, H - 74 - 116 - 44 - 640) : Math.min(700, H - 74 - 128); stage.style.setProperty('--pic', pic + 'px');
  $$('.patch').forEach((p, i) => place(p, doorRect(i, .335), 1)); $$('.win').forEach((p, i) => place(p, doorRect(i, .1)));
  $$('.door').forEach((d, i) => { const r = doorRect(i); place(d, r); [...d.querySelectorAll('b')].forEach((b, k) => { b.style.backgroundSize = `${HO.w}px ${HO.h}px`; b.style.backgroundPosition = `${-(r.l + (k ? r.w * .498 : 0)) * HO.w}px ${-r.t * HO.h}px`; }); });
  const f = $('#fx'), q = Math.min(1, K * (devicePixelRatio || 1)) || 1; f.width = W * q; f.height = H * q; FX.k = q; Input.size(W, H, K);
}
function setCam(x, y, s, ms = 900, e = 'cubic-bezier(.6,.02,.25,1)') { const c = $('#cam').style; c.transition = ms ? `transform ${ms}ms ${e}` : 'none'; c.transform = `translate(${HO.x + x}px,${HO.y + y}px) scale(${s})`; }
function camTo(i, ms) {                                                  // fly until window i covers the picture frame
  const r = doorRect(i), f = $('#frame'); let x = 0, y = 0, n = f; const s = f.offsetWidth / (r.w * HO.w);
  while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  setCam(x - r.l * HO.w * s - HO.x, y - r.t * HO.h * s - HO.y, s, ms);
}

/* ---------- small celebration on a canvas ---------- */
const FX = {
  k: 1, p: [], run: false, sky: 0,
  go() { if (!this.run) { this.run = true; $('#fx').style.display = 'block'; this.t = performance.now(); requestAnimationFrame(t => this.tick(t)); } },
  confetti(x, y, n = 30) { if (CALM) return; const c = ['#c98a86', '#deb970', '#84a8b0', '#8dab8a', '#a996bd', '#f3e6cd']; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 260 + Math.random() * 380; this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 760, d: .985, r: 5 + Math.random() * 6, a: Math.random() * 6, w: (Math.random() - .5) * 9, l: 1.5 + Math.random() * .5, L: 2, c: c[i % 6], q: 1 }); } this.go(); },
  burst(x, y, R, c) { for (let i = 0; i < 64; i++) { const a = i * 2.39996, m = Math.sqrt((i + .5) / 64), v = R * 2.1 * m; this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 46, d: .955, r: 2.6, l: 1.9 + Math.random() * .7, L: 2.6, c: i % 5 ? c : '#fff3d6', trail: 1 }); } this.go(); },
  show(on) { clearInterval(this.sky); this.sky = 0; if (!on || CALM) { if (!on) this.p = []; return; } let n = 0; const c = ['#f0bd6c', '#e59a92', '#94cdc7', '#bda6e6', '#f3cf96'];
    const f = () => { if (n++ > 11) { clearInterval(this.sky); return; } const x = port ? 90 + Math.random() * 720 : W * (.40 + Math.random() * .57), y = port ? 480 + Math.random() * 160 : 60 + Math.random() * (x > W * .56 && x < W * .82 ? 50 : 290); this.burst(x, y, 90 + Math.random() * 70, c[n % 5]); Snd.soft([262, 294, 330, 247][n % 4]); }; f(); this.sky = setInterval(f, 850); },
  tick(t) {
    const dt = Math.min(.034, (t - this.t) / 1000); this.t = t; const c = $('#fx'), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(this.k, 0, 0, this.k, 0, 0);
    this.p = this.p.filter(o => (o.l -= dt) > 0);
    for (const o of this.p) {
      const d = Math.pow(o.d, dt * 60); o.vx *= d; o.vy = o.vy * d + o.g * dt; const x0 = o.x, y0 = o.y; o.x += o.vx * dt; o.y += o.vy * dt; g.globalAlpha = Math.min(1, o.l / (o.L * .45)); g.fillStyle = g.strokeStyle = o.c;
      if (o.trail) { g.lineWidth = o.r; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 - o.vx * .045, y0 - o.vy * .045); g.lineTo(o.x, o.y); g.stroke(); }
      else { o.a += o.w * dt; g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.scale(1, Math.cos(o.a * 1.7)); g.fillRect(-o.r, -o.r * .6, o.r * 2, o.r * 1.2); g.restore(); }
    }
    g.globalAlpha = 1; if (this.p.length || this.sky) requestAnimationFrame(q => this.tick(q)); else { this.run = false; c.style.display = 'none'; }
  }
};

/* ---------- the scenes come to life: 18 rendered frames ---------- */
const Film = (() => {
  const cv = $('#anim'), g = cv.getContext('2d'); let have = -1, frames = Promise.resolve([]), id = 0;
  async function bitmap(b) {                                              // fully unpacked beforehand, so showing a frame costs nothing
    const blob = new Blob([bin(b)], { type: 'image/webp' }); try { return await createImageBitmap(blob); } catch (e) {}
    const im = new Image(), u = URL.createObjectURL(blob); im.src = u; await im.decode().catch(() => {}); URL.revokeObjectURL(u); return im;
  }
  function load(i) {
    if (have === i) return frames; have = i; const old = frames;
    frames = (async () => { (await old).forEach(f => f.close?.()); const L = []; for (const b of DATA.film[i]) { if (have !== i) break; L.push(await bitmap(b)); } return L; })(); return frames;
  }
  async function play(i) {
    const my = ++id, F = await load(i); if (my !== id) return;
    let k = -1; const t0 = performance.now(), step = (i === 4 ? 1900 : 1640) / F.length;
    await new Promise(done => { (function f() {
      if (my !== id) return done(); const n = Math.floor((performance.now() - t0) / step);
      if (n >= F.length) return done(); if (n !== k && F[n].width) { k = n; g.drawImage(F[n], 0, 0, cv.width, cv.height); cv.style.transition = 'none'; cv.classList.add('on'); } requestAnimationFrame(f); })(); });
    return my === id;
  }
  return { load, play, stop() { id++; cv.style.transition = 'none'; cv.classList.remove('on'); }, fade() { cv.style.transition = 'opacity .35s'; cv.classList.remove('on'); } };
})();

/* ---------- state ---------- */
const S = { solved: [0, 0, 0, 0, 0], match: [0, 0, 0, 0, 0], ru: {} };
let playing = false, sel = null;
function voice(key, o = {}) { playing = true; $('#bPlay').classList.add('on'); Snd.say(key, { ...o, end() { playing = false; $('#bPlay').classList.remove('on'); o.end?.(); } }); }
function hush() { Snd.stop(); playing = false; $('#bPlay').classList.remove('on'); $$('.say').forEach(e => e.classList.remove('say')); }
const sayEl = (el, key) => { hush(); el.classList.add('say'); voice(key, { end: () => el.classList.remove('say') }); };

/* ---------- build the slides ---------- */
$('#patches').innerHTML = ITEMS.map(() => '<div class="patch"></div>').join('');
$('#shutters').innerHTML = ITEMS.map((_, i) => `<div class="door"><div class="in"><img src="${U['b' + i]}" alt=""></div><b></b><b></b></div>`).join('');
$('#wins').innerHTML = ITEMS.map((_, i) => `<div class="win" data-tap="win" data-i="${i}"></div>`).join('');
$('#key').innerHTML = ITEMS.map((q, i) => `<li data-tap="key" data-i="${i}"><i>${i + 1}</i>${q.o[q.a]}</li>`).join('');
$('#wgrid').innerHTML = ITEMS.flatMap(q => q.o).map(w => `<button class="card word" data-tap="word" data-w="${w}">${w}<span lang="ru">${RU[w]}</span></button>`).join('');
$('#prog').innerHTML = ITEMS.map((_, i) => `<div class="pw" data-tap="goto" data-i="${i}" role="button" aria-label="${i + 1}"><i></i></div>`).join('');
$('#tlist').innerHTML = TALK.map(([p, q, a], i) => `<button class="card q" data-tap="talk" data-i="${i}"><img src="${U['a' + p]}" alt=""><div><strong>${q}</strong><span>${a}</span></div></button>`).join('');
function buildMatch() {
  $('#mpics').innerHTML = ITEMS.map((q, i) => `<div class="mp${S.match[i] ? ' done' : ''}" data-tap="mpic" data-i="${i}"><img src="${U['a' + i]}" alt=""><p>${S.match[i] ? q.p : ''}</p></div>`).join('');
  $('#mchips').innerHTML = CHIPS.map(i => `<button class="card chip${S.match[i] ? ' used' : ''}" data-tap="chip" data-drag data-i="${i}">${ITEMS[i].p}</button>`).join(''); sel = null;
}
/* the words of a sentence; each one can be tapped */
const clean = w => w.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, '');
const GROUP = { 'christmas day': 1, 'guy fawkes night': 1, 'thanksgiving day': 1 };
function buildQuiz(i) {
  const q = ITEMS[i], done = S.solved[i], parts = q.s.split(' '); let n = 0, html = []; Film.stop();
  for (let k = 0; k < parts.length; k++) {
    if (parts[k][0] === '_') { html.push(`<u data-w="${n}" data-tap="say" data-k="${q.o[q.a]}" id="gapw"><span id="gap" class="${done ? 'done' : ''}">${done ? q.o[q.a] : '&nbsp;'}</span></u>${parts[k].slice(1)}`); n++; continue; }
    let m = 1; for (const L of [3, 2]) if (GROUP[parts.slice(k, k + L).map(clean).join(' ')]) { m = L; break; }
    const t = parts.slice(k, k + m), key = t.map(clean).join(' '); html.push(`<u data-w="${n}" data-e="${n + m - 1}" data-tap="say" data-k="${key}">${t.join(' ')}</u>`); n += m; k += m - 1;
  }
  $('#sent').innerHTML = html.join(' ');
  $('#opts').innerHTML = q.o.map((w, k) => `<button class="card opt${done && k === q.a ? ' ok' : ''}" data-tap="opt" data-k="${k}"><em>${'ABC'[k]}</em>${w}</button>`).join('');
  $('#pBefore').src = U['b' + i]; $('#pAfter').src = U['a' + i]; $('#plaque').textContent = i + 1; $('#ruText').textContent = q.ru;
  $('#quiz').classList.toggle('solved', !!done); $('#ru').classList.toggle('show', !!(done && S.ru[i]));
}
const mark = n => $$('#sent u').forEach(u => u.classList.toggle('say', n >= +u.dataset.w && n <= +(u.dataset.e ?? u.dataset.w)));

/* ---------- moving between slides ---------- */
const kind = n => SLIDES[n][0] === 'q' ? 'quiz' : SLIDES[n], qi = n => kind(n) === 'quiz' ? +SLIDES[n][1] : -1;
function chrome() {
  const k = kind(now), i = qi(now); stage.className = `${port ? 'port' : 'land'} s-${k}`; document.body.classList.toggle('night', k === 'final');
  $$('.pw').forEach((p, j) => { p.classList.toggle('lit', !!S.solved[j]); p.classList.toggle('cur', j === i); });
  $$('.patch').forEach((p, j) => p.classList.toggle('on', !!S.solved[j] || k === 'final'));
  $('#bPlay').hidden = k !== 'quiz'; $('#bNext span').textContent = k === 'final' ? 'Ещё раз' : 'Дальше'; $('#bNext').classList.toggle('ring', (i >= 0 && !!S.solved[i]) || (k === 'match' && S.match.every(Boolean)));
}
function view(k) { const id = k === 'cover' || k === 'final' ? 'house' : k; $$('.view').forEach(v => v.classList.toggle('on', v.id === id)); }
function shut() { $$('.door').forEach(d => d.classList.remove('live', 'open', 'knock')); }
let ahead; const warm = k => { ahead = new Image(); ahead.src = U[k]; ahead.decode?.().catch(() => {}); };     // unpack the next big picture before it is needed
let calmTill = 0, navTill = 0, flyAt = 0;                                            // a double tap never turns two pages and never answers on the new one
let skip = null;                                                          // a tap during the flight finishes it
const beat = ms => new Promise(r => { const t = setTimeout(done, ms); function done() { clearTimeout(t); r(); } if (skip === 'now') done(); else skip = done; });
async function go(n, fly = true) {
  if (n < 0 || n >= SLIDES.length || busy) return; hush(); const from = now, a = qi(from), b = qi(n), my = ++flight; now = n; if (Input.penOn) togglePen(false); FX.show(false); save();
  if (b >= 0) buildQuiz(b); if (kind(n) === 'match') buildMatch();
  if (b >= 0 && fly && !CALM) {
    busy = true; skip = null; flyAt = performance.now(); Input.page('fly'); const d = $$('.door')[b]; shut();
    chrome(); $('#bar').style.opacity = 0; stage.classList.remove('s-quiz');
    d.querySelector('img').src = U[(S.solved[b] ? 'a' : 'b') + b]; $$('.patch')[b].classList.remove('on');
    d.classList.add('live');
    if (a >= 0) { camTo(a, 0); if (!S.solved[a]) { const o = $$('.door')[a]; o.classList.add('live', 'open'); } $('#cam').offsetWidth; view('cover'); await beat(120); setCam(0, 0, 1, 850); await beat(700); if (!S.solved[a]) $$('.door')[a].classList.remove('open'); }
    else { setCam(0, 0, 1, 0); view('cover'); await beat(from === 0 ? 60 : 560); }
    Snd.soft(330); d.classList.add('open'); await beat(720); camTo(b, 980); await beat(900);
    if (my !== flight) return; busy = false; $('#bar').style.opacity = ''; chrome(); view('quiz'); skip = null; setTimeout(() => { if (my === flight) { shut(); setCam(0, 0, 1, 0); } }, 520);
  } else {
    shut(); setCam(0, 0, 1, 0); chrome(); view(kind(n)); $('#bar').style.opacity = '';
    if (kind(n) === 'final') setTimeout(() => { if (now === n) { Snd.good(); FX.show(true); } }, 2100);
  }
  Input.page(n); calmTill = performance.now() + 420; navTill = performance.now() + (kind(n) === 'final' ? 2600 : 600);
  setTimeout(() => { if (my !== flight) return; if (b >= 0) { Film.load(b); warm('a' + b); } else if (kind(n) === 'words') warm('open'); else if (kind(n) === 'talk') warm('night'); }, 560);
}
function restart() { S.solved.fill(0); S.match.fill(0); S.ru = {}; $$('.word,.q').forEach(e => e.classList.remove('show')); Input.eraseAll(); go(0, false); }

/* ---------- answering ---------- */
async function answer(btn) {
  const i = qi(now), q = ITEMS[i], k = +btn.dataset.k; if (S.solved[i]) return sayEl(btn, q.o[k]);
  if (k !== q.a) { Snd.bad(); btn.classList.remove('no'); btn.offsetWidth; btn.classList.add('no'); setTimeout(() => btn.classList.remove('no'), 900); return; }
  S.solved[i] = 1; save(); hush(); Snd.good(); btn.classList.add('ok');
  const gap = $('#gap'), R = e => { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: (r.left - s.left) / K, y: (r.top - s.top) / K, w: r.width / K, h: r.height / K }; };
  const f = document.createElement('div'); f.className = 'fly'; f.textContent = q.o[k]; const a = R(btn); f.style.fontSize = getComputedStyle($('#sent')).fontSize; stage.append(f);
  gap.textContent = q.o[k]; gap.style.color = 'transparent'; gap.classList.add('done'); const z = R(gap);
  f.animate([{ transform: `translate(${a.x + 88}px,${a.y + 12}px) scale(.8)` }, { transform: `translate(${z.x}px,${z.y}px) scale(1)` }], { duration: CALM ? 1 : 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  await wait(CALM ? 10 : 620); f.remove(); gap.style.color = ''; if (qi(now) !== i) return;
  FX.confetti(z.x + z.w / 2, z.y + z.h / 2); chrome(); await picture(i, true);
}
async function picture(i, first) {
  $('#quiz').classList.remove('solved'); if (!first) $('#quiz').classList.add('again');
  const ok = CALM || await Film.play(i); if (qi(now) !== i) return; $('#quiz').classList.add('solved'); if (ok) Film.fade();
  if (first && !playing) listen();
}
function listen() {
  const i = qi(now); if (i < 0) return; if (playing) return hush(); const key = 's' + (i + 1), w = DATA.words[key], g = +$('#gapw').dataset.w;
  voice(key, { mark, skip: S.solved[i] ? null : [w[g][0], w[g][1]] });
}
function togglePen(v = !Input.penOn) { $('#bPen').setAttribute('aria-pressed', Input.pen(v)); }

/* ---------- matching ---------- */
function tryMatch(chip, pic) {
  const a = +chip.dataset.i, b = +pic.dataset.i; if (S.match[b]) return;
  if (a !== b) { Snd.bad(); pic.classList.remove('no'); pic.offsetWidth; pic.classList.add('no'); setTimeout(() => pic.classList.remove('no'), 700); return; }
  S.match[a] = 1; save(); chip.classList.remove('sel'); chip.classList.add('used'); sel = null; pic.classList.add('done'); pic.querySelector('p').textContent = ITEMS[a].p; Snd.drop(523); Snd.drop(659, .13);
  setTimeout(() => kind(now) === 'match' && voice('p' + (a + 1)), 380);
  if (S.match.every(Boolean)) { setTimeout(() => { if (kind(now) === 'match') { FX.confetti(W / 2, H * .55, 46); chrome(); } }, 500); }
}
const over = (x, y) => document.elementFromPoint(x, y)?.closest('.mp:not(.done)');
const home = el => { el.style.transition = 'transform .3s'; el.style.transform = ''; setTimeout(() => { el.classList.remove('drag'); el.style.transition = ''; }, 300); $$('.hot').forEach(h => h.classList.remove('hot')); };
Input.drag = {
  start(el) { $$('.sel').forEach(s => s.classList.remove('sel')); sel = null; el.classList.add('drag'); Snd.soft(); },
  move(el, dx, dy, x, y) { el.style.transform = `translate(${dx}px,${dy}px)`; const o = over(x, y); $$('.mp').forEach(p => p.classList.toggle('hot', p === o)); },
  end(el, x, y) { const o = over(x, y); home(el); if (o) tryMatch(el, o); }, cancel: home
};

/* ---------- taps ---------- */
const DO = {
  next() { kind(now) === 'final' ? restart() : go(now + 1); }, back() { go(now - 1, false); }, goto(e) { if (qi(now) !== +e.dataset.i) go(2 + +e.dataset.i); },
  play: listen, pen: () => togglePen(), erase() { Input.erase(); },
  opt: answer, picture() { const i = qi(now); if (S.solved[i]) { Snd.soft(); picture(i); } }, ru() { S.ru[qi(now)] = 1; $('#ru').classList.add('show'); },
  say(e) { const k = e.dataset.k, i = qi(now); if (e.id === 'gapw' && !S.solved[i]) return;
    if (DATA.clips[k]) return sayEl(e, k); const key = 's' + (i + 1), w = DATA.words[key], n = +e.dataset.w, c = DATA.clips[key]; DATA.clips['~'] = [c[0] + w[n][0] - .02, c[0] + w[+(e.dataset.e ?? n)][1] + .03]; sayEl(e, '~'); },
  word(e) { e.classList.add('show'); sayEl(e, e.dataset.w); }, talk(e) { e.classList.add('show'); sayEl(e, 't' + (+e.dataset.i + 1)); },
  chip(e) { const s = sel === e; $$('.sel').forEach(x => x.classList.remove('sel')); sel = s ? null : e; if (sel) { e.classList.add('sel'); Snd.soft(); } },
  mpic(e) { const i = +e.dataset.i; if (S.match[i]) { hush(); voice('p' + (i + 1)); } else if (sel) tryMatch(sel, e); },
  key(e) { hush(); voice('p' + (+e.dataset.i + 1)); },
  win(e) { const i = +e.dataset.i; if (kind(now) === 'final') return DO.key(e); if (now === 0) { const d = $$('.door')[i]; Snd.soft(294 + i * 24); d.classList.add('knock'); setTimeout(() => { d.classList.remove('knock'); d.classList.add('live'); setTimeout(() => !busy && d.classList.remove('live'), 260); }, 260); } }
};
Input.onTap = el => { const t = performance.now(), k = el.dataset.tap; if (busy || t < calmTill || (t < navTill && (k === 'next' || k === 'back' || k === 'goto'))) return; DO[el.dataset.tap]?.(el); };
Input.onInk = v => { $('#bErase').hidden = !v; };
addEventListener('pointerup', e => { if (busy && e.isPrimary && performance.now() - flyAt > 600) { const s = skip; skip = 'now'; if (typeof s === 'function') s(); } }, true);
addEventListener('keydown', e => {
  if (busy || e.repeat) return; const o = { ArrowRight: () => now < SLIDES.length - 1 && go(now + 1), PageDown: () => now < SLIDES.length - 1 && go(now + 1), ArrowLeft: () => DO.back(), PageUp: () => DO.back(), l: listen, p: () => togglePen() }[e.key];
  if (o) { e.preventDefault(); o(); } else if (qi(now) >= 0) { const k = 'abc123'.indexOf(e.key.toLowerCase()); if (k >= 0 && e.key.length === 1) $$('.opt')[k % 3].dataset.k && answer($$('.opt')[k % 3]); }
});

/* ---------- start ---------- */
const hot = window.claude?.hot; function save() { try { hot?.snapshot?.(() => ({ now, solved: S.solved, match: S.match })); } catch (e) {} }
addEventListener('resize', layout); layout();
function start(d = {}) { if (d?.solved) { S.solved = d.solved; S.match = d.match || S.match; now = d.now | 0; if (qi(now) >= 0) buildQuiz(qi(now)); if (kind(now) === 'match') buildMatch(); } chrome(); view(kind(now)); layout(); Input.page(now); }
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
