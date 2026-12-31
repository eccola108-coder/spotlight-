/* New Year's Day: the pages, Sherry's house and the exercise. */
const $ = id => document.getElementById(id);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LAST = 7;                       // 0 cover, 1-5 reading, 6 exercise, 7 answers
let page = 0, qi = 0, scale = 1, W = 1600, H = 1000, spoken = null;
const state = TASK.map(() => ({ tried: [], done: false }));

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

/* ---------- voice: VOICE = { s1: 'data:audio/mpeg;base64,...', ... q1 ... }, only after a tap ---------- */
const VOICE = window.VOICE || {};
const player = new Audio();
const clip = {};                      // Safari plays a blob more reliably than a long data: address
const blob = id => clip[id] || (clip[id] = URL.createObjectURL(new Blob([Uint8Array.from(atob(VOICE[id].split(',')[1]), c => c.charCodeAt(0))], { type: 'audio/mpeg' })));
let saying = null;
const play = src => { player.src = src; player.play().catch(() => {}); };
const say = id => { player.pause(); if (VOICE[id]) { saying = id; play(blob(id)); } };
player.addEventListener('error', () => { if (saying && player.src.startsWith('blob:')) play(VOICE[saying]); });

/* ---------- the house: one picture, seven windows and the garland as layers of light ---------- */
const House = (() => {
  const IW = 2600, IH = 1820, cv = $('house'), g = cv.getContext('2d');
  cv.width = IW; cv.height = IH; cv.style.width = IW + 'px'; cv.style.height = IH + 'px';
  const box = { x0: .543, x1: .917, y0: .075, y1: .615, door: [.728, .5] };
  const keys = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'gar'];
  const img = {}, lv = {}, goal = {};
  keys.forEach(k => { lv[k] = goal[k] = 0; });
  let run = 0, mode = 'cover';
  function draw() {
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (!img.base) return;
    g.drawImage(img.base, 0, 0, IW, IH);
    g.globalCompositeOperation = 'screen';
    keys.forEach(k => { if (lv[k] > .002 && img[k]) { g.globalAlpha = lv[k]; g.drawImage(img[k], LAYERS[k][0], LAYERS[k][1]); } });
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  function step() {
    let busy = false;
    keys.forEach(k => { const d = goal[k] - lv[k]; if (Math.abs(d) > .004) { lv[k] += d * .07; busy = true; } else lv[k] = goal[k]; });
    draw();
    run = busy ? requestAnimationFrame(step) : 0;
  }
  function light(on, now) {
    keys.forEach(k => { goal[k] = on.includes(k) ? 1 : 0; if (now) lv[k] = goal[k]; });
    if (now) draw(); else if (!run) run = requestAnimationFrame(step);
  }
  function place(m, still) {
    mode = m || mode;
    const vw = innerWidth, vh = innerHeight;
    let k, tx, ty;
    if (mode === 'cover' || mode === 'door') {
      k = Math.max(vw / IW, vh / IH);
      tx = vw - IW * k; ty = Math.min(0, (vh - IH * k) * .12);
      if (mode === 'door') { const z = 3.1, [dx, dy] = box.door; tx = vw * .66 - dx * IW * k * z; ty = vh * .5 - dy * IH * k * z; k *= z; }
    } else {
      const left = mode === 'task' ? $('ask').offsetLeft * scale : $('keysheet').offsetWidth * scale;
      const bottom = mode === 'task' ? $('ask').offsetTop * scale : vh;
      const rw = vw - left, bw = (box.x1 - box.x0) * IW, bh = (box.y1 - box.y0) * IH;
      k = Math.min(bottom * .93 / bh, rw * .9 / bw);
      k = Math.max(k, bottom / IH, rw / IW);
      tx = Math.max(left + rw / 2 - (box.x0 + box.x1) / 2 * IW * k, vw - IW * k);
      ty = Math.min(0, bottom * (mode === 'task' ? .5 : .46) - (box.y0 + box.y1) / 2 * IH * k);
      ty = Math.max(ty, bottom - IH * k);
    }
    cv.style.transition = still ? 'none' : 'transform 1.15s cubic-bezier(.6,0,.2,1)';
    cv.style.transform = `matrix(${k},0,0,${k},${tx},${ty})`;
  }
  return { light, place, got(k, im) { img[k] = im; draw(); }, levels: () => ({ ...goal }) };
})();

