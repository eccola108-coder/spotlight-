(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('#stage'), pic = $('#pic'), room = $('#room'), clock = $('#clock');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- the exercise, as printed ---------- */
const STOPS = ['now', 'in an hour', 'tomorrow', 'next week', 'next month', 'in June'];
const STOPS_RU = ['сейчас', 'через час', 'завтра', 'через неделю', 'через месяц', 'в июне'];
const ITEMS = [
  { no: 1, key: 'T', room: 'office', html: 'He is working in our <span>Southampton office</span> <mark>until June</mark>.', ru: 'Он работает в нашем офисе в Саутгемптоне до июня.',
    why: '<q>until June</q> значит «до июня». Он работает там какое-то время, а в июне это закончится. Действие временное, поэтому T.' },
  { no: 2, key: 'N', room: 'nursery', html: '<mark>Please be quiet</mark>, <span>the baby is sleeping.</span>', ru: 'Пожалуйста, потише, малыш спит.',
    why: '<q>Please be quiet</q>: просим не шуметь, потому что малыш спит прямо сейчас, в эту минуту. Поэтому N.' },
  { no: 3, key: 'T', room: 'french', html: 'I am studying French.', ru: 'Я изучаю французский язык.',
    why: 'Язык учат не одну минуту, а недели и месяцы. Учебник может быть закрыт, а я всё равно изучаю французский в это время. Слов-подсказок здесь нет, помогает смысл. Поэтому T.' },
  { no: 4, key: 'T', room: 'spanish', html: 'Georgia is having Spanish lessons <span><mark>these days</mark>.</span>', ru: 'В эти дни Джорджия берёт уроки испанского.',
    why: '<q>these days</q> значит «в эти дни, в последнее время». Уроки идут какое-то время, снова и снова. Поэтому T.' },
  { no: 5, key: 'N', room: 'rain', html: '<mark>Look!</mark> It’s raining outside.', ru: 'Смотри! На улице идёт дождь.',
    why: '<q>Look!</q> значит «Смотри!». Дождь идёт прямо сейчас, его видно в окно. Поэтому N.' },
];
const LAST = { N: 0, T: 4 };            // the last stop at which the action is still going on

/* the clock in its picture (render/clock.py info) */
const CLOCK = { at: [[.7042, .43746], [.66363, .556], [.73103, .61413], [.80025, .58087], [.80392, .48013]], unit: .16073,
  box: [.76053, .51854, .62225, .4494, .55311], teeth: [20, 13, 16, 11, 14], centres: [[-.181, .3099], [-.4313, -.1819], [-.0104, -.4237], [.42, -.2853], [.4399, .1331]],
  dial: [.73515, .51297], dialunit: .16218 };

/* ---------- pictures arrive after the page has started ---------- */
const waiting = {}, have = {};
window.PIC = (name, src) => { have[name] = src; (waiting[name] || []).forEach(f => f(src)); delete waiting[name]; };
const want = name => have[name] ? Promise.resolve(have[name]) : new Promise(r => (waiting[name] = waiting[name] || []).push(r));

/* ---------- state ---------- */
const S = { page: 'cover', i: 0, order: [0, 1, 2, 3, 4], done: [0, 0, 0, 0, 0], tried: [0, 0, 0, 0, 0], seen: [{}, {}, {}, {}, {}], placed: [0, 0, 0, 0, 0], run: false, pen: false };
const item = () => ITEMS[S.i];

/* ---------- quiet water drops ---------- */
let ac, out;
function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = .26;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
    const d = ac.createDelay(.4), g = ac.createGain(); d.delayTime.value = .13; g.gain.value = .18;
    out.connect(lp); lp.connect(ac.destination); lp.connect(d); d.connect(g); g.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function drop(f, at = 0, v = 1) {
  if (!ac) return;
  const t = ac.currentTime + at + .01, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .06);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .32);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + .36);
}
const sound = { tick: () => drop(330, 0, .35), right: () => [523, 659, 784].forEach((f, i) => drop(f, i * .12, .8)), wrong: () => [330, 262].forEach((f, i) => drop(f, i * .16, .7)), gear: () => drop(440, 0, .6), run: () => [392, 494, 587, 784].forEach((f, i) => drop(f, i * .16, .8)) };

