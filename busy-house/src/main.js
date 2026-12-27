// The pages of the house. A page is { el, next, prev, stop }: next() returns true while the page still has something to show.
const M = JSON.parse(document.getElementById('media').textContent), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
// do and make never come in a row of more than `run`: the pupil has to think each time
const verb = w => /^(do|make) /.test(w.en) ? w.en.split(' ')[0] : '', mixed = (L, run) => { let a, n = 0; do a = shuffle(L); while (++n < 5000 && a.some((w, i) => verb(w) && i >= run && a.slice(i - run, i).every(q => verb(q) === verb(w)))); return a; };
const jpg = b => 'data:image/jpeg;base64,' + b, mark = s => s.replace(/\*([^*]+)\*/g, '<em>$1</em>'), plain = s => s.replace(/\*/g, '');
const later = (f, ms) => { const p = page; return setTimeout(() => p === page && f(), ms); };
const X = '<svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18"/></svg>', OK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', AGAIN = '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4.2h-4.2"/></svg>', PLAY = '<svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg>';

/* ---------- rooms ---------- */
const urls = {};
const film = k => { if (!urls[k]) { const s = atob(M.v[k]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); urls[k] = URL.createObjectURL(new Blob([a], { type: 'video/mp4' })); } return urls[k]; };
const room = (id, c = '', still = id) => `<div class="room ${c}" data-id="${id}"><img src="${jpg(M.j[still])}" alt="" draggable="false"></div>`;
const live = (box, k) => { stopFilms(box); if (!M.v[k]) return; const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = film(k); const on = () => v.classList.add('on'); v.addEventListener('timeupdate', on, { once: true }); $('img', box).after(v); v.play().catch(() => { }); return v; };
const stopFilms = r => $$('video', r).forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); });
addEventListener('pointerup', () => $$('video').forEach(v => v.paused && v.play().catch(() => { })));
document.addEventListener('visibilitychange', () => !document.hidden && $$('video').forEach(v => v.play().catch(() => { })));
// a word or a sentence with its ▶: a tap anywhere on it says it
const EAR = `<i class="ear">${PLAY}</i>`, talk = (id, h) => Voice.has(id) ? `<button class="talk" data-t data-say="${id}">${EAR}${h}</button>` : h.replace(/^<span/, '<div').replace(/span>$/, 'div>');
const word = (w, h = w.en) => talk(w.id, `<span class="word">${h}</span>`), sent = w => talk('s_' + w.id, `<span class="sent">${mark(w.s)}</span>`), speaks = (e, id) => { if (Voice.has(id)) { e.dataset.t = ''; e.dataset.say = id; } };
document.addEventListener('hit', e => { const t = e.target.closest('[data-say]'); if (t) Voice.play(t.dataset.say, t); }, true);   // first of all: an answer becomes a ▶ only after its own tap
const about = w => `${word(w)}${w.ipa ? `<div class="ipa">${w.ipa}</div>` : ''}<div class="ru ruh">${w.ru}</div>${sent(w)}<div class="srt ruh">${w.sr}</div>`;

/* ---------- pages ---------- */
const dots = n => `<div class="dots">${'<i></i>'.repeat(n)}</div>`, setDots = (p, i, ok) => $$('.dots i', p).forEach((d, j) => d.className = ok[j] ? 'ok' : j === i ? 'now' : '');
const ready = v => $('#next').classList.toggle('ring', !!v);

