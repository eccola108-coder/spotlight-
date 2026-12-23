'use strict';
/* ------------------------------------------------------------------
   scenes.js — how every painting moves. All coordinates are parts of the
   picture (0..1 from the left / from the top); rx, ry are parts of its height.
   move : region that sways   {x,y,rx,ry, dx,dy,rot,sx,sy, sp speed, ph phase, px,py pivot, flut cloth, hop}
   flow : water that streams  {x,y,rx,ry, dx,dy direction, sp}
   light: lamp or window      {x,y,r, i strength, blink, flick}
   fx   : particles           [kind, options]
------------------------------------------------------------------- */
const GOLD = [1, .74, .38];
const SCENES = {
  hurray: {
    cam: { side: 0.045, x: .7, z1: 1.05 },
    move: [{ x: .74, y: .45, rx: .5, ry: .52, dy: .013, sp: 1.5, rot: .012, px: .72, py: .9 }, { x: .5, y: .43, rx: .22, ry: .17, flut: .16, px: .66, py: .4, sp: 1.2 }, { x: .57, y: .26, rx: .13, ry: .13, rot: .14, px: .62, py: .34, sp: 3, ph: 1 }, { x: .89, y: .2, rx: .14, ry: .14, rot: .14, px: .84, py: .28, sp: 3 }],
    light: [{ x: .29, y: .386, r: .09, i: .35 }, { x: .2, y: .73, r: .1, i: .4, flick: 1 }, { x: .335, y: .73, r: .13, i: .5, sp: 3 }, { x: .42, y: .21, r: .17, i: 1, blink: 1.1, c: [1, .6, .8] }, { x: .03, y: .7, r: .08, i: .4, flick: 1 }, { x: .96, y: .7, r: .1, i: .4, flick: 1 }],
    fx: [['snow', { n: 54 }], ['fireworks', { at: [[.16, .16], [.5, .12], [.36, .26]], r: .14 }]]
  },
  anew: {
    cam: { side: 0.05, x: .3, z1: 1.055, pan: -.012, d: 14 },
    move: [{ x: .72, y: .52, rx: .3, ry: .52, dy: .006, sp: 1.6, rot: .008, px: .72, py: .95 }, { x: .855, y: .34, rx: .2, ry: .15, flut: .17, px: .76, py: .33 }, { x: .53, y: .5, rx: .1, ry: .1, rot: .1, px: .58, py: .44, sp: 1.6 }, { x: .8, y: .55, rx: .1, ry: .1, rot: -.1, px: .77, py: .48, sp: 1.6 }],
    light: [{ x: .213, y: .49, r: .2, i: .3, c: [1, .72, .4], sp: .7 }, { x: .213, y: .49, r: .55, i: .16, c: [1, .6, .5], sp: .5 }],
    fx: [['sparks', { x: .4, y: .84, r: .5, up: .03, c: '#ffffff', n: 30, sp: .6 }]]
  },
  decide: {
    cam: { side: 0.09, x: .72, z1: 1.07 },
    move: [{ x: .61, y: .3, rx: .3, ry: .33, rot: .022, sp: 1.1, px: .62, py: .52 }, { x: .772, y: .4, rx: .14, ry: .2, rot: .05, dy: .008, sp: 2.2, px: .8, py: .62 }, { x: .62, y: .8, rx: .11, ry: .16, dx: .006, dy: .004, sp: 4.4 }, { x: .18, y: .13, rx: .4, ry: .12, dy: .006, sp: .8 }],
    light: [{ x: .925, y: .46, r: .2, i: .45, c: GOLD }, { x: .115, y: .17, r: .06, i: .7, sp: 2, c: GOLD }, { x: .19, y: .16, r: .06, i: .7, sp: 2.6, c: GOLD }, { x: .265, y: .11, r: .06, i: .7, sp: 2.2, c: GOLD }, { x: .775, y: .3, r: .12, i: .5, c: [1, .85, .5], sp: 2 }],
    fx: [['sparks', { x: .775, y: .27, r: .13, up: .12, n: 16 }]]
  },
  kangaroo: {
    cam: { side: 0.05, x: .7, z1: 1.045 },
    move: [{ x: .71, y: .5, rx: .52, ry: .56, dy: .03, hop: 1, sp: 1.15 }, { x: .47, y: .62, rx: .27, ry: .17, rot: .13, sp: 2.3, px: .62, py: .6 }, { x: .53, y: .45, rx: .2, ry: .15, flut: .17, px: .66, py: .4 }, { x: .57, y: .11, rx: .13, ry: .13, rot: .13, px: .62, py: .16, sp: 3.1 }, { x: .895, y: .19, rx: .13, ry: .13, rot: .15, px: .84, py: .27, sp: 2.3 }, { x: .16, y: .3, rx: .3, ry: .24, dx: .012, sp: .35 }],
    fx: [['splash', { x: .5, y: .88, w: .1, c: '#ffffff', sp: .8, v: .2 }], ['snow', { n: 14 }]]
  },
  fly: {
    cam: { side: 0.03, x: .5, z1: 1.07, pan: .02, d: 12 },
    move: [{ x: .67, y: .37, rx: .52, ry: .34, dy: .018, rot: .022, sp: .9 }, { x: .5, y: .27, rx: .2, ry: .17, flut: .17, px: .68, py: .34 }, { x: .285, y: .15, rx: .2, ry: .16, dy: .012, sy: .07, sp: 2.4 }, { x: .185, y: .33, rx: .13, ry: .11, dy: .01, sy: .09, sp: 2.8, ph: 1 }, { x: .32, y: .43, rx: .12, ry: .09, dy: .01, sy: .09, sp: 3, ph: 2 }, { x: .93, y: .28, rx: .13, ry: .13, rot: .09, px: .87, py: .33, sp: 1.6 }],
    light: [{ x: .283, y: .74, r: .16, i: .35, c: [1, .6, .45], sp: .6 }, { x: .78, y: .9, r: .16, i: .45, c: GOLD, flick: 1 }],
    fx: [['lines', { n: 5, sp: .6, y0: .58, h: .2 }], ['snow', { n: 14, wind: -9 }]]
  },
  walls: {
    cam: { side: 0.08, x: .72, z1: 1.06 },
    move: [{ x: .655, y: .5, rx: .26, ry: .5, dx: -.016, sp: .9 }, { x: .49, y: .46, rx: .12, ry: .12, rot: .1, px: .56, py: .43, sp: 1.8 }, { x: .77, y: .35, rx: .14, ry: .12, flut: .12, px: .7, py: .36 }],
    flow: [{ x: .8, y: .32, rx: .17, ry: .24, dx: .03, dy: -.012, sp: .35, wob: 3 }, { x: .81, y: .66, rx: .15, ry: .2, dx: .03, dy: .014, sp: .35, wob: 3 }],
    light: [{ x: .79, y: .48, r: .3, i: .5, c: [1, .62, .3], sp: 1.6 }, { x: .146, y: .34, r: .16, i: .45, c: GOLD, flick: 1 }],
    fx: [['snow', { n: 26 }], ['sparks', { x: .8, y: .5, r: .36, up: .06, n: 26 }]]
  },
  invisible: {
    cam: { side: 0.07, x: .68, z1: 1.05 },
    move: [{ x: .64, y: .13, rx: .17, ry: .14, dy: .02, rot: .09, sp: 1.2 }, { x: .67, y: .5, rx: .34, ry: .42, rot: .014, sy: .012, sp: 1.2, px: .67, py: .95 }, { x: .52, y: .48, rx: .2, ry: .15, flut: .16, px: .62, py: .4 }, { x: .8, y: .21, rx: .13, ry: .13, rot: .14, px: .75, py: .33, sp: 2.4 }, { x: .54, y: .29, rx: .12, ry: .12, rot: .12, px: .61, py: .37, sp: 2.4, ph: 1.6 }, { x: .305, y: .64, rx: .17, ry: .16, rot: .035, sp: 1.2, px: .3, py: .8 }, { x: .2, y: .85, rx: .09, ry: .1, rot: .13, px: .24, py: .92, sp: 1.9 }],
    light: [{ x: .09, y: .18, r: .24, i: .3, c: GOLD }],
    fx: [['sparks', { x: .64, y: .24, r: .17, up: .05, n: 20 }]]
  },
  waterfall: {
    cam: { side: 0.07, x: .68, z1: 1.05 },
    move: [{ x: .655, y: .5, rx: .4, ry: .5, dy: .016, rot: .035, sp: 1.7 }, { x: .8, y: .17, rx: .15, ry: .11, flut: .16, px: .74, py: .24 }],
    flow: [{ x: .97, y: .62, rx: .2, ry: .2, dx: -.045, dy: .05, sp: .8 }, { x: .4, y: .36, rx: .16, ry: .4, dx: -.022, dy: .075, sp: .8 }, { x: .85, y: .8, rx: .34, ry: .22, dx: -.055, dy: .04, sp: .8 }, { x: .163, y: .32, rx: .07, ry: .2, dx: 0, dy: .05, sp: .7 }, { x: .2, y: .9, rx: .3, ry: .1, dx: -.02, dy: .004, sp: .35 }],
    light: [{ x: .13, y: .6, r: .22, i: .2, c: [1, .8, .9], sp: .8 }],
    fx: [['splash', { x: .47, y: .84, w: .14, v: .26, n: 34 }], ['splash', { x: .74, y: .74, w: .2, v: .2, n: 20 }]]
  },
  bg_dawn: {}, bg_day: {}, bg_dusk: {}, bg_warm: {}
};
/* until a picture is ready, its slide shows a calm painted background */
const SPARE = { elastic: 'bg_warm', shrink: 'bg_warm', liquid: 'bg_warm', sink: 'bg_warm', planets: 'bg_dusk', aliens: 'bg_dusk', past: 'bg_dusk', dinosaur: 'bg_day', plans: 'bg_warm', start: 'bg_day', best: 'bg_dawn', party: 'hurray', pour: 'bg_warm' };