/* ---------- size ---------- */
let W, H, u, tall, box = {};
function layout() {
  W = innerWidth; H = innerHeight; tall = W < H * 1.05;
  u = tall ? Math.min(W / 600, H / 1060) : Math.min(W / 1180, H / 800);
  stage.style.setProperty('--u', u + 'px'); stage.classList.toggle('tall', tall);
  // the picture covers its area; the left and upper part of it always stays in sight
  const ph = tall ? Math.round(H * (S.page === 'play' ? .66 : .62)) : H, k = Math.max(W / 1.5, ph), w = k * 1.5;
  box = { w, h: k, x: (W - w) * (S.page === 'play' ? .2 : tall ? .78 : .5), y: (ph - k) * .28 };
  Object.assign(pic.style, { left: 0, top: 0, width: W + 'px', height: ph + 'px' });
  for (const e of [room, clock]) Object.assign(e.style, { left: box.x + 'px', top: box.y + 'px', width: w + 'px', height: k + 'px' });
  const r = CLOCK.dialunit * w;
  Object.assign($('#hands').style, { left: CLOCK.dial[0] * w - r + 'px', top: CLOCK.dial[1] * k - r + 'px', width: 2 * r + 'px', height: 2 * r + 'px' });
  fitCanvas(fx, W, ph, 1); fitCanvas(reel, 252 * u, 416 * u, Math.min(2, devicePixelRatio || 1)); fitInk();
  placeGears(); drawReel(); if (S.page === 'clock') buildTray();
}
function fitCanvas(c, w, h, d) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }

/* ---------- a line of time under the letters ---------- */
function timeline(el, key, grow) {
  const c = key === 'N' ? 'var(--n)' : 'var(--t)', x = i => 14 + i * (100 / 5), last = LAST[key];
  el.innerHTML = `<div class="tl" style="--c:${c}"><div class="rail"></div><div class="run"></div>${STOPS.map((_, i) => `<i class="${i <= last ? 'in' : ''}" style="left:calc(var(--u)*14 + (100% - var(--u)*28)*${i / 5})"></i>`).join('')}<span class="a">now</span><span class="b">in June</span></div>`;
  const run = $('.run', el), full = () => run.style.width = `calc(var(--u)*24 + (100% - var(--u)*28)*${last / 5})`;
  grow ? setTimeout(full, 60) : full();
}

/* ---------- the room and its moments ---------- */
let layers = [], breath = null, shownRoom = '';
function loadRoom(name) {
  if (shownRoom === name) return;
  shownRoom = name; room.innerHTML = ''; layers = []; breath = null;
  const add = (n, z) => { const im = new Image(); im.alt = ''; im.style.zIndex = z; im.ready = false; room.append(im); want(n).then(src => { im.src = src; const ok = () => { im.ready = true; paintRoom(); }; im.decode ? im.decode().then(ok, ok) : (im.onload = ok); }); return im; };
  [0, 1, 2, 3, 4, 5, 6].forEach(k => layers.push(add(`${name}-${k}`, k === 6 ? 9 : k)));
  if (name === 'nursery') { breath = add('nursery-0b', 0); breath.style.zIndex = -1; }
}
const ease = t => t * t * (3 - 2 * t);
function show(im, o) { if (!im) return; o = im.ready ? o : 0; if (im.o === o) return; im.o = o; im.style.opacity = o; im.style.visibility = o > 0 ? 'visible' : 'hidden'; }
function paintRoom() {
  if (!layers.length) return;
  const p = Math.max(0, Math.min(5, drum.p)), a = Math.min(4, Math.floor(p)), f = p - a, op = [0, 0, 0, 0, 0, 0, 0];
  if (a === 0) { op[0] = 1; op[1] = f > .999 ? 1 : ease(f); if (f >= .999) op[0] = 0; }
  else { op[a] = 1; op[a + 1] = ease(Math.max(0, Math.min(1, (f - .36) / .28))); op[6] = f < .02 || f > .98 ? 0 : .84 * ease(1 - Math.abs(2 * f - 1)) ** .7 * Math.max(0, Math.min(1, 2 - drum.speed / 1.5)); }       // no flicker of nights when the drum is spun fast
  if (p >= 5) { op.fill(0); op[5] = 1; }
  layers.forEach((im, k) => show(im, op[k]));
  wet = item().room === 'rain' ? Math.max(0, 1 - p * 1.25) : 0;
}

