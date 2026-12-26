"""The ten little worlds inside the cards. x right, y away, z up; the fold of the card is at y = 1, the wall page stands there, the floor page lies in front of it."""
from kit import *
import town
W2, BACK, FRONT, HIGH = 1.65, 1.0, -1.3, 2.3
SUN, KEY_K, KEY_C, AMB_C, AMB_K = (3.0, 4.6, -5.4), 2.5, '#ffe6c8', '#e9e2ea', .62
def fill(): return [area((3.6, -4.2, 3.0), (0, 0, .6), (3, 3), 62, '#e4e6ff'), area((-1.5, -5.2, 1.4), (0, .3, .8), (4, 2), 34, '#ffeedd')]
class Q: pass
def pal():
    p = Q(); p.paper = M('#efe5d3', '#fbf5e9', 'card', .8); p.white = M('#e9e1d3', '#fbf6ec', 'clay', .8, gloss=.18); p.oak = M('#9a6238', '#cf9560', 'wood', .8, gloss=.25); p.pale = M('#d3ae7c', '#ecd0a2', 'wood', .8, gloss=.2); p.dark = M('#64402c', '#8f6244', 'wood', .9, gloss=.25)
    p.red = M('#a93f42', '#c9605c', 'felt', 1.6, sheen=.4); p.blue = M('#4a72a6', '#6f96c4', 'felt', 1.6, sheen=.4); p.teal = M('#2f7d7c', '#55a29e', 'felt', 1.6, sheen=.4); p.mustard = M('#c98f35', '#e6b75e', 'felt', 1.6, sheen=.4); p.lilac = M('#8c71b4', '#ae97d0', 'felt', 1.6, sheen=.4); p.green = M('#4b8a5e', '#74ae84', 'felt', 1.6, sheen=.4); p.pink = M('#c97a86', '#e4a2aa', 'felt', 1.6, sheen=.4); p.cream = M('#e0d2ba', '#f5ecda', 'felt', 1.8, sheen=.4); p.grey = M('#8f96a6', '#b4bac8', 'felt', 1.8, sheen=.3)
    p.gold = M('#b98a3c', '#ecc677', 'clay', 1, gloss=.8); p.steel = M('#8d99a8', '#cdd6e0', 'clay', 1, gloss=.85); p.ink = M('#3b3650', '#544e6c', 'clay', 1, gloss=.2); p.page = M('#ece2cc', '#fffaf0', 'card', 1.4); p.leaf = M('#3a7a4c', '#64a56f', 'felt', 2.2, sheen=.4); p.leaf2 = M('#4f8f52', '#86bb78', 'felt', 2.2, sheen=.4); p.pot = M('#b5633f', '#d48a62', 'clay', 1.2); p.night = M('#24386c', '#36508c', 'clay', .5); p.glow = M('#ffc873', '#ffe2a8', 'clay', 1, emit=1.5, col='#ffca7a'); p.fur = M('#b57f4a', '#d9a873', 'felt', 2.6, sheen=.7); p.furl = M('#e2c69c', '#f3e2c2', 'felt', 2.6, sheen=.6)
    return p
gl = lambda a, b=None, g=.6: M(a, b, 'clay', 1, gloss=g)

# ---------- the card itself ----------
def pages(p, floor, wall, planks=None, dado=None, rail=None):
    with part('floor', 'floor', (0, BACK, 0)):
        with using(w=.55): box((2*W2, BACK-FRONT, .04), p.paper, (0, (BACK+FRONT)/2, -.0245), bevel=.008)
        if planks:
            n = 9; d = (BACK-FRONT-.14)/n
            for i in range(n):
                y = FRONT+.07+(i+.5)*d; c = -W2+.07+(i*.83 % 1.3)+.35
                for a, b in ((-W2+.07, c), (c, W2-.07)): box((b-a-.006, d-.006, .02), floor, ((a+b)/2, y, -.003), bevel=.003, seg=1, grain=0)
        else: box((2*W2-.14, BACK-FRONT-.14, .02), floor, (0, (BACK+FRONT)/2, -.003), bevel=.003, seg=1)
    with part('wall', 'back', (0, BACK, 0)):
        with using(w=.55): box((2*W2, .04, HIGH), p.paper, (0, BACK+.0245, HIGH/2), bevel=.008)
        box((2*W2-.14, .02, HIGH-.10), wall, (0, BACK+.003, HIGH/2-.02), bevel=.003, seg=1)
        if dado:
            n = 26; d = (2*W2-.14)/n
            for i in range(n): box((d-.008, .02, .62), dado, (-W2+.07+(i+.5)*d, BACK-.012, .33), bevel=.004, seg=1, grain=2)
            box((2*W2-.14, .045, .05), rail or dado, (0, BACK-.018, .66), bevel=.012); box((2*W2-.14, .04, .10), rail or dado, (0, BACK-.018, .05), bevel=.012)

# ---------- things for the rooms ----------
def window(p, x, z, w, h, frame, sky=None, moon=None, stars=0, curtain=None, seed=1):
    with part('window', 'wall', (x, BACK, z)):
        box((w, .02, h), sky or p.night, (x, BACK-.012, z), bevel=.002, seg=1); r = random.Random(seed)
        for i in range(stars): cyl(r.choice((.008, .011, .014)), .006, p.glow, (x+r.uniform(-.44, .44)*w, BACK-.024, z+r.uniform(-.40, .44)*h), (90, 0, 0), n=8, bevel=.001)
        if moon: cyl(moon[2], .014, p.glow, (x+moon[0], BACK-.022, z+moon[1]), (90, 0, 0), n=32, bevel=.004)
        t = .055
        for a, b, c, e in ((w+2*t, t, 0, h/2+t/2), (w+2*t, t, 0, -h/2-t/2), (t, h, -w/2-t/2, 0), (t, h, w/2+t/2, 0), (.028, h, 0, 0), (w, .028, 0, .04)): box((a, .06, b), frame, (x+c, BACK-.03, z+e), bevel=.010)
        box((w+.26, .13, .04), frame, (x, BACK-.06, z-h/2-t-.01), bevel=.012)
        if curtain:
            tube([(x-w/2-.24, BACK-.10, z+h/2+.14), (x+w/2+.24, BACK-.10, z+h/2+.14)], .013, p.gold, 8); [ball(.026, p.gold, (x+s*(w/2+.25), BACK-.10, z+h/2+.14), n=12) for s in (-1, 1)]
            for s in (-1, 1): drape(curtain, x+s*(w/2+.10), z+h/2+.13, z-h/2-.16, .24, s)
def drape(m, x, top, bot, w, s, n=36, folds=4.5):
    P = []
    for j in range(15):
        t = j/14; z = top+(bot-top)*t; pin = 1-.42*math.exp(-((t-.62)/.13)**2); P.append([(x+(q/(n-1)-.5)*w*pin+s*.05*(1-pin)*2, BACK-.085-.022*math.sin(q/(n-1)*folds*6.283)*(.55+.45*t)*pin, z) for q in range(n)])
    o = grid_surface(P, m, su=1.2, sv=1.2); o.modifiers.new('s', 'SOLIDIFY').thickness = .008
def clock(p, x, z, r, h, mi=0, col=None):
    with part('clock', 'wall', (x, BACK, z)):
        cyl(r, .05, col or p.oak, (x, BACK, z), (90, 0, 0), n=48, bevel=.014); cyl(r*.84, .012, p.white, (x, BACK-.048, z), (90, 0, 0), n=48, bevel=.003)
        for i in range(12): a = i*math.pi/6; q = r*.70; L = .20 if i % 3 == 0 else .12; box((r*.055, .006, r*L), p.ink, (x+q*math.sin(a), BACK-.062, z+q*math.cos(a)), (0, math.degrees(a), 0), bevel=.001, seg=1)
        for a, L, w in ((h*30+mi/2, .46, .085), (mi*6, .66, .06)): q = math.radians(a); box((r*w, .008, r*L), p.red if L > .5 else p.ink, (x+r*L*.42*math.sin(q), BACK-.070, z+r*L*.42*math.cos(q)), (0, a, 0), bevel=.002, seg=1)
        cyl(r*.07, .02, p.gold, (x, BACK-.062, z), (90, 0, 0), n=14, bevel=.003)
def picture(p, x, z, w, h, fr, draw):
    with part('picture', 'wall', (x, BACK, z)):
        box((w, .03, h), fr, (x, BACK-.014, z), bevel=.008); box((w-.07, .012, h-.07), p.page, (x, BACK-.027, z), bevel=.002, seg=1); draw(x, BACK-.036, z)
def book(m, pg, w, h, t, loc, rot=(0, 0, 0)):
    """lies on its back cover: w across, h up the page, t thick"""
    with G(loc, rot):
        for z in (t-.006, .006): box((w, h, .012), m, (0, 0, z), bevel=.004, seg=1)
        box((.014, h, t), m, (-w/2+.004, 0, t/2), bevel=.005, seg=1); box((w-.022, h-.022, t-.022), pg, (.004, 0, t/2), bevel=.002, seg=1)
def bookrow(p, x0, x1, y, z, hs=(.20, .28), seed=0, mats=None, stop=True):
    r = random.Random(seed); x = x0; ms = mats or [p.red, p.blue, p.teal, p.mustard, p.lilac, p.green, p.cream, p.pink]; k = r.randrange(8)
    while x < x1-.02:
        t = r.uniform(.026, .052); h = r.uniform(*hs); lean = 0
        if x+t > x1: break
        k = (k+r.choice((1, 2, 3))) % len(ms); m = ms[k]
        with G((x+t/2, y, z+h/2), (0, lean, 0)):
            box((t, .17, h), m, bevel=.007); 
            for q in (.30, -.30): box((t*1.02, .172, .010), p.gold, (0, 0, h*q), bevel=.001, seg=1)
        x += t+.0025
def rug(rings, loc=(0, 0, 0), sx=1, sy=1, fringe=None):
    z = .008
    with part('rug', 'up', loc):
        for i, (r, m) in enumerate(rings): o = cyl(r, .012, m, (loc[0], loc[1], z+i*.0035), n=56, bevel=.005); o.scale = (sx, sy, 1)
