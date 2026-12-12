/* 3D sets for Spotlight 4, 7b ex. 1 "Look, ask and answer" (Present Continuous vs Present Simple).
   Every set has a zoo clock and answers three taps:
     react(1) — they're doing it NOW       react(2) — they ALWAYS do it (seven times, one per day)
     react(3) — the clock turns to the time from the book (lunchtime · 1 o'clock · the afternoon · the morning)
   seals    — clap / lunchtime          monkeys — have lunch / 1 o'clock
   hippos   — have a bath / afternoon   dolphins — play / morning (red and green balls) */
import * as THREE from 'three';
import { H } from './scenes.js';
import { LOW, mergeStatic } from './quality.js';
import { createDolphin, createMonkey, createSeal, createHippo } from './zoo-animals.js';
import { bubbles, bursts } from './tense-scenes.js';
import { leafyTree, bush, fenceLine, signBoard, rock, banana, outdoor, splashes, timers, SND } from './zoo-scenes.js';

const { V, G, tex, std, phy, add, box, group, grassTex, srand, setSeed } = H;
const sfx = n => window.__sfx && window.__sfx(n), tone = (...a) => window.__tone && window.__tone(...a);
const TAU = Math.PI * 2;
const kill = o => G() && G().killTweensOf(o);
const keep = g => { g.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return g; };
const BELL = () => { tone(1568, 1.1, { vol: .1 }); tone(1175, 1.3, { at: .32, vol: .09 }); };
const TICK = n => { for (let i = 0; i < n; i++) tone(2400, .025, { at: i * .09, vol: .03, type: 'square' }); };

/* ---------------- water: a flat disc with a shader (ripples, sky fresnel, pool tiles + caustics or a muddy pond) ---------------- */
/* speech bubbles that keep the same size on screen whatever the distance */
function fitSay(world, sc) { const say = bubbles(sc);
  const f = (who, text, dur, o = {}) => { const hp = (who.head || who).getWorldPosition(V(0, 0, 0)), d = world.cam.position.distanceTo(hp);
    return say(who, text, dur, { ...o, k: (o.k || 1.4) * Math.min(2, Math.max(.8, d / 4.3)) }); };
  f.clear = say.clear; return f; }
function water(sc, c, r, o = {}) {
  const m = new THREE.ShaderMaterial({ fog: false,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector2(c.x, c.z) }, uR: { value: r }, uTile: { value: o.tiles ? 1 : 0 },
      uDeep: { value: new THREE.Color(o.deep || '#0b6fae') }, uShal: { value: new THREE.Color(o.shal || '#42c8e6') }, uSky: { value: new THREE.Color(o.sky || '#d8eefc') },
      uSun: { value: (o.sun || V(.4, .8, .3)).clone().normalize() } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT,uR,uTile; uniform vec2 uC; uniform vec3 uDeep,uShal,uSky,uSun; varying vec3 vW;
      void main(){ vec2 p=vW.xz; float t=uT;
        vec2 g=vec2(cos(p.x*3.3+t*1.6)*.5+cos((p.x*.7+p.y)*5.1-t*2.2)*.35+cos((p.x-p.y)*8.3+t*2.9)*.15, cos(p.y*2.9-t*1.3)*.5+cos((p.x*.7+p.y)*5.1-t*2.2)*.35+sin((p.x+p.y)*7.7-t*2.5)*.15);
        vec3 N=normalize(vec3(-g.x*.08,1.,-g.y*.08)); vec3 Vd=normalize(cameraPosition-vW); float fr=.02+.98*pow(1.-max(dot(N,Vd),0.),5.);
        float e=length(p-uC)/uR; vec3 base=mix(uShal,uDeep,smoothstep(.15,.9,1.-e)*.85);
        if(uTile>.5){ vec2 q=(p+N.xz*1.6)*2.0; vec2 f=abs(fract(q)-.5); float ln=smoothstep(.45,.49,max(f.x,f.y)); base=mix(base,base*1.35+.04,ln*.5);
          float ca=pow(abs(sin((p.x+N.x*4.)*5.+t*.9)*sin((p.y+N.z*4.)*5.-t*1.1)),5.); base+=ca*.14*(1.-e*.5); }
        else { float m2=sin(p.x*1.7+t*.3)*sin(p.y*1.3-t*.2); base=mix(base,base*.8,m2*.25+.1); }
        vec3 R=reflect(-Vd,N); vec3 col=mix(base,uSky,fr*.65); float sd=max(dot(R,uSun),0.); col+=vec3(1.,.96,.88)*(pow(sd,220.)*3.5+pow(sd,24.)*.1);
        col=mix(col,col*1.25+.06,smoothstep(.92,1.,e)*.5);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = add(sc, new THREE.CircleGeometry(r, 96), m, [c.x, c.y, c.z], [-Math.PI / 2, 0, 0], null, false); mesh.receiveShadow = false; mesh.userData.keep = true;
  return { mesh, update: t => { m.uniforms.uT.value = t; } };
}
/* a tiled pool edge (white stone ring + paving) */
function poolRim(sc, c, r) { const st = std('#f1efe9', { roughness: .6 }), pv = std('#e2d9c6', { roughness: .85 });
  add(sc, new THREE.TorusGeometry(r + .1, .14, 12, 96), st, [c.x, .06, c.z], [Math.PI / 2, 0, 0], [1, 1, .9]);
  add(sc, new THREE.RingGeometry(r + .2, r + 1.4, 96), pv, [c.x, .012, c.z], [-Math.PI / 2, 0, 0]); }
function pondRim(sc, c, r) { add(sc, new THREE.RingGeometry(r - .05, r + .7, 64), std('#6b5a3e', { roughness: 1 }), [c.x, .012, c.z], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + srand() * .1, rr = r + .15 + srand() * .2; rock(sc, [c.x + Math.cos(a) * rr, .02, c.z + Math.sin(a) * rr], [.22 + srand() * .2, .12 + srand() * .1, .2 + srand() * .15], srand() > .5 ? '#8f8577' : '#a39a8c', i); } }
function reeds(sc, p, n = 9) { const g = group(sc, p), m = std('#5f8f2e', { roughness: .9 }), top = std('#7c4a21', { roughness: .8 });
  for (let i = 0; i < n; i++) { const h = .7 + srand() * .6, x = (srand() - .5) * .5, z = (srand() - .5) * .5, lean = (srand() - .5) * .3;
    add(g, new THREE.CylinderGeometry(.012, .02, h, 5), m, [x, h / 2, z], [lean, 0, lean]); if (i % 3 === 0) add(g, new THREE.CapsuleGeometry(.03, .14, 3, 6), top, [x + lean * h * .5, h, z - lean * h * .5]); } return g; }

/* ---------------- the zoo clock: hands turn to the time ---------------- */
function faceTex() { return tex(512, 512, (x, w) => { const c = w / 2; x.fillStyle = '#fffdf5'; x.beginPath(); x.arc(c, c, c - 4, 0, TAU); x.fill();
  x.fillStyle = '#1e293b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 78px sans-serif';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; x.fillText(i, c + Math.sin(a) * 186, c - Math.cos(a) * 182 + 4); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = i % 5 ? 232 : 222; x.lineWidth = i % 5 ? 4 : 8; x.strokeStyle = '#334155'; x.beginPath(); x.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); x.lineTo(c + Math.sin(a) * 246, c - Math.cos(a) * 246); x.stroke(); } }); }
