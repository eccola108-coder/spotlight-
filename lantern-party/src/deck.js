/* ------------------------------------------------------------------
   The deck: slides, lanterns on the string, the firefly's check
------------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const div = (cls, parent, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

/* Exercise 2. words = as printed in the book; a = the answer; r = role of each word: w who, b am/is/are, v verb-ing, o the rest */
const TASKS = [
  { words: 'apples/Marge/is/toffee/making', a: 'is/Marge/making/toffee/apples', r: 'bwvoo', end: '?', scene: 'stall', yes: 'Yes, she is.', ru: 'Мардж делает яблоки в карамели?' },
  { words: 'is/costume/superman/wearing/Ben/a', a: 'is/Ben/wearing/a/superman/costume', r: 'bwvooo', end: '?', scene: 'booth', yes: 'Yes, he is.', ru: 'Бен одет в костюм супермена?' },
  { words: 'children/firework/the/display/watching/the/aren’t', a: 'the/children/aren’t/watching/the/firework/display', r: 'wwbvooo', end: '.', scene: 'fireworks', ru: 'Дети не смотрят салют.' },
  { words: 'friends/food/your/traditional/eating/are', a: 'are/your/friends/eating/traditional/food', r: 'bwwvoo', end: '?', scene: 'table', yes: 'Yes, they are.', ru: 'Твои друзья едят традиционную еду?' },
  { words: 'the/decorating/aren’t/parents/garden/my', a: 'my/parents/aren’t/decorating/the/garden', r: 'wwbvoo', end: '.', scene: 'garden', ru: 'Мои родители не украшают сад.' },
  { words: 'are/chairs/playing/musical/the/children', a: 'are/the/children/playing/musical/chairs', r: 'bwwvoo', end: '?', scene: 'chairs', yes: 'Yes, they are.', ru: 'Дети играют в «музыкальные стулья»?' }
].map(t => ({ ...t, words: t.words.split('/'), a: t.a.split('/') }));
const FIRST = 3, LAST = FIRST + TASKS.length;           // 0 cover, 1-2 rules, 3-8 exercise, 9 the end
const S = { i: 0, done: TASKS.map(() => false), clean: TASKS.map(() => true), rule: [false, false], cover: false };

let K = 1, OX = 0, OY = 0, cur = null, moving = false;
const view = $('view');
const cap = s => s[0].toUpperCase() + s.slice(1);
const ropeY = x => 122 + 24 * Math.pow(Math.sin(Math.PI * x / 1600), 2);
const toStage = p => ({ x: (p.x - OX) / K, y: (p.y - OY) / K });
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function fit() {
  const w = innerWidth, h = innerHeight - 76;
  K = Math.min(w / 1600, h / 1000); OX = (w - 1600 * K) / 2; OY = (h - 1000 * K) / 2;
  document.querySelectorAll('.stage').forEach(s => { s.style.transform = `translate(${OX}px,${OY}px) scale(${K})`; });
  Ink.size();
}

