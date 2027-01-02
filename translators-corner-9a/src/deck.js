/* ------------------------------------------------------------------
   The deck. Every phrase of exercise 9a is a frame of an old film:
   black and white, with its title in Russian. The pupil turns two film
   drums (verb + the rest) to the English phrase and claps "Action!":
   the frame becomes coloured and moves, the phrase is its subtitle.
------------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const div = (cls, parent, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

/* the exercise, in the order of the book */
const TASKS = [
  { ru: 'быть взволнованным', v: 'be', r: 'excited', scene: 'excited' },
  { ru: 'работать в саду', v: 'do', r: 'the gardening', scene: 'garden' },
  { ru: 'украшать улицы', v: 'decorate', r: 'the streets', scene: 'street' },
  { ru: 'праздновать Новый год', v: 'celebrate', r: 'New Year', scene: 'newyear' },
  { ru: 'обмениваться подарками', v: 'exchange', r: 'gifts', scene: 'gifts' },
  { ru: 'наблюдать салют', v: 'watch', r: 'the fireworks', scene: 'fireworks' },
  { ru: 'хорошо проводить время', v: 'have', r: 'a good time', scene: 'fair' }
];
/* the words on the drums: only the words of the answers, mixed so that no two pairs stand side by side in the same way */
const VERBS = ['watch', 'be', 'exchange', 'do', 'have', 'decorate', 'celebrate'];
const RESTS = ['the fireworks', 'the streets', 'the gardening', 'excited', 'New Year', 'a good time', 'gifts'];
const START = [[4, 2], [3, 4], [2, 3], [4, 5], [3, 2], [5, 3], [2, 4]];   // how far each drum stands from the answer at first

const N = TASKS.length, LAST = N + 1, LEAD = N + 2, FILM = N + 3;        // 0 cover, 1-7 frames, 8 all frames, then the film: 3-2-1 and seven clips
const S = { i: 0, done: TASKS.map(() => false), clean: TASKS.map(() => true), cover: false };

let K = 1, OX = 0, OY = 0, cur = null, moving = false;
const view = $('view');
const toStage = p => ({ x: (p.x - OX) / K, y: (p.y - OY) / K });
const mod = (a, n) => ((a % n) + n) % n;
const place = s => { s.style.transform = `translate(${OX}px,${OY}px) scale(${K})`; };

function fit() {
  const w = innerWidth, h = innerHeight - 76;
  K = Math.min(w / 1600, h / 1000); OX = (w - 1600 * K) / 2; OY = (h - 1000 * K) / 2;
  document.documentElement.style.setProperty('--k', K);
  document.querySelectorAll('.stage').forEach(place);
  if (cur && cur.sky) cur.skySize();
  Ink.size();
}