let FACE = null;
function zooClock(sc, p, ry = 0, s = 1, color = '#16a34a', hh = 2.6) { const g = group(sc, p, [0, ry, 0]); g.scale.setScalar(s); const post = std('#1f5133', { roughness: .5 });
  add(g, new THREE.CylinderGeometry(.06, .08, hh - .4, 12), post, [0, (hh - .4) / 2, 0]); add(g, new THREE.CylinderGeometry(.22, .26, .12, 16), post, [0, .06, 0]);
  const head = group(g, [0, hh, 0]);
  add(head, new THREE.CylinderGeometry(.62, .62, .16, 48), std(color, { roughness: .35 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(head, new THREE.TorusGeometry(.6, .05, 10, 48), std('#facc15', { roughness: .3, metalness: .4 }), [0, 0, .085]);
  add(head, new THREE.CircleGeometry(.56, 48), std('#ffffff', { map: FACE || (FACE = faceTex()), roughness: .5 }), [0, 0, .082]);
  const ink = std('#0f172a', { roughness: .4 }), red = std('#e11d48', { roughness: .4 });
  const hour = group(head, [0, 0, .1]), min = group(head, [0, 0, .115]);
  box(hour, .07, .3, .02, ink, [0, .13, 0], [0, 0, 0], .01); box(min, .045, .44, .02, red, [0, .2, 0], [0, 0, 0], .01);
  add(head, new THREE.CylinderGeometry(.045, .045, .06, 16), std('#facc15', { metalness: .4, roughness: .3 }), [0, 0, .12], [Math.PI / 2, 0, 0]);
  keep(g); const st = { v: 10 };
  const set = v => { st.v = v; hour.rotation.z = -((v % 12) / 12) * TAU; min.rotation.z = -(v % 1) * TAU; };
  set(10);
  return { g, head, set, get v() { return st.v; },
    spinTo(h, dur = 1.8, done) { const gg = G(); if (!gg) { set(h); done && done(); return; } kill(st); TICK(Math.round(dur / .09));
      gg.to(st, { v: h, duration: dur, ease: 'power2.inOut', onUpdate: () => set(st.v), onComplete: () => { BELL(); gg.fromTo(head.scale, { x: 1.12, y: 1.12 }, { x: 1, y: 1, duration: .6, ease: 'elastic.out(1.4,.4)' }); done && done(); } }); } };
}

/* ---------------- props ---------------- */
function fishProp() { const g = new THREE.Group(), m = phy('#f59e0b', { roughness: .3, clearcoat: .8 }), b = phy('#fde68a', { roughness: .3, clearcoat: .8 });
  add(g, new THREE.SphereGeometry(.07, 14, 10), m, [0, 0, 0], [0, 0, 0], [1, .7, 2.1]); add(g, new THREE.SphereGeometry(.05, 12, 8), b, [0, -.02, .02], [0, 0, 0], [.9, .45, 1.8]);
  add(g, new THREE.ConeGeometry(.06, .09, 3), m, [0, 0, -.17], [-Math.PI / 2, 0, 0], [1, .25, 1]); add(g, new THREE.SphereGeometry(.012, 8, 6), std('#0f172a'), [.04, .02, .1]); add(g, new THREE.SphereGeometry(.012, 8, 6), std('#0f172a'), [-.04, .02, .1]);
  return keep(g); }
function bucket(sc, p) { const g = group(sc, p), m = std('#2563eb', { roughness: .4, metalness: .2 });
  add(g, new THREE.CylinderGeometry(.24, .19, .4, 24, 1, true), Object.assign(m, { side: THREE.DoubleSide }), [0, .2, 0]); add(g, new THREE.CircleGeometry(.19, 24), m, [0, .01, 0], [-Math.PI / 2, 0, 0]);
  add(g, new THREE.TorusGeometry(.24, .02, 8, 24), std('#93c5fd'), [0, .4, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(.25, .012, 6, 24, Math.PI), std('#64748b', { metalness: .6 }), [0, .4, 0], [0, 0, 0]);
  for (let i = 0; i < 3; i++) { const f = fishProp(); f.position.set((i - 1) * .1, .4, (i % 2) * .05); f.rotation.set(-1.1, i * .7, 0); g.add(f); }
  return keep(g); }
function ballProp(color) { const g = new THREE.Group(), m = phy(color, { roughness: .25, clearcoat: 1 });
  add(g, new THREE.SphereGeometry(.17, 24, 16), m); add(g, new THREE.TorusGeometry(.172, .02, 8, 32), phy('#ffffff', { roughness: .3 }), [0, 0, 0], [Math.PI / 2, 0, 0]); return keep(g); }
function fruitBowl(sc, p) { const g = group(sc, p); add(g, new THREE.SphereGeometry(.24, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2), std('#b45309', { roughness: .6, side: THREE.DoubleSide }), [0, .2, 0]);
  for (let i = 0; i < 4; i++) { const b = banana(); b.scale.setScalar(1.5); b.position.set((i - 1.5) * .07, .17, (i % 2) * .06 - .03); b.rotation.set(0, i * .6, .3); g.add(b); }
  add(g, new THREE.SphereGeometry(.07, 14, 10), phy('#ef4444', { roughness: .3, clearcoat: .6 }), [.12, .2, .06]); add(g, new THREE.SphereGeometry(.065, 14, 10), phy('#84cc16', { roughness: .3, clearcoat: .6 }), [-.13, .2, .07]);
  return keep(g); }
function basket() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.28, .22, .24, 18, 1, true), std('#c08a4a', { roughness: .8, side: THREE.DoubleSide }), [0, .12, 0]);
  add(g, new THREE.CircleGeometry(.22, 18), std('#a0703f'), [0, .01, 0], [-Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(.28, .025, 6, 18, Math.PI), std('#a0703f'), [0, .24, 0]);
  for (let i = 0; i < 6; i++) { const b = banana(); b.scale.setScalar(1.6); b.position.set(Math.cos(i) * .1, .24 + (i % 2) * .04, Math.sin(i) * .1); b.rotation.set(.3, i, .4); g.add(b); }
  return keep(g); }

/* ---------------- a zoo setting: grass, trees, bushes, fence, a sign ---------------- */
function zooGround(sc, sign, signP, signRy, signCol) {
  add(sc, new THREE.PlaneGeometry(260, 260), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, -.02, 0], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) leafyTree(sc, [-18 + i * 4.5 + srand() * 2, 0, -11 - srand() * 4], 1 + srand() * .4, i % 2);
  for (let i = 0; i < 7; i++) bush(sc, [-9 + i * 3, 0, -6.6 - srand() * .8], 1.1);
  fenceLine(sc, V(-7, 0, 3.4), V(7, 0, 3.4), 14, .9); signBoard(sc, sign, signP, signRy, signCol);
}

/* ======================================================================
   SEALS — clap / lunchtime (12:00)
   ====================================================================== */
function sealScene(world) {
  setSeed(501); const sc = new THREE.Scene(), later = timers();
  const { sun } = outdoor(world, sc, { elev: 62, azim: 170, sunK: 3.3, box: 8, focus: V(1, 0, -1), env: .7 });
  zooGround(sc, 'SEALS', [-3.2, 0, 1.2], .35, '#1d4ed8');
  const C = V(.9, .04, -1.9), pool = water(sc, C, 2.4, { tiles: true, sun }); poolRim(sc, C, 2.4);
  const stone = rock(sc, [2.35, -.05, .3], [1.35, .36, .75], '#b9976f', 6);
  rock(sc, [-1.6, 0, .2], [.5, .3, .45], '#a8a29e', 3); rock(sc, [4.3, 0, .4], [.45, .3, .4], '#b4a08a', 5);
  const bk = bucket(sc, [3.75, 0, -.45]);
  const clock = zooClock(sc, [1.49, 0, -4.89], .29, 1, '#16a34a', 1.72);
  const fx = splashes(sc), say = fitSay(world, sc), spark = bursts(sc, 50);
  const mum = createSeal(), pup = createSeal({ back: '#7a8aa3', belly: '#c3ccd9' }); pup.root.scale.setScalar(.72); mum.root.scale.setScalar(1.05);
  mum.root.position.set(2.05, .3, .25); mum.root.rotation.y = .75; pup.root.position.set(2.85, .29, .55); pup.root.rotation.y = -.7; sc.add(mum.root, pup.root);
  const fish = [fishProp(), fishProp()]; fish.forEach(f => { f.visible = false; sc.add(f); });
  let T = 0; mergeStatic(sc);
  function clapBoth(n = 5) { mum.act('clap', n); later(() => pup.act('clap', n), 120); }
  function splashAt(x, z, n = 30) { fx.emit(V(x, .04, z), n, { up: 3.2, out: 1.3, size: .05 }); fx.ring(V(x, .04, z), 1.4); SND.splash(); }
  function throwFish(i, seal, delay) { later(() => { const f = fish[i], a = bk.position.clone().add(V(0, .45, 0)), g = G(); f.visible = true; f.position.copy(a); tone(700, .12, { to: 1200, vol: .06 });
      const o = { u: 0 }; seal.act('catch');
      if (g) g.to(o, { u: 1, duration: .75, ease: 'none', onUpdate: () => { const b = seal.nose.getWorldPosition(V(0, 0, 0)); f.position.lerpVectors(a, b, o.u); f.position.y += Math.sin(o.u * Math.PI) * 1.2; f.rotation.set(o.u * 9, 0, o.u * 3); },
        onComplete: () => { f.visible = false; tone(500, .1, { to: 300, vol: .08 }); spark(seal.nose.getWorldPosition(V(0, 0, 0)), '#fde68a', 10, { spread: .3, up: .4, size: .12 }); } }); }, delay); }
  const S = {
    scene: sc, clock, exposure: .8, bloom: { strength: .32, radius: .55, threshold: 1.5 }, grade: { vig: .24, tint: '#fffaf0', sat: 1.12 },
    cams: { task: { pos: V(4.1, 1.5, 3.9), tgt: V(2.6, .72, .3), fov: 38, shift: .3 }, final: { pos: V(4.6, 1.9, 4.8), tgt: V(2.4, .8, -.1), fov: 42, shift: .33 } },
    update(dt, t) { T = t; pool.update(t); mum.update(dt, t); pup.update(dt, t); fx.update(dt, t); },
    mode() { later.clear(); say.clear(); clock.set(9.25); fish.forEach(f => f.visible = false); },
    react(step) { later.clear();
      if (step === 1) { clapBoth(6); later(() => say(mum.head, 'Clap, clap!', 2.2, { dy: .42, k: 1.5 }), 500); later(() => splashAt(.4, -.9, 26), 600); }
      else if (step === 2) { clapBoth(7); later(() => say(pup.head, 'Every day!', 2.2, { dy: .38, k: 1.4 }), 2300); }
      else if (step === 3) { clock.spinTo(12, 1.8); throwFish(0, mum, 2300); throwFish(1, pup, 3000); later(() => { clapBoth(5); say(mum.head, 'Lunchtime!', 2.4, { dy: .42, k: 1.5 }); }, 4000); }
      else { clapBoth(6); later(() => say(mum.head, 'Hooray!', 2, { dy: .42, k: 1.5 }), 400); } }
  };
  return S;
}

/* ======================================================================
   MONKEYS — have lunch / 1 o'clock
   ====================================================================== */
function monkeyScene(world) {
  setSeed(612); const sc = new THREE.Scene(), later = timers();
  outdoor(world, sc, { elev: 55, azim: 150, sunK: 3.3, box: 8, focus: V(1, .5, -1), env: .65 });
  zooGround(sc, 'MONKEYS', [-3.4, 0, 1.2], .3, '#7c2d12');
  /* a big tree with a thick low branch the monkey sits on */
  const bark = std('#7a5434', { roughness: .85 }); add(sc, new THREE.CylinderGeometry(.32, .45, 5.4, 12), bark, [-.6, 2.7, -2.6]);
  add(sc, new THREE.CylinderGeometry(.13, .19, 3.2, 10), bark, [.9, 1.75, -2.25], [0, 0, Math.PI / 2 - .06]);
  const leaf = [std('#3f8f3a', { roughness: .9 }), std('#56a447', { roughness: .9 })];
  for (let k = 0; k < 7; k++) add(sc, new THREE.IcosahedronGeometry(1.1 + srand() * .5, 1), leaf[k % 2], [-.6 + (srand() - .5) * 3.2, 5.4 + srand() * 1.1, -2.6 + (srand() - .5) * 2]);
  for (let k = 0; k < 3; k++) add(sc, new THREE.IcosahedronGeometry(.45 + srand() * .2, 1), leaf[k % 2], [2.3 + k * .15, 1.95 + k * .12, -2.3 + (k - 1) * .25]);
  /* a wooden table with a fruit bowl */
  const wood = std('#a0703f', { roughness: .8 });
  box(sc, 1.9, .12, 1.1, wood, [2.35, .9, -.55], [0, -.15, 0], .03); for (const [x, z] of [[1.55, -1.0], [3.15, -.95], [1.6, -.1], [3.2, -.05]]) box(sc, .1, .9, .1, wood, [x, .45, z], [0, 0, 0], .02);
  const bowl = fruitBowl(sc, [2.95, .96, -.75]);
  rock(sc, [-1.8, 0, .1], [.6, .35, .5], '#9ca3af', 4); rock(sc, [4.0, 0, -.6], [.5, .3, .45], '#a8a29e', 7);
  const clock = zooClock(sc, [2.6, .96, -1.0], .58, .5, '#b45309', .75);   /* a table clock next to the lunch */
  const say = fitSay(world, sc), spark = bursts(sc, 50);
  const mA = createMonkey({ fur: '#8a5531', pose: 'sit' }), mB = createMonkey({ fur: '#6f4426', face: '#f0c9a0', sheen: '#c98a55', pose: 'sit' });
  [mA, mB].forEach(m => { m.root.scale.setScalar(1.25); sc.add(m.root); m.lunch(true); });
  const bas = basket(); bas.visible = false; sc.add(bas);
  let T = 0; mergeStatic(sc);
  const place = () => { mA.root.position.set(1.45, 1.86, -2.25); mA.root.rotation.y = .35; mB.root.position.set(2.15, 1.17, -.45); mB.root.rotation.y = .35; mA.setPose('sit'); mB.setPose('sit'); };
  const eatBoth = (n = 1) => { for (let i = 0; i < n; i++) { later(() => mA.act('eat'), i * 1700); later(() => mB.act('eat'), i * 1700 + 450); } };
  const S = {
    scene: sc, clock, exposure: .8, bloom: { strength: .3, radius: .55, threshold: 1.6 }, grade: { vig: .25, tint: '#fffaf0', sat: 1.12 },
    cams: { task: { pos: V(5.2, 2.3, 3.0), tgt: V(2.1, 1.4, -1.3), fov: 40, shift: .3 } },
    update(dt, t) { T = t; mA.update(dt, t); mB.update(dt, t); },
    mode() { later.clear(); say.clear(); clock.set(10.2); bas.visible = false; place(); },
    react(step) { later.clear();
      if (step === 1) { eatBoth(1); later(() => say(mB.head, 'Yummy!', 2, { dy: .45, k: 1.5 }), 900); }
      else if (step === 2) { eatBoth(2); later(() => say(mB.head, 'Every day!', 2, { dy: .5, dx: .15, k: 1.4 }), 1800); }
      else if (step === 3) { clock.spinTo(13, 1.8); later(() => { const g = G(); bas.visible = true; bas.position.set(2.4, 3.2, -.55); if (g) g.to(bas.position, { y: .96, duration: .7, ease: 'bounce.out' }); tone(300, .2, { to: 600, vol: .06 }); }, 2100);
        later(() => { mA.act('cheer'); mB.act('cheer'); SND.ooh(); spark(V(2.4, 1.4, -.55), '#fde68a', 16, { spread: .8, up: .8, size: .2 }); }, 2900);
        later(() => { eatBoth(1); say(mB.head, 'Lunch time!', 2.2, { dy: .5, dx: .15, k: 1.4 }); }, 4200); }
      else { mA.act('cheer'); mB.act('clap'); } }
  };
  place(); return S;
}

/* ======================================================================
   HIPPOS — have a bath / in the afternoon (3 o'clock)
   ====================================================================== */
function hippoScene(world) {
  setSeed(733); const sc = new THREE.Scene(), later = timers();
  const { sun } = outdoor(world, sc, { elev: 30, azim: 215, sunK: 3.2, box: 8, focus: V(1, 0, -1), env: .65 });
  zooGround(sc, 'HIPPOS', [-3.4, 0, 1.3], .3, '#6d28d9');
  const C = V(1.2, .05, -1.4), pond = water(sc, C, 2.7, { deep: '#2f5d50', shal: '#5c8f6e', sky: '#d9ead8', sun }); pondRim(sc, C, 2.7);
  reeds(sc, [-1.2, 0, -2.6], 11); reeds(sc, [3.7, 0, -2.2], 9); reeds(sc, [-.9, 0, -.2], 6);
  const pads = []; for (let i = 0; i < 6; i++) { const a = i * 1.1, r = 1.4 + (i % 3) * .4; const p = add(sc, new THREE.CircleGeometry(.18 + (i % 2) * .06, 18, .3, TAU - .6), std('#4d8b31', { roughness: .7, side: THREE.DoubleSide }), [C.x + Math.cos(a) * r, .065, C.z + Math.sin(a) * r * .8], [-Math.PI / 2, 0, a]); p.userData.keep = true; pads.push(p); }
  const clock = zooClock(sc, [1.4, 0, -6.74], .27, 1.3, '#6d28d9', 1.45);
  const fx = splashes(sc), say = fitSay(world, sc), spark = bursts(sc, 50);
  const mum = createHippo(), baby = createHippo({ baby: true }); sc.add(mum.root, baby.root);
  mum.root.position.set(.85, -.5, -1.35); mum.root.rotation.y = .55; baby.root.position.set(2.45, -.26, -.55); baby.root.rotation.y = -.35;
  const bub = []; for (let i = 0; i < 14; i++) { const b = add(sc, new THREE.SphereGeometry(.05, 10, 8), phy('#e0f2fe', { roughness: .05, clearcoat: 1, transparent: true, opacity: .7 }), [0, -1, 0]); b.userData.keep = true; b.visible = false; bub.push({ b, t: 0, on: false }); }
  let T = 0, bk = 0; mergeStatic(sc);
  const bubbleUp = (p, n = 6) => { for (let i = 0; i < n; i++) { const o = bub[bk++ % bub.length]; o.on = true; o.t = -i * .12; o.b.position.set(p.x + (Math.random() - .5) * .5, .06, p.z + (Math.random() - .5) * .4); } };
  const splash = (h, n = 40, big = 1) => { const p = h.root.position; fx.emit(V(p.x, .06, p.z + .3), n, { up: 3.4 * big, out: 1.5 * big, r: .5, size: .06 }); fx.ring(V(p.x, .06, p.z), 2 * big); SND.splash(); };
  const S = {
    scene: sc, clock, exposure: .8, bloom: { strength: .32, radius: .55, threshold: 1.5 }, grade: { vig: .25, tint: '#fff4e2', sat: 1.12 },
    cams: { task: { pos: V(3.0, 1.9, 3.8), tgt: V(1.6, .45, -1.0), fov: 42, shift: .3 }, rule: { pos: V(4.8, 2.6, 5.6), tgt: V(1.3, .6, -1.2), fov: 44, shift: .22 } },
    update(dt, t) { T = t; pond.update(t); mum.update(dt, t); baby.update(dt, t); fx.update(dt, t);
      pads.forEach((p, i) => { p.position.y = .065 + Math.sin(t * 1.3 + i) * .006; p.rotation.z += dt * .02 * (i % 2 ? 1 : -1); });
      bub.forEach(o => { if (!o.on) return; o.t += dt; o.b.visible = o.t > 0; if (o.t > 0) { const k = Math.min(1, o.t * 3); o.b.scale.setScalar(k * (1 + o.t)); o.b.position.y = .06 + o.t * .04; if (o.t > .9) { o.on = false; o.b.visible = false; tone(900 + Math.random() * 600, .05, { vol: .02 }); } } }); },
    mode() { later.clear(); say.clear(); clock.set(11.5); mum.st.open = 0; baby.st.open = 0; },
    react(step) { later.clear();
      if (step === 1) { mum.act('splash'); later(() => splash(mum, 50, 1.2), 320); later(() => { baby.act('splash'); }, 600); later(() => splash(baby, 26, .7), 900);
        later(() => bubbleUp(mum.root.position, 8), 1200); later(() => say(baby.head, 'Splash!', 2, { dy: .3, dx: -.35, k: 1.4 }), 1100); later(() => mum.act('yawn'), 1900); }
      else if (step === 2) { for (let i = 0; i < 3; i++) { later(() => { baby.act('splash'); }, i * 700); later(() => splash(baby, 18, .6), i * 700 + 300); } later(() => bubbleUp(mum.root.position, 10), 300);
        later(() => say(mum.head, 'Every day!', 2.2, { dy: .5, k: 1.5 }), 1600); }
      else if (step === 3) { clock.spinTo(15, 1.8); later(() => { mum.act('yawn'); }, 2000); later(() => { baby.act('splash'); }, 2600); later(() => splash(baby, 30, .8), 2900);
        later(() => { mum.act('splash'); }, 4100); later(() => splash(mum, 60, 1.3), 4400); later(() => say(baby.head, 'Bath time!', 2.2, { dy: .3, dx: -.45, k: 1.4 }), 4600); }
      else { mum.act('yawn'); } }
  };
  return S;
}

/* ======================================================================
   DOLPHINS — play / in the morning (9 o'clock): they stand up in the water and pass the ball nose to nose
   ====================================================================== */
function dolphinScene(world) {
  setSeed(845); const sc = new THREE.Scene(), later = timers();
  const { sun } = outdoor(world, sc, { elev: 16, azim: 120, sunK: 3.0, box: 10, focus: V(1, 0, -2), env: .7 });
  zooGround(sc, 'DOLPHINS', [-3.6, 0, 1.6], .35, '#0e7490');
  const C = V(1.0, .04, -2.6), R = 3.6, pool = water(sc, C, R, { tiles: true, sun, deep: '#0a64a8', shal: '#3cc4e8' }); poolRim(sc, C, R);
  const clock = zooClock(sc, [-.08, 0, -6.68], .38, 1.2, '#0e7490', 1.41);
  const fx = splashes(sc), say = fitSay(world, sc), spark = bursts(sc, 50);
  const dol = [createDolphin({ back: '#2f7fd8' }), createDolphin({ back: '#3b8be0' })]; dol.forEach(d => { d.root.scale.setScalar(.9); sc.add(d.root); });
  const D = dol.map((d, i) => ({ d, a: i * 2.6, jump: -1, jh: 1, jd: 1.1, spin: 0, next: 2 + i * 1.6, stand: 0, sp: V(0, 0, 0), yaw: 0 }));
  const loop = { cx: C.x + .1, cz: C.z + .3, rx: 1.1, rz: .9 };
  const balls = [ballProp('#ef4444'), ballProp('#22c55e')].map((g, i) => { sc.add(g); return { g, p: V(C.x - .2 + i * 1.3, .12, C.z + 1.2 - i * .6), v: V(0, 0, 0), held: null, fly: null }; });
  balls.forEach(b => b.home = b.p.clone());
  let T = 0, mode = 'task'; mergeStatic(sc);
  const nose = d => d.head.localToWorld(V(0, .0, .32));
  function leap(s, h = 1, d = 1.1, spin = 0) { if (s.jump >= 0 || s.stand > 0) return; s.jump = 0; s.jh = h; s.jd = d; s.spin = spin; const p = s.d.root.position; fx.emit(V(p.x, .04, p.z), 18, { up: 3, out: 1.3, size: .05 }); fx.ring(V(p.x, .04, p.z), 1.5); }
  function standUp(i, at, yaw, on = true) { const s = D[i], g = G(); s.sp.copy(at); s.yaw = yaw; if (!g) { s.stand = on ? 1 : 0; return; } kill(s); g.to(s, { stand: on ? 1 : 0, duration: on ? .7 : .6, ease: on ? 'back.out(1.6)' : 'power2.in' }); if (on) later(() => { fx.emit(V(at.x, .04, at.z), 20, { up: 2.4, out: 1, size: .05 }); fx.ring(V(at.x, .04, at.z), 1.4); SND.splash(); }, 200); }
  /* the ball: bounces on a nose (held), flies between noses (fly), or floats */
  function toss(b, fromD, toD, dur = .8) { b.held = null; b.fly = { a: nose(fromD).add(V(0, .2, 0)), to: toD, u: 0, dur }; tone(600, .1, { to: 1100, vol: .07 }); }
  function updBalls(dt, t) { balls.forEach((b, i) => { const g = b.g;
    if (b.held) { const n = nose(b.held), h = .18 + Math.abs(Math.sin(t * 6 + i)) * .24; b.p.set(n.x, n.y + h, n.z); if (h < .21 && !b.tk) { b.tk = 1; tone(1300, .04, { vol: .05 }); } if (h > .27) b.tk = 0; }
    else if (b.fly) { const f = b.fly; f.u += dt / f.dur; const to = nose(f.to).add(V(0, .2, 0)), u = Math.min(1, f.u); b.p.lerpVectors(f.a, to, u); b.p.y += Math.sin(u * Math.PI) * .55; if (f.u >= 1) { b.fly = null; b.held = f.to; } }
    else { b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); const fy = .1 + Math.sin(t * 1.6 + i * 2) * .02; if (b.p.y < fy) { if (b.v.y < -2) { fx.emit(V(b.p.x, .04, b.p.z), 12, { up: 2, out: .8, size: .04 }); SND.splash(); } b.p.y = fy; b.v.multiplyScalar(.2); b.v.y = Math.max(0, -b.v.y * .2); b.p.x += (b.home.x - b.p.x) * dt * .3; b.p.z += (b.home.z - b.p.z) * dt * .3; } }
    g.position.copy(b.p); g.rotation.x += dt * (b.fly ? 9 : 1.2); g.rotation.z += dt * .7; }); }
  function drop(b, vy = 3) { b.held = null; b.fly = null; b.v.set((b.home.x - b.p.x) * .6, vy, (b.home.z - b.p.z) * .6); }
  function updDolphins(dt, t) {
    D.forEach((s, i) => { const d = s.d, p = d.root.position, sp = 2.4, rr = (loop.rx + loop.rz) / 2; if (s.stand < .5) s.a += sp * dt / rr * (1 - s.stand);
      const ca = Math.cos(s.a), sa = Math.sin(s.a), lane = i * .3; let y = .02 + Math.sin(t * 1.4 + i) * .05, pitch = Math.cos(t * 1.4 + i) * .05, roll = 0;
      if (s.jump >= 0) { s.jump += dt / s.jd; const u = s.jump; y = (4 * s.jh + .3) * u * (1 - u); const vy = (4 * s.jh + .3) * (1 - 2 * u) / s.jd; pitch = Math.atan2(vy, sp) * .95; roll = s.spin * Math.min(1, u * 1.2) * TAU;
        if (u >= 1) { s.jump = -1; fx.emit(V(p.x, .04, p.z), 24, { up: 3.2, out: 1.4, size: .055 }); fx.ring(V(p.x, .04, p.z), 2); SND.splash(); } }
      else if (mode === 'free' && t > s.next && s.stand === 0) { s.next = t + 3 + Math.random() * 2.4; leap(s); }
      const lx = loop.cx + (loop.rx + lane) * ca, lz = loop.cz + (loop.rz + lane) * sa, ty = Math.atan2(-(loop.rx + lane) * sa, (loop.rz + lane) * ca), k = s.stand;
      p.set(lx + (s.sp.x - lx) * k, y * (1 - k) + (.42 + Math.sin(t * 5 + i) * .05) * k, lz + (s.sp.z - lz) * k);
      let yaw = ty; if (k > 0) { let dy = s.yaw - ty; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw = ty + dy * Math.min(1, k * 1.5); }
      d.root.rotation.set(0, yaw, 0); d.body.rotation.set(-(pitch * (1 - k) + 1.32 * k), 0, roll); d.st.swim = s.jump >= 0 ? .35 : (1 + k * .8); d.update(dt, t); });
  }
  /* the show: both stand up face to face and pass the red ball; the green one goes up too */
  function play(len = 1) { const A = V(C.x - .6, 0, C.z + .1), B = V(C.x + .55, 0, C.z), ya = Math.atan2(B.x - A.x, B.z - A.z);
    D.forEach(s => { s.jump = -1; }); standUp(0, A, ya); standUp(1, B, ya + Math.PI);
    later(() => { balls[0].held = dol[0]; balls[0].fly = null; tone(700, .1, { vol: .06 }); }, 700);
    later(() => { balls[1].held = dol[1]; balls[1].fly = null; }, 900);
    let t0 = 1700; for (let k = 0; k < len; k++) { later(() => toss(balls[0], dol[0], dol[1]), t0); later(() => toss(balls[1], dol[1], dol[0]), t0 + 100); later(() => toss(balls[0], dol[1], dol[0]), t0 + 1400); later(() => toss(balls[1], dol[0], dol[1]), t0 + 1500); t0 += 2800; }
    later(() => { drop(balls[0], 2.2); drop(balls[1], 1.9); standUp(0, A, ya, false); standUp(1, B, ya + Math.PI, false); }, t0 + 200);
    later(() => { D.forEach((s, i) => later(() => leap(s, 1.1, 1.15, i ? 0 : 1), i * 300)); }, t0 + 1000);
    return t0; }
  const S = {
    scene: sc, clock, dol, exposure: .8, bloom: { strength: .35, radius: .55, threshold: 1.45 }, grade: { vig: .24, tint: '#fff2df', sat: 1.12 },
    cams: { task: { pos: V(3.6, 1.9, 2.6), tgt: V(1.2, .85, -1.9), fov: 46, shift: .3 }, cover: { pos: V(4.6, 2.6, 5.2), tgt: V(1.2, .7, -2.0), fov: 46, shift: .17, from: V(6, 5, 11) } },
    update(dt, t) { T = t; pool.update(t); updDolphins(dt, t); updBalls(dt, t); fx.update(dt, t); },
    mode(m) { mode = 'free'; later.clear(); say.clear(); clock.set(6.1); D.forEach((s, i) => { s.stand = 0; s.jump = -1; kill(s); s.next = T + 1 + i * 1.4; }); balls.forEach(b => { b.held = null; b.fly = null; b.p.copy(b.home); }); void m; },
    react(step) { later.clear(); mode = 'show';
      if (step === 1) { const e = play(1); later(() => say(dol[1].head, 'Catch!', 1.8, { dy: .35, k: 1.4 }), 1800); later(() => { mode = 'free'; }, e + 2500); }
      else if (step === 2) { const e = play(2); later(() => say(dol[0].head, 'Every day!', 2, { dy: .35, k: 1.4 }), 2400); later(() => { mode = 'free'; }, e + 2500); }
      else if (step === 3) { clock.spinTo(9, 1.8); later(() => { const e = play(1); later(() => say(dol[0].head, 'Good morning!', 2.2, { dy: .35, k: 1.4 }), 900); later(() => { mode = 'free'; }, e + 2500); }, 2000); }
      else { D.forEach((s, i) => later(() => leap(s, 1.3, 1.3, 1), i * 300)); mode = 'free'; } }
  };
  S.mode(); return S;
}

export const LOOK_SCENES = { seals: sealScene, monkeys: monkeyScene, hippos: hippoScene, dolphins: dolphinScene };