/* ---------- a slide with its scene, rope and firefly ---------- */
class Slide {
  constructor(scene) {
    this.alive = true; this.t0 = null; this.tEnd = false; this.awake = false;
    this.el = div('slide', view);
    const a = div('stage', this.el); this.veil = div('veil', this.el); this.ui = div('stage', this.el);
    [a, this.ui].forEach(s => { s.style.transform = `translate(${OX}px,${OY}px) scale(${K})`; });
    const sc = this.sc = SCENES[scene];
    const bg = el('svg', { viewBox: '0 0 1600 1000' }, a); bg.innerHTML = sc.bg();
    const act = el('svg', { viewBox: '0 0 1600 1000', class: 'act' }, a);
    this.pose = sc.build(act, this); this.pose(0, 0);
  }
  rope(yf = ropeY) {
    const s = el('svg', { viewBox: '0 0 1600 1000' }, this.ui); let d = '';
    for (let x = -2400; x <= 4000; x += 40) d += (d ? 'L' : 'M') + x + ' ' + R(yf(x));
    s.innerHTML = `<path d="${d}" fill="none" stroke="#5b4a5e" stroke-width="7"/><path d="${d}" fill="none" stroke="#a48fa0" stroke-width="2.5" transform="translate(0 -1.5)"/>`;
  }
  firefly(x, y) {
    this.fe = div('fly', this.ui); const s = el('svg', { viewBox: '-100 -100 200 200' }, this.fe);
    this.ff = new Firefly(s); this.fp = [x, y]; this.flying = 0; this.putFly();
  }
  putFly() { this.fe.style.transform = `translate(${R(this.fp[0])}px,${R(this.fp[1])}px)`; }
  fly(x, y, ms = 420, arc = 26) {
    const a = this.fp.slice(), t0 = performance.now(); this.flying++;
    return new Promise(res => { this.fm = now => { const u = clamp((now - t0) / ms, 0, 1), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); this.fp = [lerp(a[0], x, e), lerp(a[1], y, e) - Math.sin(u * Math.PI) * arc]; this.putFly(); if (u >= 1) { this.fm = null; this.flying--; res(); } }; });
  }
  /* waits that never wake up on a slide that has been left */
  wait(ms) { return new Promise(r => setTimeout(() => { if (this.alive) r(); }, ms)); }
  on() { this.el.classList.add('on'); }
  play() { this.t0 = performance.now() / 1000; this.ended = false; }
  /* a finger tap on the picture plays the action again (the Pencil still writes there) */
  replay(ok) { this.el._soft = true; this.el._tap = () => { if (ok() && this.t0 === null) { Snd.tap(); this.play(); } }; }
  finish() { this.t0 = null; this.ended = true; this.pose(this.sc.dur, 0); }
  tick(ms) {
    const now = ms / 1000;
    if (this.fm) this.fm(ms);
    if (this.ff) { const f = this.flying > 0 || this.hover; if (f || this.wasF) { this.ff.set({ flap: f ? Math.abs(Math.sin(ms / 34)) : 0 }); this.wasF = f; if (this.hover && !this.fm) { this.fe.style.transform = `translate(${R(this.fp[0])}px,${R(this.fp[1] + Math.sin(ms / 420) * 7)}px)`; } } }
    if (this.t0 !== null) { const t = now - this.t0; if (t >= this.sc.dur) this.finish(); else this.pose(Math.max(t, .001), now); }
    else if (!this.slow || ms - this.slow > 90) { this.slow = ms; this.pose(this.ended ? this.sc.dur : 0, now); } // still picture: only the eyes blink
  }
  leave() { this.alive = false; }
}