/* the same drawing in the tones of an old film */
const TONE = new Map();
function tone(hex) {
  hex = hex.toLowerCase(); let t = TONE.get(hex);
  if (!t) {
    const n = parseInt(hex.slice(1), 16), L = clamp(((n >> 16) * .32 + (n >> 8 & 255) * .55 + (n & 255) * .13) / 255, 0, 1), k = clamp((L - .2) / .76, 0, 1), m = k * k * (3 - 2 * k) * .45 + k * .55;
    t = '#' + [[40, 242], [35, 234], [46, 219]].map(q => Math.round(lerp(q[0], q[1], m)).toString(16).padStart(2, '0')).join(''); TONE.set(hex, t);
  }
  return t;
}
const mono = html => html.replace(/#[0-9a-f]{6}\b/gi, tone).replace(/#fff\b/gi, '#f4ecdd').replace(/id="([^"]+)"/g, 'id="$1m"').replace(/url\(#(?!glow)([^)]+)\)/g, 'url(#$1m)');

/* ---------- Kino, the little projector: its reels turn with the drums ---------- */
class Kino {
  constructor(parent, x, y) {
    const c = '#6b8f93', d = shade(c, -.18), s = el('svg', { viewBox: '0 0 1600 1000' }, parent); this.x = x; this.y = y;
    this.beam = grp(s, `<defs><linearGradient id="bm" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff3cf" stop-opacity=".85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></linearGradient></defs><path d="M${x + 122} ${y - 104}L1700 -120V640L${x + 126} ${y - 58}Z" fill="url(#bm)"/>`, { opacity: 0 });
    this.g = el('g', {}, s);
    grp(this.g, `<ellipse cx="6" cy="4" rx="96" ry="12" fill="#2f2843" opacity=".3"/><path d="M-46-26L-58 0M44-26L56 0" stroke="#4f4160" stroke-width="15" stroke-linecap="round"/><path d="M-44-140L-50-176M30-136L38-166" stroke="${d}" stroke-width="16" stroke-linecap="round"/>`);
    const reel = (r, a) => grp(this.g, `<circle r="${r}" fill="#4f4160"/><circle r="${r - 5}" fill="${a}"/>${[0, 72, 144, 216, 288].map(q => `<circle cx="0" cy="${-r * .56}" r="${r * .21}" transform="rotate(${q})" fill="#4f4160"/>`).join('')}<circle r="${r * .16}" fill="#4f4160"/>`);
    this.r1 = reel(50, '#eadbc3'); this.r2 = reel(41, '#e3c48a');
    this.b = grp(this.g, `<path d="M64-116H98V-46H64Z" fill="${d}"/><path d="M96-124H118Q124-124 124-116V-46Q124-38 118-38H96Z" fill="#4f4160"/><ellipse cx="122" cy="-81" rx="9" ry="36" fill="#8d9bb5"/><path d="M-84-122Q-84-144-62-144H48Q70-144 70-122V-42Q70-20 48-20H-62Q-84-20-84-42Z" fill="${c}"/><path d="M-84-62V-42Q-84-20-62-20H48Q70-20 70-42V-62Q-8-34-84-62Z" fill="${d}" opacity=".75"/><path d="M-66-128Q-34-136 0-134" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".4"/><ellipse cx="-58" cy="-66" rx="12" ry="8" fill="#e39a92" opacity=".75"/><ellipse cx="46" cy="-66" rx="12" ry="8" fill="#e39a92" opacity=".75"/>`);
    this.glass = el('ellipse', { cx: 122, cy: -81, rx: 9, ry: 36, fill: '#fff6d8', opacity: 0 }, this.b);
    this.eo = grp(this.b, `<g fill="#fff"><ellipse cx="-32" cy="-94" rx="18" ry="21"/><ellipse cx="20" cy="-94" rx="18" ry="21"/></g>`);
    this.pu = grp(this.eo, `<g fill="${INK}"><circle cx="-32" cy="-94" r="10.5"/><circle cx="20" cy="-94" r="10.5"/></g><g fill="#fff"><circle cx="-28" cy="-99" r="3.8"/><circle cx="24" cy="-99" r="3.8"/></g>`);
    this.eh = grp(this.b, `<path d="M-48-88Q-32-110-16-88M4-88Q20-110 36-88" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`);
    this.m = el('path', { d: '', stroke: INK, 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.b);
    this.a1 = 0; this.a2 = 0; this.mood('open'); this.look(0, 0); this.set();
  }
  mood(m) { at(this.eo, { display: m === 'happy' ? 'none' : 'inline' }); at(this.eh, { display: m === 'happy' ? 'inline' : 'none' }); at(this.m, m === 'happy' ? { d: 'M-24-64Q-6-38 12-64Z', fill: '#8a3f46' } : m === 'oops' ? { d: 'M-16-54Q-6-64 4-54', fill: 'none' } : { d: 'M-18-62Q-6-50 6-62', fill: 'none' }); }
  look(x, y) { at(this.pu, { transform: `translate(${R(x * 7)} ${R(y * 8)})` }); }
  set(hop = 0, tilt = 0) { at(this.g, { transform: tr(this.x, this.y - hop, tilt) }); at(this.r1, { transform: tr(-50, -196, this.a1) }); at(this.r2, { transform: tr(40, -184, this.a2) }); }
  shine(o) { at(this.beam, { opacity: R(o * 100) / 100 }); at(this.glass, { opacity: R(clamp(o * 1.6, 0, 1) * 10) / 10 }); }
}

/* ---------- a slide with its scene ---------- */
class Slide {
  constructor(scene) {
    this.alive = true; this.t0 = null; this.extra = [];
    this.el = div('slide', view); this.pic = div('pic', this.el);
    if (scene) {
      const sc = this.sc = SCENES[scene], a = this.stage(this.pic);
      const bg = el('svg', { viewBox: '0 0 1600 1000' }, a); this.html = bg.innerHTML = sc.bg();
      if (sc.paint) { this.sky = document.createElement('canvas'); this.pic.appendChild(this.sky); this.skySize(); }
      const b = sc.paint ? this.stage(this.pic) : a;
      this.act = el('svg', { viewBox: '0 0 1600 1000', class: 'act' }, b);
      this.pose = sc.build(this.act); this.frame(0, 0);
    }
    this.ui = this.stage(this.el);
    div('perf l', this.el); div('perf r', this.el);
  }
  stage(p) { const s = div('stage', p); place(s); return s; }
  skySize() { const c = this.sky, d = Math.min(1.5, devicePixelRatio || 1), w = innerWidth, h = innerHeight - 76; c.width = Math.round(w * d); c.height = Math.round(h * d); this.skyK = [K * d, OX * d, OY * d]; if (this.pose) this.paint(this.last || 0); }
  paint(t) { const c = this.sky.getContext('2d'), k = this.skyK; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.sky.width, this.sky.height); if (t <= 0) return; c.setTransform(k[0], 0, 0, k[0], k[1], k[2]); this.sc.paint(c, t, this.extra); }
  frame(t, now) { this.last = t; this.pose(t, now); if (this.sky) this.paint(t); }
  /* the black-and-white copy lies on top until the phrase is right */
  veil() {
    this.mo = div('mono', this.pic); const s = this.stage(div('', this.mo));
    s.innerHTML = `<svg viewBox="0 0 1600 1000">${mono(this.html)}${mono(this.act.innerHTML)}</svg>`;
  }
  wipe(ms = 1250) { // a bar of light runs over the frame and leaves colour behind it
    const o = { duration: ms, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' }, b = div('bar0', this.pic);
    this.mo.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], o); this.mo.firstChild.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], o);
    b.style.opacity = 1; b.animate([{ transform: 'none' }, { transform: `translateX(${innerWidth}px)` }], o);
    return this.wait(ms + 30).then(() => { b.remove(); this.mo.remove(); this.mo = null; });
  }
  wait(ms) { return new Promise(r => setTimeout(() => { if (this.alive) r(); }, ms)); } // never wakes up on a slide that has been left
  on() { this.el.classList.add('on'); }
  play() { this.t0 = performance.now() / 1000; this.ended = false; }
  finish() { this.t0 = null; this.ended = true; if (this.pose) this.frame(this.sc.dur, 0); if (this.after) this.after(); }
  tick(ms) {
    const now = ms / 1000;
    if (this.extra.length) { this.extra.forEach(e => { e.u = now - e.t; }); this.extra = this.extra.filter(e => e.u < 3); }
    if (this.pose) {
      if (this.t0 !== null) { const t = now - this.t0; if (t >= this.sc.dur) this.finish(); else this.frame(Math.max(t, .001), now); }
      else if (this.extra.length || this.had) { this.had = this.extra.length; this.frame(this.ended ? this.sc.dur : 0, now); }
      else if (!this.slow || ms - this.slow > 90) { this.slow = ms; this.last = this.ended ? this.sc.dur : 0; this.pose(this.last, now); } // a still picture: only the eyes blink
    }
    if (this.step) this.step(ms);
  }
  /* a finger tap on the picture: the scene plays again; over the river a new firework goes up */
  touchable(ok) {
    this.el._soft = true;
    this.el._tap = p => {
      if (!ok()) return; const q = toStage(p); q.y -= 52;
      if (this.sky && q.y < 600) { Snd.tap(); this.extra.push({ x: q.x, y: clamp(q.y, 150, 520), r: 150 + Math.random() * 70, k: Math.floor(Math.random() * 5), n: Math.floor(Math.random() * 999), t: performance.now() / 1000, u: 0 }); if (this.extra.length > 6) this.extra.shift(); return; }
      if (this.t0 === null) { Snd.tap(); this.play(); }
    };
  }
  subtitle(T) { if (!this.sb) this.sb = div('sub', this.ui, `<p><i>${T.v}</i> ${T.r}</p>`); }
  leave() { this.alive = false; }
}

