// Cover: the picture, the title as a party garland, a slim sheet with two buttons.
import { COVER } from './content.js';
import { stage } from './stage.js';
import { el, Scope } from './util.js';
import { pennant, twine, sheet, peg } from './paper.js';
const COL = [['#bd5a74', '#a04059'], ['#d9a04a', '#bd7f2c'], ['#4f8d90', '#376f73'], ['#9485ba', '#75669c'], ['#cd7d4b', '#ad5f31']];

export class Cover {
  constructor(host) { this.host = host; this.scope = new Scope(); this.build(); }
  build() {
    const W = stage.W; this.root = el('section', 'cover', this.host);
    const letters = []; COVER.title.forEach((w, k) => { if (k) letters.push(null); [...w].forEach((c) => (c === '’' ? (letters[letters.length - 1] += c) : letters.push(c))); });
    const fw = 96, fh = 132, gap = 9, space = 46, tw = letters.reduce((a, c) => a + (c ? fw + gap : space), -gap), x0 = (W - tw) / 2;
    const sag = 64, yAt = (x) => { const t = x / W; return 22 + sag * 4 * t * (1 - t); };
    const cv = sheet(W, 150, (x, w, h, q) => twine(x, -6, w + 6, yAt, q, 7)); cv.className = 'lines'; this.root.appendChild(cv);
    const h1 = el('h1', 'garland', this.root); h1.setAttribute('aria-label', COVER.title.join(' ')); let x = x0, n = 0;
    for (const c of letters) {
      if (!c) { x += space; continue; }
      const cx = x + fw / 2, sl = Math.atan((yAt(cx + 30) - yAt(cx - 30)) / 60) * 180 / Math.PI;
      const f = el('div', 'pennant', h1); Object.assign(f.style, { left: x + 'px', top: yAt(cx) + 'px', width: fw + 'px', height: fh + 'px' });
      const sw = el('div', 'swing', f); sw.style.transform = `rotate(${sl.toFixed(2)}deg)`; const col = COL[(n * 2) % 5]; sw.appendChild(pennant(fw, fh, col[0], col[1], n + 3)); el('span', 'L', sw, c);
      const p = el('div', 'peg', sw); p.style.left = fw / 2 - 7 + 'px'; p.appendChild(el('i')).appendChild(peg());
      const g = (d) => ({ transform: `rotate(${(sl + d).toFixed(2)}deg)`, easing: 'cubic-bezier(.37,0,.63,1)' });
      this.scope.anim(sw, [g(0), g(3.2), g(-2.2), g(1.4), g(-0.7), g(0)], { duration: 3000, delay: 250 + n * 75 }); x += fw + gap; n++;
    }
    const s = el('div', 'coverbar', this.root); el('p', 'line', s, COVER.line);
    const b = (cls, act, arg, t) => { const k = el('button', 'pill ' + cls, s, t); k.type = 'button'; k.dataset.act = act; k.dataset.arg = arg; k.dataset.chrome = ''; };
    b('', 'go', 8, COVER.all); b('main', 'go', 1, COVER.start + '<svg class="ic" viewBox="0 0 24 24"><path d="M9 5.500l6.500 6.500L9 18.500"/></svg>');
  }
  camera() { return { free: [170, stage.H - 120], cover: stage.H, focus: null }; }
  rebuild() { this.scope.end(); this.root.remove(); this.scope = new Scope(); this.build(); }
  enter() {}
  destroy() { this.scope.end(); this.root.remove(); }
}
