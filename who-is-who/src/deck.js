/* ------------------------------------------------------------------
   The deck: cover behind the curtain, Sam's dressing room, the five
   clues on one stage, the group photo
------------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const div = (cls, parent, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

/* Exercise 4, word for word. [text|check] = a clue the glass looks at; a = the column A-E */
const TASKS = [
  { a: 0, name: 'Jordan', s: 'Jordan [is wearing a hat|hat] and [a necklace|necklace].', ru: 'На Джордане надеты шляпа и ожерелье.' },
  { a: 1, name: 'Marta', s: 'Marta [isn’t wearing a hat|!hat] but [she|she] [is wearing a shirt|shirt].', ru: 'На Марте нет шляпы, но на ней надета рубашка.' },
  { a: 2, name: 'Andy', s: 'Andy [is wearing trousers|trousers] but [he|he] [isn’t wearing a yellow hat|!yellow].', ru: 'Энди в брюках, но на нём нет жёлтой шляпы.' },
  { a: 4, name: 'Polly', s: 'Polly [isn’t wearing trousers|!trousers] but [she|she] [is holding a teddy|teddy].', ru: 'Полли не в брюках, но она держит плюшевого мишку.' },
  { a: 3, name: 'Chris', s: 'Chris [is wearing boots|boots] and [he|he] [is also wearing a hat|hat].', ru: 'Крис в сапогах, а ещё на нём шляпа.' }
].map(t => { const cl = []; const html = t.s.replace(/\[([^|]+)\|([^\]]+)\]/g, (_, w, c) => { cl.push(c); return `<span class="cl">${w}</span>`; }).replace(/ (but|and) (?=<span class="cl">(she|he)<)/, ' <br>$1 '); return { ...t, html, cl }; });
/* what each child is really wearing; where the glass looks for it */
const FACTS = ['hat necklace trousers he', 'necklace shirt she', 'trousers he', 'hat yellow trousers boots he', 'hat teddy she'].map(s => new Set(s.split(' ')));
const SPOT = { yellow: 'hat', he: 'face', she: 'face', shirt: 'shirt' };
const spotOf = (i, c) => { const o = CAST[i].spot; return o[SPOT[c] || c] || [0, -230]; };

const N = TASKS.length, FIRST = 2, LAST = FIRST + N;      // 0 cover, 1 Sam, 2-6 the exercise, 7 the photo
const S = { i: 0, done: TASKS.map(() => false), clean: TASKS.map(() => true), sam: [] };
let K = 1, OX = 0, OY = 0, cur = null, moving = false;
const view = $('view');
const toStage = p => ({ x: (p.x - OX) / K, y: (p.y - OY) / K });
const seat = s => { s.style.transform = `translate(${OX}px,${OY}px) scale(${K})`; };
function fit() {
  const w = innerWidth, h = innerHeight - 76;
  K = Math.min(w / 1600, h / 1000); OX = (w - 1600 * K) / 2; OY = (h - 1000 * K) / 2;
  document.querySelectorAll('.stage').forEach(seat); Ink.size();
}

