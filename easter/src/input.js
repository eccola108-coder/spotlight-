/* Taps, sliding along the words, the red pen and protection from accidental touches.
   - a tap fires when the finger is lifted; a small slip still counts as a tap
   - on the words of the article the finger may slide to the right word before it is lifted (hold shows the word)
   - two fingers do nothing; a palm does nothing while the Pencil writes and half a second after
   - the Pencil always writes, a finger or a mouse writes while the red pen is on
   - no zoom, no page drift, no long-press menus */
const Input = (() => {
  const SLIP = 26, PEN_SLIP = 9, QUIET = 500;
  const fingers = new Set();
  let blocked = false, penDown = false, penUntil = 0, tap = null, stroke = null, lastTap = 0;
  let onTap = () => {}, target = () => null, ink = null, hold = () => {};
  const now = () => performance.now();
  const press = el => { if (el && el.tagName === 'BUTTON') el.classList.add('down'); };
  const word = el => el && el.classList.contains('w');
  const release = () => { if (tap && tap.el) tap.el.classList.remove('down'); if (tap && tap.slide) hold(null); tap = null; };
  const dropStroke = () => { if (stroke) { ink.cancel(); stroke = null; } };

  function down(e) {
    const pen = e.pointerType === 'pen';
    if (e.pointerType === 'touch') {
      fingers.add(e.pointerId);
      if (penDown || now() < penUntil) return;
      if (fingers.size > 1) { blocked = true; release(); if (stroke && !stroke.pen) dropStroke(); return; }
      if (blocked) return;
    } else if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (pen) { penDown = true; release(); if (stroke && !stroke.pen) dropStroke(); }
    const el = target(e);
    const writes = pen || ink.on();
    tap = { id: e.pointerId, x: e.clientX, y: e.clientY, el, writes };
    press(el);
    if (!writes && word(el)) { tap.slide = true; hold(el, e); }
    if (writes) { stroke = { id: e.pointerId, pen, x: e.clientX, y: e.clientY, live: !el }; ink.start(e.clientX, e.clientY, !el); }
  }
  function move(e) {
    if (e.pointerType === 'pen') penUntil = now() + QUIET;
    if (stroke && stroke.id === e.pointerId) {
      if (!stroke.live && Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) > PEN_SLIP) { stroke.live = true; release(); ink.show(); }
      const pts = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (pts.length ? pts : [e]).forEach(p => ink.move(p.clientX, p.clientY));
      return;
    }
    if (tap && tap.id === e.pointerId && tap.slide) { const el = target(e); tap.el = word(el) ? el : null; hold(tap.el, e); return; }
    if (tap && tap.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > SLIP) release();
  }
  function up(e, cancelled) {
    if (e.pointerType === 'touch') { fingers.delete(e.pointerId); }
    if (e.pointerType === 'pen') { penDown = false; penUntil = now() + QUIET; }
    if (stroke && stroke.id === e.pointerId) {
      const live = stroke.live;
      stroke = null;
      if (live) { ink.end(); if (tap && tap.id === e.pointerId) release(); } else ink.cancel();
    }
    if (tap && tap.id === e.pointerId) {
      const t = tap;
      release();
      if (!cancelled && t.el) { lastTap = now(); onTap(t.el, e); }
    }
    if (!fingers.size) blocked = false;
  }
  function init(opt) {
    ({ onTap, target, ink } = opt);
    if (opt.hold) hold = opt.hold;
    addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', e => up(e, false));
    addEventListener('pointercancel', e => up(e, true));
    addEventListener('blur', () => { fingers.clear(); blocked = false; release(); });
    // keyboard: Enter or Space on a button comes as a click without a pointer
    addEventListener('click', e => {
      if (e.detail === 0 && now() - lastTap > 700) { const el = e.target.closest('[data-tap]'); if (el) onTap(el, e); }
      e.preventDefault();
    });
    const stop = e => { if (e.cancelable) e.preventDefault(); };
    const hard = { passive: false };
    const plain = e => [...e.touches].filter(t => t.touchType !== 'stylus').length;
    document.addEventListener('touchstart', e => { if (plain(e) > 1) stop(e); }, hard);
    document.addEventListener('touchmove', stop, hard);
    document.addEventListener('touchend', e => { if (!e.touches.length) { fingers.clear(); blocked = false; } stop(e); }, hard);
    document.addEventListener('touchcancel', e => { if (!e.touches.length) { fingers.clear(); blocked = false; } }, hard);
    ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'].forEach(n => document.addEventListener(n, stop, hard));
    document.addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, hard);
  }
  return { init };
})();

/* Red ink, kept separately for every page and every question. */
const Ink = (() => {
  const cv = document.getElementById('ink'), g = cv.getContext('2d');
  const store = {};
  let key = '', cur = null, visible = false, on = false, scale = 1, dpr = 1, changed = () => {};
  const list = () => store[key] || (store[key] = []);
  const line = p => {
    g.strokeStyle = g.fillStyle = '#d32f2f';
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 6.5 * scale;
    g.beginPath();
    if (p.length < 3) { g.arc(p[0][0] * scale, p[0][1] * scale, 3.6 * scale, 0, 7); g.fill(); return; }
    g.moveTo(p[0][0] * scale, p[0][1] * scale);
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      g.quadraticCurveTo(a[0] * scale, a[1] * scale, (a[0] + b[0]) / 2 * scale, (a[1] + b[1]) / 2 * scale);
    }
    const z = p[p.length - 1];
    g.lineTo(z[0] * scale, z[1] * scale);
    g.stroke();
  };
  const draw = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    list().forEach(line);
    if (cur && visible) line(cur);
  };
  const add = (x, y) => {
    const q = [x / scale, y / scale], l = cur[cur.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.2) cur.push(q);
  };
  return {
    on: () => on,
    toggle() { on = !on; return on; },
    page(k) { key = k; cur = null; draw(); changed(list().length); },
    size(s) { scale = s; dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; draw(); },
    start(x, y, v) { cur = []; visible = v; add(x, y); draw(); },
    show() { visible = true; draw(); },
    move(x, y) { if (cur) { add(x, y); if (visible) draw(); } },
    end() { if (cur) { list().push(cur); cur = null; draw(); changed(list().length); } },
    cancel() { cur = null; draw(); },
    clear() { store[key] = []; draw(); changed(0); },
    forget(k) { delete store[k]; if (k === key) { draw(); changed(0); } },
    reset() { Object.keys(store).forEach(k => delete store[k]); draw(); changed(0); },
    watch(f) { changed = f; },
    strokes: () => list().length,
  };
})();
