// The alarm clock: five round windows with the five pictures, a hand that points to the sentence, little wheels, two bells and a hammer.
import { CLOCK } from './data.js';
import { Player, ready, arrived, parts, bitmap, raw } from './player.js';
const pct = v => v * 100 + '%';

export class Clock {
  constructor(el) {
    this.el = el; this.rooms = [...el.querySelectorAll('.rm')].map(b => ({ b, p: new Player(b.querySelector('canvas')) })); this.hand = { p: 0, v: 0, t: 0 }; this.turn = [0, 0, 0, 0, 0]; this.go = [0, 0, 0, 0, 0]; this.names = [];
    const C = CLOCK, grow = 1.05; C.win.forEach(([x, y, rx, ry], i) => Object.assign(this.rooms[i].b.style, { left: pct(x - rx * grow), top: pct(y - ry * grow), width: pct(2 * rx * grow), height: pct(2 * ry * grow) }));
    const put = (e, [x0, y0, x1, y1], piv) => Object.assign(e.style, { left: pct(x0), top: pct(y0), width: pct(x1 - x0), height: pct(y1 - y0), transformOrigin: piv ? `${pct((piv[0] - x0) / (x1 - x0))} ${pct((piv[1] - y0) / (y1 - y0))}` : '' });
    this.part = {}; for (const n of ['bell0', 'bell1', 'ham', 'hand']) { const e = this.part[n] = el.querySelector('#' + n); put(e, C.parts[n], C.piv[n]); }
    const [x0, y0, x1, y1] = C.parts.cog, w = x1 - x0, h = y1 - y0, ox = (x0 + x1) / 2 - C.cogs[0][0], oy = (y0 + y1) / 2 - C.cogs[0][1]; this.cogs = C.cogs.map(([x, y]) => { const e = document.createElement('canvas'); e.className = 'cog'; put(e, [x + ox - w / 2, y + oy - h / 2, x + ox + w / 2, y + oy + h / 2]); el.insertBefore(e, this.part.ham); return e; });
    this.up = (async () => { await arrived('clock'); const L = parts(raw.clock); ['body', 'bell0', 'bell1', 'ham', 'hand'].forEach((n, i) => { el.querySelector('#' + n).src = URL.createObjectURL(L[i]); }); this.strip = await bitmap(L[5]); this.cogs.forEach(c => { c.width = this.strip.width / 12; c.height = this.strip.height; }); this.fresh = true; })();
  }
  // how: for every window 'dark', 'still', 'run' or 'loop'
  set(names, how, loops) { this.names = names; this.tour = null; this.bell = 0; this.rooms.forEach((r, i) => { r.b.classList.toggle('dark', how[i] === 'dark'); r.p.put('s_' + names[i], how[i] === 'dark' ? 'still' : how[i], loops); this.go[i] = how[i] === 'dark' ? 0 : 1; }); }
  wake(i, loops) { const r = this.rooms[i]; r.b.classList.remove('dark'); r.p.put('s_' + this.names[i], 'run', loops); this.go[i] = 1; }
  point(i, jump) { const t = i * 72, d = ((t - this.hand.t) % 360 + 540) % 360 - 180; this.hand.t += d; if (jump) { this.hand.p = this.hand.t; this.hand.v = 0; } }
  off() { this.rooms.forEach(r => r.p.off()); this.tour = null; this.bell = 0; }
  // once round: at every window the hand passes, the light goes on
  async round(on, end) {
    const key = this.tour = { t0: 0, on, end, i: -1 }; this.hand.p = this.hand.t = -72; this.hand.v = 0; await this.up; await Promise.all(this.names.map(n => ready('s_' + n))); if (this.tour === key) key.t0 = performance.now() + 500;
  }
  ring(now = performance.now()) { this.bell = now; }
  draw(now) {
    this.rooms.forEach(r => r.p.draw(now)); const dt = Math.min(.05, (now - (this.last || now)) / 1000), T = this.tour, H = this.hand; this.last = now;
    if (T?.t0 && now > T.t0) { const i = Math.floor((now - T.t0) / 620); if (i !== T.i) { T.i = i; if (i < 5) { this.hand.t = i * 72; T.on(i); } else { this.hand.t = 360; this.tour = null; T.end?.(); } } }
    for (let j = 0; j < 4; j++) { const h = dt / 4; H.v += ((H.t - H.p) * 190 - H.v * 15) * h; H.p += H.v * h; } this.part.hand.style.transform = `rotate(${H.p}deg)`;
    this.cogs.forEach((c, i) => { const run = this.go[i] && this.rooms[i].p.play ? 1 : 0; this.turn[i] += dt * run * 46 * (i % 2 ? -1 : 1); const k = ((Math.round(this.turn[i] / 7.5) % 12) + 12) % 12; if (!this.strip || (c.k === k && !this.fresh)) return; c.k = k; const w = c.width, x = c.getContext('2d'); x.clearRect(0, 0, w, c.height); x.drawImage(this.strip, k * w, 0, w, c.height, 0, 0, w, c.height); }); if (this.strip) this.fresh = false;
    const B = this.part, u = this.bell ? (now - this.bell) / 2600 : 1, a = u < 1 ? Math.min(1, (1 - u) * 3) : 0, s = Math.sin(now / 1000 * 62); if (u >= 1) this.bell = 0;
    B.ham.style.transform = `rotate(${s * 17 * a}deg)`; B.bell0.style.transform = `rotate(${Math.sin(now / 1000 * 62 + .9) * 2.6 * a}deg)`; B.bell1.style.transform = `rotate(${Math.sin(now / 1000 * 62 + 2.2) * 2.6 * a}deg)`; this.el.style.setProperty('--shake', `rotate(${Math.sin(now / 1000 * 47) * .5 * a}deg)`);
  }
}
