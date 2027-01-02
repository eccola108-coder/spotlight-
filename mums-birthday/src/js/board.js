// A sentence page: the sheet with the Russian sentence, the string, the tray with the word cards and the verb reels.
import { SENTENCES } from './content.js';
import { stage } from './stage.js';
import { el, Scope, textWidth, breakLines, clamp, RM } from './util.js';
import { flag, twine, pin, peg, sheet } from './paper.js';
import { Drum, DRUM_H, CAP, AXLE, warm } from './drum.js';
import { sfx, say, hasVoice } from './audio.js';

export const CARD = '500 46px Fredoka', RU = '800 42px Nunito', EN = '500 50px Fredoka', RU2 = '700 29px Nunito';
const CH = 66, PAD = 24, GAP = 14, SGAP = 12, MAX = 1500, BAR = 88, SAG = 11, ROW = 94, TROW = 79;

const isVerb = (c) => typeof c !== 'string';
export const base = (c) => (isVerb(c) ? c.base : c);
const word = (c) => (isVerb(c) ? c.forms[c.right] : c);
const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const wordsOf = (s, o) => o.seq.map((n, i) => { let t = word(s.cards[n]); if (i === 0) t = cap(t); if (o.comma && o.comma.includes(i)) t += ','; if (i === o.seq.length - 1) t += '.'; return t; });
export const english = (s, o = s.orders[0]) => wordsOf(s, o).join(' ');

// --- state of the pages (kept while the deck is open)
function shuffled(s) {
  const n = s.cards.length, a = [...Array(n).keys()], key = (l) => l.map((i) => base(s.cards[i])).join('|'); let best = null;
  for (let t = 0; t < 60; t++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    let near = 0; for (const o of s.orders) { if (key(o.seq) === key(a)) near += 99; for (let i = 1; i < n; i++) if (o.seq.indexOf(a[i]) === o.seq.indexOf(a[i - 1]) + 1) near++; if (a[0] === o.seq[0]) near += 0.5; }
    if (!best || near < best.near) best = { near, a: a.slice() };
    if (near <= 1) break;
  }
  return best.a;
}
const fresh = (s) => ({ tray: shuffled(s), hung: [], reel: null, home: 3 + Math.floor(Math.random() * 3), solved: false });
export const states = SENTENCES.map(fresh);
export const solvedList = () => states.map((s) => s.solved);

const same = (s, a, b) => base(s.cards[a]) === base(s.cards[b]);
export function fitting(s, hung) { return s.orders.filter((o) => hung.every((c, i) => same(s, c, o.seq[i]))); }

// --- measured places; nothing is ever moved by an arriving card
function rowsOf(widths, gap, br) {
  const sum = (a) => a.reduce((x, y) => x + y, 0) + gap * (a.length - 1);
  if (sum(widths) <= MAX) return [{ from: 0, to: widths.length, w: sum(widths) }];
  let best = null; const t = (i) => { const a = sum(widths.slice(0, i)), b = sum(widths.slice(i)); return { i, a, b, m: Math.max(a, b) }; };
  if (br) { const r = t(br); if (r.m <= MAX + 20) best = r; }
  if (!best) for (let i = 1; i < widths.length; i++) { const r = t(i); if (!best || r.m < best.m) best = r; }
  return [{ from: 0, to: best.i, w: best.a }, { from: best.i, to: widths.length, w: best.b }];
}
const cardW = (t, verb) => Math.ceil(Math.max(78, textWidth(t, CARD) + PAD * 2 + (verb ? 44 : 0)));