def plant(p, loc, s=1.0, n=11, seed=0, pot=None, wild=1.0, name='plant'):
    r = random.Random(seed)
    with part(name, 'up', loc):
        with G(loc, sc=s):
            lathe([(0, 0), (.10, 0), (.115, .02), (.145, .20), (.158, .20), (.160, .235), (.135, .235), (.130, .19), (0, .19)], pot or p.pot, n=28); A = [Leaves(), Leaves()]
            for i in range(n): a = i*2.4; u = i/n; A[i % 2].add((0, 0, .19), (math.cos(a)*(.9-.7*u), math.sin(a)*(.9-.7*u), 1.0+.8*u), (0, 0, 1), r.uniform(.34, .52)*wild, .075, .010, .55-.4*u, 7, 6, .8)
            [q.done(m) for q, m in zip(A, (p.leaf, p.leaf2))]
def teddy(p, loc, s=1.0, rz=0, rx=0):
    with G(loc, (rx, 0, rz), s):
        ball(.11, p.fur, (0, 0, .115), (1, .88, 1.05), 22); ball(.072, p.furl, (0, -.052, .110), (1, .72, 1.1), 18); ball(.095, p.fur, (0, -.008, .285), (1.06, .96, .96), 24); ball(.042, p.furl, (0, -.082, .262), (1.1, .9, .85), 16); ball(.016, p.ink, (0, -.120, .276), (1.2, .8, .85), 10)
        for q in (-1, 1): ball(.038, p.fur, (q*.074, .004, .362), (1, .6, 1), 14); ball(.024, p.furl, (q*.074, -.014, .362), (1, .5, 1), 10); ball(.012, p.ink, (q*.036, -.090, .304), n=10); ball(.045, p.fur, (q*.112, -.030, .165), (.85, .9, 1.5), 14, (20, q*28, 0)); ball(.052, p.fur, (q*.072, -.088, .045), (.95, 1.35, .95), 16); ball(.030, p.furl, (q*.074, -.150, .047), (1, .4, 1), 12)
        torus(.066, .016, p.red, (0, -.006, .205), n=22, m=8); [ball(.026, p.red, (q*.030, -.078, .200), (1.2, .6, .8), 10) for q in (-1, 1)]
def striped_ball(ms, r, loc):
    n = len(ms); N = 24
    for k, m in enumerate(ms):
        P = [[(r*math.sin(math.pi*j/16)*math.cos(6.2832*(k+i/6)/n), r*math.sin(math.pi*j/16)*math.sin(6.2832*(k+i/6)/n), -r*math.cos(math.pi*j/16)) for j in range(17)] for i in range(7)]; o = grid_surface(P, m); o.location = loc; o.rotation_euler = (.5, .3, 0); o['look'] = None
def car(p, m, loc, s=1.0, rz=0):
    with G(loc, (0, 0, rz), s):
        soft((.34, .17, .085), m, (0, 0, .075), k=5, n=6); soft((.18, .145, .10), m, (-.015, 0, .145), k=5, n=6); box((.13, .150, .045), gl('#7fb4cc', '#c4e2ee', .8), (-.015, 0, .150), bevel=.012); [cyl(.040, .032, p.ink, (x, y+.016, .040), (90, 0, 0), n=18, bevel=.008) for x in (-.10, .10) for y in (-.078, .078)]; [cyl(.018, .036, p.steel, (x, y+.018, .040), (90, 0, 0), n=12, bevel=.004) for x in (-.10, .10) for y in (-.078, .078)]; [ball(.016, p.glow, (.168, y, .080), n=10) for y in (-.05, .05)]
def block(m, s, loc, rz=0, sym=None):
    with G(loc, (0, 0, rz)): box((s, s, s), m, (0, 0, s/2), bevel=.012); sym and sym(s)
def bunting(p, a, b, d, n, ms, w=.13, h=.15):
    with part('bunting', 'wall', ((a[0]+b[0])/2, BACK, a[2])):
        P = sag(a, b, d); tube(P, .006, p.cream, 5)
        for i in range(n): c, t = at(P, (i+.5)/n); prism([(-w/2, 0), (w/2, 0), (0, -h)], .008, ms[i % len(ms)], (c.x, c.y-.006, c.z), (0, -math.degrees(math.atan2(t.z, t.x)), 0), bevel=.003, seg=1)
def bulbline(pts, n, size=.045, cord=None):
    if cord: tube(pts, .006, cord, 5)
    return [(*(at(pts, (i+.5)/n)[0]-Vector((0, 0, .022))), i % 5, size) for i in range(n)]

# ---------- 1  tidy my room ----------
def tidy():
    p = pal(); wall = M('#8fb5a6', '#b9d3c4', 'wall', .62); trim = M('#e6dcc8', '#f8f1e2', 'wood', .8, gloss=.1); pages(p, M('#b98550', '#dcae76', 'wood', .55, gloss=.22), wall, True, trim, trim)
    window(p, -.98, 1.42, .72, .74, p.white, stars=16, moon=(.18, .16, .085), curtain=p.mustard)
    with part('shelf', 'wall', (.42, BACK, 1.36)):
        box((1.05, .22, .045), p.oak, (.42, BACK-.11, 1.28), bevel=.01); [prism([(0, 0), (.13, 0), (0, -.13)], .03, p.oak, (x, BACK-.02, 1.26), (0, 0, -90), bevel=.004) for x in (.05, .80)]; bookrow(p, -.06, .36, BACK-.11, 1.305, (.19, .27), 3); ball(.085, p.blue, (.50, BACK-.11, 1.44), n=26); torus(.105, .008, p.gold, (.50, BACK-.11, 1.44), (90, 0, 25), 28, 6); cyl(.055, .02, p.gold, (.50, BACK-.11, 1.305), n=18); cyl(.008, .05, p.gold, (.50, BACK-.11, 1.32), n=8)
        with G((.79, BACK-.12, 1.305)): lathe([(0, 0), (.045, 0), (.050, .06), (.030, .10), (.020, .16), (0, .24)], p.red, n=18); [prism([(0, 0), (.055, -.02), (0, .09)], .010, p.white, (0, 0, .02), (0, 0, a), bevel=.002) for a in (0, 120, 240)]; ball(.018, gl('#7fb4cc', '#c4e2ee', .8), (0, -.036, .12), (1, .6, 1), 10)
    clock(p, 1.30, 1.62, .19, 10, 10, p.red); bunting(p, (-1.5, BACK-.03, 2.14), (1.5, BACK-.03, 2.14), .13, 13, [p.red, p.mustard, p.blue, p.cream, p.teal]); rug([(.86, p.cream), (.80, p.blue), (.64, p.cream), (.58, p.teal), (.40, p.cream), (.34, p.mustard)], (-.10, -.28, 0), 1.12, .80)
    # the toy box with its lid
    bx, by = 1.10, .36; tb = M('#3f6f9f', '#6a97c2', 'wood', .8, gloss=.25)
    with part('box', 'up', (bx, by, 0)):
        for s in (-1, 1): box((.80, .045, .42), tb, (bx, by+s*.24, .25), bevel=.012, grain=0); box((.045, .46, .42), tb, (bx+s*.385, by, .25), bevel=.012, grain=1)
        box((.74, .46, .04), tb, (bx, by, .06), bevel=.006); [box((.07, .07, .06), p.oak, (bx+a*.34, by+b*.20, .03), bevel=.012) for a in (-1, 1) for b in (-1, 1)]; box((.86, .035, .05), p.pale, (bx, by-.262, .44), bevel=.010); bevstar(.105, .028, p.mustard, (bx, by-.268, .245))
        with G((bx, by+.26, .47), (-68, 0, 0)): box((.86, .54, .05), tb, (0, -.02, 0), bevel=.014, grain=0); box((.90, .06, .062), p.pale, (0, -.27, 0), bevel=.012)
    # a low chest of drawers under the window
    cx, cy = -1.05, .70
    with part('chest', 'up', (cx, cy, 0)):
        box((.88, .42, .56), p.pale, (cx, cy, .33), bevel=.016, grain=0); box((.96, .48, .045), p.oak, (cx, cy, .63), bevel=.012, grain=0); [box((.055, .055, .10), p.oak, (cx+a*.38, cy+b*.16, .04), bevel=.01) for a in (-1, 1) for b in (-1, 1)]
        for i, m in enumerate((p.red, p.mustard)):
            for s in (-1, 1): box((.40, .02, .225), p.white, (cx+s*.215, cy-.215, .205+i*.25), bevel=.010); ball(.022, m, (cx+s*.215, cy-.238, .205+i*.25), n=12)
        for i, m in enumerate((p.teal, p.cream, p.pink)): soft((.30, .22, .045), m, (cx-.22, cy, .675+i*.043), k=6, n=5)
    plant(p, (cx+.26, cy, .655), .62, 11, 4)
    # what lies about
    with part('teddy', 'move', (-.52, -.42, 0)): teddy(p, (-.52, -.42, 0), 1.0, -24)
    with part('ball', 'move', (.40, -.62, .13)): striped_ball([p.red, p.cream, p.blue, p.cream, p.mustard, p.cream], .13, (.40, -.62, .13))
    with part('car', 'move', (-1.02, -.20, 0)): car(p, gl('#c9803a', '#e8a560', .5), (-1.02, -.20, 0), .95, 28)
    with part('blocks', 'move', (-.05, -.86, 0)): block(p.green, .13, (-.05, -.86, 0), 18)
    with part('block2', 'move', (-1.20, -.74, 0)): block(p.lilac, .13, (-1.20, -.74, 0), -14)
    return dict(at=dict(box=(bx, .44, -by)))
def bevstar(r, t, m, loc, k=5, inner=.54):
    pts = [((r if i % 2 == 0 else r*inner)*math.sin(math.pi*i/k), (r if i % 2 == 0 else r*inner)*math.cos(math.pi*i/k)) for i in range(2*k)]; return prism(pts, t, m, loc, bevel=t*.35, seg=2)

