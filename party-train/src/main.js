// The pages of the journey. A page is { el, next, prev, stop }: next() returns true while the page still has something to show.
const M = JSON.parse(document.getElementById('media').textContent), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const mixed = a => { let b; do b = shuffle(a); while (a.length > 2 && b.every((x, i) => x === a[i])); return b; };
const mark = s => s.replace(/\*([^*]+)\*/g, '<em>$1</em>'), gap = s => s.replace(/\*([^*]+)\*/g, '<span class="gap">&nbsp;</span>');
const later = (f, ms) => { const p = page; return setTimeout(() => p === page && f(), ms); };
const X = '<svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18"/></svg>', OK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', AGAIN = '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4.2h-4.2"/></svg>', PLAY = '<svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg>';

/* ---------- pictures and films ---------- */
const blob = (b, type) => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type })); };
const urls = {}, film = k => urls[k] = urls[k] || blob(M.v[k], 'video/mp4'), P = {};
for (const g of ['j', 't']) for (const k in M[g]) P[g + '_' + k] = blob(M[g][k], 'image/jpeg');
for (const k in M.i) { P[k] = blob(M.i[k], 'image/webp'); document.documentElement.style.setProperty('--' + k, `url(${P[k]})`); }
const room = (id, c = '', small) => `<div class="room ${c}" data-id="${id}" style="--fr:var(--win_${(W[id] || {}).stop || 'valentine'})"><div class="pane"><img src="${P[(small ? 't_' : 'j_') + id]}" alt="" draggable="false"></div></div>`;
const live = (box, k) => { stopFilms(box); if (!M.v[k]) return; const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = film(k); v.addEventListener('timeupdate', () => v.classList.add('on'), { once: true }); $('img', box).after(v); v.play().catch(() => { }); return v; };
const stopFilms = r => $$('video', r).forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); });
addEventListener('pointerup', () => $$('video').forEach(v => v.paused && v.play().catch(() => { })));
document.addEventListener('visibilitychange', () => !document.hidden && $$('video').forEach(v => v.play().catch(() => { })));
// a word or a sentence with its ▶: a tap anywhere on it says it
const EAR = `<i class="ear">${PLAY}</i>`, talk = (id, h) => Voice.has(id) ? `<button class="talk" data-t data-say="${id}">${EAR}${h}</button>` : h.replace(/^<span/, '<div').replace(/span>$/, 'div>');
const word = (w, h = w.en) => talk(w.id, `<span class="word">${h}</span>`), sent = w => talk('s_' + w.id, `<span class="sent">${mark(w.s)}</span>`), speaks = (e, id) => { if (Voice.has(id)) { e.dataset.t = ''; e.dataset.say = id; } };
document.addEventListener('hit', e => { const t = e.target.closest('[data-say]'); if (t) Voice.play(t.dataset.say, t); }, true);   // first of all: an answer becomes a ▶ only after its own tap
const about = w => `${word(w)}${w.ipa ? `<div class="ipa">${w.ipa}</div>` : ''}${w.alt ? `<div class="alt">${w.alt}</div>` : ''}<div class="ru ruh">${w.ru}</div>${sent(w)}<div class="srt ruh">${w.sr}</div>`;
const fly = (from, to, ms = 420, end = {}) => { const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), c = from.cloneNode(true); Object.assign(c.style, { position: 'fixed', left: a.x + 'px', top: a.y + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 40, pointerEvents: 'none' }); document.body.append(c); return c.animate([{ transform: 'none' }, { transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px,${b.y + b.height / 2 - a.y - a.height / 2}px) scale(${(end.k || 1) * b.width / a.width})` }], { duration: ms, easing: 'cubic-bezier(.3,.1,.2,1)' }).finished.catch(() => { }).then(() => c.remove()); };
const wrong = (e, ms = 750) => { e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); Snd.bad(); setTimeout(() => e.classList.remove('bad'), ms); };

/* ---------- pages ---------- */
const dots = n => `<div class="dots">${'<i></i>'.repeat(n)}</div>`, setDots = (p, i, ok) => $$('.dots i', p).forEach((d, j) => d.className = ok[j] ? 'ok' : j === i ? 'now' : '');
const ready = v => $('#next').classList.toggle('ring', !!v);

function cover() {
  const p = el('<section class="page cover"><div class="view"></div><h1>The Party Train</h1><p>Spotlight 6 · Module 5b · Let’s celebrate</p></section>'), v = $('.view', p); let was = '';
  const fit = () => { const k = innerHeight > innerWidth ? 'coverp' : 'cover'; if (k === was) return; was = k; stopFilms(v); v.innerHTML = `<img src="${P['j_' + k]}" alt="">`; live(v, k); };
  return { el: p, sky: 'cover', fit, stop: () => stopFilms(p) };
}
// a carriage comes in; every window has a blind and a word behind it
function meet(f) {
  const S = STOPS[f], L = S.w.map(i => W[i]), seen = new Set(), p = el(`<section class="page meet"><i class="hill"></i><i class="hill b"></i><div class="track"></div><div class="car">${STOPS[f + 1] ? `<div class="nb" style="--car:var(--car_${STOPS[f + 1].k})"></div>` : ''}${f ? `<div class="nb r" style="--car:var(--car_${STOPS[f - 1].k})"></div>` : ''}<i class="wheel"></i><i class="wheel r"></i><h2 class="sign">${S.sign}</h2><div class="wins">${L.map(w => `<div class="cell"><button data-t data-go="${w.id}" aria-label="Open the blind">${room(w.id)}</button><b>${w.en}</b></div>`).join('')}</div></div></section>`), car = $('.car', p);
  car.style.setProperty('--car', `var(--car_${S.k})`); $$('.pane', p).forEach(q => q.append(el(`<div class="blind"><img src="${P['bld_' + S.k]}" alt="" draggable="false"></div>`)));
  const fit = () => {      // u = one unit of the model in pixels: the roof takes .30 u, the skirt with the wheels .70 u
    const n = L.length, port = innerHeight > innerWidth, c = port ? 2 : n < 5 ? n : 3, r = Math.ceil(n / c), W0 = $('main').clientWidth, H0 = $('main').clientHeight, small = W0 < 520, gx = small ? 26 : Math.max(30, W0 * .034), lab = small ? 46 : W0 > 1000 && r === 1 ? 64 : 42, u = Math.min(168, H0 * (r > 2 ? .15 : .235), W0 * .2), px = small ? 24 : 40, tr = u * .30;
    const w = Math.min((W0 - 44 - 2 * px - (c - 1) * gx) / c, ((H0 - tr - 8 - u - 34 - r * (lab + 18)) / r) * 4 / 3, 370), q = car.style; q.setProperty('--u', u + 'px'); q.setProperty('--tw', Math.floor(w) + 'px'); q.setProperty('--gx', gx + 'px'); q.setProperty('--lab', lab + 'px'); q.setProperty('--n', c * 2); p.style.setProperty('--u', u + 'px'); $('.wins', p).style.gridTemplateColumns = `repeat(${c * 2}, ${Math.floor((w - gx) / 2)}px)`;
    $$('.cell', p).forEach((e, i) => { const row = Math.floor(i / c), left = n - row * c; e.style.gridColumn = left < c && i % c === 0 ? `${c - left + 1} / span 2` : 'span 2'; });
  };
  let card = null, at = -1;
  const open = i => {
    const w = L[i]; at = i; hideRu(); if (card) { stopFilms(card); card.remove(); } const c = $$('.cell', p)[i], first = !seen.has(w.id); c.classList.add('open'); speaks($('b', c), w.id); seen.add(w.id); ready(seen.size === L.length);
    card = el(`<div class="card"><button class="x" data-t aria-label="Close">${X}</button><div class="duo">${room(w.id)}<div class="side">${about(w)}</div></div></div>`); p.append(card); document.body.classList.add('carded'); live($('.pane', card), w.id); Snd.light();
    $('.x', card).addEventListener('hit', e => { e.stopPropagation(); shut(); });
    const from = $('.room', c).getBoundingClientRect(), r = $('.duo > .room', card), to = r.getBoundingClientRect(); if (first) { const b = el(`<div class="blind"><img src="${P['bld_' + S.k]}" alt=""></div>`); $('.pane', r).append(b); b.animate([{ transform: 'none' }, { transform: 'none', offset: .3 }, { transform: 'translateY(-103%)' }], { duration: 1050, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.catch(() => { }).then(() => b.remove()); }
    r.animate([{ transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px,${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.25,1)' });
  };
  const shut = () => { if (!card) return; const c = card; card = null; document.body.classList.remove('carded'); Voice.stop(); stopFilms(c); c.remove(); Snd.tap(); };
  p.addEventListener('hit', e => { const g = e.target.closest('[data-go]'); if (g) open(L.findIndex(w => w.id === g.dataset.go)); });
  return { el: p, sky: S.k, fit, stop: () => stopFilms(p), next() { if (!card) return false; if (at < L.length - 1) open(at + 1); else shut(); return true; }, prev() { if (!card) return false; shut(); return true; } };
}
// rounds: a game shows its items one after another; foot = what stays below them, step(k) = k items are solved
function rounds(items, title, draw, { foot = '', step, c = '', sky } = {}) {
  const p = el(`<section class="page ${c}"><h2>${title}</h2><div class="round"></div>${foot}${dots(items.length)}</section>`), ok = []; let i = 0, box = $('.round', p), end;
  const done = () => ok.filter(Boolean).length, show = () => { end && end(); stopFilms(box); box.textContent = ''; delete box.dataset.w; hideRu(); ready(!!ok[i]); setDots(p, i, ok); end = draw(box, items[i], i, () => { ok[i] = true; setDots(p, i, ok); step && step(p, done()); ready(true); if (done() === items.length) { Snd.done(); burst(26); } else Snd.good(); }, p); };
  return { el: p, sky, start() { step && step(p, 0); show(); }, stop() { end && end(); stopFilms(p); }, next() { if (i >= items.length - 1) return false; i++; show(); return true; }, prev() { if (!i) return false; i--; show(); return true; } };
}
// letters or word tiles go to their places in order
function line(box, want, win, w, each) {
  let n = 0; const S = $$('.slot', box), side = $('.side', box);
  box.firstElementChild.addEventListener('hit', e => {
    const k = e.target.closest('.key'); if (!k || k.classList.contains('used') || n >= want.length) return;
    if (k.textContent !== want[n]) return wrong(k, 700);
    const a = k.getBoundingClientRect(), s = S[n]; s.textContent = want[n]; s.classList.add('in'); const b = s.getBoundingClientRect(); s.animate([{ transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y - b.y}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' }); each && each(n, k); k.classList.add('used'); n++;
    if (n === want.length) { setTimeout(() => side.classList.add('won'), 260); if (w && Voice.has(w)) { const q = $('.slots', box); speaks(q, w); q.prepend(el(EAR)); } win(); } else Snd.tap();
  });
}
const opts = L => `<div class="opts">${L.map(w => `<button class="opt" data-t data-id="${w.id}">${w.en}</button>`).join('')}</div>`;
function choose(box, id, good) {
  box.addEventListener('hit', e => {
    const o = e.target.closest('.opt'); if (!o || box.dataset.w) return; if (o.dataset.id !== id) return wrong(o);
    box.dataset.w = 1; o.classList.add('good'); $$('.opt', box).forEach(q => q !== o && q.classList.add('old')); if (Voice.has(id)) { speaks(o, id); o.append(el(EAR)); } good(o);
  });
}
const fresh = (box, h) => { const b = el(h); box.append(b); return b; };

/* 1: give the presents */
function gifts() {
  const L = book(STOPS[0].w), Q = [...shuffle(L).map(w => ({ w, t: w.en })), ...shuffle(L).map(w => ({ w, t: G.gifts[w.id], m: 1 }))], ok = []; let i = 0, busy = false;
  const p = el(`<section class="page"><h2>Who is the present for?</h2><div class="gifts"><div class="give"><div class="tag"><span></span></div><img class="gift" src="${P.gift}" alt="" draggable="false"></div><div class="four">${L.map(w => `<button class="cell" data-t data-id="${w.id}" aria-label="A window">${room(w.id)}</button>`).join('')}</div></div>${dots(8)}</section>`), tag = $('.tag', p), box = $('.gift', p);
  const show = () => { setDots(p, i, ok); if (i >= Q.length) { tag.hidden = true; box.style.visibility = 'hidden'; ready(true); Snd.done(); burst(30); return; } const q = Q[i]; tag.classList.toggle('mean', !!q.m); $('span', tag).textContent = q.t; box.style.visibility = ''; $('.give', p).animate([{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.25,1)' }); busy = false; };
  p.addEventListener('hit', e => {
    const c = e.target.closest('.cell'); if (!c || busy || i >= Q.length) return; if (c.dataset.id !== Q[i].w.id) return wrong(c);
    busy = true; ok[i++] = true; $$('.got', p).forEach(g => g.remove()); $$('.pane', p).forEach(stopFilms); const g = el(`<img class="got" src="${P.gift2}" alt="">`); g.style.opacity = 0; c.append(g); fly(box, g, 520).then(() => { g.style.opacity = 1; g.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380 }); }); box.style.visibility = 'hidden'; live($('.pane', c), c.dataset.id); c.classList.add('yes'); Snd.good(); setDots(p, i, ok);
    later(() => { c.classList.remove('yes'); show(); }, 1900);
  });
  return { el: p, start: show, stop: () => stopFilms(p) };
}
/* 2: a gang of five */
function gang() {
  const L = book(STOPS[1].w), who = ['raccoon', 'cat', 'mouse', 'bear', 'beaver'];
  return rounds(shuffle(L), 'Get the gang together!', (box, w, i, win) => {
    const s = G.gang[w.id], b = fresh(box, `<div class="ask2"><div class="sent big">${gap(s)}</div><div class="srt ruh">${w.ru}</div>${opts(L)}</div>`);
    choose(b, w.id, () => { $('.sent', b).outerHTML = talk('a_' + w.id, `<span class="sent big">${mark(s)}</span>`); win(); });
  }, { c: 'gang', foot: `<div class="pals">${who.map(k => `<img src="${P['pal_' + k]}" class="${k}" alt="">`).join('')}</div>`, step: (p, n) => $$('.pals img', p).forEach((m, i) => m.classList.toggle('in', i < n)) });
}
/* 3: every letter is a flower of the wreath */
function wreath() {
  return rounds(shuffle(book(STOPS[2].w)), 'Make a wreath', (box, w, i, win) => {
    const words = w.en.split(' '), L = [...words.join('')], N = L.length, b = fresh(box, `<div class="duo sp wr"><div class="crown"><img class="leaves" src="${P.ring}" alt=""><div class="pane">${`<img src="${P['j_' + w.id]}" alt="">`}</div>${L.map((c, j) => { const a = j / N * 2 * Math.PI - Math.PI / 2; return `<i class="spot" style="left:${50 + 42.2 * Math.cos(a)}%;top:${50 + 42.2 * Math.sin(a)}%"></i>`; }).join('')}</div><div class="side"><div class="ru ruh">${w.ru}</div><div class="slots letters">${words.map(q => `<span class="wd">${[...q].map(() => '<span class="slot"></span>').join('')}</span>`).join('')}</div><div class="keys">${shuffle([...L, ...G.odd[w.id]]).map((c, j) => `<button class="key fl" data-t style="background-image:var(--fl${j % 5})" data-f="${j % 5}">${c}</button>`).join('')}</div><div class="after">${sent(w)}</div></div></div>`);
    live($('.pane', b), w.id); line(box, L, win, w.id, (n, k) => { const s = $$('.spot', b)[n]; s.style.backgroundImage = `var(--fl${k.dataset.f})`; s.textContent = L[n]; fly(k, s, 520).then(() => s.classList.add('in')); });
  });
}
/* 4: apples in a tub */
function apples() {
  const L = book(STOPS[3].w), col = ['red', 'green', 'gold', 'red', 'green', 'gold'];
  return rounds(shuffle(L), 'Take the right apple', (box, w, i, win) => {
    const s = G.apples[w.id], b = fresh(box, `<div class="fish"><div class="duo">${room(w.id)}<div class="side"><div class="sent big">${gap(s)}</div><div class="ru ruh">${w.ru}</div></div></div><div class="tub"><img src="${P.tub}" alt="" draggable="false">${L.map((q, j) => `<button class="opt apple" data-t data-id="${q.id}"><img src="${P['app_' + col[j]]}" alt="" draggable="false"><span>${q.en}</span></button>`).join('')}</div></div>`);
    live($('.pane', b), w.id); choose(b, w.id, () => { $('.sent', b).outerHTML = talk('b_' + w.id, `<span class="sent big">${mark(s)}</span>`); win(); });
  }, { c: 'tubs' });
}
/* 5: a sentence sends up a rocket */
function rocket() {
  return rounds(G.rocket, 'Send up the rocket!', (box, q, i, win) => {
    const w = W[q.id], b = fresh(box, `<div class="duo sp rk">${room(q.id)}<div class="sky5"><img src="${P.rocket}" alt="" draggable="false"></div><div class="side"><div class="ru ruh">${q.r}</div><div class="slots">${q.t.map(() => '<span class="slot"></span>').join('')}<span class="mk">${q.e}</span></div><div class="keys">${mixed(q.t).map(c => `<button class="key" data-t>${c}</button>`).join('')}</div></div></div>`), r = $('.sky5 img', b); let off = 0;
    live($('.pane', b), q.id); line(box, q.t, () => { win(); const a = r.getBoundingClientRect(); r.style.visibility = 'hidden'; const c = r.cloneNode(); c.className = 'up5'; Object.assign(c.style, { visibility: 'visible', left: a.x + 'px', top: a.y + 'px', width: a.width + 'px' }); document.body.append(c); c.animate([{ transform: 'none' }, { transform: `translateY(${-a.bottom - 40}px)` }], { duration: 1100, easing: 'cubic-bezier(.5,0,.8,.6)' }).finished.catch(() => { }).then(() => { c.remove(); if (box.contains(b)) stars(a.x + a.width / 2); }); }, 'r_' + i, n => { r.style.transform = `translateY(${-(n + 1) * 5}%)`; });
  }, { c: 'five', sky: 'night' });
}
/* 6: lay the table */
function table() {
  const now = ['guest', 'offer', 'runout', 'thanks'], old = ['exchange', 'gang', 'pumpkin', 'wreath'];
  return rounds([...shuffle(now), ...shuffle(old)].map(i => W[i]), 'Lay the table', (box, w, i, win) => {
    const L = book(now.includes(w.id) ? now : old), b = fresh(box, `<div class="ask2 six"><div class="def">${G.table[w.id]}</div><div class="srt ruh">${w.ru}</div>${opts(L)}</div>`); choose(b, w.id, () => { $('.def', b).outerHTML = talk('m_' + w.id, `<span class="def">${G.table[w.id]}</span>`); win(); });
  }, { c: 'lay', foot: `<div class="feast">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => `<img src="${P['table' + k]}" alt="">`).join('')}</div>`, step: (p, n) => $$('.feast img', p).forEach((m, i) => m.classList.toggle('on', i === n)) });
}
/* 7: the little word is the tail of the verb */
function donkey() {
  return rounds(shuffle(G.donkey), 'Pin the tail on the donkey', (box, q, i, win) => {
    const b = fresh(box, `<div class="duo dk"><div class="poster"><img src="${P.poster}" alt="" draggable="false"><b class="verb">${q.v}</b><i class="here"></i></div><div class="side"><div class="sent big">${gap(q.s)}</div><div class="srt ruh">${q.r}</div><div class="tails">${G.tails.map(t => `<button class="opt tl" data-t data-id="${t}"><img src="${P.tail}" alt="" draggable="false"><span>${t}</span></button>`).join('')}</div></div></div>`);
    choose(b, q.t, o => { const h = $('.here', b); const t = el(`<div class="tailon"><img src="${P.tail}" alt=""><b>${q.t}</b></div>`); t.style.opacity = 0; $('.poster', b).append(t); fly($('img', o), $('img', t), 560).then(() => { t.style.opacity = 1; h.classList.add('off'); t.classList.add('sway'); }); $('.sent', b).outerHTML = talk('d_' + q.id, `<span class="sent big">${mark(q.s)}</span>`); win(); });
  });
}
/* the story: every picture comes at its time */
function story() {
  const T = G.story, pics = mixed(T), p = el(`<section class="page"><h2>One party day</h2><div class="tale"><div class="six3">${pics.map(q => `<button class="cell" data-t data-id="${q.id}" aria-label="A picture">${room(q.id)}</button>`).join('')}</div><ol>${T.map((q, i) => `<li data-id="${q.id}"></li>`).join('')}</ol></div></section>`), li = $$('li', p); let i = 0;
  const show = () => { li.forEach((l, j) => { const q = T[j]; l.className = j === i ? 'now' : j < i ? 'ok' : ''; if (j === i) l.innerHTML = `<div class="sent">${gap(q.s)}</div><div class="srt ruh">${q.r}</div>`; else if (j < i && !l.dataset.w) { l.dataset.w = 1; l.innerHTML = talk('t_' + q.id, `<span class="sent">${mark(q.s)}</span>`) + `<div class="srt ruh">${q.r}</div>`; } }); };
  p.addEventListener('hit', e => {
    const c = e.target.closest('.cell'); if (!c || i >= T.length || c.classList.contains('done')) return; if (c.dataset.id !== T[i].id) return wrong(c);
    c.classList.add('done'); c.append(el(`<b class="num">${i + 1}</b>`)); $$('.pane', p).forEach(stopFilms); live($('.pane', c), c.dataset.id); i++; show(); if (i === T.length) { Snd.done(); burst(30); ready(true); } else Snd.good();
  });
  return { el: p, start: show, stop: () => stopFilms(p) };
}
/* the owl looks at the tickets: two words from every stop */
function tickets() {
  let Q = shuffle(STOPS.flatMap(s => shuffle(s.w).slice(0, 2)).map(i => W[i])), got = 0; const all = Q.length;
  const p = el(`<section class="page"><h2>Tickets, please!</h2><div class="punch">${Array.from({ length: all }, () => '<i></i>').join('')}</div><div class="duo tk">${`<div class="room owl" style="--fr:var(--win_valentine)"><div class="pane"><img src="${P.j_conductor}" alt=""></div></div>`}<div class="ticket"><div class="hold"></div><div class="ln"></div><div class="ru ruh"></div></div></div><div class="two"></div></section>`);
  const first = w => w.en.replace(/[A-Za-z]+/g, a => a[0] + '<span class="un">' + '_'.repeat(a.length - 1) + '</span>');
  const show = () => { hideRu(); const w = Q[0], h = $('.hold', p); stopFilms(h); h.innerHTML = room(w.id); live($('.pane', h), w.id); $('.ln', p).innerHTML = `<span class="word">${first(w)}</span>`; $('.ticket .ru', p).textContent = w.ru; $('.two', p).innerHTML = '<button data-t data-a="see">Check</button>'; };
  p.addEventListener('hit', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, w = Q[0];
    if (a === 'see') { Snd.tap(); $('.ln', p).innerHTML = word(w, `<em>${w.en}</em>`); $('.two', p).innerHTML = `<button class="no" data-t data-a="no">${AGAIN}Once more</button><button class="yes" data-t data-a="yes">${OK}I knew it</button>`; }
    if (a === 'no') { Snd.tap(); Q.push(Q.shift()); show(); }
    if (a === 'yes') { Q.shift(); $$('.punch i', p)[got++].className = 'ok'; if (Q.length) { Snd.good(); show(); } else { Snd.done(); burst(70); ready(true); $('.ticket', p).classList.add('end'); stopFilms($('.hold', p)); $('.hold', p).innerHTML = `<img class="eng" src="${P.engine}" alt="">`; $('.ln', p).innerHTML = '<div class="word"><em>Have a good trip!</em></div>'; $('.ticket .ru', p).textContent = 'Счастливого пути!'; hideRu(); $('.two', p).textContent = ''; } }
  });
  return { el: p, start() { live($('.owl .pane', p), 'conductor'); show(); }, stop: () => stopFilms(p) };
}
/* the words of several stops at once */
function list(from, to, title) {
  const L = STOPS.slice(from, to).flatMap(s => s.w).map(i => W[i]), p = el(`<section class="page"><h2>${title}</h2><div class="list n${L.length}">${L.map(w => `<button class="cell" data-t data-go="${w.id}">${room(w.id, '', 1)}<span class="lab"><b>${w.en}</b><small class="ruh" lang="ru">${w.ru.replace(/ из таза.*/, '').replace(' (театральный)', '').replace(' (игра)', '')}</small></span></button>`).join('')}</div></section>`); let card = null, at = 0;
  const open = i => { at = i; hideRu(); if (card) { stopFilms(card); card.remove(); } const w = L[i]; card = el(`<div class="card"><button class="x" data-t aria-label="Close">${X}</button><div class="duo">${room(w.id)}<div class="side">${about(w)}</div></div></div>`); p.append(card); document.body.classList.add('carded'); live($('.pane', card), w.id); Snd.light(); $('.x', card).addEventListener('hit', e => { e.stopPropagation(); shut(); }); };
  const shut = () => { document.body.classList.remove('carded'); Voice.stop(); stopFilms(card); card.remove(); card = null; Snd.tap(); };
  p.addEventListener('hit', e => { const g = e.target.closest('[data-go]'); if (g && !card) open(L.findIndex(w => w.id === g.dataset.go)); });
  const fit = () => { const q = $('.list', p), W0 = $('main').clientWidth, H0 = $('main').clientHeight - $('h2', p).offsetHeight - 36, port = innerHeight > innerWidth; let best = [0, port ? 3 : 6, Math.min(W0 - 40, 900)]; for (let c = port ? 2 : 4; c <= (port ? 4 : 7); c++) { let w = Math.min(W0 - 40, 1320); q.style.setProperty('--c', c); do q.style.setProperty('--lw', w + 'px'); while (q.offsetHeight > H0 && (w -= 14) > 200); if (w / c > best[0] && q.offsetHeight <= H0) best = [w / c, c, w]; } q.style.setProperty('--c', best[1]); q.style.setProperty('--lw', best[2] + 'px'); };
  return { el: p, fit, start: () => burst(30), stop: () => stopFilms(p), next() { if (!card) return false; if (at < L.length - 1) open(at + 1); else shut(); return true; }, prev() { if (!card) return false; shut(); return true; } };
}

/* ---------- confetti and fireworks: a few pieces, muted ---------- */
const fx = $('#fx'), fg = fx.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let bits = [], run = 0;
const paper = () => { const d = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * d; fx.height = innerHeight * d; fg.setTransform(d, 0, 0, d, 0, 0); if (!run) { run = 1; requestAnimationFrame(fall); } };
function burst(n) { if (calm.matches) return; for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.15 + .7 * Math.random()), y: -20 - Math.random() * 160, vx: (Math.random() - .5) * 1.1, vy: 1.6 + Math.random() * 1.7, r: Math.random() * 6, w: 7 + Math.random() * 7, c: ['#c98aa4', '#e7c27a', '#8fb7a4', '#93a8cf', '#dba48a'][i % 5] }); paper(); }
function stars(x) { if (calm.matches) return; (innerHeight > innerWidth ? [[x, .3, '#f3c677', 0], [x - innerWidth * .3, .2, '#e8a3b5', 16], [x + innerWidth * .1, .18, '#a9c8f0', 30]] : [[x, .42, '#f3c677', 0], [x + innerWidth * .16, .34, '#e8a3b5', 16], [x + innerWidth * .33, .37, '#a9c8f0', 30]]).forEach(([cx, cy, c, wait]) => { for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, v = (i % 2 ? 3.3 : 2.1) * Math.min(1, innerWidth / 900); bits.push({ star: 1, x: cx, y: innerHeight * cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, wait, life: 74, c: i % 2 ? c : '#fff1cf' }); } }); paper(); }
function fall() {
  fg.clearRect(0, 0, innerWidth, innerHeight); bits = bits.filter(b => b.star ? b.life > 0 : b.y < innerHeight + 20);
  bits.forEach(b => {
    if (b.star) { if (b.wait-- > 0) return; b.x += b.vx; b.y += b.vy; b.vx *= .965; b.vy = b.vy * .965 + .012; b.life--; fg.globalAlpha = Math.min(1, b.life / 34); fg.strokeStyle = b.c; fg.lineWidth = 3; fg.lineCap = 'round'; fg.beginPath(); fg.moveTo(b.x, b.y); fg.lineTo(b.x - b.vx * 5, b.y - b.vy * 5); fg.stroke(); fg.globalAlpha = 1; return; }
    b.x += b.vx + Math.sin(b.y / 40) * .5; b.y += b.vy; b.r += .05; fg.save(); fg.translate(b.x, b.y); fg.rotate(b.r); fg.fillStyle = b.c; fg.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2 * Math.abs(Math.cos(b.r * 1.7))); fg.restore();
  });
  if (bits.length) requestAnimationFrame(fall); else { run = 0; fg.clearRect(0, 0, innerWidth, innerHeight); }
}

/* ---------- the journey ---------- */
const PAGES = [cover, () => meet(0), gifts, () => meet(1), gang, () => meet(2), wreath, () => list(0, 3, 'Part one: 14 words on the train'), () => meet(3), apples, () => meet(4), rocket, () => meet(5), table, () => meet(6), donkey, story, tickets, () => list(3, 7, 'Part two: 17 words on the train')], STATION = [1, 3, 5, 8, 10, 12, 14];
let page = null, n = -1;
const hideRu = () => { Input.fresh(); Voice.stop(); document.body.classList.remove('rus'); $('#rus').classList.remove('on'); $('#rus').setAttribute('aria-pressed', 'false'); };
$('#rail').innerHTML = `<div class="way"><span class="gone"></span>${PAGES.map((_, i) => `<i class="${STATION.includes(i) ? 'st' : ''}" style="left:${i / (PAGES.length - 1) * 100}%"></i>`).join('')}<img src="${P.engine}" alt=""></div>`;
function go(i) {
  if (i < 0 || i >= PAGES.length) return; const old = page; if (old) { old.stop && old.stop(); old.el.classList.add('go'); setTimeout(() => old.el.remove(), 260); }
  Input.clear(); document.body.classList.remove('carded'); n = i; hideRu(); ready(i === 0); page = PAGES[i](); $('#main').append(page.el); document.body.dataset.sky = page.sky || ''; page.fit && page.fit(); page.start && page.start();
  $('#rail').style.setProperty('--at', i / (PAGES.length - 1) * 100 + '%'); $$('#rail i').forEach((l, j) => { l.classList.toggle('past', j < i); l.classList.toggle('now', j === i); }); $('#back').disabled = i === 0; $('#rus').hidden = i === 0; $('#next span').textContent = i === 0 ? 'Start' : i === PAGES.length - 1 ? 'Again' : 'Next';
}
$('#next').addEventListener('hit', () => { if (page.next && page.next()) return; Snd.tap(); go(n === PAGES.length - 1 ? 0 : n + 1); });
$('#back').addEventListener('hit', () => { if (page.prev && page.prev()) return; Snd.tap(); go(n - 1); });
$('#rus').addEventListener('hit', () => { const v = document.body.classList.toggle('rus'); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); });
$('#pen').addEventListener('hit', () => { Input.pen(!Input.penOn); $('#pen').classList.toggle('on', Input.penOn); $('#pen').setAttribute('aria-pressed', Input.penOn); });
$('#wipe').addEventListener('hit', () => Input.clear());
addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('#next').dispatchEvent(new CustomEvent('hit', { bubbles: true })); if (e.key === 'ArrowLeft' && n) $('#back').dispatchEvent(new CustomEvent('hit', { bubbles: true })); if (e.key === 'Escape' && page.prev) page.prev(); });
addEventListener('resize', () => page && page.fit && page.fit());
const hash = () => { const m = /^#page-(\d+)$/.exec(location.hash); return m ? Math.min(PAGES.length - 1, +m[1]) : 0; };
addEventListener('hashchange', () => go(hash()));
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => go(hash()));
