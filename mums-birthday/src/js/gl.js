// The living picture in depth. Every scene is rendered in Blender as two layers, the room and the people in front of it,
// each in dusk and in warm light, with a map of the distances and a map of the regions. One small shader puts them
// together: it turns the view by the distances (real parallax, nothing is stretched, because the room behind the people
// is a picture of its own) and lets single regions wake from dusk to warm light.
import { clamp } from './util.js';

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D bw, ba, fw, fa, geo, mb, mf, lp, bk;
uniform vec2 res, turn; uniform vec4 cam, box, bbox; uniform float d0, zoom, alpha, useLoop, useBack, add, round_; uniform vec4 wave; uniform float L[7]; uniform vec3 flash;
out vec4 o;
float one(float v, float m){ return v * m; }
// where the eye meets the relief: from the nearest depth to the farthest, then between the last two steps
vec2 meet(vec2 p, vec4 ch){
  float n = 1.02, st = 1.02 / 18., a = 0., b = 0.; vec2 q = p, v = turn; if (abs(v.x) + abs(v.y) < 1e-5) return p;
  float pd = 1.02, pe = -1.; for (int i = 0; i < 20; i++) { q = p - v * (n - d0); float e = dot(textureLod(geo, clamp(q, 0., 1.), 0.), ch) - n; if (e >= 0.) { float k = pe / (pe - e); return p - v * (mix(pd, n, clamp(k, 0., 1.)) - d0); } pd = n; pe = e; n -= st; }
  return q;
}
vec3 lit(vec3 w, vec3 a, float l){ vec3 c = mix(w, a, clamp(l, 0., 1.)); return c * (1. + .55 * max(l - 1., 0.)); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 p = (px - cam.xy) / cam.zw; p = (p - .5) / zoom + .5;
  // the room: look for the point of the picture that the turned view brings here
  vec2 q = meet(p, vec4(1., 0., 0., 0.));
  q = clamp(q, vec2(.001), vec2(.999)); vec4 g = texture(geo, q);
  float r = distance((q - wave.xy) * vec2(1.6, 1.), vec2(0.)); float all = max(L[0], smoothstep(wave.z, wave.z - .45, r));
  vec3 m = texture(mb, q).rgb, h = textureLod(mb, q, 4.).rgb; float l = max(all, max(max(one(L[4], m.r), one(L[5], m.g)), one(L[6], m.b))); l = max(l, .30 * max(max(L[4] * h.r, L[5] * h.g), L[6] * h.b));
  vec3 c = lit(texture(bw, q).rgb, texture(ba, q).rgb, l);
  if (useBack > 0.) { vec2 b = (q - bbox.xy) / bbox.zw; if (b.x > 0. && b.y > 0. && b.x < 1. && b.y < 1.) { vec4 t = texture(bk, b) * useBack; float s = texture(geo, q).b; c = add > .5 ? c + t.rgb * s * (1. - c * .55) : mix(c, c * (1. - t.a) + t.rgb, s); } }
  // the people
  q = meet(p, vec4(0., 1., 0., 0.));
  q = clamp(q, vec2(.001), vec2(.999)); vec4 W = texture(fw, q), A = texture(fa, q);
  if (useLoop > .5) { vec2 b = (q - box.xy) / box.zw; if (b.x > 0. && b.y > 0. && b.x < 1. && b.y < 1.) { A = texture(lp, b); W = mix(W, A, step(.999, L[0])); } }
  m = texture(mf, q).rgb; h = textureLod(mf, q, 4.).rgb; r = distance((q - wave.xy) * vec2(1.6, 1.), vec2(0.)); all = max(L[0], smoothstep(wave.z, wave.z - .45, r));
  l = max(all, max(max(L[1] * m.r, L[2] * m.g), L[3] * m.b)); l = max(l, .30 * max(max(L[1] * h.r, L[2] * h.g), L[3] * h.b));
  vec4 f = vec4(lit(W.rgb, A.rgb, l), mix(W.a, A.a, clamp(l, 0., 1.)));
  c = c * (1. - f.a) + f.rgb; c *= 1. + flash;
  o = vec4(c * alpha, alpha);
}`;

let gl = null, prog, U, cv = null, lost = false, back = null; const views = new Set(); let raf = 0, black = null;
export const glCanvas = () => cv;
let onBack = null; export const onRestored = (f) => { onBack = f; };

function setup() {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) });
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['bw', 'ba', 'fw', 'fa', 'geo', 'mb', 'mf', 'lp', 'bk'].forEach((n, i) => gl.uniform1i(U[n], i));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); black = texture(null);
}
export function initGL() {
  if (gl || window.__nogl) return !!gl;
  cv = document.createElement('canvas'); cv.className = 'glcv';
  gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { lost = false; setup(); if (onBack) onBack(); });
  setup(); return true;
}
export function texture(src, mip) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
}
export function update(t, src) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
export function forget(list) { if (gl && !lost) list.forEach((t) => t && t !== black && gl.deleteTexture(t)); }

// views are drawn in the order they were added, each over the last with its own opacity
export function addView(v) { views.add(v); draw(); }
export function dropView(v) { views.delete(v); draw(); }
export const draw = () => { if (!raf) raf = requestAnimationFrame(paint); };
export function place(host, W, H, q) {
  if (!cv) return; if (cv.parentNode !== host) host.insertBefore(cv, host.firstChild); const w = Math.round(W * q), h = Math.round(H * q);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = W + 'px'; cv.style.height = H + 'px'; back = { W, H, q }; draw();
}
function paint(t) {
  raf = 0; if (!gl || lost || !back) return; let more = false; for (const v of views) if (v.tick(t)) more = true;
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0.28, 0.21, 0.29, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  for (const v of views) {
    const T = v.tex; if (!T || v.opacity <= 0 || !v.cam) continue; const q = back.q, c = v.cam;
    [T.bw || T.ba, T.ba || T.bw, T.fw || T.fa || black, T.fa || T.fw || black, T.geo || black, T.mb || black, T.mf || black, v.loopTex || black, T.bk || black].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform4f(U.cam, c.tx * q, c.ty * q, v.U * c.s * q, v.PH * c.s * q); gl.uniform2f(U.turn, v.turnX * v.amp, v.turnY * v.amp * 0.55 * v.U / v.PH); gl.uniform1f(U.d0, v.d0); gl.uniform1f(U.zoom, v.zoom); gl.uniform1f(U.alpha, v.opacity);
    gl.uniform1f(U.useLoop, v.loopTex ? 1 : 0); if (v.box) gl.uniform4f(U.box, ...v.box); gl.uniform1f(U.useBack, T.bk ? v.backK : 0); if (v.bbox) gl.uniform4f(U.bbox, ...v.bbox); gl.uniform1f(U.add, v.backAdd ? 1 : 0);
    gl.uniform4f(U.wave, v.wave[0], v.wave[1], v.wave[2], 0); gl.uniform1fv(U['L'], v.levels); gl.uniform3f(U.flash, ...v.flash); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (more) draw();
}
export const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
