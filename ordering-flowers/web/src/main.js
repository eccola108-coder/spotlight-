import * as THREE from 'three';
import { createStage } from './stage.js';
import { createCameraRig } from './camera.js';
import { createInput } from './input.js';
import { createAssets } from './assets.js';
import { createUI, ICONS } from './ui.js';
import { createScene } from './scene.js';
import { createRose } from './rose.js';
import { VIEWS } from './views.js';

const TITLE = 'Ordering flowers', BLOOM_SECONDS = 2.6;
const query = new URLSearchParams(location.search), test = query.has('test');   // ?test: no automatic quality, no easing of the veil
const ui = createUI(document.getElementById('app'), TITLE);

// what this display can do at best (30 Hz in low-power mode), measured while nothing is drawn
const displayInterval = () => Promise.race([new Promise(res => {
  const t = []; const f = now => { t.push(now); if (t.length < 18) requestAnimationFrame(f); else res(t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b)[8]); }; requestAnimationFrame(f);
}), new Promise(res => setTimeout(res, 900, 1000 / 60))]);

const start = async () => {
  const assets = createAssets(); ui.progress(.1);
  const stage = createStage({ canvas: ui.canvas, agx: await assets.buffer('agx.bin') });
  assets.init(stage.renderer); if (test) stage.quality.set(+query.get('quality') || 0);
  stage.onContext(ok => ui.veil(!ok, ok ? '' : 'One moment…'));
  ui.progress(.3);
  await createScene(stage, assets); ui.progress(.55);
  const rose = await createRose(stage, assets); stage.scene.add(rose.object3d); ui.progress(.8);

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rig = createCameraRig(stage, { reducedMotion: calm.matches }); calm.addEventListener?.('change', () => { rig.reducedMotion = calm.matches; });

  /* rose: eased opening, turning with a little weight */
  let q = 0, qFrom = 0, qTo = 0, qT = 1, yaw = 0, spin = 0, held = false;
  const setBloom = v => { q = qFrom = qTo = THREE.MathUtils.clamp(v, 0, 1); qT = 1; rose.setBloom(q); bloomButton.set(qTo > .5); };
  const openTo = v => { qFrom = q; qTo = v; qT = 0; bloomButton.set(v > .5); if (calm.matches) stage.crossfade(() => setBloom(v)); else stage.invalidate(); };
  const setYaw = v => { yaw = v; rose.setYaw(v); };
  stage.addUpdater(dt => {
    let moving = false;
    if (qT < 1) { qT = Math.min(1, qT + dt / Math.max(.8, BLOOM_SECONDS * Math.abs(qTo - qFrom))); q = qFrom + (qTo - qFrom) * qT * qT * qT * (qT * (qT * 6 - 15) + 10); rose.setBloom(q); moving = true; }
    if (!held && Math.abs(spin) > .01) { setYaw(yaw + spin * dt); spin *= Math.exp(-dt * 3.2); moving = true; } else if (!held) spin = 0;
    return rose.update(dt) || moving;
  });

  /* views */
  let view = 'portrait';
  const goTo = name => { view = name; viewButton.set(name === 'macro'); return rig.moveTo(VIEWS[name]); };

  /* controls */
  const viewButton = ui.toggle(ICONS.macro, ICONS.portrait, 'Closer', 'Back'), bloomButton = ui.toggle(ICONS.open, ICONS.bud, 'Open the rose', 'Close to a bud');
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let lastMove = 0;
  const input = createInput(document.getElementById('app'), {
    penWrites: false,                                      // no ink in this harness yet: the Pencil taps and turns like a finger
    onTap(x, y) { const r = ui.canvas.getBoundingClientRect(); at.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(at, stage.camera); if (rose.raycast(ray.ray)) openTo(qTo > .5 ? 0 : 1); },
    onDrag(dx, dy, phase) {
      const t = performance.now();
      if (phase === 'start') { held = true; spin = 0; lastMove = t; }
      if (phase === 'move') { const a = dx * Math.PI * 1.4 / stage.size.height, s = a / Math.max(.008, (t - lastMove) / 1000); spin = THREE.MathUtils.clamp(spin * .6 + s * .4, -5, 5); lastMove = t; setYaw(yaw + a); }
      if (phase === 'end' || phase === 'cancel') { held = false; if (calm.matches || phase === 'cancel' || t - lastMove > 90) spin = 0; stage.invalidate(); }
    },
  });
  input.button(viewButton.el, () => goTo(view === 'macro' ? 'portrait' : 'macro'));
  input.button(bloomButton.el, () => openTo(qTo > .5 ? 0 : 1));

  rig.jump(VIEWS.portrait);
  await stage.compile(); ui.progress(1);
  Object.assign(window.__test, {
    setBloom, setYaw(r) { spin = 0; setYaw(r); }, setView(name) { if (!VIEWS[name]) throw new Error('no view ' + name); view = name; viewButton.set(name === 'macro'); rig.jump(VIEWS[name]); },
    renderNow() { stage.renderNow(); }, stats: () => stage.stats(), stage, rig, rose, input, assets, goTo, openTo, state: () => ({ view, q, qTo, yaw, moving: rig.moving }),
  });
  stage.invalidate();
  if (!test) stage.quality.baseline(await displayInterval());   // meanwhile the line is seen to arrive
  ui.veil(false);
};

window.__test = {};
window.__test.ready = start().then(() => true, e => { console.error(e); ui.veil(true, 'This page could not start. Please reload it.'); throw e; });
window.__test.ready.catch(() => {});
