/* New Year in Russia: the plan, four paragraphs written sentence by sentence, the finished article with its pictures, the whole text on one page. */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const PAR = 2, READ = 6, LAST = 8;     // 0 cover, 1 the plan, 2-5 the paragraphs, 6-7 the article, 8 the whole text
const ALL = TEXT.length, PW = MODEL[0] / 2, PH = MODEL[1] / 2;
let page = 0, cur = 0, scale = 1, W = 1600, H = 900, picked = null, point = null;
const state = TEXT.map(() => ({ n: 0, no: [] }));
const ready = i => state[i].n === TEXT[i].c.length;
const ofPar = p => TEXT.map((t, i) => i).filter(i => TEXT[i].p === p);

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
  return { wake, turn: () => drop(392, 0, .5), step: n => drop([440, 494, 523, 587, 659, 698][n % 6], 0, .7), right: () => { drop(523); drop(659, .13); drop(784, .26, .8); }, wrong: () => { drop(330, 0, .8); drop(262, .14, .7); }, tap: () => drop(440, 0, .35), all: () => [523, 587, 659, 784, 880].forEach((f, i) => drop(f, i * .12, .8)) };
})();

/* ---------- voice: a sentence is spoken only after a tap ---------- */
const VOICE = {};                     // filled by build.mjs after the page has started, when there are recordings
const player = new Audio();
const clip = {};                      // Safari plays a blob more reliably than a long data: address
const blob = id => clip[id] || (clip[id] = URL.createObjectURL(new Blob([Uint8Array.from(atob(VOICE[id].split(',')[1]), c => c.charCodeAt(0))], { type: 'audio/mpeg' })));
let saying = null;
const play = src => { player.src = src; player.play().catch(() => {}); };
const say = id => { player.pause(); if (VOICE[id]) { saying = id; play(blob(id)); } else Drops.tap(); };
player.addEventListener('error', () => { if (saying && player.src.startsWith('blob:')) play(VOICE[saying]); });

/* ---------- the short tune: on the first page by itself when the browser allows it, otherwise with the first tap; later only with a tap on the title or the picture ---------- */
const Tune = (() => {
  const a = new Audio();
  let heard = false, src = '';
  a.addEventListener('playing', () => { heard = true; });
  const play = () => { if (!src) return false; a.currentTime = 0; a.play().catch(() => {}); return true; };
  const on = () => !a.paused && !a.ended;
  return {
    load(s) { src = s; a.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(s.split(',')[1]), c => c.charCodeAt(0))], { type: 'audio/mpeg' })); if (!page) play(); },
    first: () => !page && !heard && play(),            // the very first tap, whatever it hits
    tap: () => { on() ? a.pause() : play(); },
    stop: () => a.pause(),
    get on() { return on(); },
  };
})();
window.TUNE = Tune.load;

