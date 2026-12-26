"""Task 10: the big snow globe on the town square. python globe.py preview <out> [views] | import build() from bake.py
Here are only the stand, the snow inside and what is round the globe. The page draws the glass (middle (0, 0, 1.35), radius 2.35), the falling snow and everything that appears in it; the snow inside is flat, z = 0."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop, yard, porch as po, house as hs
from kit import *
from town import *
from town import _par_
from shop import waves, smooth
from window_toys import letter
from porch import green, bow2, bulb_at, icicles

KEY, KEYAT = (-7.0, -11.5, 9.0), (0, 0, .6)                    # the main light, also in the page
IN = (-6.4, 6.4, -4.8, 2.4)                                    # the fine snow round the tree stump
GC, GR, RI = 1.35, 2.35, 1.935                                 # the glass: height of its middle, radius; the edge of the snow inside
TOP, LOW = -.75, -1.5                                          # the table and the snow of the square
RT = 3.05                                                      # the table: a wide tree stump
LAMPS = [(-4.15, .35), (4.15, .35)]; LH = 2.35
HOUSES = [(-6.7, 5.4, 26, 3.1, 2.7, 2.35, '#8f5348', '#474a5e', 0), (7.0, 5.7, -26, 3.2, 2.7, 2.45, '#4a7480', '#5f3a3c', 1)]          # x, y, turn, width, depth, height, wall, roof
gz = lambda x, y: 0.0
ang = lambda a, r, z=0.0: Vector((r*math.sin(math.radians(a)), -r*math.cos(math.radians(a)), z))                       # a point round the globe, 0 = in front, + = right

def snowy(x, y):
    """height of the snow: flat round the stump, soft banks at the sides, higher far away, lower behind the globe"""
    x, y = np.asarray(x, float), np.asarray(y, float); d = np.maximum(np.hypot(x*.92, y)-3.5, 0); far = smooth(5, 17, np.hypot(x*.8, y*.8)); near = 1-.75*smooth(6, 16, y); dip = .35*smooth(2.6, 4.6, y)*(1-smooth(2.5, 5.0, np.abs(x)))*(1-smooth(9, 14, y))
    return LOW+.018*waves(x*2, y*2)+smooth(0, 1.8, d)*(.10+.085*waves(x*1.1, y*1.1))-dip+far*near*(.55+.5*waves(x*.3, y*.3))
yard.snowy = snowy; at_ = yard.at_
def relief(path):
    """grains of the snow and feet on the square: only the light sees them"""
    shop.IN = IN; D_ = shop.relief(path); s = 60; x0, x1, y0, y1 = IN; X, Y = np.meshgrid(np.linspace(x0, x1, int((x1-x0)*s)), np.linspace(y0, y1, int((y1-y0)*s))); D_[np.hypot(X, Y) < 2.6] *= .8
    def foot(P, step=.36):
        P = [Vector((*p, 0)) for p in P]; L = sum((b-a).length for a, b in zip(P, P[1:])); n = int(L/step)
        for i in range(n):
            p, t = at(P, (i+.5)/n); c = p+Vector((t.y, -t.x, 0))*(.085 if i % 2 else -.085); dx, dy = X-c.x, Y-c.y; f = dx*t.x+dy*t.y; g = dx*t.y-dy*t.x; q = np.hypot(f/.115, g/(.056+.012*np.clip(f/.1, -1, 1))); D_[:] = np.minimum(D_, D_*.3-.034*np.clip((1.12-q)/.35, 0, 1)*(q < 1.12)+(q >= 1.12)*D_*.7)+.008*np.exp(-((q-1.3)/.2)**2)
    foot([(-5.3, -3.2), (-3.6, -3.4), (-1.6, -4.0), (.4, -3.9)]); foot([(4.9, -4.7), (3.6, -3.4), (3.7, -2.0), (4.7, -.9)]); foot([(-4.9, -.2), (-3.9, -1.7), (-3.3, -2.6)])
    np.save(path, D_.astype('f4')); return D_
def snow_relief(m, path):
    shop.IN = IN; import park; old = park.IN; park.IN = IN; [park.snow_relief(q, path) for q in bpy.data.materials if 'i' in q and MATS[q['i']]['scale'] == .36]; park.IN = old

def ground(p):
    x0, x1, y0, y1 = IN; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5); xs, ys = np.linspace(x0, x1, 27), np.linspace(y0, y1, 19); n = len(ys); v = [(x, y, float(snowy(x, y))) for x in xs for y in ys]; f = []; net = lambda v, f: [c for q in f for c in [(v[k][0], v[k][1]) for k in q]]; under = lambda x, y: math.hypot(x, y) < 2.45
    for i in range(len(xs)-1):
        for j in range(n-1):
            if not under((xs[i]+xs[i+1])/2, (ys[j]+ys[j+1])/2): f.append((i*n+j, i*n+n+j, i*n+n+j+1, i*n+j+1))
    with using(grp='S', isl='ground', w=.40): o = obj(mesh(v, f, net(v, f)), g, smooth=180, uv=1); o['sheet'] = 1
    # the wide snow: a net with a hole for the fine part; its rim goes on .16 under the fine snow, so that no crack shows
    e = .16; out = [.6, 1.5, 3, 5, 9, 15, 24]; X = [x0-a for a in out[::-1]]+[x0, x0+e]+list(np.linspace(x0, x1, 13))[1:-1]+[x1-e, x1]+[x1+a for a in out]; Y = [y0-a for a in (11, 6, 2.6, .9)]+[y0, y0+e]+list(np.linspace(y0, y1, 9))[1:-1]+[y1-e, y1]+[y1+a for a in (.6, 1.5, 2.6, 4, 6, 9, 14, 29)]; v = []; f = []; m = len(Y); hole = lambda x, y, d=0: x0+d < x < x1-d and y0+d < y < y1-d
    for x in X:
        for y in Y: v.append((x, y, float(snowy(x, y))-(.03 if hole(x, y, .01) else .02 if hole(x, y, -.01) else 0)))
    for i in range(len(X)-1):
        for j in range(m-1):
            if not hole((X[i]+X[i+1])/2, (Y[j]+Y[j+1])/2, e): f.append((i*m+j, i*m+m+j, i*m+m+j+1, i*m+j+1))
    o = obj(mesh(v, f, net(v, f)), p.snow2, smooth=180, uv=1); o['sheet'] = 1
    # the snow in the globe: flat, a soft rim at the glass
    P = []; prof = [(.02, 0), (.45, 0), (.9, 0), (1.3, 0), (1.6, 0), (1.76, .002), (1.84, .010), (1.90, .022), (RI, .028), (1.90, -.045)]
    for i in range(48): a = 2*math.pi*i/48; P.append([(r*math.cos(a), r*math.sin(a), z*(1+.35*math.sin(3*a+1)*math.sin(2*a)) if z > 0 else z) for r, z in prof])
    with using(grp='S', isl='inside', w=1.0): o = obj(mesh([q for r in P for q in r], F := [(i*len(prof)+j, i*len(prof)+j+1, ((i+1) % 48)*len(prof)+j+1, ((i+1) % 48)*len(prof)+j) for i in range(48) for j in range(len(prof)-1)]+[tuple(i*len(prof) for i in range(48))], net([q for r in P for q in r], F)), M('#ebe5de', '#fffbf4', 'clay', .36, sheen=.5), smooth=180, uv=1); o['sheet'] = 1

def plain(o):
    """small things of one colour need no map coordinates: more points fall together"""
    l = o.data.uv_layers.get('d') or o.data.uv_layers.new(name='d'); l.data.foreach_set('uv', [0.0]*(2*len(o.data.loops))); o['uv'] = 1; return o
def ringof(prof, mat, n=72, wob=None, **k): return lathe(prof, mat, n=n, wob=wob, smooth=k.pop('smooth', 40), **k)
def table(p, m):
    """a wide old tree stump under a blanket of snow"""
    N = 40; bark = lambda a, z: 1+.022*math.sin(9*a+1)+.016*math.sin(17*a+z*3)+(.028+.02*math.sin(5*a+2))*max(0, (-1.05-z)/.45)**1.6
    o = ringof([(2.90, LOW-.12), (2.78, -1.32), (2.74, -1.05), (2.80, -.84)], m.bark, N, bark, smooth=180)
    P = []; n = 72
    for i in range(n):
        a = 2*math.pi*i/n; k = 1+.018*math.sin(3*a+.5)+.012*math.sin(7*a); d = .13+.07*math.sin(5*a+1)*math.sin(3*a)+.045*math.sin(11*a+2); u = .012*math.sin(4*a)+.01*math.sin(9*a+1); P.append([(r*q*math.cos(a), r*q*math.sin(a), z) for r, q, z in ((2.30, 1, TOP), (2.52, 1, TOP+.012), (2.72, 1, TOP+.035+u), (2.90, 1, TOP+.035+u), (3.00, k, TOP+.005+u), (3.055, k, TOP-.05), (3.06, k, TOP-.08-d*.5), (3.02, k, TOP-.08-d), (2.92, k, TOP-.07-d*.9))])
    with using(grp='S', w=.70): o = grid_surface(P, p.snow, True, False, smooth=180); o['look'] = (0, 0, 1)
    for i in range(12): a = -82+i*15+R.uniform(-4, 4); q = R.uniform(.07, .15); lathe([(0, -q), (.012, -q*.6), (.024, 0), (0, .03)], p.ice, ang(a, 3.02, TOP-.20), n=5)

def stand(p, m):
    """turned wood, a knitted red band, fir with berries and small bulbs, a brass plate"""
    ringof([(1.86, -.075), (1.925, -.05), (1.99, -.032), (2.08, -.032), (2.145, -.055), (2.15, -.11), (2.09, -.15), (2.10, -.22)], m.base, 64, smooth=180)
    ringof([(2.10, -.215), (2.190, -.235), (2.212, -.30), (2.212, -.46), (2.190, -.525), (2.13, -.545)], m.knit, 64, smooth=180)
    for z in (-.232, -.528): torus(2.193, .021, p.gold, (0, 0, z), n=48, m=3)
    ringof([(2.13, -.535), (2.24, -.555), (2.268, -.59), (2.25, -.622), (2.37, -.655), (2.44, -.695), (2.44, TOP-.01)], m.base, 64, smooth=180)
    # fir round the shoulder; in front it stays low, or it would hide the feet of the people
    A = [Leaves() for _ in p.pine]; rg = random.Random(5)
    for i in range(236):                                                                                              # most of them where one can see them
        a = -118+236*(i+rg.random())/216 if i < 216 else 118+124*(i-216+rg.random())/20
        o, t, q = ang(a, 1), ang(a+90, 1), i*2.399; d = o*max(-.2, math.cos(q))+Z*math.sin(q)*.75; A[i % 3].add(ang(a, 2.17, -.145)+d*.03, d*.75+t*(1 if i % 2 else -1)*rg.uniform(.7, 1.2), o+Z*.4, rg.uniform(.13, .19), .026, .012, .10, 2, 3)
    [obj(mesh(a.v, a.f, a.uv), q, smooth=180, uv=1) for a, q in zip(A, p.pine)]
    n = 34; [bulb_at(*ang((i+.5)*360/n, 2.275 if i % 2 else 2.26, -.115 if i % 2 else -.165), (0, 2, 4)[i % 3], .043) for i in range(n)]
    for i in range(24):
        a = i*15+R.uniform(-3, 3); near = abs((a+180) % 360-180) < 105
        for k in range(3 if near else 1): plain(lathe([(0, -.025), (.022, -.012), (.022, .012), (0, .025)], m.berries, ang(a+(-.75, .75, 0)[k], 2.275+(.02 if k == 2 else 0), -.135+(-.016, -.016, .024)[k]), n=6, smooth=180))
    for s in (-1, 1):
        with G(ang(s*46, 2.25, -.17), (0, 0, s*46), (1.05, .62, 1.05)): bow2(m.bow, (0, -.03, 0), .9)
        for a in (s*56, s*36):
            with G(ang(a, 2.27, -.17), (0, 0, a)): cone(p, m, (0, 0, 0), 24 if a < s*46 else -24)
    plate(p, m)

def cone(p, m, loc, turn):
    with G(loc, (18, turn, 0), .95): lathe([(0, -.16), (.035, -.145), (.050, -.11), (.046, -.105), (.064, -.07), (.058, -.062), (.066, -.03), (.056, -.02), (.045, .005), (0, .02)], m.cone, n=9, wob=lambda a, z: 1+.10*math.sin(4.5*a+z*60)); lathe([(.05, -.012), (.035, .012), (0, .024)], p.snow, n=7, smooth=180)

def plate(p, m):
    """a brass plate, bent round the stand"""
    r0 = 2.225; zc = -.385; w, h = 1.72, .345; bend = lambda x, y, z: (math.sin(x/r0)*(r0-y), -math.cos(x/r0)*(r0-y), z+zc)
    def curved(w, h, y0, y1, mat, rad, n=5, **k):
        X = sorted({*np.linspace(-w/2+rad, w/2-rad, 11).round(5), *[round(u*(w/2-rad*(1-math.sin(t))), 5) for u in (-1, 1) for t in np.radians((0, 30, 60, 90))]}); hh = lambda x: h/2-(rad-math.sqrt(max(0, rad*rad-max(0, abs(x)-(w/2-rad))**2)) if rad else 0); b = .008
        P = []
        for x in X: q = max(.002, hh(x)); P.append([bend(x, y0, -q), bend(x, y1+b, -q), bend(x, y1, -q+b), bend(x, y1, q-b), bend(x, y1+b, q), bend(x, y0, q)])
        o = grid_surface(P, mat, smooth=30); o['look'] = (0, -1, 0); return o
    with using(grp='S', w=1.5): curved(w, h, .02, -.018, m.brass2, .05)
    with using(grp='S', w=2.0): curved(w-.075, h-.075, -.015, -.026, m.brass, .03)
    o = letter('My New Year', .215, m.ink, (0, 0, 0), .008); me = o.data; o.rotation_euler = (0, 0, 0); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.7], context='FACES'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(27), verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    lo, hi = min(v.co.x for v in me.vertices), max(v.co.x for v in me.vertices); k = 1.47/(hi-lo); print('letters', len(me.polygons), 'height', round((max(v.co.y for v in me.vertices)-min(v.co.y for v in me.vertices))*k, 3))
    for v in me.vertices: x, y, z = v.co; v.co = bend((x-(lo+hi)/2)*k, -.030-z, y*k)
    me.update(); plain(o); o['look'] = (0, -1, 0)
    for s in (-1, 1): q = bend(s*(w/2-.055), -.03, 0); lathe([(.018, 0), (.013, .008), (0, .010)], m.brass2, q, (90, 0, math.degrees(s*(w/2-.055)/r0)), n=8)

def cot(p, m, w, d, h, wall, roof, k):
    """a small wooden house far away, its gable looks to -y"""
    wl = M(wall, mix(wall, '#ffffff', .17), 'wood', .8, gloss=.08); rf = M(roof, mix(roof, '#ffffff', .13), 'wood', 1, gloss=.1); gh = w*.52; b0 = lambda s, mt, loc, **q: box(s, mt, loc, bevel=q.pop('bevel', 0), seg=1, **q)
    def planks(a, b, look):
        a, b = Vector(a), Vector(b); o_ = Vector(look); c = 4; r = 7; o = grid_surface([[a.lerp(b, i/c)+Z*z+o_*u for j in range(r) for z, u in ((j*h/r, .0), ((j+1)*h/r, -.03))] for i in range(c+1)], wl, smooth=30); o['look'] = look; o['grain'] = 0
    x, y = w/2, d/2; planks((-x, -y, 0), (x, -y, 0), (0, -1, 0)); [planks((s*x, -y, 0), (s*x, y, 0), (s, 0, 0)) for s in (-1, 1)]; prism([(-x, 0), (x, 0), (0, gh)], d-.04, wl, (0, -y+.02, h-.01), bevel=0)
    [b0((.17, .17, h+.02), p.cream, (sx*(x-.03), sy*(y-.03), h/2), bevel=.03, grain=2) for sx in (-1, 1) for sy in (-1,)]; b0((w+.04, .12, .12), p.cream, (0, -y-.02, h), bevel=.02, grain=0)
    yard.gable(p, rf, 0, w, -y-.24, y+.2, h, gh, .30, k, .27, .08, 3); aa = math.atan2(gh, x); S = math.hypot(gh, x)+.30
    for s in (-1, 1): b0((S, .07, .17), p.cream, (s*math.cos(aa)*S/2, -y-.25, h+gh-math.sin(aa)*S/2), rot=(0, s*math.degrees(aa), 0), bevel=.02, grain=0)
    snowcap((0, -y-.27, h+gh+.20), (0, y+.2, h+gh+.20), .40, .19, p.snow, over=.03, n=7, m=5, seed=k)
    def win(x, z, a=.50, b=.60, g=.4):
        b0((a, .05, b), p.win, (x, -y-.01, z)); [b0((q, .09, r), p.cream, (x+ox, -y-.03, z+oz), bevel=0) for q, r, ox, oz in ((a+.14, .075, 0, b/2+.03), (a+.20, .08, 0, -b/2-.03), (.07, b, a/2+.03, 0), (.07, b, -a/2-.03, 0), (.032, b, 0, 0), (a, .032, 0, .03))]; snowcap((x-a/2-.06, -y-.09, z-b/2+.005), (x+a/2+.06, -y-.09, z-b/2+.005), .13, .08, p.snow, over=.02, n=5, m=5); glow(x, -y-.25, z, 6, g)
    dx = (.25 if k % 2 else -.25)*w; win(-dx, 1.10); win(0, h+gh*.36, .38, .42, .28); b0((.74, .12, 1.36), p.cream, (dx, -y-.02, .68), bevel=.03, grain=2); b0((.56, .10, 1.20), m.door[k % 2], (dx, -y-.06, .62), bevel=.03, grain=2); torus(.13, .045, p.pine[1], (dx, -y-.14, .92), (90, 0, 0), 14, 5, wob=.3); bow2(p.berry, (dx, -y-.18, .80), .42); b0((1.02, .46, .08), p.oak, (dx, -y-.22, 1.47), bevel=.02); snowcap((dx-.52, -y-.22, 1.50), (dx+.52, -y-.22, 1.50), .48, .15, p.snow, n=7, m=6, seed=k)
    br = M('#a8604a', '#cc8468', 'clay', 1.6); cx = -.24*w; b0((.36, .42, .95), br, (cx, .3, h+gh*.80), bevel=.03); b0((.46, .52, .09), p.cream, (cx, .3, h+gh*.80+.48), bevel=.02); snowcap((cx-.19, .3, h+gh*.80+.51), (cx+.19, .3, h+gh*.80+.51), .44, .15, p.snow, over=.03, n=6, m=6, seed=k)
    if k == 0: c = where(cx, .3, h+gh*.80+.62); cot.chimney = [c.x, c.z, -c.y]
    [snowcap((a, -y-.06, 0), (b, -y-.06, 0), .46, .22, p.snow, seed=k, n=7, m=6) for a, b in ((-x-.2, dx-.45), (dx+.45, x+.2))]; [snowcap((s*(x+.05), -y, 0), (s*(x+.05), y, 0), .46, .24, p.snow, seed=k+3, n=4, m=5) for s in (-1, 1)]
    string([(-x-.22, -y-.31, h-.10), (0, -y-.31, h+gh+.08)], 6, .05, k*2); string([(0, -y-.31, h+gh+.08), (x+.22, -y-.31, h-.10)], 6, .05, k*2+1)

def gift(p, sz, m1, m2, loc, rz=0, bw=.62):
    """small_gift() with fewer points"""
    x, y, z = sz; b = bw*1.6
    with G(loc, (0, 0, rz)):
        with using(grp='S', w=.8): box((x, y, z*.80), m1, (0, 0, z*.40), bevel=.014, seg=1); box((x*1.07, y*1.07, z*.24), m1, (0, 0, z*.88), bevel=.016, seg=1)
        for a, c in ((x*.16, y*1.02), (x*1.02, y*.16)): box((a, c, z*.79), m2, (0, 0, z*.40), bevel=0)
        for a, c in ((x*.16, y*1.09), (x*1.09, y*.16)): box((a, c, z*.255), m2, (0, 0, z*.88), bevel=0)
        for s in (-1, 1): tube([(0, 0, z), (s*.06*b, -.01, z+.075*b), (s*.115*b, -.015, z+.05*b), (s*.07*b, -.01, z+.012)], .028*b, m2, 5, flat=.32, caps=False)

def seat(p, m, w=1.35):
    """a bench under snow"""
    for i in range(3): box((w, .13, .05), p.honey, (0, -.15+.15*i, .42), bevel=.015, seg=1, grain=0)
    for i in range(2): box((w, .04, .13), p.honey, (0, .24+.045*i, .62+.18*i), (-14, 0, 0), bevel=.015, seg=1, grain=0)
    for s in (-1, 1): x = s*(w/2-.15); tube([(x, -.18, -.05), (x, -.19, .22), (x, -.15, .39), (x, .18, .39)], .026, p.iron, 5); tube([(x, .22, -.05), (x, .17, .25), (x, .19, .42), (x, .33, .93)], .026, p.iron, 5)
    snowcap((-w/2+.03, .29, .865), (w/2-.03, .29, .865), .11, .08, p.snow, over=.02, n=12, m=6, seed=3); snowcap((-w/2+.02, .0, .445), (w*.12, .0, .445), .36, .10, p.snow, over=.02, n=9, m=7, seed=5)

def square(p, m):
    for i, (x, y) in enumerate(LAMPS):
        with G(at_(x, y, -.03)): street_lamp(p, LH, False, i); bow2(p.berry, (0, -.06, LH*.84), .85)
    for k, (x, y, s) in enumerate(((-3.62, 1.95, 1.5), (3.70, 1.90, 1.55))):
        old = set(bpy.data.objects)
        with G(at_(x, y, -.01), (0, 0, 0), s): po.bush(p, 1.15, .46, k)
        for o in set(bpy.data.objects)-old:                                                                           # soft leaves have fewer points
            if o.type == 'MESH' and o.data.materials[0] in p.balls: plain(o)
            if o.type == 'MESH' and o.data.materials[0] in (*p.pine, p.snow) and 'sharp_edge' in o.data.attributes: o.data.attributes.remove(o.data.attributes['sharp_edge'])
    g = gift
    with G(at_(-4.35, -1.25, .0), (0, 0, 52)): seat(p, m); g(p, (.30, .28, .26), p.berryw, p.white, (.42, .02, .45), 12, .8)
    with G(at_(4.25, -1.15, -.02), (0, 0, -20)): g(p, (.62, .56, .50), p.greenw, p.white, (0, .16, 0), 8, 1.15); g(p, (.44, .42, .36), p.berryw, p.gold, (-.42, -.30, 0), -14, .9); g(p, (.36, .34, .30), p.mandw, p.white, (.02, .16, .50), 24, .8); g(p, (.32, .30, .26), m.bluef, p.white, (.24, -.36, 0), 18, .75)
    # small presents beside the stand
    for a, r, sz, c, e, t in ((-63, 2.78, (.34, .32, .30), p.greenw, p.gold, 18), (-73, 2.80, (.22, .22, .20), p.mandw, p.white, -8), (62, 2.78, (.36, .32, .26), p.mandw, p.berry, -14), (72, 2.80, (.24, .22, .24), m.bluef, p.white, 10)): q = ang(a, r, TOP+.025); g(p, sz, c, e, q, a+t, .75)
    for i, (x, y, r, k, w) in enumerate(HOUSES := [h[:3]+(j,)+(h,) for j, h in enumerate(globals()['HOUSES'])]):
        with G(at_(x, y, -.06), (0, 0, r)): cot(p, m, w[3], w[4], w[5], w[6], w[7], k)

def wood_fir(p):
    """a big calm fir of the wood behind the globe: skirts with soft points, blue snow on them"""
    g = [M('#345c61', '#587f83', 'felt', 2.2, sheen=.4), M('#3b6468', '#61888b', 'felt', 2.2, sheen=.4)]; sn = M('#8d9aa8', '#b0bcc8', 'clay', .6, sheen=.4); cyl(.12, .5, p.dark, (0, 0, -.1), n=7); T = 7; n = 20
    for k in range(T):
        u = k/(T-1); r = 1.04*(1-u)**.9+.17; z = .30+1.98*u; h = .62-.16*u; w = lambda a, i, e: 1+e*(1 if i % 2 else -1)+.05*math.sin(3*a+k*2.1); P = []; S = []
        for i in range(n):
            a = 2*math.pi*(i+.5*(k % 2))/n; c, s = math.cos(a), math.sin(a); q = w(a, i, .10); dz = -.05*r*(1 if i % 2 else -1); P.append([(e*c, e*s, zz) for e, zz in ((.03, z+h), (r*.45, z+h*.50), (r*.80*(1+(q-1)*.5), z+h*.17), (r*q, z-.04*r+dz), (r*.55, z+.03))]); q = w(a+1, i, .16); S.append([(e*c, e*s, zz) for e, zz in ((.03, z+h+.035), (r*.45, z+h*.50+.045), (r*.60*q, z+h*.32+.04), (r*.64*q, z+h*.27))])
        o = grid_surface(P, g[k % 2], True, False, smooth=60); o['look'] = (0, 0, 1); o = grid_surface(S, sn, True, False, smooth=180); o['look'] = (0, 0, 1)
    lathe([(.09, 2.70), (.05, 2.85), (0, 2.92)], sn, n=7, smooth=180)

def build():
    reset(); BULBS.clear(); yard.snowy = snowy; p = palette(); m = P_(); p.win = M('#f0a54c', '#fccb82', 'clay', 1, emit=1.9, col='#ffb65e'); p.mandw = M('#c0672c', '#e79a50', 'wood', .8, gloss=.2)
    m.base = M('#7d4c30', '#b07a50', 'wood', .7, gloss=.35); m.knit = M('#8f2733', '#c24a54', 'knit', 2.4, sheen=.6); m.bark = M('#5f4436', '#93705a', 'wood', 1.4, gloss=.05); m.hoop = M('#5b3a28', '#86593b', 'wood', 1, gloss=.15); m.brass = M('#cc9a45', '#ecc676', 'clay', 1, gloss=.45); m.brass2 = M('#94692a', '#c0924a', 'clay', 1, gloss=.6)
    m.ink = M('#1d0f26', '#2b1836', 'clay', 1); m.berries = M('#a3222f', '#d04a52', 'clay', 1, gloss=.7); m.bow = M('#a42c38', '#cf5058', 'felt', 1.5, sheen=.7); m.cone = M('#6b442c', '#a5764f', 'wood', 2); m.bluef = M('#4a6f98', '#7ea2c6', 'felt', 1.5, sheen=.4); m.door = [M('#22523f', '#417a60', 'wood', .8, gloss=.2), M('#7a3a2c', '#a35a42', 'wood', .8, gloss=.2)]
    ground(p); table(p, m); stand(p, m); square(p, m)
    with G((0, 60, 0)):
        wood_fir(p)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

FIRS = [(-3.3, 4.6, 1.75), (-2.0, 4.3, 1.7), (-.65, 4.6, 1.85), (.7, 4.3, 1.75), (2.05, 4.6, 1.8), (3.4, 4.4, 1.7), (-2.7, 6.4, 2.35), (-.9, 6.9, 2.45), (.95, 6.5, 2.35), (2.8, 6.8, 2.45), (4.5, 7.0, 2.2), (-4.4, 7.2, 2.2), (-8.9, 6.6, 2.2), (9.2, 6.8, 2.25), (-7.9, .9, 1.35), (8.1, .7, 1.4), (-6.0, 9.6, 2.3), (6.6, 9.8, 2.3), (1.6, 10.2, 2.45), (-11.6, 6.0, 2.2), (12.0, 6.2, 2.2), (-13.2, -.6, 1.8), (13.4, -1.0, 1.8)]
GRID = dict(x=-1.95, y=-1.95, d=.65, nx=7, ny=7, z=(.10, .95, 1.80, 2.65))          # the light net in the globe
ISL = dict(ground=(0, 1), inside=(0, 1))

def extra():
    """everything in the axes of the page: x, height, -y"""
    r = lambda a: [round(float(q), 3) for q in a]; return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], glass=[0, GC, 0, GR], chimney=r(cot.chimney))

def light(which):
    """sky = blue dusk, moon = from behind, lamp = the two lanterns, town = the windows of the houses, fill = a soft light from the front, key = the main warm-white light, bulb = the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.55, -1, -.80), 3.0, '#a9c2ff', 2.5)
    if which == 'lamp':
        for x, y in LAMPS: lamp(at_(x, y, LH+.13), 62, '#ffb866', .14)
    if which == 'town':
        for i, (x, y, r, w, d, h, *_) in enumerate(HOUSES):
            a = math.radians(r); g = lambda u, v, z: (x+u*math.cos(a)-v*math.sin(a), y+u*math.sin(a)+v*math.cos(a), float(snowy(x, y))+z); dx = (.25 if i % 2 else -.25)*w; area(g(-dx, -d/2-.14, 1.1), g(-dx, -d/2-2, -.4), (.5, .6), 24, '#ffb060'); lamp(g(dx, -d/2-.45, 1.32), 5, '#ffb060', .1)
    if which == 'fill': area((0, -9.5, 4.2), (0, 0, .9), (8.0, 2.4), 250, '#ffe9d2')
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (2.2, 2.2), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 64

