'use strict';
/* ------------------------------------------------------------------
   app.js — slides, games, voice line. Stage 1600 x 1000, scaled to the screen.
------------------------------------------------------------------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- the poem ---------------- */
const LINES = [
  ['Hurray! Hurray! It’s New Year’s Day!', 'Ура! Ура! Сегодня Новый год!', 'hurray', 0],
  ['The day we start anew.', 'День, когда мы всё начинаем заново.', 'anew', 0],
  ['So this year I’ve decided', 'Поэтому в этом году я решил', 'decide', 0],
  ['To become a kangaroo.', 'стать кенгуру.', 'kangaroo', 1],
  ['Or maybe I will learn to fly,', 'А может, я научусь летать,', 'fly', 2],
  ['Or how to walk through walls,', 'или проходить сквозь стены,', 'walls', 3],
  ['Or how to turn invisible,', 'или становиться невидимкой,', 'invisible', 4],
  ['Or surf waterfalls.', 'или кататься на сёрфе по водопадам.', 'waterfall', 5],
  ['I’ll make myself elastic', 'Я сделаю себя эластичным, как резинка,', 'elastic', 6],
  ['And I’ll teach myself to shrink.', 'и научу себя уменьшаться.', 'shrink', 7],
  ['I’ll turn into a liquid', 'Я превращусь в жидкость', 'liquid', 8],
  ['And I’ll pour me down the sink.', 'и вылью себя в раковину.', 'sink', 8],
  ['I’ll visit other planets', 'Я побываю на других планетах', 'planets', 9],
  ['And meet aliens galore.', 'и встречу целую толпу инопланетян.', 'aliens', 10],
  ['I’ll travel to the distant past', 'Я отправлюсь в далёкое прошлое', 'past', 11],
  ['And ride a dinosaur.', 'и покатаюсь на динозавре.', 'dinosaur', 12],
  ['I’ve got so many wondrous plans,', 'У меня столько чудесных планов!', 'plans', 12],
  ['I’m starting right away.', 'Я начинаю прямо сейчас.', 'start', 12],
  ['Yes, this will be the best year yet,', 'Да, это будет самый лучший год!', 'best', 12],
  ['Hurray! It’s New Year’s Day!', 'Ура! Наступил Новый год!', 'party', 12]
].map(([en, ru, pic, plan], i) => ({ en, ru, pic, plan, i, id: 'L' + String(i + 1).padStart(2, '0') }));
/* words that hide first on the “learn by heart” slide */
const KEY = ['Day!|New', 'start|anew.', 'decided', 'kangaroo.', 'learn|fly,', 'walk|walls,', 'turn|invisible,', 'surf|waterfalls.', 'make|elastic', 'teach|shrink.', 'turn|liquid', 'pour|sink.', 'visit|planets', 'meet|galore.', 'travel|past', 'ride|dinosaur.', 'wondrous|plans,', 'starting|away.', 'best|yet,', 'Hurray!|Day!'].map(s => s.split('|'));
const WORDS = [
  ['anew', 'əˈnjuː', 'again, from the beginning', 'заново', 'anew'],
  ['decide', 'dɪˈsaɪd', 'to choose what you will do', 'решать', 'decide'],
  ['invisible', 'ɪnˈvɪzəbl', 'nobody can see you', 'невидимый', 'invisible'],
  ['waterfall', 'ˈwɔːtəfɔːl', 'a river that falls from high rocks', 'водопад', 'waterfall'],
  ['elastic', 'ɪˈlæstɪk', 'you can stretch it like a rubber band', 'эластичный, как резинка', 'elastic'],
  ['shrink', 'ʃrɪŋk', 'to get smaller and smaller', 'уменьшаться', 'shrink'],
  ['liquid', 'ˈlɪkwɪd', 'water, milk and juice are liquids', 'жидкость', 'liquid'],
  ['pour', 'pɔː', 'to make water or juice run out', 'лить, наливать', 'pour'],
  ['sink', 'sɪŋk', 'you wash your hands or cups in it', 'раковина', 'sink'],
  ['galore', 'ɡəˈlɔː', 'very, very many', 'полным-полно', 'aliens'],
  ['distant past', 'ˌdɪstənt ˈpɑːst', 'a time long, long ago', 'далёкое прошлое', 'past'],
  ['wondrous', 'ˈwʌndrəs', 'wonderful, amazing', 'чудесный', 'plans']
];
const REAL = [['r_mum', 'help my mum'], ['r_book', 'read more books'], ['r_swim', 'learn to swim'], ['r_tidy', 'tidy my room'], ['r_sport', 'do more sport'], ['r_kind', 'be kind'], ['r_bed', 'go to bed early'], ['r_words', 'learn new words']];