class Page {
  constructor(cls = '') {
    this.alive = true; this.tw = []; this.el = div('slide ' + cls, view);
    this.scene = div('stage', this.el); this.ui = div('stage ui', this.el); [this.scene, this.ui].forEach(seat);
    this.actors = [];
  }
  wait(ms) { return new Promise(r => setTimeout(() => { if (this.alive) r(); }, ms)); }   // never wakes up on a slide that was left
  tween(ms, f, ease = io) { return new Promise(r => this.tw.push({ ms, f, ease, r, t0: null })); }
  tick(ms) {
    const now = this.now = ms / 1000, slow = !this.sl || ms - this.sl > 90; if (slow) this.sl = ms;
    this.tw = this.tw.filter(w => { if (w.t0 === null) w.t0 = ms; const u = clamp((ms - w.t0) / w.ms, 0, 1); w.f(w.ease(u)); if (u >= 1) w.r(); return u < 1; });
    this.actors.forEach(a => a.tick(now, slow)); if (this.frame) this.frame(now, ms);
  }
  time() { return performance.now() / 1000; }
  leave() { this.alive = false; }
  /* a few pieces of paper */
  confetti(x, y, n = 26) {
    const C = ['#c9706c', '#dcb05c', '#7fa48f', '#8f7bb5', '#7394ad'];
    for (let i = 0; i < n; i++) {
      const e = div('bit', this.ui), a = -Math.PI / 2 + (Math.random() - .5) * 2.1, v = 170 + Math.random() * 230, dx = Math.cos(a) * v, dy = Math.sin(a) * v, r = Math.random() * 700 - 350;
      e.style.cssText = `left:${x}px;top:${y}px;background:${C[i % 5]};width:${10 + i % 3 * 4}px;height:${15 - i % 2 * 5}px`;
      e.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${r * .6}deg)`, opacity: 1, offset: .36, easing: 'cubic-bezier(.4,0,.8,.6)' }, { transform: `translate(${dx * 1.5}px,${dy + 430}px) rotate(${r}deg)`, opacity: 0 }], { duration: 1700 + Math.random() * 700, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' }).onfinish = () => e.remove();
    }
  }
}
const cast5 = (p, svg) => CAST.map((_, i) => { const a = new Actor(svg, i, CX(i), FEET, KS); p.actors.push(a); return a; });

/* ---------- 0: who is behind the curtain? ---------- */
class Cover extends Page {
  constructor() {
    super('cover');
    svgLayer(this.scene, theatre(undefined, false)); this.kids = svgLayer(this.scene); cast5(this, this.kids);
    this.cur = ['l', 'r'].map(k => div('curtain ' + k, this.scene)); svgLayer(this.scene, wings());
    const line = (w, d) => [...w].map((c, i) => c === ' ' ? '<i>&nbsp;</i>' : `<b style="animation-delay:${(d + i * .045).toFixed(2)}s">${c}</b>`).join('');
    this.t = div('title', this.ui, `<h1>${line('Guess who', .25)}<br>${line('is who', .75)}</h1><p>Exercise 4</p>`);
    this.lens = new Lens(this.ui, 330, 1.12);
    this.lens.fill(`<rect width="1600" height="1000" fill="#c3d3d0"/><rect y="806" width="1600" height="200" fill="#d3b595"/>`); this.seen = this.actors.map(a => this.lens.svg.appendChild(a.box.cloneNode(true)));
    this.pos = [330, 610]; this.look(...this.pos); this.free = 0; setTimeout(() => this.lens.show(true), 900);
    let off; this.lens.el._drag = {
      start: p => { const q = toStage(p); off = [q.x - this.lens.x, q.y - this.lens.y]; this.held = true; Snd.tap(); },
      move: p => { const q = toStage(p); this.pos = [clamp(q.x - off[0], 60, 1540), clamp(q.y - off[1], 150, 900)]; this.look(...this.pos); },
      end: () => { this.held = false; this.free = this.time() + 3; }, cancel: () => { this.held = false; this.free = this.time() + 3; }
    };
    this.lens.el._tap = () => {};
    const b = this.b = document.createElement('button'); b.className = 'start'; b.textContent = 'Start'; b._tap = () => this.open(); this.ui.appendChild(b);
    this.ph = Math.asin((330 - 800) / 560);
  }
  look(x, y) { this.lens.put(x, y); this.seen.forEach((g, i) => { const v = Math.abs(CX(i) - x) < 320; if (g.v !== v) { g.v = v; g.style.display = v ? '' : 'none'; } }); }   // draw only the children under the glass
  frame(now) {
    if (this.opened || this.held || now < this.free) { this.last = now; return; }
    const dt = Math.min(.05, now - (this.last || now)); this.last = now; this.ph += dt * .55;
    const to = [800 + 560 * Math.sin(this.ph), 610 + 46 * Math.sin(this.ph * 2.3)], k = Math.min(1, dt * 3.2);
    this.pos = mix2(this.pos, to, k); this.look(...this.pos);
  }
  async open() {
    if (this.opened) return; this.opened = true; Snd.tap(); this.lens.show(false); this.b.classList.add('gone'); this.t.classList.add('gone');
    await this.wait(260); this.cur.forEach(c => c.classList.add('open')); [262, 330, 392, 494, 523].forEach((f, i) => Snd.drop(f, .35 + i * .16, .5, .4));
    await this.wait(900); for (let i = 0; i < 5; i++) { this.actors[i].act(this.time()); await this.wait(140); }
    await this.wait(2700); if (cur === this) go(1);
  }
}

/* ---------- 1: Sam's dressing room: is wearing / isn't wearing / is holding ---------- */
const sleeve = s => `<path transform="scale(${s} 1)" d="M40-126C58-122 70-104 78-78L98-14 68-4 48-62Z" fill="url(#plaid)" stroke="#567790" stroke-width="2.400" stroke-linejoin="round"/><path transform="scale(${s} 1)" d="M98-14L68-4 65-16 95-27Z" fill="#8fadc2" stroke="#567790" stroke-width="2"/>`;
const BOOT = `<path d="M-19-66L19-66 17-16C18-13 19-11 22-9 34-7 44-2 42 9L-18 9C-20 4-20-2-18-8Z" fill="#a8584a"/><path d="M19-66L17-16C18-13 19-11 22-9 30-8 36-5 40 0 20-2 6-20 6-66Z" fill="#8a4439" opacity=".55"/><rect x="-22" y="-74" width="44" height="13" rx="5" fill="#cf8d78"/><path d="M-20 7L43 7Q43 14 38 14L-16 14Q-20 14-20 7Z" fill="#6d3a35"/><path d="M11-5Q24-4 31 2" stroke="#d99a86" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const ITEMS = [
  { id: 'hat', w: 'a hat', v: 'wearing', vb: [-76, -120, 152, 100], html: TOPHAT, on: [800, 366], k: 1.44 },
  { id: 'necklace', w: 'a necklace', v: 'wearing', vb: [-46, -150, 92, 84], html: NECK + '<path d="M-22-138Q0-148 22-138" stroke="#8d6a43" stroke-width="3" fill="none"/>', on: [800, 612], k: 1.01 },
  { id: 'shirt', w: 'a shirt', v: 'wearing', vb: [-104, -150, 208, 186], html: sleeve(-1) + sleeve(1) + SHIRT, on: [800, 660], k: 1.01 },
  { id: 'trousers', w: 'trousers', v: 'wearing', vb: [-68, -28, 136, 176], html: `<path d="M-44-16L44-16 54 138 8 138 0 34-8 138-54 138Z" fill="#7d8a5e"/><path d="M44-16L54 138 32 138C34 80 34 20 20-16Z" fill="#5f6c45" opacity=".6"/><path d="M-44-16L44-16 45-2-45-2Z" fill="#6b774e"/><path d="M0-2L0 24M-36 6Q-28 16-40 24M36 6Q28 16 40 24" stroke="#5f6c45" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="0" cy="-9" r="4" fill="#d9c58f"/>`, on: [800, 780], k: 1.01 },
  { id: 'boots', w: 'boots', v: 'wearing', vb: [-74, -82, 148, 104], html: `<g transform="translate(-34 0) scale(-1 1)">${BOOT}</g><g transform="translate(34 0)">${BOOT}</g>`, on: [800, 850], k: 1.01 },
  { id: 'teddy', w: 'a teddy', v: 'holding', vb: [-46, -70, 92, 118], html: TEDDY(false), on: [830, 680], k: 1.01 }
];
class Sam extends Page {
  constructor() {
    super('sam'); this.on = new Set(S.sam.filter(k => k[0] !== '-')); this.seen = new Set(S.sam.map(k => k.replace('-', '')));
    svgLayer(this.scene, theatre([800]) + `<path d="M640 884L960 884 940 902 660 902Z" fill="#8a6a4a"/><rect x="622" y="262" width="356" height="630" rx="178" fill="#c99d58"/><rect x="622" y="262" width="356" height="630" rx="178" fill="none" stroke="#a67c3d" stroke-width="4"/><rect x="642" y="282" width="316" height="590" rx="158" fill="#d5e2e1"/><path d="M690 420L850 300M690 500L910 330" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".45"/>`);
    this.k = new Kid(svgLayer(this.scene), Object.assign({}, SAM, { s: KS })); this.k.set({ x: 800, y: FEET });
    this.card = div('card big', this.ui); this.tiles = ITEMS.map((it, i) => this.tile(it, i));
    this.dress(); this.say(ITEMS.find(t => t.id === this.lastId) || ITEMS[0]); if (!this.seen.size) this.tiles[0].classList.add('hint');
  }
  icon(it) { return `<svg viewBox="${it.vb.join(' ')}">${it.html}</svg>`; }
  tile(it, i) {
    const e = div('tile', this.ui, `<div class="pic">${this.icon(it)}</div><b>${it.w}</b>`);
    e.style.left = (i < 3 ? 112 : 1218) + 'px'; e.style.top = 236 + (i % 3) * 222 + 'px';
    let g = null, a = null; const back = () => { if (g) { g.remove(); g = null; e.classList.remove('lift'); } };
    e._tap = () => this.toggle(it, e);
    e._drag = {
      start: p => { back(); if (this.on.has(it.id) || this.busy) return; g = this.ghost(it); a = this.from(e); e.classList.add('lift'); Snd.tap(); },
      move: p => { if (g) { const q = toStage(p); g.style.transform = this.tf(it, q.x, q.y, it.k); } },
      end: p => { if (!g) return; const q = toStage(p); if (Math.abs(q.x - 800) < 300) { const h = g; g = null; this.toggle(it, e, [q.x, q.y, it.k], h); } else back(); }, cancel: back
    };
    return e;
  }
  from(e) { const it = ITEMS[this.tiles ? this.tiles.indexOf(e) : 0], x = parseFloat(e.style.left) + 135, y = parseFloat(e.style.top) + 82; return [x, y, Math.min(190 / it.vb[2], 126 / it.vb[3])]; }
  ghost(it) { const g = div('ghost', this.ui, this.icon(it)); g.style.width = it.vb[2] + 'px'; g.style.height = it.vb[3] + 'px'; return g; }
  tf(it, x, y, k) { return `translate(${R(x - it.vb[2] / 2)}px,${R(y - it.vb[3] / 2)}px) scale(${Math.round(k * 1000) / 1000})`; }
  async toggle(it, e, at0, g) {
    if (this.busy) { if (g) g.remove(); e.classList.remove('lift'); return; }
    this.busy = true; const put = !this.on.has(it.id), home = this.from(e), A = put ? at0 || home : [...it.on, it.k], B = put ? [...it.on, it.k] : home;
    this.tiles.forEach(t => t.classList.remove('hint')); if (!g) { g = this.ghost(it); Snd.tap(); } e.classList.add('lift');
    if (!put) { this.on.delete(it.id); this.dress(); this.say(it); }
    await this.tween(at0 ? 240 : 520, u => { g.style.transform = this.tf(it, lerp(A[0], B[0], u), lerp(A[1], B[1], u) - Math.sin(u * Math.PI) * (at0 ? 0 : 60), lerp(A[2], B[2], u)); });
    if (put) { this.on.add(it.id); this.dress(); this.say(it, true); this.joy = this.time(); Snd.light(ITEMS.indexOf(it)); } else Snd.hang();
    g.remove(); e.classList.remove('lift'); e.classList.toggle('worn', put); this.seen.add(it.id); this.keep(); this.busy = false;
    if (put && this.seen.size === ITEMS.length && !this.fine) { this.fine = true; Snd.win(); this.confetti(800, 420, 22); } bar();
  }
  keep() { S.sam = ITEMS.filter(t => this.seen.has(t.id)).map(t => (this.on.has(t.id) ? '' : '-') + t.id); }
  dress() {
    const o = this.on, v = { hat: o.has('hat'), tuft: !o.has('hat'), necklace: o.has('necklace'), shirt: o.has('shirt'), trousers: o.has('trousers'), trlow: o.has('trousers') && !o.has('boots'), boots: o.has('boots'), socks: !o.has('boots'), teddy: o.has('teddy') };
    this.k.g.querySelectorAll('[data-w]').forEach(e => { e.style.display = v[e.dataset.w] ? '' : 'none'; });
    this.k.set(o.has('teddy') ? { hr: [44, -190], br: -1, gr: 'fist', wr: 86, tr: 1 } : { hr: [76, -188], br: -1, gr: 'relax', wr: undefined, tr: 0 });
    if (this.tiles) this.tiles.forEach((t, i) => t.classList.toggle('worn', o.has(ITEMS[i].id)));
  }
  say(it, drop) { // the n't falls off when the thing is on
    const on = this.on.has(it.id);
    this.card.innerHTML = `<p>Sam <span class="vb ${on ? 'yes' : 'no'}">is<span class="nt${on ? (drop ? ' fall' : ' off') : ' in'}">n’t</span> ${it.v}</span> ${it.w}.</p>`;
    const n = this.card.querySelector('.fall'); if (n) n.addEventListener('animationend', () => n.remove());
  }
  frame(now) {
    const t = this.joy ? now - this.joy : 9;
    if (t < .9) { const h = hop(t, 0, .62, 1, 30); this.k.set({ py: -h, fl: [-24, -h * .9], fr: [24, -h * .9], lift: h, mouth: 'open', eye: t < .7 ? 'happy' : 'open', tilt: Math.sin(t * 10) * 4 * (1 - t) }, now); this.was = true; }
    else if (this.was) { this.was = false; this.k.set({ py: 0, fl: [-24, 0], fr: [24, 0], lift: 0, mouth: 'smile', eye: 'open', tilt: 0 }, now); }
    else if (!this.b2 || now - this.b2 > .09) { this.b2 = now; this.k.set({}, now); }
  }
}

/* ---------- 2-6: one stage, five clues ---------- */
class Stage extends Page {
  constructor(n) {
    super('work'); svgLayer(this.scene, theatre()); this.svg = svgLayer(this.scene); cast5(this, this.svg);
    this.dim = div('dim'); this.el.insertBefore(this.dim, this.ui);
    this.cols = CAST.map((_, i) => {
      const c = div('col', this.ui, `<i>${'ABCDE'[i]}</i><div class="oval"></div>`); c.style.left = CX(i) - 150 + 'px'; c._soft = true;
      c._tap = () => this.choose(i); return c;
    });
    this.slot = div('slot', this.ui); this.low = div('low', this.ui); this.lens = new Lens(this.ui, 300, 1.75);
    this.show(n);
  }
  show(n, dir) { // the children stay on the stage, only the card changes
    this.run = (this.run || 0) + 1; this.n = n; this.T = TASKS[n]; this.miss = 0; this.busy = false; this.tw = []; this.drag = false;
    this.lens.show(false); this.lens.verdict(); this.dim.classList.remove('on'); this.cols.forEach(c => c.classList.remove('over', 'hint', 'try'));
    if (this.tok) this.tok.remove();
    const old = this.card, T = this.T, nw = this.card = div('card', this.slot, `<div class="home">${n + 1}</div><p>${T.html}</p>`);
    if (old) { const o = { duration: 420, easing: 'cubic-bezier(.5,.05,.3,1)', fill: 'both' }; old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-420 * dir}px)`, opacity: 0 }], o).onfinish = () => old.remove(); nw.animate([{ transform: `translateX(${420 * dir}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o); }
    this.cl = [...nw.querySelectorAll('.cl')];
    this.tok = div('tok', this.ui, `<span>${n + 1}</span>`); this.HOME = [218, 117]; this.put(...this.HOME);
    if (old) this.tok.animate([{ opacity: 0, scale: .4 }, { opacity: 1, scale: 1 }], { duration: 300, delay: 260, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' });
    let off; const over = () => { const i = this.near(); this.cols.forEach((c, k) => c.classList.toggle('over', k === i)); return i; };
    this.tok._drag = {
      start: p => { if (this.busy || S.done[n]) { off = null; return; } const q = toStage(p); off = [q.x - this.tx, q.y - this.ty]; this.tok.classList.add('drag'); Snd.tap(); },
      move: p => { if (!off) return; const q = toStage(p); this.put(q.x - off[0], q.y - off[1]); over(); },
      end: () => { if (!off) return; off = null; const i = over(); this.tok.classList.remove('drag'); this.cols.forEach(c => c.classList.remove('over')); i < 0 ? this.home() : this.choose(i); },
      cancel: () => { if (!off) return; off = null; this.tok.classList.remove('drag'); this.cols.forEach(c => c.classList.remove('over')); this.home(); }
    };
    this.tok._tap = () => { if (!this.busy && !S.done[n]) { Snd.tap(); this.tok.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 360 }); } };
    this.low.innerHTML = '<div class="tr">Перевод</div>'; this.low.classList.remove('show');
    this.low.firstChild._tap = () => { const b = this.low.firstChild; if (b.classList.contains('open')) return; Snd.tap(); b.classList.add('open'); b.textContent = T.ru; };
    this.boxes(); if (S.done[n]) { this.tok.style.display = 'none'; this.cl.forEach(c => c.classList.add('ok')); this.low.classList.add('show'); }
  }
  boxes() { this.cols.forEach((c, i) => { const k = TASKS.findIndex(t => t.a === i), d = S.done[k]; c.classList.toggle('full', d); c.classList.toggle('now', d && k === this.n); c.querySelector('.oval').innerHTML = d ? `<b>${k + 1}</b><span>${TASKS[k].name}</span>` : ''; }); }
  put(x, y) { this.tx = x; this.ty = y; this.tok.style.transform = `translate(${R(x)}px,${R(y)}px)`; }
  near() { if (this.ty < 205) return -1; const i = Math.round((this.tx - 190) / 305); return i >= 0 && i < 5 && Math.abs(this.tx - CX(i)) < 152 ? i : -1; }
  fly(x, y, ms = 460) { const a = [this.tx, this.ty]; return this.tween(ms, u => this.put(lerp(a[0], x, u), lerp(a[1], y, u) - Math.sin(u * Math.PI) * 26)); }
  home() { return this.fly(...this.HOME, 420); }
  async choose(i) {
    const n = this.n, T = this.T, run = this.run, go1 = () => this.alive && run === this.run, a = this.actors[i];
    if (this.busy) return;
    if (S.done[n]) { if (a.t0 === null) { Snd.tap(); a.act(this.time()); } return; }            // solved: a tap plays the action again
    this.busy = true; const C = this.cols[i], full = C.classList.contains('full');
    if (full) { C.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 420 }); Snd.wrong(); await this.home(); this.busy = false; return; }
    Snd.hang(); this.cols.forEach(c => c.classList.remove('hint')); C.classList.add('try');
    this.dim.style.background = `radial-gradient(ellipse ${R(196 * K)}px ${R(382 * K)}px at ${R(OX + CX(i) * K)}px ${R(OY + 612 * K)}px,rgba(255,244,214,.2) 0 45%,rgba(255,244,214,0) 82%,rgba(58,42,72,.5) 100%)`; this.dim.classList.add('on');
    await this.fly(CX(i) + 38, 273); if (!go1()) return;
    const bg = `<rect x="-200" y="-200" width="2000" height="1006" fill="#c6d6d3"/><rect x="-200" y="806" width="2000" height="300" fill="#d3b595"/>`;
    a.k.rest(); this.lens.fill(bg, a.box); let first = true, good = true, k = 0;
    const list = T.cl.map((c, j) => ({ j, not: c[0] === '!', key: c.replace('!', '') })).map(c => ({ ...c, ok: FACTS[i].has(c.key) !== c.not }));
    for (const c of list) {
      if ((c.key === 'he' || c.key === 'she') && c.ok) { this.cl[c.j].classList.add('ok'); continue; }   // he / she is looked at only when it does not fit
      const s = spotOf(i, c.key), x = CX(i) + s[0] * KS, y = FEET + s[1] * KS, o = Math.max(0, 470 - y);   // o: the glass stays below the boxes
      this.lens.verdict(); this.cl[c.j].classList.add('look');
      if (first) { this.lens.put(x, y, o); this.lens.show(true); first = false; await this.wait(420); }
      else { const p = [this.lens.x, this.lens.y, this.lens.off]; await this.tween(620, u => this.lens.put(lerp(p[0], x, u), lerp(p[1], y, u), lerp(p[2], o, u))); }
      if (!go1()) return; await this.wait(560); if (!go1()) return;
      this.cl[c.j].classList.remove('look'); this.cl[c.j].classList.add(c.ok ? 'ok' : 'no'); this.lens.verdict(c.ok ? 'ok' : 'no');
      if (c.ok) { Snd.light(2 + k++ * 2); await this.wait(780); } else { good = false; Snd.wrong(); a.shake(this.time()); await this.wait(1500); }
      if (!go1()) return; if (!good) break;
    }
    this.lens.show(false); C.classList.remove('try');
    if (good && i !== T.a) {      // sentence 3 suits boy A too until sentence 1 has named him: no mistake, number 1 comes first
      const c = $('prog').children[TASKS.findIndex(t => t.a === i)]; c.classList.add('first'); setTimeout(() => c.classList.remove('first'), 5000);
      this.dim.classList.remove('on'); await this.home(); if (!go1()) return; this.cl.forEach(c => c.classList.remove('ok')); this.busy = false; return;
    }
    if (!good) {
      S.clean[n] = false; this.miss++; this.dim.classList.remove('on'); await this.home(); if (!go1()) return;
      this.cl.forEach(c => c.classList.remove('ok', 'no', 'look')); if (this.miss > 1) this.cols[T.a].classList.add('hint'); this.busy = false; return;
    }
    S.done[n] = true; this.tok.style.display = 'none'; this.boxes(); Snd.win(); a.act(this.time()); this.confetti(CX(i), 330); bar();
    await this.wait(ACT[i].dur * 1000 - 300); if (!go1()) return; this.dim.classList.remove('on'); this.low.classList.add('show'); this.busy = false;
  }
}

