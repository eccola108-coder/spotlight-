/* Apple Pencil ink for the 3D decks: a red dot follows the pencil, the pencil writes in red, fingers never draw.
   - the pencil position is mapped through the canvas' real on-screen box, re-measured on every stroke
     (no offset after the app's toolbars appear/disappear, after rotation or zoom);
   - only the new piece of the line is drawn (no full redraw on every move), smoothed with curves,
     using all coalesced pencil samples (Apple Pencil reports up to 240 Hz);
   - while the pencil is writing, the 3D scene draws fewer frames, so the line keeps up with the pencil;
   - on interactive elements (`skip`) the pencil works as a finger (drag cards, press buttons). */
/* No zooming, panning or stray gestures on the lesson screen (iPad Safari, PrismaView and other web views):
   pinch and double-tap zoom, two-finger drags, rubber-band scrolling, long-press menus and image dragging are all switched off.
   One-finger swipes still turn the slides, the pencil still writes, taps and drags on the cards work as before. */
export function lockGestures() {
  if (window.__gesturesLocked) return; window.__gesturesLocked = true;
  let vp = document.querySelector('meta[name="viewport"]'); if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
  vp.setAttribute('content', 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  const st = document.createElement('style');
  st.textContent = 'html,body{touch-action:none;overscroll-behavior:none;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-touch-callout:none}img{-webkit-user-drag:none;user-select:none}.toast{pointer-events:none}';
  document.head.appendChild(st);
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, { passive: false, capture: true }));   // Safari pinch
  const multi = e => { if (e.touches && e.touches.length > 1) { stop(e); e.stopPropagation(); } };                                        // two fingers: no zoom, no pan, no slide change
  ['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, multi, { passive: false, capture: true }));
  // reveal.js reads every finger as its own pointer, so two fingers would still turn the slide: while more than one finger
  // is on the screen, their pointer events never reach the slides (or the card dragging)
  const fingers = new Set(); let many = false;
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (e.isPrimary) { fingers.clear(); many = false; } fingers.add(e.pointerId); if (fingers.size > 1) many = true; if (many) e.stopPropagation(); }, true);
  document.addEventListener('pointermove', e => { if (e.pointerType === 'touch' && many) e.stopPropagation(); }, true);
  const lift = e => { if (e.pointerType !== 'touch') return; const was = many; fingers.delete(e.pointerId); if (!fingers.size) many = false; if (was) e.stopPropagation(); };
  document.addEventListener('pointerup', lift, true); document.addEventListener('pointercancel', lift, true);
  document.addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, { passive: false, capture: true });                               // trackpad pinch / ctrl + wheel
  document.addEventListener('dblclick', stop, { passive: false, capture: true });                                                          // double-tap zoom
  document.addEventListener('contextmenu', stop, { capture: true });                                                                       // long-press menu
  document.addEventListener('dragstart', stop, { capture: true });                                                                         // dragging images away
  addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }, { passive: true });                                         // the page never drifts
}

