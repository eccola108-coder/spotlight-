/* materials.js — turns the plain glTF materials into the runtime look, chosen by NAME.
   upgradeMaterial(mesh, ctx): mesh name LM_* = baked surface; material name decides the rest:
   skin · eye · cornea / tear · lash · brow · teeth · tongue · hair* · cloth_<satin|velvet|knit|cotton|denim|leather|metal|glass|rubber>* · GLOW_* · SKY_* · glass* · leaf* / flower* / petal* · balloon* / latex* · foil* · everything else = physically based, lit live */
import * as T from 'three';
import { COMMON, LIVE_LIGHTS, LM_PARS, LM_LIGHTS, SKIN_PARS, HAIR_PARS, EYE_PARS, CLOTH_PARS, BODIES, PARTS } from './shaders.js';
import { skinLUT, detail, detailSize, white, CURV_MAX } from './textures.js';

/* ---------------------------------------------------------------- shared by every material of one engine */
export function createMaterialContext({ quality } = {}) {
  const q = quality || { shadowTaps: 12, softShadow: true, planar: false };
  return {
    q, cache: new Map(), anisotropy: 4, set: null,
    u: {
      uTime: { value: 0 }, uBody: { value: Array.from({ length: BODIES * PARTS }, () => new T.Vector4(0, -9, 0, 0)) }, uBound: { value: Array.from({ length: BODIES }, () => new T.Vector4(0, 0, 0, 0)) },
      tKeyDepth: { value: white }, uKeyLens: { value: new T.Vector4(1, 10, .12, 2048) }, tSkin: { value: null },
      tMirror: { value: white }, uMirror: { value: new T.Matrix4() }, uMirrorK: { value: new T.Vector4(0, 5, 0, 0) },
    },
  };
}
/** the per-place uniforms of the baked surfaces; sets.js owns the values */
export const lightmapUniforms = () => ({ uLm: { value: new T.Vector4(Math.PI, Math.PI, 0, 1) }, uBoxMin: { value: new T.Vector4() }, uBoxMax: { value: new T.Vector4() }, uProbe: { value: new T.Vector3(0, 1.35, 0) } });

const swap = (src, a, b) => { if (!src.includes(a)) console.warn('[materials] shader text not found:', a.slice(0, 60)); return src.replace(a, () => b); };
const LIGHT_BLOCK = '#include <lights_fragment_begin>\n\t#include <lights_fragment_maps>\n\t#include <lights_fragment_end>';

/** one place that edits three's standard shader */
function patch(mat, key, { uniforms = {}, vPars = '', vMain = '', fPars = '', lights = null, edits = [], after = '', defines = {} }, ctx) {
  const taps = ctx.q.shadowTaps, soft = ctx.q.softShadow; Object.assign(mat.defines ??= {}, defines, { SHADOW_TAPS: taps }); if (soft) mat.defines.SOFT_SHADOW = 1;
  mat.userData.runtime = key; mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, ctx.u, uniforms);
    if (vPars) s.vertexShader = swap(s.vertexShader, '#include <common>', '#include <common>\n' + vPars);
    if (vMain) s.vertexShader = swap(s.vertexShader, 'vViewPosition = - mvPosition.xyz;', 'vViewPosition = - mvPosition.xyz;\n' + vMain);
    let f = swap(s.fragmentShader, '#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + COMMON + fPars);
    if (lights) f = swap(f, LIGHT_BLOCK, lights);
    for (const [a, b] of edits) f = swap(f, a, b);
    if (after) f = swap(f, '#include <dithering_fragment>', '#include <dithering_fragment>\n' + after);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => key + '|' + taps + (soft ? 's' : ''); return mat;
}
const live = (before, shade, spread = 1) => LIVE_LIGHTS.replace('BEFORE_LIGHTS', () => before).replaceAll('SHADOW_SPREAD', spread.toFixed(2)).replace(/SHADE\( L, (sh|1\.) \)/g, (_, s) => shade.replaceAll('@', s));
const STANDARD_SHADE = '{ IncidentLight K = L; K.color *= @; RE_Direct( K, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }';
const IBL = `
#ifdef ENVMAP_TYPE_PMREM
  iblIrradiance += getIBLIrradiance( geometryNormal ); radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
  #endif
#endif
#include <lights_fragment_end>`;

