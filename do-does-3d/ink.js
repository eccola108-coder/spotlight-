/* Apple Pencil ink for the 3D decks: a red dot follows the pencil, the pencil writes in red, fingers never draw.
   - the pencil position is mapped through the canvas' real on-screen box, re-measured on every stroke
     (no offset after the app's toolbars appear/disappear, after rotation or zoom);
   - only the new piece of the line is drawn (no full redraw on every move), smoothed with curves,
     using all coalesced pencil samples (Apple Pencil reports up to 240 Hz);
   - while the pencil is writing, the 3D scene draws fewer frames, so the line keeps up with the pencil;
   - on interactive elements (`skip`) the pencil works as a finger (drag cards, press buttons). */
export function initInk({ skip = 'button,.controls', world = null, color = '#e5232b' } = {}) {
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
    if (e.pointerType !== 'pen' || e.target.closest(skip)) return;
    measure(); style(); pid = e.pointerId; len = 0; cur = [P(e)]; strokes.push(cur); slow(true);
    ig.beginPath(); ig.arc(cur[0].x, cur[0].y, cur[0].w / 2, 0, Math.PI * 2); ig.fill();     // ink appears the moment the pencil touches
  }, true);
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'pen' || e.pointerType === 'mouse') {
      const t = performance.now(); if (t - dotT > 16) { dotT = t; dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; if (!dot.classList.contains('show')) dot.classList.add('show'); clearTimeout(dot._h); dot._h = setTimeout(() => dot.classList.remove('show'), 3000); }
    }
    if (e.pointerId !== pid || !cur) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null, evs = list && list.length ? list : [e];
    for (const ev of evs) { const p = P(ev), l = cur[cur.length - 1], d = Math.hypot(p.x - l.x, p.y - l.y); if (d < .6) continue; len += d; cur.push(p); piece(cur, cur.length - 1); }
  }, true);
  const up = e => { if (e.pointerId !== pid) return; pid = null; slow(false);
    if (len < 10) { strokes.pop(); cur = null; redraw(); return; }
    style(); tail(cur); cur = null; clr.classList.add('show'); eat = true; setTimeout(() => eat = false, 60); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  clr.addEventListener('click', clear);
  // the pencil must not swipe the slides while writing
  ['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { const tt = e.touches && e.touches[0]; if (tt && tt.touchType === 'stylus' && !e.target.closest(skip)) e.stopPropagation(); }, { capture: true, passive: true }));
  return { clear, redraw };
}
