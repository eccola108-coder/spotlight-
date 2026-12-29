const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)'), main = $('#main'), row = $('#row'), next = $('#next');
const FILL = 1, READ = 2, LAST = 5, PICS = [['florist', 'Listen and fill in the order form'], ['people', 'Read the dialogue and check'], ['van', 'The delivery'], ['card', 'The card'], ['roses', 'Ready for delivery']];
let page = -1, ru = false, vals, heard, now = 0, fixing = false, deck, picks, told = false, watch = 0, timer = 0;
const full = i => vals[i].every(v => v !== null), word = (i, s) => FIELDS[i].cards[vals[i][s]], good = i => full(i) && FIELDS[i].key.every((k, s) => word(i, s) === k), known = i => heard.has(FIELDS[i].line), right = i => known(i) && good(i), all = () => FIELDS.every((f, i) => right(i)), filled = () => FIELDS.every((f, i) => full(i));
const mixed = (a, ready) => { let q; do { q = a.map((v, i) => i); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } } while (a.length > 1 && q.every((v, i) => v === i) || ready && ready(q)); return q; };
const start = () => { vals = FIELDS.map(f => f.key.map(() => null)); heard = new Set(); deck = FIELDS.map(f => mixed(f.cards, f.key.length > 2 && (q => q.map(k => f.cards[k]).filter(w => f.key.includes(w)).join() === f.key.join()))); picks = ASKS.map(() => ({ out: new Set(), ok: false })); told = false; now = 0; };
const EAR = `<svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg>`, OK = `<i class="tick"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.3 4.3 8.7-9.3"/></svg></i>`;
const eared = s => s.replace(/(\S+)$/, `<b class="nb">$1<i class="ear">${EAR}</i></b>`), rusl = s => `<span class="ru" lang="ru">${s}</span>`, face = n => `<i class="face ${n % 2 ? 'SA' : 'C'}" role="img" aria-label="${n % 2 ? 'Shop assistant' : 'Customer'}"></i>`;
const framed = (p, alt) => `<div class="frame"><figure class="photo" role="img" aria-label="${alt}" style="background-image:var(--p-${p})"></figure></div>`;

row.innerHTML = PICS.map(([p, t], i) => `<button data-t data-go="${i + 1}" aria-label="${t}"><i style="background-image:var(--p-${p})"></i></button>`).join('');
const marks = () => $$('button', row).forEach((b, i) => { const ok = [filled(), all(), picks[0].ok, picks[1].ok, told][i]; b.classList.toggle('now', i + 1 === page); b.classList.toggle('done', ok); b.classList.toggle('ok', ok && i > 0 && i < 4); });
const ready = v => next.classList.toggle('ring', !!v), rus = v => { ru = v; document.body.classList.toggle('rus', v); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); };
const rise = (e, dy = 12, ms = 380) => calm.matches || !e || e.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.25,1)' });
const shake = b => { if (!b) return; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); };

/* the cover */
const cover = () => { main.className = 'cover'; main.innerHTML = `<div class="hello"><p class="tag">Exercise 3</p><h1>The flower order</h1><div class="swap"><p class="task">Listen again and fill in the order form. Read the dialogue and check.</p><p class="task ru" lang="ru">Послушайте ещё раз и заполните бланк заказа. Прочитайте диалог и проверьте.</p></div></div>${framed('florist', 'The shop assistant writes down an order')}`; };