/* ---------- lanterns ---------- */
class Lantern {
  constructor(slide, text, cls = '', letter = false) {
    this.s = slide; this.text = text;
    const e = this.el = div('lan ' + cls, slide.ui, `<div class="in"><i class="halo"></i><i class="hook"></i><i class="cap"></i><b><span>${esc(text)}</span></b><i class="cap low"></i><i class="tas"></i><i class="sh"></i></div>`);
    this.in = e.firstChild; this.sp = e.querySelector('b span'); this.w = e.offsetWidth; this.x = 0; this.y = 0;
  }
  put(x, y, now) { this.x = x; this.y = y; if (now) { this.el.classList.add('free'); } this.el.style.transform = `translate(${R(x)}px,${R(y)}px)`; if (now) { void this.el.offsetWidth; this.el.classList.remove('free'); } }
  hang(x, now) { this.el.classList.add('up'); this.put(x, ropeY(x + this.w / 2) + 15, now); }
  say(t) { this.sp.textContent = t; this.w = this.el.offsetWidth; }
  light() { this.el.classList.add('lit1'); }
  swing(a = 5) { this.in.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${a}deg)`, offset: .2 }, { transform: `rotate(${-a * .6}deg)`, offset: .48 }, { transform: `rotate(${a * .3}deg)`, offset: .74 }, { transform: 'rotate(0)' }], { duration: 1000, easing: 'ease-in-out' }); }
}
const GAP = 14;

/* ---------- exercise slide ---------- */
class Task extends Slide {
  constructor(n) {
    const T = TASKS[n]; super(T.scene);
    this.n = n; this.T = T; this.miss = 0; this.lock = 0; this.line = []; this.busy = false;
    this.rope();
    // one text size for the whole sentence, as big as fits on the string
    let fs = 50; this.end = new Lantern(this, T.end, 'up'); this.end.el.style.cursor = 'default';
    this.pool = T.words.map((w, i) => { const l = new Lantern(this, w); l.i = i; return l; });
    const total = () => this.pool.reduce((s, l) => s + (l.w = l.el.offsetWidth) + GAP, 0) + (this.end.w = this.end.el.offsetWidth);
    this.ui.style.setProperty('--fs', fs + 'px'); while (total() > 1470 && fs > 38) this.ui.style.setProperty('--fs', --fs + 'px');
    const f0 = this.pool.find(l => l.text === T.a[0]), fw = f0.w; f0.say(cap(f0.text)); const more = Math.max(0, f0.w - fw); f0.say(f0.text); // room for the capital letter
    const W = total() + more; this.x0 = (1600 - W) / 2;
    let x = (1600 - (W - more - this.end.w - GAP)) / 2;
    this.pool.forEach(l => { l.home = [x, 860]; l.put(x, 860, true); x += l.w + GAP; this.grab(l); });
    this.end.hang(this.x0 + W - this.end.w, true);
    this.ghost = div('ghost', this.ui);
    this.low = div('low1', this.ui, `<div class="tr">Перевод</div>`);
    this.low.firstChild._tap = () => { const b = this.low.firstChild; if (b.classList.contains('open')) return; Snd.tap(); b.classList.add('open'); b.textContent = T.ru; };
    if (T.yes) this.bub = div('bub', this.ui, T.yes);
    this.firefly(this.x0 + 34, ropeY(this.x0) - 34);
    this.replay(() => S.done[n] && !this.busy);
    this.layout();
    if (S.done[n]) this.solved(true);
  }
  grab(l) {
    let off;
    l.el._tap = () => { if (this.busy || this.isLocked(l)) return; const k = this.line.indexOf(l); if (k < 0) { this.line.push(l); } else this.line.splice(k, 1); this.dropped(l); };
    l.el._drag = {
      start: p => { if (this.busy || this.isLocked(l)) { off = null; return; } const q = toStage(p); off = [q.x - l.x, q.y - l.y]; l.el.classList.add('drag'); this.drag = l; const k = this.line.indexOf(l); if (k >= 0) this.line.splice(k, 1); this.at = k; Snd.tap(); },
      move: p => { if (!off) return; const q = toStage(p), x = q.x - off[0], y = q.y - off[1]; l.el.classList.remove('up'); l.put(x, y); this.at = y < 330 ? this.slotAt(x + l.w / 2) : -1; this.layout(); },
      end: () => { if (!off) return; off = null; l.el.classList.remove('drag'); this.drag = null; if (this.at >= 0) this.line.splice(this.at, 0, l); this.dropped(l); },
      cancel: () => { if (!off) return; off = null; l.el.classList.remove('drag'); this.drag = null; this.layout(); }
    };
  }
  isLocked(l) { const k = this.line.indexOf(l); return S.done[this.n] || (k >= 0 && k < this.lock); }
  slotAt(cx) { let x = this.x0, k = 0; for (const m of this.line) { if (k >= this.lock && cx < x + m.w / 2) break; x += m.w + GAP; k++; } return Math.max(k, this.lock); }
  layout() {
    let x = this.x0;
    this.line.forEach((l, k) => { if (this.drag && this.at === k) x += this.drag.w + GAP; l.hang(x); x += l.w + GAP; });
    this.pool.forEach(l => { if (l !== this.drag && !this.line.includes(l)) { l.el.classList.remove('up'); l.put(...l.home); } });
    const full = this.line.length === this.pool.length; let gx = x;
    if (this.drag && this.at >= 0) { gx = this.x0; for (let k = 0; k < this.at; k++) gx += this.line[k].w + GAP; }
    const gw = this.drag && this.at >= 0 ? this.drag.w : 118;
    this.ghost.style.width = gw + 'px'; this.ghost.style.opacity = full ? 0 : 1;
    this.ghost.style.transform = `translate(${R(gx)}px,${R(ropeY(gx + gw / 2) + 24)}px)`;
  }
  dropped(l) {
    this.pool.forEach(p => p.el.classList.remove('hint'));
    this.layout();
    if (this.line.includes(l)) { Snd.hang(); setTimeout(() => l.swing(l.i % 2 ? 5 : -5), 260); } else Snd.tap();
    if (this.line.length === this.pool.length) this.check();
  }
  perch(l) { const x = l.x + l.w / 2; return [x - 14, ropeY(x) - 34]; }
  async check() {
    this.busy = true; await this.wait(620);
    for (let k = this.lock; k < this.line.length; k++) {
      const l = this.line[k], p = this.perch(l);
      await this.fly(p[0], p[1], 330, 20); if (!this.alive) return;
      if (l.text !== this.T.a[k]) { this.wrong(k); return; }
      if (!k) { l.say(cap(l.text)); this.layout(); }
      l.light(); Snd.light(k); await this.wait(90);
    }
    const p = this.perch(this.end); await this.fly(p[0], p[1], 300, 18); if (!this.alive) return; this.end.light();
    this.lock = this.line.length; S.done[this.n] = true; if (this.miss) S.clean[this.n] = false;
    this.solved(false);
  }
  async wrong(k) {
    const l = this.line[k]; this.miss++; S.clean[this.n] = false;
    l.el.classList.add('bad'); l.swing(9); this.ff.set({ mood: 'oops' }); Snd.wrong();
    await this.wait(950);
    l.el.classList.remove('bad'); this.ff.set({ mood: 'open' });
    this.line.length = k; this.lock = k; this.layout();
    const q = k ? this.perch(this.line[k - 1]) : [this.x0 + 34, ropeY(this.x0) - 34];
    await this.fly(q[0], q[1], 420, 24); this.busy = false;
    if (this.miss > 1) { const n = this.pool.find(p => !this.line.includes(p) && p.text === this.T.a[k]); if (n) n.el.classList.add('hint'); }
   
  }
  async solved(quiet) {
    if (quiet) { // coming back to a finished sentence
      const left = this.pool.slice(); this.line = this.T.a.map(w => left.splice(left.findIndex(l => l.text === w), 1)[0]);
      this.line[0].say(cap(this.line[0].text)); this.lock = this.line.length; this.line.forEach(l => { l.el.classList.add('free'); l.light(); }); this.layout(); this.end.light();
      this.finish(); this.fp = [1528, 384]; this.putFly();
    }
    this.line.forEach((l, k) => l.el.classList.add(this.T.r[k])); this.end.el.classList.add('b'); this.ghost.style.opacity = 0;
    this.ui.classList.add('role'); this.on(); this.ff.set({ mood: 'happy' }); bar();
    if (!quiet) { Snd.win(); this.play(); await this.wait(250); await this.fly(1528, 384, 900, -60); if (!this.alive) return; }
    this.hover = true; if (this.bub) this.bub.classList.add('show');
    this.low.classList.add('show'); this.busy = false;
  }
}

/* ---------- rule slides: "is" jumps to the front; "is" + "not" = "isn't" ---------- */
class Rule extends Slide {
  constructor(k) {
    super('cat'); this.k = k; this.rope(); this.ui.classList.add('role'); this.on(); this.ui.style.setProperty('--fs', '58px');
    this.L = [['The', 'w'], ['cat', 'w'], ['is', 'b'], ['sleeping', 'v'], ['.', '']].map(([t, c]) => { const l = new Lantern(this, t, 'lit1 ' + c); l.w = l.el.offsetWidth; return l; });
    this.place(this.L, true);
    const is = this.L[2]; this.firefly(...this.over(is));
    this.low = div('low1', this.ui, k ? `<div class="f w ru">кто</div><div class="f b">am not / isn’t / aren’t</div><div class="f v"><span class="ru">глагол</span>&nbsp;+ ing</div><div class="f">.</div>` : `<div class="f b">Am / Is / Are</div><div class="f w ru">кто</div><div class="f v"><span class="ru">глагол</span>&nbsp;+ ing</div><div class="f">?</div>`);
    if (!k) this.bub = div('bub', this.ui, 'Yes, it is.');
    let hot = is;
    if (k) { hot = this.not = new Lantern(this, 'not', 'lit1 b'); hot.home = [800 - hot.w / 2, 860]; hot.put(...hot.home, true); }
    hot.el.classList.add('hint'); this.hot = hot;
    const go = () => { if (this.busy || S.rule[k] && this.shown) return; this.busy = true; hot.el.classList.remove('hint'); k ? this.negative() : this.question(); };
    let off; const back = () => { hot.el.classList.remove('drag'); off = null; k ? hot.put(...hot.home) : this.place(this.L); };
    hot.el._tap = go;
    hot.el._drag = {
      start: p => { if (this.busy || this.shown) { off = null; return; } const q = toStage(p); off = [q.x - hot.x, q.y - hot.y]; hot.el.classList.add('drag'); Snd.tap(); },
      move: p => { if (!off) return; const q = toStage(p); hot.put(q.x - off[0], q.y - off[1]); },
      end: () => { if (!off) return; const near = k ? hot.y < 400 : hot.x < this.L[1].x; hot.el.classList.remove('drag'); off = null; near ? go() : back(); },
      cancel: back
    };
    this.replay(() => this.shown && !this.busy);
    if (S.rule[k]) this.result(true); else if (!k) this.play();
  }
  over(l) { const x = l.x + l.w / 2; return [x - 14, ropeY(x) - 34]; }
  place(ls, now) { const W = ls.reduce((s, l) => s + l.w + GAP, -GAP); let x = (1600 - W) / 2; ls.forEach(l => { l.hang(x, now); x += l.w + GAP; }); }
  /* carry a lantern along an arc with the firefly on top */
  carry(l, x, y, ms, h) {
    const a = [l.x, l.y], t0 = performance.now(); l.el.classList.add('drag'); this.flying++;
    return new Promise(res => { this.fm = now => { const u = clamp((now - t0) / ms, 0, 1), e = io(u), X = lerp(a[0], x, e), Y = lerp(a[1], y, e) + Math.sin(e * Math.PI) * h; l.put(X, Y); this.fp = [X + l.w / 2 - 14, Y - 49]; this.putFly(); if (u >= 1) { this.fm = null; this.flying--; l.el.classList.remove('drag'); res(); } }; });
  }
  async question() {
    const [the, cat, is, sl, dot] = this.L;
    await this.fly(is.x + is.w / 2 - 14, is.y - 49, 260, 0);
    this.L = [is, the, cat, sl, dot]; const W = this.L.reduce((s, l) => s + l.w + GAP, -GAP), x0 = (1600 - W) / 2;
    let x = x0 + is.w + GAP; [the, cat, sl, dot].forEach(l => { l.hang(x); x += l.w + GAP; });
    Snd.hang(); is.el.classList.remove('up'); await this.carry(is, x0, ropeY(x0 + is.w / 2) + 15, 1500, 190); if (!this.alive) return;
    is.el.classList.add('up'); is.swing(6); Snd.light(2); await this.wait(420);
    is.say('Is'); the.say('the'); dot.say('?'); dot.el.classList.add('b'); this.place(this.L); dot.swing(8); Snd.light(4); await this.wait(350);
    S.rule[0] = true; this.result(false);
  }
  async negative() {
    const is = this.L[2], not = this.not;
    await this.fly(not.x + not.w / 2 - 14, not.y - 49, 620, 0); if (!this.alive) return; Snd.hang();
    await this.carry(not, is.x + is.w / 2 - not.w / 2, is.y + 40, 1100, -40); if (!this.alive) return;
    not.el.style.display = 'none'; is.say('isn’t'); this.place(this.L); is.swing(8); Snd.light(3); await this.wait(450);
    S.rule[1] = true; this.awake = true; this.result(false);
  }
  async result(quiet) {
    this.shown = true;
    if (quiet) {
      const [the, cat, is, sl, dot] = this.L; this.L.forEach(l => l.el.classList.add('free')); this.hot.el.classList.remove('hint');
      if (this.k) { this.not.el.style.display = 'none'; is.say('isn’t'); this.awake = true; this.place(this.L, true); this.finish(); }
      else { is.say('Is'); the.say('the'); dot.say('?'); dot.el.classList.add('b'); this.L = [is, the, cat, sl, dot]; this.place(this.L, true); this.play(); }
      this.fp = [1528, 384]; this.putFly();
    }
    this.ff.set({ mood: 'happy' }); bar();
    if (!quiet) { Snd.win(); this.play(); await this.fly(1528, 384, 900, -60); if (!this.alive) return; }
    this.hover = true; if (this.bub) this.bub.classList.add('show'); this.low.classList.add('show'); this.busy = false;
  }
}

/* ---------- cover ---------- */
class Cover extends Slide {
  constructor() {
    super('cover'); this.on(); this.play();
    const y2 = x => 372 + 16 * Math.pow(Math.sin(Math.PI * x / 1600), 2);
    this.rope(x => ropeY(x) - 24); this.rope(y2);
    this.L = [];
    [['LANTERN', x => ropeY(x) - 24], ['PARTY', y2]].forEach(([w, yf], r) => {
      const ls = [...w].map((c, i) => { const l = new Lantern(this, c, 'tl up ' + 'wbvo'[(i + r) % 4]); l.w = l.el.offsetWidth; return l; });
      const W = ls.reduce((s, l) => s + l.w + 18, -18); let x = (1600 - W) / 2;
      ls.forEach(l => { l.put(x, yf(x + l.w / 2) + 15, true); x += l.w + 18; l.el.style.cursor = 'default'; l.ry = yf; l.el._tap = () => { l.swing(8); Snd.tap(); }; }); this.L.push(...ls);
    });
    this.ui.classList.add('role');
    div('sub', this.ui, 'Put the words<br>in the correct order<small>Exercise 2, page 30</small>');
    const b = document.createElement('button'); b.className = 'start'; b.textContent = 'Start'; b._tap = () => go(1); this.ui.appendChild(b);
    this.firefly(300, 90);
    if (S.cover) { this.L.forEach(l => l.light()); this.fp = [1345, 300]; this.putFly(); this.hover = true; } else this.show();
  }
  async show() {
    this.ff.set({ mood: 'open' }); await this.wait(500);
    for (const [i, l] of this.L.entries()) { const x = l.x + l.w / 2; await this.fly(x - 14, l.ry(x) - 34, i === 7 ? 520 : 200, i === 7 ? -40 : 12); if (!this.alive) return; l.light(); l.swing(4); Snd.light(i % 7); }
    S.cover = true; this.ff.set({ mood: 'happy' }); await this.fly(1345, 300, 700, 60); this.hover = true;
  }
}

/* ---------- the end: the whole exercise, solved ---------- */
class End extends Slide {
  constructor() {
    super('end'); this.on(); this.play(); this.ui.classList.add('fin');
    const n = S.done.filter(Boolean).length, c = S.done.filter((d, i) => d && S.clean[i]).length;
    const star = f => `<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9Z" fill="${f ? '#e0a63c' : 'none'}" stroke="#c08a35" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    this.ui.insertAdjacentHTML('beforeend', `<h1>${n === 6 ? 'All the lanterns are lit!' : 'Lantern party'}</h1><p>${c} из 6 – с первого раза</p><ol>` + TASKS.map((t, i) => {
      const words = t.a.map((w, k) => `<span class="${t.r[k]}1" style="flex:none">${esc(k ? w : cap(w))}</span>`).join(' ');
      return `<li style="transition-delay:${i * .12}s"><i>${i + 1}</i><span>${words}${t.end}</span>${star(S.done[i] && S.clean[i])}</li>`;
    }).join('') + '</ol>');
    setTimeout(() => { if (this.alive) { this.el.querySelector('.stage.fin').classList.add('go'); if (n === 6) Snd.win(); } }, 350);
  }
}

