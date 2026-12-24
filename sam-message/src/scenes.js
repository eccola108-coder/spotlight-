/* What the town plays on every page. A scene puts everybody into place and starts their little actions. */
import gsap from 'gsap';
const down = { l: .3, r: .3, lx: 0, rx: 0, turn: 0, tilt: 0, nod: 0, glad: 0 };
const loop = (t, name) => { const T = t.tl(name); T.repeat(-1).repeatDelay(2.2); return T; };
export const SCENES = {
  /* the message flies from Aunt Lucy to Sam, again and again */
  cover(t) { t.S.tod = 1; Object.assign(t.p.lucy.st, { x: .98, ry: -.22, tel: 1, rx: -2.2, r: .42 }); Object.assign(t.p.sam.st, { ry: .5, tel: 1, rx: -1.7, r: .3, turn: .1 }); const T = loop(t, 'post'); T.delay(1.6); T.to(t.p.lucy.st, { l: 2.4, glad: .9, duration: .35, ease: 'back.out(1.7)' }).to(t.p.lucy.st, { l: 2, duration: .18, repeat: 3, yoyo: true, ease: 'sine.inOut' }).to(t.p.lucy.st, { l: .3, glad: 0, duration: .4 }).fromTo(t.S, { mail: 0 }, { mail: 1, duration: 2.6, ease: 'sine.inOut' }, .5).to(t.p.sam.st, { up: .1, glad: 1, l: 2.3, duration: .22, ease: 'power2.out' }).to(t.p.sam.st, { up: 0, duration: .2, ease: 'power2.in' }).to(t.p.sam.st, { glad: 0, l: .3, duration: .4 }, '+=.5'); return 'cover'; },
  aunt(t) { Object.assign(t.p.lucy.st, { ry: -.06 }); t.wave('lucy').delay(.9); return 'lucy'; },
  cousin(t) { Object.assign(t.p.sam.st, { x: -2.26, z: .8, ry: .22, turn: .2 }); Object.assign(t.p.ben.st, { x: -1.7, z: .8, ry: -.22, vis: 1, turn: -.2 }); t.wave('sam', 'l').delay(1); t.wave('ben').delay(1.5); return 'pals'; },
  skating(t) { t.S.snow = .35; t.glide('lucy', { u: -.75, v: .5, k: .6 }); t.glide('sam', { u: -.1, v: .5, k: .74 }); return 'rink'; },
  tree(t) { t.S.tod = 1.5; Object.assign(t.p.lucy.st, { x: .74, z: -.7, ry: -.35 }); Object.assign(t.p.sam.st, { x: .22, z: -.66, ry: -.1, turn: -.25, wear: 1 }); t.wave('sam', 'l').delay(1.4); t.tl('star').to(t.S, { star: Math.PI * 2, duration: 1.8, ease: 'power2.inOut', delay: 1 }); return 'tree'; },
  scarf(t) { Object.assign(t.p.sam.st, { x: -2.14, z: .62, ry: .12, wear: 0, fly: 1 }); const T = t.tl('scarf'); T.to(t.p.sam.st, { turn: .55, duration: .4 }, .9).set(t.S, { hang: 0 }, 1.6).set(t.p.sam.st, { wear: 1, fly: 1 }, 1.6).to(t.p.sam.st, { fly: 0, duration: 1, ease: 'power2.out' }, 1.61).to(t.p.sam.st, { l: 1.5, r: 1.5, turn: 0, glad: .9, duration: .35, ease: 'back.out(1.6)' }, 1.65).to(t.p.sam.st, { ...down, duration: .4 }, 2.9); return { at: [-1.96, .47, .3], az: -6, el: 4, w: 1.35, h: 1.15 }; },
  cold(t) { Object.assign(t.S, { snow: 1, wind: .6, tod: .4, hang: 0 }); Object.assign(t.p.sam.st, { x: -.7, z: 1.86, ry: -.12, wear: 1, cold: 1, l: -.12, r: -.12, lx: -1.25, rx: -1.25, nod: .06 }); return 'cold'; },
  chocolate(t) { t.tl('mug').fromTo(t.S, { mug: 0 }, { mug: 1, duration: 2.4, ease: 'none', delay: .7 }); return 'mugs'; },
  cafe(t) { Object.assign(t.S, { mug: 1, tod: 1.5 }); Object.assign(t.p.lucy.st, { x: 1.6, z: .5, ry: .3, turn: .2 }); Object.assign(t.p.sam.st, { x: 2.52, z: .72, ry: -.3, wear: 1 }); t.wave('sam', 'l').delay(1.1); return 'cafe'; },
  /* help Sam get ready */
  days(t) { t.S.cal = 0; Object.assign(t.p.sam.st, { x: -2.42, z: 1.32, ry: .1, turn: -.3 }); return { at: [-2.78, .57, 1.1], az: 14, el: 5, w: 1.75, h: 1.12 }; },
  places(t) { Object.assign(t.p.lucy.st, { x: .7, z: 1.75, ry: 0 }); Object.assign(t.p.sam.st, { x: .1, z: 1.8, ry: .1 }); return 'wide'; },
  time(t) { t.S.clock = 12; return { at: [.42, 1.32, -1.07], az: 3, el: 3, w: .92, h: .86 }; },
  bring(t) { Object.assign(t.p.sam.st, { x: -2.14, z: .62, ry: .12 }); return { at: [-1.96, .47, .3], az: -6, el: 4, w: 1.35, h: 1.15 }; },
  drink(t) { Object.assign(t.p.lucy.st, { x: 1.6, z: .5, ry: .32, turn: .3 }); Object.assign(t.p.sam.st, { x: 2.52, z: .72, ry: -.35, turn: -.3, wear: 1 }); return { at: [1.98, .54, .95], az: -14, el: 13, w: 1.35, h: .92 }; },
  who(t) { Object.assign(t.p.sam.st, { x: -1.86, z: 1.86, ry: .35, turn: .3, wear: 1 }); Object.assign(t.p.ben.st, { x: -1.12, z: 1.3, vis: 1 }); return 'kids'; },
  /* Sam writes back */
  answer(t) { t.S.tod = 1.7; Object.assign(t.p.lucy.st, { x: -.35, z: 1.5, ry: -.12, tel: 1, rx: -2.1, r: .4 }); Object.assign(t.p.sam.st, { x: -1.96, z: .9, ry: .35, tel: 1, rx: -1.7, r: .35, wear: 1 }); t.S.hang = 0; return { at: [-1.15, .62, .9], az: 2, el: 6, w: 2.5, h: 1.75 }; },
  /* a quiet picture for the pages where the child works */
  still(t) { t.S.tod = 1; return 'cover'; },
  party(t) { t.S.tod = 3; t.S.snow = .6; Object.assign(t.S, { hang: 0, mug: 1, clock: 14, cal: 5 }); t.glide('lucy', { u: -.5, v: .42, k: .5 }); t.glide('sam', { u: .35, v: .42, k: .76 }); t.glide('ben', { u: 1.35, v: .42, k: .76 }); t.p.sam.st.wear = 1; t.p.ben.st.vis = 1; return 'party'; }
};
/* the child's own invitation: what each choice looks like */
const both = (t, a, b) => { t.p.lucy.st.vis = 0; Object.assign(t.p.sam.st, a); Object.assign(t.p.ben.st, { vis: 1 }, b); };
export const OWN = {
  skate(t) { t.p.lucy.st.vis = 0; t.p.ben.st.vis = 1; t.p.sam.st.wear = 1; t.glide('ben', { u: -1.3, v: .55, k: .62 }); t.glide('sam', { u: -2.2, v: .55, k: .76 }); return 'rink'; },
  sledge(t) { t.p.lucy.st.vis = 0; t.rider = 'sam'; t.p.sam.st.wear = 1; Object.assign(t.p.ben.st, { vis: 1, x: .8, z: -1.4, ry: .5 }); const T = t.tl('sled'); T.repeat(-1).repeatDelay(1.2); T.set(t.S, { sled: 0 }).to(t.p.sam.st, { l: 2.3, r: 2.3, glad: 1, duration: .3 }, .5).to(t.S, { sled: 1, duration: 1.9, ease: 'power2.in' }, .5).to(t.p.ben.st, { up: .12, l: 2.3, r: 2.3, glad: 1, duration: .22, yoyo: true, repeat: 3 }, 1.6).to(t.p.sam.st, { ...down, duration: .3 }, 3); return { at: [1.62, .46, -1.9], az: -20, el: 11, w: 2.35, h: 1.85 }; },
  snowman(t) { both(t, { x: -1.8, z: 1.86, ry: .3, wear: 1 }, { x: -.52, z: 1.88, ry: -.2 }); t.tl('sn').to(t.S, { hop: 1, duration: .8, ease: 'sine.inOut' }, .8); t.jump('sam').delay(.9); t.jump('ben').delay(1.05); return 'kids'; },
  tree(t) { both(t, { x: .14, z: -.66, ry: .3, wear: 1 }, { x: .62, z: -.7, ry: -.3 }); t.wave('ben').delay(1); t.tl('st').to(t.S, { star: Math.PI * 2, duration: 1.6, ease: 'power2.inOut', delay: .8 }); return { at: [-.2, 1.08, -.85], az: 8, el: 5, w: 2.3, h: 2.35 }; },
  clock(t) { both(t, { x: .12, z: -.72, ry: .3, wear: 1 }, { x: .74, z: -.72, ry: -.3 }); t.wave('sam', 'l').delay(1); return { at: [.42, .84, -.9], az: 4, el: 5, w: 1.7, h: 1.65 }; },
  cafe(t) { t.S.mug = 1; both(t, { x: 1.6, z: .5, ry: .3, wear: 1 }, { x: 2.52, z: .72, ry: -.3 }); t.wave('ben', 'l').delay(1); return 'cafe'; },
  time(t) { return { at: [.42, 1.32, -1.07], az: 3, el: 3, w: .92, h: .86 }; },
  scarf: t => SCENES.scarf(t),
  hat(t) { Object.assign(t.p.sam.st, { x: -2.05, z: .62, ry: .1, wear: 1 }); t.tl('hat').to(t.p.sam.st, { l: 2.75, r: 2.75, tilt: .08, glad: .3, duration: .4, ease: 'back.out(1.5)' }, .8).to(t.p.sam.st, { ...down, duration: .4 }, 2.3); return { at: [-2.02, .5, .6], az: -4, el: 3, w: .95, h: .8 }; },
  camera(t) { Object.assign(t.p.sam.st, { x: -2.22, z: .8, wear: 1, ry: .2 }); Object.assign(t.p.ben.st, { vis: 1, x: -1.7, z: .8, ry: -.15, tel: 1, rx: -1.75, r: -.25 }); t.jump('sam', 1).delay(1.2); return 'pals'; },
  choc: t => (t.table.brew('#6a4031', true), SCENES.chocolate(t)), tea: t => (t.table.brew('#a8632f', false), SCENES.chocolate(t)),
  biscuits(t) { t.S.mug = 1; return { at: [2.02, .49, .92], az: -14, el: 30, w: .46, h: .34 }; }
};
