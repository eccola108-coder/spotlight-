// Living petals: every petal is a B-spline sheet (net) read from a texture; one patch per outline is instanced for all petals.
// The CPU blends bloom states and the precomputed soft light; the GPU only evaluates smooth surfaces.
import * as THREE from 'three';

const VS_PARS = /* glsl */`
attribute vec2 aDom; attribute vec2 aLit; attribute float aH;
attribute vec2 aPetal; attribute vec4 aRect;   // petal index, half thickness (m); place of the outline in the atlas
attribute vec3 aTone;
uniform highp sampler2D tNet, tIrr; uniform ivec4 uNet;   // NU, NV, LU, LV
varying vec3 vT, vTone; varying vec4 vIrrA; varying vec3 vIrrB; varying vec2 vTile, vFlat; varying float vSide;
varying vec3 vWPos;
void bsp(float x, float n, out int i, out vec4 w, out vec4 d) {
  float g = clamp(x, 0., 1.) * (n - 3.); i = int(clamp(floor(g), 0., n - 4.)); float f = g - float(i), f2 = f*f, m = 1. - f;
  w = vec4(m*m*m, 3.*f2*f - 6.*f2 + 4., -3.*f2*f + 3.*f2 + 3.*f + 1., f2*f) / 6.;
  d = vec4(-m*m, 3.*f2 - 4.*f, -3.*f2 + 2.*f + 1., f2) * .5;
}
void petal(out vec3 P, out vec3 N, out vec3 T) {
  int iu, iv, p = int(aPetal.x); vec4 wu, du, wv, dv; bsp(aDom.x, float(uNet.x), iu, wu, du); bsp(aDom.y, float(uNet.y), iv, wv, dv);
  P = vec3(0.); vec3 U = vec3(0.), V = vec3(0.);
  for (int j = 0; j < 4; j++) {
    vec3 r = vec3(0.), q = vec3(0.);
    for (int i = 0; i < 4; i++) { vec3 c = texelFetch(tNet, ivec2((iv + j) * uNet.x + iu + i, p), 0).xyz; r += wu[i] * c; q += du[i] * c; }
    P += wv[j] * r; U += wv[j] * q; V += dv[j] * r;
  }
  N = normalize(cross(U, V)); T = normalize(U); P += N * aH * aPetal.y;
}
vec4 lit(int side) {
  vec2 g = aLit * vec2(uNet.zw - 1); ivec2 a = ivec2(min(g, vec2(uNet.zw) - 1.001)); vec2 f = g - vec2(a); int y = int(aPetal.x) * 2 + side;
  #define LX(i,j) texelFetch(tIrr, ivec2((a.y + j) * uNet.z + a.x + i, y), 0)
  return mix(mix(LX(0,0), LX(1,0), f.x), mix(LX(0,1), LX(1,1), f.x), f.y);
}
`;
const FS_PARS = /* glsl */`
uniform sampler2D tFront, tBack, tRelief, tOrm, tDetail; uniform vec4 uLook; // relief, detail, transmission, saturation of folds
uniform vec3 uTauTint, uRefAlb; uniform vec2 uMisc;   // detail repeats per tile, diffuse share
varying vec3 vT, vTone; varying vec4 vIrrA; varying vec3 vIrrB; varying vec2 vTile, vFlat; varying float vSide;
`;