/* ---------- moving between slides: a walk along the string ---------- */
const make = i => i === 0 ? new Cover() : i < FIRST ? new Rule(i - 1) : i < LAST ? new Task(i - FIRST) : new End();
function go(i, jump) {
  i = clamp(i, 0, LAST); if (moving || (cur && i === S.i && !jump)) return;
  Input.drop(); Ink.clear(); const old = cur, dir = i >= S.i ? 1 : -1; S.i = i; Snd.tap();
  const nw = cur = make(i); bar();
  if (!old) return;
  old.leave();
  if (jump) { old.el.remove(); return; }
  moving = true; const o = { duration: 620, easing: 'cubic-bezier(.6,.05,.25,1)', fill: 'both' };
  old.el.animate([{ transform: 'none' }, { transform: `translateX(${-100 * dir}%)` }], o);
  const an = nw.el.animate([{ transform: `translateX(${100 * dir}%)` }, { transform: 'none' }], o);
  setTimeout(() => { an.cancel(); old.el.remove(); moving = false; }, 640);
}
function again() { // the same slide from the start
  const i = S.i; if (moving) return;
  if (i === 0) S.cover = false; else if (i < FIRST) S.rule[i - 1] = false; else if (i < LAST) { S.done[i - FIRST] = false; S.clean[i - FIRST] = true; }
  go(i, true);
}
function restart() { S.done.fill(false); S.clean.fill(true); S.rule.fill(false); S.cover = false; go(0); }