/* the order form stays in its place; beside it there are first the cards with words, then the dialogue */
const lab = (t, r) => `<span class="lab"><span class="en">${t}</span><small lang="ru">${r}</small></span>`, title = (t, r) => `<span class="en">${t}</span>${rusl(r)}`;
const sheet = () => `<div class="sheet"><i class="tape"></i><div class="head"><b>Order form</b><span>Order Code: <b>F4052</b></span></div>${FIELDS.map((f, i) => `${i === 4 ? '<div class="fr fixed">' + lab('Postcode', 'Индекс') + '<span class="val">E1</span></div>' : ''}<div class="fr" role="group" aria-label="${f.t}" data-t data-f="${i}">${lab(f.t, f.ru)}<span class="val"></span>${OK}<button class="ear" data-t data-clip="${i}" aria-label="Listen: ${f.t}">${EAR}</button></div>`).join('')}</div>`;
function paper() {
  const read = page === READ; if (!$('.sheet')) { main.className = 'form'; main.innerHTML = `<h2></h2>${sheet()}<div class="side"></div>`; }
  $('h2').innerHTML = read ? title('Read the dialogue and check', 'Прочитайте диалог и проверьте') : title('Listen and fill in the order form', 'Послушайте и заполните бланк'); fixing = false; if (!read) now = Math.max(0, FIELDS.findIndex((f, i) => !full(i) || known(i) && !good(i))); lines(); beside(); done();
}
function lines() {      // the form as it is now
  FIELDS.forEach((f, i) => { const e = $(`.fr[data-f="${i}"]`), ok = right(i), no = known(i) && full(i) && !ok, act = i === now && (page === FILL || fixing) && !ok, empty = vals[i].indexOf(null); e.classList.toggle('act', act); e.classList.toggle('good', ok); e.classList.toggle('no', no); $('.val', e).innerHTML = f.key.map((k, s) => vals[i][s] === null ? `<i class="gap${act && s === empty ? ' here' : ''}" style="--n:${Math.max(3, k.length)}"></i>` : `<b class="w" ${ok ? '' : 'data-t'} data-w="${s}" data-of="${i}">${word(i, s)}</b>`).join(' '); });
}
function beside() {
  const side = $('.side'), read = page === READ && !fixing; main.classList.toggle('reads', read); Input.keep($('.sheet').getBoundingClientRect());
  if (read) { side.innerHTML = `<div class="talk">${TURNS.map((t, n) => `<button class="turn t${n}" data-t data-turn="${n}">${face(n)}<span><span class="en">${t.t.replace(/\[/g, '<mark>').replace(/\]/g, '</mark>')}</span>${rusl(t.ru)}</span></button>`).join('')}</div>`; seen(); }
  else side.innerHTML = `${framed('florist', 'The shop assistant writes down the order')}<div class="cards" aria-label="${FIELDS[now].t}"></div>`, cards();
}
const cards = () => { const c = $('.cards'), used = new Set(vals[now]); c.innerHTML = right(now) ? '' : deck[now].map(k => `<button class="wc${used.has(k) ? ' used' : ''}" data-t data-k="${k}">${FIELDS[now].cards[k].replace(',', '')}</button>`).join(''); };
const seen = () => $$('.turn').forEach((e, n) => e.classList.toggle('seen', heard.has(n)));
function pick(i) { if (right(i)) return; const was = now; now = i; if (page === READ) { if (fixing && was === i) return shut(); fixing = true; hush(); } if (known(i) && full(i)) vals[i] = vals[i].map((v, s) => FIELDS[i].cards[v] === FIELDS[i].key[s] ? v : null); lines(); beside(); rise($('.cards'), 8, 260); }
const shut = () => { fixing = false; lines(); beside(); rise($('.talk'), 8, 260); };
function put(b) {      // a card with a word goes to the next free place
  const i = now, s = vals[i].indexOf(null), k = +b.dataset.k; if (s < 0 || vals[i].includes(k)) return; const from = b.getBoundingClientRect(); vals[i][s] = k; lines(); cards(); fly(from, $(`.w[data-of="${i}"][data-w="${s}"]`)); clearTimeout(timer);
  if (!full(i)) return Snd.tap(); if (known(i)) return settle(i); Snd.tap(); marks(); done(); if (page === READ) { timer = setTimeout(() => page === READ && fixing && now === i && full(i) && shut(), calm.matches ? 60 : 620); return; } const n = FIELDS.findIndex((f, j) => !full(j)); if (n < 0) return; timer = setTimeout(() => { if (page === FILL && now === i && full(i)) { now = n; lines(); beside(); rise($('.cards'), 8, 260); } }, calm.matches ? 60 : 620);
}
function off(b) { const i = +b.dataset.of, s = +b.dataset.w; if (page === READ && !fixing || i !== now) return pick(i); clearTimeout(timer); vals[i][s] = null; Snd.tap(); lines(); cards(); marks(); done(); }
function settle(i) {      // the dialogue has already told this line: the answer is judged at once
  const me = page; if (good(i)) { Snd.good(); marks(); lines(); cards(); timer = setTimeout(() => { if (page !== me || !right(i)) return; if (all()) { if (me === READ) shut(); return win(); } if (me === READ) return shut(); const n = FIELDS.findIndex((f, j) => !right(j)); now = n; lines(); beside(); done(); }, calm.matches ? 60 : 640); return; }
  Snd.bad(); lines(); shake($(`.fr[data-f="${i}"]`)); timer = setTimeout(() => { if (page !== me || right(i)) return; vals[i] = vals[i].map((v, s) => v !== null && FIELDS[i].cards[v] === FIELDS[i].key[s] ? v : null); lines(); if (now === i && $('.cards')) cards(); }, 700);
}
function fly(a, to) { if (calm.matches || !to) return; const b = to.getBoundingClientRect(); to.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(1.1)` }, { transform: 'none' }], { duration: 330, easing: 'cubic-bezier(.3,.75,.25,1)' }); }
const done = () => ready(page === FILL ? filled() && !FIELDS.some((f, i) => known(i) && !good(i)) : page === READ && all());
function win() { Snd.done(); burst(34); ready(true); marks(); }

/* the voice: the dialogue checks the form as it goes */
function tellLine(n) { if (heard.has(n)) return; heard.add(n); seen(); FIELDS.forEach((f, i) => { if (f.line === n && !(fixing && now === i)) { lines(); if (full(i) && !good(i)) shake($(`.fr[data-f="${i}"]`)); } }); marks(); }
function hush() { Voice.quiet(); follow(); }
function follow() {
  cancelAnimationFrame(watch); const on = Voice.talking; document.body.classList.toggle('playing', on); if (!on || page !== READ) { $$('.turn.now').forEach(e => e.classList.remove('now')); return; }
  const t = Voice.time, n = STARTS.findIndex((s, k) => t >= s - .12 && t < ENDS[k] + .1); $$('.turn').forEach((e, k) => e.classList.toggle('now', k === n)); ENDS.forEach((e, k) => { if (t >= e - .02) tellLine(k); }); watch = requestAnimationFrame(follow);
}
function play() {
  if (Voice.talking) { Voice.pause(); return follow(); } $('#play').classList.remove('ring'); if (page === READ && fixing) shut(); const me = page, was = all(), id = page > READ ? ASKS[page - 3].voice : 'dialogue';
  Voice.talk(id, ok => { if (ok && me === READ && page === READ) { TURNS.forEach((t, n) => tellLine(n)); if (all() && !was) win(); } follow(); }); follow();
}
function turn(n, e) { const me = page, was = all(); Voice.pause(); follow(); $('#play').classList.remove('ring'); Voice.play('t' + n, e, ok => { if (!ok || page !== me) return; tellLine(n); if (all() && !was) win(); }); }

/* two questions */
function ask(i) {
  const q = ASKS[i], p = picks[i]; main.className = 'ask'; main.innerHTML = `<div class="say"><h2>${q.q}${rusl(q.ru)}</h2><div class="opts">${q.a.map(([t, r], k) => `<button class="opt${p.ok ? k === q.ok ? ' good' : ' old' : p.out.has(k) ? ' old' : ''}" data-t data-a="${k}"><span>${t}${rusl(r)}</span>${OK}</button>`).join('')}</div><div class="why" aria-live="polite"></div></div>${framed(q.pic, q.alt)}`; because(i); ready(p.ok);
}
function because(i) { const q = ASKS[i]; if (picks[i].ok) $('.why').innerHTML = `<button class="quote" data-t data-say="${q.say}">${eared(q.why)}</button>${rusl(q.whyru)}`; }
function answer(b) { const i = page - 3, k = +b.dataset.a, p = picks[i]; if (p.ok || p.out.has(k)) return; if (k !== ASKS[i].ok) { p.out.add(k); Snd.bad(); shake(b); return void setTimeout(() => { b.classList.remove('bad'); b.classList.add('old'); }, 480); } p.ok = true; $$('.opt').forEach((o, j) => o.classList.add(j === k ? 'good' : 'old')); Snd.good(); because(i); rise($('.why'), 8); ready(true); marks(); }

/* the order is read back */
function ticket() { main.className = 'last'; main.innerHTML = `<div class="say"><h2>Ready for delivery!${rusl('Готово к доставке!')}</h2><dl class="ticket">${TICKET.map(([k, v, r]) => `<div><dt>${k}${rusl(r)}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="lead">Read the order back to the customer.${rusl('Повторите заказ покупателю вслух.')}</p><div class="back"></div></div>${framed('roses', 'A bouquet of red roses')}`; model(); ready(told); }
function model() { $('.back').innerHTML = told ? `<p>${BACK.all}</p>${rusl(BACK.ru)}` : `<p>${BACK.start}</p><button class="show" data-t>Show</button>`; $('.last .say').classList.toggle('told', told); }

function go(n) {
  n = Math.max(0, Math.min(LAST, n)); if (n === page) return; const from = page, stay = (from === FILL || from === READ) && (n === FILL || n === READ); page = n; clearTimeout(timer); Voice.quiet(); Voice.reset(); cancelAnimationFrame(watch); document.body.classList.remove('playing'); if (!stay) Input.fresh(); rus(false); document.body.dataset.page = n; history.replaceState(null, '', '#page-' + n);
  row.hidden = !n; $('#play').hidden = !n || n === LAST; $('#back').disabled = !n; $('span', next).textContent = !n ? 'Start' : n === LAST ? 'Again' : 'Next'; ready(!n); $('#play').classList.toggle('ring', n === FILL && !filled() || n === READ && !all()); $('#play').setAttribute('aria-label', n > READ ? 'Play this part of the dialogue' : 'Play the dialogue');
  if (!n) cover(); else if (n <= READ) { if (!stay) main.innerHTML = ''; paper(); } else if (n < LAST) ask(n - 3); else ticket(); marks(); if (from >= 0) rise(stay ? $('.side') : main.firstElementChild);
}
document.addEventListener('hit', e => {
  const b = e.target.closest('[data-t]'); if (!b) return; const d = b.dataset;
  if (b.id === 'pen') { Snd.tap(); Input.pen(!Input.penOn); b.classList.toggle('on', Input.penOn); return b.setAttribute('aria-pressed', Input.penOn); } if (b.id === 'wipe') { Snd.tap(); return Input.clear(); } if (b.id === 'play') return play();
  if (b.id === 'rus') { Snd.tap(); return rus(!ru); } if (b.id === 'back') { Snd.tap(); return page === READ && fixing ? shut() : go(page - 1); }
  if (b.id === 'next') { Snd.tap(); if (page === LAST) { start(); return go(0); } return go(page + 1); }
  if (d.go) { Snd.tap(); return page === +d.go && fixing ? shut() : go(+d.go); } if (d.clip) { Voice.pause(); follow(); return Voice.play('t' + FIELDS[+d.clip].line, b); } if (d.say) { Voice.pause(); follow(); return Voice.play(d.say, b); } if (d.turn) return turn(+d.turn, b);
  if (d.k) return put(b); if (d.w) return off(b); if (d.f) { if (!right(+d.f)) { Snd.tap(); pick(+d.f); } return; } if (d.a) return answer(b); if (b.matches('.show')) { Snd.tap(); told = true; model(); rise($('.back'), 8); ready(true); marks(); }
});
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowRight: '#next', PageDown: '#next', ArrowLeft: '#back', PageUp: '#back' }[e.key]; if (k && !(k === '#next' && page === LAST)) { e.preventDefault(); $(k).dispatchEvent(new CustomEvent('hit', { bubbles: true })); } });
// a few muted rose petals
const fx = $('#fx'), fg = fx.getContext('2d'); let bits = [], turning = 0;
function petals() { turning = 0; fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fx.width, fx.height); bits = bits.filter(b => b.y < innerHeight + 20); for (const b of bits) { b.x += b.vx + Math.sin(b.y / 46 + b.r) * .7; b.y += b.vy; b.r += .025; fg.setTransform(1, 0, 0, 1, b.x, b.y); fg.rotate(b.r); fg.scale(1, .55 + .4 * Math.sin(b.r * 2.3)); fg.fillStyle = b.c; fg.beginPath(); fg.ellipse(0, 0, b.w, b.w * .62, 0, 0, 7); fg.fill(); } if (bits.length) turning = requestAnimationFrame(petals); }
function burst(n) { if (calm.matches) return; fx.width = innerWidth; fx.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.08 + .84 * Math.random()), y: -20 - Math.random() * 190, vx: (Math.random() - .5) * .9, vy: 1.5 + Math.random() * 1.5, r: Math.random() * 6, w: 6 + Math.random() * 5, c: ['#c9707a', '#dc9aa3', '#b9525f', '#ecc3c4', '#a9bf9f'][i % 5] }); if (!turning) turning = requestAnimationFrame(petals); }
start(); const hash = () => { const m = /^#page-(\d)$/.exec(location.hash); return m ? +m[1] : 0; }; addEventListener('hashchange', () => go(hash())); go(hash());
