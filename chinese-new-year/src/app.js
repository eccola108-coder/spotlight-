/* Chinese New Year: the pages, the pictures and exercise 1. */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LAST = 7;                       // 0 cover, 1-5 reading, 6 exercise, 7 answers
let page = 0, qi = 0, scale = 1, W = 1600, H = 900, spoken = null;
const state = TASK.map(() => ({ tried: [], done: false }));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  return { wake, turn: () => drop(392, 0, .5), right: () => { drop(523); drop(659, .13); drop(784, .26, .8); }, wrong: () => { drop(330, 0, .8); drop(262, .14, .7); }, tap: () => drop(440, 0, .35), deep: () => { drop(196, 0, .8); drop(247, .16, .6); }, all: () => [523, 587, 659, 784, 880].forEach((f, i) => drop(f, i * .12, .8)) };
})();

/* ---------- voice: VOICE = { s1: 'data:audio/mpeg;base64,...', ... s16 }, only after a tap ---------- */
const VOICE = {};                     // filled by build.mjs after the page has started
const player = new Audio();
const clip = {};                      // Safari plays a blob more reliably than a long data: address
const blob = id => clip[id] || (clip[id] = URL.createObjectURL(new Blob([Uint8Array.from(atob(VOICE[id].split(',')[1]), c => c.charCodeAt(0))], { type: 'audio/mpeg' })));
let saying = null;
const play = src => { player.src = src; player.play().catch(() => {}); };
const say = id => { player.pause(); if (VOICE[id]) { saying = id; play(blob(id)); } };
player.addEventListener('error', () => { if (saying && player.src.startsWith('blob:')) play(VOICE[saying]); });

/* ---------- a picture that fills a frame; the point f comes to the point at, z = how much nearer ---------- */
function frame(el, iw, ih, box, f, at, z, soft) {
  const k = Math.max(box.w / iw, box.h / ih) * z;
  const tx = Math.min(0, Math.max(box.w - iw * k, at[0] - f[0] * iw * k));
  const ty = Math.min(0, Math.max(box.h - ih * k, at[1] - f[1] * ih * k));
  el.style.transition = soft ? `transform ${soft}s cubic-bezier(.45,.05,.2,1)` : 'none';
  el.style.transform = `matrix(${k},0,0,${k},${tx},${ty})`;
}

/* the golden street with the dragon: cover and answers */
const Street = (() => {
  const el = $('street'), [iw, ih] = DRAGON.size;
  Object.assign(el.style, { width: iw + 'px', height: ih + 'px' });
  Object.assign($('dragon').style, { left: DRAGON.box[0] + 'px', top: DRAGON.box[1] + 'px', width: DRAGON.box[2] + 'px', height: DRAGON.box[3] + 'px' });
  const face = [(DRAGON.box[0] + DRAGON.face[0] * DRAGON.box[2]) / iw, (DRAGON.box[1] + DRAGON.face[1] * DRAGON.box[3]) / ih];
  return {
    place(soft) {
      const vw = innerWidth, vh = innerHeight, left = page === LAST ? $('keysheet').offsetWidth * scale : vw * .5;
      frame(el, iw, ih, { w: vw, h: vh }, face, [page === LAST ? (left + vw) / 2 : vw * .8, vh * .5], page === LAST ? 1.06 : 1, soft);
      const r = $('pet').style, R = DRAGON.face[2] * DRAGON.box[2] / iw, m = new DOMMatrix(getComputedStyle(el).transform);
      Object.assign(r, { left: (m.e + (face[0] - R) * iw * m.a) / scale + 'px', top: (m.f + (face[1] * ih - R * iw) * m.a) / scale + 'px', width: 2 * R * iw * m.a / scale + 'px', height: 2 * R * iw * m.a / scale + 'px' });
    },
  };
})();

/* the pictures of the reading pages: a tapped sentence brings its place nearer */
const rooms = ROOMS.map(([n, x, y]) => {
  const d = document.createElement('div');
  d.className = 'room'; d.innerHTML = '<i></i>';
  $('rooms').append(d);
  return { d, i: d.firstChild, n, x, y };
});
function look(r, at, soft) {
  const q = rooms[r], free = 800 * scale;
  frame(q.i, 2100, 1470, { w: innerWidth, h: innerHeight }, at || [q.x, q.y], [(free + innerWidth) / 2, innerHeight * (at ? .42 : .47)], at ? at[2] : 1.04, soft);
}

