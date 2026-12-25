"""Things that move on the square: eight presents (box + lid) and what flies out of them. They are lit live in the page, only the soft shade in their folds (AO) is baked.
python toys.py preview <out> [names] | python toys.py make <out.npz>
Every part has its own origin: a box stands on z = 0, a lid lies on z = 0 (its lower edge), a thing has its middle in the origin and is about 1 unit high."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from square import candy
from town import _par_
LAMPS_ = []
def town_where(q): return _par_()@Vector(q)

def pal():
    p = type('P', (), {})(); C = lambda a, b, k='card', s=1.4, **q: M(a, b, k, s, **q)
    p.red = C('#a02a35', '#c8505a'); p.green = C('#2b6148', '#4b8c6a'); p.cream = C('#e4d6ba', '#faf1de'); p.mand = C('#cf7530', '#eea25a'); p.blue = C('#4d7c93', '#7aa9bb'); p.plum = C('#7b3b56', '#a55f7c'); p.gold = M('#b98a3c', '#f0cd85', 'clay', 1, gloss=.85); p.ribr = M('#9c2430', '#cc4d56', 'felt', 2, gloss=.25, sheen=.5); p.ribc = M('#e7dabf', '#fff8e8', 'felt', 2, gloss=.2, sheen=.5); p.ribg = M('#235541', '#478867', 'felt', 2, gloss=.2, sheen=.5); p.ribm = M('#c96c28', '#f0a254', 'felt', 2, gloss=.2, sheen=.5); p.ribo = M('#b8873a', '#eecb84', 'clay', 1, gloss=.7); p.inside = M('#b08a5e', '#dcbc90', 'card', 1); p.tissue = M('#efe6d4', '#fffaf0', 'felt', 1, sheen=.6); return p

# ---------- presents: size (x, y, z of the box), height of the lid, shape, paper, lid, ribbon, pattern ----------
BOX = [  # w, d, h, lid, round, paper, paper of the lid, ribbon, pattern
    (.42, .42, .36, .085, 0, 'red', 'red', 'ribc', 'stars'), (.46, .40, .29, .080, 0, 'cream', 'green', 'ribr', 'stripes'), (.40, .40, .40, .085, 0, 'green', 'green', 'ribo', 'dots'), (.41, .41, .36, .090, 1, 'mand', 'cream', 'ribr', 'dots'),
    (.38, .38, .45, .085, 0, 'cream', 'red', 'ribg', 'checks'), (.42, .42, .36, .085, 1, 'blue', 'blue', 'ribc', 'flakes'), (.56, .40, .29, .080, 0, 'red', 'cream', 'ribg', 'stripes'), (.40, .40, .43, .085, 0, 'plum', 'mand', 'ribc', 'stars')]
def flat(poly, m, loc, rot, d=.004): return prism(poly, d, m, loc, rot, bevel=.0012, seg=1)
def ngon(r, k, a0=0, inner=None): return [((r if i % 2 == 0 or inner is None else r*inner)*math.sin(a0+6.2832*i/k), (r if i % 2 == 0 or inner is None else r*inner)*math.cos(a0+6.2832*i/k)) for i in range(k)]
def motif(kind, s, m, loc, rot):
    if kind == 'dots': flat(ngon(s, 14), m, loc, rot)
    elif kind == 'stars': flat(ngon(s*1.25, 10, 0, .48), m, loc, rot)
    else:
        with G(loc, rot): [flat([(-s*.13, -s*1.1), (s*.13, -s*1.1), (s*.13, s*1.1), (-s*.13, s*1.1)], m, (0, 0, 0), (0, a, 0)) for a in (0, 60, 120)]
def paper(b, p, w, d, h, rnd, rg):
    """pattern of the wrapping paper as thin pieces on the sides"""
    kind = b[8]; m = {'red': p.ribc, 'cream': p.ribr, 'green': p.ribo, 'mand': p.ribc, 'blue': p.ribc, 'plum': p.ribo}[b[5]]; m = {4: p.ribg}.get(BOX.index(b), m)
    if rnd:
        r = w/2
        for k, z in enumerate((h*.22, h*.52, h*.80)):
            for i in range(11): a = 6.2832*(i+.5*(k % 2))/11; motif(kind, .021, m, ((r+.0005)*math.sin(a), -(r+.0005)*math.cos(a), z), (0, 0, math.degrees(a)))
        return
    for side in range(4):
        L, D = ((w, d) if side % 2 == 0 else (d, w))
        with G((0, 0, 0), (0, 0, 90*side)):
            y = -D/2-.0005
            if kind == 'stripes':
                n = round(L/.075); [box((L/n*.42, .004, h-.03), m, (-L/2+L/n*(i+.5), y, h/2), bevel=.001, seg=1) for i in range(n) if abs(-L/2+L/n*(i+.5)) > .045]
            elif kind == 'checks':
                [box((.014, .004, h-.02), m, (x, y, h/2), bevel=.001, seg=1) for x in np.arange(-L/2+.05, L/2-.02, .072) if abs(x) > .045]; [box((L-.02, .004, .014), m, (0, y-.0008, z), bevel=.001, seg=1) for z in np.arange(.05, h-.02, .072)]
            else:
                nx, nz = round(L/.105), max(2, round(h/.105))
                for i in range(nx):
                    for k in range(nz):
                        x = -L/2+L/nx*(i+.5)+(.25 if k % 2 else -.25)*L/nx*.8; z = h/nz*(k+.5)
                        if abs(x) > .062 and abs(x) < L/2-.03: motif(kind, .021, m, (x, y, z), (0, 0, 0))

def present(i, p):
    """three groups: box, paper and lid"""
    b = BOX[i]; w, d, h, hl, rnd, c1, c2, rb, kind = b; m1, m2, r = getattr(p, c1), getattr(p, c2), getattr(p, rb); rg = random.Random(i); t = .008; rw = .032
    with G((0, 0, 0)), using(isl=f'box{i}'):
        if rnd:
            R1 = w/2; lathe([(0, 0), (R1-.006, 0), (R1, .006), (R1, h-.003), (R1-.003, h), (R1-t, h), (R1-t-.002, h-.004)], m1, n=44, smooth=50); lathe([(R1-t-.002, h-.004), (R1-t-.002, .012), (0, .012)], p.inside, n=44, smooth=50)
            for a in range(4): q = [((R1+.0015)*math.sin(x), -(R1+.0015)*math.cos(x)) for x in np.linspace(-rw/R1, rw/R1, 7)]; ang = 90*a; o = grid_surface([[(x, y, z) for z in (.004, h*.5, h-.004)] for x, y in q], r, smooth=180); o.rotation_euler = (0, 0, math.radians(ang)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .004; s.offset = 0
        else:
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)): L = d if sx else w; box((t, L, h) if sx else (L-2*t+.002, t, h), m1, (sx*(w/2-t/2), sy*(d/2-t/2), h/2), bevel=.0035, seg=2, grain=2)
            box((w-.004, d-.004, t), m1, (0, 0, t/2), bevel=.002, seg=1)
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)): L = d if sx else w; box((.001, L-2*t, h-.012) if sx else (L-2*t, .001, h-.012), p.inside, (sx*(w/2-t-.0006), sy*(d/2-t-.0006), h/2+.003), bevel=0, seg=1)
            box((w-2*t, d-2*t, .001), p.inside, (0, 0, t+.001), bevel=0, seg=1)
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)): box((.004, 2*rw, h-.004) if sx else (2*rw, .004, h-.004), r, (sx*(w/2+.001), sy*(d/2+.001), h/2), bevel=.0015, seg=1)
        paper(b, p, w, d, h, rnd, rg)
    with G((0, 0, 0)), using(isl=f'paper{i}'):
        q = 2.0 if rnd else 5.0; edge = lambda a, k: (lambda c, s_: (abs(c)**q+abs(s_)**q)**(-1/q))(math.cos(a), math.sin(a))*k                 # white paper inside: two soft crumpled rings that look over the edge
        for k, (f, z1, n1, n2) in enumerate(((.90, .035, 5, 13), (.66, .060, 4, 11))):
            ph = rg.random()*6; rim = lambda a: z1+.022*math.sin(n1*a+ph)+.012*math.sin((n2-3)*a+2*ph); P = []
            for j in range(97):
                a = 6.2832*(j % 96)/96; r0 = edge(a, f); fold = .5+.5*math.sin(n2*a+ph+1.2*math.sin(3*a)); P.append([(math.cos(a)*(w/2-t)*(r0*(1+.10*v*v-.10*(1-v))-.16*fold*v**.7), math.sin(a)*(d/2-t)*(r0*(1+.10*v*v-.10*(1-v))-.16*fold*v**.7), h*.50+(h*.50+rim(a))*v) for v in (0, .3, .6, .85, 1)])
            o = grid_surface(P, p.tissue, smooth=180); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .003; s.offset = 0
        lathe([(0, h*.74), (min(w, d)*.30, h*.72), (min(w, d)*.42, h*.60)], p.tissue, n=30, smooth=180, wob=lambda a, z: 1+.10*math.sin(7*a)+.05*math.sin(12*a+1))
    with G((0, 0, h+.9)), using(isl=f'lid{i}'):
        g = .010; W, D = w+2*g, d+2*g
        if rnd: R2 = w/2+g; lathe([(R2-.007, .004), (R2-.004, 0), (R2, .004), (R2, hl-.012), (R2-.004, hl-.003), (R2-.012, hl), (0, hl)], m2, n=48, smooth=50); lathe([(0, hl-.012), (R2-.007, hl-.012), (R2-.007, .004)], p.inside, n=48, smooth=50)
        else:
            box((W, D, .010), m2, (0, 0, hl-.005), bevel=.0045, seg=2)
            for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)): L = D if sx else W; box((.007, L, hl) if sx else (L, .007, hl), m2, (sx*(W/2-.0035), sy*(D/2-.0035), hl/2), bevel=.0032, seg=2)
            box((W-.016, D-.016, .001), p.inside, (0, 0, hl-.0115), bevel=0, seg=1)
        for a in range(4):                                                                                           # ribbon over the lid, lying close to its edge
            L = (D if a % 2 == 0 else W)/2; e = .0025; P = [(0, 0, hl+e), (0, -(L-.012), hl+e), (0, -(L-.003), hl+e*.4-.001), (0, -(L+e), hl-.010), (0, -(L+e), .004)]
            rr = (lambda x: 0) if not rnd else (lambda x: L-math.sqrt(max(0, L*L-x*x))); o = grid_surface([[(x, y+rr(x) if j > 1 else y+(rr(x) if j == 1 else 0), z) for j, (_, y, z) in enumerate(P)] for x in np.linspace(-rw, rw, 7)], r, smooth=50); o.rotation_euler = (0, 0, math.radians(90*a)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .004; s.offset = 0
        with G((0, 0, hl), (0, 0, (-8, 12, 5, -14, 9, -6, 0, 14)[i])): topbow(r, w, i)

Z_ = Vector((0, 0, 1))
def ribbon(P, wd, m, across):
    """a band of cloth along P with rolled edges"""
    a = Vector(across); G_ = []
    for i, c in enumerate(P): w = wd(i/(len(P)-1)) if callable(wd) else wd; G_.append([Vector(c)+a*(w*u) for u in (-1, -.5, 0, .5, 1)])
    o = grid_surface(G_, m, smooth=180); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0055; s.offset = 0; b = o.modifiers.new('b', 'BEVEL'); b.width = .0018; b.segments = 1; return o
def topbow(m, w, i):
    """a full bow: six loops, a knot and two tails"""
    for k, (L, up, n) in enumerate(((.130, .075, 4), (.085, .100, 2))):
        for j in range(n):
            a = 6.2832*(j+.5*k+(.25 if n == 4 else 0))/n; d = Vector((math.cos(a), math.sin(a), 0)); s_ = Vector((-d.y, d.x, 0)); P = []
            for t in np.linspace(0, 1, 19): q = 6.2832*t; r = L*(.5-.5*math.cos(q)); z = up*(.55*math.sin(q)*(1+.0*t)*(.9 if t > .5 else 1.15)); P.append(d*(r*(.96 if t > .5 else 1)+.004)+Z_*(max(.004, .010+z*(1 if t < .5 else .20)+r*.62*(.85 if k else .32))))
            ribbon(P, lambda t: .020+.013*math.sin(math.pi*t), m, s_)
    ball(.022, m, (0, 0, .034), (1.05, 1.05, .95), 14)
    for sg in (-1, 1): a = math.radians(-90+sg*32); d = Vector((math.cos(a), math.sin(a), 0)); s_ = Vector((-d.y, d.x, 0)); ribbon([d*(w*.43*t)+Z_*(.012+.014*math.sin(t*7+sg)*(1-t)+.002)+s_*(.012*math.sin(5*t)) for t in np.linspace(0, 1, 14)], lambda t: .021+.003*t, m, s_)

def fbow(m, loc=(0, 0, 0), s=1.0, rot=(0, 0, 0)):
    """the bow of a thing that is seen from near: rolled loops, a knot, two tails with a cut"""
    with G(loc, rot, s):
        for sg in (-1, 1):
            P = [(sg*(.015+.165*(.5-.5*math.cos(6.2832*t))), -.020*math.sin(6.2832*t), .125*math.sin(6.2832*t)*(1-.12*math.cos(6.2832*t))+.030*(.5-.5*math.cos(6.2832*t))) for t in np.linspace(0, 1, 27)]; ribbon(P, lambda t: .034+.026*math.sin(math.pi*t)**.8, m, (0, 1, 0))
            P = [Vector((sg*(.012+.150*t+.018*math.sin(5*t)), -.030-.022*math.sin(5.5*t), -.01-.315*t)) for t in np.linspace(0, 1, 16)]; a = [Vector((1, .25*math.sin(4*t), .40*sg)).normalized() for t in np.linspace(0, 1, 16)]; W = [.030+.026*t for t in np.linspace(0, 1, 16)]
            o = grid_surface([[c+q*(w*u)-Z_*(.032*abs(u) if i == 15 else 0) for u in (-1, -.5, 0, .5, 1)] for i, (c, q, w) in enumerate(zip(P, a, W))], m, smooth=180); k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = .009; k.offset = 0; k = o.modifiers.new('b', 'BEVEL'); k.width = .003; k.segments = 1
        ball(.046, m, (0, -.022, 0), (.95, .85, 1.12), 18)

# ---------- the eight things ----------
def bevstar(r, t, m, inner=.54, bev=.05, puff=.10, k=5):
    """a plump star: a flat star blown up like a cushion"""
    N = 2*k; rim = []
    for i in range(N):                                                                                               # round points, soft inner corners
        a = math.pi/2+math.pi*i/k; q = r if i % 2 == 0 else r*inner; rim.append(Vector((q*math.cos(a), 0, q*math.sin(a))))
    pts = []
    for i in range(N):
        a, b, c = rim[i-1], rim[i], rim[(i+1) % N]; e = .30 if i % 2 == 0 else .22; p0, p1 = b.lerp(a, e), b.lerp(c, e); pts += [((1-u)**2)*p0+2*u*(1-u)*b+u*u*p1 for u in np.linspace(0, 1, 6)]
    rings = [(0, 1), (.35, .97), (.62, .85), (.82, .62), (.94, .34), (1, 0)]; P = [[p*max(.0005, s)+Vector((0, y*t, 0)) for s, y in [(s_, -z_*(1+puff*(1-s_))) for s_, z_ in rings]+[(s_, z_*(1+puff*(1-s_))) for s_, z_ in rings[-2::-1]]] for p in pts]
    o = grid_surface(P, m, cu=True, smooth=180); return pts

def t_star(p):
    g = M('#a8620c', '#e39a26', 'clay', 1, gloss=.92, emit=.08, col='#ffcf7a'); pale = M('#dc9a34', '#ffd479', 'clay', 1, gloss=.8, emit=.30, col='#ffe0a0'); bevstar(.54, .115, g, .56);
    for sy in (-1, 1):
        with G((0, sy*.062, 0)): bevstar(.33, .085, pale, .56)
        for i in range(5):
            a = math.pi/2+6.2832*i/5; [ball(q, pale, (r*math.cos(a), sy*y, r*math.sin(a)), n=10) for r, q, y in ((.415, .020, .050), (.345, .015, .082))]; b = a+math.pi/5; ball(.017, pale, (.275*math.cos(b), sy*.075, .275*math.sin(b)), n=10)
def t_lights(p):
    """a string of big lamps wound like round a little tree, so it looks good from every side"""
    cord = M('#23503d', '#41806a', 'clay', 2, gloss=.3); cols = [('#d8323a', '#ff7a6a', 2.0), ('#eea12c', '#ffd070', 1.9), ('#2f9a60', '#7fe0a0', 1.6), ('#3f78c4', '#8ec4ff', 1.6), ('#e8702a', '#ffb060', 1.9)]; mm = [M(a, b, 'clay', 1, gloss=.8, emit=e*.42, col=a) for a, b, e in cols]; sock = M('#2a2f34', '#4c545a', 'clay', 1, gloss=.4)
    T = 2.75; N = 150; P = []
    for i in range(N): t = i/(N-1); a = 6.2832*T*t+.4; r = .40*(1-t)**.85+.055; P.append(Vector((r*math.cos(a), r*math.sin(a), -.44+.86*t+.022*math.sin(a*4.5))))
    P = [P[0]+Vector((.10, -.10, -.02)), P[0]+Vector((.05, -.05, 0))]+P; tube(P, .013, cord, 7); q = P[0]; tube([q, q+Vector((.05, -.045, -.01))], .024, sock, 8); [tube([q+Vector((.05, -.045, -.01))+Vector((s*.010, s*.010, 0)), q+Vector((.085, -.077, -.012))+Vector((s*.010, s*.010, 0))], .004, p.gold, 5) for s in (-1, 1)]
    n = 15
    for i in range(n):
        u = 1-(1-(i+.5)/n)**.80; c, t = at(P[2:], min(.985, u)); o = Vector((c.x, c.y, 0)).normalized(); k = 1-.28*(i/n); d = (o*.62+Z_*(-.72)).normalized()
        with G(tuple(c)) as g:
            g.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); g.scale = (k, k, k); lathe([(0, -.012), (.022, -.010), (.026, .004), (.026, .044), (.021, .052), (0, .052)], sock, n=14); w_ = town_where((0, 0, .118)); LAMPS_.append((w_.x, w_.y, w_.z, i % 5, .05*k)); lathe([(.019, .046), (.030, .062), (.043, .088), (.047, .112), (.040, .144), (.024, .172), (.010, .186), (0, .190)], mm[i % 5], n=18, smooth=180)
    with G((0, 0, .44), (0, 0, 0)): fbow(p.ribr, (0, -.05, .015), .50)
def t_bauble(p):
    glass = M('#9e1b2a', '#cf3a46', 'clay', 1, gloss=1.0); w = M('#efe4cc', '#fffaf0', 'clay', 1, gloss=.6); r = .405; z = -.075
    lathe([(r*math.sin(math.pi*i/36)*(0 < i < 36), z-r*math.cos(math.pi*i/36)) for i in range(37)], glass, n=60, smooth=180); lathe([(0, r+z-.018), (.075, r+z-.022), (.098, r+z-.012), (.092, r+z+.012), (.088, r+z+.055), (.070, r+z+.066), (0, r+z+.068)], p.gold, n=40, wob=lambda a, zz: 1+.03*math.cos(12*a)); torus(.040, .0085, p.gold, (0, 0, r+z+.098), (90, 0, 20), 26, 8)
    for h, q in ((.115, .012), (-.115, .012), (.150, .005), (-.150, .005)): rr = math.sqrt(r*r-h*h); torus(rr+.001, q, p.gold, (0, 0, z+h), n=64, m=7)
    for i in range(8):                                                                                               # white snowflakes in the band
        a = 6.2832*i/8; c = Vector((math.sin(a), -math.cos(a), 0))
        with G(tuple(c*(r+.001)+Z_*z), (0, 0, math.degrees(a))):
            for k in range(3):
                with G((0, 0, 0), (0, 60*k, 0)): tube([(0, .008-.0, -.070), (0, -.004, 0), (0, .008, .070)], .0072, w, 6); [tube([(0, .001, s*.034), (sg*.024, .004, s*.056)], .0055, w, 5) for s in (-1, 1) for sg in (-1, 1)]
    for h, n, q in ((.205, 16, .013), (-.205, 16, .013), (.275, 12, .010), (-.275, 12, .010)): rr = math.sqrt(r*r-h*h); [ball(q, w, (rr*math.cos(6.2832*i/n), rr*math.sin(6.2832*i/n), z+h), n=8) for i in range(n)]
    tube([(.030*math.cos(a)*1.0, .014*math.sin(a), r+z+.125+.042*math.sin(a)*1.6) for a in np.linspace(0, 6.2832, 22)], .0085, p.ribc, 6, caps=False); fbow(p.ribc, (0, -.022, r+z+.115), .62)
def t_stocking(p):
    red = M('#93222e', '#cf4a54', 'knit', 3.0, sheen=.5); white = M('#ddd0b6', '#fffaf0', 'knit', 3.2, sheen=.5); green = M('#24593f', '#4f9270', 'knit', 3.0, sheen=.5); fur = M('#e6dcc8', '#fffdf6', 'felt', 3, sheen=1.0)
    def ring_(c, a, r, k=26, fl=.70): ux, uz = math.cos(a), math.sin(a); return [(c[0]+r*math.cos(t)*ux, r*fl*math.sin(t), c[1]+r*math.cos(t)*uz) for t in [6.2832*j/k for j in range(k)]]
    C = [(-.05, .30), (-.05, .18), (-.05, .06), (-.048, -.06), (-.035, -.17), (.005, -.27), (.08, -.335), (.17, -.36), (.255, -.365), (.32, -.362), (.36, -.358)]; RR = [.148, .150, .152, .156, .166, .172, .158, .142, .128, .098, .040]; A = [0, 0, 0, .04, .22, .62, 1.10, 1.42, 1.55, 1.57, 1.57]
    P = [ring_(c, a, r) for c, r, a in zip(C, RR, A)]; Q = []
    for i in range(len(P)-1):                                                                                        # finer along the leg
        for t in (0, .34, .67): Q.append([tuple(Vector(P[i][j]).lerp(Vector(P[i+1][j]), t)) for j in range(26)])
    Q.append(P[-1]); Q.append([tuple(sum((Vector(v) for v in P[-1]), Vector())/26+Vector((.016, 0, 0)))]*26); grid_surface(Q[:26], red, False, True, smooth=180, su=1.0); grid_surface(Q[25:], green, False, True, smooth=180)
    heel = [[tuple(Vector(v)+(Vector(v)-Vector((c[0], 0, c[1]))).normalized()*.004) for v in q] for q, c in ((Q[k], (C[k//3][0]+(C[k//3+1][0]-C[k//3][0])*(k % 3)/3, C[k//3][1]+(C[k//3+1][1]-C[k//3][1])*(k % 3)/3)) for k in range(11, 20))]; grid_surface([[r_[j % 26] for j in range(8, 19)] for r_ in heel], green, smooth=180)
    for zz, h in ((.115, .030), (.03, .030)): grid_surface([ring_((-.05, zz+h*s), 0, .1555+.004*math.sin(math.pi*(s+.5))) for s in (-.5, -.25, 0, .25, .5)], white, False, True, smooth=180)
    rg = random.Random(3); torus(.150, .050, fur, (-.05, 0, .325), n=44, m=12, sc=(1, .72, 1.15)); torus(.140, .044, fur, (-.05, 0, .365), n=44, m=12, sc=(1, .72, 1.1))
    for i in range(80): a = rg.uniform(0, 6.28); b = rg.uniform(-.7, .9); q = Vector(((.150+.042*math.cos(b))*math.cos(a), (.150+.042*math.cos(b))*math.sin(a)*.72, .345+.062*math.sin(b))); ball(rg.uniform(.017, .026), fur, (q.x-.05, q.y, q.z), n=7)
    tube([(-.195+.026*math.cos(a)-.012, 0, .435+.055*math.sin(a)) for a in np.linspace(0, 6.2832, 20)], .011, p.ribr, 7, caps=False)
    candy(.36, .021, (M('#a3202c', '#cf4650', 'clay', 1, gloss=.8), M('#efe6d4', '#fffaf0', 'clay', 1, gloss=.8)), (-.075, -.005, .27), (0, -14, 180)); c2 = M('#a3202c', '#cf4650', 'clay', 1, gloss=.8)
    with G((.030, 0, .415), (0, 12, 8)): box((.105, .095, .13), p.green, (0, 0, 0), bevel=.010); box((.024, .099, .134), p.gold, (0, 0, 0), bevel=.003, seg=1); box((.109, .024, .134), p.gold, (0, 0, 0), bevel=.003, seg=1); fbow(p.gold, (0, .006, .072), .30)
def t_flake(p):
    ice = M('#9cc3dd', '#e8f6ff', 'clay', 1, gloss=.95, emit=.10, col='#bfe0ff'); pale = M('#cfe4f2', '#ffffff', 'clay', 1, gloss=.8, emit=.16, col='#d8ecff')
    def bar(a, b, w, t, m): a, b = Vector(a), Vector(b); d = b-a; ang = math.degrees(math.atan2(d.x, d.z)); L = d.length; prism([(-w, 0), (w, 0), (w, L-w*1.1), (0, L), (-w, L-w*1.1)], t, m, (a.x, -t/2, a.z), (0, ang, 0), bevel=min(w, t)*.42, seg=3)
    for k in range(6):
        with G((0, 0, 0), (0, 60*k, 0)):
            bar((0, 0, .0), (0, 0, .50), .030, .082, ice)
            for s in (-1, 1): bar((0, 0, .225), (s*.128, 0, .325), .020, .062, ice); bar((0, 0, .345), (s*.088, 0, .420), .017, .054, ice); bar((0, 0, .11), (s*.062, 0, .160), .016, .058, ice)
            for sy in (-1, 1): ball(.018, pale, (0, sy*.040, .225), n=10); ball(.014, pale, (0, sy*.040, .345), n=10)
            ball(.026, pale, (0, 0, .515), n=12)
    for sy in (-1, 1): prism(ngon(.108, 6), .030, pale, (0, sy*.044-.015, 0), bevel=.010, seg=2); prism(ngon(.062, 6, .5236), .026, ice, (0, sy*.062-.013, 0), bevel=.008, seg=2)
def t_sleigh(p):
    """Santa's sleigh: a curved red body, golden edges, runners, a sack with presents; x = the way it goes"""
    red = M('#8f1f2c', '#c23e49', 'clay', 1, gloss=.75); gold = p.gold; oak = M('#7d4f30', '#b8834f', 'wood', 1.6, gloss=.3); seat = M('#24593f', '#4f9270', 'knit', 3, sheen=.5); w = .175
    top = [(-.40, .235), (-.385, .150), (-.33, .075), (-.22, .020), (-.08, .000), (.06, .010), (.17, .050), (.255, .130), (.315, .235), (.375, .285), (.425, .270), (.430, .225)]; bot = [(-.445, .240), (-.435, .10), (-.365, -.045), (-.22, -.125), (-.05, -.145), (.12, -.140), (.255, -.095), (.345, .010), (.385, .130), (.405, .190), (.420, .215), (.432, .222)]
    def curve_(K, n=40):
        K = [Vector((x, 0, z)) for x, z in K]; K = [K[0]*2-K[1]]+K+[K[-1]*2-K[-2]]; o = []
        for i in range(1, len(K)-2):
            for j in range(6): t = j/6; a, b, c, d = K[i-1:i+3]; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        o.append(K[-2]); return [at(o, i/(n-1))[0] for i in range(n)]
    T, B = curve_(top), curve_(bot); bulge = lambda t, s: w*(1+.10*math.sin(math.pi*s))*(1-.10*abs(2*t-1)**3)
    for sy in (-1, 1):                                                                                               # sides, a little round
        o = grid_surface([[a.lerp(b, s)+Vector((0, sy*bulge(i/39, s), 0)) for s in np.linspace(0, 1, 6)] for i, (a, b) in enumerate(zip(T, B))], red, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .022; md.offset = 0
        tube([a+Vector((0, sy*w, .004)) for i, a in enumerate(T)], .0165, gold, 8); tube([b+Vector((0, sy*bulge(i/39, 1), 0)) for i, b in enumerate(B)], .011, gold, 7)
        for x, z, s in ((-.20, -.055, 1), (.10, -.065, 1)):                                                             # golden curls
            tube([(x+s*(.012+.052*t)*math.cos(7.2*t), sy*(w*1.12+.006), z+(.012+.045*t)*math.sin(7.2*t)) for t in np.linspace(0, 1, 26)], .0072, gold, 6)
        with G((-.05, sy*(w*1.12+.004), -.055)): bevstar(.042, .012, gold, .5)
        run = [(-.47, -.345), (-.44, -.385), (-.36, -.400), (-.10, -.402), (.20, -.400), (.36, -.380), (.455, -.315), (.490, -.215), (.455, -.135), (.395, -.140), (.385, -.195), (.420, -.215)]; tube([v+Vector((0, sy*w*.93, 0)) for v in curve_(run, 56)], .0165, gold, 8, flat=1.0)
        for x in (-.27, .0, .22): tube([(x, sy*w*.93, -.395), (x-.01, sy*w*1.02, -.27), (x, sy*w*.80, -.125)], .0145, oak, 7);
        tube([(-.33, sy*w*.93, -.27), (.30, sy*w*.93, -.27)], .012, oak, 7)
    [tube([(x, -w*.93, -.275), (x, w*.93, -.275)], .013, oak, 7) for x in (-.27, 0, .22)]
    o = grid_surface([[b.lerp(a, .10)+Vector((0, w*s, 0)) for s in np.linspace(-1, 1, 7)] for a, b in zip(T, B)], red, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .020; md.offset = 0; o['sheet'] = 0
    soft((.26, w*1.9, .085), seat, (-.24, 0, .045), (0, 14, 0), k=3.6, puff=.25, n=7); soft((.20, w*1.9, .07), seat, (-.375, 0, .165), (0, 74, 0), k=3.6, puff=.25, n=7)
    sack = M('#7a4a2c', '#b98452', 'knit', 2.4, sheen=.4); lathe([(0, -.145), (.10, -.142), (.145, -.09), (.155, -.01), (.140, .09), (.095, .165), (.060, .195), (.078, .225), (.105, .262), (.085, .262), (.050, .225), (0, .21)], sack, (.085, 0, .085), n=30, smooth=180, wob=lambda a, z: 1+.035*math.sin(5*a+z*9)+.02*math.sin(9*a)); torus(.066, .013, p.ribr, (.085, 0, .282), n=26, m=7)
    for x, y, z, s, m, r, rz in ((.045, -.03, .345, .085, p.green, p.gold, 20), (.130, .035, .350, .080, p.cream, p.ribr, -25), (.115, -.055, .335, .062, p.mand, p.ribc, 40)):
        with G((x, y, z), (6, 8, rz)): box((s, s, s), m, bevel=.007); box((s*.24, s*1.03, s*1.03), r, bevel=.002, seg=1); box((s*1.03, s*.24, s*1.03), r, bevel=.002, seg=1); fbow(r, (0, .004, s*.56), .22)
    ball(.030, gold, (.425, 0, .247), n=14); tube([(.425, -w*.95, .250), (.425, w*.95, .250)], .013, gold, 7)
def rocket(p, m1, m2, m3, h=.62, r=.074):
    """a paper rocket with a pointed cap on a stick"""
    n = 5; hh = h*.56
    for s in range(6):                                                                                               # stripes that wind round it
        m = m1 if s % 2 == 0 else m2; V = []
        for i in range(26): t = i/25; V.append([(r*math.cos(a), r*math.sin(a), hh*t) for a in [6.2832*(s+j/5)/6+t*3.0 for j in range(6)]])
        o = grid_surface(V, m, smooth=180); c = 6.2832*(s+.5)/6+1.5; o['look'] = (math.cos(c), math.sin(c), 0)
    lathe([(0, 0), (r*.98, 0), (r, .008)], m2, n=30); torus(r+.001, .009, p.gold, (0, 0, .012), n=34, m=7); torus(r+.001, .009, p.gold, (0, 0, hh-.004), n=34, m=7)
    lathe([(r*1.32, hh-.004), (r*1.34, hh+.004), (r*.92, hh+.075), (r*.42, hh+.160), (.010, hh+.235), (0, hh+.240)], m3, n=34, smooth=50); lathe([(0, hh-.002), (r*1.32, hh-.004)], m3, n=34); ball(.019, p.gold, (0, 0, hh+.243), n=12)
    for k in range(3):
        with G((0, 0, .02), (0, 0, 120*k+30)): prism([(r*.98, 0), (r*1.95, -.055), (r*1.95, .035), (r*.98, .125)], .014, m3, (0, -.007, 0), bevel=.005)
    tube([(r*.55, 0, .10), (r*.55, 0, -.40)], .0125, M('#a9713f', '#d9a468', 'wood', 1.6, gloss=.2), 7); tube([(0, 0, .0), (-.012, .01, -.035), (.006, .0, -.065), (-.008, 0, -.09)], .0065, M('#d9cdb4', '#fff8ea', 'knit', 4), 6)
def t_fireworks(p):
    red = M('#a3202c', '#cf4650', 'card', 2, gloss=.35); cr = M('#eadfc8', '#fffaf0', 'card', 2, gloss=.3); gr = M('#27694b', '#4c9a72', 'card', 2, gloss=.35); mn_ = M('#d0742c', '#f3a65c', 'card', 2, gloss=.35); bl = M('#3d6f96', '#74a8cc', 'card', 2, gloss=.35)
    for x, y, z, ry, rz, k, (a, b, c) in ((0, -.02, .02, 0, 0, 1.0, (red, cr, red)), (-.150, .03, -.045, -13, 40, .84, (gr, cr, mn_)), (.150, .03, -.045, 13, 80, .84, (bl, cr, gr))):
        with G((x, y, z), (0, ry, 0), k):
            with G((0, 0, 0), (0, 0, rz)): rocket(p, a, b, c)
    with G((0, -.065, -.215)): fbow(p.ribr, (0, -.02, 0), .72)
    torus(.052, .015, p.ribr, (0, 0, -.215), n=26, m=7, sc=(1.35, 1.1, 1))
ITEMS = dict(star=t_star, lights=t_lights, bauble=t_bauble, stocking=t_stocking, flake=t_flake, sleigh=t_sleigh, fireworks=t_fireworks)                       # the snowman comes from kids.py

def build(only=None):
    """everything stands in a row, far enough not to darken its neighbour"""
    reset(); LAMPS_.clear(); p = pal()
    for i in range(len(BOX)):
        if only is None or f'box{i}' in only:
            with G((i*2.5, 0, 0)): present(i, p)
    for k, (n, f) in enumerate(ITEMS.items()):
        if only is None or n in only:
            with G((k*2.5, 5, 0)), using(isl=n): f(p)
    return p
ORG = {**{f'{n}{i}': (i*2.5, 0, 0) for i in range(8) for n in ('box', 'paper')}, **{f'lid{i}': (i*2.5, 0, BOX[i][2]+.9) for i in range(8)}, **{n: (k*2.5, 5, 0) for k, n in enumerate(ITEMS)}}

def make(path):
    """presents and what is in them"""
    build(); shade(path, ORG, lambda: dict(box=np.array([b[:5] for b in BOX], 'f4'), lamps=np.array(LAMPS_, 'f4')-np.array([*ORG['lights'], 0, 0], 'f4')))
def shade(path, ORG, more, fine=False):
    """points of every part and its soft shade. fine: points are added where both ends of a side are hidden inside something, or the shade would run over the whole side"""
    d, info = collect('V'); names = [x[1] for x in info]; out = dict(mats=np.array([[*m['a'], m['kind'], *m['b'], m['gloss'], m['sheen'], m['emit'], 0, 0] for m in MATS], 'f4')); nm = np.array(names)[d['obj']]; out.update(more() if callable(more) else more)
    if fine:
        import types; old = sys.argv; sys.argv = ['bake.py', 'geo', 'kit', '.']; import bake; sys.argv = old; k = 5.0; u, inv = bake.weld((d['co'], 2e4), (d['no'], 60), (d['uv'], 500), (d['mat'], 1), (d['tint'], 100)); g = {f'V_{q}': d[q][u] for q in ('co', 'no', 'uv', 'mat', 'tint')}; g['V_co'] = g['V_co']*k; g['V_idx'] = bake.whole(inv); g['S_co'] = np.array([(0, 0, -99), (1, 0, -99), (0, 1, -99)], 'f4'); g['S_idx'] = np.arange(3); bake.finer(g); t = g['V_idx']; d = {q: g[f'V_{q}'][t] for q in ('co', 'no', 'uv', 'mat', 'tint')}; d['co'] = d['co']/k; C = np.array(list(ORG.values())); nm = np.array(list(ORG))[np.argmin(((d['co'].reshape(-1, 3, 3).mean(1)[:, None, :2]-C[None, :, :2])**2).sum(2), 1)].repeat(3)
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH': bpy.data.objects.remove(o)
    world('#ffffff', 1); wm = bpy.data.materials.new('w'); wm.use_nodes = True; wm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.35, .35, .35, 1); cycles(96, 4); ob = {}
    for n in ORG:
        s = nm == n; keys = np.concatenate([np.round(d['co'][s]*2e4), np.round(d['no'][s]*60), np.round(d['uv'][s]*500), d['mat'][s][:, None], np.round(d['tint'][s]*100)[:, None]], 1).astype('i8'); _, i, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); t = inv.ravel().reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        q = {k: d[k][s][i] for k in ('co', 'no', 'uv', 'mat', 'tint')}; me = bpy.data.meshes.new(n); me.from_pydata(q['co'].tolist(), [], t.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); me.materials.append(wm); me.update(); me.normals_split_custom_set_from_vertices(q['no'].tolist()); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); ob[n] = (o, q, t)
    sc = bpy.context.scene; sc.render.bake.use_clear = False; sc.cycles.bake_type = 'AO'
    for n, (o, q, t) in ob.items():
        a = o.data.color_attributes.new(name='c', type='FLOAT_COLOR', domain='POINT'); o.data.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); v = np.empty(len(q['co'])*4, 'f4'); a.data.foreach_get('color', v); ao = v.reshape(-1, 4)[:, 0]
        # points inside another piece have no light: they take the light of their neighbours
        _, w = np.unique(np.round(q['co']*2e3).astype('i8'), axis=0, return_inverse=True); dark = ao < .02; e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]])
        for _ in range(8):
            z = e[dark[e[:, 0]] & ~dark[e[:, 1]]]
            if not len(z): break
            c = np.bincount(z[:, 0], minlength=len(ao)); s_ = np.bincount(z[:, 0], ao[z[:, 1]], len(ao)); m = c > 0; ao[m] = s_[m]/c[m]; dark &= ~m
        out.update({f'{n}_co': (q['co']-np.array(ORG[n])).astype('f4'), f'{n}_no': q['no'], f'{n}_uv': q['uv'], f'{n}_mat': q['mat'], f'{n}_tint': q['tint'], f'{n}_ao': ao, f'{n}_f': t.astype('i4')}); print(n, len(ao), 'points', len(t), 'triangles', 'shade', round(float(ao.mean()), 2), flush=True)
    np.savez(path, **out)

if __name__ == '__main__':
    if sys.argv[1] == 'make': make(sys.argv[2]); sys.exit()
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else [f'box{i}' for i in range(8)]+list(ITEMS); build(set(names)); world('#5a6fa8', .5); area((-6, -9, 8), (8, 2, 0), (3, 3), 2600, '#ffe6c6'); area((12, 14, 6), (8, 2, 0), (5, 5), 1500, '#9cb8ff'); fl = box((60, 30, .1), M('#6b4a34', '#8a6446', 'wood', .5), (8, 3, -1.2))
    for n in names:
        o = ORG[n]; big = n[:3] != 'box'; a = area((o[0]-2.2, o[1]-3.5, 3.2), (o[0], o[1], .2), (1.2, 1.2), 90, '#ffe6c6'); shot(f'{sys.argv[2]}_{n}.png', (o[0], o[1], 0 if big else .55), 18, 10 if big else 22, 2.9 if big else 4.6, samples=int(os.environ.get('SPP', 24)), res=(420, 420)); bpy.data.objects.remove(a)
