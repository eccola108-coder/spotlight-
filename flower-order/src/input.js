// One door for every touch. The Pencil always writes; a finger taps (or writes when the red pen is on); palms, two fingers, zoom and long presses do nothing.
const Input = (() => {
  const ink = document.getElementById('ink'), g = ink.getContext('2d'), fingers = new Set(); let penOn = false, penDown = false, penAt = -1e9, stroke = null, tap = null, drag = null, has = false, lines = [];
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); ink.width = innerWidth * d; ink.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; lines.forEach(l => draw(l)); };
  const draw = (l, from = 0) => { g.strokeStyle = '#d2303a'; g.lineWidth = 4.5; g.beginPath(); const p = l.slice(Math.max(0, from - 2)); if (p.length === 1) { g.arc(p[0][0], p[0][1], .6, 0, 7); } else { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); const e = p[p.length - 1]; g.lineTo(e[0], e[1]); } g.stroke(); };
  const redraw = () => { g.clearRect(0, 0, innerWidth, innerHeight); lines.forEach(l => draw(l)); mark(); };
  const mark = () => { const h = lines.length > 0; if (h !== has) { has = h; document.body.classList.toggle('inked', h); } };
  const clear = () => { lines = []; stroke = null; redraw(); }, fresh = () => { if (!stroke || !stroke.pen) clear(); };
  const hit = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest('[data-t]'); };
  const fire = t => { if (t && t.isConnected && !t.disabled) { Snd.on(); t.dispatchEvent(new CustomEvent('hit', { bubbles: true })); } };
  const press = t => { document.querySelectorAll('.press').forEach(q => q.classList.remove('press')); t && t.classList.add('press'); };
  const drop = () => { tap = null; if (drag) drag.d.dispatchEvent(new CustomEvent('drop')); drag = null; press(); if (stroke && !stroke.pen) { lines = lines.filter(l => l !== stroke.l); stroke = null; redraw(); } };
  const down = e => {
    const pen = e.pointerType === 'pen', touch = e.pointerType === 'touch';
    if (touch) { fingers.add(e.pointerId); if (fingers.size > 1) return drop(); if (penDown || performance.now() - penAt < 500) return; }
    if (e.pointerType === 'mouse' && e.button) return;
    const t = hit(e), bar = t && t.closest('.bar');
    if (pen) { drop(); penDown = true; penAt = performance.now(); if (!bar) { const l = [[e.clientX, e.clientY]]; lines.push(l); stroke = { id: e.pointerId, l, pen: true, t, at: performance.now() }; draw(l); mark(); return; } }
    else if (penOn && !bar) { const l = [[e.clientX, e.clientY]]; lines.push(l); stroke = { id: e.pointerId, l, pen: false }; draw(l); mark(); return; }
    tap = { id: e.pointerId, t, x: e.clientX, y: e.clientY }; press(t);
    const d = !t && document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drag]'); if (d) { drag = { id: e.pointerId, d }; d.dispatchEvent(new CustomEvent('move', { detail: e })); }
  };
  const move = e => {
    if (e.pointerType === 'pen') penAt = performance.now();
    if (stroke && stroke.id === e.pointerId) { const n = stroke.l.length; (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e).forEach(q => { const p = stroke.l[stroke.l.length - 1]; if (Math.hypot(q.clientX - p[0], q.clientY - p[1]) > 1.5) stroke.l.push([q.clientX, q.clientY]); }); if (stroke.l.length > n) draw(stroke.l, n); return; }
    if (e.pointerType === 'touch' && fingers.size > 1) return;
    if (drag && drag.id === e.pointerId) return void drag.d.dispatchEvent(new CustomEvent('move', { detail: e }));
    if (tap && tap.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 26) { tap = null; press(); }
  };
  const up = e => {
    fingers.delete(e.pointerId); if (e.pointerType === 'pen') { penDown = false; penAt = performance.now(); }
    if (drag && drag.id === e.pointerId) { drag.d.dispatchEvent(new CustomEvent('drop')); drag = null; }
    if (stroke && stroke.id === e.pointerId) { const s = stroke; stroke = null; const p = s.l, far = p.some(q => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > 7); if (s.pen && s.t && !far && performance.now() - s.at < 350) { lines = lines.filter(l => l !== p); redraw(); fire(s.t); } return; }
    if (tap && tap.id === e.pointerId) { const t = tap.t; tap = null; press(); if (e.type === 'pointerup' && t && hit(e) === t) fire(t); }
  };
  addEventListener('pointerdown', down, true); addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', e => { if (tap && tap.id === e.pointerId) tap = null; up(e); }, true);
  const no = e => e.cancelable && e.preventDefault(), stylus = e => [...e.touches].some(t => t.touchType === 'stylus');
  addEventListener('touchstart', e => { if ([...e.touches].filter(t => t.touchType !== 'stylus').length > 1 || stylus(e)) no(e); }, { passive: false });
  ['touchmove', 'touchend', 'gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'].forEach(n => addEventListener(n, no, { passive: false }));
  addEventListener('wheel', e => e.ctrlKey && no(e), { passive: false });
  addEventListener('click', e => { if (e.detail === 0) fire(e.target.closest('[data-t]')); });      // the keyboard
  addEventListener('resize', size); size();
  const keep = r => { const at = p => p[0] > r.left - 12 && p[0] < r.right + 12 && p[1] > r.top - 12 && p[1] < r.bottom + 12; lines = lines.filter(l => (stroke && stroke.l === l) || l.filter(at).length > l.length / 2); redraw(); };
  return { clear, fresh, keep, pen(v) { penOn = v; document.body.classList.toggle('pen', v); }, get penOn() { return penOn; }, get lines() { return lines.length; } };
})();