# name: target, yaw, pitch, distance, field of view, picture
VIEW = {'page': ((0, 0, 1.15), 0, 7, 9.2, 32.7, (900, 900)), 'wide': ((0, 0, 1.15), 0, 7, 9.2, 62, (1320, 840)), 'five': ((0, 0, 1.15), 0, 7, 9.2, 57, (1320, 720)), 'plate': ((0, -2.2, -.35), 0, 7, 3.4, 42, (1100, 600)), 'left': ((-3.9, 0, .1), 0, 8, 6.4, 40, (960, 760)), 'right': ((3.9, 0, .1), 0, 8, 6.4, 40, (960, 760)), 'top': ((0, 2, 0), -12, 48, 20, 40, (960, 660)), 'side': ((0, .5, .6), 58, 12, 12, 40, (960, 660)), 'back': ((0, 2, .6), 165, 20, 15, 36, (960, 660)), 'base': ((-1.2, -2, -.3), -20, 10, 2.6, 40, (960, 660)), 'inn': ((0, 0, .3), 0, 16, 6.0, 42, (1100, 560))}
def dolls():
    s = M('#e0a07c', '#f2c4a4', 'clay', 1); q = M('#22202a')
    for x, c in ((-1.0, M('#2f5f8c', '#5a8cb8', 'knit', 2)), (-.35, M('#a8323c', '#d05a5e', 'knit', 2))):
        with G((x, -.5, 0)): lathe([(.10, 0), (.13, .30), (.24, .32), (.20, .55), (.12, .72), (0, .74)], c, n=18); ball(.25, s, (0, 0, .94), n=20); lathe([(.255, 1.0), (.23, 1.15), (.10, 1.24), (0, 1.25)], M('#4a2b1e'), n=18); [ball(.024, q, (u*.09, -.235, .95), n=8) for u in (-1, 1)]
    with G((.75, .4, 0)): lathe([(.10, 0), (.10, .35), (.75, .30), (.45, .95), (.55, .92), (.28, 1.55), (.36, 1.5), (0, 2.3)], M('#235541', '#4b8a67', 'felt', 2.2), n=20)