/* ---------------- pictures ---------------- */
const urls = {};
function purl(id) { if (!PIC[id]) return ''; if (!urls[id]) { try { const [h, b] = PIC[id].split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); urls[id] = URL.createObjectURL(new Blob([a], { type: 'image/webp' })); } catch (e) { urls[id] = PIC[id]; } } return urls[id]; }
function loadImg(id) { return new Promise((ok, no) => { const go = (src, last) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => last ? no(new Error('picture ' + id)) : go(PIC[id], true); im.src = src; }; go(purl(id), false); }); }
const has = id => !!PIC[id], art = id => has(id) ? id : SPARE[id] || 'bg_day';
/* a small picture; wide scenes are cropped around the hero on the right */
const thumb = (id, cls = '') => has(id) ? `<div class="pic ${cls}" data-pic="${id}"></div>` : '';
function fillPics(root) { $$('[data-pic]', root).forEach(e => { if (e.dataset.done) return; e.dataset.done = 1; const id = e.dataset.pic, small = /^(r_|p_)/.test(id); e.style.backgroundImage = `url("${purl(id)}")`; e.style.backgroundSize = small ? 'cover' : e.dataset.wide ? 'cover' : 'auto 112%'; e.style.backgroundPosition = small ? 'center' : (CROP[id] || '76% 30%'); }); }
const CROP = { hurray: '76% 25%', anew: '80% 20%', decide: '66% 30%', kangaroo: '72% 40%', fly: '78% 25%', walls: '70% 30%', invisible: '72% 35%', waterfall: '70% 35%', elastic: '100% 45%', shrink: '90% 95%', liquid: '55% 25%', sink: '50% 40%', planets: '100% 40%', aliens: '75% 45%', past: '85% 40%', dinosaur: '55% 35%', plans: '65% 30%', start: '65% 35%', best: '80% 30%', party: '70% 40%', pour: '52% 55%' };

/* ---------------- quiet water drops ---------------- */
const Snd = (() => {
  let ac, out; const wake = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; out = ac.createGain(); out.gain.value = .3; lp.connect(out); out.connect(ac.destination); out.in = lp; } if (ac.state !== 'running') ac.resume().catch(() => {}); };
  const drop = (f, at = 0, v = .5) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); o.frequency.exponentialRampToValueAtTime(f * .86, t + .3); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g); g.connect(out.in); o.start(t); o.stop(t + .35); };
  return { wake, tap: () => drop(392, 0, .3), right: () => { drop(523); drop(659, .11); drop(784, .22, .4); }, wrong: () => { drop(330, 0, .4); drop(262, .14, .4); }, win: () => [392, 494, 587, 659, 784].forEach((f, i) => drop(f, i * .12, .42)), get ctx() { return ac; } };
})();

/* ---------------- voice: a recording if there is one, a silent pointer if not ---------------- */
const Voice = (() => {
  let run = 0, au = null, raf = 0, ready = false; const el = new Audio(); el.preload = 'auto';
  /* the tablet lets a sound start by itself only in a player that a finger has already started: one player for everything, woken by the first tap */
  const HUSH = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  const wake = () => { if (ready || !Object.keys(VOICE).length) return; if (!au) el.src = HUSH; el.play().then(() => { ready = true; }, () => {}); }; for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, wake, true);
   const syl = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/e$/, '').match(/[aeiouy]+/g) || []).length);
  function plan(text) { let t = 0; return text.split(' ').map(w => { const a = t; t += .24 + .17 * syl(w) + (/[,.!]$/.test(w) ? .28 : 0); return [a, t - .05]; }); }
  function stop() { run++; cancelAnimationFrame(raf); if (au) { au.pause(); au = null; } }
  /* calls onWord(index) as each word is spoken; resolves true when the line is finished */
  function say(id, text, onWord) {
    stop(); const me = run, v = VOICE[id]; return new Promise(done => {
      const tm = v && v.t || plan(text), end = tm[tm.length - 1][1]; let t0 = 0, last = -1;
      const frame = () => { if (me !== run) return done(false); const t = au ? au.currentTime : (performance.now() - t0) / 1000; let k = -1; tm.forEach((p, i) => { if (t >= p[0]) k = i; }); if (k !== last) { last = k; if (onWord) onWord(k); } if (au ? au.ended : t > end + .1) { if (onWord) onWord(tm.length); return done(true); } raf = requestAnimationFrame(frame); };
      const silent = () => { au = null; t0 = performance.now(); frame(); };
      if (v) { au = el; el.src = v.src; const go = no => el.play().then(() => { ready = true; if (me === run) frame(); else done(false); }, () => { if (me === run) no(); else done(false); }); go(() => setTimeout(() => { if (me === run) go(silent); else done(false); }, 80)); } else silent();
    });
  }
  return { say, stop, has: id => !!VOICE[id] };
})();

/* ---------------- score, celebration ---------------- */
const Score = { got: new Set(), miss: new Set(), max: 21, ok(k) { if (!this.miss.has(k)) this.got.add(k); }, bad(k) { if (!this.got.has(k)) this.miss.add(k); }, reset() { this.got.clear(); this.miss.clear(); } };
const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const cheer = (el, n = 14) => Paint.burst(...(el.getBoundingClientRect ? centre(el) : el), { n, c: ['#e0b660', '#a14a5f', '#4c8f88', '#8a72ad', '#fff3dc'], f: 1, r: 6 });
const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake', 'bad'); Snd.wrong(); setTimeout(() => el.classList.remove('shake', 'bad'), 650); };
const spans = (text, cls = '') => text.split(' ').map((w, i) => `<span class="w ${cls}" data-i="${i}">${w}</span>`).join(' ');
const mark = (root, k) => $$('.w', root).forEach((w, i) => { w.classList.toggle('on', i === k); w.classList.toggle('said', i < k); });
const trBtn = '<button class="btn tr-b" data-tap>Перевод</button>';

