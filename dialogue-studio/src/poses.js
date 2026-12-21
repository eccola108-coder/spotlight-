/* ============ poses: name -> [pose, near hand, far hand, motion] ============ */
const osc = (t, f, p = 0) => sin(t * f + p);
const breathe = t => ({ hy: osc(t, 1.7) * 1.6, RY: osc(t, 1.7, .4) * 3, LY: osc(t, 1.7, .9) * 3, hr: osc(t, .8) * .012 });
const POSES = {
  idle: [{}, 'relax', 'relax', breathe],
  listen: [{ hr: .06, lx: .8, mc: 12, bly: -3, bry: -3, LX: -70, LY: -226 }, 'relax', 'relax', breathe],
  ask: [{ RX: 152, RY: -372, RE: .95, RR: .2, LX: -92, LY: -236, lean: .05, hr: .07, bly: -9, bry: -10, lx: .9, mc: 12, mw: 38 }, 'relax', 'open', (t) => ({ RY: osc(t, 3.1) * 9, RX: osc(t, 2.2) * 6, hr: osc(t, 2.4) * .03 })],
  point: [{ RX: 208, RY: -418, RE: .5, LX: -78, LY: -226, lean: .07, hr: .05, turn: .95, lx: 1, ly: -.2, bly: -8, bry: -9, mc: 14 }, 'relax', 'point', (t) => ({ RX: osc(t, 4) * 7, RY: osc(t, 3.2) * 6 })],
  think: [{ RX: 44, RY: -418, RE: -1, RR: -.2, LX: 40, LY: -286, LE: 1, over: 1, lean: -.03, hr: -.1, lx: .5, ly: -.95, mc: 2, mk: 4, mw: 26, bly: -10, bry: -2, bla: -.12, bra: .1 }, 'fist', 'fist', breathe],
  joy: [{ LX: -128, LY: -556, LE: -.7, RX: 134, RY: -560, RE: .7, lean: 0, hr: -.03, ha: 1, mw: 74, mo: 25, mc: 26, bl: 1, bly: -12, bry: -12, turn: .3 }, 'open', 'open', (t) => { const h = Math.max(0, sin(t * 7.2)); return { y: -h * 74, sq: h > .05 ? .05 : -.05, LX: osc(t, 14) * 11, RX: osc(t, 14, 1) * 11, lf: -h * 16, rf: h * 16, lfy: -h * 12, rfy: -h * 20, hr: osc(t, 7.2) * .05 }; }],
  stars: [{ LX: -16, LY: -398, LE: 1, RX: 22, RY: -398, RE: -1, over: 1, mw: 58, mo: 19, mc: 22, bl: 1, bly: -13, bry: -13, turn: .3, eo: 1.1 }, 'fist', 'fist', (t) => ({ y: -abs(sin(t * 5.4)) * 26, hr: osc(t, 5.4) * .05, LX: osc(t, 11) * 4, RX: osc(t, 11) * 4 })],
  cool: [{ LX: -72, LY: -244, LE: 1.25, RX: 146, RY: -388, RE: 1, lean: -.1, hr: -.1, mk: 6, mc: 15, mw: 44, bly: -4, bry: -14, bra: -.14, turn: .5, rf: 52, hx: -4 }, 'fist', 'thumb', (t) => ({ hr: osc(t, 3.4) * .045, lean: osc(t, 3.4) * .02, RY: osc(t, 6.8) * 7 })],
  nod: [{ RX: 138, RY: -372, RE: 1, mw: 48, mc: 17, bly: -5, bry: -7, bl: .8, LX: -80, LY: -224 }, 'relax', 'thumb', (t) => ({ hr: t < 2.6 ? sin(t * 8) * .1 + .03 : 0, hdy: t < 2.6 ? abs(sin(t * 4)) * 9 : 0, RY: osc(t, 4) * 7 })],
  good: [{ RX: 136, RY: -400, RE: 1, mw: 52, mc: 20, ha: 1, bl: .9, bly: -5, bry: -5, lean: .03, hr: .06 }, 'relax', 'thumb', (t) => ({ RY: osc(t, 4.6) * 10, y: t < 1 ? -abs(sin(t * 6.2)) * 16 : 0 })],
  shrug: [{ LX: -150, LY: -330, LE: -.95, RX: 152, RY: -330, RE: .95, sh: 20, hr: .13, eo: .52, mw: 34, mc: -4, mk: 3, bly: -9, bry: -9, bla: -.1, bra: .1, bl: .3, lx: -.2, turn: .2 }, 'flat', 'flat', (t) => { const h = Math.max(0, sin(t * 3.2)); return { sh: h * 12, LY: -h * 16, RY: -h * 16, hr: osc(t, 1.6) * .03 }; }],
  nope: [{ RX: 132, RY: -400, RE: 1, LX: -78, LY: -236, eo: .78, mw: 40, mc: -14, bla: -.24, bra: .24, bly: -3, bry: -3, bl: .3, lx: -.5, lean: -.05, turn: .1 }, 'relax', 'open', (t) => ({ turn: t < 2.8 ? sin(t * 7.4) * .75 : 0, RX: osc(t, 9) * 17, RR: osc(t, 9) * .3 })],
  yuck: [{ LX: 92, LY: -372, LE: 1, LR: .5, RX: 154, RY: -386, RE: 1, RR: .3, lean: -.17, hr: -.17, sqz: 1, mw: 50, mo: 9, mc: -9, tg: 1, bla: .28, bra: -.28, bly: 7, bry: 7, bl: 0, gr: 1, turn: .25 }, 'open', 'open', (t) => ({ hr: osc(t, 11) * .035, LX: osc(t, 13) * 6, RX: osc(t, 13, .6) * 6 })],
  shock: [{ LX: -92, LY: -530, LE: -1, LR: .5, RX: 96, RY: -532, RE: 1, RR: -.5, eo: 1.25, mw: 34, mo: 24, mc: -4, bly: -17, bry: -17, bla: -.2, bra: .2, bl: .1, lx: 0, turn: .2, sh: 6 }, 'open', 'open', (t) => ({ x: osc(t, 34) * 3, hr: osc(t, 27) * .02 })],
  hide: [{ LX: -40, LY: -500, LE: -.9, LR: .1, RX: 46, RY: -500, RE: .9, RR: -.1, over: 1, lean: -.08, hr: .12, hy: 16, eo: .9, mw: 38, wv: 1, mc: -10, bla: -.26, bra: .26, bl: .1, turn: .2, sh: 14 }, 'open', 'open', (t) => ({ x: osc(t, 38) * 3.4, hy: osc(t, 29) * 2 })],
  ears: [{ LX: -98, LY: -500, LE: -1, LR: .5, RX: 100, RY: -500, RE: 1, RR: -.5, sqz: 1, mw: 44, wv: 1, mc: -10, bla: .26, bra: -.26, bly: 5, bry: 5, bl: .1, turn: .2, sh: 12 }, 'open', 'open', (t) => ({ hr: osc(t, 8) * .06, x: osc(t, 31) * 2.4 })],
  belly: [{ LX: -20, LY: -270, LE: 1, RX: 24, RY: -262, RE: -1, over: 1, sqz: 0, eo: .5, mw: 44, wv: 1, mc: -12, bla: -.26, bra: .26, bl: 0, gr: 1, lean: .1, hr: .1, turn: .3, sh: 8 }, 'open', 'open', (t) => ({ lean: osc(t, 3) * .03, hr: osc(t, 3, 1) * .04 })],
  laugh: [{ LX: -10, LY: -280, LE: 1, RX: 50, RY: -428, RE: -1, RR: -.6, over: 1, ha: 1, mw: 62, mo: 20, mc: 24, bl: 1, bly: -8, bry: -8, hr: -.07 }, 'open', 'open', (t) => ({ hy: abs(sin(t * 9)) * 7, hr: osc(t, 9) * .035, sh: abs(sin(t * 9)) * 7 })],
  clap: [{ LX: -4, LY: -366, LE: 1, LR: .5, RX: 26, RY: -366, RE: -1, RR: -.5, over: 1, ha: 1, mw: 60, mo: 15, mc: 22, bl: 1, bly: -8, bry: -8 }, 'open', 'open', (t) => { const q = abs(sin(t * 10)); return { LX: -q * 26, RX: q * 26, y: -abs(sin(t * 5)) * 10 }; }],
  oops: [{ LX: -72, LY: -236, RX: 50, RY: -418, RE: -1, RR: -1.15, over: 1, eo: 1.1, mw: 26, mo: 7, mc: -5, bla: -.2, bra: .2, bly: -10, bry: -10, bl: .5, hr: .08 }, 'relax', 'relax', breathe],
  wave: [{ RX: 146, RY: -520, RE: .85, mw: 58, mo: 13, mc: 22, bl: .9, bly: -8, bry: -8, turn: .25, LX: -84, LY: -222, hr: -.05 }, 'relax', 'open', (t) => ({ RX: osc(t, 8) * 24, RR: osc(t, 8) * .3 })],
  cheerR: [{ RX: 120, RY: -556, RE: .7, LX: -70, LY: -246, LE: 1.2, ha: 1, mw: 62, mo: 16, mc: 23, bl: 1, bly: -8, bry: -8 }, 'fist', 'fist', (t) => ({ y: -abs(sin(t * 5)) * 18, RY: osc(t, 10) * 14 })],
  read: [{ LX: 6, LY: -330, LE: 1, RX: 40, RY: -330, RE: -1, over: 1, lx: .1, ly: .8, hr: .06, mc: 10 }, 'fist', 'fist', breathe]
};
const pose = (kid, name, extra) => { const [p, l, r, m] = POSES[name]; kid.pose(extra ? { ...p, ...extra } : p, l, r, m); kid.pn = name; };

/* what each answer feels like */
const MOOD = {
  fantastic: { m: 1, pose: 'joy', other: 'clap' }, brilliant: { m: .95, pose: 'stars', other: 'laugh' }, cool: { m: .85, pose: 'cool', other: 'laugh' },
  notbad: { m: .5, pose: 'nod', other: 'good' }, quite: { m: .55, pose: 'good', other: 'good' }, nothing: { m: 0, pose: 'shrug', other: 'shrug' },
  dont: { m: -.55, pose: 'nope', other: 'oops' }, awful: { m: -1, pose: 'yuck', other: 'shock' }, terrible: { m: -1, pose: 'shock', other: 'oops' }, horrible: { m: -1, pose: 'hide', other: 'shock' }
};
