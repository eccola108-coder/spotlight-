"""Task 6: Santa's room, cut open like a doll's house. python santahouse.py preview <out> [views] | import build() from bake.py
Santa, his guitar, the tokens in the pockets of the week calendar and the names of the days are not here: the page puts them in (Santa himself: santa.py)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop
from kit import *
from town import *
from shop import waves, smooth
from house import roof_side
from month_scenes import apply

KEY, KEYAT = (-3.4, -12.5, 7.0), (0, -.8, 1.7)                 # the main light, also in the page
IN = (-5.6, 5.6, -6.8, -3.46)                                  # the fine snow in front of the house
X, Y0, H, TH = 4.4, -3.2, 3.9, .30                             # inside: half the width, front edge, height of the walls; their thickness. The back wall is y = 0
CUT, RZ = -1.72, 5.12                                          # the roof covers the back half: its front edge and the height of the ridge
WX0, WX1, WZ0, WZ1 = 2.36, 3.36, 1.50, 2.70                    # window
DAYS = (-1.41, -.94, -.47, 0, .47, .94, 1.41)                  # middles of the seven pockets
TV, TABLE, STAND, STOVE = (-2.70, -.62, 18), (2.68, -.72), (1.55, -.55), (-3.90, -.80, 24)
gz = lambda x, y: 0.0

def snowy(x, y):
    """height of the snow: low in front of the open side, a soft bank round the walls, higher far away"""
    x, y = np.asarray(x, float), np.asarray(y, float); s = np.hypot(np.maximum(0, np.abs(x)-4.78), np.maximum(0, np.maximum(-3.42-y, y-.36))); side = np.clip((np.abs(x)-3.6)/1.6, 0, 1); far = smooth(3, 14, np.hypot(x*.8, (y+1)*.8))
    return np.where(s > 0, -.24+.07*waves(x, y)+(.10+.20*side)*np.exp(-((s-.5)/.55)**2)+far*(1-.8*smooth(8, 16, y))*(.45+.45*waves(x*.3, y*.3)), -.42)
shop.IN, shop.snowy = IN, snowy
relief, snow_relief = shop.relief, shop.snow_relief

def ground(p):
    x0, x1, y0, y1 = IN; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5)
    with using(grp='S', isl='ground', w=.34): o = grid_surface([[(x, y, float(snowy(x, y))) for y in np.linspace(y0, y1, 11)] for x in np.linspace(x0, x1, 34)], g, smooth=180); o['sheet'] = 1
    out = [.5, 1.2, 2.2, 3.6, 5.6, 8.5, 12.5, 18, 25]; Xs = [x0-a for a in out[::-1]]+list(np.linspace(x0, x1, 12))+[x1+a for a in out]; Y = [y0-a for a in (9, 5.5, 3.2, 1.6, .6)]+list(np.linspace(y0, y1, 8))+[-3.41, -2.6, -1.4, -.3, .35, .7, 1.1, 1.7, 2.6, 4, 6, 8.5, 12, 16, 21, 27, 34]; v = []; f = []; m = len(Y); hole = lambda x, y: x0-.01 < x < x1+.01 and y0-.01 < y < y1+.01
    for x in Xs:
        for y in Y: v.append((x, y, float(snowy(x, y))-(.02 if hole(x, y) else 0)))
    for i in range(len(Xs)-1):
        for j in range(m-1):
            if not hole((Xs[i]+Xs[i+1])/2, (Y[j]+Y[j+1])/2): f.append((i*m+j, i*m+m+j, i*m+m+j+1, i*m+j+1))
    o = obj(mesh(v, f, [c for q in f for c in [(v[k][0], v[k][1]) for k in q]]), p.snow2, smooth=180, uv=1); o['sheet'] = 1

def shell(p, m):
    """floor, timber walls with green panels, posts and beams, the half roof"""
    n = 11; d = (-Y0)/n; b = dict(seg=1)
    with using(grp='S', isl='floor', cull='-z', w=1.05):
        for i in range(n):
            x = -X-.02
            while x < X-.05: L = R.uniform(1.6, 3.1); L = L if X-(x+L) > .9 else X-x; o = box((L-.003, d-.007, .1), m.floor[R.randrange(3)], (x+L/2, Y0+(i+.5)*d, -.05), bevel=.006, grain=0, **b); o['tint'] = R.uniform(.88, 1.08); x += L
    with using(grp='S', w=.10, cull='-z'): box((2*X+.2, -Y0+.1, .24), m.dark, (0, Y0/2, -.215), bevel=0)                    # under the boards
    with using(grp='S', w=.55): box((2*X+2*TH, .16, .26), p.oak, (0, Y0-.07, -.125), bevel=.035, grain=0)
    # back wall: planks inside, thick timber outside, a hole for the window
    r = .30; rows = [(1.2+(i+.5)*r) for i in range(9)]
    with using(grp='S', isl='back', w=.95, cull='+y'):
        for i, z in enumerate(rows):
            j = (-1.99, 1.99)[i % 2]; parts = [(-X, j), (j, X)]
            if WZ0-.01 < z < WZ1+.01: parts = [(-X, -1.99), (-1.99, WX0-.02), (WX1+.02, X)]
            for a, c in parts: o = box((c-a-.002, .06, r*.985), m.wall, ((a+c)/2, .03, z), bevel=.012, grain=0, **b); o['tint'] = R.uniform(.92, 1.08)
    for i in range(14):
        z = -.3+(i+.5)*r; parts = [(-X-TH, WX0-.02), (WX1+.02, X+TH)] if WZ0-.01 < z < WZ1+.01 else [(-X-TH, X+TH)]
        for a, c in parts: o = box((c-a, TH-.05, r), m.out, ((a+c)/2, .05+(TH-.05)/2, z), bevel=.022, grain=0, **b); o['tint'] = R.uniform(.92, 1.06)
        y0 = Y0-.02 if z < 2.7 else -2.86+(z-2.85)/.3*.37                                                         # the side walls go down in steps to the front
        for s in (-1, 1):
            o = box((TH-.05, -y0+.06, r), m.out, (s*(X+.05+(TH-.05)/2), y0/2+.03, z), bevel=.022, grain=1, **b); o['tint'] = R.uniform(.92, 1.06)
            if z > 1.2:
                with using(grp='S', isl='sideL' if s < 0 else 'sideR', w=.62, cull='-x' if s < 0 else '+x'): o = box((.06, -y0-.01, r*.990), m.wall, (s*(X+.03), y0/2, z), bevel=.008, grain=1, **b); o['tint'] = R.uniform(.92, 1.08)
            if z > 2.4 and z < 3.7: y1 = (-2.86+(z+.3-2.85)/.3*.37); snowcap((s*(X+TH/2), y0+.02, z+r/2), (s*(X+TH/2), y1+.02, z+r/2), TH+.02, .085, p.snow, over=.03, n=6, m=7, seed=i+s, drip=.06)
    # green panels below
    with using(grp='S', isl='wains', w=.8, cull='+y'):
        box((2*X, .06, 1.2), m.green, (0, .03, .6), bevel=0, grain=2)
        for i in range(11): w = 2*X/11; x = -X+(i+.5)*w; box((w-.17, .035, .80), m.green2, (x, -.012, .62), bevel=.016, grain=2, **b)
    for s in (-1, 1):
        with using(grp='S', isl='wL' if s < 0 else 'wR', w=.6, cull='-x' if s < 0 else '+x'):
            box((.06, -Y0, 1.2), m.green, (s*(X+.03), Y0/2, .6), bevel=0, grain=2); [box((.035, .63, .80), m.green2, (s*(X-.012), -(i+.5)*.8, .62), bevel=.016, grain=2, **b) for i in range(4)]
    with using(grp='S', w=.6, cull='+y'):
        box((2*X, .11, .09), p.oak, (0, -.045, 1.20), bevel=.025, grain=0, **b); box((2*X, .08, .15), p.oak, (0, -.03, .075), bevel=.025, grain=0, **b)
        for s in (-1, 1):
            box((.11, -Y0, .09), p.oak, (s*(X-.045), Y0/2, 1.20), bevel=.025, grain=1, **b); box((.08, -Y0, .15), p.oak, (s*(X-.03), Y0/2, .075), bevel=.025, grain=1, **b)
            box((TH+.08, .15, 2.76), p.oak, (s*(X+TH/2), Y0-.05, 1.32), bevel=.035, grain=2)                          # posts of the open front
            box((.17, .11, H-1.24), p.oak, (s*1.99, -.045, (H+1.24)/2), bevel=.03, grain=2, **b); box((.15, .14, H-1.24), p.oak, (s*(X-.05), -.06, (H+1.24)/2), bevel=.03, grain=2, **b)     # posts of the back wall
    # ceiling with beams
    with using(grp='S', isl='ceil', w=.5, cull='+z'): box((2*X+.02, -CUT, .08), m.wall, (0, CUT/2, H+.03), bevel=0, grain=0)
    box((2*(X+TH), TH-CUT, .10), m.dark, (0, (TH+CUT)/2, H+.09), bevel=.004, **b)
    for x in (-3.2, -1.99, 0, 1.99, 3.2): box((.17, -CUT-.04, .17), p.oak, (x, CUT/2, H-.09), bevel=.03, grain=1, **b)
    for s in (-1, 1): prism([(0, 0), (.10, 0), (.46, .40), (.46, .50), (.34, .50), (0, .14)], .10, p.oak, (s*1.99+.05, -.06, H-.66), (0, 0, -90), bevel=.02, seg=1)
    with using(grp='S', w=.6): box((2*(X+TH)+.10, .20, .26), p.oak, (0, CUT, H+.02), bevel=.045, grain=0)
    # attic: closed, planks to the front, the roof falls to the back
    z0 = H+.10; prism([(CUT+.09, z0), (TH, z0), (CUT+.09, RZ)], 2*(X+TH)-.02, m.out, (X+TH-.01, 0, 0), (0, 0, 90), bevel=.01, seg=1)
    with using(grp='S', w=.10): box((2*(X+TH)-.02, .06, RZ-z0), m.dark, (0, CUT+.07, (RZ+z0)/2), bevel=0)
    with using(grp='S', w=.42, cull='+y'):
        for i in range(4): h = (RZ-z0-.02)/4; o = box((2*(X+TH), .07, h*.975), m.wall, (0, CUT+.02, z0+(i+.5)*h), bevel=.018, grain=0, **b); o['tint'] = R.uniform(.92, 1.06)
    for x in (-4.5, -3.0, -1.5, 1.5, 3.0, 4.5): box((.15, .06, RZ-z0), p.oak, (x, CUT-.045, (RZ+z0)/2), bevel=.02, grain=2, **b)
    roof_side(p, m.roof, 2*(X+TH)+.44, TH, H+.10, CUT-.06, RZ+.05, .36, 3, snow=.30, n_=7); box((2*(X+TH)+.44, .10, .15), p.oak, (0, CUT-.13, RZ-.025), bevel=.03, grain=0, **b)
    o = snowcap((-X-TH-.20, CUT-.01, RZ+.09), (X+TH+.20, CUT-.01, RZ+.09), .46, .42, p.snow, over=.05, n=34, m=9, seed=4, drip=.13)
    for v in o.data.vertices: q = max(0, v.co.y-CUT); v.co.y += .5*q; v.co.z += .5*q                                      # its back lies on the snow of the roof
    a = math.atan2(RZ-H-.02, TH-CUT+.12); ey, ez = TH+.36*math.cos(a), H+.10-.36*math.sin(a); snowcap((-X-TH-.2, ey-.03, ez+.12), (X+TH+.2, ey-.03, ez+.12), .30, .24, p.snow, over=.05, n=22, m=7, seed=6)
    for i in range(24): q = R.uniform(.05, .15)*(1 if i % 4 else 1.5); lathe([(0, -q), (.012, -q*.6), (.024, 0)], p.ice, (-X-.1+(2*X+.2)*(i+.5)/24, CUT-.19, RZ+.02), n=5)
    with G((0, CUT-.05, (z0+RZ)/2)):                                                                                 # a small round window with warm light in the attic
        cyl(.36, .10, p.cream, (0, .03, 0), (90, 0, 0), n=26, bevel=.025); cyl(.27, .05, p.win, (0, -.045, 0), (90, 0, 0), n=22, bevel=.008); [box(q, p.cream, (0, -.095, 0), bevel=.008, **b) for q in ((.54, .05, .04), (.04, .05, .54))]; glow(0, -.2, 0, 6, .5)
    # snow at the foot of the walls
    for s in (-1, 1): snowcap((s*(X+TH+.12), Y0-.1, -.25), (s*(X+TH+.12), .5, -.25), .5, .32, p.snow2, seed=2+s, n=12, m=7)
    snowcap((-X-TH, TH+.12, -.25), (X+TH, TH+.12, -.25), .5, .36, p.snow2, seed=5, n=18, m=7)

def window(p, m):
    cx, cz, w, h = (WX0+WX1)/2, (WZ0+WZ1)/2, WX1-WX0, WZ1-WZ0; b = dict(seg=1)
    with using(grp='S', w=.8):
        for s in (-1, 1): box((.12, .40, h+.12), p.cream, (cx+s*(w/2+.03), .14, cz), bevel=.025, grain=2, **b)
        box((w+.26, .40, .12), p.cream, (cx, .14, WZ1+.04), bevel=.025, grain=0, **b); box((w+.36, .50, .09), p.oak, (cx, .09, WZ0-.035), bevel=.03, grain=0, **b)
    box((.05, .06, h), p.cream, (cx, .17, cz), bevel=.014, grain=2, **b); [box((w/2, .06, .05), p.cream, (cx+s*w/4, .17, WZ0+h*q), bevel=.012, grain=0, **b) for q in (.36, .70) for s in (-1, 1)]
    snowcap((WX0+.02, .27, WZ0), (WX1-.02, .27, WZ0), .16, .15, p.snow, n=12, m=7, seed=3); [snowcap((cx+s*.03+min(0, s)*(w/2-.05), .175, WZ0+h*q+.02), (cx+s*.03+max(0, s)*(w/2-.05), .175, WZ0+h*q+.02), .05, .05, p.snow, over=.006, n=6, m=5, seed=int(q*9)+s) for q in (.36, .70) for s in (-1, 1)]
    P = []                                                                                                           # a short curtain above
    for i in range(41): u = i/40; x = WX0-.10+(w+.20)*u; f = .025*math.sin(u*math.pi*14); P.append([(x, -.12+f*t, WZ1+.14-t*(.25+.10*abs(2*u-1)**2+.02*math.sin(u*44))) for t in (0, .5, 1)])
    o = grid_surface(P, p.berry, smooth=180); o['look'] = (0, -1, 0); tube([(WX0-.2, -.12, WZ1+.15), (WX1+.2, -.12, WZ1+.15)], .022, p.gold, 7); [ball(.04, p.gold, (cx+s*(w/2+.2), -.12, WZ1+.15), n=10) for s in (-1, 1)]

def calendar(p, m):
    """seven pockets on a wooden board: at the places of the contract with the page"""
    b = dict(seg=1); z0, z1 = 2.03, 3.01
    with using(grp='S', w=1.5, cull='+y'):
        box((3.50, .065, .98), m.board, (0, -.0375, 2.52), bevel=.004, grain=0, **b)
        for s in (-1, 1): box((3.72, .11, .10), p.oak, (0, -.065, 2.52+s*.54), bevel=.028, grain=0); box((.10, .11, 1.00), p.oak, (s*1.80, -.065, 2.52), bevel=.028, grain=2)
        for x in DAYS: box((.40, .024, .20), m.plate, (x, -.080, 2.80), bevel=.010, grain=0)
    for i, x in enumerate(DAYS):
        c, k = (p.berry, m.knitr) if i % 2 == 0 else (m.pinef, m.knitg)
        with using(grp='S', w=1.5, cull='+y'): prism([(x-.205, 2.14), (x-.17, 2.115), (x+.17, 2.115), (x+.205, 2.14), (x+.205, 2.57), (x+.19, 2.592), (x-.19, 2.592), (x-.205, 2.57)], .016, m.felt[i % 2], (0, -.084, 0), bevel=.005, seg=1)
        P = []                                                                                                       # the front of the pocket: a round knitted belly, open above
        for j in range(17):
            u = -1+j/8; e = (1-abs(u)**5)**.4 if abs(u) < 1 else 0; row = [(x+u*.200, -.078-.108*e*q, 2.120+z*(.150)) for q, z in ((.0, .0), (.62, .02), (.93, .22), (1.0, .55), (.98, 1.0), (.88, 1.02), (.86, .40), (0, .36))]; P.append(row)
        grid_surface(P, k, smooth=60)
        tube([(x+u*.203, -.078-.108*((1-abs(u)**5)**.4 if abs(u) < 1 else 0), 2.262) for u in np.linspace(-1, 1, 13)], .0115, m.cuff, 5)
    with G((0, -.10, 3.17)):                                                                                         # a carved star with holly
        star(.17, M('#d29a45', '#f4cf86', 'wood', 1.5, gloss=.45), depth=.22); lv = Leaves()
        for s in (-1, 1):
            for a, L in ((.10, .30), (.55, .22), (-.28, .22)): lv.add((s*.09, .01, -.05), (s*math.cos(a), -.12, math.sin(a)), (0, -1, .2), L, .055, .014, .05, 5, 6, .55)
        lv.done(p.pine[1]); [ball(.030, p.balls[0], (s*x, -.05, z), n=10) for s in (-1, 1) for x, z in ((.15, -.075), (.20, -.035))]
    cord = M('#23382f', '#37554a', 'clay', 2); [string(sag((a, -.17, 3.62), (c, -.17, 3.62), .10, 12), 8, .036, k, cord, .04) for k, (a, c) in enumerate(((-1.92, 0), (0, 1.92)))]

def tv(p, m):
    b = dict(seg=1); x, y, a = TV
    with G((x, y, 0), (0, 0, 0)):
        with using(grp='S', w=.8, cull='+y -z'):
            box((1.14, .54, .50), p.honey, (0, 0, .33), bevel=.03, grain=0); box((1.22, .60, .06), p.oak, (0, 0, .60), bevel=.022, grain=0, **b)
        for s in (-1, 1):
            box((.50, .03, .38), p.oak, (s*.27, -.275, .33), bevel=.014, grain=0, **b); box((.40, .03, .28), p.honey, (s*.27, -.285, .33), bevel=.012, grain=0, **b); ball(.026, p.gold, (s*.055, -.31, .35), n=9)
            for q in (-1, 1): lathe([(.035, 0), (.05, .09), (0, .09)], p.dark, (s*.48, q*.19, 0), n=9)
        P = []                                                                                                       # a knitted cloth: it hangs over the front in points
        for i in range(37): u = i/36; X_ = -.50+1.0*u; h = .10+.055*abs(math.sin(u*math.pi*6)); P.append([(X_, .26, .637), (X_, 0, .637), (X_, -.28, .637), (X_, -.306, .628), (X_, -.312, .60), (X_, -.314-.006*math.sin(u*30), .63-h)])
        o = grid_surface(P, m.knitw, smooth=60); o['look'] = (0, -.6, .7); tube([(q[-1][0], q[-1][1]-.004, q[-1][2]) for q in P], .009, m.knitr, 5, caps=False)
        with G((0, .0, .64), (0, 0, a)):
            for s in (-1, 1):
                for q in (-1, 1): tube([(s*.28, q*.12, .12), (s*.34, q*.16, 0)], .020, p.dark, 6)
            with using(grp='S', w=1.3): soft((.94, .50, .68), m.tvb, (0, .03, .44), k=5.5, puff=.04, n=7)
            soft((.84, .10, .58), p.cream, (0, -.21, .44), k=5, puff=0, n=5)
            with using(grp='S', w=1.6): soft((.56, .12, .46), m.glass, (-.10, -.235, .45), k=3.4, puff=.10, n=7)
            t = torus(.5, .024, m.tvb, (0, 0, 0), n=32, m=6); q_ = t.data
            for v in q_.vertices: r = math.hypot(v.co.x, v.co.y); A = math.atan2(v.co.y, v.co.x); c, s = math.cos(A), math.sin(A); k = (abs(c)**3.4+abs(s)**3.4)**(-1/3.4); d = r-.5; v.co = Vector(((k*.285+d)*c, v.co.z, (k*.235+d)*s))
            t.location = (-.10, -.265, .45)
            for z, r in ((.60, .042), (.47, .042)): cyl(r, .04, p.gold, (.295, -.262, z), (90, 0, 0), n=14, bevel=.008); box((.012, .012, r*1.5), p.dark, (.295, -.306, z), (0, 30 if z > .5 else -20, 0), bevel=.003, **b)
            [box((.11, .016, .014), p.dark, (.295, -.262, .34-.034*i), bevel=.004, **b) for i in range(4)]
            lathe([(.11, 0), (.10, .03), (.04, .05), (0, .05)], p.dark, (0, .05, .77), n=14)
            for s in (-1, 1): tube([(s*.02, .05, .80), (s*.26, .06, 1.24)], .009, p.gold, 5); ball(.026, p.gold, (s*.265, .06, 1.25), n=9)
            q = where(-.10, -.30, .45); build.tv = [q.x, q.z, -q.y]

def stove(p, m):
    x, y, a = STOVE; b = dict(seg=1); top = 5.42
    with using(grp='S', w=.7): cyl(.47, .05, m.stone, (x, y, 0), n=28, bevel=.02)
    with G((x, y, .05), (0, 0, a)):
        for i in range(3): A = 6.2832*i/3+.5; tube([(.22*math.cos(A), .22*math.sin(A), .20), (.31*math.cos(A), .31*math.sin(A), .10), (.32*math.cos(A), .32*math.sin(A), .0)], .030, m.iron, 6)
        with using(grp='S', w=.9): lathe([(0, .14), (.27, .15), (.33, .20), (.35, .27), (.345, .30), (.345, .86), (.36, .89), (.36, .93), (.27, 1.02), (0, 1.04)], m.iron, n=30)
        for z, r in ((.29, .352), (.88, .358)): torus(r, .018, p.gold, (0, 0, z), n=30, m=5)
        for i in range(9): A = math.radians(-90+(i-4)*40)+math.pi; q = Vector((math.cos(A), math.sin(A), 0)); box((.03, .05, .46), m.iron, (q.x*.345, q.y*.345, .585), (0, 0, math.degrees(A)-90), bevel=.010, grain=2, **b)
        # the door with the fire window
        arch = lambda w, h, z: [(-w, z), (w, z)]+[(w*math.cos(t), z+h+w*.75*math.sin(t)) for t in np.linspace(0, math.pi, 11)]
        prism(arch(.225, .27, .38), .12, m.iron2, (0, -.405, 0), bevel=.018, seg=1); prism(arch(.165, .20, .435), .03, m.fire, (0, -.414, 0), bevel=.003, seg=1)
        for dx, w, h in ((-.075, .05, .19), (.065, .055, .22), (-.005, .07, .30)): prism([(-w, 0), (w, 0), (w*1.05, h*.32), (w*.45, h*.68), (w*.12, h), (-w*.35, h*.66), (-w*1.05, h*.35)], .010, m.flame, (dx, -.424, .437), bevel=.003, seg=1)
        for dx in (-.08, .0, .08): box((.014, .018, .33), m.iron2, (dx, -.436, .60), bevel=.005, **b)
        box((.34, .018, .018), m.iron2, (0, -.436, .60), bevel=.005, **b); tube([(.20, -.42, .52), (.215, -.47, .56), (.20, -.42, .62)], .012, p.gold, 5)
        lathe([(0, 1.035), (.13, 1.04), (.15, 1.07), (.14, 1.15), (.08, 1.215), (0, 1.225)], p.berryw, (.10, -.08, 0), n=18); ball(.022, p.gold, (.10, -.08, 1.24), n=8); tube([(.22, -.10, 1.10), (.28, -.11, 1.14), (.31, -.115, 1.20)], .020, p.berryw, 6); tube([(.0, -.08, 1.19), (.02, -.08, 1.31), (.10, -.08, 1.35), (.18, -.08, 1.31), (.20, -.08, 1.19)], .010, m.iron2, 5)
        glow(0, -.52, .60, 8, .22); q = where(0, -.46, .60); build.fire = [q.x, q.z, -q.y]
    yb = y+.18; r = .105; lathe([(r, 1.02), (r, top)], m.iron, (x, yb, 0), n=14, smooth=60)
    for z in (1.10, 2.1, 3.1, H-.02): lathe([(r, -.03), (r+.02, -.025), (r+.02, .025), (r, .03)], m.iron2, (x, yb, z), n=14)
    lathe([(r-.02, top-.02), (r+.09, top-.02), (r+.10, top+.02), (.03, top+.13), (0, top+.13)], m.iron, (x, yb, 0), n=14); lathe([(r+.10, top+.03), (r+.06, top+.12), (0, top+.19)], p.snow, (x, yb, 0), n=12, smooth=180); snowcap((x-.18, yb, 4.98), (x+.18, yb, 4.98), .30, .14, p.snow, n=6, m=6, seed=4)
    build.chimney = [x, round(top+.2, 2), -yb]
    lg = [M('#5f3f2b', '#a27750', 'wood', 1.6), M('#6b472f', '#b0855a', 'wood', 1.6)]; ends = M('#c79a68', '#ecc897', 'wood', 1.2)          # firewood
    for r_, n in ((0, 3), (1, 2)):
        for i in range(n): q = .088*R.uniform(.92, 1.06); lx, lz = -4.18+(i+r_*.5)*.185, .09+r_*.155; lathe([(0, 0), (q, 0), (q, .52), (0, .52)], lg[(i+r_) % 2], (lx, -1.72, lz), (90, 0, 0), n=9); lathe([(q*.80, 0), (q*.74, .008), (0, .008)], ends, (lx, -2.24, lz), (90, 0, 0), n=9)

def jug(p, m, s=1.0):
    lathe([(0, 0), (.095, 0), (.105, .015), (.135, .10), (.125, .19), (.082, .27), (.080, .31), (.098, .355), (.088, .355), (.070, .315), (0, .315)], m.china, n=22, smooth=60); lathe([(.137, .085), (.140, .10), (.136, .115)], m.blue, n=22); lathe([(.128, .165), (.130, .175), (.1255, .187)], m.blue, n=22)
    lathe([(.079, .332), (0, .334)], p.snow, n=16); tube([(-.078, 0, .32), (-.15, 0, .31), (-.185, 0, .24), (-.165, 0, .16), (-.125, 0, .12)], .015, m.china, 7); prism([(0, 0), (.05, .035), (0, .04)], .05, m.china, (.082, -.025, .315), bevel=.006, seg=1)

def table(p, m):
    x, y = TABLE; b = dict(seg=1)
    with G((x, y, 0)):
        with using(grp='S', w=1.1): cyl(.56, .05, p.oak, (0, 0, .70), n=34, bevel=.02)
        lathe([(.05, .10), (.075, .18), (.055, .26), (.085, .42), (.05, .56), (.10, .70)], p.oak, n=14)
        for i in range(3): A = 6.2832*i/3+.55; tube([(.03*math.cos(A), .03*math.sin(A), .20), (.17*math.cos(A), .17*math.sin(A), .17), (.33*math.cos(A), .33*math.sin(A), .03)], .035, p.oak, 7)
        with using(grp='S', w=1.2):                                                                                     # cloth with a soft edge
            P = []
            for i in range(48): A = 6.2832*i/48; f = 1+.02*math.sin(8*A); P.append([(q*c*(f if q > .5 else 1), q*s_*(f if q > .5 else 1), z) for c, s_ in ((math.cos(A), math.sin(A)),) for q, z in ((.001, .757), (.30, .757), (.555, .757), (.580, .745), (.588, .70), (.594+.012*math.sin(8*A), .575+.020*math.sin(8*A)))])
            o = grid_surface(P, m.knitw, True, False, smooth=180); o['look'] = (0, -.1, 1)
        P = [Vector(((.606+.012*math.sin(8*A))*math.cos(A), (.606+.012*math.sin(8*A))*math.sin(A), .600+.018*math.sin(8*A))) for A in np.linspace(0, 6.2832, 49)]; tube(P, .013, p.berry, 5, caps=False)
        with G((-.20, .10, .76), (0, 0, 18)): jug(p, m)
        with G((.17, -.16, .76)):
            lathe([(0, 0), (.12, 0), (.215, .028), (.225, .036), (.21, .038), (.12, .014), (0, .014)], m.china, n=26); torus(.215, .007, m.blue, (0, 0, .036), n=26, m=4)
            bc = [M('#a86a35', '#d99c5c', 'clay', 2.5), M('#94592c', '#c4854a', 'clay', 2.5)]; choc = M('#4a2b1e', '#6d4532', 'clay', 2); rg = random.Random(3)
            for i, (u, v, z, t) in enumerate(((-.09, -.05, .018, 0), (.08, -.07, .018, 0), (.0, .08, .018, 0), (-.03, -.02, .050, 5), (.07, .04, .050, -6), (.01, .0, .084, 4))):
                with G((u, v, z), (t, t, i*50)): lathe([(0, 0), (.072, 0), (.080, .012), (.066, .028), (0, .032)], bc[i % 2], n=14, smooth=180); [ball(.0105, choc, (.045*math.cos(A), .045*math.sin(A), .029), n=6) for A in (.4, 2.4, 4.4)]
        lathe([(0, 0), (.045, 0), (.052, .15), (.047, .15), (.041, .012), (0, .012)], m.china, (-.36, -.22, .76), n=14)

def small_gift(p, sz, m1, m2, loc, rz=0, bw=.62):
    x, y, z = sz; b = dict(seg=1)
    with G(loc, (0, 0, rz)):
        with using(grp='S', w=1.0): box((x, y, z*.80), m1, (0, 0, z*.40), bevel=.012, **b); box((x*1.07, y*1.07, z*.24), m1, (0, 0, z*.88), bevel=.014, **b)
        for a, c in ((x*.16, y*1.02), (x*1.02, y*.16)): box((a, c, z*.79), m2, (0, 0, z*.40), bevel=.004, **b)
        for a, c in ((x*.16, y*1.09), (x*1.09, y*.16)): box((a, c, z*.255), m2, (0, 0, z*.88), bevel=.005, **b)
        for s in (-1, 1): tube([(0, 0, z*1.0), (s*.05*bw*1.6, -.01, z+.07*bw*1.6), (s*.11*bw*1.6, -.015, z+.06*bw*1.6), (s*.10*bw*1.6, -.01, z+.018), (0, 0, z+.012)], .028*bw*1.6, m2, 6, flat=.32)
        ball(.026*bw*1.6, m2, (0, -.005, z+.02), n=8)

def shelf(p, m):
    b = dict(seg=1); x = -2.78
    with using(grp='S', w=.9, cull='+y'): box((1.24, .34, .06), p.oak, (x, -.17, 2.38), bevel=.02, grain=0)
    for s in (-1, 1): prism([(0, 0), (.27, 0), (.27, -.04), (.04, -.24), (0, -.24)], .05, p.oak, (x+s*.46-.025, 0, 2.355), (0, 0, -90), bevel=.012, seg=1)
    small_gift(p, (.34, .26, .28), p.berry, p.white, (x-.40, -.18, 2.41), 8); small_gift(p, (.28, .24, .20), m.creamf, m.pinef, (x+.02, -.18, 2.41), -6); small_gift(p, (.26, .24, .36), p.mand, p.white, (x+.41, -.18, 2.41), 5)
    small_gift(p, (.20, .18, .13), m.pinef, p.mand, (x+.03, -.18, 2.615), 14, .5)

def sack(p, m):
    with G((-1.56, -.50, 0), (0, 0, 0)):
        pr = [(0, .01), (.24, .01), (.33, .06), (.37, .18), (.36, .34), (.30, .48), (.215, .56), (.20, .60), (.235, .66), (.265, .71), (.245, .715), (.19, .66), (0, .64)]
        with using(grp='S', w=1.1): lathe(pr, m.sack, n=30, smooth=180, wob=lambda a, z: 1+(.05*math.sin(a*7+z*4)*(1.6 if z > .45 else .7)+.03*math.sin(a*3+1)))
        torus(.212, .016, p.white, (0, 0, .575), n=24, m=6); [tube([(s*.02, -.215, .575), (s*.07, -.27, .52), (s*.06, -.31, .42)], .013, p.white, 5) for s in (-1, 1)]; ball(.026, p.white, (0, -.225, .575), n=8)
        prism([(-.10, 0), (.10, 0), (.10, .12), (-.10, .12)], .012, m.creamf, (.10, -.375, .22), (0, 8, 14), bevel=.004, seg=1)
        small_gift(p, (.19, .17, .20), p.berry, p.mand, (-.08, .02, .60), 20, .5); small_gift(p, (.17, .15, .15), m.pinef, p.white, (.10, -.03, .63), -16, .45)

def stand(p, m):
    x, y = STAND
    with G((x, y, 0)):
        tube([(0, .16, .02), (0, .09, .34), (0, .05, .62)], .018, m.iron2, 7); tube([(-.10, .035, .64), (0, .055, .62), (.10, .035, .64)], .020, p.berryw, 7)
        for s in (-1, 1): tube([(0, .11, .26), (s*.13, -.02, .13), (s*.19, -.12, .015)], .016, m.iron2, 7); tube([(s*.075, .035, .19), (s*.10, -.08, .165), (s*.10, -.125, .185), (s*.10, -.135, .235)], .015, p.berryw, 6); ball(.026, m.iron2, (s*.192, -.125, .026), n=8)
        ball(.026, m.iron2, (0, .165, .026), n=8)

def hooks(p, m):
    b = dict(seg=1); z = 2.16
    with using(grp='S', w=.9, cull='+y'): box((.88, .05, .13), p.oak, (3.98, -.025, z), bevel=.02, grain=0)
    for x in (3.68, 4.10): tube([(x, -.05, z+.01), (x, -.13, z-.01), (x, -.15, z+.05)], .015, p.gold, 6); ball(.022, p.gold, (x, -.15, z+.06), n=8)
    with G((4.08, -.15, 1.04), (0, 0, -6)):                                                                            # a red coat with white fur
        with using(grp='S', w=1.1): lathe([(.10, .02), (.29, .0), (.285, .10), (.25, .40), (.215, .62), (.225, .80), (.17, .94), (.07, 1.02), (0, 1.03)], p.berry, n=26, sc=(1, .42, 1), smooth=180, wob=lambda a, z: 1+.05*math.sin(a*8)*max(0, 1-z*1.3))
        for q, w, zz in ((.292, .036, .02), (.105, .036, 1.0)): torus(q, w, p.white, (0, 0, zz), n=24, m=7, sc=(1, .46, 1) if q > .2 else (1, .62, 1), wob=.12)
        torus(.222, .020, p.dark, (0, 0, .60), n=24, m=5, sc=(1, .44, 1.3)); box((.085, .02, .075), p.gold, (0, -.108, .60), bevel=.012, **b); tube([(0, -.125, .06), (0, -.122, .34), (0, -.112, .56)], .026, p.white, 6, flat=.6); tube([(0, -.112, .64), (0, -.108, .80), (0, -.08, .95)], .026, p.white, 6, flat=.6)
        for s in (-1, 1): tube([(s*.13, 0, .93), (s*.235, -.02, .74), (s*.262, -.04, .46), (s*.262, -.05, .36)], .062, p.berry, 9); torus(.060, .024, p.white, (s*.262, -.05, .34), n=14, m=6)
    with G((3.68, -.16, z-.50)):                                                                                       # lantern
        box((.21, .21, .035), m.iron2, (0, 0, .02), bevel=.01, **b); [box((.02, .02, .26), m.iron2, (a*.088, c*.088, .16), bevel=.005, **b) for a in (-1, 1) for c in (-1, 1)]; lathe([(0, .43), (.03, .41), (.06, .37), (.15, .30), (.15, .28), (0, .28)], m.iron2, n=4, rot=(0, 0, 45)); torus(.045, .009, m.iron2, (0, 0, .47), (90, 0, 0), 14, 5); cyl(.042, .10, p.white, (0, 0, .035), n=12)
        q = where(0, 0, .19); BULBS.append((q.x, q.y, q.z, 9, .055)); glow(0, -.1, .17, 6, .35)

def chair(p, m):
    with G((3.60, -2.30, 0), (0, 0, -34)):
        with using(grp='S', w=.95):
            soft((1.08, .92, .30), m.chair, (0, 0, .29), k=5, puff=.04, n=5); soft((.78, .78, .22), m.chair, (0, -.08, .47), k=4.2, puff=.25, n=6, pipe=m.creamf); soft((.94, .27, .78), m.chair, (0, .38, .68), (-9, 0, 0), k=4, puff=.14, n=6)
            for s in (-1, 1): soft((.23, .92, .46), m.chair, (s*.50, -.02, .46), k=3.4, puff=.10, n=5)
        for s in (-1, 1):
            for q in (-1, 1): lathe([(.035, 0), (.055, .17), (0, .17)], p.dark, (s*.40, q*.32, 0), n=9)
            lathe([(.085, 0), (.08, -.014), (0, -.014)], m.creamf, (s*.50, -.478, .53), (90, 0, 0), n=16)
        with using(grp='S', w=1.1): soft((.42, .38, .15), m.knitr, (.12, .16, .73), (64, 10, -8), k=3, puff=.5, n=6)
        P = []                                                                                                          # a knitted blanket over the back
        for i in range(17): t = i/16; P.append([(-.38+.34*j/6, .19+.35*t, 1.03+.10*math.sin(math.pi*t)-(.30*(1-t/.25) if t < .25 else 0)-(.34*(t-.75)/.25 if t > .75 else 0)) for j in range(7)])
        o = grid_surface(P, m.knitw, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .025; md.offset = 0

def rug(p, m):
    with using(grp='S', isl='rug', w=1.05, cull='-z'):
        cols = [m.knitw, m.knitr, m.knitw, m.knitg, m.knitw, m.knitr, m.knitw]; n = len(cols); rx, ry = 1.42, .92; N = 48
        for i, c in enumerate(cols):
            a, b_ = i/n, (i+1)/n; P = [[(rx*q*math.cos(A), ry*q*math.sin(A), z) for q, z in ((max(a, .001), .014), (a+.3/n, .024), (a+.7/n, .024), (b_, .014 if i < n-1 else .001))] for A in [6.2832*k/N for k in range(N)]]; o = grid_surface(P, c, True, False); o.location = (0, -1.42, 0); o['look'] = (0, 0, 1)

def pendants(p, m):
    for s in (-1, 1):
        with G((s*2.30, -1.30, 3.28)):
            tube([(0, 0, .26), (0, 0, H-3.28-.01)], .010, m.iron2, 5); lathe([(.235, 0), (.225, .035), (.13, .18), (.045, .25), (.03, .29), (0, .29)], p.berryw if s < 0 else p.berryw, n=26); lathe([(.215, .012), (.12, .165), (0, .19)], M('#e9c894', '#ffe9c4', 'clay', 1, emit=.9, col='#ffd08a'), n=22); ball(.068, M('#ffd18a', '#ffe6b8', 'clay', 1, emit=5, col='#ffc067'), (0, 0, .035), n=12); torus(.232, .012, p.gold, (0, 0, .004), n=26, m=5); glow(0, 0, .0, 6, .55)

def build():
    reset(); BULBS.clear(); p = palette(); m = P_()
    m.wall = M('#8b5b3a', '#c0906a', 'wood', .8, gloss=.12); m.out = M('#6f4128', '#9c6640', 'wood', .8, gloss=.08); m.dark = M('#4b2f22', '#6d4934', 'wood', .7); m.floor = [M('#74492d', '#a87449', 'wood', .6, gloss=.30), M('#6b4229', '#9d6a42', 'wood', .6, gloss=.30), M('#7e5133', '#b27e52', 'wood', .6, gloss=.30)]; m.green = M('#2c5140', '#4a7560', 'wood', .8, gloss=.12); m.green2 = M('#345d49', '#57846d', 'wood', .8, gloss=.12); m.roof = M('#6d2430', '#96404a', 'wood', 1, gloss=.1)
    m.board = M('#c49c74', '#ecd0a8', 'wood', .9, gloss=.12); m.plate = M('#fff1d8', '#fffcf2', 'clay', .8, emit=.22, col='#fff4dc'); m.pinef = M('#255441', '#43806a', 'felt', 1.6, sheen=.6); m.creamf = M('#e0d0b2', '#f8eed8', 'felt', 2, sheen=.4); m.felt = [M('#74202c', '#9c3642', 'felt', 2, sheen=.5), M('#1e4435', '#366a56', 'felt', 2, sheen=.5)]
    m.knitr = M('#8c2834', '#c44c57', 'knit', 2.6, sheen=.5); m.knitg = M('#235040', '#478870', 'knit', 2.6, sheen=.5); m.knitw = M('#d3c3a6', '#fbf2e0', 'knit', 2.0, sheen=.4); m.cuff = M('#e6d9c0', '#fffaf0', 'knit', 3, sheen=.4)
    m.iron = M('#2c3234', '#4b5457', 'clay', 1, gloss=.45); m.iron2 = M('#1f2426', '#3b4346', 'clay', 1, gloss=.5); m.stone = M('#8a8088', '#b8aeb0', 'clay', .9); m.fire = M('#e85a14', '#ff8a2c', 'clay', 2, emit=2.4, col='#ff7420'); m.flame = M('#ffb13c', '#ffe08a', 'clay', 2, emit=3.6, col='#ffc452')
    m.tvb = M('#a4552b', '#d08850', 'wood', 1, gloss=.45); m.glass = M('#141b20', '#232d33', 'clay', .5, gloss=.95); m.china = M('#e3dccb', '#fffaf0', 'clay', 1, gloss=.7); m.blue = M('#3f6f8d', '#6c9ab3', 'clay', 1, gloss=.6); m.sack = M('#8f6a42', '#c49c6c', 'felt', 2.2, sheen=.3); m.chair = M('#b0762c', '#dba556', 'felt', 1.2, sheen=.7)
    ground(p); shell(p, m); window(p, m); calendar(p, m); tv(p, m); stove(p, m); table(p, m); shelf(p, m); sack(p, m); stand(p, m); hooks(p, m); chair(p, m); rug(p, m); pendants(p, m)
    cord = M('#23382f', '#37554a', 'clay', 2); n = 4; [string(sag((-X-.2+(2*X+.4)/n*i, CUT-.15, H-.06), (-X-.2+(2*X+.4)/n*(i+1), CUT-.15, H-.06), .11, 12), 6, .050, i, cord, .055) for i in range(n)]
    with G((0, 60, 0)): fir_shape(p, tiers=7, dense=.9)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    apply(); return BULBS

FIRS = [(-6.1, -2.2, 1.0), (6.2, -2.0, 1.05), (-7.2, .2, 1.5), (7.3, .4, 1.45), (-5.9, 2.6, 1.7), (5.9, 3.0, 1.6), (2.0, 4.6, 1.3), (3.9, 6.2, 1.7), (-3.2, 5.0, 1.8), (-9.6, -1.6, 1.5), (9.8, -1.4, 1.5), (-10.4, 4.2, 2.1), (10.6, 4.6, 2.1), (.4, 8.6, 2.0), (-6.6, 9.4, 2.2), (6.8, 10.6, 2.3)]
GRID = dict(x=-1.2, y=-2.4, d=.4, nx=7, ny=6, z=(.20, .90, 1.60))
ISL = dict(ground=(0, 1), floor=(0, 1), rug=(0, 1), back=(0, 2), wains=(0, 2), ceil=(0, 1), sideL=(1, 2), sideR=(1, 2), wL=(1, 2), wR=(1, 2))

def extra():
    """everything in the axes of the page: x, height, -y"""
    r = lambda a: [round(float(q), 3) for q in a]; return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], pockets=[[x, 2.17, .13] for x in DAYS], pocket=[.40, .42, .19], plates=[[x, 2.80] for x in DAYS], plate=[.40, .20, .092], tv=r(build.tv), stand=[STAND[0], 0, -STAND[1]], fire=r(build.fire), chimney=r(build.chimney))

def light(which):
    """sky = blue dusk, moon = from behind and through the window, lamp = the two hanging lamps, fill = a soft warm light from the front, town = lantern, attic window and the warm light that falls out on the snow, key = the main warm light, fire = the stove, bulb = the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.30, -1, -.86), 3.0, '#a9c2ff', 2.5); area((2.86, .55, 2.2), (2.6, -2, .6), (.95, 1.1), 12, '#86a4f0')
    if which == 'lamp':
        for s in (-1, 1): lamp((s*2.30, -1.30, 3.20), 34, '#ffb872', .16)
        area((0, CUT-.2, 3.80), (0, -.3, 1.6), (4.6, .3), 26, '#ffc890')                                                 # a soft even light on the calendar and on the floor
    if which == 'fill': area((0, -5.2, 3.3), (0, -.4, 1.2), (6.5, 1.2), 100, '#ffe2c0')                                     # soft and warm from the front: calendar, panels, Santa's place
    if which == 'town': lamp((3.68, -.34, 1.86), 5, '#ffb060', .06); area((0, -3.3, 1.6), (0, -5.6, -.3), (7.5, .8), 80, '#ffb468'); lamp((0, CUT-.45, 4.6), 7, '#ffb060', .2)
    if which == 'fire':
        a = math.radians(STOVE[2]); c = Vector((STOVE[0], STOVE[1], .64)); d = Vector((math.sin(a), -math.cos(a), 0)); lamp(c+d*.66, 24, '#ffffff', .12); lamp(c+d*.95-Z*.25, 12, '#ffffff', .2); lamp((3.68, -.30, 1.84), 3, '#ffffff', .04)
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (1.6, 1.6), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60