/* ---------- live weather: rain behind the window panes, the blanket that rises and falls ---------- */
const fx = $('#fx'), fc = fx.getContext('2d');
let wet = 0, rainOn = false;
// the two panes and the road in the picture, as fractions of it
const PANES = [[[.027, 0], [.397, 0], [.398, .655], [.118, .655], [.085, .615], [.046, .62]], [[.412, 0], [.783, 0], [.765, .655], [.413, .655]]];
const drops = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: .45 + Math.random() * .55 }));
const rings = Array.from({ length: 16 }, () => ({ t: Math.random(), x: 0, y: 0 }));
const slides = Array.from({ length: 9 }, () => ({ x: Math.random(), y: Math.random(), v: 0, w: Math.random() * 3 }));
function weather(dt, now) {
  if (S.page !== 'play' || wet <= 0) { if (rainOn) { fc.clearRect(0, 0, fx.width, fx.height); rainOn = false; } return; }
  rainOn = true;
  const X = x => box.x + x * box.w, Y = y => box.y + y * box.h;
  fc.clearRect(0, 0, fx.width, fx.height); fc.save(); fc.beginPath();
  for (const q of PANES) { q.forEach(([x, y], i) => i ? fc.lineTo(X(x), Y(y)) : fc.moveTo(X(x), Y(y))); fc.closePath(); }
  fc.clip(); fc.lineCap = 'round';
  for (const d of drops) {
    if (!calm) { d.y += dt * (1.15 + d.z * .9); d.x -= dt * .05; } if (d.y > 1) { d.y = -.08; d.x = Math.random() * 1.05; }
    const x = X(.02 + d.x * .77), y = Y(d.y * .68), l = box.h * .042 * d.z;
    fc.strokeStyle = `rgba(236,244,250,${.42 * d.z * wet})`; fc.lineWidth = Math.max(1, box.w * .0011 * d.z); fc.beginPath(); fc.moveTo(x, y); fc.lineTo(x - l * .045, y + l); fc.stroke();
  }
  for (const r of rings) {
    r.t += dt * 1.5; if (r.t > 1 || !r.x) { r.t = calm ? .5 : 0; r.x = .03 + Math.random() * .73; r.y = .565 + Math.random() * .08; }
    const s = box.w * .013 * r.t * (1 + (r.y - .565) * 8);
    fc.strokeStyle = `rgba(232,241,248,${.55 * (1 - r.t) * wet})`; fc.lineWidth = Math.max(1, box.w * .001); fc.beginPath(); fc.ellipse(X(r.x), Y(r.y), s + 1, s * .3 + .5, 0, 0, 7); fc.stroke();
  }
  for (const s of slides) {       // drops that run down the glass
    s.w -= dt; if (s.w < 0) { s.v = .03 + Math.random() * .09; s.w = 1 + Math.random() * 3; } s.y += s.v * dt; s.v *= 1 - dt * .5; if (s.y > 1) { s.y = -.02; s.x = Math.random(); }
    const x = X(.03 + s.x * .74) + Math.sin(s.y * 40 + s.x * 9) * 1.5, y = Y(s.y * .66), r = box.w * .0032;
    fc.fillStyle = `rgba(228,239,247,${.5 * wet})`; fc.beginPath(); fc.ellipse(x, y, r * .8, r * 1.15, 0, 0, 7); fc.fill();
    fc.strokeStyle = `rgba(228,239,247,${.2 * wet})`; fc.lineWidth = r * .8; fc.beginPath(); fc.moveTo(x, y - r); fc.lineTo(x, y - r * 12); fc.stroke();
  }
  fc.restore();
}
function breathe(now) {
  if (!breath || S.page !== 'play') return;
  if (drum.p > .001 || calm) { show(breath, 0); if (layers[0] && layers[0].b) { layers[0].b = 0; paintRoom(); } return; }
  // the lower blanket lies over the higher one and fades in and out
  show(breath, 1); const o = .5 + .5 * Math.sin(now / 1000 * 1.9); layers[0].b = 1; layers[0].o = -1; layers[0].style.opacity = breath.ready ? o : 1;
}

