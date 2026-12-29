const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)'), main = $('#main'), row = $('#row'), next = $('#next');
const N = ROWS.length, REP = N + 1, LAST = REP + PAIRS.length;      // pages: 0 cover, 1–7 the rows, 8 repeat, 9–12 what the words mean
const twins = i => [0, 1, 2].filter(k => k !== ROWS[i].odd), at = p => PAIRS[p].flatMap(i => twins(i).map(k => ROWS[i].w[k][0])), home = w => ROWS.findIndex(r => r.w.some(q => q[0] === w)), ipaOf = w => ROWS[home(w)].w.find(q => q[0] === w)[1];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let page = -1, ru = false, found, said, put, order, list = null, timer = 0;
const start = () => { found = new Set(); said = new Set(); put = new Set(); order = PAIRS.map((p, k) => { let o; do o = mix(at(k)); while (o.length > 2 && home(o[0]) === home(o[1])); return o; }); };      // the pictures are mixed anew each time
const solved = p => p <= N ? found.has(p - 1) : p === REP ? said.size === N * 3 : at(p - REP - 1).every(w => put.has(w));

const EAR = `<i class="ear"><svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg></i>`, OK = `<i class="tick"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.3 4.3 8.7-9.3"/></svg></i>`, MIC = `<i class="mic"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></i>`;
const two = ([en, r]) => `<span class="two"><span class="en">${en}</span><span class="ru" lang="ru">${r}</span></span>`, ipa = s => `<span class="ipa">/${s}/</span>`, signs = s => s.replace(/\/([^/]+)\//g, (_, t) => ipa(t));
const lily = '<div class="frame"><figure class="photo" role="img" aria-label="Lily in the sound studio" style="background-image:var(--p-lily)"></figure></div>';

row.innerHTML = Array.from({ length: LAST }, (_, i) => `<button data-t data-go="${i + 1}" aria-label="${i < N ? 'Row ' + (i + 1) : i === N ? 'Listen again and repeat' : 'What do the words mean? ' + (i - N)}">${i < N ? `<i class="disc">${i + 1}</i>` : `<i class="pict" style="background-image:var(--p-${i === N ? 'phones' : ['brake', 'hear', 'meet', 'sun'][i - REP]})"></i>`}</button>`).join('');
const marks = () => $$('button', row).forEach((b, i) => { const ok = solved(i + 1); b.classList.toggle('now', i + 1 === page); b.classList.toggle('done', ok); b.classList.toggle('ok', ok); });
// the sentences open with their Russian; after a few seconds it fades, RU brings it back
let glimpse = 0; const unpeek = () => { clearTimeout(glimpse); document.body.classList.remove('peek'); }, peek = ms => { unpeek(); document.body.classList.add('peek'); glimpse = setTimeout(unpeek, ms); };
const ready = v => next.classList.toggle('ring', !!v), rus = v => { unpeek(); ru = v; document.body.classList.toggle('rus', v); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); };
const rise = (e, dy = 12, ms = 380) => calm.matches || !e || e.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.25,1)' });
const wrong = b => { Snd.bad(); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 700); };

/* the sound: one word, or a list of words with pauses. While a word is heard its record turns and its Russian rises; the Russian stays a moment longer, then fades */
const tell = e => { if (!e) return; clearTimeout(e.tell); e.tell = 0; e.classList.add('told'); }, untell = () => $$('.told').forEach(e => { if (!e.tell) e.tell = setTimeout(() => { e.tell = 0; e.classList.remove('told'); }, 1800); });
const TURN = 1700, spin = e => { const l = e && $('.label', e); if (!l || calm.matches) return; l.turn && l.turn.cancel(); l.turn = l.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: TURN, iterations: Infinity }); };
const rest = () => { untell(); $$('.label').forEach(l => { if (!l.turn) return; const d = l.turn.currentTime % TURN / TURN * 360; l.turn.cancel(); l.turn = null; l.animate([{ transform: `rotate(${d}deg)` }, { transform: 'rotate(360deg)' }], { duration: 420 + (360 - d) * 2.6, easing: 'cubic-bezier(.2,.7,.35,1)' }); }); };
const speak = (w, e, end) => { rest(); spin(e); tell(e); Voice.play(w, e, ok => { rest(); end && end(ok); }); };
const still = () => { clearTimeout(timer); Voice.quiet(); rest(); $$('.echo').forEach(e => e.classList.remove('echo')); }, bar = () => document.body.classList.toggle('playing', !!list && list.on), silence = () => { still(); list = null; $$('.line.now').forEach(e => e.classList.remove('now')); bar(); };
const one = (w, e) => { silence(); speak(w, e, ok => ok && page === REP && say(w)); };
const say = w => { if (said.has(w)) return; said.add(w); if (solved(REP)) { ready(true); marks(); } };
function run() {      // [word, its place, the pause after it, is the pause for the pupil’s own voice]
  const s = list, c = s.of[s.n]; if (!c) return silence(); const [w, e, wait, own] = c; s.on = true; bar(); $$('.line').forEach(l => l.classList.toggle('now', l.contains(e)));
  speak(w, e, ok => { if (list !== s) return; if (!ok) { s.on = false; return bar(); } own && e.classList.add('echo'); timer = setTimeout(() => { e.classList.remove('echo'); if (own) say(w); s.n++; run(); }, wait); });
}
const play = of => { silence(); list = { of, n: 0, on: true }; run(); };
const words = i => ROWS[i].w.map(q => q[0]), place = w => $(`[data-w="${w}"]`), echo = i => words(i).map((w, k) => [w, place(w), k === 2 ? 1900 : 1500, true]);
function toggle() { if (list && list.on) { list.on = false; still(); return bar(); } if (list) return run(); play(page === REP ? ROWS.flatMap((_, i) => echo(i)) : words(page - 1).map(w => [w, place(w), 420, false])); }

