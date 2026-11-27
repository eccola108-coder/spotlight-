/* A little corner shop (Spotlight 6a "Make a meal of it!"): shelves, fridge, counter, cash register, shopkeeper,
   and the eight book products modelled in 3D with price tags. */
import * as THREE from 'three';
import { SCENES, H } from './scenes.js';
import { mergeStatic, LOW } from './quality.js';

const { V, G, srand, setSeed, tex, woodTex, tileTex, wallTex, GLOW, textTex, std, phy, emis, add, box, group, kid, roomShell, plant } = H;

export const PRODUCTS = [
  { key: 'biscuits',  c: 'packet', w: 'biscuits',  price: '£1.09' },
  { key: 'chocolate', c: 'bar',    w: 'chocolate', price: '£1.15' },
  { key: 'potatoes',  c: 'kilo',   w: 'potatoes',  price: '£2.15' },
  { key: 'bread',     c: 'loaf',   w: 'bread',     price: '89p' },
  { key: 'jam',       c: 'jar',    w: 'jam',       price: '£1.10' },
  { key: 'milk',      c: 'carton', w: 'milk',      price: '95p' },
  { key: 'coke',      c: 'bottle', w: 'Coke',      price: '79p' },
  { key: 'beans',     c: 'tin',    w: 'beans',     price: '67p' }
];

