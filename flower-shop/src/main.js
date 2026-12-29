const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)'), main = $('#main'), row = $('#row'), next = $('#next');
const LISTEN = 6, ROLE = 7, ORDER = 8, LAST = 8, PICS = ['phone', 'roses', 'van', 'card', 'till', null, 'people', 'shop'];
let page = -1, ru = false, ans = [], heard = [], why = -1, role = null, turn = -1, shown = false, played = new Set(), order = 0, watch = 0;
const right = i => !!heard[i] && ans[i] === Q[i].r, all = () => Q.every((q, i) => right(i)), other = r => r === 'SA' ? 'C' : 'SA', says = n => n % 2 ? 'SA' : 'C';
const EAR = `<i class="ear"><svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg></i>`, OK = `<i class="tick"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.3 4.3 8.7-9.3"/></svg></i>`;
const eared = s => s.replace(/(\S+)$/, `<b class="nb">$1${EAR}</b>`), rusl = (s, c = '') => `<span class="ru ${c}" lang="ru">${s}</span>`, face = r => `<i class="face ${r}"></i>`;
const framed = (p, alt) => `<div class="frame">${photo(p, alt)}</div>`, photo = (p, alt, more = '') => `<figure class="photo" role="img" aria-label="${alt}" style="background-image:var(--p-${p})">${more}</figure>`, ALT = { phone: 'A telephone', roses: 'A bouquet of red roses', van: 'A van with roses', card: 'A card and an envelope', till: 'An old cash till', shop: 'A flower shop', people: 'A shop assistant and a customer with a bouquet of red roses' };
const pair = (cls = () => '') => `<div class="pair">${['SA', 'C'].map(r => `<button class="who ${cls(r)}" data-t data-r="${r}">${face(r)}${OK}<span class="name"><b>${ROLES[r].t}</b> <small>(${r})</small>${rusl(ROLES[r].ru)}</span></button>`).join('')}</div>`;

row.innerHTML = PICS.map((p, i) => `<button data-t data-go="${i + 1}" aria-label="${['Sentence 1', 'Sentence 2', 'Sentence 3', 'Sentence 4', 'Sentence 5', 'Listen and check', 'Your turn', 'A new order'][i]}"><i class="${p ? '' : 'phones'}" ${p ? `style="background-image:var(--p-${p})"` : ''}>${p ? '' : '<svg viewBox="0 0 24 24"><path d="M4.5 14v-1.5a7.5 7.5 0 0 1 15 0V14"/><rect x="3.4" y="13.4" width="4.2" height="6.4" rx="2"/><rect x="16.4" y="13.4" width="4.2" height="6.4" rx="2"/></svg>'}</i></button>`).join('');
const marks = () => $$('button', row).forEach((b, i) => { b.classList.toggle('now', i + 1 === page); b.classList.toggle('done', i < 5 ? !!ans[i] : i === 5 ? all() : i === 6 ? played.size > 0 : false); b.classList.toggle('ok', i < 5 ? !!right(i) : i === 5 && all()); });
const ready = v => next.classList.toggle('ring', !!v), rus = v => { ru = v; document.body.classList.toggle('rus', v); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); };
const rise = (e, dy = 12, ms = 380) => calm.matches || !e || e.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.25,1)' });
const shake = b => { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); };

/* the cover */
const cover = () => { main.className = 'cover'; main.innerHTML = `<div class="hello"><p class="tag">Exercise 2</p><h1>Who says what?</h1><p class="sub">At the flower shop</p><div class="swap"><p class="task">Read the sentences. These sentences are from the following dialogue between a shop assistant (SA) and a customer (C). Who says what? Listen and check.</p><p class="task ru" lang="ru">Прочитайте предложения. Они взяты из диалога продавца (SA) и покупателя (C). Кто что говорит? Послушайте и проверьте.</p></div></div>${framed('people', ALT.people)}`; };

