/* ------------------------------------------------------------------
   Water drops only: soft, low, quiet (sine with a quick downward glide)
------------------------------------------------------------------- */
const Snd = {
  ctx: null,
  wake() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const c = this.ctx = new C(), lp = c.createBiquadFilter(), m = this.out = c.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 1500; m.gain.value = .3; m.connect(lp); lp.connect(c.destination);
        const d = c.createDelay(.5), f = c.createGain(); d.delayTime.value = .13; f.gain.value = .22; m.connect(d); d.connect(f); f.connect(lp); // a little pond echo
      }
      if (this.ctx.state !== 'running') this.ctx.resume();
    } catch (e) { /* no sound: the game still works */ }
  },
  drop(f, at = 0, v = .7, len = .3) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime + at + .005, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .06);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + .05);
  },
  tap() { this.drop(330, 0, .35, .2); },
  turn() { this.drop(247, 0, .16, .12); },                                  // one face of a drum
  clap() { this.drop(196, 0, .6, .16); this.drop(147, .012, .5, .2); },
  light(i) { this.drop([262, 294, 330, 392, 440, 494, 523, 587][Math.min(i, 7)], 0, .6, .36); },
  wrong() { this.drop(330, 0, .5, .3); this.drop(262, .17, .5, .4); },
  win() { [392, 440, 523, 587, 659].forEach((f, i) => this.drop(f, i * .13, .55, .42)); }
};

/* ------------------------------------------------------------------
   Fingers, Apple Pencil and mouse in one place.
   An element answers when it has  _tap = fn  and / or
   _drag = { start(p), move(p), end(p), cancel() }   (p in screen px).

   Protection from accidental touches:
   - two or more fingers down: everything is ignored, a pending tap or
     drag is dropped (the Pencil is never counted as a finger);
   - while the Pencil writes or hovers, and 0.5 s after, fingers and the
     palm do nothing; a palm that was resting before the Pencil landed
     loses its pending tap too;
   - no zoom, no long-press menu, no page drift, no text selection.
   Taps fire when the finger lifts, so iPad Safari never loses them.
------------------------------------------------------------------- */
const Pen = { on: false, cv: null, cx: null, strokes: 0 };
const Input = (() => {
  const fingers = new Set();
  let act = null, penBusy = false, penAt = -1e9, inkOf = null;
  const up = (n, k) => { while (n && n !== document) { if (n[k]) return n; n = n.parentNode; } return null; };
  const palm = e => e.pointerType === 'touch' && (penBusy || performance.now() - penAt < 500);
  const drop = () => { if (!act) return; const a = act; act = null; a.t && a.t.classList && a.t.classList.remove('press'); if (a.drag) a.d._drag.cancel(); };

  function down(e) {
    Snd.wake();
    if (e.pointerType === 'touch') {
      fingers.add(e.pointerId);
      if (palm(e)) return;
      if (fingers.size > 1) { drop(); if (inkOf && inkOf.touch) { Ink.undo(); inkOf = null; } return; }
    }
    if (e.pointerType === 'pen') {
      penBusy = true; penAt = performance.now();
      if (act && act.type === 'touch') drop();
      if (inkOf && inkOf.touch) { Ink.undo(); inkOf = null; }
    }
    if (e.pointerType === 'mouse' && e.button) return;
    const n = e.target, bar = up(n, '_bar'), d = up(n, '_drag'); let t = up(n, '_tap'); if (t && t._soft && e.pointerType === 'pen') t = null;
    const write = !bar && (Pen.on || (e.pointerType === 'pen' && !t && !d));
    if (write) { inkOf = { id: e.pointerId, touch: e.pointerType === 'touch' }; Ink.start(e); return; }
    if (act || (!t && !d)) return;
    act = { id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY, t, d, drag: false };
    if (t && t.classList) t.classList.add('press');
  }
  function move(e) {
    if (e.pointerType === 'pen') { penAt = performance.now(); if (!penBusy && act && act.type === 'touch') drop(); }
    if (inkOf && inkOf.id === e.pointerId) { Ink.move(e); return; }
    if (!act || act.id !== e.pointerId) return;
    const far = Math.hypot(e.clientX - act.x, e.clientY - act.y);
    if (!act.drag && act.d && far > 9) { act.drag = true; act.t && act.t.classList.remove('press'); act.d._drag.start({ x: act.x, y: act.y }); }
    if (act.drag) act.d._drag.move({ x: e.clientX, y: e.clientY });
    else if (far > 26) act.off = true;
  }
  function end(e) {
    Snd.wake();
    if (e.pointerType === 'touch') fingers.delete(e.pointerId);
    if (e.pointerType === 'pen') { penBusy = false; penAt = performance.now(); }
    if (inkOf && inkOf.id === e.pointerId) { inkOf = null; Ink.end(); return; }
    if (!act || act.id !== e.pointerId) return;
    const a = act; act = null;
    if (a.t && a.t.classList) a.t.classList.remove('press');
    if (e.type === 'pointercancel') { if (a.drag) a.d._drag.cancel(); return; }
    if (a.drag) a.d._drag.end({ x: e.clientX, y: e.clientY });
    else if (a.t && !a.off) a.t._tap({ x: e.clientX, y: e.clientY });
  }
  const O = { passive: false, capture: true }, stop = e => { if (e.cancelable) e.preventDefault(); };
  const real = e => [...e.touches].filter(t => t.touchType !== 'stylus').length;
  addEventListener('pointerdown', down, true); addEventListener('pointermove', move, true);
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('touchstart', e => { if (real(e) > 1) { stop(e); if (act && act.type === 'touch') drop(); } }, O);
  addEventListener('touchmove', stop, O);
  addEventListener('touchend', e => { Snd.wake(); stop(e); if (!e.touches.length) fingers.clear(); }, O);
  addEventListener('touchcancel', e => { if (!e.touches.length) fingers.clear(); }, O);
  ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'].forEach(n => addEventListener(n, stop, O));
  addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, O);
  addEventListener('blur', () => { fingers.clear(); penBusy = false; drop(); });
  addEventListener('scroll', () => scrollTo(0, 0));
  addEventListener('click', e => { if (e.detail === 0) { const t = up(e.target, '_tap'); if (t) t._tap(); } }, true); // keyboard
  return { drop };
})();