/* ================================================================
   slides: {make() → element, enter(), leave(), next() → true if it stayed, prev(), play()}
================================================================ */
const disc = (cls, label) => `<button class="disc ${cls}" aria-label="${label}"><svg viewBox="0 0 24 24"><path class="ply" d="M8 5.5v13l10.5-6.5z"/><path class="pse" d="M8.5 6v12M15.5 6v12"/></svg></button>`;
const SLIDES = [];

/* 1. cover */
SLIDES.push(() => {
  const el = html(`<section class="slide cover"><h1 class="rise">It’s New<br>Year’s Day!</h1><p class="by rise">a poem by Kenn Nesbitt</p></section>`);
  return { el, enter() { Paint.show('anew'); }, ready: true };
});

/* 2. words */
SLIDES.push(() => {
  let k = 0; const seen = new Set();
  const el = html(`<section class="slide"><div class="card wcard"><h2></h2><div class="ipa"></div><div class="mean"></div><div class="trr">${trBtn}<b hidden></b></div><div class="chips">${WORDS.map((w, i) => `<button class="chip" data-k="${i}">${w[0]}</button>`).join('')}</div></div></section>`);
  const h2 = $('h2', el), b = $('b', el), tb = $('.tr-b', el);
  function show(i) { k = i; seen.add(i); const w = WORDS[i]; h2.textContent = w[0]; h2.style.fontSize = w[0].length > 10 ? '86px' : ''; $('.ipa', el).textContent = '/' + w[1] + '/'; $('.mean', el).textContent = w[2]; b.textContent = w[3]; b.hidden = true; tb.hidden = false; $$('.chip', el).forEach((c, j) => { c.classList.toggle('act', j === i); c.classList.toggle('seen', seen.has(j)); }); Paint.show(art(w[4]), { side: 1 }); if (i + 1 < WORDS.length) Paint.preload(art(WORDS[i + 1][4])); }
  const speak = () => { const id = 'W' + String(k + 1).padStart(2, '0'); if (Voice.has(id)) App.solo(() => Voice.say(id, WORDS[k][0])); else Snd.tap(); };
  $$('.chip', el).forEach((c, i) => tap(c, () => { if (i !== k) show(i); speak(); })); tap(h2, speak); tap(tb, () => { b.hidden = false; tb.hidden = true; Snd.tap(); });
  return { el, scene: speak, enter(back) { show(back ? WORDS.length - 1 : 0); }, next() { if (k < WORDS.length - 1) { App.stop(); show(k + 1); return true; } }, prev() { if (k > 0) { App.stop(); show(k - 1); return true; } } };
});

/* 3–7. verses */
const dial = () => `<svg class="dial" viewBox="0 0 108 108">${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) / 12 * TAU; return `<circle cx="${54 + Math.sin(a) * 44}" cy="${54 - Math.cos(a) * 44}" r="5" fill="#d9cdbb"/>`; }).join('')}<text x="54" y="69">0</text></svg>`;
const setDial = (el, n) => { $$('circle', el).forEach((c, i) => { c.setAttribute('fill', i < n ? '#d09a3c' : '#d9cdbb'); c.setAttribute('r', i < n ? 7.5 : 5); }); $('text', el).textContent = n; };
for (let v = 0; v < 5; v++) SLIDES.push(() => {
  const L = LINES.slice(v * 4, v * 4 + 4); let k = 0, at = 0;
  const el = html(`<section class="slide"><div class="card poem"><header><h2>Verse ${v + 1}</h2>${dial()}</header><ol class="lines">${L.map(l => `<li class="ln ${l.i ? '' : 'two'}"><span class="en">${l.i ? spans(l.en) : spans(l.en).replace('</span> <span class="w " data-i="2">', '</span><br><span class="w " data-i="2">')}</span><span class="ru">${l.ru}</span></li>`).join('')}</ol><footer>${trBtn}</footer></div>${disc('onpic', 'Слушать куплет')}</section>`);
  const li = $$('.ln', el), tb = $('.tr-b', el), ds = $('.disc', el);
  function show(i) { k = i; li.forEach((x, j) => { x.classList.toggle('act', j === i); x.classList.remove('tr'); mark(x, -1); }); tb.classList.remove('sel'); setDial(el, L[i].plan); Paint.show(art(L[i].pic), { side: 1 }); const nx = LINES[L[i].i + 1]; if (nx) Paint.preload(art(nx.pic)); App.ready(i === 3); }
  const read = i => Voice.say(L[i].id, L[i].en, w => mark(li[i], w));
  li.forEach((x, i) => tap(x, () => { App.stop(); at = 0; show(i); App.solo(async alive => { if (await read(i)) { await App.pause(.4); if (alive()) mark(li[i], -1); } }); })); tap(ds, () => App.play()); tap(tb, () => { li[k].classList.toggle('tr'); tb.classList.toggle('sel', li[k].classList.contains('tr')); Snd.tap(); });
  return { el, poke: true, onplay(on) { ds.classList.toggle('playing', on); }, enter(back) { at = 0; show(back ? 3 : 0); }, next() { at = 0; if (k < 3) { App.stop(); show(k + 1); return true; } }, prev() { at = 0; if (k > 0) { App.stop(); show(k - 1); return true; } },
    /* the whole verse from the first line; after a pause it goes on from the same line */
    async play(alive) { for (let i = at; i < 4; i++) { at = i; if (i !== k) { show(i); await App.pause(.45); } if (!alive()) return; if (!await read(i)) return; await App.pause(.4); if (!alive()) return; mark(li[i], -1); } at = 0; } };
});