function meet(f) {
  const L = FLOORS[f], lit = new Set(), p = el(`<section class="page"><h2>${['The ground floor', 'The first floor', 'The second floor', 'The top floor'][f]}: who is at home?</h2><div class="grid ${L.length === 5 ? 'five' : ''}">${L.map(w => `<div class="cell"><button data-t data-go="${w.id}" aria-label="Turn on the light">${room(w.id, 'dark')}</button><b>${w.en}</b></div>`).join('')}</div></section>`);
  $$('.room', p).forEach(r => r.append(el('<span class="q">?</span>')));
  const fit = () => { const q = $('.grid', p), W0 = $('main').clientWidth, H0 = $('main').clientHeight, port = innerHeight > innerWidth, c = port ? 2 : L.length === 5 ? 3 : 2, r = Math.ceil(L.length / c), lab = 52; q.style.setProperty('--c', c); q.style.setProperty('--tw', Math.floor(Math.min((W0 - 70 - (c - 1) * 34) / c, ((H0 - 78 - r * (lab + 16)) / r) * 4 / 3)) + 'px'); };
  let card = null, at = -1;
  const open = i => {
    const w = L[i]; at = i; hideRu(); if (card) { stopFilms(card); card.remove(); }
    card = el(`<div class="card"><button class="x" data-t aria-label="Close">${X}</button><div class="duo">${room(w.id)}<div class="side">${about(w)}</div></div></div>`); p.append(card); live($('.room', card), w.id); Snd.light();
    $('.x', card).addEventListener('hit', e => { e.stopPropagation(); shut(); });
    const c = $$('.cell', p)[i], from = $('.room', c).getBoundingClientRect(), r = $('.duo > .room', card), to = r.getBoundingClientRect();
    r.animate([{ transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px,${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.25,1)' });
    c.classList.add('lit'); speaks($('b', c), w.id); $('.room', c).classList.remove('dark'); lit.add(w.id); ready(lit.size === L.length);
  };
  const shut = () => { if (!card) return; const c = card; card = null; Voice.stop(); stopFilms(c); c.remove(); Snd.tap(); };
  p.addEventListener('hit', e => { const g = e.target.closest('[data-go]'); if (g) open(L.findIndex(w => w.id === g.dataset.go)); });
  return { el: p, fit, stop: () => stopFilms(p), next() { if (!card) return false; if (at < L.length - 1) open(at + 1); else shut(); return true; }, prev() { if (!card) return false; shut(); return true; } };
}

// rounds: every game page shows its items one after another
function rounds(items, title, draw) {
  const p = el(`<section class="page"><h2>${title}</h2><div class="round" style="width:100%;display:grid;justify-items:center"></div>${dots(items.length)}</section>`), ok = []; let i = 0, box = $('.round', p), end;
  const show = () => { end && end(); stopFilms(box); box.textContent = ''; hideRu(); ready(!!ok[i]); setDots(p, i, ok); end = draw(box, items[i], i, () => { ok[i] = true; setDots(p, i, ok); ready(true); if (ok.filter(Boolean).length === items.length) { Snd.done(); burst(26); } else Snd.good(); }); };
  return { el: p, start: show, stop() { end && end(); stopFilms(p); }, next() { if (i >= items.length - 1) return false; i++; show(); return true; }, prev() { if (!i) return false; i--; show(); return true; } };
}

function spell() {
  return rounds(shuffle(FLOORS[0]), 'Spell the word', (box, w, i, win) => {
    const L = shuffle([...w.en, ...w.o]); box.append(el(`<div class="duo sp">${room(w.id)}<div class="side"><div class="ru ruh">${w.ru}</div><div class="slots letters">${[...w.en].map(() => '<span class="slot"></span>').join('')}</div><div class="keys letters">${L.map(c => `<button class="key" data-t>${c}</button>`).join('')}</div><div class="after">${sent(w)}</div></div></div>`)); live($('.room', box), w.id); line(box, [...w.en], win, w);
  });
}
// letters or word tiles go to their places in order
function line(box, want, win, w) {
  let n = 0; const S = $$('.slot', box), side = $('.side', box);
  box.firstElementChild.addEventListener('hit', e => {
    const k = e.target.closest('.key'); if (!k || k.classList.contains('used')) return;
    if (k.textContent !== want[n]) { k.classList.remove('bad'); void k.offsetWidth; k.classList.add('bad'); Snd.bad(); setTimeout(() => k.classList.remove('bad'), 700); return; }
    const a = k.getBoundingClientRect(); S[n].textContent = want[n]; S[n].classList.add('in'); const b = S[n].getBoundingClientRect(); S[n].animate([{ transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y - b.y}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' }); k.classList.add('used'); n++;
    if (n === want.length) { setTimeout(() => side.classList.add('won'), 260); if (Voice.has(w.id)) { const s = $('.slots', box); speaks(s, w.id); s.prepend(el(EAR)); } win(); } else Snd.tap();
  });
}
function choose(box, L, w, done, good) {
  box.addEventListener('hit', e => {
    const o = e.target.closest('.opt'); if (!o || box.dataset.w) return;
    if (o.dataset.id === w.id) { box.dataset.w = 1; o.classList.add('good'); if (Voice.has(w.id)) { speaks(o, w.id); o.append(el(EAR)); } $$('.opt', box).forEach(q => q !== o && q.classList.add('old')); good(); done(); }
    else { o.classList.remove('bad'); void o.offsetWidth; o.classList.add('bad'); Snd.bad(); setTimeout(() => o.classList.remove('bad'), 800); }
  });
}
const opts = L => `<div class="opts">${L.map(w => `<button class="opt" data-t data-id="${w.id}">${w.en}</button>`).join('')}</div>`;
function shadows() {
  return rounds(shuffle(FLOORS[1]), 'Whose shadow is it?', (box, w, i, win) => {
    const b = el(`<div class="duo">${room(w.id)}<div class="side"><div class="ru ruh">${w.ru}</div>${opts(FLOORS[1])}</div></div>`), r = $('.room', b); r.append(el(`<div class="blind"><img src="${jpg(M.j['s_' + w.id])}" alt=""><i></i></div>`)); box.append(b); live($('.blind', b), 's_' + w.id);
    choose(b, FLOORS[1], w, win, () => { live(r, w.id); r.classList.add('up'); $('.ru', b).replaceWith(el(sent(w))); setTimeout(() => $('.blind', b) && stopFilms($('.blind', b)), 1300); });
  });
}
function phrase() {
  return rounds(shuffle(FLOORS[2]), 'Build the phrase', (box, w, i, win) => {
    const t = w.en.split(' '); box.append(el(`<div class="duo sp">${room(w.id)}<div class="side"><div class="ru ruh">${w.ru}</div><div class="slots">${t.map(() => '<span class="slot"></span>').join('')}</div><div class="keys">${shuffle([...t, ...w.o]).map(c => `<button class="key" data-t>${c}</button>`).join('')}</div><div class="after">${sent(w)}</div></div></div>`)); live($('.room', box), w.id); line(box, t, win, w);
  });
}
function torch() {
  return rounds(shuffle(FLOORS[3]), 'Take the torch! Who is there?', (box, w, i, win) => {
    const b = el(`<div class="duo">${room(w.id)}<div class="side"><div class="ru ruh">${w.ru}</div>${opts(FLOORS[3])}</div></div>`), r = $('.room', b); r.dataset.drag = 1; r.append(el('<div class="torch"></div>'), el('<div class="lens"></div>')); box.append(b); live(r, w.id);
    const size = () => r.style.setProperty('--w', r.clientWidth + 'px'); size(); addEventListener('resize', size);
    r.addEventListener('move', e => { const q = r.getBoundingClientRect(), x = (e.detail.clientX - q.x) / q.width * 100, y = (e.detail.clientY - q.y) / q.height * 100; r.style.setProperty('--x', Math.max(0, Math.min(100, x)) + '%'); r.style.setProperty('--y', Math.max(0, Math.min(100, y)) + '%'); });
    choose(b, FLOORS[3], w, win, () => { r.classList.add('lit'); $('.ru', b).replaceWith(el(sent(w))); }); return () => removeEventListener('resize', size);
  });
}
function doMake() {
  const Q = mixed(DO_MAKE.map(i => W[i]), 2), p = el(`<section class="page"><h2>Do or make?</h2><div class="dm"><button class="col do" data-t data-v="do"><span>do</span><ul></ul></button><div class="mid"><div class="hold"></div><div class="word"></div><div class="ru ruh"></div></div><button class="col make" data-t data-v="make"><span>make</span><ul></ul></button></div></section>`); let i = 0, lock = false;
  const show = () => { const w = Q[i], h = $('.hold', p); lock = false; hideRu(); stopFilms(h); h.innerHTML = room(w.id); live($('.room', h), w.id); $('.mid .word', p).innerHTML = `<span class="gap">&nbsp;</span> ${w.en.replace(/^\w+ /, '')}`; $('.mid .ru', p).textContent = w.ru; };
  p.addEventListener('hit', e => {
    const c = e.target.closest('.col'); if (!c || lock || i >= Q.length) return; const w = Q[i], v = w.en.split(' ')[0];
    if (c.dataset.v !== v) { c.classList.remove('bad'); void c.offsetWidth; c.classList.add('bad'); Snd.bad(); setTimeout(() => c.classList.remove('bad'), 700); return; }
    lock = true; $('.gap', p).textContent = v; $('ul', c).append(el(`<li data-w="${w.id}">${w.en.replace(/^\w+ /, '')}</li>`)); i++;
    if (i === Q.length) { Snd.done(); burst(26); ready(true); $$('.col li', p).forEach(l => { const d = l.dataset.w; if (Voice.has(d)) { speaks(l, d); l.classList.add('heard'); l.prepend(el(EAR)); } }); } else { Snd.good(); later(show, 1500); }
  });
  return { el: p, start: show, stop: () => stopFilms(p) };
}

/* the dolls' house: the picture has twenty holes; its camera stands far away, so the places are easy to count */
const HX = 8.6, HZ = 6.1, G = .07, RW = 1, RH = .75, B0 = .42, k_ = 40 / 40.25;
const holes = HOUSE.flatMap((r, j) => r.map((id, i) => { const x0 = -(5 * RW + 6 * G) / 2 + G + i * (RW + G), z0 = B0 + G + (3 - j) * (RH + G), u = x => .5 + x * k_ / HX, v = z => .5 - ((z - 2.4) * k_ + 2.4 - (HZ / 2 - .02)) / HZ, e = .012; return { id, l: u(x0 - e), t: v(z0 + RH + e), w: u(x0 + RW + e) - u(x0 - e), h: v(z0 - e) - v(z0 + RH + e) }; }));
const house = (dark, tap) => `<div class="ground"></div><div class="house"><img src="data:image/webp;base64,${M.house}" alt="">${holes.map(h => `<${tap ? 'button data-t' : 'div'} class="room cellr ${dark ? 'dark' : ''}" data-id="${h.id}" style="left:${h.l * 100}%;top:${h.t * 100}%;width:${h.w * 100}%;height:${h.h * 100}%"><img src="${jpg(M.t[h.id])}" alt=""></${tap ? 'button' : 'div'}>`).join('')}</div>`;
const fitHouse = (p, top) => () => { const W0 = $('main').clientWidth, H0 = $('main').clientHeight - top; p.style.setProperty('--hw', Math.min(W0 * 8.6 / 5.75, H0 * 8.6 / 5.55) + 'px'); };

function cover() {
  const p = el(`<section class="page cover">${house(true, true)}<h1>The Busy House</h1><p>Spotlight 6 · Module 5a · Festive time</p></section>`), C = shuffle($$('.cellr', p)); let t;
  p.addEventListener('hit', e => { const c = e.target.closest('.cellr'); if (c) { c.classList.toggle('dark'); Snd.light(); } });
  return { el: p, night: true, fit: fitHouse(p, innerHeight > 560 ? 158 : 84), start() { let i = 0; t = setInterval(() => { if (i < 11) C[i++].classList.remove('dark'); else clearInterval(t); }, 420); }, stop: () => clearInterval(t) };
}
function lights() {
  const Q = shuffle(WORDS).slice(0, 8), p = el(`<section class="page cover">${house(false, true)}<div class="ask"><span class="word">Look! Remember the rooms!</span></div>${dots(Q.length)}</section>`), ok = []; let i = -1, busy = true;
  $('.dots', p).style.cssText = 'z-index:4;position:relative'; const cell = id => $(`.cellr[data-id="${id}"]`, p);
  const ask = () => { i++; hideRu(); setDots(p, i, ok); if (i >= Q.length) { ready(true); Snd.done(); burst(40); $('.ask', p).innerHTML = '<span class="word">You know this house!</span>'; $$('.cellr', p).forEach(c => c.classList.remove('dark')); return; } const w = Q[i]; $('.ask', p).innerHTML = `${word(w)}<span class="srt ruh">${w.ru}</span>`; busy = false; };
  const off = () => { $$('.cellr', p).forEach(c => c.classList.add('dark')); Snd.tap(); later(ask, 700); };
  p.addEventListener('hit', e => {
    const c = e.target.closest('.cellr'); if (!c || busy) return; const w = Q[i];
    if (c.dataset.id === w.id) { busy = true; ok[i] = true; c.classList.remove('dark'); c.classList.add('good'); Snd.good(); later(() => { c.classList.remove('good'); ask(); }, 1300); }
    else if (c.classList.contains('dark')) { c.classList.remove('dark'); c.classList.add('bad'); Snd.bad(); busy = true; later(() => { c.classList.remove('bad'); c.classList.add('dark'); busy = false; }, 1000); }
  });
  return { el: p, night: true, fit: fitHouse(p, 116), start: () => later(off, 7000), stop() { } };
}
function finale() {
  let Q = shuffle(WORDS).slice(0, 12), got = 0, open = false;
  const p = el(`<section class="page"><h2>Twelve grapes before midnight</h2><div class="duo fin"><div class="dial">${M.dial.map((d, i) => `<img class="${i ? '' : 'on'}" src="data:image/webp;base64,${d}" alt="">`).join('')}</div><div class="side"><div class="hold"></div><div class="ln"></div><div class="ru ruh"></div><div class="two"></div></div></div></section>`), D = $$('.dial img', p);
  const first = w => w.en.replace(/[A-Za-z]+/g, a => a[0] + '<span style="letter-spacing:.06em;opacity:.55">' + '_'.repeat(a.length - 1) + '</span>');
  const show = () => { open = false; hideRu(); const w = Q[0], h = $('.hold', p); stopFilms(h); h.innerHTML = room(w.id); live($('.room', h), w.id); $('.ln', p).innerHTML = `<span class="word">${first(w)}</span>`; $('.fin .ru', p).textContent = w.ru; $('.two', p).innerHTML = '<button data-t data-a="see">Check</button>'; };
  p.addEventListener('hit', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, w = Q[0];
    if (a === 'see') { open = true; Snd.tap(); $('.ln', p).innerHTML = word(w, `<em>${w.en}</em>`); $('.two', p).innerHTML = `<button class="no" data-t data-a="no">${AGAIN}Once more</button><button class="yes" data-t data-a="yes">${OK}I knew it</button>`; }
    if (a === 'no') { Snd.tap(); Q.push(Q.shift()); show(); }
    if (a === 'yes') { Q.shift(); got++; D.forEach((d, i) => d.classList.toggle('on', i === got)); if (Q.length) { Snd.good(); show(); } else { Snd.done(); burst(70); ready(true); stopFilms(p); $('.hold', p).innerHTML = room('luck'); live($('.hold .room', p), 'luck'); $('.ln', p).innerHTML = word(W.luck, '<em>Good luck!</em>'); $('.fin .ru', p).textContent = W.luck.ru; $('.two', p).textContent = ''; } }
  });
  return { el: p, start: show, stop: () => stopFilms(p) };
}
function all() {
  const L = mixed(WORDS, 1), p = el(`<section class="page"><h2>All my words</h2><div class="list">${L.map(w => `<button class="cell" data-t data-go="${w.id}">${room(w.id, '', w.id)}<span class="lab"><b>${w.en}</b><small class="ruh" lang="ru">${w.ru}</small></span></button>`).join('')}<button class="cell" data-t data-go="owl" aria-label="The owl">${room('owl')}</button></div></section>`); let card = null, at = 0;
  $$('.list img', p).forEach(i => { const id = i.parentNode.dataset.id; i.src = jpg(M.t[id]); });
  const open = i => { at = i; hideRu(); if (card) { stopFilms(card); card.remove(); } const w = L[i]; card = el(`<div class="card"><button class="x" data-t aria-label="Close">${X}</button><div class="duo">${room(w ? w.id : 'owl')}<div class="side">${w ? about(w) : '<div class="word">Well done!</div>'}</div></div></div>`); p.append(card); live($('.room', card), w ? w.id : 'owl'); Snd.light(); $('.x', card).addEventListener('hit', e => { e.stopPropagation(); shut(); }); };
  const shut = () => { Voice.stop(); stopFilms(card); card.remove(); card = null; Snd.tap(); };
  p.addEventListener('hit', e => { const g = e.target.closest('[data-go]'); if (g && !card) open(g.dataset.go === 'owl' ? L.length : L.findIndex(w => w.id === g.dataset.go)); });
  const fit = () => { const H0 = $('main').clientHeight - $('h2', p).offsetHeight - 34; let w = Math.min($('main').clientWidth - 40, 1240); do p.style.setProperty('--lw', w + 'px'); while ($('.list', p).offsetHeight > H0 && (w -= 12) > 280); };
  return { el: p, fit, start: () => burst(40), stop: () => stopFilms(p), next() { if (!card) return false; if (at < L.length - 1) open(at + 1); else shut(); return true; }, prev() { if (!card) return false; shut(); return true; } };
}

/* ---------- confetti: a few pieces, muted ---------- */
const fx = $('#fx'), fg = fx.getContext('2d'); let bits = [], run = 0;
function burst(n) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const d = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * d; fx.height = innerHeight * d; fg.setTransform(d, 0, 0, d, 0, 0); for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.15 + .7 * Math.random()), y: -20 - Math.random() * 160, vx: (Math.random() - .5) * 1.1, vy: 1.6 + Math.random() * 1.7, r: Math.random() * 6, w: 7 + Math.random() * 7, c: ['#c98aa4', '#e7c27a', '#8fb7a4', '#93a8cf', '#dba48a'][i % 5] }); if (!run) { run = 1; requestAnimationFrame(fall); } }
function fall() { fg.clearRect(0, 0, innerWidth, innerHeight); bits = bits.filter(b => b.y < innerHeight + 20); bits.forEach(b => { b.x += b.vx + Math.sin(b.y / 40) * .5; b.y += b.vy; b.r += .05; fg.save(); fg.translate(b.x, b.y); fg.rotate(b.r); fg.fillStyle = b.c; fg.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2 * Math.abs(Math.cos(b.r * 1.7))); fg.restore(); }); if (bits.length) requestAnimationFrame(fall); else { run = 0; fg.clearRect(0, 0, innerWidth, innerHeight); } }

