'use strict';
/* ------------------------------------------------------------------
   input.js — taps, drags, red ink and protection from accidental touches.
   * two or more fingers: everything is ignored, the waiting tap is dropped
   * while the Pencil is on the glass or hovering, and 500 ms after: fingers are ignored
   * a finger lying on the glass before the Pencil lands: its tap is dropped
   * a palm is never guessed by its size (that once blocked normal taps)
   * taps fire when the finger lifts; the browser's late click is ignored
   * the Pencil always writes; a finger writes when the red pen button is on
------------------------------------------------------------------- */
const Input = (() => {
  const fingers = new Set(); let multi = false, penDown = false, penSeen = -1e9, penOn = false;
  let act = null; // the one gesture in progress: {id, kind, el, x0,y0,x,y, moved, pts}
  const strokes = []; let H = {};
  const pt = e => H.toStage(e.clientX, e.clientY);
  const penBusy = () => penDown || performance.now() - penSeen < 500;
  const kill = () => { if (!act) return; if (act.pen) return; if (act.kind === 'drag' && act.moved) act.el._drag.cancel(act); if (act.kind === 'scene') H.sceneUp(null); if (act.el) act.el.classList.remove('press'); if (act.stroke) { const i = strokes.indexOf(act.stroke); if (i >= 0) strokes.splice(i, 1); H.redraw(); } act = null; };
  function down(e) {
    if (e.pointerType === 'mouse' && e.button) return;
    const pen = e.pointerType === 'pen', touch = e.pointerType === 'touch';
    // the first finger on an empty glass: forget a finger whose lift the tablet has lost, or nothing would answer any more
    if (touch && e.isPrimary) { fingers.clear(); multi = false; if (act && !act.pen) kill(); }
    if (touch) { fingers.add(e.pointerId); if (fingers.size > 1) { multi = true; kill(); return; } if (multi || penBusy()) return; }
    if (pen) { penDown = true; penSeen = performance.now(); kill(); act = null; }
    if (act) return;
    H.wake();
    const el = e.target.closest && e.target.closest('[data-tap],[data-drag]'), bar = e.target.closest && e.target.closest('#bar'), [x, y] = pt(e);
    act = { id: e.pointerId, pen, el, x0: x, y0: y, x, y, t: performance.now(), cx: e.clientX, cy: e.clientY, moved: false, pts: [[x, y]] };
    if (el && el._drag) act.kind = 'drag';
    else if (!bar && (pen || penOn)) act.kind = 'ink';
    else if (el) act.kind = 'tap';
    else act.kind = 'scene';
    if (act.kind === 'scene') H.sceneDown(x, y);
    if (el && act.kind !== 'ink') el.classList.add('press');
  }
  function move(e) {
    if (e.pointerType === 'pen') { penSeen = performance.now(); if (!penDown) return; }
    if (!act || act.id !== e.pointerId) return;
    if (!act.pen && multi) return;
    const far = Math.hypot(e.clientX - act.cx, e.clientY - act.cy) > (act.kind === 'ink' ? 6 : 12);
    const first = far && !act.moved; if (far) act.moved = true; [act.x, act.y] = pt(e);
    if (act.kind === 'ink') { const list = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (list.length ? list : [e]).forEach(q => act.pts.push(pt(q))); if (act.moved) { if (!act.stroke) { act.stroke = { p: act.pts }; strokes.push(act.stroke); } H.redraw(); } }
    else if (act.kind === 'drag') { if (act.moved) { if (first) act.el._drag.start(act); act.el._drag.move(act); } }
    else if (act.kind === 'scene') H.sceneMove(act.x, act.y);
    else if (act.moved && act.el) act.el.classList.remove('press');
  }
  function up(e, cancelled) {
    if (e.pointerType === 'touch') { fingers.delete(e.pointerId); }
    if (e.pointerType === 'pen') { penDown = false; penSeen = performance.now(); }
    const a = act; if (a && a.id === e.pointerId) {
      act = null; if (a.el) a.el.classList.remove('press');
      if (a.kind === 'ink') { if (a.stroke) H.redraw(); else if (!cancelled) { if (a.el && a.el._tap) a.el._tap(e); else { strokes.push({ p: [[a.x0, a.y0]] }); H.redraw(); } } H.inkChanged(); }
      else if (a.kind === 'scene') H.sceneUp(cancelled || a.moved || performance.now() - a.t > 900 ? null : [a.x0, a.y0]); // a hand resting on the picture is not a tap
      else if (a.kind === 'drag') { if (a.moved) cancelled ? a.el._drag.cancel(a) : a.el._drag.end(a); else if (!cancelled && a.el._tap) a.el._tap(e); }
      else if (!cancelled && !a.moved && a.el && a.el.isConnected && a.el._tap) a.el._tap(e);
    }
    if (!fingers.size) multi = false;
  }
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  /* the Pencil has left the glass but its pointerup never came: finish the line, let the fingers work again */
  const lost = e => { const a = act; if (penDown && a && a.pen && [...(e.changedTouches || [])].some(t => t.touchType === 'stylus')) setTimeout(() => { if (act !== a) return; penDown = false; act = null; H.redraw(); H.inkChanged(); }, 60); };
  function init(h) {
    H = h; const o = { passive: false, capture: true };
    addEventListener('pointerdown', down, o); addEventListener('pointermove', move, o);
    addEventListener('pointerup', e => up(e, false), o); addEventListener('pointercancel', e => up(e, true), o);
    // Safari also reports the Pencil as a touch: count real fingers only
    addEventListener('touchstart', e => { const n = [...e.touches].filter(t => t.touchType !== 'stylus').length; if (n > 1) stop(e); }, o);
    addEventListener('touchmove', stop, o); addEventListener('touchend', e => { stop(e); H.wake(); lost(e); }, o); addEventListener('touchcancel', lost, o);
    ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'].forEach(n => document.addEventListener(n, stop, o));
    addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-tap]'); if (e.detail === 0 && el && el._tap) el._tap(e); }, true);
    addEventListener('blur', () => { fingers.clear(); multi = false; penDown = false; kill(); });
  }
  return { init, strokes, get penOn() { return penOn; }, set penOn(v) { penOn = v; }, clear() { strokes.length = 0; } };
})();
const tap = (el, fn) => { el.dataset.tap = ''; el._tap = fn; return el; };
const drag = (el, h) => { el.dataset.drag = ''; el._drag = { start() {}, move() {}, end() {}, cancel() {}, ...h }; return el; };