/* ---------- pictures: they arrive after the page has started ---------- */
const have = {};
const phs = TEXT.map((t, i) => {
  const e = document.createElement('div');
  e.className = 'ph';
  e.innerHTML = '<img class="o" alt=""><canvas aria-hidden="true"></canvas><img class="c" alt="">';
  e.querySelectorAll('img').forEach(m => { m.style.objectPosition = `${t.f[0] * 100}% ${t.f[1] * 100}%`; m.draggable = false; });
  $('view').insertBefore(e, $('fx'));
  return e;
});
let shown = null;
function load(i) {                     // only the pictures near the one on the screen stay in the memory
  phs.forEach((e, k) => {
    const keep = k === shown || Math.abs(k - i) <= 1;
    [['.o', 's' + (k + 1) + 'o'], ['.c', 's' + (k + 1)]].forEach(([q, n]) => {
      const m = e.querySelector(q);
      if (keep && have[n]) { if (m.dataset.n !== n) { m.dataset.n = n; m.src = have[n]; if (q === '.c') m.onload = () => { if (k === shown) Paint.again(); }; } } else if (!keep && m.dataset.n) { delete m.dataset.n; m.removeAttribute('src'); }
    });
  });
}
/* the sparkler goes along the dark picture, row by row from the top to the bottom; each right piece lights the next part of it */
const Paint = (() => {
  let W = 0, H = 0, d = 1, i = null, pos = 0, aim = 0, id = 0, t0 = 0, col = null, path = [], len = 0, B = 0;
  const cv = () => phs[i].querySelector('canvas');
  const hand = o => { $('spark').style.opacity = o; };
  function way() {                       // slanting rows, to the right and back again
    const w = W * d, h = H * d;
    B = Math.max(h / 7, w / 8);
    $('spark').style.width = $('spark').style.height = B / d * 2.4 + 'px';
    const step = B * .74, sl = B * .55, n = Math.ceil((h - B * .58) / step) + 1;
    path = []; len = 0;
    for (let r = 0; r < n; r++) {
      const y = B * .3 + r * step, a = [-B * .6, y + sl / 2], b = [w + B * .6, y - sl / 2];
      (r % 2 ? [b, a] : [a, b]).forEach(p => { const q = path[path.length - 1]; if (q) len += Math.hypot(p[0] - q[0], p[1] - q[1]); path.push([p[0], p[1], len]); });
    }
  }
  function at(s) {
    s = Math.max(0, Math.min(len, s));
    let k = 1;
    while (k < path.length - 1 && path[k][2] < s) k++;
    const a = path[k - 1], b = path[k], u = (s - a[2]) / (b[2] - a[2] || 1);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(s / B * 1.7) * B * .05, k];
  }
  function colours() {                   // the bright picture, cut exactly as the dark one under it
    const m = phs[i].querySelector('.c'), c = cv();
    if (!m.naturalWidth) return null;
    const t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
    const k = Math.max(c.width / m.naturalWidth, c.height / m.naturalHeight), f = TEXT[i].f;
    t.getContext('2d').drawImage(m, (c.width - m.naturalWidth * k) * f[0], (c.height - m.naturalHeight * k) * f[1], m.naturalWidth * k, m.naturalHeight * k);
    return cv().getContext('2d').createPattern(t, 'no-repeat');
  }
  function stroke(a, b) {                // full light in the middle of the track, less at its edges
    const g = cv().getContext('2d'), q = B / 5;
    g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    [[1.56, .1], [1.4, .18], [1.24, .34], [1.08, 1]].forEach(([w, o]) => {
      g.lineWidth = B * w; g.globalAlpha = o;
      g.beginPath();
      for (let s = a, first = true; ; s = Math.min(b, s + q)) {
        const p = at(s);
        first ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]);
        first = false;
        if (s >= b) break;
      }
      g.stroke();
    });
    g.globalAlpha = 1;
  }
  const full = () => len;
  function tick(t) {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    const a = pos;
    pos = Math.min(aim, pos + Math.max((aim - pos) * (1 - Math.exp(-dt * 4.2)), full() * .16 * dt));
    stroke(a, pos);
    const p = at(pos), r = B / d * 1.2, z = .92 + .1 * Math.sin(t / 47);      // it crackles a little
    $('spark').style.transform = `translate(${Math.max(-r * .6, Math.min(W - r * 1.4, p[0] / d - r))}px, ${p[1] / d - r}px) rotate(${Math.floor(t / 70) * 47 % 360}deg) scale(${z})`;
    if (pos < aim) { id = requestAnimationFrame(tick); return; }
    id = 0; hand(0);
    if (pos >= full()) phs[i].querySelector('.c').style.opacity = 1;
  }
  const run = () => { if (!id) { t0 = performance.now(); hand(1); id = requestAnimationFrame(tick); } };
  const clear = k => { const c = phs[k].querySelector('canvas'); c.width = c.height = 0; };
  function now(part) {                   // as far as it is lit, without moving
    const c = cv();
    c.width = Math.round(W * d); c.height = Math.round(H * d);
    col = colours();
    pos = aim = full() * part;
    if (col && part) stroke(0, pos);
  }
  const api = {
    stop() { cancelAnimationFrame(id); id = 0; hand(0); if (i !== null) { const k = i; setTimeout(() => { if (i !== k) clear(k); }, 800); } i = null; col = null; },
    set(k, part) { if (i !== k) { api.stop(); i = k; } else { cancelAnimationFrame(id); id = 0; hand(0); } now(part); i = k; api.part = part; },
    to(k, part) {
      if (i !== k) return api.set(k, part);
      api.part = part; aim = full() * part;
      if (calm || !col) { now(part); if (part === 1) phs[k].querySelector('.c').style.opacity = 1; return; }
      run();
    },
    again() { if (i !== null && !col) api.set(i, api.part); },
    size(w, h, k) { if (w === W && h === H && k === d) return; W = w; H = h; d = k; way(); if (i !== null) api.set(i, api.part); },
    get busy() { return !!id; }, part: 0,
  };
  return api;
})();
window.PIC = (name, src) => {
  have[name] = src;
  if (name === 'cover0' || name === 'cover') { const im = new Image(); im.onload = () => { if (name === 'cover' || !have.cover) $('cov').src = src; }; im.src = src; }
  else if (name === 'spark') $('spark').src = src;
  else if (name === 'model') $('pano').style.backgroundImage = `url(${src})`;
  else load(shown === null ? 0 : shown);
};
function show(i, part = 1, still) {    // part = how much of it is lit, 0..1
  $('model').classList.toggle('on', i === null);
  if (i !== null) {
    const e = phs[i], c = e.querySelector('.c'), fresh = shown !== i;
    if (fresh || still) { e.classList.add('still'); c.style.opacity = part === 1 ? 1 : 0; e.offsetWidth; e.classList.remove('still'); part === 1 ? Paint.stop() : Paint.set(i, part); } else if (c.style.opacity !== '1') Paint.to(i, part);
  }
  phs.forEach((e, k) => e.classList.toggle('on', k === i));
  if (shown !== i) Fx.stop();
  shown = i;
  load(i === null ? 0 : i);
}
const amount = i => state[i].n / TEXT[i].c.length;