/* ---------- the time drum ---------- */
const reel = $('#reel'), rc = reel.getContext('2d');
const drum = { p: 0, to: 0, v: 0, held: false, auto: null, at: 0, speed: 0 };
const STEP = .6, RAD = 186;
const still = k => k <= LAST[item().key];
function drawReel() {
  const c = rc, w = 252 * u, h = 416 * u, cy = h / 2, R = RAD * u, rim = 20 * u, seen = S.seen[S.i], ru = stage.classList.contains('ruon');
  c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.roundRect ? c.roundRect(0, 0, w, h, 26 * u) : c.rect(0, 0, w, h); c.clip();
  let g = c.createLinearGradient(0, 0, 0, h);
  [[0, '#a79a8c'], [.1, '#d5cabd'], [.3, '#f5efe6'], [.5, '#fffdf8'], [.7, '#f5efe6'], [.9, '#d5cabd'], [1, '#a79a8c']].forEach(s => g.addColorStop(...s));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = -1; i <= 6; i++) {       // lines between the names
    const a = (i - .5 - drum.p) * STEP; if (Math.abs(a) > 1.45) continue;
    const y = cy + R * Math.sin(a); c.fillStyle = `rgba(61,53,82,${.22 * Math.cos(a)})`; c.fillRect(rim, y, w - 2 * rim, 1.5 * u);
  }
  c.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) {
    const a = (i - drum.p) * STEP; if (Math.abs(a) > 1.4) continue;
    const q = Math.cos(a), y = cy + R * Math.sin(a); c.save(); c.translate(0, y); c.scale(1, q); c.globalAlpha = Math.min(1, .25 + q * .8);
    c.fillStyle = '#332c47'; c.font = `700 ${31 * u}px Onest, sans-serif`; c.textAlign = 'left'; c.fillText(STOPS[i], 68 * u, ru ? -11 * u : 1 * u);
    if (ru) { c.font = `600 ${21 * u}px Onest, sans-serif`; c.fillText(STOPS_RU[i], 68 * u, 18 * u); }
    lamp(c, 46 * u, 0, 11 * u, seen[i] ? (still(i) ? 1 : -1) : 0); c.restore();
  }
  for (const x of [0, w - rim]) {       // brass rims with fine notches
    g = c.createLinearGradient(x, 0, x + rim, 0); [[0, '#9a7437'], [.35, '#e9c888'], [.6, '#d3a95e'], [1, '#86632c']].forEach(s => g.addColorStop(...s)); c.fillStyle = g; c.fillRect(x, 0, rim, h);
    for (let k = -40; k < 80; k++) { const a = k * .1 - drum.p * STEP; if (Math.abs(a) > 1.5) continue; c.fillStyle = `rgba(74,48,12,${.5 * Math.cos(a)})`; c.fillRect(x + 3 * u, cy + R * 1.1 * Math.sin(a), rim - 6 * u, Math.max(.6, 2.4 * u * Math.cos(a))); }
  }
  g = c.createLinearGradient(0, 0, 0, h); [[0, 'rgba(44,30,24,.42)'], [.16, 'rgba(44,30,24,.1)'], [.32, 'rgba(44,30,24,0)'], [.68, 'rgba(44,30,24,0)'], [.84, 'rgba(44,30,24,.1)'], [1, 'rgba(44,30,24,.42)']].forEach(s => g.addColorStop(...s)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#c8953f'; c.lineWidth = 4 * u; const fh = 92 * u; c.beginPath(); c.roundRect ? c.roundRect(rim - 6 * u, cy - fh / 2, w - 2 * rim + 12 * u, fh, 14 * u) : c.rect(rim - 6 * u, cy - fh / 2, w - 2 * rim + 12 * u, fh); c.stroke();
  c.strokeStyle = 'rgba(255,246,220,.8)'; c.lineWidth = 1.2 * u; c.stroke(); c.restore();
}
function lamp(c, x, y, r, s) {
  if (s > 0) { const g = c.createRadialGradient(x, y, r * .3, x, y, r * 2.1); g.addColorStop(0, 'rgba(255,186,66,.75)'); g.addColorStop(1, 'rgba(255,186,66,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.1, 0, 7); c.fill(); }
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = s > 0 ? '#ffb938' : s < 0 ? '#59566b' : '#fff'; c.fill(); c.lineWidth = 2.4 * u; c.strokeStyle = s > 0 ? '#b97a16' : s < 0 ? '#3f3b50' : '#8d879b'; c.stroke();
  if (s > 0) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .28, 0, 7); c.fill(); }
}
function turnTo(k) { drum.to = Math.max(0, Math.min(5, k)); drum.auto = null; }
function arrived(k) {
  if (drum.at === k) return; drum.at = k; if (S.page === 'play') sound.tick(); S.seen[S.i][k] = 1;
  const d = $('#drum'); d.setAttribute('aria-valuenow', k); d.setAttribute('aria-valuetext', STOPS[k]); chevrons();
}
function chevrons() { $('.up').classList.toggle('off', drum.at === 0); $('.down').classList.toggle('off', drum.at === 5); }
function tour() {       // after the right answer time runs on by itself, once
  if ([0, 1, 2, 3, 4, 5].every(k => S.seen[S.i][k])) return;
  drum.auto = { list: [0, 1, 2, 3, 4, 5, 0], i: 0, wait: .5 };
}
function nudge() {       // on the first statement the drum rocks a little: it can be turned
  if (S.nudged || calm) return; S.nudged = 1;
  setTimeout(() => { if (S.page === 'play' && !drum.held && drum.p === 0 && !drum.auto) drum.auto = { list: [0, .2, 0], i: 0, wait: .05 }; }, 1300);
}
function spin(dt) {
  if (S.page !== 'play') return;
  const was = drum.p;
  if (drum.auto && !drum.held) {
    const q = drum.auto; if (Math.abs(drum.p - q.list[q.i]) < .004) { q.wait -= dt; if (q.wait <= 0) { q.i++; q.wait = .75; if (q.i >= q.list.length) drum.auto = null; else drum.to = q.list[q.i]; } } else if (!q.i) drum.to = 0;
  }
  if (!drum.held) {
    const d = drum.to - drum.p, max = drum.auto ? (Math.abs(d) > 1.2 ? 5 : 1.15) : 4.2;
    let sp = Math.max(-max, Math.min(max, d * 7)); drum.p += Math.abs(d) < .003 ? d : sp * dt;
  }
  drum.speed += (Math.abs(drum.p - (drum.was ?? was)) / Math.max(dt, .001) - drum.speed) * Math.min(1, dt * 14); drum.was = drum.p;
  if (drum.p !== was || drum.dirty) { drum.dirty = false; const k = Math.round(Math.max(0, Math.min(5, drum.p))); if (Math.abs(drum.p - k) < .25) arrived(k); paintRoom(); drawReel(); }
}

