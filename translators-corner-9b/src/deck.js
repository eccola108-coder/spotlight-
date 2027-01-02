/* ------------------------------------------------------------------
   The deck. Every phrase of exercise 9b is a page of a pop-up book: a
   scene cut out of white paper, with the phrase in Russian above it.
   The pupil turns the paper wheel to the right words and pulls the tab
   "make" or "do": the page gets its colours, the pieces stand up again
   and the people do what the phrase says.
------------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const div = (cls, parent, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

/* the exercise, in the order of the book; card = the colour of the card behind the white paper */
const TASKS = [
  { ru: 'делать покупки', v: 'do', r: 'the shopping', scene: 'shop', card: '#a9a0cc' },
  { ru: 'заваривать чай', v: 'make', r: 'tea', scene: 'tea', card: '#c79aa0' },
  { ru: 'готовить украшения', v: 'make', r: 'decorations', scene: 'decor', card: '#8fa3c8' },
  { ru: 'приготовить блюдо', v: 'make', r: 'a dish', scene: 'dish', card: '#cf9f7e' },
  { ru: 'вытирать пыль', v: 'do', r: 'the dusting', scene: 'dust', card: '#8fae9f' },
  { ru: 'позвонить', v: 'make', r: 'a phone call', scene: 'phone', card: '#a894bd' },
  { ru: 'мыть посуду', v: 'do', r: 'the washing-up', scene: 'wash', card: '#82abb0' },
  { ru: 'выступать с речью', v: 'make', r: 'a speech', scene: 'speech', card: '#b98fa6' },
  { ru: 'делать доклад', v: 'make', r: 'a report', scene: 'report', card: '#9a9cc4' },
  { ru: 'делать домашнее задание', v: 'do', r: 'homework', scene: 'homework', card: '#c2a07c' }
];
/* the words on the wheel: only the words of the answers, mixed */
const WORDS = ['a speech', 'the washing-up', 'tea', 'homework', 'a report', 'decorations', 'the shopping', 'a phone call', 'the dusting', 'a dish'];
const START = [3, -4, 2, 5, -3, 4, -2, 3, -4, 2];        // how far the wheel stands from the answer at first

const N = TASKS.length, LAST = N + 1;                    // 0 cover, 1-10 pages, 11 all phrases
const S = { i: 0, done: TASKS.map(() => false), clean: TASKS.map(() => true), cover: false };
const verb = v => `<i class="${v[0]}">${v}</i>`;

let K = 1, OX = 0, OY = 0, cur = null, moving = false;
const view = $('view');
const mod = (a, n) => ((a % n) + n) % n;
const place = s => { s.style.transform = `translate(${OX}px,${OY}px) scale(${K})`; };
function fit() {
  const w = innerWidth, h = innerHeight - 76;
  K = Math.min(w / 1600, h / 1000); OX = (w - 1600 * K) / 2; OY = (h - 1000 * K) / 2;
  document.documentElement.style.setProperty('--k', K);
  document.querySelectorAll('.stage').forEach(place);
  Ink.size();
}

