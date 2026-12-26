/* Touch protection, taps, the red pen and the red light spot of the Pencil.
   One finger works. Two fingers, a palm next to the Pencil, pinch, double tap, a resting hand do nothing. */
export const Input = (() => {
  const stage = document.getElementById('app'), cv = document.getElementById('ink'), g = cv.getContext('2d');
  const HOLD = 1200, touches = new Set(), pages = {}, now = () => performance.now();
  let page = 0, side = '', wide = 4, penOn = false, multi = false, penDown = false, penUntil = 0, penSeen = 0, last = null, box = { left: 0, top: 0, width: 1, height: 1 };
  let tap = null, stroke = null, onTap = () => {}, onInk = () => {}, onPoint = () => {};
  const strokes = () => pages[page + side] || (pages[page + side] = []);        // a turned iPad has its own ink: the slide is laid out differently
  const pos = e => ({ x: e.clientX, y: e.clientY });
  const local = e => [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height, e.pointerType === 'pen' ? .55 + (e.pressure || .5) * .9 : 1];
  const writing = s => last && s.t - last.t < 900 && Math.hypot(s.x - last.x, s.y - last.y) < 130;       // the dot of an "i" right after a line
  const penBusy = () => (penDown && now() - penSeen < 3000) || now() < penUntil;     // a lost "Pencil up" never blocks the fingers for good
  function add(s, e) {                                                               // skip points under a pixel apart, soften pressure jumps
    const q = local(e), l = s[s.length - 1]; if (Math.hypot((q[0] - l[0]) * box.width, (q[1] - l[1]) * box.height) < .8) return;
    q[2] = l[2] * .6 + q[2] * .4; s.push(q);
  }

  function line(s, from = 1, start = false) {
    const W = cv.width, H = cv.height, w = wide;
    g.strokeStyle = g.fillStyle = '#c9303b'; g.lineCap = g.lineJoin = 'round';
    if (s.length === 1) { g.beginPath(); g.arc(s[0][0] * W, s[0][1] * H, w * (start ? s[0][2] / 2 : .75), 0, 7); g.fill(); return; }
    for (let i = Math.max(1, from); i < s.length; i++) {
      const a = s[i - 2] || s[i - 1], b = s[i - 1], c = s[i];
      g.lineWidth = w * (b[2] + c[2]) / 2; g.beginPath();
      g.moveTo((a[0] + b[0]) / 2 * W, (a[1] + b[1]) / 2 * H); g.quadraticCurveTo(b[0] * W, b[1] * H, (b[0] + c[0]) / 2 * W, (b[1] + c[1]) / 2 * H); g.stroke();
    }
  }
  function tail(s) {                                                                 // the last half step, so the line ends exactly under the tip
    const n = s.length; if (n < 2) return; const b = s[n - 2], c = s[n - 1], W = cv.width, H = cv.height;
    g.lineWidth = wide * c[2]; g.beginPath(); g.moveTo((b[0] + c[0]) / 2 * W, (b[1] + c[1]) / 2 * H); g.lineTo(c[0] * W, c[1] * H); g.stroke();
  }
  function redraw() { g.clearRect(0, 0, cv.width, cv.height); strokes().forEach(s => { line(s); tail(s); }); if (stroke) line(stroke.pts); onInk(strokes().length > 0); }

  const dropTap = () => { if (tap) { tap.el?.classList.remove('press'); tap = null; } };
  const dropFinger = () => { dropTap(); if (stroke && stroke.type !== 'pen') { stroke = null; redraw(); } };
  const inBar = t => !!t.closest?.('.btn,.bulb');
  const tappable = t => t.closest?.('[data-tap]:not(:disabled)');

  function down(e) {
    const touch = e.pointerType === 'touch', pen = e.pointerType === 'pen';
    if (touch) {
      if (e.isPrimary) { touches.clear(); multi = false; }          // a lost "finger up" never blocks the next tap
      touches.add(e.pointerId);
      if (touches.size > 1) { multi = true; dropFinger(); return; }
      if (penBusy()) return;
    } else if (e.button !== 0 && !pen) return;
    if (pen) { if (stroke) finish(stroke); dropFinger(); penDown = true; penSeen = now(); }
    const el = tappable(e.target);
    if (penOn && !inBar(e.target)) {
      stroke = { id: e.pointerId, type: e.pointerType, pts: [local(e)], el, ...pos(e), t: now(), far: 0 };
      line(stroke.pts, 1, true); return;
    }
    if (pen) onPoint(e.clientX, e.clientY);
    if (el) { tap = { id: e.pointerId, el, t: now(), ...pos(e) }; el.classList.add('press'); }
  }
  function finish(s) { stroke = null; s.pts.length > 1 ? tail(s.pts) : line(s.pts); strokes().push(s.pts); if (s.far > 8) last = { t: now(), x: s.ex, y: s.ey }; onInk(true); }      // no full redraw: a page full of writing stays quick
  function move(e) {
    if (e.pointerType === 'pen') {
      penSeen = now(); const hover = !e.buttons && !(e.pressure > 0); if (!penOn && !stroke) onPoint(e.clientX, e.clientY);
      if (hover) { penDown = false; penUntil = now() + 500; if (stroke?.type === 'pen') finish(stroke); return; }   // Pencil hovers
    }
    if (stroke && stroke.id === e.pointerId) {
      const list = e.getCoalescedEvents?.() || []; const n = stroke.pts.length;
      (list.length ? list : [e]).forEach(q => add(stroke.pts, q));
      stroke.ex = e.clientX; stroke.ey = e.clientY; stroke.far = Math.max(stroke.far, Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y)); line(stroke.pts, n); return;
    }
    if (tap && tap.id === e.pointerId) {
      if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 34) dropTap();
    }
  }
  function up(e) {
    touches.delete(e.pointerId); const cancel = e.type === 'pointercancel';
    if (e.pointerType === 'pen') { penDown = false; penUntil = now() + 500; onPoint(null); }
    if (stroke && stroke.id === e.pointerId) {
      const s = stroke;
      if (s.el && s.far < 8 && now() - s.t < 350 && !writing(s) && !cancel) { stroke = null; redraw(); onTap(s.el, e.clientX, e.clientY); return; }   // a quick tap on an answer; a dot in the middle of writing stays ink
      if (cancel && s.type !== 'pen') { stroke = null; redraw(); } else finish(s);
      return;
    }
    if (tap && tap.id === e.pointerId) { const { el, t } = tap; dropTap(); if (!cancel && !multi && now() - t < HOLD) onTap(el, e.clientX, e.clientY); }
    if (!touches.size) multi = false;
  }
  addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('click', e => { if (e.detail === 0) { const el = tappable(e.target); if (el) onTap(el); } });                 // keyboard "click" only
  const stop = e => e.cancelable && e.preventDefault(), o = { passive: false };
  addEventListener('touchstart', e => { if ([...e.touches].filter(t => t.touchType !== 'stylus').length > 1) stop(e); }, o);
  for (const n of ['touchmove', 'touchend', 'gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart']) addEventListener(n, stop, o);
  addEventListener('wheel', e => e.ctrlKey && stop(e), o);
  addEventListener('blur', () => { touches.clear(); multi = penDown = false; dropFinger(); });

  return {
    set onTap(f) { onTap = f; }, set onInk(f) { onInk = f; }, set onPoint(f) { onPoint = f; },
    page(n) { page = n; stroke = null; dropTap(); redraw(); },
    size(w, h) { box = stage.getBoundingClientRect(); side = w > h ? '' : 'p'; const q = Math.min(2, devicePixelRatio || 1); wide = q * Math.max(3.4, Math.min(w, h) * .0052); cv.width = Math.round(w * q); cv.height = Math.round(h * q); redraw(); },
    pen(v) { penOn = v; return v; }, get penOn() { return penOn; },
    erase() { pages[page + side] = []; redraw(); }, eraseAll() { for (const k in pages) delete pages[k]; redraw(); },
    get count() { return strokes().length; }
  };
})();
