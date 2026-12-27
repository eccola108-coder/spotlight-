// Test page for post.js + camera.js: boxes at several distances, a very bright "window" with bars, AgX patches.
import * as THREE from 'three';
import { createStage } from '../src/stage.js';
import { createCameraRig } from '../src/camera.js';
import { createAssets } from '../src/assets.js';
import { createUI } from '../src/ui.js';

const ui = createUI(document.getElementById('app'), 'test'); ui.veil(false);
window.__test = { ready: (async () => {
  const assets = createAssets(), stage = createStage({ canvas: ui.canvas, agx: await assets.buffer('agx.bin') }), { scene } = stage; assets.init(stage.renderer); stage.quality.set(0);
  const rig = createCameraRig(stage), boxes = new THREE.Group(), patches = new THREE.Group(); scene.add(boxes, patches); scene.background = new THREE.Color(.55, .5, .42);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#333'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if (i + j & 1) g.fillRect(i * 16, j * 16, 16, 16);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const box = (x, y, z, s, color, lum = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...[].concat(s, s, s).slice(0, 3)), new THREE.MeshStandardMaterial({ color, map, roughness: .8 })); if (lum !== 1) m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(lum) }); m.position.set(x, y, z); m.rotation.y = lum === 1 ? .5 : 0; m.castShadow = m.receiveShadow = lum === 1; boxes.add(m); return m; };
  box(0, .05, 0, .1, 0xd9a7a6); box(-.075, .05, .42, .06, 0x8FA088); box(.14, .05, -.35, .1, 0xC9A45C); box(-.22, .06, -.8, .12, 0xB5302A); box(.4, .1, -1.4, .2, 0x7088b0);
  const w = [-.02, .42, -1.9]; box(...w, [.8, .5, .01], 0xffffff, 14); for (const x of [-.42, -.02, .38]) box(w[0] + .02 + x, w[1], w[2] + .03, [.025, .54, .02], 0x6b5a48, .3); const bar = box(w[0], w[1], w[2] + .03, [.86, .02, .02], 0x6b5a48, .3); bar.rotation.z = .06;
  for (let i = 0; i < 5; i++) box(-.5 + i * .06, .25 + (i % 2) * .05, -1.6, .006, 0xffe2b0, 30);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xB98A56 })); floor.receiveShadow = true; boxes.add(floor);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.5); sun.position.set(-1, 1.6, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: .1, far: 5 }); boxes.add(sun, new THREE.HemisphereLight(0xffffff, 0xc0a080, 1.4));
  const V = { base: { pos: [0, .2, 1], target: [0, .07, 0], focalLengthMm: 70, fstop: 2.8, focusDistance: .955 }, side: { pos: [.9, .5, .5], target: [0, .05, -.2], focalLengthMm: 50, fstop: 4, offsetX: .15 }, window: { pos: [0, .3, 1], target: [0, .4, -1.9], focalLengthMm: 110 } };
  rig.jump(V.base); await stage.compile();
  Object.assign(window.__test, { THREE, stage, rig, V, assets,
    patches(cols, n) { boxes.visible = false; scene.background = null; patches.clear(); const cam = stage.camera; cam.position.set(0, 0, 1); cam.quaternion.identity(); cam.clearViewOffset(); cam.fov = 53.13010235; cam.aspect = stage.size.width / stage.size.height; cam.updateProjectionMatrix(); stage.post.setLens({ fstop: 0 });
      cols.forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1 / n, 1 / n), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) })); m.position.set((i % n + .5) / n - .5, (Math.floor(i / n) + .5) / n - .5, 0); patches.add(m); }); },
    // mean colour of every patch as drawn (dither averaged)
    read(n) { stage.renderNow(); const gl = stage.renderer.getContext(), H = gl.drawingBufferHeight, x0 = (gl.drawingBufferWidth - H) / 2, k = 16, out = []; const b = new Uint8Array(k * k * 4);
      for (let i = 0; i < n * n; i++) { gl.readPixels(Math.round(x0 + (i % n + .5) / n * H - k / 2), Math.round((Math.floor(i / n) + .5) / n * H - k / 2), k, k, gl.RGBA, gl.UNSIGNED_BYTE, b); const s = [0, 0, 0]; for (let j = 0; j < b.length; j++) if (j % 4 < 3) s[j % 4] += b[j]; out.push(s.map(v => v / k / k)); } return out; },
  });
  return true;
})() };
window.__test.ready.catch(e => console.error(e));
