'use strict';
/* ------------------------------------------------------------------
   scenes.js — how every painting moves. All coordinates are parts of the
   picture (0..1 from the left / from the top); rx, ry are parts of its height.
   move : region that sways   {x,y,rx,ry, dx,dy,rot,sx,sy, sp speed, ph phase, px,py pivot, flut cloth, hop}
   flow : water that streams  {x,y,rx,ry, dx,dy direction, sp}
   light: lamp or window      {x,y,r, i strength, blink, flick}
   fx   : particles           [kind, options]
   cam  : slow camera; side/far = how far the picture steps aside for the text card, tour = one walk along it
   still: the moment shown while the child is working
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
    cam: { far: .115, wide: .012, x: .72, z1: 1.06 },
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
  /* the camera walks along the endless arm to the cookie jar and comes back */
  elastic: {
    cam: { side: .001, x: .8, z1: 1.02, tour: [[0, 0], [1.7, 0], [4.6, .5], [6.8, .5], [9.6, 0]] },
    move: [{ x: .735, y: .5, rx: .3, ry: .46, rot: .016, sp: 1.3, px: .73, py: .95 }, { x: .44, y: .41, rx: .32, ry: .24, sx: .035, sy: .06, sp: 1.7 }, { x: .88, y: .6, rx: .2, ry: .14, sy: .16, sx: .06, dy: .01, sp: 2.6, px: .78, py: .54 }, { x: .51, y: .66, rx: .2, ry: .15, flut: .17, px: .65, py: .56 }, { x: .6, y: .07, rx: .15, ry: .15, rot: .045, sp: .9, px: .6, py: -.1 }, { x: .215, y: .09, rx: .15, ry: .1, dy: .012, rot: .03, sp: 2.8, px: .27, py: .1 }],
    light: [{ x: .6, y: .1, r: .22, i: .4, c: GOLD, flick: 1 }],
    fx: [['sparks', { x: .2, y: .1, r: .13, up: .08, n: 12 }]]
  },
  /* the camera flies away, so the boy really gets smaller */
  shrink: {
    still: 6, cam: { side: .012, x: .76, y: .74, z0: 2.05, z1: 1.012, d: 3.6 },
    move: [{ x: .73, y: .68, rx: .17, ry: .24, dy: .012, hop: 1, rot: .02, sp: 1.8, px: .73, py: .88 }, { x: .815, y: .69, rx: .1, ry: .09, flut: .17, px: .77, py: .63 }, { x: .635, y: .62, rx: .07, ry: .07, rot: .14, sp: 2.2, px: .68, py: .66 }, { x: .39, y: .48, rx: .13, ry: .1, rot: .09, sp: 2.4, px: .35, py: .57 }, { x: .34, y: .65, rx: .17, ry: .16, rot: .03, sp: 1.1, px: .26, py: .7 }],
    flow: [{ x: .74, y: .13, rx: .26, ry: .15, dx: .012, dy: -.045, sp: .4, wob: 3 }],
    light: [{ x: .49, y: .2, r: .07, i: .5, c: [1, .9, .8], sp: 1.6 }],
    fx: [['sparks', { x: .73, y: .64, r: .2, up: .07, n: 16 }]]
  },
  liquid: {
    cam: { far: .085, x: .66, z1: 1.045 },
    move: [{ x: .665, y: .22, rx: .3, ry: .25, rot: .024, dy: .009, sp: 1.2, px: .72, py: .42 }, { x: .73, y: .53, rx: .2, ry: .2, dx: .013, sp: 1.2, ph: 1.4 }, { x: .845, y: .17, rx: .14, ry: .18, rot: .11, sp: 2.2, px: .78, py: .33 }, { x: .5, y: .54, rx: .13, ry: .12, rot: .11, sp: 1.9, px: .57, py: .5 }, { x: .45, y: .35, rx: .2, ry: .13, flut: .16, px: .6, py: .38 }],
    flow: [{ x: .645, y: .69, rx: .17, ry: .15, dx: .008, dy: .045, sp: .55 }, { x: .745, y: .52, rx: .11, ry: .14, dx: -.008, dy: .04, sp: .5 }, { x: .6, y: .85, rx: .5, ry: .1, dx: .026, dy: .003, sp: .4, wob: 2 }],
    fx: [['bubbles', { x: .68, y: .78, w: .5, h: .66, n: 16 }], ['splash', { x: .63, y: .8, w: .1, v: .14, n: 16, c: '#d8f3f2' }]],
    poke: { c: ['#d8f3f2', '#9fd6d8', '#ffffff'] }
  },
  sink: {
    cam: { far: .235, x: .5, z1: 1.035 },
    move: [{ x: .47, y: .42, rx: .29, ry: .28, rot: .035, dy: .01, sp: 1.3, px: .5, py: .64 }, { x: .32, y: .46, rx: .12, ry: .12, rot: .13, sp: 2.1, px: .38, py: .47 }, { x: .605, y: .28, rx: .11, ry: .15, rot: .13, sp: 2.3, px: .57, py: .42 }, { x: .655, y: .6, rx: .14, ry: .15, rot: .06, dy: .008, sp: 2.7, px: .58, py: .66 }, { x: .855, y: .55, rx: .14, ry: .13, dy: .014, rot: .06, sp: 1.4 }],
    flow: [{ x: .695, y: .3, rx: .036, ry: .17, dx: 0, dy: .075, sp: 1.2 }, { x: .42, y: .73, rx: .2, ry: .13, dx: .05, dy: .04, sp: .6 }, { x: .78, y: .76, rx: .15, ry: .15, dx: -.035, dy: .045, sp: .6 }, { x: .635, y: .77, rx: .12, ry: .08, dx: .012, dy: .035, sp: .7 }],
    fx: [['bubbles', { x: .68, y: .62, w: .55, h: .55, n: 18 }], ['splash', { x: .685, y: .46, w: .035, v: .12, n: 18 }]],
    poke: { c: ['#d8f3f2', '#9fd6d8', '#ffffff'] }
  },
  planets: {
    cam: { far: .035, x: .7, z1: 1.045 },
    move: [{ x: .73, y: .5, rx: .55, ry: .5, dy: .018, rot: .02, sp: .8 }, { x: .53, y: .23, rx: .13, ry: .14, rot: .15, sp: 2.6, px: .57, py: .32 }, { x: .5, y: .37, rx: .24, ry: .14, flut: .16, px: .63, py: .43 }, { x: .135, y: .23, rx: .28, ry: .22, rot: .03, dy: .006, sp: .5 }, { x: .085, y: .46, rx: .1, ry: .1, dy: .012, sp: .7 }],
    flow: [{ x: .42, y: .79, rx: .36, ry: .15, dx: -.055, dy: .028, sp: .9, wob: 2 }],
    light: [{ x: .5, y: .73, r: .15, i: .5, c: GOLD, flick: 1 }, { x: .355, y: .57, r: .06, i: .9, blink: .9, c: [1, .9, .7] }, { x: .862, y: .095, r: .06, i: .9, blink: 1.1, c: [1, .9, .7] }, { x: .297, y: .04, r: .05, i: .9, blink: 1.4, c: [1, .9, .7] }, { x: .955, y: .75, r: .05, i: .9, blink: 1.2, c: [1, .9, .7] }],
    fx: [['comet'], ['sparks', { x: .36, y: .82, r: .13, up: -.05, n: 16 }]]
  },
  aliens: {
    cam: { far: .135, wide: .1, x: .6, z1: 1.03 },
    move: [{ x: .61, y: .38, rx: .3, ry: .38, rot: .018, dy: .008, hop: 1, sp: 1.6, px: .64, py: .88 }, { x: .48, y: .33, rx: .1, ry: .1, rot: .16, sp: 2.6, px: .52, py: .36 }, { x: .77, y: .26, rx: .1, ry: .1, rot: .16, sp: 2.6, ph: 1, px: .73, py: .3 }, { x: .51, y: .6, rx: .12, ry: .17, dy: .018, hop: 1, sp: 2 }, { x: .835, y: .54, rx: .12, ry: .2, rot: .045, sp: 1.7, px: .84, py: .76 }, { x: .935, y: .58, rx: .12, ry: .2, dy: .014, hop: 1, sp: 1.8, ph: 1 }, { x: .825, y: .8, rx: .11, ry: .13, dy: .02, hop: 1, sp: 2.3, ph: 2 }, { x: .45, y: .79, rx: .14, ry: .14, dy: .02, hop: 1, sp: 2.2, ph: .7 }],
    light: [{ x: .12, y: .15, r: .15, i: .22, c: [1, .9, .7], sp: .6 }, { x: .3, y: .23, r: .1, i: .2, c: [.9, .85, 1], sp: .8 }],
    fx: [['comet'], ['sparks', { x: .62, y: .34, r: .42, up: .06, n: 22 }]]
  },
  past: {
    cam: { far: .05, x: .66, z1: 1.05 },
    move: [{ x: .67, y: .55, rx: .56, ry: .52, dy: .014, rot: .016, sp: .9 }, { x: .8, y: .14, rx: .11, ry: .12, rot: .14, sp: 2.4, px: .77, py: .22 }, { x: .46, y: .28, rx: .24, ry: .14, flut: .17, px: .6, py: .3 }, { x: .19, y: .46, rx: .14, ry: .13, rot: .055, dy: .012, sp: .9 }, { x: .11, y: .22, rx: .1, ry: .11, rot: .09, dy: .014, sp: 1.1 }, { x: .215, y: .28, rx: .12, ry: .07, dy: .008, sp: .8 }],
    flow: [{ x: .27, y: .67, rx: .34, ry: .1, dx: -.05, dy: -.03, sp: .5 }, { x: .3, y: .08, rx: .4, ry: .07, dx: .045, dy: .004, sp: .4 }, { x: .93, y: .22, rx: .08, ry: .2, dx: .008, dy: -.045, sp: .4 }],
    light: [{ x: .2, y: .33, r: .32, i: .25, c: GOLD, sp: .8 }, { x: .875, y: .245, r: .07, i: 1, blink: 1, c: [1, .85, .6] }],
    fx: [['swirl', { x: .2, y: .33, r: .95, n: 36, sp: .1, sq: .75 }]]
  },
  dinosaur: {
    cam: { far: .215, wide: .165, x: .55, z1: 1.035 },
    move: [{ x: .39, y: .18, rx: .21, ry: .18, rot: .045, dy: .008, sp: 1, px: .5, py: .32 }, { x: .595, y: .28, rx: .17, ry: .26, rot: .028, dy: .01, sp: 1.6, px: .6, py: .5 }, { x: .7, y: .14, rx: .1, ry: .1, rot: .17, sp: 2.8, px: .66, py: .2 }, { x: .73, y: .28, rx: .16, ry: .1, flut: .17, px: .66, py: .27 }, { x: .72, y: .6, rx: .38, ry: .2, sy: .014, dy: .004, sp: 1 }, { x: .48, y: .83, rx: .13, ry: .11, dy: .012, rot: .04, sp: 1 }, { x: .9, y: .17, rx: .2, ry: .15, rot: .03, sp: .6, px: .97, py: .28 }, { x: .16, y: .78, rx: .22, ry: .14, rot: .03, sp: .7, px: .14, py: .94 }],
    flow: [{ x: .15, y: .14, rx: .16, ry: .13, dx: -.02, dy: -.03, sp: .35, wob: 3 }, { x: .27, y: .7, rx: .26, ry: .06, dx: .02, dy: 0, sp: .4, wob: 2 }],
    fx: [['leaves', { n: 8 }]]
  },
  /* the camera walks along the wall with all his plans and comes back */
  plans: {
    cam: { side: .012, x: .78, z1: 1.025, tour: [[0, 0], [1.9, 0], [5.4, .43], [8.2, .43], [11.4, 0]] },
    move: [{ x: .76, y: .36, rx: .2, ry: .2, rot: .025, sp: 1.2, px: .72, py: .55 }, { x: .55, y: .44, rx: .11, ry: .1, rot: .1, sp: 2, px: .62, py: .48 }, { x: .89, y: .78, rx: .11, ry: .1, rot: .1, sp: 1.8, px: .85, py: .74 }, { x: .87, y: .57, rx: .17, ry: .11, flut: .15, px: .78, py: .53 }, { x: .38, y: .85, rx: .2, ry: .1, sy: .035, sp: .7, px: .38, py: .93 }, { x: .21, y: .45, rx: .16, ry: .17, rot: .022, sp: 1, px: .21, py: .3 }, { x: .32, y: .16, rx: .16, ry: .13, rot: .03, sp: 1.2, ph: 1, px: .32, py: .05 }],
    light: [{ x: .08, y: .55, r: .26, i: .38, c: GOLD, flick: 1 }],
    fx: [['sparks', { x: .36, y: .3, r: .42, up: .05, n: 16 }]]
  },
  start: {
    cam: { far: .145, x: .55, z1: 1.05, tour: [[0, -.11], [.7, -.11], [2.9, 0]] },
    move: [{ x: .58, y: .5, rx: .42, ry: .47, dy: .016, hop: 1, rot: .012, sp: 2.6 }, { x: .43, y: .32, rx: .11, ry: .11, rot: .12, sp: 2.6, px: .47, py: .36 }, { x: .8, y: .35, rx: .24, ry: .14, flut: .16, px: .66, py: .34 }, { x: .765, y: .68, rx: .11, ry: .11, rot: .08, sp: 2.6, px: .7, py: .64 }, { x: .76, y: .14, rx: .08, ry: .11, rot: .06, sp: 1.6, px: .76, py: .04 }],
    light: [{ x: .757, y: .15, r: .13, i: .45, c: GOLD, flick: 1 }, { x: .9, y: .35, r: .22, i: .3, c: GOLD, sp: .9 }, { x: .155, y: .31, r: .32, i: .25, c: [1, .75, .45], sp: .6 }],
    fx: [['splash', { x: .8, y: .76, w: .16, v: .2, n: 26, c: '#ffffff' }], ['snow', { n: 24 }]]
  },
  best: {
    cam: { far: .065, wide: .01, x: .62, z1: 1.05 },
    move: [{ x: .6, y: .45, rx: .28, ry: .46, rot: .01, sp: 1.1, px: .6, py: .88 }, { x: .51, y: .2, rx: .1, ry: .13, dy: .014, rot: .05, sp: 2.4, px: .55, py: .34 }, { x: .92, y: .18, rx: .18, ry: .17, flut: .1, dy: .008, px: .74, py: .18, sp: 1.2 }, { x: .82, y: .18, rx: .15, ry: .15, dy: .008, sy: .04, sp: 2.1 }, { x: .82, y: .47, rx: .18, ry: .12, flut: .15, px: .68, py: .46 }],
    flow: [{ x: .2, y: .87, rx: .42, ry: .11, dx: .022, dy: 0, sp: .16, wob: .4 }, { x: .9, y: .74, rx: .17, ry: .06, dx: .02, dy: 0, sp: .16, wob: .4 }],
    light: [{ x: .258, y: .5, r: .2, i: .3, c: [1, .8, .5], sp: .7 }, { x: .258, y: .5, r: .6, i: .14, c: [1, .65, .55], sp: .5 }],
    fx: [['sparks', { x: .6, y: .32, r: .55, up: .06, n: 26 }]]
  },
  /* the camera shows all the friends and comes back to the boy */
  party: {
    cam: { far: .2, wide: .09, x: .6, z1: 1.03, tour: [[0, 0], [3.4, 0], [6.8, -.2], [10, -.2], [13.4, 0]] },
    move: [{ x: .55, y: .42, rx: .32, ry: .5, dy: .024, hop: 1, sp: 1.7 }, { x: .42, y: .28, rx: .1, ry: .11, rot: .15, sp: 3, px: .46, py: .34 }, { x: .65, y: .22, rx: .09, ry: .11, rot: .15, sp: 3, ph: 1, px: .62, py: .31 }, { x: .73, y: .17, rx: .17, ry: .17, rot: .045, sp: 1.2, px: .8, py: .34 }, { x: .71, y: .5, rx: .13, ry: .2, dy: .018, hop: 1, sp: 2.1, ph: 1 }, { x: .65, y: .78, rx: .11, ry: .14, dy: .018, hop: 1, sp: 2.3, ph: .5 }, { x: .845, y: .77, rx: .1, ry: .15, dy: .02, hop: 1, sp: 2.4, ph: 3 }, { x: .945, y: .79, rx: .11, ry: .15, dy: .018, hop: 1, sp: 2.2, ph: 1.8 }],
    light: [{ x: .262, y: .08, r: .16, i: .9, blink: 1.1, c: [1, .75, .5] }, { x: .432, y: .08, r: .11, i: .9, blink: 1.5, c: [.9, .65, 1] }, { x: .34, y: .21, r: .11, i: .9, blink: 1.3, c: [.6, .95, 1] }, { x: .89, y: .09, r: .13, i: .9, blink: .9, c: [1, .65, .7] }, { x: .143, y: .23, r: .08, i: .35, c: GOLD }, { x: .27, y: .6, r: .22, i: .3, c: GOLD, flick: 1 }],
    fx: [['snow', { n: 22 }], ['fireworks', { at: [[.52, .07], [.36, .1], [.62, .08]], r: .1 }], ['papers', { n: 26 }]],
    poke: { c: ['#d9a441', '#a14a5f', '#4c8f88', '#8a72ad', '#fff3dc'], n: 24, f: 1 }
  },
  pour: {
    cam: { far: .05, x: .6, z1: 1.04 },
    move: [{ x: .75, y: .22, rx: .26, ry: .24, rot: .022, dy: .005, sp: 1.1, px: .72, py: .46 }, { x: .9, y: .57, rx: .2, ry: .14, flut: .1, px: .8, py: .5 }, { x: .21, y: .07, rx: .14, ry: .14, rot: .04, sp: .8, px: .2, py: 0 }, { x: .24, y: .4, rx: .12, ry: .1, rot: .03, sp: .9, px: .245, py: .5 }],
    flow: [{ x: .603, y: .63, rx: .022, ry: .12, dx: 0, dy: .05, sp: 1.5 }, { x: .6, y: .8, rx: .05, ry: .06, dx: .004, dy: -.012, sp: 1.1, wob: 3 }],
    light: [{ x: .32, y: .3, r: .3, i: .16, c: [1, .88, .65], sp: .5 }],
    fx: [['splash', { x: .605, y: .735, w: .03, v: .1, n: 10, c: '#f6b13c' }]]
  },
  bg_dawn: {}, bg_day: {}, bg_dusk: {}, bg_warm: {}
};
/* a picture that is missing can borrow another one here: { name: 'other' } */
const SPARE = {};