/* ---------- 7: the photo of the party ---------- */
class End extends Page {
  constructor() {
    super('end'); const rnd = rng(7), all = S.done.every(Boolean), c = S.done.filter((d, i) => d && S.clean[i]).length, X = i => 142 + 269 * i;
    svgLayer(this.scene, `<rect x="-2400" y="-2600" width="6400" height="6600" fill="#5f5273"/><g fill="#6b5e80">${Array.from({ length: 70 }, (_, i) => { const x = -500 + (i % 10) * 260 + rnd() * 170, y = -700 + Math.floor(i / 10) * 360 + rnd() * 260; return y > -40 && y < 215 && x > 30 && x < 1570 ? '' : `<circle cx="${R(x)}" cy="${R(y)}" r="${R(12 + rnd() * 34)}"/>`; }).join('')}</g>`);
    this.head = div('ehead', this.ui); this.stars = `<div class="stars">${S.done.map((d, i) => `<svg viewBox="0 0 24 24" class="${d && S.clean[i] ? 'f' : ''}"><path d="M12 2.600l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.500l-5.900 3.100 1.200-6.500L2.500 9.500l6.600-.900Z"/></svg>`).join('')}</div>`;
    this.title = () => { this.head.className = 'ehead'; this.head.innerHTML = `<h1>${all ? 'Well done!' : 'Guess who is who'}</h1><div>${this.stars}<p>${c} из 5 – с первого раза</p></div>`; }; this.title();
    const ph = this.ph = div('photo', this.ui), s = el('svg', { viewBox: '0 0 1360 600' }, ph);
    s.innerHTML = `<rect width="1360" height="600" fill="url(#wall)"/><rect y="500" width="1360" height="100" fill="url(#floor)"/><path d="M0 26Q340 92 680 40T1360 26" fill="none" stroke="#f4ece0" stroke-width="4"/>` +
      Array.from({ length: 17 }, (_, i) => { const x = 30 + i * 80, t = x / 1360, y = t < .5 ? lerp(lerp(26, 92, t * 2), lerp(92, 40, t * 2), t * 2) : lerp(lerp(40, -12, t * 2 - 1), lerp(-12, 26, t * 2 - 1), t * 2 - 1); return `<path d="M${x} ${R(y)}l44 ${t < .25 ? 6 : t < .5 ? -4 : 0}-22 46Z" fill="${['#c9706c', '#dcb05c', '#7fa48f', '#8f7bb5', '#7394ad'][i % 5]}"/>`; }).join('');
    const g = el('svg', { viewBox: '0 0 1360 600' }, ph);
    CAST.forEach((_, i) => { const a = new Actor(g, i, X(i), 562, .93); this.actors.push(a); });
    CAST.forEach((_, i) => {
      const k = TASKS.findIndex(t => t.a === i), d = S.done[k], e = div('tag' + (d ? '' : ' no'), ph, `<i>${'ABCDE'[i]}</i>` + (d ? `<b>${k + 1}</b><span>${TASKS[k].name}</span>` : '<b>?</b>')); e.style.left = X(i) - 107 + 'px';
      const hit = div('hit', ph); hit.style.left = X(i) - 128 + 'px';
      hit._soft = true; hit._tap = e._tap = () => { if (!d) { go(FIRST + k); return; } Snd.light(i); this.actors[i].act(this.time()); ph.querySelectorAll('.tag').forEach(t => t.classList.toggle('sel', t === e)); this.head.className = 'ehead say'; this.head.innerHTML = `<p>${TASKS[k].html}</p>`; };
    });
    div('flash', this.el); this.party(all);
  }
  async party(all) { await this.wait(650); Snd.drop(196, 0, .5, .12); Snd.drop(330, .07, .4, .1); if (!all) return; await this.wait(700); Snd.win(); this.confetti(400, 330, 20); this.confetti(1200, 330, 20); for (let i = 0; i < 5; i++) { this.actors[i].act(this.time()); await this.wait(180); } }
}