/* a sentence: it hangs in a bubble until the pupil gives it to one of the two */
function sentence(i) {
  const q = Q[i]; main.className = 'talk'; main.innerHTML = `<div class="say"><h2>Who says this? ${rusl('Кто это говорит?')}</h2><div class="bubble"><p class="line">${q.t}</p>${rusl(q.ru)}</div>${pair()}</div>${framed(q.pic, ALT[q.pic])}`; dress(i);
}
function dress(i) {      // how the answer looks now
  const b = $('.bubble'), a = ans[i], ok = right(i); b.dataset.who = a || ''; $$('.who').forEach(w => { const r = w.dataset.r; w.classList.toggle('sel', r === a); w.classList.toggle('off', !!a && r !== a); w.classList.toggle('good', ok && r === a); w.classList.toggle('no', !!heard[i] && !ok && r === a); });
  if (ok && !b.dataset.say) { b.dataset.t = ''; b.dataset.say = Q[i].id; b.classList.add('talks'); $('.line', b).innerHTML = eared(Q[i].t); } ready(a && (!heard[i] || ok));
}
function choose(i, r, el) {
  if (right(i)) return; const q = Q[i], was = ans[i]; if (was === r && !heard[i]) return; ans[i] = r;
  if (!heard[i]) Snd.tap(); else if (r === q.r) { Snd.good(); why = i; } else { Snd.bad(); }
  if (page === LISTEN) { list(i); if (heard[i] && r !== q.r) shake($(`.l${i} .pill[data-r="${r}"]`)); tell(); if (heard[i] && r === q.r) finish(); } else { dress(i); if (heard[i] && r !== q.r) shake(el); }
  marks();
}

/* listen and check: the recording itself checks the answers, line by line */
function listen() {
  main.className = 'listen'; main.innerHTML = `<h2>Listen and check ${rusl('Послушайте и проверьте')}</h2><div class="lines">${Q.map((q, i) => `<div class="l l${i}"><button class="text" data-t data-line="${i}"><span class="en">${eared(q.t)}</span>${rusl(q.ru)}</button><span class="pills">${['SA', 'C'].map(r => `<button class="pill" data-t data-r="${r}" data-i="${i}" aria-label="${ROLES[r].t}">${face(r)}<b>${r}</b>${OK}</button>`).join('')}</span></div>`).join('')}</div>${photo('people', ALT.people, '<i class="voice SA"><b></b><b></b><b></b></i><i class="voice C"><b></b><b></b><b></b></i>')}<div class="why" aria-live="polite"></div>`;
  Q.forEach((q, i) => list(i)); tell(); ready(all()); $('#play').classList.toggle('ring', !heard.some(Boolean));
}
function list(i) { const l = $('.l' + i), ok = right(i); l.classList.toggle('ok', ok); $$('.pill', l).forEach(p => { const mine = p.dataset.r === ans[i]; p.classList.toggle('sel', mine); p.classList.toggle('good', ok && mine); p.classList.toggle('no', !!heard[i] && !ok && mine); p.classList.toggle('gone', ok && !mine); }); }
function tell() { const w = $('.why'); if (!w) return; $$('.l').forEach((l, i) => l.classList.toggle('open', i === why)); if (why < 0 || !right(why)) { w.innerHTML = ''; return; } if (w.dataset.i === String(why) && w.innerHTML) return; w.dataset.i = why; w.innerHTML = `<p>${Q[why].why}</p><p class="ru" lang="ru">${Q[why].whyru}</p>`; rise(w, 8); }
function check(i) { if (heard[i]) return; heard[i] = true; list(i); if (ans[i] && !right(i)) shake($(`.l${i} .pill.sel`)); marks(); }
function finish() { if (!all()) return; Snd.done(); burst(34); ready(true); marks(); }
const speaker = r => $$('.voice').forEach(v => v.classList.toggle('on', v.classList.contains(r)));
function follow() {
  cancelAnimationFrame(watch); if (page !== LISTEN || !Voice.talking) { speaker(); $$('.l.now').forEach(l => l.classList.remove('now')); document.body.classList.remove('playing'); return; }
  const t = Voice.time, n = STARTS.findIndex((s, k) => t >= s - .12 && t < ENDS[k] + .1); speaker(n < 0 ? '' : says(n)); Q.forEach((q, i) => { $('.l' + i).classList.toggle('now', q.line === n); if (t >= ENDS[q.line] - .02) check(i); }); watch = requestAnimationFrame(follow);
}
function talk() {
  if (Voice.talking) { Voice.pause(); return follow(); } $('#play').classList.remove('ring'); why = -1; tell(); const was = all();
  Voice.talk(ok => { if (ok) { Q.forEach((q, i) => check(i)); if (page === LISTEN) { if (all()) { why = 0; tell(); was || finish(); } } } follow(); }); document.body.classList.add('playing'); follow();
}
function hear(i) {      // one line of the list
  const q = Q[i], l = $('.l' + i); Voice.pause(); follow(); if (right(i)) { why = i; tell(); } else { why = -1; tell(); } const was = heard[i], me = page;
  Voice.play(q.id, l, () => { if (page !== me) return; speaker(); if (!was) { check(i); if (right(i)) { why = i; tell(); Snd.good(); finish(); } } }); speaker(q.r);
}

