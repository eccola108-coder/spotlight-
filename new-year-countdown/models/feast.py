"""Task 7: the festive kitchen, cut open like a doll's house. python feast.py preview <out> [views] | import build() from bake.py
The food on the shelf and on the table and the two children are not here: the page puts them in."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import santahouse as sh                                        # the same plot: snow, size of the room, roof
from santahouse import *
from santahouse import snowy, relief, snow_relief, ground, small_gift, jug, gz

KEY, KEYAT = (-3.4, -12.5, 7.0), (0, -.8, 1.7)                 # the main light, also in the page
WX0, WX1, WZ0, WZ1 = 3.32, 4.08, 1.50, 2.70                    # window
PX = 2.06                                                      # the white posts of the back wall
SHX, SHZ, SHY = 1.95, 1.92, -.46                               # the shelf: half its length, top, front edge
SHELF = [-1.61, -1.15, -.69, -.23, .23, .69, 1.15, 1.61]       # eight places on it
TX, TY0, TY1, TZ = 1.22, -1.05, -2.02, .58                     # the table with its cloth
SX, SY0, SY1, SZ = 1.16, -1.08, -1.50, .78                     # the step on its back half
ROW = (-.87, -.29, .29, .87); BACKY, FRONTY = -1.29, -1.77     # places on the table
COOK, DRESS, FIR = (-3.0, -.40), (2.64, -.24), (3.72, -1.02)

def shell(p, m):
    """checked floor, plaster walls with painted panels and a band of tiles, white posts and beams, red boards outside, the half roof"""
    b = dict(seg=1); nx, ny = 20, 7; dx, dy = 2*X/nx, -Y0/ny
    with using(grp='S', isl='floor', cull='-z', w=1.05):
        for i in range(nx):
            for j in range(ny): o = box((dx-.007, dy-.007, .1), m.check[(i+j) % 2], (-X+(i+.5)*dx, Y0+(j+.5)*dy, -.05), bevel=0, grain=0, **b); o['tint'] = R.uniform(.94, 1.05)
    with using(grp='S', w=.10, cull='-z'): box((2*X+.2, -Y0+.1, .24), m.grout, (0, Y0/2, -.128), bevel=0)                 # under the tiles
    with using(grp='S', w=.55): box((2*X+2*TH, .16, .26), p.oak, (0, Y0-.07, -.125), bevel=.035, grain=0)
    r = .30
    with using(grp='S', isl='back', w=.95, cull='+y'):                                                                # plaster in one piece, a hole for the window
        for x0, x1, z0, z1 in ((-X, WX0-.02, 1.14, H), (WX1+.02, X, 1.14, H), (WX0-.02, WX1+.02, 1.14, WZ0), (WX0-.02, WX1+.02, WZ1, H)): box((x1-x0, .06, z1-z0), m.wall, ((x0+x1)/2, .03, (z0+z1)/2), bevel=0, grain=0)
    for i in range(14):
        z = -.3+(i+.5)*r; parts = [(-X-TH, WX0-.02), (WX1+.02, X+TH)] if WZ0-.01 < z < WZ1+.01 else [(-X-TH, X+TH)]
        for a, c in parts: o = box((c-a, TH-.05, r), m.out, ((a+c)/2, .05+(TH-.05)/2, z), bevel=.022, grain=0, **b); o['tint'] = R.uniform(.94, 1.05)
        y0 = Y0-.02 if z < 2.7 else -2.86+(z-2.85)/.3*.37                                                         # the side walls go down in steps to the front
        for s in (-1, 1):
            o = box((TH-.05, -y0+.06, r), m.out, (s*(X+.05+(TH-.05)/2), y0/2+.03, z), bevel=.022, grain=1, **b); o['tint'] = R.uniform(.94, 1.05)
            if z > 1.2:
                with using(grp='S', isl='sideL' if s < 0 else 'sideR', w=.62, cull='-x' if s < 0 else '+x'): box((.06, -y0-.01, r+(.06 if z < 1.4 else 0)), m.wall, (s*(X+.03), (y0+.01)/2, z-(.03 if z < 1.4 else 0)), bevel=0, grain=1)
            if z > 2.4 and z < 3.7: y1 = (-2.86+(z+.3-2.85)/.3*.37); snowcap((s*(X+TH/2), y0+.02, z+r/2), (s*(X+TH/2), y1+.02, z+r/2), TH+.02, .085, p.snow, over=.03, n=6, m=7, seed=i+s, drip=.06)
    # painted panels below, a band of tiles on them
    n = 13; w = 2*X/n
    with using(grp='S', isl='wains', w=.8, cull='+y'):
        box((2*X, .06, 1.14), m.blue1, (0, .03, .57), bevel=0, grain=2)
        for i in range(n): box((w-.13, .035, .60), m.blue2, (-X+(i+.5)*w, -.012, .515), bevel=.016, grain=2, **b)
        for i in range(44): o = box((.192, .030, .192), m.tile[(i % 2)*(1+(i//2) % 2)], (-X+(i+.5)*.2, -.010, .985), bevel=.010, **b); o['tint'] = R.uniform(.95, 1.04)
    for s in (-1, 1):
        with using(grp='S', isl='wL' if s < 0 else 'wR', w=.6, cull='-x' if s < 0 else '+x'):
            box((.06, -Y0, 1.14), m.blue1, (s*(X+.03), Y0/2, .57), bevel=0, grain=2); [box((.035, .51, .60), m.blue2, (s*(X-.012), -(i+.5)*.64, .515), bevel=.016, grain=2, **b) for i in range(5)]
            [box((.030, .192, .192), m.tile[(i % 2)*(1+(i//2) % 2)], (s*(X-.010), -(i+.5)*.2, .985), bevel=0, **b) for i in range(16)]
    with using(grp='S', w=.6, cull='+y'):
        box((2*X, .11, .08), m.trim, (0, -.045, 1.135), bevel=.022, grain=0, **b); box((2*X, .08, .15), m.trim, (0, -.03, .075), bevel=.025, grain=0, **b)
        for s in (-1, 1):
            box((.11, -Y0, .08), m.trim, (s*(X-.045), Y0/2, 1.135), bevel=.022, grain=1, **b); box((.08, -Y0, .15), m.trim, (s*(X-.03), Y0/2, .075), bevel=.025, grain=1, **b)
            box((TH+.08, .15, 2.76), m.trim, (s*(X+TH/2), Y0-.05, 1.32), bevel=.035, grain=2)                          # posts of the open front
            box((.13, .10, H-1.17), m.trim, (s*PX, -.04, (H+1.17)/2), bevel=.025, grain=2, **b); box((.14, .13, H-1.17), m.trim, (s*(X-.05), -.055, (H+1.17)/2), bevel=.03, grain=2, **b)
    # ceiling with beams
    with using(grp='S', isl='ceil', w=.5, cull='+z'): box((2*X+.02, -CUT, .08), m.wall, (0, CUT/2, H+.03), bevel=0, grain=0)
    box((2*(X+TH), TH-CUT, .10), m.dark, (0, (TH+CUT)/2, H+.09), bevel=.004, **b)
    for x in (-3.2, -PX, 0, PX, 3.2): box((.16, -CUT-.04, .17), m.trim, (x, CUT/2, H-.09), bevel=.03, grain=1, **b)
    for s in (-1, 1): prism([(0, 0), (.10, 0), (.46, .40), (.46, .50), (.34, .50), (0, .14)], .10, m.trim, (s*PX+.05, -.06, H-.66), (0, 0, -90), bevel=.02, seg=1)
    with using(grp='S', w=.6): box((2*(X+TH)+.10, .20, .26), m.trim, (0, CUT, H+.02), bevel=.045, grain=0)
    # attic: closed, red boards to the front, the roof falls to the back
    z0 = H+.10; prism([(CUT+.09, z0), (TH, z0), (CUT+.09, RZ)], 2*(X+TH)-.02, m.out, (X+TH-.01, 0, 0), (0, 0, 90), bevel=.01, seg=1)
    with using(grp='S', w=.10): box((2*(X+TH)-.02, .06, RZ-z0), m.dark, (0, CUT+.07, (RZ+z0)/2), bevel=0)
    with using(grp='S', w=.42, cull='+y'):
        for i in range(4): h = (RZ-z0-.02)/4; o = box((2*(X+TH), .07, h*.975), m.out, (0, CUT+.02, z0+(i+.5)*h), bevel=.018, grain=0, **b); o['tint'] = R.uniform(.95, 1.05)
    for x in (-4.5, -3.0, -1.5, 1.5, 3.0, 4.5): box((.14, .06, RZ-z0), m.trim, (x, CUT-.045, (RZ+z0)/2), bevel=.02, grain=2, **b)
    roof_side(p, m.roof, 2*(X+TH)+.44, TH, H+.10, CUT-.06, RZ+.05, .36, 3, snow=.30, n_=7); box((2*(X+TH)+.44, .10, .15), m.trim, (0, CUT-.13, RZ-.025), bevel=.03, grain=0, **b)
    o = snowcap((-X-TH-.20, CUT-.01, RZ+.09), (X+TH+.20, CUT-.01, RZ+.09), .46, .42, p.snow, over=.05, n=34, m=9, seed=4, drip=.13)
    for v in o.data.vertices: q = max(0, v.co.y-CUT); v.co.y += .5*q; v.co.z += .5*q                                      # its back lies on the snow of the roof
    a = math.atan2(RZ-H-.02, TH-CUT+.12); ey, ez = TH+.36*math.cos(a), H+.10-.36*math.sin(a); snowcap((-X-TH-.2, ey-.03, ez+.12), (X+TH+.2, ey-.03, ez+.12), .30, .24, p.snow, over=.05, n=22, m=7, seed=6)
    for i in range(24): q = R.uniform(.05, .15)*(1 if i % 4 else 1.5); lathe([(0, -q), (.012, -q*.6), (.024, 0)], p.ice, (-X-.1+(2*X+.2)*(i+.5)/24, CUT-.19, RZ+.02), n=5)
    with G((0, CUT-.05, (z0+RZ)/2)):                                                                                 # a small round window with warm light in the attic, a wreath round it
        cyl(.36, .10, m.trim, (0, .03, 0), (90, 0, 0), n=26, bevel=.025); cyl(.27, .05, p.win, (0, -.045, 0), (90, 0, 0), n=22, bevel=.008); [box(q, m.trim, (0, -.095, 0), bevel=.008, **b) for q in ((.54, .05, .04), (.04, .05, .54))]; glow(0, -.2, 0, 6, .5)
        garland([(.37*math.cos(t), -.10, .37*math.sin(t)) for t in np.linspace(0, 6.2832, 25)], .05, p.pine, n=26, L=.16, w=.042); [ball(.032, p.balls[0], (.37*math.cos(t), -.17, .37*math.sin(t)), n=8) for t in (.5, 1.57, 2.64, 3.7, 5.7)]; bow(p.berry, (0, -.17, -.36), .8)
    # chimney of bricks
    x, y = COOK[0], -1.02; zt = 5.72
    box((.50, .50, zt-4.4), m.brick, (x, y, (zt+4.4)/2), bevel=.03, grain=0, **b); box((.60, .60, .09), m.brick, (x, y, zt), bevel=.025, grain=0, **b); box((.30, .30, .05), m.dark, (x, y, zt+.045), bevel=.01, **b)
    for i in range(5): box((.515, .515, .016), m.grout, (x, y, 4.72+i*.19), bevel=.004, **b)
    for s in (-1, 1): snowcap((x-.28, y+s*.22, zt+.04), (x+.28, y+s*.22, zt+.04), .13, .11, p.snow, n=6, m=6, seed=4+s, over=.02)
    snowcap((x-.34, y-.32, 5.02), (x+.34, y-.32, 5.02), .26, .16, p.snow, n=6, m=6, seed=9); build.chimney = [x, zt+.10, -y]
    # snow at the foot of the walls
    for s in (-1, 1): snowcap((s*(X+TH+.12), Y0-.1, -.25), (s*(X+TH+.12), .5, -.25), .5, .32, p.snow2, seed=2+s, n=12, m=7)
    snowcap((-X-TH, TH+.12, -.25), (X+TH, TH+.12, -.25), .5, .36, p.snow2, seed=5, n=18, m=7)

def window(p, m):
    cx, cz, w, h = (WX0+WX1)/2, (WZ0+WZ1)/2, WX1-WX0, WZ1-WZ0; b = dict(seg=1)
    with using(grp='S', w=.8):
        for s in (-1, 1): box((.11, .40, h+.12), m.trim, (cx+s*(w/2+.03), .14, cz), bevel=.025, grain=2, **b)
        box((w+.24, .40, .12), m.trim, (cx, .14, WZ1+.04), bevel=.025, grain=0, **b); box((w+.34, .50, .08), p.honey, (cx, .08, WZ0-.03), bevel=.03, grain=0, **b)
    box((.05, .06, h), m.trim, (cx, .17, cz), bevel=.014, grain=2, **b); [box((w/2, .06, .05), m.trim, (cx+s*w/4, .17, WZ0+h*q), bevel=.012, grain=0, **b) for q in (.36, .70) for s in (-1, 1)]
    snowcap((WX0+.02, .27, WZ0), (WX1-.02, .27, WZ0), .16, .15, p.snow, n=12, m=7, seed=3); [snowcap((cx+s*.03+min(0, s)*(w/2-.05), .175, WZ0+h*q+.02), (cx+s*.03+max(0, s)*(w/2-.05), .175, WZ0+h*q+.02), .05, .05, p.snow, over=.006, n=6, m=5, seed=int(q*9)+s) for q in (.36, .70) for s in (-1, 1)]
    zr = WZ1+.15; P = []                                                                                             # a short curtain above, two long ones at the sides
    for i in range(37): u = i/36; f = .022*math.sin(u*math.pi*12); P.append([(WX0-.08+(w+.16)*u, -.135+f*t, zr-.01-t*(.23+.05*abs(2*u-1)**2)) for t in (0, .5, 1)])
    o = grid_surface(P, p.berry, smooth=180); o['look'] = (0, -1, 0)
    for s in (-1, 1):
        P = []
        for i in range(17):
            u = i/16; row = []
            for t in np.linspace(0, 1, 9): wd = .25*(1-.52*math.exp(-((t-.60)/.20)**2)); row.append((cx+s*(w/2+.09-wd*u), -.095+.024*math.sin(u*math.pi*6)*(1-.4*math.exp(-((t-.6)/.2)**2)), zr-.02-t*(h+.20)))
            P.append(row)
        o = grid_surface(P, p.berry, smooth=180); o['look'] = (0, -1, 0); zb = zr-.02-.60*(h+.20); tube([(cx+s*(w/2+.11), -.10, zb+.03), (cx+s*(w/2+.02), -.135, zb), (cx+s*(w/2-.05), -.10, zb+.03)], .022, p.white, 6)
    tube([(WX0-.17, -.12, zr), (WX1+.17, -.12, zr)], .020, p.gold, 7); [ball(.036, p.gold, (cx+s*(w/2+.17), -.12, zr), n=9) for s in (-1, 1)]

def cup(m1, loc, s=1.0, rot=(0, 0, 0), rim=None, a=0):
    with G(loc, rot):
        lathe([(0, 0), (.040*s, 0), (.056*s, .02*s), (.060*s, .105*s), (.053*s, .105*s), (.048*s, .025*s), (0, .02*s)], m1, n=12, smooth=60); c, q = math.cos(a), math.sin(a); tube([(c*.055*s, q*.055*s, .085*s), (c*.092*s, q*.092*s, .078*s), (c*.092*s, q*.092*s, .040*s), (c*.052*s, q*.052*s, .030*s)], .009*s, m1, 5)
        if rim: torus(.0565*s, .006*s, rim, (0, 0, .103*s), n=16, m=4)
def dish(m1, rim, r, loc, rot=(0, 0, 0), dot=None):
    """a plate; it looks up, or with rot (82, 0, 0) to the viewer"""
    with G(loc, rot):
        with using(grp='S', w=1.1): lathe([(r*.55, 0), (r*.97, r*.13), (r, r*.16), (r*.95, r*.17), (r*.58, r*.06), (0, r*.05)], m1, n=20); torus(r*.965, r*.045, rim, (0, 0, r*.155), n=20, m=4)
        if dot: torus(r*.60, r*.02, rim, (0, 0, r*.075), n=16, m=3); q = star(r*.34, dot, (0, 0, r*.065), (90, 0, 0), depth=.12); q.modifiers.clear()

def shelf(p, m):
    b = dict(seg=1); z = SHZ
    with using(grp='S', w=1.3, cull='+y'): box((2*SHX, -SHY-.02, .06), p.honey, (0, (SHY-.02)/2, z-.03), bevel=.018, grain=0)
    for x in (-1.72, -.60, .60, 1.72): prism([(0, 0), (.38, 0), (.38, -.05), (.05, -.31), (0, -.31)], .055, m.trim, (x-.0275, 0, z-.055), (0, 0, -90), bevel=.012, seg=1)
    P = []; N = 104                                                                                                   # a white lace with a red line along the edge
    for i in range(N+1): x = -SHX+.03+(2*SHX-.06)*i/N; h = .060+.035*abs(math.sin(i*math.pi/8)); P.append([(x, SHY-.006, z-.020), (x, SHY-.012, z-.040), (x, SHY-.012, z-.020-h)])
    o = grid_surface(P, m.lace, smooth=60); o['look'] = (0, -1, 0); tube([(q[2][0], q[2][1]-.002, q[2][2]) for q in P], .0075, p.berry, 4, caps=False)
    with using(grp='S', w=.9, cull='+y'): box((2.98, .045, .09), p.honey, (0, -.0225, 1.70), bevel=.016, grain=0)        # below: a rail with cups and a cloth
    cols = [p.berryc, m.china, m.mandc, m.china, p.berryc]; j = 0
    for i, x in enumerate((-1.32, -.96, -.32, 0, .32, .96, 1.32)):
        tube([(x, -.04, 1.72), (x, -.085, 1.70), (x, -.105, 1.665), (x, -.095, 1.69)], .009, p.gold, 5)
        if i in (0, 2, 4, 6): cup((m.china, m.mandc, p.berryc, m.china)[i//2], (x, -.10, 1.525), 1.25, (0, 0, 0), None if i in (2, 4) else p.berryc, a=1.9)
    for x, c in ((-.96, m.linen), (.96, m.linen)):                                                                     # two kitchen cloths
        P = []
        for i in range(15): u = i/14*2-1; P.append([(x+u*(.035+.095*min(1, t*2.2)), -.075-.018*math.cos(u*9)*(.5+t), 1.68-.36*t-.02*(1-u*u)*t) for t in (0, .15, .4, .7, .86, 1)])
        o = grid_surface([q[:5] for q in P], c, smooth=180); o['look'] = (0, -1, 0); o = grid_surface([[(a, d-.002, e) for a, d, e in q[4:]] for q in P], m.knitr, smooth=180); o['look'] = (0, -1, 0)
    with G((0, -.085, 1.60)):                                                                                         # a small heart of gingerbread on a ribbon
        P = [(.105*math.sin(t)**3, .0066*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))-.03) for t in np.linspace(0, 6.2832, 25)[:-1]]; prism(P, .024, m.ginger, (0, 0, 0), bevel=.006, seg=1); tube([(x*.80, -.004, (z_+.03)*.80-.032) for x, z_ in P]+[(P[0][0]*.8, -.004, (P[0][1]+.03)*.8-.032)], .006, p.snow, 4, caps=False); tube([(0, .01, .07), (0, 0, .10)], .006, p.berry, 4)

def ring(off, N, r=.15):
    """the outline of the table, N points at even distances: position and direction outwards"""
    hx, hy = TX, (TY0-TY1)/2; a, b = hx-r, hy-r; seg = [(2*b, lambda t: ((hx, -b+t), (1, 0))), (r*math.pi/2, lambda t: ((a+r*math.cos(t/r), b+r*math.sin(t/r)), (math.cos(t/r), math.sin(t/r)))), (2*a, lambda t: ((a-t, hy), (0, 1))), (r*math.pi/2, lambda t: ((-a-r*math.sin(t/r), b+r*math.cos(t/r)), (-math.sin(t/r), math.cos(t/r)))),
        (2*b, lambda t: ((-hx, b-t), (-1, 0))), (r*math.pi/2, lambda t: ((-a-r*math.cos(t/r), -b-r*math.sin(t/r)), (-math.cos(t/r), -math.sin(t/r)))), (2*a, lambda t: ((-a+t, -hy), (0, -1))), (r*math.pi/2, lambda t: ((a+r*math.sin(t/r), -b-r*math.cos(t/r)), (math.sin(t/r), -math.cos(t/r))))]
    L = sum(s for s, _ in seg); out = []; cy = (TY0+TY1)/2
    for i in range(N):
        d = L*i/N
        for s, f in seg:
            if d < s: (x, y), (u, v) = f(d); break
            d -= s
        out.append((x+off*u, y+off*v+cy, u, v, i/N))
    return out
def table(p, m):
    b = dict(seg=1); cy = (TY0+TY1)/2; N = 112; F = 20; out = ring(0, N)
    fold = lambda t: math.sin(2*math.pi*F*t)*.7+.3*math.sin(2*math.pi*F*t*.5+1)
    def line(k, z0, z1, steps, lift=0): x, y, u, v, t = out[k]; e = []; [e.append((x+u*q, y+v*q, z)) for s in steps for q, z in ((-.002+(.010+.037*fold(t))*s**.7+lift, z0+(z1+.012*fold(t+.004)-z0)*s),)]; return e
    P = []; rim = []
    for k in range(N): x, y, u, v, t = out[k]; rim.append((x-u*.030, y-v*.030)); P.append([(x-u*.038, y-v*.038, TZ+.0012), (x-u*.010, y-v*.010, TZ-.006)]+line(k, TZ-.022, .335, (0, .25, .6, 1)))
    grid_surface(P, m.linen, True, False, smooth=180)                                                                  # the hanging part, it laps over the flat top, which has the light map
    with using(grp='S', w=1.35): o = obj(mesh([(x, y, TZ) for x, y in rim], [tuple(range(len(rim)))]), m.linen); o['sheet'] = 1
    P = [line(k, TZ-.022, .335, (.985, 1), .003) for k in range(N)]; P = [q+[(q[1][0], q[1][1], q[1][2]-.045), (q[1][0], q[1][1], q[1][2]-.085)] for q in P]; o = grid_surface(P, m.knitr, True, False, smooth=180)
    for j, (d, r) in enumerate(((0, .010),)): tube([(q[1][0], q[1][1], q[1][2]+d) for q in P+P[:1]], r, (m.cuff, m.knitr)[j], 4, caps=False)
    for sx in (-1, 1):
        for y in (TY0-.15, TY1+.15): lathe([(0, 0), (.040, 0), (.052, .025), (.040, .055), (.030, .075), (.050, .13), (.062, .19), (.050, .25), (.034, .285), (.048, .30), (.048, .32), (.040, .34), (.055, .37), (.055, .55), (0, .55)], p.honey, (sx*1.02, y, 0), n=16, smooth=60)
    with using(grp='S', w=.3): box((2.2, .74, .10), p.honey, (0, cy, .49), bevel=.01, grain=0, **b)
    # the step of the back row
    yc, d = (SY0+SY1)/2, SY0-SY1
    with using(grp='S', w=1.35): box((2*SX, d, .035), p.honey, (0, yc, SZ-.0175), bevel=.012, grain=0); box((2*SX-.06, d-.05, SZ-TZ-.033), m.trim, (0, yc, (SZ-.035+TZ-.002)/2), bevel=.010, grain=0, **b)
    y = SY1+.025
    for i in range(9): x = -1.0+.25*i; [ball(.017, p.balls[0], (x, y-.003, TZ+.085), (1, .6, 1), 6)]
    lv = Leaves(); [lv.add((-1.0+.25*i+s*.018, y-.004, TZ+.085), (s, 0, .35), (0, -1, 0), .075, .017, .006, .1, 2, 4) for i in range(9) for s in (-1, 1)]; lv.done(p.pine[1])

def cooker(p, m):
    """an old enamel cooker with a glowing oven, a plaster hood above it with copper pans"""
    x, y = COOK; b = dict(seg=1); W2, D = .60, .33
    with using(grp='S', w=.7): box((1.46, .98, .035), m.grout, (x, y-.06, .012), bevel=.012, grain=0, **b)
    with G((x, y, .02)):
        for sx in (-1, 1):
            for sy in (-1, 1): lathe([(.030, 0), (.045, .02), (.030, .06), (.055, .14), (0, .14)], m.iron, (sx*.52, sy*.25, 0), n=10)
        with using(grp='S', w=1.1, cull='+y'): box((2*W2, 2*D, .74), m.enam, (0, 0, .49), bevel=.045, grain=0)
        with using(grp='S', w=1.0): box((2*W2+.06, 2*D+.06, .05), m.iron, (0, 0, .885), bevel=.018, grain=0, **b)
        box((2*W2+.02, .05, .16), m.enam, (0, D-.02, .98), bevel=.02, **b); tube([(-W2+.02, -D-.065, .80), (W2-.02, -D-.065, .80)], .013, p.gold, 7); [tube([(s*(W2-.05), -D-.006, .80), (s*(W2-.05), -D-.065, .80)], .011, p.gold, 5) for s in (-1, 1)]
        yf = -D
        for i in range(4): cx = -.40+i*.165; cyl(.030, .030, p.berryc, (cx, yf+.002, .725), (90, 0, 0), n=12, bevel=.008)
        # oven door with the warm window
        box((.74, .045, .50), m.enam2, (-.17, yf-.012, .40), bevel=.020); box((.56, .03, .30), m.iron2, (-.17, yf-.030, .40), bevel=.012, **b); box((.50, .02, .24), m.fire, (-.17, yf-.040, .40), bevel=.006, **b)
        lathe([(0, 0), (.13, 0), (.155, .055), (.13, .075), (0, .10)], m.pie, (-.17, yf-.050, .345), n=16, sc=(1, .10, 1)); box((.48, .012, .012), m.iron2, (-.17, yf-.054, .338), bevel=.003, **b)
        tube([(-.40, yf-.03, .605), (-.40, yf-.085, .605), (.06, yf-.085, .605), (.06, yf-.03, .605)], .013, p.gold, 6)
        box((.30, .040, .50), m.enam2, (.40, yf-.012, .40), bevel=.020); ball(.024, p.gold, (.30, yf-.05, .44), n=9)
        P = []                                                                                                        # a cloth over the rail
        for i in range(13): u = i/12; P.append([(.28+.24*u, yf-.065+q+.006*math.sin(u*14)*(1 if z < .79 else 0), z) for q, z in ((.022, .62), (.018, .79), (0, .816), (-.018, .80), (-.022, .60), (-.026, .47))])
        o = grid_surface([q[:5] for q in P], m.linen, smooth=180); o['look'] = (0, -1, .3); o = grid_surface([[(a, c-.003, e) for a, c, e in q[4:]] for q in P], m.knitr, smooth=180); o['look'] = (0, -1, 0)
        for cx in (-.30, .28): cyl(.17, .014, m.iron2, (cx, -.03, .908), n=22, bevel=.005); torus(.12, .006, m.iron, (cx, -.03, .922), n=20, m=4)
        with G((-.30, -.03, .922)):                                                                                    # kettle
            lathe([(0, 0), (.15, 0), (.175, .03), (.165, .13), (.10, .205), (.06, .215), (0, .215)], p.berryc, n=24); lathe([(.07, .21), (.055, .232), (0, .240)], p.berryc, n=16); ball(.020, p.gold, (0, 0, .252), n=8); tube([(.14, 0, .09), (.21, 0, .125), (.245, 0, .20)], .026, p.berryc, 8, rad=lambda t: 1.15-.45*t)
            tube([(-.13, 0, .16), (-.12, 0, .27), (-.05, 0, .335), (.05, 0, .335), (.12, 0, .27), (.12, 0, .17)], .012, m.iron2, 6); tube([(-.055, 0, .335), (.055, 0, .335)], .019, p.honey, 7); [ball(.017, p.snow, (.168*math.cos(a), .168*math.sin(a), .078), (1, 1, 1), 6) for a in np.arange(-3.0, .2, .52)]
        with G((.28, -.03, .922)):                                                                                     # copper pot
            lathe([(0, 0), (.15, 0), (.162, .02), (.162, .19), (.172, .20), (.155, .205), (0, .205)], m.copper, n=24); lathe([(.168, .205), (.14, .235), (.03, .262), (0, .262)], m.copper, n=24); lathe([(.012, .255), (.012, .28), (.028, .292), (.02, .308), (0, .31)], p.gold, n=10)
            for s in (-1, 1): tube([(s*.158, -.04, .15), (s*.205, -.03, .155), (s*.205, .03, .155), (s*.158, .04, .15)], .011, p.gold, 6)
        q = where(-.17, yf-.10, .40); build.fire = [q.x, q.z, -q.y]
    # hood
    z0 = 2.18
    with using(grp='S', w=.8): prism([(0, z0), (-.74, z0), (-.74, z0+.12), (-.40, 3.10), (-.36, H), (0, H)], 1.36, m.wall, (x+.68, 0, 0), (0, 0, 90), bevel=.02, seg=1)
    with using(grp='S', w=.9): box((1.50, .11, .16), p.honey, (x, -.76, z0+.04), bevel=.025, grain=0, **b); [box((.10, .74, .16), p.honey, (x+s*.70, -.38, z0+.04), bevel=.02, grain=1, **b) for s in (-1, 1)]
    for i, (dx, r, L) in enumerate(((-.52, .105, .20), (-.20, .135, .22), (.16, .115, .20), (.48, .090, .18))):
        zz = z0-.05; tube([(x+dx, -.80, zz+.05), (x+dx, -.845, zz+.02), (x+dx, -.835, zz-.02)], .008, p.gold, 5)
        with G((x+dx, -.83, zz-.02-L), (0, (4, -3, 3, -5)[i], 0)):
            tube([(0, 0, L), (0, .004, L*.5), (0, .010, -.02)], .011, m.iron2, 6, flat=.6)
            with using(grp='S', w=1.0): lathe([(0, .05), (r*.82, .05), (r*.97, .035), (r, 0), (r*1.05, -.03), (r*.96, -.03), (0, .0)], m.copper, (0, 0, -r), (90, 0, 0), n=20)
    q = sag((x-.72, -.80, z0+.13), (x+.72, -.80, z0+.13), .02, 12); garland(q, .05, p.pine, n=36, L=.15, w=.038); [ball(.026, p.balls[i % 4], at(q, (i+.5)/7)[0]+Vector((0, -.07, .0)), n=9) for i in range(7)]
    # a basket with wood
    with G((-3.98, -1.15, 0)):
        lathe([(0, 0), (.20, 0), (.235, .10), (.25, .22), (.235, .22), (.21, .10), (0, .06)], m.straw, n=22, sc=(1, .85, 1)); [torus(rr, .014, m.straw, (0, 0, zz), n=22, m=5, sc=(1, .85, 1)) for rr, zz in ((.222, .06), (.24, .14), (.246, .22))]
        for i, (u, v, t) in enumerate(((-.10, 0, 6), (.0, .06, -4), (.09, -.02, 8), (.0, -.09, -7))):
            with G((u, v, .08), (t, t*1.6, 0)): cyl(.052, .34, m.log, n=9, bevel=.004); cyl(.042, .006, p.pale, (0, 0, .338), n=9, bevel=.002)

def dresser(p, m):
    x, y = DRESS; b = dict(seg=1); w = .92; d = -2*y-.02; yf = y-d/2
    with using(grp='S', w=1.0, cull='+y -z'): box((w, d, .80), m.dres, (x, y, .46), bevel=.022, grain=2); box((w+.06, d+.05, .05), p.honey, (x, y-.01, .885), bevel=.016, grain=0)
    for s in (-1, 1):
        [lathe([(.030, 0), (.045, .06), (0, .06)], p.honey, (x+s*.38, y+q*.16, 0), n=9) for q in (-1, 1)]
        box((.41, .026, .15), m.dres2, (x+s*.225, yf-.006, .755), bevel=.012, grain=0, **b); box((.41, .026, .50), m.dres2, (x+s*.225, yf-.006, .39), bevel=.012, grain=2, **b); box((.29, .020, .36), m.dres, (x+s*.225, yf-.017, .39), bevel=.010, grain=2, **b); ball(.020, p.gold, (x+s*.225, yf-.032, .755), n=8); ball(.020, p.gold, (x+s*.055, yf-.032, .42), n=8)
        prism([(0, .90), (.26, .90), (.22, 1.10), (.26, 1.28), (.26, 2.10), (0, 2.10)], .04, m.dres, (x+s*(w/2-.02)-.02, 0, 0), (0, 0, -90), bevel=.010, seg=1)
    with using(grp='S', w=.9, cull='+y'): box((w-.06, .02, 1.20), m.dres2, (x, -.036, 1.50), bevel=0, grain=2); box((w-.06, .02, .39), m.dres2, (x, -.112, 1.10), bevel=0, grain=2)
    with using(grp='S', w=.8): [box((w-.06, .24, .035), p.honey, (x, -.13, z), bevel=.008, grain=0, **b) for z in (1.30, 1.70)]; box((w+.10, .33, .07), p.honey, (x, -.165, 2.12), bevel=.022, grain=0, **b)
    P = [(-w/2+.03, 2.09), (w/2-.03, 2.09)]+[(w/2-.03-(w-.06)*i/24, 2.02-.035*abs(math.sin(i*math.pi/6))) for i in range(25)]; prism(P, .02, m.dres, (x, -.27, 0), bevel=.004, seg=1)
    for z, cs in ((1.318, (p.berryc, m.mandc, p.berryc)), (1.718, (m.mandc, p.berryc, m.mandc))):
        for i, c in enumerate(cs): dish(m.china, c, .125, (x+(i-1)*.275, -.085, z+.123), (76, 0, 0), dot=c)
        tube([(x-w/2+.04, -.235, z+.055), (x+w/2-.04, -.235, z+.055)], .007, p.gold, 5)
    for i, c in enumerate((m.china, p.berryc, m.china, m.mandc)): cup(c, (x-.325+i*.217, -.20, 1.135), .95, a=2.0); tube([(x-.325+i*.217, -.20, 1.28), (x-.325+i*.217, -.20, 1.23)], .007, p.gold, 4)
    with G((x-.27, -.24, .91), (0, 0, 24), .78): jug(p, m)
    for i in range(3): lathe([(0, 0), (.055, 0), (.105-.006*i, .055), (.097-.006*i, .055), (.05, .012), (0, .012)], (p.berryc, m.china, m.mandc)[i], (x+.05, -.25, .91+.028*i), n=20)
    lathe([(0, 0), (.075, 0), (.085, .02), (.085, .15), (.065, .18), (0, .18)], m.enam, (x+.30, -.24, .91), n=18); lathe([(.070, .178), (.070, .205), (0, .212)], p.honey, (x+.30, -.24, .91), n=16); torus(.087, .008, p.berryc, (x+.30, -.24, 1.0), n=18, m=5)
    small_gift(p, (.26, .20, .18), p.berry, p.white, (x-.22, -.17, 2.155), 8, .55); small_gift(p, (.20, .18, .13), m.pinef, p.mand, (x+.04, -.17, 2.155), -8, .5)
    with G((x+.30, -.17, 2.155)): lathe([(0, 0), (.07, 0), (.075, .015), (.05, .03), (0, .03)], p.gold, n=16); cyl(.030, .17, p.white, (0, 0, .025), n=12, bevel=.006); lathe([(0, 0), (.014, .02), (.008, .045), (0, .065)], m.flame, (0, 0, .20), n=8); glow(0, -.06, .225, 9, .045)

def tree(p, m):
    """a small decorated fir in a pot"""
    x, y = FIR
    with G((x, y, 0)):
        with using(grp='S', w=1.0): lathe([(0, 0), (.15, 0), (.21, .25), (.225, .25), (.225, .30), (.19, .30), (.18, .27), (0, .27)], p.berryc, n=24)
        torus(.187, .014, p.white, (0, 0, .13), n=24, m=5); lathe([(.19, .275), (.10, .30), (0, .31)], p.dark, n=14)
        with G((0, 0, .20), (0, 0, 10), .50): tips = fir_shape(p, 2.45, .92, 6, 1.0, False, .25, z0=.42); star(.20, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), (0, -.02, 2.56))
        for n, (e, o, u) in enumerate(tips):
            e = e*.50+Vector((0, 0, .20)); q = (n*7) % 5; A = Matrix.Rotation(math.radians(10), 4, 'Z'); e = Vector((*(A@(e-Vector((0, 0, .2)))).xy, e.z)); o = A@o
            if q < 2 and u < .97: s = .034*(1-.2*u); c = e+o*.01-Z*(s*1.1); ball(s, p.balls[n % 4], c, n=8)
            elif q == 3: glow(*(e+o*.02+Z*.012), n % 5, .030)
    small_gift(p, (.30, .26, .24), p.mand, p.white, (3.28, -1.18, 0), 14, .55); small_gift(p, (.22, .20, .16), p.berry, m.creamf, (3.36, -1.50, 0), -18, .5); small_gift(p, (.24, .24, .30), m.pinef, p.mand, (4.08, -1.42, 0), -10, .55)

def pendants(p, m):
    for s in (-1, 1):
        with G((s*2.30, -1.30, 3.28)):
            tube([(0, 0, .26), (0, 0, H-3.28-.01)], .010, m.iron2, 5); lathe([(.235, 0), (.225, .035), (.13, .18), (.045, .25), (.03, .29), (0, .29)], p.berryc, n=26); lathe([(.215, .012), (.12, .165), (0, .19)], M('#e9c894', '#ffe9c4', 'clay', 1, emit=.9, col='#ffd08a'), n=22); ball(.068, M('#ffd18a', '#ffe6b8', 'clay', 1, emit=5, col='#ffc067'), (0, 0, .035), n=12); torus(.232, .012, p.gold, (0, 0, .004), n=26, m=5); glow(0, 0, .0, 6, .55)

def bunting(p, m):
    q = sag((-PX+.06, -.075, 3.52), (PX-.06, -.075, 3.52), .16, 24); tube(q, .010, p.white, 5); cols = [p.berry, m.creamf, p.mand, m.bluef]
    for i in range(13): c, t = at(q, (i+.5)/13); prism([(-.115, 0), (.115, 0), (0, -.24)], .012, cols[i % 4], (c.x, c.y-.008, c.z), (0, -math.degrees(math.atan2(t.z, t.x)), 0), bevel=0)
    cord = M('#23382f', '#37554a', 'clay', 2); [string(sag((a, -.13, 3.02), (c, -.13, 3.02), .09, 12), 9, .040, k, cord, .04) for k, (a, c) in enumerate(((-PX+.05, 0), (0, PX-.05)))]

def rug(p, m):
    cols = [m.knitr, m.knitw, m.bluek, m.knitw, m.knitr, m.knitw, m.bluek, m.knitw, m.knitr]; n = len(cols); L, w = 1.16, .56; x0, y0 = COOK[0]-L/2, -1.62
    with using(grp='S', isl='rug', w=.95, cull='-z'):
        for i, c in enumerate(cols): a, b_ = x0+L*i/n, x0+L*(i+1)/n; o = grid_surface([[(x, y, z) for y in (y0, y0+w/2, y0+w)] for x, z in ((a, .012), (a+.02, .024), (b_-.02, .024), (b_, .012))], c); o['look'] = (0, 0, 1)
    for s, x in ((-1, x0), (1, x0+L)):
        for i in range(8): y = y0+w*(i+.5)/8; tube([(x, y, .012), (x+s*.065, y-.004, .006)], .013, m.cuff, 4)

def build():
    reset(); BULBS.clear(); p = palette(); m = P_()
    m.wall = M('#e6d6b8', '#fdf4e0', 'wall', .8); m.trim = M('#efe7d8', '#fffcf5', 'wood', .8, gloss=.2); m.out = M('#7e2a30', '#ad4a4c', 'wood', .8, gloss=.08); m.dark = M('#4b2f22', '#6d4934', 'wood', .7); m.grout = M('#a5917a', '#c2ae95', 'clay', 1); m.roof = M('#2c4f45', '#4b7568', 'wood', 1, gloss=.1)
    m.check = [M('#e4d5bb', '#fdf3e0', 'clay', .8, gloss=.45), M('#b56a42', '#d8946a', 'clay', .8, gloss=.45)]; m.blue1 = M('#4f7f8c', '#77a7b0', 'wood', .8, gloss=.15); m.blue2 = M('#5b8c98', '#86b6be', 'wood', .8, gloss=.15); m.tile = [M('#e9dfcb', '#fffaf0', 'clay', 1, gloss=.6), M('#cf7431', '#f0a45a', 'clay', 1, gloss=.6), M('#a93a40', '#cc5a5a', 'clay', 1, gloss=.6)]
    m.brick = M('#8e4a38', '#b9705a', 'clay', 2.2); m.linen = M('#f6f0e4', '#fffefa', 'felt', 1.4, sheen=.3); m.lace = M('#f5eee2', '#fffdf6', 'knit', 3, sheen=.3);
    p.berryc = M('#a42c36', '#cc4a50', 'clay', 1, gloss=.7); m.mandc = M('#d8742c', '#f4a458', 'clay', 1, gloss=.7); m.china = M('#ece4d4', '#fffcf4', 'clay', 1, gloss=.7); m.blue = M('#3f6f8d', '#6c9ab3', 'clay', 1, gloss=.6)
    m.enam = M('#e8dcc4', '#fff8e8', 'clay', .8, gloss=.7); m.enam2 = M('#dccfb4', '#fbf1dc', 'clay', .8, gloss=.7); m.copper = M('#b0592e', '#e59a66', 'clay', 1, gloss=.85); m.iron = M('#2c3234', '#4b5457', 'clay', 1, gloss=.45); m.iron2 = M('#1f2426', '#3b4346', 'clay', 1, gloss=.5)
    m.fire = M('#f07a22', '#ffa648', 'clay', 2, emit=2.0, col='#ff8a30'); m.flame = M('#ffb13c', '#ffe08a', 'clay', 2, emit=3.6, col='#ffc452'); m.pie = M('#7c3f1c', '#b06c34', 'clay', 2); m.ginger = M('#a4622f', '#cf8f50', 'clay', 2)
    m.dres = M('#a86f3e', '#dba468', 'wood', .7, gloss=.25); m.dres2 = M('#b98250', '#e6b67e', 'wood', .7, gloss=.25); m.straw = M('#a87838', '#dcb06c', 'knit', 2.5); m.log = M('#5f3f2b', '#a27750', 'wood', 1.6)
    m.pinef = M('#255441', '#43806a', 'felt', 1.6, sheen=.6); m.creamf = M('#e6dac0', '#fdf5e4', 'felt', 2, sheen=.4); m.bluef = M('#4f7f8c', '#7fb0ba', 'felt', 2, sheen=.4); m.bluek = M('#477583', '#74a5b0', 'knit', 2.4, sheen=.4); m.knitr = M('#8c2834', '#c44c57', 'knit', 2.6, sheen=.5); m.knitw = M('#ddd0b6', '#fdf6e8', 'knit', 2.0, sheen=.4); m.cuff = M('#ebe0ca', '#fffbf2', 'knit', 3, sheen=.4)
    ground(p); shell(p, m); window(p, m); shelf(p, m); table(p, m); cooker(p, m); dresser(p, m); tree(p, m); pendants(p, m); bunting(p, m); rug(p, m)
    cord = M('#23382f', '#37554a', 'clay', 2); n = 4; [string(sag((-X-.2+(2*X+.4)/n*i, CUT-.15, H-.06), (-X-.2+(2*X+.4)/n*(i+1), CUT-.15, H-.06), .11, 12), 6, .050, i, cord, .055) for i in range(n)]
    with G((0, 60, 0)): fir_shape(p, tiers=7, dense=.8)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    apply(); return BULBS

FIRS = [(-6.2, -2.3, 1.0), (6.1, -2.1, 1.05), (-7.0, .1, 1.5), (7.4, .5, 1.45), (-5.9, 2.7, 1.7), (6.0, 2.9, 1.6), (2.2, 4.8, 1.3), (4.5, 5.2, 1.5), (-4.2, 5.2, 1.7), (-9.7, -1.5, 1.5), (9.7, -1.5, 1.5), (-10.5, 4.0, 2.1), (10.5, 4.8, 2.1), (.6, 8.4, 2.0), (-6.8, 9.2, 2.2), (6.8, 10.4, 2.3)]
GRID = dict(x=-2.0, y=-2.5, d=.4, nx=11, ny=7, z=(.20, .66, 1.12, 1.58, 2.04, 2.50))
ISL = dict(ground=(0, 1), floor=(0, 1), rug=(0, 1), back=(0, 2), wains=(0, 2), ceil=(0, 1), sideL=(1, 2), sideR=(1, 2), wL=(1, 2), wR=(1, 2))

def extra():
    """everything in the axes of the page: x, height, -y"""
    r = lambda a: [round(float(q), 3) for q in a]; return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], shelf=[[x, SHZ, .24] for x in SHELF], table=[[x, SZ, -BACKY] for x in ROW]+[[x, TZ, -FRONTY] for x in ROW], kids=[[-1.66, 0, 1.5], [1.66, 0, 1.5]], fire=r(build.fire), chimney=r(build.chimney))

def light(which):
    """sky = blue dusk, moon = from behind and through the window, lamp = the two hanging lamps and a soft light on the shelf, fill = a soft warm light from the front, town = attic window and the warm light that falls out on the snow, key = the main warm light, fire = the oven, bulb = the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.30, -1, -.86), 3.0, '#a9c2ff', 2.5); area(((WX0+WX1)/2, .55, 2.2), (3.4, -2, .6), (.75, 1.1), 10, '#86a4f0')
    if which == 'lamp':
        for s in (-1, 1): lamp((s*2.30, -1.30, 3.20), 34, '#ffb872', .16)
        area((0, CUT-.2, 3.80), (0, -.3, 1.6), (4.6, .3), 26, '#ffc890')
    if which == 'fill': area((0, -5.2, 3.3), (0, -.4, 1.2), (6.5, 1.2), 100, '#ffe2c0'); area((0, -2.6, 1.15), (0, 0, 1.55), (3.6, .25), 13, '#ffe6c8')     # the second one: the wall under the shelf
    if which == 'town': area((0, -3.3, 1.6), (0, -5.6, -.3), (7.5, .8), 80, '#ffb468'); lamp((0, CUT-.45, 4.6), 7, '#ffb060', .2)
    if which == 'fire': c = Vector((COOK[0]-.17, COOK[1]-.33, .42)); lamp(c+Vector((0, -.42, 0)), 16, '#ffffff', .12); lamp(c+Vector((0, -.75, -.18)), 8, '#ffffff', .16); lamp((DRESS[0]+.30, -.30, 2.42), 1.6, '#ffffff', .04)
    if which == 'key': sh.light('key')