/* ---------- moving between slides ---------- */
const make = i => i === 0 ? new Cover() : i === 1 ? new Sam() : i < LAST ? new Stage(i - FIRST) : new End();
function go(i, jump) {
  i = clamp(i, 0, LAST); if (moving || (cur && i === S.i && !jump)) return;
  Input.drop(); Ink.clear(); const old = cur, dir = i >= S.i ? 1 : -1; S.i = i; Snd.tap();
  if (old instanceof Stage && i >= FIRST && i < LAST && !jump) { old.show(i - FIRST, dir); bar(); return; }
  const nw = cur = make(i); bar(); if (!old) return;
  old.leave(); if (jump) { old.el.remove(); return; }
  moving = true; const o = { duration: 620, easing: 'cubic-bezier(.6,.05,.25,1)', fill: 'both' };
  old.el.animate([{ transform: 'none' }, { transform: `translateX(${-100 * dir}%)` }], o);
  const an = nw.el.animate([{ transform: `translateX(${100 * dir}%)` }, { transform: 'none' }], o);
  setTimeout(() => { an.cancel(); old.el.remove(); moving = false; }, 640);
}
function again() { // the same slide from the start
  const i = S.i; if (moving) return;
  if (i === 1) S.sam = []; else if (i >= FIRST && i < LAST) { S.done[i - FIRST] = false; S.clean[i - FIRST] = true; }
  go(i, true);
}
function restart() { S.done.fill(false); S.clean.fill(true); S.sam = []; go(0); }
const NEXT = $('next').innerHTML;
function bar() {
  const i = S.i; $('back').style.visibility = i ? 'visible' : 'hidden'; $('again').style.visibility = i && i < LAST ? 'visible' : 'hidden';
  [...$('prog').children].forEach((e, k) => { e.classList.toggle('done', S.done[k]); e.classList.toggle('cur', i === k + FIRST); });
  $('next').classList.toggle('go', i === 1 ? S.sam.length === ITEMS.length : i >= FIRST && i < LAST && S.done[i - FIRST]);
  $('next').innerHTML = i === LAST ? '<span>Сначала</span><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/></svg>' : NEXT;
}
function forward() { if (S.i === LAST) restart(); else if (S.i === 0 && cur && !cur.opened) cur.open(); else go(S.i + 1); }

