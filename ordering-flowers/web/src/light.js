// The light of the shop: one sun through the window, plus three soft light groups that can be mixed
// (bounced sun, sky through the window, shop front). All materials of the lesson take their light from here.
import * as THREE from 'three';

export const B2T = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1); // Blender Z-up -> three Y-up
export const LOBES = 256;                                                                     // directions of a light probe

const GA = Math.PI * (3 - Math.sqrt(5));
export const lobeDir = (i, n = LOBES) => { const z = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - z * z); return [r * Math.cos(i * GA), r * Math.sin(i * GA), z]; };

export function sh9(x, y, z, o) {
  o[0] = .282095; o[1] = .488603 * y; o[2] = .488603 * z; o[3] = .488603 * x; o[4] = 1.092548 * x * y; o[5] = 1.092548 * y * z;
  o[6] = .315392 * (3 * z * z - 1); o[7] = 1.092548 * x * z; o[8] = .546274 * (x * x - y * y); return o;
}

/* GLSL shared by every material ------------------------------------------------------------------ */
const GLSL_LIGHT = /* glsl */`
uniform vec4 uPane[8];        // window panes: x0,z0,x1,z1 (Blender axes)
uniform vec3 uGobo;           // plane y, tan(sun radius), amount
uniform vec3 uSunB;           // direction to the sun, Blender axes
uniform vec3 uShE[9];         // soft light around the active flower, SH L2, already convolved with the cosine
varying vec3 vWPos;
float windowSun(vec3 w) {     // how much of the sun disc is seen through the glazing bars
  vec3 p = vec3(w.x, -w.z, w.y);
  float t = (uGobo.x - p.y) / uSunB.y;
  vec2 h = p.xz + uSunB.xz * t;
  float r = max(t * uGobo.y, .0012), s = 0.;
  for (int i = 0; i < 8; i++) {
    vec4 q = uPane[i];
    vec2 a = smoothstep(q.xy - r, q.xy + r, h) * (1. - smoothstep(q.zw - r, q.zw + r, h));
    s += a.x * a.y;
  }
  return mix(1., min(s, 1.), uGobo.z);
}
vec3 softLight(vec3 nView) {  // irradiance / pi for a world normal
  vec3 n = inverseTransformDirection(nView, viewMatrix); float x = n.x, y = -n.z, z = n.y;
  return max(vec3(0.), uShE[0] + uShE[1]*y + uShE[2]*z + uShE[3]*x + uShE[4]*(x*y) + uShE[5]*(y*z) + uShE[6]*(3.*z*z-1.) + uShE[7]*(x*z) + uShE[8]*(x*x-y*y));
}
`;

// Percentage-closer soft shadows on the raw depth map. shadowRadius carries depthRange*tan(sun radius)/frustumWidth.
const PCSS = /* glsl */`
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec2 vogel(int i, int n, float phi){ float r = sqrt((float(i)+.5)/float(n)), a = float(i)*2.399963229728653 + phi; return vec2(cos(a), sin(a))*r; }
float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias;
  if (c.x <= 0. || c.x >= 1. || c.y <= 0. || c.y >= 1. || c.z >= 1.) return 1.;
  // receiver plane: compare every tap against the tilted surface, not against a flat one
  vec3 dx = dFdx(c), dy = dFdy(c); float det = dx.x * dy.y - dx.y * dy.x; vec2 gr = abs(det) < 1e-12 ? vec2(0.) : vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det;
  gr = clamp(gr, -6., 6.);
  float phi = ign(gl_FragCoord.xy) * 6.2831853, texel = 1. / shadowMapSize.x;
  float search = max(shadowRadius * .35, 3. * texel), zb = 0., nb = 0.;
  for (int i = 0; i < 10; i++) { vec2 o = vogel(i, 10, phi) * search; float d = textureLod(shadowMap, c.xy + o, 0.).r; if (d < c.z + dot(gr, o) - texel * .8) { zb += d; nb += 1.; } }
  if (nb < .5) return 1.;
  float pen = clamp((c.z - zb / nb) * shadowRadius, 1.3 * texel, search * 1.5), s = 0.;
  for (int i = 0; i < SHADOW_TAPS; i++) {
    vec2 o = vogel(i, SHADOW_TAPS, phi) * pen, u = (c.xy + o) * shadowMapSize - .5, f = fract(u); ivec2 q = ivec2(u);
    vec4 d = vec4(texelFetch(shadowMap, q, 0).r, texelFetch(shadowMap, q + ivec2(1,0), 0).r, texelFetch(shadowMap, q + ivec2(0,1), 0).r, texelFetch(shadowMap, q + ivec2(1,1), 0).r);
    d = step(vec4(c.z + dot(gr, o) - texel * .8), d); s += mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y);
  }
  return mix(1., s / float(SHADOW_TAPS), shadowIntensity);
}
`;
{ // replace three's hard "basic" lookup by ours, once, for all materials
  const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment';
  if (!C[k].includes('vogel(')) {
    const a = C[k].lastIndexOf('float getShadow( sampler2D shadowMap'), e = 'return mix( 1.0, shadow, shadowIntensity );', b = C[k].indexOf('}', C[k].indexOf(e, a)) + 1;
    if (a < 0 || b < 1 || !C[k].slice(a, b).includes('step( shadowCoord.z, depth )')) throw new Error('three shadow chunk changed');
    C[k] = C[k].slice(0, a) + '\n#ifndef SHADOW_TAPS\n#define SHADOW_TAPS 14\n#endif\n' + PCSS + C[k].slice(b);
  }
}

