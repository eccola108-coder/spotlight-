/* "How to make porridge" — the Three Bears' cosy kitchen: Baby Bear (chef hat, apron) cooks porridge step by step.
   Steps: put water and oats in a pot → add milk and a little salt → heat and stir for 5 minutes → eat it with sugar or honey. */
import * as THREE from 'three';
import { H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, setSeed, tex, woodTex, stoneTex, GLOW, textTex, std, phy, emis, add, box, group } = H;
const rnd = (a, b) => a + Math.random() * (b - a);
const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), clearLater = () => TM.splice(0).forEach(clearTimeout);
const sfx = n => window.__sfx && window.__sfx(n);
const kill = o => G() && G().killTweensOf(o);
const L2 = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));
const keepAll = o => { o.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return o; };

function rr(x, X, Y, W, Hh, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + Hh, R); x.arcTo(X + W, Y + Hh, X, Y + Hh, R); x.arcTo(X, Y + Hh, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
const BUB = new Map();
function bubbleSprite(text, bg = '#ffffff') { const key = text + bg; if (BUB.has(key)) return BUB.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '800 60px "Baloo 2", Nunito, sans-serif'; x.font = F; const w = Math.ceil(x.measureText(text).width) + 80, h = 112; c.width = w; c.height = h + 36; x.font = F;
  x.fillStyle = 'rgba(60,30,10,.25)'; rr(x, 8, 10, w - 12, h - 8, 46); x.fill(); x.fillStyle = bg; rr(x, 3, 3, w - 12, h - 10, 46); x.fill(); x.beginPath(); x.moveTo(w * .26, h - 14); x.lineTo(w * .26 + 38, h - 14); x.lineTo(w * .26 - 4, h + 32); x.closePath(); x.fill();
  x.fillStyle = '#3b1f0e'; x.textBaseline = 'middle'; x.fillText(text, 36, h / 2 - 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.center.set(.27, 0); s.renderOrder = 30; s.userData.sx = c.width * .0016; s.userData.sy = c.height * .0016; s.visible = false; BUB.set(key, s); return s; }
function bursts(sc, n = 90) { const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; sc.add(s); return s; }); let K = 0;
  const fn = (at, color, cnt = 12, o = {}) => { const g = G(); if (!g) return; for (let i = 0; i < cnt; i++) { const s = P[K++ % n]; s.visible = true; s.material.color.set(Array.isArray(color) ? color[i % color.length] : color); s.material.opacity = 1; s.position.copy(at); s.scale.setScalar(o.size || .07);
      g.killTweensOf(s.position); g.killTweensOf(s.material); const sp = o.spread ?? .3, d = o.dur || .9;
      if (o.ring) { const a = i / cnt * Math.PI * 2; g.to(s.position, { x: at.x + Math.cos(a) * sp, y: at.y + Math.sin(a) * sp, z: at.z, duration: d }); } else g.to(s.position, { x: at.x + rnd(-sp, sp), y: at.y + rnd(.05, o.up ?? .5), z: at.z + rnd(-sp, sp) * .5, duration: d, ease: 'power2.out' });
      g.to(s.material, { opacity: 0, duration: d, ease: 'power2.in', onComplete: () => s.visible = false }); } };
  fn.clear = () => P.forEach(s => { kill(s.position); kill(s.material); s.visible = false; }); return fn; }