/* ---------- gears and hands ---------- */
const gearEls = CLOCK.at.map((_, i) => { const s = document.createElement('div'), g = document.createElement('div'); s.className = 'gshade'; g.className = 'gear'; g.innerHTML = '<img alt="">'; $('#gears').append(s, g); return [s, g]; });
[0, 1, 2, 3, 4].forEach(i => want('gear-' + i).then(src => { $('img', gearEls[i][1]).src = src; if (S.page !== 'cover') { top(); if (S.page === 'clock') buildTray(); } }));
const phase = [.2];
for (let i = 1; i < 5; i++) {       // turn every gear so that its teeth fall between the teeth of the one before
  const [ax, ay] = CLOCK.centres[i - 1], [bx, by] = CLOCK.centres[i], al = Math.atan2(by - ay, bx - ax), za = CLOCK.teeth[i - 1], zb = CLOCK.teeth[i];
  phase[i] = al + Math.PI - Math.PI / zb + (al - phase[i - 1]) * za / zb;
}
function placeGears() {
  gearEls.forEach(([s, g], i) => {
    const d = CLOCK.box[i] * CLOCK.unit * box.w, x = CLOCK.at[i][0] * box.w - d / 2, y = CLOCK.at[i][1] * box.h - d / 2, on = S.placed[i] && S.page !== 'cover';
    Object.assign(g.style, { left: x + 'px', top: y + 'px', width: d + 'px', height: d + 'px', display: on ? '' : 'none' });
    Object.assign(s.style, { left: x + d * .03 + 'px', top: y + d * .05 + 'px', width: d + 'px', height: d + 'px', display: on ? '' : 'none' });
  });
  turnGears();
}
let gearA = 0, gearV = 0, minute = 10;
function turnGears() { gearEls.forEach(([, g], i) => { const s = i % 2 ? -1 : 1; g.style.transform = `rotate(${-(phase[i] + s * gearA * CLOCK.teeth[0] / CLOCK.teeth[i])}rad)`; }); }
function hands() { const m = minute % 60 * 6, h = (10 * 60 + minute) / 720 * 360; for (const e of ['#mh', '#ms']) $(e).setAttribute('transform', `rotate(${m})`); for (const e of ['#hh', '#hs']) $(e).setAttribute('transform', `rotate(${h})`); }
function works(dt) {
  if (S.page !== 'clock' || !S.run) return;
  const goal = calm ? 0 : .32; gearV += (goal - gearV) * Math.min(1, dt * .9); gearA -= gearV * dt; minute += gearV * dt * 1.6 + boost * dt; boost *= 1 - Math.min(1, dt * .9); if (boost < .02) boost = 0;
  turnGears(); hands();
}
let boost = 0;