/* the role play: the recording is the partner */
function roles() { main.className = 'talk roles'; main.innerHTML = `<div class="say"><h2>Your turn! ${rusl('Ваша очередь!')}</h2><p class="lead">Choose your role. ${rusl('Выберите свою роль.')}</p>${pair(r => played.has(r) ? 'good' : '')}</div>${framed('people', ALT.people)}`; ready(played.size); }
function step(fresh) {
  const q = TURNS[turn], r = says(turn), mine = r === role, p = turn && TURNS[turn - 1], open = !mine || shown;
  if (fresh || !$('.play .bubble')) { main.className = 'talk play'; main.innerHTML = `<div class="say"><div class="prev"></div><div class="bubble"></div>${pair()}</div>${framed(q.pic, ALT[q.pic])}`; }
  $('.photo').style.backgroundImage = `var(--p-${q.pic})`; $('.photo').setAttribute('aria-label', ALT[q.pic]);
  $('.prev').innerHTML = p ? `<button class="old" data-t data-say="t${turn - 1}">${face(other(r))}<span>${eared(p.t)}${rusl(p.ru)}</span></button>` : '';
  const b = $('.bubble'); b.dataset.who = r; b.classList.toggle('talks', open); if (open) { b.dataset.t = ''; b.dataset.say = 't' + turn; } else { delete b.dataset.t; delete b.dataset.say; }
  b.innerHTML = open ? `<p class="line">${eared(q.t)}</p>${rusl(q.ru)}` : `<p class="line cue" lang="ru">${q.cue}</p><button class="show" data-t>Show</button>`; b.classList.toggle('mine', mine && !shown);
  $$('.who').forEach(w => { w.classList.toggle('sel', w.dataset.r === r); w.classList.toggle('off', w.dataset.r !== r); w.classList.toggle('you', w.dataset.r === role); }); ready(open);
}
function turnTo(n) { Voice.quiet(); Input.fresh(); shown = false; if (n < 0 || n > 10) { if (n > 10) { played.add(role); marks(); } turn = -1; role = null; roles(); return rise($('.say')); } turn = n; step(); rise($('.bubble'), 10, 300); }

/* a new order for two */
function deal() { const o = ORDERS[order]; main.className = 'talk order'; main.innerHTML = `<div class="say"><h2>A new order ${rusl('Новый заказ')}</h2><p class="lead">Act out the dialogue. Then swap roles. ${rusl('Разыграйте диалог. Затем поменяйтесь ролями.')}</p><div class="card">${face('C')}<p><b>Customer</b>Order ${o.t}.${rusl(`Закажите ${o.ru}.`)}</p></div><div class="card">${face('SA')}<p><b>Shop assistant</b>Ask about the date. Offer a card. The total is £${o.p} including delivery.${rusl(`Спросите про дату. Предложите открытку. Всего ${o.p} фунтов с доставкой.`)}</p></div><button class="again" data-t><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.2-5.1"/><path d="M19.4 3.8v4.4H15"/></svg>Another order</button></div>${framed('shop', ALT.shop)}`; ready(false); }

