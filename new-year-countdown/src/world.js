/* The whole town: which place is on the screen, how the camera gets from one to another, the clock between the tasks. */
import { WebGLRenderTarget, PerspectiveCamera } from 'three';
import { createEngine, V3, pause } from './engine.js';
import { createTower, TOWER } from './tower3d.js';
import { createSquare } from './square3d.js';
import { createShop } from './shop3d.js';
import { createMonths } from './months3d.js';
import { createRoom } from './room3d.js';
import { createSanta } from './santa3d.js';
import { createFeast } from './feast3d.js';
import { createYard } from './yard3d.js';
import { createPorch } from './porch3d.js';
import { createGlobe } from './globe3d.js';
import { createPark } from './park3d.js';

export async function createWorld(canvas, A, progress, first) {
  const E = await createEngine(canvas, A, progress), make = { 1: createSquare, 2: createShop, 3: createMonths, 4: createRoom, 5: createPark, 6: createSanta, 7: createFeast, 8: createYard, 9: createPorch, 10: createGlobe }, sets = {}, wait = {}; let cur = null, stepCb = null;
  const tower = await createTower(E, p => progress(.12 + .10 * p));
  function load(n, step = async () => { await pause(); }) { return wait[n] ||= make[n](E, step).then(s => { s.n = n; s.steps((...a) => stepCb?.(...a)); return sets[n] = s; }); }
  function on(n) { cur = sets[n]; cur.scene.add(tower.root); tower.lift(cur.lift || 0); E.show(cur); E.U.uBulb.value = 1; E.U.uDim.value = 0; }
  await load(first, p => progress(.22 + .56 * p)); on(first);
  const warm = async n => { const s = sets[n], old = cur; on(n); const p = E.R.compileAsync ? E.R.compileAsync(s.scene, E.cam) : Promise.resolve(E.R.compile(s.scene, E.cam)); if (old) back(old); await p; };
  const back = s => on(s.n), at = k => cur.views[k] || cur.views.house, tiny = new WebGLRenderTarget(16, 16), far = new PerspectiveCamera(80, 1, 1, 200), W = {
    E, tower, sets, get set() { return cur; }, get cam() { return E.cam; }, get R() { return E.R; }, get level() { return E.level; }, get view() { return E.view; }, get flying() { return E.flying; }, fix: E.fix, quality: E.quality, resize: E.resize, watch: E.watch, slow: E.slow, screen: E.screen,
    frame(dt, real) { tower.live(); E.frame(dt, real); }, steps(f) { stepCb = f; }, lost: f => canvas.addEventListener('webglcontextlost', f),
    has: n => !!sets[n], warm, touched: -1e4,
    /* everything is drawn once before it is needed, so nothing stops later */
    async prepare(n) { const s = sets[n], old = cur; on(n); s.showAll(true); E.goto(s.views.wide, 0); E.U.uRaw.value = 0; await warm(n); on(n); E.frame(0); s.showAll(false); if (old && old !== s) back(old); },
    /* the other place is unpacked in quiet moments */
    async later(n) { if (sets[n]) return; const quiet = async () => { const t = performance.now(); do await new Promise(r => setTimeout(r, 60)); while (E.flying || performance.now() - W.touched < 700 && performance.now() - t < 2500); E.calm(1); };     // never under a hand that writes or taps
      await load(n, quiet); const s = sets[n], old = cur; on(n); s.showAll(true); const p = E.R.compileAsync ? E.R.compileAsync(s.scene, E.cam) : 0; back(old); await p; await quiet(); E.set.scene.updateMatrixWorld(true);
      // drawn once from far away into a tiny picture: nothing has to be sent to the graphics card later
      const now = cur; on(n); s.live?.(0); s.before?.(0); s.scene.updateMatrixWorld(true); far.position.set(0, 14, 34); far.lookAt(0, 1, -4); far.updateMatrixWorld(); E.R.setRenderTarget(tiny); E.R.render(s.scene, far); E.R.setRenderTarget(null); s.showAll(false); back(now); E.calm(1.5); },
    async ready(n, step) { if (!sets[n]) { await load(n, step); await W.warm(n); } },
    goto(k, dur, inset, o) { if (k === 'wide' || k === 'final') cur.wide(); return E.goto(k === 'tower' ? TOWER : at(k), dur, inset, o); },
    place(k, solved) { cur.place(k, solved); }, mine(o) { E.mine = o; }, pick: k => cur.pick(k), travel: (k, inset, done) => cur.travel(k, inset, done), happy: f => cur.happy(f), no: () => cur.no(), clearHappy: () => cur.clearHappy(), gaze: (x, y) => cur.gaze(x, y), show: i => cur.show(i), hide: f => cur.hide(f), wake: n => cur.wake(n), boxes: () => cur.boxes(), days: () => cur.days?.(),
    /* task 3, the windows of the house: light(i, on), all(on), focus(i) = fly to a window, focus(-1) = back to the whole house */
    light: (i, v) => cur.light(i, v), all: v => cur.all(v), 
    focus(i, inset) { const f = E.flight, n = E.inset, p = cur.focus(i, inset); return inset && E.flight === f && (f || n.bottom !== inset.bottom || n.top !== inset.top) ? E.goto(E.target, 1.0, inset) : p; },      // already there, but the card has another height now
    async clock(inset) { await E.goto(TOWER, 2.0, inset, { rise: .6 }); },
    /* from anywhere to a place in a task: up to the tower, there the scene changes, and down again; then = what to do as soon as the place is set */
    async cross(n, k, solved, inset, then) { const same = cur === sets[n], up = E.target === TOWER; if (!same && !up) await E.goto(TOWER, 1.5, inset, { rise: .6 }); if (!same) on(n); cur.place(k, solved); then?.(); await E.goto(at(k), same && !up ? 1.8 : 2.0, inset, { rise: same && !up ? 0 : .6 }); },
    use(n) { on(n); }, setTime(t) { E.T = t; }
  };
  return W;
}
