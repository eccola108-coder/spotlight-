"""Task 5: the skating rink and the ski slope. python park.py preview <out> [views] | import build() from bake.py
Five places, each one is seen from the middle of the park, so nothing stands in front of anything else."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import town
from town import *

KEY, KEYAT = (-15.0, -10.0, 15.0), (0, 1.5, .5)                # the main light, also in the page
# middle of each place (x, y) and the turn of its view in degrees
PLACES = dict(skate=(-.2, 2.0, 0), sing=(-6.6, 3.6, 18), snowman=(-7.4, -1.6, 55), ski=(10.2, 2.8, -55), gift=(6.6, -3.4, -75))
ICE = (-.2, 2.0, 3.5, 2.25)
IN = (-12.0, 15.0, -6.4, 9.6)                                 # the part of the ground with a fine light map

def smooth(a, b, x): t = np.clip((np.asarray(x, float)-a)/(b-a), 0, 1); return t*t*(3-2*t)
def uv_of(place, x, y): cx, cy, a = PLACES[place]; a = math.radians(a); dx, dy = x-cx, y-cy; return dx*math.cos(a)+dy*math.sin(a), -dx*math.sin(a)+dy*math.cos(a)      # to the right and away, as the camera sees it
def world_of(place, u, v): cx, cy, a = PLACES[place]; a = math.radians(a); return cx+u*math.cos(a)-v*math.sin(a), cy+u*math.sin(a)+v*math.cos(a)
def rink(x, y): a = np.arctan2((y-ICE[1])/ICE[3], (x-ICE[0])/ICE[2]); return np.hypot((x-ICE[0])/ICE[2], (y-ICE[1])/ICE[3])/(1+.035*np.sin(3*a+1)+.02*np.sin(5*a))        # 1 = edge of the ice
def waves(x, y): return .5*np.sin(x*.31+1.3*np.sin(y*.17))*np.cos(y*.27+.8*np.sin(x*.21))+.3*np.sin(x*.83+y*.41+2)*np.sin(y*.71-x*.37)
def ground(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); u, v = uv_of('ski', x, y); r = rink(x, y); d = (r-1)*2.6
    h = .10+.10*waves(x, y); far = smooth(9, 24, np.hypot(x*.85, y-1)); h = h+far*(1.0+1.2*waves(x*.35, y*.35))
    hill = 3.0*smooth(-2.9, 3.1, v)*(1-.78*smooth(3.4, 9.5, np.abs(u+.4)))*(1-.62*smooth(3.35, 5.3, v)); h = h*(1-.8*smooth(.1, 1.2, hill))+hill
    for k, rr in (('snowman', 1.5), ('gift', 1.6), ('sing', 1.6)): c = PLACES[k]; q = np.hypot(x-c[0], y-c[1]); w = smooth(rr+1.2, rr*.6, q); h = h*(1-w)+.10*w                  # flat ground where the children stand
    bank = .16*np.exp(-((d-.34)/.22)**2); h = h*smooth(.05, 1.0, d)+.10*smooth(-.02, .18, d)*(1-smooth(.05, 1.0, d))+bank; return np.where(r < 1, np.minimum(h, -.10+.02*r), h)
gz = lambda x, y: float(ground(x, y))

LAMPS = [(-2.6, -.95), (2.2, -.95), (-4.0, 6.1), (3.7, 6.0), world_of('sing', .95, 2.3), world_of('snowman', 2.5, 2.7), world_of('gift', 2.75, 1.5), world_of('ski', -3.3, -.9)]
# ---------- the track of the skier, seen from the front: over the top, five curves, away behind the firs ----------
KN = [(-2.3, 4.5), (-1.75, 3.55), (-.25, 2.35), (-1.95, 1.05), (.15, -.35), (-1.35, -1.75), (.35, -2.75), (2.3, -2.55), (3.7, -1.35), (4.4, .2)]
def spline(K, n):
    K = [Vector((*p, 0)) for p in K]; K = [K[0]*2-K[1]]+K+[K[-1]*2-K[-2]]; out = []
    for i in range(1, len(K)-2):
        for j in range(24): t = j/24; a, b, c, d = K[i-1:i+3]; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(K[-2]); return [at(out, i/(n-1))[0] for i in range(n)]
def ski_track(n=150):
    """x, y, z, slope to the front, slope to the side, curve"""
    P = [world_of('ski', p.x, p.y) for p in spline(KN, n)]; P = np.array(P); T = np.gradient(P, axis=0); L = np.linalg.norm(T, axis=1); T /= L[:, None]; a = np.unwrap(np.arctan2(T[:, 1], T[:, 0])); k = np.gradient(a)/L; k = np.convolve(np.pad(k, 6, 'edge'), np.ones(13)/13, 'valid'); e = .22; S = np.stack([T[:, 1], -T[:, 0]], 1)
    z = ground(P[:, 0], P[:, 1]); zf = (ground(*(P+T*e).T)-ground(*(P-T*e).T))/(2*e); zs = (ground(*(P+S*.12).T)-ground(*(P-S*.12).T))/.24; return np.stack([P[:, 0], P[:, 1], z, zf, zs, k], 1)

def relief(path):
    """tracks in the snow: skis, a sledge, feet. Only the light sees them, the ground itself stays light"""
    s = 90; x0, x1, y0, y1 = IN; X, Y = np.meshgrid(np.linspace(x0, x1, int((x1-x0)*s)), np.linspace(y0, y1, int((y1-y0)*s))); D = np.zeros(X.shape, 'f4'); rg = np.random.default_rng(5)
    def line(P, off, w, dep, soft_=.4):
        P = np.array(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)+1e-9; P = P+np.stack([T[:, 1], -T[:, 0]], 1)*off
        for a in P[::1]:
            i0, i1 = int((a[1]-w*2-y0)*s), int((a[1]+w*2-y0)*s)+1; j0, j1 = int((a[0]-w*2-x0)*s), int((a[0]+w*2-x0)*s)+1
            if i0 < 0 or j0 < 0 or i1 >= D.shape[0] or j1 >= D.shape[1]: continue
            q = np.hypot(X[i0:i1, j0:j1]-a[0], Y[i0:i1, j0:j1]-a[1])/w; D[i0:i1, j0:j1] = np.minimum(D[i0:i1, j0:j1], -dep*np.clip((1.1-q)/soft_, 0, 1)+.25*dep*np.exp(-((q-1.3)/.18)**2))
    tr = ski_track(900)[:, :2]; [line(tr, o, .036, .035) for o in (-.078, .078)]; [line(tr+rg.normal(0, .02, 2)+np.array(d), o, .034, .022) for d in ((.22, .1), (-.3, -.06)) for o in (-.075, .075)]
    def foot(P, step=.34):
        P = [Vector((*p, 0)) for p in P]; L = sum((b-a).length for a, b in zip(P, P[1:])); n = int(L/step)
        for i in range(n):
            p, t = at(P, (i+.5)/n); sd = Vector((t.y, -t.x, 0))*(.085 if i % 2 else -.085); c = p+sd; i0, i1 = int((c.y-.2-y0)*s), int((c.y+.2-y0)*s); j0, j1 = int((c.x-.2-x0)*s), int((c.x+.2-x0)*s)
            if i0 < 0 or j0 < 0 or i1 >= D.shape[0] or j1 >= D.shape[1]: continue
            dx, dy = X[i0:i1, j0:j1]-c.x, Y[i0:i1, j0:j1]-c.y; f = dx*t.x+dy*t.y; g = dx*t.y-dy*t.x; q = np.hypot(f/.105, g/(.052+.012*np.clip(f/.1, -1, 1))); D[i0:i1, j0:j1] = np.minimum(D[i0:i1, j0:j1], -.034*np.clip((1.12-q)/.35, 0, 1)+.008*np.exp(-((q-1.3)/.2)**2))
    W = world_of
    foot([W('snowman', 1.6, -2.6), W('snowman', .9, -1.0), W('snowman', .75, -.1)]); foot([W('snowman', -1.9, -2.4), W('snowman', -1.0, -1.2), W('snowman', -.62, -.1)]); foot([W('snowman', -2.6, 1.5), W('snowman', -1.4, 1.6), W('snowman', .2, 1.3), W('snowman', 2.6, 2.6)]); foot([(-5.3, -2.0), (-3.6, -1.6), (-1.0, -1.3), (2.2, -1.5), (4.6, -2.5)]); foot([(5.9, -3.9), (5.0, -4.8), (3.4, -5.2)]); foot([W('gift', .1, .6), W('gift', .4, 1.8), W('gift', 2.0, 3.2)]); foot([(-4.6, 1.0), (-5.2, 2.2), W('sing', .3, -.2)]); foot([W('sing', -.4, .1), W('sing', -1.4, 1.2), W('sing', -3.0, 2.0)]); foot([(2.8, -1.0), (4.8, -.2), (6.2, .8), (6.9, 1.9)])
    sl = [W('snowman', -2.2+.02*i, -.7+.0004*(i-60)**2*.6) for i in range(0, 150)]; [line(sl, o, .03, .03) for o in (-.17, .17)]
    for q, a in ((6, .006), (15, .0035), (34, .0022)): D += a*np.sin(X*q+2.1*np.sin(Y*q*.7))*np.sin(Y*q*1.1+1.7*np.sin(X*q*.6))
    D += rg.normal(0, .0011, D.shape); np.save(path, D.astype('f4')); return D

def snow_ground(p):
    """a net that is fine in the middle and wide outside"""
    x0, x1, y0, y1 = IN; xs = np.linspace(x0, x1, 131); ys = np.linspace(y0, y1, 83)
    P = [[(x, y, gz(x, y)) for y in ys] for x in xs]; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5)
    with using(grp='S', isl='ground', w=1.0): o = grid_surface(P, g, smooth=180); o['sheet'] = 1; o['relief'] = 1
    # around it: rings that start exactly on the edge of the fine part
    m = 14; ring = [(x, y0) for x in xs[:-1:2]]+[(x1, y) for y in ys[:-1:2]]+[(x, y1) for x in xs[:0:-2]]+[(x0, y) for y in ys[:0:-2]]; c = Vector(((x0+x1)/2, (y0+y1)/2, 0)); Q = []
    for a in ring:
        a = Vector((*a, 0)); d = a-c; row = []
        for j in range(m+1): t = (j/m)**1.7; w = c+d*(1+t*3.2); row.append((w.x, w.y, gz(w.x, w.y)-(.02 if j == 0 else 0)))
        Q.append(row)
    o = grid_surface(Q, p.snow2, cu=True, smooth=180); o['sheet'] = 1

def build():
    reset(); BULBS.clear(); p = palette(); cord = M('#3b3230', '#5a4c44', 'clay', 2); snow_ground(p); rope = M('#b99a6a', '#e3cb9d', 'knit', 3)
    # ---------- ice ----------
    N = 96; prof = lambda k: [(ICE[0]+ICE[2]*k*(1+.035*math.sin(3*a+1)+.02*math.sin(5*a))*math.cos(a), ICE[1]+ICE[3]*k*(1+.035*math.sin(3*a+1)+.02*math.sin(5*a))*math.sin(a), 0) for a in [2*math.pi*i/N for i in range(N)]]
    with using(grp='S', isl='ice', w=1.0): o = grid_surface([list(r) for r in zip(*[prof(k) for k in (.001, .25, .5, .75, .92, 1.05)])], M('#a9c9e2', '#e9f4fc', 'clay', .5, gloss=1.0), cu=True, smooth=180); o['sheet'] = 1
    for i in range(46):                                                                                        # soft lumps of snow along the edge
        a = 6.2832*(i+R.uniform(-.3, .3))/46; k = 1.10+R.uniform(-.02, .05); x, y = ICE[0]+ICE[2]*k*math.cos(a), ICE[1]+ICE[3]*k*math.sin(a); s = R.uniform(.09, .19)*(.75 if y < ICE[1]-1.2 else 1); rough(ball(s, p.snow, (x, y, gz(x, y)+s*.18), (1.5, 1.2, .72), 12, (0, 0, R.uniform(0, 180))), .3, 3/s*.3, i)
    # ---------- fence, tall posts, strings of lights over the rink ----------
    def edge(a0, a1, k=1.30, n=26): return [(ICE[0]+ICE[2]*k*math.cos(a), ICE[1]+ICE[3]*(k+.06)*math.sin(a), 0) for a in [math.radians(a0+(a1-a0)*i/n) for i in range(n+1)]]
    up = lambda pts: [(x, y, gz(x, y)) for x, y, _ in pts]
    fence(p, up(edge(8, 82)), lights=3); fence(p, up(edge(98, 172)), lights=3); posts = []
    for a, k in ((-25, 1.34), (30, 1.42), (66, 1.40), (114, 1.40), (150, 1.42), (205, 1.34)):
        x, y, _ = edge(a, a+1, k, 1)[0]; z = gz(x, y); posts.append(Vector((x, y, z+2.95)))
        with G((x, y, z)): cyl(.075, 3.0, p.berryw, (0, 0, -.05), r2=.055, n=12); [torus(.078, .02, p.cream, (0, 0, h), (0, 0, 0), 18, 6) for h in (.55, .75, 2.5)]; ball(.10, p.gold, (0, 0, 3.02), n=14); ball(.09, p.snow, (0, 0, 3.10), (1, 1, .5), 12); snowcap((-.14, 0, 0), (.15, 0, 0), .34, .14, p.snow, n=8, seed=a % 7)
    a, b, c, d, e, f = posts
    for i, (q, r, s, n) in enumerate(((a, b, .34, 11), (b, c, .26, 8), (c, d, .36, 10), (d, e, .26, 8), (e, f, .34, 11), (a, d, .62, 17), (f, c, .62, 17), (b, e, .70, 17))): string(sag(q, r, s, 26), n, .062, i, cord, .07)
    # ---------- the hill: gates, a start arch, firs ----------
    for i, (k, side) in enumerate(((2, 1), (3, -1), (4, 1), (5, -1))):
        u, v = KN[k]; x, y = world_of('ski', u+side*.52, v); z = gz(x, y); col = p.berry if i % 2 == 0 else p.mand
        with G((x, y, z), (0, 0, PLACES['ski'][2])):
            for dx in (0, side*.55): cyl(.021, 1.05, p.cream, (dx, 0, -.06), n=8, bevel=.008)
            o = grid_surface([[(side*.55*t, .012+.025*math.sin(t*5+i), zz-.03*math.sin(math.pi*t)) for zz in (.62, .80, .98)] for t in [j/8 for j in range(9)]], col, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .02; md.offset = 0
            [ball(.032, p.gold, (dx, 0, 1.0), n=8) for dx in (0, side*.55)]; snowcap((-.12, 0, 0), (.12, 0, 0), .2, .07, p.snow, n=6, m=6)
    x, y = world_of('ski', -1.72, 3.42)
    with G((x, y, gz(x, y)), (0, 0, PLACES['ski'][2]+8)):                                                      # the start
        for sx in (-1, 1): cyl(.07, 2.05, p.oak, (sx*.95, 0, -.1), r2=.06, n=12); ball(.10, p.snow, (sx*.95, 0, 1.97), (1, 1, .6), 12)
        box((2.2, .12, .34), p.greenw, (0, 0, 1.76), bevel=.05, grain=0); snowcap((-1.12, 0, 1.92), (1.12, 0, 1.92), .16, .13, p.snow, n=22); [star(.11, p.balls[1] if k else p.gold, (k*.55, -.08, 1.76)) for k in (-1, 0, 1)]; string(sag((-1.0, -.09, 1.62), (1.0, -.09, 1.62), .10, 14), 9, .042, 1, cord, .035)
    # ---------- where they sing: the big tree, the fire, a lamp ----------
    def spot(k, u, v): x, y = world_of(k, u, v); return (x, y, gz(x, y)), (0, 0, PLACES[k][2])
    with G(*spot('sing', -1.75, 1.15)): party_tree(p, 3.1, 1.12)
    with G(*spot('sing', 1.30, .32)): fire_basket(p)
    with G(*spot('sing', 2.35, 1.35)): bench(p, 1.4)
    with using(grp='S', w=1.0):
        for u, v, s, a, b, rz in ((-1.05, .10, (.42, .36, .30), ('#a3303a', '#c4525a'), ('#f0e4cc', '#fff8ea'), 20), (-1.55, -.12, (.34, .34, .34), ('#2f6a4e', '#4e8d6c'), ('#c08a3a', '#eac684'), -14), (-2.15, .12, (.50, .40, .26), ('#e8dcc2', '#fbf3e2'), ('#a3303a', '#c4525a'), 8)):
            l, r = spot('sing', u, v)
            with G(l, (0, 0, r[2]+rz)): gift(s, M(*a, 'felt', .9), M(*b, 'felt', 2), (0, 0, -.015))
    # ---------- the snowman's place: a sledge, a shovel, snowballs ----------
    with G(*spot('snowman', -1.95, .75)):
        with G((0, 0, 0), (0, 0, 24)):
            for sx in (-1, 1): tube([(sx*.19, .62, .045), (sx*.19, -.40, .035), (sx*.19, -.62, .09), (sx*.19, -.74, .22), (sx*.19, -.68, .33)], .022, p.berryw, 7); [cyl(.02, .22, p.oak, (sx*.19, y_, .04), n=8, bevel=.006) for y_ in (-.35, .05, .45)]
            for i in range(5): box((.085, 1.12, .03), p.honey, (-.19+.095*i, .06, .275), bevel=.012, grain=1)
            box((.46, .06, .04), p.oak, (0, -.40, .25), bevel=.012); box((.46, .06, .04), p.oak, (0, .45, .25), bevel=.012); tube([(-.19, -.68, .33), (0, -.70, .345), (.19, -.68, .33)], .018, p.oak, 7); soft((.42, .52, .12), M('#8a1f2c', '#cf4a55', 'knit', 2.0, sheen=.6), (0, .26, .35), k=3.4, puff=.25, n=6); tube([(-.17, -.70, .32), (-.10, -1.05, .07), (.15, -1.22, .05), (.30, -1.05, .06), (.12, -.90, .10), (.17, -.70, .32)], .012, rope, 6)
    with G(*spot('snowman', 1.75, .95)):
        rough(ball(.55, p.snow, (0, 0, -.06), (1.35, 1.1, .72), 20), .25, 2.4, 3)
        with G((.05, -.12, .30), (14, 8, 0)): cyl(.024, 1.0, p.pale, (0, 0, .12), n=10, bevel=.006); box((.30, .035, .30), M('#a3303a', '#c4525a', 'clay', 1, gloss=.4), (0, 0, .0), (0, 0, 0), bevel=.014); box((.18, .05, .05), p.oak, (0, 0, 1.13), bevel=.016, grain=0)
    for i, (u, v, s) in enumerate(((1.02, -.62, .10), (1.22, -.50, .085), (1.12, -.56, .245), (-1.15, -.75, .09), (2.3, .1, .13))): (x, y, z), _ = spot('snowman', u, v); rough(ball(.095 if i == 2 else s, p.snow, (x, y, z+(s if i != 2 else .235)), n=14), .12, 9, i)
    # ---------- the present: a bench, a little tree, more presents, the cocoa stall behind ----------
    with G(*spot('gift', 1.75, .75)):
        with G((0, 0, 0), (0, 0, -14)): bench(p, 1.45)
    with G(*spot('gift', -1.50, .95)): party_tree(p, 1.85, .76, 2)
    with using(grp='S', w=1.0):
        for u, v, s, a, b, rz in ((-1.02, .10, (.38, .34, .28), ('#a3303a', '#c4525a'), ('#f0e4cc', '#fff8ea'), 18), (-1.52, -.02, (.30, .30, .34), ('#e8dcc2', '#fbf3e2'), ('#2f6a4e', '#4e8d6c'), -10)):
            l, r = spot('gift', u, v)
            with G(l, (0, 0, r[2]+rz)): gift(s, M(*a, 'felt', .9), M(*b, 'felt', 2), (0, 0, -.015))
    with G(*spot('gift', 1.3, 6.4)):
        w, d, h = 2.7, 1.5, 2.25
        for i in range(6): box((w, .08, .165), p.greenw, (0, -d/2, .08+.17*i), bevel=.02, seg=1, grain=0); [box((.08, d, .165), p.greenw, (sx*w/2, 0, .08+.17*i), bevel=.02, seg=1, grain=1) for sx in (-1, 1)]
        for i in range(13): box((w, .08, .165), p.honey, (0, d/2, .08+.17*i), bevel=.02, seg=1, grain=0)
        box((w+.3, .46, .07), p.pale, (0, -d/2-.06, 1.07), bevel=.025, grain=0); [box((.11, .11, h), p.oak, (sx*w/2, sy*d/2, h/2), bevel=.025, grain=2) for sx in (-1, 1) for sy in (-1, 1)]; box((w, .06, .06), p.oak, (0, .55, 1.62), bevel=.015, grain=0)
        for i in range(10):                                                                                     # striped awning
            x0 = -w/2-.12+(w+.24)*i/10; x1 = x0+(w+.24)/10; P = [[(x, .1-(d/2+.65)*t, h+.36-.62*t-.04*math.sin(math.pi*(x-x0)/(x1-x0))*0-(.12 if t > .999 else 0)*0) for t in (0, .33, .66, 1)]+[((x), .1-(d/2+.65)-.01, h+.36-.62-.17*math.sin(math.pi*(x-x0)/(x1-x0))**.5-.03)] for x in [x0+(x1-x0)*q/6 for q in range(7)]]
            o = grid_surface(P, p.berry if i % 2 == 0 else p.white, smooth=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; md.offset = 0
        soft((w+.5, d*.95, .3), p.snow, (0, .35, h+.46), (9, 0, 0), k=3.4, puff=.15, n=8, wr=.05, seed=4)
        for i, c in enumerate(('#a3303a', '#e8dcc2', '#2f6a4e', '#cf7b36')):                                     # mugs on the counter, jars on the shelf
            m = M(c, mix(c, '#ffffff', .18), 'clay', 1, gloss=.6); x = -.9+.42*i; lathe([(0, 0), (.06, 0), (.068, .02), (.068, .13), (.058, .13), (.055, .03), (0, .03)], m, (x, -d/2-.08, 1.105), n=16); torus(.038, .011, m, (x+.08, -d/2-.08, 1.17), (90, 0, 0), 12, 6); ball(.055, p.white, (x, -d/2-.08, 1.225), (1, 1, .55), 10)
        [lathe([(0, 0), (.075, 0), (.08, .02), (.08, .16), (.05, .19), (.05, .21), (0, .21)], M(c, mix(c, '#ffffff', .2), 'clay', 1, gloss=.7), (-1.0+.29*i, .55, 1.65), n=14) for i, c in enumerate(('#c98a3c', '#a3303a', '#e8dcc2', '#3f7d5f', '#cf7b36', '#e8dcc2', '#a3303a', '#c98a3c'))]
        string(sag((-w/2-.1, -d/2-.62, h-.40), (w/2+.1, -d/2-.62, h-.40), .10, 16), 11, .05, 2, cord, .04); glow(0, -.4, 1.75, 6, 1.0)
        with G((.95, -d/2-.13, .58)): star(.17, p.gold, depth=.2)
        with G((-.85, -d/2-.13, .60)): star(.17, p.gold, depth=.2)
        torus(.22, .06, p.pine[1], (0, -d/2-.10, .60), (90, 0, 0), 24, 8, wob=.25); bow(p.berry, (0, -d/2-.18, .42), .8)
    # ---------- lamps, houses, firs ----------
    for i, (x, y) in enumerate(LAMPS):
        with G((x, y, gz(x, y)), (0, 0, -math.degrees(math.atan2(x, 5+y)) if i > 1 else 0)): street_lamp(p, 2.45, True, i)
    H_ = [(-14.8, 2.2, 62, 3.2, 2.7, 2.6, '#c9824e', '#7a3a2c', 1.05), (-13.6, 7.6, 46, 2.8, 2.6, 2.9, '#a4474c', '#5b3a34', 1.05), (-9.6, 11.6, 28, 3.1, 2.7, 2.5, '#3f7a63', '#6b3a2e', 1.05), (-5.6, 14.6, 8, 2.8, 2.6, 2.9, '#d8b27c', '#8a4030', 1.05), (1.6, 12.6, -4, 3.1, 2.7, 2.6, '#a4474c', '#5b3a34', 1.05), (5.4, 13.8, -14, 2.7, 2.6, 2.9, '#4d7f94', '#5b3a34', 1.05), (-15.6, -3.6, 82, 3.0, 2.6, 2.6, '#3f7a63', '#6b3a2e', 1.0), (18.6, -3.4, -78, 3.1, 2.7, 2.7, '#c9824e', '#7a3a2c', 1.05), (15.0, -8.4, -92, 2.8, 2.6, 2.6, '#a4474c', '#5b3a34', 1.0)]
    for i, (x, y, rz, w, d, h, a, b, s) in enumerate(H_):
        with G((x, y, gz(x, y)-.12), (0, 0, rz), s): house(p, w, d, h, a, b, i)
    with G((0, 60, 0)): fir_shape(p)                                                                            # one fir, far away: the page plants many copies of it
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

# places of the firs: x, y, height; the three beside the slope hide the skier when he goes round
FIRS = [(*world_of('ski', u, v), s) for u, v, s in ((3.35, -2.15, 1.12), (4.25, -2.75, 1.38), (5.1, -1.5, 1.25), (-4.1, .4, 1.15), (-5.0, 2.0, 1.45), (-4.0, 3.2, 1.0), (3.3, 1.8, .95), (4.6, 3.0, 1.35), (2.4, 4.1, 1.15), (-3.0, 5.2, 1.3), (6.2, 1.2, 1.5), (.6, 6.0, 1.6), (-6.4, .2, 1.3), (-1.2, 7.4, 1.8), (3.6, 7.0, 1.9))]+[(-10.6, 3.2, 1.25), (-11.4, -1.9, 1.35), (-9.8, 5.0, 1.0), (-12.4, 4.6, 1.5), (-11.8, 9.2, 1.7), (-7.2, 8.8, 1.2), (-7.4, 12.6, 1.6), (-3.6, 9.4, 1.05), (-2.0, 12.8, 1.5), (3.7, 9.0, 1.1), (4.3, 11.2, 1.5), (-.4, 9.9, .85), (15.8, -5.2, 1.5), (11.6, -5.9, 1.15), (16.6, -1.0, 1.6), (-13.0, -5.6, 1.6), (-10.8, -4.6, 1.1), (8.0, 17.0, 2.0), (-10.0, 17.0, 2.2), (-17.0, 11.0, 2.2), (2.6, 18.5, 2.0), (20.0, 1.0, 2.1), (7.4, 9.0, 1.4), (-18.0, -.6, 1.9)]
GRID = dict(x=-10.0, y=-5.5, d=1.0, nx=24, ny=15, z=(.45, 1.05))                                                # light around the children, height above the ground
ISL = dict(ground=(0, 1), ice=(0, 1))

def extra():
    T = ski_track(); r = lambda a, n=3: np.round(a, n).tolist()
    return dict(firs=[[round(x, 2), round(gz(x, y)-.14, 2), round(-y, 2), s] for x, y, s in FIRS], ice=[ICE[0], -ICE[1], ICE[2], ICE[3]], ski=[r([q[0], q[2], -q[1], q[3], q[4], q[5]]) for q in T],
                at={k: [round(c[0], 3), round(gz(c[0], c[1]), 3) if k not in ('skate', 'ski') else 0, round(-c[1], 3), c[2]] for k, c in PLACES.items()}, fires=[[*(lambda w: (round(w[0], 3), round(gz(*w), 3), round(-w[1], 3)))(world_of('sing', 1.30, .32))]])

def light(which):
    """An evening in the park: sky = blue dusk, moon = from behind, lamp = street lamps and the stall, town = windows, key = the main warm light with soft shadows, fire = the fire basket, bulb = strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.42, -1, -.60), 4.0, '#a9c2ff', 2.2)
    if which == 'lamp':
        for x, y in LAMPS: lamp((x, y, gz(x, y)+2.62), 58, '#ffb866', .14)
        x, y = world_of('gift', 1.3, 6.2); lamp((x, y, gz(x, y)+1.9), 60, '#ffb866', .25)
    if which == 'town':
        for x, y in ((-12.4, 2.6), (-11.0, 7.0), (-8.0, 9.6), (-4.8, 12.2), (1.2, 10.4), (4.6, 11.4), (-13.0, -3.0)): lamp((x, y, gz(x, y)+2.0), 40, '#ffb060', .5)
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((KEY[0], KEY[1]+58.5, KEY[2]), (0, 60, 1.2), 16)):             # the same strength everywhere; the second one is for the far fir only
            o = area(loc, tgt, (2.2, 2.2), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60
    if which == 'fire': x, y = world_of('sing', 1.30, .32); lamp((x, y, gz(x, y)+.72), 46, '#ffffff', .16); lamp((x, y, gz(x, y)+.95), 22, '#ffffff', .12)

def snow_relief(m, path):
    """the tracks as bumps of the ground's material"""
    D = np.load(path); h, w = D.shape; im = bpy.data.images.new('relief', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; q = np.ones((h, w, 4), 'f4'); q[..., :3] = ((D+.05)/.07)[..., None]; im.pixels.foreach_set(q.ravel()); im.update(); nt = m.node_tree; N, L = nt.nodes, nt.links
    t = N.new('ShaderNodeTexImage'); t.image = im; t.extension = 'EXTEND'; c = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-IN[0]/(IN[1]-IN[0]), -IN[2]/(IN[3]-IN[2]), 0); mp.inputs['Scale'].default_value = (1/(IN[1]-IN[0]), 1/(IN[3]-IN[2]), 0); L.new(c.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1.0; b.inputs['Distance'].default_value = .07; L.new(t.outputs[0], b.inputs['Height']); L.new(b.outputs[0], N['Principled BSDF'].inputs['Normal'])
VIEW = {'skate': ((-.2, 1.9, .95), 0, 9, 9.0), 'sing': ((-6.6, 3.6, .85), 18, 7, 7.6), 'snowman': ((-7.4, -1.6, .75), 55, 8, 7.6), 'ski': ((10.2, 2.8, 1.45), -55, 9, 13.5), 'gift': ((6.6, -3.4, .65), -75, 9, 7.4), 'wide': ((0, 3.2, 1.6), 0, 13, 21), 'top': ((0, 2, 0), 0, 60, 45)}

if __name__ == '__main__':
    build(); p_ = M('#c4525a'); rl = os.environ.get('RELIEF')
    if rl: os.path.exists(rl) or relief(rl); snow_relief([m for m in bpy.data.materials if m.get('i') is not None and MATS[m['i']]['scale'] == .36][0], rl)
    [light(k) for k in ('key', 'lamp', 'town', 'fire')]; world('#2f4d92', .55); sun((-.42, -1, -.60), .5, '#a9c2ff', 2.2)
    for k, L_ in dict(skate=[(.4, 0)], sing=[(-.36, 0), (.36, 0)], snowman=[(-.57, .1), (.72, .1), (0, 0)], ski=[(-1.3, 1.7), (.1, -.3)], gift=[(0, .4)]).items():   # dolls for the size
        for u, v in L_: x, y = world_of(k, u, v); z = gz(x, y) if k != 'skate' else 0; ball(.29, p_, (x, y, z+.93), (1, .95, .9)); ball(.2, p_, (x, y, z+.45), (1, .8, 1.7)); ball(.09, M('#111111'), (x+math.sin(math.radians(PLACES[k][2]))*.27, y-math.cos(math.radians(PLACES[k][2]))*.27, z+.95))
    for x, y, s in FIRS:                                                                                        # copies only for the preview
        for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1 and not o.get('copy')]: c = o.copy(); c['copy'] = 1; bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, gz(x, y)-.14))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['wide']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 16)), res=(640, 430))