if __name__ == '__main__':
    build(); dg = bpy.context.evaluated_depsgraph_get(); T = {g: sum(len(o.evaluated_get(dg).data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == g) for g in 'SV'}; print('triangles', T, sum(T.values()), extra())
    MS = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') in ('S', 'V') and o.matrix_world.translation.y < 45]; V_ = np.array([o.matrix_world@v.co for o in MS for v in o.evaluated_get(dg).data.vertices]); V_ = V_[V_[:, 1] < 45]; f = V_[(np.linalg.norm(V_-[0, 0, GC], axis=1) < GR-.012) & ~((np.hypot(V_[:, 0], V_[:, 1]) < 1.95) & (V_[:, 2] < .05))]; print('highest', round(V_[:, 2].max(), 2), 'highest fir', round(max(float(snowy(x, y))-.1+2.92*s for x, y, s in FIRS), 2), 'points inside the glass', len(f), f[:4].tolist()); BB = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1]
    if sys.argv[1] == 'count': sys.exit()
    rl = f'{sys.argv[2]}_relief.npy'; relief(rl); snow_relief([q for q in bpy.data.materials if q.get('i') is not None and MATS[q['i']]['scale'] == .36][0], rl); [light(k) for k in ('key', 'lamp', 'town', 'fill', 'moon')]; world('#2f4d92', .55); dolls()
    for x, y, s in FIRS:
        for o in BB: c = o.copy(); bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['page']): t, y, q, d, fv, rs = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, fv, rs, samples=int(os.environ.get('SPP', 12)))
