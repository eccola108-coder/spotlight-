// Finger, Pencil and mouse, for a teacher who writes on an iPad with a palm on the glass.
//  - taps fire when the finger lifts            - two or more fingers down: nothing reacts until all are lifted
//  - while the Pencil is down (or hovering) and 0.5 s after, fingers do nothing; a landing Pencil cancels a waiting tap
//  - contact size is never looked at            - a Pencil stroke is never cancelled because of fingers
// Pointer events are the only source of truth. Safari also reports the Pencil in touch events (touchType 'stylus'):
// those are used only to block browser gestures and to forget fingers whose "up" got lost.
const SLOP = 12, PEN_REST = 500;

export function createInput(root, { onTap, onDrag, onPen, penWrites = true, now = () => performance.now() } = {}) {
  const h = { onTap, onDrag, onPen }, on = [], buttons = new Map();
  const fingers = new Map();                               // id -> {x, y, sx, sy, button, drag, dead}
  let pen = null, penSeen = -Infinity, enabled = true;

  const listen = (el, type, fn, opt = { passive: false }) => { el.addEventListener(type, fn, opt); on.push(() => el.removeEventListener(type, fn, opt)); };
  const buttonAt = el => { for (; el && el !== document; el = el.parentNode ?? el.host) if (buttons.has(el)) return el; return null; };
  const press = (el, is) => el?.classList.toggle('pressed', is);
  const touches = () => { let n = 0; for (const f of fingers.values()) n += f.touch; return n; };

  function kill(f) {                                       // this finger will do nothing any more
    if (f.dead) return; f.dead = true; press(f.button, false);
    if (f.drag) h.onDrag?.(0, 0, 'cancel');
  }
  const killAll = () => { for (const f of fingers.values()) kill(f); };

  function move(f, e) {
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (!f.drag && !f.moved && Math.hypot(e.clientX - f.sx, e.clientY - f.sy) > SLOP) {
      f.moved = true; press(f.button, false);
      if (!f.button) { f.drag = true; h.onDrag?.(0, 0, 'start'); f.x = e.clientX; f.y = e.clientY; return; }
    }
    if (f.drag) { f.x = e.clientX; f.y = e.clientY; if (dx || dy) h.onDrag?.(dx, dy, 'move'); }
  }
  function lift(f, e) {
    press(f.button, false); if (f.dead) return;
    if (f.drag) { move(f, e); h.onDrag?.(0, 0, 'end'); return; }
    if (f.moved && !f.button) return;
    if (f.button) { if (buttonAt(document.elementFromPoint(e.clientX, e.clientY)) === f.button) fire(f.button); } else h.onTap?.(e.clientX, e.clientY);
  }
  const fire = b => { if (!b.disabled) buttons.get(b)?.(b); };
  const start = (e, touch) => { const button = buttonAt(e.target); if (!button?.disabled) press(button, true); return { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, button, touch }; };
  const penPoint = (phase, e) => h.onPen?.(phase, e.clientX, e.clientY, e.pressure);

  listen(root, 'pointerdown', e => {
    if (!enabled) return;
    if (e.pointerType === 'pen') {
      if (pen && pen.id === e.pointerId) return;
      penSeen = now(); killAll();
      pen = { id: e.pointerId, ...start(e, 0) }; pen.writes = penWrites && !pen.button;
      if (pen.writes) penPoint('down', e);
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const f = start(e, e.pointerType === 'touch' ? 1 : 0); fingers.set(e.pointerId, f);
    if (pen || now() - penSeen < PEN_REST) kill(f);
    if (touches() > 1) killAll();
  });
  listen(window, 'pointermove', e => {
    if (e.pointerType === 'pen') {
      penSeen = now(); if (pen?.id !== e.pointerId) return;
      if (!pen.writes) return move(pen, e);
      const all = e.getCoalescedEvents?.() ?? []; for (const c of all.length ? all : [e]) penPoint('move', c);
      return;
    }
    const f = fingers.get(e.pointerId); if (f && !f.dead) move(f, e);
  });
  const end = cancelled => e => {
    if (e.pointerType === 'pen') {
      penSeen = now(); if (pen?.id !== e.pointerId) return;
      const q = pen; pen = null;
      if (q.writes) penPoint(cancelled ? 'cancel' : 'up', e); else if (cancelled) kill(q); else lift(q, e);
      return;
    }
    const f = fingers.get(e.pointerId); if (!f) return;
    fingers.delete(e.pointerId); if (cancelled) kill(f); else lift(f, e);
  };
  listen(window, 'pointerup', end(false)); listen(window, 'pointercancel', end(true));

  const stop = e => { if (e.cancelable) e.preventDefault(); };
  listen(root, 'touchstart', e => { if (e.touches.length > 1) stop(e); });      // blocks the browser's pinch only
  listen(root, 'touchmove', stop);                                             // page scroll and drift
  const touchDone = e => {
    stop(e);                                                                   // no double-tap zoom, no late click
    const direct = [...e.touches].some(t => t.touchType !== 'stylus');
    if (direct) return;                                                        // else no finger is left: forget any whose "up" got lost
    const stale = [...fingers].filter(([, f]) => f.touch);
    if (stale.length) setTimeout(() => { for (const [id, f] of stale) if (fingers.get(id) === f) { kill(f); fingers.delete(id); } }, 60);
  };
  listen(root, 'touchend', touchDone); listen(root, 'touchcancel', touchDone);
  for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart']) listen(document, t, stop);
  listen(window, 'wheel', e => { if (e.ctrlKey) stop(e); });
  listen(root, 'click', e => { const b = buttonAt(e.target); if (b && e.detail === 0 && enabled) fire(b); });      // keyboard, VoiceOver
  const reset = () => { killAll(); fingers.clear(); if (pen) { if (pen.writes) h.onPen?.('cancel', pen.x, pen.y, 0); else kill(pen); pen = null; } };
  listen(window, 'blur', reset); listen(document, 'visibilitychange', () => { if (document.hidden) reset(); });

  return {
    /** el reacts to finger, Pencil, mouse and keyboard by the same rules; class "pressed" while held */
    button(el, fn) { buttons.set(el, fn); return () => buttons.delete(el); },
    set penWrites(v) { penWrites = v; },                   // false: the Pencil taps and drags like a finger
    set enabled(v) { enabled = v; if (!v) reset(); },
    set(handlers) { Object.assign(h, handlers); },
    dispose() { reset(); on.forEach(f => f()); buttons.clear(); },
  };
}
