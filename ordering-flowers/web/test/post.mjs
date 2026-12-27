// node web/test/post.mjs   - proof pictures of DOF / MSAA / camera, AgX compared with Blender, context loss, KTX2 + meshopt.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs'; import { openPage } from '../tools/browser.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), tmp = '/home/user/of-work/build/viewer_test', shots = '/home/user/of-work/renders/viewer'; fs.mkdirSync(tmp, { recursive: true });
let failed = 0; const say = (ok, name, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };

const ref = path.join(tmp, 'agx_ref.json');
if (!fs.existsSync(ref) || process.argv.includes('--fresh')) execFileSync('nice', ['/home/user/of-work/venv/bin/python', path.join(here, 'agx_blender.py'), ref], { stdio: ['ignore', 'ignore', 'inherit'] });
const html = await build({ entry: path.join(here, 'post-test.js'), assets: path.join(here, 'assets.json'), out: path.join(tmp, 'post_test.html') });
const { page, browser, errors } = await openPage(html);
await page.evaluate(() => window.__test.ready);
const T = (f, a) => page.evaluate(f, a), shot = n => page.screenshot({ path: `${shots}/${n}.png` });
const draw = o => T(o => { const { stage } = window.__test, p = stage.post; Object.assign(p.settings, { ao: { strength: 0, radius: .05 }, edge: .3, bloom: .05 }, o.settings); p.setLens(o.lens ?? {}); stage.renderNow(); }, o);

await T(() => { const { rig, V } = window.__test; rig.jump(V.window); });
await draw({ settings: { edge: 0 } }); await shot('post_1_sharp_msaa_only'); await draw({}); await shot('post_2_sharp_edge_smoothing');
await T(() => { const { rig, V } = window.__test; rig.jump({ ...V.window, fstop: 2.8, focusDistance: 2.87 }); }); await shot('post_2b_window_focus'); await T(() => { const { rig, V } = window.__test; rig.jump(V.base); });
await draw({ lens: { fstop: 2.8 } }); await shot('post_3_dof');
await draw({ lens: { fstop: 2.8, focus: .56 } }); await shot('post_4_dof_near_focus'); await draw({ lens: { fstop: 2.8, focus: .955 }, settings: { ao: { strength: 1, radius: .06 } } }); await shot('post_5_dof_ao');

// camera: smooth start and stop, interruption keeps the speed, 16:9 keeps the height
const path1 = await T(async () => {
  const { rig, V, stage } = window.__test, pos = [], dt = 1 / 60; let frames = []; const add = stage.addUpdater(() => { pos.push(stage.camera.position.toArray()); return rig.moving; });
  const first = rig.moveTo(V.side); await new Promise(r => { const f = () => { pos.length > 12 ? r() : requestAnimationFrame(f); }; f(); }); const cut = pos.length; const second = rig.moveTo(V.base); const a = await first, b = await second; add(); return { pos, cut, a, b, end: stage.camera.position.toArray() };
});
const step = path1.pos.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - path1.pos[i][k]))), top = Math.max(...step);
say(path1.a === false && path1.b === true, 'interrupted move reports false, the new one true');
say(step[0] < top * .15 && step.at(-1) < top * .15, 'soft start and stop', `first ${step[0].toExponential(1)}, top ${top.toExponential(1)}, last ${step.at(-1).toExponential(1)}`);
say(Math.abs(step[path1.cut] - step[path1.cut - 2]) < top * .35, 'no jump in speed at the interruption');
say(Math.hypot(path1.end[0], path1.end[1] - .2, path1.end[2] - 1) < 1e-6, 'arrives exactly');
await T(() => { const { rig, V } = window.__test; rig.jump(V.side); }); await draw({}); await shot('post_6_side_shift');
const shift = await T(() => { const { stage, THREE } = window.__test; stage.camera.updateMatrixWorld(); return new THREE.Vector3(0, .05, -.2).project(stage.camera).toArray(); });
say(Math.abs(shift[0] - .3) < 1e-3 && Math.abs(shift[1]) < 1e-3, 'lens shift .15 puts the target .15 of the width to the right', shift.slice(0, 2).map(v => v.toFixed(4)).join(' '));
for (const [w, h, fov] of [[1366, 768, 30.22], [768, 1024, 51.28]]) {      // 27 mm high, or 36 mm wide (48 mm high), at 50 mm
  await page.setViewportSize({ width: w, height: h }); await page.waitForFunction(w => window.__test.stage.size.width === w, w);
  const f = await T(() => window.__test.stage.camera.fov); say(Math.abs(f - fov) < .02, `field of view at ${w}x${h}`, f.toFixed(2));
}
await page.setViewportSize({ width: 1366, height: 1024 }); await page.waitForFunction(() => window.__test.stage.size.width === 1366 && window.__test.stage.size.height === 1024);

// lost context
const same = await T(async () => {
  const { stage } = window.__test, gl = stage.renderer.getContext(), grab = () => { stage.renderNow(); const b = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4); gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
  const a = grab(), x = gl.getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 200)); stage.renderNow(); x.restoreContext(); await new Promise(r => setTimeout(r, 1500)); const b = grab(); let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d;
});
say(same <= 1, 'the same picture after a lost and restored context', `max difference ${same}`);

// KTX2 (ETC1S, UASTC) + meshopt GLB from inside the file
const loaded = await T(async () => { const { assets, stage, THREE } = window.__test, out = {}; for (const n of assets.names.filter(n => n.endsWith('.ktx2'))) { const t = await assets.texture(n, { srgb: true }); stage.renderer.initTexture(t); out[n] = [t.image.width, t.mipmaps.length, t.isCompressedTexture === true]; } const g = await assets.gltf('test.glb'); g.scene.traverse(o => { if (o.isMesh) out.glb = [o.geometry.attributes.position.count, o.material.map?.isCompressedTexture === true]; }); return out; });
say(loaded['etc1s.ktx2']?.[0] === 64 && loaded['uastc.ktx2']?.[2] && loaded.glb?.[1], 'KTX2 and meshopt decode offline', JSON.stringify(loaded));

// AgX against Blender
const agx = JSON.parse(fs.readFileSync(ref));
await T(({ c, n }) => { window.__test.stage.post.settings.bloom = 0; window.__test.stage.post.settings.edge = 0; window.__test.patches(c, n); }, { c: agx.colors, n: agx.n });
for (const [look, l] of Object.entries(agx.looks)) {
  const got = await T(({ l, n }) => { Object.assign(window.__test.stage.post.settings, { contrast: l.contrast, saturation: l.saturation }); return window.__test.read(n); }, { l: { contrast: l.contrast, saturation: l.saturation }, n: agx.n });
  let max = 0, sum = 0, at = 0; got.forEach((g, i) => g.forEach((v, k) => { const d = Math.abs(v - l.srgb[i][k]); sum += d; if (d > max) { max = d; at = i; } }));
  say(max < 2, `AgX = Blender, look ${look}`, `max ${max.toFixed(2)}/255, mean ${(sum / got.length / 3).toFixed(3)}; worst ${agx.colors[at].map(v => v.toFixed(3))}: ${got[at].map(v => v.toFixed(1))} / ${l.srgb[at].map(v => v.toFixed(1))}`);
}
await shot('post_7_agx_patches');
// expected during the context test: three's own notices, and it deletes two leftover shaders of the lost context
const bad = errors.filter(e => !/Context (Lost|Restored)|does not belong to this context/.test(e));
say(!bad.length, 'no console errors', [...new Set(bad)].join('\n')); await browser.close(); process.exitCode = failed ? 1 : 0;
