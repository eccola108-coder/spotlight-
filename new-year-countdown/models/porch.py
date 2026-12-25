"""Task 9: the porch of the house where the party is. python porch.py preview <out> [views] | import build() from bake.py
The children, the cat, the big present, the hat and the chocolate are not here: the page puts them in. The boy stands at (-.50, 0), the girl at (.50, 0), the cat at (-.98, -.60); the floor there is flat, z = 0."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop, yard, house as hs
from kit import *
from town import *
from town import _par_
from shop import waves, smooth, star5
from window_toys import letter
from santahouse import small_gift

KEY, KEYAT = (-7.0, -10.8, 7.4), (0, 0, .8)                    # the main light, also in the page
IN = (-4.8, 4.8, -3.6, 1.30)                                   # the fine snow in front of the house
FY = 1.15                                                      # the front of the house
CX, HL, D, H, RISE = .22, 3.12, 2.8, 2.92, 1.62                # the house: middle, half its width, depth, height of the walls and of the roof
DX, DY, SN = 1.82, -1.31, -.14                                 # the wooden floor: half its width, its front edge; the snow round it lies lower
POST, POST2 = (-1.22, .05), (1.66, .05)                        # the post with the lights, the other one
TOUCH = (-1.13, -.03, .95)                                     # this bulb is touched by the boy
PZ, PR, PY = 2.60, .86, -.34                                   # the roof of the porch: its beam, the height of its gable, its front
SIGN = (-2.05, .55, 1.05)
LAMPS = [(-3.75, -.75), (3.85, -.70)]; LH = 1.62
WALL = [(-1.30, 1.98), (1.30, 1.98)]                           # small lanterns beside the door
WIN = (CX-2.08, CX+2.08); WZ, WA, WB = 1.62, .92, .98          # the windows at the sides: middle, width, height
gz = lambda x, y: 0.0

def snowy(x, y):
    """height of the snow: flat round the wooden floor, soft banks at the sides, higher far away"""
    x, y = np.asarray(x, float), np.asarray(y, float); d = np.hypot(np.maximum(np.abs(x)-2.75, 0), np.maximum(-2.5-y, 0)); far = smooth(4.5, 16, np.hypot(x*.8, y*.8)); near = 1-.75*smooth(6, 16, y)
    return SN+.018*waves(x*2, y*2)+smooth(0, 1.6, d)*(.10+.075*waves(x*1.1, y*1.1))+far*near*(.55+.5*waves(x*.3, y*.3))
yard.snowy = snowy; at_ = yard.at_
def relief(path):
    """feet on the way to the door: only the light sees them"""
    shop.IN = IN; D_ = shop.relief(path); s = 60; x0, x1, y0, y1 = IN; X, Y = np.meshgrid(np.linspace(x0, x1, int((x1-x0)*s)), np.linspace(y0, y1, int((y1-y0)*s)))
    def foot(P, step=.36):
        P = [Vector((*p, 0)) for p in P]; L = sum((b-a).length for a, b in zip(P, P[1:])); n = int(L/step)
        for i in range(n):
            p, t = at(P, (i+.5)/n); c = p+Vector((t.y, -t.x, 0))*(.085 if i % 2 else -.085); dx, dy = X-c.x, Y-c.y; f = dx*t.x+dy*t.y; g = dx*t.y-dy*t.x; q = np.hypot(f/.115, g/(.056+.012*np.clip(f/.1, -1, 1))); D_[:] = np.minimum(D_, D_*.3-.034*np.clip((1.12-q)/.35, 0, 1)*(q < 1.12)+(q >= 1.12)*D_*.7)+.008*np.exp(-((q-1.3)/.2)**2)
    foot([(-1.6, -3.5), (-.8, -2.6), (-.4, -1.75)]); foot([(1.2, -3.5), (.7, -2.6), (.45, -1.75)]); foot([(4.6, -2.6), (3.6, -1.9), (2.6, -1.3), (2.3, -.8)]); foot([(-4.6, -1.9), (-3.4, -1.5), (-2.3, -.9), (-2.2, -.1)])
    for u in (-.14, .14):                                                                                            # the way of the sledge
        q = np.abs(X-(2.28+u+.16*np.maximum(-Y-.5, 0)**1.6)); D_ -= .022*np.clip((.040-q)/.02, 0, 1)*(Y < -.3)
    np.save(path, D_.astype('f4')); return D_
def snow_relief(m, path): shop.IN = IN; import park; old = park.IN; park.IN = IN; park.snow_relief(m, path); park.IN = old

def ground(p):
    x0, x1, y0, y1 = IN; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5); xs, ys = np.linspace(x0, x1, 37), np.linspace(y0, y1, 20); n = len(ys); v = [(x, y, float(snowy(x, y))) for x in xs for y in ys]; f = []
    for i in range(len(xs)-1):
        for j in range(n-1):
            if not (xs[i] > -DX and xs[i+1] < DX and ys[j] > DY) and not (xs[i] > CX-HL+.1 and xs[i+1] < CX+HL-.1 and ys[j] > FY+.02): f.append((i*n+j, i*n+n+j, i*n+n+j+1, i*n+j+1))        # nothing under the wooden floor
    with using(grp='S', isl='ground', w=.60): o = obj(mesh(v, f, [c for q in f for c in [(v[k][0], v[k][1]) for k in q]]), g, smooth=180, uv=1); o['sheet'] = 1
    # the wide snow: a net with a hole for the fine part; its rim goes on .16 under the fine snow, so that no crack shows
    e = .16; out = [.5, 1.3, 2.5, 4.2, 7, 12, 23]; X = [x0-a for a in out[::-1]]+[x0, x0+e]+list(np.linspace(x0, x1, 13))[1:-1]+[x1-e, x1]+[x1+a for a in out]; Y = [y0-a for a in (11, 6.5, 3.6, 1.6, .5)]+[y0, y0+e]+list(np.linspace(y0, y1, 9))[1:-1]+[y1-e, y1]+[y1+a for a in (.6, 1.6, 2.8, 4.4, 6.6, 10, 15, 30)]; v = []; f = []; m = len(Y); hole = lambda x, y, d=0: x0+d < x < x1-d and y0+d < y < y1-d
    for x in X:
        for y in Y: v.append((x, y, float(snowy(x, y))-(.03 if hole(x, y, .01) else .02 if hole(x, y, -.01) else 0)))
    for i in range(len(X)-1):
        for j in range(m-1):
            if not hole((X[i]+X[i+1])/2, (Y[j]+Y[j+1])/2, e) and not (X[i] > CX-HL+.1 and X[i+1] < CX+HL-.1 and Y[j] > FY and Y[j+1] < FY+D): f.append((i*m+j, i*m+m+j, i*m+m+j+1, i*m+j+1))
    o = obj(mesh(v, f, [c for q in f for c in [(v[k][0], v[k][1]) for k in q]]), p.snow2, smooth=180, uv=1); o['sheet'] = 1

def green(pts, r, mats, n, L=.12, w=.032, seed=1):
    """a fir garland with fewer points than garland()"""
    A = [Leaves() for _ in mats]; rg = random.Random(seed)
    for i in range(n):
        p, t = at(pts, (i+rg.random())/n); a = i*2.399; u = t.cross(Z); u = u.normalized() if u.length > .05 else Vector((1, 0, 0)); q = t.cross(u); o = u*math.cos(a)+q*math.sin(a); A[i % len(A)].add(p+o*r*.2, o*.8+t*rg.choice((-1, 1))*rg.uniform(.5, 1.1), t.cross(o), L*rg.uniform(.8, 1.25), w, .013, .12, 2, 4)
    [a.done(m) for a, m in zip(A, mats)]
def bank(m, P, w, h, n=30, seed=0):
    """a soft bank of snow along points on the ground: flat at its feet, round at its ends, no steep sides"""
    P = [np.array(q, float) for q in P]; P = [2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; C = [.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a, b, c, d in zip(P, P[1:], P[2:], P[3:]) for t in np.linspace(0, 1, 12, endpoint=False)]+[P[-2]]; C = [Vector((*q, 0)) for q in C]; Q = []
    for i in range(n+1):
        u = .5-.5*math.cos(math.pi*i/n); c, t = at(C, u); s = Vector((t.y, -t.x, 0)); e = math.sin(math.pi*u)**.45 if 0 < u < 1 else 0; k = 1+.22*mn.noise(Vector((c.x*2.1+seed, c.y*2.1, seed))); row = []
        for j in range(9): a = -1+2*j/8; q = c+s*(w/2*a*(.25+.75*e)); row.append((q.x, q.y, float(snowy(q.x, q.y))-.012+h*k*e*math.cos(a*math.pi/2)**1.5))
        Q.append(row)
    with using(grp='S', w=.55): o = grid_surface(Q, m, smooth=180); o['sheet'] = 1
def bow2(mat, loc=(0, 0, 0), s=1.0):
    """bow() with fewer points"""
    with G(loc, (0, 0, 0), s):
        for sg in (-1, 1):
            P = [[(sg*(.02+.15*(1+math.cos(a))), y*(.05+.0225*(1+math.cos(a)))-.03, .115*math.sin(a)*(1-.15*math.cos(a))) for y in (-1, 1)] for a in np.linspace(-math.pi, math.pi, 10)]
            Q = [[(sg*(.015+.17*t+.02*math.sin(5*t))+u*(1-t*.2), -.045-.02*math.sin(6*t), -.02-.34*t-.02*sg*(u < 0)) for u in (-.05, .05)] for t in np.linspace(0, 1, 5)]
            for q in (P, Q): md = grid_surface(q, mat, smooth=180).modifiers.new('s', 'SOLIDIFY'); md.thickness = .018; md.offset = 0
        ball(.05, mat, (0, -.05, 0), (1, .8, 1.15), 8)
def ring(p, loc, r, n=22):
    """wreath() with fewer points"""
    with G(loc):
        A = [Leaves() for _ in p.pine]
        for i in range(n): a = 6.2832*i/n; b = a+(1.2 if i % 2 else -1.2); A[i % 3].add((r*math.cos(a), 0, r*math.sin(a)), (math.cos(b), -.35, math.sin(b)), (0, -1, 0), r*.78, r*.24, .014, .1, 3, 4)
        [a.done(m) for a, m in zip(A, p.pine)]; torus(r, r*.10, p.pine[0], (0, .01, 0), (90, 0, 0), n=18, m=4); bow2(p.berry, (0, -.06, -r), r*4); [ball(r*.19, p.balls[0], (r*math.cos(a), -.05, r*math.sin(a)), n=6) for a in (.5, 1.57, 2.6)]
def bulb_at(x, y, z, c=0, s=.05): q = _par_()@Vector((x, y, z)); BULBS.append((q.x, q.y, q.z, c, s))
def icicles(p, a, b, n, k=1.0):
    a, b = Vector(a), Vector(b)
    for i in range(n): q = R.uniform(.05, .12)*(1 if i % 4 else 1.5)*k; lathe([(0, -q), (.011, -q*.6), (.023, 0), (0, .02)], p.ice, a.lerp(b, (i+R.uniform(.3, .7))/n), n=5)

def floor(p, m):
    """boards, a red carpet, a low step, snow only at the sides"""
    n = 12; w = (FY-DY)/n; e = .93
    with using(grp='S', w=.95):
        for i in range(n):
            for s in (-1, 1): o = box((DX-e+.05, w-.012, .06), m.deck[(i*2+(s > 0)) % 3], (s*(DX+e-.05)/2, DY+w*(i+.5), -.03), bevel=.011, seg=1, grain=0); o['tint'] = R.uniform(.90, 1.08)
        P = [(FY+.02, .006), (.6, .007), (.0, .007), (-.6, .007), (DY+.04, .007), (DY-.012, -.004), (DY-.022, -.05), (DY-.055, -.066), (DY-.28, -.066), (DY-.315, -.078), (DY-.325, SN+.01)]
        o = grid_surface([[(x, y, z) for y, z in P] for x in (-e, e)], m.carpet); o['look'] = (0, -.3, 1)
    for s in (-1, 1): o = grid_surface([[(s*(e-.10+q), y-.002, z+.0035) for y, z in P[:-1]] for q in (0, .045)], m.trim); o['look'] = (0, -.3, 1)
    box((2*DX-.02, .05, .15), p.oak, (0, DY+.02, -.09), bevel=.012, seg=1, grain=0); [box((.05, FY-DY, .15), p.oak, (s*(DX-.03), (FY+DY)/2, -.09), bevel=.012, seg=1, grain=1) for s in (-1, 1)]
    with using(grp='S', w=.6): [box((.26, .31, .075), m.deck[1], (s*(e+.08), DY-.165, -.108), bevel=.018, seg=1, grain=0) for s in (-1, 1)]
    for s in (-1, 1): bank(p.snow, [(s*1.16, DY-.17), (s*1.52, DY-.16), (s*1.84, DY-.02), (s*1.91, -.80), (s*1.91, .10), (s*1.90, FY-.12)], .44, .25, 30, 3+s)
    [snowcap((s*1.34, FY-.09, -.01), (s*1.84, FY-.09, -.01), .20, .12, p.snow, n=8, m=8, seed=5+s, drip=0) for s in (-1, 1)]

def door(p, m):
    """two leaves with small warm windows, a wreath on each, an arch of fir round them"""
    with using(grp='S', w=.62):
        for s in (-1, 1): box((.15, .17, 2.14), p.cream, (s*.835, -.03, 1.07), bevel=.03, grain=2); box((.745, .09, 2.04), m.door, (s*.375, -.02, 1.025), bevel=.022, grain=2)
        box((1.94, .20, .15), p.cream, (0, -.04, 2.135), bevel=.03, grain=0)
    box((.035, .03, 2.0), m.door2, (.0, -.075, 1.02), bevel=.01, seg=1, grain=2)
    for s in (-1, 1):
        x = s*.385
        for z, h in ((.335, .42), (.86, .46)): box((.50, .035, h), m.door2, (x, -.068, z), bevel=.018, seg=1, grain=2); box((.38, .03, h-.13), m.door, (x, -.082, z), bevel=.018, seg=1, grain=2)
        a, b, z = .46, .56, 1.60; box((a, .03, b), p.win, (x, -.068, z), bevel=.008, seg=1)
        for q, r, ox, oz in ((a+.09, .05, 0, b/2+.015), (a+.09, .05, 0, -b/2-.015), (.05, b, a/2+.015, 0), (.05, b, -a/2-.015, 0)): box((q, .05, r), p.cream, (x+ox, -.078, z+oz), bevel=.012, seg=1)
        box((.026, .03, b), p.cream, (x, -.086, z), bevel=.008, seg=1); box((a, .03, .026), p.cream, (x, -.086, z), bevel=.008, seg=1); glow(x, -.22, z, 6, .24); ring(p, (x, -.115, z+.02), .155)
        lathe([(0, 0), (.026, 0), (.014, .02), (.030, .05), (.022, .07), (0, .075)], p.gold, (s*.075, -.065, 1.10), (90, 0, 0), n=10); box((.05, .012, .20), p.gold, (s*.075, -.068, 1.08), bevel=.005, seg=1)
    # the arch
    A = [(-1.0, -.13, z) for z in (.06, .5, 1.0, 1.5, 1.85)]+[(-math.cos(a)*1.0, -.13, 1.90+.46*math.sin(a)**.8) for a in np.linspace(.12, math.pi-.12, 17)]+[(1.0, -.13, z) for z in (1.85, 1.5, 1.0, .5, .06)]
    green(A, .06, p.pine, 104, .165, .047, 3); n = 27
    for i in range(n): c, t = at(A, (i+.5)/n); q = t.cross(Vector((0, 1, 0))); bulb_at(*(c+q*(.035 if i % 2 else -.035)-Vector((0, .055, 0))), i % 5, .052)
    [ball(.040, p.balls[i % 4], at(A, u)[0]-Vector((0, .07, .02)), n=8) for i, u in enumerate((.10, .25, .34, .42, .58, .66, .75, .90))]
    bow2(p.berry, (0, -.20, 2.38), .95)

def side_window(p, m, x, k):
    """behind the glass one sees little flags and balloons"""
    yard.pane(p, m, x, WZ, WA, WB, k); q = sag((x-WA/2, -.056, WZ+WB/2-.06), (x+WA/2, -.056, WZ+WB/2-.06), .07, 10); tube(q, .007, p.cream, 4)
    for i in range(6): c, t = at(q, (i+.5)/6); prism([(-.055, 0), (.055, 0), (0, -.125)], .008, m.party[(i+k) % 4], (c.x, -.060, c.z), (0, -math.degrees(math.atan2(t.z, t.x)), 0), bevel=0)
    for i, (u, z, r) in enumerate(((-.27, -.02, .115), (-.10, .10, .120), (.13, .02, .125), (.31, .11, .105))):
        c = m.party[(i*3+k+1) % 4]; ball(r, c, (x+u, -.050, WZ+z), (.90, .14, 1.08), 12); lathe([(.022, -.02), (0, .02)], c, (x+u, -.056, WZ+z-r*1.10), n=6); tube([(x+u, -.058, WZ+z-r*1.15), (x+u*.5, -.058, WZ-WB/2)], .004, p.cream, 3)
    glow(x, -.28, WZ, 6, .38)

def lantern(p):
    """a small lantern on the wall"""
    box((.09, .04, .24), p.iron, (0, 0, .08), bevel=.012, seg=1); tube([(0, 0, .10), (0, -.10, .20), (0, -.20, .17), (0, -.21, .10)], .015, p.iron, 6); lathe([(.045, -.22), (.082, .02), (0, .02)], M('#ffc878', '#ffe0a8', 'clay', 1, emit=3, col='#ffc067'), (0, -.21, 0), n=6); [tube([(.047*math.cos(a), -.21+.047*math.sin(a), -.22), (.086*math.cos(a), -.21+.086*math.sin(a), .02)], .007, p.iron, 3) for a in np.arange(6)*1.0472]; lathe([(0, .11), (.03, .09), (.115, .02), (0, .01)], p.iron, (0, -.21, 0), n=6); cyl(.055, .02, p.iron, (0, -.21, -.235), n=6, bevel=.004); ball(.085, p.snow, (0, -.21, .085), (1, 1, .45), 10); glow(0, -.21, -.09, 6, .30)

def body(p, m):
    """red planks, cream corners, a thick blanket of snow on the roof; the front stands at y = 0"""
    n = 11; q = H/n; a_, b_ = CX-HL, CX+HL; wz = lambda z: abs(z-WZ) < WB/2+q*.45
    with using(grp='S', w=.55):
        for i in range(n):
            z = (i+.5)*q; cut = [(-.80, .80)]*(z < 2.15)+[(x-WA/2-.02, x+WA/2+.02) for x in WIN if wz(z)]; x = a_
            for a, b in sorted(cut)+[(b_, 0)]: o = box((a-x-.006, .10, q*.972), m.wall, ((a+x)/2, .05, z), bevel=.018, seg=1, grain=0); o['tint'] = R.uniform(.92, 1.07); x = b
    def planks(a, b, look):                                                                                          # the other three walls: planks that lap over each other, one sheet
        a, b = Vector(a), Vector(b); o_ = Vector(look); c = max(3, round((b-a).length/.95)); o = grid_surface([[a.lerp(b, i/c)+Z*z+o_*u for k in range(7) for z, u in ((k*H/7, .0), ((k+1)*H/7, -.03))] for i in range(c+1)], m.wall, smooth=30); o['look'] = look; o['grain'] = 0
    [planks((CX+s*HL, .05, 0), (CX+s*HL, D-.02, 0), (s, 0, 0)) for s in (-1, 1)]; planks((a_, D, 0), (b_, D, 0), (0, 1, 0))
    box((2*HL-.2, .05, H-.02), m.dark, (CX, .125, H/2), bevel=.004, seg=1); box((2*HL-.2, D-.2, .05), m.dark, (CX, D/2, H-.03), bevel=.004, seg=1)
    with using(grp='S', w=.45): [box((.20, .20, H+.02), p.cream, (CX+s*(HL-.03), -.01, H/2), bevel=.035, grain=2) for s in (-1, 1)]
    for s in (-1, 1): box((.20, .20, H+.02), p.cream, (CX+s*(HL-.03), D-.03, H/2), bevel=.035, seg=1, grain=2)
    for a, b in ((a_-.05, -DX+.04), (DX-.04, b_+.05)): snowcap((a, -.13, SN), (b, -.13, SN), .46, .30, p.snow, seed=int(b*3), n=11, m=9)
    for s in (-1, 1): snowcap((CX+s*(HL+.05), .05, SN), (CX+s*(HL+.05), D+.1, SN), .5, .24, p.snow2, seed=2+s, n=9, m=7)
    box((2*HL-.1, .16, .16), m.dark, (CX, .058, -.074), bevel=.006, seg=1, grain=0)                                                          # closes the gap between the boards and the wall
    [side_window(p, m, x, i+1) for i, x in enumerate(WIN)]
    # roof
    z = H+.04; prism([(-D/2-.02, 0), (D/2+.02, 0), (0, RISE)], 2*HL-.02, m.wall, (CX+HL-.01, D/2, z), (0, 0, 90), bevel=.015)
    with G((CX, 0, 0)):
        rw = 2*HL+.62; hs.roof_side(p, m.roof, rw, 0, z+.02, D/2, z+RISE, .32, 3, n_=7); hs.roof_side(p, m.roof, rw, D, z+.02, D/2, z+RISE, .32, 8, n_=4); snowcap((-rw/2+.05, D/2, z+RISE+.16), (rw/2-.05, D/2, z+RISE+.16), .52, .24, p.snow, over=.04, n=20, m=8, seed=4); a = math.atan2(RISE, D/2); ey, ez = -.32*math.cos(a), z-.32*math.sin(a)
        for s, x0, x1 in ((-1, -rw/2+.04, -1.75), (1, 1.75, rw/2-.04)): icicles(p, (x0, ey+.015, ez+.06), (x1, ey+.015, ez+.06), 8); snowcap((x0, ey+.03, ez+.13), (x1, ey+.03, ez+.13), .30, .24, p.snow, over=.05, n=14, m=8, seed=3+s, drip=.10)
        snowcap((-rw/2, D-ey-.03, ez+.13), (rw/2, D-ey-.03, ez+.13), .30, .24, p.snow, over=.05, n=16, m=5, seed=6, drip=.1)
        for s in (-1, 1):
            for y0, y1 in ((0, D/2), (D, D/2)): t = 1 if y1 > y0 else -1; S = math.hypot(RISE, D/2)+.31; box((.07, S, .20), p.cream, (s*(HL+.31), D/2-t*math.cos(a)*S/2, z+RISE-math.sin(a)*S/2+.02), (t*math.degrees(a), 0, 0), bevel=.02, seg=1, grain=1)
            with G((s*HL, D/2, z+.60), (0, 0, s*90)): cyl(.27, .08, p.cream, (0, .02, 0), (90, 0, 0), n=16, bevel=.02); lathe([(.20, 0), (.20, .065), (0, .065)], p.win, (0, 0, 0), (90, 0, 0), n=16); box((.40, .04, .03), p.cream, (0, -.09, 0), bevel=.008, seg=1); box((.03, .04, .40), p.cream, (0, -.09, 0), bevel=.008, seg=1)
        cord = m.cord; [string(sag((x0, ey-.03, ez+.0), (x1, ey-.03, ez+.0), .10, 12), 7, .050, i*2, cord, .055) for i, (x0, x1) in enumerate(((-rw/2+.03, -1.80), (1.80, rw/2-.03)))]
        br = [M('#a8604a', '#cc8468', 'clay', 1.6), M('#9b5643', '#bd755c', 'clay', 1.6)]
        with G((1.92, D/2+.12, 0)):
            c = z+RISE-.25
            for i in range(5): box((.50+.012*(i % 2), .44+.012*(i % 2), .152), br[i % 2], (0, 0, c+.075+.155*i), bevel=.022, seg=1, grain=0)
            q = c+.80; box((.62, .56, .09), p.cream, (0, 0, q), bevel=.03, seg=1, grain=0); cyl(.13, .14, br[0], (0, 0, q+.03), n=14); [snowcap((-.27, y, q+.04), (.27, y, q+.04), .21, .09, p.snow, over=.03, n=8, m=8, seed=i) for i, y in enumerate((-.16, .17))]; w = where(0, 0, q+.18); body.chimney = [w.x, w.z, -w.y]

def roof(p, m):
    """the small roof over the porch: two posts, a beam, a gable with a star; in world axes"""
    bz = PZ; w = 3.42; y0, y1 = PY+.16, FY+.62
    for i, (x, y) in enumerate((POST, POST2)):
        lathe([(.085, 0), (.085, .10), (.064, .13), (.058, .16), (.056, bz-.17), (.064, bz-.14), (.090, bz-.10), (.090, bz), (0, bz)], m.post, (x, y, 0), n=14, smooth=40); q = -1 if i == 0 else 1
        tube([(x-q*.05, y, bz-.42), (x-q*.17, y, bz-.16), (x-q*.38, y, bz-.02)], .030, m.post, 7)
    with using(grp='S', w=.40): box((w, .15, .15), p.cream, (CX, POST[1], bz+.075), bevel=.025, grain=0); box((w-.1, FY-POST[1], .05), p.honey, (CX, (FY+POST[1])/2, bz+.10), bevel=.01, seg=1, grain=1)
    [box((.13, FY-POST[1]+.05, .14), p.cream, (x, (FY+POST[1])/2, bz+.07), bevel=.02, seg=1, grain=1) for x in (POST[0], POST2[0])]
    q = PR/w*(w-.10)
    for i in range(3): a, b = q*i/3, q*(i+1)/3; h = (w-.10)/2; f = lambda z: h*(1-z/q); prism([(-f(a), a), (f(a), a), (f(b)+.001, b-.008), (-f(b)-.001, b-.008)], .06, m.gable[i % 2], (CX, y0+.14, bz+.15), bevel=.008, seg=1)          # boards in the gable
    z = bz+.13; yard.gable(p, m.roof, CX, w, PY, y1, z, PR, .26, 5, .24, .08, 5); aa = math.atan2(PR, w/2); S = math.hypot(PR, w/2)+.26
    for s in (-1, 1):
        box((S, .06, .16), p.cream, (CX+s*math.cos(aa)*S/2, PY-.01, z+PR-math.sin(aa)*S/2+.005), (0, s*math.degrees(aa), 0), bevel=.02, seg=1, grain=0); e = lambda t: Vector((CX+s*math.cos(aa)*t, PY-.055, z+PR-math.sin(aa)*t))
        string([e(t)-Z*.03 for t in np.linspace(.12, S-.06, 6)], 8, .052, 2+s, m.cord, .05); green([e(t)+Vector((0, .0, .05)) for t in np.linspace(.05, S, 6)], .05, p.pine, 34, .13, .036, 6+s); icicles(p, e(S)+Vector((-s*.03, .1, .0)), (e(S).x-s*.03, FY-.35, e(S).z), 6, .9)
        snowcap((CX+s*math.cos(aa)*(S-.02), PY-.03, z+PR-math.sin(aa)*S+.13), (CX+s*math.cos(aa)*(S-.02), FY-.2, z+PR-math.sin(aa)*S+.13), .24, .20, p.snow, over=.03, n=11, m=8, seed=5+s, drip=.07)
    snowcap((CX, PY-.03, z+PR+.17), (CX, y1, z+PR+.17), .34, .16, p.snow, over=.03, n=11, m=8, seed=6)
    with G((CX, y0+.08, bz+.15+PR*.40)): star5(.20, .06, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), (0, 0, 0)); glow(0, -.05, 0, 6, .42)

def post_lights(p, m):
    """a green garland and big warm bulbs go up the post in a spiral; one of the bulbs stands exactly at TOUCH"""
    x, y = POST; r = math.hypot(TOUCH[0]-x, TOUCH[1]-y); a0 = math.atan2(TOUCH[1]-y, TOUCH[0]-x); dz = .150; da = math.radians(97); A = lambda z: a0+(z-TOUCH[2])/dz*da
    c = [(x+.075*math.cos(A(z)), y+.075*math.sin(A(z)), z) for z in np.linspace(.17, 2.42, 90)]; tube(c[::2], .022, p.pine[1], 5); green(c, .035, p.pine, 100, .078, .023, 9); socket = m.cord
    for k in range(-5, 10):
        z = TOUCH[2]+k*dz; a = A(z); u = Vector((math.cos(a), math.sin(a), 0)); c = Vector((x, y, z))+u*r; BULBS.append((c.x, c.y, c.z, (0, 4, 2)[k % 3], .062)); lathe([(.019, 0), (.021, .035), (0, .036)], socket, c-u*.055, (0, 90, math.degrees(a)), n=7)

def easel(p, m):
    x, y, z = SIGN
    with G((x, y, 0), (0, 0, 13)):
        for s in (-1, 1): tube([(s*.44, -.05, SN-.02), (s*.12, .035, 1.52)], .024, m.post, 7)
        tube([(0, .46, SN-.02), (0, .05, 1.46)], .022, m.post, 7); box((.92, .07, .05), p.honey, (0, -.035, z-.262), bevel=.014, seg=1, grain=0); box((.34, .035, .06), p.honey, (0, .035, 1.40), bevel=.012, seg=1, grain=0)
        with G((0, -.035, z), (-3, 0, 0)):
            with using(grp='S', w=1.15): box((1.0, .045, .47), p.berryw, (0, 0, 0), bevel=.022, grain=0); box((.915, .02, .385), m.sign, (0, -.021, 0), bevel=.008, grain=0)
            o = letter('Party rules', .11, m.ink, (0, -.0345, .008), .003); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.7], context='FACES'); bm.to_mesh(o.data); bm.free(); o['look'] = (0, -1, 0); k = .84/(max(v.co.x for v in o.data.vertices)-min(v.co.x for v in o.data.vertices)); o.scale = (k, k, 1); d = o.modifiers.new('d', 'DECIMATE'); d.decimate_type = 'DISSOLVE'; d.angle_limit = math.radians(19)
            snowcap((-.47, 0, .225), (.47, 0, .225), .10, .065, p.snow, over=.018, n=18, m=8, seed=3, drip=.03); green([(.30, -.04, .235), (.50, -.04, .235), (.50, -.04, .06)], .03, p.pine, 12, .10, .030, 4); [ball(.021, p.balls[0], (.475+a, -.075, .20+b), n=8) for a, b in ((0, 0), (.035, -.03), (-.03, -.02))]
        snowcap((-.55, .06, SN-.01), (.55, .06, SN-.01), .22, .07, p.snow, over=.03, n=10, m=7, seed=2)

def sledge(p, m):
    """the sledge full of closed presents"""
    with G((2.27, .16, float(snowy(2.27, .16))+.005), (0, 0, 24), .84):
        yard.sledge(p, m); q = .40; g = small_gift
        g(p, (.38, .34, .30), p.greenw, p.white, (0, .33, q), 6, .8); g(p, (.33, .30, .24), p.mandw, p.berry, (.02, -.06, q-.10), -9, .8); g(p, (.27, .25, .25), p.berryw, p.gold, (-.01, .28, q+.335), 20, .7); g(p, (.20, .20, .15), m.bluef, p.white, (.05, -.05, q+.175), 14, .6)

def bush(p, H_, Rb, k):
    """a small fir in a tub with lights"""
    lathe([(0, 0), (.20, 0), (.26, .32), (.28, .33), (.28, .38), (.23, .38), (.22, .33), (0, .33)], p.greenw, n=16); lathe([(0, .41), (.15, .40), (.225, .35)], p.snow, n=12, smooth=180)
    with G((0, 0, .30)):
        tips = fir_shape(p, H_, Rb, 4, .52, True, .29, z0=.30)
        for n, (e, o, u) in enumerate(tips):
            if n % 2 == k % 2: bulb_at(*(e+o*.02+Z*.03), n % 5, .036)
            elif n % 3 == 0 and u < .9: ball(.05, p.balls[n % 4], e-Z*.06, n=8)
        star(.12, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), (0, -.02, H_+.07), depth=.3).modifiers.clear(); glow(0, 0, H_+.07, 6, .24)

def garden(p, m):
    for i, (x, y) in enumerate(LAMPS):
        with G(at_(x, y, -.03)): street_lamp(p, LH, False, i); bow2(p.berry, (0, -.06, LH*.82), .75)
    for k, (x, y) in enumerate(((-3.02, .42), (3.36, .40))):
        with G(at_(x, y, -.01)): bush(p, 1.15, .46, k)
    fh = lambda x: .62
    yard.fence_round(p, m, [(-3.35, 1.55), (-4.1, 1.50), (-4.9, 1.20), (-5.35, .75)], fh, 2, 1); yard.fence_round(p, m, [(3.75, 1.55), (4.5, 1.50), (5.3, 1.20), (5.75, .75)], fh, 2, 5)

def build():
    reset(); BULBS.clear(); yard.snowy = snowy; p = palette(); m = P_(); p.win = M('#f5a94e', '#ffcf86', 'clay', 1, emit=2.3, col='#ffb65e'); p.mandw = M('#c0672c', '#e79a50', 'wood', .8, gloss=.2)
    m.wall = M('#7d3f3c', '#a8655e', 'wood', .9, gloss=.10); m.dark = M('#5b3a28', '#86593b', 'wood', .7); m.roof = M('#3b4252', '#5f687c', 'wood', 1, gloss=.12); m.door = M('#22523f', '#417a60', 'wood', .8, gloss=.22); m.door2 = M('#1c4335', '#356a53', 'wood', .8, gloss=.22); m.gable = [M('#86453f', '#b06d62', 'wood', .9, gloss=.1), M('#7d3f3c', '#a8655e', 'wood', .9, gloss=.10)]
    m.deck = [M(a, b, 'wood', .8, gloss=.16) for a, b in (('#62534b', '#917f70'), ('#6b5b52', '#9b897a'), ('#594a43', '#857466'))]; m.carpet = M('#6e2a34', '#93464e', 'felt', 2.4, sheen=.5); m.trim = M('#c9a25c', '#e9cb8c', 'felt', 2.4, sheen=.3); m.cord = M('#23382f', '#37554a', 'clay', 2)
    m.party = [M(a, b, 'clay', 1, gloss=.4, emit=.12, col=a) for a, b in (('#b02c38', '#cf5055'), ('#226b4c', '#418a69'), ('#2f6297', '#588cba'), ('#c9651f', '#e58c40'))]
    m.shut = M('#235541', '#437f61', 'wood', .8, gloss=.14); m.shut2 = M('#2c6550', '#549272', 'wood', .8, gloss=.14); m.fence = [M(a, b, 'wood', .9, gloss=.10) for a, b in (('#cdbb9e', '#efe2cb'), ('#c5b294', '#e8d9bf'), ('#d3c2a6', '#f4e8d3'))]; m.post = M('#6f4a33', '#9c6f4c', 'clay', 1.2, gloss=.15)
    m.sign = M('#ecdcbc', '#fdf3de', 'wood', .8, gloss=.1); m.ink = M('#1d0f26', '#2b1836', 'clay', 1); m.redc = M('#a42c36', '#cc4a50', 'clay', 1, gloss=.6); m.knit = M('#c9702c', '#eda05a', 'knit', 2.0, sheen=.6); m.rope = M('#c8b08a', '#eddcba', 'knit', 3); m.bluef = M('#4a6f98', '#7ea2c6', 'felt', 1.5, sheen=.4)
    ground(p); floor(p, m)
    with G((0, FY, 0)):
        body(p, m); door(p, m)
        for x, z in WALL:
            with G((x, -.02, z)): lantern(p)
    roof(p, m); post_lights(p, m); easel(p, m); sledge(p, m); garden(p, m)
    with G((0, 60, 0)):
        q = P_(); q.dark = p.dark; q.pine = [M('#17403a', '#2f6657', 'felt', 2.2, sheen=.4), M('#1b4840', '#37705f', 'felt', 2.2, sheen=.4), M('#143a36', '#2b5d51', 'felt', 2.2, sheen=.4)]; q.snow = M('#7f95ba', '#a3b7d6', 'clay', .6, sheen=.4); fir_shape(q, tiers=5, dense=.60, w0=.25)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

FIRS = [(-4.5, 3.0, 1.45), (5.0, 3.1, 1.5), (-6.4, 2.0, 1.6), (6.9, 1.9, 1.6), (-7.3, -.3, 1.3), (7.7, -.4, 1.35), (-6.0, 5.2, 1.9), (6.5, 5.2, 1.95), (-2.9, 6.0, 1.9), (3.6, 6.2, 2.0), (.5, 6.4, 1.9), (-9.0, 4.2, 2.0), (9.6, 4.0, 1.9), (-8.0, 8.4, 2.2), (4.9, 9.2, 2.2), (8.8, 8.8, 2.2), (1.6, 10.0, 2.2), (-10.8, .4, 1.7), (11.0, -.2, 1.7)]
GRID = dict(x=-1.2, y=-1.0, d=.4, nx=8, ny=5, z=(.10, .50, .90, 1.30, 1.70))          # the light net round the figures
ISL = dict(ground=(0, 1))

def extra():
    """everything in the axes of the page: x, height, -y"""
    r = lambda a: [round(float(q), 3) for q in a]; return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], boy=[-.5, 0, 0], girl=[.5, 0, 0], cat=[-.98, 0, .60], gift=[1.13, 0, .16], touch=[TOUCH[0], TOUCH[2], -TOUCH[1]], chimney=r(body.chimney))

def light(which):
    """sky = blue dusk, moon = from behind, lamp = the lanterns in the garden and at the door, town = the windows, fill = a soft light from the front, key = the main warm-white light, bulb = the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.55, -1, -.80), 3.0, '#a9c2ff', 2.5)
    if which == 'lamp':
        for x, y in LAMPS: lamp(at_(x, y, LH+.13), 46, '#ffb866', .14)
        for x, z in WALL: lamp((x, FY-.36, z-.08), 11, '#ffb866', .09)
    if which == 'town':
        for x in WIN: area((x, FY-.14, WZ), (x, FY-2.0, .1), (WA, WB), 24, '#ffb060')
        for s in (-1, 1): area((s*.385, FY-.13, 1.60), (s*.385, FY-2, .4), (.44, .54), 7, '#ffb060')
        lamp((CX, PY-.05, 3.1), 3, '#ffb060', .12)
    if which == 'fill': area((0, -8.5, 3.6), (0, 1.0, 1.0), (7.5, 2.0), 210, '#ffe9d2')
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (2.2, 2.2), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60

