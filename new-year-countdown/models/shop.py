"""Task 2: the window of the toy shop. python shop.py preview <out> [views] | import build() from bake.py
The toys, the children and the curtain are not here: they move, the page puts them in (see window_toys.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import town
from town import *
from town import _par_
from window_toys import letter
from toys import flat, ngon

KEY, KEYAT = (-4.6, -12.0, 6.4), (0, 0, 1.3)                   # the main light, also in the page
W, Z0, Z1 = 2.0, .62, 2.62                                     # the window: half its width, lower and upper edge; the wall stands at y = 0
STEP = (.84, .80)                                              # where the step begins and how high it is
FLOOR, BACK = .66, 1.56
IN = (-5.0, 5.0, -3.0, -.02)                                   # the pavement and the snow in front of the shop
gz = lambda x, y: 0.0

def waves(x, y): return .5*np.sin(x*.9+1.3*np.sin(y*.7))*np.cos(y*.8+.8*np.sin(x*.6))+.3*np.sin(x*2.1+y*1.1+2)*np.sin(y*1.9-x*.9)
def smooth(a, b, x): t = np.clip((np.asarray(x, float)-a)/(b-a), 0, 1); return t*t*(3-2*t)
def snowy(x, y):
    """height of the snow: none on the pavement, a soft bank round it"""
    x, y = np.asarray(x, float), np.asarray(y, float); side = np.maximum(np.abs(x)-4.05-.18*np.sin(y*1.7), -(y+2.72+.12*np.sin(x*1.3+.6))); far = smooth(3, 14, np.hypot(x*.8, y+1)); return -.10+(.24+.06*waves(x, y))*smooth(-.06, .42, side)+far*(.55+.5*waves(x*.3, y*.3))
def relief(path):
    """grains of the snow: only the light sees them"""
    s = 60; x0, x1, y0, y1 = IN; X, Y = np.meshgrid(np.linspace(x0, x1, int((x1-x0)*s)), np.linspace(y0, y1, int((y1-y0)*s))); D = np.random.default_rng(5).normal(0, .0011, X.shape)
    for q, a in ((6, .006), (15, .0035), (34, .0022)): D += a*np.sin(X*q+2.1*np.sin(Y*q*.7))*np.sin(Y*q*1.1+1.7*np.sin(X*q*.6))
    np.save(path, D.astype('f4')); return D

def pavement(p):
    st = [M(a, b, 'clay', .9, gloss=.10) for a, b in (('#8c7f7a', '#b9aca3'), ('#85756d', '#b0a093'), ('#94897f', '#c2b6a8'))]; rg = random.Random(4); y = -.04; k = 0
    with using(grp='S', w=.55):
        while y > -2.9:
            d = (.46, .52, .44, .50, .48, .54)[k % 6]; x = -4.3-(.42 if k % 2 else 0)
            while x < 4.4: w = rg.uniform(.66, .92); o = box((w-.022, d-.022, .10), st[rg.randrange(3)], (x+w/2, y-d/2, -.05+rg.uniform(-.004, .004)), bevel=.014, seg=2, grain=0); o['tint'] = rg.uniform(.90, 1.08); x += w
            y -= d; k += 1
    box((9.6, 3.1, .06), M('#4a4350', '#625a66', 'clay', .8), (0, -1.5, -.09), bevel=.01, seg=1)
def snow_ground(p):
    x0, x1, y0, y1 = IN; xs = np.linspace(x0, x1, 72); ys = np.linspace(y0, y1, 26); g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5)
    with using(grp='S', isl='ground', w=.40): o = grid_surface([[(x, y, float(snowy(x, y))) for y in ys] for x in xs], g, smooth=180); o['sheet'] = 1
    Q = []; m = 12; ring = [(x, y0) for x in xs[::3]]                                                              # the wide snow in front and at the sides
    ring = [(x0, y) for y in ys[::-3]]+[(x0, y0)]+ring[1:-1]+[(x1, y0)]+[(x1, y) for y in ys[::3]]; c = Vector((0, -.6, 0))
    for a in ring: a = Vector((*a, 0)); d = a-c; d.y = min(d.y, .4); Q.append([(w.x, w.y, float(snowy(w.x, w.y))-(.02 if j == 0 else 0)) for j in range(m+1) for w in [a+d*((j/m)**1.7*4.6)]])
    o = grid_surface(Q, p.snow2, smooth=180); o['sheet'] = 1
    o = grid_surface([[(x, y, -.12+.35*float(smooth(4, 16, abs(x)))+.25*float(waves(x*.3, y*.3))*float(smooth(3, 8, y))) for y in (1.6, 3, 5, 8, 12, 17, 24, 34)] for x in np.linspace(-26, 26, 27)], p.snow2, smooth=180); o['sheet'] = 1          # behind the shop

def scallop(p, x0, x1, z, y, n, h, m, fr, th=.026, dep=.030):
    """a velvet frill with soft folds and a golden fringe"""
    P = []; F = []; N = n*8
    for i in range(N+1):
        u = i/N; x = x0+(x1-x0)*u; a = math.pi*u*n; low = h*(.70+.30*abs(math.sin(a))**.7); f = dep*math.sin(a*4); P.append([(x, y-.012-f*t-.02*math.sin(math.pi*t), z-low*t) for t in (0, .12, .3, .55, .8, 1)]); F.append(Vector((x, y-.014-f, z-low)))
    o = grid_surface(P, m, smooth=180); o['look'] = (0, -1, 0); tube(F, .013, fr, 5, caps=False)
    for i in range(0, N, 1): c = F[i].lerp(F[i+1], .5); lathe([(.0085, 0), (.0065, -.045), (0, -.05)], fr, c, n=5)
    return o
def star5(r, t, m, loc, rot=(0, 0, 0)): return star(r, m, loc, rot, depth=t/r) if t > .015 else flat(ngon(r, 10, 0, .5), m, loc, rot, t)

def window(p):
    """frame, inside, step, velvet"""
    red = M('#741b2a', '#a53443', 'felt', 1.6, sheen=.8); fr = M('#b98a3c', '#ecc97c', 'felt', 2, gloss=.5, sheen=.3); wall = M('#d3a566', '#efcd98', 'wall', .8, sheen=.2); fl = p.snow; X = W+.34; y1 = BACK; sf, sh = STEP; gold = p.gold
    with using(grp='S', w=1.5):
        box((2*X, .06, Z1-Z0+.30), wall, (0, y1+.03, (Z0+Z1)/2+.06), bevel=.005, seg=1); [box((.06, y1, Z1-Z0+.30), wall, (s*(X+.03), y1/2, (Z0+Z1)/2+.06), bevel=.005, seg=1) for s in (-1, 1)]; box((2*X, y1, .06), M('#a9713f', '#d79e62', 'wood', .8), (0, y1/2, Z1+.20), bevel=.005, seg=1)
        # soft white cloth like snow on the floor and on the step; its edge hangs over
        def cloth(ya, yb, z, hang, seed):
            P = []
            for i in range(73):
                x = -X+2*X*i/72; q = .018*math.sin(x*7+seed)+.012*math.sin(x*17+seed*2); e = hang*(.62+.38*math.sin(x*4.2+seed*1.7)*math.sin(x*2.3+seed)); r = [(x, yb-(yb-ya)*t, z+.008*math.sin(x*5+t*6+seed)*math.sin(math.pi*t)) for t in np.linspace(0, .94, 9)]+[(x, ya-.004, z-.010), (x, ya-.030, z-.040+q*.2), (x, ya-.036-q*.5, z-.04-e*.5), (x, ya-.030-q, z-.04-e)]; P.append(r)
            o = grid_surface(P, fl, smooth=180); o['look'] = (0, -.5, .8); return o
        cloth(-.05, sf+.06, FLOOR, .0, 1); cloth(sf, y1+.02, FLOOR+sh, .13, 2)
        P = []                                                                                                       # the front of the step: velvet in quiet folds
        for i in range(181): x = -X+2*X*i/180; f = .026*math.sin(x*17+.6*math.sin(x*3))+.008*math.sin(x*7); P.append([(x, sf+.020+f, FLOOR-.01+(sh-.045)*t) for t in (0, .5, 1)])
        o = grid_surface(P, red, smooth=180); o['look'] = (0, -1, 0)
    pale = M('#f3e7cf', '#fffaf0', 'clay', 1, gloss=.4)
    for i, (x, z, r) in enumerate(((-1.93, 2.02, .05), (-1.95, 2.36, .032), (-1.02, 2.30, .055), (-.93, 1.86, .034), (-.02, 2.12, .036), (.02, 2.38, .05), (.93, 2.33, .036), (.97, 1.93, .052), (1.92, 2.28, .055), (1.95, 1.84, .034), (-1.42, 2.40, .03), (1.45, 2.42, .03), (-.55, 2.36, .03), (.50, 2.40, .03))): star5(r, .010, pale if i % 2 else gold, (x, y1-.004, z), (0, (i*37) % 40-20, 0))
    scallop(p, -W-.10, W+.10, Z1+.10, .055, 7, .30, red, fr)
    # frame of the window: cream wood, a golden line, a deep sill
    a, b = 2*W, Z1-Z0; zc = (Z0+Z1)/2
    with using(grp='S', w=.9):
        for s in (-1, 1): box((.17, .20, b+.34), p.cream, (s*(W+.085), -.06, zc), bevel=.03, seg=2, grain=2)
        box((a+.34+.06, .22, .17), p.cream, (0, -.07, Z1+.085), bevel=.03, grain=0); box((a+.62, .42, .10), p.honey, (0, -.15, Z0-.05), bevel=.03, grain=0)
    for s in (-1, 1): box((.022, .022, b), gold, (s*(W+.004), -.155, zc), bevel=.007, seg=1); box((.022, .022, b), p.berryw, (s*(W+.125), -.163, zc), bevel=.007, seg=1)
    box((a+.03, .022, .022), gold, (0, -.17, Z1+.012), bevel=.007, seg=1); box((a+.10, .022, .022), p.berryw, (0, -.182, Z1+.125), bevel=.007, seg=1)
    for sx in (-1, 1):                                                                                               # snow lies in the corners of the sill and of the frame
        snowcap((sx*(W+.24), -.20, Z0), (sx*(W-.62), -.20, Z0), .22, .085, p.snow, over=.03, n=16, seed=3+sx); star5(.066, .020, p.berryw, (sx*(W+.085), -.166, Z1+.085))
    snowcap((-W+.7, -.24, Z0), (W-.7, -.24, Z0), .16, .035, p.snow, over=.03, n=26, seed=9)
    for i in range(13): q = R.uniform(.07, .17); x = -W-.2+(2*W+.4)*(i+.5)/13; lathe([(0, -q), (.010, -q*.6), (.021, 0), (0, .02)], p.ice, (x, -.33, Z0-.095), n=6)

def facade(p):
    wl = M('#27583f', '#4b8a64', 'wood', .9, gloss=.12); dk = M('#183d30', '#316650', 'wood', .7, gloss=.12); H = 4.50; L = 4.62; n = 12; s = H/n; X = W+.10
    with using(grp='S', w=.46):
        for i in range(n):                                                                                           # planks to the left and to the right of the window, over and under it
            z = (i+.5)*s; cut = Z0-.10 < z < Z1+.14; parts = ((-L, -X), (X, L)) if cut else ((-L, -1.2+.9*(i % 2)), (-1.2+.9*(i % 2), L))
            for a, b in parts: o = box((b-a-.008, .12, s*.968), wl, ((a+b)/2, .0, z), bevel=.018, seg=1, grain=0); o['tint'] = R.uniform(.93, 1.07)
    box((2*L, .5, H), dk, (0, 2.2, H/2), bevel=.02, seg=1); [box((.12, 2.3, H), wl, (sx*(L-.06), 1.1, H/2), bevel=.02, seg=1) for sx in (-1, 1)]
    for sx in (-1, 1): box((L-X-.02, .03, H), dk, (sx*(L+X)/2, .075, H/2), bevel=.005, seg=1)                                # behind the planks: no light comes through
    for sx in (-1, 1): box((.26, .24, H+.04), p.cream, (sx*(L-.02), -.05, H/2), bevel=.04, grain=2); box((.36, .32, .20), p.cream, (sx*(L-.02), -.07, .10), bevel=.03); star5(.10, .03, p.gold, (sx*(L-.02), -.185, H-.38))
    box((2*X, .10, .30), wl, (0, .0, .47), bevel=.01, seg=1, grain=0)
    for sx in (-1, 1):                                                                                               # panels under the window
        for k in range(3): x = sx*(.36+.72*k) if k else sx*.36; box((.60, .03, .30), p.cream, (x, -.075, .29), bevel=.012, seg=1); box((.50, .03, .20), wl, (x, -.088, .29), bevel=.012, seg=1)
    soft((2*L+.1, 2.5, .34), p.snow, (0, 1.25, H+.12), k=5, puff=.10, n=6, wr=.04, seed=4)                               # the flat roof, seen from the air
    # cornice, snow and icicles on it, gable with a round window
    box((2*L+.34, .62, .16), p.cream, (0, -.12, H+.04), bevel=.04, grain=0); box((2*L+.18, .46, .10), p.berryw, (0, -.09, H-.10), bevel=.03, grain=0); snowcap((-L-.12, -.14, H+.11), (L+.12, -.14, H+.11), .66, .24, p.snow, over=.05, n=60, seed=5, drip=.12)
    for i in range(34): q = R.uniform(.08, .26); lathe([(0, -q), (.012, -q*.6), (.026, 0), (0, .02)], p.ice, (-L+(2*L)*(i+.5)/34, -.43, H-.02), n=6)
    gh = 1.35; prism([(-2.7, 0), (2.7, 0), (.75, gh), (-.75, gh)], .34, wl, (0, -.02, H+.10), bevel=.02); [box((2.44, .52, .13), p.cream, (sx*1.76, -.02, H+.10+gh/2+.06), (0, sx*34.6, 0), bevel=.03, grain=0) for sx in (-1, 1)]; box((1.75, .52, .13), p.cream, (0, -.02, H+.13+gh), bevel=.03, grain=0)
    snowcap((-.95, -.02, H+gh+.17), (.95, -.02, H+gh+.17), .56, .22, p.snow, seed=8); [snowcap((sx*2.72, -.02, H+.26), (sx*.86, -.02, H+gh+.10), .54, .18, p.snow, seed=9+sx, drip=.02) for sx in (-1, 1)]
    with G((0, -.03, H+.72)): cyl(.36, .10, p.cream, (0, .03, 0), (90, 0, 0), n=34, bevel=.025); cyl(.28, .05, p.win, (0, -.045, 0), (90, 0, 0), n=30, bevel=.008); box((.56, .05, .035), p.cream, (0, -.095, 0), bevel=.008, seg=1); box((.035, .05, .56), p.cream, (0, -.095, 0), bevel=.008, seg=1)
    # the sign: warm letters that glow a little
    wm = M('#ffdca6', '#fff0d2', 'clay', 1, gloss=.3, emit=.55, col='#ffd9a0'); sg = M('#8a2430', '#b8424c', 'wood', .8, gloss=.25)
    with G((0, -.10, 3.68)):
        box((2.90, .10, .60), p.gold, (0, .01, 0), bevel=.045, grain=0); box((2.80, .10, .50), sg, (0, -.02, 0), bevel=.035, grain=0)
        for i, c in enumerate('TOYS'): letter(c, .345, wm, (-.72+.48*i, -.072, 0), .022)
        [star5(.115, .035, p.gold, (sx*1.13, -.085, 0)) for sx in (-1, 1)]; snowcap((-1.36, -.0, .29), (1.36, -.0, .29), .16, .10, p.snow, over=.02, n=26, seed=12)
    # striped cloth roof over the sign
    with G((0, -.10, 4.40)):
        k = 14; w = 5.0; h, out = .36, .86
        for i in range(k):
            x0 = -w/2+w*i/k; x1 = x0+w/k; P = [[(x, -out*t, -h*t-.02*math.sin(math.pi*t)) for t in (0, .33, .66, 1)]+[(x, -out-.01, -h-.13*max(0, math.sin(math.pi*(x-x0)/(x1-x0)))**.5-.03)] for x in [x0+(x1-x0)*q/6 for q in range(7)]]
            o = grid_surface(P, p.berry if i % 2 == 0 else p.white, smooth=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; md.offset = 0
        snowcap((-w/2+.06, -.20, -.03), (w/2-.06, -.20, -.03), .44, .13, p.snow, over=.04, n=34, seed=2, up=(0, -.35, 1)); [tube([(sx*(w/2-.03), 0, -.44), (sx*(w/2-.03), -out, -h-.02)], .016, p.iron, 6) for sx in (-1, 1)]
    # door on the right
    x = 3.52
    with G((x, -.06, 0)):
        box((1.12, .16, 2.10), p.cream, (0, -.02, 1.05), bevel=.035, grain=2); box((.90, .12, 1.94), sg, (0, -.07, .97), bevel=.03, grain=2); box((.62, .10, .74), p.win, (0, -.115, 1.42), bevel=.02, seg=1); box((.70, .06, .05), p.cream, (0, -.165, 1.42), bevel=.012, seg=1); box((.05, .06, .82), p.cream, (0, -.165, 1.42), bevel=.012, seg=1); [box((.05, .07, .84), p.cream, (s*.33, -.155, 1.42), bevel=.012, seg=1) for s in (-1, 1)]; [box((.70, .07, .05), p.cream, (0, -.155, 1.42+s*.39), bevel=.012, seg=1) for s in (-1, 1)]
        box((.62, .03, .56), M('#751c28', '#a03540', 'wood', .8, gloss=.25), (0, -.135, .48), bevel=.012, seg=1); ball(.042, p.gold, (.37, -.17, .93), n=14); box((1.25, .66, .09), p.oak, (0, -.30, .035), bevel=.025, grain=0); snowcap((-.60, -.02, 2.10), (.60, -.02, 2.10), .24, .10, p.snow, seed=4, n=14)
        wreath(p, (0, -.22, 1.46), .235)
    # a lantern beside the window and a little tree on the left
    for sx in (-1, 1):
        with G((sx*2.62, -.06, 2.42)):
            tube([(0, 0, .10), (0, -.12, .20), (0, -.27, .17), (0, -.28, .10)], .015, p.iron, 6); box((.09, .04, .24), p.iron, (0, .0, .08), bevel=.012); lathe([(.045, -.22), (.082, .02), (0, .02)], M('#ffd18a', '#ffe6b8', 'clay', 1, emit=5, col='#ffc067'), (0, -.28, 0), n=6); [tube([(.047*math.cos(a), -.28+.047*math.sin(a), -.22), (.086*math.cos(a), -.28+.086*math.sin(a), .02)], .007, p.iron, 4) for a in np.arange(6)*1.0472]; lathe([(0, .11), (.03, .09), (.115, .02), (0, .01)], p.iron, (0, -.28, 0), n=6); cyl(.055, .02, p.iron, (0, -.28, -.235), n=6, bevel=.004); ball(.085, p.snow, (0, -.28, .085), (1, 1, .45), 12); glow(0, -.28, -.09, 6, .42)
    with G((-3.52, -.62, 0)): tub(p); small_tree(p, 1.85, .62)

def wreath(p, loc, r):
    with G(loc):
        for i in range(34):
            a = 6.2832*i/34; c = Vector((r*math.cos(a), 0, r*math.sin(a))); lv = Leaves(); lv.add(c, (math.cos(a+1.2*(1 if i % 2 else -1)), -.35, math.sin(a+1.2*(1 if i % 2 else -1))), (0, -1, 0), r*.72, r*.20, .014, .1, 3, 5); lv.done(p.pine[i % 3])
        bow(p.berry, (0, -.06, -r), r*4); [ball(.032, p.balls[0], (r*math.cos(a), -.06, r*math.sin(a)), n=10) for a in (.5, 1.57, 2.6, 3.7, 5.7)]
def small_tree(p, H, Rb):
    """a light version of party_tree"""
    tips = fir_shape(p, H, Rb, 8, 1.15, True, .13, z0=.45); m = _par_()
    for n, (e, o, u) in enumerate(tips):
        q = (n*7) % 5
        if q == 0 and u < .97: s = .062*(1-.25*u); c = e+o*.02-Z*(s*1.25+.02); ball(s, p.balls[n % 4], c, n=12)
        elif q in (2, 4) and n % 3: w = m@(e+o*.03+Z*.03); BULBS.append((w.x, w.y, w.z, n % 5, .030))
    star5(.17, .05, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), (0, -.02, H+.10)); c = m@Vector((0, 0, H+.10)); BULBS.append((c.x, c.y, c.z, 6, .3))
def tub(p): lathe([(0, 0), (.20, 0), (.26, .32), (.28, .33), (.28, .38), (.23, .38), (.22, .33), (0, .33)], p.berryw, n=24); [torus(r, .014, p.gold, (0, 0, z), n=28, m=6) for r, z in ((.217, .08), (.247, .24))]; lathe([(0, .41), (.15, .40), (.225, .35)], p.snow, n=16, smooth=180)

LAMPS = [(-4.75, -2.2), (4.75, -2.2)]
def lights(p):
    cord = M('#23382f', '#37554a', 'clay', 2)
    for s in (-1, 1): string([(s*(W-.02), .10, Z0+.12), (s*(W-.02), .10, Z1-.24)], 7, .040, 1+s, cord, 0)                 # inside, along the glass
    string(sag((-W+.05, .13, Z1-.19), (0, .13, Z1-.19), .07, 14), 8, .040, 0, cord, .04); string(sag((0, .13, Z1-.19), (W-.05, .13, Z1-.19), .07, 14), 8, .040, 3, cord, .04)
    for i in range(4): x0 = -4.5+2.25*i; string(sag((x0, -.47, 4.45), (x0+2.25, -.47, 4.45), .16, 20), 9, .055, i, cord, .07)                              # under the roof
    g = sag((-W-.10, -.20, Z1+.24), (W+.10, -.20, Z1+.24), -.03, 20); garland(g, .06, p.pine, n=112, L=.15, w=.040); m = [at(g, (i+.5)/12)[0] for i in range(12)]
    for i, q in enumerate(m): glow(q.x, q.y-.09, q.z-.01, i % 5, .046); i % 2 or ball(.040, p.balls[(i//2) % 4], q+Vector((.17, -.075, -.035)), n=12)
    for sx in (-1, 1): bow(p.berry, (sx*(W+.10), -.27, Z1+.24), .72)

def build():
    reset(); BULBS.clear(); p = palette(); snow_ground(p); pavement(p); facade(p); window(p); lights(p)
    for i, (x, y) in enumerate(LAMPS):
        with G((x, y, float(snowy(x, y))), (0, 0, 0)): street_lamp(p, 2.45, True, i)
    for i, (x, y, rz, w, d, h, a, b) in enumerate(HOUSES):
        with G((x, y, -.10), (0, 0, rz)): house(p, w, d, h, a, b, i)
    with G((0, 60, 0)): fir_shape(p)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

HOUSES = [(-7.9, 2.6, 16, 3.0, 2.6, 2.6, '#c9824e', '#7a3a2c'), (7.9, 2.6, -16, 3.0, 2.6, 2.6, '#4d7f94', '#5b3a34')]                       # x, y, turn, width, depth, height, wall, roof
FIRS = [(-5.7, .7, 1.05), (5.7, .8, 1.1), (-6.4, -1.6, 1.25), (6.5, -1.5, 1.2), (-5.2, 4.6, 2.0), (5.3, 4.8, 2.1), (-9.8, .2, 1.6), (9.9, .0, 1.6), (-2.6, 6.2, 2.3), (2.9, 6.6, 2.4), (.2, 7.4, 2.6), (-10.4, 5.2, 2.2), (10.5, 5.4, 2.2)]
GRID = dict(x=-3.6, y=-2.8, d=.8, nx=10, ny=6, z=(.95, 1.80))
ISL = dict(ground=(0, 1))

def extra(): return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], win=[W, Z0, Z1, FLOOR, STEP[0], STEP[1]])

def light(which):
    """sky = blue dusk, moon = from behind, lamp = street lamps and lanterns, town = windows, fill = the lamps in the shop window, key = the main warm light, bulb = the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.62, .55, -.75), 3.0, '#a9c2ff', 3)
    if which == 'lamp':
        for x, y in LAMPS: lamp((x, y, float(snowy(x, y))+2.62), 58, '#ffb866', .14)
        for s in (-1, 1): lamp((s*2.62, -.46, 2.30), 16, '#ffb866', .06)
        for x in (-.9, .9): lamp((x, -.80, 4.02), 7, '#ffcf8e', .10)                                                  # under the striped roof, for the sign
    if which == 'town':
        for x, y, rz, *_ in HOUSES: a = math.radians(rz); lamp((x+math.sin(a)*2.5, y-math.cos(a)*2.5, 1.5), 40, '#ffb060', .5)
        lamp((3.52, -.75, 1.5), 7, '#ffb060', .25)
    if which == 'fill':
        area((0, .16, Z1+.02), (0, .95, 1.0), (3.9, .14), 60, '#ffd6a0'); [lamp((x, .95, Z1+.02), 7, '#ffcf96', .12) for x in (-1.5, -.5, .5, 1.5)]
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (1.6, 1.6), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60