/* ---------- the walk through the house ---------- */
const PAGES = [cover, () => meet(0), spell, () => meet(1), shadows, () => meet(2), phrase, () => meet(3), torch, doMake, lights, finale, all];
let page = null, n = -1;
const hideRu = () => { Input.fresh(); Voice.stop(); document.body.classList.remove('rus'); $('#rus').classList.remove('on'); $('#rus').setAttribute('aria-pressed', 'false'); };
document.documentElement.style.setProperty('--grass', `url(data:image/webp;base64,${M.grass})`);
$('#lamps').innerHTML = PAGES.map(() => '<i></i>').join('');
function go(i) {
  if (i < 0 || i >= PAGES.length) return; const old = page; if (old) { old.stop && old.stop(); old.el.classList.add('go'); setTimeout(() => old.el.remove(), 260); }
  Input.clear(); n = i; hideRu(); ready(i === 0); page = PAGES[i](); $('#main').append(page.el); document.body.classList.toggle('night', !!page.night); page.fit && page.fit(); page.start && page.start();
  $$('#lamps i').forEach((l, j) => l.className = j === i ? 'now' : j < i ? 'past' : ''); $('#back').disabled = i === 0; $('#rus').hidden = i === 0; $('#next').hidden = false; $('#next span').textContent = i === 0 ? 'Start' : i === PAGES.length - 1 ? 'Again' : 'Next';
}
$('#next').addEventListener('hit', () => { if (page.next && page.next()) return; Snd.tap(); go(n === PAGES.length - 1 ? 0 : n + 1); });
$('#back').addEventListener('hit', () => { if (page.prev && page.prev()) return; Snd.tap(); go(n - 1); });
$('#rus').addEventListener('hit', () => { const v = document.body.classList.toggle('rus'); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); });
$('#pen').addEventListener('hit', () => { Input.pen(!Input.penOn); $('#pen').classList.toggle('on', Input.penOn); $('#pen').setAttribute('aria-pressed', Input.penOn); });
$('#wipe').addEventListener('hit', () => Input.clear());
addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('#next').dispatchEvent(new CustomEvent('hit', { bubbles: true })); if (e.key === 'ArrowLeft' && n) $('#back').dispatchEvent(new CustomEvent('hit', { bubbles: true })); if (e.key === 'Escape' && page.prev) page.prev(); });
addEventListener('resize', () => page.fit && page.fit());
const hash = () => { const m = /^#page-(\d+)$/.exec(location.hash); return m ? Math.min(PAGES.length - 1, +m[1]) : 0; };
addEventListener('hashchange', () => go(hash()));
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => go(hash()));