/* the picture of Ex. 1: the place a = [x, y, how much nearer] comes to the middle */
function glide(a, soft) {
  const w = $('view').clientWidth, h = $('view').clientHeight, k = Math.max(w / PW, h / PH) * a[2];
  const tx = Math.min(0, Math.max(w - PW * k, w / 2 - a[0] * PW * k)), ty = Math.min(0, Math.max(h - PH * k, h * .42 - a[1] * PH * k));
  Object.assign($('pano').style, { width: PW + 'px', height: PH + 'px', transition: soft ? 'transform 1.4s cubic-bezier(.45,.05,.2,1)' : 'none', transform: `matrix(${k},0,0,${k},${tx},${ty})` });
}

/* ---------- the pages that never change ---------- */
function marked(s, parts) {
  let out = esc(s), from = 0;
  parts.forEach(p => { const at = out.toLowerCase().indexOf(p.toLowerCase(), from); if (at < 0) throw Error('no "' + p + '" in ' + s); out = out.slice(0, at) + '<b>' + out.slice(at, at + p.length) + '</b>' + out.slice(at + p.length); from = at + p.length + 7; });
  return out;
}
const task = DO.replace('Ex. ', 'Ex.\u00a0');
$('tasks').innerHTML = [['План', 1], ['Пишем статью', PAR], ['Статья с картинками', READ], ['Весь текст', LAST]].map(([t, p], k) => `<div><button class="task" data-tap="task" data-go="${p}"><b>${k + 1}</b>${t}</button>${p === PAR
  ? `<p>Абзац${[0, 1, 2, 3].map(n => `<button class="par" data-tap="par" data-go="${PAR + n}" aria-label="Абзац ${n + 1}">${n + 1}</button>`).join('')}</p>` : ''}</div>`).join('');
$('ask').innerHTML = `<b>3</b>${task}<span>${ABOUT}</span>`;
$('points').innerHTML = PLAN.map((p, i) => `<button class="pt" data-tap="pt" data-i="${i}">${p.t}</button>`).join('');
$('strip').innerHTML = PLAN.map(p => `<span>${p.t}</span>`).join('');
const text = (ps, k = 's') => ps.map(p => `<p>${ofPar(p).map(i => `<span class="s" data-tap="s" data-i="${i}">${TEXT[i][k]}</span>`).join(' ')}</p>`).join('');
$('read').innerHTML = [[1, 2], [3, 4]].map((ps, k) => `<div class="txt hide">${k ? '' : `<h2>${TITLE}</h2>`}${text(ps)}</div>`).join('');
$('nt').textContent = TITLE;
$('cols').innerHTML = [[1, 2], [3, 4]].map(ps => `<div>${text(ps)}</div>`).join('');
$('rus').innerHTML = [[1, 2], [3, 4]].map(ps => `<div>${text(ps, 'ru')}</div>`).join('');

