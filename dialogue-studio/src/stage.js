/* ============ stage: camera, one long shot from slide to slide, the loop ============ */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cv = $('#cv'), XC = cv.getContext('2d', { alpha: false }), fg = $('#fg'), XF = fg.getContext('2d'), ui = $('#ui'), bar = $('#bar');
let K = 1, OX = 0, OY = 0, DPR = Math.min(2, window.devicePixelRatio || 1);

const KA = new Kid('A', 276, 1), KB = new Kid('B', 1324, -1);
const CAM = { x: 800, y: 500, z: 1, r: 0 };
const G = {
  show: null, old: null, wipe: null, disc: { from: null, to: null, q: 1, s: 1 },
  bub: { A: { k: 0, hot: 0, bad: 0 }, B: { k: 0, hot: 0, bad: 0 } },      // the two bubbles of the constructor
  ask: null, talk: null, rib: null,                                               // big bubbles of the film
  clap: null, box: 0, sub: null, pan: 0, flash: 0, extra: null           // clapper, letterbox, subtitle, whip pan, a drawing of the slide
};
const EDIT = { A: { x: 418, y: 146, w: 746, h: 228, tail: [398, 356] }, B: { x: 1182, y: 146, w: 746, h: 228, tail: [1202, 356] } };
const POS = { cover: [[276, .92], [1324, .92]], one: [[684, .96], [916, .96]], meter: [[-330, 1], [540, .86]], reel: [[-330, 1], [1930, 1]] };
const posOf = id => POS[id] || [[300, 1], [1300, 1]];

class Show {
  constructor(id) { this.id = id; this.W = WORLDS[id]; this.s = { k: 0, a: 0, m: 0, t: 0, T: 0, v: 0, on: -1 }; }
  step(dt) { const s = this.s; s.t += dt * s.a; s.T += dt; s.low = lerp(s.low || 0, TRAY && G.show === this ? 1 : 0, 1 - Math.exp(-dt * 5)); }   // low = the bricks cover the lower third
}
/* the change of a place: old props sink, the disc turns into the next one, the new field sweeps in, the heroes hop over */
function changeShow(id, wipe = 'iris', at0) {
  const prev = G.show, next = new Show(id), P = posOf(id);
  if (G.old) { killTweens(G.old.s); killTweens(G.wipe || {}); }
  G.old = prev; G.show = next; G.wipe = null;
  if (!prev) { G.disc = { from: id, to: id, q: 1, s: 0 }; tw(next.s, { k: 1 }, 1.7, E.lin); tw(G.disc, { s: 1 }, 1.1, E.el, .1); KA.x = P[0][0]; KB.x = P[1][0]; KA.s = P[0][1]; KB.s = P[1][1]; KA.snap(); KB.snap(); }
  else {
    const o = at0 || { x: DISC[id][0], y: DISC[id][1] };
    killTweens(prev.s); tw(prev.s, { k: 0, a: 0 }, .5, E.lin);
    const w = G.wipe = { name: wipe, q: 0, x: o.x, y: o.y }; tw(w, { q: 1 }, 1.35, E.lin, .16).done.then(() => { if (G.wipe === w) { G.wipe = null; G.old = null; } });
    G.disc = { from: prev.id, to: id, q: 0, s: 1 }; tw(G.disc, { q: 1 }, 1.25, E.lin, .12); tw(next.s, { k: 1 }, 1.2, E.lin, .72);
    KA.hopTo(P[0][0], P[0][1], 1.05, .18); KB.hopTo(P[1][0], P[1][1], 1.05, .26);
  }
  after(.75, () => { KA.hatOn(next.W.hats[0]); KB.hatOn(next.W.hats[1]); });
}

/* one plane of the picture: far planes move less than near ones */
function lay(p, fn) { const z = 1 + (CAM.z - 1) * p; c.save(); c.translate(800, 500); c.scale(z, z); if (CAM.r) c.rotate(CAM.r * p); c.translate(-lerp(800, CAM.x, p), -lerp(500, CAM.y, p)); fn(); c.restore(); }
const scr = ([x, y]) => [800 + (x - CAM.x) * CAM.z, 500 + (y - CAM.y) * CAM.z];

