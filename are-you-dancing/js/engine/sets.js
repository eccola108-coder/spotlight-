/* sets.js — a place: baked architecture (two light states), room light for people (two probes), lamps, fog, anchors.
   Folder assets/sets/<name>/ : set.glb, set.json, lm_mime.webp, lm_party.webp, env_mime.webp, env_party.webp (+ optional second atlas, skies).
   `mix` 0 = mime … 1 = party; everything that differs between the states is blended by this one number. */
import * as T from 'three';
import { loadGLB, loadJSON, loadTexture, disposeTexture } from './gltf.js';
import { upgradeMaterial, lightmapUniforms, releaseMaterials } from './materials.js';
import { white } from './textures.js';

const lerp = (a, b, k) => a + (b - a) * k, two = (v, d) => (v == null ? [d, d] : typeof v === 'number' ? [v, v] : [v.mime ?? d, v.party ?? v.mime ?? d]);
const v3 = (a, d) => new T.Vector3(...(a || d));

/* ---------------------------------------------------------------- blending two pre-filtered room probes into one live cube map */
let cubeKit = null;
function kit() {
  if (cubeKit) return cubeKit; const material = new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { a: { value: null }, b: { value: null }, k: { value: new T.Vector4() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vD; uniform samplerCube a,b; uniform vec4 k; void main(){ gl_FragColor=vec4(textureLod(a,vD,k.w).rgb*k.x*(1.-k.z)+textureLod(b,vD,k.w).rgb*k.y*k.z,1.); }' });
  return cubeKit = { box: new T.Mesh(new T.BoxGeometry(5, 5, 5), material), cam: new T.CubeCamera(1, 10, null), material };
}
export class RoomLight {
  constructor(renderer, a, b, sa = 1, sb = 1, make = null) { this.r = renderer; this.a = a; this.b = b; this.sa = sa; this.sb = sb; this.live = make(); this.k = -1; }
  get texture() { return this.live.texture; }
  set(k) {
    if (Math.abs(k - this.k) < 1e-4) return; this.k = k; const { box, cam, material } = kit(), u = material.uniforms, t = this.live, old = this.r.getRenderTarget(), sh = this.r.shadowMap.enabled; this.r.shadowMap.enabled = false; u.a.value = this.a.texture; u.b.value = this.b.texture; cam.renderTarget = t;
    for (let lod = 0; lod < t.texture.mipmaps.length; lod++) { cam.activeMipmapLevel = lod; const s = t.width >> lod; t.viewport.set(0, 0, s, s); u.k.value.set(this.sa, this.sb, k, lod); cam.update(this.r, box); }
    t.viewport.set(0, 0, t.width, t.height); this.r.shadowMap.enabled = sh; this.r.setRenderTarget(old);
  }
  dispose() { this.a.dispose(); if (this.b !== this.a) this.b.dispose(); this.live.dispose(); }
}
/** two equirect pictures → RoomLight */
export function roomLightFrom(renderer, pmrem, ta, tb, sa, sb) { for (const t of [ta, tb]) t.mapping = T.EquirectangularReflectionMapping; const a = pmrem.fromEquirectangular(ta), b = tb === ta ? a : pmrem.fromEquirectangular(tb); return new RoomLight(renderer, a, b, sa, sb, () => pmrem.fromEquirectangular(ta)); }

/* ---------------------------------------------------------------- */
export class SetRuntime {
  constructor(name, json = {}) {
    this.name = name; this.json = json; this.group = new T.Group(); this.group.name = 'set:' + name; this.mix = 0; this.goal = 0; this.speed = 0; this.u = lightmapUniforms(); this.atlases = []; this.glows = []; this.anchors = new Map(); this.dyn = []; this.textures = []; this.sky = []; this.dirty = true; this.used = performance.now();
    const j = json; this.guests = j.guests || []; const box = j.box || j.room; if (box) { this.u.uBoxMin.value.set(...box.min, 1); this.u.uBoxMax.value.set(...box.max, 1); } if (j.probe) this.u.uProbe.value.set(...j.probe);
    const L = (l, d) => { const i = two(l?.intensity, d.i), c = l?.color, per = c && !Array.isArray(c) && typeof c === 'object'; return { pos: v3(l?.pos, d.pos), target: v3(l?.target, d.target), color: [col(per ? c.mime : c, d.color), col(per ? c.party ?? c.mime : c, d.color)], intensity: i, angle: ang(l?.angle ?? d.angle), penumbra: l?.penumbra ?? d.penumbra, radius: l?.radius ?? .12 }; };
    this.key = L(j.key, { pos: [-2.1, 3.3, 3.4], target: [0, 1, 0], color: '#ffd9b0', i: 26, angle: .5, penumbra: .8 }); this.rim = L(j.rim, { pos: [2.4, 3, -2.6], target: [0, 1.2, 0], color: '#9fb6e8', i: 14, angle: .6, penumbra: 1 });
    const f = j.fog, F = q => (q ? { color: col(q.color, '#efe3d4'), near: q.near ?? 12, far: q.far ?? 60 } : null), one = f?.mime || f?.party ? null : F(f); this.fog = f ? [one || F(f.mime || f.party), one || F(f.party || f.mime)] : null;
    this.exposure = two(j.exposure, 1); this.bloom = two(j.bloom, null); this.env = null;
  }
  /** which lightmap atlas a mesh uses */
  atlasFor(meshName) { return this.atlases.find(a => meshName.startsWith(a.match)) || this.atlases[0]; }
  addAtlas(match, a, b, sa, sb) { const u = { value: new T.Vector4(Math.PI * sa, Math.PI * sb, this.mix, this.json.reflection?.env ?? 1) }; this.atlases.push({ id: match, match, a, b, u }); this.atlases.sort((x, y) => y.match.length - x.match.length); }
  isMirror(mesh, m) { const r = this.json.reflection; return !!r?.materials?.some(n => m.name === n || m.name.startsWith(n)); }
  /** cross-fade to 'mime' | 'party' */
  setState(state, seconds = 1) { this.state = state; this.goal = state === 'party' ? 1 : 0; this.speed = seconds > 0 ? 1 / seconds : 1e9; this.from = this.mix; this.time = 0; this.seconds = seconds; if (seconds <= 0) { this.mix = this.goal; this.dirty = true; } }
  update(dt, t) {
    if (this.mix !== this.goal) { this.time += dt; const x = Math.min(1, this.time / Math.max(1e-3, this.seconds)), e = x * x * (3 - 2 * x); this.mix = x >= 1 ? this.goal : lerp(this.from, this.goal, e); this.dirty = true; }
    const k = this.mix; if (this.dirty) { this.dirty = false; for (const a of this.atlases) a.u.value.z = k; this.env?.set(k); for (const s of this.sky) s.uniforms.k.value.z = k; this.onmix?.(k); }
    for (const g of this.glows) { const i = lerp(g.a, g.b, k), f = g.flicker ? 1 + g.flicker * (Math.sin(t * 9.1 + g.seed) * .4 + Math.sin(t * 14.7 + g.seed * 2.3) * .35 + Math.sin(t * 23.9 + g.seed * 1.7) * .25) : 1; g.m.emissiveIntensity = g.base * i * f; }
    if (k > .02) for (const d of this.dyn) d(dt, t, k);
  }
  /** all empties whose name starts with prefix: [{name,pos,quat,node}] */
  find(prefix) { return [...this.anchors.values()].filter(a => a.name.startsWith(prefix)); }
  dispose(ctx) { releaseMaterials(ctx, this.group); this.group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.textures.forEach(disposeTexture); this.env?.dispose(); this.group.removeFromParent(); }
}
const col = (c, d) => (c == null ? new T.Color(d) : Array.isArray(c) ? new T.Color().setRGB(...c) : new T.Color(c)), ang = a => (a > 1.6 ? a * Math.PI / 180 : a);      // arrays are linear rgb; angles above 1.6 are degrees

const skyMaterial = (a, b, sa, sb) => new T.ShaderMaterial({ name: 'sky', side: T.DoubleSide, depthWrite: false, fog: false, uniforms: { a: { value: a }, b: { value: b }, k: { value: new T.Vector4(sa, sb, 0, 0) } },
  vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D a,b; uniform vec4 k; void main(){ gl_FragColor=vec4(mix(texture2D(a,vU).rgb*k.x,texture2D(b,vU).rgb*k.y,k.z),0.); }' });

export async function loadSet(name, { renderer, pmrem, ctx, base = 'sets/' + name + '/', onProgress = () => {} }) {
  const json = await loadJSON(base + 'set.json'), set = new SetRuntime(name, json), part = {}, w = { glb: .5, lm: .4, env: .1 }, tell = (k, p) => { part[k] = p; onProgress(Object.keys(w).reduce((s, q) => s + w[q] * (part[q] || 0), 0)); };
  const list = json.atlases || [{ match: 'LM', mime: 'lm_mime.webp', party: 'lm_party.webp', scale: { mime: json.lm?.mime ?? 1, party: json.lm?.party ?? 1 } }], file = async (f, o) => { const t = await loadTexture(base + f, o); set.textures.push(t); return t; };
  let done = 0; const lmJobs = list.map(async a => { const [ta, tb] = await Promise.all([a.mime, a.party].map(async f => { const t = await file(f, { srgb: true, flipY: false }); tell('lm', ++done / list.length / 2); return t; })); const [sa, sb] = two(a.scale, 1); for (const t of [ta, tb]) t.channel = 1; set.addAtlas(a.match, ta, tb, sa, sb); });
  const envJob = Promise.all(['env_mime.webp', 'env_party.webp'].map(f => loadTexture(base + f, { srgb: true, flipY: true }))).then(([a, b]) => { const [sa, sb] = two(json.env, 1); set.env = roomLightFrom(renderer, pmrem, a, b, sa, sb); disposeTexture(a); disposeTexture(b); tell('env', 1); });
  const skyJob = json.sky ? Promise.all([json.sky.mime, json.sky.party || json.sky.mime].map(s => file(s.map, { srgb: true, flipY: false }))) : null;
  const [gltf] = await Promise.all([loadGLB(base + 'set.glb', p => tell('glb', p)), ...lmJobs, envJob, skyJob]);
  const root = gltf.scene; set.group.add(root); root.updateMatrixWorld(true); const prev = ctx.set; ctx.set = set; const skies = await skyJob;
  root.traverse(o => { if (o.isMesh) { const n = o.material.name || ''; if (/^SKY_/.test(n)) { const m = skyMaterial(skies?.[0] || white, skies?.[1] || white, json.sky?.mime?.scale ?? 1, (json.sky?.party || json.sky?.mime)?.scale ?? 1); o.material = m; o.renderOrder = -10; o.frustumCulled = false; set.sky.push(m); } else upgradeMaterial(o, ctx); } });
  ctx.set = prev; finishSet(set); onProgress(1); return set;
}
/** glows, anchors, frozen matrices */
export function finishSet(set) {
  const seen = new Set(), g = set.json.glow || {}; set.group.traverse(o => {
    const name = o.userData.name || o.name; if (o.isMesh) for (const m of [].concat(o.material)) if (m && /^GLOW_/.test(m.name) && !seen.has(m)) { seen.add(m); const v = g[m.name] ?? 1, [a, b] = two(typeof v === 'object' && v.intensity ? v.intensity : v, 1); set.glows.push({ m, a, b, base: 1, seed: seen.size * 7.31, flicker: v.flicker ?? (/flame|candle|fire/i.test(m.name) ? .16 : 0) }); }
    if (!o.isMesh && !o.isBone && name && !/^set:/.test(name)) set.anchors.set(name, { name, node: o, pos: o.getWorldPosition(new T.Vector3()), quat: o.getWorldQuaternion(new T.Quaternion()) });
    if (o.isMesh) o.receiveShadow = true;
  });
  if (!set.guests.length) set.guests = set.find('GUEST').map(a => ({ pos: a.pos.toArray(), rotY: new T.Euler().setFromQuaternion(a.quat, 'YXZ').y }));
  set.group.traverse(o => { o.updateMatrix(); if (!/^DYN_/.test(o.name)) o.matrixAutoUpdate = false; });
}

/* ---------------------------------------------------------------- the neutral photo studio (set=none): warm key, cool rim, soft room */
export function createStudio({ renderer, pmrem, ctx }) {
  const json = { cameras: { play: { pos: [0, 1.32, 5.1], target: [0, .92, 0], fov: 29 }, reveal: { pos: [.5, 1.35, 5.6], target: [0, .95, 0], fov: 30 }, wide: { pos: [0, 1.5, 7], target: [0, .95, 0], fov: 34 }, close: { pos: [.35, 1.46, 1.75], target: [0, 1.4, 0], fov: 20 }, face: { pos: [.12, 1.44, 1.15], target: [0, 1.42, 0], fov: 18 }, side: { pos: [4.6, 1.3, 1.6], target: [0, .9, 0], fov: 29 }, back: { pos: [0, 1.4, -5], target: [0, .92, 0], fov: 29 } },
    key: { pos: [-1.9, 3.0, 3.3], target: [0, 1.0, 0], color: '#ffdcb8', intensity: { mime: 46, party: 62 }, angle: .62, penumbra: 1, radius: .22 }, rim: { pos: [2.3, 2.7, -2.4], target: [0, 1.15, 0], color: '#a9c0ee', intensity: { mime: 34, party: 40 }, angle: .7, penumbra: 1 }, fog: null, exposure: { mime: 1, party: 1.12 }, guests: [{ pos: [-1.3, 0, -.6], rotY: .3 }, { pos: [1.3, 0, -.6], rotY: -.3 }, { pos: [.2, 0, -1.2], rotY: 0 }] };
  const set = new SetRuntime('studio', json); set.studio = true;
  const room = warm => { const s = new T.Scene(), add = (x, y, z, w, h, d, c, i, rot) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); s.add(m); return m; };
    const shell = new T.Mesh(new T.SphereGeometry(12, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; void main(){ float u=p.y*.5+.5; vec3 c=mix(vec3(.17,.125,.09),vec3(.30,.27,.25),smoothstep(.25,.6,u)); c=mix(c,vec3(.36,.37,.42),smoothstep(.6,1.,u)); c*=1.+.5*smoothstep(.2,1.,dot(normalize(p.xz),normalize(vec2(-.6,.8)))); gl_FragColor=vec4(c*${warm ? '1.35' : '1.'},1.);}` })); s.add(shell);
    add(-4.6, 3.6, 5.4, 2.6, 3.2, .1, '#ffd8b0', warm ? 9 : 7.5, [0, 2.44, 0]).lookAt(0, 1, 0); add(5.2, 2.6, 3.2, 1.6, 3.4, .1, '#ffe9d6', 1.6).lookAt(0, 1, 0); add(4.6, 3.2, -5, 1.1, 4, .1, '#a8c0f2', 6).lookAt(0, 1, 0); add(-5.6, 2.4, -3.4, .8, 3.4, .1, '#ffcfa0', 2.2).lookAt(0, 1, 0); add(0, 6.4, 0, 4, .1, 3, '#f3efe9', 1.5); return s; };
  const a = pmrem.fromScene(room(false), 0, .1, 40, { position: new T.Vector3(0, 1.35, 0) }), b = pmrem.fromScene(room(true), 0, .1, 40, { position: new T.Vector3(0, 1.35, 0) }); set.env = new RoomLight(renderer, a, b, 1, 1, () => pmrem.fromScene(room(false), 0, .1, 40));
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; let y, z; if (t < .45) { z = 5 - t / .45 * 6.2; y = 0; } else if (t < .75) { const q = (t - .45) / .3 * Math.PI / 2; z = -1.2 - Math.sin(q) * 2.2; y = 2.2 - Math.cos(q) * 2.2; } else { z = -3.4; y = 2.2 + (t - .75) / .25 * 5; } pts.push([y, z]); }
  const g = new T.BufferGeometry(), pos = [], uv = [], ix = [], W = 9, NX = 24; pts.forEach(([y, z], i) => { for (let k = 0; k <= NX; k++) { pos.push((k / NX * 2 - 1) * W, y, z); uv.push(k / NX * 6, i / 40 * 6); } }); for (let i = 0; i < 40; i++) for (let k = 0; k < NX; k++) { const q = i * (NX + 1) + k; ix.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const cyc = new T.Mesh(g, new T.MeshStandardMaterial({ name: 'cyclorama', color: '#c9bcae', roughness: .62, side: T.DoubleSide })); cyc.name = 'cyclorama'; upgradeMaterial(cyc, ctx); cyc.castShadow = false; const m = cyc.material, before = m.onBeforeCompile; /* contact shadows + "baked" flag */ m.onBeforeCompile = s => { before(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = - mvPosition.xyz; vWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <opaque_fragment>', 'outgoingLight *= bodyAO( vWp, toWorld( normal ) ); outgoingLight *= mix( .55, 1., smoothstep( 6.5, 1.5, length( vWp.xz ) + max( 0., vWp.y - 2. ) * .8 ) );\n#include <opaque_fragment>').replace('gl_FragColor.a = 1.;', 'gl_FragColor.a = 0.;'); }; m.customProgramCacheKey = () => 'cyc';
  set.group.add(cyc); finishSet(set); return set;
}