/* the cover */
const cover = () => { main.className = 'cover'; main.innerHTML = `<div class="hello"><p class="tag">Exercise 5. Pronunciation</p><h1>Sound<br>Lab</h1><div class="swap"><p class="task">${TASK.a[0]}</p><p class="task ru" lang="ru">${TASK.a[1]}</p></div></div>${lily}`; };

/* a) which word does not sound the same as the others? */
function odd(i) {
  main.className = 'odd'; main.innerHTML = `<h2>${two(TASK.a)}</h2><div class="shelf">${ROWS[i].w.map(([w], k) => `<div class="col" data-w="${w}"><button class="rec" data-t data-say="${w}" aria-label="Listen to ${LETTERS[k]}"><i class="label"><b>${LETTERS[k]}</b></i>${EAR}</button><button class="word" data-t data-k="${k}"></button></div>`).join('')}<div class="links"></div></div><p class="why ru" lang="ru"></p>`; dress(i);
}
function dress(i) {
  const ok = found.has(i), r = ROWS[i], [p, q] = twins(i); $$('.col').forEach((c, k) => { c.classList.toggle('lone', ok && k === r.odd); c.classList.toggle('twin', ok && k !== r.odd); $('.word', c).innerHTML = (ok && k === r.odd ? OK : '') + `<span class="both"><span class="en">${r.w[k][0]}</span><span class="ru tr" lang="ru">${r.w[k][2]}</span></span>`; });
  $('.links').innerHTML = ok ? `<div class="same" style="left:${(2 * p + 1) / 6 * 100}%;width:${(q - p) / 3 * 100}%"><button data-t data-both aria-label="Listen to the two words that sound the same">${ipa(r.w[p][1])}${EAR}</button></div><p class="alone" style="left:${r.odd / 3 * 100}%">${ipa(r.w[r.odd][1])}</p>` : ''; $('.why').innerHTML = ok ? signs(r.why) : ''; ready(ok); marks();
}
function choose(b, k) {
  const i = page - 1; if (found.has(i)) return one(ROWS[i].w[k][0], b.parentNode); if (k !== ROWS[i].odd) return wrong(b); found.add(i); dress(i); rise($('.same'), -14, 420); rise($('.alone'), -10, 420);
  if (found.size === N) { Snd.done(); burst(30); } else Snd.good();
}
const both = () => play(twins(page - 1).map(k => ROWS[page - 1].w[k][0]).map(w => [w, place(w), 380, false]));

/* listen again and repeat: the word is heard, then its place turns green and waits for the pupil */
function repeat() {
  main.className = 'rep'; main.innerHTML = `<h2>${two(TASK.again)}</h2>${lily}<div class="table">${ROWS.map((r, i) => `<div class="line"><button class="num" data-t data-line="${i}" aria-label="Listen to row ${i + 1}">${i + 1}</button>${r.w.map(([w, , t], k) => `<button class="cell${found.has(i) && k === r.odd ? ' lone' : ''}" data-t data-w="${w}" data-say="${w}"><b>${LETTERS[k]}</b><span class="both"><span class="en">${w}</span><span class="ru tr" lang="ru">${t}</span></span>${MIC}</button>`).join('')}</div>`).join('')}</div>`; ready(solved(REP));
}