/* the same drawing in paper: the page in the tones of its card, the pieces in white */
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
function paper(html, a, b) {
  const A = rgb(a), B = rgb(b), C = new Map();
  const f = hex => { let t = C.get(hex); if (!t) { const c = rgb(hex.toLowerCase()), k = clamp(((c[0] * .32 + c[1] * .55 + c[2] * .13) / 255 - .25) / .67, 0, 1); t = '#' + A.map((q, i) => Math.round(lerp(q, B[i], k)).toString(16).padStart(2, '0')).join(''); C.set(hex, t); } return t; };
  return html.replace(/#[0-9a-f]{6}\b/gi, f).replace(/#fff\b/gi, b).replace(/id="([^"]+)"/g, 'id="$1p"').replace(/url\(#(?!glow)([^)]+)\)/g, 'url(#$1p)');
}
const pageOf = (html, card) => paper(html, shade(card, -.26), shade(card, .24));
const pieceOf = html => paper(html, '#b5a4b3', '#fffdf8');

/* pieces that stand up from the fold and lie down again */
class Pops {
  constructor(svg) {
    this.g = []; this.loose = [];
    for (const e of svg.children) { const b = e.getAttribute('data-b'); if (b !== null) this.g.push({ e, b: +b, d: +e.getAttribute('data-d') * 1.2 }); else if (e.tagName !== 'defs') this.loose.push(e); }
    this.len = Math.max(0, ...this.g.map(q => q.d)) + .6;
  }
  put(q, k) {
    if (k === q.k) return; q.k = k;
    if (k <= .004) { q.e.setAttribute('visibility', 'hidden'); return; } q.e.removeAttribute('visibility');
    if (k === 1) q.e.removeAttribute('transform'); else q.e.setAttribute('transform', `translate(800 ${q.b}) scale(${R((1 + (1 - Math.min(k, 1)) * .07) * 1000) / 1000} ${Math.round(k * 1000) / 1000}) translate(-800 ${-q.b})`);
  }
  over(v) { if (this.ov !== v) { this.ov = v; this.loose.forEach(e => { e.style.visibility = v ? '' : 'hidden'; }); } }
  up(t) { this.over(t >= this.len); this.g.forEach(q => { const x = clamp((t - q.d) / .6, 0, 1); this.put(q, x === 1 ? 1 : x === 0 ? 0 : 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2); }); return t >= this.len; }
  down(t) { this.over(false); this.g.forEach(q => { const x = clamp((t - (this.len - .6 - q.d) * .3) / .3, 0, 1); this.put(q, 1 - x * x); }); }
}

/* ---------- a slide with its scene ---------- */
class Slide {
  constructor(scene, card) {
    this.alive = true; this.t0 = null;
    this.el = div('slide', view); this.pic = div('pic', this.el);
    if (scene) {
      const sc = this.sc = SCENES[scene], a = this.stage(this.pic);
      const bg = el('svg', { viewBox: '0 0 1600 1000', class: 'col' }, a); this.html = bg.innerHTML = sc.bg();
      this.act = el('svg', { viewBox: '0 0 1600 1000', class: 'act col' }, a);
      this.pose = sc.build(this.act); this.frame(0, 0); this.card = card;
    }
    this.ui = this.stage(this.el);
    div('edge l', this.el); div('edge r', this.el); this.dim = div('dim', this.el);
  }
  stage(p) { const s = div('stage', p); place(s); return s; }
  frame(t, now) { this.pose(t, now); if (!now) this.pose(t, now); } // a single picture is posed twice: hands look for their places from where the person stands
  /* the white paper copy is what the pupil sees until the phrase is right */
  white() {
    const s = this.wh = this.stage(this.pic); s.classList.add('paper');
    s.innerHTML = `<svg viewBox="0 0 1600 1000">${pageOf(this.html, this.card)}</svg><svg viewBox="0 0 1600 1000" class="act">${pieceOf(this.act.innerHTML)}</svg>`;
    this.wp = new Pops(s.lastChild); this.wp.up(0);
  }
  /* slats close over the page and open again: behind them it has become coloured */
  async colour() {
    const n = 10, w = 100 / n, o = [...Array(n)].map((_, i) => { const e = div('slat', this.pic); e.style.left = i * w + '%'; e.style.width = w + .3 + '%'; e.style.transformOrigin = i & 1 ? '100% 50%' : '0 50%'; e.animate([{ transform: 'scaleX(0)', easing: 'ease-in' }, { transform: 'scaleX(1)', offset: .42 }, { transform: 'scaleX(1)', offset: .58, easing: 'ease-out' }, { transform: 'scaleX(0)' }], { duration: 860, delay: i * 18, fill: 'both' }); return e; });
    await this.wait(460); this.cp = new Pops(this.act); this.cp.up(0); this.on(); this.wh.remove(); this.wh = this.wp = null;
    this.wait(660).then(() => o.forEach(e => e.remove())); await this.wait(250);
    this.rise = performance.now();
  }
  wait(ms) { return new Promise(r => setTimeout(() => { if (this.alive) r(); }, ms)); } // never wakes up on a slide that has been left
  on() { this.el.classList.add('on'); }
  enter() { if (this.wp) this.riseW = performance.now() + 60; }
  play() { this.t0 = performance.now() / 1000; this.ended = false; }
  finish() { this.t0 = null; this.ended = true; if (this.pose) this.frame(this.sc.dur, 0); }
  tick(ms) {
    const now = ms / 1000;
    if (this.riseW && this.wp && this.wp.up((ms - this.riseW) / 1000)) this.riseW = 0;
    if (this.foldW && this.wp) this.wp.down((ms - this.foldW) / 1000);
    if (this.rise && this.cp.up((ms - this.rise) / 1000)) { this.rise = 0; this.cp = null; }
    if (this.pose && this.el.classList.contains('on')) {
      if (this.t0 !== null) { const t = now - this.t0; if (t >= this.sc.dur) this.finish(); else this.frame(Math.max(t, .001), now); }
      else if (!this.slow || ms - this.slow > 90) { this.slow = ms; this.frame(this.ended ? this.sc.dur : 0, now); } // a still picture: only the eyes blink
    }
    if (this.step) this.step(ms);
  }
  touchable(ok) { this.el._soft = true; this.el._tap = () => { if (ok() && this.t0 === null) { Snd.tap(); this.play(); } }; } // a tap on the picture: once more
  leave() { this.alive = false; }
}

/* ---------- the paper wheel (only its upper part is seen through the window of the page) ---------- */
const STEP = 11, RAD = 1800, ARC = RAD * STEP * Math.PI / 180, MK = '<svg viewBox="0 0 42 42"><path class="x" d="M14 14l14 14M28 14L14 28"/><path class="y" d="M12 22l6 6 12-14"/></svg>';
const polar = (r, a) => [R(800 + r * Math.sin(a * Math.PI / 180)), R(2646 - r * Math.cos(a * Math.PI / 180))];
const sector = (r1, r2, a1, a2) => { const [a, b, c, d] = [polar(r2, a1), polar(r2, a2), polar(r1, a2), polar(r1, a1)]; return `M${a}A${r2} ${r2} 0 0 1 ${b}L${c}A${r1} ${r1} 0 0 0 ${d}Z`; };
class Wheel {
  constructor(parent, start, slide) {
    this.p = this.goal = start; this.s = slide; this.miss = 0; const e = this.el = div('disc', parent);
    this.f = WORDS.map((w, i) => div('tile' + (i & 1 ? ' odd' : ''), e, `<svg viewBox="600 772 400 150"><path d="${sector(1728, 1872, -5.53, 5.53)}"/></svg><span>${w}</span>`));
  }
  controls(parent) { // after the page has been laid over the wheel
    const g = div('grip', parent); div('mk', this.el, MK); parent.appendChild(this.el.lastChild); this.mk = parent.lastChild;
    let x0 = 0, p0 = 0, log = [];
    g._tap = p => { if (this.still()) return; const d = (p.x - OX) / K - 800; if (Math.abs(d) > 168) { this.touch(); this.to(Math.round(this.goal) + Math.sign(d)); } };
    g._drag = {
      start: p => { if (this.still()) { log = null; return; } this.touch(); this.hold = true; x0 = p.x; p0 = this.p; log = [[performance.now(), p.x]]; },
      move: p => { if (!log) return; this.p = this.goal = p0 - (p.x - x0) / K / ARC; log.push([performance.now(), p.x]); if (log.length > 6) log.shift(); },
      end: p => { if (!log) return; this.hold = false; const t = performance.now(), a = log.find(q => t - q[0] < 110) || log[log.length - 1], v = t - a[0] > 8 ? (p.x - a[1]) / (t - a[0]) : 0, to = Math.round(this.p - clamp(v / K * .62, -4, 4)), d = p.x - x0; this.to(to === Math.round(p0) && Math.abs(d) / K > 70 ? to - Math.sign(d) : to); },
      cancel: () => { if (!log) return; this.hold = false; this.to(Math.round(this.p)); }
    };
    this.grip = g;
  }
  still() { return this.s.busy || this.locked; }
  touch() { this.s.touched = true; this.s.calm(); }
  to(g) { this.goal = g; }
  get word() { return WORDS[mod(Math.round(this.goal), N)]; }
  settled() { return !this.hold && Math.abs(this.p - this.goal) < .01; }
  tick(dt) {
    if (!this.hold) { const d = this.goal - this.p; if (Math.abs(d) < .002) this.p = this.goal; else this.p += d * (1 - Math.exp(-dt * 9)); }
    if (this.p !== this.was) { const a = Math.round(this.p), b = this.was === undefined ? a : Math.round(this.was); if (a !== b) Snd.turn(); this.was = this.p; this.draw(); }
  }
  draw() {
    const c = mod(Math.round(this.p), N);
    this.f.forEach((f, i) => { let d = mod(i - this.p, N); if (d > N / 2) d -= N; const v = Math.abs(d) < 2.1; if (f._v !== v) { f._v = v; f.style.visibility = v ? '' : 'hidden'; } if (v) { f.style.transform = `rotate(${Math.round(d * STEP * 1000) / 1000}deg)`; f.lastChild.style.transform = `scale(${Math.round((1 - .17 * Math.min(1, Math.abs(d))) * 1000) / 1000})`; } if (f._c !== (i === c)) { f._c = i === c; f.classList.toggle('c', f._c); } });
  }
  state(s) { [this.el, this.mk.parentNode === this.el ? this.el : this.box].forEach(e => { e.classList.toggle('ok', s === 'ok'); e.classList.toggle('bad', s === 'bad'); }); }
  mark(ok) { this.state(ok ? 'ok' : 'bad'); if (ok) { this.locked = true; this.grip.style.cursor = 'default'; this.f.forEach(f => f.classList.remove('warm')); } else this.miss++; }
  hint(word) { this.f[WORDS.indexOf(word)].classList.add('warm'); }
}

/* ---------- a tab of paper: pulled down with a finger or with a tap ---------- */
const REST0 = -58;
class Tab {
  constructor(parent, v, slide) {
    this.v = v; this.s = slide; this.y = REST0; this.goal = REST0; div('slit', parent).style.left = (v === 'make' ? 58 : 1330) + 'px';
    const e = this.el = document.createElement('button'); e.className = 'tab ' + v; e.setAttribute('aria-label', v); parent.appendChild(e);
    this.strip = div('strip', e, `<span>${v}</span><svg viewBox="0 0 44 24"><path d="M6 5L22 18 38 5"/></svg>`); div('mk', e, MK);
    let y0 = 0;
    e._tap = () => { if (!this.still()) { slide.touched = true; this.pull(); } };
    e._drag = {
      start: p => { this.go = !this.still(); if (this.go) { slide.touched = true; slide.calm(); this.hold = true; y0 = p.y; } },
      move: p => { if (this.go) this.y = this.goal = clamp(REST0 + (p.y - y0) / K, REST0, 6); },
      end: () => { if (!this.go) return; this.hold = false; if (this.y > -26) this.pull(); else this.goal = REST0; },
      cancel: () => { if (this.go) { this.hold = false; this.goal = REST0; } }
    };
  }
  still() { return this.s.busy || this.off; }
  pull() { this.goal = 0; this.s.check(this); }
  back() { this.goal = REST0; }
  disable() { this.off = true; this.el.classList.add('off'); }
  mark(s) { this.el.classList.toggle('ok', s === 'ok'); this.el.classList.toggle('bad', s === 'bad'); }
  tick(dt) { if (!this.hold) { const d = this.goal - this.y; this.y = Math.abs(d) < .3 ? this.goal : this.y + d * (1 - Math.exp(-dt * 15)); } if (this.y !== this.was) { this.was = this.y; this.strip.style.transform = `translateY(${R(this.y)}px)`; } }
}

/* ---------- one phrase of the exercise ---------- */
const PAGE = '#a596bd', HOLE = sector(1736, 1864, -16.3, 16.3);
class Task extends Slide {
  constructor(n) {
    const T = TASKS[n]; super(T.scene, T.card); this.n = n; this.T = T;
    div('ru', this.ui, `Choose ${verb('make')} or ${verb('do')}:<b>${T.ru}</b>`);
    const dk = this.desk = div('desk', this.ui);
    el('svg', { viewBox: '0 0 1600 1000' }, dk).innerHTML = `<path d="M-2400 760H4000V1000H-2400Z" fill="#4b3c62"/>`;
    this.W = new Wheel(dk, WORDS.indexOf(T.r) + START[n], this);
    el('svg', { viewBox: '0 0 1600 1000' }, dk).innerHTML = `<path d="${sector(1736, 1864, -16.3, -5.54)}${sector(1736, 1864, 5.54, 16.3)}" fill="#4b3c62" opacity=".15"/><path fill-rule="evenodd" d="M-2400 742H4000V3400H-2400Z${HOLE}" fill="${PAGE}"/>` +
      `<path d="M-2400 742H4000V752H-2400Z" fill="${shade(PAGE, .4)}"/><path d="M-2400 730H4000V742H-2400Z" fill="#3d3552" opacity=".22"/><path d="${HOLE}" fill="none" stroke="${shade(PAGE, -.3)}" stroke-width="8" stroke-linejoin="round"/><path d="${HOLE}" fill="none" stroke="#fbf3e6" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M${polar(1864, -5.54)}L${polar(1736, -5.54)}M${polar(1864, 5.54)}L${polar(1736, 5.54)}" stroke="#d9a557" stroke-width="7" stroke-linecap="round"/><path d="M784 764H816L800 788Z" fill="#d9a557" stroke="#d9a557" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M${polar(1716, -15)}A1716 1716 0 0 1 ${polar(1716, 15)}" fill="none" stroke="${shade(PAGE, -.12)}" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round"/>`;
    const box = this.W.box = div('disc', dk); this.W.controls(box);
    this.tabs = ['make', 'do'].map(v => new Tab(dk, v, this));
    div('sub', this.ui, `<p>${verb(T.v)} ${T.r}</p>`);
    this.touchable(() => S.done[n] && !this.busy);
    if (S.done[n]) { this.el.classList.add('solved'); this.on(); this.desk.style.transition = 'none'; this.finish(); } // coming back to a finished page
    else { this.white(); this.born = performance.now(); this.nudge = n === 0; }
  }
  calm() { this.W.state(this.W.locked ? 'ok' : ''); this.tabs.forEach(t => { if (!t.right) t.mark(''); }); }
  async check(tab) {
    if (this.busy || S.done[this.n]) return; this.busy = true; this.calm(); Snd.clap(); if (this.riseW) { this.wp.up(9); this.riseW = 0; }
    const t0 = performance.now(), W = this.W; while (!W.settled() && performance.now() - t0 < 1500) await this.wait(40);
    await this.wait(300);
    const a = tab.v === this.T.v, b = W.word === this.T.r; W.mark(b); tab.mark(a ? 'ok' : 'bad');
    if (a) { tab.right = true; this.tabs.forEach(t => { if (t !== tab) t.disable(); }); }
    if (!a || !b) { S.clean[this.n] = false; Snd.wrong(); if (!b && W.miss > 1) W.hint(this.T.r); await this.wait(420); tab.back(); await this.wait(220); this.busy = false; return; }
    S.done[this.n] = true; Snd.win(); await this.wait(380);
    this.foldW = performance.now(); await this.wait(330); await this.colour(); await this.wait(420);
    this.el.classList.add('solved'); bar(); await this.wait(Math.max(0, this.cp ? this.cp.len * 1000 - 380 : 0)); this.play(); this.busy = false;
  }
  step(ms) {
    const dt = Math.min(.05, (ms - (this.ms || ms)) / 1000); this.ms = ms;
    if (this.nudge && !this.touched) { const u = (ms - this.born - 2300) / 1700, w = u > 0 && u < 1 ? Math.sin(u * Math.PI * 2) * .3 * Math.sin(u * Math.PI) : 0; this.W.p = this.W.goal + w; }
    this.W.tick(dt); this.tabs.forEach(t => t.tick(dt));
  }
}

/* ---------- cover ---------- */
class Cover extends Slide {
  constructor() {
    super('cover', '#a894bd');
    div('ex', this.ui, `Give the English equivalents.<br>Choose ${verb('make')} or ${verb('do')}.<small>Exercise 9b</small>`);
    const b = document.createElement('button'); b.className = 'start'; b.textContent = 'Start'; b._tap = () => go(1); this.ui.appendChild(b);
    this.on(); this.cp = new Pops(this.act); this.cp.up(0);
  }
  enter() { this.rise = performance.now() + (S.cover ? 60 : 350); S.cover = true; this.wait(1000).then(() => this.play()); }
}

/* ---------- the end: all ten phrases; a tap opens the English and the little page comes to life ---------- */
const STARS = `<svg class="st" viewBox="-36 -36 72 72"><circle r="35" fill="#4b3c62"/>${STAR(0, 1, .68, '#f6c25a')}</svg>`; // right at the first try
class End extends Slide {
  constructor() {
    super(null); this.pic.className = 'pic wall'; this.ui.classList.add('fin'); div('', this.ui).outerHTML = `<h1>Give the English equivalents. Choose make or do:</h1>`;
    TASKS.forEach((T, i) => {
      const e = div('fr', this.ui, `<div class="im"></div>${S.done[i] && S.clean[i] ? STARS : ''}<div class="cap"><u>${T.ru}</u><b>${verb(T.v)} ${T.r}</b><em></em></div>`);
      e.style.left = 52 + (i % 5) * 302 + 'px'; e.style.top = 92 + Math.floor(i / 5) * 452 + 'px';
      const sc = SCENES[T.scene], im = e.firstChild, mk = (h, c) => `<svg class="${c}" viewBox="196 92 1208 895" preserveAspectRatio="xMidYMid slice">${h}</svg>`, t = document.createElementNS(NS, 'svg'), pose = sc.build(t);
      pose(0, 0); pose(0, 0);
      if (S.done[i]) { pose(sc.dur, 0); pose(sc.dur, 0); im.className = 'im on'; im.innerHTML = mk(sc.bg(), ''); t.setAttribute('viewBox', '196 92 1208 895'); t.setAttribute('preserveAspectRatio', 'xMidYMid slice'); im.appendChild(t); }
      else { im.className = 'im paper'; im.innerHTML = mk(pageOf(sc.bg(), T.card) + pieceOf(t.innerHTML), ''); }
      e._tap = () => { if (!S.done[i]) { go(i + 1); return; } Snd.tap(); if (this.live && this.live.pose !== pose) this.live.pose(this.live.dur, 0); this.live = e.classList.toggle('open') ? { pose, dur: sc.dur, pops: new Pops(t), b: performance.now() } : null; if (!this.live) pose(sc.dur, 0); };
    });
  }
  step(ms) {
    const L = this.live; if (!L) return; const t = (ms - L.b) / 1000;
    if (L.pops) { if (L.pops.up(t)) { L.pops = null; L.b = ms; } else L.pose(0, ms / 1000); return; }
    if (t >= L.dur) { L.pose(L.dur, 0); this.live = null; } else L.pose(Math.max(t, .001), ms / 1000);
  }
}

/* ---------- moving between slides: a page is turned ---------- */
const make = i => i === 0 ? new Cover() : i <= N ? new Task(i - 1) : new End();
function go(i, jump) {
  i = clamp(i, 0, LAST); if (moving || (cur && i === S.i && !jump)) return;
  Input.drop(); Ink.clear(); const old = cur, fwd = i >= S.i; S.i = i; if (old && !jump) Snd.tap();
  const nw = cur = make(i); bar();
  if (!old) { nw.enter(); return; }
  old.leave();
  if (jump) { old.el.remove(); nw.enter(); return; }
  moving = true; const top = fwd ? old : nw, low = fwd ? nw : old, D = 760, o = { duration: D, easing: fwd ? 'cubic-bezier(.5,.05,.55,.95)' : 'cubic-bezier(.4,.05,.35,1)', fill: 'both' };
  top.el.style.zIndex = 3; top.el.style.transformOrigin = '0 50%'; top.el.style.willChange = 'transform';
  const flat = { transform: 'perspective(3200px) rotateY(0deg)' }, open = { transform: 'perspective(3200px) rotateY(-94deg)' };
  const an = top.el.animate(fwd ? [flat, open] : [open, flat], o), dm = low.dim.animate(fwd ? [{ opacity: .42 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: .42 }], o);
  setTimeout(() => { an.cancel(); dm.cancel(); nw.el.style.zIndex = nw.el.style.willChange = ''; old.el.remove(); moving = false; nw.enter(); }, D + 20);
}
function again() { const i = S.i; if (moving || i < 1 || i > N) return; Snd.tap(); S.done[i - 1] = false; S.clean[i - 1] = true; go(i, true); }
function restart() { S.done.fill(false); S.clean.fill(true); go(0); }

const NEXT = $('next').innerHTML;
function bar() {
  const i = S.i, task = i >= 1 && i <= N;
  $('back').style.visibility = i ? 'visible' : 'hidden'; $('again').style.visibility = task ? 'visible' : 'hidden';
  [...$('prog').children].forEach((e, k) => { e.classList.toggle('done', S.done[k]); e.classList.toggle('cur', i === k + 1); });
  $('next').classList.toggle('go', task && S.done[i - 1]);
  $('next').innerHTML = i === LAST ? '<span>Сначала</span><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/></svg>' : NEXT;
}

function start(d) {
  if (d && typeof d.i === 'number') Object.assign(S, { i: clamp(d.i, 0, LAST), done: d.done || S.done, clean: d.clean || S.clean, cover: true });
  Pen.cv = $('ink'); Pen.cx = Pen.cv.getContext('2d');
  $('bar')._bar = true;
  const fwd = () => S.i === LAST ? restart() : go(S.i + 1), rev = () => go(S.i - 1);
  $('back')._tap = rev; $('next')._tap = fwd; $('again')._tap = again;
  $('pen')._tap = () => { Pen.on = !Pen.on; document.body.classList.toggle('pen', Pen.on); Snd.tap(); };
  $('wipe')._tap = () => { Ink.clear(); Snd.tap(); };
  $('prog').innerHTML = TASKS.map((_, k) => `<i>${k + 1}</i>`).join(''); [...$('prog').children].forEach((e, k) => { e._tap = () => go(k + 1); });
  addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') fwd(); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') rev();
    else if (cur && cur.W && !cur.W.still() && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { cur.W.touch(); cur.W.to(Math.round(cur.W.goal) + (e.key === 'ArrowDown' ? 1 : -1)); }
  });
  fit(); addEventListener('resize', fit);
  go(S.i, true);
  const loop = ms => { requestAnimationFrame(loop); if (cur && !moving) cur.tick(ms); }; requestAnimationFrame(loop);
}
const boot = d => (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('600 46px Fredoka'), document.fonts.load('700 88px Fredoka'), document.fonts.load('900 32px Nunito', 'Я')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => start(d), () => start(d));
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ i: S.i, done: S.done, clean: S.clean }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