VIEW = {**sh.VIEW, 'page': ((0, 0, 1.38), 0, 8, 9.2), 'table': ((0, -1.5, .6), 0, 14, 4.6), 'left': ((-3.0, -.6, 1.4), 4, 9, 6.6), 'right': ((3.1, -.6, 1.4), -4, 9, 6.6)}

if __name__ == '__main__':
    build(); dg = bpy.context.evaluated_depsgraph_get(); T = {g: sum(len(o.evaluated_get(dg).data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == g) for g in 'SV'}; print('triangles', T, extra())
    [light(k) for k in ('key', 'lamp', 'town', 'fire')]; world('#2f4d92', .55); BB = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == 'V' and min(v.co.y for v in o.data.vertices)+o.matrix_world.translation.y > 50]
    if os.environ.get('DOLLS'):                                                                                       # stand-ins: the places of the children and of the food
        q = M('#c4525a')
        for s in (-1, 1): lathe([(.24, 0), (.13, .8), (0, .84)], q, (s*1.66, -1.5, 0)); ball(.22, M('#e8c0a0'), (s*1.66, -1.5, 1.0))
        for x, h, z in extra()['shelf']+extra()['table']: lathe([(0, 0), (.24, 0), (.24, .004), (.12, .01), (.12, .2), (0, .22)], p_ if (p_ := M('#e0953c')) else q, (x, -z, h))
    for x, y, s in FIRS:
        for o in BB: c = o.copy(); bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)@Matrix.Translation((0, -60, 0))@o.matrix_world
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['wide']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 12)), res=(960, 640))