/* pictures arrive after the page has started */
const roomEls = ROOMS.map(([n, x, y]) => {
  const d = document.createElement('div');
  d.className = 'room';
  d.innerHTML = '<i></i>';
  d.firstChild.style.backgroundPosition = `${x}% ${y}%`;
  $('rooms').append(d);
  return d;
});
window.PIC = (name, src) => {
  const r = ROOMS.findIndex(q => q[0] === name);
  const im = new Image();
  im.onload = () => { if (r < 0) House.got(name, im); else { roomEls[r].firstChild.style.backgroundImage = `url(${src})`; roomEls[r].keep = im; } };
  im.src = src;
};

/* ---------- build the pages ---------- */
function marked(s, parts) {           // parts = [[phrase, class]]
  let out = esc(s);
  parts.forEach(([p, c]) => { const q = esc(p); if (!out.includes(q)) throw Error('no "' + p + '"'); out = out.replace(q, `<span class="${c}">${q}</span>`); });
  return out;
}
$('read').insertAdjacentHTML('afterbegin', ROOMS.map((r, i) =>
  `<div class="card txt hide" data-room="${i}">${TEXT.filter(t => t.room === i).map(t =>
    `<span class="s" data-tap="s" data-id="${t.id}">${marked(t.s, t.pairs.map((p, k) => [p[0], 'pr p' + k]))}</span>`).join(' ')}</div>`).join(''));
$('full').innerHTML = TEXT.map(t => `<span class="s" data-id="${t.id}">${marked(t.s, TASK.flatMap((k, i) => k.proof && k.proof[0] === t.id ? [[k.proof[1], 'mk" data-q="' + i]] : []))}</span>`).join(' ');
$('chips').innerHTML = TASK.map((_, i) => `<button data-tap="chip" data-i="${i}" aria-label="Предложение ${i + 1}">${i + 1}</button>`).join('');
const X = '<svg class="x" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>';
const V = '<svg class="v" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5l5 5L17 5"/></svg>';
$('opts').innerHTML = OPTIONS.map(([l, t]) => `<button data-tap="opt" data-l="${l}"><b>${l}</b>${t}${X}${V}</button>`).join('');
$('lamps').innerHTML = '<i></i>'.repeat(LAST);

/* ---------- exercise ---------- */
const lit = () => state.map((s, i) => s.done ? 'w' + (i + 1) : '').filter(Boolean);
function question(now) {
  const t = TASK[qi], s = state[qi];
  $('q').innerHTML = `<p data-tap="q">${marked(t.q, [[t.key, 'mk']])}</p>`;
  [...$('chips').children].forEach((b, i) => { b.classList.toggle('done', state[i].done); b.classList.toggle('cur', i === qi); });
  [...$('opts').children].forEach(b => { b.classList.toggle('no', s.tried.includes(b.dataset.l) && b.dataset.l !== t.a); b.classList.toggle('ok', s.done && b.dataset.l === t.a); });
  document.querySelectorAll('#full .mk').forEach(m => m.classList.remove('go'));
  $('why').classList.remove('on');
  $('why').innerHTML = t.why;
  $('whyb').classList.toggle('on', s.done);
  if (s.done) proof(now);
  bar();
}
function proof(now) {
  const els = [...$('q').querySelectorAll('.mk'), ...document.querySelectorAll(`#full .mk[data-q="${qi}"]`)];
  if (now) els.forEach(e => { e.style.transition = 'none'; e.classList.add('go'); void e.offsetWidth; e.style.transition = ''; });
  else requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(e => e.classList.add('go'))));
}
function answer(l) {
  const t = TASK[qi], s = state[qi];
  if (s.done || s.tried.includes(l)) return;
  s.tried.push(l);
  if (l === t.a) { s.done = true; Drops.right(); House.light(lit()); } else Drops.wrong();
  question(false);
}