/* b) what do the words that sound similar mean? A picture, a sentence, two words to choose from */
function mean(p) {
  main.className = 'mean' + (at(p).length < 3 ? ' duo' : ''); main.innerHTML = `<h2>${two(TASK.b)}</h2><div class="cards">${order[p].map(w => `<article class="card" data-w="${w}"><i class="pic" role="img" aria-label="Picture" style="background-image:var(--p-${w})"></i><div class="txt"><p class="sen"></p><div class="opts"></div></div></article>`).join('')}</div>`; order[p].forEach(fill); ready(solved(page));
}
function fill(w) {
  const c = place(w), ok = put.has(w), [en, r] = SAY[w], i = home(w); c.classList.toggle('good', ok);
  $('.sen', c).innerHTML = `<span class="en">${en.replace(/\S*#\S*/, t => `<span class="nb">${t.replace('#', `<b class="gap">${ok ? w : ''}</b>`)}</span>`)}</span><span class="ru tr" lang="ru">${r.replace(/\*(.+?)\*/, '<b>$1</b>')}</span>`;
  $('.opts', c).innerHTML = ok ? `<button class="opt full" data-t data-say="${w}"><b>${w}</b>${ipa(ipaOf(w))}${EAR}</button>` : twins(i).map(k => ROWS[i].w[k][0]).map(o => `<button class="opt" data-t data-o="${o}">${o}</button>`).join('');
}
function pick(b, o) {
  const w = b.closest('.card').dataset.w; if (o !== w) return wrong(b); put.add(w); fill(w); marks(); const ok = solved(page); ready(ok); const all = PAIRS.every((_, k) => solved(REP + 1 + k)); if (ok && all) { Snd.done(); burst(40); } else Snd.good(); const i = $('.pic', place(w)); calm.matches || i.animate([{ transform: 'none' }, { transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
}

function go(n) {
  n = Math.max(0, Math.min(LAST, n)); if (n === page) return; const from = page; page = n; silence(); Input.fresh(); rus(false); document.body.dataset.page = n; history.replaceState(null, '', '#page-' + n);
  row.hidden = !n; $('#play').hidden = !n || n > REP; $('#back').disabled = !n; $('span', next).textContent = !n ? 'Start' : n === LAST ? 'Again' : 'Next'; ready(!n);
  if (!n) cover(); else if (n <= N) odd(n - 1); else if (n === REP) repeat(); else mean(n - REP - 1); marks(); if (n > REP) peek(n === LAST ? 5000 : 8000); if (from >= 0) rise(n && n <= N ? $('.shelf') : n > REP ? $('.cards') : main.firstElementChild);
}
document.addEventListener('hit', e => {
  const b = e.target.closest('[data-t]'); if (!b) return; const d = b.dataset;
  if (b.id === 'pen') { Snd.tap(); Input.pen(!Input.penOn); b.classList.toggle('on', Input.penOn); return b.setAttribute('aria-pressed', Input.penOn); } if (b.id === 'wipe') { Snd.tap(); return Input.clear(); } if (b.id === 'play') return toggle();
  if (b.id === 'rus') { Snd.tap(); return rus(!ru); } if (b.id === 'back') { Snd.tap(); return go(page - 1); }
  if (b.id === 'next') { Snd.tap(); if (page === LAST) { start(); return go(0); } return go(page + 1); }
  if (d.go) { Snd.tap(); return go(+d.go); } if ('both' in d) return both(); if (d.k) return choose(b, +d.k); if (d.line) return play(echo(+d.line)); if (d.o) return pick(b, d.o); if (d.say) return one(d.say, b.matches('.rec') ? b.parentNode : b);
});
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowRight: '#next', PageDown: '#next', ArrowLeft: '#back', PageUp: '#back' }[e.key]; if (k && !(k === '#next' && page === LAST)) { e.preventDefault(); $(k).dispatchEvent(new CustomEvent('hit', { bubbles: true })); } });
// a few muted stars
const fx = $('#fx'), fg = fx.getContext('2d'); let bits = [], turning = 0;
const star = w => { fg.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? w * .48 : w; fg.lineTo(Math.cos(a) * q, Math.sin(a) * q); } fg.closePath(); fg.fill(); };
function fall() { turning = 0; fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fx.width, fx.height); bits = bits.filter(b => b.y < innerHeight + 20); for (const b of bits) { b.x += b.vx + Math.sin(b.y / 46 + b.r) * .6; b.y += b.vy; b.r += .022; fg.setTransform(1, 0, 0, 1, b.x, b.y); fg.rotate(b.r); fg.fillStyle = b.c; star(b.w); } if (bits.length) turning = requestAnimationFrame(fall); }
function burst(n) { if (calm.matches) return; fx.width = innerWidth; fx.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.08 + .84 * Math.random()), y: -20 - Math.random() * 190, vx: (Math.random() - .5) * .9, vy: 1.6 + Math.random() * 1.6, r: Math.random() * 6, w: 8 + Math.random() * 6, c: ['#ecc06a', '#b3a1e0', '#96a5d8', '#dc9fb0', '#a5cdb6'][i % 5] }); if (!turning) turning = requestAnimationFrame(fall); }
start(); const hash = () => { const m = /^#page-(\d+)$/.exec(location.hash); return m ? +m[1] : 0; }; addEventListener('hashchange', () => go(hash())); go(hash());
