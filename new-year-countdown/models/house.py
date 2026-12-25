"""Task 3: the house with twelve windows. python house.py preview <out> [views] | import build() from bake.py
The month scenes, the glow of a window and the children are not here: the page puts them in. An empty niche is dark and blue."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop
from kit import *
from town import *
from shop import waves, smooth, small_tree, tub, star5, wreath

KEY, KEYAT = (-4.6, -12.0, 7.4), (0, 0, 2.4)                   # the main light, also in the page
IN = (-5.0, 5.0, -5.0, -.02)                                   # the fine snow with the path in front of the house
XS, ZS = (-2.1, -.7, .7, 2.1), (4.35, 2.95, 1.55)              # middles of the windows, January = top left
OW, OH, OD = .94, .98, .50                                     # opening: width, height, depth
L, D, H = 2.98, 3.0, 5.40                                     # the house: half its width, depth, height of the walls
RH = 1.90                                                      # height of the roof
AX, AY, AW, AH = 3.72, .22, 1.40, 2.28                         # the small porch room with the door: middle, front, width, height
gz = lambda x, y: 0.0

def off_path(x, y):
    """distance from the edge of the path, less than 0 = on it"""
    a = np.maximum(np.abs(x)-4.05, np.abs(y+1.30)-.62); c = .55*np.sin((y+1.3)*.75); b = np.maximum(np.abs(x-c)-.62, y+1.3); d = np.maximum(np.abs(x-AX)-.62, np.abs(y+.7)-.75); return np.minimum(np.minimum(a, b), d)
def snowy(x, y):
    """height of the snow: none on the path, a soft bank round it, higher far away"""
    x, y = np.asarray(x, float), np.asarray(y, float); s = off_path(x, y)+.06*np.sin(x*2.3+y)+.05*np.sin(y*3.1-x*1.3); s = np.maximum(s, .5*smooth(-4.55, -5.0, y)); far = smooth(3.5, 15, np.hypot(x*.8, (y+1)*.8)); near = 1-.75*smooth(6, 16, y)
    return -.10+(.25+.06*waves(x, y))*smooth(-.14, .30, s)+far*near*(.55+.5*waves(x*.3, y*.3))
shop.IN, shop.snowy = IN, snowy
relief, snow_relief = shop.relief, shop.snow_relief

def ground(p):
    x0, x1, y0, y1 = IN; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5)
    with using(grp='S', isl='ground', w=.36): o = grid_surface([[(x, y, float(snowy(x, y))) for y in np.linspace(y0, y1, 30)] for x in np.linspace(x0, x1, 56)], g, smooth=180); o['sheet'] = 1
    # the wide snow: a net with a hole for the fine part, closed behind the house too
    out = [.4, .8, 1.25, 1.75, 2.3, 3, 3.8, 4.8, 6.5, 9, 12.5, 17, 23]; X = [x0-a for a in out[::-1]]+list(np.linspace(x0, x1, 21))+[x1+a for a in out]; Y = [y0-a for a in (9, 6, 4, 2.4, 1.2, .5)]+list(np.linspace(y0, y1, 11))+[.5, 1, 1.5, 2, 2.6, 3.3, 4.1, 5,  6.1, 7.6, 9.4, 11.4, 13.6, 16, 18.6, 22, 27, 34]; v = []; f = []; m = len(Y); hole = lambda x, y: x0-.01 < x < x1+.01 and y0-.01 < y < y1+.01
    for x in X:
        for y in Y: v.append((x, y, float(snowy(x, y))-(.02 if hole(x, y) else 0)))
    for i in range(len(X)-1):
        for j in range(m-1):
            if not hole((X[i]+X[i+1])/2, (Y[j]+Y[j+1])/2): f.append((i*m+j, i*m+m+j, i*m+m+j+1, i*m+j+1))
    o = obj(mesh(v, f, [c for q in f for c in [(v[k][0], v[k][1]) for k in q]]), p.snow2, smooth=180, uv=1); o['sheet'] = 1
    st = [M(a, b, 'clay', .9, gloss=.10) for a, b in (('#8c7f7a', '#b9aca3'), ('#85756d', '#b0a093'), ('#94897f', '#c2b6a8'))]; rg = random.Random(4); y = -.18; k = 0
    with using(grp='S', w=.45):
        while y > -4.8:
            d = (.40, .46, .42)[k % 3]; x = -4.5-(.3 if k % 2 else 0)
            while x < 4.7:
                w = rg.uniform(.46, .66); c = (x+w/2, y-d/2); x += w
                if off_path(*c) < .08: o = box((w-.035, d-.035, .10), st[rg.randrange(3)], (*c, -.05+rg.uniform(-.006, .006)), (0, 0, rg.uniform(-3, 3)), bevel=.03, seg=1, grain=0); o['tint'] = rg.uniform(.90, 1.08)
            y -= d; k += 1
    with using(grp='V'): box((9.0, 1.5, .05), M('#5b5560', '#77707a', 'clay', .8), (0, -1.2, -.105), bevel=.01, seg=1)

def niche(p, x, z, i, m):
    """one window: a deep empty box, a frame, a sill with snow, small shutters; over it a little garland or a carved board"""
    a, b, t = OW/2, OH/2, .04
    with using(grp='S', w=.42):
        for s in (-1, 1): box((t, OD+.03, OH+2*t), m.inn, (x+s*(a+t/2), (OD-.03)/2, z), bevel=0)
        box((OW+.01, OD+.03, t), m.floor, (x, (OD-.03)/2, z-b-t/2), bevel=0, grain=0); box((OW+.01, OD+.03, t), m.inn, (x, (OD-.03)/2, z+b+t/2), bevel=0); box((OW+2*t, t, OH+2*t), m.back, (x, OD+t/2, z), bevel=0)
    f = .078
    with using(grp='S', w=.42): box((OW+2*f+.09, .27, .07), p.cream, (x, -.115, z-b-.037), bevel=.022, seg=2, grain=0)
    for s in (-1, 1): box((f, .17, OH+.02), p.cream, (x+s*(a+f/2), -.065, z), bevel=.02, seg=1, grain=2)
    box((OW+2*f+.02, .19, .085), p.cream, (x, -.07, z+b+.0425), bevel=.022, seg=2, grain=0)
    for s in (-1, 1): box((.05, .10, .07), m.wall2, (x+s*.40, -.105, z-b-.10), bevel=.014, seg=1)
    rg = random.Random(i+3); q = rg.uniform(-.2, .2)                                                              # the snow lies at the outer edge of the sill, the floor of the niche stays free
    snowcap((x-a-.08, -.175, z-b-.006), (x+q-.05, -.175, z-b-.006), .10, .055, p.snow, over=.018, n=9, m=7, seed=i, drip=.05); snowcap((x+q+.08, -.18, z-b-.006), (x+a+.08, -.18, z-b-.006), .09, .038, p.snow, over=.018, n=8, m=7, seed=i+20, drip=.06)
    for s in (-1, 1):                                                                                                # shutters: a green board with slats
        with G((x+s*(a+f+.066), -.078, z), (0, 0, s*9)):
            box((.118, .032, OH-.02), m.shut, (0, 0, 0), bevel=.010, seg=1, grain=2); [box((.082, .018, .36), m.shut2, (0, -.018, sg*.215), bevel=.007, seg=1, grain=2) for sg in (-1, 1)]; obj(mesh([(0, -.030, 0)]+[(q*math.sin(a), -.0265, q*math.cos(a)) for i_ in range(10) for a, q in [(i_*.6283, .026 if i_ % 2 == 0 else .012)]], [(0, 1+i_, 1+(i_+1) % 10) for i_ in range(10)]), p.cream, smooth=10)['look'] = (0, -1, 0)
    if (i+i//4) % 2 == 0:
        g = sag((x-a-.05, -.155, z+b+.075), (x+a+.05, -.155, z+b+.075), .055, 12); garland(g, .035, p.pine, n=23, L=.115, w=.034); bow(p.berry, (x, -.20, z+b+.055), .36); [ball(.024, p.balls[(i+k) % 4], (x+u, -.20, z+b+.03+.09*abs(u)), n=10) for k, u in enumerate((-.34, -.19, .19, .34))]
    else:
        prism([(-.50, 0), (.50, 0), (.36, .075), (.12, .10), (0, .145), (-.12, .10), (-.36, .075)], .12, p.cream, (x, -.155, z+b+.075), bevel=.014); star5(.038, .014, p.berryw, (x, -.162, z+b+.135)); [snowcap((x+s*.50, -.105, z+b+.135), (x+s*.07, -.105, z+b+.195), .12, .05, p.snow, over=.012, n=7, m=7, seed=i+s, drip=.03) for s in (-1, 1)]

def roof_side(p, m, w, y0, z0, y1, z1, over, k, th=.10, snow=.34, n_=10):
    """a slope from the eaves (y0, z0) up to the ridge (y1, z1), along x, with a thick blanket of snow"""
    a = math.atan2(z1-z0, y1-y0); S = math.hypot(z1-z0, y1-y0)+over; u = Vector((0, math.cos(a), math.sin(a))); n = Vector((0, -math.sin(a), math.cos(a))); n = n if n.z > 0 else -n; c = Vector((0, y1, z1))-u*(S/2)+n*(th/2)
    e = math.degrees(a); box((w, S, th), m, c, (e, 0, 0), bevel=.03, grain=0); soft((w+.12, S+.10, snow), p.snow, c+n*(th/2+snow*.38), (e, 0, 0), k=10, puff=.10, n=n_, wr=.05, seed=k)
def gable_roof(p, m, x, w, y0, y1, z, rise, over, k, snow=.24, th=.08):
    """a small roof with its gable to the front"""
    for s in (-1, 1):
        a = math.atan2(rise, w/2); S = math.hypot(rise, w/2)+over; q = Vector((-s*math.cos(a), 0, math.sin(a))); n = Vector((s*math.sin(a), 0, math.cos(a))); c = Vector((x, (y0+y1)/2, z+rise))-q*(S/2)+n*(th/2)
        box((S, y1-y0, th), m, c, (0, s*math.degrees(a), 0), bevel=.025, grain=1); soft((S+.05, y1-y0+.08, snow), p.snow, c+n*(th/2+snow*.36), (0, s*math.degrees(a), 0), k=4.4, puff=.10, n=7, wr=.04, seed=k+s)

def body(p, m):
    s3 = 1.05/3; rows = []                                                                                            # heights of the planks: three beside each window, one between the floors, three under them
    for i in range(3): rows.append(((i+.5)*1.025/3, 1.025/3, 0))
    for z in ZS[::-1]: rows += [(z-.35, s3, 1), (z, s3, 1), (z+.35, s3, 1), (z+.70, s3, 0)]
    rows[-1] = (ZS[0]+.525+(H-ZS[0]-.525)/2, H-ZS[0]-.525, 0)
    h = .505
    with using(grp='S', w=.46):
        for k, (z, d, cut) in enumerate(rows):
            j = -1.1+1.3*(k % 2)+.3*(k % 3); parts = [(-L, XS[0]-h)]+[(a+h, b-h) for a, b in zip(XS, XS[1:])]+[(XS[3]+h, L)] if cut else [(-L, j), (j, L)]
            for a, b in parts: o = box((b-a-.006, .12, d*.972), m.wall, ((a+b)/2, 0, z), bevel=.018, seg=1, grain=0); o['tint'] = R.uniform(.93, 1.07)
    for a, b in [(-L+.01, XS[0]-h-.01)]+[(a+h+.01, b-h-.01) for a, b in zip(XS, XS[1:])]+[(XS[3]+h+.01, L-.01)]: box((b-a, .06, H-.04), m.dark, ((a+b)/2, .096, H/2), bevel=.004, seg=1)          # behind the planks: no light comes through
    for x in XS:
        for a, b in ((.02, ZS[2]-OH/2-.045), (ZS[2]+OH/2+.045, ZS[1]-OH/2-.045), (ZS[1]+OH/2+.045, ZS[0]-OH/2-.045), (ZS[0]+OH/2+.045, H-.02)): box((2*h+.04, .05, b-a), m.dark, (x, .094, (a+b)/2), bevel=.004, seg=1)
    n = 9; q = H/n
    for i in range(n):                                                                                               # sides and back
        for s in (-1, 1): o = box((.12, D-.06, q*.972), m.wall, (s*(L-.06), D/2+.03, (i+.5)*q), bevel=.018, seg=1, grain=1); o['tint'] = R.uniform(.94, 1.06)
        box((2*L-.1, .12, q*.972), m.wall, (0, D-.06, (i+.5)*q), bevel=.018, seg=1, grain=0)
    box((2*L-.26, .06, H-.05), m.dark, (0, D-.17, H/2), bevel=.004, seg=1); [box((.05, D-.4, H-.05), m.dark, (s*(L-.16), D/2+.1, H/2), bevel=.004, seg=1) for s in (-1, 1)]; box((2*L-.2, D-.2, .05), m.dark, (0, D/2, H-.03), bevel=.004, seg=1)
    with using(grp='S', w=.40): [box((.21, .22, H+.02), p.cream, (s*(L-.03), -.035, H/2), bevel=.035, grain=2) for s in (-1, 1)]
    for s in (-1, 1): box((.21, .21, H+.02), p.cream, (s*(L-.03), D-.03, H/2), bevel=.035, grain=2)
    # stone foot, cornice
    fs = [M(a, b, 'clay', 1) for a, b in (('#8f8791', '#b7afb6'), ('#857b86', '#aaa1aa'), ('#988f94', '#c1b8ba'))]; x = -L-.03
    while x < L-.1: w = min(R.uniform(.36, .58), L+.03-x); box((w-.012, .24, .30), fs[R.randrange(3)], (x+w/2, -.04, .13), bevel=.04, seg=2, grain=0); x += w
    box((2*L+.12, .15, .11), p.cream, (0, -.065, H-.17), bevel=.03, grain=0); box((2*L+.08, .10, .05), p.berryw, (0, -.06, H-.255), bevel=.015, grain=0); [box((.20, D-.16, .12), p.cream, (s*(L+.02), D/2, H-.02), bevel=.03, grain=1) for s in (-1, 1)]; box((2*L+.12, .15, .11), p.cream, (0, D+.065, H-.17), bevel=.03, grain=0)
    # roof
    z = H+.05; prism([(-D/2-.02, 0), (D/2+.02, 0), (0, RH)], 2*L-.02, m.wall, (L-.01, D/2, z), (0, 0, 90), bevel=.015)
    roof_side(p, m.roof, 2*L+.62, 0, z+.02, D/2, z+RH, .34, 3); roof_side(p, m.roof, 2*L+.62, D, z+.02, D/2, z+RH, .34, 8, n_=7); snowcap((-L-.26, D/2, z+RH+.16), (L+.26, D/2, z+RH+.16), .52, .24, p.snow, over=.04, n=40, seed=4)
    a = math.atan2(RH, D/2); ey, ez = -.34*math.cos(a), z-.34*math.sin(a)
    for i in range(27): q = R.uniform(.05, .15)*(1 if i % 5 else 1.5); lathe([(0, -q), (.011, -q*.6), (.024, 0), (0, .02)], p.ice, (-L-.22+(2*L+.44)*(i+.5)/27, ey+.015, ez+.06), n=6)
    for q, y in ((3, ey+.03), (6, D-ey-.03)): snowcap((-L-.27, y, ez+.13), (L+.27, y, ez+.13), .30, .24, p.snow, over=.05, n=44, m=9, seed=q, drip=.10)            # the soft edge over the eaves
    for s in (-1, 1):                                                                                                # boards on the edges of the roof, a round window in each side wall
        for y0, y1 in ((0, D/2), (D, D/2)):
            t = 1 if y1 > y0 else -1; S = math.hypot(RH, D/2)+.33; c = Vector((s*(L+.31), D/2-t*math.cos(a)*S/2, z+RH-math.sin(a)*S/2+.02)); box((.07, S, .20), p.cream, c, (t*math.degrees(a), 0, 0), bevel=.02, grain=1)
        with G((s*(L-.0), D/2, z+.72), (0, 0, s*90)): cyl(.30, .08, p.cream, (0, .02, 0), (90, 0, 0), n=26, bevel=.02); cyl(.22, .05, p.win, (0, -.04, 0), (90, 0, 0), n=22, bevel=.008); box((.44, .04, .03), p.cream, (0, -.09, 0), bevel=.008, seg=1); box((.03, .04, .44), p.cream, (0, -.09, 0), bevel=.008, seg=1)
    # chimney
    br = [M('#a8604a', '#cc8468', 'clay', 1.6), M('#9b5643', '#bd755c', 'clay', 1.6)]
    with G((1.78, 1.72, 0)):
        for i in range(8): box((.56+.012*(i % 2), .50+.012*(i % 2), .162), br[i % 2], (0, 0, z+RH-.36+.166*i), bevel=.022, seg=1, grain=0)
        box((.70, .64, .11), p.cream, (0, 0, z+RH+.95), bevel=.03, grain=0); cyl(.15, .24, br[0], (0, 0, z+RH+.98), n=16); snowcap((-.32, -.17, z+RH+1.0), (.32, -.17, z+RH+1.0), .24, .11, p.snow, over=.03, n=9, seed=2); snowcap((-.32, .19, z+RH+1.0), (.32, .19, z+RH+1.0), .22, .13, p.snow, over=.03, n=9, seed=5); snowcap((-.40, -.36, z+RH-.10), (.40, -.36, z+RH-.10), .26, .16, p.snow, n=9, seed=6)
    # the gable in the middle: a round window with warm light
    w, y0, y1 = 1.56, -.10, 1.5; gh = 1.05; b = .42; z = H+.06
    box((w, y1-y0, b), m.wall, (0, (y0+y1)/2, z+b/2), bevel=.02, seg=1, grain=0); prism([(-w/2, 0), (w/2, 0), (0, gh)], y1-y0, m.wall, (0, y0, z+b-.01), bevel=.015); [box((.13, .13, b+.06), p.cream, (s*(w/2-.03), y0-.015, z+b/2), bevel=.025, grain=2) for s in (-1, 1)]
    gable_roof(p, m.roof, 0, w, y0-.28, y1, z+b-.02, gh, .30, 5); aa = math.atan2(gh, w/2); S = math.hypot(gh, w/2)+.30
    for s in (-1, 1): box((S, .06, .15), p.cream, (s*math.cos(aa)*S/2, y0-.285, z+b+gh-math.sin(aa)*S/2+.005), (0, s*math.degrees(aa), 0), bevel=.018, grain=0)
    snowcap((0, y0-.30, z+b+gh+.16), (0, y1-.1, z+b+gh+.16), .34, .17, p.snow, over=.03, n=14, seed=6)
    with G((0, y0-.01, z+b+.31)): cyl(.29, .10, p.cream, (0, .03, 0), (90, 0, 0), n=34, bevel=.025); cyl(.225, .05, p.win, (0, -.045, 0), (90, 0, 0), n=30, bevel=.008); box((.45, .05, .035), p.cream, (0, -.095, 0), bevel=.008, seg=1); box((.035, .05, .45), p.cream, (0, -.095, 0), bevel=.008, seg=1); snowcap((-.20, -.06, -.285), (.20, -.06, -.285), .12, .07, p.snow, n=9, seed=1); glow(0, -.2, 0, 6, .5)
    with G((0, y0-.32, z+b+gh+.02)): star(.17, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a')); glow(0, 0, 0, 6, .3)

def porch(p, m):
    """a small room at the right side with the front door and two steps"""
    n = 7; q = AH/n; y1 = 2.5; dm = (y1-AY)
    with using(grp='S', w=.40):
        for i in range(n): box((AW, .12, q*.972), m.porch, (AX, AY+.06, (i+.5)*q), bevel=.018, seg=1, grain=0)
        for s in (-1, 1): box((.15, .15, AH), p.cream, (AX+s*(AW/2-.03), AY-.005, AH/2), bevel=.028, grain=2)
        box((1.02, .14, 1.98), p.cream, (AX, AY-.03, 1.15), bevel=.03, grain=2); box((.80, .10, 1.84), m.door, (AX, AY-.075, 1.08), bevel=.03, grain=2)
    for i in range(n): box((.12, dm-.1, q*.972), m.porch, (AX+AW/2-.06, AY+dm/2, (i+.5)*q), bevel=.018, seg=1, grain=1); box((AW, .12, q*.972), m.porch, (AX, y1-.06, (i+.5)*q), bevel=.018, seg=1, grain=0)
    box((AW-.14, dm-.26, AH-.02), m.dark, (AX, AY+dm/2, AH/2), bevel=.004, seg=1); prism([(-AW/2, 0), (AW/2, 0), (0, .80)], dm, m.porch, (AX, AY, AH-.01), bevel=.015)
    gable_roof(p, m.roof, AX, AW, AY-.36, y1+.1, AH-.02, .80, .26, 11, .26); aa = math.atan2(.80, AW/2); S = math.hypot(.80, AW/2)+.26
    for s in (-1, 1): box((S, .06, .14), p.cream, (AX+s*math.cos(aa)*S/2, AY-.365, AH-.02+.80-math.sin(aa)*S/2+.005), (0, s*math.degrees(aa), 0), bevel=.018, grain=0)
    snowcap((AX, AY-.38, AH+.94), (AX, y1, AH+.94), .32, .15, p.snow, over=.03, n=16, seed=9)
    with G((AX, AY, .16)):
        box((.54, .06, .52), p.win, (0, -.115, 1.45), bevel=.015, seg=1); box((.60, .05, .04), p.cream, (0, -.15, 1.45), bevel=.01, seg=1); box((.04, .05, .56), p.cream, (0, -.15, 1.45), bevel=.01, seg=1); [box((.045, .06, .62), p.cream, (s*.29, -.14, 1.45), bevel=.01, seg=1) for s in (-1, 1)]; [box((.62, .06, .045), p.cream, (0, -.142, 1.45+s*.285), bevel=.01, seg=1) for s in (-1, 1)]
        [box((.27, .03, .58), m.door2, (s*.17, -.128, .56), bevel=.012, seg=1) for s in (-1, 1)]; ball(.036, p.gold, (.32, -.16, .96), n=12); wreath(p, (0, -.19, 1.06), .17)
    for i in range(2): box((1.24-.0*i, .34, .11), p.oak, (AX, AY-.17-.30*(1-i), .045+.105*i), bevel=.03, grain=0)
    with G((AX, AY-.31, AH+.18)):
        tube([(0, .0, .16), (0, 0, .05)], .010, p.iron, 5); lathe([(.038, -.17), (.068, .02), (0, .02)], M('#ffd18a', '#ffe6b8', 'clay', 1, emit=5, col='#ffc067'), n=6); lathe([(0, .09), (.03, .07), (.09, .015), (0, .01)], p.iron, n=6); cyl(.045, .02, p.iron, (0, 0, -.185), n=6, bevel=.004); glow(0, -.02, -.07, 6, .36)

def yard(p, m):
    with G((0, -.44, -.02)): bench(p, 1.36)
    lg = [M('#5f3f2b', '#a27750', 'wood', 1.6), M('#6b472f', '#b0855a', 'wood', 1.6)]; ends = M('#c79a68', '#ecc897', 'wood', 1.2)
    for r in range(3):                                                                                               # firewood under the right window
        for i in range(6-r): x = 1.55+(i+r*.5)*.205; z = .17+r*.178; q = .095*R.uniform(.92, 1.05); lathe([(0, 0), (q, 0), (q, .33), (q*.86, .34), (0, .34)], lg[(i+r) % 2], (x, -.16, z), (90, 0, 0), n=10); lathe([(q*.80, 0), (q*.74, .008), (0, .008)], ends, (x, -.499, z), (90, 0, 0), n=10)
    snowcap((1.62, -.33, .57), (2.52, -.33, .57), .34, .15, p.snow, n=14, seed=5)
    for x, s in ((-2.40, .42), (-1.55, .33)):                                                           # round little firs under the windows on the left
        with G((x, -.30, .02), (0, 0, x*50), s): fir_shape(p, 2.0, 1.0, 5, .66, True, .30, z0=.3)
    snowcap((-L-.1, -.12, 0), (-.80, -.12, 0), .5, .13, p.snow, seed=7, n=22); snowcap((.78, -.10, 0), (L-.02, -.10, 0), .42, .12, p.snow, seed=8, n=18)
    snowcap((-L-.05, .05, 0), (-L-.05, D+.1, 0), .5, .22, p.snow2, seed=2, n=18); snowcap((-L, D+.05, 0), (4.4, D+.05, 0), .5, .24, p.snow2, seed=3, n=26)
    with G((-4.02, -.02, float(snowy(-4.02, -.02)))): tub(p); small_tree(p, 1.85, .62)

LAMPS = [(-4.72, -2.45), (4.72, -2.45)]
def lights(p):
    cord = M('#23382f', '#37554a', 'clay', 2); n = 4
    for i in range(n): x0 = -L-.1+(2*L+.2)/n*i; string(sag((x0, -.31, H-.16), (x0+(2*L+.2)/n, -.31, H-.16), .07, 14), 7, .050, i, cord, .055)           # under the roof
    for s in (-1, 1): string([(s*(L-.03), -.168, .55+(H-.92)*t/9) for t in range(10)], 13, .038, 2+s, cord, 0)            # down the corners
    aa = math.atan2(1.05, .78); S = 1.6; [string([(s*math.cos(aa)*t, -.452, H+.06+.42+1.05-math.sin(aa)*t-.05) for t in np.linspace(.18, S, 6)], 6, .042, 2+s, cord, .04) for s in (-1, 1)]      # along the gable
    a = math.atan2(.80, AW/2); [string([(AX+s*math.cos(a)*t, AY-.425, AH+.76-math.sin(a)*t-.04) for t in np.linspace(.12, 1.22, 5)], 5, .038, 1+s, cord, .035) for s in (-1, 1)]

def build():
    reset(); BULBS.clear(); p = palette(); m = P_()
    m.wall = M('#ad6138', '#d6925f', 'wood', .9, gloss=.10); m.wall2 = M('#9d5632', '#c27d4e', 'wood', .9, gloss=.10); m.dark = M('#6b3a24', '#8b5236', 'wood', .7); m.porch = M('#c8ab84', '#ecd8b8', 'wood', .8, gloss=.10); m.roof = M('#6d2430', '#96404a', 'wood', 1, gloss=.12); m.door = M('#27583f', '#4b8a64', 'wood', .8, gloss=.25); m.door2 = M('#1f4835', '#3d7756', 'wood', .8, gloss=.25)
    m.shut = M('#235541', '#437f61', 'wood', .8, gloss=.14); m.shut2 = M('#2c6550', '#549272', 'wood', .8, gloss=.14); m.back = M('#6f7697', '#949bb8', 'wall', .8, sheen=.2); m.inn = M('#666d8e', '#8990ad', 'wall', .8, sheen=.2); m.floor = M('#7a7788', '#a29eab', 'wood', .8)
    ground(p); body(p, m); [niche(p, XS[i % 4], ZS[i//4], i, m) for i in range(12)]; porch(p, m); yard(p, m); lights(p)
    for i, (x, y) in enumerate(LAMPS):
        with G((x, y, float(snowy(x, y))-.03)): street_lamp(p, 2.45, True, i)
    for i, (x, y, rz, w, d, h, a, b) in enumerate(HOUSES):
        with G((x, y, float(snowy(x, y))-.12), (0, 0, rz)): house(p, w, d, h, a, b, i)
    with G((0, 60, 0)): fir_shape(p)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

HOUSES = [(8.4, 4.8, -18, 2.9, 2.4, 2.25, '#5d8a63', '#7a3a2c')]                       # x, y, turn, width, depth, height, wall, roof
FIRS = [(-5.6, .9, 1.15), (5.7, .7, 1.1), (-6.5, -1.7, 1.25), (6.6, -1.6, 1.2), (-4.6, 4.4, 2.0), (5.3, 4.4, 1.9), (-10.0, .8, 1.7), (10.1, .8, 1.6), (-1.6, 6.4, 2.3), (2.4, 6.8, 2.5), (.4, 9.4, 2.4), (-10.8, 7.4, 2.3), (11.0, 8.0, 2.3), (-7.0, 11.0, 2.3), (1.8, 14.5, 2.2), (5.4, 12.0, 2.3), (9.2, 14.0, 2.4), (-9.0, 17.0, 2.4), (-7.9, 4.6, 2.2)]
GRID = dict(x=-4.4, y=-2.8, d=.8, nx=12, ny=4, z=(.95, 1.80))
ISL = dict(ground=(0, 1))

def extra(): return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], win=[[x, z] for z in ZS for x in XS], w=OW, h=OH, depth=OD, chimney=[1.78, round(H+RH+1.27, 2), -1.72])

PREVIEW = False
def light(which):
    """sky = blue dusk, moon = from behind, lamp = street lamps, the lantern at the door, town = windows, key = the main warm light, bulb = the strings of lights. Only the sky shines into the twelve niches: they stay dark blue until the page lights them"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which != 'sky' and not PREVIEW:
        for x in XS:
            for z in ZS: o = obj(mesh([(x-.49, .015, z-.51), (x+.49, .015, z-.51), (x+.49, .015, z+.51), (x-.49, .015, z+.51)], [(0, 1, 2, 3)]), M('#1a1f33')); o['grp'] = 'N'
    if which == 'moon': sun((-.62, .55, -.75), 3.0, '#a9c2ff', 3)
    if which == 'moon' and not PREVIEW: [area((x, .03, z), (x, 1, z), (.86, .90), 1.0, '#7fa0f0') for x in XS for z in ZS]                       # a quiet even blue inside the niches
    if which == 'lamp':
        for x, y in LAMPS: lamp((x, y, float(snowy(x, y))+2.60), 64, '#ffb866', .14)
        area((0, -7.5, 3.6), (0, 0, 2.9), (5.0, 1.6), 330, '#ffc890')                                                 # a soft warm light on the whole front
        lamp((AX, AY-.50, AH-.02), 9, '#ffb866', .08)
    if which == 'town':
        for x, y, rz, *_ in HOUSES: a = math.radians(rz); lamp((x+math.sin(a)*2.5, y-math.cos(a)*2.5, 1.7), 40, '#ffb060', .5)
        lamp((0, -.75, H+.64), 6, '#ffb060', .25); lamp((AX, -.40, 1.55), 5, '#ffb060', .2)
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (1.6, 1.6), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60

VIEW = {'gab': ((0, 0, 6.2), 0, 8, 5), 'cor': ((-2.9, 0, 5.5), -20, 3, 4), 'wide': ((0, 0, 3.5), 0, 6, 21), 'near': ((-1.4, 0, 3.65), 0, 3, 5.6), 'side': ((.4, .4, 2.6), 36, 8, 14), 'top': ((0, 2, 2), -20, 42, 24), 'back': ((0, 3, 2), 165, 24, 22), 'low': ((1.6, -.6, 1.0), 12, 10, 7.5)}

if __name__ == '__main__':
    PREVIEW = True; build(); p_ = M('#c4525a'); T = {g: sum(len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == g) for g in 'SV'}; print('triangles', T)
    [light(k) for k in ('key', 'lamp', 'town')]; world('#2f4d92', .55)
    if os.environ.get('DOLLS'):
        for x in (-3.4, 3.4): ball(.29, p_, (x, -1.2, .93), (1, .95, .9)); ball(.2, p_, (x, -1.2, .45), (1, .8, 1.7))
    for x, y, s in FIRS:
        for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1 and not o.get('copy')]: c = o.copy(); c['copy'] = 1; bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['wide']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 12)), res=(820, 560))
