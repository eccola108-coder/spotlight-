'use strict';
/* ------------------------------------------------------------------
   paint.js — brings the gouache pictures to life (WebGL + a thin particle layer).
   A picture is one painting. Life comes from:
   * soft "regions": an ellipse of the painting that moves, turns, breathes
   * "flows": water or smoke that really streams along a direction
   * "lights": lamps, windows, fireworks that glow and flicker
   * a slow camera, and particles (snow, sparks, bubbles, splashes)
   A new picture is painted over the old one with broad brush strokes.
------------------------------------------------------------------- */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t), TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const AR = 16 / 9;

const Paint = (() => {
  const NR = 8, NF = 5, NL = 6;
  const VS = 'attribute vec2 p;varying vec2 s;void main(){s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 s;
uniform sampler2D A,B,M,EA,EB;uniform vec4 rc;uniform vec4 cam;uniform vec4 camB;uniform float t,go,port;
uniform vec4 R[${NR}];uniform vec4 Q[${NR}];uniform vec2 D[${NR}];uniform int nr;
uniform vec4 F[${NF}];uniform vec4 G[${NF}];uniform int nf;
uniform vec4 L[${NL}];uniform vec3 C[${NL}];uniform int nl;
const float AR=${AR.toFixed(5)};
float ell(vec2 d,vec2 r){float q=length(d/r);return 1.-smoothstep(.45,1.,q);}
vec3 pic(sampler2D T,vec2 u){u.x=u.x<.002?.004-u.x:u.x;return texture2D(T,clamp(u,.002,.998)).rgb;}
void main(){
  vec2 u=(s-rc.xy)/rc.zw,o=u;float edge=0.;
  if(port>.5){edge=smoothstep(-.07,.015,max(-u.y,u.y-1.));o.y=clamp(o.y,0.,1.);}
  vec2 v=(o-cam.xy)/cam.z+cam.xy+vec2(cam.w,0.);
  vec2 w=v;
  for(int i=0;i<${NR};i++){if(i>=nr)break;vec2 d=w-R[i].xy;float k=ell(d*vec2(AR,1.),R[i].zw);if(k>0.){vec2 e=d*vec2(AR,1.);vec2 m=vec2(Q[i].x*e.x+Q[i].y*e.y,Q[i].z*e.x+Q[i].w*e.y)+D[i];w-=k*m/vec2(AR,1.);}}
  vec3 c=pic(A,w);
  for(int i=0;i<${NF};i++){if(i>=nf)break;vec2 d=(v-F[i].xy)*vec2(AR,1.);float k=ell(d,F[i].zw);if(k>.002){float a=fract(t*G[i].z),b=fract(t*G[i].z+.5);vec2 g=G[i].xy/vec2(AR,1.);
    vec2 wob=vec2(sin(v.y*46.+t*2.1),cos(v.x*38.-t*1.7))*.0016*G[i].w;
    vec3 x=pic(A,w-g*(a-.5)+wob),y=pic(A,w-g*(b-.5)-wob);c=mix(c,mix(x,y,abs(1.-2.*a)),k);}}
  for(int i=0;i<${NL};i++){if(i>=nl)break;vec2 d=(v-L[i].xy)*vec2(AR,1.);float g=exp(-dot(d,d)/(L[i].z*L[i].z));c+=(c*.8+.08)*C[i]*g*L[i].w;}
  if(go<1.){
    vec2 z=(o-camB.xy)/camB.z+camB.xy+vec2(camB.w,0.);
    vec2 mt=texture2D(M,clamp(o,.001,.999)).rg;float h=mt.r;float p=go*1.16-.08;float k=smoothstep(h-.012,h+.03,p);
    float rim=smoothstep(h-.01,h+.02,p)*(1.-smoothstep(h+.03,h+.13,p));
    vec3 b=pic(B,z);c=mix(b,c+rim*(.10+.16*mt.g),k);}
  if(edge>0.){vec2 z=vec2(clamp(s.x,.02,.98),u.y<.5?.25:.75);vec3 e=texture2D(EA,z).rgb;if(go<1.)e=mix(texture2D(EB,z).rgb,e,smoothstep(0.,1.,go));e*=1.+(texture2D(M,fract(s*vec2(1.,.9))).g-.5)*.07;c=mix(c,e,edge);}
  gl_FragColor=vec4(c,1.);}`;
  let cv, gl, fx, fc, prog, U = {}, maskT, texs = new Map(), W = 0, H = 0, dpr = 1, rect = [0, 0, 1, 1], port = false, spare = .1, quality = 3.0e6, slow = 0, lastSize = null;
  let cur = null, old = null, T0 = 0, go = 1, goT = 0, goD = 1.5, live = true, dirty = true, hits = [], P = [], fxd = 1, onframe = null;
  const now = () => performance.now() / 1000;

  function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function setup() {
    gl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(prog, i), k = a.name.replace('[0]', ''); U[k] = gl.getUniformLocation(prog, a.name); }
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.M, 2); gl.uniform1i(U.EA, 3); gl.uniform1i(U.EB, 4); maskT = strokes(); texs.clear(); return true;
  }
  const filt = () => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
  /* when each point gets painted: six broad zig-zag strokes with bristle streaks and ragged edges */
  function strokes() {
    const w = 960, h = 540, d = new Uint8Array(w * h * 4), N = 6, br = []; for (let i = 0; i < 400; i++) br[i] = hash(i * 1.7);
    const nz = (x, k) => { const i = Math.floor(x), f = ease(x - i); return lerp(hash(i + k), hash(i + 1 + k), f); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x / w, Y = y / h, a = Y + X * .34 - .17 + (nz(X * 5, 3) - .5) * .07, q = clamp(a * N * .78 + .66, 0, N - .001), i = Math.floor(q), across = q - i;
      const dirn = i % 2 ? 1 - X : X, streak = nz(across * 26 + i * 60, 9) * .7 + nz(across * 70 + i * 90, 21) * .3;
      const ragged = streak * .16 * (0.6 + .4 * nz(X * 9, i * 7)), end = Math.pow(Math.abs(across - .5) * 2, 3) * .05;
      const v = clamp((i + dirn * .92 + ragged * 2.4 + end * 3) / (N + .55)); const j = (y * w + x) * 4; d[j] = v * 255; d[j + 1] = streak * 255; d[j + 3] = 255;
    }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); filt(); return t;
  }
  /* soft colours of the sky and the ground of a picture: they continue it on upright screens */
  function edges(im) {
    const c = document.createElement('canvas'), N = 32; c.width = N; c.height = 2; const g = c.getContext('2d', { willReadFrequently: true }), w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; g.imageSmoothingQuality = 'high';
    const q = document.createElement('canvas'); q.width = N; q.height = 72; const k = q.getContext('2d', { willReadFrequently: true }); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0, w, h, 0, 0, N, 72);
    const d = k.getImageData(0, 0, N, 72).data, o = new Uint8Array(N * 2 * 3);
    for (let r = 0; r < 2; r++) for (let x = 0; x < N; x++) for (let ch = 0; ch < 3; ch++) { let sum = 0, n = 0; for (let y = 0; y < 5; y++) for (let e = -9; e <= 9; e++) { const X = clamp(x + e, 0, N - 1), Y = r ? 71 - y : y, u = 1 - Math.abs(e) / 10; sum += d[(Y * N + X) * 4 + ch] * u; n += u; } o[(r * N + x) * 3 + ch] = sum / n; }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, N, 2, 0, gl.RGB, gl.UNSIGNED_BYTE, o); filt(); return t;
  }
  function tex(id) {
    let e = texs.get(id); if (e) { texs.delete(id); texs.set(id, e); return e; }
    e = { t: null, ready: false, p: null }; texs.set(id, e);
    e.p = loadImg(id).then(im => { if (texs.get(id) !== e) return; e.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); filt(); e.e = edges(im); e.ready = true; dirty = true; });
    for (const [k, v] of texs) { if (texs.size <= 6) break; if (k === id || (cur && k === cur.id) || (old && k === old.id)) continue; if (v.t) { gl.deleteTexture(v.t); gl.deleteTexture(v.e); } texs.delete(k); }
    return e;
  }
  function size(w, full, bar, st) {
    const h = full - bar, vh = h; lastSize = [w, full, bar, st]; W = w; H = h; // the painting ends where the bottom bar begins
    const max = quality; dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(max / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    fxd = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.8e6 / (w * h))); fx.width = Math.round(w * fxd); fx.height = Math.round(h * fxd); fx.style.width = w + 'px'; fx.style.height = h + 'px';
    port = w / vh < 1.32;
    // the painting: right edge fixed (the hero lives on the right), cropped on the left; upright screens: same size as the stage
    let ph = port ? st.k * 1000 : vh, pw = ph * AR; if (!port && pw < w) { pw = w; ph = w / AR; }
    const x = port ? st.ox + st.k * 1600 - pw : w - pw, y = port ? st.oy : (vh - ph) * .12; rect = [x, y, pw, ph]; spare = port ? .1 : clamp((pw - w) / pw + .012, 0, .1); dirty = true;
  }
  const toPic = (x, y) => [(x - rect[0]) / rect[2], (y - rect[1]) / rect[3]];
  /* one frame of a picture's movement: turns the scene's recipe into numbers for the shader */
  function pose(sc, t) {
    const out = { r: [], q: [], d: [], n: 0, f: [], g: [], nf: 0, l: [], c: [], nl: 0 };
    (sc.move || []).forEach(m => {
      if (out.n >= NR) return; const sp = m.sp || 1, ph = m.ph || 0, s = Math.sin(t * sp * TAU / 4 + ph), s2 = Math.sin(t * sp * TAU / 4 * 2 + ph * 1.3);
      let a = (m.rot || 0) * s, sx = (m.sx || 0) * s, sy = (m.sy || 0) * s, dx = (m.dx || 0) * s + (m.ax || 0), dy = (m.dy || 0) * (m.hop ? -Math.abs(s) : s);
      if (m.flut) a += m.flut * Math.sin(t * sp * 3.1 + ph) * .6 + m.flut * Math.sin(t * sp * 5.3 + ph) * .4;
      hits.forEach(h => { const q = t - h.t; if (q < 0 || q > 1.1) return; const e = Math.exp(-q * 3.4), z = Math.sin(q * 11) * e; const near = Math.hypot((h.x - m.x) * AR, h.y - m.y) < Math.max(m.rx, m.ry) * 1.25; if (!near) return; dy -= .03 * z * (m.k || 1); sy += .06 * z * (m.k || 1); sx -= .045 * z * (m.k || 1); a += .03 * z * (m.k || 1); });
      // pivot other than the centre
      const px = (m.px !== undefined ? (m.px - m.x) * AR : 0), py = (m.py !== undefined ? m.py - m.y : 0);
      const A = sx, B = -a, Cc = a, Dd = sy;
      out.r.push(m.x, m.y, m.rx, m.ry); out.q.push(A, B, Cc, Dd); out.d.push(dx - (A * px + B * py), dy - (Cc * px + Dd * py)); out.n++;
    });
    (sc.flow || []).slice(0, NF).forEach(m => { out.f.push(m.x, m.y, m.rx, m.ry); out.g.push(m.dx || 0, m.dy || 0, m.sp || .4, m.wob === undefined ? 1 : m.wob); out.nf++; });
    (sc.light || []).slice(0, NL).forEach((m, i) => { const f = m.blink ? Math.pow(Math.max(0, Math.sin(t * m.blink + i * 2.1)), 3) : .75 + .25 * Math.sin(t * (m.sp || 1.3) + i * 1.9) + (m.flick ? .12 * Math.sin(t * 13 + i) * Math.sin(t * 7.3) : 0); out.l.push(m.x, m.y, m.r, (m.i || .5) * f); out.c.push(...(m.c || [1, .78, .42])); out.nl++; });
    return out;
  }
  const pad = (a, n) => { while (a.length < n) a.push(0); return a; };
  /* next to a text card the camera may walk along the picture once: [[second, shift], …] */
  function tour(k, t) { if (!k) return 0; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], ease(seg(t, k[i - 1][0], k[i][0]))); return k[k.length - 1][1]; }
  function camOf(sc, t) { const c = sc.cam || {}; const k = ease(seg(t, 0, c.d || 9)), z = lerp(c.z0 || 1.015, c.z1 || 1.06, k) + .004 * Math.sin(t * .35); return [c.x === undefined ? .72 : c.x, c.y === undefined ? .3 : c.y, z, (c.pan || 0) * (k - .5) - (cur && cur.sc === sc && cur.side ? (c.far ? lerp(c.wide === undefined ? c.far : c.wide, c.far, clamp(spare / .1, 0, 1)) : Math.min(c.side || .05, spare)) + tour(c.tour, t) : 0)]; }
  function draw(t) {
    if (!cur) return; const a = tex(cur.id); if (!a.ready) return; const sc = cur.sc, lt = live ? t - T0 : (cur.still || 0);
    const p = pose(sc, lt); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform4f(U.rc, rect[0] / W, rect[1] / H, rect[2] / W, rect[3] / H); gl.uniform1f(U.port, port ? 1 : 0); gl.uniform1f(U.t, lt); gl.uniform4f(U.cam, ...camOf(sc, lt));
    gl.uniform1i(U.nr, p.n); gl.uniform4fv(U.R, pad(p.r, NR * 4)); gl.uniform4fv(U.Q, pad(p.q, NR * 4)); gl.uniform2fv(U.D, pad(p.d, NR * 2));
    gl.uniform1i(U.nf, p.nf); gl.uniform4fv(U.F, pad(p.f, NF * 4)); gl.uniform4fv(U.G, pad(p.g, NF * 4));
    gl.uniform1i(U.nl, p.nl); gl.uniform4fv(U.L, pad(p.l, NL * 4)); gl.uniform3fv(U.C, pad(p.c, NL * 3));
    let b = null; if (go < 1 && old) { b = tex(old.id); if (!b.ready) go = 1; else gl.uniform4f(U.camB, ...old.cam); }
    gl.uniform1f(U.go, old ? go : 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b && b.t ? b.t : a.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskT); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, a.e); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, b && b.e ? b.e : a.e);
    gl.drawArrays(gl.TRIANGLES, 0, 3); cur.cam = camOf(sc, lt);
  }
  /* ---------------- particles, painted as little dabs ---------------- */
  const dabs = {};
  function dab(col) { if (dabs[col]) return dabs[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.fillStyle = col; for (let j = 0; j < 3; j++) { g.globalAlpha = [.35, .6, 1][j]; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = [29, 25, 20][j] * (.88 + .2 * hash(i % 16 + j * 31 + col.length)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .94); } g.fill(); } return dabs[col] = c; }
  const put = (col, x, y, r, a, sx = 1, rot = 0) => { if (a <= 0 || r <= 0) return; fc.globalAlpha = Math.min(1, a); if (sx === 1 && !rot) fc.drawImage(dab(col), x - r, y - r, r * 2, r * 2); else { fc.save(); fc.translate(x, y); fc.rotate(rot); fc.scale(sx, 1); fc.drawImage(dab(col), -r, -r, r * 2, r * 2); fc.restore(); } };
  const FX = {
    snow(t, o, X, Y, S) { const n = o.n || 46; for (let i = 0; i < n; i++) { const z = .4 + hash(i) * .8, sp = (o.v || .05) * z, x = (hash(i + 90) + t * .008 * z * (o.wind || 1) + Math.sin(t * .6 + i) * .008) % 1, y = (hash(i + 50) + t * sp) % 1.1 - .05; put('#ffffff', X(x), Y(y), S(.0052) * z, .85 * z); } },
    sparks(t, o, X, Y, S) { const n = o.n || 22; for (let i = 0; i < n; i++) { const q = (t * .22 * (o.sp || 1) + hash(i)) % 1, a = hash(i + 7) * TAU, r = (o.r || .2) * Math.sqrt(hash(i + 3)); put(o.c || '#ffdf94', X(o.x + Math.cos(a) * r / AR), Y(o.y + Math.sin(a) * r - q * (o.up || .1)), S(.0042) * (1 + hash(i)), Math.sin(q * Math.PI) * .95); } },
    fireworks(t, o, X, Y, S) { const cols = ['#ffd98a', '#f3a7a0', '#a9d6d0', '#d9b6ef', '#ffe9c0']; (o.at || [[.2, .25], [.42, .16], [.62, .22]]).forEach((p, j) => { const T = o.every || 3.6, u = ((t + j * T / 3 + 100) % T), k = Math.floor((t + j * T / 3 + 100) / T), jx = (hash(k * 3 + j) - .5) * .08, jy = (hash(k * 5 + j) - .5) * .08; if (u < .5) { put('#ffe9c0', X(p[0] + jx), Y(lerp(.75, p[1] + jy, ease(u / .5))), S(.004), .9); return; } const q = (u - .5) / 1.9; if (q > 1) return; const R = (o.r || .15) * (1 - Math.pow(1 - q, 3)), c = cols[(k + j) % 5]; fc.lineCap = 'round'; const g = q * q * .05, thin = Math.min(1, .18 + q * 2.6); if (q < .3) { const x = X(p[0] + jx), y = Y(p[1] + jy), r = S(.03 + R * .7), G = fc.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(255,240,205,.9)'); G.addColorStop(.3, 'rgba(255,214,150,.35)'); G.addColorStop(1, 'rgba(255,214,150,0)'); fc.globalAlpha = 1 - q / .3; fc.fillStyle = G; fc.beginPath(); fc.arc(x, y, r, 0, TAU); fc.fill(); } for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 22; i++) { const h = hash(i + ring * 40 + k), a = (i + ring / 3) / 22 * TAU + j, r2 = R * [1, .7, .42][ring] * (.84 + h * .24), r1 = r2 * (.62 + q * .22); fc.globalAlpha = Math.max(0, (1 - q) * .95); fc.strokeStyle = h > .72 ? '#fff6e2' : ring === 1 ? cols[(k + j + 2) % 5] : c; fc.lineWidth = S(.0032) * thin * (1 - q * .45) * (.7 + h * .6); fc.beginPath(); fc.moveTo(X(p[0] + jx + Math.cos(a) * r1 / AR), Y(p[1] + jy + Math.sin(a) * r1 + g * .6)); fc.lineTo(X(p[0] + jx + Math.cos(a) * r2 / AR), Y(p[1] + jy + Math.sin(a) * r2 + g)); fc.stroke(); } }); },
    bubbles(t, o, X, Y, S) { const n = o.n || 14; for (let i = 0; i < n; i++) { const q = (t * .16 * (o.sp || 1) + hash(i)) % 1, x = o.x + (hash(i + 4) - .5) * (o.w || .3) + Math.sin(t * 1.3 + i) * .006, y = o.y - q * (o.h || .4), r = S(.008) * (.6 + hash(i + 8)) * (.5 + q * .7); fc.globalAlpha = Math.sin(q * Math.PI) * .9; fc.strokeStyle = '#eefaff'; fc.lineWidth = Math.max(1.2, r * .16); fc.beginPath(); fc.arc(X(x), Y(y), r, 0, TAU); fc.stroke(); fc.fillStyle = 'rgba(255,255,255,.8)'; fc.beginPath(); fc.arc(X(x) - r * .35, Y(y) - r * .35, r * .2, 0, TAU); fc.fill(); } },
    splash(t, o, X, Y, S) { const n = o.n || 26; for (let i = 0; i < n; i++) { const q = (t * (o.sp || .9) + hash(i)) % 1, k = Math.floor(t * (o.sp || .9) + hash(i)), a = -Math.PI / 2 + (hash(i + k * 7) - .5) * (o.fan || 2.2), v = (o.v || .2) * (.5 + hash(i + 5 + k)); put(o.c || '#eef8fb', X(o.x + (hash(i + 9) - .5) * (o.w || .12) + Math.cos(a) * v * q / AR), Y(o.y + Math.sin(a) * v * q + q * q * .22), S(.0055) * (1 - q * .5), (1 - q) * .9); } },
    stars(t, o, X, Y, S) { const n = o.n || 26; for (let i = 0; i < n; i++) put('#fff7dd', X(hash(i + 20)), Y(hash(i + 60) * (o.h || .5)), S(.0032) * (.7 + hash(i)), Math.pow(.5 + .5 * Math.sin(t * (1 + hash(i)) + i), 2)); },
    comet(t, o, X, Y, S) { const T = 6, q = (t % T) / 1.3; if (q > 1) return; for (let i = 0; i < 14; i++) put('#fff3cf', X(lerp(.5, .05, q) + i * .012), Y(lerp(.05, .3, q) - i * .0085), S(.006) * (1 - i / 14), (1 - i / 14) * Math.sin(q * Math.PI)); },
    leaves(t, o, X, Y, S) { const cs = ['#d9a35c', '#8aa66a', '#c8785a']; for (let i = 0; i < (o.n || 10); i++) { const q = (t * .07 + hash(i)) % 1; put(cs[i % 3], X(1.05 - q * 1.1), Y(hash(i + 2) * .8 + Math.sin(t + i) * .03), S(.008), .85, .45, t + i); } },
    papers(t, o, X, Y, S) { const cs = o.c || ['#d9a441', '#a14a5f', '#4c8f88', '#8a72ad', '#fff3dc']; for (let i = 0; i < (o.n || 26); i++) { const q = (t * .1 * (.6 + hash(i)) + hash(i + 1)) % 1; put(cs[i % cs.length], X(hash(i + 30) + Math.sin(t + i) * .012), Y(q * 1.1 - .05), S(.0075), .95, .25 + .75 * Math.abs(Math.sin(t * 2.4 + i)), t * .9 + i); } },
    swirl(t, o, X, Y, S) { for (let i = 0; i < (o.n || 30); i++) { const q = (t * (o.sp || .16) + i / (o.n || 30)) % 1, a = q * 9 + i * 2.4, r = (1 - q) * (o.r || .34); put(o.c || '#ffe3a1', X(o.x + Math.cos(a) * r / AR), Y(o.y + Math.sin(a) * r * (o.sq || .8)), S(.0045) * (.6 + (1 - q)), Math.sin(q * Math.PI) * .9); } },
    lines(t, o, X, Y, S) { fc.strokeStyle = '#fffaf0'; fc.lineCap = 'round'; for (let i = 0; i < (o.n || 9); i++) { const q = (t * (o.sp || .9) + hash(i)) % 1, k = Math.floor(t * (o.sp || .9) + hash(i)), y = hash(i + k * 13 + 3) * (o.h || .7) + (o.y0 || .1), x = lerp(1.1, -.1, q), l = .05 + hash(i) * .06; fc.globalAlpha = .5 * Math.sin(q * Math.PI); fc.lineWidth = S(.003); fc.beginPath(); fc.moveTo(X(x), Y(y)); fc.lineTo(X(x + l), Y(y - l * (o.sl || 0))); fc.stroke(); } }
  };
  function particles(t) {
    fc.setTransform(fxd, 0, 0, fxd, 0, 0); fc.globalAlpha = 1; fc.clearRect(0, 0, W, H); if (!cur) return;
    const c = cur.cam || [0, 0, 1, 0], X = x => rect[0] + ((x - c[0] - c[3]) * c[2] + c[0]) * rect[2], Y = y => rect[1] + ((y - c[1]) * c[2] + c[1]) * rect[3], S = s => s * rect[2]; // particles stay glued to the painting
    if (live && (go >= .6 || !old)) { fc.save(); if (port) { fc.beginPath(); fc.rect(0, rect[1], W, rect[3]); fc.clip(); } const sc = cur.sc; (sc.fx || []).forEach(([k, o]) => FX[k](t - T0 + 20, o || {}, X, Y, S)); fc.restore(); }
    // bursts from taps and right answers (stay on top of everything)
    P = P.filter(p => t - p.t < p.life); P.forEach(p => { const q = (t - p.t) / p.life, d = t - p.t; put(p.c, p.x + p.vx * d * (1 - q * .4), p.y + p.vy * d + 420 * p.g * d * d, p.r * (1 - q * .4), 1 - q * q, p.f ? .3 + .7 * Math.abs(Math.sin(d * 7 + p.vx)) : 1, p.f ? d * 4 : 0); });
    fc.globalAlpha = 1;
  }
  function burst(x, y, o = {}) { const cs = o.c || ['#ffdf94', '#fff6e2', '#e9b96a']; for (let i = 0; i < (o.n || 14); i++) { const a = Math.random() * TAU, v = (o.v || 170) * (.35 + Math.random() * .8); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 60), g: o.g === undefined ? .55 : o.g, r: (o.r || 6) * (.6 + Math.random() * .8), c: cs[i % cs.length], t: now(), life: (o.life || .9) * (.7 + Math.random() * .5), f: o.f }); } dirty = true; }
  let raf = 0, spf = 0, fps = 0, last = 0;
  function loop() {
    raf = requestAnimationFrame(loop); const t = now(); if (last) { const d = Math.min(.1, t - last); spf = spf * .95 + d * .05; slow = live && d > 1 / 36 ? slow + 1 : Math.max(0, slow - 2); } last = t;
    if (slow > 80 && quality > 1.3e6) { quality *= .66; slow = 0; size(...lastSize); } // an older tablet: fewer pixels, same smooth motion
    if (onframe) onframe(t);
    if (go < 1) { const a = cur && tex(cur.id); if (a && a.ready) { if (!goT) goT = t; go = clamp((t - goT) / goD); go = go >= 1 ? 1 : go; dirty = true; if (go >= 1) { old = null; } } }
    if (hits.length) hits = hits.filter(h => t - T0 - h.t < 1.2);
    if (live || dirty || P.length) { if (live || dirty || go < 1) draw(t); particles(t); fxClean = true; dirty = false; } else if (fxClean) { particles(t); fxClean = false; }
  }
  let fxClean = false;
  /* show a picture; alive=false: a quiet picture for working slides */
  function show(id, o = {}) {
    const alive = o.alive !== false; if (cur && cur.id === id && cur.side === !!o.side && !o.force) { if (live !== alive) { live = alive; T0 = now() - (alive ? cur.still : 0); } dirty = true; return tex(id).p; }
    if (cur && tex(cur.id).ready && !o.cut) { old = cur; go = 0; goT = 0; goD = o.d || 1.35; } else { old = null; go = 1; }
    cur = { id, sc: SCENES[id] || {}, still: (SCENES[id] || {}).still || 0, side: !!o.side }; cur.cam = camOf(cur.sc, 0); live = alive; T0 = now(); hits = []; dirty = true; return tex(id).p;
  }
  function poke(cx, cy) { if (!cur || !live) return; const c = cur.cam || [0, 0, 1, 0], [a, b] = toPic(cx, cy), x = (a - c[0]) / c[2] + c[0] + c[3], y = (b - c[1]) / c[2] + c[1]; hits.push({ x, y, t: now() - T0 }); burst(cx, cy, cur.sc.poke || {}); }
  return {
    init(a, b) { cv = a; fx = b; fc = fx.getContext('2d'); try { if (!setup()) return false; } catch (e) { console.error('WebGL: ' + e.message); return false; } cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { setup(); dirty = true; }); loop(); return true; },
    size, show, poke, burst, preload: id => { if (id) return tex(id).p; }, get cur() { return cur && cur.id; }, get busy() { return go < 1; }, get fps() { return spf ? 1 / spf : 0; }, set frame(f) { onframe = f; }, get port() { return port; }, get rect() { return rect; }, wake() { dirty = true; }, get t() { return now() - T0; }
  };
})();