def lampshade(p, x, y, z, r0, r1, h, m): lathe([(r0, 0), (r1, h), (r1-.012, h), (r0-.012, 0)], m, (x, y, z), n=36)
SHADE = lambda k=1.1: M('#e8b86a', '#ffdf9e', 'felt', 2, emit=k, col='#ffc873')
def stand(p, x, y, h=1.62, name='lamp'):
    """a floor lamp that can be switched off"""
    with part(name, 'up', (x, y, 0)):
        lathe([(0, 0), (.15, 0), (.15, .015), (.05, .035), (.016, .07), (.013, h-.24), (0, h-.24)], p.gold, (x, y, 0), n=28); lampshade(p, x, y, h-.34, .225, .135, .32, SHADE())
    lamp((x, y, h-.20), 20, '#ffcf94', .10); return (x, y, h-.18, 6, .42)
def armchair(p, m, m2, loc, rz=0):
    with part('chair', 'up', loc):
        with G(loc, (0, 0, rz)):
            soft((.98, .80, .22), m, (0, .02, .19), k=5); soft((.66, .62, .16), m2, (0, -.075, .315), k=4.5, puff=.10, pipe=m); soft((.92, .24, .92), m, (0, .335, .62), rot=(-9, 0, 0), k=4.6, puff=.05); soft((.62, .18, .56), m2, (0, .215, .66), rot=(-11, 0, 0), k=4.2, puff=.14)
            for s in (-1, 1): soft((.19, .78, .42), m, (s*.405, -.015, .36), k=4.4, puff=.05); cyl(.105, .05, m2, (s*.405, -.372, .50), (90, 0, 0), n=26, bevel=.018); 
            [cyl(.028, .10, p.oak, (a*.38, b*.30, 0), r2=.036, n=14, bevel=.006) for a in (-1, 1) for b in (-1, 1)]
def mug(m, x, y, z, s=1.0): lathe([(0, 0), (.036, 0), (.042, .008), (.042, .085), (.036, .085), (.035, .012), (0, .012)], m, (x, y, z), n=26, sc=s); o = torus(.026, .007, m, (x+.052*s, y, z+.045*s), (90, 0, 0), 18, 7, sc=s)

# ---------- 2  read more books ----------
def read():
    p = pal(); wall = M('#c08c7c', '#dcb3a3', 'wall', .62); trim = M('#e6dcc8', '#f8f1e2', 'wood', .8, gloss=.1); pages(p, M('#a97747', '#cf9d68', 'wood', .55, gloss=.22), wall, True, trim, trim); bulbs = []
    x0, x1, H = -1.48, -.50, 1.92
    with part('bookcase', 'up', (-.99, .82, 0)):
        for x in (x0, x1): box((.045, .30, H), p.pale, (x, .83, H/2), bevel=.010, grain=2)
        box((1.08, .33, .05), p.oak, (-.99, .83, H+.01), bevel=.012); box((x1-x0, .015, H), p.pale, (-.99, .975, H/2), bevel=.003); box((1.02, .30, .09), p.pale, (-.99, .83, .045), bevel=.010)
        for i, z in enumerate((.09, .53, .97, 1.41)): box((x1-x0, .28, .035), p.pale, (-.99, .84, z+.015), bevel=.006, grain=0)
        bookrow(p, x0+.05, x1-.32, .82, .125, (.25, .33), 2); bookrow(p, x0+.05, x1-.04, .82, .565, (.24, .34), 5); bookrow(p, x0+.36, x1-.04, .82, 1.005, (.24, .33), 9); bookrow(p, x0+.05, x1-.38, .82, 1.445, (.24, .34), 12)
        for i, (m, w) in enumerate(((p.blue, .24), (p.red, .22), (p.cream, .20))): book(m, p.page, .20, w, .045, (x1-.19, .82, .125+i*.047), (0, 0, 90+i*7))
        ball(.10, p.teal, (x0+.18, .80, 1.11), n=26); torus(.122, .009, p.gold, (x0+.18, .80, 1.12), (90, 0, 25), 28, 6); cyl(.06, .02, p.gold, (x0+.18, .80, 1.003), n=18)
        teddy(p, (x1-.20, .80, 1.443), .72, 10)
    window(p, .42, 1.55, .78, .62, p.white, stars=14, moon=(-.20, .10, .080), seed=5); 
    with part('curtain', 'wall', (.42, BACK, 1.5)):
        tube([(-.16, BACK-.10, 1.99), (1.0, BACK-.10, 1.99)], .013, p.gold, 8)
        for s in (-1, 1): drape(p.teal, .42+s*.49, 1.98, 1.06, .24, s)
    rug([(.92, p.cream), (.86, p.red), (.72, p.cream), (.67, p.mustard), (.34, p.cream), (.29, p.red)], (.30, -.36, 0), 1.18, .82)
    armchair(p, M('#b98436', '#dcae5c', 'felt', 1.4, sheen=.4), M('#d9a94f', '#f0cd84', 'felt', 1.4, sheen=.4), (.30, .28, 0), -6); bulbs.append(stand(p, 1.16, .66, 1.66))
    tx, ty = 1.14, -.10
    with part('table', 'up', (tx, ty, 0)): cyl(.27, .035, p.oak, (tx, ty, .42), n=44, bevel=.012); cyl(.026, .40, p.oak, (tx, ty, .03), n=16); cyl(.17, .03, p.oak, (tx, ty, 0), n=32, bevel=.01); mug(p.red, tx+.14, ty-.08, .455); book(p.lilac, p.page, .20, .26, .045, (tx-.06, ty+.02, .456), (0, 0, 14))
    for i, (m, r) in enumerate(((p.blue, -9), (p.green, 12), (p.red, -4), (p.mustard, 9))):
        with part(f'pile{i}', 'move', (tx-.06, ty+.02, .504+i*.047)): book(m, p.page, .20, .26, .045, (tx-.06, ty+.02, .504+i*.047), (0, 0, 14+r))
    plant(p, (-.28, .80, 0), 1.0, 13, 8, wild=1.2)
    return dict(bulbs=bulbs)

# ---------- 3  eat more fruit ----------
def apple(p, m, loc, r=.062, bites=(), rot=(0, 0, 0)):
    with G(loc, rot):
        o = lathe([(0, -.80*r), (.30*r, -.90*r), (.62*r, -.78*r), (.92*r, -.30*r), (1.02*r, .18*r), (.88*r, .62*r), (.50*r, .86*r), (.22*r, .78*r), (0, .60*r)], m, (0, 0, 0), n=26, smooth=180); fl = M('#efd9a4', '#fbf0cf', 'clay', 2)
        for b in bites:
            c = ball(r*.62, fl, (b[0]*r, b[1]*r, b[2]*r), n=18); md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; md.solver = 'EXACT'; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); o.modifiers.clear(); o.data = me; bpy.data.objects.remove(c); o['uv'] = 0
        tube([(0, 0, .60*r), (.05*r, 0, .95*r), (.16*r, 0, 1.22*r)], .07*r, p.dark, 6); l = Leaves(); l.add((.08*r, 0, 1.0*r), (.9, -.3, .5), (0, 0, 1), .75*r, .26*r, .05*r, .4, 5, 6); l.done(p.leaf2)
def banana(m, loc, rot, s=1.0, tip=None):
    P = [(.150*math.cos(a), 0, .150*math.sin(a)) for a in [math.pi*(1.16+.68*i/14) for i in range(15)]]
    with G(loc, rot, s): tube(P, .030, m, 10, rad=lambda t: .30+.75*math.sin(math.pi*min(1, max(0, .08+.86*t)))**.55); [ball(.011, tip, q, n=8) for q in (P[0], P[-1])]