/* ---------------------------------------------------------------- geometry helpers: strand direction, curvature, eye space */
/** size of one geometry unit in metres (packed files are quantised, so this is not always 1) */
function unitOf(mesh) { if (mesh.isSkinnedMesh && mesh.skeleton?.boneInverses.length) { const e = mesh.skeleton.boneInverses[0].elements; return Math.hypot(e[0], e[1], e[2]) || 1; } mesh.updateWorldMatrix(true, false); const e = mesh.matrixWorld.elements; return Math.hypot(e[0], e[1], e[2]) || 1; }
const eachTri = (g, f) => { const ix = g.index, n = ix ? ix.count : g.attributes.position.count; for (let i = 0; i < n; i += 3) ix ? f(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)) : f(i, i + 1, i + 2); };
function strandAttribute(g) {                                                  // direction of growing v (root → tip, or along the warp of a cloth)
  if (g.attributes.aStrand) return; const p = g.attributes.position, uv = g.attributes.uv, n = p.count, o = new Float32Array(n * 3); if (!uv) { for (let i = 0; i < n; i++) o[i * 3 + 1] = -1; g.setAttribute('aStrand', new T.BufferAttribute(o, 3)); return; }
  eachTri(g, (a, b, c) => {
    const x1 = p.getX(b) - p.getX(a), y1 = p.getY(b) - p.getY(a), z1 = p.getZ(b) - p.getZ(a), x2 = p.getX(c) - p.getX(a), y2 = p.getY(c) - p.getY(a), z2 = p.getZ(c) - p.getZ(a), u1 = uv.getX(b) - uv.getX(a), v1 = uv.getY(b) - uv.getY(a), u2 = uv.getX(c) - uv.getX(a), v2 = uv.getY(c) - uv.getY(a), d = u1 * v2 - u2 * v1;
    if (Math.abs(d) < 1e-14) return; let x = (x2 * u1 - x1 * u2) / d, y = (y2 * u1 - y1 * u2) / d, z = (z2 * u1 - z1 * u2) / d; const l = Math.hypot(x, y, z); if (l < 1e-12) return; const w = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) / l; x *= w; y *= w; z *= w;
    for (const i of [a, b, c]) { o[i * 3] += x; o[i * 3 + 1] += y; o[i * 3 + 2] += z; }
  });
  const q = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const l = Math.hypot(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); if (l > 0) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(o[i * 3 + k] / l * 127); else q[i * 4 + 1] = -127; } g.setAttribute('aStrand', new T.BufferAttribute(q, 4, true));
}
/** v per metre and u per metre, median over triangles → detail textures get their true size */
function uvDensity(g, unit) {
  const p = g.attributes.position, uv = g.attributes.uv; if (!uv) return 1; const l = []; let k = 0, step = Math.max(1, Math.floor((g.index ? g.index.count : p.count) / 3 / 1500));
  eachTri(g, (a, b, c) => { if (k++ % step) return; const u = Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getX(c) - uv.getX(a)) * (uv.getY(b) - uv.getY(a))), x1 = p.getX(b) - p.getX(a), y1 = p.getY(b) - p.getY(a), z1 = p.getZ(b) - p.getZ(a), x2 = p.getX(c) - p.getX(a), y2 = p.getY(c) - p.getY(a), z2 = p.getZ(c) - p.getZ(a), s = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) * unit * unit; if (s > 1e-12 && u > 0) l.push(Math.sqrt(u / s)); });
  l.sort((a, b) => a - b); return l.length ? l[l.length >> 1] : 1;
}
function curvatureAttribute(g, unit) {                                         // convex curvature, blurred over neighbours, 0…1
  if (g.attributes.aCurv) return; const p = g.attributes.position, nm = g.attributes.normal, n = p.count, key = new Map(), id = new Int32Array(n), s = new Float32Array(n), w = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) * unit * 2e4) + ',' + Math.round(p.getY(i) * unit * 2e4) + ',' + Math.round(p.getZ(i) * unit * 2e4); let j = key.get(k); if (j === undefined) key.set(k, j = i); id[i] = j; }        // weld seams
  const edges = []; eachTri(g, (a, b, c) => { edges.push(id[a], id[b], id[b], id[c], id[c], id[a]); });
  for (let e = 0; e < edges.length; e += 2) { const a = edges[e], b = edges[e + 1], x = (p.getX(b) - p.getX(a)) * unit, y = (p.getY(b) - p.getY(a)) * unit, z = (p.getZ(b) - p.getZ(a)) * unit, d2 = x * x + y * y + z * z; if (d2 < 1e-12) continue; const k = ((nm.getX(b) - nm.getX(a)) * x + (nm.getY(b) - nm.getY(a)) * y + (nm.getZ(b) - nm.getZ(a)) * z) / d2 * .001; s[a] += k; w[a]++; s[b] += k; w[b]++; }   // 1/mm
  let c = Float32Array.from(s, (v, i) => (w[i] ? v / w[i] : 0)); for (let r = 0; r < 3; r++) { const o = new Float32Array(n), q = new Float32Array(n); for (let e = 0; e < edges.length; e += 2) { const a = edges[e], b = edges[e + 1]; o[a] += c[b]; q[a]++; o[b] += c[a]; q[b]++; } c = c.map((v, i) => (q[i] ? v * .4 + .6 * o[i] / q[i] : v)); }
  const o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) o[i * 4] = 255 * Math.min(1, Math.pow(Math.max(0, Math.abs(c[id[i]])) / CURV_MAX, 1 / 1.6)); g.setAttribute('aCurv', new T.BufferAttribute(o, 4, true));
}
/** eyeball space: centre 0, radius 1, looking along +z; plus the linear map iris-plane → uv */
function eyeAttribute(g) {
  if (g.userData.eye) return g.userData.eye; g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new T.Vector3()), p = g.attributes.position, uv = g.attributes.uv, r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2, n = p.count, o = new Float32Array(n * 3); c.z = b.max.z - r;
  let Sxx = 0, Sxy = 0, Syy = 0, Sx = 0, Sy = 0, S1 = 0; const U = [0, 0, 0], V = [0, 0, 0];
  for (let i = 0; i < n; i++) { const x = (p.getX(i) - c.x) / r, y = (p.getY(i) - c.y) / r, z = (p.getZ(i) - c.z) / r; o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z; if (uv && z > .8) { Sxx += x * x; Sxy += x * y; Syy += y * y; Sx += x; Sy += y; S1++; const u = uv.getX(i), v = uv.getY(i); U[0] += x * u; U[1] += y * u; U[2] += u; V[0] += x * v; V[1] += y * v; V[2] += v; } }
  g.setAttribute('aEye', new T.BufferAttribute(o, 3)); const m = new T.Matrix3().set(Sxx, Sxy, Sx, Sxy, Syy, Sy, Sx, Sy, S1), ok = Math.abs(m.determinant()) > 1e-9; let a = [1, 0, .5], d = [0, 1, .5]; if (ok) { m.invert(); a = new T.Vector3(...U).applyMatrix3(m).toArray(); d = new T.Vector3(...V).applyMatrix3(m).toArray(); }
  return g.userData.eye = { m: new T.Vector4(a[0], a[1], d[0], d[1]), c: new T.Vector2(a[2], d[2]) };
}
const V_STRAND = 'attribute vec4 aStrand; varying vec3 vStrand; varying vec2 vUvD;', V_STRAND_MAIN = `{ vec4 d = vec4( aStrand.xyz, 0. );
#ifdef USE_SKINNING
  d = skinMatrix * d;
#endif
#ifdef USE_INSTANCING
  d = instanceMatrix * d;
#endif
vStrand = normalize( ( modelViewMatrix * d ).xyz ); vUvD = uv; }`;