/* ---------- writing ---------- */
const pieces = t => t.k.map(j => `<button class="cd" data-tap="cd" data-j="${j}">${t.c[j]}</button>`).join('');
function lay() {                       // one size of letters for the whole paragraph; the cards keep their places
  const list = ofPar(page - 1), tray = $('tray'), par = $('par'), box = $('paper'), inn = box.firstElementChild;
  $('wt').textContent = page === PAR ? TITLE : '';
  $('wt').classList.toggle('hide', page !== PAR);
  tray.style.height = 'auto';
  let th = 0;
  list.forEach(i => { tray.innerHTML = pieces(TEXT[i]); th = Math.max(th, tray.offsetHeight); });
  tray.style.height = th + 'px';
  const room = box.clientHeight - 40, whole = list.map(i => TEXT[i].s).join(' '), end = TEXT[list[list.length - 1]].c.slice(-1)[0];
  let f = H > 1000 ? 46 : 43;
  [whole, whole.slice(0, -end.length) + '<u class="slot"></u>'].forEach(t => {        // ready, and before the last piece
    par.innerHTML = t;
    while (par.style.fontSize = f + 'px', inn.offsetHeight > room && f > 24) f -= .5;
  });
}
function draw() {                      // the paragraph as far as it is written, and the cards of the sentence
  const t = TEXT[cur], st = state[cur], list = ofPar(t.p);
  $('par').innerHTML = list.filter(i => i < cur || (i === cur && ready(i)) || ready(i)).map(i => `<span class="s" data-tap="s" data-i="${i}">${TEXT[i].s}</span>`).join(' ')
    + (ready(cur) ? '' : ` <span class="now">${t.c.slice(0, st.n).map(c => `<i>${c}</i>`).join(' ')}${st.n ? ' ' : ''}<u class="slot"></u></span>`);
  $('tray').innerHTML = pieces(t);
  cards();
  const on = TEXT[cur].plan;
  [...$('strip').children].forEach((e, q) => {
    const all = TEXT.map((x, i) => i).filter(i => TEXT[i].plan.includes(q));
    e.classList.toggle('cur', on.includes(q));
    e.classList.toggle('ok', all.every(ready));
  });
}
function cards() {
  const st = state[cur];
  $('tray').querySelectorAll('.cd').forEach(e => { const j = +e.dataset.j; e.classList.toggle('used', j < st.n); e.classList.toggle('no', st.no.includes(j) && j >= st.n); });
}
function fly(el, to, done) {            // the card goes to its place in the sentence
  const st = $('stage').getBoundingClientRect(), a = el.getBoundingClientRect(), b = to.getClientRects()[0], f = $('fly');
  const fa = parseFloat(getComputedStyle(el).fontSize), fb = parseFloat(getComputedStyle(to).fontSize);
  f.textContent = el.textContent; f.style.fontSize = fb + 'px'; f.style.lineHeight = b.height / scale + 'px';
  const k = fa / fb, at = (x, y, z) => `translate(${(x - st.left) / scale}px, ${(y - st.top) / scale}px) scale(${z})`;
  const land = () => { f.style.opacity = 0; done(); };
  if (calm || !f.animate) return land();
  f.style.opacity = 1;
  const an = f.animate([{ transform: at(a.left + 26 * scale, a.top + (a.height - b.height * k) / 2, k) }, { transform: at(b.left, b.top, 1) }], { duration: 430, easing: 'cubic-bezier(.4,.05,.2,1)' });
  an.onfinish = land; an.oncancel = land;
}
function put(el) {
  const t = TEXT[cur], st = state[cur], j = +el.dataset.j;
  if (ready(cur) || j < st.n) return;
  if (j !== st.n) { if (!st.no.includes(j)) st.no.push(j); Drops.wrong(); return cards(); }
  st.n++; st.no = [];
  const slot = $('par').querySelector('.slot'), e = document.createElement('i');
  e.textContent = t.c[j]; e.className = 'wait';
  slot.before(e, ' ');
  if (ready(cur)) slot.remove();
  fly(el, e, () => e.classList.remove('wait'));
  cards();
  show(cur, amount(cur));
  if (!ready(cur)) return Drops.step(j);
  tip(false);
  const at = cur;
  setTimeout(() => {
    Drops.right();
    if (page !== TEXT[at].p + 1 || cur !== at) return;
    draw();
    const s = $('par').querySelector(`.s[data-i="${at}"]`);
    s.classList.add('fresh'); setTimeout(() => s.classList.remove('fresh'), 1500);
    Fx.go(TEXT[at].fx, TEXT[at].f, TEXT[at].at);
    bar();
    if (TEXT.every((_, i) => ready(i))) setTimeout(Drops.all, 900);
  }, 460);
}
function start(i) { cur = i; picked = null; tip(false); draw(); show(i, amount(i)); bar(); }

