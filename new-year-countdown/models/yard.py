"""Task 8: the yard of the two snowmen. python yard.py preview <out> [views] | import build() from bake.py
The snowmen are not here: they move, the page puts them in. Bob stands at (-.85, 0), Tim at (.95, 0); round them the snow is flat."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop, house as hs
from kit import *
from town import *
from town import _par_
from shop import waves, smooth, wreath
from window_toys import letter

KEY, KEYAT = (-7.4, -10.4, 7.8), (0, 0, .7)                    # the main light, also in the page
IN = (-4.8, 4.8, -3.4, 2.05)                                   # the fine snow in front of the fence
BOB, TIM = (-.85, 0), (.95, 0)
HX, HY, HR = -4.10, 2.22, 5                                    # the cottage: middle of its front, turn
LAMPS = [(-2.92, .50), (3.00, .50)]; LH = 1.62                 # the two lanterns and the height of their posts
gz = lambda x, y: 0.0

def dome(r, h, m, loc, n=8, wide=1.0): return lathe([(r*.93, -h*.30), (r, .0), (r*.74, h*.62), (0, h)], m, loc, n=n, sc=(wide, 1, 1), smooth=180)
def rod(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, n=10): return lathe([(r, 0), (r2 or r, h), (0, h+.004)], m, loc, rot, n=n)
def gable(p, m, x, w, y0, y1, z, rise, over, k, snow=.2, th=.06, n_=4):
    """a small roof with its gable to the front (as in house.py, with fewer points)"""
    for s in (-1, 1):
        a = math.atan2(rise, w/2); S = math.hypot(rise, w/2)+over; q = Vector((-s*math.cos(a), 0, math.sin(a))); n = Vector((s*math.sin(a), 0, math.cos(a))); c = Vector((x, (y0+y1)/2, z+rise))-q*(S/2)+n*(th/2)
        box((S, y1-y0, th), m, c, (0, s*math.degrees(a), 0), bevel=.012, seg=1, grain=1); soft((S+.03, y1-y0+.05, snow), p.snow, c+n*(th/2+snow*.36), (0, s*math.degrees(a), 0), k=4.4, puff=.10, n=n_, wr=.02, seed=k+s)
def snowy(x, y):
    """height of the snow: flat round the snowmen, soft banks at the sides, higher far away"""
    x, y = np.asarray(x, float), np.asarray(y, float); d = np.hypot(np.maximum(np.abs(x)-2.6, 0), np.maximum(np.maximum(y-.9, -1.9-y), 0)); far = smooth(4.5, 16, np.hypot(x*.8, y*.8)); near = 1-.75*smooth(6, 16, y)
    dip = .60*smooth(2.7, 4.6, y)*(1-smooth(3.0, 5.0, np.abs(x)))*(1-smooth(9, 14, y))          # behind the fence the snow goes down: nothing white behind the heads
    return smooth(0, 1.7, d)*(.07+.075*waves(x*1.1, y*1.1))-dip+far*near*(.55+.5*waves(x*.3, y*.3))
at_ = lambda x, y, dz=0.0: (x, y, float(snowy(x, y))+dz)
def relief(path):
    """feet and the way of a rolled snowball: only the light sees them"""
    shop.IN = IN; D = shop.relief(path); s = 60; x0, x1, y0, y1 = IN; X, Y = np.meshgrid(np.linspace(x0, x1, int((x1-x0)*s)), np.linspace(y0, y1, int((y1-y0)*s)))
    def foot(P, step=.36):
        P = [Vector((*p, 0)) for p in P]; L = sum((b-a).length for a, b in zip(P, P[1:])); n = int(L/step)
        for i in range(n):
            p, t = at(P, (i+.5)/n); c = p+Vector((t.y, -t.x, 0))*(.085 if i % 2 else -.085); dx, dy = X-c.x, Y-c.y; f = dx*t.x+dy*t.y; g = dx*t.y-dy*t.x; q = np.hypot(f/.115, g/(.056+.012*np.clip(f/.1, -1, 1))); D[:] = np.minimum(D, D*.3-.034*np.clip((1.12-q)/.35, 0, 1)*(q < 1.12)+(q >= 1.12)*D*.7)+.008*np.exp(-((q-1.3)/.2)**2)
    foot([(-4.0, 2.0), (-3.55, .9), (-2.4, .75), (-1.6, .35)]); foot([(-1.5, -.45), (-.2, -.75), (.25, -.35)]); foot([(.2, .55), (1.2, .85), (2.2, 1.1), (2.4, 1.9)]); foot([(1.75, -.35), (2.5, -1.3), (3.6, -2.1), (4.6, -2.6)]); foot([(-4.6, -1.6), (-3.2, -1.7), (-2.2, -1.55), (-.6, -1.75)])
    q = np.abs(Y-(1.45+.22*np.sin(X*1.3+.5))); D -= .020*np.clip((.20-q)/.16, 0, 1)*smooth(-2.2, -1.7, X)*(1-smooth(1.2, 1.7, X))           # a snowball was rolled here
    np.save(path, D.astype('f4')); return D
def snow_relief(m, path): shop.IN = IN; import park; old = park.IN; park.IN = IN; park.snow_relief(m, path); park.IN = old

def ground(p):
    x0, x1, y0, y1 = IN; g = M('#d3dfee', '#f8fbff', 'clay', .36, sheen=.5)
    with using(grp='S', isl='ground', w=.62): o = grid_surface([[(x, y, float(snowy(x, y))) for y in np.linspace(y0, y1, 31)] for x in np.linspace(x0, x1, 49)], g, smooth=180); o['sheet'] = 1
    # the wide snow: a net with a hole for the fine part; its rim goes on .16 under the fine snow, so that no crack shows
    e = .16; out = [.4, .9, 1.6, 2.6, 4, 6.5, 10, 15, 23]; X = [x0-a for a in out[::-1]]+[x0, x0+e]+list(np.linspace(x0, x1, 25))[1:-1]+[x1-e, x1]+[x1+a for a in out]; Y = [y0-a for a in (11, 6.5, 3.6, 1.6, .5)]+[y0, y0+e]+list(np.linspace(y0, y1, 16))[1:-1]+[y1-e, y1]+[y1+a for a in (.5, 1.1, 1.9, 2.8, 4, 5.6, 7.6, 10, 13.6, 18, 30)]; v = []; f = []; m = len(Y); hole = lambda x, y, d=0: x0+d < x < x1-d and y0+d < y < y1-d
    for x in X:
        for y in Y: v.append((x, y, float(snowy(x, y))-(.03 if hole(x, y, .01) else .02 if hole(x, y, -.01) else 0)))
    for i in range(len(X)-1):
        for j in range(m-1):
            if not hole((X[i]+X[i+1])/2, (Y[j]+Y[j+1])/2, e): f.append((i*m+j, i*m+m+j, i*m+m+j+1, i*m+j+1))
    o = obj(mesh(v, f, [c for q in f for c in [(v[k][0], v[k][1]) for k in q]]), p.snow2, smooth=180, uv=1); o['sheet'] = 1

W_, D_, H_, RISE = 2.9, 2.4, 1.76, 1.14                        # the cottage: width, depth, height of the walls and of the roof
def pane(p, m, x, z, a, b, k=0, shut=True):
    """a warm window with a frame, a cross, shutters, a sill with snow"""
    box((a, .06, b), p.win, (x, -.02, z), bevel=.01, seg=1); y = -.075
    for q, r, ox, oz in ((a+.16, .085, 0, b/2+.04), (.08, b+.02, -a/2-.035, 0), (.08, b+.02, a/2+.035, 0)): box((q, .15, r), p.cream, (x+ox, y+.005, z+oz), bevel=.02, seg=1)
    box((.034, .05, b), p.cream, (x, y+.01, z), bevel=.01, seg=1); box((a, .05, .034), p.cream, (x, y+.014, z+.04), bevel=.01, seg=1); box((a+.26, .24, .07), p.cream, (x, y-.035, z-b/2-.035), bevel=.02, seg=1, grain=0); snowcap((x-a/2-.08, y-.045, z-b/2-.004), (x+a/2+.08, y-.045, z-b/2-.004), .16, .07, p.snow, over=.02, n=10, m=8, seed=k, drip=.05)
    if shut:
        for s in (-1, 1):
            with G((x+s*(a/2+.155), -.115, z), (0, 0, s*6)): box((.15, .035, b+.02), m.shut, bevel=.012, seg=1, grain=2); [box((.10, .02, b*.36), m.shut2, (0, -.018, q*b*.23), bevel=.008, seg=1, grain=2) for q in (-1, 1)]
def cottage(p, m):
    """a small house of round logs; its front stands at y = 0"""
    with G((HX, HY, -.02), (0, 0, HR)):
        n = 9; s = H_/n; L = W_/2; wx, wz, wa, wb = .98, .86, .56, .62; dx, da, dh = -.32, .66, 1.36; vx, va = -1.05, .34
        with using(grp='S', w=.62):
            for i in range(n):                                                                                       # the logs of the front leave the door and the windows free
                z = (i+.5)*s; cut = [(dx-da/2-.05, dx+da/2+.05)]*(z < dh)+[(wx-wa/2-.03, wx+wa/2+.03)]*(abs(z-wz) < wb/2+.04)+[(vx-va/2-.03, vx+va/2+.03)]*(abs(z-wz-.04) < .26); x = -L-.10*(i % 2)
                for a, b in sorted(cut)+[(L+.10*(i % 2), 0)]:
                    if a-x > .04: o = box((a-x, .20, s*.99), m.log[i % 3], ((a+x)/2, .05, z), bevel=.075, seg=2, grain=0); o['tint'] = R.uniform(.94, 1.07)
                    x = b
            for i in range(n):
                for sg in (-1, 1): o = box((.20, D_+.10+.16*(i % 2 == 0), s*.99), m.log[(i+1) % 3], (sg*(L-.08), D_/2+.03, (i+.5)*s), bevel=.075, seg=2 if sg > 0 else 1, grain=1); o['tint'] = R.uniform(.94, 1.07)
        for i in range(n):
            box((W_, .16, s*.99), m.log[i % 3], (0, D_-.05, (i+.5)*s), bevel=.06, seg=1, grain=0)
            for sg in (-1, 1):                                                                                       # pale ends of the logs at the corners
                if i % 2 == 0: lathe([(.078, 0), (.072, .014), (0, .016)], m.ends, (sg*(L-.08), -.076, (i+.5)*s), (90, 0, 0), n=10)
        box((W_-.2, .05, H_-.02), m.dark, (0, .13, H_/2), bevel=.004, seg=1); box((W_-.3, D_-.3, .05), m.dark, (0, D_/2, H_-.03), bevel=.004, seg=1); prism([(-D_/2-.02, 0), (D_/2+.02, 0), (0, RISE)], W_-.06, m.log[1], (L-.03, D_/2, H_-.01), (0, 0, 90), bevel=.015)
        snowcap((-L-.05, -.13, 0), (dx-da/2-.10, -.13, 0), .42, .16, p.snow, seed=3, n=12); snowcap((dx+da/2+.12, -.13, 0), (L+.08, -.13, 0), .42, .17, p.snow, seed=4, n=16); snowcap((L+.12, -.1, 0), (L+.12, D_+.1, 0), .5, .22, p.snow2, seed=6, n=9, m=7); snowcap((-L-.12, -.1, 0), (-L-.12, D_+.1, 0), .5, .22, p.snow2, seed=7, n=8, m=6)
        # door, windows
        with using(grp='S', w=.8): box((da+.16, .16, dh+.08), p.cream, (dx, -.03, dh/2+.03), bevel=.03, grain=2); box((da-.02, .10, dh-.03), m.door, (dx, -.085, dh/2), bevel=.03, grain=2)
        [box((.25, .03, .50), m.door2, (dx+q*.145, -.140, .36), bevel=.014, seg=1, grain=2) for q in (-1, 1)]; ball(.032, p.gold, (dx+.25, -.17, .72), n=12); wreath(p, (dx, -.18, .98), .155); box((da+.42, .44, .15), p.honey, (dx, -.29, .095), bevel=.03, seg=1, grain=0); snowcap((dx-.44, -.05, dh+.105), (dx+.44, -.05, dh+.105), .16, .075, p.snow, over=.02, n=12, m=8, seed=9, drip=.04)
        pane(p, m, wx, wz, wa, wb, 1); pane(p, m, vx, wz+.04, va, .46, 2, False); glow(wx, -.25, wz, 6, .55); glow(vx, -.25, wz, 6, .30)
        # the roof with its thick snow, icicles, the chimney
        z = H_+.03; rw = W_+.50; hs.roof_side(p, m.roof, rw, 0, z, D_/2, z+RISE, .32, 3, th=.09, snow=.32, n_=8); hs.roof_side(p, m.roof, rw, D_, z, D_/2, z+RISE, .32, 8, th=.09, snow=.32, n_=4); snowcap((-rw/2+.02, D_/2, z+RISE+.12), (rw/2-.02, D_/2, z+RISE+.12), .50, .24, p.snow, over=.04, n=24, seed=4); a = math.atan2(RISE, D_/2); ey, ez = -.32*math.cos(a), z-.32*math.sin(a)
        for i in range(16): q = R.uniform(.05, .13)*(1 if i % 5 else 1.5); lathe([(0, -q), (.011, -q*.6), (.023, 0), (0, .02)], p.ice, (-rw/2+.06+(rw-.12)*(i+.5)/16, ey+.02, ez+.05), n=6)
        for k, y in ((3, ey+.03), (6, D_-ey-.03)): snowcap((-rw/2, y, ez+.11), (rw/2, y, ez+.11), .28, .22, p.snow, over=.05, n=26, m=7, seed=k, drip=.10)
        for sg in (-1, 1):
            for t in (1, -1): S = math.hypot(RISE, D_/2)+.31; box((.07, S, .17), p.cream, (sg*(rw/2-.01), D_/2-t*math.cos(a)*S/2, z+RISE-math.sin(a)*S/2+.02), (t*math.degrees(a), 0, 0), bevel=.02, seg=1, grain=1)
        # a dormer with a round warm window
        gw, gy, gb, gh = .92, .06, .40, .54; gx = .10; g0 = H_+.23
        box((gw, 1.0, gb), m.log[0], (gx, gy+.5, g0+gb/2), bevel=.02, seg=1, grain=0); prism([(-gw/2, 0), (gw/2, 0), (0, gh)], 1.0, m.log[0], (gx, gy, g0+gb-.01), bevel=.015); gable(p, m.roof, gx, gw, gy-.18, 1.15, g0+gb-.02, gh, .20, 5, .20, .06, 5); aa = math.atan2(gh, gw/2); S = math.hypot(gh, gw/2)+.20
        for sg in (-1, 1): box((S, .05, .11), p.cream, (gx+sg*math.cos(aa)*S/2, gy-.185, g0+gb+gh-math.sin(aa)*S/2+.005), (0, sg*math.degrees(aa), 0), bevel=.016, seg=1, grain=0)
        snowcap((gx, gy-.20, g0+gb+gh+.055), (gx, 1.05, g0+gb+gh+.075), .24, .13, p.snow, over=.02, n=12, seed=6)
        box((.15, .06, .15), p.cream, (gx, gy-.185, g0+gb+gh-.035), (0, 45, 0), bevel=.016, seg=1)
        with G((gx, gy-.005, g0+gb+.075)): cyl(.205, .08, p.cream, (0, .03, 0), (90, 0, 0), n=26, bevel=.02); cyl(.155, .04, p.win, (0, -.035, 0), (90, 0, 0), n=22, bevel=.006); box((.31, .04, .026), p.cream, (0, -.078, 0), bevel=.007, seg=1); box((.026, .04, .31), p.cream, (0, -.078, 0), bevel=.007, seg=1); glow(0, -.18, 0, 6, .32)
        br = [M('#a8604a', '#cc8468', 'clay', 1.6), M('#9b5643', '#bd755c', 'clay', 1.6)]
        with G((.98, 1.42, 0)):
            for i in range(6): box((.42+.012*(i % 2), .38+.012*(i % 2), .15), br[i % 2], (0, 0, H_+.86+.153*i), bevel=.022, seg=1, grain=0)
            q = H_+.86+.153*5+.10; box((.54, .50, .09), p.cream, (0, 0, q), bevel=.03, seg=1, grain=0); cyl(.11, .17, br[0], (0, 0, q+.03), n=14); [snowcap((-.24, y, q+.045), (.24, y, q+.045), .19, .10, p.snow, over=.03, n=8, m=8, seed=i) for i, y in enumerate((-.14, .15))]; c = where(0, 0, q+.22); cottage.chimney = [c.x, c.z, -c.y]
        cord = M('#23382f', '#37554a', 'clay', 2); [string(sag((-rw/2+.05+rw/3*i, ey-.02, ez-.02), (-rw/2+.05+rw/3*(i+1)-.1/3, ey-.02, ez-.02), .08, 10), 6, .045, i, cord, .045) for i in range(3)]           # lights under the roof

def curve(P, n=40):
    """a soft line through points on the ground"""
    P = [np.array(q, float) for q in P]; P = [2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; r = []
    for i in range(1, len(P)-2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = P[i-1:i+3]; r.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    r.append(P[-2]); return [Vector(at_(*q)) for q in r]
def fence_round(p, m, P, h, posts, seed=0):
    """a fence of rounded boards with little caps of snow; h(x) = its height"""
    P = curve(P); L = sum((b-a).length for a, b in zip(P, P[1:])); n = round(L/.198); rg = random.Random(seed); f = lambda u: at(P, min(max(u, 0), 1))
    for i in range(n):
        c, t = f((i+.5)/n); az = math.degrees(math.atan2(t.y, t.x)); H = h(c.x)*rg.uniform(.965, 1.03); w = .066
        with G(c, (rg.uniform(-1.5, 1.5), rg.uniform(-1.6, 1.6), az)): o = prism([(-w, -.03), (w, -.03), (w, H-.075), (w*.78, H-.025), (w*.38, H-.003), (-w*.38, H-.003), (-w*.78, H-.025), (-w, H-.075)], .036, m.fence[i % 3], (0, -.018, 0), bevel=0); o['grain'] = 2; lathe([(.066, -.028), (.072, 0), (.052, .034), (0, .046)], p.snow, (0, 0, H-.022), n=8, sc=(1.08, .74, 1), smooth=180)
    k = max(2, round(L/.5)); Q = [f(i/k)[0] for i in range(k+1)]
    for z in (.30, .72): grid_surface([[q+Vector((0, 0, z*h(q.x)+b))+Vector((f(i/k)[1].y, -f(i/k)[1].x, 0))*-a for a, b in ((.016, -.04), (.055, -.04), (.055, .04), (.016, .04))] for i, q in enumerate(Q)], m.fence[0], cv=True, smooth=40)
    for i in range(posts+1):
        c, t = f(i/posts); H = h(c.x)+.10; rod(.064, H+.05, m.post, c-Z*.05, r2=.056); dome(.080, .062, p.snow, c+Z*(H-.004), 10)
    for i in range(posts+posts//2): a, b = f(i/(posts+posts//2))[0], f((i+1)/(posts+posts//2))[0]; snowcap(a+Vector((0, -.06, -.02)), b+Vector((0, -.06, -.02)), .30, .085+.03*(i % 3), p.snow, over=.04, n=max(5, int((b-a).length*5)), m=6, seed=seed+i)
    return f
FH = lambda x: .52+.24*float(smooth(1.45, 2.5, abs(x)))         # behind the snowmen the fence is low

def board(p, m, c, word, trim):
    x, y, z = c
    with G((x, y, 0)):
        lathe([(.034, 0), (.034, .125), (.034, .19), (.034, .50), (0, .504)], m.post, (0, .050, -.05), n=10)
        with using(grp='S', w=1.0): box((.62, .040, .32), trim, (0, 0, z), bevel=.018, grain=0); box((.555, .020, .255), m.sign, (0, -.018, z), bevel=.008, grain=0)
        q = letter(word, .205, m.ink, (0, -.036, z-.002), .010).modifiers.new('d', 'DECIMATE'); q.decimate_type = 'DISSOLVE'; q.angle_limit = math.radians(11); snowcap((-.28, 0, z+.150), (.28, 0, z+.150), .085, .055, p.snow, over=.016, n=14, m=8, seed=ord(word[0]), drip=.035); [lathe([(.013, 0), (.009, .006), (0, .008)], p.gold, (s*.254, -.027, z+q*.104), (90, 0, 0), n=8) for s in (-1, 1) for q in (-1, 1)]
    snowcap((x-.17, y+.03, -.015), (x+.17, y+.03, -.015), .20, .07, p.snow, over=.03, n=9, seed=ord(word[0]))

def sledge(p, m):
    for sx in (-1, 1): tube([(sx*.19, .62, .045), (sx*.19, .1, .035), (sx*.19, -.40, .035), (sx*.19, -.60, .08), (sx*.19, -.73, .20), (sx*.19, -.69, .32), (sx*.19, -.60, .33)], .024, m.redc, 8); [rod(.02, .22, m.post, (sx*.19, y, .04), n=8) for y in (-.35, .05, .45)]
    for i in range(5): box((.085, 1.12, .03), p.honey, (-.19+.095*i, .06, .275), bevel=.012, seg=1, grain=1)
    [box((.46, .06, .04), p.oak, (0, y, .25), bevel=.012, seg=1) for y in (-.40, .45)]; tube([(-.19, -.68, .33), (0, -.70, .345), (.19, -.68, .33)], .018, p.oak, 7); soft((.42, .56, .12), m.knit, (0, .24, .35), k=3.4, puff=.25, n=4); tube([(-.17, -.70, .32), (-.13, -.95, .10), (.0, -1.12, .03), (.18, -1.10, .03), (.22, -.92, .10), (.17, -.70, .32)], .013, m.rope, 6)
    snowcap((-.02, -.36, .285), (.0, -.10, .285), .26, .05, p.snow, over=.03, n=7, m=8, seed=2)
def bullfinch(p, m):
    ball(.062, m.breast, (0, 0, .072), (.95, 1.05, 1), 12); ball(.060, m.wing, (0, .016, .080), (1.02, 1.05, .98), 12); ball(.042, m.black, (0, -.018, .138), (1, 1, .85), 10); ball(.036, m.breast, (0, -.034, .112), (1, .8, .8), 8); lathe([(0, 0), (.013, 0), (0, .026)], p.gold, (0, -.054, .136), (100, 0, 0), n=8); [ball(.0072, p.cream, (s*.026, -.048, .148), n=6) for s in (-1, 1)]; box((.036, .10, .014), m.black, (0, .095, .066), (14, 0, 0), bevel=.006, seg=1); [ball(.040, m.black, (s*.054, .024, .078), (.32, 1.2, .75), 8) for s in (-1, 1)]
def bird_house(p, m):
    """on a tall post: a little house with a round hole, a snowy roof, a ledge with grain, two bullfinches"""
    rod(.048, 1.16, m.post, (0, 0, -.05), r2=.040); [tube([(s*.20, 0, 1.10), (s*.03, 0, .90)], .018, p.oak, 6) for s in (-1, 1)]; w, d, h, g = .34, .30, .27, .19; z = 1.14
    box((.62, .50, .035), p.honey, (0, -.04, z-.018), bevel=.012, seg=1, grain=0)
    with using(grp='S', w=.9): box((w, d, h), m.blue, (0, .04, z+h/2), bevel=.012, seg=1, grain=2); prism([(-w/2, 0), (w/2, 0), (0, g)], d, m.blue, (0, .04-d/2, z+h-.012), bevel=.008)
    cyl(.072, .018, p.cream, (0, .04-d/2+.004, z+.155), (90, 0, 0), n=20, bevel=.006); cyl(.052, .010, m.hole, (0, .04-d/2-.012, z+.155), (90, 0, 0), n=18, bevel=.002); tube([(0, .04-d/2, z+.055), (0, .04-d/2-.09, z+.055)], .010, p.oak, 6)
    gable(p, m.redw, 0, w, .04-d/2-.09, .04+d/2+.07, z+h-.015, g, .09, 7, .10, .028, 3); snowcap((0, .04-d/2-.10, z+h+g+.045), (0, .04+d/2+.08, z+h+g+.045), .13, .07, p.snow, over=.015, n=9, m=8, seed=3); snowcap((-.28, -.24, z), (-.07, -.24, z), .07, .03, p.snow, over=.01, n=6, m=6, seed=1); [ball(.012, p.mand, (.20+.028*(i % 3), -.215+.03*(i//3), z+.008), n=6) for i in range(6)]
    with G((.235, -.14, z-.004), (0, 0, -48), 1.35): bullfinch(p, m)
    with G((-.02, -.10, z+h+g+.098), (0, 0, 42), 1.35): bullfinch(p, m)
    snowcap((-.15, 0, -.02), (.15, 0, -.02), .30, .12, p.snow, n=8, seed=4)
def tools(p, m):
    """a shovel and a broom lean on the fence"""
    with G((2.13, 2.00, .05), (-13, -7, 0)): rod(.020, 1.02, m.pale, (0, 0, .20), n=8); box((.16, .045, .045), p.oak, (0, 0, 1.22), bevel=.016, grain=0); o = soft((.31, .045, .34), m.redc, (0, -.005, .13), k=5, n=3); box((.05, .06, .16), p.oak, (0, -.012, .30), bevel=.012, seg=1)
    with G((2.45, 1.99, .06), (-13, 6, 0)):
        rod(.019, .95, m.post, (0, 0, .34), n=8); A = Leaves(); rg = random.Random(3)
        for i in range(30): a = i*2.4; q = .055*math.sqrt((i+.5)/30); A.add((q*math.cos(a), q*.7*math.sin(a), .40), (q*2.6*math.cos(a), q*1.5*math.sin(a), -.40), (math.cos(a), math.sin(a), .01), .39*rg.uniform(.9, 1.05), .020, .012, 0, 3, 4)
        A.done(m.straw); torus(.052, .013, m.redc, (0, 0, .375), n=16, m=6, sc=(1, .8, 1))
def snowballs(p):
    r = .125; k = 0
    for l, (n, z) in enumerate(((3, 0), (2, 1), (1, 2))):                                                          # a little pyramid
        for i in range(n):
            for j in range(n): x, y = 2.92+(i-(n-1)/2)*r*1.94, -.62+(j-(n-1)/2)*r*1.94; rough(ball(r, p.snow, at_(x, y, r*.9+z*r*1.42), n=10), .07, 7, k); k += 1
    for x, y, s in ((2.62, -1.12, .10), (3.42, -.98, .115), (-2.50, 1.22, .13), (-2.27, 1.36, .10)): rough(ball(s, p.snow, at_(x, y, s*.82), n=10), .08, 8, k); k += 1

def deco_tree(p, H, Rb):
    """the small decorated fir of the yard: glass balls, lights, a star"""
    tips = fir_shape(p, H, Rb, 6, .92, True, .19, z0=.46); w_ = _par_()
    for n, (e, o, u) in enumerate(tips):
        q = (n*7) % 5
        if q < 2 and .05 < u < .97 and e.z > .3: s = .062*(1-.25*u); ball(s, p.balls[n % 4], e+o*.02-Z*(s*1.25), n=9)
        elif q in (2, 4) and e.z > .12: c = w_@(e+o*.03+Z*.03); BULBS.append((c.x, c.y, c.z, n % 5, .034))
    shop.star5(.18, .05, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), (0, -.02, H+.10)); c = w_@Vector((0, 0, H+.10)); BULBS.append((c.x, c.y, c.z, 6, .3))
def garden(p, m):
    fence_round(p, m, [(-2.62, 2.40), (-1.2, 2.34), (.6, 2.36), (2.4, 2.38), (4.0, 2.22), (5.1, 1.55), (5.65, .55), (5.9, -.6)], FH, 7, 1); fence_round(p, m, [(-5.72, 2.55), (-6.25, 1.75), (-6.4, .7), (-6.45, -.5)], FH, 3, 5)
    board(p, m, (-1.50, -.95, .30), 'Bob', p.berryw); board(p, m, (1.62, -.95, .30), 'Tim', p.greenw)
    for i, (x, y) in enumerate(LAMPS):
        with G(at_(x, y, -.03)): street_lamp(p, LH, True, i)
    with G(at_(-3.62, -.62), (0, 0, 38)): sledge(p, m)
    with G(at_(2.80, 1.52), (0, 0, -8)): bird_house(p, m)
    with G(at_(4.22, 1.28, -.02)): deco_tree(p, 2.05, .78); snowcap((-.4, 0, 0), (.4, .1, 0), .8, .16, p.snow, n=9)
    tools(p, m); snowballs(p)
    # a string of lights from the chimney to two tall posts, high over the heads
    cord = M('#23382f', '#37554a', 'clay', 2); P = [(2.60, 2.18), (5.05, 1.95)]; c = cottage.chimney; top = [Vector((c[0]+.2, -c[2]-.15, c[1]-.20))]
    for i, (x, y) in enumerate(P):
        with G(at_(x, y, -.04)): rod(.050, 3.10, m.post, (0, 0, 0), r2=.038); ball(.066, p.gold, (0, 0, 3.12), n=12); ball(.062, p.snow, (0, 0, 3.17), (1, 1, .55), 10); snowcap((-.13, 0, 0), (.14, 0, 0), .30, .13, p.snow, n=7, seed=i)
        with G(at_(x, y-.055, 2.78)): bow(p.berry, (0, 0, 0), .50)
        top.append(Vector(at_(x, y, 3.04)))
    string(sag(top[0], top[1], .46, 26), 17, .055, 0, cord, .06); string(sag(top[1], top[2], .22, 14), 8, .055, 2, cord, .06)

def build():
    reset(); BULBS.clear(); p = palette(); m = P_()
    m.log = [M(a, b, 'wood', .8, gloss=.12) for a, b in (('#b87a48', '#e6b27a'), ('#ad6f40', '#dca66e'), ('#c08350', '#ecbb86'))]; m.ends = M('#d2a672', '#f2d2a2', 'wood', 1.2); m.dark = M('#6b3a24', '#8b5236', 'wood', .7); m.roof = M('#6d2430', '#96404a', 'wood', 1, gloss=.12); m.door = M('#27583f', '#4b8a64', 'wood', .8, gloss=.25); m.door2 = M('#1f4835', '#3d7756', 'wood', .8, gloss=.25)
    m.shut = M('#8e2a34', '#b9444c', 'wood', .8, gloss=.14); m.shut2 = M('#a03640', '#c9555c', 'wood', .8, gloss=.14); m.fence = [M(a, b, 'wood', .9, gloss=.10) for a, b in (('#27564f', '#467d73'), ('#23504a', '#41766c'), ('#2c5e56', '#4d857a'))]; m.post = M('#6f4a33', '#9c6f4c', 'clay', 1.2, gloss=.15); m.pale = M('#d8b98e', '#f1dcba', 'clay', 1, gloss=.2)
    m.sign = M('#ecdcbc', '#fdf3de', 'wood', .8, gloss=.1); m.ink = M('#33243a', '#4a3650', 'clay', 1, gloss=.2); m.redc = M('#a42c36', '#cc4a50', 'clay', 1, gloss=.6); m.redw = M('#8e2a34', '#b9444c', 'wood', 1, gloss=.12); m.knit = M('#c9702c', '#eda05a', 'knit', 2.0, sheen=.6); m.rope = M('#c8b08a', '#eddcba', 'knit', 3); m.straw = M('#b98a42', '#e6c07c', 'felt', 2); m.blue = M('#4f7f8c', '#80b1ba', 'wood', 1, gloss=.1); m.hole = M('#2a1c1c', '#3c2a2a')
    m.breast = M('#b5323a', '#dc5c58', 'felt', 2, sheen=.5); m.wing = M('#6a7384', '#98a2b2', 'felt', 2, sheen=.5); m.black = M('#23232c', '#3a3a46', 'felt', 2, sheen=.3)
    ground(p); cottage(p, m); garden(p, m)
    with G((0, 60, 0)): 
        q = P_(); q.dark = p.dark; q.pine = [M('#17403a', '#2f6657', 'felt', 2.2, sheen=.4), M('#1b4840', '#37705f', 'felt', 2.2, sheen=.4), M('#143a36', '#2b5d51', 'felt', 2.2, sheen=.4)]; q.snow = M('#7f95ba', '#a3b7d6', 'clay', .6, sheen=.4); fir_shape(q, tiers=7, dense=.8)           # the wood behind the snowmen is dark and calm, with blue snow
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

FIRS = [(-1.9, 5.7, 1.5), (-.45, 6.2, 1.75), (1.05, 5.8, 1.6), (2.35, 6.4, 1.85), (3.75, 4.05, 1.25), (5.0, 3.7, 1.35), (4.0, 6.4, 1.9), (6.4, 3.3, 1.6), (7.0, .8, 1.35), (6.9, 5.8, 2.0), (-6.6, 3.9, 1.6), (-5.6, 6.0, 1.9), (-3.7, 6.3, 1.7), (-7.6, 1.2, 1.4), (-8.6, 4.6, 2.0), (9.4, 3.2, 1.9), (.4, 8.6, 2.1), (2.6, 9.4, 2.2), (5.4, 9.0, 2.2), (-7.2, 9.0, 2.2), (9.6, 9.0, 2.2), (-10.6, .2, 1.7), (10.6, -1.4, 1.6)]
GRID = dict(x=-2.2, y=-1.2, d=.4, nx=12, ny=7, z=(.10, .60, 1.10, 1.60, 2.10, 2.60))
ISL = dict(ground=(0, 1))

def extra():
    """everything in the axes of the page: x, height, -y"""
    r = lambda a: [round(float(q), 3) for q in a]; return dict(firs=[[round(x, 2), round(float(snowy(x, y))-.10, 2), round(-y, 2), s] for x, y, s in FIRS], bob=[BOB[0], 0, 0], tim=[TIM[0], 0, 0], chimney=r(cottage.chimney))

def light(which):
    """sky = blue dusk, moon = from behind, lamp = the two lanterns, town = the windows of the cottage, fill = a soft light from the front, key = the main warm-white light, bulb = the strings of lights"""
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.55, -1, -.80), 3.0, '#a9c2ff', 2.5)
    if which == 'lamp':
        for x, y in LAMPS: lamp(at_(x, y, LH+.13), 52, '#ffb866', .14)
    if which == 'town':
        a = math.radians(HR); g = lambda u, v, z: (HX+u*math.cos(a)+v*-math.sin(a), HY+u*math.sin(a)+v*math.cos(a), z); area(g(.98, -.16, .90), g(.98, -2.0, .1), (.55, .6), 26, '#ffb060'); area(g(-1.05, -.16, .92), g(-1.05, -2.0, .1), (.32, .45), 11, '#ffb060'); lamp(g(.10, -.35, 2.45), 5, '#ffb060', .15)
    if which == 'fill': area((0, -8.5, 3.6), (0, 1.5, .9), (7.5, 2.0), 210, '#ffe9d2')
    if which == 'key':
        for loc, tgt, cone in ((KEY, KEYAT, None), ((-15.0, 48.5, 15.0), (0, 60, 1.2), 16)):
            o = area(loc, tgt, (2.2, 2.2), 1.0, '#ffe6c6') if cone is None else None
            if cone: l = bpy.data.lights.new('s', 'SPOT'); l.spot_size = math.radians(cone); l.spot_blend = .2; l.shadow_soft_size = 1.1; l.color = lin('#ffe6c6'); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            l = o.data; l.use_nodes = True; nt = l.node_tree; e = nt.nodes['Emission']; f = nt.nodes.new('ShaderNodeLightFalloff'); f.inputs['Strength'].default_value = 1.0; nt.links.new(f.outputs['Constant'], e.inputs['Strength']); l.energy = 15 if cone is None else 60

# name: target, yaw, pitch, distance, field of view, picture
VIEW = {'page': ((0, 0, 1.25), 0, 8, 6.9, 37, (960, 660)), 'wide': ((0, 0, 1.30), 0, 8, 8.4, 50, (1200, 620)), 'left': ((-3.3, 1.0, 1.2), 6, 9, 6.0, 36, (960, 660)), 'right': ((3.3, .8, 1.1), -6, 9, 5.4, 36, (960, 660)), 'top': ((0, 3, 0), -12, 48, 22, 36, (960, 660)), 'back': ((0, 2, 1), 165, 20, 16, 36, (960, 660)), 'signs': ((0, -.95, .35), 0, 10, 4.6, 40, (1000, 420)), 'cot': ((-3.9, 2.4, 1.7), 10, 10, 6.4, 36, (960, 660)), 'bird': ((2.8, 1.4, 1.35), -10, 6, 3.0, 30, (700, 620)), 'side': ((0, .5, 1), 62, 12, 10, 36, (960, 660)), 'far': ((0, 2, 2), 0, 14, 17, 40, (1100, 660)), 'rim': ((0, -3.3, 0), 0, 14, 5.0, 60, (1300, 420)), 'riml': ((-4.8, -1.0, 0), 0, 14, 6.0, 40, (900, 500)), 'rimr': ((4.8, -1.0, 0), 0, 14, 6.0, 40, (900, 500))}
def dolls():
    w = M('#e8eef6', '#ffffff', 'clay', .6); c = M('#b5323a', '#dc5c58', 'knit', 2); g = M('#2a5b46', '#4b8769', 'knit', 2)
    for (x, y), k in ((BOB, c), (TIM, g)):
      with G((x, y, 0), (0, 0, 0), 1.18): x = y = 0; ball(.36, w, (x, y, .32), (1, 1, .92), 24); ball(.27, w, (x, y, .76), n=22); ball(.21, w, (x, y, 1.08), n=22); lathe([(.20, 1.16), (.19, 1.28), (.10, 1.38), (0, 1.40)], k, (x, y, 0)); ball(.022, M('#22202a'), (x-.07, y-.19, 1.12)); ball(.022, M('#22202a'), (x+.07, y-.19, 1.12)); tube([(x-.24, y, .80), (x-.6, y, 1.0)], .02, M('#6b4630')); tube([(x+.24, y, .80), (x+.6, y, 1.0)], .02, M('#6b4630'))

if __name__ == '__main__':
    build(); dg = bpy.context.evaluated_depsgraph_get(); T = {g: sum(len(o.evaluated_get(dg).data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == g) for g in 'SV'}; print('triangles', T, extra())
    top = max((o.matrix_world@Vector(c)).z for o in bpy.context.scene.objects if o.type == 'MESH' and o.matrix_world.translation.y < 45 for c in o.bound_box); print('highest', round(top, 2)); BB = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent and abs(o.parent.location.y-60) < .1]
    rl = f'{sys.argv[2]}_relief.npy'; relief(rl); snow_relief([q for q in bpy.data.materials if q.get('i') is not None and MATS[q['i']]['scale'] == .36][0], rl); [light(k) for k in ('key', 'lamp', 'town', 'fill', 'moon')]; world('#2f4d92', .55); dolls()
    for x, y, s in FIRS:
        for o in BB: c = o.copy(); bpy.context.scene.collection.objects.link(c); c.parent = None; c.matrix_world = Matrix.Translation((x, y, float(snowy(x, y))-.10))@Matrix.Rotation(x*7, 4, 'Z')@Matrix.Scale(s, 4)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['page']): t, y, q, d, fv, rs = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, fv, rs, samples=int(os.environ.get('SPP', 12)))