/* the four lanterns: one picture and a layer of light for each */
const Lan = (() => {
  const cv = $('lamps4'), g = cv.getContext('2d'), keys = ['l1', 'l2', 'l3', 'l4'], N = 1400;
  const img = {}, lv = {}, goal = {};
  keys.forEach(k => { lv[k] = goal[k] = 0; });
  let run = 0;
  $('words').innerHTML = TASK.map(t => `<b>${t.lamp}</b>`).join('');
  function draw() {
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (!img.lan) return;
    g.drawImage(img.lan, 0, 0, N, N);
    g.globalCompositeOperation = 'screen';
    keys.forEach(k => { if (lv[k] > .002 && img[k]) { g.globalAlpha = lv[k]; g.drawImage(img[k], LAYERS[k][0], LAYERS[k][1], LAYERS[k][2], LAYERS[k][3]); } });
  }
  function step() {
    let busy = false;
    keys.forEach(k => { const d = goal[k] - lv[k]; if (Math.abs(d) > .004) { lv[k] += d * .06; busy = true; } else lv[k] = goal[k]; });
    draw();
    run = busy ? requestAnimationFrame(step) : 0;
  }
  return {
    light(now) {
      keys.forEach((k, i) => { goal[k] = state[i].done ? 1 : 0; if (now) lv[k] = goal[k]; $('words').children[i].classList.toggle('on', state[i].done); });
      if (now) draw(); else if (!run) run = requestAnimationFrame(step);
    },
    place() {
      const b = $('lan'), w = b.clientWidth, h = b.clientHeight, k = Math.max(w, h) / N;
      const tx = (w - N * k) / 2, ty = Math.min(0, Math.max(h - N * k, h * .5 - .49 * N * k));
      cv.style.transform = `matrix(${k},0,0,${k},${tx},${ty})`;
      [...$('words').children].forEach((e, i) => { e.style.left = tx + LAMPX[i] * N * k + 'px'; e.style.top = ty + .735 * N * k + 'px'; });
    },
    got(k, im) { img[k] = im; draw(); },
  };
})();

/* pictures arrive after the page has started */
window.PIC = (name, src) => {
  const im = new Image();
  im.onload = () => {
    const r = rooms.find(q => q.n === name);
    if (r) { r.i.style.backgroundImage = `url(${src})`; r.keep = im; }
    else if (name === 'cover') { $('street').style.backgroundImage = `url(${src})`; $('world').classList.add('seen'); }
    else if (name === 'dragon') { Dragon.start(im); $('dragon').classList.add('seen'); }
    else if (name === 'lid') Dragon.lid(im);
    else Lan.got(name, im);
  };
  im.src = src;
};

/* ---------- build the pages ---------- */
function marked(s, parts) {           // parts = [[phrase, class]]
  let out = esc(s);
  parts.forEach(([p, c]) => { const q = esc(p); if (!out.includes(q)) throw Error('no "' + p + '"'); out = out.replace(q, `<span class="${c}">${q}</span>`); });
  return out;
}
const heading = t => t.replace(/\[([^|]+)\|(\w+)\]/g, '<span class="$2">$1</span>');
const plain = t => t.replace(/\[([^|]+)\|\w+\]/g, '$1');
$('do').textContent = DO;
$('read').insertAdjacentHTML('afterbegin', ROOMS.map((r, i) => {
  const l = TEXT.filter(t => t.room === i);
  return `<div class="card txt hide" data-room="${i}"><b class="num">${l[0].par}</b>${l.map(t =>
    `<span class="s${t.i ? ' it' : ''}" data-tap="s" data-id="${t.id}">${marked(t.s, t.pairs.map((p, k) => [p[0], 'pr p' + k]))}</span>`).join(' ')}</div>`;
}).join(''));
$('full').innerHTML = TASK.map((k, i) => `<div class="par" data-tap="par" data-i="${i}"><b>${i + 1}</b><i class="box"></i><p>${TEXT.filter(t => t.par === i + 1).map(t => {
  const m = marked(t.s, k.proof.filter(p => p[0] === t.id).map(p => [p[1], 'mk ' + p[2]]));
  return t.i ? `<em>${m}</em>` : m;
}).join(' ')}</p></div>`).join('');
const X = '<svg class="x" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>';
const V = '<svg class="v" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5l5 5L17 5"/></svg>';
$('opts').innerHTML = OPTIONS.map(([l, t]) => `<button data-tap="opt" data-l="${l}"><b>${l}</b><span>${heading(t)}</span>${X}${V}</button>`).join('');
$('lamps').innerHTML = '<i></i>'.repeat(LAST);