/* 8. rhymes */
SLIDES.push(() => {
  const A = ['anew', 'walls', 'shrink', 'galore', 'away'], B = ['dinosaur', 'kangaroo', 'day', 'waterfalls', 'sink'], M = [1, 3, 4, 0, 2], C = ['#8a4a62', '#33706b', '#50699c', '#7a5f9e', '#a5702f'];
  let sel = null, done = {}; const y = i => 210 + i * 150;
  const el = html(`<section class="slide"><h2 class="title pap">Match the rhymes</h2><svg class="wire"></svg>${A.map((w, i) => `<button class="rh" style="left:250px;top:${y(i)}px" data-a="${i}">${w}</button>`).join('')}${B.map((w, i) => `<button class="rh" style="left:910px;top:${y(i)}px" data-b="${i}">${w}</button>`).join('')}</section>`);
  const svg = $('svg.wire', el), a = $$('[data-a]', el), b = $$('[data-b]', el);
  const path = (x1, y1, x2, y2) => `M${x1} ${y1}C${x1 + (x2 - x1) * .45} ${y1} ${x2 - (x2 - x1) * .45} ${y2} ${x2} ${y2}`;
  const draw = live => { svg.innerHTML = Object.entries(done).map(([i, j]) => `<path d="${path(690, y(+i) + 61, 910, y(j) + 61)}" fill="none" stroke="${C[i]}" stroke-width="13" stroke-linecap="round"/>`).join('') + (live ? `<path d="${path(...live)}" fill="none" stroke="#3d3552" stroke-width="11" stroke-linecap="round" opacity=".55"/>` : ''); };
  const pick = x => { [...a, ...b].forEach(q => q.classList.toggle('sel', q === x)); sel = x; };
  function join(x, z) {
    const i = +(x.dataset.a ?? z.dataset.a), j = +(x.dataset.b ?? z.dataset.b); pick(null);
    if (M[i] === j) { done[i] = j; [a[i], b[j]].forEach(q => { q.classList.add('done'); q.style.background = q.style.borderColor = C[i]; }); draw(); Score.ok('rh' + i); Snd.right(); cheer(b[j]); if (Object.keys(done).length === 5) { Snd.win(); App.ready(true); } } else { Score.bad('rh' + i); shake(x); shake(z); draw(); }
  }
  [...a, ...b].forEach(x => {
    tap(x, () => { if (x.classList.contains('done')) return; if (sel && (sel.dataset.a === undefined) !== (x.dataset.a === undefined)) return join(sel, x); pick(sel === x ? null : x); Snd.tap(); });
    const side = x.dataset.a !== undefined, at = t => { const list = side ? b : a, X = side ? 910 : 250; const j = list.findIndex((q, n) => t.x > X - 30 && t.x < X + 470 && t.y > y(n) - 12 && t.y < y(n) + 134); return j >= 0 && !list[j].classList.contains('done') ? list[j] : null; };
    drag(x, { start() { if (!x.classList.contains('done')) pick(x); }, move(t) { if (!x.classList.contains('done')) draw([side ? 690 : 910, y(+(x.dataset.a ?? x.dataset.b)) + 61, t.x, t.y]); }, end(t) { if (x.classList.contains('done')) return; const z = at(t); draw(); if (z) join(x, z); else pick(null); }, cancel() { draw(); pick(null); } });
  });
  return { el, enter() { Paint.show('bg_dawn', { alive: false }); App.ready(Object.keys(done).length === 5); }, reset() { done = {}; [...a, ...b].forEach(q => { q.classList.remove('done', 'sel'); q.style.background = q.style.borderColor = ''; }); sel = null; draw(); } };
});