function drawDisc() {
  const d = G.disc, a = DISC[d.from], b = DISC[d.to], q = d.q, e = E.io(q), x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e) - (d.from !== d.to ? sin(e * PI) * 60 : 0), now = G.show, old = G.old;
  if (q < 1 && old && old.W.under) old.W.under(old.s, x, y, 1 - E.io(clamp(q * 2)));
  if (now.W.under) now.W.under(now.s, x, y, E.out(clamp(q * 2 - 1)));
  if (d.s > .01) at(x, y, () => ringsAt(0, 0, q < 1 ? ringMix(RINGS[d.from], RINGS[d.to], q) : RINGS[d.to]), 0, d.s);
  if (q < 1 && old) old.W.over(old.s, x, y, 1 - E.out(clamp(q * 3)));
  now.W.over(now.s, x, y, (q >= 1 ? 1 : E.back(clamp((q - .5) / .5))) * Math.min(1, d.s));
}

/* the big bubbles of a film: a question that speaks itself, an answer that acts */
function drawAsk(f, tail) {
  if (!f || f.k <= .01) return; bubble({ x: f.x, y: f.y, w: f.w, h: f.h, tail, f: { wave: 6 }, k: f.k }, T); at(f.x, f.y, () => sayQuestion(f.q, 0, 0, f.w - 130, f.h - 100, f.t, f.wt), 0, Math.min(1, f.k));
}
function drawTalk(b, tail) {
  if (!b || b.k <= .01) return; const s = Math.min(1.05, b.k);
  sayAura(b.id, b.x, b.y, b.w, b.h, b.t, b.k); bubble({ x: b.x, y: b.y, w: b.w, h: b.h, tail, base: b.base, f: b.id ? ACT[b.id].f(b.t) : { wave: 6 }, k: b.k }, T);
  if (b.id) { sayOver(b.id, b.x, b.y, b.w * s, b.h * s, b.t); at(b.x, b.y, () => sayPhrase(b.id, b.words, 0, 0, b.w - (SAYS[b.id] ? b.w * .2 : Math.min(130, b.w * .2)), b.h - Math.min(90, b.h * .34), b.t), 0, s); }
  else for (let i = 0; i < 3; i++) circ(b.x + (i - 1) * 74, b.y - Math.max(0, sin(b.t * 7 - i * .9)) * 26, 21 * s, C.ink2); // thinking
}
function drawFilm() { if (G.ask) drawAsk(G.ask, scr(KA.mouthAt())); if (G.talk) drawTalk(G.talk, G.talk.tail || scr(KB.mouthAt())); }

function drawEdit() {
  for (const n of ['A', 'B']) {
    const b = G.bub[n]; if (b.k <= .01) continue; const e = EDIT[n];
    bubble({ ...e, f: { wave: 4, jag: b.bad > .02 ? 34 * b.bad : 0 }, k: b.k, col: mix(C.paper, n === 'A' ? '#E3ECF8' : '#FBE4DA', b.hot * .8) }, 0);
  }
}

