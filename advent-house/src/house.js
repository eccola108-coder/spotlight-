/* The gingerbread house: one canvas under the whole page. Twelve numbered windows, two bay windows, a door with a kitchen
   behind it, a snowy yard and two little countries in the sky. A slide only says "fly there and show this little world". */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import * as T from '../../new-year/src/toys.js';
import { tool } from '../../new-year/src/input.js';
import { WORLDS, MOOD } from './scenes.js';
import { stripes, snowman } from './folk.js';
const { U, V, G, C, M, Gold, Glow, Flat, box, ball, egg, cyl, tube, extrude, star, tree, gift, sleigh, deer, put, bake, rng, paint, fir, ring, HEAD } = T;
const { PI, sin, cos, exp, log } = Math;

const SPAN = 2.35, DIST = 6.6, TAN = SPAN / 2 / DIST, WALL = .16, W = 1.55, H = 1.5, HX = 5.05, EAVE = 6.8, K = .92, APEX = EAVE + HX * K;
/* number → [centre, sill]; the numbers are scattered, as in a real Advent calendar */
const ROW = [[2.35, [-3.675, 7], [-1.225, 2], [1.225, 11], [3.675, 4]], [4.5, [-3.675, 9], [-1.225, 5], [1.225, 1], [3.675, 8]], [6.65, [-2.45, 3], [0, 10], [2.45, 6]], [8.8, [0, 12]]];
export const SPOTS = { ...Object.fromEntries(ROW.flatMap(([y, ...L]) => L.map(([x, n]) => ['w' + n, { x, y, w: W, h: H, span: 2.05, leaf: 1 }]))), g1: { x: -3.15, y: .42, w: 2.3, h: 1.4, span: 2.52, blind: 1 }, g2: { x: 3.15, y: .42, w: 2.3, h: 1.4, span: 2.52, blind: 1 }, door: { x: 0, y: .02, w: 1.3, h: 1.78, span: 2.3, blind: 1 }, g4: { x: 0, y: 0, z: -9.4, w: 4, h: 2, span: 3.05, aim: .98 }, g3: { x: 22, y: 0, z: 6, w: 2, h: 1.6, span: 2.75, el: .035, aim: .88 }, g6: { x: -22, y: 0, z: 6, w: 2, h: 1.6, span: 2.75, el: .035, aim: .88 }, g5: { x: 0, y: 24, z: 0, w: 4, h: 3, span: 4.3, el: .12 } };
export const HUES = ['', C.berry, C.pine, C.navy, C.plum, '#b8863b', C.blue, C.pine, C.berry, C.plum, '#b8863b', C.blue, C.berry];
const BISCUIT = '#c08a5e', ICING = '#fbf4ea';

