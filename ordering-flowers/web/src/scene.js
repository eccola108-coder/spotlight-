// The shop: table, walls, window with baked soft light; the sun and its window shadow are live.
import * as THREE from 'three';
import { ShopLight } from './light.js';
import views from '../views.json';

/** equirect RGBE bytes (probes.py) mixed with the present weights -> half-float texture for reflections */
function mixEnv(bufs, mix, w = 256, h = 128) {
  const out = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat, names = Object.keys(bufs);
  for (let i = 0; i < w * h * 4; i += 4) {
    let r = 0, g = 0, b = 0;
    for (const n of names) { const a = bufs[n], e = a[i + 3]; if (!e) continue; const k = 2 ** (e - 136), m = mix[n], c = Array.isArray(m) ? m : [m, m, m]; r += a[i] * k * c[0]; g += a[i + 1] * k * c[1]; b += a[i + 2] * k * c[2]; }
    out[i] = H(Math.min(r, 6e4)); out[i + 1] = H(Math.min(g, 6e4)); out[i + 2] = H(Math.min(b, 6e4)); out[i + 3] = H(1);
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}

export async function createScene(stage, assets) {
  const { scene, renderer } = stage, S = await assets.json('shop.json'), G = ['sun', 'sky', 'front'], probes = {}, env = {};
  await Promise.all(G.map(async n => { probes[n] = new Float32Array(await assets.buffer(`probe_${n}.lobes`)); env[n] = new Uint8Array(await assets.buffer(`probe_${n}.env`)); }));
  const L = stage.shopLight = new ShopLight({ panes: S.panes, planeY: S.planeY, sunDir: S.sunDir, sunIrradiance: S.sunIrradiance, sunColor: S.sunColor, angle: S.sunAngle, probes });
  scene.background = new THREE.Color(...S.background); scene.add(L.sun, L.sun.target);
  const b = views.bloom.pos; L.focus(new THREE.Vector3(b[0], b[2] - .06, -b[1]));

  const shop = (await assets.gltf('shop.glb')).scene, tex = {};
  const get = async (n, o) => n && (tex[n] ??= await assets.texture(n, o)), mats = {};
  for (const [name, m] of Object.entries(S.materials)) {
    const rep = { wrap: THREE.RepeatWrapping }, M = new THREE.MeshPhysicalMaterial({ map: await get(m.color, { ...rep, srgb: true }), normalMap: await get(m.normal, rep), roughnessMap: await get(m.orm, rep), roughness: m.roughness ?? 1, metalness: 0, specularIntensity: m.specular ?? 1 });
    if (m.tint) M.color.setRGB(...m.tint); if (m.normalScale) M.normalScale.setScalar(m.normalScale);
    const lm = {}; for (const g of G) lm[g] = await get(m.lightmap[g], {}); const range = m.lightmap.range;
    L.apply(M, { kind: 'static', lightmaps: lm, key: 'static' + (range ? 'R' : '') }); M.userData.range = range; M.userData.textures = Object.values(lm); mats[name] = M;
  }
  shop.traverse(o => { if (!o.isMesh) return; const m = S.meshes[o.name] ?? S.meshes[o.parent?.name]; if (!m) { o.visible = false; return; } o.material = mats[m.material]; o.receiveShadow = true; o.castShadow = false; });
  scene.add(shop);

  const pmrem = new THREE.PMREMGenerator(renderer); let target;
  stage.setLight = mix => {
    L.set(mix); for (const M of Object.values(mats)) G.forEach((g, i) => { const w = L.mix[g], c = Array.isArray(w) ? w : [w, w, w], r = M.userData.range?.[g] ?? 1; M.userData.lm.uLmMix.value[i].set(c[0] * r, c[1] * r, c[2] * r); });
    const e = mixEnv(env, L.mix), old = target; target = pmrem.fromEquirectangular(e); scene.environment = target.texture; e.dispose(); old?.dispose(); stage.invalidate({ shadows: true });
  };
  Object.assign(stage.post.settings, S.post); stage.setLight(S.mix); stage.onRestore(() => stage.setLight({}));
}
