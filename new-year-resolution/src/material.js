/* One material for all the clay: skin, cloth, denim, hair, brass, varnish … + turning into a statue and back. */
import * as THREE from 'three';
export const shared = { uTime: { value: 0 }, uBall: { value: new THREE.Vector3(0, 3.1, -.4) }, uSpin: { value: 0 }, uSpecks: { value: 0 }, uBeat: { value: 0 } };
const HEAD = /* glsl */`
uniform float uTime, uSpin, uSpecks; uniform vec3 uBall;
float h31(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
/* light spots thrown by the mirror ball */
float specks(vec3 w) { vec3 d = normalize(w - uBall); float c = cos(uSpin), s = sin(uSpin); d.xz = mat2(c, -s, s, c) * d.xz; float la = asin(clamp(d.y, -1., 1.)), row = floor(la * 5.2), n = max(3., floor(22. * cos((row + .5) / 5.2))), lo = atan(d.x, d.z) / 6.28318 * n + row * .37; vec2 q = vec2(fract(lo) - .5, fract(la * 5.2) - .5); float id = h31(vec3(floor(lo), row, 3.)); return smoothstep(.20, .10, length(q * vec2(1., .9))) * step(.45, id) * (.4 + .6 * id); }
`;
export { HEAD as GLSL };
export function clay(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0, envMapIntensity: 1 });
  m.userData.u = { uThaw: { value: 1 }, uTop: { value: o.top || 1.9 }, uGlow: { value: 0 }, uDim: { value: 0 }, uGone: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aMat; attribute vec4 aCol; varying vec4 vCol; varying vec2 vMat; varying vec3 vRest, vWp; varying vec2 vUv2; attribute vec2 aUv;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vCol = aCol; vMat = aMat; vRest = position; vUv2 = aUv;`).replace('#include <project_vertex>', `#include <project_vertex>
vWp = (modelMatrix * vec4(transformed, 1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vCol; varying vec2 vMat; varying vec3 vRest, vWp; varying vec2 vUv2; uniform float uThaw, uTop, uGlow, uDim, uGone;
${HEAD}
float gLive, gEdge, gMat, gH; vec3 gBase;
float is(float m) { return step(abs(gMat - m), .5); }`)
      .replace('#include <color_fragment>', `
if (uGone > 0.) { vec2 gp = floor(gl_FragCoord.xy); float bn = fract(52.9829189 * fract(.06711056 * gp.x + .00583715 * gp.y)); if (bn < uGone) discard; }
gMat = floor(vMat.x + .5); float pat = floor(vMat.y + .5); vec3 c = pow(max(vCol.rgb, 0.), vec3(2.2)); /* at the edge of a triangle the colour can slip below zero */ float px = length(fwidth(vRest)) , fine = 1. - smoothstep(.0007, .0017, px);
float n1 = vn(vRest * 9.), n2 = vn(vRest * 38.), n3 = vn(vRest * 150.);
float yarn = sin((vRest.x + vRest.z) * 1500.) * sin(vRest.y * 1500.);
if (pat == 1.) { vec2 g = fract(vUv2 * 11.); float a = smoothstep(.0, .03, g.x) * smoothstep(.42, .39, g.x), b = smoothstep(.0, .03, g.y) * smoothstep(.42, .39, g.y), l = smoothstep(.045, .02, abs(g.x - .70)) + smoothstep(.045, .02, abs(g.y - .70)); c *= mix(1., .34, a * .55) * mix(1., .34, b * .55); c = mix(c, vec3(.80, .62, .42), .30 * min(l, 1.)); }
if (pat == 2.) { vec2 g = fract(vUv2 * 13.); float a = smoothstep(.0, .03, g.x) * smoothstep(.52, .49, g.x), b = smoothstep(.0, .03, g.y) * smoothstep(.52, .49, g.y); c = mix(vec3(.92, .80, .78), c, .22 + .42 * a + .36 * b); }
if (pat == 3.) { float g = fract(vUv2.y * 17.); c = mix(c, vec3(.90, .84, .74), smoothstep(.0, .05, g) * smoothstep(.45, .40, g)); }
if (pat == 4.) { vec2 g = vUv2 * 16.; g.x += .5 * mod(floor(g.y), 2.); c = mix(vec3(.93, .88, .78), c, smoothstep(.20, .25, length(fract(g) - .5))); }
c *= mix(1., .90 + .20 * n1, 1. - is(0.) * .6 - is(8.)) ;
c *= 1. + fine * ((is(1.) + is(9.)) * (.07 * yarn + .10 * (n3 - .5)) + is(2.) * (.16 * sin((vRest.x + vRest.y + vRest.z) * 1300.) + .22 * (n3 - .5))) + is(2.) * .22 * (n2 - .5);
if (gMat == 7.) { float g = vn(vec3(vRest.x * 34., vRest.y * 5., vRest.z * 34.)); c *= .72 + .5 * smoothstep(.2, .8, fract(g * 3.5)) * .5 + .28 * n1; }
float rough = .78, met = 0.;
if (gMat == 0.) rough = .52 + .10 * n3; if (gMat == 3.) rough = .46 + .10 * n3; if (gMat == 4.) rough = .46; if (gMat == 5.) { rough = .20 + .14 * n1; met = 1.; } if (gMat == 6.) rough = .20; if (gMat == 7.) rough = .22 + .10 * n1; if (gMat == 9.) rough = .95; if (gMat == 11.) rough = .15; if (gMat == 12.) { rough = .28; met = .9; }
if (gMat == 8.) { float r = length(vUv2), an = atan(vUv2.y, vUv2.x), w = fwidth(r) + .004; vec3 iris = c * (.75 + .7 * smoothstep(.20, .56, r) + .30 * sin(an * 23. + 3. * sin(an * 7.)) * smoothstep(.28, .4, r) * smoothstep(.62, .5, r)) * (1. + 1.0 * smoothstep(.35, -.45, vUv2.y)); vec3 white = vec3(.93, .91, .90) * (.72 + .28 * smoothstep(1.0, .45, r)); c = mix(iris, white, smoothstep(.625 - w, .635 + w, r)); c = mix(c, c * .25, smoothstep(.52, .61, r) * smoothstep(.65 + w, .625, r)); c = mix(vec3(.012), c, smoothstep(.30 - w, .315 + w, r)); c *= mix(.62, 1., smoothstep(.62, .25, vUv2.y)); c += vec3(1.) * smoothstep(.135 + w, .115, length(vUv2 - vec2(-.20, .26))) + vec3(.35) * smoothstep(.08 + w, .055, length(vUv2 - vec2(.20, -.22))); rough = .10; }
/* statue ↔ alive: a warm line climbs from the shoes to the hair */
float e = (vRest.y + .10 * (n2 - .5) + .09 * (n1 - .5)) - mix(-.25, uTop + .25, uThaw); gLive = smoothstep(.012, -.012, e); gEdge = exp(-abs(e) * 34.) * step(.001, uThaw) * step(uThaw, .999);
float lum = dot(c, vec3(.30, .55, .15)); vec3 stone = mix(vec3(.40, .385, .45), vec3(.80, .775, .80), pow(clamp(lum, 0., 1.), .42)) * (.93 + .12 * n2) ; if (gMat == 8.) stone = mix(vec3(.42, .40, .46), vec3(.78, .76, .78), smoothstep(.22, .30, length(vUv2)) * (.75 + .25 * smoothstep(.50, .53, length(vUv2))));
c = mix(stone, c, gLive); rough = mix(.88, rough, gLive); met *= gLive; gBase = c; diffuseColor.rgb = c; gH = mix(n2 * .0006 + n3 * .00035, (is(1.) + is(9.) * 2. + is(2.)) * (yarn * .00022 + n3 * .0005) + is(3.) * n3 * .0003 + is(0.) * n3 * .00012, gLive) * fine;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <normal_fragment_maps>', `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 R1 = cross(sy, normal), R2 = cross(normal, sx); float det = dot(sx, R1); vec2 dh = vec2(dFdx(gH), dFdy(gH)); vec3 gr = sign(det) * (dh.x * R1 + dh.y * R2); vec3 nn = abs(det) * normal - gr; float nl = dot(nn, nn); if (nl > 1e-24) normal = nn / sqrt(nl); }`)
      .replace('#include <aomap_fragment>', `float ao = clamp(vCol.a, 0., 1.); reflectedLight.indirectDiffuse *= mix(ao, 1., .06); reflectedLight.directDiffuse *= mix(1., ao, .55); reflectedLight.indirectSpecular *= ao; reflectedLight.directSpecular *= mix(1., ao, .5);
{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), fr = pow(1. - nv, 3.); float cl = (is(1.) + is(2.) + is(9.) * 1.5) * gLive; reflectedLight.indirectDiffuse += (gBase * .55 + .05) * fr * cl * ao * .8; reflectedLight.indirectDiffuse += gBase * vec3(.50, .15, .09) * is(0.) * gLive * (.35 + .65 * fr) * .62 * mix(ao, 1., .3);
  float ds = specks(vWp) * uSpecks * max(0., dot(inverseTransformDirection(normal, viewMatrix), normalize(uBall - vWp))); reflectedLight.directDiffuse += gBase * vec3(1., .90, .74) * ds * 1.5; }`)
      .replace('#include <opaque_fragment>', `outgoingLight += vec3(1., .62, .24) * gEdge * 1.7 + gBase * uGlow; outgoingLight *= 1. - uDim;
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'clay';
  return m;
}
