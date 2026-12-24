"""Five shadow-box scenes. Usage: python scenes.py <n> <out prefix> <size> <samples> <frames>
frames: 'both' = before and after stills, 'a-b/N' = animation frames a..b of N, or a number t in 0..1"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
N_, OUT, W, SPP, FR = int(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
s = reset(); setup(SPP, float(os.environ.get('EXPO', '.35')))
cream = M('#f1e6d3', .55, 'wood', bump=.06, var=.012, coat=.1)
oak = M('#c39a6d', .5, 'woodx', bump=.12, col2='#a97f55', coat=.15)
oakd = M('#8f6748', .55, 'woodx', bump=.12, col2='#77543a', coat=.1)
gold = M('#dcb468', .3, 'plain', metal=.9)
berryp = M('#a4545b', .5, 'paper', bump=.05, var=.02); honey = M('#deb25c', .55, 'paper', bump=.05, var=.02)
bluep = M('#6f95a3', .55, 'paper', bump=.05, var=.02); greenp = M('#7f9f7c', .55, 'paper', bump=.05, var=.02)
rose = M('#d99a90', .55, 'paper', bump=.05, var=.02); lilac = M('#9a86ae', .55, 'paper', bump=.05, var=.02); white = M('#f6f1e8', .6, 'paper', bump=.05, var=.008)
PAL = [berryp, honey, bluep, greenp, rose, lilac]
needle, needle2 = M('#6f9674', .75, 'plain'), M('#b4cbb0', .75, 'plain')
snow = M('#f4f5f8', .75, 'snow', bump=.4, var=.008, sss=.25)
CAMZ, CEN = 6.4, 5.0
D = 7

def room(wall, floor, panel=None, ceil='#efe5d8', ph=3.2):
    box((10.6, .2, 10.6), wall, (0, D+.1, 5), bevel=0)
    for x in (-5.2, 5.2): box((.4, D+.6, 10.6), wall, (x, D/2-.2, 5), bevel=0)
    box((10.6, D+.6, .3), M(ceil, .9, 'plaster', bump=.1, var=.01), (0, D/2-.2, 10.14), bevel=0)
    for i in range(9): box((1.19, D+.6, .3), floor, (-4.8+i*1.2, D/2-.2, -.15), bevel=.015)
    if panel:
        box((10, .1, ph), panel, (0, D-.02, ph/2), bevel=0); box((10, .22, .16), panel, (0, D-.08, ph+.06), bevel=.04); box((10, .2, .3), panel, (0, D-.08, .15), bevel=.04)
        for i in range(6): box((1.25, .08, ph-1.0), panel, (-4.15+i*1.66, D-.09, ph/2+.1), bevel=.035)

def pleated(r, mat, loc, k=26): # honeycomb ball
    return lathe([(0, -r)]+[(r*math.cos(a), r*math.sin(a)) for a in [(-80+i*10)*math.pi/180 for i in range(17)]]+[(0, r)], mat, loc, n=k*6, pleat=k, amp=.045, smooth=30)
def rosette(r, mat, mat2, loc, rot=(0, 0, 0), k=22):
    with G(loc, rot) as g:
        v = [(0, 0, 0)]; f = []
        for i in range(2*k): a = math.pi*i/k; v.append((r*math.cos(a), (.13 if i % 2 else -.13)*r, r*math.sin(a)))
        for i in range(2*k): f.append((0, 1+i, 1+(i+1) % (2*k)))
        o = obj(mesh(v, f), mat, smooth=0); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .012
        cyl(r*.26, .05, mat2, (0, -.14*r-.02, 0), (90, 0, 0))
    return g
def flake(r, mat, loc):
    with G(loc) as g:
        for i in range(6):
            with G((0, 0, 0), (0, i*60, 0)):
                box((.055*r*2, .05, r), mat, (0, 0, r/2), bevel=.01)
                for zz, ll in ((.45, .34), (.7, .26)):
                    for sg in (-1, 1): box((.045*r*2, .05, ll*r), mat, (sg*ll*r*.36, 0, zz*r+ll*r*.35), (0, sg*50, 0), bevel=.01)
    return g
def hang(p, l, thread=M('#cbb79b', .8, 'plain')): tube([p, (p[0], p[1], p[2]-l)], .009, thread, 2)

# ------------------------------------------------------------------ 1. decorations
def s1():
    room(M('#b9c4b4', .9, 'plaster', bump=.12, var=.012), M('#b98f66', .5, 'woody', bump=.12, col2='#9f774f', coat=.12), cream)
    tz = 3.1
    box((8.9, 3.7, .26), oak, (0, 2.9, tz-.13), bevel=.06)
    for x in (-4.0, 4.0):
        for y in (1.4, 4.4): box((.3, .3, tz-.2), oak, (x, y, tz/2-.1), bevel=.04)
    box((8.0, .16, .5), oak, (0, 1.4, tz-.5), bevel=.03)
    # stool, basket with paper rolls under the table
    lathe([(0, 0), (.85, 0), (1.05, 1.1), (1.1, 1.15), (1.0, 1.15), (.8, .1), (0, .1)], M('#c9a878', .7, 'wood', bump=.5, scale=2), (-2.3, 2.6, 0))
    for i in range(6): cyl(.15, 1.7, PAL[i % 6], (-2.3+.42*math.cos(i), 2.6+.4*math.sin(i), 1.1), (R.uniform(-9, 9), R.uniform(-9, 9), 0), bevel=.01)
    cyl(.95, .2, oakd, (2.2, 1.9, 1.8), bevel=.05)
    for a in range(3): cyl(.09, 1.8, oakd, (2.2+.6*math.cos(a*2.09+.5), 1.9+.6*math.sin(a*2.09+.5), .9), bevel=.02)
    # tools on the table
    with G((-3.2, 2.3, tz), (0, 0, 10)):
        for i in range(7): box((1.35, 1.0, .035), PAL[i % 6], (R.uniform(-.06, .06), R.uniform(-.06, .06), .02+i*.037), (0, 0, R.uniform(-7, 7)), bevel=.004)
    with G((-1.15, 1.75, tz+.05), (0, 0, -32), .85): # scissors
        blk = M('#a2525a', .35, 'plain', coat=.5); st = M('#c9ccd2', .22, 'plain', metal=1)
        for sg in (-1, 1):
            torus(.2, .055, blk, (sg*.24, -.55, .03), sc=(1, 1.3, .8)); box((.1, .5, .05), blk, (sg*.12, -.2, .03), (0, 0, sg*22), bevel=.02); box((.1, 1.15, .035), st, (-sg*.1, .5, .03), (0, 0, sg*10), bevel=.01)
        cyl(.05, .1, st, (0, .02, .05), bevel=.01)
    for i, (x, c) in enumerate(((1.75, berryp), (2.55, honey), (3.35, bluep))): # paint jars and brushes
        y = 2.5+.35*(i % 2)
        lathe([(0, 0), (.3, 0), (.33, .05), (.33, .5), (.29, .56), (.29, .62), (.25, .62), (.25, .45), (0, .45)], M('#f3eee6', .2, 'plain', coat=.8), (x, y, tz)); cyl(.26, .03, M(['#a4545b', '#deb25c', '#6f95a3'][i], .15, 'plain', coat=1), (x, y, tz+.5), bevel=0)
        cyl(.335, .2, c, (x, y, tz+.26), bevel=0)
        with G((x+.05, y, tz+.4), (0, 16-14*i, 0)): cyl(.03, 1.1, oak, (0, 0, .5), r2=.045, bevel=0); cyl(.05, .16, gold, (0, 0, 1.1), bevel=0)
    lathe([(0, 0), (.24, 0), (.26, .06), (.26, .62), (.1, .82), (.07, 1.02), (0, 1.02)], white, (.95, 3.6, tz)); cyl(.075, .16, berryp, (.95, 3.6, tz+1.08), bevel=.02) # glue
    for i in range(34): # paper snips
        box((R.uniform(.05, .13), R.uniform(.05, .1), .012), PAL[i % 6], (R.uniform(-2.2, 1.5), R.uniform(1.4, 2.6), tz+.012), (0, 0, R.uniform(0, 180)), bevel=0)
    a, b = sag((-5, 5.6, 9.2), (5, 5.6, 9.2), 1.15), sag((-5, 3.4, 9.6), (5, 3.4, 9.6), 1.0)
    for p in (a, b): tube(p, .022, M('#cdb691', .85, 'plain'), 3)
    # --- the decorations appear
    for i in range(11):
        u = (i+.6)/11.2; q = at(a, u)
        with G(q, (0, 0, 0)) as g: prism([(-.4, 0), (.4, 0), (0, -.92)], .03, PAL[i % 6], (0, -.02, 0), bevel=.006)
        pop(g, .02+u*.42, .2)
    kinds = ['ball', 'star', 'flake', 'ros', 'ball', 'star', 'flake', 'ball', 'ros']
    for i, k in enumerate(kinds):
        u = (i+.7)/9.4; q = at(b, u); l = [.75, 1.45, .6, 1.25, 1.9, .7, 1.5, .85, 1.35][i]; m = PAL[(i*2+1+(i > 4)) % 6]
        with G(q) as g:
            hang((0, 0, 0), l)
            if k == 'ball': pleated(.5, m, (0, 0, -l-.48))
            if k == 'star': star(.56, honey if i == 1 else rose, (0, 0, -l-.5), depth=.3)
            if k == 'flake': flake(.5, white, (0, 0, -l-.48))
            if k == 'ros': rosette(.55, m, white, (0, 0, -l-.52))
        pop(g, .25+u*.5, .22)
    with G((0, 3.7, tz)) as g: # paper tree
        for i, r_ in enumerate((.92, .72, .5)): lathe([(0, .62), (r_, 0), (r_*.96, -.02), (0, .5)], greenp, (0, 0, .35+i*.46), n=26*6, pleat=26, amp=.06, smooth=20)
        cyl(.09, .4, oakd, (0, 0, .2)); star(.27, honey, (0, 0, 2.05), depth=.3)
    pop(g, .5, .25)
    with G((-.35, 1.75, tz)) as g: # paper chain
        for i in range(11):
            x = -.9+i*.235; torus(.17, .012, PAL[i % 6], (x+1.2, .12*math.sin(i*1.1), .17), (90 if i % 2 else 62, 0, 90 if i % 2 else 0), n=30, m=4, sc=(1, 1, 7))
    pop(g, .68, .22)
    with G((-3.3, 3.75, tz+.62)) as g: star(.72, berryp, (0, 0, 0), (-12, 0, 8), depth=.3)
    pop(g, .6, .22)
    area((-5, -9, 8.6), (0.5, 5, 4), (5, 5), 900, '#fff0dc'); area((7, -10, 6), (0, 3, 4), (5, 5), 260, '#dfe8f4'); lamp((0, 1.2, 9.3), 45, '#ffe2bb', .6); world('#e8e4de', .35)
    return dict(z=6.6)

# ------------------------------------------------------------------ 2. fireworks
def s2():
    k = sky('#d9a08c', '#5d5a86', '#262a4e', .55, .8, 9.5, .3)
    box((10.6, .2, 14), k, (0, D+.1, 5), bevel=0)
    for x in (-5.2, 5.2): box((.4, D+.6, 14), k, (x, D/2-.2, 5), bevel=0)
    for i in range(70):
        x, z = R.uniform(-4.9, 4.9), R.uniform(4.2, 9.9); ball(R.uniform(.012, .028), E('#fff2d8', R.uniform(1.5, 5)), (x, 6.9, z), n=8)
    ball(.42, E('#fbe6bd', 1.1), (-4.05, 6.7, 9.6), sc=(1, .3, 1))
    box((11, 6, .2), M('#3a4a6c', .1, 'snow', bump=.22, var=.01, scale=.8), (0, 4.6, .95), bevel=0)       # river
    stone = M('#c9b18b', .7, 'plaster', bump=.12, var=.02, scale=2); stone2 = M('#b89f7a', .7, 'plaster', bump=.12, var=.02, scale=2); roof = M('#5d6377', .6, 'wood', bump=.1)
    win = E('#ffcf86', 5)
    box((11, .7, .5), stone2, (0, 6.4, 1.2), bevel=.03)
    # Parliament
    box((4.6, .9, 1.7), stone, (.2, 6.2, 2.2), bevel=.03); prism([(-2.2, 0), (2.2, 0), (1.95, .55), (-1.95, .55)], .7, roof, (.2, 5.85, 3.05), bevel=.02)
    for i in range(12):
        x = -1.95+i*.39
        box((.07, .1, 1.95), stone2, (x, 5.72, 2.3), bevel=.01); cyl(.06, .3, stone2, (x, 5.72, 3.4), r2=.005, n=6, bevel=0)
        if i < 11:
            for z in (1.85, 2.5): box((.17, .05, .38), win, (x+.195, 5.74, z), bevel=.01)
    # Elizabeth Tower
    with G((3.35, 5.6, 1.2)):
        box((1.05, 1.05, 4.3), stone, (0, 0, 2.15), bevel=.03)
        for i in range(4): box((.07, .06, 3.9), stone2, (-.36+i*.24, -.54, 2.1), bevel=.01)
        for i in range(6):
            for x in (-.24, 0, .24): box((.09, .04, .3), win, (x, -.53, .7+i*.6), bevel=.005)
        box((1.3, 1.3, .16), stone2, (0, 0, 4.3), bevel=.03); box((1.24, 1.24, 1.2), stone, (0, 0, 4.95), bevel=.03)
        cyl(.5, .06, E('#fff0cc', 3.2), (0, -.63, 4.95), (90, 0, 0), bevel=0); torus(.52, .05, gold, (0, -.65, 4.95), (90, 0, 0))
        blk = M('#33303c', .5, 'plain'); box((.05, .03, .36), blk, (0, -.68, 5.1), bevel=0); box((.05, .03, .26), blk, (-.1, -.68, 4.89), (0, 60, 0), bevel=0)
        for i in range(12): box((.03, .03, .08), blk, (.41*math.sin(i*.5236), -.67, 4.95+.41*math.cos(i*.5236)), (0, i*30, 0), bevel=0)
        box((1.34, 1.34, .14), stone2, (0, 0, 5.62), bevel=.03); box((1.0, 1.0, .5), stone, (0, 0, 5.9), bevel=.02)
        for x in (-.3, -.1, .1, .3): box((.1, .04, .32), win, (x, -.5, 5.9), bevel=.01)
        cyl(.86, 1.25, roof, (0, 0, 6.75), (0, 0, 45), r2=.06, n=4, bevel=.02); cyl(.03, .5, gold, (0, 0, 7.5), r2=.005, bevel=0)
    # the big wheel
    with G((-3.25, 5.9, 3.55)):
        wm = M('#e9edf4', .35, 'plain', metal=.4); torus(1.75, .045, wm, rot=(90, 0, 0), n=90); torus(1.62, .025, wm, rot=(90, 0, 0), n=90)
        for i in range(18):
            a = i*math.pi/9; c, d = math.cos(a), math.sin(a); tube([(0, 0, 0), (1.65*c, 0, 1.65*d)], .008, wm, 2); ball(.1, E('#cfe3ff', 3), (1.86*c, -.02, 1.86*d), sc=(1, .8, 1.2), n=14)
        for sg in (-1, 1): tube([(0, -.05, 0), (sg*.85, -.1, -2.3)], .055, wm)
        cyl(.16, .3, wm, rot=(90, 0, 0))
    # near bank
    box((11, 2.7, 1.3), M('#7f8f6f', .9, 'felt', bump=.8, var=.05), (0, .5, .62), bevel=.12)
    fence = M('#7b5f4d', .7, 'wood', bump=.2)
    for i in range(12): box((.13, .07, 1.0), fence, (-4.9+i*.89, 1.55, 1.65), bevel=.02)
    for z in (1.55, 1.95): box((11, .05, .1), fence, (0, 1.5, z), bevel=.01)
    with G((-2.7, .35, 1.25)): # bonfire
        for i in range(9): a = i*.7; tube([(.75*math.cos(a), .5*math.sin(a), 0), (-.1*math.cos(a), -.1*math.sin(a), 1.15)], .075, M('#6b4a36', .85, 'wood', bump=.4))
        for i in range(12): ball(R.uniform(.08, .16), M('#8a8790', .85, 'plaster', bump=.4, scale=4), (1.0*math.cos(i*.52), .62*math.sin(i*.52), .04), sc=(1.2, 1, .75), n=12)
    for x, y, q, c in ((-2.7, .25, 2.3, '#ff9a4a'), (-2.95, .1, 1.6, '#ffb765'), (-2.42, .1, 1.7, '#ffb765'), (-2.7, -.05, 1.15, '#ffe0a0')): flame((x, y, 1.3), q*1.35, 7, 0, c)
    lamp((-2.7, -.6, 2.2), 85, '#ff9d55', .4)
    with G((1.15, .3, 1.25)): # bucket of rockets
        lathe([(0, 0), (.42, 0), (.56, .75), (.6, .78), (.52, .78), (.46, .6), (0, .6)], M('#8fa3ac', .35, 'plain', metal=.6), smooth=40)
        for i in range(5):
            with G((-.28+i*.14, .1*(i % 2)-.05, .5), (0, -16+i*8, 0)):
                cyl(.018, 1.2, oak, (0, 0, .4), bevel=0); cyl(.1, .55, PAL[i], (.03, 0, 1.05), bevel=.01); cyl(.13, .26, [honey, berryp, white, honey, berryp][i], (.03, 0, 1.44), r2=.005, bevel=0); torus(.1, .014, gold, (.03, 0, .85), n=20, m=6)
    # --- fireworks
    B = [(-1.35, 7.55, 1.75, '#ffc978', '#ffe9c0', .0), (1.55, 8.35, 1.35, '#f08f8a', '#ffd9cf', .16), (-3.3, 7.35, 1.1, '#8fd0cb', '#dff7f2', .3), (.75, 5.9, 1.15, '#bda2ea', '#efe4ff', .42), (3.4, 8.95, .95, '#ffd98f', '#fff1cf', .5), (-3.2, 9.0, .0, '#f6b08c', '#ffe6d6', .55)]
    for bx, bz, br, c, c2, t0 in B:
        if not br: continue
        m1, m2 = E(c, 0), E(c2, 0); trail = E(c, 0)
        tr = tube([(bx*.7, 5.0, 3.0), (bx*.88, 5.0, 3.0+(bz-3)*.55), (bx, 5.0, bz)], .03, trail, 3, taper=lambda u: .2+.8*u)
        ANIM.append(lambda t, m=trail, o=tr, t0=t0: (ek(m, 7*max(0, 1-abs((t-t0-.05)/.13))), hide(o, not (t > .004 and 0 < t-t0+.08 < .28))))
        with G((bx, 5.0, bz)) as g:
            n = 46 if br > 1.2 else 34
            for ring, k_ in ((1.0, n), (.6, n//2)):
                for i in range(k_):
                    y = 1-2*(i+.5)/k_; a = i*2.39996; q = math.sqrt(1-y*y); d = Vector((q*math.cos(a), y*.6, q*math.sin(a)))*br*ring
                    pts = [d*(.22+.78*j/8)-Vector((0, 0, .16*br*(j/8)**2)) for j in range(9)]
                    tube(pts, .016, m1, 2, taper=lambda u: .25+u); ball(.045 if ring == 1 else .034, m2, pts[-1], n=10)
        sc0 = g.scale.copy()
        def f(t, g=g, m1=m1, m2=m2, t0=t0):
            x = max(0, min(1, (t-t0-.12)/.34)); e = 1-(1-x)**3; hide(g, x <= 0); g.scale = [max(.02, e)]*3; q = 1-ease((x-.3)/.7)*.62 if x > 0 else 0; ek(m1, 4.2*q); ek(m2, 9*q)
        ANIM.append(f); l = lamp((bx, 3.6, bz), 0, c, .5); ANIM.append(lambda t, l=l, t0=t0, br=br: setattr(l.data, 'energy', 46*br*(ease((t-t0-.12)/.1)*(1-.5*ease((t-t0-.25)/.4)))))
    area((-5, -10, 12), (0, 3, 2), (6, 6), 330, '#a9b6e6'); area((3, -9, 4), (2, 5, 4), (4, 4), 260, '#ffd9ae'); world('#6a74a8', .35)
    return dict(z=8.8, c=5.72)

# ------------------------------------------------------------------ 3. decorate the house
def s3():
    k = sky('#f0c6a4', '#a79bbb', '#59648f', .75, 1, 9.6, .38)
    box((10.6, .2, 11), k, (0, D+.1, 5), bevel=0)
    for x in (-5.2, 5.2): box((.4, D+.6, 11), k, (x, D/2-.2, 5), bevel=0)
    box((11, D+.6, .3), k, (0, D/2-.2, 10.14), bevel=0)
    for i in range(6): ball(2.2+.5*(i % 2), M('#cdd3e6', .8, 'snow', bump=.2, var=.01), (-5+i*2.0, 6.9, .1), sc=(1.1, .25, .85)) # hills
    for i in range(9): fir(R.uniform(1.0, 1.7), .42, M('#7f93a0', .8, 'plain'), (-4.7+i*1.17, 6.2, 1.2), 900, trunk=False, w=.02)
    g_ = box((11, 7.6, 1.2), snow, (0, 3.2, .3), bevel=.1)
    for i in range(16): ball(R.uniform(.6, 1.3), snow, (R.uniform(-5, 5), R.uniform(2.2, 6), .72), sc=(1.5, 1.1, .28))
    x0, y0, z0 = .35, 3.2, .9; w, h = 5.6, 3.5; hw = w/2; top = z0+h; rise = 2.55
    wallm = M('#d8b89a', .65, 'woodx', bump=.16, var=.015, scale=.9); trim = cream; roofm = M('#7d5560', .6, 'woodx', bump=.12)
    box((w, 3, h), wallm, (x0, y0+1.5, z0+h/2), bevel=.03); prism([(-hw, 0), (hw, 0), (0, rise)], 2.9, wallm, (x0, y0+.05, top), bevel=.02)
    for i in range(11): box((w+.02, .06, .05), M('#c4a386', .7, 'plain'), (x0, y0-.01, z0+.3+i*.32), bevel=.01)
    for sx in (-1, 1): box((.24, .2, h), trim, (x0+sx*(hw-.06), y0-.04, z0+h/2), bevel=.03)
    ang = math.degrees(math.atan2(rise, hw)); LL = math.hypot(rise, hw)+.95
    for sx in (-1, 1):
        with G((x0+sx*(hw/2+.16), y0+1.35, top+rise/2-.02), (0, sx*ang, 0)), G((-sx*.06, 0, 0)):
            box((LL, 3.7, .2), roofm, (0, 0, .12), bevel=.03); box((LL, .16, .34), trim, (0, -1.86, .08), bevel=.03)
            sn = box((LL-.02, 3.76, .34), snow, (0, 0, .36), bevel=.15, seg=5)
            for i in range(13): ball(R.uniform(.16, .27), snow, (-LL/2+.15+i*(LL-.3)/12, -1.82, .33), sc=(1.4, .6, .75))
    cyl(.46, .14, trim, (x0, y0-.6, top+rise+.08), (90, 0, 0), bevel=.04); star(.27, gold, (x0, y0-.68, top+rise+.08), depth=.2); ball(.46, snow, (x0, y0-.45, top+rise+.5), sc=(1.0, .5, .36))
    box((.7, .7, 1.5), M('#a4545b', .7, 'wood', bump=.2), (x0+1.75, y0+1.4, top+1.9), bevel=.03); box((.86, .86, .2), trim, (x0+1.75, y0+1.4, top+2.65), bevel=.03); box((.8, .8, .2), snow, (x0+1.75, y0+1.4, top+2.83), bevel=.09)
    wm = E('#ffb75e', 0); wm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lin('#4a5468'); glow(wm, .55, .2, 1.7)
    def window(cx, cz, ww, hh):
        box((ww+.26, .16, hh+.26), trim, (cx, y0-.06, cz), bevel=.03); box((ww, .1, hh), wm, (cx, y0-.11, cz), bevel=0)
        box((.07, .08, hh), trim, (cx, y0-.17, cz), bevel=.01); box((ww, .08, .07), trim, (cx, y0-.17, cz+.05), bevel=.01); box((ww+.44, .34, .1), trim, (cx, y0-.2, cz-hh/2-.16), bevel=.03); ball(.2, snow, (cx, y0-.24, cz-hh/2-.09), sc=(3.4*ww/1.05, .8, .4))
    window(x0-1.85, z0+1.75, 1.05, 1.35); window(x0+1.85, z0+1.75, 1.05, 1.35)
    torus(.52, .1, trim, (x0, y0-.06, top+.95), (90, 0, 0)); cyl(.5, .06, wm, (x0, y0-.03, top+.95), (90, 0, 0), bevel=0); box((1, .06, .06), trim, (x0, y0-.1, top+.95), bevel=.01); box((.06, .06, 1), trim, (x0, y0-.1, top+.95), bevel=.01)
    box((1.55, .2, 2.55), trim, (x0, y0-.06, z0+1.27), bevel=.04); box((1.2, .14, 2.3), M('#5f7f86', .5, 'wood', bump=.1, coat=.2), (x0, y0-.14, z0+1.15), bevel=.03)
    for sx in (-1, 1): box((.42, .06, .8), M('#547279', .5, 'wood', bump=.1), (x0+sx*.27, y0-.22, z0+.62), bevel=.02)
    ball(.065, gold, (x0+.45, y0-.28, z0+1.1)); box((2.0, .9, .2), M('#cfc4b8', .8, 'plaster'), (x0, y0-.55, z0+.06), bevel=.05); box((1.7, .4, .1), snow, (x0, y0-.75, z0+.16), bevel=.05)
    for i in range(6): ball(.3, M('#b9aea6', .8, 'plaster', bump=.3, scale=3), (x0+.25*math.sin(i*1.3), 2.2-i*.45, .9), sc=(1.6, .7, .18))   # path
    fir(5.6, 1.5, needle, (-3.65, 2.3, .85), 13000, M('#eef2f0', .7, 'plain'), .24, w=.02); fir(3.2, .95, needle, (4.15, 1.6, .85), 7500, M('#eef2f0', .7, 'plain'), .24, w=.017)
    for x in (-4.6, -3.7, -2.8, -1.9, 2.6, 3.5, 4.4): prism([(-.13, 0), (.13, 0), (.13, .8), (0, .98), (-.13, .8)], .08, trim, (x, .5, .85), bevel=.015); ball(.12, snow, (x, .54, 1.82), sc=(1.2, .8, .6))
    for a, b in ((-4.9, -1.7), (2.4, 4.9)): box((b-a, .06, .12), trim, ((a+b)/2, .58, 1.2), bevel=.01); box((b-a, .06, .12), trim, ((a+b)/2, .58, 1.55), bevel=.01)
    # --- decorating
    cols = ['#ffd07a', '#f08d80', '#ffe7ba', '#8fcfc6', '#f3b48c']
    eps = .34; A = (x0-hw-.5, y0-.62, top-.52); C_ = (x0, y0-.62, top+rise-.03); B_ = (x0+hw+.5, y0-.62, top-.52)
    pts = [Vector(A).lerp(Vector(C_), i/12) for i in range(13)]+[Vector(C_).lerp(Vector(B_), i/12) for i in range(1, 13)]
    wire = tube(pts, .018, M('#4d6350', .7, 'plain'), 2); pop(wire, 0, .01)
    for i in range(27):
        u = (i+.5)/27; q = at(pts, u); m = E(cols[i % 5], 0); o = ball(.1, m, (q.x, q.y-.03, q.z-.13), sc=(1, 1, 1.35), n=16); pop(o, u*.42, .1); glow(m, u*.42+.04, .08, 5)
    dg = [(x0-.88, y0-.24, z0+.1), (x0-.9, y0-.26, z0+1.4), (x0-.85, y0-.28, z0+2.45), (x0-.4, y0-.3, z0+2.72), (x0+.4, y0-.3, z0+2.72), (x0+.85, y0-.28, z0+2.45), (x0+.9, y0-.26, z0+1.4), (x0+.88, y0-.24, z0+.1)]
    with G() as g:
        garland(dg, .2, needle, 4200, .014, needle2, .2)
        for i in range(17): q = at(dg, (i+.5)/17); ball(.065, E(cols[i % 5], 4), (q.x, q.y-.17, q.z), n=12)
        bow(berryp, (x0, y0-.55, z0+2.75), 1.0)
    ANIM.append(lambda t, g=g: hide(g, t < .4))
    with G((x0, y0-.3, z0+1.6)) as g:
        garland([(.3*math.cos(a*math.pi/14), 0, .3*math.sin(a*math.pi/14)) for a in range(29)], .13, needle, 1500, .01, needle2, .2); bow(berryp, (0, -.14, -.28), .6)
    pop(g, .5, .2)
    for sx in (-1, 1):
        with G((x0+sx*1.85, y0-.36, z0+1.0)) as g:
            p = [(-.7+1.4*i/10, 0, .02*math.sin(i)) for i in range(11)]; garland(p, .16, needle, 1200, .012, needle2, .2); [ball(.05, E(cols[i], 4), (-.55+i*.28, -.14, .03), n=10) for i in range(5)]
        pop(g, .52+.06*sx, .2)
    for (tx, ty, h_, r_, n, t0) in ((-3.65, 2.3, 5.6, 1.5, 40, .45), (4.15, 1.6, 3.2, .95, 22, .55)):
        for k_ in range(n):
            u = (k_+.4)/n; a = k_*2.39996; rr = r_*(1-u)**.9+.02
            if math.sin(a) > .35: continue
            m = E(cols[k_ % 5], 0); o = ball(.075 if r_ > 1 else .06, m, (tx+rr*math.cos(a), ty+rr*math.sin(a), .85+h_*(.1+.9*u)), n=12); pop(o, t0+.3*(1-u), .1); glow(m, t0+.3*(1-u), .1, 5)
        m = E('#ffd98c', 0); o = star(.34 if r_ > 1 else .24, m, (tx, ty, .85+h_*1.02), depth=.25); pop(o, t0+.32, .18); glow(m, t0+.32, .15, 2.6)
    l = lamp((x0, y0-1.2, z0+1.7), 0, '#ffbe74', .5); dim(l, .5, .25, 60); l = lamp((x0, 1.6, top+1.2), 0, '#ffd09a', .6); dim(l, .1, .4, 55); l = lamp((-3.4, .4, 3.4), 0, '#ffcf9a', .5); dim(l, .5, .3, 38)
    area((-7, -10, 12), (0, 3, 3), (7, 7), 560, '#cdd3ea'); area((8, -8, 6), (0, 3, 3), (5, 5), 120, '#ffd2ac'); world('#aeb4d2', .4)
    return dict(z=5.6)

# ------------------------------------------------------------------ 4. festive meal
def s4():
    room(M('#dbc5ac', .9, 'plaster', bump=.12, var=.012), M('#a87c58', .5, 'woody', bump=.12, col2='#8f6748', coat=.12), cream, ph=4.4)
    # window with autumn light
    with G((0, D-.05, 7.4)):
        box((3.9, .16, 3.6), cream, bevel=.04); box((3.4, .1, 3.1), sky('#f3cfa0', '#e9d3bd', '#b9c3d2', 1.3, 5.8, 9.2, .4), (0, -.06, 0), bevel=0)
        for i, (x, z, r_, c) in enumerate(((-1.25, -.35, .62, '#c98f45'), (-.35, -.62, .5, '#b5653f'), (.5, -.2, .7, '#d0a052'), (1.35, -.55, .55, '#a8583f'))):
            box((.07, .04, 1.4), oakd, (x, -.13, z-.9), bevel=.01); Q = []
            for j in range(1500):
                a = R.uniform(0, 6.2832); q = r_*math.sqrt(R.random())*(1+.08*math.sin(5*a)); v = Vector((x+q*math.cos(a), -.15+R.uniform(-.03, .02), z+q*math.sin(a))); Q.append((v, v+Vector((R.uniform(-.09, .09), 0, R.uniform(-.09, .09)))))
            needles(Q, M(c, .9, 'plain'), .03, M(['#dcae62', '#cf8152', '#e3bf77', '#c57a52'][i], .9, 'plain'), .4)
        box((3.4, .05, .35), M('#a9a56f', .9, 'felt', bump=.6), (0, -.13, -1.4), bevel=0)
        for x in (-.0,): box((.1, .12, 3.2), cream, (x, -.12, 0), bevel=.02)
        for z in (-.5, .55): box((3.5, .12, .1), cream, (0, -.12, z), bevel=.02)
        box((4.3, .5, .16), cream, (0, -.2, -1.85), bevel=.04)
        cu = M('#a65d52', .85, 'felt', bump=.25, var=.02, sheen=.4)
        for sx in (-1, 1):
            v = []; f = []
            for i in range(41):
                for j in range(9): u = i/40; q = j/8; pin = .55+.45*abs(q-.42)**.8*1.3; v.append((sx*(2.75-u*1.35*pin), -.35-.09*math.sin(u*30)*(1-.4*(abs(q-.42) < .1)), 1.95-q*4.3))
            for i in range(40):
                for j in range(8): f.append((i*9+j, i*9+j+1, (i+1)*9+j+1, (i+1)*9+j))
            obj(mesh(v, f), cu, smooth=180).modifiers.new('s', 'SOLIDIFY').thickness = .04
        cyl(.06, 6.2, gold, (0, -.4, 2.0), (0, 90, 0)); [ball(.13, gold, (x, -.4, 2.0)) for x in (-3.15, 3.15)]
    for sx in (-1, 1): # wall lamps
        ball(.3, E('#ffd9a0', 4), (sx*3.9, D-.5, 7.3), sc=(1, 1, 1.2)); cyl(.05, .5, gold, (sx*3.9, D-.3, 6.85)); lamp((sx*3.9, D-1.2, 7.3), 16, '#ffcf95', .3)
    # chairs behind the table
    for x in (-2.7, 0, 2.7):
        for sx in (-1, 1): box((.16, .16, 3.4), oakd, (x+sx*.72, 5.6, 4.0), bevel=.04)
        for z in (4.3, 4.9, 5.5): box((1.4, .1, .3), oakd, (x, 5.6, z), bevel=.04)
    tz = 3.4; linen = M('#f3ebdc', .85, 'felt', bump=.12, var=.01, sheen=.2)
    box((9.0, 4.4, .16), linen, (0, 2.9, tz-.08), bevel=.06)
    v = []; f = [] # cloth skirt
    for i in range(181):
        x = -4.5+i*.05
        for j in range(7): q = j/6; v.append((x, .7-.02-.13*q*math.sin(i*.42)-.08*q, tz-.05-q*1.5-.05*q*math.sin(i*.21)))
    for i in range(180):
        for j in range(6): f.append((i*7+j, i*7+j+1, (i+1)*7+j+1, (i+1)*7+j))
    obj(mesh(v, f), linen, smooth=180); box((8.6, .08, .9), linen, (0, .9, tz-.6), bevel=0)
    ribbon([(-4.52+i*.0502, .55-.115*math.sin(i*.42), tz-1.33-.045*math.sin(i*.21)) for i in range(181)], .12, berryp, .01)
    for x in (-3.8, 3.8): box((.3, .3, 3.2), oakd, (x, 2.8, 1.6), bevel=.04)
    runner = M('#a4545b', .85, 'felt', bump=.2, var=.02, sheen=.3); box((8.95, 1.25, .03), runner, (0, 2.95, tz+.012), bevel=.01)
    china = M('#f7f2ea', .18, 'plain', coat=.8); silver = M('#cfd2d8', .2, 'plain', metal=1); glass = M('#f2f6f8', .05, 'plain', coat=1); glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .13; juice = M('#a63d47', .12, 'plain', coat=1, sss=.2)
    def plate(x, y, r=.68):
        lathe([(0, .03), (r*.62, .03), (r*.7, .06), (r, .13), (r*1.01, .15), (r*.98, .16), (r*.68, .085), (r*.6, .06), (0, .06)], china, (x, y, tz)); torus(r*.93, .012, gold, (x, y, tz+.15), n=50, m=6)
    def cutlery(x, y):
        box((.05, .75, .025), silver, (x-.88, y, tz+.02), bevel=.01); [box((.018, .26, .02), silver, (x-.88+k*.035, y+.45, tz+.02), bevel=.004) for k in (-1, 0, 1)]
        box((.05, .5, .025), silver, (x+.86, y-.16, tz+.02), bevel=.01); box((.09, .5, .02), silver, (x+.86, y+.3, tz+.02), bevel=.01)
    def cup(x, y): return lathe([(0, .02), (.2, .02), (.235, .06), (.255, .62), (0, .62)], juice, (x, y, tz)), lathe([(.2, 0), (.245, .05), (.285, .86), (.27, .86), (.24, .1)], glass, (x, y, tz), smooth=60)
    for x in (-2.9, 0, 2.9): plate(x, 1.45); cutlery(x, 1.45); cup(x+1.12, 2.1)
    for x in (-2.7, 2.7): plate(x, 4.45, .55)
    lathe([(0, .05), (1.1, .05), (1.2, .1), (1.45, .17), (1.47, .2), (1.4, .21), (1.15, .13), (0, .1)], china, (0, 3.15, tz), sc=(1.12, .72, 1)); torus(1.38, .014, gold, (0, 3.15, tz+.2), n=60, m=6, sc=(1.12, .72, 1))
    # candles, lit at the end
    for x in (-1.95, 1.95):
        lathe([(0, 0), (.32, 0), (.33, .05), (.1, .12), (.06, .3), (.1, .5), (.06, .6), (.17, .75), (.17, .8), (0, .8)], gold, (x, 3.5, tz)); cyl(.085, 1.25, M('#efe3cd', .5, 'clay', sss=.3, bump=.05), (x, 3.5, tz+1.4), bevel=.02)
        with G((x, 3.5, tz+2.03)) as g: _, m, _l = flame((0, 0, 0), .95, 0, 0)
        pop(g, .74, .14); glow(m, .74, .14, 16); l = lamp((x, 3.2, tz+2.3), 0, '#ffb46a', .15); dim(l, .74, .2, 28)
    # --- food
    skin = M('#c0773a', .32, 'crust', bump=.22, col2='#8f4a20', coat=.55, sss=.15, var=.05)
    with G((0, 3.15, tz+.14)) as g:
        def blob(parts, mat, vs=.05):
            bpy.ops.object.select_all(action='DESELECT'); vsx = []; fs = []
            for (p, r_, sc, rot) in parts:
                me = _tmp(r_); mt = Matrix.LocRotScale(Vector(p), Euler([math.radians(a) for a in rot]), Vector(sc)); me.transform(mt); o_ = len(vsx); vsx += [tuple(q.co) for q in me.vertices]; fs += [tuple(o_+i for i in pl.vertices) for pl in me.polygons]
            o = obj(mesh(vsx, fs), mat, smooth=180); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vs; m.use_smooth_shade = True; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .6; m.iterations = 9; return o
        def _tmp(r_): return lib._bm(lambda b: bmesh.ops.create_uvsphere(b, u_segments=28, v_segments=16, radius=r_))
        blob([((0, 0, .72), .8, (1.12, .86, .84), (0, 0, 0)), ((-.18, 0, .98), .62, (1.1, .84, .62), (0, 0, 0)), ((.62, -.42, .56), .36, (1.45, .82, .9), (0, -28, 22)), ((.62, .42, .56), .36, (1.45, .82, .9), (0, -28, -22)), ((1.08, -.55, .82), .17, (1.9, .8, .8), (0, -34, 22)), ((1.08, .55, .82), .17, (1.9, .8, .8), (0, -34, -22)),
              ((-.35, -.68, .7), .24, (1.7, .55, .85), (0, 24, 12)), ((-.02, -.76, .5), .17, (1.7, .6, .8), (0, -30, 0))], skin)
        for y in (-.62, .62): # paper frills
            with G((1.42, y*1.05, 1.06), (0, 56, 22 if y < 0 else -22)): cyl(.1, .22, white, bevel=.02); torus(.1, .05, white, (0, 0, .1), n=20, m=8)
        for i in range(26): # herbs, oranges, berries around
            a = i*.2417; r_ = 1.28+.08*math.sin(i*3); x, y = r_*math.cos(a)*1.02, r_*.64*math.sin(a)
            if i % 4 == 0: ball(.17, M('#e0964a', .45, 'felt', bump=.15), (x, y, .13), n=18)
            elif i % 4 == 2: [ball(.065, M('#a63a45', .25, 'plain', coat=.6), (x+.08*math.cos(k), y+.08*math.sin(k), .12+.03*k), n=12) for k in range(4)]
            else: garland([(x-.2, y, .08), (x+.2, y+.05, .14)], .13, M('#5f7f4f', .7, 'plain'), 130, .022)
    pop(g, .05, .26, drop=2.6)
    with G((-3.0, 2.95, tz)) as g: # pumpkin pie
        lathe([(0, 0), (.7, 0), (.88, .24), (.8, .24), (.66, .06), (0, .06)], M('#8fa7ad', .3, 'plain', coat=.6)); cyl(.78, .2, M('#c9793a', .5, 'crust', bump=.08, col2='#b5672e', coat=.2, var=.02), (0, 0, .16), bevel=.03)
        cr = M('#d7a062', .6, 'crust', bump=.2, col2='#b87c42')
        for i in range(26): a = i*.2417; ball(.115, cr, (.82*math.cos(a), .82*math.sin(a), .27), sc=(1.1, 1.1, .7), n=14)
        lathe([(0, .3), (.1, .26), (.2, .14), (.26, .04), (.24, 0), (0, 0)], M('#fbf5ea', .5, 'plain', sss=.3), (0, 0, .25), n=60, pleat=7, amp=.16, smooth=60)
    pop(g, .22, .24, drop=1.8)
    with G((3.05, 2.95, tz)) as g: # corn
        lathe([(0, .03), (.75, .03), (.95, .2), (.98, .24), (.9, .24), (.7, .09), (0, .09)], M('#7f9f7c', .3, 'plain', coat=.6), sc=(1, .75, 1)); cm = M('#e6bb4f', .35, 'plain', coat=.4, sss=.2)
        for q, (x, y, z, ro) in enumerate(((-.12, -.2, .3, 8), (.05, .2, .3, -6), (0, 0, .55, 14))):
            with G((x, y, z), (0, 90, ro)):
                for i in range(15):
                    for j in range(11): u = i/14; r_ = .19*(1-max(0, u-.6)**2*2.6); a = j*.5712+(i % 2)*.28; ball(.052, cm, (r_*math.cos(a), r_*math.sin(a), -.6+u*1.2), n=8, sc=(1, 1, .95))
    pop(g, .34, .24, drop=1.8)
    with G((-3.55, 4.35, tz)) as g: # cranberry sauce -> behind the pie
        lathe([(0, 0), (.24, 0), (.26, .06), (.52, .4), (.5, .44), (.46, .42), (.2, .1), (0, .1)], china)
        for i in range(34): a = i*2.4; q = .42*math.sqrt((i % 17)/17); ball(.09, M('#a2323f', .2, 'plain', coat=.8), (q*math.cos(a), q*math.sin(a), .38+.12*(i//17)*(1-q)), n=12)
    pop(g, .46, .2, drop=1.4)
    with G((1.35, 4.5, tz)) as g: # rolls
        lathe([(0, 0), (.6, 0), (.74, .3), (.7, .32), (.58, .06), (0, .06)], M('#b98f5c', .8, 'wood', bump=.6, scale=2.5), sc=(1.1, .8, 1))
        for i in range(7): ball(.25, M('#cf9250', .45, 'crust', bump=.12, col2='#b57436', coat=.25), ((-.42, 0, .42, -.22, .22, 0, .1)[i], (.1, .15, .1, -.18, -.18, 0, -.05)[i], (.34, .34, .34, .36, .36, .6, .58)[i]), sc=(1, .85, .75), n=20)
    pop(g, .52, .2, drop=1.4)
    for i, (x, y, k_) in enumerate(((-1.2, 4.6, .8), (3.9, 4.3, 1.0), (.1, 5.0, .55))): # pumpkins
        with G((x, y, tz)) as g:
            lathe([(0, .06)]+[(.46*k_*math.cos(a)**.8, .34*k_+.34*k_*math.sin(a)) for a in [(-80+j*16)*math.pi/180 for j in range(11)]]+[(0, .6*k_)], M('#d08a45', .5, 'clay', bump=.08, col2='#c07838', coat=.2), n=90, pleat=9, amp=.07, smooth=180); cyl(.05*k_, .22*k_, M('#6f7a4a', .8, 'wood'), (0, 0, .7*k_), (10, 0, 0), r2=.035*k_)
        pop(g, .58+.05*i, .18, drop=1.2)
    area((-5, -9, 9.0), (0.5, 4, 3.5), (5, 5), 720, '#ffeed8'); area((7, -9, 8), (0, 3, 4), (5, 5), 150, '#e6e6ee'); lamp((0, 1.0, 9.2), 40, '#ffdcae', .6); world('#e8dccd', .3)
    return dict(z=8.6)

# ------------------------------------------------------------------ 5. exchange gifts
def s5():
    room(M('#9db0a6', .9, 'plaster', bump=.12, var=.012), M('#b08660', .5, 'woody', bump=.12, col2='#96704c', coat=.12), M('#8ba197', .7, 'wood', bump=.05, var=.01), ph=3.4)
    br = M('#b98d78', .85, 'plaster', bump=.4, scale=3, var=.04)
    box((3.5, 1.0, 4.0), cream, (0, 6.5, 2.0), bevel=.05); box((2.2, .9, 2.5), M('#5a4540', .95, 'plaster', bump=.5, scale=2), (0, 6.2, 1.25), bevel=.02)
    for i in range(6):
        for sx in (-1, 1): box((.3, .16, .36), br, (sx*1.12, 5.95, .22+i*.42), bevel=.03)
    for i in range(6): box((.36, .16, .3), br, (-.95+i*.38, 5.95, 2.62), bevel=.03)
    box((4.1, 1.3, .2), oak, (0, 6.35, 4.08), bevel=.05); box((3.4, 1.1, .16), br, (0, 5.7, .08), bevel=.04)
    for i, x in enumerate((-.4, .1, .45)): cyl(.12, 1.1, M('#6b4a36', .9, 'wood', bump=.5), (x, 5.72, .32+.06*i), (90, 0, 70+i*25))
    for x, k_, c in ((-.35, 2.0, '#ff9c50'), (.05, 2.7, '#ff9c50'), (.42, 1.8, '#ffb765'), (.05, 1.4, '#ffe2a6')): flame((x, 5.68-(k_ < 1.5)*.1, .36), k_, 9, 0, c)
    lamp((0, 5.2, 1.1), 55, '#ff9f58', .35)
    garland(sag((-1.95, 5.75, 4.15), (0, 5.75, 4.15), .28, 14)+sag((0, 5.75, 4.15), (1.95, 5.75, 4.15), .28, 14)[1:], .22, needle, 4200, .014, needle2, .16)
    cols = ['#ffd07a', '#f08d80', '#ffe7ba', '#8fcfc6', '#f3b48c']; gp = sag((-1.95, 5.55, 4.1), (0, 5.55, 4.1), .28, 14)+sag((0, 5.55, 4.1), (1.95, 5.55, 4.1), .28, 14)[1:]
    for i in range(14): q = at(gp, (i+.5)/14); ball(.06, E(cols[i % 5], 4.5), q, n=12)
    for i, x in enumerate((-1.45, 1.45)): # stockings
        m = [berryp, bluep][i]; k_ = M(['#a4545b', '#6f95a3'][i], .9, 'felt', bump=.5, sheen=.4)
        with G((x, 5.68, 3.62)): box((.42, .16, .9), k_, (0, 0, -.35), bevel=.08); box((.68, .2, .36), k_, (.15, -.01, -.78), bevel=.09); box((.5, .22, .24), white, (0, 0, .1), bevel=.07)
    for x in (-1.5, 1.5): candle((x, 6.2, 4.18), .75, .13, light=9)
    torus(.72, .17, gold, (0, 6.75, 6.3), (90, 0, 0)); cyl(.66, .05, M('#dfe7ea', .06, 'plain', metal=1), (0, 6.82, 6.3), (90, 0, 0), bevel=0)
    garland([(.86*math.cos(a), 6.6, 6.3+.86*math.sin(a)) for a in [math.pi*(.1+i*.08) for i in range(11)]], .16, needle, 1500, .013, needle2, .2)
    # tree in the corner
    fir(6.6, 1.55, needle, (-3.55, 5.4, .25), 15000, needle2, .15, w=.021); cyl(.5, .6, M('#a9805a', .8, 'wood', bump=.5), (-3.55, 5.4, .3), r2=.6)
    for k_ in range(46):
        u = (k_+.4)/46; a = k_*2.39996; rr = 1.5*(1-u)**.9+.02
        if math.sin(a) > .3: continue
        p = (-3.55+rr*math.cos(a), 5.4+rr*math.sin(a), .25+6.6*(.1+.9*u))
        if k_ % 3: ball(.065, E(cols[k_ % 5], 4.5), p, n=12)
        else: ball(.17, [M('#a4545b', .2, 'plain', coat=.8), M('#deb25c', .25, 'plain', metal=.7), M('#e9e2d6', .2, 'plain', coat=.8)][k_ % 9//3], p)
    star(.36, E('#ffd98c', 2.4), (-3.55, 5.4, 7.05), depth=.25)
    # window right
    with G((3.55, D-.03, 6.6)):
        box((2.1, .16, 3.0), cream, bevel=.04); box((1.7, .1, 2.6), sky('#8d93b8', '#6b74a0', '#47507e', .8, 5.2, 8, .4), (0, -.06, 0), bevel=0); box((.08, .12, 2.7), cream, (0, -.12, 0), bevel=.02); box((1.8, .12, .08), cream, (0, -.12, .1), bevel=.02); box((2.4, .4, .14), cream, (0, -.16, -1.55), bevel=.04)
        for i in range(16): ball(.03, E('#ffffff', 1.5), (R.uniform(-.8, .8), -.13, R.uniform(-1.2, 1.2)), n=8)
    lathe([(0, 0), (4.0, 0), (4.05, .04), (4.0, .08), (0, .08)], M('#e4d3bb', .95, 'felt', bump=.7, sheen=.4), (0, 2.9, 0), sc=(1, .62, 1)); torus(3.7, .05, M('#a4545b', .95, 'felt', bump=.6), (0, 2.9, .06), n=80, sc=(1, .62, .6)); torus(3.35, .03, M('#6f95a3', .95, 'felt', bump=.6), (0, 2.9, .07), n=80, sc=(1, .62, .6))
    def chair(x, rz, col):
        c = M(col, .9, 'felt', bump=.3, sheen=.5, var=.02)
        with G((x, 3.0, 0), (0, 0, rz)):
            for a in (-1, 1):
                for b in (-1, 1): cyl(.09, .5, oakd, (a*.95, b*.75, .25), r2=.13)
            box((2.5, 2.1, .7), c, (0, 0, .85), bevel=.2, seg=5); box((1.7, 1.75, .45), c, (0, -.15, 1.35), bevel=.18, seg=5)
            box((2.4, .6, 2.9), c, (0, .85, 2.35), (-8, 0, 0), bevel=.28, seg=6)
            for a in (-1, 1): box((.5, 2.0, 1.25), c, (a*1.1, -.05, 1.35), bevel=.22, seg=5); cyl(.29, 2.05, c, (a*1.12, -.05, 1.98), (90, 0, 0), bevel=.1)
    def teddy(x, rz, col, col2, sc_):
        f_ = M(col, .95, 'felt', bump=.9, sheen=.8, var=.03, scale=.8); l_ = M(col2, .95, 'felt', bump=.7, sheen=.6); d_ = M('#3a2c2a', .15, 'plain', coat=1)
        with G((x, 2.8, 1.72), (0, 0, rz), 1.08) as g:
            ball(.62, f_, (0, .1, .62), sc=(1, .88, 1.08)); ball(.42, l_, (0, -.2, .62), sc=(1, .7, 1.1))
            with G((0, .02, 1.62)) as hd:
                ball(.56, f_, sc=(1.08, .95, .96)); ball(.27, l_, (0, -.45, -.12), sc=(1.1, .85, .85)); ball(.085, d_, (0, -.68, -.02), sc=(1.25, .8, .85))
                [tube([(sg*(.065-.065*math.cos(k*math.pi/12)), -.69+.025*(k/12)**2, -.16-.062*math.sin(k*math.pi/12)) for k in range(13)], .013, d_, 3) for sg in (-1, 1)]; tube([(0, -.7, -.08), (0, -.692, -.16)], .012, d_, 3)
                for a in (-1, 1): ball(.062, d_, (a*.22, -.47, .13), n=18); ball(.2, f_, (a*.43, .05, .43), sc=(1, .6, 1)); ball(.12, l_, (a*.43, -.06, .43), sc=(1, .5, 1))
            for a in (-1, 1):
                ball(.23, f_, (a*.62, -.3, .72), sc=(.85, 1.7, .85), rot=(-20, 0, a*-24)); ball(.27, f_, (a*.42, -.72, .2), sc=(.95, 1.5, .95), rot=(0, 0, a*14)); ball(.2, l_, (a*.52, -1.12, .24), sc=(1, .4, 1.05))
            torus(.42, .12, sc_, (0, .02, 1.16), n=40, sc=(1.08, 1, .8)); box((.24, .09, .6), sc_, (.28, -.5, .88), (8, 0, 8), bevel=.04)
        ANIM.append(lambda t, h=hd, k=(1 if x < 0 else -1): setattr(h, 'rotation_euler', Euler((math.radians(-7*math.sin(math.pi*ease(t/.55))+6*ease((t-.7)/.2)), 0, math.radians(k*5*ease(t/.2))))))
    chair(-2.75, 30, '#b98079'); chair(2.75, -30, '#7d97a5')
    teddy(-2.68, 30, '#b88a60', '#e6cba6', M('#7f9f7c', .95, 'felt', bump=.8, scale=.7)); teddy(2.68, -30, '#d9c3a5', '#f3e7d4', M('#a4545b', .95, 'felt', bump=.8, scale=.7))
    # --- the exchange
    A, B_ = Vector((-2.02, 1.42, 1.86)), Vector((2.02, 1.42, 1.86))
    for (p, q, hgt, m1, m2, r0, r1, sm, yy) in ((A, B_, 3.7, M('#a4545b', .5, 'paper', bump=.03, coat=.2), M('#f0dcae', .4, 'plain', sheen=.3), 30, -30, '#ffe0a0', .15), (B_, A, 1.7, M('#5f8a9a', .5, 'paper', bump=.03, coat=.2), M('#f6efe2', .4, 'plain', sheen=.3), -30, 30, '#ffe0a0', -.75)):
        g, l = gift((.86, .8, .6), m1, m2, p, (0, 0, r0)); lz = l.location.z
        def f(t, g=g, p=p, q=q, h_=hgt, r0=r0, r1=r1, yy=yy):
            x = ease((t-.06)/.52); g.location = p.lerp(q, x)+Vector((0, yy*math.sin(math.pi*x), h_*math.sin(math.pi*x))); g.rotation_euler = (0, math.radians((1 if r0 > 0 else -1)*14*math.sin(2*math.pi*x)), math.radians(r0+(r1-r0)*x))
        ANIM.append(f)
        def f2(t, l=l, lz=lz): x = ease((t-.68)/.2); l.location = (0, -.52*x, lz+.5*math.sin(math.pi*x)*(x < 1)-.46*x); l.rotation_euler = (math.radians(68*x), 0, 0)
        ANIM.append(f2)
        sm_ = E('#ffdf9a', 0)
        glow(sm_, .7, .2, 2.4); 
        with G(q+Vector((0, 0, .5))) as sg:
            star(.2, sm_, (0, 0, .26), (0, 10, 0), depth=.28); star(.13, sm_, (-.5, 0, .34), (0, -14, 0), depth=.28); star(.12, sm_, (.5, 0, .42), (0, 24, 0), depth=.28); star(.08, sm_, (.72, 0, .85), depth=.28); star(.08, sm_, (-.74, 0, .9), depth=.28)
        pop(sg, .74, .22); lt = lamp(q+Vector((0, -.1, 1.1)), 0, '#ffd48e', .2); dim(lt, .7, .2, 20)
    area((-5, -9, 9.0), (0.5, 4, 3.5), (5, 5), 760, '#ffedd6'); area((7, -9, 7), (0, 3, 3), (5, 5), 170, '#e2e8f2'); lamp((0, 1.0, 9.2), 40, '#ffdcae', .6); world('#dfe0dc', .28)
    return dict(z=6.2)

c = [s1, s2, s3, s4, s5][N_-1]()
camera((0, -25, c['z']), 9.86, 25, (0, c.get('c', 5.0)), (W, W))
if FR == 'both': L = [(0, 'before'), (1, 'after')]
elif '/' in FR:
    r, n = FR.split('/'); a, b = map(int, r.split('-')); L = [(i/(int(n)-1), f'f{i:02d}') for i in range(a, b+1)]
else: L = [(float(FR), 't')]
for t, nm in L: pose(t); shoot(f'{OUT}_{nm}.png')
