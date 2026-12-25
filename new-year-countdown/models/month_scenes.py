"""The twelve tiny scenes in the windows of the house (task 3), one for every month.
python month_scenes.py preview <out> [names] | python month_scenes.py make <out.npz>
Origin = middle of the niche floor at its front third; x within +-.43, y -.16..+.28, z 0..+.88; every scene looks to -y and has its own piece of ground."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from window_toys import *
import window_toys, town
rough = town.rough; sin, cos, pi = math.sin, math.cos, math.pi
F = lambda a, b=None, s=2: M(a, b, 'felt', s, sheen=.5)

def pal():
    p = window_toys.pal(); p.snow = M('#dfe7f1', '#ffffff', 'clay', 1, sheen=.5); p.pine = [F('#1d4a38', '#3f7a5b', 2.2), F('#235541', '#4b8a67', 2.2), F('#1a4334', '#376e52', 2.2)]
    p.grass = F('#5f8a45', '#93b868'); p.leaf = F('#3d7440', '#6da35c'); p.sand = M('#d9b57c', '#f3dcae', 'clay', 1.5); p.earth = F('#7a5a3c', '#a68057'); p.bark = M('#6a4630', '#99704e', 'wood', 1.6); p.sun = M('#efab35', '#ffd977', 'clay', 1, gloss=.4, emit=.35, col='#ffc650'); p.yel = F('#dba02f', '#f6cf6b')
    p.pink = F('#e39aa6', '#f9ced4'); p.rose = F('#cf6d80', '#eb9fab'); p.petal = F('#e9e6dc', '#ffffff'); p.water = M('#4f8bab', '#8fc3d8', 'clay', 1, gloss=.9); p.orange = F('#c8642a', '#ec9a50'); p.pump = M('#cc6a22', '#f2a04a', 'clay', 1, gloss=.45); p.teal = M('#2f7480', '#5fa5ad', 'clay', 1, gloss=.5); return p

def ground(mat, h=.05, hill=None, w=.418, y0=-.152, y1=.272, n=40, k=5.):
    """a thick rounded piece of land; hill(x, y) adds height. Returns the height function"""
    cy = (y0+y1)/2; d = (y1-y0)/2; H = lambda x, y: h+(hill(x, y) if hill else 0); P = []
    for i in range(n):
        a = 2*pi*i/n; c, s = cos(a), sin(a); q = (abs(c)**k+abs(s)**k)**(-1/k); row = [(c*q*w*f, cy+s*q*d*f, z*h) for f, z in ((.94, 0), (.985, .2), (1, .5), (.985, .82))]
        for f in (.93, .78, .60, .42, .22, 0): x, y = c*q*w*f, cy+s*q*d*f; row.append((x, y, H(x, y)-(.05*h if f > .9 else 0)))
        P.append(row)
    grid_surface(P, mat, cu=True, smooth=180); return H
def bump(x0, y0, h, rx, ry): return lambda x, y: h*math.exp(-((x-x0)/rx)**2-((y-y0)/ry)**2)
def patch(mat, x, y, z, rx, ry, h=.012, n=22, seed=0):
    """a low puddle or patch of snow"""
    return lathe([(1, -.3), (.97, .10), (.86, .42), (.66, .74), (.36, .95), (0, 1.02)], mat, (x, y, z), sc=(rx, ry, h), n=n, smooth=180, wob=lambda a, _: 1+.10*sin(3*a+seed)+.06*sin(5*a+2*seed))
def flower(r, mat, core, loc, d=(0, -1, 0), k=5, cup=.25, cr=.26, s=3, deep=.35):
    """a flat flower of felt that looks along d"""
    n = k*s; P = []
    for i in range(n): a = 2*pi*i/n; q = 1-deep*abs(cos(k*a/2))**3; P.append([(r*f*(q if f > .6 else 1)*cos(a), r*f*(q if f > .6 else 1)*sin(a), z*r) for f, z in ((0, -.12), (1, cup-.02), (.96, cup+.05), (.5, .10), (0, .08))])
    e = Vector(d).to_track_quat('Z', 'Y').to_euler(); e = [math.degrees(v) for v in e]
    with G(loc, e): grid_surface(P, mat, cu=True, smooth=80); ball(r*cr, core, (0, 0, r*.10), (1, 1, .6), 7)
def leaves(L, mat):
    """L: (root, direction, length, width)"""
    v = Leaves()
    for q in L: p_, d, l, w = q[:4]; d = Vector(d); v.add(p_, d, (0, -.6, .8) if abs(d.normalized().z) < .8 else (0, -1, 0), l, w, .006, q[4] if len(q) > 4 else .12, 4, 6)
    return v.done(mat)
def tufts(p, H, pts, mat=None): leaves([((x, y, H(x, y)-.005), (a, -.2, 1), .055+.02*abs(a), .009, .1) for x, y in pts for a in (-.6, -.05, .5)], mat or p.leaf)
def fallen(mats, H, pts, s=.045):
    """leaves of autumn on the ground"""
    for i, (x, y) in enumerate(pts):
        with G((x, y, H(x, y)+.006), (12*sin(i*2.1), 14*cos(i*1.7), i*77)): v = Leaves(); [v.add((0, 0, 0), (sin(a), cos(a), .10), (0, 0, 1), s*l, s*.30, .004, .05, 3, 5) for a, l in ((0, 1), (.95, .8), (-.95, .8))]; v.done(mats[i % len(mats)])
def present(p, m, m2, s, loc, rz):
    x, y, z = s
    with G(loc, (0, 0, rz)): box((x, y, z), m, (0, 0, z/2), bevel=.010); box((x*.2, y+.006, z+.006), m2, (0, 0, z/2), bevel=.003, seg=1); box((x+.006, y*.2, z+.006), m2, (0, 0, z/2), bevel=.003, seg=1); loops(m2, (0, -.005, z+.014), x*.95, n=9)
def crown(L, mats):
    for i, (x, y, z, r) in enumerate(L): rough(ball(r, mats[i % len(mats)], (x, y, z), (1, .82, .92), 18), .10, 9, i)

def m_jan(p):
    """a snowman on a snowy hill"""
    H = ground(p.snow, .055, bump(.24, .22, .17, .20, .16)); x = -.08; y = .042
    ball(.172, p.snow, (x, y, .185), (1, .92, .92), 26); ball(.128, p.snow, (x, y, .400), (1, .95, .92), 24); ball(.100, p.snow, (x, y, .570), n=24)
    torus(.088, .027, p.fred, (x, y-.002, .490), (-5, 0, 0), 26, 8, sc=(1.08, 1.02, .9)); tube(curve([(x+.055, y-.088, .485), (x+.080, y-.128, .43), (x+.085, y-.135, .33)], 9), .031, p.fred, 8, flat=.42); box((.062, .028, .022), p.fcream, (x+.085, y-.133, .345), bevel=.008)
    lathe([(0, 0), (.112, 0), (.118, .010), (.110, .020), (.074, .022), (.080, .142), (.072, .150), (0, .152)], p.navy, (x, y+.004, .636), (-3, 5, 0), n=26); torus(.077, .0125, p.fred, (x+.002, y+.004, .672), (-3, 5, 0), 24, 6, sc=(1, 1, 1.4))
    lathe([(0, 0), (.021, .004), (.018, .03), (.004, .104), (0, .108)], p.mand, (x, y-.090, .570), (96, 0, 8), n=12)
    for s in (-1, 1): ball(.0155, p.dark, (x+s*.036, y-.089, .603), (1, .6, 1.1), 10)
    for i in range(5): a = (i-2)*.38; ball(.0075, p.dark, (x+.052*sin(a), y-.093+.004*abs(i-2), .538-.012*cos(a)), n=7)
    for z, yy in ((.435, -.120), (.375, -.120), (.225, -.150)): ball(.0165, p.dark, (x, y+yy, z), (1, .6, 1), 10)
    for s in (-1, 1): q = curve([(x+s*.10, y, .42), (x+s*.20, y-.03, .47), (x+s*.285, y-.04, .57)], 8); tube(q, .0125, p.bark, 6, rad=lambda t: 1.1-.4*t); [tube([q[k], q[k]+Vector((s*a, -.01, b))], .009, p.bark, 5) for k, a, b in ((5, .055, .005), (6, -.012, .055))]
    q = [(.300, .02, .06), (.315, .02, .62)]; tube(q, .0125, p.oak, 7)                                             # a broom in his hand
    ax = Vector((.27, .0, .56)); leaves([((.312, .02, .57), (.42*sin(i*2.4), .3*cos(i*2.4), 1), .20, .017, .02) for i in range(14)], p.yel); torus(.026, .009, p.fred, (.314, .02, .615), n=14, m=6)
    [ball(r, p.snow, (a, b, z), n=14) for a, b, z, r in ((-.33, -.05, .085, .050), (-.25, -.10, .075, .040), (-.30, -.085, .140, .036), (.23, -.09, .075, .036))]

def fir(p, H, Rb, sx, sy, loc, tiers, dense, snow, s0=5):
    s = 1; R.seed(s0)
    with G(loc, (0, 0, 0), (sx, sy, H/2.6)): lathe([(0, .30), (.50, .34), (.36, 1.0), (.22, 1.7), (.05, 2.5), (0, 2.52)], p.pine[2], n=14, smooth=180); return town.fir_shape(p, 2.6, Rb, tiers, dense, snow, .2, z0=.42)
def m_feb(p):
    """a snowy fir, a red sledge and a bullfinch"""
    H = ground(p.snow, .055, bump(-.2, .2, .05, .25, .2)); fir(p, .80, 1.0, .218, .138, (-.165, .10, .055), 7, .86, True); patch(p.snow, -.16, .10, .06, .15, .10, .05)
    with G((.232, .0, .050), (-13, 6, -10)):                                                                        # the sledge leans on the fir
        for s in (-1, 1): tube(curve([(s*.095, -.030, .0), (s*.095, -.032, .20), (s*.095, -.032, .40), (s*.095, -.005, .475), (s*.095, .045, .485)], 14), .0135, p.gold, 7); [tube([(s*.095, -.030, z), (s*.082, .022, z)], .011, p.oak, 6) for z in (.10, .33)]
        for x in (-.070, 0, .070): box((.060, .018, .40), p.red, (x, .028, .215), bevel=.007)
        for z in (.10, .33): box((.215, .016, .034), p.oak, (0, .012, z), bevel=.005)
        tube([(-.095, .02, .478), (.095, .02, .478)], .012, p.oak, 6); tube(curve([(-.090, -.02, .470), (-.04, -.055, .36), (.03, -.058, .34), (.090, -.02, .470)], 14), .0075, p.fcream, 6)
    patch(p.snow, .23, -.03, .055, .15, .08, .035, seed=2)
    with G((-.005, -.075, .062), (0, 0, 28), 1.12):                                                                               # bullfinch
        ball(.062, p.fred, (0, 0, .072), (.95, 1.05, 1), 20); ball(.060, M('#6a7384', '#98a2b2', 'felt', 2, sheen=.5), (0, .014, .078), (1.02, 1.05, .98), 18); ball(.042, p.black, (0, -.018, .138), (1, 1, .85), 16); ball(.036, p.fred, (0, -.034, .112), (1, .8, .8), 12)
        lathe([(0, 0), (.013, 0), (0, .026)], p.gold, (0, -.054, .136), (100, 0, 0), n=8); [ball(.0068, p.white, (s*.026, -.048, .148), n=8) for s in (-1, 1)]; box((.034, .085, .012), p.black, (0, .085, .066), (14, 0, 0), bevel=.005); [ball(.040, p.black, (s*.052, .022, .078), (.32, 1.2, .75), 12) for s in (-1, 1)]; [tube([(s*.02, -.005, .02), (s*.022, -.012, -.012)], .006, p.oak, 5) for s in (-1, 1)]

def m_mar(p):
    """snowdrops in the melting snow"""
    H = ground(p.grass, .06, bump(0, .19, .05, .3, .11)); R.seed(3)
    for x, y, a, b, h, s in ((-.27, .13, .115, .10, .075, 0), (.29, .13, .10, .095, .085, 2), (.02, .185, .16, .06, .05, 5), (-.27, -.075, .105, .055, .035, 1)): patch(p.snow, x, y, H(x, y)-.006, a, b, h, seed=s)
    patch(p.water, .15, -.078, .0615, .165, .052, .010, seed=4); torus(.045, .0035, p.white, (.17, -.088, .0720), n=20, m=5, sc=(1.4, .7, .5))
    for i, (x, y, dx, h, s) in enumerate(((-.03, .02, .13, .70, 1.0), (-.14, .0, -.12, .56, .92), (.13, .05, .13, .52, .88), (-.02, -.030, -.07, .36, .78))):
        z = H(x, y); q = curve([(x, y, z-.01), (x+dx*.12, y, z+h*.55), (x+dx*.50, y-.02, z+h*.97), (x+dx*.92, y-.05, z+h*.96), (x+dx*1.02, y-.055, z+h*.86)], 16); tube(q, .0125, p.leaf, 7, rad=lambda t: 1.1-.45*t); e = q[-1]
        with G(e, (8, -6 if dx > 0 else 6, 0), s):
            ball(.026, p.leaf, (0, 0, -.004), (1, 1, 1.25), 12); lathe([(.018, -.02), (.042, -.06), (.044, -.10), (.030, -.105), (0, -.05)], p.leaf, n=12, smooth=180)
            for k in range(3): a = -pi/2+.15+k*2.094; v = Leaves(); v.add((.012*cos(a), .012*sin(a), -.014), (.62*cos(a), .62*sin(a), -1), (cos(a), sin(a), .5), .185, .056, .013, -.06, 7, 8, .62); v.done(p.petal)
        leaves([((x+.02*k, y+.01, z-.01), (k*.24, .05*k-.06, 1), h*(.62 if k else .55), .023, .16) for k in (-1, 1)], p.fgreen)
    tufts(p, H, ((-.20, -.06), (.30, .0), (-.36, .02), (-.06, -.095)))

def m_apr(p):
    """a tree in blossom and a bird house"""
    H = ground(p.grass, .055, bump(-.1, .1, .03, .2, .2)); R.seed(4); x = -.12; y = .08
    tube(curve([(x-.01, y, .05), (x-.02, y, .22), (x+.015, y, .38), (x, y, .56)], 12), .036, p.bark, 9, rad=lambda t: 1.3-.7*t)
    for q in ([(x-.015, y, .27), (x-.10, y-.02, .37), (x-.16, y-.02, .47)], [(x+.01, y, .36), (x+.10, y-.02, .44), (x+.17, y-.02, .54)]): tube(curve(q, 7), .021, p.bark, 7, rad=lambda t: 1.1-.5*t)
    C = [(x-.155, y, .545, .135), (x+.165, y, .575, .130), (x, y+.02, .67, .165), (x-.02, y-.01, .50, .125)]; crown(C, [p.rose, p.pink, p.pink, p.rose])
    done = []
    for i in range(110):
        c = C[i % 4]; a = R.uniform(0, 2*pi); u = R.uniform(.05, .97); d = Vector((u*cos(a), -math.sqrt(1-u*u), u*sin(a))); q = Vector(c[:3])+Vector((d.x, d.y*.82, d.z*.92))*c[3]*.98
        if any(sum(((q[k]-o[k])/(1, .82, .92)[k])**2 for k in range(3)) < (o[3]*.98)**2 for o in C if o is not c) or any((q-o).length < .062 for o in done): continue
        done.append(q); flower(R.uniform(.036, .050), p.petal if i % 3 else p.pink, p.yel if i % 3 else p.rose, q, d)
    X = .275; tube([(X, .06, .04), (X, .06, .32)], .017, p.oak, 8)
    with G((X, .05, .31), (0, 0, -10)):
        prism([(-.080, 0), (.080, 0), (.088, .125), (0, .205), (-.088, .125)], .13, p.blue, (0, -.065, 0), bevel=.008); cyl(.032, .006, p.dark, (0, -.064, .105), (90, 0, 0), n=18, bevel=.001); torus(.034, .008, p.cream, (0, -.068, .105), (90, 0, 0), 18, 6); tube([(0, -.06, .045), (0, -.105, .045)], .008, p.pale, 6); box((.19, .16, .016), p.pale, (0, 0, -.004), bevel=.006)
        for s in (-1, 1): box((.152, .175, .020), p.red, (s*.055, -.004, .178), (0, s*42.5, 0), bevel=.007)
    [flower(.034, p.petal, p.yel, (a, b, H(a, b)+.018), (0, -.8, .8)) for a, b in ((-.32, -.05), (.05, -.10), (.36, -.07))]; tufts(p, H, ((-.27, -.10), (.13, -.06), (-.03, -.05), (.21, -.08)))
    [ball(.012, p.pink, (a, b, H(a, b)), (1.2, 1, .4), 7) for a, b in ((-.18, -.08), (-.10, -.11), (-.05, -.0), (-.23, -.02), (.02, .0))]

def m_may(p):
    """tulips and a butterfly"""
    H = ground(p.grass, .06, bump(0, .15, .05, .3, .15)); R.seed(6)
    def tulip(x, y, h, s, m, lean):
        z = H(x, y); e = Vector((x+lean, y-.01, z+h)); tube(curve([(x, y, z-.01), (x+lean*.3, y, z+h*.5), e], 9), .0145, p.leaf, 7)
        with G(e, (4, lean*120, R.uniform(-25, 25)), s):
            P = []
            for i in range(24): a = 2*pi*i/24; t = abs(cos(1.5*a)); w = 1+.07*t; P.append([(r*w*cos(a), r*w*sin(a), z_+k*t) for r, z_, k in ((0, -.006, 0), (.045, .004, 0), (.074, .040, 0), (.080, .085, 0), (.072, .125, .016), (.058, .140, .050), (.050, .134, .046), (.055, .09, 0), (0, .05, 0))])
            grid_surface(P, m, cu=True, smooth=180); ball(.03, p.yel, (0, 0, .085), n=8)
        leaves([((x+.012*k, y-.005, z-.01), (k*.36, -.10, 1), h*.80, .036, .22) for k in (-1, 1)], p.leaf)
    Y = F('#d9a02e', '#f7d271'); tulip(-.28, .06, .36, 1.05, Y, -.03); tulip(-.10, .10, .52, 1.15, p.fred, -.015); tulip(.10, .05, .34, 1.1, p.rose, .0); tulip(.27, .10, .46, 1.05, p.orange, .03); tulip(-.17, -.05, .19, .85, p.pink, -.01); tulip(.23, -.045, .17, .80, Y, .015)
    with G((.105, -.045, .63), (-6, -14, 8), 1.22):                                                                    # butterfly on the pink tulip
        for s in (-1, 1):
            with G((0, 0, 0), (0, 0, s*-20)):
                up = [(s*a, b) for a, b in ((.005, 0), (.045, .070), (.100, .108), (.140, .100), (.146, .060), (.120, .015), (.060, -.012))]; lo = [(s*a, b) for a, b in ((.005, .002), (.060, -.010), (.105, -.035), (.104, -.080), (.066, -.100), (.030, -.065))]
                prism(up[::s], .008, p.blue, (0, 0, 0), bevel=.003, seg=1); prism(lo[::s], .008, p.teal, (0, .002, 0), bevel=.003, seg=1); [toys.flat(toys.ngon(r, 12), m, (s*a, -.0045, b), (0, 0, 0), .006) for a, b, r, m in ((.100, .066, .025, p.cream), (.075, -.055, .018, p.mand))]
        tube([(0, -.004, -.060), (0, -.006, 0), (0, -.004, .045)], .0125, p.dark, 7); ball(.015, p.dark, (0, -.005, .058), n=9); [tube(curve([(0, -.005, .065), (s*.018, -.01, .095), (s*.040, -.01, .110)], 6), .0035, p.dark, 5) for s in (-1, 1)]
        tube([(0, 0, -.05), (-.01, .055, -.085)], .005, p.dark, 5)
    tufts(p, H, ((-.36, -.06), (-.03, -.10), (.09, -.09), (.36, -.03)))

def m_jun(p):
    """strawberries, and the sun comes over the hill"""
    H = ground(p.grass, .055, bump(0, .19, .20, .30, .10)); R.seed(8)
    with G((.12, .235, .50)):
        ball(.165, p.sun, (0, 0, 0), (1, .22, 1), 28)
        for i in range(12): a = 2*pi*i/12; L = .070 if i % 2 else .095; tube([(.185*cos(a), 0, .185*sin(a)), ((.185+L)*cos(a), 0, (.185+L)*sin(a))], .017, p.sun, 7, rad=lambda t: 1.1-.6*t)
        cyl(.012, .34, p.gold, (0, .0, -.42), n=8, bevel=.003); torus(.185, .010, p.sun, (0, 0, 0), (90, 0, 0), 28, 6)
    seeds = p.yel
    def berry(x, y, z, r, rx=0, ry=0):
        f = lambda t: r*(sin(pi*min(1, .02+.98*t)**.62))**.80
        with G((x, y, z), (rx, ry, 0)):
            n = 9; pr = [(0 if i in (0, n) else max(0, f(i/n)), -2.25*r*(1-i/n)) for i in range(n+1)]; lathe(pr, M('#b3242f', '#da4a4c', 'clay', 1, gloss=.75), n=22, smooth=180)
            for k in range(3):
                t = .36+.21*k
                for j in range(6): a = -pi/2+2*pi*(j+.5*(k % 2))/6*.62-.95; lathe([(0, -r*.115), (r*.08, 0), (0, r*.115)], seeds, (f(t)*cos(a)*1.0, f(t)*sin(a)*1.0, -2.25*r*(1-t)), n=6, smooth=180)
            v = Leaves(); [v.add((0, 0, .004), (cos(a), sin(a), .28), (0, 0, 1), r*1.12, r*.26, .005, .55, 4, 5) for a in [2*pi*j/7 for j in range(7)]]; v.done(p.leaf)
    c = Vector((-.10, .06, .10))
    for bx, by, bz, r, top in ((-.255, -.035, .345, .088, .47), (-.015, -.055, .300, .092, .43), (.215, -.055, .245, .076, .35)): q = curve([c, (bx*.5+c.x*.5, by*.3, top*.82), (bx-.02*(1 if bx > c.x else -1), by, top), (bx, by, bz-.003)], 12); tube(q, .0105, p.leaf, 6); berry(bx, by, bz, r, 6, -5 if bx < 0 else 5)
    for x, y, z, s, t in ((-.31, .04, .42, .105, -25), (-.13, .05, .50, .115, 0), (.10, .03, .36, .10, 20), (.33, .02, .20, .085, 25), (-.35, -.01, .17, .072, -30)):           # leaves of three
        tube(curve([(c.x+(x-c.x)*.1, .06, .10), (x*.7+c.x*.3, .06, z*.7), (x, y, z)], 7), .0085, p.leaf, 5)
        for a, l in ((0, 1.1), (75, .95), (-75, .95)): a = math.radians(a+t); v = Leaves(); v.add((x, y, z), (sin(a), -.45, cos(a)), (0, -1, .3), s*l, s*.42, .010, .10, 5, 6, .62); v.done(p.leaf if a else p.fgreen)
    for x, y in ((-.14, -.115), (.31, -.10)): flower(.050, p.petal, p.yel, (x, y, H(x, y)+.045), (0, -1, .45)); tube([(x, y+.01, .04), (x, y+.005, H(x, y)+.045)], .006, p.leaf, 5)
    tufts(p, H, ((-.35, -.11), (.10, -.12), (.37, -.04)))

def m_jul(p):
    """the beach"""
    H = ground(p.sand, .055, bump(-.12, .05, .035, .25, .12)); x = -.09; y = .072
    W = lambda a: .175+.022*sin(8*a+1.0); xs = np.linspace(-.40, .40, 26); w2 = M('#3b7898', '#77b2cb', 'clay', 1, gloss=.9)          # two rows of waves with foam
    for b, k, m, ph in ((.185, 1.0, p.water, 0), (.232, 1.42, w2, 1.7)):
        grid_surface([[(a, b+dy, max(.0, (W(a+ph)*k-.0)*q)) for dy, q in ((-.030, .12), (-.034, .45), (-.026, .80), (-.008, 1.0), (.016, .96), (.032, .60), (.036, .12))] for a in xs], m, cv=True, smooth=180); tube([(a, b-.018, W(a+ph)*k-.006) for a in xs], .0115, p.white, 6)
    with G((x, y, .05), (4, 10, 0)):                                                                                   # parasol
        tube([(0, 0, 0), (0, 0, .72)], .0125, p.white, 8); n = 32; A = [p.red, p.cream]; pr = [(0, .765), (.09, .752), (.18, .712), (.255, .645), (.300, .565)]
        for k in range(8):
            P = []
            for i in range(5): a = 2*pi*(k+i/4)/8; s = 1+.0*sin(a); q = 1-.05*sin(pi*i/4); P.append([(r*q*cos(a), r*q*sin(a)*.60, z+(-.015*(1-sin(pi*i/4)) if r > .25 else 0)) for r, z in pr])
            g = grid_surface(P, A[k % 2], smooth=180); md = g.modifiers.new('s', 'SOLIDIFY'); md.thickness = .012; md.offset = 0
        ball(.022, p.gold, (0, 0, .775), n=12); [tube([(0, 0, .50), (.25*cos(a), .15*sin(a), .635)], .005, p.white, 5) for a in [2*pi*(k+.5)/8 for k in range(8)]]
    patch(p.sand, x, y, H(x, y)-.01, .07, .055, .035)
    with G((.255, -.036, .155), (20, 25, 0)):                                                                          # beach ball
        n = 24; r = .112; ms = [p.blue, p.white, p.mand, p.white, p.green, p.white]
        for k in range(6): grid_surface([[(r*sin(b)*cos(a), r*sin(b)*sin(a), r*cos(b)) for b in np.linspace(.0, pi, 11)] for a in [2*pi*(k+i/4)/6 for i in range(5)]], ms[k], smooth=180)
        [cyl(.026, .008, p.white, (0, 0, s*.109-.004), n=14, bevel=.002) for s in (-1, 1)]
    with G((-.17, -.030, H(-.17, -.045)+.002), (4, 0, 9)):                                                              # towel
        for i, m in enumerate((p.blue, p.fcream, p.blue, p.fcream, p.blue)): box((.075, .150, .014), m, (-.15+.075*i, 0, .004), bevel=.004, seg=1)
    with G((.08, -.092, .066), (-62, 0, 14)): o = toys.bevstar(.052, .022, p.mand, .5) if 0 else star(.055, p.mand, (0, 0, 0), k=5, inner=.48, depth=.35)
    for x, m in ((-.36, p.white), (.385, p.pink)): ball(.022, m, (x, -.095, .062), (1.2, 1, .6), 10)

def m_aug(p):
    """sunflowers and a slice of watermelon"""
    H = ground(p.grass, .055, bump(0, .15, .04, .3, .15)); R.seed(9); seed = F('#4a2f22', '#7a5236', 4)
    for x, y, h, r, dx in ((-.195, .10, .56, .168, .0), (.165, .14, .44, .140, .03)):
        z = H(x, y); tube(curve([(x, y, z-.01), (x-.02, y, z+h*.5), (x+dx, y+.01, z+h)], 9), .019, p.leaf, 8); c = Vector((x+dx, y-.025, z+h))
        with G(c, (12, 0, 0)):
            for k in range(2):
                v = Leaves(); n = 15
                for i in range(n): a = 2*pi*(i+.5*k)/n; v.add((r*.46*cos(a), .012*k, r*.46*sin(a)), (cos(a), -.22+.20*k, sin(a)), (0, -1, 0), r*(.60 if k else .54), r*.135, .007, 0, 3, 5, .7)
                v.done(M('#e29a25', '#fbc64f', 'felt', 2, sheen=.4) if k else M('#eeb034', '#ffdc72', 'felt', 2, sheen=.4))
            ball(r*.52, seed, (0, -.004, 0), (1, .30, 1), 24); torus(r*.37, r*.055, p.earth, (0, -r*.115, 0), (90, 0, 0), 24, 6); cyl(r*.5, .02, p.leaf, (0, .035, 0), (90, 0, 0), n=16)
        leaves([((x-.01, y-.01, z+h*q), (s, -.35, .35), .155, .052, .30) for q, s in ((.30, -1), (.42, 1))], p.fgreen if dx else p.leaf)
    with G((.115, -.075, .105), (-10, 0, -8)):                                                                             # watermelon
        def arc(r0, r1, d, m, y): n = 18; prism([(r1*cos(a), -r1*sin(a)) for a in np.linspace(0, pi, n)]+([(-r0, 0)] if r0 else []), d, m, (0, y, .150), bevel=.004, seg=1)
        arc(0, .205, .082, p.green, 0); arc(0, .184, .088, p.cream, -.003); arc(0, .170, .094, M('#c23b44', '#e8696a', 'clay', 1, gloss=.35), -.006)
        for a, r in ((.45, .115), (.95, .125), (1.5, .115), (2.1, .125), (2.65, .115), (.9, .062), (2.2, .062)): ball(.0115, p.dark, (r*cos(a), -.006, .150-r*sin(a)), (.75, .5, 1.25), 8)
    tufts(p, H, ((-.35, -.03), (-.13, -.08), (-.27, -.11), (.37, -.04), (-.05, -.12)))

def m_sep(p):
    """a school bag, books and yellow leaves"""
    H = ground(p.earth, .045); patch(p.grass, 0, .06, .038, .37, .17, .016, 30, 2)
    x = -.13; bag = M('#2f567a', '#5f8cb3', 'felt', 2, sheen=.4); b2 = M('#3b6a90', '#74a0c4', 'felt', 2, sheen=.4)
    with G((x, .112, .05), (0, 0, 9), (1, .92, 1.10)):
        soft((.40, .22, .50), bag, (0, 0, .25), k=5, puff=.08, n=6); soft((.42, .235, .22), b2, (0, -.012, .425), k=4.5, puff=.10, n=5); soft((.30, .10, .20), b2, (0, -.110, .140), k=5, puff=.10, n=5); tube(curve([(-.135, -.158, .185), (0, -.176, .172), (.135, -.158, .185)], 9), .0085, p.gold, 6)
        for s in (-1, 1): box((.038, .018, .20), p.oak, (s*.105, -.138, .335), (4, 0, 0), bevel=.007); box((.052, .020, .040), p.gold, (s*.105, -.150, .272), bevel=.007); soft((.07, .14, .20), b2, (s*.205, 0, .13), k=4, n=3)
        tube(curve([(-.06, .02, .53), (-.05, .02, .60), (.05, .02, .60), (.06, .02, .53)], 12), .0145, p.oak, 8)
        for a, m, h in ((-.215, p.mand, .20), (-.19, p.red, .15)): cyl(.0125, h, m, (a, -.02+.03*(h < .2), .20), (0, -7, 0), n=6, bevel=.002); lathe([(0, .036), (.0125, 0), (0, 0)], p.pale, (a-.122*h, -.02+.03*(h < .2), .20+.993*h), (0, -7, 0), n=6)
        with G((0, -.150, .435)): v = Leaves(); [v.add((0, .0, -.03), (sin(a), -.06, cos(a)), (0, -1, 0), .075*l, .020, .006, 0, 3, 5) for a, l in ((0, 1.1), (.8, .95), (-.8, .95), (1.7, .7), (-1.7, .7))]; v.done(p.yel)
    z = .052
    for i, (w, d, h, m, a, dx) in enumerate(((.27, .20, .058, p.red, 5, 0), (.25, .185, .046, p.green, -7, .004), (.23, .17, .052, p.mand, 9, -.006))):                                # books
        with G((.235+dx, .02, z), (0, 0, a)): box((w-.014, d-.014, h-.016), p.cream, (.003, 0, h/2), bevel=.003, seg=1); [box((w, d, .010), m, (0, 0, q), bevel=.004, seg=1) for q in (.005, h-.005)]; box((.014, d, h), m, (-w/2+.007, 0, h/2), bevel=.005, seg=1); box((.030, .004, h*.9), p.gold, (w*.22, -d/2+.004, h/2), bevel=.001, seg=1)
        z += h
    lathe([(0, .012), (.022, .002), (.050, .020), (.062, .058), (.050, .095), (.022, .106), (0, .094)], M('#a92f34', '#d85a50', 'clay', 1, gloss=.7), (.225, .01, z), n=20, smooth=180); tube([(.225, .01, z+.09), (.235, .01, z+.135)], .006, p.bark, 5); leaves([((.232, .01, z+.115), (1, -.4, .5), .062, .018)], p.leaf)
    fallen([p.yel, p.orange, p.yel], lambda a, b: .055, ((-.34, -.09), (.04, -.080), (.35, -.080), (.18, -.095)), .066)

def m_oct(p):
    """an orange tree and pumpkins"""
    H = ground(p.earth, .055, bump(-.1, .12, .04, .25, .15)); R.seed(12); x = -.12; y = .09; ms = [p.orange, p.yel, F('#b04a2c', '#dc7a4a')]
    tube(curve([(x-.01, y, .05), (x+.01, y, .22), (x-.01, y, .50)], 9), .038, p.bark, 9, rad=lambda t: 1.35-.7*t); tube(curve([(x, y, .26), (x+.09, y-.01, .36), (x+.16, y, .46)], 7), .020, p.bark, 7); tube(curve([(x, y, .24), (x-.08, y-.01, .34), (x-.15, y, .44)], 7), .020, p.bark, 7)
    C = [(x-.155, y, .50, .135), (x+.165, y, .53, .140), (x, y+.01, .67, .175), (x, y-.02, .49, .130)]; crown(C, ms); A = [Leaves() for _ in ms]
    for i in range(84):
        c = C[i % 4]; a = R.uniform(0, 2*pi); u = R.uniform(.05, .97); d = Vector((u*cos(a), -math.sqrt(1-u*u), u*sin(a))); q = Vector(c[:3])+Vector((d.x, d.y*.82, d.z*.92))*c[3]*.97
        if any(sum(((q[k]-o[k])/(1, .82, .92)[k])**2 for k in range(3)) < (o[3]*.92)**2 for o in C if o is not c): continue
        A[i % 3].add(q, (R.uniform(-1, 1)+d.x*.8, d.y*.25, -.7+d.z*1.1), d, R.uniform(.060, .078), .021, .006, .1, 3, 5)
    [a.done(m) for a, m in zip(A, ms)]
    def pumpkin(x, y, r, a, m=p.pump):
        with G((x, y, H(x, y)-.008), (0, 0, a)):
            lathe([(0, .02), (.45, .0), (.82, .16), (1, .48), (.95, .80), (.70, 1.08), (.35, 1.16), (0, 1.02)], m, sc=(r, r*.92, r*1.2), n=40, smooth=180, wob=lambda t, z: 1-.13*abs(cos(4*t))**6); tube(curve([(0, 0, r*1.2), (r*.02, 0, r*1.45), (r*.25, -r*.1, r*1.68)], 6), r*.13, p.leaf, 7, rad=lambda t: 1.3-.5*t)
            leaves([((0, 0, r*1.36), (1, -.5, .1), r*.8, r*.24, .3)], p.leaf)
    pumpkin(.215, -.015, .142, 10); pumpkin(-.02, -.082, .075, 30, M('#d99334', '#f7c568', 'clay', 1, gloss=.45))
    fallen(ms, lambda a, b: H(a, b), ((-.33, -.08), (-.20, -.05), (-.14, -.10), (.07, -.11), (.36, -.10), (-.35, .06), (.37, .12), (.08, .04)), .062)

def m_nov(p):
    """an umbrella, rubber boots in a puddle and a bare tree"""
    H = ground(F('#6d6a58', '#99937c'), .05, bump(-.33, .20, .05, .13, .12)); X = -.29; Y = .17
    tube(curve([(X, Y, .04), (X+.015, Y, .30), (X-.01, Y, .55), (X+.03, Y, .82)], 14), .030, p.bark, 9, rad=lambda t: 1.35-1.05*t)
    for a, b, c, r in (((X+.01, Y, .32), (X-.05, Y-.02, .42), (X-.115, Y-.02, .56), .016), ((X+.0, Y, .46), (X+.09, Y-.02, .60), (X+.12, Y-.02, .76), .015), ((X-.01, Y, .56), (X-.06, Y-.01, .66), (X-.09, Y-.01, .80), .012), ((X-.07, Y-.02, .46), (X-.10, Y-.05, .48), (X-.125, Y-.06, .47), .009), ((X+.08, Y-.02, .59), (X+.14, Y-.04, .62), (X+.19, Y-.04, .69), .009), ((X, Y, .68), (X+.04, Y-.02, .74), (X+.05, Y-.02, .83), .009)): tube(curve([a, b, c], 7), r, p.bark, 6, rad=lambda t: 1.1-.7*t)
    patch(p.water, .055, -.045, .052, .300, .092, .011, 28, 1); [torus(r, .0035, p.white, (a, b, .0635), n=22, m=5, sc=(1.5, .75, .5)) for a, b, r in ((-.17, -.055, .030), (.22, -.07, .045))]
    with G((.085, .080, .05), (3, 4, 0)):                                                                              # umbrella
        n = 8; pr = [(0, .735), (.09, .722), (.18, .675), (.245, .60), (.285, .505)]
        for k in range(n):
            P = []
            for i in range(6): t = i/5; a = 2*pi*(k+t)/n; q = 1-.06*sin(pi*t); P.append([(r*q*cos(a), r*q*sin(a)*.70, z+(.034*sin(pi*t) if j == 4 else .012*sin(pi*t) if j == 3 else 0)) for j, (r, z) in enumerate(pr)])
            g = grid_surface(P, p.fred if k % 2 else M('#a83040', '#d6606a', 'felt', 2, sheen=.6), smooth=180); md = g.modifiers.new('s', 'SOLIDIFY'); md.thickness = .010; md.offset = 0
            a = 2*pi*k/n; ball(.010, p.gold, (.287*cos(a), .287*.70*sin(a), .500), n=8); tube([(0, 0, .46), (.20*cos(a), .14*sin(a), .632)], .004, p.gold, 5)
        tube([(0, 0, .10), (0, 0, .77)], .0105, p.gold, 8); tube(curve([(0, 0, .16), (0, 0, .06), (.030, 0, .018), (.065, 0, .040), (.068, 0, .075)], 14), .0185, p.oak, 9)
    for s, a in ((0, 14), (1, -10)):                                                                                    # rubber boots
        with G((-.075+.112*s-.02, .012-.010*s, .056), (0, 0, a)): b = M('#d99a26', '#f8cd5e', 'clay', 1, gloss=.8); lathe([(0, .0), (.046, .0), (.049, .06), (.045, .13), (.052, .205), (.044, .207), (.038, .12), (0, .11)], b, n=18, sc=(.92, 1, 1), smooth=60); ball(.053, b, (0, -.043, .034), (.90, 1.20, .78), 16); torus(.050, .0085, p.cream, (0, 0, .200), n=18, m=6, sc=(.92, 1, 1)); box((.096, .150, .014), p.oak, (0, -.024, .003), bevel=.006)
    fallen([p.yel, p.orange], H, ((-.34, -.07), (-.24, -.09), (.36, .09)), .060)

def m_dec(p):
    """the New Year tree with presents"""
    H = ground(p.snow, .05); x = -.03; y = .10; R.seed(5); loc = (x, y, .05); S = (.285, .146, .285); hh = 2.55
    with G(loc, (0, 0, 0), S): lathe([(0, .30), (.52, .34), (.38, 1.0), (.23, 1.7), (.05, 2.45), (0, 2.5)], p.pine[2], n=14, smooth=180); tips = town.fir_shape(p, hh, 1.0, 8, 1.0, False, .2, z0=.57)
    W = lambda q: Vector((q[0]*S[0]+x, q[1]*S[1]+y, q[2]*S[2]+.05)); B = [M('#a3222f', '#d04a52', 'clay', 1, gloss=.85), p.gold, M('#e6dccb', '#fff8ea', 'clay', 1, gloss=.75), M('#dc7a2e', '#f3a358', 'clay', 1, gloss=.8)]
    for n, (e, o, u) in enumerate([t for t in tips if t[1].y < .25 and t[2] < .95]):
        if n % 2 == 0: q = W(e-o*.07); ball(.0245*(1-.2*u), B[(n//2) % 4], (q.x, max(q.y-.012, -.115), q.z-.006), n=10)
    for k, (z0, r0, z1, r1) in enumerate(((.330, .200, .262, .235), (.490, .138, .432, .172), (.635, .070, .588, .098))): tube([(x+(r0+(r1-r0)*t)*-cos(pi*t), y-.155/.285*(r0+(r1-r0)*t)*sin(pi*t)-.004, z0+(z1-z0)*t-.025*sin(pi*t)) for t in np.linspace(.03, .97, 20)], .0095, p.gold, 6)
    star(.070, p.sun, (x, y-.01, .800), k=5, depth=.32)
    present(p, p.red, p.gold, (.150, .110, .115), (.270, -.050, .046), -14); present(p, p.blue, p.fcream, (.130, .100, .085), (.110, -.095, .046), 10); present(p, p.mand, p.fcream, (.140, .100, .105), (-.265, -.070, .046), 12); present(p, p.fcream, p.fred, (.10, .085, .070), (-.10, -.100, .046), -8)
    patch(p.snow, -.31, .13, .046, .085, .09, .07); patch(p.snow, .31, .14, .046, .085, .09, .085, seed=2)

ITEMS = dict(jan=m_jan, feb=m_feb, mar=m_mar, apr=m_apr, may=m_may, jun=m_jun, jul=m_jul, aug=m_aug, sep=m_sep, oct=m_oct, nov=m_nov, dec=m_dec); ORG = {n: (k*2.5, 0, 0) for k, n in enumerate(ITEMS)}
def apply():
    """parts of strongly shrunk groups (firs, bows) get their real size in the mesh: collect() can only then tell their outside from their inside, or they are baked black"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and max(o.matrix_world.to_scale()) < .6 and max(o.matrix_world.to_scale())/max(1e-6, max(o.scale)) < .6]:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); o.modifiers.clear(); o.parent = None; o.matrix_world = Matrix(); o.data = me
    bpy.context.view_layer.update()