/* red ink over the slide */
const Ink = {
  s: null, all: [],
  size() {
    const c = Pen.cv, r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); this.d = d; this.r = r; this.paint();
  },
  pt(e) { return [e.clientX - this.r.left, e.clientY - this.r.top, e.pointerType === 'pen' ? clamp(e.pressure || .4, .15, 1) : .45]; },
  start(e) { this.s = [this.pt(e)]; this.all.push(this.s); this.seg(this.s, 0); this.say(); },
  move(e) {
    if (!this.s) return;
    const L = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const k of L.length ? L : [e]) { const p = this.pt(k), q = this.s[this.s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.2) { this.s.push(p); this.seg(this.s, this.s.length - 1); } }
  },
  end() { this.s = null; },
  seg(s, i) {
    const c = Pen.cx, d = this.d; c.strokeStyle = c.fillStyle = '#cf3f3c'; c.lineCap = c.lineJoin = 'round';
    const w = p => (2.6 + p[2] * 4.2) * d;
    if (!i) { c.beginPath(); c.arc(s[0][0] * d, s[0][1] * d, w(s[0]) / 2, 0, 7); c.fill(); return; }
    const a = s[Math.max(0, i - 2)], b = s[i - 1], e = s[i], m1 = i > 1 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : b, m2 = [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2];
    c.lineWidth = w(e); c.beginPath(); c.moveTo(m1[0] * d, m1[1] * d); c.quadraticCurveTo(b[0] * d, b[1] * d, m2[0] * d, m2[1] * d); c.stroke();
  },
  paint() { Pen.cx.clearRect(0, 0, Pen.cv.width, Pen.cv.height); this.all.forEach(s => s.forEach((_, i) => this.seg(s, i))); },
  undo() { this.all.pop(); this.s = null; this.paint(); this.say(); },
  clear() { this.all = []; this.s = null; this.paint(); this.say(); },
  say() { document.body.classList.toggle('inked', this.all.length > 0); }
};
