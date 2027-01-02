// The whole text: picture of the chosen sentence on the left, the English text on a sheet on the right.
import { SENTENCES, UI } from './content.js';
import { stage } from './stage.js';
import { el, Scope, breakLines, RM } from './util.js';
import { english, solvedList } from './board.js';
import { sheet, twine, pin, peg } from './paper.js';
import { SceneView, SCENES } from './scene.js';
import { say } from './audio.js';
const state = { at: -1, ru: false };

export class TextPage {
  constructor(host) { this.host = host; this.scope = new Scope(); this.build(); }
  build() {
    const W = stage.W, H = stage.H; this.root = el('section', 'text', this.host); this.back = el('div', 'backdrop', this.root);
    const X1 = Math.round(W / 2 - 800 + 690), SW = W - X1 - 36, top = 138, SH = H - top - 98, LW = X1 - 36 - 34; this.X1 = X1;
    const tw = SW - 84;
    // the largest letters that fit together with one opened translation
    const ruF = '700 28px Nunito'; let size = 46, E, R, lh, gap, total;
    for (; size >= 34; size -= 1) { E = SENTENCES.map((s) => breakLines(english(s), `500 ${size}px Fredoka`, tw)); R = SENTENCES.map((s) => breakLines(s.ru, ruF, tw)); lh = Math.round(size * 1.22); gap = 14; total = E.reduce((a, l) => a + l.length * lh + gap, 0) + Math.max(...R.map((l) => l.length)) * 36 + 6; if (total <= SH - 40 && E.every((l) => l.length < 3)) break; }
    gap += Math.min(12, Math.max(0, (SH - 40 - total) / 7));
    const sh = el('div', 'page', this.root); Object.assign(sh.style, { left: X1 + 'px', top: top + 'px', width: SW + 'px', height: SH + 'px' });
    let y = (SH - (E.reduce((a, l) => a + l.length * lh + gap, 0) - gap) - 72) / 2; if (y < 22) y = 22;
    this.rows = SENTENCES.map((s, i) => {
      const h = E[i].length * lh, r = el('div', 'row', sh); Object.assign(r.style, { top: y - gap / 2 + 'px', height: h + gap + 'px', left: '18px', width: SW - 36 + 'px' });
      r.dataset.act = 'pick'; r.dataset.arg = i; r.dataset.pen = 'write'; el('div', 'sel', r);
      const p = el('p', 'en', r, E[i].join('<br>')); p.lang = 'en'; Object.assign(p.style, { fontSize: size + 'px', lineHeight: lh + 'px', top: gap / 2 + 'px' });
      const q = el('p', 'rl', r, R[i].join('<br>')); q.lang = 'ru'; q.style.top = h + gap / 2 + 2 + 'px';
      const o = { r, sel: r.firstChild, q, h: h + gap, y: y - gap / 2, ruH: R[i].length * 36 + 8 }; y += h + gap; return o;
    });
    // photo on the string
    const ph = Math.round(LW * 0.625), py = Math.max(top + 46, Math.round(top + (SH - ph) / 2 - 24)); this.frame = { w: LW - 28, h: ph };
    const ly = sheet(X1 + 40, 80, (x, w, h, q) => { const f = (t) => 26 + 9 * 4 * (t / (X1 - 10)) * (1 - t / (X1 - 10)); twine(x, 20, X1 - 26, f, q); pin(x, 20, f(20), q); pin(x, X1 - 26, f(X1 - 26), q); }, 'lines'); ly.style.top = py - 62 + 'px';
    this.left = el('div', 'left', this.root); this.left.appendChild(ly);
    const fr = el('div', 'photo', this.left); Object.assign(fr.style, { left: '36px', top: py - 20 + 'px', width: LW + 'px', height: ph + 28 + 'px' });
    this.hole = el('div', 'hole', fr); this.hole.dataset.act = 'picture'; this.hole.dataset.pen = 'write'; this.hole.dataset.turn = '';
    this.hole.turner = { pen: false, start: (p) => this.view.grab(p), move: (p, far) => far && this.view.drag(p), end: (p, tap) => { this.view.drop(); if (tap) this.view.play(); }, cancel: () => this.view.drop() };
    [0.14, 0.86].forEach((t) => { const p = el('div', 'peg', fr); p.style.left = LW * t - 7 + 'px'; p.style.top = '-22px'; p.appendChild(el('i')).appendChild(peg()); });
    // the whole Russian text, line by line beside the English
    const all = (this.all = el('div', 'page ruall', this.root)); Object.assign(all.style, { left: '36px', top: top + 'px', width: LW + 18 + 'px', height: SH + 'px' });
    this.rows.forEach((o, i) => { const l = breakLines(SENTENCES[i].ru, '700 26px Nunito', LW - 30), p = el('p', 'rl2', all, l.join('<br>')); p.lang = 'ru'; p.style.top = o.y + gap / 2 + (lh - 34) / 2 + 'px'; });
    const b = (this.btn = el('button', 'pill ruBtn', this.root, UI.ru)); b.type = 'button'; b.dataset.act = 'ru'; b.dataset.chrome = ''; b.style.right = '36px'; b.style.top = top - 66 + 'px';
    this.pic(false); this.apply(false);
  }
  pic(fade) {
    const id = state.at < 0 ? 'cover' : SENTENCES[state.at].id, old = this.view, v = (this.view = new SceneView(id, this.hole, { alive: true, fade: fade ? 420 : 200 }));
    v.setCamera({ W: this.frame.w, H: this.frame.h, free: [0, this.frame.h], cover: this.frame.h, focus: SCENES[id].full || undefined });
    if (old) v.ready.then(() => old.destroy(500)); else if (solvedList().every(Boolean)) v.play(); // the whole text is done: a little party
    const b = el('img', 'bd', this.back); b.alt = ''; b.src = SCENES[id].thumb; const o = this.bd; this.bd = b; requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('on'))); if (o) setTimeout(() => o.remove(), 900);
  }
  apply(anim) {
    const { at, ru } = state; let shift = 0;
    this.root.classList.toggle('still', !anim);
    this.rows.forEach((o, i) => { const on = i === at; o.r.classList.toggle('on', on); o.r.classList.toggle('open', on && ru); o.r.style.transform = `translate3d(0,${shift}px,0)`; if (on && ru) shift += o.ruH; o.sel.style.transform = 'none'; o.sel.style.height = o.h + (on && ru ? o.ruH : 0) + 'px'; });
    const whole = at < 0 && ru; this.all.classList.toggle('on', whole); this.left.classList.toggle('off', whole); this.btn.classList.toggle('on', ru);
  }
  pick(i) { if (state.at !== i) state.ru = false; else if (!state.ru) { state.at = -1; this.pic(true); this.apply(true); return; } if (state.at !== i) { state.at = i; this.pic(true); } else state.ru = false; this.apply(true); say(SENTENCES[i].id); }
  toggle() { state.ru = !state.ru; this.apply(true); }
  play() { this.view.play(); }
  camera() { return null; }
  rebuild() { this.scope.end(); this.view.destroy(); this.view = null; this.bd = null; this.root.remove(); this.scope = new Scope(); this.build(); }
  enter() { this.scope.anim(this.root, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }
  destroy() { this.scope.end(); this.view.destroy(); this.root.remove(); }
}
