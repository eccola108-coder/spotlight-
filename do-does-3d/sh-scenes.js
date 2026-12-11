/* Sounds /iː/ and /ɪ/ (Spotlight 6, ex. 5 p. 42) — "Sheep or Ship?": a sunny harbour with a fluffy sheep on the pier
   (long /iː/ — sheeeep) and a little ship on the sea (short /ɪ/ — ship). Words fly to the sheep or load onto the ship. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, GLOW, std, phy, emis, add, box, group, sunLight } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);

function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function bubble(text, bg = '#ffffff', ink = '#1e293b') { const c = document.createElement('canvas'), x = c.getContext('2d'), F = '900 64px "Baloo 2", Nunito, sans-serif'; x.font = F;
  const w = Math.ceil(x.measureText(text).width) + 80, h = 116; c.width = w; c.height = h + 36; x.font = F; x.fillStyle = 'rgba(15,23,42,.25)'; rr(x, 8, 10, w - 12, h - 8, 48); x.fill();
  x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 48); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0019; s.userData.sy = c.height * .0019; s.visible = false; return s; }
function bursts(sc, n = 80) {
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; sc.add(s); return s; });
  let K = 0;
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return;
    for (let i = 0; i < cnt; i++) { const s = P[K++ % n]; s.visible = true; s.material.color.set(Array.isArray(color) ? color[i % color.length] : color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .1);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .4, d = o.dur || .9;
      if (o.ring) { const a = i / cnt * Math.PI * 2; g.to(s.position, { x: at.x + Math.cos(a) * sp, y: at.y + Math.sin(a) * sp, z: at.z, duration: d, ease: 'power2.out' }); }
      else g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(.05, o.up ?? .6), z: at.z + rnd(-sp, sp) * .5, duration: d, ease: 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => { s.visible = false; } }); } };
  fn.clear = () => P.forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn; }
const RU = { heat: 'жара', hit: 'ударять', seek: 'искать', sick: 'больной', leave: 'уходить', live: 'жить', feet: 'ступни', fit: 'подходить' };
const cardTex = (w, col) => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; rr(x, 8, 8, 496, 304, 40); x.fill(); x.lineWidth = 14; x.strokeStyle = col; rr(x, 8, 8, 496, 304, 40); x.stroke();
  x.fillStyle = '#1e293b'; x.font = '900 140px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w, 256, 125); x.fillStyle = '#64748b'; x.font = '800 62px Nunito, sans-serif'; x.fillText(RU[w] || '', 256, 250); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export const SH_SCENES = {
  harbour(world) {
    setSeed(55); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .5;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = max(vP.y, 0.); vec3 c = mix(vec3(.86,.95,1.), vec3(.45,.75,1.), smoothstep(0., .2, h)); c = mix(c, vec3(.12,.5,.95), smoothstep(.2, .7, h)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    dome.frustumCulled = false; dome.renderOrder = -10; sc.add(dome);
    // sea with moving waves
    const wt = tex(256, 256, (x, w, h) => { x.fillStyle = '#1e9ee6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; for (let i = 0; i < 30; i++) { const X = Math.random() * w, Y = Math.random() * h; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 15, Y - 8, X + 30, Y); x.stroke(); } }, [24, 16]);
    add(sc, new THREE.PlaneGeometry(200, 120), std('#ffffff', { map: wt, roughness: .15, metalness: .1, emissive: '#0369a1', emissiveIntensity: .2 }), [0, -.05, -40], [-Math.PI / 2, 0, 0], null, false);
    // far coast: sand, hills, a lighthouse
    add(sc, new THREE.PlaneGeometry(200, 10), std('#fde68a'), [0, .0, -62], [-Math.PI / 2, 0, 0], null, false);
    for (const [x, r, c] of [[-40, 16, '#4ade80'], [-12, 12, '#22c55e'], [18, 18, '#86efac'], [46, 14, '#4ade80']]) add(sc, new THREE.SphereGeometry(r, 24, 12), std(c, { roughness: 1 }), [x, -r * .55, -70], [0, 0, 0], null, false);
    { const lh = group(sc, [14, 0, -58]); for (let i = 0; i < 5; i++) add(lh, new THREE.CylinderGeometry(1.1 - i * .12, 1.2 - i * .12, 1.6, 20), std(i % 2 ? '#ef4444' : '#ffffff'), [0, .8 + i * 1.6, 0]); add(lh, new THREE.SphereGeometry(.7, 16, 10), emis('#fde047', 2), [0, 8.6, 0]); }
    for (const [x, y, z, s] of [[-30, 16, -90, 4], [0, 22, -110, 5], [30, 15, -90, 4]]) { const g = group(sc, [x, y, z]); g.scale.setScalar(s); [[0, 0, 1], [1, -.2, .75], [-1, -.2, .7], [.4, .4, .7]].forEach(([a, b, r]) => add(g, new THREE.SphereGeometry(r, 14, 10), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: .3 }), [a, b, 0], [0, 0, 0], null, false)); }
    // the pier
    const plank = std('#ffffff', { map: woodTex('#b7834f', [4, 2]), roughness: .7 });
    box(sc, 3.2, .2, 9, plank, [-.2, .5, -1.5], [0, 0, 0], .02); for (const x of [-1.7, 1.3]) for (let z = -5.5; z < 3; z += 1.5) add(sc, new THREE.CylinderGeometry(.12, .12, 1.4, 10), std('#7c4a22'), [x, -.1, z]);
    for (const [x, z] of [[-1.2, -.3], [-1.0, -3.6]]) { const b = group(sc, [x, .6, z]); add(b, new THREE.CylinderGeometry(.22, .22, .5, 16), std('#a16207'), [0, .25, 0]); for (const y of [.08, .42]) add(b, new THREE.TorusGeometry(.225, .02, 6, 20), std('#57534e'), [0, y, 0], [Math.PI / 2, 0, 0]); }
    { const lb = group(sc, [-1.25, .6, 1.4]); add(lb, new THREE.TorusGeometry(.25, .08, 10, 24), std('#ef4444'), [0, .35, 0], [0, .4, 0]); }
    mergeStatic(sc);
    const sun = sunLight(sc, '#fff1d6', 3.0, V(-8, 14, 10), V(1, 0, -2), 10); sc.add(new THREE.HemisphereLight('#e0f2fe', '#0c4a6e', .8));

    /* ---- the sheep (on the pier) ---- */
    const sheep = group(sc, [.95, .6, -.5]), wool = std('#f8fafc', { roughness: 1 }), dark = std('#1e293b', { roughness: .6 });
    const sb = group(sheep, [0, .55, 0]);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(sb, new THREE.SphereGeometry(.2, 12, 10), wool, [Math.cos(a) * .3 * (i % 2 ? .8 : 1), Math.sin(i * 2.3) * .12 + .05, Math.sin(a) * .22]); }
    add(sb, new THREE.SphereGeometry(.33, 16, 12), wool, [0, .05, 0], [0, 0, 0], [1.3, 1, 1]);
    const head = group(sb, [.42, .12, 0]); add(head, new THREE.SphereGeometry(.15, 16, 12), dark, [0, 0, 0], [0, 0, 0], [1.2, 1, .95]);
    for (let i = 0; i < 6; i++) add(head, new THREE.SphereGeometry(.07, 10, 8), wool, [-.02 + (i % 3) * .05 - .04, .13, (i < 3 ? -1 : 1) * .04]);
    for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.04, 10, 8), std('#ffffff'), [.1, .05, s * .08]); add(head, new THREE.SphereGeometry(.022, 8, 6), std('#0f172a'), [.13, .05, s * .085]); add(head, new THREE.CapsuleGeometry(.03, .08, 4, 8), dark, [-.02, .05, s * .17], [s * 1.1, 0, 0]); }
    const mouth = add(head, new THREE.SphereGeometry(.035, 10, 8), std('#f472b6'), [.17, -.06, 0], [0, 0, 0], [1, .2, 1.4]);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const l = group(sheep, [sx * .2, .3, sz * .13]); add(l, new THREE.CylinderGeometry(.045, .04, .32, 8), dark, [0, -.13, 0]); return l; });
    sheep.scale.setScalar(1.35); sheep.rotation.y = -.5; sheep.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.keep = true; } });
    const bell = add(sb, new THREE.SphereGeometry(.05, 10, 8), phy('#facc15', { metalness: .9, roughness: .2 }), [.3, -.18, 0]);

    /* ---- the ship (on the sea) ---- */
    const ship = group(sc, [3.4, 0, -2.6], [0, -.35, 0]);
    const hull = new THREE.Shape(); hull.moveTo(-1.6, .5); hull.lineTo(1.9, .5); hull.quadraticCurveTo(1.7, -.15, 1.2, -.3); hull.lineTo(-1.3, -.3); hull.quadraticCurveTo(-1.6, -.1, -1.6, .5);
    const hg = new THREE.ExtrudeGeometry(hull, { depth: 1.1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05 }); hg.translate(0, 0, -.55);
    add(ship, hg, phy('#ef4444', { roughness: .4, clearcoat: .8 }), [0, 0, 0]); box(ship, 3.3, .12, 1.2, std('#ffffff', { map: woodTex('#d6a76c', [2, 1]) }), [.15, .52, 0], [0, 0, 0], .02);
    box(ship, 3.4, .14, 1.22, std('#ffffff'), [.15, .2, 0], [0, 0, 0], .02);
    box(ship, 1.0, .7, .9, std('#ffffff', { roughness: .5 }), [-.7, .95, 0], [0, 0, 0], .06); for (let i = 0; i < 3; i++) add(ship, new THREE.CircleGeometry(.09, 16), phy('#7dd3fc', { roughness: .1 }), [-1.0 + i * .3, 1.0, .455], [0, 0, 0], null, false);
    add(ship, new THREE.CylinderGeometry(.16, .2, .6, 16), std('#facc15'), [-.6, 1.55, 0]); add(ship, new THREE.CylinderGeometry(.17, .17, .1, 16), std('#1e293b'), [-.6, 1.86, 0]);
    add(ship, new THREE.CylinderGeometry(.03, .03, 1.6, 8), std('#78350f'), [.9, 1.3, 0]); const flag = add(ship, new THREE.PlaneGeometry(.45, .3, 8, 1), std('#2563eb', { side: THREE.DoubleSide }), [1.13, 1.95, 0], [0, 0, 0], null, false);
    ship.traverse(m => { if (m.isMesh) m.userData.keep = true; });
    const smoke = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#e5e7eb', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; sc.add(s); return s; });

    /* ---- word cards ---- */
    const cards = []; const mkCard = (w, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({ map: cardTex(w, col), transparent: true, side: THREE.DoubleSide, toneMapped: false })); m.visible = false; sc.add(m); cards.push(m); return m; };
    const sheepPile = [], shipPile = [];
    const burst = bursts(sc), bBaa = bubble('Beeeeee! /iː/', '#fdf2f8'), bToot = bubble('Toot! /ɪ/', '#e0f2fe'), bNo = bubble('?!', '#fee2e2'); sc.add(bBaa, bToot, bNo);
    const pop = (s, at, d = 1.6) => { const g = G(); s.position.copy(at); s.visible = true; if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return; } kill(s.scale); s.scale.set(.01, .01, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .3, ease: 'back.out(2)' }); later(() => g.to(s.scale, { x: .01, y: .01, duration: .2, onComplete: () => s.visible = false }), d * 1000); };
    const W = o => o.getWorldPosition(V(0, 0, 0));
    function reset() { clearLater(); burst.clear(); cards.splice(0).forEach(c => { kill(c.position); kill(c.rotation); sc.remove(c); c.geometry.dispose(); c.material.map.dispose(); });
      sheepPile.length = 0; shipPile.length = 0; [bBaa, bToot, bNo].forEach(s => s.visible = false); kill(sb.position); sb.position.y = .55; kill(sheep.position); sheep.position.y = .6; kill(sheep.rotation); sheep.rotation.set(0, -.5, 0); kill(ship.position); ship.position.set(3.4, 0, -2.6); }
    function send(word, toSheep) { const g = G(), c = mkCard(word, toSheep ? '#ec4899' : '#0ea5e9'); c.visible = true; c.position.set(1.6, 2.4, 1.2); c.scale.setScalar(.01);
      g && g.to(c.scale, { x: 1, y: 1, z: 1, duration: .35, ease: 'back.out(2)' });
      if (toSheep) { const k = sheepPile.length; sheepPile.push(c); const to = V(1.55 + (k % 2) * .9, 2.25 + Math.floor(k / 2) * .56, -.2);
        g && g.to(c.position, { x: to.x, y: to.y, z: to.z, duration: .8, delay: .35, ease: 'power2.inOut' });
        later(() => { sfx('baa'); kill(sheep.position); sheep.position.y = .6; g && g.to(sheep.position, { y: .9, duration: .2, yoyo: true, repeat: 3, ease: 'power2.out' }); legs.forEach((l, i) => g && g.fromTo(l.rotation, { x: i % 2 ? .4 : -.4 }, { x: 0, duration: .4, yoyo: true, repeat: 1 })); g && g.fromTo(mouth.scale, { y: .2 }, { y: 1.2, duration: .8, yoyo: true, repeat: 1 }); pop(bBaa, W(head).add(V(-.1, .35, 0)), 1.8); burst(W(sb), ['#f9a8d4', '#ffffff', '#fde047'], 18, { ring: true, spread: .6 }); }, 1000); }
      else { const k = shipPile.length; shipPile.push(c); const loc = V(.2 + (k % 2) * .85, .95 + Math.floor(k / 2) * .56, .62); c.rotation.y = 0;
        later(() => { ship.add(c); c.position.copy(ship.worldToLocal(c.position.clone())); c.rotation.set(0, 0, 0); g && g.to(c.position, { x: loc.x, y: loc.y, z: loc.z, duration: .8, ease: 'power2.inOut' }); }, 350);
        later(() => { sfx('toot'); g && g.to(ship.position, { y: -.12, duration: .15, yoyo: true, repeat: 3 }); pop(bToot, W(ship).add(V(-.6, 2.4, .2)), 1.6); smoke.forEach((s, i) => later(() => { s.visible = true; s.position.copy(W(ship)).add(V(-.75, 2.0, 0)); s.material.opacity = .8; s.scale.setScalar(.3); g && g.to(s.position, { y: '+=1.4', x: '-=.6', duration: 1.4 }); g && g.to(s.scale, { x: 1, y: 1, duration: 1.4 }); g && g.to(s.material, { opacity: 0, duration: 1.4, onComplete: () => s.visible = false }); }, i * 120)); }, 1200); } }
    function oops(toSheep) { const g = G(); sfx('wrong'); if (toSheep) { g && g.fromTo(sheep.rotation, { y: -.8 }, { y: -.2, duration: .12, yoyo: true, repeat: 5, onComplete: () => sheep.rotation.y = -.5 }); pop(bNo, W(head).add(V(0, .35, 0)), 1.0); }
      else { g && g.fromTo(ship.rotation, { z: -.06 }, { z: .06, duration: .15, yoyo: true, repeat: 5, onComplete: () => ship.rotation.z = 0 }); pop(bNo, W(ship).add(V(-.4, 2.3, 0)), 1.0); } }
    const cams = { cover: { pos: V(1.6, 2.2, 7.2), tgt: V(2.0, 1.2, -1.4), fov: 46, shift: .16 }, rule: { pos: V(2.2, 2.0, 6.2), tgt: V(2.2, 1.1, -1.4), fov: 46, shift: .24 },
      game: { pos: V(2.6, 2.1, 6.8), tgt: V(2.4, 1.5, -1.2), fov: 46, shift: .33 }, pairs: { pos: V(2.2, 1.8, 5.4), tgt: V(2.4, 1.2, -2.4), fov: 44, shift: .24 }, final: { pos: V(2.0, 2.4, 7.6), tgt: V(2.2, 1.5, -1.4), fov: 46, shift: .3 } };
    return { scene: sc, exposure: .78, bloom: { strength: .25, radius: .5, threshold: 1.6 }, grade: { vig: .3, tint: '#fffdf6', sat: 1.15 }, cams,
      mode(m) { reset(); if (m === 'final') { ['heat', 'seek', 'leave', 'feet'].forEach((w, i) => later(() => send(w, true), i * 250)); ['hit', 'sick', 'live', 'fit'].forEach((w, i) => later(() => send(w, false), 120 + i * 250)); later(() => { for (let i = 0; i < 6; i++) later(() => burst(V(rnd(-1, 4), rnd(2.5, 4), -2), ['#f472b6', '#fde047', '#67e8f9'], 20, { ring: true, spread: .7 }), i * 380); }, 2200); } },
      update(dt, t) { wt.offset.set(t * .01, t * .02); ship.position.y += (Math.sin(t * 1.4) * .05 - ship.position.y) * Math.min(1, dt * 3); ship.rotation.x = Math.sin(t * 1.1) * .025;
        const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 6 + p.getX(i) * 9) * .04 * (p.getX(i) + .23)); p.needsUpdate = true;
        legs.forEach((l, i) => l.rotation.z = 0); head.rotation.z = Math.sin(t * 1.6) * .08; bell.rotation.z = Math.sin(t * 5) * .3; },
      react(word, toSheep) { send(word, toSheep); }, wrong(toSheep) { oops(toSheep); }
    };
  }
};