VIEW = {'wide': ((0, -1, 2.05), 0, 7, 14), 'cal': ((0, 0, 2.6), 0, 4, 8.5), 'left': ((-2.9, -.6, 1.2), 4, 9, 7), 'right': ((2.9, -.8, 1.2), -4, 9, 7), 'top': ((0, 0, 2), -20, 42, 24), 'back': ((0, 0, 2), 160, 26, 22), 'far': ((0, 0, 2.5), 0, 9, 26), 'ridge': ((0, -1.7, 5.2), 0, 40, 16), 'ridgeb': ((0, -1.7, 5.2), 165, 25, 14)}

if __name__ == '__main__':
    build(); dg = bpy.context.evaluated_depsgraph_get(); T = {g: sum(len(o.evaluated_get(dg).data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == g) for g in 'SV'}; print('triangles', T, extra())
    [light(k) for k in ('key', 'lamp', 'town', 'fire')]; world('#2f4d92', .55); BB = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == 'V' and min(v.co.y for v in o.data.vertices)+o.matrix_world.translation.y > 50]
    if os.environ.get('DOLLS'): p_ = M('#c4525a'); ball(.34, p_, (0, -1.35, .55), (1, .9, 1.35)); ball(.26, M('#e8c0a0'), (0, -1.35, 1.12)); lathe([(.24, 0), (.0, .32)], p_, (0, -1.35, 1.25))
    for x, y, s in FIRS:
        for o in BB: c = o.copy(); bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)@Matrix.Translation((0, -60, 0))@o.matrix_world
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['wide']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 12)), res=(960, 640))