/* ---------- a drum with seven faces ---------- */
const STEP = 2 * Math.PI / 7, APO = 46 / Math.tan(STEP / 2);
class Drum {
  constructor(parent, words, x, w, cls, start, slide) {
    this.words = words; this.p = this.goal = start; this.v = 0; this.s = slide; this.miss = 0;
    const e = this.el = div('drum ' + cls, parent); e.style.left = x + 'px'; e.style.width = w + 'px';
    this.f = words.map(t => div('face', e, `<span>${t}</span>`)); div('shade', e);
    div('mk', e, '<svg viewBox="0 0 42 42"><path class="x" d="M14 14l14 14M28 14L14 28"/><path class="y" d="M12 22l6 6 12-14"/></svg>');
    let y0 = 0, p0 = 0, log = [];
    e._tap = p => { if (this.still()) return; const r = e.getBoundingClientRect(), d = (p.y - r.top - r.height / 2) / K; if (Math.abs(d) > 32) { this.touch(); this.to(Math.round(this.goal) + Math.sign(d)); } };
    e._drag = {
      start: p => { if (this.still()) { log = null; return; } this.touch(); this.hold = true; y0 = p.y; p0 = this.p; log = [[performance.now(), p.y]]; },
      move: p => { if (!log) return; this.p = this.goal = p0 - (p.y - y0) / K / 88; log.push([performance.now(), p.y]); if (log.length > 6) log.shift(); },
      end: p => { if (!log) return; this.hold = false; const t = performance.now(), a = log.find(q => t - q[0] < 110) || log[log.length - 1], v = t - a[0] > 8 ? (p.y - a[1]) / (t - a[0]) : 0; this.to(Math.round(this.p - clamp(v / K * 1.9, -4, 4))); },
      cancel: () => { if (!log) return; this.hold = false; this.to(Math.round(this.p)); }
    };
    this.draw();
  }
  still() { return this.s.busy || this.locked; }
  touch() { this.s.touched = true; if (this.el.classList.contains('bad')) this.el.classList.remove('bad'); }
  to(g) { this.goal = g; }
  get at() { return mod(Math.round(this.goal), 7); }
  get word() { return this.words[this.at]; }
  settled() { return !this.hold && Math.abs(this.p - this.goal) < .01; }
  tick(dt) {
    if (!this.hold) { const d = this.goal - this.p; if (Math.abs(d) < .003) this.p = this.goal; else this.p += d * (1 - Math.exp(-dt * 10)); }
    if (this.p !== this.was) { const a = Math.round(this.p), b = this.was === undefined ? a : Math.round(this.was); if (a !== b) Snd.turn(); this.was = this.p; this.draw(); }
  }
  draw() {
    const c = mod(Math.round(this.p), 7);
    this.f.forEach((f, i) => { let d = mod(i - this.p, 7); if (d > 3.5) d -= 7; const a = d * STEP, k = Math.cos(a); if (k < .05) { f.style.visibility = 'hidden'; return; } f.style.visibility = ''; f.style.transform = `translateY(${R(APO * Math.sin(a))}px) scaleY(${Math.round(k * 1000) / 1000})`; f.classList.toggle('c', i === c); });
  }
  mark(ok) { this.el.classList.toggle('ok', ok); this.el.classList.toggle('bad', !ok); if (ok) { this.locked = true; this.f.forEach(f => f.classList.remove('warm')); } else this.miss++; }
  hint(word) { this.f[this.words.indexOf(word)].classList.add('warm'); }
}