export function petalMaterial(light, maps, opt = {}) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 0, sheen: 1, sheenRoughness: opt.sheenRoughness ?? .45, sheenColor: new THREE.Color(...(opt.sheen ?? [.16, .10, .10])), specularIntensity: opt.specular ?? .55, ior: 1.42 });
  m.userData.uniforms = {
    tNet: { value: null }, tIrr: { value: null }, uNet: { value: new THREE.Vector4() }, tFront: { value: maps.front }, tBack: { value: maps.back }, tRelief: { value: maps.normal }, tOrm: { value: maps.orm }, tDetail: { value: maps.detail },
    uLook: { value: new THREE.Vector4(opt.relief ?? 1, opt.detail ?? .5, opt.transmission ?? 1, opt.fold ?? 1) }, uTauTint: { value: new THREE.Vector3(...(opt.tau ?? [.36, .165, .15])) }, uRefAlb: { value: new THREE.Vector3(...(opt.refAlbedo ?? [.80, .51, .49])) }, uMisc: { value: new THREE.Vector2(opt.detailRepeat ?? 50 / 6, opt.diffuse ?? .82) },
  };
  const hook = s => {
    s.vertexShader = s.vertexShader.replace('varying vec3 vWPos;', VS_PARS)
      .replace('#include <beginnormal_vertex>', 'vec3 pP, pN, pT; petal(pP, pN, pT); vSide = aH >= 0. ? 1. : -1.; vec3 objectNormal = pN * vSide; vT = normalMatrix * pT; vTone = aTone; vTile = aRect.xy + uv * aRect.zw; vFlat = uv; vec4 lf = lit(0), lb = lit(1); vIrrA = vSide > 0. ? lf : lb; vIrrB = vSide > 0. ? lb.rgb : lf.rgb;')
      .replace('#include <begin_vertex>', 'vec3 transformed = pP;');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vWPos;', 'varying vec3 vWPos;' + FS_PARS)
      .replace('#include <map_fragment>', /* glsl */`
        float side = vSide > 0. ? 1. : -1.; vec3 orm = texture2D(tOrm, vTile).rgb;
        vec3 alb = (side > 0. ? texture2D(tFront, vTile).rgb : texture2D(tBack, vTile).rgb) * vTone;
        diffuseColor.rgb = alb * uMisc.y;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = orm.g;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec3 fn = normal * side; vec3 T = normalize(vT - fn * dot(vT, fn)), B = cross(fn, T);
          vec2 r = (texture2D(tRelief, vTile).xy * 2. - 1.) * uLook.x;
          r += (texture2D(tDetail, vFlat * uMisc.x).xy * 2. - 1.) * uLook.y;
          normal = normalize(fn + T * r.x + B * r.y) * side; }`)
      .replace('#include <lights_physical_fragment>', /* glsl */`#include <lights_physical_fragment>
        vec3 tauT = uTauTint * uLook.z * mix(vec3(1.), alb / uRefAlb, .75) * mix(1.25, .45, orm.b);`)
      .replace('PETAL_SOFT', /* glsl */`
        float occ = clamp(vIrrA.a, 0., 1.); vec3 eA = max(vIrrA.rgb, 0.), eB = max(vIrrB, 0.);
        // relief bends the soft light as well
        vec3 g0 = softLight(normalize(vNormal)), g1 = softLight(normal); eA *= clamp(g1 / max(g0, vec3(1e-3)), .5, 1.6);
        eA *= mix(1., orm.r, .8); irradiance = PI * eA; reflectedLight.indirectDiffuse += eB * tauT;`);
  };
  m.userData.textures = Object.values(maps);
  light.apply(m, { kind: 'petal', hook, key: 'petal' });
  const d = m.userData.depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  d.onBeforeCompile = s => { Object.assign(s.uniforms, { tNet: m.userData.uniforms.tNet, uNet: m.userData.uniforms.uNet, tIrr: m.userData.uniforms.tIrr });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS_PARS).replace('#include <begin_vertex>', 'vec3 pP, pN, pT; petal(pP, pN, pT); vec3 transformed = pP;'); };
  d.customProgramCacheKey = () => 'petal-depth';
  return m;
}

/** 2 x 2 atlas, glTF uv (v runs down): variant k in column k%2, row k>>1 */
export const QUADS = [0, 1, 2, 3].map(k => [k % 2 * .5, (k >> 1) * .5, .5, .5]);

