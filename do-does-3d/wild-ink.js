/* Input for lesson decks on an iPad: taps, red ink and protection from accidental touches.
   - Apple Pencil always writes in red (a red dot follows it); on buttons / answer words it taps instead.
   - The red-pen button lets a FINGER write too (for the teacher or a child without a Pencil); «Стереть» clears the ink.
   - Taps fire on finger lift (pointerup); the browser's own late click, double-tap zoom and long-press menus are switched off.
   - Palm protection: while the Pencil is on the glass or hovering, and 500 ms after, finger touches are ignored;
     when the Pencil lands, a finger tap or finger stroke that is still pending is dropped (a resting palm never answers);
     while 2+ fingers are down nothing fires (no pinch zoom, no two-finger taps). */
export function initInput({ ui = 'button,.tap', world = null, color = '#e5232b' } = {}) {
  /* ---------- lock the page: no zoom, no scroll, no menus ---------- */
  let vp = document.querySelector('meta[name="viewport"]'); if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
  vp.setAttribute('content', 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  const st = document.createElement('style');
  st.textContent = 'html,body{position:fixed;inset:0;overflow:hidden;overscroll-behavior:none;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-text-size-adjust:100%}' +
    '*{touch-action:none;-webkit-touch-callout:none}img{-webkit-user-drag:none}';
  document.head.appendChild(st);
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  const cap = { passive: false, capture: true };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, cap));
  document.addEventListener('touchstart', e => { if (e.touches.length > 1) stop(e); }, cap);
  document.addEventListener('touchmove', stop, cap);
  document.addEventListener('touchend', stop, cap);                 // no double-tap zoom, no late synthetic click
  ['dblclick', 'contextmenu', 'dragstart', 'selectstart'].forEach(t => document.addEventListener(t, stop, cap));
  document.addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, cap);
  addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }, { passive: true });

  /* ---------- ink canvas ---------- */
  const ink = document.getElementById('ink'), dot = document.getElementById('dot'), clr = document.getElementById('clr'), penBtn = document.getElementById('pen');
  Object.assign(ink.style, { position: 'fixed', left: '0px', top: '0px', width: '100%', height: '100%', pointerEvents: 'none' });
  let ig = null; try { ig = ink.getContext('2d', { desynchronized: true }); } catch (e) { /* older engines */ } if (!ig) ig = ink.getContext('2d');
  let strokes = [], box = ink.getBoundingClientRect(), slowT = 0, penMode = false;
  function measure() { box = ink.getBoundingClientRect(); const d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(box.width * d)), h = Math.max(1, Math.round(box.height * d));
    if (ink.width !== w || ink.height !== h) { ink.width = w; ink.height = h; redraw(); } else style(); }
  function style() { ig.setTransform(ink.width / box.width, 0, 0, ink.height / box.height, 0, 0); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = color; ig.fillStyle = color; }
  const P = e => ({ x: e.clientX - box.left, y: e.clientY - box.top, w: e.pointerType === 'pen' ? 1.6 + 4.4 * (e.pressure > 0 ? e.pressure : .5) : 4.2 });
  function piece(s, i) { const a = s[Math.max(0, i - 2)], b = s[i - 1], c = s[i]; ig.lineWidth = (b.w + c.w) / 2; ig.beginPath(); ig.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ig.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); ig.stroke(); }
  function tail(s) { const b = s[s.length - 2], c = s[s.length - 1]; if (!b) return; ig.lineWidth = c.w; ig.beginPath(); ig.moveTo((b.x + c.x) / 2, (b.y + c.y) / 2); ig.lineTo(c.x, c.y); ig.stroke(); }
  function redraw() { style(); ig.clearRect(0, 0, box.width, box.height); strokes.forEach(s => { if (s.length === 1) { ig.beginPath(); ig.arc(s[0].x, s[0].y, s[0].w / 2, 0, 7); ig.fill(); } for (let i = 1; i < s.length; i++) piece(s, i); tail(s); }); clr.classList.toggle('show', strokes.length > 0); }
  function clear() { strokes = []; Object.values(ptrs).forEach(p => p.stroke = null); redraw(); }
  function slow(on) { if (!world) return; clearTimeout(slowT); if (on) world.slow = 110; else slowT = setTimeout(() => { world.slow = 0; }, 700); }
  measure(); addEventListener('resize', measure); window.visualViewport && visualViewport.addEventListener('resize', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(ink); addEventListener('orientationchange', () => setTimeout(measure, 300));
  function startStroke(e) { measure(); style(); const s = [P(e)]; strokes.push(s); slow(true); ig.beginPath(); ig.arc(s[0].x, s[0].y, s[0].w / 2, 0, Math.PI * 2); ig.fill(); return s; }
  function extend(s, e) { const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null, evs = list && list.length ? list : [e];
    for (const ev of evs) { const p = P(ev), l = s[s.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) < .6) continue; s.push(p); s.len = (s.len || 0) + 1; piece(s, s.length - 1); } }
  function endStroke(s) { slow(false); if (!s) return; if (s.length < 2) { s.push({ ...s[0], x: s[0].x + .5 }); } style(); tail(s); clr.classList.add('show'); }
  function dropStroke(s) { if (!s) return; const i = strokes.indexOf(s); if (i >= 0) strokes.splice(i, 1); redraw(); }

  /* ---------- taps ---------- */
  const isUI = t => t && t.closest && t.closest(ui);
  function fire(t) { const el = isUI(t) || t; if (!el) return; if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }
  let lastKind = 'mouse', lastKindT = 0;
  document.addEventListener('click', e => { if (e.isTrusted && lastKind !== 'mouse' && performance.now() - lastKindT < 1500) { e.stopPropagation(); e.preventDefault(); } }, true);

  /* ---------- pointer routing ---------- */
  const ptrs = {}; let penDown = false, penQuietAt = 0, touchCount = 0, multi = false, pen = null;
  const penBusy = () => penDown || performance.now() < penQuietAt;
  const cancelTouches = () => Object.values(ptrs).forEach(p => { if (p.kind === 'touch') { p.dead = true; if (p.stroke) { dropStroke(p.stroke); p.stroke = null; } } });
  document.addEventListener('pointerdown', e => {
    const k = e.pointerType; lastKind = k; lastKindT = performance.now();
    if (k === 'pen') { penDown = true; cancelTouches();
      pen = { x: e.clientX, y: e.clientY, t: e.target, tap: !!isUI(e.target), stroke: null, id: e.pointerId };
      if (!pen.tap) pen.stroke = startStroke(e); return; }
    if (k === 'touch') { touchCount++; const p = ptrs[e.pointerId] = { kind: 'touch', x: e.clientX, y: e.clientY, t: e.target, dead: false, moved: false, stroke: null };
      if (touchCount > 1) { multi = true; cancelTouches(); }
      if (penBusy() || multi) { p.dead = true; e.stopPropagation(); return; }
      if (penMode && !isUI(e.target)) p.stroke = startStroke(e);
      return; }
    if (k === 'mouse' && penMode && !isUI(e.target) && e.button === 0) ptrs.mouse = { kind: 'mouse', stroke: startStroke(e) };
  }, true);
  document.addEventListener('pointermove', e => {
    const k = e.pointerType;
    if (k === 'pen' || k === 'mouse') { if (k === 'pen') penQuietAt = performance.now() + 500;   // hovering Pencil also blocks the palm
      dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; if (k === 'pen') { dot.classList.add('show'); clearTimeout(dot._h); dot._h = setTimeout(() => dot.classList.remove('show'), 2500); } }
    if (k === 'pen' && pen && pen.id === e.pointerId) { if (pen.stroke) extend(pen.stroke, e); return; }
    if (k === 'mouse' && ptrs.mouse && ptrs.mouse.stroke) { extend(ptrs.mouse.stroke, e); return; }
    const p = ptrs[e.pointerId]; if (!p || p.dead) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 16) p.moved = true;
    if (p.stroke) extend(p.stroke, e);
  }, true);
  const up = cancel => e => {
    const k = e.pointerType; if (k !== 'mouse') { lastKind = k; lastKindT = performance.now(); }
    if (k === 'pen') { penDown = false; penQuietAt = performance.now() + 500; const p = pen; pen = null; if (!p) return;
      if (p.stroke) endStroke(p.stroke); else if (!cancel && p.tap && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 22) fire(p.t); return; }
    if (k === 'mouse') { if (ptrs.mouse) { endStroke(ptrs.mouse.stroke); delete ptrs.mouse; } return; }
    const p = ptrs[e.pointerId]; touchCount = Math.max(0, touchCount - 1); if (!touchCount) multi = false; if (!p) return; delete ptrs[e.pointerId];
    if (p.dead || cancel) { if (p.stroke) dropStroke(p.stroke); return; }
    if (p.stroke) { endStroke(p.stroke); return; }
    if (!p.moved) fire(p.t);
  };
  document.addEventListener('pointerup', up(false), true); document.addEventListener('pointercancel', up(true), true);

  /* ---------- buttons ---------- */
  clr.addEventListener('click', () => { clear(); window.__sfx && window.__sfx('tap'); });
  penBtn.addEventListener('click', () => { penMode = !penMode; penBtn.classList.toggle('on', penMode); document.body.classList.toggle('pen-on', penMode); window.__sfx && window.__sfx('tap'); });
  return { clear, redraw };
}