/* 9. the right verb */
SLIDES.push(() => {
  const P = [{ n: 8, w: ['make', 'pour', 'teach', 'turn'], a: ['make', 'teach', 'turn', 'pour'] }, { n: 12, w: ['meet', 'ride', 'travel', 'visit'], a: ['visit', 'meet', 'travel', 'ride'] }];
  let p = 0, act = 0; const got = [{}, {}];
  const el = html(`<section class="slide"><div class="card vb"></div><div class="tiles"></div></section>`), box = $('.vb', el), tiles = $('.tiles', el);
  const full = () => Object.keys(got[p]).length === 4;
  function look(quiet) { const id = art(LINES[P[p].n + act].pic); Paint.show(id, { alive: !quiet, side: 1 }); }
  function build() {
    const Q = P[p]; act = [0, 1, 2, 3].find(i => !got[p][i]) ?? 3;
    box.innerHTML = `<header><h2>Put in the verbs</h2><div class="pages"><i class="${p ? '' : 'on'}"></i><i class="${p ? 'on' : ''}"></i></div></header>` + Q.a.map((w, i) => { const [x, z] = LINES[Q.n + i].en.split(' ' + w + ' '); return `<div class="vl"><span>${x} </span><button class="gap ${got[p][i] ? 'fill' : i === act ? 'act' : ''}" data-g="${i}">${got[p][i] || ''}</button><span> ${z}</span></div>`; }).join('');
    tiles.innerHTML = Q.w.map(w => `<button class="tile ${Object.values(got[p]).includes(w) ? 'used' : ''}" data-w="${w}">${w}</button>`).join('');
    const gaps = $$('.gap', box); gaps.forEach((g, i) => tap(g, () => { if (got[p][i]) return; act = i; gaps.forEach((q, j) => q.classList.toggle('act', j === i && !got[p][j])); look(true); Snd.tap(); }));
    $$('.tile', tiles).forEach(t => {
      const w = t.dataset.w; tap(t, () => put(t, w, act));
      drag(t, { start() { t.classList.add('lift'); }, move(m) { t.style.translate = `${m.x - m.x0}px ${m.y - m.y0}px`; const g = over(m); gaps.forEach((q, j) => q.classList.toggle('act', !got[p][j] && (g < 0 ? j === act : j === g))); }, end(m) { const g = over(m); t.classList.remove('lift'); if (g >= 0) put(t, w, g); else home(t); }, cancel() { t.classList.remove('lift'); home(t); } });
    });
    const over = m => { const s = App.k; let best = -1; gaps.forEach((g, j) => { if (got[p][j]) return; const r = g.getBoundingClientRect(), [x, y] = App.toClient(m.x, m.y); if (x > r.left - 60 * s && x < r.right + 60 * s && y > r.top - 26 * s && y < r.bottom + 26 * s) best = j; }); return best; };
    const home = t => { t.style.transition = 'translate .3s'; t.style.translate = '0 0'; setTimeout(() => t.style.transition = '', 320); };
    function put(t, w, i) {
      const key = 'vb' + p + i; if (got[p][i]) return home(t); act = i;
      if (P[p].a[i] !== w) { Score.bad(key); home(t); shake(t); shake(gaps[i]); look(true); return; }
      got[p][i] = w; Score.ok(key); Snd.right(); look(false); build(); cheer($$('.gap', box)[i]); if (full()) { act = i; App.ready(true); Snd.win(); }
    }
    fillPics(el);
  }
  return { el, poke: true, enter(back) { p = back ? 1 : 0; build(); look(!full()); App.ready(full()); }, next() { if (p === 0) { p = 1; build(); look(!full()); App.ready(full()); return true; } }, prev() { if (p === 1) { p = 0; build(); look(!full()); App.ready(full()); return true; } }, reset() { got[0] = {}; got[1] = {}; p = 0; } };
});

/* 10. learn by heart */
SLIDES.push(() => {
  let v = 0, lv = 0; const NAMES = ['All words', 'Key words', 'First letters', 'Only pictures'];
  const el = html(`<section class="slide"><div class="card heart"><h2>Learn by heart</h2>${disc('small', 'Слушать')}<div class="tabs">${[1, 2, 3, 4, 5].map(i => `<button>${i}</button>`).join('')}<button>All</button></div><div class="hl"></div><div class="levels">${NAMES.map(n => `<button class="btn">${n}</button>`).join('')}</div></div></section>`);
  const ds = $('.disc', el); tap(ds, () => App.play());
  const hear = e => { const l = LINES[+e.dataset.l]; App.stop(); $$('.en', box).forEach(x => mark(x, -1)); App.solo(async alive => { if (await Voice.say(l.id, l.en, k => mark(e, k))) { await App.pause(.4); if (alive()) mark(e, -1); } }); };
  const tabs = $$('.tabs button', el), lev = $$('.levels .btn', el), box = $('.hl', el);
  const word = (w, l, i) => { if (lv === 0) return `<span class="w">${w}</span>`; if (lv === 2) { const m = w.match(/^([^A-Za-z]*[A-Za-z])(.*)$/); return `<span class="w let">${m[1]}<u>${m[2]}</u></span>`; } if (lv === 1 && !KEY[l.i].includes(w)) return `<span class="w">${w}</span>`; return `<span class="w hid">${w}</span>`; };
  function build() {
    const all = v === 5, L = all ? LINES : LINES.slice(v * 4, v * 4 + 4), pics = !all && L.every(l => has(l.pic)); if (lv === 3 && !pics) lv = 2;
    tabs.forEach((t, i) => t.classList.toggle('sel', i === v)); lev.forEach((t, i) => { t.classList.toggle('sel', i === lv); t.hidden = i === 3 && !pics; }); $('.levels', el).style.gridTemplateColumns = `repeat(${pics ? 4 : 3},1fr)`;
    const en = l => `<span class="en" data-l="${l.i}">${l.en.split(' ').map((w, i) => word(w, l, i)).join(' ')}</span>`;
    box.className = 'hl' + (all ? ' all' : ''); box.innerHTML = all ? [0, 1, 2, 3, 4].map(s => `<div class="st">${L.slice(s * 4, s * 4 + 4).map(en).join('')}</div>`).join('') : L.map(l => `<div class="hr">${thumb(l.pic)}${en(l)}</div>`).join('');
    // tap: a hidden word opens; tap again and it hides
    $$('.w.hid,.w.let', box).forEach(w => tap(w, () => { if (w.classList.contains('hid') || w.dataset.h) { w.classList.toggle('hid'); w.dataset.h = 1; } else { w.classList.toggle('let'); w.classList.toggle('open'); } Snd.tap(); }));
    if (lv === 0) $$('.en', box).forEach(e => tap(e, () => hear(e)));
    // the picture opens the whole line and reads it; tap again and it hides
    $$('.pic', box).forEach((pc, i) => tap(pc, () => { if (lv === 0) return hear($('.en', pc.parentNode)); const ws = $$('.w', pc.parentNode), shut = ws.some(w => w.classList.contains('hid') || w.classList.contains('let')); ws.forEach(w => { if (lv === 2) { w.classList.toggle('let', !shut); w.classList.toggle('open', shut); } else if (w._tap) { w.classList.toggle('hid', !shut); w.dataset.h = 1; } }); if (shut) hear($('.en', pc.parentNode)); else { App.stop(); Snd.tap(); } }));
    fillPics(box);
  }
  tabs.forEach((t, i) => tap(t, () => { App.stop(); v = i; build(); Snd.tap(); })); lev.forEach((t, i) => tap(t, () => { App.stop(); lv = i; build(); Snd.tap(); }));
  return { el, onplay(on) { ds.classList.toggle('playing', on); }, enter() { build(); Paint.show('bg_warm', { alive: false }); }, async play(alive) { const E = $$('.en', box); E.forEach(e => mark(e, -1)); for (const e of E) { const l = LINES[+e.dataset.l]; if (!await Voice.say(l.id, l.en, k => mark(e, k))) return; await App.pause(.7); if (!alive()) return; mark(e, -1); } } };
});