/* ---------- the card on the picture ---------- */
function tip(on, html) {
  if (html !== undefined) $('tip').innerHTML = html;
  $('tip').classList.toggle('on', on);
  $('help').classList.toggle('on', on && !(page === 1 && !asked));
}
function russian(on) {                  // the last page: the whole text in Russian, on request
  $('book').classList.toggle('ru', on);
  $('nt').textContent = on ? TITLE_RU : TITLE;
  $('help').classList.toggle('on', on);
}
function under() {                      // the last page: the card stands under its sentence, in the same column, and never cuts a line in two
  const t = $('tip'), k = $('cols').querySelector(`.s[data-i="${picked}"]`).closest('div'), b = $('book').getBoundingClientRect(), y = v => (v - b.top) / scale;
  const r = k.getBoundingClientRect(), lines = own => [...$('cols').querySelectorAll('.s')].filter(s => (+s.dataset.i === picked) === own).flatMap(s => [...s.getClientRects()]).filter(q => q.left < r.right && q.right > r.left).map(q => [y(q.top), y(q.bottom)]);
  const mine = lines(true), rest = lines(false), foot = y($('nb').getBoundingClientRect().bottom) + 10;
  Object.assign(t.style, { left: (r.left - b.left) / scale - 22 + 'px', width: r.width / scale + 44 + 'px', height: 'auto' });
  const h = t.offsetHeight, whole = v => rest.find(([a, z]) => a < v && v < z);
  let top = Math.max(...mine.map(l => l[1])) + 6, end = top + h, cut = whole(end);
  if (cut) end = cut[1] + 3;
  if (end > foot) { end = Math.min(...mine.map(l => l[0])) - 6; top = end - h; cut = whole(top); if (cut) top = cut[0] - 3; }
  t.style.top = top + 'px';
  t.style.height = end - top + 'px';
}
let asked = false;                      // the Russian of the model sentence has been asked for
const model = m => `<p lang="en"><em>Ex. 1</em>${marked(m[0], m.slice(1))}</p>`;
function help() {
  Drops.tap();
  if (page === 1) { asked = !asked; const m = PLAN[point].m; return tip(true, model(m.slice(0, 2)) + (asked ? `<p lang="ru">${m[2]}</p>` : '')); }
  if ($('tip').classList.contains('on')) return tip(false);
  if (page === LAST && picked === null) return russian(!$('book').classList.contains('ru'));
  if (page >= READ) { tip(true, `<p lang="ru">${TEXT[picked].ru}</p>`); return page === LAST && under(); }
  const t = TEXT[cur];
  tip(true, ready(cur) ? `<p lang="ru">${t.why}</p>` : `<p lang="ru">${t.ru}</p>${t.m ? model(t.m) : ''}`);
}