function layout(s, st) {
  const cx = stage.W / 2, L = {};
  L.ru = breakLines(s.ru, RU, 1536);
  const ruH = 53 * L.ru.length, y0 = 22 + ruH;
  L.orders = s.orders.map((o) => { const ws = wordsOf(s, o), w = ws.map((t) => cardW(t)); return { ws, w, rows: rowsOf(w, SGAP, o.br) }; });
  const srows = Math.max(...L.orders.map((o) => o.rows.length)), roomy = srows === 1;
  L.strings = [...Array(srows).keys()].map((i) => y0 + (roomy ? 28 : 22) + i * ROW);
  L.half = Math.min(770, stage.W / 2 - 34);
  L.yAt = (r, x) => { const t = clamp((x - (cx - L.half)) / (2 * L.half), 0, 1); return L.strings[r] + SAG * 4 * t * (1 - t); };
  L.orders.forEach((o) => { o.pos = []; o.rows.forEach((r, ri) => { let x = cx - r.w / 2; for (let i = r.from; i < r.to; i++) { const c = x + o.w[i] / 2, sl = (L.yAt(ri, c + 20) - L.yAt(ri, c - 20)) / 40; o.pos.push({ x, y: L.yAt(ri, c) + 1, w: o.w[i], row: ri, rot: (Math.atan(sl) * 180) / Math.PI }); x += o.w[i] + SGAP; } }); });
  const tw = st.tray.map((n) => cardW(base(s.cards[n]), isVerb(s.cards[n]))), tr = rowsOf(tw, GAP);
  const ty = L.strings[srows - 1] + SAG + CH + (roomy ? 34 : 18);
  L.tray = {}; tr.forEach((r, ri) => { let x = cx - r.w / 2; for (let i = r.from; i < r.to; i++) { L.tray[st.tray[i]] = { x, y: ty + 13 + ri * TROW, w: tw[i] }; x += tw[i] + GAP; } });
  L.trayBox = { y: ty, h: 13 * 2 + CH + (tr.length - 1) * TROW - 2, w: Math.min(stage.W - 48, Math.max(...tr.map((r) => r.w)) + 64) };
  L.h = ty + L.trayBox.h + 14 + BAR;
  return L;
}
export function stripLayout(s, st) {
  const o = fitting(s, st.hung)[0] || s.orders[0], en = breakLines(english(s, o), EN, 1510), ru = breakLines(s.ru, RU2, 1500);
  return { en, ru, h: 20 + 37 * ru.length + 6 + 60 * en.length + 12 + BAR };
}

let pegImg = null, pegQ = 0;
const pegCanvas = () => { if (!pegImg || pegQ !== stage.q) { pegImg = peg(); pegQ = stage.q; } const c = pegImg.cloneNode(); c.getContext('2d').drawImage(pegImg, 0, 0); return c; };
const REEL = '<svg class="reel" viewBox="0 0 38 38" width="38" height="38" aria-hidden="true"><rect x="0" y="16" width="38" height="6" rx="3" fill="#cf9a3f"/><rect x="0" y="16" width="38" height="2" rx="1" fill="#f6dc9c"/><rect x="7" y="4" width="24" height="30" fill="#dfae6e"/><path d="M7 4H31V12.500H7Z" fill="#f3d5a4"/><path d="M7 25.500H31V34H7Z" fill="#a9713a"/><path d="M7 12.500H31M7 25.500H31" stroke="#7c4d22" stroke-width="1.300"/><path d="M15.500 17.500L19 14.800 22.500 17.500M15.500 20.800L19 23.500 22.500 20.800" fill="none" stroke="#3d3552" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.500" y="1.500" width="6.500" height="35" rx="3" fill="#b4506a"/><rect x="28" y="1.500" width="6.500" height="35" rx="3" fill="#b4506a"/><rect x="5" y="3.500" width="1.600" height="31" rx=".8" fill="#e6a3b2"/><rect x="29.500" y="3.500" width="1.600" height="31" rx=".8" fill="#e6a3b2"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>';

export class Board {
  constructor(n, host, app) { this.n = n; this.s = SENTENCES[n]; this.host = host; this.app = app; this.scope = new Scope(); this.build(); }
  get st() { return states[this.n]; }
  tintOf(c) { return (c * 5 + this.n * 2 + Math.floor(c / 6)) % 6; }