/* 11. the whole poem: a film */
SLIDES.push(() => {
  let k = 0; const el = html(`<section class="slide film"><button class="big" aria-label="Смотреть"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></button><div class="card strip"><span class="en"></span></div></section>`), en = $('.strip .en', el), big = $('.big', el);
  function show(i) { k = i; const l = LINES[i]; en.innerHTML = spans(l.en); Paint.show(art(l.pic), { d: 1.15 }); if (LINES[i + 1]) Paint.preload(art(LINES[i + 1].pic)); App.ready(i === 19); }
  tap(big, () => App.play());
  return { el, poke: true, enter() { show(0); big.classList.remove('off'); }, onplay(on) { big.classList.toggle('off', on); }, next() { if (App.playing) { App.stop(); return true; } },
    async play(alive) { if (k === 19) show(0); for (let i = k; i < 20; i++) { if (i !== k) show(i); await App.pause(i % 4 ? .5 : .8); if (!alive()) return; const l = LINES[i]; if (!await Voice.say(l.id, l.en, w => mark(en, w))) return; await App.pause(i % 4 === 3 ? .8 : .4); if (!alive()) return; mark(en, -1); } } };
});

/* 12. I will → I’ll; make / keep / break a promise */
SLIDES.push(() => {
  const X = [['learn to fly.', 'fly'], ['walk through walls.', 'walls'], ['become a kangaroo.', 'kangaroo']]; let k = 0, short = [0, 0, 0];
  const eq = () => `<span>I</span><span class="sp sp1"></span><span class="ap">’</span><span class="wl"><span class="wi">wi</span>ll</span>`;
  const el = html(`<section class="slide"><div class="card eq f"></div><div class="card ex">${X.map(x => `<div class="row"><b>I will</b> ${x[0]}</div>`).join('')}</div></section>`), top = $('.eq', el), rows = $$('.row', el);
  top.innerHTML = eq();
  const paint = () => { top.classList.toggle('short', !!short[k]); rows.forEach((r, i) => { r.classList.toggle('act', i === k); r.firstElementChild.textContent = short[i] ? 'I’ll' : 'I will'; }); App.ready(short.every(Boolean)); };
  const flip = () => { short[k] = short[k] ? 0 : 1; paint(); Snd[short[k] ? 'right' : 'tap'](); };
  tap(top, flip); rows.forEach((r, i) => tap(r, () => { if (i === k) return flip(); k = i; Paint.show(X[k][1], { side: 1 }); paint(); Snd.tap(); }));
  return { el, poke: true, enter() { k = 0; short = [0, 0, 0]; Paint.show(X[0][1], { side: 1 }); paint(); } };
});
SLIDES.push(() => {
  const T = [['make', 'You say: “I’ll do it!”', 'дать обещание', 'p_make'], ['keep', 'You do it.', 'сдержать обещание', 'p_keep'], ['break', 'You don’t do it.', 'нарушить обещание', 'p_break']];
  const el = html(`<section class="slide"><h2 class="title pap">A New Year’s promise</h2><div class="trio">${T.map(t => `<div class="card pc ${has(t[3]) ? '' : 'nopic'}">${thumb(t[3])}<h3><b>${t[0]}</b> a promise</h3><p>${t[1]}</p><div class="ru">${t[2]}</div>${trBtn}</div>`).join('')}</div></section>`);
  const C = $$('.pc', el); C.forEach(c => { const f = () => { c.classList.toggle('tr'); Snd.tap(); }; tap($('.tr-b', c), f); });
  return { el, enter() { C.forEach(c => c.classList.remove('tr')); fillPics(el); Paint.show('bg_dawn', { alive: false }); } };
});