def orange(p, m, loc, r=.062): o = ball(r, m, loc, (1, 1, .94), 24); cyl(.007, .006, p.leaf, (loc[0], loc[1], loc[2]+r*.93), n=7, bevel=.001)
def fruit():
    p = pal(); wall = M('#d9bd8a', '#f0dcb4', 'wall', .62); tile = M('#7fae9a', '#a9cdbb', 'clay', 1.4, gloss=.45); trim = p.white; pages(p, M('#b98a5a', '#d8ad7c', 'wood', .5, gloss=.25), wall, True)
    with part('tiles', 'back', (0, BACK, 0)):
        for j in range(4):
            for i in range(20): box((.151, .014, .151), tile if (i+j) % 2 else p.white, (-1.482+i*.156, BACK-.012, .80+j*.156), bevel=.006, seg=1)
    # the long kitchen shelf unit behind
    with part('kitchen', 'up', (-.55, .78, 0)):
        green = M('#4f8573', '#79ab97', 'wood', .7, gloss=.2)
        for i in range(4): x = -1.34+i*.53; box((.515, .40, .66), green, (x, .78, .37), bevel=.010); box((.43, .02, .50), green, (x, .575, .39), bevel=.012); ball(.020, p.gold, (x+.16, .555, .58), n=12)
        box((2.20, .47, .045), p.oak, (-.545, .765, .725), bevel=.012, grain=0); box((2.08, .34, .06), p.dark, (-.545, .80, .03), bevel=.004)
        with G((-1.20, .76, .748)):                                       # a kettle
            lathe([(0, 0), (.115, 0), (.128, .02), (.118, .11), (.070, .165), (0, .172)], p.red, n=32); ball(.020, p.oak, (0, 0, .188), n=12); tube([(.09, 0, .07), (.155, 0, .11), (.175, 0, .165)], .018, p.red, 9, rad=lambda t: 1.15-.45*t); tube([(-.075, 0, .15), (-.06, 0, .25), (.06, 0, .25), (.075, 0, .15)], .010, p.oak, 8)
        for i, (m, h) in enumerate(((p.cream, .21), (p.mustard, .17), (p.pink, .14))): cyl(.062, h, m, (-.82+i*.16, .84, .748), n=26, bevel=.012); cyl(.066, .025, p.oak, (-.82+i*.16, .84, .748+h), n=26, bevel=.008)
    with part('board', 'wall', (-.62, BACK, 1.62)):
        box((1.55, .20, .04), p.oak, (-.62, BACK-.10, 1.56), bevel=.010)
        for i, m in enumerate((p.blue, p.white, p.red, p.white, p.mustard)): c = -1.24+i*.25; cyl(.108, .012, p.white, (c, BACK-.030, 1.695), (78, 0, 0), n=34, bevel=.004); cyl(.070, .008, m, (c, BACK-.046, 1.692), (78, 0, 0), n=30, bevel=.002)
        for i, m in enumerate((p.teal, p.pink, p.cream, p.blue)): cyl(.005, .05, p.gold, (-1.18+i*.30, BACK-.10, 1.495), n=6, bevel=.001); mug(m, -1.18+i*.30, BACK-.10, 1.40, 1.05)
    window(p, 1.02, 1.42, .74, .80, p.white, sky=M('#86b4d6', '#b9d8ea', 'clay', .5), moon=(.20, .20, .085), curtain=p.red)
    with part('crate', 'up', (1.10, .72, 0)):
        for j in range(3): [box((.62, .022, .085), p.pale, (1.10, .72+s*.19, .07+j*.105), bevel=.006, grain=0) for s in (-1, 1)]; [box((.022, .36, .085), p.pale, (1.10+s*.30, .72, .07+j*.105), bevel=.006, grain=1) for s in (-1, 1)]
        [box((.035, .035, .34), p.oak, (1.10+a*.275, .72+b*.165, .17), bevel=.006) for a in (-1, 1) for b in (-1, 1)]; box((.58, .36, .02), p.pale, (1.10, .72, .03), bevel=.004)
        om = M('#d9822c', '#f0a54e', 'clay', 2, gloss=.25); [orange(p, om, (1.10+(i-2)*.115+(.055 if j % 2 else 0), .72+(j-1)*.105, .30+.045*((i*2+j) % 3 == 0)), .064) for i in range(5) for j in range(3) if not (i == 4 and j == 1)]
    # the table in front of the girl
    T = .60
    with part('table', 'up', (0, -.42, 0)):
        box((2.10, .74, .05), p.oak, (0, -.42, T-.025), bevel=.016, grain=0); box((1.90, .58, .09), p.pale, (0, -.42, T-.09), bevel=.008, grain=0); [cyl(.045, T-.06, p.pale, (a*.94, -.42+b*.28, 0), r2=.055, n=18, bevel=.01) for a in (-1, 1) for b in (-1, 1)]
        with using(w=1.3): box((.62, .765, .012), p.cream, (-.44, -.42, T+.004), bevel=.004); [box((.62, .012, .013), p.red, (-.44, -.42+s*.33, T+.0055), bevel=.002, seg=1) for s in (-1, 1)]
        cyl(.150, .014, p.white, (.36, -.50, T), n=40, bevel=.006); torus(.140, .009, p.blue, (.36, -.50, T+.016), n=40, m=8)
    fx, fy = -.44, -.42; red = gl('#b03a36', '#d4635a', .45); grn = gl('#7f9f3c', '#a9c561', .45); org = M('#d9822c', '#f0a54e', 'clay', 2, gloss=.25); yel = M('#d9aa33', '#f2d06a', 'clay', 1, gloss=.25); pur = gl('#6b3f74', '#94649c', .5)
    with part('bowl', 'up', (fx, fy, T)):
        lathe([(0, 0), (.11, 0), (.12, .015), (.20, .060), (.285, .150), (.300, .158), (.288, .166), (.200, .080), (.10, .038), (0, .034)], M('#4a72a6', '#7fa3cc', 'clay', 1, gloss=.55), (fx, fy, T+.010), n=48); torus(.293, .009, p.white, (fx, fy, T+.171), n=48, m=7)
        z = T+.135
        for m, a, r, h, k in ((red, 200, .17, .02, 0), (grn, 262, .165, .03, 0), (red, 330, .17, .02, 0), (org, 20, .17, .02, 1), (org, 100, .16, .03, 1), (red, 150, .16, .035, 0), (grn, 60, .05, .115, 0), (org, 185, .075, .110, 1), (red, 300, .075, .115, 0)):
            q = math.radians(a); c = (fx+r*math.cos(q), fy+r*math.sin(q), z+h); orange(p, m, c, .064) if k else apple(p, m, c, .065, rot=(12*math.sin(q), 10*math.cos(q), a))
        for i, a in enumerate((-9, 9, 25)): banana(yel, (fx+.05+i*.008, fy+.085+i*.026, z+.225-i*.004), (-14+i*4, 0, 196+a*.6), 1.05, p.dark)
        r = random.Random(4)
        for i in range(26): t = i/26; q = i*2.4; ball(.022, pur, (fx-.225+.040*(1-t*.6)*math.cos(q)*1.2, fy-.175+.034*(1-t*.6)*math.sin(q), T+.165-t*.125), n=10)
    for k, b in enumerate(((), ((-.10, -1.05, .30),), ((-.10, -1.05, .30), (-.95, -.62, -.10), (.70, -.85, .05)))):
        with part(f'apple{k}', 'move', (.36, -.50, T+.075)): apple(p, red, (.36, -.50, T+.075), .070, b)
    with part('banana', 'move', (.72, -.36, T+.03)): banana(yel, (.72, -.36, T+.036), (90, 0, 24), 1.0, p.dark)
    with part('pear', 'move', (.80, -.58, T+.07)): lathe([(0, -.065), (.040, -.060), (.062, -.022), (.056, .020), (.034, .062), (.022, .092), (0, .100)], grn, (.80, -.58, T+.070), n=24, smooth=180); tube([(.80, -.58, T+.165), (.808, -.58, T+.195)], .005, p.dark, 6)
    return dict(at=dict(plate=(.36, T+.075, .50)))