/* a soft toy-like bear: body, belly, head, ears, muzzle, arms that can stir */
function makeBear(h = 1, fur = '#a0622d', o = {}) { const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig); rig.scale.setScalar(h);
  const F = phy(fur, { roughness: .9, sheen: 1, sheenColor: new THREE.Color('#f5d0a9') }), L = std('#f3d2a8', { roughness: .9 }), D = std('#1c1917', { roughness: .3 });
  add(rig, new THREE.SphereGeometry(.32, 24, 18), F, [0, .55, 0], [0, 0, 0], [1, 1.15, .9]); add(rig, new THREE.SphereGeometry(.22, 20, 14), L, [0, .52, .15], [0, 0, 0], [1, 1.2, .6]);
  const head = new THREE.Group(); head.position.set(0, 1.05, .02); rig.add(head);
  add(head, new THREE.SphereGeometry(.25, 24, 18), F, [0, 0, 0]); add(head, new THREE.SphereGeometry(.11, 16, 12), L, [0, -.05, .2], [0, 0, 0], [1.2, .9, .9]); add(head, new THREE.SphereGeometry(.045, 12, 10), D, [0, -.01, .3], [0, 0, 0], [1.3, .9, 1]);
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.09, 14, 10), F, [s * .18, .18, -.02]); add(head, new THREE.SphereGeometry(.05, 10, 8), L, [s * .18, .18, .04], [0, 0, 0], [1, 1, .4]);
    add(head, new THREE.SphereGeometry(.035, 12, 10), D, [s * .09, .06, .21]); add(head, new THREE.SphereGeometry(.012, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), [s * .09 + .01, .075, .24]); }
  const mouth = add(head, new THREE.TorusGeometry(.035, .009, 6, 14, Math.PI), D, [0, -.09, .27], [0, 0, Math.PI]);
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .3, .75, .02); rig.add(a); add(a, new THREE.CapsuleGeometry(.08, .26, 6, 12), F, [0, -.17, 0]); add(a, new THREE.SphereGeometry(.085, 12, 10), F, [0, -.34, 0]); a.rotation.z = s * .25; return a; });
  for (const s of [-1, 1]) { add(rig, new THREE.CapsuleGeometry(.1, .14, 6, 12), F, [s * .14, .15, .02]); add(rig, new THREE.SphereGeometry(.09, 12, 10), L, [s * .14, .05, .1], [0, 0, 0], [1, .5, 1.2]); }
  if (o.chef) { const hat = group(head, [0, .22, -.02]); const W = std('#ffffff', { roughness: .8 }); add(hat, new THREE.CylinderGeometry(.16, .15, .12, 20), W, [0, .02, 0]); for (let i = 0; i < 6; i++) add(hat, new THREE.SphereGeometry(.09, 12, 10), W, [Math.cos(i) * .09, .14, Math.sin(i) * .09]); add(hat, new THREE.SphereGeometry(.1, 12, 10), W, [0, .19, 0]);
    add(rig, new THREE.CylinderGeometry(.24, .3, .45, 24, 1, true, -Math.PI / 2.6, Math.PI / 1.3), std('#ef4444', { side: THREE.DoubleSide, roughness: .7, map: tex(128, 128, (x) => { x.fillStyle = '#ef4444'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16); }, [2, 2]) }), [0, .48, .07]); }
  if (o.bow) { const b = group(head, [.14, .2, .05]); for (const s of [-1, 1]) add(b, new THREE.ConeGeometry(.05, .1, 10), phy('#ec4899'), [s * .05, 0, 0], [0, 0, s * Math.PI / 2]); }
  if (o.tie) { add(rig, new THREE.ConeGeometry(.05, .16, 4), phy('#2563eb'), [0, .78, .27], [Math.PI, 0, 0]); }
  keepAll(root); let talk = 0, t0 = Math.random() * 9;
  return { root, rig, head, arms, mouth, say(s) { talk = s; }, update(dt) { t0 += dt; rig.position.y = Math.abs(Math.sin(t0 * 1.6)) * .01; head.rotation.z = Math.sin(t0 * .9) * .05; const k = talk > 0 ? Math.abs(Math.sin(t0 * 14)) : 0; if (talk > 0) talk -= dt; mouth.scale.set(1, 1 + k * 1.5, 1); } };
}