/* ---------- pages ---------- */
function bar() {
  $('bar').style.opacity = page ? 1 : 0;
  $('back').style.visibility = $('lamps').style.visibility = page ? 'visible' : 'hidden';
  $('next').classList.toggle('hide', !page);
  [...$('lamps').children].forEach((d, i) => { d.classList.toggle('past', i + 1 < page); d.classList.toggle('cur', i + 1 === page); });
  const open = page === 6 && !state[qi].done;
  $('next').classList.toggle('wait', open);
  $('next').classList.toggle('ring', page === 6 && state[qi].done);
  $('nextt').textContent = page === LAST ? 'Ещё раз' : 'Дальше';
  $('nexti').classList.toggle('hide', page === LAST);
}
function hush() {
  spoken = null;
  player.pause();
  $('rub').classList.remove('on');
  $('ru').classList.remove('on');
  document.querySelectorAll('.s.on').forEach(e => e.classList.remove('on', 'tr'));
}
function go(p, first) {
  const from = page;
  page = p;
  hush();
  const reading = p >= 1 && p <= 5;
  $('cover').classList.toggle('on', p === 0);
  $('read').classList.toggle('on', reading);
  $('task').classList.toggle('on', p === 6);
  $('key').classList.toggle('on', p === LAST);
  if (reading) document.querySelectorAll('#read .txt').forEach((c, i) => c.classList.toggle('hide', i !== p - 1));
  roomEls.forEach((r, i) => { r.classList.toggle('enter', from === 0 && p === 1); r.classList.toggle('on', reading && i === p - 1); });
  $('snow').style.opacity = p === 0 || p === LAST ? 1 : 0;
  Snow.run(p === 0 || p === LAST);
  if (p === 0) { House.light(['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'gar'], true); House.place('cover', first); }
  if (reading && from === 0) House.place('door');
  if (p === 6) { if (from !== LAST) House.light(lit(), true); else House.light(lit()); question(true); fit(); House.place('task', from !== LAST); }
  if (p === LAST) { answers(); House.place('key'); House.light([...lit(), 'gar']); if (from === 6) Drops.all(); }
  Ink.page(p === 6 ? 'q' + qi : 'p' + p);
  bar();
}
function answers() {
  $('list').innerHTML = TASK.map((t, i) => `<li><b>${i + 1}</b><p>${esc(t.q)}</p><span class="${t.a}"><b>${t.a}</b>${OPTIONS.find(o => o[0] === t.a)[1]}</span></li>`).join('');
  $('score').textContent = `С первого раза: ${state.filter(s => s.done && s.tried.length === 1).length} из ${TASK.length}`;
}
function next() {
  if (page === LAST) { state.forEach(s => { s.tried = []; s.done = false; }); qi = 0; Ink.reset(); Drops.turn(); return go(0); }
  if (page === 6) {
    if (qi < TASK.length - 1) return ask(qi + 1);
    const left = state.findIndex(s => !s.done);
    if (left >= 0) return ask(left);
  }
  Drops.turn();
  go(page + 1);
}
function back() {
  if (page === 6 && qi > 0) return ask(qi - 1);
  if (page > 0) { Drops.turn(); go(page - 1); }
}
function ask(i) { if (i === qi) return; qi = i; Drops.tap(); player.pause(); question(true); Ink.page('q' + qi); }
function russian(open) {
  $('ru').classList.toggle('on', open);
  $('rub').classList.toggle('on', !open);
  document.querySelector('#read .s.on').classList.toggle('tr', open);
  Drops.tap();
}
function sentence(id) {
  const same = spoken === id;
  if (same && VOICE[id]) return say(id);      // once more
  hush();
  if (same) return;
  spoken = id;
  const t = TEXT.find(x => x.id === id);
  document.querySelector(`#read .s[data-id="${id}"]`).classList.add('on');
  $('ru').innerHTML = marked(t.ru, t.pairs.map((p, k) => [p[1], 'pr p' + k]));
  $('rub').classList.add('on');               // the Russian only on request
  if (VOICE[id]) say(id); else Drops.tap();
}

/* ---------- light snow on the first and the last page ---------- */
const Snow = (() => {
  const cv = $('snow'), g = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let id = 0, t0 = 0;
  const fl = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: 1.2 + Math.random() * 2.6, v: .025 + Math.random() * .035, p: Math.random() * 6 }));
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  const frame = t => {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(255,255,255,.85)';
    fl.forEach(f => { f.y += f.v * dt * (.6 + f.r / 4); if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } g.beginPath(); g.arc((f.x + Math.sin(t / 2600 + f.p) * .012) * cv.width, f.y * cv.height, f.r * scale * 1.5, 0, 7); g.fill(); });
    id = requestAnimationFrame(frame);
  };
  return { size, run(on) { cancelAnimationFrame(id); id = 0; if (on && !calm) { t0 = performance.now(); id = requestAnimationFrame(frame); } else setTimeout(() => { if (!id) g.clearRect(0, 0, cv.width, cv.height); }, 800); } };
})();

