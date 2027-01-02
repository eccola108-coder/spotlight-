// One place for all touches: taps, turning the reel, red ink, and protection from accidental touches.
//
//  - one finger / mouse: tap (a slip under 14 px is still a tap) or turning the reel
//  - Apple Pencil: always writes; without movement it presses the button or card under it; on an open reel it turns it
//  - red pen switched on: the finger writes too
//  - two or more fingers: everything is ignored until all are lifted; a pending tap is dropped
//  - while the Pencil is down (or hovering) and 500 ms after: fingers are ignored; a palm that lay there first is dropped
//  - Safari also reports the Pencil in touch events (touchType 'stylus'): those are not counted as fingers
import { toStage } from './stage.js';
import * as ink from './ink.js';

const SLIP = 14, PEN_SLIP = 8, AFTER_PEN = 500;
const acts = {};
export const onAct = (name, fn) => { acts[name] = fn; };
let penMode = false;
export const setPenMode = (v) => { penMode = v; };
export const getPenMode = () => penMode;
let firstTouch = null;
export const onFirstTouch = (f) => { firstTouch = f; };

const fingers = new Set();   // pointer ids of fingers on the glass
let multi = false;           // two or more fingers were seen; wait until all are up
let g = null;                // the one running gesture
let penId = null, quietUntil = 0;
const now = () => performance.now();

const actOf = (t) => (t && t.closest ? t.closest('[data-act]:not([data-off])') : null);
const turnOf = (t) => { let n = t && t.closest ? t.closest('[data-turn]') : null; return n && n.turner ? n.turner : null; };

function cancel() {
  if (!g) return;
  if (g.node) g.node.classList.remove('down');
  if (g.kind === 'turn') g.turner.cancel();
  if (g.kind === 'ink') ink.cancel();
  g = null;
}

function begin(e, writes) {
  const target = e.target, p = toStage(e.clientX, e.clientY);
  const base = { id: e.pointerId, pen: e.pointerType === 'pen', x: e.clientX, y: e.clientY, far: 0, node: null };
  const turner = turnOf(target);
  if (turner && !(writes && (penMode || turner.pen === false))) { g = { ...base, kind: 'turn', turner }; turner.start(p); return; }
  const node = actOf(target);
  if (writes && !(node && node.dataset.chrome != null && !base.pen)) {
    g = { ...base, kind: 'ink', node: node && !(base.pen && node.dataset.pen === 'write') && !(penMode && node.dataset.pen === 'write') ? node : null };
    if (g.node) g.node.classList.add('down');
    ink.begin(p, e.pressure);
    return;
  }
  g = { ...base, kind: 'tap', node };
  if (node) node.classList.add('down');
}

function down(e) {
  if (firstTouch) firstTouch();
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.cancelable) e.preventDefault();
  if (e.pointerType === 'pen') {
    cancel();                          // drops a resting palm's tap or stroke
    penId = e.pointerId; quietUntil = Infinity;
    begin(e, true);
    return;
  }
  if (e.pointerType === 'touch') {
    fingers.add(e.pointerId);
    if (fingers.size > 1) { multi = true; if (g && !g.pen) cancel(); return; }
    if (penId !== null || now() < quietUntil || multi) return;
    if (g && !g.pen) cancel();         // the only finger on the glass: an older gesture has lost its end
  }
  if (g) return;
  begin(e, penMode);
}

function move(e) {
  if (e.pointerType === 'pen' && penId === null && e.buttons === 0) { quietUntil = Math.max(quietUntil, now() + 250); return; }
  if (!g || e.pointerId !== g.id) return;
  const d = Math.hypot(e.clientX - g.x, e.clientY - g.y);
  if (d > g.far) g.far = d;
  if (g.kind === 'turn') { g.turner.move(toStage(e.clientX, e.clientY), g.far > SLIP * 0.6); return; }
  if (g.kind === 'ink') {
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    (list && list.length ? list : [e]).forEach((c) => ink.move(toStage(c.clientX, c.clientY), c.pressure));
    if (g.node && g.far > (g.pen ? PEN_SLIP : SLIP)) { g.node.classList.remove('down'); g.node = null; }
    return;
  }
  if (g.node && g.far > SLIP) g.node.classList.remove('down');
}

function up(e) {
  const pen = e.pointerType === 'pen';
  if (pen && e.pointerId === penId) { penId = null; quietUntil = now() + AFTER_PEN; }
  if (e.pointerType === 'touch') { fingers.delete(e.pointerId); if (!fingers.size) setTimeout(() => { if (!fingers.size) multi = false; }, 0); }
  if (!g || e.pointerId !== g.id) return;
  const q = g; g = null;
  if (q.node) q.node.classList.remove('down');
  if (q.kind === 'turn') { q.turner.end(toStage(e.clientX, e.clientY), q.far <= SLIP); return; }
  if (q.kind === 'ink') {
    if (q.node) { ink.cancel(); fire(q.node, e); } else ink.end();
    return;
  }
  if (q.node && q.far <= SLIP) fire(q.node, e);
}

function lost(e) {
  if (e.pointerType === 'pen' && e.pointerId === penId) { penId = null; quietUntil = now() + AFTER_PEN; }
  fingers.delete(e.pointerId); if (!fingers.size) multi = false;
  if (!g || e.pointerId !== g.id) return;
  if (g.kind === 'ink' && g.pen) { ink.end(); g = null; return; }  // a written line is never thrown away
  cancel();
}

function fire(node, e) {
  if (!node.isConnected || node.hasAttribute('data-off')) return;
  const f = acts[node.dataset.act];
  if (f) f(node, e ? toStage(e.clientX, e.clientY) : null);
}

const realFingers = (list) => { let n = 0; for (const t of list) if (t.touchType !== 'stylus') n++; return n; };

export function initInput() {
  const o = { passive: false, capture: true };
  addEventListener('pointerdown', down, o);
  addEventListener('pointermove', move, o);
  addEventListener('pointerup', up, o);
  addEventListener('pointercancel', lost, o);
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };
  document.addEventListener('touchstart', (e) => {
    if (realFingers(e.touches) > 1) { stop(e); multi = true; if (g && !g.pen) cancel(); }
  }, o);
  document.addEventListener('touchmove', stop, o);
  const ended = (e) => { stop(e); if (!realFingers(e.touches) && penId === null) { fingers.clear(); multi = false; } };
  document.addEventListener('touchend', ended, o);
  document.addEventListener('touchcancel', ended, o);
  ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart'].forEach((n) => document.addEventListener(n, stop, o));
  // taps are fired on pointerup; the late native click is dropped (a click from the keyboard has detail 0)
  document.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.detail === 0 && e.isTrusted) { const n = actOf(e.target); if (n) { if (firstTouch) firstTouch(); fire(n, null); } }
  }, true);
  addEventListener('blur', () => { cancel(); fingers.clear(); multi = false; penId = null; quietUntil = 0; });
}