/* ---------------------------------------------------------------- the families */
const copyBase = (m, Type = T.MeshStandardMaterial) => {
  const o = new Type(); o.name = m.name; for (const k of ['color', 'emissive']) if (m[k]) o[k].copy(m[k]);
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'roughness', 'metalness', 'aoMapIntensity', 'emissiveIntensity', 'vertexColors', 'alphaTest', 'transparent', 'opacity', 'side', 'depthWrite', 'clearcoat', 'clearcoatRoughness', 'clearcoatNormalMap', 'ior', 'sheen', 'sheenRoughness', 'specularIntensity', 'iridescence', 'iridescenceIOR', 'anisotropy', 'anisotropyRotation']) if (m[k] !== undefined && o[k] !== undefined) o[k] = m[k];
  if (m.normalScale && o.normalScale) o.normalScale.copy(m.normalScale); if (m.sheenColor && o.sheenColor) o.sheenColor.copy(m.sheenColor); if (m.specularColor && o.specularColor) o.specularColor.copy(m.specularColor); o.userData = { ...m.userData }; o.shadowSide = m.side === T.DoubleSide ? T.DoubleSide : null; return o;
};
function cutout(o, ctx, test = .42) { o.transparent = false; o.depthWrite = true; o.alphaTest = test; o.alphaToCoverage = ctx.q.samples !== 0; o.side = T.DoubleSide; }

