const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)'), plain = s => s.replace(/\u0301/g, ''), stress = s => s.replace(/(.)\u0301/g, '<u class="st">$1</u>'), nb = s => s.replace(/ /g, '\u00a0');
const main = $('#main'), home = $('#home'), work = $('#work'), side = $('#side'), viewer = $('#viewer'), row = $('#row'), next = $('#next'), LAST = 6, GOOD = DAYS.filter(d => d.f !== undefined);
let page = -1, named = new Set(), given = [], ru = false;
for (const [k, f] of Object.entries({ thumbs: 'thumbs', wall: 'wall', cut: 'flowers_cut_out', gift: 'bouquet_photo', 'green-paper': 'paper' })) document.documentElement.style.setProperty('--' + k, `url(data:image/webp;base64,${MEDIA.pictures[f]})`);

// a text with its ▶: a tap anywhere on it says it; nothing speaks by itself
const EAR = `<i class="ear"><svg viewBox="0 0 24 24"><path d="M8.6 6.2v11.6l9.4-5.8z"/></svg></i>`, speaks = (e, id) => { if (!Voice.has(id) || e.dataset.say) return; e.dataset.t = ''; e.dataset.say = id; e.classList.add('talk'); if (e.matches('.opt')) e.insertAdjacentHTML('beforeend', EAR); else { const s = $('span', e); s.innerHTML = s.innerHTML.replace(/((?:<em>)?[^ >]+)$/, `<b class="nb">$1${EAR}</b>`); } };
document.addEventListener('hit', e => { const t = e.target.closest('[data-say]'); if (t) Voice.play(t.dataset.say, t); }, true);   // first of all: a day becomes a ▶ only after its own tap
$$('#home [data-id]').forEach(e => speaks(e, e.dataset.id));

$('#board').innerHTML = WORDS.map((w, i) => `<button class="pic ${w.id}" data-t data-i="${i + 1}" aria-label="${w.id}"><img alt="" src="data:image/webp;base64,${MEDIA.pictures['card_' + w.id]}">${w.id === 'daisies' ? '' : '<i class="tape"></i>'}<span class="label"><b>${w.id}</b><small lang="ru">${stress(w.ru)}</small></span></button>`).join('');
row.innerHTML = WORDS.map((w, i) => `<button data-t data-i="${i + 1}" aria-label="${w.id}"><i style="--i:${i}"></i></button>`).join('') + '<button data-t data-i="6" aria-label="The bouquet"><i class="gift"></i></button>';

const marks = () => { $$('button', row).forEach((b, i) => { b.classList.toggle('now', i + 1 === page); b.classList.toggle('ok', i < 5 ? named.has(i) : given.length === GOOD.length); }); $$('.pic').forEach((v, i) => v.classList.toggle('ok', named.has(i))); };
const ready = v => next.classList.toggle('ring', !!v), rus = v => { ru = v; document.body.classList.toggle('rus', v); $('#rus').classList.toggle('on', v); $('#rus').setAttribute('aria-pressed', v); };
const rise = (e, dy = 14, ms = 420) => calm.matches || e.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.25,1)' });
const wrong = b => { Snd.bad(); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); setTimeout(() => { b.classList.remove('bad'); b.classList.add('old'); }, 520); };

