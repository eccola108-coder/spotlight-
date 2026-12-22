/* The snow globe itself: one canvas under the whole page, real glass, real snow. A slide only says
   "stand here" (slot) and "show this world" (show); the globe shakes, whites out and the world changes. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { U, M, C, V, G, Gold, ring, paint, rng, sleigh, deer, put, HEAD } from './toys.js';
import { WORLDS, MOOD } from './worlds.js';
import { tool } from './input.js';

const { PI, sin, cos } = Math, SPAN = 2.52, CAM = V(0, 1.2, 7.1), AIM = V(0, -.155, 0), DIST = CAM.distanceTo(AIM), TAN = SPAN / 2 / DIST;
export const GLASS = Math.tan(Math.asin(1 / DIST)) / TAN / 2;                 // glass radius as a part of the slot size
const FLOOR = -.44, SNOW_N = 260;
const NOISE = `float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export class Globe {
  constructor(canvas, { low = false } = {}) {
    this.cv = canvas; this.low = low;
    const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    const s = this.s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .42; pm.dispose();
    this.cam = new THREE.PerspectiveCamera(Math.atan(TAN) * 360 / PI, 1, 1, 20); this.cam.position.copy(CAM); this.cam.lookAt(AIM);
    this.key = new THREE.DirectionalLight('#fff', 2.4); this.key.position.set(-2.1, 3.6, 3.2); this.key.castShadow = true; const c = this.key.shadow; c.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); Object.assign(c.camera, { left: -1.25, right: 1.25, top: 1.25, bottom: -1.25, near: 1, far: 9 }); c.bias = -.0006; c.normalBias = .012; c.radius = 5; s.add(this.key, this.key.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#ccc', 1.2); s.add(this.hemi);
    this.body = G(s); this.body.position.y = -1.12; this.spin = G(this.body, 0, 1.12, 0); this.world = G(this.spin, 0, FLOOR, 0);
    this.lamps = [0, 1].map(() => { const l = new THREE.PointLight('#fff', 0, 1.5, 1.8); this.world.add(l); return l; });
    this.buildShell(); this.buildSnow();
    this.cache = {}; this.cur = null; this.id = null; this.t = 0; this.last = 0; this.rot = 0; this.vr = 0; this.tilt = 0; this.vt = 0; this.pull = 0; this.held = false; this.boost = 0;
    this.slotR = { x: 0, y: 0, s: 400 }; this.dpr = 1; this.slow = 0; this.todo = []; this.ready = new Set(); this.fr = 0; this.sum = this.cnt = 0; this.still0 = true; this.rest0 = 0; this.white.visible = false;
    this.resize(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }

  buildShell() {
    const g = this.spin, wood = paint(1024, 256, (x, w, h) => { x.fillStyle = '#8a6047'; x.fillRect(0, 0, w, h); const r = rng(11); for (let i = 0; i < 170; i++) { const y = r() * h, a = r() * 5 + 1, p = r() * 9; x.strokeStyle = r() > .5 ? `rgba(70,42,28,${.05 + r() * .14})` : `rgba(206,160,122,${.05 + r() * .12})`; x.lineWidth = .7 + r() * 2.2; x.beginPath(); for (let k = 0; k <= 32; k++) x.lineTo(k / 32 * w, y + sin(k / 32 * PI * 2 * (1 + (i % 3)) + p) * a); x.stroke(); } });
    wood.wrapS = THREE.RepeatWrapping; wood.repeat.set(2, 1);
    const pts = [[.70, -.68], [.785, -.68], [.80, -.695], [.80, -.735], [.822, -.755], [.834, -.775], [.834, -.99], [.846, -1.01], [.90, -1.04], [.912, -1.055], [.912, -1.105], [.90, -1.12], [0, -1.12]].map(p => new THREE.Vector2(...p));
    const base = new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 96), new THREE.MeshPhysicalMaterial({ map: wood, roughness: .5, clearcoat: .55, clearcoatRoughness: .32, envMapIntensity: 1.1 })); base.castShadow = base.receiveShadow = true; g.add(base);
    [[.757, -.668, .026], [.838, -.768, .009], [.838, -.997, .009]].forEach(([r, y, t]) => { const q = ring(g, r, t, Gold(), 0, y, 0); q.geometry.dispose(); q.geometry = new THREE.TorusGeometry(r, t, 14, 110); q.rotation.x = PI / 2; });
    const a = 1.12, plate = new THREE.Mesh(new THREE.CylinderGeometry(.842, .842, .185, 40, 1, true, -a / 2, a), new THREE.MeshStandardMaterial({ metalness: .35, roughness: .38, envMapIntensity: 1.1 })); plate.position.y = -.883; plate.receiveShadow = true; g.add(plate); this.plate = plate; this.plates = {};
    /* inside: sky or wallpaper, ground, blizzard */
    this.sky = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, stars: { value: 0 }, room: { value: 0 } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.975, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: this.sky, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,low;uniform float stars,room;varying vec3 p;${NOISE}
      void main(){vec3 d=normalize(p);float a=atan(d.x,-d.z);vec3 c=mix(low,top,smoothstep(-.34,.82,d.y));
      if(room>.5){float s=smoothstep(.42,.5,abs(fract(a*4.6)-.5));c=mix(c,mix(c,low,.28),s*.75);c=mix(c,low*1.03,smoothstep(-.29,-.3,d.y));c*=1.-.1*(smoothstep(-.285,-.29,d.y)-smoothstep(-.3,-.305,d.y));}
      else{float h1=-.13+.055*sin(a*2.6+1.3)+.03*sin(a*5.3),h2=-.24+.045*sin(a*3.1+4.)+.02*sin(a*7.);vec3 w=mix(low,vec3(1.),.42);c=mix(c,mix(c,w,.6),smoothstep(h1+.012,h1-.012,d.y));c=mix(c,mix(w,low,.2),smoothstep(h2+.012,h2-.012,d.y));
      if(stars>.5){vec2 g=vec2(a*9.,d.y*13.),i=floor(g),f=fract(g)-.5;float r=h3(vec3(i,3.));vec2 o=vec2(h3(vec3(i,7.)),h3(vec3(i,9.)))*.7-.35;c+=vec3(1.,.95,.82)*smoothstep(.09,.0,length((f-o)*vec2(cos(d.y)*1.1,1.)))*step(.55,r)*smoothstep(-.05,.2,d.y)*(.5+r*.5);}}
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); g.add(dome);
    const R = Math.sqrt(.965 ** 2 - FLOOR ** 2), th = Math.acos(FLOOR / .965), disc = lift => { const q = new THREE.RingGeometry(.0001, R, 80, 14); q.rotateX(-PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.hypot(x, z) / R; p.setY(i, lift ? .006 * sin(x * 9) * cos(z * 8) + .035 * Math.pow(e, 9) : 0); } q.computeVertexNormals(); return q; };
    const mk = (mat, side, l) => { const w = G(g), t = new THREE.Mesh(disc(l), mat); t.position.y = FLOOR; t.receiveShadow = true; const cp = new THREE.Mesh(new THREE.SphereGeometry(.965, 64, 14, 0, PI * 2, th, PI - th), side); w.add(t, cp); return w; };
    const plank = paint(1024, 1024, (x, w, h) => { const r = rng(5); for (let i = 0; i < 9; i++) { const y = i * h / 9, k = r(); x.fillStyle = `hsl(${24 + k * 4},${34 + k * 6}%,${57 + k * 7}%)`; x.fillRect(0, y, w, h / 9); x.strokeStyle = 'rgba(92,58,40,.13)'; for (let j = 0; j < 9; j++) { x.lineWidth = .8 + r() * 1.6; const yy = y + r() * h / 9; x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * .3, yy + r() * 8 - 4, w * .6, yy + r() * 8 - 4, w, yy); x.stroke(); } x.fillStyle = 'rgba(80,50,36,.5)'; x.fillRect(0, y, w, 2.5); x.fillRect(r() * w, y, 2.5, h / 9); } });
    this.ground = { snow: mk(M('#f3f6fa', { roughness: .97 }), M('#e6ecf3', { roughness: .97 }), true), wood: mk(new THREE.MeshStandardMaterial({ map: plank, roughness: .7, envMapIntensity: .6 }), M('#b48563', { roughness: .7 }), false) };
    this.storm = { k: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Color('#f4f7fb') } };
    this.white = new THREE.Mesh(new THREE.SphereGeometry(.955, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.storm, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float k,t;uniform vec3 c;varying vec3 p;${NOISE}\nvoid main(){float a=t*2.4;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=p;q.xz=m*q.xz;float n=n3(q*3.2+vec3(0.,-t*1.5,0.))*.6+n3(q*8.+vec3(0.,-t*2.,0.))*.3+n3(q*19.)*.1;float al=smoothstep(0.,.42,k*1.45-n*.98+.0);gl_FragColor=vec4(c*(.93+.07*n),al*smoothstep(0.,.08,k));\n#include <colorspace_fragment>\n}` })); this.white.renderOrder = 5; g.add(this.white);
    /* the glass: rim light, a soft window, a warm bounce from the table */
    const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec3 n,v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader: `varying vec3 n,v;float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
      void main(){vec3 N=normalize(n);float f=1.-max(dot(N,normalize(v)),0.);float rim=pow(f,3.2);vec3 c=vec3(0.);float a=0.;
      vec3 rc=mix(vec3(1.,.93,.86),vec3(.93,.97,1.),smoothstep(-.6,.6,N.y));float ra=rim*.62;c+=rc*ra;a+=ra;
      float ed=smoothstep(.80,.985,f);vec3 ec=vec3(.52,.55,.66);c=mix(c,ec*.5,ed*.5);a=mix(a,.6,ed*.5);
      vec2 q=N.xy-vec2(-.47,.5);q=vec2(q.x*.82+q.y*.42,q.y*.92-q.x*.38);q.x+=q.y*q.y*.5;float w=smoothstep(.012,-.012,bx(q,vec2(.105,.16),.035))*smoothstep(.004,.013,abs(q.x))*smoothstep(.004,.013,abs(q.y-.01));float wa=w*mix(.24,.5,smoothstep(-.16,.16,q.y));c=c*(1.-wa)+vec3(1.)*wa;a=a+wa*(1.-a);
      float cr=smoothstep(.05,.0,abs(length(N.xy-vec2(.03,-.03))-.89))*smoothstep(.25,.95,dot(normalize(N.xy),normalize(vec2(.75,-.62))));float ca=cr*.3;c=c*(1.-ca)+vec3(1.,.96,.9)*ca;a=a+ca*(1.-a);
      float hz=smoothstep(.2,1.,N.y)*.05;c+=hz;a+=hz;gl_FragColor=vec4(c,a);\n}` })); glass.renderOrder = 6; g.add(glass);
    /* shadow on the table */
    const sh = paint(256, 256, x => { const q = x.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(66,44,52,.62)'); q.addColorStop(.52, 'rgba(66,44,52,.46)'); q.addColorStop(.68, 'rgba(66,44,52,.16)'); q.addColorStop(1, 'rgba(66,44,52,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.7), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, toneMapped: false })); pl.rotation.x = -PI / 2; pl.position.set(.08, -1.122, .02); pl.renderOrder = -1; this.s.add(pl); this.shadow = pl;
  }

  buildSnow() {
    const n = this.low ? 170 : SNOW_N, r = rng(3), pos = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n); this.f = [];
    for (let i = 0; i < n; i++) { const a = r() * PI * 2, q = Math.sqrt(r()) * .78; this.f.push({ x: cos(a) * q, y: FLOOR - 1, z: sin(a) * q, vx: 0, vy: 0, vz: 0, s: r() * PI * 2, w: .6 + r() * .8, d: true, few: i < 34 }); sz[i] = .55 + r() * r() * 1.1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('al', new THREE.BufferAttribute(al, 1));
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: U.px }, vertexShader: 'attribute float sz,al;varying float a;uniform float px;void main(){vec4 q=modelViewMatrix*vec4(position,1.);a=al;gl_Position=projectionMatrix*q;gl_PointSize=px*.026*sz;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*smoothstep(1.,.35,d)*.95);}' }));
    this.snow.frustumCulled = false; this.snow.renderOrder = 3; this.spin.add(this.snow); this.energy = 0; this.falling = 1;
  }
  stepSnow(dt) {
    const p = this.snow.geometry.attributes.position, al = this.snow.geometry.attributes.al, E = this.energy, t = this.t; this.energy = Math.max(0, E - dt * .5);
    for (let i = 0; i < this.f.length; i++) { const f = this.f[i];
      if (f.d) { al.array[i] = Math.max(0, al.array[i] - dt * 1.2); if (E > .5 && Math.random() < dt * 14) { f.d = false; const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * .75; f.x = cos(a) * q; f.z = sin(a) * q; f.y = FLOOR + .03; f.vy = .9 + Math.random() * 1.5; }
        else if (this.falling && (f.few || this.boost) && Math.random() < dt * (this.boost ? .9 : .22)) { f.d = false; const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * .6; f.x = cos(a) * q; f.z = sin(a) * q; f.y = Math.sqrt(.86 - q * q); f.vx = f.vz = 0; f.vy = -.1; } }
      else { al.array[i] = Math.min(1, al.array[i] + dt * 3.5); const sw = E * 3.4; f.vx += (-f.z * sw * 1.7 - f.x * sw * .35 + sin(t * 1.3 + f.s) * (.05 + E * 1.7)) * dt * 2.4; f.vz += (f.x * sw * 1.7 - f.z * sw * .35 + cos(t * 1.1 + f.s * 2) * (.05 + E * 1.7)) * dt * 2.4; f.vy += (-.36 * f.w + E * 2.1 * sin(t * 3.1 + f.s * 3)) * dt * 2; const k = Math.exp(-dt * 2.2); f.vx *= k; f.vy *= k; f.vz *= k;
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; const R = Math.hypot(f.x, f.y, f.z); if (R > .925) { const m = .925 / R; f.x *= m; f.y *= m; f.z *= m; f.vx *= .5; f.vz *= .5; f.vy *= .4; } if (f.y < FLOOR + .008) { f.y = FLOOR + .008; if (E < .5) f.d = true; else f.vy = .6 + Math.random(); } }
      p.array[i * 3] = f.x; p.array[i * 3 + 1] = f.y; p.array[i * 3 + 2] = f.z; }
    p.needsUpdate = al.needsUpdate = true;
  }

  /* ---------- the words on the brass plate ---------- */
  setPlate(txt) {
    if (this.txt === txt) return; this.txt = txt;
    const map = this.plates[txt] || (this.plates[txt] = paint(1024, 200, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); ['#d9b476', '#ecd09a', '#cfa765', '#e6c88f', '#c99e5c'].forEach((c, i) => g.addColorStop(i / 4, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(104,66,34,.6)'; x.lineWidth = 5; x.strokeRect(15, 15, w - 30, h - 30); [38, w - 38].forEach(q => { x.beginPath(); x.arc(q, h / 2, 9, 0, 7); x.fillStyle = 'rgba(104,66,34,.65)'; x.fill(); });
      let s = 118; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `800 ${s}px ${HEAD}`; s -= 3; } while (x.measureText(txt).width > w - 150); x.fillStyle = 'rgba(255,244,214,.8)'; x.fillText(txt, w / 2, h / 2 + 7); x.fillStyle = '#55341f'; x.fillText(txt, w / 2, h / 2 + 4); }));
    this.plate.material.map = map; this.plate.material.needsUpdate = true;
  }

  /* ---------- worlds ---------- */
  make(id) { if (this.cache[id]) return this.cache[id]; const g = new THREE.Group(); g.visible = false; const w = WORLDS[id](g); w.g = g; w.id = id; if (w.loop) w.tl.repeat(-1).repeatDelay(w.loop); this.world.add(g); return this.cache[id] = w; }
  /* Worlds are made ahead of time, one by one and only in quiet moments: never while a page turns, somebody speaks or a hand writes.
     Each is drawn once, tiny and unseen (the real frame follows at once), so later nothing is left to send to the graphics chip. */
  prepare(ids, first) { ids = [...new Set(ids)].filter(id => WORLDS[id] && !this.ready.has(id)); this.todo = first ? [...ids, ...this.todo.filter(id => !ids.includes(id))] : [...this.todo.filter(id => !ids.includes(id)), ...ids]; }
  prime(id) {
    if (this.ready.has(id)) return; this.ready.add(id); const c = this.cur, w = this.make(id); if (w === c) return; const r = this.r, gr = this.ground, a = gr.wood.visible, b = gr.snow.visible, off = [];
    try { w.g.traverse(o => { if (!o.visible) { off.push(o); o.visible = true; } }); if (c) c.g.visible = false; gr.wood.visible = w.ground === 'wood'; gr.snow.visible = !gr.wood.visible; r.setViewport(0, 0, 16, 16); r.shadowMap.needsUpdate = true; r.render(this.s, this.cam); } catch (e) {}
    off.forEach(o => { o.visible = false; }); w.g.visible = false; if (c) c.g.visible = true; gr.wood.visible = a; gr.snow.visible = b; r.setViewport(0, 0, this.W, this.H); this.fr = 0;
  }
  calm(now) { return now > this.rest0 && performance.now() - tool.at > 900 && !this.held && !(this.sw && this.sw.isActive()) && !gsap.isTweening(this.slotR) && ((this.fly && this.fly.visible) || !((this.extra && this.extra.live) || this.energy > .3 || (this.cur && this.cur.tl.isActive()))); }
  mood(name) { const m = MOOD[name]; this.sky.top.value.set(m.top); this.sky.low.value.set(m.low); this.sky.stars.value = m.stars || 0; this.sky.room.value = m.room || 0; this.key.color.set(m.key); this.key.intensity = m.kp; this.hemi.color.set(m.hs); this.hemi.groundColor.set(m.hg); this.hemi.intensity = m.hp; this.night = !!m.stars; }
  put(id, at = 0) { const w = this.make(id); if (this.cur && this.cur !== w) { this.cur.g.visible = false; this.cur.tl.pause(); } this.cur = w; this.id = id; this.ready.add(id); this.fr = 0; w.g.visible = true; this.mood(w.mood); const wood = w.ground === 'wood'; this.ground.wood.visible = wood; this.ground.snow.visible = !wood; this.falling = !wood; w.tl.pause(at === 'end' ? w.tl.duration() : at); return w; }
  /* shake → blizzard → another world */
  show(id, { plate = '', play = true, at = 0, after = null } = {}) {
    if (this.sw) this.sw.kill(); if (!this.cur) { this.put(id, play ? 0 : at); this.setPlate(plate); if (play) this.cur.tl.play(0); after && after(); return; }
    this.jolt(1); this.energy = 1.25; this.white.visible = true; const S = this.storm.k;
    this.sw = gsap.timeline().to(S, { value: 1, duration: .42, ease: 'power2.in' }).add(() => { this.put(id, play ? 0 : at); this.setPlate(plate); after && after(); }).to(S, { value: 0, duration: .95, ease: 'power1.inOut' }, '+=.06').add(() => { if (play) this.cur.tl.play(0); }, '-=.45').add(() => { this.white.visible = false; });
  }
  replay() { if (!this.cur || (this.sw && this.sw.isActive())) return; this.jolt(1); this.energy = 1.15; const w = this.cur; w.tl.pause(); this.sw = gsap.timeline(); this.white.visible = true; this.sw.to(this.storm.k, { value: .8, duration: .3, ease: 'power2.in' }).add(() => w.tl.pause(0)).to(this.storm.k, { value: 0, duration: .7, ease: 'power1.inOut' }).add(() => w.tl.play(0), '-=.35').add(() => { this.white.visible = false; }); }
  jolt(k) { this.vt += (Math.random() < .5 ? -1 : 1) * 1.5 * k; this.vr += (Math.random() < .5 ? -1 : 1) * 2.4 * k; }

  /* ---------- where it stands ---------- */
  slot(x, y, s, now = false) { gsap.killTweensOf(this.slotR); if (now) { Object.assign(this.slotR, { x, y, s }); this.view(); } else gsap.to(this.slotR, { x, y, s, duration: .8, ease: 'power3.inOut', onUpdate: () => this.view() }); }
  view() { const { x, y, s } = this.slotR; this.cam.setViewOffset(s, s, -x, -y, this.W, this.H); U.px.value = s / SPAN * this.dpr; }
  resize(W = innerWidth, H = innerHeight) { this.W = W; this.H = H; const cap = Math.sqrt((this.low ? 1.7e6 : 2.9e6) / (W * H)), top = Math.min(window.devicePixelRatio || 1, 2, cap); this.dpr = Math.max(1, Math.min(top, 1.2), top - this.slow); this.r.setPixelRatio(this.dpr); this.r.setSize(W, H, false); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; this.view(); }
  circle() { const { x, y, s } = this.slotR, v = V(0, 0, 0).applyMatrix4(this.cam.matrixWorldInverse); return { x: x + s / 2 + v.x / -v.z / TAN * s / 2, y: y + s / 2 - v.y / -v.z / TAN * s / 2, r: GLASS * s, s }; }
  px(v) { const q = v.clone().project(this.cam); return [(q.x + 1) / 2 * this.W, (1 - q.y) / 2 * this.H]; }
  /* front edge of the gold ring, in glass radii – the frost stops there */
  collar() { const c = this.circle(), o = []; for (let i = 0; i <= 40; i++) { const a = -PI * .415 + i / 40 * PI * .83, p = this.px(V(sin(a) * .783, -.655, cos(a) * .783)); o.push([(p[0] - c.x) / c.r, (p[1] - c.y) / c.r]); } o.unshift([-1.3, o[0][1]]); o.push([1.3, o[o.length - 1][1]]); return o; }
  hit(px, py) { const c = this.circle(); return Math.hypot(px - c.x, py - c.y) < c.r * 1.02 || (Math.abs(px - c.x) < c.r * .92 && py > c.y && py < c.y + c.r * 1.22); }

  /* Santa's sleigh flies around the glass (cover only) */
  orbit(on) {
    if (on && !this.fly) { const g = this.fly = G(this.s, 0, .1, 0); g.rotation.set(.16, 0, -.1); this.train = G(g); const R = 1.36, at = (o, a, s) => { const h = G(this.train); h.rotation.y = a; o.scale.multiplyScalar(s); o.position.set(0, 0, R); h.add(o); return o; }; const sl = at(sleigh(), 0, .82); sl.rotation.y = 0; [.36, .6].forEach(a => { const d = at(deer(1), a, .92); d.rotation.y = PI / 2; d.position.y = -.02; (this.deers = this.deers || []).push(d); }); const rg = new THREE.TorusGeometry(R, .0055, 8, 40, .5); rg.rotateX(PI / 2); const re = new THREE.Mesh(rg, Gold()); re.position.y = .215; re.rotation.y = .62 - PI / 2; this.train.add(re); this.rein = re; }
    if (this.fly) { this.fly.visible = true; gsap.killTweensOf(this.fly.scale); gsap.to(this.fly.scale, { x: on ? 1 : .001, y: on ? 1 : .001, z: on ? 1 : .001, duration: .6, ease: on ? 'back.out(1.3)' : 'power2.in', onComplete: () => { this.fly.visible = on; } }); }
  }

  busy() { return this.held || (this.extra && this.extra.busy()) || this.energy > .02 || Math.abs(this.vr) + Math.abs(this.vt) > .02 || (this.sw && this.sw.isActive()) || (this.cur && this.cur.tl.isActive()) || gsap.isTweening(this.slotR) || (this.fly && this.fly.visible); }
  loop(now) {
    requestAnimationFrame(this.loop); if (this.stop || document.hidden) { this.last = now; this.still0 = true; return; }
    const raw = now - this.last, busy = this.busy(); if (raw < (busy ? 11 : 30)) return; this.last = now;                                    // 60 pictures a second at most (also on a 120 Hz iPad), 30 when all is quiet
    if (busy && !this.still0) this.pace(raw); this.still0 = !busy;
    if (this.todo.length && this.calm(now)) { this.prime(this.todo.shift()); this.rest0 = performance.now() + (this.fly && this.fly.visible ? 60 : 140); this.still0 = true; }
    const dt = Math.min(.05, raw / 1000), n = this.fr++, sh = this.r.shadowMap; this.step(dt); sh.needsUpdate = n < 2 || n % 2 === 0; this.r.render(this.s, this.cam);   // shadows take turns: the globe, then the friends
    if (this.extra) { sh.needsUpdate = n < 2 || n % 2 === 1; this.extra.draw(this.r, dt); }                                                    // part 2: the two friends stand next to the globe
  }
  /* the iPad cannot keep up: a slightly softer picture, but smooth */
  pace(raw) { if (raw > 150) return; this.sum += raw; if (++this.cnt < 45) return; const a = this.sum / this.cnt; this.sum = this.cnt = 0; if (a < 21 || this.dpr <= Math.min(window.devicePixelRatio || 1, 1.2)) return; this.slow += .25; this.resize(this.W, this.H); }
  step(dt) {
    this.t += dt; this.storm.t.value = this.t; const goal = this.held ? this.pull : 0; this.vr += ((goal - this.rot) * (this.held ? 160 : 46) - this.vr * (this.held ? 22 : 7.5)) * dt; this.rot += this.vr * dt; this.vt += (-this.tilt * 170 - this.vt * 9) * dt; this.tilt += this.vt * dt; this.spin.rotation.y = this.rot; this.body.rotation.z = this.tilt; this.shadow.scale.setScalar(1 - Math.abs(this.tilt) * .5);
    this.stepSnow(dt); const w = this.cur; if (w) { w.idle && w.idle(this.t, w.tl.progress() > .985); const L = w.g.userData.lamps || []; this.lamps.forEach((l, i) => { const q = L[i]; if (q) { l.position.copy(q.position); l.color.copy(q.color); l.intensity = q.intensity; l.distance = q.distance; } else l.intensity = 0; }); }
    if (this.fly && this.fly.visible) { this.train.rotation.y = this.t * .5; this.fly.position.y = .1 + sin(this.t * 1.1) * .03; this.deers.forEach((d, i) => { d.position.y = -.02 + Math.abs(sin(this.t * 4 + i * 1.2)) * .035; }); }
  }
  /* a still picture of a world, for the contents page and the picture questions */
  still(id, size = 480) { this.stop = true; if (this.fly) this.fly.visible = false; this.slow = 0; this.resize(size, size); this.dpr = 1; this.r.setPixelRatio(1); this.r.setSize(size, size, false); this.slot(0, 0, size, true); const w = this.put(id); this.setPlate(''); this.plate.visible = this.shadow.visible = this.white.visible = false; this.energy = 0; this.rot = this.vr = this.tilt = this.vt = 0; w.tl.pause(Math.min(w.thumb || 0, w.tl.duration())); this.f.forEach((f, i) => { f.d = true; }); this.snow.visible = false; for (let i = 0; i < 3; i++) this.step(.02); this.rot = this.vr = 0; this.spin.rotation.y = 0; this.r.shadowMap.needsUpdate = true; this.r.render(this.s, this.cam); return this.cv.toDataURL('image/png'); }
}