/* 13. a real promise or only a poem? */
SLIDES.push(() => {
  const Q = [['r_mum', 'help my mum', 0], ['invisible', 'turn invisible', 1], ['r_book', 'read more books', 0], ['walls', 'walk through walls', 1], ['r_swim', 'learn to swim', 0], ['waterfall', 'surf waterfalls', 1], ['r_tidy', 'tidy my room', 0], ['kangaroo', 'become a kangaroo', 1]];
  let k = 0, lock = false;
  const el = html(`<section class="slide"><div class="card bask" style="left:52px;color:#33706b;background:#eef5f0;border-color:#5d938d"><h3>A real promise</h3><div class="got"></div></div><div class="card bask" style="right:52px;color:#8a4a62;background:#fbf0f1;border-color:#b57688"><h3>Only in a poem</h3><div class="got"></div></div><div class="say card"><div class="big-pic"></div><div class="f"></div></div><div class="count pap"></div></section>`);
  const B = $$('.bask', el), say = $('.say', el), bp = $('.big-pic', el);
  function show() { const q = Q[k], end = !q; say.hidden = end; $('.count', el).textContent = end ? 'Well done!' : `${k + 1} / 8`; App.ready(end); if (end) return; say.classList.toggle('nopic', !has(q[0])); bp.innerHTML = thumb(q[0]); fillPics(bp); $('.f', say).textContent = 'I’ll ' + q[1] + '.'; say.style.translate = ''; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); }
  async function put(side) {
    if (lock || !Q[k]) return; const q = Q[k]; if (q[2] !== side) { Score.bad('rl' + k); say.style.transition = 'translate .3s'; say.style.translate = '0 0'; setTimeout(() => say.style.transition = '', 320); shake(say); shake(B[side]); return; }
    lock = true; Score.ok('rl' + k); Snd.right(); const g = $('.got', B[side]), t = html(has(q[0]) ? thumb(q[0]) : `<div class="wd">${q[1]}</div>`); g.appendChild(t); fillPics(g); cheer(t); k++; if (k === 8) Snd.win(); show(); lock = false;
  }
  const side = m => m.x < 430 ? 0 : m.x > 1170 ? 1 : -1;
  B.forEach((b, i) => tap(b, () => put(i)));
  drag(say, { start() { say.classList.add('lift'); say.style.zIndex = 9; }, move(m) { say.style.translate = `${m.x - m.x0}px ${m.y - m.y0}px`; const s = side(m); B.forEach((b, i) => b.classList.toggle('over', i === s)); }, end(m) { this.cancel(); const s = side(m); if (s >= 0) put(s); }, cancel() { say.classList.remove('lift'); B.forEach(b => b.classList.remove('over')); say.style.transition = 'translate .3s'; say.style.translate = '0 0'; setTimeout(() => say.style.transition = '', 320); } });
  return { el, enter() { Paint.show('bg_dusk', { alive: false }); show(); }, reset() { k = 0; $$('.got', el).forEach(g => g.innerHTML = ''); } };
});

/* 14. my promises */
SLIDES.push(() => {
  let pick = [], signed = false;
  const el = html(`<section class="slide"><h2 class="title pap">Choose 3 promises</h2><div class="opts">${REAL.map(r => `<div class="op ${has(r[0]) ? '' : 'nopic'}">${thumb(r[0])}<span>${r[1]}</span></div>`).join('')}</div><div class="card cert"><h2>This year I’ll…</h2><ol><li></li><li></li><li></li></ol><div class="nm">My name:</div><button class="stamp">I promise!</button></div></section>`);
  const O = $$('.op', el), li = $$('.cert li', el), st = $('.stamp', el);
  const paint = () => { O.forEach((o, i) => o.classList.toggle('sel', pick.includes(i))); li.forEach((l, i) => l.innerHTML = pick[i] === undefined ? `<em>${i + 1}</em>` : `<em>${i + 1}</em>${REAL[pick[i]][1]}`); st.classList.toggle('can', pick.length === 3); st.classList.toggle('done', signed); App.ready(signed); };
  O.forEach((o, i) => tap(o, () => { if (signed) return; const j = pick.indexOf(i); if (j >= 0) pick.splice(j, 1); else if (pick.length < 3) pick.push(i); else return shake(o); Snd.tap(); paint(); }));
  tap(st, () => { if (pick.length < 3 || signed) return; signed = true; paint(); Snd.win(); cheer(st, 40); });
  return { el, enter() { fillPics(el); Paint.show('bg_day', { alive: false }); paint(); }, reset() { pick = []; signed = false; } };
});

/* 15. finish */
SLIDES.push(() => {
  const el = html(`<section class="slide"><div class="card fin"><h1>Happy<br>New Year!</h1><div class="score"><svg viewBox="0 0 24 24"><path fill="#d9a441" d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.300l-5.200-5 7.100-.9z"/></svg><span></span></div><p>Keep your promises!</p><button class="btn again">Play again</button></div></section>`);
  tap($('.again', el), () => { Score.reset(); App.reset(); App.go(0); });
  return { el, poke: true, last: true, enter() { $('.score span', el).textContent = `${Score.got.size} / ${Score.max}`; Paint.show(art('party'), { force: true, side: 1 }); Snd.win(); } };
});