# name: target, yaw, pitch, distance, field of view, picture
VIEW = {'edge': ((0, -1.3, .1), 0, 16, 4.2, 56, (1200, 520)), 'page': ((.06, 0, .92), 0, 8, 5.24, 34, (960, 660)), 'wide': ((0, 0, 1.08), 0, 8, 6.6, 52, (1200, 560)), 'far': ((.1, .6, 2.15), 0, 9, 12.6, 40, (1100, 660)), 'top': ((0, 2, 0), -12, 48, 20, 36, (960, 660)), 'sign': ((-2.05, .55, 1.05), 8, 8, 3.2, 36, (900, 660)), 'post': ((-1.0, 0, .95), 6, 6, 2.4, 40, (900, 660)), 'sled': ((2.4, .1, .6), -8, 12, 3.4, 40, (900, 660)), 'side': ((0, .5, 1), 58, 12, 10, 36, (960, 660)), 'left': ((0, .5, 1), -40, 10, 9, 36, (960, 660)), 'back': ((0, 2, 1), 165, 20, 14, 36, (960, 660)), 'rim': ((0, -3.4, 0), 0, 14, 5.0, 60, (1300, 420)), 'win': ((2.3, 1.1, 1.7), 0, 4, 3.0, 34, (900, 660)), 'roof': ((.2, .2, 3.0), 10, 6, 5.5, 40, (960, 660))}
def dolls():
    s = M('#e0a07c', '#f2c4a4', 'clay', 1); q = M('#22202a')
    for x, c, h in ((-.5, M('#2f5f8c', '#5a8cb8', 'knit', 2), None), (.5, M('#a8323c', '#d05a5e', 'knit', 2), M('#e8eef6', '#ffffff', 'knit', 2))):
        with G((x, 0, 0)): lathe([(.10, 0), (.13, .30), (.24, .32), (.20, .55), (.12, .72), (0, .74)], c, n=18); ball(.25, s, (0, 0, .94), n=20); lathe([(.255, 1.0), (.23, 1.15), (.10, 1.24), (0, 1.25)], h or M('#4a2b1e'), n=18); [ball(.024, q, (u*.09, -.235, .95), n=8) for u in (-1, 1)]; [tube([(u*.16, 0, .62), (u*.36, -.03, .42)], .05, c, 8) for u in (-1, 1)]
    with G((-.98, -.60, 0)): o = M('#c9702c', '#eda05a', 'felt', 2); ball(.13, o, (0, 0, .15), (1, 1, 1.2)); ball(.12, o, (0, -.05, .40)); [lathe([(.05, 0), (0, .10)], o, (u*.07, -.05, .47), n=8) for u in (-1, 1)]; [ball(.015, q, (u*.045, -.16, .42), n=8) for u in (-1, 1)]
    box((.32, .32, .28), M('#cf6d2a', '#f0a052'), (1.13, -.16, .14))