const FAMILY = {
  skin(m, mesh, ctx) {
    const o = copyBase(m), unit = unitOf(mesh); curvatureAttribute(mesh.geometry, unit); ctx.u.tSkin.value ??= skinLUT(); o.metalness = 0; o.metalnessMap = null; o.side = T.FrontSide; o.shadowSide = T.DoubleSide; if (!o.roughnessMap) o.roughness = T.MathUtils.clamp(o.roughness, .42, .62);
    const pores = !o.normalMap, u = { uSkin: { value: new T.Vector4(1.25, 1, .55, .5) }, uPores: { value: new T.Vector4(uvDensity(mesh.geometry, unit) ? 1 / (uvDensity(mesh.geometry, unit) * detailSize('skin')) : 1, pores ? .55 : .3, 1, 0) }, tDetail: { value: detail('skin') } };
    return patch(o, 'skin', {
      uniforms: u, vPars: 'attribute vec4 aCurv; varying float vCurv; varying vec2 vUvD;', vMain: 'vCurv = aCurv.x; vUvD = uv;', fPars: SKIN_PARS,
      edits: [['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec4 pore = texture2D( tDetail, vUvD * uPores.x ); { mat3 f = frameFrom( - vViewPosition, normal, vUvD ); vec3 q = pore.xyz * 2. - 1.; normal = normalize( normal + ( f[ 0 ] * q.x + f[ 1 ] * q.y ) * uPores.y * .5 ); } roughnessFactor = clamp( roughnessFactor + ( .5 - pore.b ) * .16, .2, .9 );`]],
      lights: live(`float skinAO = 1.;
        #ifdef USE_AOMAP
          skinAO = ( texture2D( aoMap, vAoMapUv ).r - 1. ) * aoMapIntensity + 1.; thin = texture2D( aoMap, vAoMapUv ).g;
        #endif
        float gl = skinAO * mix( .72, 1., pore.b );`, '{ shadeSkin( L, @, geometryNormal, nonPerturbedNormal, geometryViewDir, material, gl, reflectedLight ); }', .8) + `
        #ifdef ENVMAP_TYPE_PMREM
        { vec3 irr = getIBLIrradiance( normalize( mix( geometryNormal, nonPerturbedNormal, .7 ) ) ); irr = mix( irr, vec3( dot( irr, vec3( .3, .55, .15 ) ) ), .18 ); float nv = saturate( dot( geometryNormal, geometryViewDir ) ); vec3 ao = pow( vec3( skinAO ), vec3( .75, 1.05, 1.15 ) );
          reflectedLight.indirectDiffuse += irr * ao * BRDF_Lambert( material.diffuseContribution ) * ( 1. + thin * vec3( .30, .05, .02 ) );
          reflectedLight.indirectDiffuse += irr * ao * pow( 1. - nv, 3.5 ) * uSkin.w * .035;      /* fine hair on the cheeks */
          vec3 r1 = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ), r2 = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness * .62 ); float so = computeSpecularOcclusion( nv, skinAO, material.roughness ); reflectedLight.indirectSpecular += ( r1 * .82 + r2 * .18 ) * ( material.dfg.x * .028 + material.dfg.y ) * so * uSkin.y * mix( .72, 1., pore.b ); }
        #endif`, after: 'gl_FragColor.a = 1.;' }, ctx);
  },

  eye(m, mesh, ctx) {
    const o = copyBase(m), e = eyeAttribute(mesh.geometry), hasCornea = !!findNear(mesh, /^(cornea)/i); o.metalness = 0; o.roughness = .35; o.roughnessMap = o.normalMap = null; o.side = T.FrontSide;
    return patch(o, 'eye', {
      uniforms: { uIris: { value: new T.Vector4(.5, .16, hasCornea ? 0 : 1, 1) }, uIrisUv: { value: e.m }, uIrisC: { value: e.c } }, fPars: EYE_PARS,
      vPars: 'attribute vec3 aEye; varying vec3 vEye, vEyeV, vEx, vEy, vEz; varying vec2 vUvD;', vMain: `{ vEye = aEye; vUvD = uv; mat3 k = mat3( modelViewMatrix );
        #ifdef USE_SKINNING
          k = mat3( modelViewMatrix * skinMatrix );
        #endif
        vEx = k[ 0 ]; vEy = k[ 1 ]; vEz = k[ 2 ]; vEyeV = - mvPosition.xyz; }`,
      edits: [['#include <map_fragment>', `
        vec3 eP = normalize( vEye ), eV = eyeIn( normalize( vEyeV ) ); float eR = length( eP.xy ), ri = uIris.x, inIris = eP.z > 0. ? smoothstep( ri * 1.10, ri * .98, eR ) : 0.;
        vec3 eN = normalize( vec3( eP.xy * mix( 1., 1.5, inIris ), eP.z ) ); vec2 eQ = eP.xy;                                   /* the cornea is a little dome over a flat iris */
        if ( eP.z > 0. ) { vec3 rd = refract( - eV, eN, 1. / 1.376 ); float zi = sqrt( 1. - ri * ri ) - uIris.y * .25, t = ( eP.z + .12 * ( 1. - eR * eR / ( ri * ri ) ) * inIris - zi ) / max( - rd.z, .35 ); eQ = mix( eP.xy, clamp( eP.xy + rd.xy * t, - ri * 1.05, ri * 1.05 ), inIris * uIris.w ); }
        #ifdef USE_MAP
          vec2 eUv = mix( vMapUv, uIrisC + vec2( dot( uIrisUv.xy, eQ ), dot( uIrisUv.zw, eQ ) ), inIris ); diffuseColor *= textureGrad( map, eUv, dFdx( vMapUv ), dFdy( vMapUv ) );
        #endif
        float eRR = length( eQ ) / ri; diffuseColor.rgb *= mix( 1., .42, smoothstep( .80, 1.02, eRR ) * inIris );`], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( mix( normal, eyeOut( eP ), .8 ) );']],
      lights: live('float lid = mix( .34, 1., smoothstep( .98, .30, length( eP.xy * vec2( .80, 1.12 ) + vec2( 0., - .10 ) ) ) ); vec3 eCn = eyeOut( eN );', `{ vec3 l = L.direction, ll = eyeIn( l ); float n = dot( geometryNormal, l ); vec3 w = vec3( .55, .36, .30 ), d = max( ( n + w ) / ( ( 1. + w ) * ( 1. + w ) ), 0. );
          float ca = .55 + 1.5 * pow( saturate( dot( normalize( vec3( - eQ / ri, .55 ) ), ll ) ), 2.2 ); d = mix( d, vec3( ca ) * saturate( ll.z * .8 + .25 ), inIris );
          reflectedLight.directDiffuse += L.color * d * mix( 1., @, .85 ) * lid * BRDF_Lambert( material.diffuseContribution );
          if ( uIris.z > .5 ) { vec3 h = normalize( l + geometryViewDir ); reflectedLight.directSpecular += min( L.color, vec3( 14. ) ) * smoothstep( .9925, .9965, dot( eCn, h ) ) * .55 * mix( .35, 1., @ ); } }`) + `
        #ifdef ENVMAP_TYPE_PMREM
          reflectedLight.indirectDiffuse += getIBLIrradiance( geometryNormal ) * lid * BRDF_Lambert( material.diffuseContribution ) * mix( 1., 1.25, inIris );
          if ( uIris.z > .5 ) reflectedLight.indirectSpecular += getIBLRadiance( geometryViewDir, eCn, .06 ) * schlick( .035, saturate( dot( eCn, geometryViewDir ) ) ) * lid * 1.2;
        #endif`, after: 'gl_FragColor.a = 1.;' }, ctx);
  },

  /** clear wet layer over the eye (and the tear line): only reflections */
  cornea(m, mesh, ctx) {
    const o = copyBase(m); o.color.set(0); o.metalness = 0; o.roughness = .05; o.roughnessMap = null; o.map = null; o.transparent = true; o.depthWrite = false; o.side = T.FrontSide; o.blending = T.CustomBlending; o.blendSrc = T.OneFactor; o.blendDst = T.OneMinusSrcAlphaFactor; o.blendSrcAlpha = T.ZeroFactor; o.blendDstAlpha = T.OneFactor; o.premultipliedAlpha = true; mesh.castShadow = false; mesh.renderOrder = 3;
    return patch(o, 'cornea', { lights: live('', `{ vec3 h = normalize( L.direction + geometryViewDir ); reflectedLight.directSpecular += min( L.color, vec3( 14. ) ) * smoothstep( .9925, .9965, dot( geometryNormal, h ) ) * .55 * mix( .35, 1., @ ); }`) + `
      #ifdef ENVMAP_TYPE_PMREM
        reflectedLight.indirectSpecular += getIBLRadiance( geometryViewDir, geometryNormal, .06 ) * schlick( .035, saturate( dot( geometryNormal, geometryViewDir ) ) ) * 1.2;
      #endif`, edits: [['#include <opaque_fragment>', 'diffuseColor.a = schlick( .02, saturate( dot( normal, geometryViewDir ) ) ) * .6;\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );'], ['#include <premultiplied_alpha_fragment>', '']] }, ctx);
  },

  hair(m, mesh, ctx) {
    const o = copyBase(m), kind = /^brow/.test(m.name) ? 1 : /^lash/.test(m.name) ? 2 : 0; strandAttribute(mesh.geometry); o.metalness = 0; o.side = T.DoubleSide; const soft = /soft/.test(m.name);
    if (m.map || m.alphaMap || m.alphaTest > 0 || m.transparent) { if (soft) { o.transparent = true; o.depthWrite = false; o.alphaTest = .02; mesh.renderOrder = 4; } else cutout(o, ctx, kind ? .3 : .4); }
    const rough = T.MathUtils.clamp(m.roughnessMap ? .42 : m.roughness || .42, .28, .6);
    return patch(o, 'hair' + kind + (soft ? 's' : ''), {
      uniforms: { uHair: { value: new T.Vector4(rough, kind ? .35 : 1, .045, kind ? .2 : 1) }, uHairTip: { value: new T.Color(1, 1, 1) } }, vPars: V_STRAND, vMain: V_STRAND_MAIN, fPars: HAIR_PARS,
      edits: [['#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        /* cards are flat: use the smooth volume normal of the hairstyle and never let it turn away */ normal = normalize( vNormal ); if ( dot( normal, normalize( vViewPosition ) ) < - .2 ) normal = - normal;`]],
      lights: live(`vec3 hT = normalize( vStrand ); float hAO = 1., hShift = 0.;
        #ifdef USE_AOMAP
          { vec4 q = texture2D( aoMap, vAoMapUv ); hAO = q.g; hShift = ( q.b - .5 ); }
        #endif
        vec3 hB = clamp( material.diffuseContribution, vec3( .003 ), vec3( .95 ) ); float hO = mix( .28, 1., hAO );`,
        '{ reflectedLight.directDiffuse += L.color * hO * strandLight( hB, uHair.x, uHair.y * hO, uHair.z + hShift * .06, L.direction, geometryViewDir, normalize( hT + geometryNormal * hShift * .25 ), geometryNormal, @, uHair.w * mix( .25, 1., @ ) ) * mix( .12, 1., @ ); }', 1.6) + `
        #ifdef ENVMAP_TYPE_PMREM
        { vec3 V = geometryViewDir, f = normalize( V - hT * dot( V, hT ) ), n = normalize( mix( f, geometryNormal, .6 ) ); vec3 irr = getIBLIrradiance( n ); reflectedLight.indirectDiffuse += irr * hO * hO * ( sqrt( hB ) * .30 + hB * .55 ) * RECIPROCAL_PI;
          vec3 b = normalize( mix( f, geometryNormal, .45 ) ); vec3 r = getIBLRadiance( V, normalize( b + hT * ( hShift * .3 - .08 ) ), .42 ); reflectedLight.indirectSpecular += r * hO * uHair.y * ( vec3( .035 ) + sqrt( hB ) * .055 ) * ( .6 + .8 * pow( 1. - saturate( dot( f, V ) ), 2. ) ); }
        #endif` }, ctx);
  },

  cloth(m, mesh, ctx, name) {
    const ex = m.userData || {}, sub = (name.match(/^cloth_([a-z]+)/) || [])[1] || 'cotton', kind = ex.detail || { satin: 'satin', velvet: 'velvet', knit: 'knit', wool: 'knit', leather: 'leather', denim: 'chino' }[sub] || 'cotton', g = mesh.geometry, unit = unitOf(mesh);
    const o = copyBase(m); strandAttribute(g); o.metalness = 0; o.metalnessMap = null; if (m.alphaTest > 0) cutout(o, ctx, .5);
    const mode = sub === 'satin' ? 1 : sub === 'velvet' ? 2 : 0, rep = 1 / (uvDensity(g, unit) * detailSize(kind) * (ex.scale || 1)), c = o.color.clone(), hsl = c.getHSL({});
    const P = { satin: [.05, .10, .55, .10, .5], velvet: [.55, .05, .9, .3, .5], knit: [1, .30, 0, .35, 1.1], cotton: [.6, .16, 0, .2, .8], denim: [.55, .14, 0, .45, .9], leather: [.0, .05, 0, .15, .8] }[sub] || [.4, .12, 0, .15, .7];
    const sheen = sub === 'velvet' ? c.clone().lerp(new T.Color(1, 1, 1), .22).multiplyScalar(.95) : c.clone().lerp(new T.Color(1, 1, 1), .5); if (!o.roughnessMap) o.roughness = { satin: .42, velvet: .8, knit: .85, cotton: .75, denim: .78, leather: .45 }[sub] ?? o.roughness;
    return patch(o, 'cloth' + mode, {
      defines: { CLOTH: mode }, uniforms: { tDetail: { value: detail(kind) }, uCloth: { value: new T.Vector4(rep, rep, P[4], kind === 'knit' ? .75 : .45) }, uFibre: { value: new T.Vector4(P[0], P[1], P[2], P[3]) }, uSheen: { value: sheen } }, vPars: V_STRAND, vMain: V_STRAND_MAIN, fPars: CLOTH_PARS,
      edits: [['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec4 fib = texture2D( tDetail, vUvD * uCloth.xy ); { mat3 f = frameFrom( - vViewPosition, normal, vUvD ); vec3 q = fib.xyz * 2. - 1.; normal = normalize( normal + ( f[ 0 ] * q.x + f[ 1 ] * q.y ) * uCloth.z ); } diffuseColor.rgb *= mix( 1., .45 + .75 * fib.b, uCloth.w ) * ( 1. + ( fib.a - .5 ) * uFibre.w );`]],
      lights: live(`vec3 cT = normalize( vStrand );
        #ifdef USE_AOMAP
          float cAO = ( texture2D( aoMap, vAoMapUv ).r - 1. ) * aoMapIntensity + 1.;
        #else
          float cAO = 1.;
        #endif`, '{ shadeCloth( L, @, geometryNormal, geometryViewDir, cT, material, reflectedLight ); }', 1.1) + `
        #ifdef ENVMAP_TYPE_PMREM
        { float nv = saturate( dot( geometryNormal, geometryViewDir ) ); vec3 irr = getIBLIrradiance( geometryNormal ) * cAO; float so = computeSpecularOcclusion( nv, cAO, material.roughness );
          #if CLOTH == 2
            reflectedLight.indirectDiffuse += irr * BRDF_Lambert( material.diffuseContribution ) * .7; reflectedLight.indirectSpecular += irr * RECIPROCAL_PI * uSheen * ( .06 + .85 * pow( 1. - nv, 2.6 ) ) * so;
          #elif CLOTH == 1
            vec3 b = normalize( cross( geometryNormal, cT ) ), bn = normalize( mix( geometryNormal, normalize( cross( cross( b, geometryViewDir ), b ) ), .5 * uFibre.z ) ); reflectedLight.indirectDiffuse += irr * BRDF_Lambert( material.diffuseContribution ) * .88; vec3 F = mix( vec3( .05 ), uSheen, .28 ); reflectedLight.indirectSpecular += getIBLRadiance( geometryViewDir, bn, material.roughness * .9 ) * ( F * material.dfg.x + material.dfg.y ) * so * 1.25;
          #else
            reflectedLight.indirectDiffuse += irr * BRDF_Lambert( material.diffuseContribution ); reflectedLight.indirectDiffuse += irr * RECIPROCAL_PI * uSheen * uFibre.x * .13 * pow( 1. - nv, 2.6 ); reflectedLight.indirectSpecular += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * ( .035 * material.dfg.x + material.dfg.y ) * so * ( 1. - uFibre.x * .7 );
          #endif
        }
        #endif`, after: m.alphaTest > 0 ? '' : 'gl_FragColor.a = 1.;' }, ctx);
  },

  /** leaves, petals, paper: light shines through */
  leaf(m, mesh, ctx) {
    const o = copyBase(m); if (m.map && (m.alphaTest > 0 || m.transparent)) cutout(o, ctx, .45); else o.side = T.DoubleSide; const through = new T.Color(/petal|flower|rose/.test(m.name) ? 0xffd9cf : 0xc8e27a);
    return patch(o, 'leaf', { uniforms: { uThrough: { value: through } }, fPars: 'uniform vec3 uThrough;', lights: live('', `{ float n = dot( geometryNormal, L.direction ); reflectedLight.directDiffuse += L.color * @ * ( saturate( n * .8 + .2 ) + saturate( - n ) * uThrough * .75 ) * BRDF_Lambert( material.diffuseContribution ); if ( n > 0. ) { vec3 h = normalize( L.direction + geometryViewDir ); reflectedLight.directSpecular += L.color * @ * n * gloss( material.roughness * material.roughness, saturate( dot( geometryNormal, h ) ), n, dotNVms + .001 ) * .04; } }`) + IBL }, ctx);
  },

  /** thin glass without a refraction pass: reflections + slightly darker rims */
  glass(m, mesh, ctx) {
    const o = copyBase(m), tint = m.color ? m.color.clone() : new T.Color(1, 1, 1), op = m.transparent && m.opacity < 1 ? m.opacity : .06; o.metalness = 0; o.metalnessMap = null; o.roughness = Math.min(o.roughness, .16); o.transparent = true; o.depthWrite = false; o.side = m.side; o.blending = T.CustomBlending; o.blendSrc = T.OneFactor; o.blendDst = T.OneMinusSrcAlphaFactor; o.premultipliedAlpha = true; mesh.castShadow = false; mesh.renderOrder = Math.max(mesh.renderOrder, 2);
    return patch(o, 'glass', { uniforms: { uGlass: { value: new T.Vector4(tint.r, tint.g, tint.b, op) } }, fPars: 'uniform vec4 uGlass;', lights: live('', STANDARD_SHADE) + IBL,
      edits: [['#include <opaque_fragment>', `{ float f = schlick( .045, saturate( dot( normal, geometryViewDir ) ) ); float rim = pow( 1. - saturate( abs( dot( normal, geometryViewDir ) ) ), 3. ); float a = clamp( uGlass.a + rim * .34, 0., 1. ); vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; vec3 body = ( reflectedLight.indirectDiffuse + reflectedLight.directDiffuse ) * uGlass.rgb; gl_FragColor = vec4( body * a + sp * ( 1.1 + rim ) + totalEmissiveRadiance, a ); }`], ['#include <premultiplied_alpha_fragment>', '']] }, ctx);
  },

  /** balloons: thin rubber, light glows through, two reflections */
  latex(m, mesh, ctx) {
    const o = copyBase(m, T.MeshPhysicalMaterial); o.metalness = 0; o.roughness = .30; o.clearcoat = .0; o.side = T.FrontSide;
    return patch(o, 'latex', { lights: live('vec3 lx = material.diffuseContribution;', `{ float n = dot( geometryNormal, L.direction ), b = saturate( n * .62 + .38 ); vec3 thr = pow( lx, vec3( .75 ) ); reflectedLight.directDiffuse += L.color * mix( .35, 1., @ ) * ( b * b * lx + pow( saturate( .5 - n * .5 ), 2. ) * thr * lx * .75 ) * RECIPROCAL_PI; if ( n > 0. ) { vec3 h = normalize( L.direction + geometryViewDir ); float nh = saturate( dot( geometryNormal, h ) ); reflectedLight.directSpecular += L.color * n * @ * ( gloss( .045, nh, n, dotNVms + .001 ) * .7 + gloss( .28, nh, n, dotNVms + .001 ) * .3 ) * schlick( .045, saturate( dot( geometryViewDir, h ) ) ); } }`) + `
      #ifdef ENVMAP_TYPE_PMREM
        { vec3 a = getIBLIrradiance( geometryNormal ), b = getIBLIrradiance( - geometryNormal ); reflectedLight.indirectDiffuse += ( a * .8 + b * lx * .7 ) * lx * RECIPROCAL_PI; float f = schlick( .045, dotNVms ); reflectedLight.indirectSpecular += ( getIBLRadiance( geometryViewDir, geometryNormal, .12 ) * .75 + getIBLRadiance( geometryViewDir, geometryNormal, .45 ) * .25 ) * f * 1.1; reflectedLight.indirectDiffuse *= 1. + .35 * pow( 1. - dotNVms, 2. ) * lx; }
      #endif`, after: 'gl_FragColor.a = 1.;' }, ctx);
  },

  /** things that shine by themselves; the brightness of both light states comes from set.json.glow */
  glow(m, mesh, ctx) {
    const o = copyBase(m), g = m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0; if (!g) { o.emissive.copy(m.color); if (m.map) o.emissiveMap = m.map; } o.userData.glow = m.emissiveIntensity > 0 && g ? m.emissiveIntensity : 1; o.emissiveIntensity = o.userData.glow; o.color.multiplyScalar(.35); mesh.castShadow = false;
    if (m.transparent) { o.depthWrite = false; }
    return patch(o, 'glow', { lights: live('', STANDARD_SHADE) + IBL, after: m.transparent ? '' : 'gl_FragColor.a = 0.;' }, ctx);
  },

  /** any other live material: metal, plastic, wood of props … */
  plain(m, mesh, ctx) {
    const o = copyBase(m, m.isMeshPhysicalMaterial ? T.MeshPhysicalMaterial : T.MeshStandardMaterial); if (m.alphaTest > 0) cutout(o, ctx, .45);
    return patch(o, 'plain', { lights: live('', STANDARD_SHADE) + IBL, after: m.alphaTest > 0 || m.transparent ? '' : 'gl_FragColor.a = 1.;' }, ctx);
  },

  mouth(m, mesh, ctx) {                                                         // teeth, gums, tongue: wet, darker towards the back
    const o = copyBase(m), wet = /tongue|gum/.test(m.name); o.metalness = 0; o.roughness = wet ? .32 : .22;
    return patch(o, 'mouth' + (wet ? 1 : 0), { vPars: 'varying vec3 vMo;', vMain: 'vMo = position;', fPars: 'varying vec3 vMo;', lights: live(`float deep = ${wet ? '.62' : '.86'};`, `{ float n = dot( geometryNormal, L.direction ), w = .45; reflectedLight.directDiffuse += L.color * mix( .22, 1., @ ) * deep * saturate( ( n + w ) / ( ( 1. + w ) * ( 1. + w ) ) ) * BRDF_Lambert( material.diffuseContribution ); if ( n > 0. ) { vec3 h = normalize( L.direction + geometryViewDir ); reflectedLight.directSpecular += L.color * @ * n * gloss( material.roughness * material.roughness, saturate( dot( geometryNormal, h ) ), n, dotNVms + .001 ) * schlick( .04, saturate( dot( geometryViewDir, h ) ) ); } }`) + `
      #ifdef ENVMAP_TYPE_PMREM
        reflectedLight.indirectDiffuse += getIBLIrradiance( geometryNormal ) * deep * .75 * BRDF_Lambert( material.diffuseContribution ); reflectedLight.indirectSpecular += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * ( .04 * material.dfg.x + material.dfg.y ) * deep * .7;
      #endif`, after: 'gl_FragColor.a = 1.;' }, ctx);
  },

  /** baked architecture and furniture */
  lm(m, mesh, ctx) {
    const s = ctx.set, o = copyBase(m, m.isMeshPhysicalMaterial && (m.clearcoat > 0 || m.sheen > 0) ? T.MeshPhysicalMaterial : T.MeshStandardMaterial), at = s.atlasFor(mesh.name), cut = m.alphaTest > 0; if (cut) cutout(o, ctx, .45);
    o.lightMap = at.a; o.lightMapIntensity = 1; o.aoMap = null; const glow = /^GLOW_/.test(m.name); if (glow) { if (!(m.emissive.r + m.emissive.g + m.emissive.b > 0)) { o.emissive.copy(m.color); o.emissiveMap = m.map; } o.userData.glow = m.emissiveIntensity || 1; }
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (o[k]) o[k].anisotropy = ctx.anisotropy; mesh.castShadow = false; const planar = ctx.q.planar && s.isMirror(mesh, m);
    return patch(o, 'lm' + (planar ? 'P' : ''), { defines: planar ? { PLANAR: 1 } : {}, uniforms: { ...s.u, uLm: at.u, tLmB: { value: at.b } }, vPars: 'varying vec3 vWp;', vMain: 'vWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz;', fPars: LM_PARS, lights: LM_LIGHTS, after: cut || m.transparent ? '' : 'gl_FragColor.a = 0.;' }, ctx);
  },
};

function findNear(mesh, re) { let r = mesh; for (let i = 0; i < 3 && r.parent; i++) r = r.parent; let hit = null; r.traverse(o => { if (!hit && o.isMesh && (re.test(o.name) || re.test(o.material?.name || ''))) hit = o; }); return hit; }

/** which family a mesh belongs to */
export function familyOf(mesh, name) {
  const n = name || mesh.material?.name || '';
  if (/^SKY_/.test(n)) return 'sky'; if (/^LM\d*_/.test(mesh.name) || /^LM\d*_/.test(mesh.parent?.name || '')) return 'lm'; if (/^GLOW_/.test(n)) return 'glow';
  if (/^skin/i.test(n)) return 'skin'; if (/^(eye|sclera|iris)/i.test(n) && !/^eyeb|^eyel/i.test(n)) return 'eye'; if (/^(cornea|tear)/i.test(n)) return 'cornea'; if (/^(hair|brow|lash|eyebrow|eyelash|beard)/i.test(n)) return 'hair'; if (/^(teeth|tooth|tongue|gum|mouth)/i.test(n)) return 'mouth';
  if (/^cloth_(metal|glass|rubber)/.test(n)) return /glass/.test(n) ? 'glass' : 'plain'; if (/^(cloth|suit|fabric)/i.test(n)) return 'cloth'; if (/glass|crystal/i.test(n)) return 'glass'; if (/^(ALPHA_)?(leaf|petal|flower|rose|foliage|paper_thin)/i.test(n)) return 'leaf'; if (/^(balloon|latex)/i.test(n) && !/foil/i.test(n)) return 'latex';
  return 'plain';
}
/** main entry. ctx: the engine, {engine}, or the material context itself. Returns the runtime material (also assigned to the mesh). */
export function upgradeMaterial(mesh, ctx = {}) {
  const c = ctx.materials || ctx.engine?.materials || ctx; if (!mesh.isMesh || !c.u) return mesh.material; const src = mesh.material; if (Array.isArray(src)) { mesh.material = src.map(m => { const k = Object.create(mesh); k.material = m; return upgradeMaterial(k, c); }); return mesh.material; }
  if (src.userData?.runtime) return src; const f = familyOf(mesh, src.name); if (f === 'sky') return src;
  const perGeo = f === 'cloth' || f === 'skin' || f === 'eye', key = src.uuid + f + (perGeo ? mesh.geometry.uuid : '') + (f === 'lm' ? c.set?.atlasFor(mesh.name).id : ''); let m = c.cache.get(key); if (!m) { m = FAMILY[f](src, mesh, c, src.name); m.name = src.name; c.cache.set(key, m); }
  if (f === 'hair') strandAttribute(mesh.geometry); mesh.material = m; if (f !== 'lm' && f !== 'glow' && f !== 'glass' && f !== 'cornea') { mesh.castShadow = true; } mesh.receiveShadow = f !== 'glow'; return m;
}
/** upgrade everything below a node */
export function upgradeTree(root, ctx) { root.traverse(o => { if (o.isMesh && !o.userData.keep) upgradeMaterial(o, ctx); }); return root; }
export function releaseMaterials(ctx, root) { const used = new Set(); root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => used.add(m)); }); for (const [k, m] of ctx.cache) if (used.has(m)) { m.dispose(); ctx.cache.delete(k); } }
