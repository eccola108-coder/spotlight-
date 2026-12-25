"""Task 4: the living room, cut open like a doll's house. python room.py preview <out.png> [view] | import build() from bake.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

X0, X1, Y0, Y1, H, TH = -4.2, 4.2, -2.6, 3.0, 3.7, .28        # inside of the room; the viewer looks along +y
BULBS = []                                                     # (x, y, z, colour 0..4, size): drawn by the page as twinkling lights
# places of the cat: x, y, z, turn (degrees), pose, height of the light probe; the last one is the middle of the room, for the jumps
SPOTS = dict(tree=(-2.36, .66, 0, -12, 'loaf', .3), chair=(2.835, -.23, .86, -14, 'sit', .5), box=(-1.004, -1.479, .30, 9, 'sit', .62), next=(1.80, 1.93, 0, -12, 'sit', .5), behind=(2.76, 1.13, 0, -46, 'sit', .55), front=(.15, .95, .06, 6, 'sit', .5), mid=(.6, -.6, 1.3, 0, 'sit', .4))
GRID = dict(x=-3.6, y=-2.2, d=.6, nx=13, ny=9, z=(.32, 1.0))      # light around the walking cat
GLOW = ['#ffb35c', '#ff6f5e', '#ffe2a0', '#7fd6a0', '#ffa24a']
KEY, KEYAT = (-6.0, -5.9, 7.9), (.2, .5, .5)                    # the main light, also in the page
FX, FY = .15, 2.12                                             # fireplace: middle, front

def bulbs(pts, n, size=.045, off=(0, 0, 0), phase=0):
    for i in range(n):
        p, _ = at(pts, (i+.5)/n); BULBS.append((p.x+off[0], p.y+off[1], p.z+off[2], (i+phase) % 5, size))

def build():
    reset(); BULBS.clear()
    honey = [M('#a9713f', '#d79e62', 'wood', .55, gloss=.35), M('#9c6638', '#cb9157', 'wood', .55, gloss=.35), M('#b17b48', '#dfab70', 'wood', .55, gloss=.35)]
    oak = M('#7d4f30', '#b07a4c', 'wood', .7, gloss=.25); dark = M('#5b3a28', '#86593b', 'wood', .8, gloss=.2); pale = M('#d8b98e', '#f1dcba', 'wood', .7, gloss=.2)
    paper = M('#3f6d5b', '#83aa92', 'wall', .62); cream = M('#e2d3b8', '#f6ecd9', 'clay', .5, gloss=.12); creamw = M('#e6dac2', '#f5ebd7', 'wood', .6, gloss=.15)
    snow = M('#dfe7f1', '#ffffff', 'clay', .6, sheen=.5); snow2 = M('#d3dfee', '#f8fbff', 'clay', .35, sheen=.5)
    berry = M('#8f2733', '#c0454f', 'felt', 1.5, sheen=.7); berryk = M('#8a1f2c', '#cf4a55', 'knit', 2.0, sheen=.6); whitek = M('#b8a98f', '#fbf3e4', 'knit', 2.0, sheen=.5); greenk = M('#23483a', '#4f8468', 'knit', 2.0, sheen=.5)
    pine = [M('#1d4a38', '#3f7a5b', 'felt', 2.2, sheen=.5), M('#235541', '#4b8a67', 'felt', 2.2, sheen=.5), M('#1a4334', '#376e52', 'felt', 2.2, sheen=.5)]
    gold = M('#b98a3c', '#e9c274', 'clay', 1, gloss=.8); white = M('#e9dfce', '#fffaf0', 'felt', 2, sheen=.4); mand = M('#d8722c', '#f2a052', 'clay', 3, gloss=.35); leaf = M('#3f7a4d', '#6aa56e', 'felt', 3)
    red_g = M('#a3222f', '#c8404a', 'clay', 1, gloss=.85); wht_g = M('#e6dccb', '#fff8ea', 'clay', 1, gloss=.75); grn_g = M('#2a6349', '#4d8f6b', 'clay', 1, gloss=.8); mnd_g = M('#dc7a2e', '#f3a358', 'clay', 1, gloss=.8)

    # ---------- floor, walls ----------
    n = 20; w = (X1-X0)/n
    with using(grp='S', isl='floor', cull='-z', w=1.15):
        for i in range(n):
            y = Y0-.02
            while y < Y1-.05:
                L = R.uniform(1.5, 2.9); L = L if Y1-(y+L) > .8 else Y1-y; o = box((w-.012, L-.012, .1), R.choice(honey), (X0+(i+.5)*w, y+L/2, -.05), bevel=.012, seg=1, grain=1); o['tint'] = R.uniform(.86, 1.08); y += L
    with using(grp='S', w=.15): box((X1-X0+.1, Y1-Y0+.1, .05), M('#3a261b', '#5b3f2d', 'wood', .8), (0, (Y0+Y1)/2+.05, -.115), bevel=0)
    with using(grp='S', w=.6): box((X1-X0+2*TH, .12, .2), oak, (0, Y0-.07, -.1), bevel=.03)
    with using(grp='S', isl='back', w=.95, cull='+y'):        # back wall around the window
        wx0, wx1, wz0, wz1 = 2.05, 3.6, 1.5, 3.05; y = Y1+TH/2
        for (a, b, c, d) in ((X0-TH, wx0, 1.12, H), (wx1, X1+TH, 1.12, H), (wx0, wx1, 1.12, wz0), (wx0, wx1, wz1, H)): o = box((b-a, TH, d-c), paper, ((a+b)/2, y, (c+d)/2), bevel=0); o['uvoff'] = 0
    with using(grp='S', isl='sideL', w=.8, cull='-x'): o = box((TH, Y1-Y0, H-1.12), paper, (X0-TH/2, (Y0+Y1)/2, (H+1.12)/2), bevel=0, grain=1); o['uvoff'] = 0
    with using(grp='S', isl='sideR', w=.8, cull='+x'): o = box((TH, Y1-Y0, H-1.12), paper, (X1+TH/2, (Y0+Y1)/2, (H+1.12)/2), bevel=0, grain=1); o['uvoff'] = 0
    with using(grp='S', isl='wains', w=.8, cull='+y'):                   # panelling below
        box((X1-X0+2*TH, TH, 1.14), creamw, (0, Y1+TH/2, .56), bevel=0, grain=2)
        for i in range(42): box((.188, .05, 1.0), creamw, (X0+.1+i*.2, Y1-.02, .55), bevel=.016, seg=1, grain=2)
    for sx, nm in ((-1, 'wL'), (1, 'wR')):
        with using(grp='S', isl=nm, w=.75, cull='-x' if sx < 0 else '+x'):
            x = (X1+TH/2)*sx; box((TH, Y1-Y0, 1.14), creamw, (x, (Y0+Y1)/2, .56), bevel=0, grain=2)
            for i in range(28): box((.05, .188, 1.0), creamw, ((X1-.02)*sx, Y0+.1+i*.2, .55), bevel=.016, seg=1, grain=2)
    with using(grp='S', w=.7):
        box((X1-X0, .13, .1), cream, (0, Y1-.05, 1.13), bevel=.03); box((X1-X0, .1, .17), cream, (0, Y1-.04, .085), bevel=.03); box((X1-X0+.1, .16, .14), cream, (0, Y1-.05, H-.08), bevel=.05)
        for sx in (-1, 1):
            box((.13, Y1-Y0, .1), cream, ((X1-.05)*sx, .2, 1.13), bevel=.03); box((.1, Y1-Y0, .17), cream, ((X1-.04)*sx, .2, .085), bevel=.03); box((.16, Y1-Y0, .14), cream, ((X1-.05)*sx, .2, H-.08), bevel=.05)
            box((TH+.08, .14, H+.06), oak, ((X1+TH/2)*sx, Y0-.06, H/2), bevel=.04, grain=2)                  # posts of the open front
        box((X1-X0+2*TH+.7, .26, .3), oak, (0, Y0-.02, H+.16), bevel=.07, grain=0)                             # front beam
    for sx in (-1, 1): snowcap(((X1+TH/2)*sx, Y0-.1, H), ((X1+TH/2)*sx, Y1+.2, H), TH+.1, .26, snow, seed=3+sx, n=40)
    snowcap((X0-TH, Y1+TH/2, H), (X1+TH, Y1+TH/2, H), TH+.1, .28, snow, seed=7, n=54); snowcap((X0-TH-.35, Y0-.02, H+.3), (X1+TH+.35, Y0-.02, H+.3), .3, .2, snow, seed=5, n=54, drip=.16)
    for i in range(17): h = R.uniform(.1, .26); lathe([(0, -h), (.012, -h*.7), (.028, 0), (0, .02)], M('#bcd3ea', '#f2f8ff', 'clay', 2, gloss=.8), (X0-.1+i*.53+R.uniform(-.1, .1), Y0-.16, H+.03), n=8)
    gp = []
    for i in range(4): a = X0+.1+i*2.05; gp += sag((a, Y0-.18, H+.05), (a+2.05, Y0-.18, H+.05), .3, 12)[(1 if i else 0):]
    tube(gp, .012, dark, 5); bulbs(gp, 24, .055, (0, 0, -.06))

    # ---------- window ----------
    cx, cz = (wx0+wx1)/2, (wz0+wz1)/2
    with using(grp='S', w=.8):
        for sx in (-1, 1): box((.13, .4, wz1-wz0+.2), cream, (cx+sx*(wx1-wx0+.06)/2, Y1+.08, cz), bevel=.03, grain=2)
        box((wx1-wx0+.3, .4, .13), cream, (cx, Y1+.08, wz1+.04), bevel=.03); box((wx1-wx0+.42, .5, .1), cream, (cx, Y1-.02, wz0-.04), bevel=.035)
        box((.06, .07, wz1-wz0), cream, (cx, Y1+.13, cz), bevel=.018, grain=2); box((wx1-wx0, .07, .06), cream, (cx, Y1+.13, cz+.08), bevel=.018)
    snowcap((wx0, Y1+.27, wz0), (wx1, Y1+.27, wz0), .22, .2, snow, seed=12)
    ck = M('#a4333c', '#c9525a', 'felt', 1.1, sheen=.5)                                                      # curtains
    tube([(wx0-.35, Y1-.16, wz1+.22), (wx1+.33, Y1-.16, wz1+.22)], .025, gold, 8)
    for sx in (-1, 1):
        ball(.055, gold, (cx+sx*1.13, Y1-.16, wz1+.22), n=12); P = []; xo = cx+sx*(wx1-wx0)/2
        for i in range(19):
            z = i/18; pinch = 1-.52*math.exp(-((z-.62)/.16)**2); row = []
            for j in range(33): u = j/32; q = xo+sx*.28-sx*u*.62*pinch; row.append((q, Y1-.17-.045*math.sin(u*math.pi*9)*(.5+.5*pinch)-.02*math.sin(z*5+u*7), wz1+.2-z*(wz1-wz0+.42)))
            P.append(row)
        o = grid_surface(P, ck, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .02
        torus(.17, .022, gold, (xo+sx*.1, Y1-.17, wz1+.2-.62*(wz1-wz0+.42)), (0, 0, 0), 20, 6, (1, .5, 1))
    lathe([(0, 0), (.11, 0), (.15, .2), (.16, .22), (.14, .22), (.12, .17), (0, .17)], M('#b5533a', '#dc8157', 'clay', 2), (wx0+.32, Y1-.08, wz0+.01), n=20)  # poinsettia
    for k, (c, r0, nn, zz) in enumerate(((leaf, .2, 7, .27), (M('#a8202e', '#d84351', 'felt', 3), .19, 7, .34), (M('#b32936', '#e25562', 'felt', 3), .12, 6, .37))):
        lv = Leaves(); [lv.add((wx0+.32, Y1-.08, wz0+zz), (math.cos(a), math.sin(a), .25), (0, 0, 1), r0, .05, .012, .35, 5, 6) for a in [6.283*(i+.4*k)/nn for i in range(nn)]]; lv.done(c)

    # ---------- fireplace ----------
    stone = M('#b9a48b', '#e0cfb6', 'clay', .8); br = [M('#a8604a', '#cc8468', 'clay', 1.6), M('#b46c52', '#d6937a', 'clay', 1.6), M('#9a5542', '#bd765c', 'clay', 1.6)]; mortar = M('#c9b69c', '#e6d8c0', 'clay', 1.2); soot = M('#2c211e', '#4b3a33', 'clay', 1)
    with using(grp='S', w=.8, cull='+y'):
        prism([(-1.12, 0), (-.62, 0), *[(-.62*math.cos(math.pi*q/16), .66+.53*math.sin(math.pi*q/16)) for q in range(17)], (.62, 0), (1.12, 0), (1.12, 1.62), (-1.12, 1.62)], Y1-FY, mortar, (FX, FY+.03, 0), bevel=0)
        box((1.9, .62, H-1.62), stone, (FX, Y1-.31, (H+1.62)/2), bevel=.05)
        box((2.75, 1.02, .16), oak, (FX, Y1-.45, 1.71), bevel=.05, seg=3); box((2.5, .92, .09), oak, (FX, Y1-.42, 1.6), bevel=.03)
        box((2.6, .72, .12), stone, (FX, FY-.2, .06), bevel=.04)
    with using(grp='S', w=.8):
        arc = lambda a, b: [(-a*math.cos(math.pi*q/16), .64+b*math.sin(math.pi*q/16)) for q in range(17)]
        prism(arc(.64, .56)+arc(.585, .505)[::-1], .78, soot, (FX, FY+.05, 0), bevel=0)                          # sooty vault
        box((1.24, .08, 1.2), soot, (FX, Y1-.1, .6), bevel=0); [box((.06, .8, 1.2), soot, (FX+sx*.62, Y1-.45, .6), bevel=0) for sx in (-1, 1)]; box((1.24, .8, .05), soot, (FX, Y1-.45, .13), bevel=0)
    with using(grp='V'):
        for i in range(7):                                                                                    # brick courses
            z = .24+i*.2; off = .14*(i % 2)
            for sx in (-1, 1):
                if z < 1.0:
                    for a, b in ((.66, .9-off*.6), (.92-off*.6, 1.12)): o = box((b-a-.02, .1, .172), R.choice(br), (FX+sx*(a+b)/2, FY, z), bevel=.022, seg=2); o['tint'] = R.uniform(.88, 1.1)
                else:
                    a = .62+.32*(z-1.0)
                    if z < 1.5: o = box((1.12-a-.02, .1, .172), R.choice(br), (FX+sx*(a+1.12)/2, FY, z), bevel=.022, seg=2); o['tint'] = R.uniform(.88, 1.1)
                if z < 1.5:
                    for k in range(2): o = box((.09, .3, .172), R.choice(br), (FX+sx*1.1, FY+.24+.33*k-off*.4+.04, z), bevel=.02, seg=1); o['tint'] = R.uniform(.88, 1.1)
        for i in range(11):                                                                                   # arch
            a = math.pi*(i+.5)/11; o = box((.165, .15, .3), R.choice(br), (FX+math.cos(a)*.76, FY-.02, .66+math.sin(a)*.68), (0, 90-math.degrees(a), 0), bevel=.024, seg=2, taper=.82, grain=2); o['tint'] = R.uniform(.92, 1.12)
        box((.17, .17, .36), stone, (FX, FY-.03, 1.37), bevel=.03, taper=.75)
        for sx in (-1, 1): prism([(0, 0), (.1, 0), (.17, .12), (.3, .2), (.3, .3), (0, .3)], .16, oak, (FX+sx*1.02+.08, FY+.05, 1.27), (0, 0, 90), bevel=.025)
        logs = M('#5f3f2b', '#a27750', 'wood', 1.6)
        for (x, y, z, a, b, L, r) in ((-.05, .33, .24, 4, 0, .86, .085), (.08, .2, .23, -9, 0, .8, .075), (0, .28, .37, 24, 6, .7, .075), (.02, .24, .4, -28, -8, .62, .06)):
            with G((FX+x, FY+y, z), (0, b, a)): cyl(r, L, logs, (-L/2, 0, 0), (0, 90, 0), n=12, r2=r*.9); [cyl(r*.8, .012, pale, (s*L/2-.004, 0, 0), (0, 90, 0), n=12, bevel=.004) for s in (-1, 1)]
        for x in (-.42, .42): tube([(FX+x, FY+.08, .16), (FX+x, FY+.08, .5)], .02, M('#3b3432', '#5c5350', 'clay', 1, gloss=.5), 8); ball(.042, gold, (FX+x, FY+.08, .53), n=12)
        # mantel: garland, candles, stockings, wreath
        g = sag((FX-1.36, FY-.03, 1.83), (FX, FY-.05, 1.83), .2, 14)+sag((FX, FY-.05, 1.83), (FX+1.36, FY-.03, 1.83), .2, 14)[1:]
        garland(g, .1, pine, 250, .17, .036); bulbs(g, 15, .042, (0, -.1, -.01))
        for i in range(13): p, _ = at(g, (i+.2)/13); a = R.uniform(0, 6); ball(.034, red_g, (p.x+.05*math.cos(a), p.y-.1, p.z+.05*math.sin(a)), n=10)
        for i in range(3): bow(M('#a3222f', '#cd4852', 'felt', 2.5, sheen=.6), (FX+(i-1)*1.33, FY-.13, 1.85), .62)
        for x, h, r in ((-1.08, .5, .075), (-.86, .34, .085), (1.02, .42, .08)):
            lathe([(0, 0), (.13, 0), (.14, .02), (.12, .035), (.05, .05), (.045, .1), (.095, .12), (.095, .135), (0, .135)], gold, (FX+x, Y1-.5, 1.79), n=20); lathe([(0, 0), (r, 0), (r, h-.02), (r*.85, h), (r*.4, h-.02), (0, h-.03)], M('#e8d9ba', '#fbf1da', 'clay', 2), (FX+x, Y1-.5, 1.91), n=18); tube([(FX+x, Y1-.5, 1.9+h), (FX+x, Y1-.5, 1.95+h)], .008, soot, 5)
            BULBS.append((FX+x, Y1-.5, 2.0+h, 9, .06))
        for x, m1, m2, m3 in ((-.98, berryk, whitek, 0), (.98, greenk, whitek, 1)):                           # stockings
            with G((FX+x, FY-.13, 1.42), (0, 0, 0), .92):
                P = []; S_ = [(0, .02, .125), (0, -.12, .13), (0, -.26, .128), (.01, -.4, .13), (.05, -.52, .142), (.13, -.6, .135), (.23, -.63, .118), (.31, -.635, .09), (.355, -.635, .035)]
                for k, (sx_, sz_, r) in enumerate(S_):
                    a = [0, 0, 0, 14, 42, 68, 84, 90, 90][k]*math.pi/180; ux, uz = math.cos(a), math.sin(a); P.append([(sx_+r*math.cos(t)*ux, r*.62*math.sin(t), sz_+r*math.cos(t)*uz) for t in [2*math.pi*j/18 for j in range(18)]])
                grid_surface(P, m1, False, True, smooth=180); lathe([(.1, -.07), (.142, -.075), (.16, -.04), (.16, .06), (.142, .095), (.1, .09), (.09, .04)], m2, (0, 0, .03), n=22, sc=(1, .68, 1), smooth=180); tube([(-.1+.045*math.cos(q), 0, .1+.07*math.sin(q)) for q in [math.pi*i/10 for i in range(11)]], .014, m2, 6)
        ring = [(FX+.42*math.cos(a), Y1-.68, 2.92+.42*math.sin(a)) for a in [6.2832*i/40 for i in range(41)]]
        garland(ring, .12, pine, 210, .18, .038); bow(M('#a3222f', '#cd4852', 'felt', 2.5, sheen=.6), (FX, Y1-.8, 2.5), 1.0)
        for i in range(9): a = 6.283*i/9+.3; ball(.045, (red_g, gold, wht_g)[i % 3], (FX+.42*math.cos(a), Y1-.79, 2.92+.42*math.sin(a)), n=12)
        bulbs(ring, 10, .036, (0, -.1, 0), 2)

    # ---------- chimney outside ----------
    with using(grp='V'):
        for i in range(6):
            for k in range(3): o = box((.36, .74, .2), R.choice(br), (FX-.38+k*.38, Y1-.05, H+.12+i*.215), bevel=.03); o['tint'] = R.uniform(.8, 1)
        box((1.34, .92, .13), stone, (FX, Y1-.05, H+1.42), bevel=.04); snowcap((FX-.62, Y1-.05, H+1.47), (FX+.62, Y1-.05, H+1.47), .84, .2, snow, seed=21)

    # ---------- the New Year tree ----------
    TX, TY = -2.72, 1.62
    lathe([(0, .04), (.34, .04), (.38, .3), (.4, .34), (.34, .34), (.3, .28), (0, .28)], M('#9c6238', '#c98d58', 'wood', 1.2), (TX, TY, 0), n=26); torus(.385, .022, gold, (TX, TY, .14), n=30, m=6); torus(.4, .022, gold, (TX, TY, .29), n=30, m=6)
    with using(grp='S', w=.8): cyl(.1, 1.3, dark, (TX, TY, .2), r2=.085, n=16)
    cyl(.3, .02, M('#5c4030', '#7c5b42', 'felt', 2), (TX, TY, .28))
    leaves = []; tiers = 15; Z = Vector((0, 0, 1))                                                             # first all the branches on paper: root, direction, length, width, thickness, droop, steps
    for k in range(tiers):
        u = k/(tiers-1); r = 1.26*(1-u)**.82+.13; z = 1.15+1.80*u**.96; n = int(15*(1-u)+6); dr = .34-.08*u
        for i in range(n):
            a = 6.2832*(i+.5*(k % 2)+R.uniform(-.12, .12))/n; d = Vector((math.cos(a), math.sin(a), .20+.5*u+.10*(i % 2))).normalized(); s = Vector((-math.sin(a), math.cos(a), 0)); c = Vector((TX, TY, z)); L = r*R.uniform(.94, 1.09)
            if d.y > 0: L = min(L, (Y1-.09-TY)/max(d.y, .01))
            if d.x < 0: L = min(L, (TX-X0-.06)/max(-d.x, .01))
            leaves.append((c, d, L, .115+.10*(1-u), .035, dr, 6, (k, i, u, a)))
            if u < .93:                                                                                        # side twigs
                for sg in (-1, 1):
                    for w_ in (.42, .66): leaves.append((c+d*(L*w_)-Z*(dr*L*w_*w_), (d*.75+s*sg*.75).normalized(), L*.36*(1.15-w_*.4), .06+.05*(1-u), .024, .3, 4, None))
    tip = lambda l, w_=1.0: l[0]+l[1]*(l[2]*w_)-Z*(l[5]*l[2]*w_*w_)
    hang = []; bm_ = [red_g, wht_g, gold, mnd_g]; main = [l for l in leaves if l[7] and math.sin(l[7][3]) < .5]
    for n, l in enumerate(main):                                                                               # every ornament hangs from the end of its own branch
        k, i, u, a = l[7]; e = tip(l); out = Vector((math.cos(a), math.sin(a), 0))
        if (i+2*k) % 3 == 0 and k < 14: s = R.uniform(.075, .10)*(1-.3*u); hang.append((e+out*.015-Z*(s*1.3+.028), s, l, len(hang)))
        elif (i+2*k) % 3 == 1 or k == 14: BULBS.append((*(e+out*.02+Z*.02), (i+k) % 5, .044))
    hang = [h for h in hang if h[0].z > 1.02 or math.hypot(h[0].x+2.36, h[0].y-.66) > .60]; A = [Leaves() for _ in pine]; near = lambda l: any(h[2] is not l and any((tip(l, w_)-h[0]).length < h[1]+.045 for w_ in (.35, .5, .65, .8, .9, 1)) for h in hang)
    for l in leaves:
        if near(l) and near((*l[:2], l[2]*.72, *l[3:])): continue
        L = l[2] if not near(l) else l[2]*.72; R.choice(A).add(l[0], l[1], (0, 0, 1), L, l[3], l[4], l[5]*(L/l[2]), l[6], 7 if l[7] else 6, .62)
    [a.done(m) for a, m in zip(A, pine)]
    for c, s, l, n in hang:
        m = bm_[n % 4]
        if n % 5 == 4: lathe([(0, -s*1.6), (s*.35, -s*1.05), (s*.9, -s*.25), (s*.95, s*.1), (s*.5, s*.7), (s*.2, s), (0, s)], m, c, n=16, smooth=180)
        else: ball(s, m, c, n=18)
        cyl(s*.26, s*.3, gold, (c.x, c.y, c.z+s*.9), n=10, bevel=.004)
    with G((TX, TY-.02, 3.2), (0, 0, 12)): star(.27, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), k=5)
    with using(grp='S', w=1.0):                                                                                # presents
        gift((.62, .52, .42), M('#a3303a', '#c4525a', 'felt', .9), M('#f0e4cc', '#fff8ea', 'felt', 2), (-3.62, .72, 0), 14); gift((.44, .44, .34), M('#ead9b8', '#f8edd6', 'wall', 1.6), M('#2f6a4e', '#4e8d6c', 'felt', 2), (-1.62, 2.3, 0), -18); gift((.4, .34, .26), M('#d97a34', '#f0a35f', 'felt', 1), M('#fff3dc', '#fffaf0', 'felt', 2), (-3.7, .1, 0), -20)

    # ---------- armchair ----------
    CX, CY, CR = 2.98, -.06, -14
    piping = M('#d9b98c', '#f3dcb2', 'felt', 3)
    with G((CX, CY, 0), (0, 0, CR)):
        with using(grp='S', w=1.35):
            soft((1.42, 1.22, .42), berry, (0, 0, .42), k=5, puff=.05, n=9); soft((1.06, 1.06, .3), berry, (0, -.1, .7), k=4.2, puff=.28, n=10, pipe=piping)
            soft((1.2, .34, 1.34), berry, (0, .5, 1.02), (-9, 0, 0), k=4.0, puff=.16, n=11)
            for sx in (-1, 1): soft((.3, 1.2, .66), berry, (sx*.67, -.02, .66), k=4, puff=.1, n=8); soft((.36, 1.24, .3), berry, (sx*.68, -.04, .97), k=3, puff=.06, n=8); soft((.24, .52, .84), berry, (sx*.6, .3, 1.24), (-9, 0, sx*-10), k=3.2, puff=.1, n=8)
        with using(grp='V'):
            for a in (-1, 1):
                for b in (-1, 1): lathe([(0, 0), (.045, 0), (.06, .06), (.05, .1), (.075, .22), (0, .22)], dark, (a*.55, b*.45, 0), n=14)
                for q, rr in ((1, .125), (.55, .07)): lathe([(0, 0), (rr*.5, .012), (rr, 0), (rr*.98, -.012), (0, -.012)], piping if q == 1 else M('#7a1e2a', '#a83a45', 'felt', 2), (a*.68, -.655, .97), (90, 0, 0), n=20)
            for x, z in ((-.24, 1.38), (0, 1.38), (.24, 1.38), (-.12, 1.14), (.12, 1.14)): ball(.035, piping, (x, .5-.19-(z-1.02)*-.16, z), (1, .55, 1), 12)
        with using(grp='S', w=1.35): soft((.5, .46, .17), M('#cdbb9c', '#fbf2e0', 'knit', 1.7, sheen=.5), (.27, .23, 1.1), (66, 12, -8), k=3, puff=.55, n=9, pipe=M('#a3303a', '#cf5560', 'felt', 3))
        bl = M('#c66a2c', '#f2a765', 'knit', 1.8, sheen=.5); P = []                                           # blanket over the arm
        for i in range(25):
            t = i/24; s = (t-.42)*1.62
            if abs(s) < .3: a = s/.3*1.45; x, z = .217*math.sin(a), .95+.218*math.cos(a)
            else: x, z = .216*(1 if s > 0 else -1)*(1+.05*math.sin(s*9)), .97-(abs(s)-.3)
            P.append([(-.68-x-(.02 if s > 0 else -.0), -.42+.56*j/12+.02*math.sin(j*1.9+t*5), z+.012*math.sin(j*1.4)) for j in range(13)])
        with using(grp='V'): o = grid_surface(P, bl, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .035; md.offset = 0; [tube([(P[-1][0][0], -.42+.56*j/14, P[-1][0][2]), (P[-1][0][0]-.01, -.42+.56*j/14+.01, P[-1][0][2]-.09)], .012, bl, 5) for j in range(15)]

    # ---------- the box of decorations ----------
    BX, BY, BR = -1.02, -1.38, 9; cb = M('#b98d5c', '#dbb585', 'card', 1.1); cb2 = M('#a87d4e', '#cba473', 'card', 1.1)
    with G((BX, BY, 0), (0, 0, BR)):
        with using(grp='S', w=1.5):
            W, D, Hb, t = 1.2, .95, .56, .035
            box((W, D, t), cb2, (0, 0, t/2+.005), bevel=.006, seg=1); [box((W, t, Hb), cb, (0, s*(D-t)/2, Hb/2), bevel=.01, seg=1) for s in (-1, 1)]; [box((t, D-2*t, Hb), cb, (s*(W-t)/2, 0, Hb/2), bevel=.01, seg=1) for s in (-1, 1)]
            for s in (-1, 1):
                with G((0, s*(D/2+.012), Hb-.004), (-103 if s < 0 else -40, 0, 0)): box((W-.03, .2 if s < 0 else .4, .024), cb2, (0, .1 if s < 0 else .2, 0), bevel=.008, seg=1)
                with G((s*W/2, 0, Hb-.005), (0, s*52, 0)): box((.42, D-.05, .024), cb2, (s*.21, 0, 0), bevel=.008, seg=1)
        with using(grp='V'):
            box((.13, .008, Hb*.6), M('#c9b48a', '#e9d9b4', 'card', 1), (0, -D/2-.003, Hb*.3), bevel=.002, seg=1); star(.13, M('#a3303a', '#c4525a', 'felt', 3), (.36, -D/2-.008, .19), depth=.08); star(.08, M('#2f6a4e', '#4e8d6c', 'felt', 3), (-.42, -D/2-.008, .235), (0, 20, 0), depth=.08); star(.06, M('#d97a34', '#f0a35f', 'felt', 3), (-.27, -D/2-.008, .12), (0, 5, 0), depth=.08)
            tissue = M('#e8dfd0', '#fffdf6', 'felt', 1.4)
            for i in range(26):                                                                                # crumpled tissue paper
                x, y = R.uniform(-.48, .48), R.uniform(-.36, .36); r = R.uniform(.09, .15); o = ball(r, tissue, (x, y, .16+R.uniform(0, .1)), (1, 1, .8), 10, (R.uniform(0, 360), R.uniform(0, 360), 0))
                for v in o.data.vertices: v.co *= 1+.3*mn.noise(v.co*14+Vector((i*3.1, 0, 0)))
            for x, y, r, m in ((.42, .28, .1, red_g), (-.45, -.3, .085, gold), (-.42, .3, .09, grn_g)): ball(r, m, (x, y, .33), n=18); cyl(r*.26, r*.3, gold, (x, y, .33+r*.9), n=10, bevel=.004)
    for x, y, r, m in ((-.12, -1.92, .11, red_g), (.12, -1.72, .085, mnd_g), (-1.98, -1.86, .095, wht_g)): ball(r, m, (x, y, r), n=20); cyl(r*.26, r*.3, gold, (x+r*.75, y-r*.25, r*1.5), (0, 40, -20), n=10, bevel=.004)

    # ---------- rug, side things ----------
    with using(grp='S', isl='rug', w=1.1, cull='-z'):
        cols = [whitek, berryk, whitek, whitek, greenk, whitek, berryk]; rx, ry = 1.9, 1.02
        P = [[((rx*q)*math.cos(a), (ry*q)*math.sin(a), .052) for q in (.001, .2, .4, .6)] for a in [6.2832*i/60 for i in range(60)]]; o = grid_surface(P, whitek, True, False); o.location = (FX+.05, .55, 0)
        for i, m in enumerate(cols):
            q = 1-.062*i; t = [[((rx*q+.066*math.cos(b))*math.cos(a), (ry*q+.066*math.cos(b))*math.sin(a), .03+.034*math.sin(b)) for b in [6.2832*j/8 for j in range(8)]] for a in [6.2832*k/72 for k in range(72)]]; o = grid_surface(t, m, True, True); o.location = (FX+.05, .55, 0)
    yarn = M('#c8602a', '#f0a05a', 'felt', 4, sheen=.6)                                                       # a ball of wool for the cat
    with G((1.32, -1.5, .17)):
        ball(.155, yarn, n=16)
        for k in range(16): ax = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); q = ax.to_track_quat('Z', 'Y'); h = R.uniform(-.07, .07); r = math.sqrt(.165**2-h*h); tube([q@Vector((r*math.cos(a), r*math.sin(a), h)) for a in [6.2832*i/18 for i in range(19)]], .016, yarn, 5, caps=False)
    tube([(1.3+.42*t+.05*math.sin(9*t), -1.62-.38*math.sin(3.2*t), .018) for t in [i/22 for i in range(23)]], .015, yarn, 5)
    # lamp in the right corner
    LX, LY = 3.82, 2.05
    lathe([(0, 0), (.24, 0), (.25, .03), (.2, .06), (.05, .09), (.035, .14), (.03, 1.95), (0, 1.95)], dark, (LX, LY, 0), n=22); lathe([(.36, 1.88), (.24, 2.36), (.225, 2.36), (.345, 1.88)], M('#efc98c', '#ffe6b8', 'felt', 1.2, emit=2.6, col='#ffb866'), (LX, LY, 0), n=30); torus(.36, .014, piping, (LX, LY, 1.88), n=30, m=6); torus(.24, .014, piping, (LX, LY, 2.36), n=30, m=6); BULBS.append((LX, LY, 2.1, 8, .3))
    # cabinet and shelves on the left
    with using(grp='S', w=.9):
        KX, KY = -3.86, -1.2; box((.56, 1.42, .66), M('#2f6350', '#4d8a70', 'wood', .8, gloss=.2), (KX, KY, .43), bevel=.03, grain=1); box((.64, 1.52, .07), oak, (KX+.01, KY, .79), bevel=.025)
        for sy in (-1, 1): box((.03, .62, .5), M('#397059', '#5b9a7e', 'wood', .8, gloss=.2), (KX+.285, KY+sy*.335, .43), bevel=.02, grain=1)
        for z in (1.72, 2.52): box((.34, 1.7, .06), oak, (X0+.17, -1.15, z), bevel=.02)
    for sy in (-1, 1):
        ball(.035, gold, (KX+.325, KY+sy*.08, .46), n=12)
        for sx in (-1, 1): lathe([(0, 0), (.035, 0), (.05, .1), (0, .1)], dark, (KX+sx*.2, KY+sy*.62, 0), n=10)
    for z in (1.72, 2.52):
        for y in (-1.8, -.5): prism([(0, 0), (.26, 0), (.26, -.04), (.04, -.24), (0, -.24)], .05, oak, (X0, y, z-.03), bevel=.012)
    y = -1.93; bc = ['#a3303a', '#2f6a4e', '#d97a34', '#e4d2ae', '#5d7f95', '#7c3b46', '#c9a04e']
    for i in range(13):
        w_, h_, d_ = R.uniform(.055, .1), R.uniform(.34, .52), R.uniform(.2, .25); c = bc[i % 7]; tl = 13 if i == 12 else 0
        with G((X0+.05+d_/2, y+w_/2, 1.75), (tl, 0, 0)): box((d_, w_, h_), M(c, mix(c, '#ffffff', .16), 'felt', 1.5), (0, 0, h_/2), bevel=.012); box((d_-.03, w_-.022, h_+.004), M('#e9dcc0', '#fbf3e0', 'card', 2), (-.012, 0, h_/2), bevel=.004, seg=1); [box((.004, w_+.002, .018), gold, (d_/2, 0, h_*q), bevel=.001, seg=1) for q in (.18, .82)]
        y += w_+.006
    with G((X0+.2, -.62, 1.75)):                                                                              # little snow globe on the shelf
        lathe([(0, 0), (.13, 0), (.14, .03), (.11, .08), (.1, .1), (0, .1)], oak, n=20); ball(.045, white, (0, 0, .15), n=12); ball(.03, white, (0, 0, .21), n=12); lathe([(.1, .1), (.118, .1), (.118, .115), (.1, .115)], gold, n=20)
    BULBS.append((X0+.2, -.62, 1.98, 7, .125))
    with G((X0+.19, -1.62, 2.55), (0, 0, 90)):                                                                # wooden train
        for i, c in enumerate(('#a3303a', '#2f6a4e', '#d97a34')):
            q = M(c, mix(c, '#ffffff', .18), 'wood', 2, gloss=.3); box((.3, .17, .1), q, (i*.37, 0, .11), bevel=.02)
            if i == 0: cyl(.075, .2, q, (-.12, 0, .2), (0, 90, 0), n=16); cyl(.03, .1, dark, (-.07, 0, .26), n=12, r2=.04); box((.12, .17, .16), q, (.09, 0, .22), bevel=.02); box((.17, .21, .03), dark, (.09, 0, .31), bevel=.01)
            else: [ball(.045, R.choice(bm_), (i*.37+k*.08-.08, 0, .2), n=12) for k in range(3)]
            for a in (-1, 1):
                for b in (-1, 1): cyl(.045, .03, pale, (i*.37+a*.09, b*.1-.015*b-(.015 if b < 0 else -.015)*0, .045), (90, 0, 0), n=14, bevel=.008)
    with G((X0+.19, -.55, 2.55)):                                                                             # plant pot
        lathe([(0, 0), (.09, 0), (.12, .17), (.13, .19), (.11, .19), (.1, .15), (0, .15)], cream, n=18); lv = Leaves(); [lv.add((0, 0, .15), (math.cos(a)*.7, math.sin(a)*.7, 1.0), (math.cos(a), math.sin(a), -.4), R.uniform(.22, .34), .045, .012, .5, 6, 6) for a in [i*2.4 for i in range(14)]]; lv.done(leaf)
    with G((KX, KY, .825)):                                                                                   # tangerines and a teddy lantern on the cabinet
        lathe([(0, 0), (.12, 0), (.14, .02), (.24, .12), (.25, .14), (.23, .14), (.13, .04), (0, .04)], M('#e4d8c2', '#fbf4e6', 'clay', 1.5, gloss=.5), (0, .38, 0), n=26)
        for x, y, z in ((-.09, .32, .12), (.08, .33, .12), (0, .47, .12), (-.02, .38, .23)): ball(.088, mand, (x, y, z), (1, 1, .88), 18); lv = Leaves(); lv.add((x, y, z+.075), (.7, -.4, .4), (0, 0, 1), .09, .028, .008, .3, 4, 6); lv.done(leaf)
        with G((.02, -.42, 0)):                                                                               # lantern
            box((.24, .24, .04), dark, (0, 0, .02), bevel=.01); [box((.022, .022, .32), dark, (a*.1, b*.1, .2), bevel=.005, seg=1) for a in (-1, 1) for b in (-1, 1)]; lathe([(0, .52), (.03, .5), (.06, .44), (.17, .37), (.17, .35), (0, .35)], dark, n=4, rot=(0, 0, 45)); torus(.05, .01, dark, (0, 0, .56), (90, 0, 0), 16, 5); cyl(.05, .13, white, (0, 0, .04), n=14); BULBS.append((KX+.02, KY-.42, 1.05, 9, .06))
    # clay pictures on the right wall
    for i, (y, z, a, b) in enumerate(((-1.55, 2.25, .62, .78), (-.72, 2.42, .62, .5), (-.72, 1.82, .62, .5), (.16, 2.2, .72, .86))):
        with G((X1-.03, y, z), (0, 0, -90)):
            c = ['#3f6f9a', '#d98e4e', '#2f6a4e', '#4a5f94'][i]; box((a, .05, b), oak, bevel=.02); box((a-.1, .02, b-.1), M(c, mix(c, '#ffffff', .2), 'clay', 1), (0, -.025, 0), bevel=0)
            if i in (0, 3): prism([(-a*.4, -b*.38), (a*.4, -b*.38), (a*.4, -b*.16), (a*.1, -b*.05), (-a*.15, -b*.14), (-a*.4, -b*.02)], .012, snow, (0, -.045, 0), bevel=.005); ball(.05, cream, (a*.2, -.04, b*.24), (1, .3, 1), 14); [prism([(-.075, 0), (.075, 0), (.03, .1), (.05, .1), (0, .22), (-.05, .1), (-.03, .1)], .015, pine[1], (x, -.06, -b*.2), bevel=.004) for x in (-a*.18, a*.08)]
            elif i == 1: [ball(.062, mand if k else red_g, (k*.13-.13, -.04, -.06+.03*(k % 2)), (1, .4, 1), 14) for k in range(3)]
            else: star(.13, gold, (0, -.045, 0), depth=.12)

    # ---------- snowy yard and the little town ----------
    N = 120; L = 24; P = []
    for i in range(N+1):
        row = []
        for j in range(N+1):
            a = 2*i/N-1; b = 2*j/N-1; x = math.copysign(abs(a)**1.6, a)*L; y = math.copysign(abs(b)**1.6, b)*L+2; dx = max(0, abs(x)-4.7); dy = max(0, (Y0-.25)-y, y-3.5); d = math.hypot(dx, dy); z = -.2+(mn.noise(Vector((x*.23, y*.23, 4)))*.75+mn.noise(Vector((x*.8, y*.8, 1)))*.16)*min(1, d/2.4)+.2*math.exp(-((d-.55)/.5)**2)*(1 if d > 0 else 0)+(.05*max(0, y-8) if y > 8 else 0); row.append((x, y, z if d > 0 else -.35))
        P.append(row)
    o = grid_surface(P, snow2, smooth=180); o['sheet'] = 1                                                             # an open sheet, it looks up
    for x, y, r in ((-4.75, -2.75, .55), (4.7, -2.7, .62), (-3.9, -3.15, .4), (3.7, -3.1, .34), (5.3, -1.4, .6), (-5.35, -1.0, .66)): o = ball(r, snow, (x, y, -.2), (1.35, 1, .75), 18); [setattr(v, 'co', v.co*(1+.22*mn.noise(v.co*3+Vector((x, y, 0))))) for v in o.data.vertices]
    def house(x, y, rz, w, d, h, wall, roof, s=1, k=0):
        wl = M(wall, mix(wall, '#ffffff', .16), 'wood', .8); win = M('#ffb65a', '#ffd58c', 'clay', 1, emit=3.2, col='#ffb65e')
        with G((x, y, -.25), (0, 0, rz), s):
            box((w, d, h), wl, (0, 0, h/2), bevel=.05); prism([(-w/2, 0), (w/2, 0), (0, w*.52)], d-.04, wl, (0, -d/2+.02, h-.02), bevel=.02)
            for sg in (-1, 1):
                a = math.degrees(math.atan2(.52, .5)); LL = math.hypot(w/2, w*.52)+.3
                with G((sg*(w/4+.05), 0, h+w*.26-.05), (0, sg*a, 0)): box((LL, d+.4, .1), M(roof, mix(roof, '#ffffff', .15), 'wood', 1), (0, 0, .04), bevel=.03); soft((LL*1.03, d+.52, .3), snow, (0, 0, .16), k=3.2, puff=.1, n=6, wr=.05, seed=k+sg)
            for sx in (-1, 1):
                for z in ([h*.42] if h < 2 else [h*.27, h*.7]): box((.42, .06, .52), win, (sx*w*.24, -d/2-.01, z), bevel=.01, seg=1); [box((q, .1, r_), cream, (sx*w*.24+ox, -d/2-.03, z+oz), bevel=.012, seg=1) for q, r_, ox, oz in ((.54, .07, 0, .29), (.54, .07, 0, -.29), (.07, .6, -.24, 0), (.07, .6, .24, 0), (.035, .52, 0, 0), (.42, .035, 0, .03))]; snowcap((sx*w*.24-.25, -d/2-.07, z-.26), (sx*w*.24+.25, -d/2-.07, z-.26), .1, .08, snow, over=.02, n=6, m=6)
            box((.5, .08, .95), M('#7a3a2c', '#a35a42', 'wood', 1), (0, -d/2-.02, .5), bevel=.03); box((.3, .4, .9), M('#a8604a', '#cc8468', 'clay', 1.6), (w*.27, d*.12, h+w*.5), bevel=.03); snowcap((w*.27-.15, d*.12, h+w*.5+.45), (w*.27+.15, d*.12, h+w*.5+.45), .42, .14, snow, over=.03, n=6)
            BULBS.append((x, y-d/2*s-.3, -.25+h*.45*s, 6, .9*s))
    house(-8.4, 7.5, 16, 3.0, 2.6, 2.5, '#c9824e', '#7a3a2c', 1.05, 1); house(-4.6, 11.0, 6, 2.6, 2.6, 2.9, '#a4474c', '#5b3a34', 1.1, 2); house(4.3, 11.5, -8, 2.9, 2.6, 2.7, '#3f7a63', '#6b3a2e', 1.1, 3); house(8.8, 7.2, -18, 3.1, 2.7, 2.4, '#d8b27c', '#8a4030', 1.05, 4); house(12.6, 12, -20, 3, 2.7, 2.8, '#a4474c', '#5b3a34', 1.15, 5); house(-12.8, 12.5, 18, 3, 2.7, 2.6, '#4d7f94', '#5b3a34', 1.15, 6)
    with G((-2.3, 17.5, 0), (0, 0, 4), .98):                                                                    # the clock tower in the square
        tw = M('#c08f63', '#ddb287', 'clay', .8); box((2.2, 2.2, 6.2), tw, (0, 0, 3), bevel=.08); [box((.26, .26, 6.4), cream, (a*1.08, b*1.08, 3.1), bevel=.05, grain=2) for a in (-1, 1) for b in (-1, 1)]; box((2.6, 2.6, .22), cream, (0, 0, 6.2), bevel=.07); box((2.3, 2.3, 2.1), tw, (0, 0, 7.3), bevel=.06); box((2.75, 2.75, .24), cream, (0, 0, 8.4), bevel=.08)
        lathe([(0, 0), (.86, 0), (.86, .08), (0, .08)], M('#ffe9bd', '#fff6de', 'clay', 1, emit=1.6, col='#ffe3ae'), (0, -1.16, 7.32), (90, 0, 0), n=40); torus(.9, .09, gold, (0, -1.22, 7.32), (90, 0, 0), 44, 8)
        for i in range(12): a = 6.2832*i/12; box((.05 if i % 3 else .08, .03, .12 if i % 3 else .2), dark, (.7*math.sin(a), -1.26, 7.32+.7*math.cos(a)), (0, 30*i, 0), bevel=.006, seg=1)
        for a, L_, w_ in ((10.25*30, .4, .09), (90, .6, .065)): r = math.radians(a); box((w_, .03, L_), dark, (L_*.42*math.sin(r), -1.28, 7.32+L_*.42*math.cos(r)), (0, a, 0), bevel=.012, seg=1)
        lathe([(0, 2.6), (.05, 2.4), (.5, 1.2), (1.2, .35), (1.75, 0), (1.7, -.08), (0, -.08)], M('#a4333c', '#c9525a', 'wood', 1), (0, 0, 8.55), n=4, rot=(0, 0, 45), smooth=20); lathe([(0, 2.5), (.09, 2.4), (.54, 1.22), (1.1, .5), (1.2, .38), (1.0, .4), (0, .4)], snow, (0, 0, 8.66), n=4, rot=(0, 0, 45), smooth=60); ball(.12, gold, (0, 0, 11.2), n=12)
        for z in (2.0, 4.2): box((.6, .08, .95), M('#ffb65a', '#ffd58c', 'clay', 1, emit=3.2, col='#ffb65e'), (0, -1.1, z), bevel=.02)
    BULBS.append((-2.2, 16.0, 7.2, 6, 1.6))
    for x, y in ((-6.2, 3.4), (6.3, 3.2), (-2.6, 8.4), (2.7, 8.6)):                                            # street lamps
        with G((x, y, -.2)): lathe([(0, 0), (.14, 0), (.13, .1), (.05, .2), (.04, 2.3), (.09, 2.36), (0, 2.38)], M('#2b3a3a', '#46595a', 'clay', 1, gloss=.4), n=12); lathe([(.09, 2.38), (.16, 2.74), (0, 2.74)], M('#ffd18a', '#ffe6b8', 'clay', 1, emit=5, col='#ffc067'), n=6); lathe([(0, 2.95), (.07, 2.86), (.21, 2.74), (0, 2.72)], M('#2b3a3a', '#46595a', 'clay', 1), n=6); ball(.13, snow, (0, 0, 2.9), (1, 1, .5), 10)
        BULBS.append((x, y, 2.38, 6, .7))

    # ---------- one snowy fir, far away: the page plants many copies of it ----------
    with G((0, 60, 0)):
        cyl(.11, .5, dark, (0, 0, -.1), r2=.08, n=8); A = [Leaves() for _ in pine]; sn = Leaves()
        for k in range(9):
            u = k/8; r = 1.0*(1-u)**.86+.17; z = .50+1.82*u; n = int(7*(1-u)+5)
            for i in range(n):
                a = 6.2832*(i+.5*(k % 2)+R.uniform(-.1, .1))/n; d = Vector((math.cos(a), math.sin(a), .1+.7*u)); L = r*R.uniform(.92, 1.06); c = Vector((0, 0, z)); w_ = .2+.1*(1-u); A[(i+k) % 3].add(c, d, (0, 0, 1), L, w_, .05, .52-.24*u, 4, 6, .7); sn.add(c+Vector((0, 0, .055)), d, (0, 0, 1), L*R.uniform(.72, .9), w_*.86, .05, .52-.24*u, 3, 6, .7)
        [a.done(m) for a, m in zip(A, pine)]; sn.done(snow); lathe([(.12, 2.3), (.08, 2.5), (0, 2.62)], snow, n=8, smooth=180)

    # ---------- light ----------
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: o = ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
            elif c == 9: ball(s*.55, M('#ffb35c', None, 'clay', 1, emit=60, col='#ff9d45'), (x, y, z), n=8)
    return BULBS

def light(which):
    """An evening at home. Every light is baked on its own and mixed later (MIX in pack.py):
    sky = blue dusk that comes in through the open front, moon = through the window, lamp = the floor lamp, town = street lamps and windows,
    fill = a breath of warm air, key = the main light with the soft shadows, fire = fireplace and candles, bulb = garlands"""
    q = M('#8a7a66', None, 'clay')                                                                             # walls are open at the back, here they are closed for the light
    for (a, b, c, d) in ((X0-TH, 2.05, 0, H), (3.6, X1+TH, 0, H), (2.05, 3.6, 0, 1.5), (2.05, 3.6, 3.05, H)): box((b-a, TH-.03, d-c), q, ((a+b)/2, Y1+TH/2+.012, (c+d)/2), bevel=0)
    for sx in (-1, 1): box((TH-.03, Y1-Y0, H), q, (sx*(X1+TH/2+.012), (Y0+Y1)/2, H/2), bevel=0)
    if which == 'sky': world('#2f4d92', 1.0); area((5.5, -7.5, 3.6), (0, .4, .9), (5, 4), 150, '#86a4f0')
    else: world('#000000', 0)
    if which == 'moon': sun((-.42, -1, -.60), 4.0, '#a9c2ff', 2.2)
    if which == 'lamp': lamp((3.82, 2.05, 2.12), 46, '#ffb066', .16); lamp((3.70, 1.88, 1.86), 16, '#ffb066', .10); lamp((3.6, 1.75, 2.75), 8, '#ffb066', .3)
    if which == 'town':
        for x, y in ((-6.2, 3.4), (6.3, 3.2), (-2.6, 8.4), (2.7, 8.6)): lamp((x, y-.1, 2.3), 75, '#ffb866', .2)
        area((-2.0, 9.5, 4.5), (-2.3, 16, 6), (3, 3), 460, '#ffc07c'); area((0, -3.3, 1.5), (0, -5.4, -.2), (7, .8), 80, '#ffae62')
    if which == 'fill': area((0, -3.2, 5.2), (0, 1.6, 1.2), (6, 1.5), 120, '#ffd9b0')
    if which == 'key': area(KEY, KEYAT, (1.9, 1.9), 900, '#ffe6c6')
    if which == 'fire':
        lamp((FX, FY+.2, .62), 62, '#ffffff', .2); lamp((FX, FY-.12, .5), 30, '#ffffff', .2)
        for x, y, z, c, s in BULBS:
            if c == 9: lamp((x, y, z+.05), 5.5, '#ffffff', .03)                                              # candles

if __name__ == '__main__':
    build()
    V = {'wide': ((.0, .6, 1.75), 0, 11, 16.5), 'tree': ((-2.55, .75, .75), -9, 9, 8), 'chair': ((2.7, 0, .95), -16, 13, 8), 'box': ((-1.02, -1.38, .6), 6, 20, 7.5), 'fire': ((.3, 1.2, 1.0), 9, 12, 9), 'town': ((0, 6, 3.5), 0, 6, 26)}
    [light(k) for k in ('key', 'fire', 'rest')]
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else ['wide']
    for n in names: t, y, p, d = V[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, p, d, samples=int(os.environ.get('SPP', 20)), res=(1080, 720))