const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export class Bloom {
  /** net: {data Float32Array [S,P,NV,NU,3], S,P,NV,NU, variant, tone, half}; tr: {coef Int8 [S,P,2,LV,LU,K], vis Uint8, basis, mean, LU,LV,K}; patches[k]: BufferGeometry */
  constructor(light, net, tr, patches, material, rects = QUADS) {
    Object.assign(this, { light, net, tr, material }); const { P, NV, NU } = net;
    this.pos = new Float32Array(P * NV * NU * 4); this.irr = new Float32Array(P * 2 * tr.LU * tr.LV * 4);
    this.tNet = new THREE.DataTexture(this.pos, NV * NU, P, THREE.RGBAFormat, THREE.FloatType); this.tIrr = new THREE.DataTexture(this.irr, tr.LU * tr.LV, P * 2, THREE.RGBAFormat, THREE.FloatType);
    const u = material.userData.uniforms; u.tNet.value = this.tNet; u.tIrr.value = this.tIrr; u.uNet.value = [NU, NV, tr.LU, tr.LV];
    this.object = new THREE.Group(); this.object.matrixAutoUpdate = true;
    patches.forEach((g, k) => {
      const ids = [...net.variant].map((v, i) => v === k ? i : -1).filter(i => i >= 0); if (!ids.length) return;
      const G = new THREE.InstancedBufferGeometry(); G.index = g.index; for (const a in g.attributes) G.setAttribute(a, g.attributes[a]); G.instanceCount = ids.length;
      const A = new Float32Array(ids.length * 2), T = new Float32Array(ids.length * 3), Q = new Float32Array(ids.length * 4), r = rects[k];
      ids.forEach((p, i) => { A.set([p, net.half], i * 2); T.set(net.tone.subarray(p * 3, p * 3 + 3), i * 3); Q.set(r, i * 4); });
      G.setAttribute('aPetal', new THREE.InstancedBufferAttribute(A, 2)); G.setAttribute('aRect', new THREE.InstancedBufferAttribute(Q, 4)); G.setAttribute('aTone', new THREE.InstancedBufferAttribute(T, 3));
      G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, .03), .07);
      const m = new THREE.Mesh(G, material); m.customDepthMaterial = material.userData.depth; m.castShadow = m.receiveShadow = true; this.object.add(m);
    });
    this.q = -1; this.set(0);
  }
  dispose() { this.tNet.dispose(); this.tIrr.dispose(); this.object.traverse(o => o.geometry?.dispose()); }
  set(q) {
    q = Math.min(1, Math.max(0, q)); if (q === this.q) return false; this.q = q;
    const { S, P, NV, NU, data } = this.net, n = P * NV * NU, g = q * (S - 1), i = Math.min(S - 2, Math.floor(g)), t = g - i, o = k => Math.min(S - 1, Math.max(0, k)) * n * 3;
    // clamped ends: mirrored neighbours
    const a = o(i - 1), b = o(i), c = o(i + 1), d = o(i + 2), e0 = i === 0, e1 = i === S - 2, D = this.pos;
    for (let k = 0, w = 0; k < n * 3; k += 3, w += 4) for (let x = 0; x < 3; x++) { const B = data[b + k + x], C = data[c + k + x]; D[w + x] = cr(e0 ? 2 * B - C : data[a + k + x], B, C, e1 ? 2 * C - B : data[d + k + x], t); }
    this.tNet.needsUpdate = true; this.relight(true); return true;
  }
  relight(force) {
    this.object.updateWorldMatrix(true, false);
    const key = this.light.version + this.object.matrixWorld.elements.slice(0, 12).map(v => v.toFixed(4)).join(); if (!force && key === this.key) return; this.key = key;
    // world (Blender axes) -> bloom frame
    const w = new THREE.Matrix3().setFromMatrix4(this.object.matrixWorld), b2t = new THREE.Matrix3().set(1, 0, 0, 0, 0, 1, 0, -1, 0), rot = w.clone().transpose().multiply(b2t);
    const p = new THREE.Vector3(0, 0, .03).applyMatrix4(this.object.matrixWorld), E = this.light.project(rot), Q = this.light.projectSun(rot, this.light.gobo(p));
    const { coef, vis, basis, mean, LU, LV, K } = this.tr, { S, P } = this.net, m = P * 2 * LU * LV, W = new Float32Array((K + 1) * 3);
    for (let k = 0; k <= K; k++) { const r = k < K ? basis.subarray(k * 36, k * 36 + 36) : mean; for (let c = 0; c < 3; c++) { let s = 0; for (let i = 0; i < 9; i++) s += r[i] * E[i * 3 + c] + r[9 + i * 3 + c] * (E[i * 3 + c] + Q[i * 3 + c]); W[k * 3 + c] = s; } }
    const g = this.q * (S - 1), i0 = Math.min(S - 2, Math.floor(g)), t = g - i0, O = this.irr;
    for (let j = 0; j < m; j++) {
      const a = (i0 * m + j) * K, b = a + m * K; let r = W[K * 3], gg = W[K * 3 + 1], bl = W[K * 3 + 2];
      for (let k = 0; k < K; k++) { const c = (coef[a + k] * (1 - t) + coef[b + k] * t) / 127; r += c * W[k * 3]; gg += c * W[k * 3 + 1]; bl += c * W[k * 3 + 2]; }
      O[j * 4] = r; O[j * 4 + 1] = gg; O[j * 4 + 2] = bl; O[j * 4 + 3] = (vis[i0 * m + j] * (1 - t) + vis[(i0 + 1) * m + j] * t) / 255;
    }
    this.tIrr.needsUpdate = true;
  }
}