export class ShopLight {
  /** probes: {name: Float32Array(LOBES*3)} radiance of each light group on the fibonacci lobes (Blender axes) */
  constructor({ sunDir = [.78, -.46, -.42], panes, planeY = .62, sunIrradiance = 6, sunColor = [1, .86, .68], angle = 1.6, probes = {}, frustum = .5 }) {
    const n = Math.hypot(...sunDir); this.sunB = new THREE.Vector3(-sunDir[0] / n, -sunDir[1] / n, -sunDir[2] / n);
    this.probes = probes; this.mix = { sun: 1, sky: 1, front: 1 };
    this.radiance = new Float32Array(LOBES * 3); this.sunColor = sunColor; this.sunIrradiance = sunIrradiance;
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 1);
    L.castShadow = true; const s = L.shadow, c = s.camera; s.mapSize.set(2048, 2048);
    c.left = c.bottom = -frustum / 2; c.right = c.top = frustum / 2; c.near = .1; c.far = 1.7; this.frustum = frustum;
    s.bias = -.0001; s.normalBias = .0005; s.radius = (c.far - c.near) * Math.tan(angle / 2 * Math.PI / 180) / frustum;
    this.uniforms = {
      uPane: { value: panes.map(p => new THREE.Vector4(...p)) }, uGobo: { value: new THREE.Vector3(planeY, Math.tan(angle / 2 * Math.PI / 180), 1) },
      uSunB: { value: this.sunB }, uShE: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
    };
    this.version = 0;
  }
  /** point the shadow camera at the active flower (three coordinates) */
  focus(p) {
    const d = new THREE.Vector3(this.sunB.x, this.sunB.z, -this.sunB.y);
    this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(d, .9); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld(); this.focusPoint = p.clone();
  }
  gobo(p) { // same as windowSun(), for a point in three coordinates
    const g = this.uniforms.uGobo.value, b = [p.x, -p.z, p.y], t = (g.x - b[1]) / this.sunB.y, hx = b[0] + this.sunB.x * t, hz = b[2] + this.sunB.z * t, r = Math.max(t * g.y, .0012);
    const S = THREE.MathUtils.smoothstep; let s = 0;
    for (const q of this.uniforms.uPane.value) s += S(hx, q.x - r, q.x + r) * S(hz, q.y - r, q.y + r) * (1 - S(hx, q.z - r, q.z + r)) * (1 - S(hz, q.w - r, q.w + r));
    return 1 + (Math.min(s, 1) - 1) * g.z;
  }
  set(mix = {}) {
    Object.assign(this.mix, mix); const R = this.radiance; R.fill(0);
    for (const k in this.probes) { const w = this.mix[k] ?? 1, c = Array.isArray(w) ? w : [w, w, w], P = this.probes[k]; for (let i = 0; i < R.length; i++) R[i] += P[i] * c[i % 3]; }
    const m = this.mix.sun, sc = Array.isArray(m) ? m : [m, m, m];
    this.sun.color.setRGB(...this.sunColor.map((v, i) => v * sc[i])); this.sun.intensity = this.sunIrradiance;
    const E = this.project(null), A = [1, 2 / 3, 2 / 3, 2 / 3, .25, .25, .25, .25, .25], K = [.282095, .488603, .488603, .488603, 1.092548, 1.092548, .315392, 1.092548, .546274];
    for (let i = 0; i < 9; i++) this.uniforms.uShE.value[i].set(E[i * 3], E[i * 3 + 1], E[i * 3 + 2]).multiplyScalar(A[i] * K[i]);
    this.version++;
  }
  /** SH of the soft light in the frame of a bloom. rot: Matrix3 world(Blender) -> bloom frame, or null */
  project(rot, out = new Float32Array(27)) {
    out.fill(0); const o = new Float32Array(9), v = new THREE.Vector3(), w = 4 * Math.PI / LOBES, R = this.radiance;
    for (let i = 0; i < LOBES; i++) {
      v.set(...lobeDir(i)); if (rot) v.applyMatrix3(rot); sh9(v.x, v.y, v.z, o);
      for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) out[k * 3 + c] += R[i * 3 + c] * o[k] * w;
    }
    return out;
  }
  projectSun(rot, amount, out = new Float32Array(27)) {
    const v = this.sunB.clone(); if (rot) v.applyMatrix3(rot); const o = sh9(v.x, v.y, v.z, new Float32Array(9)), c = this.sun.color, s = this.sun.intensity * amount;
    // clamp the ringing a little: windowed SH
    const win = [1, .92, .92, .92, .7, .7, .7, .7, .7];
    for (let k = 0; k < 9; k++) { out[k * 3] = o[k] * c.r * s * win[k]; out[k * 3 + 1] = o[k] * c.g * s * win[k]; out[k * 3 + 2] = o[k] * c.b * s * win[k]; } return out;
  }

  /** Give a MeshPhysicalMaterial the light of the shop.
   *  kind 'static': lightmaps lmSun, lmSky, lmFront (uv1). kind 'plant': SH light * vertex AO + light shining through.
   *  hooks: extra shader edits by the caller (petals). */
  apply(mat, { kind = 'plant', lightmaps = null, tau = null, hook = null, key = kind } = {}) {
    const U = this.uniforms, self = this;
    if (kind === 'static') { mat.userData.lm = { uLmSun: { value: lightmaps.sun }, uLmSky: { value: lightmaps.sky }, uLmFront: { value: lightmaps.front }, uLmMix: { value: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)] } }; }
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, mat.userData.lm || {}, mat.userData.uniforms || {});
      const v = x => { const c = THREE.ShaderChunk[x]; if (!c) throw new Error(x); return c; };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;' + (kind === 'static' ? '\nattribute vec2 uv1; varying vec2 vLm;' : '') + (kind === 'plant' ? '\nattribute vec3 aAO; varying float vAO;' : ''))
        .replace('#include <fog_vertex>', 'vWPos = (modelMatrix * vec4(transformed, 1.)).xyz;' + (kind === 'static' ? ' vLm = uv1;' : '') + (kind === 'plant' ? ' vAO = aAO.x;' : ''));
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_LIGHT +
        (kind === 'static' ? 'uniform sampler2D uLmSun, uLmSky, uLmFront; uniform vec3 uLmMix[3]; varying vec2 vLm;' : '') + (kind === 'plant' ? 'varying float vAO; uniform vec3 uTau;' : ''));
      // sun: window shadow for everybody, transmitted sun for thin things
      let lb = v('lights_fragment_begin').replace(/(getDirectionalLightInfo\( directionalLight, directLight \);)/, '$1\n directLight.color *= windowSun(vWPos);\n vec3 sunFree = directLight.color;');
      const through = kind === 'static' ? '' : `
        { vec3 sunT = directLight.color; float bl = max(0., dot(-geometryNormal, directLight.direction));
          reflectedLight.directDiffuse += sunT * bl * tauT * RECIPROCAL_PI; }`;
      const at = lb.indexOf('RE_Direct(', lb.indexOf('DirectionalLight directionalLight;')), end = lb.indexOf(');', at) + 2;
      lb = lb.slice(0, end) + through + lb.slice(end);
      const soft = kind === 'static' ? 'irradiance = PI * (texture2D(uLmSun, vLm).rgb*uLmMix[0] + texture2D(uLmSky, vLm).rgb*uLmMix[1] + texture2D(uLmFront, vLm).rgb*uLmMix[2]); float occ = clamp(dot(irradiance, vec3(.33)) / 2., .2, 1.);'
        : kind === 'plant' ? 'float occ = vAO; irradiance = PI * softLight(geometryNormal) * occ; reflectedLight.indirectDiffuse += softLight(-geometryNormal) * occ * tauT;' : 'PETAL_SOFT';
      lb = lb.replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = vec3(0.);\n' + soft);
      const lm = v('lights_fragment_maps').replace('irradiance += getIBLIrradiance( geometryNormal );', '');
      if (kind === 'plant') f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n vec3 tauT = uTau;');
      f = f.replace('#include <lights_fragment_begin>', lb).replace('#include <lights_fragment_maps>', lm)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float so = computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), occ, material.roughness); reflectedLight.indirectSpecular *= so;\n#ifdef USE_CLEARCOAT\n clearcoatSpecularIndirect *= so;\n#endif\n }');
      s.fragmentShader = f; if (kind === 'plant') s.uniforms.uTau = mat.userData.tau ||= { value: new THREE.Vector3(...(tau || [0, 0, 0])) };
      if (hook) hook(s, self);
    };
    mat.customProgramCacheKey = () => 'shop-' + key; return mat;
  }
}
