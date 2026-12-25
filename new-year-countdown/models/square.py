"""Task 1: the big tree on the town square. python square.py preview <out> [views] | import build() from bake.py
The presents, the things inside them and the children are not here: they move, the page puts them on the wooden floor (see toys.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import town
from town import *

KEY, KEYAT = (-11.0, -12.5, 14.0), (2.0, -.6, .6)              # the main light, also in the page
CX, CY = 2.0, 0.0                                              # middle of the wooden floor; the clock tower stands behind it on the left
DECK = (3.25, 2.55, .16)                                       # half width, half depth, height
TREE = (CX, .75)
IN = (-4.6, 8.6, -4.6, 5.0)                                    # the part of the ground with a fine light map

def smooth(a, b, x): t = np.clip((np.asarray(x, float)-a)/(b-a), 0, 1); return t*t*(3-2*t)
def waves(x, y): return .5*np.sin(x*.31+1.3*np.sin(y*.17))*np.cos(y*.27+.8*np.sin(x*.21))+.3*np.sin(x*.83+y*.41+2)*np.sin(y*.71-x*.37)
def disc(x, y): return np.hypot((x-CX)/DECK[0], (y-CY)/DECK[1])                                                                          # 1 = edge of the floor
def ground(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); d = (disc(x, y)-1)*2.8; far = smooth(8, 24, np.hypot((x-CX)*.85, y-1)); h = .05+.09*waves(x, y); h = h+far*(.9+1.2*waves(x*.35, y*.35))
    return np.where(d < -.10, -.06, h*smooth(.0, 1.6, d)+.10*np.exp(-((d-.20)/.20)**2)+.02)                                               # a soft bank of snow round the floor
gz = lambda x, y: float(ground(x, y))
ell = lambda k, a: (CX+DECK[0]*k*math.cos(a), CY+DECK[1]*k*math.sin(a))

LAMPS = [(CX-4.15, -1.55), (CX+4.15, -1.55), (CX-4.0, 3.1), (CX+4.0, 3.1)]
FIRE = (CX-3.95, .85)

def relief(path):
    """feet and a sledge in the snow: only the light sees them"""
    s = 90; x0, x1, y0, y1 = IN; X, Y = np.meshgrid(np.linspace(x0, x1, int((x1-x0)*s)), np.linspace(y0, y1, int((y1-y0)*s))); D = np.zeros(X.shape, 'f4'); rg = np.random.default_rng(5)
    def line(P, w, dep, soft_=.4):
        for a in P:
            i0, i1 = int((a[1]-w*2-y0)*s), int((a[1]+w*2-y0)*s)+1; j0, j1 = int((a[0]-w*2-x0)*s), int((a[0]+w*2-x0)*s)+1
            if i0 < 0 or j0 < 0 or i1 >= D.shape[0] or j1 >= D.shape[1]: continue
            q = np.hypot(X[i0:i1, j0:j1]-a[0], Y[i0:i1, j0:j1]-a[1])/w; D[i0:i1, j0:j1] = np.minimum(D[i0:i1, j0:j1], -dep*np.clip((1.1-q)/soft_, 0, 1)+.25*dep*np.exp(-((q-1.3)/.18)**2))
    def foot(P, step=.34):
        P = [Vector((*p, 0)) for p in P]; L = sum((b-a).length for a, b in zip(P, P[1:])); n = int(L/step)
        for i in range(n):
            p, t = at(P, (i+.5)/n); sd = Vector((t.y, -t.x, 0))*(.085 if i % 2 else -.085); c = p+sd; i0, i1 = int((c.y-.2-y0)*s), int((c.y+.2-y0)*s); j0, j1 = int((c.x-.2-x0)*s), int((c.x+.2-x0)*s)
            if i0 < 0 or j0 < 0 or i1 >= D.shape[0] or j1 >= D.shape[1]: continue
            dx, dy = X[i0:i1, j0:j1]-c.x, Y[i0:i1, j0:j1]-c.y; f = dx*t.x+dy*t.y; g = dx*t.y-dy*t.x; q = np.hypot(f/.105, g/(.052+.012*np.clip(f/.1, -1, 1))); D[i0:i1, j0:j1] = np.minimum(D[i0:i1, j0:j1], -.034*np.clip((1.12-q)/.35, 0, 1)+.008*np.exp(-((q-1.3)/.2)**2))
    foot([(CX-.4, -4.5), (CX-.5, -3.2), (CX-.4, -2.7)]); foot([(CX+2.0, -4.5), (CX+1.6, -3.3), (CX+1.3, -2.6)]); foot([(-4.4, -3.0), (-2.2, -2.7), (-.6, -2.0)]); foot([(8.4, -2.4), (6.4, -2.9), (4.6, -2.3)]); foot([(-4.4, 2.0), (-2.6, 2.5), (-1.3, 1.6)]); foot([(8.4, 1.9), (6.7, 1.4), (5.3, .6)]); foot([(-2.0, 5.0), (-.6, 3.9), (.6, 2.7)]); foot([(6.6, 5.0), (5.2, 3.6), (4.2, 2.3)])
    sl = [(CX+3.0+.030*i, -4.2+.0009*(i-70)**2*.35) for i in range(0, 150)]; line(sl, .03, .03); line([(x+.03, y+.33) for x, y in sl], .03, .03)
    for q, a in ((6, .006), (15, .0035), (34, .0022)): D += a*np.sin(X*q+2.1*np.sin(Y*q*.7))*np.sin(Y*q*1.1+1.7*np.sin(X*q*.6))
    D += rg.normal(0, .0011, D.shape); np.save(path, D.astype('f4')); return D

def snow_ground(p):
    x0, x1, y0, y1 = IN; xs = np.linspace(x0, x1, 97); ys = np.linspace(y0, y1, 71); P = [[(x, y, gz(x, y)) for y in ys] for x in xs]; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5)
    with using(grp='S', isl='ground', w=1.0): o = grid_surface(P, g, smooth=180); o['sheet'] = 1; o['relief'] = 1
    m = 14; ring = [(x, y0) for x in xs[:-1:2]]+[(x1, y) for y in ys[:-1:2]]+[(x, y1) for x in xs[:0:-2]]+[(x0, y) for y in ys[:0:-2]]; c = Vector(((x0+x1)/2, (y0+y1)/2, 0)); Q = []
    for a in ring:
        a = Vector((*a, 0)); d = a-c; row = []
        for j in range(m+1): t = (j/m)**1.7; w = c+d*(1+t*5.4); row.append((w.x, w.y, gz(w.x, w.y)-(.02 if j == 0 else 0)))
        Q.append(row)
    o = grid_surface(Q, p.snow2, cu=True, smooth=180); o['sheet'] = 1

def awning(p, w, z, out, a, b, k=10):
    """striped cloth over a window; the wall is at y = 0"""
    for i in range(k):
        x0 = -w/2+w*i/k; x1 = x0+w/k; P = [[(x, -out*t, z-.34*t) for t in (0, .33, .66, 1)]+[(x, -out-.01, z-.34-.15*max(0, math.sin(math.pi*(x-x0)/(x1-x0)))**.5-.03)] for x in [x0+(x1-x0)*q/6 for q in range(7)]]
        o = grid_surface(P, a if i % 2 == 0 else b, smooth=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; md.offset = 0
    snowcap((-w/2+.05, -.10, z+.0), (w/2-.05, -.10, z+.0), .24, .11, p.snow, over=.03, n=16, seed=int(w*10))

def shop(p, w, d, h, wall, roof, cloth, k=0, sign='star'):
    """a house with a big shop window, an awning and a sign"""
    house(p, w, d, h, wall, roof, k, door=False); y = -d/2; a, b = w*.50, .92; x, z = -w*.16, .98
    with G((x, y-.02, z)):
        box((a+.30, .16, b+.30), p.cream, (0, .03, 0), bevel=.03); box((a, .10, b), p.win, (0, -.035, 0), bevel=.01, seg=1); [box((.05, .12, b), p.cream, (q*a, -.05, 0), bevel=.012, seg=1) for q in (-.17, .17)]; box((a, .12, .045), p.cream, (0, -.05, b*.22), bevel=.012, seg=1)
        box((a+.44, .34, .08), p.oak, (0, -.13, -b/2-.17), bevel=.025, grain=0); snowcap((-a/2-.18, -.16, -b/2-.125), (a/2+.18, -.16, -b/2-.125), .24, .08, p.snow, over=.02, n=12, seed=k)
        rg = random.Random(k)                                                                                        # toys behind the glass: only dark little shapes
        for i in range(5):
            q = -a*.40+a*.20*i; m = M(*rg.choice((('#7a2a2c', '#a8444a'), ('#2a5b46', '#4b8769'), ('#8a4a22', '#c07a3c'), ('#5a4a6a', '#8a7a9a')))); t = i % 3
            if t == 0: ball(.10, m, (q, -.10, -b/2+.10), n=12); ball(.07, m, (q, -.10, -b/2+.25), n=10); [ball(.025, m, (q+s*.05, -.10, -b/2+.31), n=8) for s in (-1, 1)]
            elif t == 1: box((.17, .08, .17), m, (q, -.10, -b/2+.085), bevel=.015); box((.05, .09, .175), p.cream, (q, -.10, -b/2+.085), bevel=.006, seg=1)
            else: lathe([(0, 0), (.10, 0), (.02, .30), (0, .31)], m, (q, -.10, -b/2), n=12)
        with G((0, -.08, b/2+.30)): awning(p, a+.40, .0, .52, *cloth)
    x = w*.31; box((.66, .12, 1.36), p.cream, (x, y-.03, .68), bevel=.03); box((.50, .10, 1.22), M('#2f5a4a', '#4b8069', 'wood', 1), (x, y-.07, .62), bevel=.03, grain=2); box((.32, .06, .46), p.win, (x, y-.12, .86), bevel=.02, seg=1); ball(.03, p.gold, (x+.17, y-.15, .56), n=8); torus(.12, .04, p.pine[1], (x, y-.17, .82), (90, 0, 0), 18, 7, wob=.25); box((.9, .46, .07), p.oak, (x, y-.10, .03), bevel=.02); glow(x, y-.4, .9, 6, .9)
    with G((w*.31, y-.10, 1.72)):                                                                                    # round sign on an iron arm
        tube([(0, .05, .10), (0, -.42, .10)], .016, p.iron, 6); [tube([(0, q, .10), (0, q, .02)], .008, p.iron, 5) for q in (-.12, -.34)]; cyl(.20, .05, p.berryw, (-.025, -.23, -.18), (0, 90, 0), n=24, bevel=.015); torus(.20, .022, p.gold, (0, -.23, -.18), (0, 90, 0), 26, 6)
        for sx in (-1, 1):
            with G((sx*.03, -.23, -.18), (0, 0, 90)): star(.12, p.gold, depth=.18)

def candy(h, r, mats, loc, rot=(0, 0, 0), n=26):
    """a candy cane with real stripes"""
    P = [Vector((0, 0, h*.72*i/n)) for i in range(n)]; R1 = h*.14; P += [Vector((R1-R1*math.cos(a), 0, h*.72+R1*1.25*math.sin(a))) for a in np.linspace(0, math.pi*1.05, 16)]
    with G(loc, rot):
        L = [0.0]
        for a, b in zip(P, P[1:]): L.append(L[-1]+(b-a).length)
        for s, m in enumerate(mats):                                                                                 # two or three bands wind round the stick
            k = len(mats); V = []
            for i, q in enumerate(P):
                t = (P[min(i+1, len(P)-1)]-P[max(i-1, 0)]).normalized(); u = Vector((0, 1, 0)); w = t.cross(u); e = 1 if 0 < i < len(P)-1 else .55; row = []
                for j in range(7): a = 6.2832*(s+j/6)/k+L[i]/r*1.15; row.append(q+(u*math.cos(a)+w*math.sin(a))*r*e)
                V.append(row)
            grid_surface(V, m, smooth=180)

def build():
    reset(); BULBS.clear(); p = palette(); cord = M('#23382f', '#37554a', 'clay', 2); snow_ground(p); red = M('#a02a34', '#c84a52', 'clay', 1, gloss=.7); milk = M('#e9dfce', '#fffaf0', 'clay', 1, gloss=.7); rx, ry, dz = DECK
    # ---------- the wooden floor ----------
    pl = [M(a, b, 'wood', .8, gloss=.16) for a, b in (('#7f5230', '#b8834f'), ('#8a5a35', '#c49159'), ('#74492b', '#a97745'))]; n = 20; wd = 2*ry/n
    with using(grp='S', w=1.0):
        for i in range(n):
            y = CY-ry+wd*(i+.5); l = rx*math.sqrt(max(.02, 1-((abs(y-CY)+wd*.30)/ry)**2)); cut = [-l]+([CX*0+R.uniform(-.55, .55)*l] if l > 1.6 else [])+[l]
            for a, b in zip(cut, cut[1:]): o = box((b-a-.012, wd-.016, .06), pl[(i*2+int(a > -l)) % 3], (CX+(a+b)/2, y, dz-.03), bevel=.012, seg=2, grain=0); o['tint'] = R.uniform(.90, 1.08)
    edge = [ell(1.0, 6.2832*i/72) for i in range(72)]; m = M('#5b3a28', '#8a5e3e', 'wood', .8, gloss=.2)
    grid_surface([[(x+(x-CX)/rx*.03*u, y+(y-CY)/ry*.03*u, z) for u, z in ((-1, dz-.02), (0, dz+.006), (1, dz-.01), (1.4, dz-.05), (1.4, -.04))] for x, y in edge], m, cu=True, smooth=50)
    for i in range(54):                                                                                              # snow along the edge, not where people walk in front
        a = 6.2832*(i+R.uniform(-.3, .3))/54; front = max(0, -math.sin(a));
        x, y = ell(1.05+R.uniform(-.01, .04), a); s = R.uniform(.09, .17)*(1-.45*front**6); rough(ball(s, p.snow, (x, y, s*.25), (1.6, 1.2, .74), 12, (0, 0, R.uniform(0, 180))), .3, 3/s*.3, i)
    for i in range(6): a = math.radians(25+26*i); x, y = ell(.90, a); snowcap((x-.4, y-.05, dz), (x+.4, y+.05, dz), .30, .05, p.snow, seed=i, n=10, over=.08, drip=.0)
    # ---------- the tree in its tub ----------
    tx, ty = TREE
    with G((tx, ty, dz)):
        N = 22
        for i in range(N): a = 6.2832*i/N; box((.195, .05, .50), pl[i % 3], (.70*math.cos(a), .70*math.sin(a), .25), (0, 0, math.degrees(a)+90), bevel=.018, grain=2)
        [torus(.725, .020, p.gold, (0, 0, h), n=44, m=6) for h in (.10, .40)]; lathe([(0, .52), (.30, .53), (.55, .50), (.69, .42), (.69, .30)], p.snow, n=30, smooth=180, wob=lambda a, z: 1+.03*math.sin(3*a)); bow(p.berry, (0, -.80, .36), 1.05)
        big_tree(p, 4.25, 1.50)
    # ---------- posts with strings of lights round the floor ----------
    posts = []
    for i, a in enumerate((203, 162, 128, 52, 18, -23)):
        x, y = ell(1.22 if i in (0, 5) else 1.16, math.radians(a)); z = gz(x, y); posts.append(Vector((x, y, z+2.75)))
        with G((x, y, z)):
            cyl(.070, 2.8, p.berryw if i % 2 else p.greenw, (0, 0, -.05), r2=.052, n=12); [torus(.072, .018, p.cream, (0, 0, h), n=18, m=6) for h in (.55, .72, 2.3)]; ball(.09, p.gold, (0, 0, 2.82), n=14); ball(.085, p.snow, (0, 0, 2.90), (1, 1, .5), 12); snowcap((-.14, 0, 0), (.15, 0, 0), .34, .14, p.snow, n=8, seed=i)
            with G((0, -.075, 2.02)): bow(p.berry if i % 2 == 0 else p.mand, (0, 0, 0), .62)
    for i, (a, b, s, k) in enumerate(((0, 1, .34, 10), (1, 2, .30, 9), (2, 3, .46, 13), (3, 4, .30, 9), (4, 5, .34, 10))): string(sag(posts[a], posts[b], s, 26), k, .058, i, cord, .07)
    # ---------- candy canes, a bench, a sledge, small trees in tubs ----------
    for a, h, t in ((-31, .92, -8), (-149, .92, 8), (22, 1.05, -6), (158, 1.05, 6)): x, y = ell(1.10, math.radians(a)); candy(h, .042, (red, milk), (x, y, gz(x, y)-.05), (0, t, 200 if math.cos(math.radians(a)) > 0 else -20))
    for sx, k in ((-1, 3), (1, 4)):
        x, y = CX+sx*2.62, 1.55
        with G((x, y, dz)): lathe([(0, 0), (.16, 0), (.21, .26), (.23, .27), (.23, .31), (.19, .31), (.18, .27), (0, .27)], p.berryw, n=20); torus(.20, .014, p.gold, (0, 0, .16), n=24, m=6); lathe([(0, .33), (.12, .32), (.185, .285)], p.snow, n=14, smooth=180); party_tree(p, 1.45, .52, k)
    x, y = CX+4.5, .85
    with G((x, y, gz(x, y)), (0, 0, -58)): bench(p, 1.45)
    x, y = FIRE
    with G((x, y, gz(x, y))): fire_basket(p)
    # ---------- lamps, shops, houses ----------
    for i, (x, y) in enumerate(LAMPS):
        with G((x, y, gz(x, y)), (0, 0, -math.degrees(math.atan2(x-CX, 9+y)))): street_lamp(p, 2.45, True, i)
    cl = [(p.berry, p.white), (p.mand, p.white), (M('#2a5b46', '#4b8769', 'felt', 1.5, sheen=.5), p.white)]
    for i, (x, y, rz, w, d, h, a, b, s, c) in enumerate(HOUSES):
        with G((x, y, gz(x, y)-.10), (0, 0, rz), s): shop(p, w, d, h, a, b, cl[c], i) if c is not None else house(p, w, d, h, a, b, i)
    with G((0, 60, 0)): fir_shape(p)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

def fronds(p, H, Rb, z0, tiers=15):
    """the branches of the big tree: each one is a twig with small felt leaves on both sides, snow lies on some of them. Returns (tip, outward, height 0..1)"""
    cyl(.13, .8, p.dark, (0, 0, .2), r2=.09, n=10); A = [Leaves() for _ in p.pine]; sn = Leaves(); tips = []; rg = random.Random(8)
    for k in range(tiers):
        u = k/(tiers-1); r = Rb*(1-u)**.80+.15*Rb; z = z0+(H-z0-.30)*(u**.94); n = round(13*(1-u)+6.5)
        for i in range(n):
            a = 6.2832*(i+.5*(k % 2)+rg.uniform(-.12, .12))/n; o = Vector((math.cos(a), math.sin(a), 0)); L = r*rg.uniform(.93, 1.06); dr = (.50-.30*u)*rg.uniform(.9, 1.1); up = .16+.62*u; c = Vector((0, 0, z)); d = (o+Z*up).normalized(); lift = .10*(1-u)
            P = lambda t: c+d*(L*t)+Z*(-dr*L*t*t+lift*L*max(0, t-.72)*2.2); D = lambda t: (P(t+.02)-P(t-.02)).normalized(); front = o.y < .45; m = A[(i+k) % 3]; w = .085+.055*(1-u)
            m.add(P(.05), D(.2), Z, L*.62, w*1.45, .04, dr*.8, 3, 5, .7)                                                              # inside: one broad leaf
            if not front: m.add(P(.45), D(.6), Z, L*.55, w*1.2, .035, dr*.5, 3, 5, .7); continue
            N = 5 if u < .5 else 4 if u < .8 else 3
            for j in range(N):
                t = .30+.56*j/N; q = D(t); s_ = q.cross(Z).normalized(); l = L*(.40-.20*t)*rg.uniform(.9, 1.12)+.05
                for sg in (-1, 1): e = (q*.80+s_*sg*.66+Z*.05).normalized(); A[(i+k+j) % 3].add(P(t), e, Z, l, w*.72, .026, .34, 3, 4, .7)
                if (i*3+j+k) % 3 == 0: sg = 1 if (i+j) % 2 else -1; e = (q*.80+s_*sg*.66+Z*.05).normalized(); sn.add(P(t)+Z*.032, e, Z, l*.78, w*.60, .034, .34, 3, 5, .7)
            m.add(P(.70), D(.80), Z, L*.33, w*.80, .028, .22, 3, 5, .7); tips.append((P(1.0), o, u))
            if (i+k) % 2 == 0 or u > .8: sn.add(P(.22)+Z*.05, D(.35), Z, L*.52, w*1.15, .05, dr*.75, 3, 6, .7)
    [x.done(m) for x, m in zip(A, p.pine)]; sn.done(p.snow); lathe([(.13, H-.34), (.09, H-.12), (0, H+.02)], p.pine[0], n=8, smooth=180); return tips

def big_tree(p, H, Rb):
    tips = fronds(p, H, Rb, 1.16); m = _par(); rg = random.Random(4)
    for n, (e, o, u) in enumerate(tips):
        q = (n*5) % 7
        if q in (0, 3) and u < .97:                                                                                  # glass balls, some with a gold band
            s = rg.uniform(.075, .105)*(1-.35*u); c = e-o*.03-Z*(s*1.25+.03); ball(s, p.balls[n % 4], c, n=16); cyl(s*.26, s*.3, p.gold, (c.x, c.y, c.z+s*.9), n=8, bevel=.004)
            if n % 3 == 0: torus(s*1.0, s*.10, p.balls[1] if n % 4 != 1 else p.gold, c, n=22, m=5)
        elif q in (1, 5, 6): w = m@(e-o*.02+Z*.02); BULBS.append((w.x, w.y, w.z, n % 5, .046))
        elif q == 2 and .08 < u < .85 and n % 2:
            with G(tuple(e-o*.02+Z*.03), (0, 0, math.degrees(math.atan2(o.y, o.x))+90)): bow(p.berry if n % 4 < 2 else p.white, (0, 0, 0), .46)
        if q in (0, 2, 4) and u < .9: w = m@(e-o*(.42*(1-u)+.10)+Z*(.10+.12*(1-u))); BULBS.append((w.x, w.y, w.z, (n+2) % 5, .040))       # and deeper in the tree
    beads = M('#c9973f', '#f4d58a', 'clay', 1, gloss=.8); T = 5.2; N = 300                                             # a chain of golden beads winds round the tree
    for i in range(N):
        t = i/(N-1); z = 1.10+(H-1.60)*t; u = (z-1.0)/(H-1.3); r = (Rb*max(0, 1-u)**.80+.15*Rb)*(.90+.03*math.sin(i*.55)); a = 6.2832*T*t+.6; ball(.021, beads, (r*math.cos(a), r*math.sin(a), z-.22*r+.05*math.sin(i*.55)), n=6)
    with G((0, -.02, H+.16)): star(.34, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), k=5); star(.20, M('#f0c878', '#fff0c0', 'clay', 1, gloss=.6, emit=1.4, col='#ffdf9a'), (0, -.06, 0), k=5)
    c = m@Vector((0, 0, H+.16)); BULBS.append((c.x, c.y, c.z, 6, .8))
def _par(): return town._par_()

# x, y, turn, width, depth, height, wall, roof, scale, colour of the awning (None = a house without a shop)
HOUSES = [(CX-6.9, 7.6, 30, 3.2, 2.7, 2.7, '#c9824e', '#7a3a2c', 1.05, 0), (CX-10.0, 3.0, 62, 2.9, 2.6, 2.6, '#3f7a63', '#6b3a2e', 1.05, None), (CX-2.0, 12.4, 8, 2.9, 2.6, 2.6, '#d8b27c', '#8a4030', 1.0, None), (CX+2.6, 10.6, -8, 3.3, 2.7, 2.8, '#a4474c', '#5b3a34', 1.05, 1), (CX+7.0, 7.4, -34, 3.1, 2.7, 2.6, '#4d7f94', '#5b3a34', 1.05, 2), (CX+10.2, 2.4, -66, 2.9, 2.6, 2.6, '#c9824e', '#7a3a2c', 1.05, None), (CX-11.0, -2.6, 86, 3.0, 2.6, 2.7, '#a4474c', '#5b3a34', 1.0, None), (CX+11.4, -3.2, -86, 3.0, 2.6, 2.7, '#3f7a63', '#6b3a2e', 1.0, None)]
FIRS = [(CX-4.5, 5.4, 1.15), (CX-3.4, 7.4, 1.4), (CX-8.9, 5.6, 1.3), (CX+4.6, 5.5, 1.1), (CX+4.9, 8.8, 1.5), (CX+9.2, 5.0, 1.35), (CX-7.0, 2.4, .95), (CX+7.3, 2.6, 1.0), (CX-5.6, 10.9, 1.6), (CX+.2, 9.4, 1.05), (CX+5.4, 13.0, 1.8), (CX-9.6, 9.4, 1.8), (CX+10.0, 9.4, 1.9), (CX-7.4, -1.4, 1.1), (CX+7.6, -1.2, 1.15), (CX-13.0, 5.6, 1.9), (CX+13.4, 5.2, 1.9), (CX+.6, 15.8, 1.9), (CX+9.0, 14.6, 2.2), (CX-10.6, 15.0, 2.2), (CX-13.6, .4, 1.6), (CX+13.8, -.4, 1.7), (CX+3.4, 17.6, 2.2)]
GRID = dict(x=-2.0, y=-3.6, d=.8, nx=11, ny=9, z=(.55, 1.55))
ISL = dict(ground=(0, 1))

def extra():
    return dict(firs=[[round(x, 2), round(gz(x, y)-.14, 2), round(-y, 2), s] for x, y, s in FIRS], deck=[CX, DECK[2], -CY, DECK[0], DECK[1]], tree=[TREE[0], DECK[2], -TREE[1]], fires=[[round(FIRE[0], 3), round(gz(*FIRE), 3), round(-FIRE[1], 3)]])

def light(which):
    """sky = blue dusk, moon = from behind, lamp = street lamps, town = windows, key = the main warm light, fire = the fire basket, bulb = the tree and the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.42, -1, -.60), 4.0, '#a9c2ff', 2.2)
    if which == 'lamp':
        for x, y in LAMPS: lamp((x, y, gz(x, y)+2.62), 58, '#ffb866', .14)
    if which == 'town':
        for x, y, rz, *_ in HOUSES: a = math.radians(rz); lamp((x+math.sin(a)*2.5, y-math.cos(a)*2.5, gz(x, y)+1.6), 40, '#ffb060', .5)
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (2.0, 2.0), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60
    if which == 'fire': x, y = FIRE; lamp((x, y, gz(x, y)+.72), 46, '#ffffff', .16); lamp((x, y, gz(x, y)+.95), 22, '#ffffff', .12)