// a named flower flies up to its place in the row
function fly(i, from) {
  const to = $$('button', row)[i], pop = () => { marks(); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], 420); }; if (calm.matches) return marks();
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), n = 74, f = document.createElement('i'); f.className = 'fly'; f.style.cssText = `--i:${i}`; document.body.append(f);
  const x = a.left + a.width / 2 - n / 2, y = a.top + a.height / 2 - n / 2, X = b.left + b.width / 2 - n / 2, Y = b.top + b.height / 2 - n / 2, at = (x, y, s, r) => `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
  f.animate([{ transform: at(x, y, .3, -20), opacity: 0 }, { transform: at(x, y - 22, 1, -5), opacity: 1, offset: .24 }, { transform: at(X, Y, b.width / n, 0), opacity: 1 }], { duration: 820, easing: 'cubic-bezier(.3,.5,.3,1)' }).onfinish = () => { f.remove(); pop(); };
}
function flower(i) {
  const w = WORDS[i], done = named.has(i); viewer.style.setProperty('--i', i); viewer.className = 'photo ' + w.id; viewer.setAttribute('aria-label', w.id);
  side.className = 'word'; side.innerHTML = `<h2><span>${w.id}</span></h2><p class="ipa">${w.ipa}</p><div class="opts" lang="ru">${w.opts.map(k => `<button class="opt${done ? k === i ? ' good' : ' old' : ''}" data-t data-k="${k}">${done && k === i ? stress(w.ru) : plain(WORDS[k].ru)}</button>`).join('')}</div>`; speaks($('h2', side), w.id); ready(done);
}
function choose(b) {
  const i = page - 1, k = +b.dataset.k; if (named.has(i) || b.matches('.old,.bad')) return; if (k !== i) return wrong(b);
  named.add(i); b.innerHTML = stress(WORDS[i].ru); $$('.opt', side).forEach(q => { q.classList.remove('bad'); q.classList.add(q === b ? 'good' : 'old'); }); Snd.good(); Flowers.bloom(); fly(i, b); ready(true);
}
const list = (a, and) => a.length > 1 && given.length === GOOD.length ? a.slice(0, -1).join(', ') + ` ${and} ` + a[a.length - 1] : a.join(', ');
function answer() {
  const all = given.length === GOOD.length, days = [...given].sort((a, b) => a - b); $('.say', side).innerHTML = `<span>In Russia, people offer flowers ${given.length ? list(days.map(d => `<em>${nb(DAYS[d].t)}</em>`), 'and') : ''}${all ? '.' : '\u00a0…'}</span>`; $('.sayru', side).textContent = given.length ? 'В России цветы дарят ' + list(days.map(d => DAYS[d].ru), 'и') + (all ? '.' : '…') : '';
}
// the days stand in a new order every time: the right ones in both columns, never three together
let order = [];
function mix() {
  const look = a => a.map(k => DAYS[k].f === undefined ? '.' : 'x').join(''), old = look(order); let q, s;
  do { q = DAYS.map((d, k) => k); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } s = [q, q.filter((k, i) => i % 2 === 0), q.filter((k, i) => i % 2)].map(look); } while (s[0] === old || s.some(t => t.includes('xxx') || t.split('x').length < 3));
  order = q;
}
mix();
function bouquet() {
  viewer.className = 'giftbox'; viewer.setAttribute('aria-label', 'A bouquet'); side.className = 'days';
  side.innerHTML = `<h2><span>When do people offer flowers in Russia?</span></h2><p class="ru" lang="ru">Когда в России дарят цветы?</p><div class="cards">${order.map(k => [DAYS[k], k]).map(([d, k]) => `<button class="opt${given.includes(k) ? ' good' : ''}" data-t data-d="${k}"><span>${nb(d.t)}</span><small lang="ru">${d.ru}</small></button>`).join('')}</div><p class="say" aria-live="polite"></p><p class="sayru ru" lang="ru"></p>`; answer(); speaks($('h2', side), 'when'); given.forEach(k => speaks($(`[data-d="${k}"]`, side), 'day' + k)); side.classList.toggle('done', given.length === GOOD.length); whole(); ready(given.length === GOOD.length); viewer.style.setProperty('--done', given.length / GOOD.length);
}
// the finished answer can be heard too
const whole = () => { const p = $('.say', side); if (given.length === GOOD.length && Voice.has('answer')) speaks(p, 'answer'); };
function give(b) {
  const k = +b.dataset.d, d = DAYS[k]; if (given.includes(k) || b.matches('.old,.bad')) return; if (d.f === undefined) return wrong(b);
  given.push(k); b.classList.add('good'); speaks(b, 'day' + k); answer(); Flowers.piece(d.f); viewer.style.setProperty('--done', given.length / GOOD.length);
  if (given.length < GOOD.length) return Snd.good(); const me = page; setTimeout(() => { if (page !== me || given.length < GOOD.length) return; Flowers.piece(6); Snd.done(); burst(34); marks(); ready(true); side.classList.add('done'); whole(); rise($('.say', side)); }, calm.matches ? 0 : 1050); Snd.good();
}
// the tapped photograph leaves the board and becomes the big one
function unfold(a, odd) {
  if (calm.matches) return; const b = viewer.getBoundingClientRect(), s = Math.max(.2, a.height / b.height);
  viewer.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) rotate(${odd ? -4 : 4}deg) scale(${s})` }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.25,.8,.25,1)' });
}
function go(n, photo) {
  n = Math.max(0, Math.min(LAST, n)); if (n === page) return; const from = page; page = n; Voice.stop(); Input.clear(); rus(false); $$('.fly').forEach(f => f.remove()); document.body.dataset.page = n; history.replaceState(null, '', '#page-' + n);
  const spot = photo && photo.getBoundingClientRect(); home.hidden = n !== 0; work.hidden = row.hidden = n === 0; $('#back').disabled = n === 0; $('#rus').hidden = n > 0 && n < LAST; $('span', next).textContent = n === 0 ? 'Start' : n === LAST ? 'Again' : 'Next'; marks(); if (n === 0) { ready(true); from < 0 ? $$('.pic').forEach((p, i) => calm.matches || p.animate([{ opacity: 0, scale: 1.14 }, { opacity: 1, scale: 1 }], { duration: 460, delay: 120 + i * 110, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' })) : rise(home, 10); return; }
  n < LAST ? flower(n - 1) : bouquet(); if (from > 0) rise(side); else if (spot) { rise(side, 10, 700); unfold(spot, n % 2); } else rise(work, 12);
  if (n === LAST) { Flowers.show(5); if (!given.length) Flowers.empty(); Flowers.piece(5, given.length > 0); given.forEach(k => Flowers.piece(DAYS[k].f, true)); if (given.length === GOOD.length) Flowers.piece(6, true); } else Flowers.show(n - 1);
}
document.addEventListener('hit', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  if (b.id === 'pen') { Snd.tap(); Input.pen(!Input.penOn); b.classList.toggle('on', Input.penOn); return b.setAttribute('aria-pressed', Input.penOn); } if (b.id === 'wipe') { Snd.tap(); return Input.clear(); }
  if (b.id === 'rus') { Snd.tap(); return rus(!ru); } if (b.id === 'back') { Snd.tap(); return go(page - 1); }
  if (b.id === 'next') { Snd.tap(); if (page === LAST) { named.clear(); given = []; mix(); Flowers.empty(); return go(0); } return go(page + 1); }
  if (b.dataset.k) return choose(b); if (b.dataset.d) return give(b); if (b.dataset.i) { Snd.tap(); go(+b.dataset.i, b.closest('#board') && b); }
});
addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); page < LAST && go(page + 1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(page - 1); } });
// a few muted paper petals
const fx = $('#fx'), fg = fx.getContext('2d'); let bits = [], turning = 0;
function petals() { turning = 0; fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fx.width, fx.height); bits = bits.filter(b => b.y < innerHeight + 20); for (const b of bits) { b.x += b.vx + Math.sin(b.y / 46 + b.r) * .7; b.y += b.vy; b.r += .025; fg.setTransform(1, 0, 0, 1, b.x, b.y); fg.rotate(b.r); fg.scale(1, .55 + .4 * Math.sin(b.r * 2.3)); fg.fillStyle = b.c; fg.beginPath(); fg.ellipse(0, 0, b.w, b.w * .62, 0, 0, 7); fg.fill(); } if (bits.length) turning = requestAnimationFrame(petals); }
function burst(n) { if (calm.matches) return; fx.width = innerWidth; fx.height = innerHeight; for (let i = 0; i < n; i++) bits.push({ x: innerWidth * (.08 + .84 * Math.random()), y: -20 - Math.random() * 190, vx: (Math.random() - .5) * .9, vy: 1.5 + Math.random() * 1.5, r: Math.random() * 6, w: 6 + Math.random() * 5, c: ['#d99aa4', '#e9c67f', '#cf7f86', '#ecc3c4', '#b9c79f'][i % 5] }); if (!turning) turning = requestAnimationFrame(petals); }
const hash = () => { const m = /^#page-(\d)$/.exec(location.hash); return m ? +m[1] : 0; }; addEventListener('hashchange', () => go(hash())); go(hash()); setTimeout(() => Flowers.warm(), 500);
