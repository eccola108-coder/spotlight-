const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)'), main = $('#main'), row = $('#row'), next = $('#next');
const N = STEPS.length, FLOWERS = 1, NOTE = 4, TILL = 5, ACT = N + 1, LAST = ACT;
let page = -1, ru = false, picks, role = null, open = new Set(), acted = new Set(), at = 0, hold = false, party = false;
const start = () => { picks = STEPS.map(() => null); acted = new Set(); role = null; }, all = () => picks.every(p => p !== null);
const priced = (s, dots = '…') => s.replace('#', picks[FLOWERS] === null ? dots : PRICE[picks[FLOWERS]]), ask = i => STEPS[i].ask.map(s => priced(s)), ans = i => picks[i] === null ? null : STEPS[i].ans[picks[i]];
const askId = i => i !== TILL ? 'a' + i : picks[FLOWERS] === null ? '' : `a${TILL}_${picks[FLOWERS]}`, ansId = i => `r${i}_${picks[i]}`;   // the names of the recordings
const script = () => [...STEPS.flatMap((s, i) => [{ who: 'SA', t: ask(i), id: askId(i), i }, { who: 'L', t: ans(i), id: ansId(i), i }]), { who: 'SA', t: BYE, id: 'bye', i: N - 1 }];
const EAR = `<i class="ear"><svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg></i>`, OK = `<i class="tick"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.3 4.3 8.7-9.3"/></svg></i>`, NAMES = { L: ['Lily', 'Лили'], SA: ['Shop assistant', 'продавец'] };
const two = ([en, r]) => `<span class="two"><span class="en">${en}</span><span class="ru" lang="ru">${r}</span></span>`, face = w => `<i class="face ${w}" role="img" aria-label="${NAMES[w][0]}"></i>`;
const said = (t, id) => id ? `<button class="put" data-t data-say="${id}">${two(t)}${EAR}</button>` : `<span class="put">${two(t)}</span>`;
const framed = (p, alt, more = '') => `<div class="frame"><figure class="photo" role="img" aria-label="${alt}" style="background-image:var(--p-${p})">${more}</figure></div>`;
const icon = i => i === FLOWERS && picks[i] !== null ? 'b' + picks[i] : i < N ? STEPS[i].pic : 'l';

row.innerHTML = [...STEPS.map(s => s.t), 'Act out the dialogue'].map((t, i) => `<button data-t data-go="${i + 1}" aria-label="${t}"><i></i></button>`).join('');
const marks = () => $$('button', row).forEach((b, i) => { const ok = i < N ? picks[i] !== null : acted.size > 0; b.classList.toggle('now', i + 1 === page); b.classList.toggle('done', ok); b.classList.toggle('ok', ok); b.firstChild.style.backgroundImage = `var(--p-${icon(i)})`; });
const ready = v => next.classList.toggle('ring', !!v), rus = v => { ru = v; document.body.classList.toggle('rus', v); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); };
const rise = (e, dy = 12, ms = 380) => calm.matches || !e || e.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.25,1)' });
const shake = b => { if (!b) return; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); };

/* the cover */
const cover = () => { main.className = 'cover'; main.innerHTML = `<div class="hello"><p class="tag">Exercise 4</p><h1>Flowers<br>for Mum</h1><div class="swap"><p class="task">It’s Mother’s Day and you want to order some flowers for your mother. Work in pairs. Take roles and act out the dialogue between you and the shop assistant. Use the sentences in Ex. 2.</p><p class="task ru" lang="ru">Сегодня День матери, и вы хотите заказать цветы для мамы. Работайте в парах. Распределите роли и разыграйте диалог с продавцом. Используйте предложения из упражнения 2.</p></div></div>${framed('lily', 'Lily is calling a flower shop')}`; };