export class House {
  constructor(canvas, { low = false, pics = {}, place = {} } = {}) {
    this.cv = canvas; this.low = low; this.pics = pics; this.place = place;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    const s = this.s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .4; pm.dispose(); s.fog = new THREE.Fog('#d9c8d2', 30, 75);
    this.cam = new THREE.PerspectiveCamera(Math.atan(TAN) * 360 / PI, 1, .3, 160);
    this.key = new THREE.DirectionalLight('#fff', 2); this.key.castShadow = true; const c = this.key.shadow; c.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); c.radius = 5; s.add(this.key, this.key.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#ccc', 1.2); s.add(this.hemi);
    this.lamps = [0, 1].map(() => { const l = new THREE.PointLight('#fff', 0, 1.5, 1.8); s.add(l); return l; });
    this.spots = {}; this.cache = {}; this.live = []; this.cur = null; this.id = null; this.t = 0; this.last = 0; this.todo = []; this.ready = new Set(); this.fr = 0; this.sum = this.cnt = 0; this.still0 = true; this.rest0 = performance.now() + 900; this.slow = 0; this.dpr = 1; this.party = 0; this.flakes = 1;
    this.v = { x: 0, y: 6, z: 0, l: log(13), el: .07, az: 0, sx: 0, sy: 0, ss: 800, up: 0 }; this.m = {}; this.buildSky(); this.buildHouse(); this.buildYard(); this.buildSnow(); this.mood('dusk', 0);
    this.resize(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }

  /* ---------- the sky, the hills, the snow ---------- */
  buildSky() {
    this.sky = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, hill: { value: new THREE.Color() }, stars: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.sky, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,low,hill;uniform float stars;varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec3 d=normalize(p);float a=atan(d.x,-d.z);vec3 c=mix(low,top,smoothstep(-.02,.27,d.y));
      vec2 g=vec2(a*26.,d.y*30.),i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=vec2(h(i+7.),h(i+9.))*.7-.35;c+=vec3(1.,.95,.85)*smoothstep(.1,.0,length(f-o))*step(.62,r)*smoothstep(.05,.14,d.y)*stars*(.4+r*.6);
      vec2 mo=vec2(a-.166,d.y-.172);float md=length(mo*vec2(cos(d.y),1.));c=mix(c,vec3(1.,.95,.84),smoothstep(.0165,.0155,md)*(.35+.65*stars));c+=vec3(1.,.9,.75)*.22*stars*smoothstep(.09,.012,md);
      float h1=.026+.014*sin(a*9.+1.)+.006*sin(a*23.),h2=.002+.010*sin(a*12.+3.)+.004*sin(a*29.);c=mix(c,mix(low,hill,.5),smoothstep(h1+.003,h1-.003,d.y));c=mix(c,hill,smoothstep(h2+.003,h2-.003,d.y));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` })); this.dome.renderOrder = 10;   // last of all: the sky is only worked out where nothing stands before it
    this.dome.frustumCulled = false; this.s.add(this.dome);
    const g = new THREE.CircleGeometry(70, 72, 0, PI * 2); g.rotateX(-PI / 2); this.land = new THREE.Mesh(g, M('#eef1f7', { roughness: 1 })); this.land.receiveShadow = true; this.s.add(this.land);
  }

  /* ---------- the house ---------- */
  buildHouse() {
    const root = this.root = G(this.s), r = rng(9), wall = paint(512, 512, (x, w, h) => { x.fillStyle = BISCUIT; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.fillStyle = r() > .5 ? `rgba(120,74,44,${.05 + r() * .13})` : `rgba(236,196,150,${.05 + r() * .15})`; x.beginPath(); x.ellipse(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3, r() * 3, 0, 7); x.fill(); } });
    wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(.42, .42); const crust = this.crust = new THREE.MeshStandardMaterial({ map: wall, roughness: .92, envMapIntensity: .5 });
    const sh = new THREE.Shape(); sh.moveTo(-HX, 0); sh.lineTo(HX, 0); sh.lineTo(HX, EAVE); sh.lineTo(0, APEX); sh.lineTo(-HX, EAVE); sh.lineTo(-HX, 0);
    const hole = (cx, y, w, h, q = .1) => { const p = new THREE.Path(), l = cx - w / 2, R = cx + w / 2, b = y + h; p.moveTo(l, y); p.lineTo(l, b - q); p.quadraticCurveTo(l, b, l + q, b); p.lineTo(R - q, b); p.quadraticCurveTo(R, b, R, b - q); p.lineTo(R, y); p.lineTo(l, y); return p; };
    const deco = G(root), IC = M(ICING, { roughness: .75 }), SN = M('#f7f9fc', { roughness: .95 }), sweets = [C.berry, C.gold, C.pineL, C.sky, C.rose, C.plum].map(c => T.Shiny(c));
    const frame = (cx, y, w, h, sill = true) => { const f = hole(cx, y, w + .2, h + .1, .16), o = new THREE.Shape(f.getPoints(6)); o.holes.push(hole(cx, y, w, h)); extrude(deco, o, .1, IC, 0, 0, WALL + .05, .018).position.z = WALL + .05; if (!sill) return;
      box(deco, w + .36, .1, .3, IC, cx, y - .05, WALL + .13, .04); for (let i = 0; i < 6; i++) egg(deco, .16 + r() * .08, .05 + r() * .035, .13, SN, cx + (i - 2.5) / 5 * (w + .06), y + .005, WALL + .15); };
    const spot = (id, cx, y, w, h, span, mat) => { const g = G(root, cx, y, 0), s = this.spots[id] = { id, g, w, h, x: cx, y, open: false, span }; if (mat) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(0, h / 2, -.03); g.add(p); s.pane = p; } return s; };
    /* the twelve windows */
    const atlas = this.atlas(), leafM = new THREE.MeshStandardMaterial({ map: atlas, roughness: .7, envMapIntensity: .6 }); this.leafM = leafM;
    const leaf = (n, side) => { const g = new THREE.BoxGeometry(W / 2 - .008, H - .01, .055, 1, 1, 1), uv = g.attributes.uv, cx = (n - 1) % 4 / 4, cy = 1 - (Math.floor((n - 1) / 4) + 1) / 4, e = 1 / 1024; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i); if (f === 4) uv.setXY(i, cx + e + ((side < 0 ? 0 : .5) + u * .5) * (.25 - 2 * e), cy + e + v * (.25 - 2 * e)); else if (f === 5) uv.setXY(i, .0 + e + u * .123, e + v * .248); else uv.setXY(i, .3 + u * .01, .1 + v * .01); } g.translate(-side * W / 4, 0, 0); const m = new THREE.Mesh(g, leafM); m.castShadow = m.receiveShadow = true; return m; };
    ROW.forEach(([y, ...L]) => L.forEach(([cx, n]) => { sh.holes.push(hole(cx, y, W, H)); frame(cx, y, W, H); const s = spot('w' + n, cx, y, W, H, 2.05, new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false })); s.n = n; s.leaf = [-1, 1].map(q => { const m = leaf(n, q), p = G(s.g, q * W / 2, H / 2, WALL + .13); p.add(m); return p; });
      [-.28, 0, .28].forEach((d, i) => ball(deco, .075 - Math.abs(d) * .06, sweets[(n + i * 2) % 6], cx + d, y + H + .17 + (i === 1 ? .05 : 0), WALL + .06)); }));
    /* two bay windows with blinds, the door */
    [['g1', -3.15], ['g2', 3.15]].forEach(([id, cx]) => { sh.holes.push(hole(cx, .42, 2.3, 1.4)); frame(cx, .42, 2.3, 1.4); const s = spot(id, cx, .42, 2.3, 1.4, 2.52); const b = new THREE.PlaneGeometry(2.3, 1.4); b.translate(0, -.7, 0); s.blind = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ map: this.blindMap(id === 'g1' ? C.pine : C.berry), roughness: .9, emissive: '#ffcf96', emissiveIntensity: .1 })); s.blind.position.set(0, 1.4, -.01); s.g.add(s.blind); });
    sh.holes.push(hole(0, .02, 1.3, 1.78, .3)); { const f = hole(0, .02, 1.5, 1.88, .38), o = new THREE.Shape(f.getPoints(8)); o.holes.push(hole(0, .02, 1.3, 1.78, .3)); extrude(deco, o, .12, IC, 0, 0, WALL + .06, .02).position.z = WALL + .06; }
    const dg = this.door = G(root, -.65, 0, WALL), pn = new THREE.Shape(hole(.65, .03, 1.28, 1.75, .29).getPoints(8)); extrude(dg, pn, .07, M(C.pine, { roughness: .6 }), 0, 0, 0, .012); [[.35, .5], [.95, .5]].forEach(([x, y]) => box(dg, .42, .6, .03, M(C.pineL), x, y, .05, .03)); ball(dg, .05, Gold(), 1.1, .9, .09);
    const wr = G(dg, .65, 1.22, .07), cv = new THREE.EllipseCurve(0, 0, .24, .24, 0, PI * 2); fir(wr, new THREE.CatmullRomCurve3(cv.getPoints(24).map(p => V(p.x, p.y, 0)), true), 260, .11, 5); [0, 1, 2, 3, 4].forEach(i => ball(wr, .032, T.Shiny(i % 2 ? C.gold : C.berry), sin(i * 1.257) * .24, cos(i * 1.257) * .24, .05)); [-1, 1].forEach(q => { const b = egg(wr, .09, .055, .03, M(C.berry), q * .075, -.25, .08); b.rotation.z = q * .4; }); bake(dg);
    this.spots.g4 = { id: 'g4', g: G(root, 0, 0, -9.4), w: 4, h: 2, x: 0, y: 0, span: 3.05, z: -9.4, aim: .98 };
    /* the wall itself */
    const front = new THREE.ExtrudeGeometry(sh, { depth: WALL, bevelEnabled: false, curveSegments: 5 }), fm = new THREE.Mesh(front, crust); fm.receiveShadow = true; fm.castShadow = false; root.add(fm);
    [-1, 1].forEach(q => { const b = box(root, .1, EAVE, 3.4, crust, q * (HX - .05), EAVE / 2, -1.72, .01); b.castShadow = false; });
    /* roof: chocolate slabs under thick icing that drips */
    const L = Math.hypot(HX, HX * K), A = Math.atan(K), choc = M('#7f5645', { roughness: .75 });
    [-1, 1].forEach(q => { const g = G(root, 0, APEX, 0); g.rotation.z = -q * A; const x0 = q > 0 ? -.05 : -L - .42, x1 = q > 0 ? L + .42 : .05; box(g, x1 - x0, .16, 3.8, choc, (x0 + x1) / 2, .06, -1.5, .03);
      const s = new THREE.Shape(), n = 17, st = (x1 - x0) / n, R = rng(q + 4); s.moveTo(x0, .3); for (let i = 0; i < n; i++) s.quadraticCurveTo(x0 + (i + .5) * st, .3 + .05 + R() * .07, x0 + (i + 1) * st, .3); s.lineTo(x1, .02); for (let i = n; i > 0; i--) { const a = x0 + i * st, b = x0 + (i - 1) * st, d = -.05 - (i % 2 ? .1 + R() * .26 : R() * .06); s.bezierCurveTo(a - st * .1, d * 1.25, b + st * .1, d * 1.25, b, .02); } s.lineTo(x0, .3); extrude(g, s, 1.05, SN, 0, 0, -.02, .05);
      for (let i = 0; i < 9; i++) { const x = x0 + (i + .7) * (x1 - x0) / 9.6; egg(g, .15, .13, .13, sweets[(i * 2 + (q > 0 ? 1 : 0)) % 6], x, .22, .62); } bake(g); });
    star(root, .42, 0, APEX + .62, .1, Glow('#f0c566', .55)); cyl(root, .05, .08, .4, Gold(), 0, APEX + .25, .1);
    const ch = G(root, 2.7, 9.0, -1.1); box(ch, .85, 1.9, .8, M(C.brick, { roughness: .95 }), 0, .6, 0, .02); box(ch, 1.02, .16, .95, M('#9c5f50'), 0, 1.5, 0, .03); egg(ch, .56, .17, .5, SN, 0, 1.62, 0); bake(ch); this.puffs = [0, 1, 2, 3].map(i => { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: this.smoke = this.smoke || paint(128, 128, x => { const q = x.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.45, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }), color: '#f3eef4', transparent: true, opacity: .4, depthWrite: false })); p.position.set(2.7, 10.7, -1.1); root.add(p); return p; });
    /* candy canes on the corners and at the door */
    const cane = (x, z, h, rr) => { const m = cyl(deco, rr, rr, h, stripes(h * 1.5), x, h / 2, z, 20); m.castShadow = true; ball(deco, rr * 1.5, IC, x, h + rr * .7, z); }; cane(-HX + .02, WALL + .06, EAVE - .1, .17); cane(HX - .02, WALL + .06, EAVE - .1, .17); cane(-.92, WALL + .32, 1.95, .09); cane(.92, WALL + .32, 1.95, .09);
    { const s = new THREE.Shape(); s.moveTo(-1.25, 2.0); s.lineTo(1.25, 2.0); s.quadraticCurveTo(.7, 2.14, 0, 2.2); s.quadraticCurveTo(-.7, 2.14, -1.25, 2.0); extrude(deco, s, .62, SN, 0, 0, WALL + .3, .05); box(deco, 2.3, .07, .6, choc, 0, 1.98, WALL + .3, .02); box(deco, 2.0, .1, .7, M(C.cream), 0, .05, WALL + .4, .03); }
    /* icing loops with fairy lights */
    this.bulbs = []; const swag = (y, x0, x1, n) => { const pts = []; for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8), a = Math.abs(sin(t * n * PI)); pts.push([x0 + (x1 - x0) * t, y - .15 * a, WALL + .035]); if (i % 2 === 1) this.bulbs.push([x0 + (x1 - x0) * t, y - .15 * a - .055, WALL + .08]); } tube(deco, pts, .028, IC, n * 16); }; swag(2.18, -4.85, -1.3, 4); swag(2.18, 1.3, 4.85, 4); swag(4.3, -4.85, 4.85, 11); swag(6.42, -4.85, 4.85, 11); swag(8.58, -2.75, 2.75, 7);
    bake(deco); const bm = this.bulbM = new THREE.InstancedMesh(new THREE.SphereGeometry(.042, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), this.bulbs.length), m4 = new THREE.Matrix4(); this.bulbC = ['#ffd58c', '#ff9d8e', '#a9dcc0', '#a8d0ea', '#e8bdf0'].map(c => new THREE.Color(c)); this.bulbs.forEach((p, i) => { bm.setMatrixAt(i, m4.makeTranslation(...p)); bm.setColorAt(i, this.bulbC[i % 5]); }); root.add(bm);
    /* a soft shine around a lit window */
    const gl = paint(256, 256, x => { const k = 68; x.shadowColor = 'rgba(255,204,132,.95)'; x.shadowBlur = 44; x.fillStyle = 'rgba(255,204,132,.95)'; x.beginPath(); x.roundRect(k, k, 256 - 2 * k, 256 - 2 * k, 14); x.fill(); x.fill(); x.shadowBlur = 0; x.clearRect(k - 3, k - 3, 262 - 2 * k, 262 - 2 * k); }); this.shineM = new THREE.MeshBasicMaterial({ map: gl, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3, toneMapped: false });
    Object.values(this.spots).forEach(s => { if (!s.leaf && !s.blind) return; const p = new THREE.Mesh(new THREE.PlaneGeometry(s.w * 2.35, s.h * 2.35), this.shineM); p.position.set(0, s.h / 2, WALL + .3); p.visible = !!s.blind; p.renderOrder = 2; s.g.add(p); s.shine = p; });
    root.traverse(o => { o.castShadow = false; });                                  // the front of the house must not darken its own rooms
    Object.values(this.spots).forEach(s => { if (s.leaf) this.setLeaf(s, 0); });
  }
  atlas() {
    return paint(2048, 2048, x => { const q = 512; for (let n = 1; n <= 12; n++) { const X = (n - 1) % 4 * q, Y = Math.floor((n - 1) / 4) * q; x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, q, q); x.clip(); x.fillStyle = HUES[n]; x.fillRect(0, 0, q, q);
        for (const s of [0, 1]) { x.save(); x.translate(s * 256, 0); x.strokeStyle = 'rgba(255,246,230,.34)'; x.lineWidth = 5; x.beginPath(); x.roundRect(20, 20, 216, 472, 26); x.stroke(); x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.roundRect(20, 20, 216, 472, 26); x.fill(); x.fillStyle = '#fff3dd'; [[42, 42], [214, 42], [42, 470], [214, 470]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); }); x.restore(); }
        x.fillStyle = 'rgba(40,24,30,.35)'; x.fillRect(253, 0, 6, q); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${n > 9 ? 262 : 310}px ${HEAD}`; x.lineJoin = 'round'; x.fillStyle = 'rgba(46,26,34,.28)'; x.fillText(n, 256, 278); x.fillStyle = '#fff6e4'; x.fillText(n, 256, 266); x.restore(); }
      x.save(); x.translate(0, 1536); x.fillStyle = '#f3e3cb'; x.fillRect(0, 0, 2048, 512); x.strokeStyle = '#d6b48f'; x.lineWidth = 6; x.beginPath(); x.roundRect(20, 20, 214, 470, 24); x.stroke(); x.fillStyle = '#c9877c'; x.translate(127, 250); x.beginPath(); x.moveTo(0, 52); x.bezierCurveTo(-78, 0, -52, -62, 0, -22); x.bezierCurveTo(52, -62, 78, 0, 0, 52); x.fill(); x.restore(); });
  }
  blindMap(c) { return paint(920, 560, (x, w, h) => { x.fillStyle = '#f6e8d2'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.fillRect(0, h - 64, w, 64); x.fillRect(0, 0, w, 26); x.fillStyle = '#fff6e4'; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(20 + i * 39, h - 32, 9, 0, 7); x.fill(); } x.strokeStyle = c; x.lineCap = 'round'; const fl = (X, Y, R) => { x.save(); x.translate(X, Y); x.lineWidth = R * .13; for (let k = 0; k < 6; k++) { x.rotate(PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -R); x.moveTo(0, -R * .62); x.lineTo(-R * .25, -R * .86); x.moveTo(0, -R * .62); x.lineTo(R * .25, -R * .86); x.stroke(); } x.restore(); }; fl(460, 260, 150); fl(160, 180, 74); fl(760, 180, 74); fl(180, 390, 52); fl(740, 390, 52); }); }

  buildYard() {
    const g = this.yard = G(this.s), r = rng(21); const pine = (x, z, h, i) => { const t = tree(h, { tiers: 4, wide: .36, pot: false }); t.position.set(x, -.05, z); t.rotation.y = i; g.add(t); };
    [[-8.4, -2.5, 3.7], [-10.7, .3, 3.1], [-6.7, 1.2, 2.1], [8.8, -2.2, 4.3], [10.9, .8, 3.4], [8.2, 1.8, 2.0], [-13.2, -4, 4.4], [13.4, -4.5, 5.2], [-16, -1, 3.8], [16.4, -.6, 4], [-12.6, 3, 2.6], [13, 3.4, 2.4]].forEach((p, i) => pine(...p, i)); bake(g);
    const d = G(this.s); for (let i = 0; i < 9; i++) { const z = 1.4 + i * .82; [-1, 1].forEach(q => { egg(d, .34 + r() * .1, .035, .28, M(i % 2 ? '#d9c3ad' : '#cdb09a'), q * .33 + sin(i * .7) * .3, 0, z + q * .1); }); }
    [-1, 1].forEach(q => { cyl(d, .055, .08, 1.62, M('#4c4a63'), q * 1.52, .81, 2.4, 14); box(d, .34, .42, .34, M('#4c4a63'), q * 1.52, 1.82, 2.4, .05); box(d, .25, .3, .36, Glow('#ffdc9c', 1.2), q * 1.52, 1.82, 2.4, .04); box(d, .36, .3, .25, Glow('#ffdc9c', 1.2), q * 1.52, 1.82, 2.4, .04); egg(d, .27, .1, .27, M('#f7f9fc'), q * 1.52, 2.08, 2.4); for (let i = 0; i < 4; i++) { const c = T.cane(3.6); put(d, c, q * (.92 + i * .03), .42, 2.6 + i * 1.5, q < 0 ? 0 : PI); } }); bake(d); this.deco2 = d;
    const SNOW = M('#f3f6fb', { roughness: 1 }), s = this.pal = put(this.s, snowman(1.15), 6.15, 0, 1.6, -.3); s.userData.armR.rotation.z = 2.2;
    this.spots.g3 = { id: 'g3', g: G(this.s, 22, 0, 6), w: 2, h: 1.6, x: 22, y: 0, z: 6, span: 2.75, el: .035, aim: .88 }; this.spots.g6 = { id: 'g6', g: G(this.s, -22, 0, 6), w: 2, h: 1.6, x: -22, y: 0, z: 6, span: 2.75, el: .035, aim: .88 }; this.spots.g5 = { id: 'g5', g: G(this.s, 0, 24, 0), w: 4, h: 3, x: 0, y: 24, z: 0, span: 4.3, el: .12 };
    /* what one sees behind the two meadows, and the clouds round the little countries */
    [[22, 1], [-22, -1]].forEach(([X, q]) => { const b = G(this.s, X, 0, 6), rr = rng(q + 5); [[-1.9, -3.4, 1.7], [1.95, -3.8, 2.0], [-3.2, -5.5, 2.6], [3.3, -5.2, 2.4], [-.9, -7.5, 1.9], [.8, -8.6, 2.3], [-4.8, -4.4, 2.2], [5.2, -6, 3], [-6.6, -7, 3.2], [2.3, -9, 2.2], [-2.5, -10, 2.6], [7.4, -5, 2.8]].forEach(([x, z, h], i) => { const t = tree(h, { tiers: 4, wide: .36, pot: false }); t.position.set(x * q, -.06, z); t.rotation.y = i; b.add(t); }); [[-2.6, -5, 1.9, .5], [2.2, -6.5, 2.6, .7], [0, -10, 5, .95], [5.6, -8, 3.4, .9], [-6, -8.5, 3.6, 1]].forEach(([x, z, w, h]) => egg(b, w, h, 1.4, SNOW, x * q, 0, z)); [[-1.25, -5.6, C.rose, C.plum], [1.45, -6.6, C.cream, C.brick]].forEach(([x, z, c, d], i) => put(b, T.house(.9, .8, c, d, true, i), x * q, .1, z, -x * q * .1)); bake(b); });
    { const b = G(this.s, 0, 24, 0), W = M('#fbf6f8', { roughness: 1 }), rr = rng(12); [[-2.3, -1.15, -1.2, 1], [2.4, -1.05, -1.4, 1.15], [.1, -1.25, -.8, .8], [-3.6, -.5, -3, 1.2], [3.9, -.3, -3.4, 1.4], [-1.2, -1.7, .4, .9], [1.5, -1.8, .3, 1], [-4.4, -1.6, -1, 1.5], [4.6, -1.7, -1, 1.5], [0, .3, -6, 1.6], [6.5, .6, -6, 2], [-6.6, .9, -6, 2]].forEach(([x, y, z, k]) => { [[0, 0, .42], [-.45, -.06, .3], [.46, -.05, .32], [-.82, -.12, .2], [.84, -.12, .21], [.18, .16, .28]].forEach(([a, c, r]) => egg(b, r * k * 1.15, r * k * .82, r * k * .7, W, x + a * k, y + c * k, z + rr() * .1)); }); b.traverse(o => { o.castShadow = false; }); bake(b); }
    /* the sleigh crosses the sky */
    const f = this.fly = G(this.s); const sl = sleigh(); sl.position.x = -.45; f.add(sl); this.deers = [.45, .85].map(x => { const q = deer(1); q.rotation.y = PI / 2; q.position.set(x, 0, 0); f.add(q); return q; }); tube(f, [[-.15, .22, .12], [.3, .3, .1], [.9, .28, .08]], .006, Gold(), 14); f.scale.setScalar(1.7); f.visible = false;
  }
  /* fireworks behind the roof – for the very last slide */
  fire(on) { if (on && !this.fw) { const col = [['#ffb36b', '#fff1c9'], ['#8fd6bd', '#eafff4'], ['#ff9b9b', '#ffe2d2'], ['#9ec4ff', '#ffffff'], ['#e2b2ff', '#fff0ff'], ['#ffd97a', '#ffffff']], at = [[-6.4, 11.4, 2.1], [6.2, 12.1, 2.2], [-3.6, 13.2, 1.7], [7.6, 9.4, 1.6], [-8.2, 9.2, 1.8], [3.4, 13.6, 1.9]], g = G(this.s, 0, 0, -6), tl = this.fw = gsap.timeline({ repeat: -1, repeatDelay: .3, paused: true }); at.forEach(([x, y, R], i) => { const b = new T.Burst(g, 64, col[i], i + 2, 4).at(x, y, 0, R, 5); tl.fromTo(b, { p: 0 }, { p: 1, duration: 2.1, ease: 'none' }, i * .75); }); } if (this.fw) on ? this.fw.play(0) : this.fw.pause(0); this.lit = on; }
  buildSnow() {
    const n = this.low ? 200 : 380, r = rng(3), pos = new Float32Array(n * 3), sz = new Float32Array(n); this.fl = []; for (let i = 0; i < n; i++) { this.fl.push({ x: (r() - .5) * 2, y: r(), z: r(), w: .5 + r() * .6, s: r() * 6 }); sz[i] = .5 + r() * r() * 1.3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); this.snowU = { px: U.px, a: { value: 1 } };
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.snowU, vertexShader: 'attribute float sz;uniform float px;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=px*.12*sz;}', fragmentShader: 'uniform float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*smoothstep(1.,.3,d)*.85);}' })); this.snow.frustumCulled = false; this.snow.renderOrder = 3; this.s.add(this.snow);
  }
  stepSnow(dt) {
    const S = this.snowU.a, on = this.flakes; S.value += (on - S.value) * Math.min(1, dt * 2.5); this.snow.visible = S.value > .02; if (!this.snow.visible) return; const p = this.snow.geometry.attributes.position, sc = exp(this.v.l), c = this.v, w = sc * 1.25, h = sc * 1.2, t = this.t;
    this.fl.forEach((f, i) => { f.y -= dt * f.w * .085; if (f.y < 0) f.y += 1; p.array[i * 3] = c.x + f.x * w + sin(t * .6 + f.s) * sc * .02; p.array[i * 3 + 1] = Math.max(.02, c.y - h * .5 + f.y * h); p.array[i * 3 + 2] = c.z + .8 + f.z * sc * .5; }); p.needsUpdate = true;
  }

  /* ---------- light ---------- */
  mood(name, d = .9) {
    const m = MOOD[name], c = k => new THREE.Color(k), to = { top: c(m.top), low: c(m.low), hill: c(m.hill), key: c(m.key), hs: c(m.hs), hg: c(m.hg), kp: m.kp, hp: m.hp, st: m.stars || 0, sh: m.shine || 0 }, a = this.m; if (this.mt) this.mt.kill(); this.moodName = name;
    if (!a.top || !d) { this.m = to; this.paintMood(); return; } const from = { ...a, ...Object.fromEntries(['top', 'low', 'hill', 'key', 'hs', 'hg'].map(k => [k, a[k].clone()])) }, q = { p: 0 };
    this.mt = gsap.to(q, { p: 1, duration: d, ease: 'sine.inOut', onUpdate: () => { ['top', 'low', 'hill', 'key', 'hs', 'hg'].forEach(k => a[k].copy(from[k]).lerp(to[k], q.p)); ['kp', 'hp', 'st', 'sh'].forEach(k => { a[k] = from[k] + (to[k] - from[k]) * q.p; }); this.paintMood(); } });
  }
  paintMood() { const m = this.m, s = this.sky; s.top.value.copy(m.top); s.low.value.copy(m.low); s.hill.value.copy(m.hill); s.stars.value = m.st; this.key.color.copy(m.key); this.key.intensity = m.kp; this.hemi.color.copy(m.hs); this.hemi.groundColor.copy(m.hg); this.hemi.intensity = m.hp; this.s.fog.color.copy(m.hill); this.shineM.opacity = m.sh; }

  /* ---------- the camera ---------- */
  view() {
    const v = this.v, sp = exp(v.l + v.up), D = DIST * sp / SPAN, c = this.cam; c.position.set(v.x + sin(v.az) * cos(v.el) * D, v.y + sin(v.el) * D, v.z + cos(v.az) * cos(v.el) * D); c.lookAt(v.x, v.y, v.z); c.near = Math.max(.25, D * .03); this.s.fog.near = D + .5; this.s.fog.far = D * 1.25 + 24; c.setViewOffset(v.ss, v.ss, -v.sx, -v.sy, this.WW, this.HH); U.px.value = v.ss / sp * this.dpr; this.dome.position.copy(c.position);
    const k = this.key, s = k.shadow.camera, e = Math.min(13, sp * .95); k.target.position.set(v.x, v.y, v.z); k.position.set(v.x - e * 1.15, v.y + e * 1.5, v.z + e * 2.1); if (Math.abs(this.sh0 - e) > .01 || !this.sh0) { this.sh0 = e; Object.assign(s, { left: -e, right: e, top: e, bottom: -e, near: .1, far: e * 6 }); s.updateProjectionMatrix(); k.shadow.bias = -.0004 * Math.max(1, e / 3); k.shadow.normalBias = .008 * Math.max(1, e / 2); }
  }
  /* a shot: which point is in the middle of the slot and how much of the world the slot shows */
  shot(id) { const s = this.spots[id] || SPOTS[id]; if (s) return { x: s.x, y: s.y + (s.leaf ? s.h / 2 : s.blind ? s.h / 2 : s.aim || .72), z: s.z || 0, span: s.span, el: s.el || .1, az: 0 }; return id === 'cover' || id === 'end' ? { x: 0, y: 5.95, z: 0, span: 13.6, el: -.05, az: 0 } : { x: 0, y: 5.95, z: 0, span: 13.1, el: -.05, az: 0 }; }
  slot(x, y, s) { Object.assign(this.v, { sx: x, sy: y, ss: s }); this.view(); }
  /* fly there; the slot travels along with the camera */
  go(id, slot, d, done, direct) {
    if (d && !direct && this.v.z < -5 !== (id === 'g4')) { this.go('door', slot, id === 'g4' ? d * .75 : d * .7, null, 1); const me = this.ft, D = this.ft.duration(); this.open('g4', .8); me.eventCallback('onComplete', () => { this.ft = null; this.go(id, slot, d * .8, done, 1); if (id !== 'g4') this.shut('g4', .8); }); return D + d * .8; }
    const s = this.shot(id), v = this.v, [sx, sy, ss] = slot, to = { x: s.x, y: s.y, z: s.z, l: log(s.span), el: s.el, az: s.az, sx, sy, ss }; if (this.ft) this.ft.kill(); this.at = id;
    const far = Math.hypot(s.x - v.x, s.y - v.y, s.z - v.z); if (!d) { Object.assign(v, to, { up: 0 }); this.view(); done && done(); return 0; }
    const T1 = far > 15 ? d * 1.25 : far < .05 && Math.abs(to.l - v.l) < .05 ? .5 : d, hop = v.l < log(4) && to.l < log(4) && far > .5 ? Math.min(1.25, .35 + far * .11) : 0;
    this.ft = gsap.timeline({ onUpdate: () => this.view(), onComplete: () => { this.ft = null; } }).to(v, { ...to, duration: T1, ease: 'power2.inOut' }, 0).to(v, { up: hop, duration: T1 / 2, ease: 'sine.inOut' }, 0).to(v, { up: 0, duration: T1 / 2, ease: 'sine.inOut' }, T1 / 2).add(() => done && done(), T1 * .86); return T1;
  }
  resize(W = innerWidth, H = innerHeight) { this.WW = W; this.HH = H; const cap = Math.sqrt((this.low ? 1.6e6 : 2.7e6) / (W * H)), top = Math.min(window.devicePixelRatio || 1, 2, cap); this.dpr = Math.max(1, Math.min(top, 1.2), top - this.slow); this.r.setPixelRatio(this.dpr); this.r.setSize(W, H, false); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; this.view(); }
  /* where a point or an opening is on the page */
  px(p) { this.cam.updateMatrixWorld(); const q = p.clone().project(this.cam); return [(q.x + 1) / 2 * this.WW, (1 - q.y) / 2 * this.HH]; }
  rect(id) { const s = this.spots[id] || SPOTS[id], z = (s.z || 0) + WALL, a = this.px(V(s.x - s.w / 2, s.y + s.h, z)), b = this.px(V(s.x + s.w / 2, s.y, z)); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; }
  local(id, x, y, z = 0) { return this.px(this.spots[id].g.localToWorld(V(x, y, z))); }

  /* ---------- shutters, blinds, the door ---------- */
  setLeaf(s, p) { s.p = p; s.leaf[0].rotation.y = -p * 2.22; s.leaf[1].rotation.y = p * 2.22; s.pane.visible = p > .02 && !s.live; if (s.shine) s.shine.visible = p > .5; }
  open(id, d = 1.1) { const s = this.spots[id]; if (!s) return; s.open = true; this.pane(s); const q = { p: s.leaf ? s.p : 0 };
    if (s.leaf) { gsap.killTweensOf(s.leaf.map(l => l.rotation)); if (s.tw) s.tw.kill(); if (!d) return this.setLeaf(s, 1); s.tw = gsap.to(q, { p: 1, duration: d, ease: 'back.out(1.25)', onUpdate: () => this.setLeaf(s, q.p) }); }
    else if (s.blind) { if (s.tw) s.tw.kill(); s.tw = gsap.to(s.blind.scale, { y: .045, duration: d * .7, ease: 'power2.inOut' }); }
    else if (id === 'g4') gsap.to(this.door.rotation, { y: -2.1, duration: d, ease: 'power2.inOut' }); }
  /* closed again before the camera comes, so there is something to open */
  fold(id) { const s = this.spots[id]; if (s.tw) s.tw.kill(); s.open = false; if (!s.p) return this.setLeaf(s, 0); const q = { p: s.p }; s.tw = gsap.to(q, { p: 0, duration: .5, ease: 'power2.inOut', onUpdate: () => this.setLeaf(s, q.p) }); }
  blindDown(id) { const s = this.spots[id]; if (s.blind) { if (s.tw) s.tw.kill(); s.blind.scale.y = 1; } }
  shut(id, d = .45) { const s = this.spots[id]; if (s && s.blind) { if (s.tw) s.tw.kill(); s.tw = gsap.to(s.blind.scale, { y: 1, duration: d, ease: 'power2.in' }); } if (id === 'g4') gsap.to(this.door.rotation, { y: 0, duration: d }); }
  /* the game is over: its blind comes down again, so that from afar no window is left empty */
  rest(but) { ['g1', 'g2'].forEach(id => { if (id !== but && this.spots[id].blind.scale.y < 1) this.shut(id, .9); }); }
  closeAll() { Object.values(this.spots).forEach(s => { s.open = false; if (s.leaf) { if (s.tw) s.tw.kill(); this.setLeaf(s, 0); } if (s.blind) s.blind.scale.y = 1; }); this.door.rotation.y = 0; }
  /* an open window far away shows a picture of its little world */
  pane(s) { if (s.pane && !s.mapped) { const src = this.pics[this.inside(s.id)]; s.mapped = true; if (src) new THREE.TextureLoader().load(src, t => { t.colorSpace = THREE.SRGBColorSpace; s.pane.material.map = t; s.pane.material.color.set('#fff'); s.pane.material.needsUpdate = true; }); } }
  inside(spot) { return Object.keys(this.place).find(k => this.place[k] === spot); }

  /* ---------- the little worlds ---------- */
  make(id) { if (this.cache[id]) return this.cache[id]; const g = new THREE.Group(); g.visible = false; const w = WORLDS[id](g); w.g = g; w.id = id; w.spot = this.place[id]; if (w.loop != null) w.tl.repeat(-1).repeatDelay(w.loop); this.spots[w.spot].g.add(g); return this.cache[id] = w; }
  prepare(ids, first) { ids = [...new Set(ids)].filter(id => WORLDS[id] && !this.ready.has(id)); this.todo = first ? [...ids, ...this.todo.filter(id => !ids.includes(id))] : [...this.todo.filter(id => !ids.includes(id)), ...ids]; }
  /* made ahead of time in quiet moments, a small step at a time: first the world itself, then its parts are drawn tiny and unseen,
     so that later nothing is left to send to the graphics chip. True when the world is ready */
  prime(id) {
    if (this.ready.has(id)) return true; if (!this.cache[id]) { this.make(id); return false; } const w = this.cache[id]; if (w.g.visible) { this.ready.add(id); return true; }
    if (!w.parts) { w.parts = []; w.g.traverse(o => { if (o.isMesh || o.isPoints) w.parts.push(o); }); } const now = new Set(); for (let n = 0; w.parts.length && now.size < 45 && n < 22000;) { const o = w.parts.pop(); now.add(o); n += o.geometry.attributes.position.count; } const last = !w.parts.length;
    const r = this.r, off = [], fc = [], ly = [], keep = [...this.s.children, ...this.root.children].filter(o => o.visible && !o.isLight && o !== this.root && o !== this.key.target), host = this.spots[w.spot].g;
    try { w.g.traverse(o => { if (!o.visible) { off.push(o); o.visible = true; } if (o.frustumCulled) { fc.push(o); o.frustumCulled = false; } if ((o.isMesh || o.isPoints) && !now.has(o)) { ly.push([o, o.layers.mask]); o.layers.mask = 0; } }); keep.forEach(o => { o.visible = o === host; }); host.visible = true; r.setViewport(0, 0, 16, 16); r.shadowMap.needsUpdate = true; r.render(this.s, this.cam); } catch (e) {}
    fc.forEach(o => { o.frustumCulled = true; }); ly.forEach(([o, m]) => { o.layers.mask = m; }); off.forEach(o => { o.visible = false; }); w.g.visible = false; keep.forEach(o => { o.visible = true; }); r.setViewport(0, 0, this.WW, this.HH); this.fr = 0; if (last) { this.ready.add(id); w.parts = null; } return last;
  }
  calm(now) { return now > this.rest0 && performance.now() - tool.at > 900 && !this.ft && !(this.cur && this.cur.tl.isActive() && this.cur.loop == null) && !(this.cur && this.cur.act && this.cur.act.isActive()); }
  put(id, at = 0) { const w = this.make(id), s = this.spots[w.spot]; this.live.forEach(o => { if (o !== w && o.spot === w.spot) this.drop(o); }); if (!this.live.includes(w)) this.live.push(w); this.ready.add(id); w.g.visible = true; s.live = w; if (s.pane) s.pane.visible = false; this.cur = w; this.id = id; this.fr = 0; if (w.act) w.act.pause(0); w.tl.pause(at === 'end' ? w.tl.duration() : at); w.reset && w.reset(); return w; }
  drop(w) { w.g.visible = false; w.tl.pause(); if (w.act) w.act.pause(); const s = this.spots[w.spot]; s.live = null; if (s.pane) { this.pane(s); s.pane.visible = s.open; } this.live = this.live.filter(o => o !== w); }
  leave() { this.cur = null; this.id = null; }
  clear(but) { this.live.slice().forEach(w => w !== but && this.drop(w)); if (this.cur && this.cur !== but) { this.cur = null; this.id = null; } }
  replay() { const w = this.cur; if (!w) return; if (w.act) w.act.pause(0); w.reset && w.reset(); w.tl.play(0); }

  /* something quick is going on: 60 pictures a second. A quiet room, where someone only breathes, needs 30 */
  busy() { return !!this.ft || this.flakes > 0 || (this.mt && this.mt.isActive()) || this.party || this.lit || this.live.some(w => w.tl.isActive() || (w.act && w.act.isActive())) || Object.values(this.spots).some(s => s.tw && s.tw.isActive()); }
  loop(now) {
    requestAnimationFrame(this.loop); if (this.stop || document.hidden) { this.last = now; this.still0 = true; return; }
    /* while someone writes, the line goes first: fewer pictures behind it and no work on the shadows */
    const raw = now - this.last, busy = this.busy(), pen = tool.ink || performance.now() - tool.inkT < 350; if (raw < (pen ? busy ? 30 : 62 : busy ? 11 : 30)) return; this.last = now;
    if (busy && !pen && !this.still0) this.pace(raw); this.still0 = !busy || pen; if (this.todo.length && this.calm(now)) { if (this.prime(this.todo[0])) this.todo.shift(); this.rest0 = performance.now() + 60; this.still0 = true; }
    const dt = Math.min(.07, raw / 1000), n = this.fr++; this.step(dt); this.r.shadowMap.needsUpdate = n < 2 || !!this.ft || (!pen && n % (this.live.length || this.fly.visible ? 2 : 6) === 0); this.r.render(this.s, this.cam);
  }
  pace(raw) { if (raw > 150) return; this.sum += raw; if (++this.cnt < 45) return; const a = this.sum / this.cnt; this.sum = this.cnt = 0; if (a < 21 || this.dpr <= Math.min(window.devicePixelRatio || 1, 1.2)) return; this.slow += .25; this.resize(this.WW, this.HH); }
  step(dt) {
    this.t += dt; const t = this.t; this.stepSnow(dt); this.live.forEach(w => w.idle && w.idle(t)); const far = exp(this.v.l + this.v.up) > 5.5; this.yard.visible = this.deco2.visible = this.v.z > -5; { const k = Math.min(1, Math.max(0, (exp(this.v.l + this.v.up) - 4) / 2)); this.pal.visible = k > .01 && this.v.z > -5; this.pal.scale.setScalar(1.15 * k * k * (3 - 2 * k)); this.deco2.visible = this.pal.visible; this.deco2.scale.y = Math.max(.01, k * k * (3 - 2 * k)); } this.puffs.forEach((p, i) => { p.visible = far; const q = (t * .12 + i / 4) % 1; p.position.y = 10.75 + q * 2.1; p.position.x = 2.7 + sin(q * 4 + i) * .16 + q * .5; p.scale.setScalar(.16 + q * .34); p.material.opacity = .6 * sin(q * PI); });
    if (this.pal.visible && far) { this.pal.userData.armR.rotation.z = 2.3 + sin(t * 3.2) * .35; this.pal.userData.head.rotation.z = sin(t * 1.6) * .06; }
    const L = this.cur ? this.cur.g.userData.lamps || [] : []; this.lamps.forEach((l, i) => { const q = L[i]; if (q) { l.position.copy(this.cur.g.localToWorld(q.position.clone())); l.color.copy(q.color); l.intensity = q.intensity; l.distance = q.distance; } else l.intensity = 0; });
    if (this.party) { const k = Math.floor(t * 2.2); if (k !== this.tw0) { this.tw0 = k; const c = new THREE.Color(); this.bulbs.forEach((_, i) => this.bulbM.setColorAt(i, c.copy(this.bulbC[i % 5]).multiplyScalar((i + k) % 3 ? 1 : .45))); this.bulbM.instanceColor.needsUpdate = true; } }
    this.fly.visible = !!this.ride && far; if (this.fly.visible) { const q = (t * .075 + .1) % 1.0, x = .5 + q * 17; this.fly.position.set(x, 8.2 + sin(Math.min(1, q * 1.5) * PI / 2) * 3.3, -3.5); this.fly.rotation.z = Math.max(0, cos(Math.min(1, q * 1.5) * PI / 2)) * .42; this.deers.forEach((d, i) => { d.position.y = Math.abs(sin(t * 4 + i * 1.2)) * .05; }); }
  }
  /* a picture of a little world: exactly what one sees through its opening (o_) or a square card for the contents page (c_) */
  still(id, size = 360, card = false, at) { this.stop = true; if (this.ft) this.ft.kill(); this.slow = 0; const w = this.make(id), s = this.spots[w.spot], open = s.leaf && !card; this.resize(size, size); this.dpr = 1; this.r.setPixelRatio(1); this.r.setSize(size, size, false); this.clear(w); this.put(id, 0); this.mood(w.mood || 'near', 0); this.go(w.spot, [0, 0, size], 0); if (open) { this.v.l = log(Math.max(s.w, s.h) * .995); this.v.el = .035; } else if (s.leaf) this.v.l = log(1.62); else if (s.blind) this.v.l = log(1.9); this.view(); this.open(w.spot, 0); if (s.blind) s.blind.scale.y = .045; this.snow.visible = false; this.flakes = 0; this.snowU.a.value = 0; w.tl.pause(Math.min(at ?? w.thumb ?? 0, w.tl.duration())); for (let i = 0; i < 3; i++) this.step(.02); this.r.shadowMap.needsUpdate = true; this.r.render(this.s, this.cam); return this.cv.toDataURL('image/png'); }
}