const NEXT = $('next').innerHTML;
function bar() {
  const i = S.i; $('back').style.visibility = i ? 'visible' : 'hidden'; $('again').style.visibility = i && i < LAST ? 'visible' : 'hidden';
  [...$('prog').children].forEach((e, k) => { e.classList.toggle('done', S.done[k]); e.classList.toggle('cur', i === k + FIRST); });
  $('next').classList.toggle('go', i > 0 && i < FIRST ? S.rule[i - 1] : i >= FIRST && i < LAST && S.done[i - FIRST]);
  $('next').innerHTML = i === LAST ? '<span>Сначала</span><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/></svg>' : NEXT;
}

function start(d) {
  if (d && typeof d.i === 'number') { Object.assign(S, { i: clamp(d.i, 0, LAST), done: d.done || S.done, clean: d.clean || S.clean, rule: d.rule || S.rule, cover: true }); }
  Pen.cv = $('ink'); Pen.cx = Pen.cv.getContext('2d');
  const hold = $('bar'); hold._bar = true;
  $('back')._tap = () => go(S.i - 1); $('next')._tap = () => S.i === LAST ? restart() : go(S.i + 1); $('again')._tap = again;
  $('pen')._tap = () => { Pen.on = !Pen.on; document.body.classList.toggle('pen', Pen.on); Snd.tap(); };
  $('wipe')._tap = () => { Ink.clear(); Snd.tap(); };
  $('prog').innerHTML = TASKS.map((_, k) => `<i>${k + 1}</i>`).join(''); [...$('prog').children].forEach((e, k) => { e._tap = () => go(k + FIRST); });
  addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'PageDown') $('next')._tap(); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(S.i - 1); });
  fit(); addEventListener('resize', fit);
  go(S.i, true);
  const loop = ms => { requestAnimationFrame(loop); if (cur && !moving) cur.tick(ms); }; requestAnimationFrame(loop);
}
const boot = d => (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('600 46px Fredoka'), document.fonts.load('700 88px Fredoka'), document.fonts.load('800 32px Nunito', 'Я')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => start(d), () => start(d));
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ i: S.i, done: S.done, clean: S.clean, rule: S.rule }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