/* one step of the call: the shop assistant asks, a ready answer goes into the empty place */
function step(i) {
  const s = STEPS[i], flowers = i === FLOWERS, card = (a, k) => `<button class="ready" data-t data-k="${k}">${flowers ? `<i class="pic" role="img" aria-label="${BUNCH[k]}" style="background-image:var(--p-b${k})"><b>£${PRICE[k]}</b></i>` : ''}<span><span class="en">${a[0]}</span><span class="ru" lang="ru">${a[1]}</span></span></button>`, cards = `<div class="answers">${s.ans.map(card).join('')}</div>`;
  main.className = 'call' + (flowers ? ' flowers' : ''); main.innerHTML = `${flowers ? cards : framed(s.pic, s.alt, '<b class="over"></b>')}<div class="say"><h2>${two([s.t, s.ru])}</h2><div class="turnto SA">${face('SA')}<p class="bubble full">${said(ask(i), askId(i))}</p></div><div class="turnto L"><p class="bubble mine"></p>${face('L')}</div>${flowers ? '' : cards}</div>`; dress(i);
}
function dress(i) {      // the answer stands in the dialogue, its card is empty; the picture shows what was ordered
  const a = ans(i); $('.mine').innerHTML = a ? said(a, ansId(i)) : '<i class="gap"></i><i class="gap short"></i>'; $('.mine').classList.toggle('full', !!a); $$('.ready').forEach((b, k) => b.classList.toggle('used', k === picks[i])); ready(!!a); marks();
  const over = $('.over'), own = i === NOTE && picks[i] === 0; if (!over) return; over.className = 'over' + (i === NOTE ? ' note' : i === TILL ? ' price' : ''); over.innerHTML = i === NOTE && a && !own ? `${CARD[picks[i]]}<br>Love, Lily` : i === TILL ? priced('£#', '') : '';
  if (i === NOTE) { const p = $('.photo'); p.style.backgroundImage = `var(--p-${own ? 'lily' : 'card'})`; p.setAttribute('aria-label', own ? 'Lily and the card she has ready' : STEPS[i].alt); }
}
function put(b) { const i = page - 1, k = +b.dataset.k; Voice.quiet(); if (picks[i] === k) { picks[i] = null; Snd.tap(); return dress(i); } const from = b.getBoundingClientRect(); picks[i] = k; dress(i); fly(from, $('.mine .put')); all() ? Snd.good() : Snd.tap(); }
function fly(a, to) { if (calm.matches || !to) return; const b = to.getBoundingClientRect(); to.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px)`, opacity: .85 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,.75,.25,1)' }); }

/* the whole dialogue: every line sounds when tapped. The pupil takes a role, the lines of this role are covered; ▶ reads the partner’s lines and waits at the pupil’s own */
function act() {
  main.className = 'act'; main.innerHTML = `<div class="talk"></div><h2>${two(['Take roles and act out the dialogue', 'Разыграйте диалог по ролям'])}</h2><div class="pair">${['L', 'SA'].map(w => `<button class="who" data-t data-role="${w}">${face(w)}${OK}<span class="name">${two(NAMES[w])}</span></button>`).join('')}</div>`; talk();
}
const mine = (l, n) => l.who === role && !open.has(n);
function talk() {
  $('.talk').innerHTML = script().map((l, n) => `<button class="turn ${l.who}" data-t data-line="${n}">${face(l.who)}${l.t ? two(l.t) : '<i class="gap"></i>'}</button>`).join(''); paint();
}
function paint() {
  script().forEach((l, n) => { const e = $(`.turn[data-line="${n}"]`), c = mine(l, n); e.classList.toggle('my', l.who === role); e.classList.toggle('open', l.who === role && !c); if (l.t) $('.en', e).innerHTML = c ? l.t[0].replace(/^(\S+)(.*)$/, '$1<span class="hid">$2</span>') : l.t[0]; });
  $$('.who').forEach(w => { w.classList.toggle('sel', w.dataset.role === role); w.classList.toggle('good', acted.has(w.dataset.role)); }); ready(acted.size); marks();
}
const missing = () => { Snd.bad(); $$('.turn .gap').forEach(g => shake(g.parentNode)); }, lit = n => $$('.turn').forEach((e, k) => e.classList.toggle('now', k === n)), playing = () => document.body.classList.toggle('playing', Voice.talking), call = v => $('#play').classList.toggle('ring', v);
const still = () => { Voice.quiet(); Voice.reset(); playing(); at = 0; hold = party = false; }, cheer = () => { Snd.done(); burst(34); };
function take(w) { if (!all()) return missing(); Snd.tap(); still(); role = role === w ? null : w; open = new Set(); paint(); lit(-1); call(true); if (role === 'SA') run(0); }
function run(n) {
  const l = script()[n]; if (!l) { at = 0; lit(-1); playing(); if (party) cheer(); party = false; return; } at = n; lit(n);
  if (l.who === role) { hold = true; playing(); return call(true); } Voice.talk(l.id, ok => page === ACT && (ok ? run(n + 1) : playing())); playing();
}
function play() { if (!all()) return missing(); if (Voice.talking) { Voice.pause(); return playing(); } call(false); if (!hold) return run(at); hold = false; party = show(at); run(at + 1); }
function show(n) { open.add(n); const done = !acted.has(role) && script().every((q, k) => q.who !== role || open.has(k)); if (done) acted.add(role); paint(); return done; }
function line(n) {
  const l = script()[n]; if (!l.t) { Snd.tap(); return go(l.i + 1); } if (!l.id) return missing(); const done = mine(l, n) && show(n); Voice.pause(); playing(); if (!hold) lit(-1); Voice.play(l.id, $(`.turn[data-line="${n}"]`), () => done && page === ACT && cheer());
}

function go(n) {
  n = Math.max(0, Math.min(LAST, n)); if (n === page) return; const from = page; page = n; still(); Input.fresh(); rus(false); role = null; open = new Set(); document.body.dataset.page = n; history.replaceState(null, '', '#page-' + n);
  row.hidden = !n; $('#play').hidden = n !== ACT; call(n === ACT && all()); $('#back').disabled = !n; $('span', next).textContent = !n ? 'Start' : n === LAST ? 'Again' : 'Next'; ready(!n);
  if (!n) cover(); else if (n <= N) step(n - 1); else act(); marks(); if (from >= 0) rise(n && n <= N ? $('.say') : main.firstElementChild);
}
document.addEventListener('hit', e => {
  const b = e.target.closest('[data-t]'); if (!b) return; const d = b.dataset;
  if (b.id === 'pen') { Snd.tap(); Input.pen(!Input.penOn); b.classList.toggle('on', Input.penOn); return b.setAttribute('aria-pressed', Input.penOn); } if (b.id === 'wipe') { Snd.tap(); return Input.clear(); } if (b.id === 'play') return play();
  if (b.id === 'rus') { Snd.tap(); return rus(!ru); } if (b.id === 'back') { Snd.tap(); return go(page - 1); }
  if (b.id === 'next') { Snd.tap(); if (page === LAST) { start(); return go(0); } return go(page + 1); }
  if (d.go) { Snd.tap(); return go(+d.go); } if (d.k) return put(b); if (d.say) return Voice.play(d.say, b); if (d.role) return take(d.role); if (d.line) return line(+d.line);
});
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowRight: '#next', PageDown: '#next', ArrowLeft: '#back', PageUp: '#back' }[e.key]; if (k && !(k === '#next' && page === LAST)) { e.preventDefault(); $(k).dispatchEvent(new CustomEvent('hit', { bubbles: true })); } });
// a few muted petals
const fx = $('#fx'), fg = fx.getContext('2d'); let bits = [], turning = 0;
function petals() { turning = 0; fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fx.width, fx.height); bits = bits.filter(b => b.y < innerHeight + 20); for (const b of bits) { b.x += b.vx + Math.sin(b.y / 46 + b.r) * .7; b.y += b.vy; b.r += .025; fg.setTransform(1, 0, 0, 1, b.x, b.y); fg.rotate(b.r); fg.scale(1, .55 + .4 * Math.sin(b.r * 2.3)); fg.fillStyle = b.c; fg.beginPath(); fg.ellipse(0, 0, b.w, b.w * .62, 0, 0, 7); fg.fill(); } if (bits.length) turning = requestAnimationFrame(petals); }
function burst(n) { if (calm.matches) return; fx.width = innerWidth; fx.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.08 + .84 * Math.random()), y: -20 - Math.random() * 190, vx: (Math.random() - .5) * .9, vy: 1.5 + Math.random() * 1.5, r: Math.random() * 6, w: 6 + Math.random() * 5, c: ['#c9707a', '#dc9aa3', '#b9525f', '#ecc3c4', '#a9bf9f'][i % 5] }); if (!turning) turning = requestAnimationFrame(petals); }
start(); const hash = () => { const m = /^#page-(\d)$/.exec(location.hash); return m ? +m[1] : 0; }; addEventListener('hashchange', () => go(hash())); go(hash());