function letterbox() {
  if (G.box <= .005) return; const h = 92 * G.box; rect(VIS.x0, VIS.y0, VIS.x1 - VIS.x0, h, '#2F2B47'); rect(VIS.x0, VIS.y1 - h, VIS.x1 - VIS.x0, VIS.y1 - VIS.y0, '#2F2B47');
  const s = G.sub; if (s && s.k > .01) fade(s.k * G.box, () => { c.font = '700 42px Studio, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const w = c.measureText(s.text).width, x = 800 - (w + 74) / 2, y = VIS.y1 - 31; circ(x + 25, y - 15, 26, s.who === 'A' ? '#5877A6' : '#C8705A'); digit(s.who, x + 25, y - 3, 34, '#FFFFFF', 800); c.font = '700 42px Studio, sans-serif'; c.textAlign = 'left'; c.fillStyle = C.paper; c.fillText(s.text, x + 74, y); });
}

function draw() {
  const g = G; if (!g.show) return;
  setCtx(XC); XC.setTransform(DPR * K, 0, 0, DPR * K, OX * DPR, OY * DPR); XC.globalAlpha = 1;
  if (g.old && g.wipe) { lay(.5, () => g.old.W.back(g.old.s)); wipeLayers(g.wipe.name, g.wipe.q, g.wipe, g.show.W.accent, () => lay(.5, () => g.show.W.back(g.show.s))); }
  else lay(.5, () => g.show.W.back(g.show.s));
  if (g.rib) lay(.7, () => ribbon(g.rib));
  lay(.82, drawDisc);
  lay(1, () => { if (g.old && g.old.s.k > 0) g.old.W.front(g.old.s); g.show.W.front(g.show.s); KA.draw(); KB.draw(); });
  if (g.pan) streaks(g.pan);
  drawEdit(); drawFilm(); if (g.extra) g.extra();
  drawBits(); letterbox();
  if (g.flash > .01) fade(g.flash, () => rect(VIS.x0, VIS.y0, VIS.x1 - VIS.x0, VIS.y1 - VIS.y0, C.paper));
  drawClap(g.clap);
}
/* the clapper lies on its own sheet, above the bricks */
let fgOn = false;
function drawClap(q) {
  const on = !!q && q.k > .01; if (!on && !fgOn) return; XF.setTransform(1, 0, 0, 1, 0, 0); XF.clearRect(0, 0, fg.width, fg.height); if (on !== fgOn) { fgOn = on; fg.style.visibility = on ? 'visible' : 'hidden'; } if (!on) return;
  const o = setCtx(XF); XF.setTransform(DPR * K, 0, 0, DPR * K, OX * DPR, OY * DPR); clapper(q.x, q.y, q.s * q.k, q.o, q.word, q.r || 0, q.press || 0); setCtx(o);
}

/* things of the page that fly over the stage */
const GLIDES = new Set();
function glide(el, a, b, d, o = {}) { const g = { el, q: 0, a, b, arc: 0, spin: 0, s0: 1, s1: 1, ...o }; GLIDES.add(g); setGlide(g); tw(g, { q: 1 }, d, o.ease || E.io, o.delay || 0).done.then(() => { setGlide(g); GLIDES.delete(g); }); return g; }
function setGlide(g) { const q = g.q, x = lerp(g.a.x, g.b.x, q), y = lerp(g.a.y, g.b.y, q) - sin(clamp(q) * PI) * g.arc; if (g.look) G.look = q < 1 ? { x, y } : null; g.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${(sin(clamp(q) * PI) * g.spin).toFixed(3)}rad) scale(${lerp(g.s0, g.s1, q).toFixed(3)})`; }
/* the middle of an element in stage units */
const spot = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2 - OX) / K, y: (r.top + r.height / 2 - OY) / K, w: r.width / K, h: r.height / K }; };

function step(dt) {
  T += dt; stepTimers(); stepTweens(dt); if (G.old) G.old.step(dt); if (G.show) G.show.step(dt);
  const lk = act1 && act1.mode === 'drag' && act1.drag.p || G.look; KA.gaze = KB.gaze = lk || null; KA.step(dt); KB.step(dt); stepBits(dt); for (const f of [G.ask, G.talk, G.rib]) if (f && !f.hold) f.t += dt; for (const g of GLIDES) setGlide(g); if (G.tick) G.tick(dt);
}
const lively = () => TWEENS.size > 0 || BITS.length > 0 || G.ask || G.talk || GLIDES.size > 0 || (G.show && (G.show.s.a > .01 || G.show.id === 'cover' || PRE.spd > .01)) || G.awake;
let last = 0, odd = 0, slow = 0, frames = 0, HOLD = false;
function loop(now) {
  requestAnimationFrame(loop); if (HOLD) return;
  const raw = (now - last) / 1000; last = now; if (raw <= 0) return; const live = lively();
  step(Math.min(raw, .05));
  if (!live && (odd ^= 1)) return;                 // at rest every second frame is enough
  draw();
  // a tired tablet gets fewer pixels, never fewer frames
  if (live && raw < .2) { slow = lerp(slow, raw, .06); if (++frames > 50 && slow > .0245 && DPR > 1.2) { DPR = Math.max(1.2, DPR * .82); frames = 0; fit(); } }
}
function fit() {
  const w = innerWidth, h = innerHeight - bar.offsetHeight, top = $('#safe').offsetHeight; K = Math.min(w / 1600, (h - top) / 1000); OX = (w - 1600 * K) / 2; OY = top + (h - top - 1000 * K) * .62;   // the picture goes under a top bar, the text does not
  for (const n of [cv, fg]) { n.width = Math.round(w * DPR); n.height = Math.round(h * DPR); n.style.width = w + 'px'; n.style.height = h + 'px'; }
  VIS.x0 = -OX / K; VIS.y0 = -OY / K; VIS.x1 = 1600 + OX / K; VIS.y1 = (h - OY) / K;
  ui.style.transform = `translate(${OX}px,${OY}px) scale(${K})`; if (window.fitInk) fitInk(); draw();
}