def build(only=None):
    reset(); p = pal()
    for n, f in ITEMS.items():
        if only is None or n in only:
            with G(ORG[n]), using(isl=n): f(p)
    apply(); return p
def report(co, n):
    a, b = co.min(0), co.max(0); bad = a[0] < -.4301 or b[0] > .4301 or a[1] < -.1601 or b[1] > .2801 or a[2] < -.0005 or b[2] > .8801; print(n, 'x %.3f %.3f  y %.3f %.3f  z %.3f %.3f' % (a[0], b[0], a[1], b[1], a[2], b[2]), 'OUT OF THE BOX' if bad else 'ok', end=' ', flush=True)
if __name__ == '__main__':
    if sys.argv[1] == 'make':
        build(); toys.shade(sys.argv[2], ORG, {}, fine=True); z = np.load(sys.argv[2]); T = 0
        for n in ITEMS: report(z[f'{n}_co'], n); t = len(z[f'{n}_f']); T += t; print(t)
        print('all', T); sys.exit()
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(ITEMS); build(set(names)); world('#5a6fa8', .5); d, info = collect('V'); nm = np.array([i[1] for i in info])[d['obj']]; wl = M('#a9713f', '#d79e62', 'wood', .8)
    for n in names:
        o = ORG[n]; report(d['co'][nm == n]-np.array(o), n); print((nm == n).sum()//3, flush=True)
        if os.environ.get('DRY'): continue
        with G(o), using(grp='N'): box((1.1, .04, 1.1), M('#e6c79a', '#f8e4c0'), (0, .365, .49), bevel=.001); [box((.04, .52, 1.1), wl, (s*.49, .10, .49), bevel=.001) for s in (-1, 1)]; [box((1.1, .52, .04), wl, (0, .10, q), bevel=.001) for q in (-.02, 1.0)]
        a = area((o[0]-.5, o[1]-2.0, 1.5), (o[0], o[1], .4), (.7, .7), 42, '#ffe6c6'); b = lamp((o[0]+.1, o[1]-.12, .93), 2.2, '#ffd9a0', .05); shot(f'{sys.argv[2]}_{n}.png', (o[0], o[1], .47), 0, 3, 3.6, fov=17, samples=int(os.environ.get('SPP', 16)), res=(400, 400)); bpy.data.objects.remove(a); bpy.data.objects.remove(b)