/* ---------- one phrase of the exercise ---------- */
class Task extends Slide {
  constructor(n) {
    const T = TASKS[n]; super(T.scene); this.n = n; this.T = T;
    div('ru', this.ui, `What’s the English for:<b>${T.ru}</b>`);
    const dk = this.desk = div('desk', this.ui);
    const s = el('svg', { viewBox: '0 0 1600 1000' }, dk);
    s.innerHTML = `<path d="M-2400 750H4000V3400H-2400Z" fill="#8a6676"/><path d="M-2400 738H4000V758H-2400Z" fill="#b48d93"/><path d="M-2400 758H4000V766H-2400Z" fill="#6f5066"/>` + [[-1200, 830, 1900], [-300, 905, 640], [1180, 872, 900], [-900, 972, 1400], [1000, 985, 1500]].map(q => `<path d="M${q[0]} ${q[1]}h${q[2]}" stroke="#7b5969" stroke-width="5" stroke-linecap="round" opacity=".6"/>`).join('') +
      `<path d="M352 772Q352 752 372 752H1206Q1226 752 1226 772V976Q1226 996 1206 996H372Q352 996 352 976Z" fill="#4f4160"/><path d="M352 772Q352 752 372 752H1206Q1226 752 1226 772V780Q1226 760 1206 760H372Q352 760 352 780Z" fill="#7a6790"/><path d="M340 846L366 874 340 902ZM1238 846L1212 874 1238 902Z" fill="#e3b45f" stroke="#e3b45f" stroke-width="8" stroke-linejoin="round"/>`;
    const vi = VERBS.indexOf(T.v), ri = RESTS.indexOf(T.r);
    this.V = new Drum(dk, VERBS, 374, 372, 'v', vi + START[n][0], this); this.Q = new Drum(dk, RESTS, 758, 446, 'r', ri + START[n][1], this);
    this.clapper(dk);
    this.kino = new Kino(div('kino', this.ui), 158, 972); this.subtitle(T);
    this.touchable(() => S.done[n] && !this.busy);
    if (S.done[n]) { // coming back to a finished frame
      this.el.classList.add('solved'); this.busy = false; this.on(); this.desk.style.transition = 'none'; this.kino.mood('happy'); this.finish();
    } else {
      this.veil(); this.born = performance.now(); this.nudge = n === 0;
    }
  }
  clapper(p) {
    const e = this.cl = div('clap', p), bar = y => [0, 1, 2, 3, 4].map(i => `<path d="M${14 + i * 52} ${y}h26l-14 30h-26z" fill="#f4ead9"/>`).join('');
    e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'Action!'); e.tabIndex = 0;
    e.innerHTML = `<svg viewBox="0 0 262 226"><path d="M8 76H254V212Q254 222 244 222H18Q8 222 8 212Z" fill="#3d3552"/><path d="M8 76H254V106H8Z" fill="#564a70"/><clipPath id="cb"><path d="M8 76H254V106H8Z"/></clipPath><g clip-path="url(#cb)">${bar(76)}</g><text x="131" y="182" text-anchor="middle" font-family="Fredoka, Trebuchet MS, sans-serif" font-weight="600" font-size="58" fill="#fff6e6">Action!</text></svg>`;
    const sv = e.firstChild, id = 'ca'; this.arm = el('g', {}, sv); this.arm.innerHTML = `<clipPath id="${id}"><path d="M8 42H254V72H8Z"/></clipPath><path d="M8 42H254V72H8Z" fill="#564a70"/><g clip-path="url(#${id})">${[0, 1, 2, 3, 4].map(i => `<path d="M${0 + i * 52} 42h26l14 30h-26z" fill="#f4ead9"/>`).join('')}</g><circle cx="18" cy="66" r="7" fill="#e3b45f"/>`;
    this.armA = -17; this.setArm(); e._tap = () => this.check();
  }
  setArm() { at(this.arm, { transform: `rotate(${R(this.armA)} 16 70)` }); }
  clap() { const t0 = performance.now(); this.armMove = ms => { const u = (ms - t0) / 420; this.armA = u < .24 ? lerp(-17, 0, (u / .24) ** 2) : u < 1 ? lerp(0, -17, io((u - .24) / .76)) : -17; this.setArm(); if (u >= 1) this.armMove = null; }; setTimeout(() => Snd.clap(), 90); }
  async check() {
    if (this.busy || S.done[this.n]) return; this.busy = true; this.touched = true; this.clap();
    const t0 = performance.now(); while (!(this.V.settled() && this.Q.settled()) && performance.now() - t0 < 1500) await this.wait(40);
    await this.wait(260);
    const a = this.V.word === this.T.v, b = this.Q.word === this.T.r; this.V.mark(a); this.Q.mark(b);
    if (!a || !b) {
      S.clean[this.n] = false; Snd.wrong(); this.kino.mood('oops'); this.shake = performance.now();
      if (!a && this.V.miss > 1) this.V.hint(this.T.v); if (!b && this.Q.miss > 1) this.Q.hint(this.T.r);
      await this.wait(700); this.kino.mood('open'); this.busy = false; return;
    }
    S.done[this.n] = true; Snd.win(); this.kino.mood('happy'); this.beamAt = performance.now(); await this.wait(420);
    this.on(); this.wipe(); await this.wait(620); this.play(); await this.wait(520);
    this.el.classList.add('solved'); bar(); await this.wait(500); this.busy = false;
  }
  step(ms) {
    const dt = Math.min(.05, (ms - (this.ms || ms)) / 1000); this.ms = ms; const k = this.kino;
    if (!S.done[this.n] || this.busy) {
      if (this.nudge && !this.touched) { const u = (ms - this.born - 1300) / 1700, w = u > 0 && u < 1 ? Math.sin(u * Math.PI * 2) * .42 * Math.sin(u * Math.PI) : 0; if (!this.V.hold) { this.V.p = this.V.goal + w; this.Q.p = this.Q.goal - w; } }
      this.V.tick(dt); this.Q.tick(dt);
      k.a1 = this.V.p * 51.4; k.a2 = this.Q.p * 51.4; const l = this.V.hold ? .5 : this.Q.hold ? .9 : .35; this.lx = lerp(this.lx === undefined ? .35 : this.lx, l, .12); k.look(this.lx, .35);
    }
    if (this.armMove) this.armMove(ms);
    let hop = 0, tilt = 0; if (this.shake) { const u = (ms - this.shake) / 620; if (u < 1) tilt = Math.sin(u * 19) * 5 * (1 - u); else this.shake = 0; }
    if (this.beamAt) { const u = (ms - this.beamAt) / 1000; k.shine(u < 2.1 ? Math.min(1, u * 3) * .8 : Math.max(0, .8 - (u - 2.1) * 1.4)); if (u > 3) this.beamAt = 0; }
    if (this.t0 !== null) { hop = Math.abs(Math.sin(ms / 190)) * 9; k.a1 += dt * 120; k.a2 += dt * 150; }
    k.set(hop, tilt);
  }
}