export function initInk({ skip = 'button,.controls', world = null, color = '#e5232b', penBtn = null, palm = false } = {}) {
  lockGestures();
  /* opt-in: a red-pen button lets a finger write too (the pencil always writes), and palm rejection:
     while the pencil is on the glass and ~0.5 s after it lifts, new finger/palm touches are ignored */
  let fingerPen = false, penBusy = false, penUntil = 0; const blocked = new Set();
  const guard = () => penBusy || performance.now() < penUntil;
  if (palm) {
    document.addEventListener('pointerdown', e => { if (e.pointerType === 'pen') penBusy = true; }, true);
    const penUp = e => { if (e.pointerType === 'pen') { penBusy = false; penUntil = performance.now() + 500; } };
    document.addEventListener('pointerup', penUp, true); document.addEventListener('pointercancel', penUp, true);
    const stopT = e => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
    document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && guard()) { blocked.add(e.pointerId); stopT(e); } }, true);
    ['pointermove', 'pointerup'].forEach(t => document.addEventListener(t, e => { if (e.pointerType === 'touch' && blocked.has(e.pointerId)) { if (t === 'pointerup') blocked.delete(e.pointerId); stopT(e); } }, true));
    document.addEventListener('pointercancel', e => blocked.delete(e.pointerId), true);
    ['touchstart', 'touchmove', 'touchend'].forEach(t => document.addEventListener(t, e => { const tt = e.changedTouches && e.changedTouches[0]; if (tt && tt.touchType !== 'stylus' && guard()) stopT(e); }, { capture: true, passive: false }));
    document.addEventListener('click', e => { if (guard() && !penClick) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  let penClick = false; document.addEventListener('pointerdown', e => { if (e.pointerType === 'pen') penClick = !!e.target.closest(skip); }, true);
  const pb = penBtn && document.querySelector(penBtn);
  if (pb) { const tog = () => { fingerPen = !fingerPen; pb.classList.toggle('on', fingerPen); };
    pb.addEventListener('pointerup', e => { e.preventDefault(); tog(); }); pb.addEventListener('click', e => { if (e.detail === 0) tog(); });
    // while the red pen is on, a finger on the slide writes instead of swiping
    ['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { if (fingerPen && e.touches.length === 1 && !e.target.closest(skip)) e.stopPropagation(); }, { capture: true, passive: true })); }
  const writes = e => (e.pointerType === 'pen' || (fingerPen && e.pointerType === 'touch' && e.isPrimary && !guard())) && !e.target.closest(skip);
  const ink = document.getElementById('ink'), dot = document.getElementById('dot'), clr = document.getElementById('clr');
  let ig = null; try { ig = ink.getContext('2d', { desynchronized: true }); } catch (e) { /* older engines */ } if (!ig) ig = ink.getContext('2d');
  let strokes = [], cur = null, pid = null, len = 0, eat = false, dotT = 0, box = ink.getBoundingClientRect(), slowT = 0;
  // a <canvas> with only `inset:0` keeps its bitmap size as its CSS size — on a 2x iPad screen that made the ink
  // appear twice as far from the corner as the pencil. Pin the canvas to the screen explicitly.
  Object.assign(ink.style, { position: 'fixed', left: '0px', top: '0px', width: '100%', height: '100%' });
  document.documentElement.style.touchAction = 'none';          // no pinch-zoom / page pan stealing the pencil
  function measure() {
    box = ink.getBoundingClientRect(); const d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(box.width * d)), h = Math.max(1, Math.round(box.height * d));
    if (ink.width !== w || ink.height !== h) { ink.width = w; ink.height = h; redraw(); }
    else ig.setTransform(ink.width / box.width, 0, 0, ink.height / box.height, 0, 0);
  }
  function style() { ig.setTransform(ink.width / box.width, 0, 0, ink.height / box.height, 0, 0); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = color; ig.fillStyle = color; }
  const P = e => ({ x: e.clientX - box.left, y: e.clientY - box.top, w: 1.6 + 4.4 * (e.pressure > 0 ? e.pressure : .5) });
  function piece(s, i) {             // smooth curve through point i-1, from the middle of (i-2,i-1) to the middle of (i-1,i)
    const a = s[Math.max(0, i - 2)], b = s[i - 1], c = s[i];
    ig.lineWidth = (b.w + c.w) / 2; ig.beginPath(); ig.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ig.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); ig.stroke();
  }
  function tail(s) { const b = s[s.length - 2], c = s[s.length - 1]; if (!b) return; ig.lineWidth = c.w; ig.beginPath(); ig.moveTo((b.x + c.x) / 2, (b.y + c.y) / 2); ig.lineTo(c.x, c.y); ig.stroke(); }
  function redraw() { style(); ig.clearRect(0, 0, box.width, box.height); strokes.forEach(s => { for (let i = 1; i < s.length; i++) piece(s, i); if (s !== cur) tail(s); }); clr.classList.toggle('show', strokes.length > 0); }
  function clear() { strokes = []; cur = null; pid = null; redraw(); }
  function slow(on) { if (!world) return; clearTimeout(slowT); if (on) world.slow = 110; else slowT = setTimeout(() => { world.slow = 0; }, 700); }
  measure();
  addEventListener('resize', measure); window.visualViewport && visualViewport.addEventListener('resize', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(ink);
  addEventListener('orientationchange', () => setTimeout(measure, 300));

  document.addEventListener('pointerdown', e => {
    if (!writes(e)) return;
    if (e.pointerType === 'touch') e.stopPropagation();    // a finger writing with the red pen must not swipe the slides (reveal.js reads touch pointers)
    measure(); style(); pid = e.pointerId; len = 0; cur = [P(e)]; strokes.push(cur); slow(true);
    ig.beginPath(); ig.arc(cur[0].x, cur[0].y, cur[0].w / 2, 0, Math.PI * 2); ig.fill();     // ink appears the moment the pencil touches
  }, true);
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'pen' || e.pointerType === 'mouse') {
      const t = performance.now(); if (t - dotT > 16) { dotT = t; dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; if (!dot.classList.contains('show')) dot.classList.add('show'); clearTimeout(dot._h); dot._h = setTimeout(() => dot.classList.remove('show'), 3000); }
    }
    if (e.pointerId !== pid || !cur) return;
    if (e.pointerType === 'touch') e.stopPropagation();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null, evs = list && list.length ? list : [e];
    for (const ev of evs) { const p = P(ev), l = cur[cur.length - 1], d = Math.hypot(p.x - l.x, p.y - l.y); if (d < .6) continue; len += d; cur.push(p); piece(cur, cur.length - 1); }
  }, true);
  const up = e => { if (e.pointerId !== pid) return; pid = null; slow(false); if (e.pointerType === 'touch') e.stopPropagation();
    if (len < 10) { strokes.pop(); cur = null; redraw(); return; }
    style(); tail(cur); cur = null; clr.classList.add('show'); eat = true; setTimeout(() => eat = false, 60); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  clr.addEventListener('click', clear);
  // the pencil must not swipe the slides while writing
  ['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest(skip)) e.stopPropagation(); }, { capture: true, passive: true }));
  return { clear, redraw };
}
