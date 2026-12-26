/* One place for every touch: finger, Apple Pencil, mouse.
   – two fingers, a pinch, a double tap or a long press do nothing;
   – while the Pencil is near or on the glass (and half a second after) fingers and the palm are ignored;
   – on the iPad the Pencil makes touch events too: a palm next to it is not “two fingers” and never takes the line away;
   – a tap counts when the finger is lifted; the Pencil writes red ink wherever there is no button.
   The same rules as in part 1 and one more: on the child's own card the Pencil and a finger draw (hooks.paint). */
const taps = new WeakMap(), drags = new WeakMap();
export const tap = (el, fn) => { el.setAttribute('data-t', ''); taps.set(el, fn); return el; };
/* a word one may tap, but the Pencil can still underline: a dot from the Pencil counts as a tap, a stroke as ink */
export const soft = (el, fn) => { el.setAttribute('data-soft', ''); return tap(el, fn); };
export const dragger = (el, h) => { el.setAttribute('data-t', ''); drags.set(el, h); return el; };
/* the same object as in part 1: the globe looks at it to know when the hand is busy */
import { tool } from '../../new-year/src/input.js';
export { tool };

export function listen(hooks) {
  const D = document, touches = new Set(), root = D.documentElement; let multi = false, penDown = false, penT = -1e4, cur = null, lastPt = -1e4;
  const now = () => performance.now(), when = e => e.timeStamp > 0 ? e.timeStamp : now(), penNear = e => penDown || when(e) - penT < 500, on = (t, f, o = { capture: true, passive: false }) => D.addEventListener(t, f, o), stop = e => { if (e.cancelable) e.preventDefault(); };
  const done = () => { if (tool.ink) { tool.ink = false; tool.inkT = now(); } };
  const unpress = () => { cur && cur.el && cur.el.classList.remove('press'); };
  const palm = () => { multi = true; if (cur && cur.type !== 'pen') cancel(); }, fingers = e => [...e.touches].filter(t => t.touchType !== 'stylus').length;
  function cancel() { if (!cur) return; unpress(); const c = cur; cur = null; if (c.mode === 'drag') c.h.cancel && c.h.cancel(); else if (c.mode === 'ink') { done(); hooks.ink.cancel(); } else if (c.mode === 'paint') { done(); hooks.paint.cancel(); } else if (c.mode === 'globe') hooks.globe.cancel(); }
  on('pointerdown', e => {
    lastPt = tool.at = now(); if (e.pointerType !== 'pen') hooks.wake && hooks.wake(); const type = e.pointerType, x = e.clientX, y = e.clientY;
    if (type === 'touch') { touches.add(e.pointerId); if (touches.size > 1) { palm(); return; } if (multi || penNear(e)) return; }
    if (type === 'pen') { penDown = true; penT = when(e); if (cur && cur.type === 'touch') cancel(); }
    if (type === 'mouse' && e.button) return; if (cur) return;
    const el = e.target.closest && e.target.closest('[data-t]'); try { root.setPointerCapture(e.pointerId); } catch (_) {}
    cur = { id: e.pointerId, type, x0: x, y0: y, el: null, mode: 'none' };
    if (el && !el.disabled && !(el.hasAttribute('data-soft') && (type === 'pen' || tool.pen))) { cur.el = el; cur.h = drags.get(el); cur.mode = 'press'; el.classList.add('press'); return; }
    if (hooks.modal && hooks.modal()) return;
    const pen = type === 'pen' || tool.pen, pt = !tool.pen && hooks.paint.on(x, y, type); if (pt === 'palm') return; if (pt) { cur.mode = 'paint'; tool.ink = true; hooks.paint.start(x, y, e.pressure, type); return; } const g = hooks.globe.hit(x, y);
    if (pen && !(g && !tool.pen && hooks.globe.wipes())) { cur.mode = 'ink'; cur.dot = el; tool.ink = true; hooks.ink.start(x, y, e.pressure, type); } else if (g) { cur.mode = 'globe'; hooks.globe.down(x, y); }
  });
  on('pointermove', e => {
    if (e.pointerType === 'pen') penT = when(e); if (!cur || e.pointerId !== cur.id) return; tool.at = now(); const x = e.clientX, y = e.clientY, far = Math.hypot(x - cur.x0, y - cur.y0); if (far > 9) cur.dot = null;
    /* a line that begins on a card or a button is a line, not a tap */
    if (cur.mode === 'press' && !cur.h && far > 18 && (cur.type === 'pen' || tool.pen) && !cur.el.closest('#bar,#list')) { unpress(); cur.mode = 'ink'; tool.ink = true; hooks.ink.start(cur.x0, cur.y0, e.pressure, cur.type); }
    if (cur.mode === 'press' && cur.h && far > 9) { cur.mode = 'drag'; cur.h.start(cur.x0, cur.y0, cur.el); }
    if (cur.mode === 'drag') cur.h.move(x, y); else if (cur.mode === 'globe') hooks.globe.move(x, y, x - cur.x0, far); else if (cur.mode === 'ink' || cur.mode === 'paint') (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(q => (cur.mode === 'ink' ? hooks.ink : hooks.paint).move(q.clientX, q.clientY, q.pressure));
  });
  const up = e => {
    if (e.pointerType === 'touch') { touches.delete(e.pointerId); if (!touches.size) multi = false; } if (e.pointerType === 'pen') { penDown = false; penT = when(e); hooks.wake && hooks.wake(); } lastPt = now();   // the sound wakes up after the line, not before it
    if (!cur || e.pointerId !== cur.id) return; const c = cur; if (e.type === 'pointercancel') { if (c.type === 'pen' && (c.mode === 'ink' || c.mode === 'paint')) { cur = null; done(); hooks[c.mode].end(); } else cancel(); return; } unpress(); cur = null; done(); const x = e.clientX, y = e.clientY;
    if (c.mode === 'press') { const over = D.elementFromPoint(x, y), hit = over && over.closest && over.closest('[data-t]'); if (hit === c.el && !c.el.disabled) { const f = taps.get(c.el); f && f(c.el, x, y); } } else if (c.mode === 'drag') c.h.end(x, y); else if (c.mode === 'paint') hooks.paint.end(); else if (c.mode === 'ink') { if (c.dot) { hooks.ink.cancel(); taps.get(c.dot)(c.dot, x, y); } else hooks.ink.end(); } else if (c.mode === 'globe') hooks.globe.up(x, y, Math.hypot(x - c.x0, y - c.y0) < 12);
  };
  on('pointerup', up); on('pointercancel', up);
  /* the native click comes late on the iPad – only the keyboard may use it */
  on('click', e => { stop(e); e.stopPropagation(); if (now() - lastPt < 700 || e.detail) return; const el = e.target.closest && e.target.closest('[data-t]'); if (el && !el.disabled) { const f = taps.get(el); f && f(el); } });
  on('touchstart', e => { if (e.touches.length > 1) stop(e); if (fingers(e) > 1 && !multi) palm(); }); on('touchmove', stop);
  on('touchend', e => { stop(e); if (!fingers(e)) { touches.clear(); multi = false; } }); on('touchcancel', e => { if (!fingers(e)) { touches.clear(); multi = false; } });
  ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'].forEach(t => on(t, stop)); on('wheel', e => { if (e.ctrlKey) stop(e); });
  window.addEventListener('blur', () => { touches.clear(); multi = false; penDown = false; cancel(); });
  return { cancel };
}