if __name__ == '__main__':
    build(); dg = bpy.context.evaluated_depsgraph_get(); T = {g: sum(len(o.evaluated_get(dg).data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == g) for g in 'SV'}; print('triangles', T, extra())
    MS = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') in ('S', 'V') and o.matrix_world.translation.y < 45]; V_ = [o.matrix_world@v.co for o in MS for v in o.evaluated_get(dg).data.vertices]; V_ = np.array([v for v in V_ if v.y < 45]); f = V_[(V_[:, 0] > -1.0) & (V_[:, 0] < 1.55) & (V_[:, 1] > -.9) & (V_[:, 1] < .45) & (V_[:, 2] < 2.2) & (V_[:, 2] > .012) | (V_[:, 0] > -1.25) & (V_[:, 0] < 1.55) & (V_[:, 1] > -.95) & (V_[:, 1] < -.25) & (V_[:, 2] < 2.2) & (V_[:, 2] > .012)]; print('highest', round(V_[:, 2].max(), 2), 'points in the free space', len(f), f[:3].tolist()); BB = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1]
    rl = f'{sys.argv[2]}_relief.npy'; relief(rl); snow_relief([q for q in bpy.data.materials if q.get('i') is not None and MATS[q['i']]['scale'] == .36][0], rl); [light(k) for k in ('key', 'lamp', 'town', 'fill', 'moon')]; world('#2f4d92', .55); dolls()
    for x, y, s in FIRS:
        for o in BB: c = o.copy(); bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['page']): t, y, q, d, fv, rs = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, fv, rs, samples=int(os.environ.get('SPP', 12)))
