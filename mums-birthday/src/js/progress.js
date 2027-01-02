// The birthday pie at the top: seven candles (one for each sentence) and a page sign for the whole text.
import { el } from './util.js';
import { stage } from './stage.js';
import { sheet, roundRect, mix, plank } from './paper.js';
const CELL = 60, SIDE = 24, PIE = CELL * 7 + SIDE * 2, PAGE = 84, W = PIE + PAGE + 16, H = 112;
const WAX = ['#c4687f', '#d99a3d', '#3f7f83', '#9a8bc0', '#cf7a45', '#8a9a5b', '#b4506a'];
let box = null, cells = [], page = null;

const candle = (c, i) => `<svg viewBox="0 0 60 112" width="60" height="112" aria-hidden="true"><defs><linearGradient id="wx${i}" x1="0" x2="1"><stop offset="0" stop-color="${mix(c, '#ffffff', 0.32)}"/><stop offset=".35" stop-color="${mix(c, '#ffffff', 0.5)}"/><stop offset="1" stop-color="${mix(c, '#4a2c3a', 0.14)}"/></linearGradient><clipPath id="cw${i}"><rect x="24" y="33" width="12" height="32" rx="3"/></clipPath></defs>
<path d="M30 34V27" stroke="#6b4a42" stroke-width="2" stroke-linecap="round"/><rect x="24" y="33" width="12" height="32" rx="3" fill="url(#wx${i})"/><g clip-path="url(#cw${i})" stroke="#fff6ea" stroke-opacity=".85" stroke-width="3.4"><path d="M22 46L38 38M22 56L38 48M22 66L38 58"/></g>
<g class="flame"><path d="M30 4C34.5 11 38.5 15.500 38.500 21A8.500 8.500 0 0 1 21.500 21C21.500 15.500 25.500 11 30 4Z" fill="#f2a43c"/><path d="M30 11C32.500 15 35 18 35 22A5 5 0 0 1 25 22C25 18 27.500 15 30 11Z" fill="#ffe9a8"/><path d="M30 18C31.200 20 32.400 21.500 32.400 23.400A2.400 2.400 0 0 1 27.600 23.400C27.600 21.500 28.800 20 30 18Z" fill="#fffdf2"/></g></svg>`;

function paintPie() {
  return sheet(W, H, (x, w, h, q) => {
    // board
    x.save(); x.shadowColor = 'rgba(30,18,40,.45)'; x.shadowBlur = 16 * q; x.shadowOffsetY = 7 * q; x.fillStyle = '#b57f48'; roundRect(x, 0, 92, w, 15, 7.5); x.fill(); x.restore();
    x.save(); roundRect(x, 0, 92, w, 15, 7.5); x.clip(); x.drawImage(plank(w, 15, 9, ['#e6bd8a', '#d3a069', '#b57f48']), 0, 92, w, 15); const b = x.createLinearGradient(0, 92, 0, 107); b.addColorStop(0, 'rgba(255,246,222,.7)'); b.addColorStop(0.25, 'rgba(255,240,210,.1)'); b.addColorStop(1, 'rgba(96,52,24,.5)'); x.fillStyle = b; x.fillRect(0, 92, w, 15); x.restore();
    // crust (side)
    const a = 6, c = PIE - 6, top = 58, bot = 94; x.save(); x.beginPath(); x.moveTo(a, top + 4); x.lineTo(a + 11, bot - 5); x.quadraticCurveTo(a + 13, bot, a + 20, bot); x.lineTo(c - 20, bot); x.quadraticCurveTo(c - 13, bot, c - 11, bot - 5); x.lineTo(c, top + 4); x.closePath();
    const g = x.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#f0c987'); g.addColorStop(0.5, '#e3b06a'); g.addColorStop(1, '#b97b3b'); x.fillStyle = g; x.fill(); x.clip();
    for (let i = a; i < c; i += 11) { const f = x.createLinearGradient(i, 0, i + 11, 0); f.addColorStop(0, 'rgba(120,66,24,.30)'); f.addColorStop(0.4, 'rgba(255,238,200,.36)'); f.addColorStop(1, 'rgba(120,66,24,.08)'); x.fillStyle = f; x.fillRect(i, top, 11, bot - top); }
    x.restore();
    // top with jam and a lattice, rim
    x.save(); x.beginPath(); x.ellipse((a + c) / 2, top + 1, (c - a) / 2, 9, 0, 0, 7); x.fillStyle = '#a8475c'; x.fill(); x.clip();
    x.strokeStyle = '#edc27c'; x.lineWidth = 6; for (let i = a - 40; i < c + 40; i += 21) { x.beginPath(); x.moveTo(i, top - 10); x.lineTo(i + 30, top + 12); x.moveTo(i + 30, top - 10); x.lineTo(i, top + 12); x.stroke(); }
    x.strokeStyle = 'rgba(255,240,205,.6)'; x.lineWidth = 1.2; for (let i = a - 40; i < c + 40; i += 21) { x.beginPath(); x.moveTo(i + 2, top - 10); x.lineTo(i + 32, top + 12); x.stroke(); } x.restore();
    x.beginPath(); x.ellipse((a + c) / 2, top + 1, (c - a) / 2 - 1.5, 8, 0, 0, 7); x.lineWidth = 4.5; x.strokeStyle = '#e6b36b'; x.stroke(); x.beginPath(); x.ellipse((a + c) / 2, top, (c - a) / 2 - 2, 7.6, 0, 3.3, 6.1); x.lineWidth = 1.3; x.strokeStyle = 'rgba(255,246,220,.8)'; x.stroke();
  }, 'bg', 22);
}
export function initProgress(parent) {
  box = parent; draw();
}
export function draw(state) {
  box.textContent = ''; cells = []; box.style.width = W + 'px'; box.style.height = H + 'px'; box.style.left = (stage.W - W) / 2 + 'px';
  box.appendChild(paintPie());
  for (let i = 0; i < 8; i++) {
    const b = el('button', 'step' + (i === 7 ? ' pagestep' : ''), box); b.dataset.act = 'go'; b.dataset.arg = i + 1; b.dataset.chrome = ''; b.type = 'button';
    b.style.left = (i < 7 ? SIDE + i * CELL : PIE + 6) + 'px'; b.style.width = (i < 7 ? CELL : PAGE) + 'px'; b.setAttribute('aria-label', i < 7 ? 'Предложение ' + (i + 1) : 'Весь текст');
    el('i', 'halo', b);
    if (i < 7) { el('span', 'stick', b, candle(WAX[i], i)); el('b', 'num', b, String(i + 1)); cells.push(b); } else {
      el('span', 'leaf', b, '<svg viewBox="0 0 48 60" width="48" height="60" aria-hidden="true"><path d="M5 3H33L44 14V54a4 4 0 0 1-4 4H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="#fffaf1" stroke="#c9a889" stroke-width="1.5"/><path d="M33 3V11a3 3 0 0 0 3 3H44Z" fill="#ecd7bd" stroke="#c9a889" stroke-width="1.500" stroke-linejoin="round"/><g stroke="#3d3552" stroke-width="3" stroke-linecap="round"><path d="M10 23H35M10 32H37M10 41H37"/></g><path d="M10 50H25" stroke="#b4506a" stroke-width="3" stroke-linecap="round"/></svg>'); page = b;
    }
  }
  if (state) update(state);
}
export function update({ at, solved }) {
  cells.forEach((c, i) => { c.classList.toggle('lit', !!solved[i]); c.classList.toggle('cur', at === i + 1); });
  page.classList.toggle('cur', at === 8); box.classList.toggle('on', at > 0);
}