# ---------- 4  learn to swim ----------
def swim():
    p = pal(); wall = M('#9cc7cb', '#c9e2e2', 'clay', .5); tl = M('#7fb6c0', '#a9d2d8', 'clay', 1.4, gloss=.45); deck = M('#d9c6a6', '#efe0c6', 'clay', 1.2, gloss=.15); pages(p, deck, wall); blue = M('#3f8fae', '#6fb6cc', 'clay', 1.4, gloss=.5); white = M('#e6e4dc', '#fbfaf4', 'clay', 1, gloss=.35)
    with part('tiles', 'back', (0, BACK, 0)):
        for j in range(3):
            for i in range(16): box((.190, .012, .190), (tl, white, blue)[(i+j*2) % 3 if j == 1 else (0 if (i+j) % 2 else 1)], (-1.4625+i*.195, BACK-.012, .60+j*.195), bevel=.008, seg=1)
    X, Y0, Y1, H = 1.46, -1.06, .42, .46
    with part('pool', 'up', (0, (Y0+Y1)/2, 0)):
        n = 15
        for i in range(n):
            for j in range(2): box((2*X/n-.006, .04, H/2-.03), (blue, tl)[(i+j) % 2], (-X+(i+.5)*2*X/n, Y0, .115+j*.20), bevel=.006, seg=1)
        for s in (-1, 1): box((.05, Y1-Y0, H-.04), blue, (s*X, (Y0+Y1)/2, H/2), bevel=.006)
        box((2*X, .05, H-.04), blue, (0, Y1, H/2), bevel=.006); box((2*X, Y1-Y0, .03), M('#58b3c0', '#86d0d6', 'clay', 1, gloss=.2), (0, (Y0+Y1)/2, .14), bevel=.002)
        for y in (Y0, Y1): box((2*X+.20, .17, .055), white, (0, y, H+.005), bevel=.020)
        for s in (-1, 1): box((.17, Y1-Y0-.10, .055), white, (s*(X+.015), (Y0+Y1)/2, H+.005), bevel=.020)
    with part('ladder', 'up', (1.18, .42, 0)):
        for s in (-1, 1): tube([(1.18+s*.15, .60, .47), (1.18+s*.15, .60, .92), (1.18+s*.15, .56, .99), (1.18+s*.15, .46, 1.0), (1.18+s*.15, .37, .97), (1.18+s*.15, .345, .90), (1.18+s*.15, .345, .30)], .020, p.steel, 10)
        box((.28, .07, .025), p.steel, (1.18, .335, .52), bevel=.008)
    with part('buoy', 'wall', (.98, BACK, 1.62)):
        with G((.98, BACK-.055, 1.62)):
            for i in range(8): a0 = 6.2832*i/8; grid_surface([[((.185+.055*math.cos(6.2832*j/12))*math.cos(a0+k*.7854/6), .055*math.sin(6.2832*j/12), (.185+.055*math.cos(6.2832*j/12))*math.sin(a0+k*.7854/6)) for j in range(12)] for k in range(7)], white if i % 2 else p.red, False, True)
            torus(.245, .009, p.cream, rot=(90, 0, 0), n=44, m=6)
    window(p, -.62, 1.66, 1.25, .62, white, sky=M('#8dbcd9', '#c0dcec', 'clay', .5), moon=(.38, .10, .095)); 
    with part('hills', 'wall', (-.62, BACK, 1.4)): sn = M('#dfe9f2', '#ffffff', 'clay', .8); prism([(-.61, 0), (.61, 0), (.61, .10), (.35, .20), (.05, .12), (-.25, .23), (-.61, .12)], .010, sn, (-.62, BACK-.026, 1.36), bevel=.002, seg=1); [prism([(-.055, 0), (.055, 0), (0, .19)], .008, p.leaf, (x, BACK-.031, z), bevel=.002, seg=1) for x, z in ((-1.05, 1.44), (-.95, 1.46), (-.33, 1.46), (-.60, 1.42))]
    bunting(p, (-1.5, BACK-.03, 2.17), (1.5, BACK-.03, 2.17), .09, 15, [p.red, p.cream, p.blue, p.cream, p.mustard], .11, .12)
    with part('bench', 'up', (-.95, .75, 0)):
        box((.92, .24, .04), p.oak, (-.95, .77, .30), bevel=.010, grain=0); [box((.05, .20, .28), white, (-.95+s*.38, .77, .14), bevel=.01) for s in (-1, 1)]
        for i, m in enumerate((p.mustard, p.cream, p.pink)): soft((.32, .20, .055), m, (-1.17, .77, .345+i*.052), k=6, n=5)
        ball(.075, p.red, (-.72, .77, .395), n=22)
    lane = [((-X+.05+i*.071), M('#a93f42', '#c9605c', 'clay', 1, gloss=.4) if (i//3) % 2 else white) for i in range(41)]
    with part('lane', 'up', (0, -.86, .42)): [cyl(.026, .058, m, (x-.029, -.84, .455), (0, 90, 0), n=12, bevel=.012) for x, m in lane]
    with part('lane2', 'up', (0, .24, .42)): [cyl(.026, .058, m, (x-.029, .27, .455), (0, 90, 0), n=12, bevel=.012) for x, m in lane]
    with part('board', 'move', (0, -.30, .49)):
        with G((0, -.30, .49)): prism([(-.17, -.20), (.17, -.20), (.17, .14), (.12, .215), (.05, .245), (-.05, .245), (-.12, .215), (-.17, .14)], .045, M('#d9a23c', '#f2ca72', 'clay', 1, gloss=.2), (0, 0, 0), (-90, 0, 0), bevel=.014, seg=3); prism([(-.05, -.02), (.05, -.02), (0, .10)], .006, p.red, (0, 0, .0455), (-90, 0, 0), bevel=.002)
    return dict(at=dict(water=(X-.03, .455, -Y0-.02, -Y1+.03)))

# ---------- 5  walk my dog every day ----------
SNOW = lambda: M('#d3dfee', '#fdfeff', 'clay', .8, sheen=.45)
def snowfloor(m, hole=None):
    n, k = 78, 56; P = []
    for i in range(n+1):
        x = -W2+.07+(2*W2-.14)*i/n; row = []
        for j in range(k+1):
            y = FRONT+.07+(BACK-FRONT-.14)*j/k; e = min(1, min(x+W2-.07, W2-.07-x, y-FRONT-.07, BACK+.2-y)/.14); z = .012+.055*math.sin(min(1, max(0, e))*1.5708)*(1+.55*mn.noise(Vector((x*1.6, y*1.6, 0))))
            if hole: z -= hole(x, y)
            row.append((x, y, z))
        P.append(row)
    return grid_surface(P, m)
def sm(a, b, v): t = min(1, max(0, (v-a)/(b-a))); return t*t*(3-2*t)
def walk():
    p = pal(); t = town.palette(); town.BULBS.clear(); sky = M('#6d8fc4', '#8fb0da', 'clay', .4); pages(p, p.white, sky); sn = SNOW(); r = random.Random(3); C = (0, .02); RX, RY = 1.10, .62
    def ring(x, y): d = math.hypot((x-C[0])/RX, (y-C[1])/RY); return .034*(1-sm(.10, .20, abs(d-1)*.62))
    foot = [(C[0]+RX*math.sin(a)+q*.05*math.sin(a), C[1]-RY*math.cos(a)-q*.05*math.cos(a), a) for i in range(46) for a, q in ((6.2832*i/46, 1 if i % 2 else -1),)]
    def hole(x, y): return ring(x, y)+sum(.020*math.exp(-(((x-a)*math.cos(q)+(y-b)*math.sin(q))/.052)**2-((-(x-a)*math.sin(q)+(y-b)*math.cos(q))/.028)**2) for a, b, q in foot if abs(x-a) < .15 and abs(y-b) < .15)
    with part('snow', 'floor', (0, BACK, 0)), using(w=1.2): snowfloor(sn, hole)
    with part('sky', 'back', (0, BACK, 0)):
        cyl(.17, .012, p.glow, (.98, BACK-.010, 1.80), (90, 0, 0), n=44, bevel=.004); far = M('#a9c0de', '#c4d6ea', 'clay', .6); near = M('#cfdcec', '#eef4fb', 'clay', .6)
        prism([(-1.58, .05)]+[(-1.58+3.16*i/40, .98+.16*math.sin(i*.33+.5)+.07*math.sin(i*.8)) for i in range(41)]+[(1.58, .05)], .014, far, (0, BACK-.020, 0), bevel=.003, seg=1); prism([(-1.58, .05)]+[(-1.58+3.16*i/40, .66+.12*math.sin(i*.28+2.6)+.05*math.sin(i*.7)) for i in range(41)]+[(1.58, .05)], .014, near, (0, BACK-.042, 0), bevel=.003, seg=1)
        for x, z, s in ((-1.25, 2.02, 1), (-.55, 1.88, .8), (.35, 2.05, .9)):
            for a, b, q in ((-.13, 0, .055), (0, .03, .080), (.13, 0, .055), (.05, -.012, .06)): ball(q*s, near, (x+a*s, BACK-.008, z+b*s), (1.25, .25, .8), 14)
    for i, (x, z, w, h, m, rf) in enumerate(((-.62, .80, .30, .24, '#b5655c', '#7d4f4a'), (-.24, .74, .26, .30, '#d0a25a', '#8a5a44'), (.48, .76, .32, .24, '#6f8fae', '#56607e'))):
        with part(f'house{i}', 'wall', (x, BACK, z)):
            y = BACK-.075; hm = M(m, mix(m, '#ffffff', .18), 'wood', 1.6); box((w, .06, h), hm, (x, y, z+h/2), bevel=.006); prism([(-w/2-.04, 0), (w/2+.04, 0), (0, .17)], .075, sn, (x, y-.038, z+h), bevel=.008); prism([(-w/2-.02, 0), (w/2+.02, 0), (0, .125)], .080, hm, (x, y-.041, z+h-.004), bevel=.002, seg=1)
            for s in (-1, 1): box((.055, .01, .075), p.glow, (x+s*w*.24, y-.033, z+h*.60), bevel=.002, seg=1); box((.075, .008, .012), p.white, (x+s*w*.24, y-.036, z+h*.60-.043), bevel=.002, seg=1)
            box((.06, .01, .12), M(rf, mix(rf, '#ffffff', .15), 'wood', 1), (x, y-.034, z+.06), bevel=.002, seg=1)
    for i, (x, y, H, R_) in enumerate(((-1.36, .72, 1.55, .40), (1.34, .66, 1.36, .37), (-.98, .84, .95, .26), (.96, .84, 1.10, .28))):
        with part(f'fir{i}', 'up', (x, y, 0), 'V'), G((x, y, .02), (0, 0, i*40), (1, 1, 1)): town.R.seed(i+4); town.fir_shape(t, H, R_, 8, .95, True, .10, seed=i, z0=.26)
    with part('lamp', 'up', (.02, .20, 0)), G((.02, .20, .02), sc=.72): town.street_lamp(t, 2.0, True, 2)
    lamp((.02, .20, 1.62), 13, '#ffc98a', .08)
    with part('snowman', 'up', (-.42, .22, 0)):
        for z, q in ((.13, .165), (.345, .118), (.52, .088)): ball(q, sn, (-.42, .22, z), (1, 1, .94), 26)
        [ball(.010, p.ink, (-.42+s*.032, .137, .545), n=8) for s in (-1, 1)]; lathe([(0, 0), (.013, 0), (0, .085)], town.M('#d9722a', '#f0964e', 'clay', 1), (-.42, .135, .52), (90, 0, 0), n=10); [ball(.012, p.ink, (-.42, .22-.115+.0*i, .30+i*.055), n=8) for i in range(3)]; torus(.080, .022, p.red, (-.42, .22, .445), n=26, m=8); box((.045, .02, .15), p.red, (-.375, .115, .38), (12, 0, -14), bevel=.008); cyl(.105, .014, p.ink, (-.42, .22, .592), (0, 8, 0), n=26, bevel=.004); cyl(.068, .11, p.ink, (-.42, .22, .600), (0, 8, 0), r2=.074, n=26, bevel=.008); [tube([(-.42+s*.10, .20, .38), (-.42+s*.21, .17, .46), (-.42+s*.27, .15, .53)], .009, p.dark, 6) for s in (-1, 1)]
    town.BULBS[:] = [b for b in town.BULBS if b[3] == 6]; return dict(bulbs=[(b[0], b[1], b[2], b[3], .40) for b in town.BULBS], at=dict(path=(C[0], .035, -C[1], RX, RY)))

# ---------- 6  brush my teeth every day ----------
def brush():
    p = pal(); wall = M('#c9b48e', '#e6d6b6', 'wall', .62); tl = M('#6fa6ae', '#9ccbd0', 'clay', 1.4, gloss=.45); wh = M('#e3e6e4', '#fbfcfa', 'clay', 1, gloss=.45); pages(p, M('#c9c2b4', '#e6e0d2', 'clay', 1.2, gloss=.25), wall)
    with part('squares', 'floor', (0, BACK, 0)):
        for i in range(8):
            for j in range(6):
                if (i+j) % 2: box((.386, .356, .006), tl, (-1.365+i*.390, FRONT+.255+j*.360, .009), bevel=.003, seg=1)
    with part('tiles', 'back', (0, BACK, 0)):
        for j in range(6):
            for i in range(17): box((.181, .012, .181), wh if j < 5 else tl, (-1.480+i*.185, BACK-.012, .10+j*.185), bevel=.007, seg=1)
        box((3.16, .04, .035), p.white, (0, BACK-.018, 1.145), bevel=.010)
    sx, sy = .72, .70
    with part('sink', 'up', (sx, sy, 0)):
        wd = M('#5a7f9f', '#86a9c4', 'wood', .8, gloss=.2); box((.92, .46, .50), wd, (sx, sy, .31), bevel=.014, grain=0); [box((.42, .02, .40), wd, (sx+s*.215, sy-.235, .31), bevel=.012, grain=2) for s in (-1, 1)]; [ball(.020, p.gold, (sx+s*.06, sy-.258, .36), n=12) for s in (-1, 1)]; [cyl(.026, .08, p.oak, (sx+a*.40, sy+b*.17, 0), n=12) for a in (-1, 1) for b in (-1, 1)]
        box((1.0, .52, .05), p.oak, (sx, sy-.01, .585), bevel=.012, grain=0); lathe([(0, .02), (.12, .02), (.19, .055), (.235, .125), (.250, .125), (.235, .06), (.17, 0), (0, 0)], wh, (sx, sy-.02, .608), n=48, sc=(1.10, .82, 1)); tube([(sx, sy+.20, .61), (sx, sy+.20, .80), (sx, sy+.17, .845), (sx, sy+.08, .855), (sx, sy+.035, .825)], .017, p.gold, 10); [cyl(.026, .035, p.gold, (sx+s*.10, sy+.20, .61), n=14, bevel=.006) for s in (-1, 1)]
        cyl(.038, .09, p.mustard, (sx-.37, sy-.10, .61), n=24, bevel=.006); [(tube([(sx-.37+a*.012, sy-.10+b*.012, .64), (sx-.37+a*.040, sy-.10+b*.030, .79)], .0065, m, 6), box((.014, .014, .040), wh, (sx-.37+a*.041, sy-.10+b*.032, .795), (0, a*12, 0), bevel=.003, seg=1)) for a, b, m in ((-1, .3, p.red), (.9, .6, p.teal))]
        soft((.11, .075, .040), p.pink, (sx+.38, sy-.11, .632), k=5, n=5)
    with part('mirror', 'wall', (sx, BACK, 1.50)):
        cyl(.37, .035, p.gold, (sx, BACK, 1.50), (90, 0, 0), n=64, bevel=.012); cyl(.335, .010, M('#9fbccc', '#cfe2ea', 'clay', .4, gloss=1.0), (sx, BACK-.032, 1.50), (90, 0, 0), n=64, bevel=.004)
    bulbs = []
    for s in (-1, 1):
        x = sx+s*.52
        with part('sconce%d' % (s > 0), 'wall', (x, BACK, 1.55)): cyl(.045, .02, p.gold, (x, BACK, 1.46), (90, 0, 0), n=20); tube([(x, BACK-.02, 1.46), (x, BACK-.09, 1.46), (x, BACK-.10, 1.50)], .010, p.gold, 8); ball(.065, SHADE(1.6), (x, BACK-.10, 1.565), n=24)
        lamp((x, BACK-.16, 1.565), 6.5, '#ffd9a6', .065); bulbs.append((x, BACK-.10, 1.565, 6, .26))
    with part('tub', 'up', (-.92, .60, 0)):
        with G((-.92, .58, 0), sc=(1.16, .74, 1)):
            lathe([(0, .10), (.30, .10), (.42, .16), (.485, .34), (.50, .50), (.540, .515), (.545, .545), (.505, .555), (.470, .535), (.450, .36), (.39, .20), (.26, .15), (0, .15)], wh, n=56); lathe([(0, .43), (.46, .43)], M('#8fcbd8', '#bfe4ea', 'clay', 1, gloss=.5), n=48); r = random.Random(2)
            for i in range(60): a = r.uniform(0, 6.28); q = math.sqrt(r.random())*.42; ball(r.uniform(.035, .075), M('#eef3f6', '#ffffff', 'clay', 2, sheen=.3), (q*math.cos(a), q*math.sin(a), .455+.045*(1-q/.45)), n=12)
        [ball(.045, p.gold, (-.92+a*.38, .58+b*.24, .05), n=14) for a in (-1, 1) for b in (-1, 1)]
        with G((-1.02, .44, .515), (0, 0, 30)): yl = gl('#e0b03a', '#f6d56e', .4); ball(.060, yl, (0, 0, .045), (1.25, .9, .85), 20); ball(.042, yl, (.040, 0, .115), n=18); ball(.018, p.red, (.085, 0, .110), (1.2, .9, .5), 10); [ball(.006, p.ink, (.068, s*.022, .130), n=8) for s in (-1, 1)]; ball(.03, yl, (-.065, 0, .075), (1, .6, .7), 10)
    with part('rail', 'wall', (-.62, BACK, 1.62)): tube([(-1.05, BACK-.07, 1.72), (-.25, BACK-.07, 1.72)], .012, p.gold, 8); [ball(.020, p.gold, (x, BACK-.07, 1.72), n=10) for x in (-1.06, -.24)]; [(soft((.27, .055, .44), m, (x, BACK-.075, 1.50), k=7, n=6), soft((.275, .060, .035), p.cream, (x, BACK-.075, 1.34), k=7, n=4)) for x, m in ((-.85, p.red), (-.47, p.teal))]
    rug([(.52, p.cream), (.47, p.red), (.36, p.cream), (.31, p.red)], (.02, -.52, 0), 1.25, .80); plant(p, (-1.38, -.05, 0), .80, 11, 6, pot=wh); 
    with part('stool', 'up', (1.34, -.10, 0)): cyl(.19, .045, p.pale, (1.34, -.10, .30), n=36, bevel=.014); [tube([(1.34+a*.10, -.10+b*.10, .31), (1.34+a*.15, -.10+b*.15, 0)], .020, p.pale, 8) for a in (-1, 1) for b in (-1, 1)]; [soft((.26, .22, .055), m, (1.34, -.10, .375+i*.052), k=6, n=5) for i, m in enumerate((p.cream, p.mustard))]
    with part('brush', 'move', (0, 0, 1)):
        with G((0, 0, 1)): tube([(0, 0, -.10), (.002, 0, 0), (0, 0, .045), (0, .003, .085)], .0095, p.red, 8, rad=lambda t: 1.15-.45*t); box((.018, .013, .046), wh, (0, -.004, .100), bevel=.004); box((.015, .020, .040), M('#8fc4d6', '#c3e2ec', 'felt', 3), (0, -.018, .100), bevel=.002, seg=1)
    return dict(bulbs=bulbs)

# ---------- 7  go to bed early ----------
def bed():
    p = pal(); wall = M('#5f6fa6', '#8492c4', 'wall', .62); trim = M('#e0d6c4', '#f4ecdc', 'wood', .8, gloss=.1); pages(p, M('#9a6b45', '#c08d60', 'wood', .55, gloss=.22), wall, True, trim, trim); bulbs = []
    window(p, .92, 1.50, .74, .78, p.white, stars=18, moon=(-.12, .14, .120), curtain=M('#8a4a68', '#b3748e', 'felt', 1.6, sheen=.4), seed=8); clock(p, -.02, 1.62, .25, 8, 0, p.mustard)
    x0, x1, yc, hw = -.76, 1.42, .30, .46; Z = .42; wd = M('#b98a58', '#dcb380', 'wood', .7, gloss=.2)
    with part('bed', 'up', (.33, yc, 0)):
        box((.07, 2*hw+.10, .98), wd, (x0, yc, .50), bevel=.030, grain=1); box((.07, 2*hw+.10, .60), wd, (x1, yc, .31), bevel=.028, grain=1); [box((x1-x0, .05, .16), wd, ((x0+x1)/2, yc+s*(hw+.005), .24), bevel=.014, grain=0) for s in (-1, 1)]; soft((x1-x0-.06, 2*hw-.03, .22), M('#e4dcd0', '#faf5ea', 'felt', 1.5), ((x0+x1)/2, yc, Z-.095), k=9, n=9)
        soft((.36, .72, .15), M('#e9e2d6', '#fffaf0', 'felt', 1.8, sheen=.3), (x0+.225, yc-.02, Z+.075), rot=(0, 16, 0), k=3.6, puff=.25, n=10); cyl(.045, .06, p.gold, (x0, yc-hw-.05, .98), n=14); cyl(.045, .06, p.gold, (x0, yc+hw+.05, .98), n=14)
        # the quilt: a patchwork that lies over the boy's legs
        cols = [M('#4a72a6', '#6f96c4', 'felt', 1.6, sheen=.4), M('#d9a94f', '#eec878', 'felt', 1.6, sheen=.4), M('#c9605c', '#dd8a82', 'felt', 1.6, sheen=.4), M('#5a9a8c', '#86bcae', 'felt', 1.6, sheen=.4), M('#e0d2ba', '#f5ecda', 'felt', 1.8, sheen=.4)]
        qx0, qx1 = -.10, x1-.05; NX, NY = 7, 6; f = 7
        def top(u, v):
            x = qx0+(qx1-qx0)*u; s = (v-.5)*2; w = hw+.055; a = abs(s); y = yc+s*w; leg = .175*math.exp(-((s*w+.02)/.20)**4)*(1-.35*sm(.35, .85, u))*(1-sm(.80, .97, u)); z = Z+.045+leg
            if a > .80: k = (a-.80)/.20; y = yc+math.copysign(.80*w+(w+.012-.80*w)*math.sin(k*1.5708), s); z -= .30*(1-math.cos(k*1.5708))
            return Vector((x, y, z+.010*mn.noise(Vector((x*4, y*4, 2)))-.014*(1-abs(math.sin(u*NX*math.pi))**.35)-.014*(1-abs(math.sin(v*NY*math.pi))**.35)))
        for i in range(NX):
            for j in range(NY): grid_surface([[top((i+a/f)/NX, (j+b/f)/NY) for b in range(f+1)] for a in range(f+1)], cols[(i*2+j*3) % 5])
        P = [[top(-.012+.0*k, v/40)+Vector((-.045*(k/5)+.02, 0, .030*math.sin(k/5*3.1416)+.010)) for v in range(41)] for k in range(6)]; grid_surface(P, M('#e9e2d6', '#fffaf0', 'felt', 1.8, sheen=.3))
        teddy(p, (x0+.30, yc+.29, Z+.03), .72, 66)
    tx, ty = -1.22, .52
    with part('night', 'up', (tx, ty, 0)):
        box((.52, .42, .40), wd, (tx, ty, .25), bevel=.014, grain=0); [box((.44, .02, .165), p.white, (tx, ty-.215, .155+i*.185), bevel=.010) for i in (0, 1)]; [ball(.018, p.gold, (tx, ty-.235, .155+i*.185), n=10) for i in (0, 1)]; box((.58, .47, .035), p.oak, (tx, ty, .465), bevel=.010); [box((.05, .05, .06), p.oak, (tx+a*.21, ty+b*.16, .025), bevel=.01) for a in (-1, 1) for b in (-1, 1)]
        with G((tx-.02, ty-.13, .483), (0, 0, 14)):                      # an alarm clock with two bells
            ac = gl('#b5433f', '#d9706a', .5); cyl(.080, .055, ac, (0, .028, .105), (90, 0, 0), n=36, bevel=.012); cyl(.064, .006, p.white, (0, -.027, .105), (90, 0, 0), n=32, bevel=.002); box((.008, .004, .034), p.ink, (-.0125, -.032, .098), (0, 240, 0), bevel=.001, seg=1); box((.006, .004, .048), p.ink, (0, -.034, .127), bevel=.001, seg=1); [(ball(.030, p.gold, (s*.050, 0, .185), (1, .8, .8), 14, (0, s*24, 0)), cyl(.008, .04, p.gold, (s*.055, 0, 0), (0, s*-22, 0), n=8)) for s in (-1, 1)]
        lathe([(0, 0), (.075, 0), (.080, .015), (.03, .04), (.045, .10), (.055, .15), (.018, .20), (.010, .27), (0, .27)], M('#5a9a8c', '#86bcae', 'clay', 1, gloss=.6), (tx+.10, ty+.05, .483), n=30); lampshade(p, tx+.10, ty+.05, .70, .160, .095, .20, SHADE())
    lamp((tx+.10, ty+.05, .82), 11, '#ffc98a', .07); lamp((tx+.10, ty-.02, .98), 5, '#ffc98a', .05); bulbs.append((tx+.10, ty+.05, .82, 6, .36))
    rug([(.70, p.cream), (.65, M('#8a4a68', '#b3748e', 'felt', 1.6, sheen=.4)), (.50, p.cream), (.45, p.mustard)], (.10, -.72, 0), 1.45, .62)
    with part('slippers', 'up', (-.62, -.62, 0)):
        for i, (x, a) in enumerate(((-.70, 8), (-.54, -6))):
            with G((x, -.60, 0), (0, 0, a)): box((.095, .22, .022), p.cream, (0, 0, .014), bevel=.010); soft((.10, .13, .075), p.red, (0, -.045, .045), k=3, n=5)
    with part('stars', 'wall', (-.95, BACK, 1.75)): [bevstar(r, .018, p.glow, (x, BACK-.024, z)) for x, z, r in ((-1.30, 1.92, .075), (-.98, 2.05, .050), (-.70, 1.86, .062), (-1.06, 1.68, .045), (-.48, 2.08, .045))]
    return dict(bulbs=bulbs, at=dict(bed=(0, Z, -yc)), amb=.92)

# ---------- 8  be kind to my brother ----------
def kind():
    p = pal(); wall = M('#d3a07c', '#eac6a4', 'wall', .62); trim = M('#e6dcc8', '#f8f1e2', 'wood', .8, gloss=.1); pages(p, M('#b08152', '#d3a472', 'wood', .55, gloss=.22), wall, True, trim, trim); bulbs = []
    cx, cy = -1.02, .50; cl = M('#e3d6be', '#fbf3e2', 'felt', 1.4, sheen=.3)
    with part('tent', 'up', (cx, cy, 0)):
        H, r0 = 1.72, .54; n = 6; top = Vector((cx, cy, H-.16)); B = [Vector((cx+r0*math.cos(math.pi/6+i*math.pi/3), cy+r0*.82*math.sin(math.pi/6+i*math.pi/3), 0)) for i in range(n)]
        for b in B: d = (top-b); tube([b, b+d*1.12], .016, p.oak, 8)
        for i in range(n):
            a, b = B[i], B[(i+1) % n]
            if i == 4:                                                    # the way in: two curtains
                for u0, u1, v0, v1 in ((0, .16, 0, .5), (1, .84, 1, .5)): grid_surface([[(a.lerp(b, u0+(u1-u0)*q*(1-t*.0))).lerp(top.lerp(a.lerp(b, .5), .0), t)*1.0+Vector((0, -.012*math.sin(q*9)*(1-t), 0)) for t in [k/12 for k in range(13)]] for q in [k/10 for k in range(11)]], cl).modifiers.new('s', 'SOLIDIFY').thickness = .010
            else: grid_surface([[a.lerp(b, q/8).lerp(top, t/10)+(a.lerp(b, q/8)-Vector((cx, cy, 0)))*(-.05*math.sin(math.pi*q/8)*(1-t/10)) for t in range(11)] for q in range(9)], cl).modifiers.new('s', 'SOLIDIFY').thickness = .010
        soft((.62, .50, .10), p.teal, (cx, cy, .055), k=5, n=7); soft((.30, .13, .26), p.mustard, (cx-.10, cy+.10, .22), (-14, 0, 12), k=3.6, puff=.25, n=8); soft((.26, .12, .22), p.red, (cx+.16, cy+.06, .20), (-16, 0, -14), k=3.6, puff=.25, n=8)
        a, b = B[4], B[5]; L = [a.lerp(top, t).lerp(b.lerp(top, t), 0)+Vector((-.02, -.03, 0)) for t in [k/8 for k in range(8)]]+[b.lerp(top, 1-t)+Vector((.02, -.03, 0)) for t in [k/8 for k in range(1, 9)]]; bulbs += bulbline(L, 15, .050, p.dark)
        for m, y in ((p.red, 0), (p.teal, 1)): prism([(0, 0), (.20, .06), (0, .12)], .008, m, (cx+(top-B[y*3]).x*0, cy, H+.02+y*0), bevel=.002, seg=1) if y == 0 else None
    lamp((cx, cy-.45, .75), 5.5, '#ffc98a', .20)
    window(p, .72, 1.42, .86, .76, p.white, stars=16, moon=(.22, .15, .085), curtain=M('#4f8a7c', '#7ab3a4', 'felt', 1.6, sheen=.4), seed=12)
    with part('low', 'up', (.92, .80, 0)):
        for x in (.38, .92, 1.46): box((.04, .32, .52), p.pale, (x, .80, .28), bevel=.010, grain=2)
        for z in (.06, .52): box((1.12, .34, .04), p.pale, (.92, .80, z), bevel=.010, grain=0)
        box((1.08, .015, .46), p.pale, (.92, .955, .29), bevel=.003); bookrow(p, .42, .78, .80, .082, (.24, .34), 4); 
        for x, m in ((1.06, p.red), (1.30, p.teal)): box((.19, .24, .19), m, (x, .78, .18), bevel=.03); cyl(.02, .01, p.gold, (x, .655, .20), (90, 0, 0), n=12, bevel=.003)
        car(p, gl('#4f86b4', '#86b4d6', .5), (.62, .76, .54), .9, 12); ball(.075, p.mustard, (1.0, .78, .615), n=22)
        for i, m in enumerate((p.red, p.blue, p.mustard, p.green, p.lilac)): torus(.080-.012*i, .019, m, (1.28, .78, .56+i*.036), n=28, m=9)
        lathe([(0, 0), (.09, 0), (.012, .015), (.010, .24), (0, .25)], p.pale, (1.28, .78, .54), n=20)
    rug([(1.02, p.cream), (.96, p.teal), (.80, p.cream), (.74, p.mustard), (.50, p.cream), (.45, p.red)], (.12, -.40, 0), 1.12, .72)
    with part('towers', 'up', (-.98, -.62, 0)): [block(m, .125, (x, y, z), a) for m, x, y, z, a in ((p.red, -1.10, -.62, 0, 12), (p.blue, -.90, -.72, 0, -20), (p.mustard, -1.09, -.62, .126, 34), (p.green, -.78, -.94, 0, 40))]
    with part('teddy', 'move', (.42, -.55, .60)): teddy(p, (.42, -.55, .60), .86)
    return dict(bulbs=bulbs)

# ---------- 9  help my mummy with Betsy ----------
def lulu():
    p = pal(); wall = M('#a996c4', '#c9badd', 'wall', .62); trim = M('#e8dfce', '#faf4e6', 'wood', .8, gloss=.1); wh = M('#e6dfd2', '#fbf7ec', 'wood', .8, gloss=.18); pages(p, M('#c09a6a', '#dfbf92', 'wood', .55, gloss=.2), wall, True, trim, trim)
    window(p, -.32, 1.52, .78, .74, p.white, sky=M('#8dbcd9', '#c0dcec', 'clay', .5), moon=(.20, .16, .090), curtain=M('#5a9a68', '#86bc90', 'felt', 1.6, sheen=.4))
    cx, cy, L, D = 1.02, .56, .98, .56
    with part('cot', 'up', (cx, cy, 0)):
        for s in (-1, 1): box((.05, D+.04, .10), wh, (cx+s*L/2, cy, .80), bevel=.024, grain=1); box((.05, D, .06), wh, (cx+s*L/2, cy, .26), bevel=.010); [box((.05, .05, .80), wh, (cx+s*L/2, cy+q*D/2, .42), bevel=.014, grain=2) for q in (-1, 1)]; [cyl(.013, .54, wh, (cx+s*L/2, cy+q, .26), n=10, bevel=.002) for q in (-.17, -.06, .06, .17)]; [cyl(.05, .04, p.lilac, (cx+s*L/2-.0, cy+q*D/2+.02, .05), (90, 0, 0), n=18, bevel=.008) for q in (-1, 1)]
        for q in (-1, 1):
            box((L, .045, .05), wh, (cx, cy+q*D/2, .80), bevel=.014, grain=0); box((L, .045, .06), wh, (cx, cy+q*D/2, .26), bevel=.010); [cyl(.013, .54, wh, (cx-L/2+.085+i*.0975, cy+q*D/2, .26), n=10, bevel=.002) for i in range(9)]
        soft((L-.06, D-.05, .12), M('#e4dcd0', '#faf5ea', 'felt', 1.5), (cx, cy, .33), k=8, n=7); soft((.24, .34, .09), p.pink, (cx+.32, cy, .42), k=4, puff=.2, n=7); soft((.46, D-.08, .07), M('#5f93c6', '#8cb8dc', 'felt', 1.6, sheen=.4), (cx-.14, cy, .41), k=6, n=7); teddy(p, (cx+.20, cy+.08, .40), .55, 0)
        tube([(cx-L/2, cy+D/2, .80), (cx-L/2, cy+D/2, 1.42), (cx-L/2+.06, cy+D/2-.03, 1.52), (cx-L/2+.24, cy+D/2-.16, 1.56)], .013, wh, 8)
    mx, my = cx-L/2+.24, cy+D/2-.16
    with part('mobile', 'move', (mx, my, 1.55)):
        torus(.17, .010, wh, (mx, my, 1.50), n=36, m=8); tube([(mx, my, 1.56), (mx, my, 1.50)], .004, wh, 5); [tube([(mx+.17*math.cos(a), my+.17*math.sin(a), 1.50), (mx, my, 1.50)], .005, wh, 5) for a in (0, 1.5708, 3.1416, 4.7124)]
        for i, (m, k) in enumerate(((p.mustard, 0), (p.lilac, 1), (p.blue, 0), (p.pink, 1), (p.green, 0), (p.mustard, 1))):
            a = i*1.0472; x, y, z = mx+.17*math.cos(a), my+.17*math.sin(a), 1.32-.05*(i % 2); tube([(x, y, 1.50), (x, y, z+.04)], .0025, p.cream, 4); bevstar(.046, .020, m, (x, y-.010, z)) if k == 0 else [ball(.026, m, (x+q*.024, y, z+w), (1, .6, 1), 10) for q, w in ((-1, 0), (0, .010), (1, 0))]
    dx, dy = -1.14, .72
    with part('dresser', 'up', (dx, dy, 0)):
        box((.80, .44, .60), wh, (dx, dy, .36), bevel=.016, grain=0); box((.88, .50, .045), p.pale, (dx, dy, .685), bevel=.012); [box((.05, .05, .08), p.pale, (dx+a*.35, dy+b*.17, .035), bevel=.01) for a in (-1, 1) for b in (-1, 1)]; [(box((.70, .02, .155), p.white, (dx, dy-.225, .155+i*.185), bevel=.010), [ball(.018, m, (dx+s*.18, dy-.245, .155+i*.185), n=10) for s in (-1, 1)]) for i, m in enumerate((p.lilac, p.green, p.pink))]
        [soft((.28, .20, .045), m, (dx-.20, dy, .732+i*.042), k=6, n=5) for i, m in enumerate((p.pink, p.cream, p.blue, p.green))]; lathe([(0, 0), (.036, 0), (.040, .01), (.040, .11), (.030, .13), (0, .13)], M('#e4e8ea', '#ffffff', 'clay', 1, gloss=.5), (dx+.14, dy-.06, .71), n=22); lathe([(.034, 0), (.034, .025), (.018, .035), (.014, .065), (0, .075)], p.blue, (dx+.14, dy-.06, .838), n=20); lathe([(0, 0), (.05, 0), (.062, .09), (.045, .15), (.050, .165), (0, .165)], p.lilac, (dx+.30, dy+.04, .71), n=24)
        lv = [Leaves(), Leaves()]; [lv[i % 2].add((dx+.30, dy+.04, .87), (math.cos(i*2.4)*.6, math.sin(i*2.4)*.6, 1), (0, 0, 1), .17, .030, .008, .5, 5, 6) for i in range(9)]; [q.done(m) for q, m in zip(lv, (p.leaf, p.leaf2))]; [ball(.030, m, (dx+.30+.08*math.cos(a), dy+.04+.08*math.sin(a), 1.03+.03*(i % 2)), (1, 1, .8), 12) for i, (a, m) in enumerate(((0, p.pink), (1.5, p.mustard), (3.1, p.pink), (4.6, p.cream)))]
    heart = lambda s: [((16*math.sin(t)**3)*s/16, (13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))*s/16) for t in [6.2832*i/28 for i in range(28)]]
    with part('garland', 'wall', (.0, BACK, 2.0)):
        P = sag((-1.5, BACK-.03, 2.18), (1.5, BACK-.03, 2.18), .10, 30); tube(P, .005, p.cream, 5)
        for i in range(14): c, _ = at(P, (i+.5)/14); m = [p.pink, p.cream, p.lilac, p.mustard][i % 4]; prism(heart(.055)[::-1], .010, m, (c.x, c.y-.008, c.z-.075), bevel=.003, seg=1)
    rug([(.90, p.cream), (.84, p.lilac), (.68, p.cream), (.62, p.green), (.40, p.cream), (.35, p.lilac)], (.0, -.42, 0), 1.20, .78)
    with part('basket', 'up', (1.28, -.55, 0)): lathe([(0, 0), (.15, 0), (.185, .20), (.195, .21), (.185, .225), (.165, .20), (.135, .03), (0, .03)], M('#b98a4c', '#dcb67c', 'knit', 2.4), (1.28, -.55, 0), n=36); ball(.085, p.blue, (1.22, -.55, .21), n=20); ball(.075, p.pink, (1.36, -.52, .20), n=20); ball(.065, p.mustard, (1.29, -.63, .20), n=18)
    return {}

# ---------- 10  Happy New Year! ----------
def newyear():
    p = pal(); t = town.palette(); town.BULBS.clear(); wall = M('#3f7a6c', '#64a08e', 'wall', .62); trim = M('#e6dcc8', '#f8f1e2', 'wood', .8, gloss=.1); pages(p, M('#a9713f', '#cf9860', 'wood', .55, gloss=.25), wall, True, trim, trim); bulbs = []
    fx = -1.0; br = [M('#a85a42', '#c97e62', 'clay', 1.4), M('#b56a4e', '#d48e70', 'clay', 1.4), M('#9c5240', '#bd735a', 'clay', 1.4)]; r = random.Random(4)
    with part('fire', 'up', (fx, .86, 0)):
        box((.86, .24, 1.02), M('#8a4a38', '#a5604a', 'clay', 1.4), (fx, .87, .51), bevel=.01); box((.46, .10, .56), M('#1e1a20', '#2e2830', 'clay', 1), (fx, .775, .32), bevel=.004)
        for j in range(10):
            for i in range(5):
                w = .172; x = fx-.43+(i+.5)*w+(.0 if j % 2 else .043)-.02
                if abs(x-fx) < .27 and j < 6: continue
                if abs(x-fx) > .42: continue
                box((w-.012, .03, .088), r.choice(br), (x, .745, .05+j*.099), bevel=.010, seg=1)
        box((1.08, .36, .07), p.oak, (fx, .84, 1.055), bevel=.016, grain=0); box((1.0, .50, .05), p.white, (fx, .74, .022), bevel=.012); [tube([(fx-.15, .70, .10+.0*k), (fx+.15, .72, .10+.02*k)], .032, p.dark, 9) for k in (0, 1)]; tube([(fx-.12, .66, .15), (fx+.12, .76, .15)], .030, p.oak, 9)
        for i, (x, h) in enumerate(((-.40, .15), (-.30, .10), (.40, .13))): cyl(.026, h, p.cream, (fx+x, .82, 1.09), n=16, bevel=.004); bulbs.append((fx+x, .82, 1.09+h+.03, 9, .045))
        for i, m in enumerate((p.red, p.mustard, p.green)):               # stockings
            x = fx-.27+i*.27
            with G((x, .655, .80)): tube([(0, 0, .20), (0, 0, .08), (.005, 0, .0), (.050, 0, -.035), (.085, 0, -.035)], .046, m, 12, flat=.55, rad=lambda q: 1-.12*q); tube([(0, 0, .20), (0, 0, .235)], .056, p.cream, 14, flat=.6)
    with part('mantel', 'up', (fx, .70, 1.0), 'V'): P = sag((fx-.55, .655, 1.10), (fx+.55, .655, 1.10), .10); garland(P, .05, t.pine, 120, .10, .026)
    bulbs += bulbline(sag((fx-.55, .615, 1.09), (fx+.55, .615, 1.09), .10), 11, .055)
    clock(p, fx, 1.62, .24, 12, 0, p.gold)
    tx, ty = .74, .42
    with part('pot', 'up', (tx, ty, 0)): lathe([(0, 0), (.17, 0), (.21, .22), (.225, .22), (.225, .255), (.195, .255), (.19, .20), (0, .20)], p.red, (tx, ty, 0), n=32); torus(.215, .011, p.gold, (tx, ty, .13), n=36, m=7)
    with part('tree', 'up', (tx, ty, .15), 'V'):
        with G((tx, ty, .14)):
            town.R.seed(5); tips = town.fir_shape(t, 1.88, .74, 11, 1.45, False, .105, z0=.32)
            for n, (e, o, u) in enumerate(tips):
                q = (n*7+1) % 5
                if q < 2 and u < .97: s = .046*(1-.28*u); c = e+o*.012-Vector((0, 0, s*1.2+.012)); ball(s, t.balls[n % 4], c, n=14)
                elif q in (2, 4): bulbs.append((tx+e.x+o.x*.02, ty+e.y+o.y*.02, .14+e.z+.02, (n+1) % 5, .050))
    with part('star', 'up', (tx, ty, 1.95)): bevstar(.105, .040, p.glow, (tx, ty-.02, 2.08)); bulbs.append((tx, ty-.03, 2.08, 9, .20))
    gifts = [((.34, .28, .26), p.red, p.gold, (.20, .10, 0), 14), ((.26, .26, .20), p.blue, p.cream, (1.32, .02, 0), -18), ((.24, .22, .30), p.mustard, p.red, (1.36, .42, 0), 8), ((.22, .20, .15), p.cream, p.green, (.24, .08, .262), -12), ((.30, .24, .18), p.lilac, p.cream, (.98, -.16, 0), 24)]
    for i, (sz, a, b, l, q) in enumerate(gifts):
        with part(f'gift{i}', 'up', (l[0], l[1], 0)): gift(sz, a, b, l, q)
    ST['part'] = 0
    rug([(.95, p.cream), (.89, p.red), (.74, p.cream), (.69, p.green), (.44, p.cream), (.39, p.mustard)], (-.12, -.55, 0), 1.20, .62)
    bulbs += bulbline(sag((-1.5, BACK-.04, 2.20), (1.5, BACK-.04, 2.20), .13, 40), 22, .060, p.dark)
    lamp((fx, .62, .34), 7, '#ff9a4e', .10); lamp((tx-.10, ty-.62, .95), 7, '#ffcf94', .28); lamp((tx-.62, ty-.10, .75), 3.5, '#ffcf94', .22); return dict(bulbs=bulbs)
ROOMS = dict(tidy=tidy, read=read, fruit=fruit, swim=swim, walk=walk, brush=brush, bed=bed, kind=kind, lulu=lulu, newyear=newyear)