from park import snow_relief as _sr
def snow_relief(m, path):
    import park; old = park.IN; park.IN = IN; _sr(m, path); park.IN = old
VIEW = {'tree': ((CX, -.6, 1.12), 0, 11, 8.8), 'wide': ((CX-.6, 2.0, 2.3), 0, 9, 17), 'tall': ((CX, -.2, 2.0), 0, 8, 12), 'top': ((CX, 1, 0), 0, 62, 36), 'deck': ((CX, -1.2, .5), 0, 20, 7)}

if __name__ == '__main__':
    build(); p_ = M('#c4525a'); rl = os.environ.get('RELIEF')
    if rl: os.path.exists(rl) or relief(rl); snow_relief([m for m in bpy.data.materials if m.get('i') is not None and MATS[m['i']]['scale'] == .36][0], rl)
    [light(k) for k in ('key', 'lamp', 'town', 'fire')]; world('#2f4d92', .55); sun((-.42, -1, -.60), .5, '#a9c2ff', 2.2)
    for i in range(8): x, y = (CX+(-1.35+.9*i, 0)[0], -1.95) if i < 4 else (CX+(-1.8, -.9, .9, 1.8)[i-4], -1.15); box((.42, .42, .36), p_, (x, y, DECK[2]+.18))                                       # boxes and dolls for the size
    for x in (CX-2.65, CX+2.65): ball(.29, p_, (x, -.6, DECK[2]+.93), (1, .95, .9)); ball(.2, p_, (x, -.6, DECK[2]+.45), (1, .8, 1.7))
    for x, y, s in FIRS:
        for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1 and not o.get('copy')]: c = o.copy(); c['copy'] = 1; bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, gz(x, y)-.14))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['tree']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 16)), res=(480, 640) if n == 'tall' else (720, 480))