const label = (lines, bg, ink = '#ffffff', w = 256, h = 256, font = 'bold 54px sans-serif') => textTex(lines, { w, h, bg, ink, font, frame: null });
function priceTag(text) { const g = new THREE.Group();
  add(g, new THREE.PlaneGeometry(.17, .085), new THREE.MeshStandardMaterial({ map: textTex([text], { w: 256, h: 128, bg: '#fffef5', ink: '#111827', font: 'bold 72px sans-serif', frame: '#111827' }), roughness: .8, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], null, false);
  return g; }

/* the eight products (each ~25–35 cm, origin at the bottom centre) */
const MAKE = {
  biscuits() { const g = new THREE.Group(); box(g, .3, .12, .16, std('#ffffff', { map: label(['BISCUITS'], '#ec4899', '#ffffff', 512, 256, 'bold 90px sans-serif') }), [0, .06, 0], [0, 0, 0], .015);
    for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(.05, .05, .015, 20), std('#c2803c', { roughness: .8 }), [.17, .04 + i * .02, 0], [0, 0, Math.PI / 2]); return g; },
  chocolate() { const g = new THREE.Group(); box(g, .26, .025, .12, phy('#facc15', { metalness: .8, roughness: .25 }), [0, .013, 0], [0, 0, 0], .006);
    box(g, .17, .03, .115, std('#ffffff', { map: label(['CHOCO'], '#7c2d12', '#fde68a', 512, 256, 'bold 110px sans-serif') }), [-.04, .016, 0], [0, 0, 0], .006);
    for (let i = 0; i < 3; i++) box(g, .035, .02, .05, std('#5b2a10', { roughness: .4 }), [.1 + (i % 2) * .0, .03, -.03 + i * .03], [0, 0, 0], .004); return g; },
  potatoes() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.11, .14, .22, 16, 1, true), std('#d97706', { roughness: .9, side: THREE.DoubleSide, wireframe: false, transparent: true, opacity: .55 }), [0, .11, 0]);
    for (let i = 0; i < 12; i++) add(g, new THREE.SphereGeometry(.045, 12, 8), std('#c9a15b', { roughness: .85 }), [(srand() - .5) * .16, .04 + srand() * .2, (srand() - .5) * .16], [srand(), srand(), 0], [1.25, .9, 1]);
    add(g, new THREE.TorusGeometry(.1, .012, 6, 20), std('#b45309'), [0, .23, 0], [Math.PI / 2, 0, 0]); return g; },
  bread() { const g = new THREE.Group(); add(g, new THREE.CapsuleGeometry(.075, .2, 6, 16), std('#d59a4a', { roughness: .65 }), [0, .065, 0], [0, 0, Math.PI / 2], [1, 1, .85]);
    for (let i = -1; i <= 1; i++) add(g, new THREE.BoxGeometry(.012, .006, .1), std('#f6d79b'), [i * .07, .13, 0], [0, .5, 0]); return g; },
  jam() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.07, .07, .14, 24), phy('#dc2626', { roughness: .1, clearcoat: 1, transparent: true, opacity: .9 }), [0, .07, 0]);
    add(g, new THREE.CylinderGeometry(.071, .071, .055, 24), std('#ffffff', { map: label(['JAM'], '#fde68a', '#b91c1c', 256, 128, 'bold 80px sans-serif') }), [0, .07, 0]);
    add(g, new THREE.CylinderGeometry(.075, .075, .03, 24), std('#ffffff', { map: tex(64, 64, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#dc2626' : '#ffffff'; x.fillRect(i * 8, j * 8, 8, 8); } }) }), [0, .155, 0]); return g; },
  milk() { const g = new THREE.Group(); box(g, .11, .2, .11, std('#ffffff', { map: label(['MILK'], '#ffffff', '#2563eb', 256, 512, 'bold 70px sans-serif') }), [0, .1, 0], [0, 0, 0], .008);
    add(g, new THREE.ConeGeometry(.08, .07, 4), std('#93c5fd'), [0, .235, 0], [0, Math.PI / 4, 0]); return g; },
  coke() { const g = new THREE.Group(); const glass = phy('#4a1d0c', { roughness: .08, clearcoat: 1, transparent: true, opacity: .92 });
    add(g, new THREE.CylinderGeometry(.042, .045, .17, 20), glass, [0, .085, 0]); add(g, new THREE.CylinderGeometry(.018, .042, .07, 20), glass, [0, .205, 0]); add(g, new THREE.CylinderGeometry(.018, .018, .04, 16), glass, [0, .26, 0]);
    add(g, new THREE.CylinderGeometry(.02, .02, .015, 16), std('#ef4444', { metalness: .6 }), [0, .285, 0]); add(g, new THREE.CylinderGeometry(.0455, .0455, .06, 20, 1, true), std('#ef4444', { side: THREE.DoubleSide }), [0, .1, 0]); return g; },
  beans() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.06, .06, .13, 24), std('#d1d5db', { metalness: .9, roughness: .3 }), [0, .065, 0]);
    add(g, new THREE.CylinderGeometry(.061, .061, .09, 24, 1, true), std('#ffffff', { map: label(['BEANS'], '#16a34a', '#ffffff', 512, 160, 'bold 90px sans-serif') }), [0, .065, 0]); return g; }
};