/* ---------- exercise 1 ---------- */
function question() {
  const s = state[qi];
  document.querySelectorAll('.par').forEach((p, i) => {
    p.classList.toggle('cur', i === qi); p.classList.toggle('done', state[i].done);
    p.querySelector('.box').textContent = state[i].done ? TASK[i].a : '';
    p.querySelectorAll('.mk').forEach(m => m.classList.toggle('go', state[i].done));
  });
  [...$('opts').children].forEach(b => {
    const l = b.dataset.l, used = TASK.findIndex((t, i) => t.a === l && state[i].done);
    b.classList.toggle('no', !s.done && s.tried.includes(l));
    b.classList.toggle('ok', used >= 0);
  });
  card(false);
  $('whyb').textContent = s.done ? 'Почему?' : 'Перевод';
  $('why').innerHTML = s.done ? TASK[qi].why : `<ul>${OPTIONS.map(([l, , r]) => `<li><b>${l}</b>${r}</li>`).join('')}</ul>`;
  bar();
}
const card = open => { $('why').classList.toggle('on', open); $('whyb').classList.toggle('on', open); };
function answer(l) {
  const t = TASK[qi], s = state[qi];
  if (s.done || s.tried.includes(l) || state.some((q, i) => q.done && TASK[i].a === l)) return;
  s.tried.push(l);
  if (l === t.a) {
    s.done = true;
    if (state.every(q => q.done)) { Drops.all(); Sparks.go(); } else Drops.right();
    Lan.light();
  } else Drops.wrong();
  question();
}
function choose(i) { if (i === qi) return; qi = i; Drops.tap(); question(); }

/* ---------- pages ---------- */
function bar() {
  $('bar').style.opacity = page ? 1 : 0;
  $('back').style.visibility = $('lamps').style.visibility = page ? 'visible' : 'hidden';
  $('lamps').classList.toggle('hide', page === 6);          // there the four lanterns show the way
  $('bar').classList.toggle('right', page === 6);
  $('next').classList.toggle('hide', !page);
  [...$('lamps').children].forEach((d, i) => { d.classList.toggle('past', i + 1 < page); d.classList.toggle('cur', i + 1 === page); });
  $('next').classList.toggle('wait', page === 6 && !state[qi].done);
  $('next').classList.toggle('ring', page === 6 && state[qi].done);
  $('nextt').textContent = page === LAST ? 'Ещё раз' : 'Дальше';
  $('nexti').classList.toggle('hide', page === LAST);
}
function hush() {
  const r = spoken && TEXT.find(t => t.id === spoken).room;
  spoken = null;
  player.pause();
  $('rub').classList.remove('on');
  $('ru').classList.remove('on');
  document.querySelectorAll('.s.on').forEach(e => e.classList.remove('on', 'tr'));
  return r;
}
function go(p) {
  const from = page;
  page = p;
  hush();
  const reading = p >= 1 && p <= 5;
  $('cover').classList.toggle('on', p === 0);
  $('read').classList.toggle('on', reading);
  $('task').classList.toggle('on', p === 6);
  $('key').classList.toggle('on', p === LAST);
  if (reading) { document.querySelectorAll('#read .txt').forEach((c, i) => c.classList.toggle('hide', i !== p - 1)); look(p - 1); }
  rooms.forEach((r, i) => r.d.classList.toggle('on', reading && i === p - 1));
  const alive = p === 0 || p === LAST;
  $('paper').style.opacity = alive ? 1 : 0;
  Paper.run(alive); Dragon.run(alive);
  if (p === LAST) answers();
  if (alive) Street.place();
  if (p === 6) { question(); fit(); Lan.place(); Lan.light(true); }
  if (p === LAST && from === 6) { Drops.all(); setTimeout(Dragon.roar, 700); }
  Ink.page('p' + p);
  bar();
}
function answers() {
  $('list').innerHTML = TASK.map((t, i) => `<li><b>${i + 1}</b><i>${t.a}</i><p>${heading(OPTIONS.find(o => o[0] === t.a)[1])}</p></li>`).join('');
  $('score').textContent = `С первого раза: ${state.filter(s => s.done && s.tried.length === 1).length} из ${TASK.length}`;
}
function next() {
  if (page === LAST) { state.forEach(s => { s.tried = []; s.done = false; }); qi = 0; Ink.reset(); Drops.turn(); return go(0); }
  if (page === 6) {
    const left = [1, 2, 3].map(k => (qi + k) % 4).find(i => !state[i].done);
    if (left !== undefined) return choose(left);
    if (!state[qi].done) return Drops.tap();
  }
  Drops.turn();
  go(page + 1);
}
function back() { if (page > 0) { Drops.turn(); go(page - 1); } }
function russian(open) {
  $('ru').classList.toggle('on', open);
  $('rub').classList.toggle('on', !open);
  const s = document.querySelector('#read .s.on');
  if (s) s.classList.toggle('tr', open);
  Drops.tap();
}
function sentence(id) {
  const same = spoken === id;
  if (same && VOICE[id]) return say(id);      // once more
  const r = hush();
  if (same) return look(r, null, 1.1);
  spoken = id;
  const t = TEXT.find(x => x.id === id);
  document.querySelector(`#read .s[data-id="${id}"]`).classList.add('on');
  $('ru').innerHTML = marked(t.ru, t.pairs.map((p, k) => [p[1], 'pr p' + k]));
  $('rub').classList.add('on');               // the Russian only on request
  look(t.room, t.look, 1.3);
  if (VOICE[id]) say(id); else Drops.tap();
}