/* ---------- pages ---------- */
function bar() {
  const w = page >= PAR && page < READ, ok = w && ready(cur);
  $('bar').style.opacity = page ? 1 : 0;
  $('bar').style.visibility = page ? 'visible' : 'hidden';
  $('bar').classList.toggle('full', page === LAST);
  $('help').classList.toggle('hide', (page === 1 && point === null) || (page >= READ && page < LAST && picked === null));
  $('help').textContent = !w ? 'Перевод' : ok ? 'Почему?' : 'Подсказка';
  $('next').classList.toggle('wait', w && !ok);
  $('next').classList.toggle('ring', ok);
  $('menu').classList.toggle('hide', page === LAST);
  $('nextt').textContent = page === LAST ? 'Задания' : 'Дальше';
  $('nexti').classList.toggle('hide', page === LAST);
}
function go(p, end) {
  page = p; picked = point = null; asked = false;
  player.pause();
  russian(false);
  tip(false);
  const w = p >= PAR && p < READ, r = p >= READ && p < LAST;
  [['cover', p === 0], ['plan', p === 1], ['write', w], ['read', r], ['book', p === LAST]].forEach(([id, on]) => $(id).classList.toggle('on', on));
  $('view').style.visibility = p && p !== LAST ? 'visible' : 'hidden';
  document.querySelectorAll('.pt.on, .s.on').forEach(e => e.classList.remove('on'));
  $('tip').style.cssText = '';
  $(p === LAST ? 'book' : 'view').append($('tip'));           // the card with the Russian lies on the picture, on the last page on the sheet
  if (!p) document.querySelectorAll('.par').forEach((e, n) => e.classList.toggle('done', done(n + 1)));
  Snow.run(p === 0);
  Fx.stop();
  if (p === 1) { show(null); glide([.62, .55, 1]); }
  if (w) {
    const list = ofPar(p - 1);
    lay();
    const left = list.find(i => !ready(i));
    start(left === undefined ? list[list.length - 1] : left);
  }
  if (r) { [...$('read').children].forEach((c, i) => c.classList.toggle('hide', i !== p - READ)); show(ofPar(p === READ ? 1 : 3)[0]); }
  Ink.page('p' + p);
  bar();
}
function next() {
  if (page === LAST) { Drops.turn(); return go(0); }
  if (page >= PAR && page < READ) {
    if (!ready(cur)) return Drops.tap();
    const list = ofPar(page - 1), left = list.find(i => !ready(i));
    if (left !== undefined) { Drops.turn(); return start(left); }
  }
  Drops.turn();
  go(page + 1);
}
const done = n => ofPar(n).every(ready);       // a paragraph is written
const anew = n => { ofPar(n).forEach(i => { state[i].n = 0; state[i].no = []; }); Ink.forget('p' + (n + 1)); };
function open(p, one) {                 // from the list of tasks: a paragraph that is written begins again; "Пишем статью" goes on where it stopped
  if (one && done(p - 1)) anew(p - 1);
  if (p === PAR && !one) { let n = [1, 2, 3, 4].find(n => !done(n)); if (!n) { [1, 2, 3, 4].forEach(anew); n = 1; } p = n + 1; }
  go(p);
}
function back() { if (page > 0) { Drops.turn(); go(page - 1); } }
function sentence(el) {
  const i = +el.dataset.i, again = picked === i;
  tip(false);
  document.querySelectorAll('.s.on').forEach(e => e.classList.remove('on'));
  if (again && page < READ) { picked = null; Drops.tap(); player.pause(); return show(cur, amount(cur)); }
  if (page === LAST) {
    if (again) { picked = null; Drops.tap(); player.pause(); return; }
    russian(false);                       // a tap on a Russian sentence shows it in English
    el = $('cols').querySelector(`.s[data-i="${i}"]`);
  }
  picked = i;
  el.classList.add('on');
  if (page !== LAST) show(i, 1);
  say(TEXT[i].id);
  bar();
}
function choose(i) {                    // a point of the plan: its sentence in Ex. 1
  document.querySelectorAll('.pt.on').forEach(e => e.classList.remove('on'));
  point = i; asked = false;
  $('points').children[i].classList.add('on');
  glide(PLAN[i].at, 1);
  tip(true, model(PLAN[i].m.slice(0, 2)));
  Drops.tap();
  bar();
}

/* ---------- snow falls on the first page ---------- */
const Snow = (() => {
  const cv = $('flakes'), g = cv.getContext('2d');
  let id = 0, t0 = 0;
  const fl = Array.from({ length: 54 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 2 + (i % 5) * 1.15, v: .022 + (i % 5) * .009, p: Math.random() * 6 }));
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  const step = t => {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath();
    fl.forEach(f => {
      f.y += f.v * dt; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      const x = (f.x + Math.sin(t / 2300 + f.p) * .012) * cv.width, y = f.y * cv.height, r = f.r * Math.max(.6, scale);
      g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
    });
    g.fill();
    id = requestAnimationFrame(step);
  };
  return { size, run(on) { cancelAnimationFrame(id); id = 0; if (on && !calm) { t0 = performance.now(); id = requestAnimationFrame(step); } else g.clearRect(0, 0, cv.width, cv.height); } };
})();

