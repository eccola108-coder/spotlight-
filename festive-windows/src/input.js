/* Touch protection, taps, dragging and the red pen.
   One finger works. Two fingers, a palm next to the Pencil, pinch, double tap, long press do nothing. */
const Input = (() => {
  const stage = document.getElementById('stage'), cv = document.getElementById('ink'), g = cv.getContext('2d');
  const touches = new Set(), pages = {};
  let page = 0, scale = 1, penOn = false, multi = false, penDown = false, penUntil = 0;
  let tap = null, stroke = null, drag = null, onTap = () => {}, onInk = () => {}, dragApi = null;
  const strokes = () => pages[page] || (pages[page] = []);
  const pos = e => ({ x: e.clientX, y: e.clientY });
  const local = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e.pointerType === 'pen' ? .55 + (e.pressure || .5) * .9 : 1]; };

  function line(s, from = 1) {
    const W = cv.width, H = cv.height, w = W * .0036 * (stage.classList.contains('port') ? 1.7 : 1);
    g.strokeStyle = g.fillStyle = '#c9303b'; g.lineCap = g.lineJoin = 'round';
    if (s.length === 1) { g.beginPath(); g.arc(s[0][0] * W, s[0][1] * H, w * .7, 0, 7); g.fill(); return; }
    for (let i = Math.max(1, from); i < s.length; i++) {
      const a = s[i - 2] || s[i - 1], b = s[i - 1], c = s[i];
      g.lineWidth = w * (b[2] + c[2]) / 2; g.beginPath();
      g.moveTo((a[0] + b[0]) / 2 * W, (a[1] + b[1]) / 2 * H); g.quadraticCurveTo(b[0] * W, b[1] * H, (b[0] + c[0]) / 2 * W, (b[1] + c[1]) / 2 * H); g.stroke();
    }
  }
  function redraw() { g.clearRect(0, 0, cv.width, cv.height); strokes().forEach(s => line(s)); if (stroke) line(stroke.pts); onInk(strokes().length > 0); }

  const dropTap = () => { if (tap) { tap.el?.classList.remove('press'); tap = null; } };
  const dropDrag = () => { if (drag) { const d = drag; drag = null; dragApi.cancel(d.el); } };
  const dropFinger = () => { dropTap(); dropDrag(); if (stroke && stroke.type !== 'pen') { stroke = null; redraw(); } };
  const inBar = t => !!t.closest?.('#bar,.go');
  const tappable = t => t.closest?.('[data-tap]');

  function down(e) {
    const touch = e.pointerType === 'touch', pen = e.pointerType === 'pen';
    if (touch) {
      if (e.isPrimary) { touches.clear(); multi = false; }          // a lost "finger up" never blocks the next tap
      touches.add(e.pointerId);
      if (touches.size > 1) { multi = true; dropFinger(); return; }
      if (penDown || performance.now() < penUntil) return;
    } else if (e.button !== 0 && !pen) return;
    if (pen) { dropFinger(); penDown = true; }
    const el = tappable(e.target);
    if ((pen || penOn) && !inBar(e.target)) {
      stroke = { id: e.pointerId, type: e.pointerType, pts: [local(e)], el, ...pos(e), t: performance.now(), far: 0 };
      line(stroke.pts); return;
    }
    if (el) { tap = { id: e.pointerId, el, ...pos(e) }; el.classList.add('press'); }
  }
  function move(e) {
    if (e.pointerType === 'pen' && !e.buttons) { penUntil = performance.now() + 500; return; }   // Pencil hovers
    if (stroke && stroke.id === e.pointerId) {
      const list = e.getCoalescedEvents?.() || []; const n = stroke.pts.length;
      (list.length ? list : [e]).forEach(q => stroke.pts.push(local(q)));
      stroke.far = Math.max(stroke.far, Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y)); line(stroke.pts, n); return;
    }
    if (drag && drag.id === e.pointerId) { dragApi.move(drag.el, (e.clientX - drag.x) / scale, (e.clientY - drag.y) / scale, e.clientX, e.clientY); return; }
    if (tap && tap.id === e.pointerId) {
      const d = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
      if (dragApi && tap.el.dataset.drag !== undefined && d > 9) { drag = tap; tap = null; drag.el.classList.remove('press'); dragApi.start(drag.el); }
      else if (d > 34) dropTap();
    }
  }
  function up(e) {
    touches.delete(e.pointerId); const cancel = e.type === 'pointercancel';
    if (e.pointerType === 'pen') { penDown = false; penUntil = performance.now() + 500; }
    if (stroke && stroke.id === e.pointerId) {
      const s = stroke; stroke = null;
      if (s.type === 'pen' && !penOn && s.el && s.far < 8 && performance.now() - s.t < 350) { redraw(); onTap(s.el); return; }   // a quick Pencil tap on a button
      if (!(cancel && s.type !== 'pen')) strokes().push(s.pts);
      redraw(); return;
    }
    if (drag && drag.id === e.pointerId) { const d = drag; drag = null; cancel ? dragApi.cancel(d.el) : dragApi.end(d.el, e.clientX, e.clientY); return; }
    if (tap && tap.id === e.pointerId) { const el = tap.el; dropTap(); if (!cancel && !multi) onTap(el); }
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
    set onTap(f) { onTap = f; }, set onInk(f) { onInk = f; }, set drag(d) { dragApi = d; },
    page(n) { page = n; stroke = null; if (n === 'fly') pages.fly = []; redraw(); },
    size(w, h, k) { scale = k; const q = Math.min(2, k * (devicePixelRatio || 1)) || 1; cv.width = Math.round(w * q); cv.height = Math.round(h * q); redraw(); },
    pen(v) { penOn = v; return v; }, get penOn() { return penOn; },
    erase() { pages[page] = []; redraw(); }, eraseAll() { for (const k in pages) delete pages[k]; redraw(); },
    get count() { return strokes().length; }
  };
})();