function go(n) {
  n = Math.max(0, Math.min(LAST, n)); if (n === page) return; const from = page; page = n; Voice.quiet(); Voice.reset(); cancelAnimationFrame(watch); document.body.classList.remove('playing'); $('#play').classList.remove('ring'); Input.fresh(); rus(false); why = -1; turn = -1; role = null; shown = false; document.body.dataset.page = n; history.replaceState(null, '', '#page-' + n);
  row.hidden = !n; $('#play').hidden = n !== LISTEN; $('#back').disabled = !n; $('span', next).textContent = !n ? 'Start' : n === LAST ? 'Again' : 'Next'; ready(!n);
  if (!n) cover(); else if (n < LISTEN) sentence(n - 1); else if (n === LISTEN) listen(); else if (n === ROLE) roles(); else deal(); marks(); if (from >= 0) n === LISTEN ? rise($('.lines')) : rise(main.firstElementChild);
}
document.addEventListener('hit', e => {
  const b = e.target.closest('[data-t]'); if (!b) return; const d = b.dataset;
  if (b.id === 'pen') { Snd.tap(); Input.pen(!Input.penOn); b.classList.toggle('on', Input.penOn); return b.setAttribute('aria-pressed', Input.penOn); } if (b.id === 'wipe') { Snd.tap(); return Input.clear(); } if (b.id === 'play') return talk();
  if (b.id === 'rus') { Snd.tap(); return rus(!ru); } if (b.id === 'back') { Snd.tap(); return page === ROLE && turn >= 0 ? turnTo(turn - 1) : go(page - 1); }
  if (b.id === 'next') { Snd.tap(); if (page === LAST) { ans = []; heard = []; played.clear(); order = (order + 1) % ORDERS.length; return go(0); } return page === ROLE && turn >= 0 ? turnTo(turn + 1) : go(page + 1); }
  if (d.go) { Snd.tap(); return page === +d.go && page === ROLE ? turnTo(-1) : go(+d.go); } if (d.line) return hear(+d.line); if (d.say) return Voice.play(d.say, b); if (b.matches('.pill')) return choose(+d.i, d.r, b);
  if (b.matches('.again')) { Snd.tap(); Input.fresh(); order = (order + 1) % ORDERS.length; deal(); rus(ru); return $$('.card').forEach(c => rise(c)); } if (b.matches('.show')) { Snd.tap(); shown = true; return step(); }
  if (b.matches('.who')) { if (page < LISTEN) return choose(page - 1, d.r, b); if (page === ROLE && turn < 0) { Snd.tap(); role = d.r; turn = 0; shown = false; Input.fresh(); step(true); rise(main.firstElementChild); } }
});
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowRight: '#next', PageDown: '#next', ArrowLeft: '#back', PageUp: '#back' }[e.key]; if (k && !(k === '#next' && page === LAST)) { e.preventDefault(); $(k).dispatchEvent(new CustomEvent('hit', { bubbles: true })); } });
// a few muted rose petals
const fx = $('#fx'), fg = fx.getContext('2d'); let bits = [], turning = 0;
function petals() { turning = 0; fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fx.width, fx.height); bits = bits.filter(b => b.y < innerHeight + 20); for (const b of bits) { b.x += b.vx + Math.sin(b.y / 46 + b.r) * .7; b.y += b.vy; b.r += .025; fg.setTransform(1, 0, 0, 1, b.x, b.y); fg.rotate(b.r); fg.scale(1, .55 + .4 * Math.sin(b.r * 2.3)); fg.fillStyle = b.c; fg.beginPath(); fg.ellipse(0, 0, b.w, b.w * .62, 0, 0, 7); fg.fill(); } if (bits.length) turning = requestAnimationFrame(petals); }
function burst(n) { if (calm.matches) return; fx.width = innerWidth; fx.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.08 + .84 * Math.random()), y: -20 - Math.random() * 190, vx: (Math.random() - .5) * .9, vy: 1.5 + Math.random() * 1.5, r: Math.random() * 6, w: 6 + Math.random() * 5, c: ['#c9707a', '#dc9aa3', '#b9525f', '#ecc3c4', '#a9bf9f'][i % 5] }); if (!turning) turning = requestAnimationFrame(petals); }
const hash = () => { const m = /^#page-(\d)$/.exec(location.hash); return m ? +m[1] : 0; }; addEventListener('hashchange', () => go(hash())); go(hash());
