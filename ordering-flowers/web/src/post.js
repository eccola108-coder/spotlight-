// Compact post chain: scene (half float, MSAA 4, depth) -> AO -> depth of field -> composite -> bloom -> AgX -> screen.
//   post.settings   exposure (stops, as in Blender), contrast, saturation, bloom, ao {strength, radius}, edge
//   post.setLens()  called by the camera rig every frame; fstop 0 = everything sharp
//   post.limits     set by the quality ladder: {dof: 0|1|2, ao: bool}
import * as THREE from 'three';
import * as SH from './shaders/post.glsl.js';

const HALF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
const NEAREST = { ...HALF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
const DOF_SAMPLES = [0, 24, 56], MAX_COC = 0.036;       // largest blur radius, part of the picture height
const BLOOM_LEVELS = 5;

export function createPost(renderer, agxBuffer) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad); quadScene.matrixWorldAutoUpdate = false;
  const quadCam = new THREE.Camera();

  const lut = new THREE.Data3DTexture(new Uint32Array(agxBuffer), 57, 57, 57);
  Object.assign(lut, { format: THREE.RedIntegerFormat, type: THREE.UnsignedIntType, internalFormat: 'R32UI', unpackAlignment: 4, needsUpdate: true });

  const materials = [];
  const mat = (fragmentShader, uniforms, defines = {}) => {
    const u = {}; for (const k in uniforms) u[k] = { value: uniforms[k] };
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      vertexShader: 'precision highp float; precision highp int;' + SH.VERT, fragmentShader: 'precision highp float; precision highp int; precision highp sampler2D;' + fragmentShader });
    materials.push(m); return m;
  };
  const depthU = () => ({ tDepth: null, uNearFar: new THREE.Vector2() }), aoU = () => ({ tAO: null, uAO: 0 }), lensU = () => ({ uLens: new THREE.Vector3() });
  const M = {
    ao: mat(SH.AO, { ...depthU(), uTan: new THREE.Vector2(), uRadius: .05 }), aoBlur: mat(SH.AO_BLUR, { tMap: null }),
    pre: mat(SH.DOF_PRE, { ...depthU(), ...lensU(), ...aoU(), tColor: null }),
    tile: mat(SH.DOF_TILE, { tMap: null, uTile: 8 }), dilate: mat(SH.DOF_DILATE, { tMap: null }),
    soften: mat(SH.DOF_SOFTEN, { tMap: null, uRing: .1 }),
    gather1: mat(SH.DOF_GATHER, { tMap: null, tTiles: null, uTile: 8 }, { SAMPLES: DOF_SAMPLES[1] }),
    gather2: mat(SH.DOF_GATHER, { tMap: null, tTiles: null, uTile: 8 }, { SAMPLES: DOF_SAMPLES[2] }),
    fill: mat(SH.DOF_FILL, { tMap: null, tFar: null, tNear: null, tTiles: null, uTile: 8, uRing: .2 }),
    compose: mat(SH.COMPOSE, { ...depthU(), ...lensU(), ...aoU(), tColor: null, tFar: null, tNear: null, uDof: false }),
    down: mat(SH.BLOOM_DOWN, { tMap: null, uThreshold: 0 }), up: mat(SH.BLOOM_UP, { tMap: null, tAdd: null, uMix: .5 }),
    final: mat(SH.FINAL, { tMap: null, tBloom: null, tAgx: lut, uLook: new THREE.Vector2(1, 1), uExposure: 1, uBloom: 0, uEdge: .3 }),
  };

  let W = 2, H = 2, RT = {}, tileSize = 8, dofAmount = 1;
  const lens = { focalLength: .05, focus: 1, fstop: 0, sensorHeight: .027 };
  const settings = { exposure: 0, contrast: 1, saturation: 1, bloom: .05, bloomThreshold: 1.2, ao: { strength: 0, radius: .05 }, edge: .3 };
  const limits = { dof: 2, ao: true };

  const target = (name, w, h, opt = HALF) => RT[name] ??= new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), opt);
  function sceneTarget() {
    return RT.scene ??= (() => {
      const depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
      return new THREE.WebGLRenderTarget(W, H, { ...HALF, samples: 4, depthBuffer: true, depthTexture });
    })();
  }
  const free = names => { for (const n of names) if (RT[n]) { RT[n].depthTexture?.dispose(); RT[n].dispose(); delete RT[n]; } };

  function pass(m, rt, values) {
    for (const k in values) m.uniforms[k].value = values[k];
    quad.material = m; renderer.setRenderTarget(rt); renderer.render(quadScene, quadCam);
  }

  // coc radius in half-res pixels = scale * (z - focus) / z   (thin lens, sensor size in metres)
  function lensVector(out) {
    const f = lens.focalLength, s = Math.max(lens.focus, f * 1.01);
    const diameter = f * f / (lens.fstop * (s - f));
    return out.set(diameter / lens.sensorHeight * H * .25 * dofAmount, s, MAX_COC * H * .5);
  }
  const dofLevel = () => lens.fstop > 0 && dofAmount > .01 ? (limits.dof || (dofAmount < .99 ? 1 : 0)) : 0;

  function render(scene, camera) {
    const src = sceneTarget(), hw = Math.ceil(W / 2), hh = Math.ceil(H / 2), depth = src.depthTexture;
    renderer.setRenderTarget(src); renderer.render(scene, camera);
    const sceneInfo = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };

    const useAO = limits.ao && settings.ao.strength > 0, level = dofLevel();
    for (const m of [M.ao, M.pre, M.compose]) { m.uniforms.tDepth.value = depth; m.uniforms.uNearFar.value.set(camera.near, camera.far); }
    if (useAO) {
      const t = Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2);
      M.ao.uniforms.uTan.value.set(t * camera.aspect, t);
      pass(M.ao, target('ao', hw, hh, NEAREST), { uRadius: settings.ao.radius });
      pass(M.aoBlur, target('aoBlur', hw, hh, NEAREST), { tMap: RT.ao.texture });
    }
    const ao = { tAO: useAO ? RT.aoBlur.texture : null, uAO: useAO ? settings.ao.strength : 0 };
    if (level) {
      lensVector(M.pre.uniforms.uLens.value); M.compose.uniforms.uLens.value.copy(M.pre.uniforms.uLens.value);
      tileSize = Math.max(4, Math.ceil(MAX_COC * H * .5 / 3));
      const tw = Math.ceil(hw / tileSize), th = Math.ceil(hh / tileSize), two = { ...HALF, count: 2 };
      pass(M.pre, target('pre', hw, hh, NEAREST), { tColor: src.texture, ...ao });
      pass(M.tile, target('tile', tw, th, NEAREST), { tMap: RT.pre.texture, uTile: tileSize });
      pass(M.dilate, target('tiles', tw, th), { tMap: RT.tile.texture });
      const spacing = 1 / Math.sqrt(DOF_SAMPLES[level]);
      pass(M.soften, target('soft', hw, hh, NEAREST), { tMap: RT.pre.texture, uRing: spacing * 1.6 });
      const t = { tMap: RT.soft.texture, tTiles: RT.tiles.texture, uTile: tileSize };
      pass(M['gather' + level], target('gather', hw, hh, two), t);
      pass(M.fill, target('fill', hw, hh, two), { ...t, tFar: RT.gather.textures[0], tNear: RT.gather.textures[1], uRing: spacing * 1.6 });
    }
    let hdr = src;
    if (useAO || level) {
      hdr = target('hdr', W, H);
      pass(M.compose, hdr, { tColor: src.texture, ...ao, uDof: !!level, tFar: level ? RT.fill.textures[0] : null, tNear: level ? RT.fill.textures[1] : null });
    }
    const bloom = settings.bloom > 0;
    if (bloom) {
      let from = hdr.texture;
      for (let i = 0; i < BLOOM_LEVELS; i++) {
        const rt = target('down' + i, W >> i + 2, H >> i + 2);
        pass(M.down, rt, { tMap: from, uThreshold: i ? 0 : settings.bloomThreshold / 2 ** settings.exposure }); from = rt.texture;
      }
      for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
        const rt = target('up' + i, W >> i + 2, H >> i + 2);
        pass(M.up, rt, { tMap: from, tAdd: RT['down' + i].texture, uMix: .55 }); from = rt.texture;
      }
    }
    M.final.uniforms.uLook.value.set(settings.contrast, settings.saturation);
    pass(M.final, null, { tMap: hdr.texture, tBloom: bloom ? RT.up0.texture : null, uBloom: settings.bloom, uExposure: 2 ** settings.exposure, uEdge: settings.edge });
    return sceneInfo;
  }

  return {
    settings, limits, render, sceneTarget,
    setSize(w, h) { if (w !== W || h !== H) { W = w; H = h; free(Object.keys(RT)); } },
    setLens(l) { Object.assign(lens, l); },
    // blur fades in and out when the quality ladder switches it, instead of jumping
    update(dt) {
      const goal = limits.dof ? 1 : 0, was = dofAmount;
      dofAmount += Math.sign(goal - dofAmount) * Math.min(Math.abs(goal - dofAmount), dt / .5);
      if (was && !dofAmount) free(['pre', 'soft', 'tile', 'tiles', 'gather', 'fill']);
      return lens.fstop > 0 && dofAmount !== goal;
    },
    snapDof() { dofAmount = limits.dof ? 1 : 0; },
    compile() { for (const m of materials) { quad.material = m; renderer.compile(quadScene, quadCam); } },
    memory() {
      let b = 57 ** 3 * 4;
      for (const n in RT) { const r = RT[n], px = r.width * r.height * 8 * r.textures.length; b += px + (r.depthTexture ? r.width * r.height * 4 : 0) + (r.samples ? r.samples * r.width * r.height * 12 : 0); }
      return b;
    },
    dispose() { free(Object.keys(RT)); lut.dispose(); tri.dispose(); materials.forEach(m => m.dispose()); },
  };
}