export const SHOP_SCENES = {
  stage: SCENES.stage,

  shop(world) {
    setSeed(401); const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .25; sc.background = new THREE.Color('#e0f2fe');
    roomShell(sc, { w: 10, d: 8, h: 3.3, wallMap: wallTex('#dcfce7', 'stripes', [8, 3]), floor: tileTex('#f8fafc', '#cbd5e1', 8, [7, 7]), sideWall: '#bbf7d0' });
    sc.add(new THREE.HemisphereLight('#ffffff', '#9a8a70', .6));
    for (const x of [-2.5, 0, 2.5]) { add(sc, new THREE.BoxGeometry(1.6, .05, .4), emis('#fffbeb', 2.2), [x, 3.27, -1.2], [0, 0, 0], null, false); const p = new THREE.PointLight('#fff4e0', 3.2, 7, 1.4); p.position.set(x, 3.0, -1.2); sc.add(p); }
    const key = new THREE.DirectionalLight('#fff3dc', 2.4); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -2 }); key.shadow.bias = -.0004; sc.add(key);
    // shop sign + awning stripes
    add(sc, new THREE.PlaneGeometry(3.2, .6), std('#ffffff', { map: textTex(['CORNER SHOP'], { w: 1024, h: 192, bg: '#dc2626', font: 'bold 120px sans-serif', frame: '#fde68a' }), emissive: '#ffffff', emissiveMap: textTex(['CORNER SHOP'], { w: 1024, h: 192, bg: '#dc2626', font: 'bold 120px sans-serif', frame: '#fde68a' }), emissiveIntensity: .25 }), [-.6, 2.95, -3.9], [0, 0, 0], null, false);
    add(sc, new THREE.PlaneGeometry(10, .35), std('#ffffff', { map: tex(512, 32, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#dc2626' : '#ffffff'; x.fillRect(i * 32, 0, 32, 32); } }) }), [0, 3.3, -3.93], [0, 0, 0], null, false);
    // shelf units with filler stock
    const wood = std('#ffffff', { map: woodTex('#b07a4f', [1, 1]), roughness: .6 }), units = [-2.7, -.9, .9];
    const fillers = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#f8fafc'];
    for (const ux of units) { const u = group(sc, [ux, 0, -3.65]);
      box(u, 1.7, 2.3, .06, wood, [0, 1.15, -.22]); for (const s of [-1, 1]) box(u, .06, 2.3, .5, wood, [s * .82, 1.15, 0]);
      for (const y of [.12, .6, 1.08, 1.56, 2.04]) box(u, 1.64, .04, .48, wood, [0, y, 0], [0, 0, 0], .01);
      for (const y of [.14, .62, 1.1, 1.58, 2.06]) { let x = -.76; while (x < .74) { const w = .07 + srand() * .1, h = .14 + srand() * .2, round = srand() > .55;
          const m = std(fillers[(srand() * fillers.length) | 0], { roughness: .5 });
          if (round) add(u, new THREE.CylinderGeometry(w / 2, w / 2, h, 14), m, [x + w / 2, y + h / 2, -.1 + srand() * .05]); else box(u, w, h, .12, m, [x + w / 2, y + h / 2, -.1], [0, 0, 0], .01);
          x += w + .015; } } }
    // fridge with glowing inside
    const fr = group(sc, [-4.55, 0, -1.2], [0, Math.PI / 2, 0]); box(fr, 1.6, 2.2, .7, phy('#e2e8f0', { metalness: .5, roughness: .3 }), [0, 1.1, -.1], [0, 0, 0], .05);
    add(fr, new THREE.PlaneGeometry(1.4, 1.9), emis('#e0f2fe', .9), [0, 1.15, .26], [0, 0, 0], null, false);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const m = MAKE[['milk', 'coke', 'jam', 'milk'][r]](); m.position.set(-.55 + i * .22, .3 + r * .45, .2); fr.add(m); }
    add(fr, new THREE.PlaneGeometry(1.42, 1.92), phy('#bfdbfe', { transparent: true, opacity: .18, roughness: .02 }), [0, 1.15, .3], [0, 0, 0], null, false);
    const frL = new THREE.PointLight('#cfeaff', 2.5, 3, 1.5); frL.position.set(-4.0, 1.3, -1.2); sc.add(frL);
    // featured products on the shelves, two per shelf level, in book order
    const spots = [[-2.7, 1.1, -.42], [-2.7, 1.1, .38], [-2.7, .62, -.42], [-2.7, .62, .38], [-.9, 1.1, -.42], [-.9, 1.1, .38], [-.9, .62, -.42], [-.9, .62, .38]];
    const items = PRODUCTS.map((p, i) => { const [ux, y, dx] = spots[i]; const g = MAKE[p.key](); g.scale.setScalar(1.55); g.position.set(ux + dx, y + .02, -3.42); g.userData.key = p.key; sc.add(g);
      const tag = priceTag(p.price); tag.position.set(ux + dx + .22, y + .3, -3.38); tag.rotation.z = -.12; sc.add(tag);
      g.traverse(o => { if (o.isMesh) { o.userData.keep = true; o.userData.product = i; } });
      return { g, tag, home: g.position.clone(), homeRot: g.rotation.clone() }; });
    const highlight = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fde68a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); highlight.scale.setScalar(.9); sc.add(highlight);
    // counter + cash register
    const counter = group(sc, [1.75, 0, -.9]); box(counter, .8, 1.0, 2.2, std('#ffffff', { map: woodTex('#9a5b2f', [1, 1]), roughness: .5 }), [0, .5, 0], [0, 0, 0], .04);
    box(counter, .9, .06, 2.3, phy('#f8fafc', { roughness: .2, clearcoat: .8 }), [0, 1.03, 0], [0, 0, 0], .02);
    const reg = group(counter, [.15, 1.06, -.75], [0, -Math.PI / 2, 0]); box(reg, .5, .2, .4, phy('#334155', { roughness: .35, metalness: .3 }), [0, .1, 0], [0, 0, 0], .04);
    const drawer = box(reg, .46, .08, .38, phy('#475569', { roughness: .35 }), [0, .04, .02], [0, 0, 0], .02); drawer.userData.keep = true;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(reg, .07, .02, .06, std('#e5e7eb'), [-.12 + i * .09, .21, .02 + j * .08], [0, 0, 0], .01);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const cx = cv.getContext('2d'); const scrT = new THREE.CanvasTexture(cv); scrT.colorSpace = THREE.SRGBColorSpace;
    const screen = add(reg, new THREE.PlaneGeometry(.36, .13), new THREE.MeshBasicMaterial({ map: scrT }), [0, .38, -.12], [-.25, 0, 0], null, false); screen.material.color.setScalar(1.6);
    add(reg, new THREE.CylinderGeometry(.015, .015, .16, 8), std('#334155'), [0, .29, -.14]);
    function showPrice(t) { cx.fillStyle = '#052e16'; cx.fillRect(0, 0, 256, 96); cx.fillStyle = '#4ade80'; cx.font = 'bold 64px monospace'; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(t, 240, 52); scrT.needsUpdate = true; }
    showPrice('0.00');
    const coins = []; for (let i = 0; i < 6; i++) { const c = add(sc, new THREE.CylinderGeometry(.035, .035, .008, 20), phy(i % 2 ? '#fbbf24' : '#d1d5db', { metalness: 1, roughness: .25 }), [0, -1, 0], [0, 0, 0], null, false); c.userData.keep = true; coins.push(c); }
    // basket on the floor, plant, posters
    const bask = group(sc, [.2, 0, .5]); add(bask, new THREE.CylinderGeometry(.22, .18, .2, 16, 1, true), std('#dc2626', { side: THREE.DoubleSide, roughness: .5 }), [0, .1, 0]); add(bask, new THREE.TorusGeometry(.2, .012, 6, 20, Math.PI), std('#111827'), [0, .2, 0]);
    plant(sc, [4.4, 0, -3.4], 1.3);
    add(sc, new THREE.PlaneGeometry(1.2, .7), std('#ffffff', { map: textTex(['SALE', 'fresh bread!'], { w: 512, h: 300, bg: '#fde047', ink: '#b91c1c', font: 'bold 80px sans-serif', frame: '#b91c1c' }) }), [3.0, 2.0, -3.92], [0, 0, 0], null, false);
    // people
    const keeper = kid(sc, 'shopkeeper', [2.55, 0, -.9], -Math.PI / 2 + .45), max = kid(sc, 'max', [.75, 0, -.55], Math.PI / 2 - .55);
    keeper.lookAt(max.head); max.lookAt(keeper.head);
    // cameras: overview, counter, and a close-up for each product
    const cams = { cover: { pos: V(2.6, 1.9, 5.2), tgt: V(-.8, 1.3, -2.6), fov: 44, shift: .08 }, task: { pos: V(2.9, 1.75, 3.6), tgt: V(1.55, 1.2, -1.0), fov: 40, shift: .17 },
      price: { pos: V(3.6, 1.9, 3.4), tgt: V(1.4, 1.3, -1.6), fov: 40, shift: .17 }, final: { pos: V(2.9, 1.8, 3.4), tgt: V(1.7, 1.1, -.9), fov: 40, shift: .17 } };
    items.forEach((it, i) => { const p = it.home; cams['item' + i] = { pos: V(p.x + .35, p.y + .35, p.z + 1.25), tgt: V(p.x + .05, p.y + .2, p.z), fov: 34, shift: .14 }; });
    let selected = -1, onCounter = [];
    const counterSpot = k => V(1.75 + ((k % 3) - 1) * .22, 1.065, -1.05 + Math.floor(k / 3) * .3 + .15);
    function resetItems(keep = []) { items.forEach((it, i) => { G() && G().killTweensOf(it.g.position); if (keep.includes(i)) { it.g.position.copy(counterSpot(keep.indexOf(i))); } else it.g.position.copy(it.home); it.g.rotation.copy(it.homeRot); }); }
    mergeStatic(sc);
    return { scene: sc, exposure: .9, bloom: { strength: .35, radius: .5, threshold: 1.3 }, grade: { vig: .3, tint: '#fffaf0', sat: 1.12 }, cams,
      items, showPrice,
      mode(m) { if (m === 'final') { resetItems([0, 1, 2, 3, 4, 5, 6, 7]); keeper.act('wave'); max.act('cheer'); } else if (!/^item/.test(m)) resetItems(onCounter.slice());
        selected = /^item(\d)/.test(m) ? +m.slice(4) : -1; drawer.position.z = .02; },
      select(i) { selected = i; },
      pickAt(ndc, cam) { const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, cam); const hit = rc.intersectObjects(items.map(it => it.g), true)[0]; return hit ? hit.object.userData.product : -1; },
      update(dt, t) { keeper.update(dt, t); max.update(dt, t);
        if (selected >= 0) { const it = items[selected]; highlight.position.copy(it.g.position).add(V(0, .2, .1)); highlight.material.opacity = .35 + .15 * Math.sin(t * 4); it.g.rotation.y = Math.sin(t * 1.5) * .35; } else highlight.material.opacity = 0; },
      talk(w, s) { (w === 'A' ? max : keeper).say(s); },
      buy(i) { const g = G(); const it = items[i]; if (!onCounter.includes(i)) onCounter.push(i); keeper.act('point'); if (!g) return;
        const to = counterSpot(onCounter.indexOf(i)), from = it.g.position.clone(), mid = from.clone().lerp(to, .5).add(V(0, .9, .6));
        g.timeline().to(it.g.position, { x: mid.x, y: mid.y, z: mid.z, duration: .55, ease: 'power2.out' }).to(it.g.position, { x: to.x, y: to.y, z: to.z, duration: .45, ease: 'bounce.out' })
          .to(it.g.rotation, { y: '+=' + Math.PI * 2, duration: 1, ease: 'power2.out' }, 0); },
      pay(price) { const g = G(); showPrice(price.replace('£', '')); if (!g) return; max.act('point');
        coins.forEach((c, k) => { c.position.set(1.3, 1.25, -.75); g.timeline({ delay: .3 + k * .08 }).to(c.position, { x: 1.85 + (k % 3) * .05, y: 1.5, z: -1.4, duration: .3, ease: 'power1.out' }).to(c.position, { y: 1.1, duration: .25, ease: 'power1.in' }).set(c.position, { y: -1 }); });
        g.timeline({ delay: .9 }).to(drawer.position, { z: .3, duration: .2, ease: 'power3.out' }).to(drawer.position, { z: .02, duration: .4, delay: .8 }); setTimeout(() => { keeper.act('nod'); max.act('cheer', { jumps: 1 }); }, 1000); },
      react() {}, wrong() { max.act('think'); }
    };
  }
};
