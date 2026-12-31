const $ = id => document.getElementById(id);
/* The dragon on the first and the last page: one rendered picture on a fine mesh.
   The mesh sways, so the head nods, the jaw works, the mane and the whiskers wave; the eyes blink (a second small picture). */
const Dragon = (() => {
  const cv = $('dragon'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // places in the picture of the dragon, 0..1: middle of the face, radius of the head, line of the mouth
  const VS = `attribute vec2 p; uniform vec2 size, c; uniform float R, t, roar; varying vec2 uv;
  void main() {
    uv = p; vec2 q = p * size, d = q - c * size; float r = length(d) / R, a = atan(d.y, d.x);
    float head = 1. - smoothstep(1.25, 2.3, r);
    // the body: a slow wave that runs from the head to the tail
    float s = length(d) / R;
    vec2 o = vec2(.022 * sin(t * .9 - s * 1.1), .05 * sin(t * .9 - s * 1.1 + .7)) * R * (1. - head) * smoothstep(1.2, 2.6, r);
    // the head: a nod and a turn round the neck
    float an = (.022 * sin(t * .9 + .4) - .05 * roar) * head;
    vec2 n = d - vec2(.35, -.5) * R;
    o += (mat2(cos(an), sin(an), -sin(an), cos(an)) * n - n);
    o += vec2(.018 * sin(t * .55), .035 * sin(t * .9)) * R * head;
    // the jaw
    float jaw = smoothstep(.12, .62, d.y / R) * (1. - smoothstep(.45, .85, abs(d.x) / R)) * (1. - smoothstep(1.1, 1.7, r));
    o.y += jaw * R * (.035 * sin(t * 1.35 + 1.) + .14 * roar);
    // hair and whiskers
    float hair = smoothstep(.72, 1.25, r) * (1. - smoothstep(1.6, 2.2, r));
    o += vec2(sin(t * 1.7 + a * 3. + r * 2.), cos(t * 1.45 + a * 4.)) * R * .022 * hair;
    float wh = smoothstep(.95, 1.5, abs(d.x) / R) * (1. - smoothstep(.45, .8, abs(d.y) / R));
    o.y += sin(t * 1.9 - abs(d.x) / R * 3.) * R * .03 * wh;
    vec2 z = (q + o) / size * 2. - 1.;
    gl_Position = vec4(z.x, -z.y, 0., 1.);
  }`;
  const FS = `precision mediump float; varying vec2 uv; uniform sampler2D a, b; uniform vec4 box; uniform float blink;
  void main() {
    vec4 k = texture2D(a, uv); vec2 q = (uv - box.xy) / box.zw;
    if (blink > .01 && q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) {
      vec2 e = smoothstep(vec2(0.), vec2(.06), q) * smoothstep(vec2(0.), vec2(.06), 1. - q);
      k = mix(k, texture2D(b, q), blink * e.x * e.y);
    }
    gl_FragColor = k;
  }`;
  let gl, U = {}, count = 0, id = 0, ready = false, pic = null, lidPic = null, t0 = 0, roarAt = -9, blinkAt = 2.2, on = false;
  // a tablet may take the drawing memory away while the page is in the background: draw everything anew
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(id); id = 0; ready = false; });
  cv.addEventListener('webglcontextrestored', () => { if (pic) { start(pic); } });
  function start(im) {
    pic = im;
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) { cv.getContext('2d').drawImage(im, 0, 0); return; }          // without WebGL: a still dragon
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); gl.useProgram(P);
    ['size', 'c', 'R', 't', 'roar', 'a', 'b', 'box', 'blink'].forEach(n => { U[n] = gl.getUniformLocation(P, n); });
    const nx = 72, ny = 56, v = [], f = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; f.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(f), gl.STATIC_DRAW);
    count = f.length;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex(0, im); tex(1, im);
    if (lidPic) tex(1, lidPic);
    gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1);
    gl.uniform2f(U.size, cv.width, cv.height);
    gl.uniform2f(U.c, DRAGON.face[0], DRAGON.face[1]); gl.uniform1f(U.R, DRAGON.face[2] * cv.width);
    gl.uniform4f(U.box, ...DRAGON.lid);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ready = true;
    t0 = performance.now();
    draw(0);
    if (on) run(true);
  }
  function tex(unit, im) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function draw(t, shut) {
    const r = t - roarAt, roar = r > 0 && r < 1.8 ? Math.sin(Math.min(1, r / .45) * Math.PI / 2) * (1 - Math.max(0, (r - .9) / .9)) ** 1.5 : 0;
    if (t > blinkAt + .26) blinkAt = t + 2.4 + Math.random() * 3.4;
    const b = t - blinkAt, blink = lidPic && b > 0 ? Math.min(1, Math.min(b, .26 - b) / .07) : 0;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.t, t); gl.uniform1f(U.roar, roar); gl.uniform1f(U.blink, shut === undefined ? Math.max(0, blink) : shut);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }
  const frame = n => { draw((n - t0) / 1000); id = requestAnimationFrame(frame); };
  function run(v) {
    on = v;
    cancelAnimationFrame(id); id = 0;
    if (v && ready && !calm) id = requestAnimationFrame(frame);
  }
  return {
    run, start,
    lid(im) { lidPic = im; if (ready) tex(1, im); },
    roar() { roarAt = (performance.now() - t0) / 1000; blinkAt = roarAt + 1.5; },
    at(t, shut) { if (ready) { cancelAnimationFrame(id); draw(t, shut); } },     // for checks
    ok: () => ready,
  };
})();