  build() {
    const s = this.s, st = this.st, L = (this.L = layout(s, st)), W = stage.W;
    this.root = el('section', 'board', this.host);
    const sh = (this.sheet = el('div', 'sheet', this.root)); sh.style.height = L.h + 'px';
    this.work = el('div', 'work', sh);
    el('p', 'ru', this.work, L.ru.join('<br>')).lang = 'ru';
    const tb = el('div', 'tray', this.work); Object.assign(tb.style, { left: (W - L.trayBox.w) / 2 + 'px', top: L.trayBox.y + 'px', width: L.trayBox.w + 'px', height: L.trayBox.h + 'px' });
    const top = L.strings[0] - 20, hh = L.strings[L.strings.length - 1] + 40 - top;
    const lines = sheet(W, hh, (x, w, h, q) => { x.translate(0, -top); L.strings.forEach((y, r) => { const a = W / 2 - L.half, b = W / 2 + L.half; twine(x, a, b, (t) => L.yAt(r, t), q); pin(x, a, y, q); pin(x, b, y, q); }); }, 'lines'); lines.style.top = top + 'px'; this.work.appendChild(lines);
    this.trayEl = el('div', 'cards', this.work); this.strEl = el('div', 'cards', this.work);
    this.cards = {};
    st.tray.forEach((c) => { const on = st.hung.includes(c) || st.reel === c; const k = this.trayCard(c); if (on) k.classList.add('gone'); });
    st.hung.forEach((c, i) => this.hang(i, this.orderNow(), false));
    this.done = el('div', 'done', sh);
    if (st.solved) this.toDone(false); else if (st.reel !== null) this.openReel(st.reel, false); else this.scope.after(700, () => warm(this.scope));
  }
  orderNow(extra) { const h = extra == null ? this.st.hung : [...this.st.hung, extra]; const o = fitting(this.s, h)[0]; return this.L.orders[this.s.orders.indexOf(o)]; }

