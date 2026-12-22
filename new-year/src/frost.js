/* Frost on the glass: painted once, wiped off with a finger or the Pencil. */
import gsap from 'gsap';
export class Frost {
  constructor(cv, globe) { this.cv = cv; this.g = cv.getContext('2d'); this.globe = globe; this.on = false; this.a = 0; this.cells = new Set(); gsap.ticker.add(() => this.on && this.place()); }
  place() { const c = this.globe.circle(), s = this.cv.style; s.left = c.x - c.r + 'px'; s.top = c.y - c.r + 'px'; s.width = s.height = c.r * 2 + 'px'; this.c = c; }
  /* the ice takes a while to draw: a little on every frame while the cover is showing, the rest at once if it is needed sooner */
  ahead() { const job = this.job = this.job || this.draw(), tick = () => { const t = performance.now(); while (performance.now() - t < 4) if (this.pic || job.next().done) return gsap.ticker.remove(tick); }; gsap.ticker.add(tick); }
  paint() { const job = this.job = this.job || this.draw(); while (!this.pic) job.next(); return this.pic; }
  *draw() {
    const N = 900, R = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let sd = 9; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    x.save(); x.beginPath(); x.arc(R, R, R * .985, 0, 7); x.clip(); const g = x.createRadialGradient(R, R * .9, 30, R, R, R); g.addColorStop(0, '#b9cde0'); g.addColorStop(.62, '#cbdae8'); g.addColorStop(1, '#eef4f9'); x.fillStyle = g; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 90; i++) { const a = r() * 7, q = Math.sqrt(r()) * R, s = 40 + r() * 120, k = x.createRadialGradient(R + Math.cos(a) * q, R + Math.sin(a) * q, 0, R + Math.cos(a) * q, R + Math.sin(a) * q, s); k.addColorStop(0, `rgba(${r() > .5 ? '255,255,255' : '178,200,220'},.2)`); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, N, N); }
    /* ferns of ice grow from the edge to the middle */
    x.lineCap = 'round'; const fern = function* (px, py, a, l, w, d) { if (l < 7 || d > 3) return; const n = Math.max(3, l / 15 | 0), b = (r() - .5) * .5; let X = px, Y = py; for (let i = 0; i < n; i++) { const st = l / n, A = a + b * i / n, nx = X + Math.cos(A) * st, ny = Y + Math.sin(A) * st; x.strokeStyle = `rgba(255,255,255,${.85 - d * .13})`; x.lineWidth = Math.max(.8, w * (1 - i / n)); x.beginPath(); x.moveTo(X, Y); x.lineTo(nx, ny); x.stroke(); const L = l * (.42 - .3 * i / n); for (const s of [-1, 1]) yield* fern(nx, ny, A + s * (.85 + r() * .15), L, w * .55, d + 1); X = nx; Y = ny; if (!d) yield; } };
    for (let i = 0; i < 19; i++) { const a = i / 19 * Math.PI * 2 + r() * .2, q = R * .98; yield* fern(R + Math.cos(a) * q, R + Math.sin(a) * q, a + Math.PI + (r() - .5) * .9, 150 + r() * 190, 5, 0); }
    for (let i = 0; i < 15; i++) { const X = R + (r() - .5) * N * .72, Y = R + (r() - .5) * N * .72, s = 14 + r() * 30; for (let k = 0; k < 6; k++) yield* fern(X, Y, k * Math.PI / 3 + i, s, 3, 2); }
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; x.beginPath(); x.arc(r() * N, r() * N, .6 + r() * 1.9, 0, 7); x.fill(); } x.restore();
    /* the wooden stand is in front of the glass */
    const o = this.globe.collar(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); o.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](R + p[0] * R, R + p[1] * R)); x.lineTo(N * 1.2, N * 1.2); x.lineTo(-N * .2, N * 1.2); x.fill(); this.pic = c;
  }
  grow(now = false) { const g = this.g; gsap.killTweensOf(this); this.place(); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 900, 900); g.drawImage(this.paint(), 0, 0); this.cells.clear(); this.on = true; this.cv.style.visibility = 'visible'; return gsap.to(this, { a: 1, duration: now ? 0 : .5, ease: 'power1.in', onUpdate: () => this.cv.style.opacity = this.a }); }
  melt(d = .7) { if (!this.on) return; gsap.killTweensOf(this); gsap.to(this, { a: 0, duration: d, ease: 'power1.inOut', onUpdate: () => this.cv.style.opacity = this.a, onComplete: () => { this.on = false; this.cv.style.visibility = 'hidden'; } }); }
  get wet() { return this.on && this.a > .5; }
  wipe(x, y) { const c = this.c, k = 450 / c.r, X = (x - c.x) * k + 450, Y = (y - c.y) * k + 450, g = this.g, p = this.last || [X, Y], n = Math.max(1, Math.hypot(X - p[0], Y - p[1]) / 14 | 0); g.globalCompositeOperation = 'destination-out';
    for (let i = 1; i <= n; i++) { const a = p[0] + (X - p[0]) * i / n, b = p[1] + (Y - p[1]) * i / n, q = g.createRadialGradient(a, b, 34, a, b, 78); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(a, b, 78, 0, 7); g.fill(); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const e = (a + u * 45) / 60 | 0, f = (b + v * 45) / 60 | 0; if (Math.hypot(e * 60 + 30 - 450, f * 60 + 30 - 450) < 430) this.cells.add(e * 20 + f); } }
    this.last = [X, Y]; if (this.cells.size > 92) this.melt(.9); }
  lift() { this.last = null; }
}