/* ---------- pages ---------- */
function top() {
  const gear = i => have['gear-' + i] ? `<img alt="" src="${have['gear-' + i]}">` : '';
  $('#top').innerHTML = S.order.map(i => `<button data-act="go${i}" class="${S.page === 'play' && S.i === i ? 'cur ' : ''}${S.done[i] ? 'done' : ''}" aria-label="Statement ${i + 1}">${S.done[i] ? gear(i) : i + 1}</button>`).join('') +
    `<button data-act="goclock" class="${S.page === 'clock' ? 'cur' : ''}" aria-label="The clock"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2"/></svg></button>`;
}
function open(page, i) {
  clearInk(); stopDrag(); $('#why').classList.remove('on'); $$('.fly').forEach(e => e.remove());
  S.page = page; stage.dataset.page = page; stage.classList.remove('ruon', 'hint');
  if (page === 'play') {
    S.i = i; const q = ITEMS[i]; loadRoom(q.room); drum.p = drum.to = 0; drum.at = 0; drum.auto = null; drum.held = false; drum.dirty = true; S.seen[i][0] = 1; chevrons();
    $('#num').textContent = q.no; $('#sent').innerHTML = q.html; $('#sentru').textContent = q.ru; $('#whytext').innerHTML = q.why;
    mark(S.done[i] ? q.key : '', false); if (S.done[i]) timeline($('#track'), q.key); $$('.key').forEach(k => k.classList.remove('bad'));
  }
  if (page === 'rule') $$('#rule .line').forEach(e => timeline(e, e.dataset.k, true));
  if (page === 'clock') { if (S.placed.every(Boolean)) S.run = true; rows(); }
  flags(); top(); layout(); if (page === 'play') { paintRoom(); nudge(); }
}
function flags() {
  const p = S.page, solved = p === 'play' && !!S.done[S.i];
  stage.classList.toggle('solved', solved); stage.classList.toggle('canwhy', solved); stage.classList.toggle('run', p === 'clock' && S.run); stage.classList.toggle('canagain', p === 'clock' && S.run);
  $('#next').classList.toggle('go', p === 'rule' || solved); $('#next').style.visibility = p === 'clock' ? 'hidden' : '';
  $('#ru').style.display = p === 'clock' && !S.run ? 'none' : ''; $('#ru').classList.toggle('on', stage.classList.contains('ruon')); $('#whyb').classList.toggle('on', $('#why').classList.contains('on'));
}
function mark(l, bad) { const m = $('#mark'); m.textContent = l; m.classList.toggle('bad', !!bad); }
function answer(l) {
  if (S.done[S.i]) return; const q = item(), ok = l === q.key;
  mark(l, !ok); $$('.key').forEach(k => k.classList.toggle('bad', !ok && k.dataset.act === l));
  if (!ok) { S.tried[S.i] = 1; sound.wrong(); return; }
  sound.right(); S.done[S.i] = S.tried[S.i] ? 1 : 2; flags(); timeline($('#track'), q.key, true); flyGear(S.i); tour();
}
function flyGear(i) {
  const src = have['gear-' + i], a = $('#slot').getBoundingClientRect(); top(); if (!src || calm) return;
  const to = $(`[data-act=go${i}]`), b = to.getBoundingClientRect(), d = 150 * u, im = new Image(); im.src = src; im.alt = ''; im.className = 'fly';
  Object.assign(im.style, { left: a.left + a.width / 2 - d / 2 + 'px', top: a.top - d * 1.08 + 'px', width: d + 'px', height: d + 'px' }); stage.append(im);
  const pic = $('img', to); if (pic) pic.style.opacity = 0;
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top - d * .58), k = b.width * .84 / d;
  const an = im.animate([{ transform: 'scale(0) rotate(-120deg)', offset: 0 }, { transform: 'scale(1) rotate(0deg)', offset: .3, easing: 'ease-in-out' }, { transform: 'scale(1) rotate(20deg)', offset: .5, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(360deg)`, offset: 1 }], { duration: 1700, fill: 'forwards' });
  const end = () => { im.remove(); const p = $(`[data-act=go${i}] img`); if (p) p.style.opacity = ''; sound.gear(); }; an.onfinish = end; an.oncancel = end;
}
const step = d => {
  if (S.page === 'cover') return open('rule');
  if (S.page === 'rule') return d > 0 ? open('play', S.order[0]) : open('cover');
  if (S.page === 'clock') return d < 0 && open('play', S.order[4]);
  const n = S.order.indexOf(S.i) + d; n < 0 ? open('rule') : n > 4 ? open('clock') : open('play', S.order[n]);
};

/* the clock page: five gears to put in, then the finished exercise */
function buildTray() {
  const el = $('#tray'); el.innerHTML = '';
  ITEMS.forEach((q, i) => {
    const b = document.createElement('button'), d = CLOCK.box[i] * CLOCK.unit * box.w * (tall ? .8 : 1.02); Object.assign(b.style, { width: d + 'px', height: d + 'px' });
    b.dataset.act = S.done[i] ? 'put' + i : 'go' + i; b.className = S.placed[i] ? 'gone' : S.done[i] ? '' : 'miss'; b.setAttribute('aria-label', 'Gear ' + (i + 1));
    if (S.done[i] && have['gear-' + i]) b.innerHTML = `<img alt="" src="${have['gear-' + i]}">`; else b.textContent = i + 1; el.append(b);
  });
}
function put(i) {
  if (S.placed[i]) return; const b = $(`[data-act=put${i}]`), a = b.getBoundingClientRect(); S.placed[i] = 1; placeGears();
  const g = gearEls[i][1], s = gearEls[i][0], z = g.getBoundingClientRect(), cx = clock.getBoundingClientRect(); b.className = 'gone';
  const land = () => { g.style.visibility = s.style.visibility = ''; sound.gear(); if (S.placed.every(Boolean) && !S.run) setTimeout(start, 500); };
  if (calm) return land();
  const c = g.cloneNode(true); c.className = 'fly'; const rot = g.style.transform, d = g.offsetWidth, x = cx.left + g.offsetLeft, y = cx.top + g.offsetTop;
  Object.assign(c.style, { left: x + 'px', top: y + 'px', width: d + 'px', height: d + 'px', display: '' }); $('img', c).style.cssText = 'width:100%;height:100%'; g.style.visibility = s.style.visibility = 'hidden'; stage.append(c);
  const dx = a.left + a.width / 2 - x - d / 2, dy = a.top + a.height / 2 - y - d / 2;
  c.animate([{ transform: `translate(${dx}px,${dy}px) ${rot} rotate(-150deg)` }, { transform: `translate(0,${-d * .12}px) scale(1.08) ${rot}`, offset: .82 }, { transform: `translate(0,0) ${rot}` }], { duration: 850, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { c.remove(); land(); };
}
function start() { if (S.page !== 'clock') { S.run = true; return; } S.run = true; gearV = 0; boost = calm ? 0 : 34; sound.run(); rows(); flags(); }
function rows() {
  $('#rows').innerHTML = ITEMS.map((q, i) => `<li><button data-act="go${i}"><span class="no">${q.no}</span><span class="tx">${q.html.replace(/<[^>]+>/g, '')}<span class="ru">${q.ru}</span></span><span class="mk ${q.key}">${S.done[i] ? q.key : ''}</span></button></li>`).join('');
}
function again() {       // the same five statements, in a new order
  const was = S.order.join(''); do S.order = [0, 1, 2, 3, 4].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); while (S.order.join('') === was || S.order[0] === 0);
  S.done.fill(0); S.tried.fill(0); S.placed.fill(0); S.seen = [{}, {}, {}, {}, {}]; S.run = false; gearA = 0; minute = 10; hands(); open('play', S.order[0]);
}
function act(a) {
  if (a === 'start' || a === 'next') step(1); else if (a === 'prev') step(-1);
  else if (a === 'N' || a === 'T') answer(a);
  else if (a === 'later') turnTo(Math.round(drum.to) + 1); else if (a === 'earlier') turnTo(Math.round(drum.to) - 1);
  else if (a === 'ru') { stage.classList.toggle('ruon'); flags(); drawReel(); }
  else if (a === 'why') { const on = $('#why').classList.toggle('on'); stage.classList.toggle('hint', on); flags(); }
  else if (a === 'pen') { S.pen = !S.pen; $('#pen').classList.toggle('on', S.pen); }
  else if (a === 'wipe') clearInk(); else if (a === 'again') again();
  else if (a === 'goclock') open('clock'); else if (a.startsWith('go')) open('play', +a[2]); else if (a.startsWith('put')) put(+a[3]);
}

/* ---------- red pen ---------- */
const ink = $('#ink'), ic = ink.getContext('2d'); let lines = [], line = null;
function fitInk() { fitCanvas(ink, W, H, Math.min(2, devicePixelRatio || 1)); lines.forEach(l => { l.forEach((p, i) => i && seg(l[i - 1], p)); }); }
function seg(a, b) { ic.strokeStyle = '#cf2f2b'; ic.lineWidth = 5 * u; ic.lineCap = 'round'; ic.beginPath(); ic.moveTo(a[0], a[1]); ic.lineTo(b[0], b[1]); ic.stroke(); }
function inkMove(x, y) { const b = [x, y], a = line[line.length - 1]; line.push(b); seg(a, b); }
function inkFlag() { stage.classList.toggle('inked', lines.length > 0); }
function clearInk() { lines = []; line = null; ic.clearRect(0, 0, W || 0, H || 0); inkFlag(); }

/* ---------- one way in for finger, Pencil and mouse ---------- */
const touches = new Set(); let g = null, penDown = false, penAt = -9999;
const SLIP = 22;
function stopDrag() { if (!g) return; if (g.kind === 'drum') { drum.held = false; drum.to = Math.round(drum.p); } if (g.clone) { g.clone.remove(); g.el.style.visibility = ''; } if (g.el) g.el.classList.remove('press'); if (g.kind === 'ink' && line) { line = null; if (!g.keep) { lines.pop(); const keep = lines; ic.clearRect(0, 0, W, H); lines = keep; lines.forEach(l => l.forEach((p, i) => i && seg(l[i - 1], p))); } inkFlag(); } $('#slot').classList.remove('aim'); g = null; }
const palm = e => e.pointerType === 'touch' && (penDown || performance.now() - penAt < 500);
function down(e) {
  if (e.pointerType === 'mouse' && e.button) return;
  wake();
  if (e.pointerType === 'pen') { penDown = true; penAt = performance.now(); if (g && !g.pen) stopDrag(); }
  else if (e.pointerType === 'touch') { touches.add(e.pointerId); if (palm(e)) return; if (touches.size > 1) { if (g && !g.pen) stopDrag(); return; } }
  if (g) return;
  const t = e.target.closest ? e.target : document.body, el = t.closest('[data-act]'), bar = t.closest('#bar'), reelHit = t.closest('#reel');
  g = { id: e.pointerId, pen: e.pointerType === 'pen', x: e.clientX, y: e.clientY, t: performance.now(), moved: false, kind: '' };
  if (S.pen && !bar) g.kind = 'ink';
  else if (el) { g.kind = 'tap'; g.el = el; el.classList.add('press'); }
  else if (reelHit) { g.kind = 'drum'; g.p0 = drum.p; g.ly = e.clientY; g.lt = g.t; g.v = 0; drum.held = true; drum.auto = null; }
  else if (g.pen) g.kind = 'ink'; else g.kind = 'none';
  if (g.kind === 'ink') { line = [[e.clientX, e.clientY]]; lines.push(line); }
}
function move(e) {
  if (e.pointerType === 'pen') penAt = performance.now();
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x, dy = e.clientY - g.y, far = Math.hypot(dx, dy) > SLIP; if (far) g.moved = true;
  if (g.kind === 'ink') { const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (ev.length ? ev : [e]).forEach(q => inkMove(q.clientX, q.clientY)); return; }
  if (g.kind === 'drum') {
    let p = g.p0 - dy / (RAD * STEP * u * .95); if (p < 0) p *= .25; if (p > 5) p = 5 + (p - 5) * .25; drum.p = p; drum.dirty = true;
    const n = performance.now(); if (n - g.lt > 8) { g.v = .6 * g.v + .4 * (e.clientY - g.ly) / (n - g.lt); g.ly = e.clientY; g.lt = n; } return;
  }
  if (g.kind === 'tap' && g.moved && g.el.classList.contains('key') && !g.clone) {       // a letter can also be carried to the dotted line
    const r = g.el.getBoundingClientRect(), c = g.clone = g.el.cloneNode(true); c.classList.add('lift'); c.classList.remove('press'); c.removeAttribute('data-act');
    Object.assign(c.style, { left: r.left + 'px', top: r.top + 'px' }); stage.append(c); g.el.style.visibility = 'hidden'; $('#slot').classList.add('aim');
  }
  if (g.clone) g.clone.style.transform = `translate(${dx}px,${dy}px)`;
}
function up(e) {
  const mine = g && e.pointerId === g.id, dead = palm(e);
  if (e.pointerType === 'pen') { penDown = false; penAt = performance.now(); }
  touches.delete(e.pointerId);
  if (!mine) return;
  const q = g;
  if (q.kind === 'ink') { if (line && line.length === 1) inkMove(line[0][0] + .1, line[0][1]); q.keep = true; line = null; inkFlag(); g = null; return; }
  if (q.kind === 'drum') {
    drum.held = false; if (!q.moved) { const r = reel.getBoundingClientRect(), a = (e.clientY - r.top - r.height / 2) / (RAD * u); drum.to = Math.max(0, Math.min(5, Math.round(drum.p + Math.asin(Math.max(-1, Math.min(1, a))) / STEP))); }
    else { const v = performance.now() - q.lt > 90 ? 0 : q.v; drum.to = Math.max(0, Math.min(5, Math.round(drum.p - v * 170 / (RAD * STEP * u)))); } g = null; return;
  }
  if (q.kind === 'tap') {
    const a = q.el.dataset.act; let go = !dead && !q.moved;
    if (q.clone) { const s = $('#slot').getBoundingClientRect(), m = 60 * u, sx = e.clientX, sy = e.clientY; go = sx > s.left - m * 2 && sx < s.right + m && sy > s.top - m && sy < s.bottom + m; }
    else if (q.moved) { const r = q.el.getBoundingClientRect(); go = !dead && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; }
    stopDrag(); if (go) act(a); return;
  }
  g = null;
}
function cancel(e) { touches.delete(e.pointerId); if (e.pointerType === 'pen') { penDown = false; penAt = performance.now(); } if (g && e.pointerId === g.id) { if (g.kind === 'ink') { g.keep = true; line = null; inkFlag(); g = null; } else stopDrag(); } }
const cap = { capture: true, passive: false };
addEventListener('pointerdown', down, cap); addEventListener('pointermove', move, cap); addEventListener('pointerup', up, cap); addEventListener('pointercancel', cancel, cap);
const fingers = e => [...e.touches].filter(t => t.touchType !== 'stylus').length, no = e => { if (e.cancelable) e.preventDefault(); };
addEventListener('touchstart', e => { if (fingers(e) > 1) { no(e); if (g && !g.pen) stopDrag(); } }, cap);
addEventListener('touchmove', no, cap); addEventListener('touchend', e => { if (!e.touches.length) touches.clear(); no(e); }, cap);
for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart']) addEventListener(t, no, cap);
addEventListener('wheel', e => { no(e); if (S.page === 'play' && Math.abs(e.deltaY) > 8 && performance.now() - (drum.wt || 0) > 260) { drum.wt = performance.now(); turnTo(Math.round(drum.to) + Math.sign(e.deltaY)); } }, cap);
addEventListener('keydown', e => {
  const f = document.activeElement;
  if ((e.key === 'Enter' || e.key === ' ') && f && f.dataset && f.dataset.act) { no(e); wake(); act(f.dataset.act); }
  else if (S.page === 'play' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { no(e); wake(); turnTo(Math.round(drum.to) + (e.key === 'ArrowDown' ? 1 : -1)); }
  else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  else if (S.page === 'play' && /^[nt]$/i.test(e.key)) { wake(); answer(e.key.toUpperCase()); }
});
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { touches.clear(); if (document.hidden) stopDrag(); });

/* ---------- run ---------- */
let last = performance.now();
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; spin(dt); breathe(now); weather(dt, now); works(dt); requestAnimationFrame(frame); }
window.GAME = { S, drum, act, open, box: () => box };
hands(); layout(); requestAnimationFrame(frame);
if (document.fonts && document.fonts.load) document.fonts.load('700 30px Onest', 'now сейчас').then(() => drawReel(), () => {});
const hot = window.claude && window.claude.hot;
if (hot) { hot.snapshot && hot.snapshot(() => ({ page: S.page, i: S.i, order: S.order, done: S.done, placed: S.placed, run: S.run }));
  const back = d => { if (!d || !d.done) return; Object.assign(S, { order: d.order, done: d.done, placed: d.placed, run: d.run }); if (d.page !== 'cover') open(d.page, d.i); }; hot.ready ? hot.ready(back) : back(hot.data); }
})();