  trayCard(c) {
    const P = this.L.tray[c], d = this.s.cards[c], verb = isVerb(d);
    const b = el('button', 'card' + (verb ? ' verb' : ''), this.trayEl); b.type = 'button'; b.dataset.act = 'card'; b.dataset.arg = c;
    Object.assign(b.style, { left: P.x + 'px', top: P.y + 'px', width: P.w + 'px', height: CH + 'px' });
    b.appendChild(flag(P.w, CH, this.tintOf(c), c * 7 + this.n + 1));
    el('span', 't', b, (verb ? REEL : '') + base(d)); this.cards[c] = b; return b;
  }
  hang(i, O, anim, from) {
    const P = O.pos[i], c = this.st.hung[i];
    const w = el('div', 'hung', this.strEl); Object.assign(w.style, { left: P.x + 'px', top: P.y + 'px', width: P.w + 'px', height: CH + 'px' });
    const sw = el('div', 'swing', w); sw.style.transform = `rotate(${P.rot.toFixed(2)}deg)`;
    sw.appendChild(flag(P.w, CH, this.tintOf(c), c * 7 + this.n + 1)); el('span', 't', sw, O.ws[i]);
    const pegs = [5, P.w - 19].map((x, k) => { const p = el('div', 'peg', sw); p.style.left = x + 'px'; const r = el('i', '', p); r.style.transform = `rotate(${k ? 2.5 : -2.5}deg)`; r.appendChild(pegCanvas()); return p; });
    if (!anim) return w;
    const dx = from.x - P.x - P.w / 2, dy = from.y - P.y, rot = clamp(-dx / 90, -7, 7);
    const ms = clamp(360 + Math.hypot(dx, dy) * 0.28, 420, 640);
    if (RM) this.scope.anim(w, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
    else {
      w.style.zIndex = 5;
      const A = this.scope.anim(w, [
        { transform: `translate(${dx}px,${dy}px) scale(1)`, easing: 'cubic-bezier(.35,0,.5,1)' },
        { transform: `translate(${dx * 0.42}px,${dy * 0.5 - 26}px) scale(1.05) rotate(${rot}deg)`, offset: 0.5, easing: 'cubic-bezier(.4,.1,.25,1)' },
        { transform: 'none' }], { duration: ms, fill: 'backwards' });
      A.finished.then(() => { w.style.zIndex = ''; }, () => {});
      pegs.forEach((p, k) => this.scope.anim(p, [{ opacity: 0, transform: 'translateY(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: ms - 60 + k * 50, fill: 'backwards', easing: 'cubic-bezier(.3,.9,.4,1)' }));
      this.swing(sw, P, ms, 1);
    }
    return Object.assign(w, { ms: RM ? 160 : ms });
  }
  swing(sw, P, delay, k) {
    const a = clamp(330 / P.w, 0.7, 2.6) * k, r = P.rot, f = (d) => ({ transform: `rotate(${(r + d).toFixed(2)}deg)`, easing: 'cubic-bezier(.37,0,.63,1)' });
    this.scope.anim(sw, [f(0), f(a), f(-a * 0.66), f(a * 0.4), f(-a * 0.2), f(a * 0.08), f(0)], { duration: 1900, delay });
  }

  tap(c) {
    const s = this.s, st = this.st; if (st.solved || st.reel !== null || st.hung.includes(c)) return;
    const ok = fitting(s, [...st.hung, c]).length > 0, b = this.cards[c];
    if (!ok) return this.wrong(b, c);
    const P = this.L.tray[c], from = { x: P.x + P.w / 2, y: P.y };
    b.classList.add('gone');
    if (isVerb(s.cards[c])) { st.reel = c; sfx.tap(); this.openReel(c, true, from); return; }
    st.hung.push(c); this.app.changed(c); sfx.right();
    const w = this.hang(st.hung.length - 1, this.orderNow(), true, from);
    if (st.hung.length === s.cards.length) this.solve(w.ms || 0);
  }
  wrong(b, c) {
    if (b.red) return; sfx.wrong();
    const P = this.L.tray[c], r = (b.red = el('div', 'red', b)); r.appendChild(flag(P.w, CH, 0, c * 7 + this.n + 1, true));
    const t = b.querySelector('.t').cloneNode(true); r.appendChild(t); el('b', 'cross', r, CROSS);
    this.scope.anim(r, [{ opacity: 0 }, { opacity: 1 }], { duration: 130 });
    this.scope.after(820, () => { r.style.opacity = 0; this.scope.after(260, () => { r.remove(); b.red = null; }); });
  }

  openReel(c, anim, from) {
    const s = this.s, st = this.st, d = s.cards[c], O = this.orderNow(c), i = st.hung.length, P = O.pos[i], L = this.L;
    const fw = Math.max(210, Math.ceil(Math.max(...d.forms.map((f) => textWidth(f, '600 50px Fredoka')))) + 128), w = fw + 2 * CAP + 2 * AXLE;
    const left = i && O.pos[i - 1].row === P.row ? O.pos[i - 1].x + O.pos[i - 1].w + 10 : stage.W / 2 - L.half + 16, right = stage.W / 2 + L.half - 16;
    const x = Math.max(left, Math.min(P.x + P.w / 2 - w / 2, right - w)), y = L.yAt(P.row, x + w / 2) + 10;
    const holder = (this.reelBox = el('div', 'reelbox', this.work)); Object.assign(holder.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: DRUM_H + 'px' });
    const open = () => {
      this.sheet.classList.add('turning');
      const D = (this.drum = new Drum(holder, { forms: d.forms, right: d.right, width: fw, home: st.home, scope: this.scope, onRight: () => this.closeReel(c, x + w / 2, y), onWrong: null }));
      D.cy = stage.H - L.h + y + DRUM_H / 2;
      if (anim) { this.scope.anim(D.node, [{ opacity: 0, transform: 'scale(.72,.3)' }, { opacity: 1, transform: 'scale(1,1)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.25,1)' }); D.rollIn(); }
    };
    if (!anim || RM) { open(); return; }
    // the flag flies to its place and opens there as a reel
    const P0 = L.tray[c], fl = el('div', 'hung', this.strEl); Object.assign(fl.style, { left: x + w / 2 - P0.w / 2 + 'px', top: y + 30 + 'px', width: P0.w + 'px', height: CH + 'px', zIndex: 6 });
    fl.appendChild(flag(P0.w, CH, this.tintOf(c), c * 7 + this.n + 1)); el('span', 't', fl, REEL + base(d)).classList.add('v');
    const dx = from.x - (x + w / 2), dy = from.y - (y + 30);
    this.scope.anim(fl, [{ transform: `translate(${dx}px,${dy}px)`, easing: 'cubic-bezier(.35,0,.5,1)' }, { transform: `translate(${dx * 0.4}px,${dy * 0.5 - 20}px) scale(1.04)`, offset: 0.5, easing: 'cubic-bezier(.4,.1,.25,1)' }, { transform: 'none' }], { duration: 440, fill: 'both' });
    this.scope.after(430, () => { open(); this.scope.anim(fl, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); this.scope.after(170, () => fl.remove()); });
  }
  closeReel(c, cx, y) {
    const st = this.st, box = this.reelBox; st.reel = null; st.home = 3 + Math.floor(Math.random() * 3); st.hung.push(c); this.app.changed(c); sfx.right();
    this.sheet.classList.remove('turning'); this.drum = null; this.reelBox = null; box.classList.add('closing');
    const w = this.hang(st.hung.length - 1, this.orderNow(), true, { x: cx, y: y + DRUM_H / 2 - CH / 2 });
    this.scope.anim(w, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    const a = this.scope.anim(box, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.82,.3)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
    a.finished.then(() => box.remove(), () => {});
    if (st.hung.length === this.s.cards.length) this.solve(w.ms || 0);
  }

  solve(after) {
    this.st.solved = true; const sc = this.scope;
    sc.after(after + 260, () => { sfx.done(); [...this.strEl.children].forEach((w, i) => { const sw = w.firstChild; const O = this.orderNow(); if (sw && O.pos[i]) this.swing(sw, O.pos[i], i * 70, 0.8); }); });
    sc.after(after + 1250, () => { this.app.solved(this.n); this.toDone(true); });
  }
  toDone(anim) {
    const s = this.s, st = this.st, D = (this.D = stripLayout(s, st)), d = this.done; d.textContent = '';
    d.style.height = D.h + 'px';
    el('p', 'ru2', d, D.ru.join('<br>')).lang = 'ru';
    // every word knows its card, so that the picture and the sentence can point at each other
    const order = fitting(s, st.hung)[0] || s.orders[0], own = wordsOf(s, order).flatMap((t, i) => t.split(' ').map(() => order.seq[i])); let n = 0;
    const e = el('p', 'en', d, D.en.map((l) => l.split(' ').map((w) => { const c = own[n++]; return `<span data-act="word" data-c="${c}">${w}</span>`; }).join(' ')).join('<br>')); e.lang = 'en'; this.en = e;
    const ms = anim && !RM ? 950 : 0;
    this.sheet.style.transition = ms ? `transform ${ms}ms cubic-bezier(.5,.02,.2,1)` : 'none';
    void this.sheet.offsetWidth;
    this.sheet.classList.add('folded'); this.sheet.style.transform = `translate3d(0,${this.L.h - D.h}px,0)`;
    if (ms) { this.scope.anim(this.work, [{ opacity: 1 }, { opacity: 0 }], { duration: 380 }); this.scope.anim(d, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 1000 }); }
  }
  glow(cards) { if (!this.en) return; for (const w of this.en.querySelectorAll('span')) { const on = cards.includes(+w.dataset.c); w.classList.remove('hot'); if (on) { void w.offsetWidth; w.classList.add('hot'); } } }
  touchWord(c) { if (!this.st.solved) return; sfx.tap(); this.glow([c]); this.app.word(c); this.say(); }
  // where the camera looks: between the pie and the sheet
  camera() {
    const H = stage.H, h = this.st.solved && this.D ? this.D.h : this.L.h;
    return { free: [this.st.solved ? 40 : 84, H - h], cover: H - h + 44, top: H - h };
  }
  again() { this.scope.end(); states[this.n] = fresh(this.s); this.root.remove(); this.scope = new Scope(); this.drum = null; this.D = null; this.build(); this.scope.anim(this.work, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }
  rebuild() { const mid = this.scope; mid.end(); this.root.remove(); this.scope = new Scope(); this.drum = null; this.D = null; this.build(); }
  say() { say(this.s.id); }
  enter() { this.scope.anim(this.sheet, [{ opacity: 0 }, { opacity: 1 }], { duration: 320 }); }
  destroy() { this.scope.end(); this.root.remove(); }
}