from park import snow_relief as _sr
def snow_relief(m, path):
    import park; old = park.IN; park.IN = IN; _sr(m, path); park.IN = old
VIEW = {'win': ((0, .2, 1.62), 0, 5, 7.4), 'wide': ((0, 0, 2.6), 0, 6, 15), 'tall': ((0, 0, 1.9), 0, 8, 11.5), 'side': ((0, .4, 1.5), 34, 8, 7)}

if __name__ == '__main__':
    build(); p_ = M('#c4525a'); [light(k) for k in ('fill', 'key', 'lamp', 'town')]; world('#2f4d92', .55)
    if os.environ.get('DOLLS'):
        for x, y, z in [(x, .50, FLOOR) for x in (-1.42, -.48, .46, 1.42)]+[(x, 1.18, FLOOR+STEP[1]) for x in (-1.42, -.48, .46, 1.42)]: box((.6, .3, .7), p_, (x, y, z+.35))
        for x in (-2.6, 2.6): ball(.29, p_, (x, -.95, .93), (1, .95, .9)); ball(.2, p_, (x, -.95, .45), (1, .8, 1.7))
    for x, y, s in FIRS:
        for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1 and not o.get('copy')]: c = o.copy(); c['copy'] = 1; bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['win']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 12)), res=(480, 640) if n == 'tall' else (840, 420) if n == 'win' else (720, 460))