export const PR_SCENES = {
  kitchen(world) {
    setSeed(321); const sc = new THREE.Scene(); sc.background = new THREE.Color('#3b2414'); sc.environment = world.roomEnv; sc.environmentIntensity = .35;
    const logs = std('#ffffff', { map: woodTex('#a86b3c', [4, 3]), roughness: .8 }), floor = std('#ffffff', { map: woodTex('#8a5a32', [6, 4]), roughness: .7 });
    add(sc, new THREE.PlaneGeometry(14, 10), floor, [0, 0, 1], [-Math.PI / 2, 0, 0]);
    const back = new THREE.Shape(L2([[-6, 0], [6, 0], [6, 4], [-6, 4]])); back.holes.push(new THREE.Path(L2([[1.6, 1.3], [3.2, 1.3], [3.2, 2.6], [1.6, 2.6]])));
    add(sc, new THREE.ExtrudeGeometry(back, { depth: .2, bevelEnabled: false }), logs, [0, 0, -3.2]); add(sc, new THREE.BoxGeometry(.2, 4, 8), logs, [-4.2, 2, 0]);
    for (let y = .25; y < 4; y += .5) add(sc, new THREE.CylinderGeometry(.12, .12, 12, 10), std('#94592c', { roughness: .8 }), [0, y, -2.98], [0, 0, Math.PI / 2]);
    // window to the snowy-green forest
    const forest = tex(512, 400, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7dd3fc'); g.addColorStop(1, '#e0f2fe'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const X = i * 40 - 10, H2 = 140 + (i * 53) % 120; x.fillStyle = ['#166534', '#15803d', '#14532d'][i % 3]; x.beginPath(); x.moveTo(X, h); x.lineTo(X + 30, h - H2); x.lineTo(X + 60, h); x.fill(); } });
    add(sc, new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ map: forest, toneMapped: false }), [2.4, 1.95, -3.3], [0, 0, 0], null, false);
    for (const [w, h, p] of [[1.8, .1, [2.4, 2.65, -2.95]], [1.8, .1, [2.4, 1.25, -2.95]], [.1, 1.4, [1.55, 1.95, -2.95]], [.1, 1.4, [3.25, 1.95, -2.95]], [.06, 1.3, [2.4, 1.95, -2.98]]]) box(sc, w, h, .12, std('#fef3c7'), p, [0, 0, 0], .02);
    for (const s of [-1, 1]) box(sc, .45, 1.5, .04, std('#ffffff', { map: tex(64, 64, (x) => { x.fillStyle = '#ef4444'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16); }, [2, 4]) }), [2.4 + s * 1.05, 1.95, -2.88], [0, 0, 0], .02);
    // stove (cast iron) + shelf + hanging spoons
    const ST = V(-.9, 0, -2.3);
    box(sc, 1.6, .85, .9, phy('#1f2937', { roughness: .4, metalness: .4 }), [ST.x, .425, ST.z], [0, 0, 0], .04); box(sc, 1.66, .05, .96, phy('#374151', { metalness: .6, roughness: .3 }), [ST.x, .87, ST.z], [0, 0, 0], .02);
    box(sc, .7, .4, .02, std('#111827'), [ST.x - .3, .4, ST.z + .46], [0, 0, 0], .02); add(sc, new THREE.CylinderGeometry(.06, .06, .5, 10), std('#4b5563', { metalness: .6 }), [ST.x + .55, 1.1, ST.z - .3]); add(sc, new THREE.CylinderGeometry(.06, .06, 2.2, 10), std('#4b5563', { metalness: .6 }), [ST.x + .55, 2.4, ST.z - .3]);
    add(sc, new THREE.TorusGeometry(.24, .02, 8, 28), std('#111827', { metalness: .5 }), [ST.x - .2, .9, ST.z + .05], [Math.PI / 2, 0, 0]);
    box(sc, 1.8, .06, .3, std('#ffffff', { map: woodTex('#c08a5a', [1, 1]) }), [ST.x, 1.9, -3.0], [0, 0, 0], .02);
    for (let i = 0; i < 4; i++) add(sc, new THREE.CylinderGeometry(.08, .08, .2 + (i % 2) * .08, 14), phy(['#fde68a', '#fca5a5', '#bbf7d0', '#bfdbfe'][i], { clearcoat: .8 }), [ST.x - .6 + i * .4, 2.05, -3.0]);
    // big table with three bowls (big, middle, small) — like in the fairy tale
    const TB = V(1.6, 0, -.6);
    const tcloth = tex(256, 256, (x) => { x.fillStyle = '#fef3c7'; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(220,38,38,.55)'; for (let i = 0; i < 8; i++) { x.fillRect(i * 32, 0, 12, 256); x.fillRect(0, i * 32, 256, 12); } }, [3, 2]);
    box(sc, 2.2, .06, 1.1, std('#ffffff', { map: tcloth, roughness: .9 }), [TB.x, .78, TB.z], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sc, .08, .76, .08, std('#7c4a22'), [TB.x + sx * .95, .38, TB.z + sz * .45]);
    const bowlGeo = r => new THREE.LatheGeometry(L2([[0, 0], [r * .55, 0], [r * .8, r * .15], [r, r * .55], [r * .95, r * .6]]), 28);
    const bowlM = phy('#dc2626', { roughness: .3, clearcoat: 1, side: THREE.DoubleSide });
    [[.24, -.7], [.19, -.1], [.14, .42]].forEach(([r, dx]) => { const b = group(sc, [TB.x + dx, .81, TB.z - .22]); add(b, bowlGeo(r), bowlM, [0, 0, 0]); add(b, new THREE.CircleGeometry(r * .85, 24), std('#f5e6c8'), [0, r * .5, 0], [-Math.PI / 2, 0, 0], null, false); });
    for (const [dx, s] of [[-.65, 1.2], [0, 1], [.6, .8]]) { const ch = group(sc, [TB.x + dx, 0, TB.z - .8]); ch.scale.setScalar(s); box(ch, .44, .05, .42, std('#a16207'), [0, .45, 0], [0, 0, 0], .02); box(ch, .44, .5, .05, std('#a16207'), [0, .72, -.19], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(ch, .04, .45, .04, std('#7c4a22'), [sx * .18, .22, sz * .17]); }
    // rug + a jar of honey on the table
    add(sc, new THREE.CircleGeometry(1.3, 40), std('#ffffff', { map: tex(256, 256, (x) => { ['#b91c1c', '#f59e0b', '#15803d', '#f59e0b', '#b91c1c'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(128, 128, 128 - i * 24, 0, 7); x.fill(); }); }) }), [.2, .005, .8], [-Math.PI / 2, 0, 0]).castShadow = false;
    const honey = group(sc, [TB.x + .95, .81, TB.z - .22]); add(honey, new THREE.CylinderGeometry(.1, .09, .2, 18), phy('#f59e0b', { transparent: true, opacity: .85, roughness: .1, clearcoat: 1 }), [0, .1, 0]); add(honey, new THREE.CylinderGeometry(.11, .11, .04, 18), std('#ef4444'), [0, .21, 0]);
    add(honey, new THREE.PlaneGeometry(.12, .08), std('#ffffff', { map: textTex(['HONEY'], { w: 256, h: 128, bg: '#fef3c7', ink: '#92400e', font: 'bold 60px sans-serif', frame: null }) }), [0, .1, .1], [0, 0, 0], null, false);
    const sugar = group(sc, [TB.x - .9, .81, TB.z + .28]); add(sugar, new THREE.CylinderGeometry(.08, .08, .14, 18), phy('#ffffff', { roughness: .2, clearcoat: 1 }), [0, .07, 0]); add(sugar, new THREE.SphereGeometry(.08, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), phy('#93c5fd'), [0, .14, 0]);
    mergeStatic(sc);

    /* ---- light ---- */
    sc.add(new THREE.HemisphereLight('#fff4e0', '#5b3a1e', .8));
    const key = new THREE.DirectionalLight('#fff1d6', 2.2); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); key.shadow.bias = -.0004; sc.add(key);
    const win = new THREE.PointLight('#e0f2fe', 4, 6, 1.5); win.position.set(2.4, 2, -2.4); sc.add(win);
    const fireL = new THREE.PointLight('#fb923c', 0, 3, 1.5); fireL.position.set(ST.x - .2, 1.0, ST.z + .2); sc.add(fireL);

    /* ---- the bears ---- */
    const baby = makeBear(.95, '#b7773e', { chef: true }), mama = makeBear(1.35, '#c08457', { bow: true }), papa = makeBear(1.55, '#7c4a22', { tie: true });
    sc.add(baby.root, mama.root, papa.root);
    /* ---- the cooking props ---- */
    const pot = group(sc, [0, 0, 0]); const potM = phy('#64748b', { metalness: .8, roughness: .25, side: THREE.DoubleSide, map: tex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#93c5fd'); g.addColorStop(.6, '#64748b'); g.addColorStop(1, '#f472b6'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) });
    add(pot, new THREE.LatheGeometry(L2([[0, 0], [.27, 0], [.3, .03], [.3, .32], [.32, .34]]), 32), potM, [0, 0, 0]); for (const s of [-1, 1]) add(pot, new THREE.TorusGeometry(.05, .015, 6, 12, Math.PI), std('#111827'), [s * .33, .26, 0], [0, 0, s * -Math.PI / 2]);
    const fillM = new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: .2, transparent: true, opacity: .85 }); const fillD = add(pot, new THREE.CircleGeometry(.29, 32), fillM, [0, .02, 0], [-Math.PI / 2, 0, 0], null, false);
    const spoonOld = group(pot, [0, .05, 0]); const sp = group(spoonOld, [.16, 0, 0], [0, 0, -.45]); spoonOld.visible = false;
    const spoon = new THREE.Group(); sc.add(spoon); { const st = add(spoon, new THREE.CylinderGeometry(.018, .022, 1, 8), std('#a16207'), [0, .5, 0]); st.userData.keep = true; } const spBowl = add(sc, new THREE.SphereGeometry(.05, 12, 8), std('#a16207'), [0, 0, 0], [0, 0, 0], [1.3, .5, 1]); spBowl.visible = false;
    const stool = group(sc, [0, 0, 0]); box(stool, .5, .06, .45, std('#a16207'), [0, .39, 0], [0, 0, 0], .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(stool, .05, .38, .05, std('#7c4a22'), [sx * .19, .19, sz * .17]); keepAll(stool); add(sp, new THREE.CylinderGeometry(.015, .02, .6, 8), std('#a16207'), [0, .3, 0]); add(sp, new THREE.SphereGeometry(.05, 12, 8), std('#a16207'), [0, 0, 0], [0, 0, 0], [1, .5, 1.3]); spoon.visible = false;
    keepAll(pot); const POT = V(ST.x - .2, .9, ST.z + .05); pot.position.copy(POT);
    const flames = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const f = add(sc, new THREE.ConeGeometry(.05, .16, 8), emis(i % 2 ? '#f97316' : '#facc15', 2.5), [POT.x + Math.cos(a) * .2, .95, POT.z + Math.sin(a) * .2], [0, 0, 0], null, false); f.visible = false; flames.push(f); }
    const oats = group(sc, [0, 0, 0]); { const bag = std('#c8a165', { roughness: 1 }); add(oats, new THREE.SphereGeometry(.16, 16, 12), bag, [0, 0, 0], [1, 1.3, .8]); add(oats, new THREE.CylinderGeometry(.05, .1, .1, 12), bag, [0, .22, 0]);
      add(oats, new THREE.PlaneGeometry(.18, .12), std('#ffffff', { map: textTex(['OATS'], { w: 256, h: 160, bg: '#fde68a', ink: '#713f12', font: 'bold 70px sans-serif', frame: '#a16207' }) }), [0, .02, .13], [0, 0, 0], null, false); keepAll(oats); }
    const jug = group(sc, [0, 0, 0]); add(jug, new THREE.CylinderGeometry(.1, .12, .3, 18), phy('#e0f2fe', { transparent: true, opacity: .4, roughness: .05 }), [0, .15, 0]); add(jug, new THREE.CylinderGeometry(.095, .115, .22, 18), std('#60a5fa'), [0, .12, 0]); keepAll(jug);
    const milk = group(sc, [0, 0, 0]); add(milk, new THREE.CylinderGeometry(.07, .08, .28, 16), phy('#ffffff', { roughness: .2, clearcoat: 1 }), [0, .14, 0]); add(milk, new THREE.CylinderGeometry(.035, .06, .08, 14), phy('#ffffff', { clearcoat: 1 }), [0, .32, 0]); add(milk, new THREE.CylinderGeometry(.037, .037, .03, 14), std('#2563eb'), [0, .37, 0]);
    add(milk, new THREE.PlaneGeometry(.12, .07), std('#ffffff', { map: textTex(['MILK'], { w: 256, h: 128, bg: '#dbeafe', ink: '#1d4ed8', font: 'bold 70px sans-serif', frame: null }) }), [0, .14, .082], [0, 0, 0], null, false); keepAll(milk);
    const salt = group(sc, [0, 0, 0]); add(salt, new THREE.CylinderGeometry(.04, .045, .12, 14), phy('#f8fafc', { transparent: true, opacity: .7, roughness: .05 }), [0, .06, 0]); add(salt, new THREE.SphereGeometry(.042, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#cbd5e1', { metalness: .8 }), [0, .12, 0]); keepAll(salt);
    const dipper = group(sc, [0, 0, 0]); add(dipper, new THREE.CylinderGeometry(.01, .01, .35, 8), std('#a16207'), [0, .17, 0]); for (let i = 0; i < 4; i++) add(dipper, new THREE.TorusGeometry(.035 - i * .003, .012, 6, 14), std('#d97706'), [0, -.02 + i * .03, 0], [Math.PI / 2, 0, 0]); keepAll(dipper);
    const sbowl = group(sc, [0, 0, 0]); add(sbowl, bowlGeo(.18), bowlM, [0, 0, 0]); const sfill = add(sbowl, new THREE.CircleGeometry(.155, 24), std('#f5e6c8', { roughness: .6 }), [0, .095, 0], [-Math.PI / 2, 0, 0], null, false); keepAll(sbowl);
    const spoon2 = group(sc, [0, 0, 0]); add(spoon2, new THREE.CylinderGeometry(.008, .01, .2, 6), std('#d1d5db', { metalness: 1, roughness: .2 }), [0, .1, 0]); add(spoon2, new THREE.SphereGeometry(.03, 10, 8), std('#d1d5db', { metalness: 1 }), [0, -.01, 0], [0, 0, 0], [1, .5, 1.3]); keepAll(spoon2);
    const timer = group(sc, [0, 0, 0]); const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256; const clockT = new THREE.CanvasTexture(clockC); clockT.colorSpace = THREE.SRGBColorSpace;
    const drawClock = m => { const x = clockC.getContext('2d'); x.clearRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.lineWidth = 12; x.strokeStyle = '#ef4444'; x.stroke();
      x.fillStyle = 'rgba(250,204,21,.6)'; x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 104, -Math.PI / 2, -Math.PI / 2 + m / 5 * Math.PI * 2); x.fill();
      x.fillStyle = '#1e293b'; x.font = '900 70px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${Math.floor(m)} min`, 128, 135); clockT.needsUpdate = true; };
    drawClock(0); add(timer, new THREE.CylinderGeometry(.22, .22, .05, 28), phy('#ef4444', { clearcoat: 1 }), [0, 0, 0], [Math.PI / 2, 0, 0]); add(timer, new THREE.CircleGeometry(.2, 28), new THREE.MeshBasicMaterial({ map: clockT, toneMapped: false }), [0, 0, .027], [0, 0, 0], null, false); keepAll(timer);
    const drops = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.016, 6, 5), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .3 })); m.visible = false; sc.add(m); return m; }); let dk = 0;
    const steam = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#f8fafc', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; sc.add(s); return s; });
    const PROPS = [oats, jug, milk, salt, dipper, sbowl, spoon2, timer];
    const burst = bursts(sc), W = o => o.getWorldPosition(V(0, 0, 0));
    const say = (who, text, dur = 2.2, bg) => { const s = bubbleSprite(text, bg); sc.add(s); s.visible = true; who.say(1.2); window.__voice && window.__voice(text, who === papa ? 'papa' : who === mama ? 'mama' : 'bear'); const h = W(who.head); s.position.set(h.x + .05, h.y + .35, h.z); const g = G(); if (!g) { s.scale.set(s.userData.sx, s.userData.sy, 1); return; }
      kill(s.scale); s.scale.set(.01, .01, 1); g.to(s.scale, { x: s.userData.sx, y: s.userData.sy, duration: .3, ease: 'back.out(2)' }); later(() => g.to(s.scale, { x: .01, y: .01, duration: .2, onComplete: () => s.visible = false }), dur * 1000); };
    function stream(from, to, color, n = 14, every = 70, size = 1, arc = .08) { const g = G(); if (!g) return; for (let i = 0; i < n; i++) later(() => { const d = drops[dk++ % drops.length], p = { k: 0 }; d.material.color.set(color); d.scale.setScalar(size); d.visible = true; d.position.copy(from);
      g.to(p, { k: 1, duration: .4, ease: 'none', onUpdate: () => { d.position.lerpVectors(from, to, p.k); d.position.y += Math.sin(p.k * Math.PI) * arc; }, onComplete: () => d.visible = false }); }, i * every); }
    let steamOn = false, stirOn = false, cookStep = 0, cur = null;
    const C = { water: new THREE.Color('#7dd3fc'), oats: new THREE.Color('#e7d7b5'), milk: new THREE.Color('#f5ecd9'), cooked: new THREE.Color('#efd9a7') };
    const setFill = (h, col, dur = 1) => { const g = G(); if (g) { g.to(fillD.position, { y: h, duration: dur }); g.to(fillM.color, { r: col.r, g: col.g, b: col.b, duration: dur }); } else { fillD.position.y = h; fillM.color.copy(col); } };
    function reset() { clearLater(); burst.clear(); PROPS.forEach(p => { kill(p.position); kill(p.rotation); if (p.parent !== sc) sc.attach(p); p.visible = false; p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
      drops.concat(steam).forEach(d => { kill(d.position); d.visible = false; }); [baby, mama, papa].forEach(b => { kill(b.root.position); kill(b.root.rotation); b.arms.forEach((a, i) => { kill(a.rotation); a.rotation.set(0, 0, (i ? 1 : -1) * .25); }); b.root.visible = false; });
      fillD.position.y = .02; fillM.color.copy(C.water); fillM.opacity = 0; flames.forEach(f => f.visible = false); fireL.intensity = 0; spoon.visible = false; steamOn = stirOn = false; cookStep = 0; drawClock(0); sfill.visible = false; }
    const arms0 = () => { baby.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, (i ? 1 : -1) * .25); }); stool.visible = false; };
    const place = (b, x, z, ry) => { b.root.visible = true; b.root.position.set(x, 0, z); b.root.rotation.set(0, ry, 0); };
    // the four steps; instant = jump straight to the end state (when the teacher comes back to the slide)
    const STEPS = [
      instant => { const g = G(); if (instant || !g) { fillM.opacity = .9; fillD.position.y = .2; fillM.color.copy(C.oats); return; }
        jug.visible = true; jug.position.set(POT.x + .5, 1.4, POT.z + .1); jug.rotation.z = 0; g.to(jug.rotation, { z: 1.9, duration: .5 }); fillM.opacity = .9; sfx('pour'); stream(V(POT.x + .38, 1.55, POT.z + .1), V(POT.x, 1.0, POT.z + .05), '#7dd3fc', 16, 60, 1.2);
        setFill(.16, C.water, 1.3); later(() => { g.to(jug.position, { y: 2.6, duration: .5, onComplete: () => jug.visible = false }); oats.visible = true; oats.position.set(POT.x + .45, 1.55, POT.z); oats.rotation.z = 0; g.to(oats.rotation, { z: 2.2, duration: .5 }); sfx('shake');
          stream(V(POT.x + .3, 1.55, POT.z), V(POT.x, 1.05, POT.z + .05), '#e7d7b5', 22, 50, .8, .02); setFill(.2, C.oats, 1.6); }, 1500);
        later(() => { g.to(oats.position, { y: 2.6, duration: .5, onComplete: () => oats.visible = false }); say(baby, 'Water and oats!', 2.2); }, 3200); },
      instant => { const g = G(); if (instant || !g) { fillD.position.y = .25; fillM.color.copy(C.milk); return; }
        milk.visible = true; milk.position.set(POT.x + .45, 1.4, POT.z); g.to(milk.rotation, { z: 2.0, duration: .5 }); sfx('pour'); stream(V(POT.x + .33, 1.55, POT.z), V(POT.x, 1.05, POT.z + .05), '#ffffff', 16, 60, 1.2); setFill(.25, C.milk, 1.4);
        later(() => { g.to(milk.position, { y: 2.6, duration: .5, onComplete: () => milk.visible = false }); salt.visible = true; salt.position.set(POT.x + .2, 1.5, POT.z + .1); salt.rotation.z = 2.6; sfx('shake');
          g.to(salt.position, { y: 1.42, duration: .1, yoyo: true, repeat: 7 }); stream(V(POT.x + .17, 1.4, POT.z + .1), V(POT.x + .05, 1.1, POT.z + .05), '#ffffff', 8, 90, .35, 0); }, 1600);
        later(() => { g.to(salt.position, { y: 2.6, duration: .5, onComplete: () => salt.visible = false }); say(baby, 'A little salt!', 2.2); }, 3000); },
      instant => { const g = G(); flames.forEach(f => f.visible = true); fireL.intensity = 3; spoon.visible = true; stirOn = true; steamOn = true; if (instant || !g) { fillM.color.copy(C.cooked); drawClock(5); return; }
        sfx('fire'); timer.visible = true; timer.position.set(POT.x - .15, 1.95, POT.z - .1); timer.rotation.y = -.6; g.from(timer.scale, { x: .01, y: .01, z: .01, duration: .4, ease: 'back.out(3)' });
        const m = { v: 0 }; g.to(m, { v: 5, duration: 3.4, ease: 'none', onUpdate: () => drawClock(m.v), onComplete: () => { sfx('ding'); burst(W(timer), '#fde047', 14, { ring: true, spread: .3 }); } }); g.to(fillM.color, { r: C.cooked.r, g: C.cooked.g, b: C.cooked.b, duration: 3.4 });
        baby.arms[1].rotation.x = -1.0; say(baby, 'Stir, stir, stir!', 2.4); later(() => say(baby, '5 minutes!', 2.0), 3500); },
      instant => { const g = G(); flames.forEach(f => f.visible = false); fireL.intensity = 0; stirOn = false; spoon.visible = false; steamOn = true; sbowl.visible = true; sbowl.position.set(TB.x + .78, .81, TB.z + .25); sfill.visible = true;
        place(mama, TB.x + .05, TB.z - .9, 0); place(papa, TB.x - .7, TB.z - .9, .15); if (instant || !g) return;
        g.from(sfill.scale, { x: .01, y: .01, z: .01, duration: .5 }); dipper.visible = true; dipper.position.set(TB.x + .78, 1.3, TB.z + .25); g.to(dipper.rotation, { z: .3, duration: .3, yoyo: true, repeat: 5 });
        later(() => { sfx('pour'); stream(V(TB.x + .78, 1.27, TB.z + .25), V(TB.x + .78, .92, TB.z + .25), '#f59e0b', 14, 80, .9, 0); }, 300);
        later(() => { dipper.visible = false; spoon2.visible = true; baby.arms[1].add(spoon2); spoon2.position.set(0, -.36, .05); g.fromTo(baby.arms[1].rotation, { x: -.6 }, { x: -2.2, duration: .35, yoyo: true, repeat: 3 }); sfx('yum'); }, 1500);
        later(() => { say(baby, 'Yummy!', 2.4); burst(W(baby.head).add(V(0, .2, .2)), ['#f472b6', '#fb7185'], 18, { ring: true, spread: .35 }); mama.say(1); papa.say(1); }, 3000);
        later(() => { say(papa, 'It’s yummy!', 2.2, '#fef3c7'); }, 4200); }
    ];
    const cams = { cover: { pos: V(.6, 2.0, 5.2), tgt: V(.6, 1.2, -1.4), fov: 44, shift: .16 }, cook: { pos: V(-3.1, 2.15, 1.7), tgt: V(-.85, 1.2, -1.9), fov: 42, shift: .3 },
      eat: { pos: V(2.6, 1.8, 3.6), tgt: V(2.1, 1.05, -.6), fov: 44, shift: .24 }, read: { pos: V(.6, 2.0, 4.6), tgt: V(.6, 1.2, -1.2), fov: 44, shift: .24 }, final: { pos: V(1.4, 1.9, 4.0), tgt: V(1.4, 1.1, -.8), fov: 44, shift: .28 } };
    const CAMSTEP = ['cook', 'cook', 'cook', 'eat'];
    function camTo(k) { const C2 = cams[k], g = G(), v = world.view; if (!g) { v.pos.copy(C2.pos); v.tgt.copy(C2.tgt); return; } g.to(v.pos, { x: C2.pos.x, y: C2.pos.y, z: C2.pos.z, duration: 1.4, ease: 'power2.inOut', overwrite: true }); g.to(v.tgt, { x: C2.tgt.x, y: C2.tgt.y, z: C2.tgt.z, duration: 1.4, ease: 'power2.inOut', overwrite: true }); }
    return { scene: sc, exposure: .9, bloom: { strength: .25, radius: .5, threshold: 1.5 }, grade: { vig: .35, tint: '#fff7ed', sat: 1.12 }, cams,
      mode(m) { reset(); cur = m; place(baby, POT.x + .35, POT.z + .62, -1.5); baby.root.position.y = .42; stool.visible = true; stool.position.set(POT.x + .35, 0, POT.z + .62);
        if (m === 'cover' || m === 'final' || m === 'read') { arms0(); place(mama, TB.x - .2, TB.z - .85, 0); place(papa, TB.x - .85, TB.z - .85, .15); place(baby, TB.x + .55, TB.z - .7, -.2); if (m !== 'cover') { fillM.opacity = .9; fillD.position.y = .25; fillM.color.copy(C.cooked); sbowl.visible = true; sbowl.position.set(TB.x + .78, .81, TB.z + .25); sfill.visible = true; steamOn = true; } }
        if (m === 'final') later(() => { say(baby, 'Try it at home!', 2.6); for (let i = 0; i < 5; i++) later(() => burst(V(TB.x + rnd(-1, 1), rnd(1.8, 2.6), -1), ['#f472b6', '#fde047', '#86efac'], 18, { ring: true, spread: .5 }), i * 400); }, 1200); },
      step(k, instant) { cookStep = k + 1; if (k === 3) { place(baby, TB.x + 1.35, TB.z + .05, -1.0); arms0(); } camTo(CAMSTEP[k]); STEPS[k](instant); },
      restore(n) { for (let k = 0; k < n; k++) STEPS[k](true); if (n >= 4) { place(baby, TB.x + 1.35, TB.z + .05, -1.0); arms0(); } camTo(n >= 4 ? 'eat' : 'cook'); },
      wrong() { const g = G(); g && g.fromTo(baby.head.rotation, { y: -.4 }, { y: .4, duration: .14, yoyo: true, repeat: 5, onComplete: () => baby.head.rotation.y = 0 }); say(baby, 'Hmm… not yet!', 1.8, '#fee2e2'); },
      update(dt, t) { [baby, mama, papa].forEach(b => b.root.visible && b.update(dt)); flames.forEach((f, i) => { if (f.visible) f.scale.y = 1 + .3 * Math.sin(t * 14 + i); });
        if (stirOn) { const a = t * 3.2, S2 = V(POT.x + Math.cos(a) * .12, POT.y + .2, POT.z + Math.sin(a) * .12), arm = baby.arms[1];
          arm.parent.updateMatrixWorld(true); const sh = arm.parent.localToWorld(arm.position.clone()), P = S2.clone().add(V(0, .42, 0)).lerp(sh, .25), dl = arm.parent.worldToLocal(P.clone()).sub(arm.position).normalize();
          arm.quaternion.setFromUnitVectors(V(0, -1, 0), dl); arm.updateMatrixWorld(true); const paw = arm.localToWorld(V(0, -.34, 0)), d = S2.clone().sub(paw), L = d.length();
          spoon.visible = true; spoon.position.copy(paw); spoon.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); spoon.scale.set(1, L, 1); spBowl.visible = true; spBowl.position.copy(S2); }
        else { spoon.visible = false; spBowl.visible = false; }
        if (steamOn) steam.forEach((s, i) => { const k = (t * .35 + i / steam.length) % 1, at = cookStep >= 4 || cur === 'read' || cur === 'final' ? V(TB.x + .78, .95, TB.z + .25) : V(POT.x, 1.25, POT.z); s.visible = true; s.position.set(at.x + Math.sin(i * 2 + k * 3) * .1, at.y + k * .7, at.z); s.scale.setScalar(.15 + k * .35); s.material.opacity = .5 * (1 - k); }); }
    };
  }
};