/* ---------- size: the pages always fill the whole screen, nothing is cut off ---------- */
function fit() {                      // the largest type with which the whole text stays in sight
  const el = $('full'), box = $('sheet'), room = box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom) - el.offsetTop;
  let f = 35;
  do { el.style.fontSize = f + 'px'; f -= .5; } while (el.scrollHeight > room && f > 22);
}
function size() {
  scale = Math.min(innerWidth / 1600, innerHeight / 900);
  W = innerWidth / scale; H = innerHeight / scale;
  Object.assign($('stage').style, { width: W + 'px', height: H + 'px', transform: `scale(${scale})` });
  Snow.size(); Ink.size(scale); fit(); House.place(null, true);
}

/* ---------- taps ---------- */
Input.init({
  ink: Ink,
  target(e) {
    const el = e.target.closest ? e.target.closest('[data-tap]') : null;
    if (el) return el;
    // between two lines of a card: take the nearest sentence
    const card = e.target.closest ? e.target.closest('#read .txt') : null;
    if (!card) return null;
    let best = null, d0 = 24 * scale;
    card.querySelectorAll('.s').forEach(s => [...s.getClientRects()].forEach(r => {
      const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < d0) { d0 = d; best = s; }
    }));
    return best;
  },
  onTap(el) {
    Drops.wake();
    const k = el.dataset.tap;
    if ($('why').classList.contains('on') && k !== 'why') $('why').classList.remove('on'), $('whyb').classList.add('on');
    if (k === 'start') { Drops.turn(); go(1); }
    if (k === 'next') next();
    if (k === 'back') back();
    if (k === 's') sentence(el.dataset.id);
    if (k === 'rub' || k === 'ru') russian(k === 'rub');
    if (k === 'opt') answer(el.dataset.l);
    if (k === 'chip') ask(+el.dataset.i);
    if (k === 'q') say('q' + (qi + 1));
    if (k === 'whyb') { $('whyb').classList.remove('on'); $('why').classList.add('on'); Drops.tap(); }
    if (k === 'why') { $('why').classList.remove('on'); $('whyb').classList.add('on'); }
    if (k === 'pen') { const on = Ink.toggle(); $('pen').classList.toggle('on', on); $('pen').setAttribute('aria-pressed', on); }
    if (k === 'wipe') Ink.clear();
  },
});
Ink.watch(n => $('wipe').classList.toggle('hide', !n));
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') page ? next() : go(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') back();
  const l = { a: 'A', b: 'B', c: 'C', 1: 'A', 2: 'B', 3: 'C' }[e.key.toLowerCase()];
  if (l && page === 6) answer(l);
});
addEventListener('resize', size);
size();
go(0, true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