/* ---------- size: the pages always fill the whole screen, nothing is cut off ---------- */
const grow = (el, top, low, high, room) => { let q = top; do { el.style.fontSize = q + 'px'; q -= .5; } while (high() > room() && q > low); };
function size() {
  const r = innerHeight / innerWidth, tall = r > 1.05;
  scale = tall ? innerWidth / (r > 1.6 ? 900 : 1080) : Math.min(innerWidth / 1600, innerHeight / 900);
  W = innerWidth / scale; H = innerHeight / scale;
  const s = $('stage');
  s.classList.toggle('tall', tall);
  s.classList.toggle('wide', r <= 1.6);
  s.classList.toggle('pad', !tall && H > 1000);
  Object.assign(s.style, { width: W + 'px', height: H + 'px', transform: `scale(${scale})` });
  s.style.setProperty('--w', W + 'px');
  s.style.setProperty('--side', tall ? '0%' : Math.min(53, Math.max(45, 80 * H / W)) + '%');      // a wider picture on a tablet, so that nobody is cut off
  Snow.size(); Ink.size(scale);
  const v = $('view');
  Paint.size(v.clientWidth, v.clientHeight, Math.min(1.5, scale * (devicePixelRatio || 1)));
  Fx.size(v.clientWidth, v.clientHeight, Math.min(2, scale * (devicePixelRatio || 1)));
  // the plan
  const pl = $('plan').firstElementChild, pts = [...pl.querySelectorAll('.pt')];
  let q = 37;
  do { $('ask').style.fontSize = q + 'px'; pts.forEach(e => { e.style.fontSize = q + 'px'; e.style.paddingBlock = `${q * .3}px ${q * .34}px`; }); q -= .5; } while (pl.offsetHeight > $('plan').clientHeight - 84 - 52 && q > 24);
  // the article
  [...$('read').children].forEach(c => { const hid = c.classList.contains('hide'); c.classList.remove('hide'); grow(c, 44, 26, () => c.offsetHeight, () => $('read').clientHeight - 84 - 40); c.classList.toggle('hide', hid); });
  // the whole text
  if (page === LAST) tip(false);
  const nb = $('nb');
  ['cols', 'rus'].forEach(k => grow($(k), 46, 24, () => $(k).offsetTop + $(k).offsetHeight + 14, () => nb.clientHeight));
  if (page >= PAR && page < READ) { lay(); draw(); }
  glide(point === null ? [.62, .55, 1] : PLAN[point].at);
}

/* ---------- taps ---------- */
const near = (e, root, sel, far) => {          // between two lines: the nearest sentence
  let best = null, d0 = far * scale;
  root.querySelectorAll(sel).forEach(s => [...s.getClientRects()].forEach(r => {
    const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
    if (d < d0) { d0 = d; best = s; }
  }));
  return best;
};
Input.init({
  ink: Ink,
  target(e) {
    const t = e.type === 'pointerdown' ? e.target : document.elementFromPoint(e.clientX, e.clientY);
    if (!t || !t.closest) return null;
    const el = t.closest('[data-tap]');
    if (el) return el;
    if (t.closest('#read')) return near(e, $('read'), '.txt:not(.hide) .s', 26);
    if (t.closest('#nb')) return near(e, $($('book').classList.contains('ru') ? 'rus' : 'cols'), '.s', 26);
    if (t.closest('#paper')) return near(e, $('par'), '.s', 16);
    return null;
  },
  onTap(el) {
    Drops.wake();
    const k = el.dataset.tap;
    if (k === 'tune') return Tune.tap();
    if (!Tune.first()) { Tune.stop(); if (k === 'task' || k === 'par') Drops.turn(); }
    if (k === 'task' || k === 'par') { open(+el.dataset.go, k === 'par'); }
    if (k === 'menu') { Drops.turn(); go(0); }
    if (k === 'next') next();
    if (k === 'back') back();
    if (k === 'pt') choose(+el.dataset.i);
    if (k === 'cd') put(el);
    if (k === 's') sentence(el);
    if (k === 'help') help();
    if (k === 'tip' && page !== 1) { Drops.tap(); tip(false); }
    if (k === 'pen') { const on = Ink.toggle(); $('pen').classList.toggle('on', on); $('pen').setAttribute('aria-pressed', on); }
    if (k === 'wipe') Ink.clear();
  },
});
Ink.watch(n => $('wipe').classList.toggle('hide', !n));
addEventListener('keydown', e => {
  if (/^(Arrow|Page)/.test(e.key)) Tune.stop();
  if (e.key === 'ArrowRight' || e.key === 'PageDown') page ? next() : go(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') back();
});
addEventListener('resize', size);
size();
go(0);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
