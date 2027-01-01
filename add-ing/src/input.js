// One gate for every touch: taps on finger lift, drags, the red pen, and protection from the palm,
// two fingers, zoom, long press and page drift. The Apple Pencil always writes; a short Pencil dab is a tap.
export function gate({ toStage, press, drag, ink, penOn }) {
  const fingers = new Set();           // touches on the glass (never the Pencil)
  let cur = null;                      // the pointer we follow: {id, pen, el, x0, y0, moved, mode}
  let penDown = false, penAt = -1e9;
  const now = () => performance.now();
  const penBusy = () => penDown || now() - penAt < 500;
  const SLIP = 22;

  const drop = () => {
    if (!cur) return;
    if (cur.mode === 'drag') drag.cancel();
    if (cur.mode === 'ink' && !cur.pen) ink.cancel();
    cur.el?.classList.remove('down');
    cur = null;
  };
  const begin = (e, pen) => {
    const p = toStage(e.clientX, e.clientY);
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-do]');
    cur = { id: e.pointerId, pen, el, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, moved: false, mode: 'tap' };
    const write = pen || (penOn() && !el?.closest('.bar'));
    if (write) { cur.mode = 'ink'; ink.start(p); return; }
    if (el) { el.classList.add('down'); return; }
    if (drag.start(p)) cur.mode = 'drag';
  };

  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button) return;
    const pen = e.pointerType === 'pen';
    if (pen) {
      penDown = true; penAt = now();
      drop();                          // a palm that landed first must not answer
      begin(e, true);
      return;
    }
    if (e.pointerType === 'touch') {
      fingers.add(e.pointerId);
      if (penBusy()) return;
      if (fingers.size > 1) { if (cur && !cur.pen) drop(); return; }
    }
    if (cur) return;
    begin(e, false);
  }, true);

  addEventListener('pointermove', e => {
    if (e.pointerType === 'pen') penAt = now();
    if (!cur || e.pointerId !== cur.id) return;
    if (!cur.moved && Math.hypot(e.clientX - cur.x0, e.clientY - cur.y0) > SLIP) cur.moved = true;
    if (cur.mode === 'ink') {
      const all = e.getCoalescedEvents?.() || [];
      for (const c of all.length ? all : [e]) ink.move(toStage(c.clientX, c.clientY));
    } else if (cur.mode === 'drag') drag.move(toStage(e.clientX, e.clientY));
    else if (cur.el && cur.moved) cur.el.classList.remove('down');
  }, true);

  const end = (e, lost) => {
    if (e.pointerType === 'touch') fingers.delete(e.pointerId);
    if (e.pointerType === 'pen') { penDown = false; penAt = now(); }
    if (!cur || e.pointerId !== cur.id) return;
    const c = cur; cur = null;
    c.el?.classList.remove('down');
    if (lost && !c.pen) { if (c.mode === 'drag') drag.cancel(); if (c.mode === 'ink') ink.cancel(); return; }
    const p = toStage(e.clientX, e.clientY);
    if (c.mode === 'ink') {
      // a dab of the Pencil on a button or a letter is a tap, not a dot
      // (timed by the touch itself: the page may have been busy and come to it late)
      const dab = !c.moved && e.timeStamp - c.t0 < 350;
      if (dab && c.pen && !(penOn() && !c.el)) {
        if (c.el) { ink.cancel(); press(c.el); return; }
        if (drag.start(p)) { ink.cancel(); drag.end(p, true); return; }
      }
      ink.end();
      return;
    }
    if (c.mode === 'drag') { drag.end(p, !c.moved); return; }
    if (c.el && !c.moved && document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-do]') === c.el) press(c.el);
  };
  addEventListener('pointerup', e => end(e, false), true);
  addEventListener('pointercancel', e => end(e, true), true);

  // keyboard: a click without a pointer
  addEventListener('click', e => {
    const el = e.target.closest?.('[data-do]');
    if (el && e.detail === 0 && e.isTrusted) press(el);
    e.preventDefault();
  }, true);

  const stop = e => { if (e.cancelable) e.preventDefault(); };
  const hands = e => [...e.touches].filter(t => t.touchType !== 'stylus').length;
  const o = { passive: false, capture: true };
  addEventListener('touchstart', e => { if (hands(e) > 1) stop(e); }, o);
  for (const k of ['touchmove', 'touchend', 'gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'])
    addEventListener(k, stop, o);
  addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, o);
  addEventListener('blur', () => { fingers.clear(); drop(); });
  document.addEventListener('visibilitychange', () => { fingers.clear(); penDown = false; drop(); });
}