/* ---------- cover ---------- */
class Cover extends Slide {
  constructor() {
    super('cover');
    div('ex', this.ui, 'What’s the English for … ?<small>Exercise 9a</small>');
    const b = document.createElement('button'); b.className = 'start'; b.textContent = 'Start'; b._tap = () => go(1); this.ui.appendChild(b);
    this.kino = new Kino(div('kino', this.ui), 500, 962); this.kino.look(.5, -.5);
    if (S.cover) { this.on(); this.play(); this.kino.mood('happy'); } else { this.veil(); this.show(); }
  }
  async show() { await this.wait(900); this.beamAt = performance.now(); this.kino.mood('happy'); await this.wait(350); this.on(); this.wipe(1500); this.play(); S.cover = true; }
  step(ms) {
    const k = this.kino, dt = Math.min(.05, (ms - (this.ms || ms)) / 1000); this.ms = ms;
    if (this.t0 !== null) { k.a1 += dt * 60; k.a2 += dt * 75; }
    if (this.beamAt) { const u = (ms - this.beamAt) / 1000; k.shine(u < 2 ? Math.min(1, u * 3) * .8 : Math.max(0, .8 - (u - 2) * 1.2)); if (u > 3) this.beamAt = 0; }
    k.set(0);
  }
}

/* ---------- the end: all seven frames; the English opens with a tap ---------- */
const STARS = `<svg class="st" viewBox="-36 -36 72 72"><circle r="35" fill="#2f2843"/>${STAR(0, 1, .68, '#f6c25a')}</svg>`; // right at the first try
class End extends Slide {
  constructor() {
    super(null); this.pic.className = 'pic wall'; this.ui.classList.add('fin'); div('', this.ui).outerHTML = '<h1>What’s the English for:</h1>';
    TASKS.forEach((T, i) => {
      const e = div('fr', this.ui, `<div class="im"></div>${S.done[i] && S.clean[i] ? STARS : ''}<div class="cap"><u>${T.ru}</u><b><i>${T.v}</i> ${T.r}</b><em></em></div>`);
      e.style.left = 52 + (i % 4) * 378 + 'px'; e.style.top = 92 + (i >> 2) * 452 + 'px'; this.still(e.firstChild, T.scene, S.done[i]);
      e._tap = () => { if (!S.done[i]) { go(i + 1); return; } Snd.tap(); e.classList.toggle('open'); };
    });
    const m = div('movie', this.ui, `<svg viewBox="0 0 362 436"></svg><span>Film</span>`); m.style.left = 52 + 3 * 378 + 'px'; m.style.top = 92 + 452 + 'px'; m.setAttribute('role', 'button');
    const s = m.firstChild, k = new Kino(s, 0, 0); k.mood('happy'); const g = k.g.parentNode; g.setAttribute('x', '12'); g.setAttribute('y', '16'); g.setAttribute('width', '330'); g.setAttribute('height', '300'); g.setAttribute('viewBox', '-150 -262 300 290');
    k.beam.remove(); k.set();
    s.insertAdjacentHTML('beforeend', `<circle cx="282" cy="300" r="46" fill="#a5466f"/><path d="M268 276L306 300 268 324Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`);
    m._tap = () => go(LEAD);
  }
  still(box, name, done) { // the last picture of a scene, small
    const sc = SCENES[name], V = [190, 122, 1220, 763], vb = V.join(' '), mk = h => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${h}</svg>`, t = document.createElementNS(NS, 'svg'), pose = sc.build(t); pose(done ? sc.dur : 0, 0);
    if (!done) { box.innerHTML = `<div class="mono">${mk(mono(sc.bg()) + mono(t.innerHTML))}</div>`; return; }
    box.innerHTML = `<div class="on">${mk(sc.bg())}<canvas width="684" height="428"></canvas>${mk(t.innerHTML)}</div>`;
    if (sc.paint) { const c = box.querySelector('canvas').getContext('2d'), k = 684 / V[2]; c.setTransform(k, 0, 0, k, -V[0] * k, -V[1] * k); sc.paint(c, sc.dur); }
  }
}

/* ---------- the film: 3, 2, 1 and seven clips with subtitles ---------- */
class Lead extends Slide {
  constructor() {
    super(null); const s = div('lead', this.pic), st = this.stage(s), v = el('svg', { viewBox: '0 0 1600 1000' }, st);
    this.w = grp(v, `<path fill="#d3c5b2"/>`).firstChild; this.w._c = {};
    grp(v, `<path d="M-2400 500H4000M800-1400V2400" stroke="#4a3f63" stroke-width="6"/><circle cx="800" cy="500" r="330" fill="none" stroke="#4a3f63" stroke-width="10"/><circle cx="800" cy="500" r="290" fill="none" stroke="#4a3f63" stroke-width="5"/>`);
    this.tx = grp(v, `<text x="800" y="632" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="380" fill="#3d3552">3</text>`).firstChild; this.b = performance.now() + 500;
  }
  step(ms) {
    const t = Math.max(0, (ms - this.b) / 850), n = Math.min(2, Math.floor(t)), a = (t - n) * 2 * Math.PI, r = 1900;
    if (n !== this.n) { this.n = n; this.tx.textContent = 3 - n; Snd.light(n); }
    if (t >= 3) { if (!this.out && !moving) { this.out = true; go(FILM); } return; }
    at(this.w, { d: `M800 500V${500 - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${R(800 + Math.sin(a) * r)} ${R(500 - Math.cos(a) * r)}Z` });
  }
}
class Clip extends Slide {
  constructor(k) {
    super(TASKS[k].scene); this.on(); this.subtitle(TASKS[k]); this.k = k; this.born = performance.now();
    this.el._soft = true; this.el._tap = () => go(k + 1 < N ? FILM + k + 1 : LAST);
    this.wait(300).then(() => { this.play(); return this.wait(700); }).then(() => this.el.classList.add('solved'));
    this.after = () => { this.after = null; this.wait(900).then(() => go(k + 1 < N ? FILM + k + 1 : LAST)); };
  }
}

/* ---------- moving between slides: the film goes one frame up ---------- */
const make = i => i === 0 ? new Cover() : i <= N ? new Task(i - 1) : i === LAST ? new End() : i === LEAD ? new Lead() : new Clip(i - FILM);
function go(i, jump) {
  i = clamp(i, 0, FILM + N - 1); if (moving || (cur && i === S.i && !jump)) return;
  Input.drop(); Ink.clear(); const old = cur, dir = i >= S.i ? 1 : -1; S.i = i; if (old && !jump) Snd.tap();
  const nw = cur = make(i); bar();
  if (!old) return;
  old.leave();
  if (jump) { old.el.remove(); return; }
  moving = true; const o = { duration: 680, easing: 'cubic-bezier(.6,.05,.25,1)', fill: 'both' };
  old.el.animate([{ transform: 'none' }, { transform: `translateY(${-100 * dir}%)` }], o);
  const an = nw.el.animate([{ transform: `translateY(${100 * dir}%)` }, { transform: 'none' }], o);
  setTimeout(() => { an.cancel(); old.el.remove(); moving = false; }, 700);
}
function again() { const i = S.i; if (moving || i < 1 || i > N) return; Snd.tap(); S.done[i - 1] = false; S.clean[i - 1] = true; go(i, true); }
function restart() { S.done.fill(false); S.clean.fill(true); go(0); }

const NEXT = $('next').innerHTML;
function bar() {
  const i = S.i, task = i >= 1 && i <= N;
  $('back').style.visibility = i ? 'visible' : 'hidden'; $('again').style.visibility = task ? 'visible' : 'hidden';
  [...$('prog').children].forEach((e, k) => { e.classList.toggle('done', S.done[k]); e.classList.toggle('cur', i === k + 1 || i === FILM + k); });
  $('next').classList.toggle('go', task && S.done[i - 1]);
  $('next').innerHTML = i === LAST ? '<span>Сначала</span><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/></svg>' : NEXT;
}

function start(d) {
  if (d && typeof d.i === 'number') Object.assign(S, { i: clamp(d.i, 0, LAST), done: d.done || S.done, clean: d.clean || S.clean, cover: true });
  Pen.cv = $('ink'); Pen.cx = Pen.cv.getContext('2d');
  $('bar')._bar = true;
  const fwd = () => S.i === LAST ? restart() : go(S.i === FILM + N - 1 ? LAST : S.i + 1), rev = () => go(S.i > LAST ? LAST : S.i - 1);
  $('back')._tap = rev; $('next')._tap = fwd; $('again')._tap = again;
  $('pen')._tap = () => { Pen.on = !Pen.on; document.body.classList.toggle('pen', Pen.on); Snd.tap(); };
  $('wipe')._tap = () => { Ink.clear(); Snd.tap(); };
  $('prog').innerHTML = TASKS.map((_, k) => `<i>${k + 1}</i>`).join(''); [...$('prog').children].forEach((e, k) => { e._tap = () => go(k + 1); });
  addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') fwd(); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') rev();
    else if (cur && cur.V && !cur.busy && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { const q = e.shiftKey || cur.V.locked ? cur.Q : cur.V; if (!q.locked) { q.touch(); q.to(Math.round(q.goal) + (e.key === 'ArrowDown' ? 1 : -1)); } }
    else if (e.key === 'Enter' && cur && cur.check && (document.activeElement === document.body || document.activeElement === cur.cl)) cur.check();
  });
  fit(); addEventListener('resize', fit);
  go(S.i, true);
  const loop = ms => { requestAnimationFrame(loop); if (cur && !moving) cur.tick(ms); }; requestAnimationFrame(loop);
}
const boot = d => (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('600 46px Fredoka'), document.fonts.load('700 88px Fredoka'), document.fonts.load('900 32px Nunito', 'Я')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => start(d), () => start(d));
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ i: S.i, done: S.done, clean: S.clean }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