/* ---------- red and gold paper falls on the first and the last page ---------- */
const Paper = (() => {
  const cv = $('paper'), g = cv.getContext('2d');
  let id = 0, t0 = 0;
  const C = ['#c8241c', '#e0402a', '#f2b632', '#ffd970', '#b3161b'];
  const fl = Array.from({ length: 46 }, (_, i) => ({ x: .3 + Math.random() * .72, y: Math.random(), w: 6 + Math.random() * 8, h: 4 + Math.random() * 5, v: .03 + Math.random() * .035, p: Math.random() * 6, c: C[i % C.length] }));
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  const draw = t => {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    g.clearRect(0, 0, cv.width, cv.height);
    fl.forEach(f => {
      f.y += f.v * dt; if (f.y > 1.03) { f.y = -.03; f.x = .3 + Math.random() * .72; }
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

/* ---------- golden sparks once, when all four lanterns are lit ---------- */
const Sparks = {
  go() {
    if (calm) return;
    const b = $('words');
    for (let i = 0; i < 34; i++) {
      const e = document.createElement('i'), a = Math.random() * 6.28, r = 60 + Math.random() * 210;
      e.style.cssText = `left:50%;top:46%;--x:${Math.cos(a) * r * 1.25}px;--y:${Math.sin(a) * r}px;animation-delay:${.25 + Math.random() * .35}s`;
      b.append(e); setTimeout(() => e.remove(), 2400);
    }
  },
};

/* ---------- size: the pages always fill the whole screen, nothing is cut off ---------- */
function fit() {                      // the largest type with which the whole text stays in sight
  const el = $('full'), box = $('sheet'), room = box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom) - el.offsetTop;
  let f = 36;
  do { el.style.fontSize = f + 'px'; f -= .5; } while (el.scrollHeight > room && f > 20);
  document.querySelectorAll('#read .txt').forEach(c => {
    const hid = c.classList.contains('hide');
    c.classList.remove('hide');
    let q = 40.5;
    do { q -= .5; c.style.fontSize = q + 'px'; } while (c.offsetHeight > H - 96 - 44 && q > 28);
    c.classList.toggle('hide', hid);
  });
}
function size() {
  scale = Math.min(innerWidth / 1600, innerHeight / 900);
  W = innerWidth / scale; H = innerHeight / scale;
  Object.assign($('stage').style, { width: W + 'px', height: H + 'px', transform: `scale(${scale})` });
  $('ask').style.minHeight = H - $('ask').offsetWidth * 1.02 + 'px';      // the picture is never higher than it is wide
  $('lan').style.bottom = $('ask').offsetHeight - 2 + 'px';
  Paper.size(); Ink.size(scale); fit(); Lan.place(); Street.place();
  ROOMS.forEach((_, i) => { const t = spoken && TEXT.find(x => x.id === spoken); look(i, t && t.room === i ? t.look : null); });
}

/* ---------- taps ---------- */
Input.init({
  ink: Ink,
  target(e) {
    const el = e.target.closest ? e.target.closest('[data-tap]') : null;
    if (el) return el;
    // between two lines of a card: take the nearest sentence
    const c = e.target.closest ? e.target.closest('#read .txt') : null;
    if (!c) return null;
    let best = null, d0 = 24 * scale;
    c.querySelectorAll('.s').forEach(s => [...s.getClientRects()].forEach(r => {
      const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < d0) { d0 = d; best = s; }
    }));
    return best;
  },
  onTap(el) {
    Drops.wake();
    const k = el.dataset.tap, open = $('why').classList.contains('on');
    if (open) card(false);
    if (k === 'start') { Drops.turn(); go(1); }
    if (k === 'pet') { Dragon.roar(); Drops.deep(); }
    if (k === 'next') next();
    if (k === 'back') back();
    if (k === 's') sentence(el.dataset.id);
    if (k === 'rub' || k === 'ru') russian(k === 'rub');
    if (k === 'opt') answer(el.dataset.l);
    if (k === 'par') choose(+el.dataset.i);
    if (k === 'whyb' && !open) { card(true); Drops.tap(); }
    if (k === 'pen') { const on = Ink.toggle(); $('pen').classList.toggle('on', on); $('pen').setAttribute('aria-pressed', on); }
    if (k === 'wipe') Ink.clear();
  },
});
Ink.watch(n => $('wipe').classList.toggle('hide', !n));
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') page ? next() : go(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') back();
  const l = { a: 'A', b: 'B', c: 'C', d: 'D' }[e.key.toLowerCase()];
  if (l && page === 6) answer(l);
});
addEventListener('resize', size);
size();
go(0);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