/* ================================================================ the shell */
const App = (() => {
  let S = [], n = -1, W = 0, H = 0, k = 1, ox = 0, oy = 0, playTok = 0, playing = false; const stage = $('#stage'), ink = $('#ink'), ic = ink.getContext('2d'); let ks = 1;
  const slide = i => { if (!S[i]) { S[i] = SLIDES[i](); stage.appendChild(S[i].el); } return S[i]; };
  function layout() { W = innerWidth; H = innerHeight; const bar = $('#bar').offsetHeight; k = Math.min(W / 1600, (H - bar) / 1000); ox = (W - 1600 * k) / 2; oy = (H - bar - 1000 * k) / 2; stage.style.transform = `translate(${ox}px,${oy}px) scale(${k})`; ks = Math.min(devicePixelRatio || 1, 2); ink.width = W * ks; ink.height = H * ks; ink.style.width = W + 'px'; ink.style.height = H + 'px'; Paint.size(W, H, bar, { k, ox, oy }); redraw(); }
  function redraw() { ic.setTransform(ks, 0, 0, ks, 0, 0); ic.clearRect(0, 0, W, H); ic.lineCap = ic.lineJoin = 'round'; ic.strokeStyle = ic.fillStyle = '#c0392f'; ic.lineWidth = Math.max(3, 6.5 * k); Input.strokes.forEach(s => { const p = s.p.map(q => [ox + q[0] * k, oy + q[1] * k]); ic.beginPath(); if (p.length < 2) { ic.arc(p[0][0], p[0][1], ic.lineWidth * .8, 0, TAU); ic.fill(); return; } ic.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) ic.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); ic.lineTo(...p[p.length - 1]); ic.stroke(); }); }
  const inkChanged = () => { $('#bErase').hidden = !Input.strokes.length; };
  function wipeInk() { Input.clear(); redraw(); inkChanged(); }
  const ready = v => $('#bNext').classList.toggle('ready', !!v);
  function stop() { playTok++; Voice.stop(); if (playing) { playing = false; const s = S[n]; if (s && s.onplay) s.onplay(false); } }
  async function play() { if (playing) return stop(); const s = S[n]; if (!s || !s.play) return; stop(); const me = ++playTok; playing = true; if (s.onplay) s.onplay(true); await s.play(() => me === playTok); if (me === playTok) stop(); }
  /* one line or one word: not a playing state, any other touch simply replaces it */
  function solo(job) { stop(); const me = ++playTok; job(() => me === playTok); }
  const pause = s => wait(s * 1000);
  function go(i, back) { if (i < 0 || i >= SLIDES.length || i === n) return; stop(); wipeInk(); const old = S[n], s = slide(i); if (old) { old.el.classList.remove('on'); if (old.leave) old.leave(); } n = i; ready(false); s.enter(back); s.el.classList.add('on'); if (s.ready === true) ready(true); $$('#dots i').forEach((d, j) => { d.className = j === n ? 'now' : j < n ? 'was' : ''; }); $('#bNext').hidden = !!s.last; $('#bBack').style.visibility = n ? '' : 'hidden'; if (SLIDES[i + 1]) setTimeout(() => slide(i + 1), 500); }
  const next = () => { const s = S[n]; if (s.next && s.next()) { wipeInk(); return; } go(n + 1); }, prev = () => { const s = S[n]; if (s.prev && s.prev()) { wipeInk(); return; } go(n - 1, true); };
  function start() {
    $('#dots').innerHTML = SLIDES.map(() => '<i></i>').join(''); $('#bErase').hidden = true;
    if (!Paint.init($('#cv'), $('#fx'))) document.body.classList.add('nogl');
    tap($('#bNext'), () => { Snd.tap(); next(); }); tap($('#bBack'), () => { Snd.tap(); prev(); }); tap($('#bErase'), wipeInk);
    tap($('#bPen'), () => { Input.penOn = !Input.penOn; $('#bPen').classList.toggle('sel', Input.penOn); }); $$('#dots i').forEach((d, i) => tap(d, () => go(i)));
    Input.init({ toStage: (x, y) => [(x - ox) / k, (y - oy) / k], redraw, inkChanged, wake: Snd.wake, sceneDown() {}, sceneMove() {}, sceneUp(p) { if (p && playing) return stop(); if (p && S[n] && S[n].scene && p[0] > 780) { S[n].scene(); Paint.poke(ox + p[0] * k, oy + p[1] * k); return; } if (p && S[n] && (S[n].poke || !n)) { Paint.poke(ox + p[0] * k, oy + p[1] * k); Snd.tap(); } } });
    addEventListener('resize', layout); addEventListener('keydown', e => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); if (e.key === ' ') { e.preventDefault(); play(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }); layout(); go(0);
  }
  return { start, go, next, prev, play, solo, stop, pause, ready, layout, get playing() { return playing; }, get n() { return n; }, get k() { return k; }, toClient: (x, y) => [ox + x * k, oy + y * k], reset() { S.forEach(s => s && s.reset && s.reset()); }, get slide() { return S[n]; } };
})();
if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, wait(1500)]).then(App.start); else App.start();