function start(d) {
  if (d && typeof d.i === 'number') Object.assign(S, { i: clamp(d.i, 0, LAST), done: d.done || S.done, clean: d.clean || S.clean, sam: d.sam || S.sam });
  $('defs').innerHTML = DEFS + DRAPE;
  Pen.cv = $('ink'); Pen.cx = Pen.cv.getContext('2d'); $('bar')._bar = true;
  $('back')._tap = () => go(S.i - 1); $('next')._tap = forward; $('again')._tap = again;
  $('pen')._tap = () => { Pen.on = !Pen.on; document.body.classList.toggle('pen', Pen.on); Snd.tap(); };
  $('wipe')._tap = () => { Ink.clear(); Snd.tap(); };
  $('prog').innerHTML = TASKS.map((_, k) => `<i>${k + 1}</i>`).join(''); [...$('prog').children].forEach((e, k) => { e._tap = () => go(k + FIRST); });
  addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'PageDown') forward(); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(S.i - 1); });
  fit(); addEventListener('resize', fit); go(S.i, true);
  const loop = ms => { requestAnimationFrame(loop); if (cur && !moving) cur.tick(ms); }; requestAnimationFrame(loop);
}
const boot = d => (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('600 46px Fredoka'), document.fonts.load('700 88px Fredoka'), document.fonts.load('800 32px Nunito', 'Я')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => start(d), () => start(d));
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ i: S.i, done: S.done, clean: S.clean, sam: S.sam }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
