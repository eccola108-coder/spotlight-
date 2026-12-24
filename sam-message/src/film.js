/* The cartoon to Aunt Lucy's own voice. Every movement stands at the second at which she says the word,
   so the film can be stopped, started again and begun from any sentence. */
import gsap from 'gsap';
import { SHOTS } from './town.js';
import { LINES } from './data.js';

export const LEAD = 1.5, TAIL = 1.3, LEN = 33.65;
/* from which second to which one a sentence of the message is shown */
export const PART = LINES.map((l, i) => [i ? l.from - .28 : -LEAD, i < LINES.length - 1 ? LINES[i + 1].from - .3 : LEN + TAIL]);

export function film(town) {
  const { lucy, sam, ben } = town.p, L = lucy.st, S = sam.st, B = ben.st, W = town.S, C = town.c, tl = gsap.timeline({ paused: true }), at = t => t + LEAD, set = (o, v, t) => tl.set(o, v, at(t)), to = (o, v, t, d, ease = 'power2.inOut') => tl.to(o, { ...v, duration: d, ease }, at(t));
  const cam = (n, t, d = .8, o = {}) => { const s = { ...(SHOTS[n]), ...o }; const q = { x: s.at[0], y: s.at[1], z: s.at[2], az: s.az, el: s.el, w: s.w, h: s.h }; d ? to(C, q, t, d) : set(C, q, t); return s; }, drift = (s, t, d, da = 5, k = .94) => to(C, { az: s.az + da, w: s.w * k, h: s.h * k }, t, d, 'sine.inOut');
  const down = { l: .3, r: .3, lx: 0, rx: 0, glad: 0, turn: 0, tilt: 0, nod: 0, up: 0 };
  town.reset(); town.lips = null; const phone = { x: .62, z: 1.75, ry: -.12, tel: 1, rx: -2.3, r: .34, on: 0, ov: 0, sk: 0, y: 0, wk: 0 }; Object.assign(L, phone, { say: 1 }); Object.assign(W, { tod: 1, cal: 0, clock: 11 }); const c0 = SHOTS.lucy; Object.assign(C, { x: c0.at[0], y: c0.at[1] + .1, z: c0.at[2], az: c0.az - 14, el: 7, w: 1.9, h: 1.7 }); set(W, { hop: 0 }, -LEAD);

  /* Hi, Sam! It’s Aunt Lucy. */
  let s = cam('lucy', -LEAD, 1.7); to(L, { l: 2.45, lx: -.2, glad: .25 }, .1, .3, 'back.out(1.8)'); tl.to(L, { l: 2.02, duration: .17, repeat: 5, yoyo: true, ease: 'sine.inOut' }, at(.42)); to(L, { l: .9, lx: -1.5, tilt: .1, glad: 0 }, 1.5, .4); drift(s, .3, 2.6, 4, .9); to(L, { ...down, r: .34, rx: -2.3 }, 2.95, .4);
  /* Are you free on Saturday? */
  set(S, { x: -2.42, z: 1.32, ry: .1, tel: 1, rx: -2.3, r: .34, turn: -.35, tilt: -.05 }, 2.4); s = cam('day', 2.95, .85, { at: [-2.78, .57, 1.1], az: 14, w: 1.75, h: 1.12 }); to(W, { cal: 4 }, 3.62, 1.0, 'power1.inOut'); to(W, { cal: 5 }, 4.66, .42, 'power2.inOut'); drift(s, 3.8, 1.9, 3, .92); to(S, { glad: .4, up: .03, turn: -.5 }, 4.9, .25, 'back.out(2)'); to(S, { glad: 0, up: 0 }, 5.4, .3);
  /* Let’s go ice skating! */
  const ice = { on: 1, ov: 1, sk: 1, tel: 0, wk: 0, lean: -.08, r: .3, rx: 0 }; set(L, { ...down, ...ice, u: -1.5, ok: .6 }, 4.6); set(S, { ...down, ...ice, wear: 0, u: -2.2, ok: .74 }, 5.62); s = cam('skate', 5.52, .75, { at: [.5, .42, .5], az: 2 }); set(L, { ph: 0 }, 4.7); set(S, { ph: 2 }, 5.63); to(L, { u: 1.35, ph: 13 }, 5.4, 3.2, 'none'); to(S, { u: .45, ph: 14 }, 5.63, 2.9, 'none'); drift(s, 6.3, 1.9, 9, .92); to(L, { glad: .5 }, 6.7, .3); to(L, { glad: 0 }, 7.8, .3);
  /* We can meet by the big Christmas tree at two o’clock. */
  set(L, { ...down, ov: 0, on: 0, sk: 0, lean: 0, x: .66, z: -.72, y: 0, ry: -.35, turn: -.25 }, 8.62); set(S, { ...down, ov: 0, on: 0, sk: 0, lean: 0, y: 0, x: -1.5, z: -.45, ry: 1.45, wk: 1, ph: 0, wear: 0 }, 8.62); s = cam('meet', 8.05, .95, { at: [-.2, 1.12, -.85], w: 2.4, h: 2.5 }); to(S, { x: .16, z: -.66, ph: 16 }, 8.8, 2.1, 'none'); to(S, { wk: 0, ry: .75 }, 10.85, .3); to(L, { l: 2.35, glad: .3 }, 9.6, .3, 'back.out(1.7)'); tl.to(L, { l: 1.95, duration: .17, repeat: 5, yoyo: true, ease: 'sine.inOut' }, at(9.95)); to(L, { ...down, turn: -.25 }, 11.1, .4); tl.to(W, { star: Math.PI * 2, duration: 1.6, ease: 'power2.inOut' }, at(10.0)); to(C, { y: 1.04, w: 2.2, h: 2.2, az: 10 }, 9.1, 2.3, 'sine.inOut'); to(S, { r: 2.2, glad: .8 }, 10.95, .25, 'back.out(1.7)'); to(S, { ...down }, 11.6, .3);
  s = cam('clock', 11.45, .75, { w: .95, h: .9 }); to(W, { clock: 14 }, 11.6, .9, 'power2.inOut'); drift(s, 12.2, 1.2, 2, .9);
  /* Bring your red scarf. */
  set(S, { ...down, x: -2.14, z: .62, ry: .12, tel: 0, wear: 0, fly: 1 }, 12.4); set(L, { ...phone, ...down, r: .34, rx: -2.3 }, 13.2); s = cam('scarf', 13.0, .8, { at: [-1.96, .47, .3], w: 1.35, h: 1.15 }); to(S, { turn: .55, tilt: -.06 }, 13.7, .35); set(W, { hang: 0 }, 14.12); set(S, { wear: 1, fly: 1 }, 14.12); to(S, { fly: 0 }, 14.13, .95, 'power2.out'); to(S, { l: 1.5, r: 1.5, turn: 0, glad: .9, tilt: 0 }, 14.15, .35, 'back.out(1.6)'); to(S, { ...down }, 15.05, .35);
  /* It’s going to be really cold. */
  set(S, { ...down, x: -.7, z: 1.86, ry: -.12, wear: 1, fly: 0 }, 15.42); s = cam('cold', 15.2, .75); to(W, { snow: 1, wind: 1, tod: .45 }, 15.3, 1.1); to(S, { cold: 1, l: -.12, lx: -1.25, r: -.12, rx: -1.25, tilt: .06, nod: .08, shut: 1 }, 16.35, .5); to(S, { shut: 0 }, 17.3, .1); tl.to(W, { hop: 1, duration: .8, ease: 'sine.inOut' }, at(17.45)); drift(s, 16, 2.4, 5, .9); to(W, { snow: .35, wind: 0, tod: 1.45 }, 18.4, 1.2); to(S, { cold: 0, ...down }, 18.45, .3);
  /* After skating, we can have hot chocolate at the café. */
  set(L, { ...down, ...ice, ov: -1, lean: .08, u: 4.15, ph: 0, ok: .62 }, 18.62); set(S, { ...down, ...ice, ov: -1, lean: .08, u: 4.75, ph: 2, ok: .74 }, 18.66); s = cam('skate', 18.42, .75, { at: [-.45, .42, .5], az: 6, w: 2.3, h: 1.4 }); to(L, { u: 2.75, ph: 8 }, 18.65, 1.75, 'none'); to(S, { u: 3.35, ph: 9 }, 18.68, 1.75, 'none');
  s = cam('mugs', 20.3, .85, { w: .95, h: .66 }); to(W, { mug: 1 }, 20.75, 1.9, 'none'); drift(s, 21.1, 1.3, 4, .9); set(L, { ...down, ov: 0, on: 0, sk: 0, lean: 0, y: 0, x: 1.6, z: .5, ry: .32, turn: .3 }, 20.9); set(S, { ...down, ov: 0, on: 0, sk: 0, lean: 0, y: 0, x: 2.52, z: .72, ry: -.35, turn: -.3 }, 20.9); s = cam('table', 22.35, .85, { at: [2.1, .74, .6], w: 2.3, h: 1.75, az: -16, el: 7 }); to([L, S], { glad: 1, up: .05 }, 22.95, .25, 'back.out(2)'); to([L, S], { glad: 0, up: 0 }, 23.5, .3); to(W, { tod: 1.75 }, 22.3, 1.6);
  /* Oh, and guess what? */
  set(L, { ...phone, ...down, r: .34, rx: -2.3, turn: 0 }, 24.08); s = cam('lucy', 23.78, .75, { w: .95, h: .95 }); to(L, { l: 2.6, lx: -.35, up: .04, nod: -.08, glad: .3 }, 24.4, .28, 'back.out(2)'); to(L, { up: 0, glad: 0 }, 25.0, .3); to(L, { l: 1.35, lx: -1.6, tilt: .14, nod: .05 }, 25.45, .35); drift(s, 24.5, 2.3, -5, .86);
  /* Your cousin Ben is coming too! */
  set(S, { ...down, x: -1.86, z: 1.86, ry: .35, turn: .3 }, 26.2); set(B, { ...down, vis: 1, x: -1.12, z: 1.3, ry: .1, y: 0 }, 26.2); s = cam('kids', 26.72, .75, { w: 2.0, h: 1.35 }); to(B, { up: .26, l: 2.4, r: 2.4, glad: 1 }, 27.95, .28, 'power2.out'); to(B, { x: -.5, z: 1.88 }, 27.95, .55, 'power1.inOut'); to(B, { up: 0 }, 28.23, .27, 'power2.in'); to(B, { sq: .08 }, 28.5, .09); to(B, { sq: 0, ry: -.2 }, 28.6, .14); to(S, { up: .12, l: 2.2, r: 2.2, glad: 1, turn: .45 }, 28.32, .24, 'power2.out'); to(S, { up: 0 }, 28.56, .22, 'power2.in'); tl.to(B, { up: .13, duration: .19, repeat: 3, yoyo: true, ease: 'power2.out' }, at(28.85)); tl.to(S, { up: .1, duration: .19, repeat: 3, yoyo: true, ease: 'power2.out' }, at(28.95)); drift(s, 27.4, 2.2, 5, .92); to([S, B], { ...down }, 29.85, .3);
  /* Can you come? Let me know! */
  s = cam('lucy', 29.68, .8, { w: 1.05, h: 1.0 }); set(L, { ...down, r: .34, rx: -2.3 }, 29.5); to(L, { l: 1.05, lx: -1.45, tilt: .16, turn: -.06 }, 30.15, .35); to(L, { ...down, r: .34, rx: -2.3 }, 31.05, .35); set(S, { ...down, x: -1.96, z: .72, ry: .45, tel: 1, rx: -2.1, r: .4 }, 30.6); set(B, { ...down, x: -.45, z: 1.95, ry: .1 }, 30.9);
  s = cam('cover', 31.15, 1.25, { at: [-.4, .82, .3], w: 4.4, h: 2.3, el: 7 }); set(W, { way: 1, mail: 0 }, 31.2); to(W, { tod: 2 }, 30.6, 2.4); to(W, { mail: 1 }, 31.75, 1.9, 'power1.inOut'); to(L, { r: 1.2, rx: -1.7 }, 31.6, .3); to(L, { ...down, r: .34, rx: -2.3 }, 32.3, .4); to(S, { up: .12, glad: 1, l: 2.3 }, 33.55, .2, 'power2.out'); tl.to(S, { up: 0, duration: .18, repeat: 2, yoyo: true }, at(33.75)); to(S, { ...down, r: .4, rx: -2.1 }, 34.4, .3); tl.set({}, {}, at(LEN + TAIL));
  /* go once through everything, so that every movement knows where it begins */
  tl.progress(1).progress(0); return tl;
}
