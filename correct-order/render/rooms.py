"""The house of exercise 5: four rooms, one for each sentence, and the front of the house with its ball run.
A room is still at first. A red ball rolls in along a brass rail and sets something off (NC frames), then life goes on in a loop (NL frames)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../interrogative-negative/render'))
import theatre, toy
from theatre import *

CAM = dict(span=5.2, target=(0, 0, .55), elev=9)
ASPECT = 1.45
YW = 1.25                                                   # the back wall
BRASS, CREAM = '#e2ab42', '#fbf3e3'
K = .74
toy.LOOK.update(sam=dict(toy.LOOK['sam'], hair='#3a2620', top='#4f8fc4', stripe='#f7ead2', bottom='#4a5378'))


# ───────────────────────── what all rooms share ─────────────────────────
def walls(wall, lower, floor=('#dca873', '#c0864f'), rail=.72):
    for i in range(17):
        at(rbox(.372, .06, 5.6, .010, plank(*floor, i % 5)), ((i - 8) * .375, YW - 2.75, -.03), (pi / 2, 0, 0))
    at(rbox(6.6, .05, 3.4, .01, flat(wall)), (0, YW + .03, 1.6))
    for i in range(22):
        at(rbox(.285, .024, rail, .012, flat(lower)), ((i - 10.5) * .295, YW - .005, rail / 2))
    at(rbox(6.6, .06, .055, .016, paint(CREAM)), (0, YW - .02, rail))
    at(rbox(6.6, .04, .14, .014, paint(CREAM)), (0, YW - .02, .07))
    at(rbox(6.6, .09, .09, .03, paint(CREAM)), (0, YW - .02, 2.31))


def rug(x, y, r, cols, sy=.50):
    for i, c in enumerate(cols):
        at(cyl(r - .12 * i, .012 + .003 * i, flat(c), bev=.005, seg=96, sy=sy), (x, y, 0))


def window(x, z, w, h, sky, emit=.3):
    at(rbox(w, .03, h, .01, paint(sky, rough=.5, coat=0, emit=emit)), (x, YW - .01, z))
    for dx in (-w / 2, 0, w / 2):
        at(rbox(.055 if dx else .035, .07, h + .08, .014, paint(CREAM)), (x + dx, YW - .06, z))
    for dz in (-h / 2, h / 2):
        at(rbox(w + .10, .08, .055, .014, paint(CREAM)), (x, YW - .06, z + dz))
    at(rbox(.01 + w, .05, .03, .008, paint(CREAM)), (x, YW - .05, z + h * .06))
    at(rbox(w + .20, .16, .045, .014, paint(CREAM)), (x, YW - .09, z - h / 2 - .04))


class Ball:
    R = .092

    def __init__(s):
        g = s.g = Group()
        g.add(ellipsoid(s.R, s.R, s.R, paint('#d2382c', rough=.10, coat=1)))
        for rot in ((0, 0, 0), (pi / 2, 0, 0)):
            g.add(tube([(cos(a) * s.R, sin(a) * s.R, 0) for a in [i * TAU / 24 for i in range(24)]], .0105, paint('#f6cf63', rough=.2), cyclic=True), (0, 0, 0), rot)

    def put(s, p, d=0):
        s.g.put(M.Translation(V(p)) @ M.Rotation(d / s.R, 4, 'Y') @ M.Rotation(.5, 4, 'X') @ M.Rotation(.6, 4, 'Z'))

    def away(s):
        s.g.put(M.Translation((0, 9, -6)))


class Chute:
    """Two brass rails on the wall, out of a pipe at the right."""
    def __init__(s, x1, z1, z0=2.04, x0=2.62, y=1.00):
        s.a, s.b = V((x0, y, z0)), V((x1, y, z1))
        g, w = paint(BRASS, rough=.22, coat=.8), paint('#36457f')
        for dy in (-.060, .060):
            at(tube([s.a + V((.3, dy, -.072)), s.b + V((0, dy, -.072)), s.b + V((-.05, dy, -.055))], .0135, g, smooth=False))
        n = max(2, round((x0 - x1) / .55))
        for i in range(n):
            p = s.a.lerp(s.b, (i + .5) / n)
            at(tube([p + V((0, -.06, -.082)), p + V((0, .0, -.125)), p + V((0, .06, -.082))], .011, g))
            at(tube([p + V((0, .0, -.125)), V((p.x, YW - .01, p.z - .16))], .013, g, smooth=False))
            at(cyl(.040, .02, w, bev=.006, seg=32), (p.x, YW - .005, p.z - .16), (pi / 2, 0, 0))
        at(cyl(.145, .30, g, bev=.02), (x0 + .30, y, z0 + .03), (0, -pi / 2 - .0, 0))
        at(cyl(.172, .05, w, bev=.018), (x0 + .03, y, z0 + .03), (0, -pi / 2, 0))

    def roll(s, u):
        """Where the ball is; it goes faster and faster."""
        q = u * (.45 + .55 * u)
        return s.a.lerp(s.b, q), -(s.b - s.a).length * q


def hop(a, b, h, u):
    """A jump from a to b, h above the higher of them."""
    a, b = V(a), V(b)
    p = a.lerp(b, u)
    p.z = lerp(a.z, b.z, u) + 4 * h * u * (1 - u)
    return p


class Bell:
    def __init__(s, x, z, y=.99):
        s.p = V((x, y, z))
        g = paint('#efc04a', rough=.14, coat=1)
        s.g = Group()
        s.g.add(lathe(smooth_profile([(.012, -.005), (.05, -.02), (.072, -.07), (.082, -.13), (.115, -.175), (.118, -.185), (.10, -.18), (.0, -.14)]), g, seg=48))
        s.g.add(ellipsoid(.026, .026, .026, paint('#a8702a')), (0, 0, -.195))
        at(tube([(x, y, z), (x, y + .02, z + .05), (x, YW - .01, z + .07)], .014, paint(BRASS)))
        s.ring(0)

    def ring(s, k):
        s.g.put(M.Translation(s.p) @ M.Rotation(k, 4, 'Y'))


def swing(c, t0, n=5, k=.5, d=5):
    """Dies away: 0 before t0."""
    u = c - t0
    return 0 if u < 0 else k * sin(u * TAU * n) * math.exp(-u * d)


def moods(f, **sets):
    """Several faces on one head; only one of them is seen."""
    keep = {}
    for n, e in sets.items():
        f.face(*e)
        for k in [k for k in f.parts if k.startswith('f_')]:
            keep[f'f_{n}_{k[2:]}'] = f.parts.pop(k)
    f.parts.update(keep)


def mood(f, n):
    for k, o in f.parts.items():
        if k.startswith('f_'):
            o.hide_render = not k.startswith(f'f_{n}_')


def talk(f, n, k):
    """The open mouth of face n opens (1) and shuts (0)."""
    c = surf(0, -.40)
    S = f.m['hd'] @ M.Diagonal((f.HEAD if hasattr(f, 'HEAD') else 1,) * 3 + (1,)) @ M.Translation(c) @ M.Diagonal((lerp(.72, 1.12, k), 1, lerp(.30, 1.15, k), 1)) @ M.Translation(-c)
    for q in ('mo', 'lip', 'tg', 'th'):
        o = f.parts.get(f'f_{n}_{q}')
        if o:
            o.matrix_world = S


def mix(p, q, w):
    """Between two poses."""
    o = {}
    for k in {**p, **q}:
        a, b = p.get(k), q.get(k)
        if isinstance(a, dict) or isinstance(b, dict):
            a, b = a or b, b or a
            o[k] = {s: tuple(V(a[s]).lerp(V(b[s]), w)) for s in a}
        else:
            a = a if a is not None else (0,) * len(b)
            b = b if b is not None else (0,) * len(a)
            o[k] = tuple(lerp(x, y, w) for x, y in zip(a, b))
    return o


FEET = {'L': (.12, 0, ANK), 'R': (-.12, 0, ANK)}
REST = dict(hands={'L': (.31, -.05, .62), 'R': (-.31, -.05, .62)}, feet=FEET, elbow={'L': (.6, .6, -.2), 'R': (-.6, .6, -.2)}, palm={'L': (-1, 0, 0), 'R': (1, 0, 0)}, hip=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), swing=(0, 0))


def shrug(k=1, tilt=8, yaw=0):
    return dict(hands={'L': (.45, -.22, .98), 'R': (-.45, -.22, .98)}, feet=FEET, elbow={'L': (.5, .7, -.7), 'R': (-.5, .7, -.7)}, palm={'L': (0, -.3, 1), 'R': (0, -.3, 1)}, hip=(0, 0, 0), chest=(0, 0, 0), head=(rad(-2), rad(tilt), rad(yaw)), swing=(0, 0))


def cheer(a, side=1, yaw=0, hi=1.46):
    """Arms up, a small bounce on every half of the loop."""
    b = abs(sin(a))
    w = .05 * sin(a * 2)
    return dict(hands={'L': (.40 + w, -.12, hi - .05 * b), 'R': (-.40 + w, -.12, hi - .05 * b)}, feet={'L': (.13, 0, ANK + .05 * b), 'R': (-.13, 0, ANK + .05 * b)}, elbow={'L': (.9, .2, -.3), 'R': (-.9, .2, -.3)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)},
                hip=(0, 0, .05 * b - .03), chest=(rad(-4), rad(4) * side * sin(a), 0), head=(rad(-5), rad(7) * side * sin(a), rad(yaw)), swing=(rad(-10) * b, 0))


class scene(play):
    NC, NL, FPS, MODE = 26, 16, 12, 'then'
    N = 42
    box = (.05, .02, .95, .86)

    def clock(s, f):
        """c: the chain, 0 … 1; a: the angle of the loop (it runs on through the chain, so that the two join)."""
        return min(1, f / s.NC), (f - s.NC) / s.NL * TAU


def sparkle(n, cols=('#ffd34d', '#fff3c9')):
    return [star(.060, .016, paint(cols[i % len(cols)], rough=.3, emit=.5)) for i in range(n)]


# ───────────────────────── 1 Somebody has sent us this wonderful Christmas greeting card. ─────────────────────────
class card(scene):
    box = (.04, .02, .93, .86)
    X, LAND = .80, V((.84, -.52, 0))

    def build(s):
        X = s.X
        walls('#8fc4b4', '#77b09f')
        rug(-.15, -.72, 1.75, ('#c9604c', '#f2dfbd', '#c9604c'), .46)
        # the front door
        red, dk = paint('#c44f40'), paint('#ab3f33')
        at(rbox(1.20, .10, 1.86, .03, paint(CREAM)), (X, YW - .03, .93))
        at(rbox(.98, .08, 1.74, .02, red), (X, YW - .08, .87))
        for dx in (-.225, .225):
            at(rbox(.33, .03, .50, .025, dk), (X + dx, YW - .120, .40))
        at(cyl(.20, .03, paint('#cfe6f2', rough=.2, emit=.4), bev=.008), (X, YW - .115, 1.34), (pi / 2, 0, 0))
        gr, r = paint('#4f8f55', rough=.8, coat=0), random.Random(5)
        for i in range(30):                                 # a wreath
            a = i / 30 * TAU
            q = .235 + r.uniform(-.014, .014)
            at(ellipsoid(.055, .045, .055, gr if i % 2 else paint('#66a565', rough=.8, coat=0), seg=16), (X + cos(a) * q, YW - .155, 1.34 + sin(a) * q))
            if i % 4 == 0:
                at(ellipsoid(.026, .026, .026, paint('#e0473a', rough=.15, coat=1), seg=16), (X + cos(a) * q, YW - .205, 1.34 + sin(a) * q))
        for sg in (-1, 1):
            at(ellipsoid(.075, .03, .045, paint('#d8a73a', rough=.3)), (X + sg * .062, YW - .21, 1.10), (0, sg * rad(-20), 0))
        at(ellipsoid(.030, .035, .035, paint('#d8a73a', rough=.3)), (X, YW - .22, 1.10))
        br = paint(BRASS, rough=.2, coat=.8)
        at(rbox(.44, .03, .16, .02, br), (X, YW - .125, .80))
        at(rbox(.35, .02, .080, .008, paint('#2b2430', rough=.9, coat=0)), (X, YW - .140, .80))
        s.flap = rbox(.37, .016, .096, .006, br)
        s.flap.data.transform(M.Translation((0, 0, -.046)))
        at(ellipsoid(.050, .050, .050, br), (X + .40, YW - .17, .86))
        at(rbox(1.00, .46, .03, .012, flat('#a9774b')), (X, .78, .015))
        # snow behind the window
        window(-1.78, 1.30, .92, .98, '#a9cfe6')
        cut([(-2.22, .84), (-1.34, .84), (-1.34, 1.08), (-1.56, 1.16), (-1.82, 1.05), (-2.06, 1.18), (-2.22, 1.10)], '#fbfdff', YW - .045, d=.012, bev=.003)
        for i in range(16):
            at(ellipsoid(.016, .006, .016, paint('#ffffff', emit=.5), seg=12), (-2.18 + .055 * i, YW - .050, 1.14 + .60 * ((i * .618) % 1)))
        # coats on their pegs
        w = wood('#c99057', '#a36a38', scale=.6)
        at(rbox(.90, .05, .12, .02, w), (-.56, YW - .03, 1.52))
        for i, x in enumerate((-.86, -.56, -.26)):
            at(tube([(x, YW - .05, 1.52), (x, YW - .15, 1.51), (x, YW - .17, 1.55)], .016, br))
        def coat(x, c, h):
            m = paint(c, rough=.85, coat=0)
            at(lathe(smooth_profile([(0, .02), (.05, .01), (.115, -.05), (.125, -.22), (.155, -h), (0, -h)]), m, sy=.55), (x, YW - .15, 1.50))
            for sg in (-1, 1):
                at(capsule(.045, .040, .30, m), (x + sg * .115, YW - .16, 1.43), (pi, sg * rad(-9), 0))
        coat(-.86, '#4f7fb5', .58)
        coat(-.26, '#7d6bb8', .50)
        at(tube([(-.60, YW - .17, 1.12), (-.60, YW - .19, 1.50), (-.52, YW - .19, 1.50), (-.52, YW - .17, 1.18)], .036, paint('#d9634e', rough=.9, coat=0)))
        s.ch, s.ball = Chute(.02, 1.96), Ball()
        s.bell = Bell(-.16, 1.94)
        # a cup under the bell
        at(lathe([(0, -.10), (.08, -.09), (.13, -.02), (.145, .04), (.130, .04), (.115, -.01), (0, -.07)], br), (-.20, 1.0, 1.66))
        at(tube([(-.20, 1.10, 1.62), (-.20, YW, 1.60)], .016, br))
        s.boy, s.girl = Kid('me'), Kid('ann', **LILY)
        for f in (s.boy, s.girl):
            moods(f, a=('open', 'smile', 'calm'), b=('open', 'o', 'up'), c=('happy', 'laugh' if f is s.boy else 'open', 'up'))
        s.leaves()
        s.sp = sparkle(7)

    def leaves(s):
        W, H = .66, .92
        out, ins = paint('#c43f38', rough=.45), paint('#3f63a6', rough=.6)
        s.leaf = {}
        for sg in (-1, 1):
            g = s.leaf[sg] = Group()
            g.add(rbox(W, .014, H, .005, out), (W / 2, sg * .008, H / 2))
            g.add(rbox(W - .05, .010, H - .05, .004, ins), (W / 2, -sg * .004, H / 2))
            for x, z in ((.16, .78), (.30, .62), (.47, .80), (.55, .56), (.40, .42), (.20, .46)):
                g.add(ellipsoid(.017, .006, .017, paint('#ffffff', rough=.5), seg=16), (x, -sg * .012, z))
            g.add(star(.15, .012, paint('#f3c352', rough=.3)), (W / 2, sg * .020 if sg > 0 else -.020 - .012, .55))
            g.add(rbox(W - .10, .008, .018, .003, paint('#f3c352', rough=.3)), (W / 2, sg * .018, H - .06))
            g.add(rbox(W - .10, .008, .018, .003, paint('#f3c352', rough=.3)), (W / 2, sg * .018, .06))
        s.pop = []
        def layer(d, *things):
            g = Group()
            for o, l in things:
                g.add(o, l)
            s.pop.append((d, g))
        def fir(h, w, c, z0=.05):
            p = [(-.04, 0), (-.04, z0)]
            n = 3
            for i in range(n):
                a, b = w * (1 - i / n * .72), z0 + (h - z0) * i / n * .92
                p += [(-a, b), (-a * .40, b + (h - z0) / n * .86)]
            p += [(0, h)]
            return sheet_(p + [(-x, z) for x, z in p[:-1][::-1]], .014, paint(c, rough=.6, coat=0), .004)
        big = [(fir(1.06, .36, '#4f9a58'), (0, 0, 0)), (star(.105, .022, paint('#ffd34d', rough=.25, emit=.35)), (0, -.02, 1.10))]
        for i, (x, z) in enumerate(((-.20, .20), (.02, .16), (.19, .24), (-.11, .40), (.12, .46), (-.02, .62), (.03, .32), (-.06, .80))):
            big.append((ellipsoid(.034, .020, .034, paint(('#e0473a', '#f3c352', '#f6f1e6', '#7fb6e0')[i % 4], rough=.15, coat=1), seg=20), (x, -.014, z)))
        layer(.20, *big)
        layer(.33, (fir(.52, .18, '#6fb56c'), (-.34, 0, 0)), (fir(.44, .16, '#6fb56c'), (.35, 0, 0)), (sheet_([(-.50, 0)] + [(-.50 + i / 20, .10 + .05 * sin(i * .55)) for i in range(21)] + [(.50, 0)], .014, paint('#ffffff', rough=.8, coat=0), .003), (0, -.02, 0)))
        gift = lambda c, r, w, h: [(rbox(w, .05, h, .010, paint(c)), 0), (rbox(.035, .054, h + .004, .004, paint(r)), 0), (ellipsoid(.045, .02, .028, paint(r), seg=16), 1)]
        L = []
        for x, c, r, w, h in ((-.20, '#e0473a', '#f3c352', .17, .15), (.03, '#f3c352', '#3f63a6', .14, .20), (.24, '#7d6bb8', '#f6f1e6', .17, .13)):
            L += [(o, (x, -.01, h / 2 if not t else h + .02)) for o, t in gift(c, r, w, h)]
        layer(.46, *L)

    def frame(s, f):
        c, a = s.clock(f)
        X = s.X
        # the ball
        if c < .32:
            p, d = s.ch.roll(c / .32)
            s.ball.put(p, d)
        else:
            u = min(1, (c - .32) / .16)
            s.ball.put(hop(s.ch.b, (-.20, 1.0, 1.68), .05, u), -2.7 - u)
        s.bell.ring(swing(c, .32, 7, .6, 7))
        fl = win(c, .34, .42) * (1 - win(c, .56, .66)) * 1.9 + swing(c, .62, 8, .3, 12)
        s.flap.matrix_world = M.Translation((X, YW - .152, .848)) @ M.Rotation(-fl, 4, 'X')
        # the card
        u, o = win(c, .38, .70), win(c, .70, .93)
        o = o + .10 * sin(pi * min(1, max(0, (c - .84) / .16))) + .012 * sin(a)
        S, L = V((X, YW - .20, .80)), s.LAND
        m = V((X + .05, .1, 1.35))
        p = S * (1 - u) ** 2 + m * (2 * u * (1 - u)) + L * u * u
        k = lerp(.20, 1, ease(u))
        th = lerp(rad(2.5), rad(57), o)
        yaw = lerp(rad(90), rad(-10), ease(u * .45 + o * .55)) + TAU * (1 - ease(u))
        T = M.Translation(p) @ rz(yaw) @ M.Rotation(rad(-80) * (1 - win(c, .44, .66)), 4, 'X') @ M.Diagonal((k, k, k, 1))
        if c < .385:
            T = M.Translation((0, 9, -5))
        for sg, g in s.leaf.items():
            g.put(T @ rz(-pi / 2 + sg * th))
        w = math.tan(min(th, rad(60))) / math.tan(rad(57))
        for d, g in s.pop:
            g.put(T @ M.Translation((0, -d, 0)) @ M.Diagonal((max(.01, min(1, w)), 1, max(.01, min(1.08, o)), 1)) @ M.Rotation(rad(1.5) * sin(a + d * 9) * o, 4, 'Y'))
        for i, q in enumerate(s.sp):
            v = (a / TAU * 1 + i / 7) % 1
            g = i * 2.4
            e = bell(v, 0, 1) * win(c, .86, 1)
            q.matrix_world = M.LocRotScale(L + V((cos(g) * (.62 + .12 * v) - .05, -.25 + .2 * sin(g), .80 + .55 * ((i * .618) % 1) + .15 * v)), Euler((0, v * 2, 0)), V((max(.001, e * (.7 + .3 * (i % 2))),) * 3))
        # the children
        up = win(c, .72, .94)
        lk = lambda loc, yaw: look(loc, yaw, K, tuple(V((X, YW, 1.0)).lerp(p + V((0, 0, .5 * k)), win(c, .38, .46))), 1.50)
        for i, (fig, loc, yaw) in enumerate(((s.boy, V((-1.36, -.42, 0)), 40), (s.girl, V((-.44, -.20, 0)), 34))):
            hd = lk(loc, yaw)
            A = dict(REST, head=hd) if i == 0 else dict(REST, head=hd, hands={'L': (.20, -.24, .86), 'R': (-.20, -.24, .86)}, elbow={'L': (.9, .3, -.4), 'R': (-.9, .3, -.4)})
            B = cheer(a + i * pi / 2, 1 if i else -1)
            B['head'] = tuple(V(hd) * .8 + V(B['head']) * .8)
            put(fig, loc, yaw, K, **mix(A, B, up))
            mood(fig, 'a' if c < .36 else 'b' if c < .74 else 'c')


# ───────────────────────── 2 Have we got anything to decorate the house with? ─────────────────────────
class decorate(scene):
    box = (.02, .02, .95, .86)
    TREE, CH, FX = V((-1.66, .42, 0)), V((-.02, -.38, 0)), 1.38

    def build(s):
        walls('#eccb8f', '#dcb674')
        rug(.05, -.66, 1.70, ('#5f93a8', '#f2e6cb', '#5f93a8'), .46)
        window(-.52, 1.20, .86, .82, '#6f8fc4')
        for i in range(12):
            at(ellipsoid(.014, .006, .014, paint('#ffffff', emit=.6), seg=12), (-.90 + .068 * i, YW - .045, .86 + .66 * ((i * .618) % 1)))
        # the fireplace
        X, br = s.FX, paint('#c8735b', rough=.8, coat=0)
        at(rbox(1.16, .26, .98, .02, br), (X, YW - .12, .49))
        for j in range(6):
            for i in range(5):
                at(rbox(.205, .02, .110, .010, paint(('#d08068', '#c06a53', '#d68b70')[(i * 2 + j) % 3], rough=.8, coat=0)), (X + (i - 2) * .225 + (.11 if j % 2 else 0) - .055, YW - .255, .10 + j * .150))
        at(rbox(.62, .06, .58, .03, paint('#3a2a2c', rough=.95, coat=0)), (X, YW - .262, .29))
        at(rbox(1.36, .38, .08, .025, paint(CREAM)), (X, YW - .16, 1.02))
        at(rbox(1.30, .50, .04, .015, paint('#8b8f9c', rough=.7)), (X, YW - .25, .02))
        for q, x in ((rad(80), -.10), (rad(98), .09), (rad(90), 0)):
            at(capsule(.045, .045, .30, wood('#8a5a34', '#6b4326')), (X + x - .15, YW - .34, .10), (0, q, 0))
        s.fire = [ellipsoid(r, .03, r * 1.9, paint(c, rough=.6, coat=0, emit=e), seg=24) for r, c, e in ((.13, '#f07a2c', 1.2), (.085, '#ffb83c', 1.6), (.045, '#fff0a8', 2), (.07, '#f07a2c', 1.2))]
        s.glow = area('fire', (X, YW - .55, .40), (X, -1, .2), .4, 10, (1, .62, .3))
        s.glow.data.specular_factor = 0
        s.glow.visible_glossy = False
        # the tree: still bare
        T = s.TREE
        g1, g2 = paint('#4b8f55', rough=.75, coat=0), paint('#5da062', rough=.75, coat=0)
        at(lathe([(0, 0), (.17, 0), (.22, .25), (.235, .27), (.20, .27), (0, .24)], paint('#b5503f')), T)
        at(cyl(.06, .3, wood('#8a5a34', '#6b4326')), T + V((0, 0, .18)))
        s.tier = ((.66, .36, .96), (.54, .70, 1.24), (.41, 1.02, 1.50), (.27, 1.30, 1.74))
        for i, (r, a, b) in enumerate(s.tier):
            o = lathe(smooth_profile([(0, a + .05), (r * .6, a + .02), (r, a), (r * .97, a + .05), (r * .50, lerp(a, b, .52)), (r * .14, lerp(a, b, .93)), (0, b)]), g2 if i % 2 else g1, seg=72)
            for v in o.data.vertices:                       # soft scallops round the edge
                q = math.atan2(v.co.y, v.co.x)
                e = max(0, 1 - (v.co.z - a) / (b - a) * 1.6) * (v.co.xy.length / r)
                v.co.z -= .030 * e * (1 + cos(q * 11 + i))
            at(o, T)
        # the chest
        w, C = wood('#c98d55', '#a06836', scale=.6), s.CH
        at(rbox(.84, .50, .36, .025, w), C + V((0, 0, .19)))
        for x in (-.30, .30):
            at(rbox(.07, .515, .375, .012, paint(BRASS)), C + V((x, 0, .19)))
        at(rbox(.76, .42, .012, .004, paint('#4a2c1a', rough=.9, coat=0)), C + V((0, 0, .374)))
        arc = [(cos(q) * .25, sin(q) * .17) for q in [pi * i / 16 for i in range(17)]]
        s.lid = Group()
        s.lid.add(sheet_(arc, .84, w, .012), (.42, .25, 0), (0, 0, pi / 2))
        for x in (-.30, .30):
            s.lid.add(sheet_([(p * 1.03, q * 1.05) for p, q in arc], .07, paint(BRASS), .006), (x + .035, .25, 0), (0, 0, pi / 2))
        s.lid.add(rbox(.12, .03, .12, .012, paint(BRASS)), (0, -.01, .0))
        s.ch, s.ball = Chute(.20, 1.96), Ball()
        # the ornaments
        cols = ('#d9453a', '#f3c04a', '#5a8fd0', '#f5f0e4', '#b06bb5', '#e87a3c')
        s.orn = []
        for i, (r, a, b) in enumerate(s.tier):
            n = (6, 5, 4, 3)[i]
            for j in range(n):
                q = rad(-90 + (j - (n - 1) / 2) * (150 / n)) + .05 * i
                rr = r * (.97 if j % 2 else .80)
                z = a - .035 if j % 2 else lerp(a, b, .20)
                R = .066 if j % 2 else .056
                o = Group()
                o.add(ellipsoid(R, R, R, paint(cols[(i * 2 + j) % 6], rough=.10, coat=1), seg=28))
                o.add(cyl(.018, .03, paint(BRASS), bev=.004, seg=16), (0, 0, R * .92))
                s.orn.append((o, T + V((cos(q) * (rr + .03), sin(q) * (rr + .03), z)), .40 + .30 * ((i * 5 + j * 3) % 18) / 18))
        s.star = star(.17, .06, paint('#ffc93a', rough=.2, emit=.12))
        s.lights = []
        for i, (rr, lo, hi) in enumerate(s.tier):
            n = (8, 7, 5, 4)[i]
            for j in range(n):
                q = rad(-90 + (j - (n - 1) / 2) * (164 / n) + 7)
                s.lights.append((ellipsoid(.017, .017, .024, paint(('#fff0b0', '#ffc9a0')[j % 2], emit=1.5), seg=12), T + V((cos(q) * rr * .99, sin(q) * rr * .99, lo + .022)), len(s.lights)))
        # a garland along the wall, balls and fir, and stockings under the mantelpiece
        s.gar = []
        r = random.Random(3)
        for i in range(61):
            x = -2.75 + 5.3 * i / 60
            z = 1.84 - .16 * sin(pi * ((i % 20) / 20))
            fir = i % 5 != 2
            o = ellipsoid(.058, .040, .046, paint('#5da062' if i % 2 else '#4b8f55', rough=.85, coat=0), seg=14) if fir else ellipsoid(.058, .058, .058, paint(cols[(i // 5) % 4], rough=.10, coat=1), seg=24)
            s.gar.append((o, V((x, YW - .10 - (0 if fir else .05), z - (0 if fir else .035))), .46 + .36 * abs(x) / 2.7))
        s.sock = []
        for i, c in enumerate(('#d9453a', '#4f9a68', '#5a8fd0')):
            g = Group()
            m = paint(c, rough=.85, coat=0)
            g.add(merge([at(capsule(.062, .066, .20, m), (0, 0, -.28)), at(ellipsoid(.105, .060, .062, m), (.055, 0, -.285))], m, voxel=.011, smooth_it=5))
            g.add(cyl(.076, .07, paint('#fffaf0', rough=.95, coat=0), bev=.02, seg=32), (0, 0, -.08))
            s.sock.append((g, V((X - .42 + .42 * i, YW - .40, .99)), .74 + .05 * i))
        s.boy, s.girl, s.mum = Kid('sam'), Kid('ann', hair='#d99a3d', top='#d95f78', bottom='#7d6bb8', shoe='#d9543f'), Adult('mum')
        for f, q in ((s.boy, 'laugh'), (s.girl, 'open'), (s.mum, 'open')):
            moods(f, a=('open', 'small', 'sad'), b=('open', 'o', 'up'), c=('happy', q, 'up'))

    def frame(s, f):
        c, a = s.clock(f)
        C, top = s.CH, s.CH + V((0, 0, .38))
        HIT = .40
        hit = C + V((.10, -.05, .66))
        if c < .26:
            p, d = s.ch.roll(c / .26)
            s.ball.put(p, d)
        elif c < HIT:
            u = (c - .26) / (HIT - .26)
            s.ball.put(hop(s.ch.b, hit, .06, u), -2.5 - u)
        elif c < .62:
            u = (c - HIT) / .22
            s.ball.put(hop(hit, C + V((.68, -.42, .092)), .34, u), 1 + u * 2)
        else:
            u = min(1, (c - .62) / .2)
            s.ball.put(C + V((.68 + .12 * ease(u), -.42 - .1 * u, .092)), 3 + u)
        o = win(c, HIT, HIT + .12)
        s.lid.put(M.Translation(top + V((0, .25, -.005))) @ M.Rotation(-rad(104) * o + swing(c, HIT + .1, 6, .12, 9), 4, 'X') @ M.Translation((0, -.25, 0)))
        src = top + V((0, -.02, .02))
        for i, (g, to, t0) in enumerate(s.orn):
            u = max(0, min(1, (c - t0) / .20))
            h = .55 + .25 * ((i * .618) % 1)
            p = hop(src, to, h, u) if u > 0 else src - V((0, 0, .15))
            sw = rad(5) * sin(a * 1 + i) * (1 if u == 1 else 0)
            g.put(M.Translation(p) @ M.Rotation(sw, 4, 'Y') @ M.Diagonal((max(.001, min(1, u * 5)),) * 3 + (1,)))
        u = max(0, min(1, (c - .72) / .22))
        tp = s.TREE + V((0, -.02, 1.86))
        q = hop(src, tp, .55, u) if u > 0 else V((0, 9, -5))
        s.star.matrix_world = M.LocRotScale(q, Euler((0, TAU * (1 - ease(u)) + rad(6) * sin(a), 0)), V((1 + .08 * sin(a * 2) * (u == 1),) * 3))
        for o, p, i in s.lights:
            k = win(c, .84 + .006 * i, .90 + .006 * i) * (1 + .45 * sin(a * 2 + i * 2.1))
            o.matrix_world = M.LocRotScale(p, Euler((0, 0, 0)), V((max(.001, k),) * 3))
        for o, p, t0 in s.gar:
            u = max(0, min(1, (c - t0) / .12))
            k = u * (1 + .5 * sin(pi * u))
            o.matrix_world = M.LocRotScale(p + V((0, 0, .10 * (1 - u))), Euler((0, 0, 0)), V((max(.001, k),) * 3))
        for g, p, t0 in s.sock:
            u = max(0, min(1, (c - t0) / .12))
            g.put(M.Translation(p) @ M.Rotation(rad(5) * sin(a + p.x * 5), 4, 'Y') @ M.Diagonal((max(.001, u * (1 + .4 * sin(pi * u))),) * 3 + (1,)))
        for i, o in enumerate(s.fire):
            w = (0, .01, -.01, .11)[i]
            b = (0, .05, .07, -.06)[i]
            o.matrix_world = M.LocRotScale(V((s.FX + w + .008 * sin(a * 2 + i), YW - .36 - .02 * i, .24 - b * .4)), Euler((0, rad(7) * sin(a * 2 + i * 2), 0)), V((1, 1, 1 + .14 * sin(a * 3 + i))))
        s.glow.data.energy = 10 + 2.5 * sin(a * 2) + 1.5 * sin(a * 3)
        # the family
        up = win(c, .52, .78)
        tgt = C.lerp(s.TREE, .35 * win(c, .55, .9)) + V((0, 0, .5 + .7 * win(c, .5, .9)))
        who = ((s.boy, V((-.82, -.10, 0)), 26, K, 1.5), (s.girl, V((.74, -.14, 0)), -28, K, 1.5), (s.mum, V((2.14, .10, 0)), -32, K, 1.85))
        for i, (fig, loc, yaw, k, hz) in enumerate(who):
            h0, h1 = V(look(loc, yaw, k, V((.9, -.1, 1.2)) if i == 0 else V((-.6, -.3, 1.1)), hz)), V(look(loc, yaw, k, tgt, hz))
            if fig is s.mum:
                A = dict(REST, hands={'L': (.34, -.10, .96), 'R': (-.10, -.36, 1.50)}, elbow={'L': (1, .4, -.1), 'R': (-.9, .1, -.7)}, head=tuple(h0 + V((.05, rad(6), 0))), feet=FEET)
                B = dict(A, hands={'L': (.34 + .02 * sin(a), -.38, 1.42 + .02 * sin(a)), 'R': (-.30 + .02 * sin(a), -.40, 1.42 - .02 * sin(a))}, elbow={'L': (.8, .2, -.7), 'R': (-.8, .2, -.7)}, head=tuple(h1 + V((0, rad(5) * sin(a), 0))), palm={'L': (-1, -.3, .3), 'R': (1, -.3, .3)})
            else:
                A = dict(shrug(tilt=8 if i else -8), head=tuple(h0 + V((0, rad(8 if i else -8), 0))))
                B = cheer(a + i * pi / 2, 1 if i else -1)
                B['head'] = tuple(h1 * .9 + V(B['head']) * .7)
            put(fig, loc, yaw, k, **mix(A, B, up))
            mood(fig, 'a' if c < .30 else 'b' if c < .56 else 'c')


# ───────────────────────── 3 Was there anybody to play the drums at the party? ─────────────────────────
class drums(scene):
    box = (.03, .02, .95, .86)
    O = V((.28, .36, .10))

    def build(s):
        walls('#9a8fd0', '#867abf')
        r = random.Random(11)
        for i in range(44):
            at(cyl(.030, .010, flat(('#b6ade2', '#f0c66a', '#e98f86', '#8fc7d8')[i % 4]), bev=.003, seg=24), (-2.9 + 5.8 * ((i * .618) % 1), YW - .004, .90 + 1.30 * r.random()), (pi / 2, 0, 0))
        at(cyl(1.16, .10, paint('#5a4f9c'), bev=.03, seg=96, sy=.62), (s.O.x, s.O.y + .10, 0))
        at(cyl(1.18, .025, paint(BRASS), bev=.01, seg=96, sy=.62), (s.O.x, s.O.y + .10, .078))
        fl = [(-2.9 + .2 * i, 1.84 - .17 * sin(pi * (i % 10) / 10)) for i in range(30)]
        at(tube([(x, YW - .10, z) for x, z in fl], .008, paint('#5a4f9c')))
        for i, (x, z) in enumerate(fl[:-1]):
            cut([(x + .02, z - .01), (x + .18, z - .01), (x + .10, z - .20)], ('#e2604f', '#f2bf4b', '#5fb08a', '#5b9bd0')[i % 4], YW - .11, d=.012, bev=.003)
        # balloons
        for x, y, z, c in ((-2.34, .95, 1.42, '#e2604f'), (-2.52, .90, 1.08, '#5b9bd0'), (2.44, .95, 1.30, '#5fb08a'), (2.20, .92, 1.08, '#e2604f')):
            at(lathe(smooth_profile([(0, -.235), (.03, -.232), (.105, -.165), (.178, -.03), (.188, .06), (.150, .165), (.07, .215), (0, .225)]), paint(c, rough=.10, coat=1), seg=48), (x, y, z), (0, 0, 0), (.9,) * 3)
            at(tube([(x, y, z - .22), (x + .02, y, z - .5), ((x - 2.3 * (1 if x > 0 else -1)) * .3 + 2.3 * (1 if x > 0 else -1), y, .55)], .005, paint('#5a4f7a')))
        # the table with the cake
        w = wood('#e3b47c', '#c48b52', scale=.7)
        tx = V((-2.28, .74, 0))
        at(cyl(.44, .05, paint(CREAM), bev=.02, seg=96), tx + V((0, 0, .50)))
        at(lathe([(.425, .50), (.44, .50), (.47, .22), (.455, .22)], paint(CREAM, rough=.8, coat=0), seg=96), tx)
        at(cyl(.24, .16, paint('#f3a9b4'), bev=.02), tx + V((0, 0, .55)))
        at(cyl(.16, .13, paint(CREAM), bev=.02), tx + V((0, 0, .71)))
        for i in range(12):
            q = i / 12 * TAU
            at(ellipsoid(.026, .026, .022, paint('#fffdf6'), seg=16), tx + V((cos(q) * .22, sin(q) * .22, .715)))
        for i in range(5):
            q = i / 5 * TAU + .3
            at(cyl(.011, .10, paint(('#5b9bd0', '#e2604f')[i % 2]), bev=.002, seg=12), tx + V((cos(q) * .09, sin(q) * .09, .84)))
            at(ellipsoid(.014, .014, .024, paint('#ffd34d', emit=2), seg=12), tx + V((cos(q) * .09, sin(q) * .09, .965)))
        # the drum kit
        red, hoop = paint('#c94a3f'), paint(BRASS, rough=.22)
        D = s.D = Group()
        def drum(r, d, loc, rot, skin='#fff8ea'):
            m = M.LocRotScale(V(loc), Euler(rot), V((1, 1, 1)))
            for o, l in ((cyl(r, d, red, bev=.01), (0, 0, 0)), (cyl(r * 1.05, .035, hoop, bev=.012), (0, 0, d - .030)), (cyl(r * 1.05, .035, hoop, bev=.012), (0, 0, -.004)), (cyl(r * .97, .012, paint(skin, rough=.6), bev=.004), (0, 0, d + .002))):
                D.items.append((o, m @ M.Translation(l)))
        drum(.33, .30, (0, 0, .345), (pi / 2, 0, 0))
        D.add(star(.15, .012, paint('#f2bf4b')), (0, -.322, .345))
        drum(.150, .14, (-.215, -.02, .735), (rad(14), rad(10), 0))
        drum(.150, .14, (.205, -.02, .735), (rad(14), rad(-10), 0))
        drum(.215, .24, (-.56, .02, .30), (rad(5), 0, 0))
        for q in (0, 2.1, 4.2):
            D.add(tube([(-.56 + cos(q) * .07, .02 + sin(q) * .07, .32), (-.56 + cos(q) * .20, .02 + sin(q) * .17, 0)], .011, hoop, smooth=False))
        for x in (-.17, .17):
            D.add(tube([(x * 1.9, -.04, 0), (x * 1.4, 0, .16)], .014, hoop, smooth=False))
        D.add(tube([(.60, .10, 0), (.60, .10, .99)], .013, hoop, smooth=False))
        for q in (0, 2.1, 4.2):
            D.add(tube([(.60, .10, .18), (.60 + cos(q) * .15, .10 + sin(q) * .15, .005)], .010, hoop, smooth=False))
        D.put(M.Translation(s.O))
        s.cym = lathe([(0, .022), (.04, .020), (.05, .008), (.23, -.012), (.23, -.018), (0, -.004)], paint('#efc45a', rough=.15, coat=.9), seg=64)
        s.ch, s.ball = Chute(1.42, 1.84), Ball()
        s.dr = Kid('sam', top='#e0a33a', eyes='happy', mouth='laugh')
        h = lathe([(.005, .34), (.02, .33), (.135, .02), (.15, 0), (.135, -.01)][::-1], paint('#d9634e'), seg=48)
        T = M.Translation((.02, -.01, HEAD_R * .98)) @ M.Rotation(rad(6), 4, 'Y')
        h.data.transform(T)
        p = ellipsoid(.05, .05, .05, paint('#fff3c9', rough=.9, coat=0), seg=20)
        p.data.transform(T @ M.Translation((0, 0, .345)))
        s.dr.parts['h_hat'], s.dr.parts['h_pom'] = h, p
        s.sticks = [capsule(.014, .011, .34, wood('#f0d6a6', '#dcb878')) for _ in 'LR']
        s.man, s.girl, s.boy = Adult('tim', top='#5fa08f', stripe='#f3e6cf'), Kid('ann', hair='#7d4023', top='#d9634e', bottom='#3c5a92', shoe='#f0b53f'), Kid('me', top='#5b9bd0')
        for f, q in ((s.man, 'open'), (s.girl, 'laugh'), (s.boy, 'open')):
            moods(f, a=('open', 'small', 'keen'), b=('open', 'o', 'up'), c=('happy', q, 'up'))
        s.conf = []
        for i in range(46):
            o = rbox(.050, .008, .034, .002, paint(('#e2604f', '#f2bf4b', '#5fb08a', '#5b9bd0', '#f5f0e4')[i % 5], rough=.5))
            q = r.uniform(0, TAU)
            s.conf.append((o, V((cos(q) * r.uniform(.5, 2.1), -abs(sin(q)) * r.uniform(.5, 1.9) + .2, r.uniform(2.1, 3.4))), r.uniform(0, 6), r.uniform(5, 11)))
        s.notes = [note(c, i % 2) for i, c in enumerate(('#f2bf4b', '#fff3e0', '#f3a58f', '#f2bf4b'))]

    def frame(s, f):
        c, a = s.clock(f)
        O = s.O
        cy, sn, out = O + V((.60, .10, 1.12)), O + V((-.215, -.05, .98)), O + V((-.56, 0, .62))
        T1, T2, T3, T4 = .24, .34, .44, .54
        if c < T1:
            p, d = s.ch.roll(c / T1)
            s.ball.put(p, d)
        elif c < T2:
            s.ball.put(hop(s.ch.b, cy, .05, (c - T1) / (T2 - T1)), -1.5)
        elif c < T3:
            s.ball.put(hop(cy, sn, .34, (c - T2) / (T3 - T2)), -2)
        elif c < T4:
            s.ball.put(hop(sn, out, .30, (c - T3) / (T4 - T3)), -2.5)
        else:
            u = min(1, (c - T4) / .24)
            s.ball.put(hop(out, (-.72, -.72, .092), .30, u), -3 - u * 2)
        n = f - s.NC
        bt = a * 2                                           # two bars in the loop
        up = {'L': max(0, sin(bt * 2)), 'R': max(0, -sin(bt * 2))}
        ch = swing(c, T2, 6, .35, 6) + (.10 * sin(a * 8) if c >= 1 else 0)
        s.cym.matrix_world = M.LocRotScale(O + V((.60, .10, 1.0)), Euler((rad(8) + ch, rad(-8) - ch, 0)), V((1, 1, 1)))
        # the drummer shoots up behind the drums
        rise = win(c, .50, .70)
        over = .10 * sin(pi * max(0, min(1, (c - .64) / .18)))
        dl = O + V((-.02, .44, lerp(-1.75, .02, rise) + over))
        lo = win(c, .66, .84)
        hs, tip = {}, {}
        for sd, sg in (('L', 1), ('R', -1)):
            pl = rpt(dl, 0, K, O + V((sg * .25, .10, 1.05 + .20 * up[sd])))
            hs[sd] = tuple(V((sg * .36, -.10, 1.50)).lerp(pl, lo))
        put(s.dr, dl, 0, K, hip=(0, 0, .015 * sin(bt * 2)), chest=(rad(5) * lo, rad(5) * sin(bt), 0), head=(rad(-3 + 5 * sin(bt * 2) ** 2), rad(8) * sin(bt), rad(8) * sin(a)), hands=hs, elbow={'L': (.9, .5, -.3), 'R': (-.9, .5, -.3)}, feet=FEET)
        for o, (sd, sg) in zip(s.sticks, (('L', 1), ('R', -1))):
            h = s.dr.m['hand' + sd] @ V((0, 0, .045))
            to = V((O.x + sg * .20, O.y - .03, .99)).lerp(V((O.x + sg * .26, O.y - .05, 1.46)), up[sd])
            to = (h + V((sg * .10, -.05, .30))).lerp(to, lo)
            o.matrix_world = orient(h, to) @ M.Translation((0, 0, -.05))
        t = max(0, (c - .52)) * 1.67 + max(0, n) / s.FPS * 0
        for i, (o, v, r0, w) in enumerate(s.conf):
            b = O + V((0, .1, 1.1))
            p = b + v * t - V((0, 0, 4.4 * t * t))
            z = .012 + .004 * (i % 4)
            land = (v.z + sqrt(v.z ** 2 + 4 * 4.4 * (b.z - z))) / 8.8
            if t >= land:
                p = b + v * land
                p.z = z + (.10 if (p - O).xy.length < .9 and p.y > -.1 else 0)
            q = Euler((r0 + w * min(t, land), r0 * 2 + w * .7 * min(t, land), r0)) if t < land else Euler((pi / 2, 0, r0))
            o.matrix_world = M.LocRotScale(p if t > 0 else V((0, 9, -5)), q, V((1, 1, 1)))
        for i, q in enumerate(s.notes):
            u = (a / TAU + i / 4) % 1
            x0 = (-.85, .98, -.45, .62)[i]
            e = win(c, .86, 1) * min(1, u / .18, (1 - u) / .2)
            grow(q, O + V((x0 + .12 * sin(u * 5 + i) + .1 * (1 if x0 > 0 else -1) * u, .1, 1.05 + .55 * u)), .85 * e + .001, (0, rad(14) * sin(u * 6 + i), 0))
        # the guests
        w = win(c, .56, .78)
        wh = ((s.man, V((-1.80, .02, 0)), 34, 1.85), (s.girl, V((-1.02, -.48, 0)), 30, 1.5), (s.boy, V((1.56, -.34, 0)), -36, 1.5))
        for i, (fig, loc, yaw, hz) in enumerate(wh):
            h0 = V(look(loc, yaw, K, V((-.2 if i == 2 else .1, .9, 1.0)), hz))
            h1 = V(look(loc, yaw, K, O + V((0, .3, 1.2)), hz))
            s0 = bell(c, -.01, .0)
            if i == 1:
                A = dict(REST, hands={'L': (.31, -.05, .62), 'R': (-.14, -.36, 1.50)}, elbow={'L': (.6, .6, -.2), 'R': (-1, .1, -.2)}, palm={'L': (-1, 0, 0), 'R': (0, .2, -1)}, head=tuple(h0))      # a hand over her eyes: nobody there?
            else:
                A = dict(shrug(tilt=9 if i else -7), head=tuple(h0 + V((0, rad(9 if i else -7), 0))))
                if i == 0:
                    A['hands'] = {'L': (.46, -.24, 1.28), 'R': (-.46, -.24, 1.28)}
            B = cheer(a + i * 1.1, 1 if i % 2 else -1, hi=1.46 if i else 1.86)
            sw = sin(a + i * 1.1)
            if i == 0:
                B['hands'] = {'L': (.24, -.40, 1.46), 'R': (-.24 + .18 * abs(sin(a * 2)), -.42, 1.46)}
                B['elbow'] = {'L': (.9, .2, -.5), 'R': (-.9, .2, -.5)}
                B['palm'] = {'L': (-1, 0, 0), 'R': (1, 0, 0)}
            B['hip'] = (.05 * sw, 0, B['hip'][2])
            B['head'] = tuple(h1 * .8 + V(B['head']) * .8)
            put(fig, loc, yaw, K, **mix(A, B, w))
            mood(fig, 'a' if c < .24 else 'b' if c < .60 else 'c')


# ───────────────────────── 4 Somebody is talking too loudly on the mobile. ─────────────────────────
class loud(scene):
    box = (.05, .02, .95, .88)
    SOFA = ((-1.02, .46, 0), 14)

    def build(s):
        walls('#8fb8d6', '#7aa6c6')
        rug(-.10, -.62, 1.70, ('#e0a04e', '#f6ead0', '#e0a04e'), .46)
        # a shelf with books above the sofa
        w = wood('#c99057', '#a36a38', scale=.6)
        r = random.Random(6)
        for z in (1.30, 1.72):
            at(rbox(1.76, .22, .045, .012, w), (-1.20, YW - .12, z))
            x = -2.02
            while x < -.42:
                h, b = r.uniform(.19, .29), r.uniform(.045, .075)
                if z > 1.5 and -1.35 < x < -1.05:
                    x += .05
                    continue
                at(rbox(b, .15, h, .008, paint(r.choice(('#d9543f', '#4f7fb5', '#f0b53f', '#3f8f86', '#8a76c4', '#e9dfc8', '#c9738a')))), (x + b / 2, YW - .13, z + .023 + h / 2))
                x += b + .004
        at(lathe([(0, 0), (.07, 0), (.10, .07), (.07, .15), (.05, .17), (0, .17)], paint('#e9a273')), (-1.20, YW - .13, 1.742))
        for i in range(7):
            q = i * .9
            at(ellipsoid(.028, .012, .085, paint('#5fa052', rough=.7, coat=0), seg=16), (-1.20 + .05 * cos(q), YW - .13 + .03 * sin(q), 1.97), (0, rad(34 * cos(q)), 0))
        # pictures on the wall: they will shake
        s.pic = []
        for x, z, a, b, c1, c2, c3 in ((.18, 1.42, .50, .40, '#f4d9a0', '#e07f5a', '#6f9fb5'), (.84, 1.30, .36, .46, '#cfe3c8', '#5f9a68', '#f0c04a'), (1.36, 1.44, .42, .34, '#f0cfd0', '#8a76c4', '#f6f1e6')):
            g = Group()
            g.add(rbox(a, .035, b, .012, w), (0, 0, -b / 2 - .06))
            g.add(rbox(a - .09, .04, b - .09, .005, flat(c1)), (0, -.004, -b / 2 - .06))
            g.add(ellipsoid(a * .30, .012, b * .20, flat(c2), seg=32), (-a * .04, -.026, -b * .66 - .05))
            g.add(ellipsoid(a * .12, .012, a * .12, flat(c3), seg=32), (a * .18, -.028, -b * .34 - .05))
            g.add(tube([(-a * .3, 0, -.06), (0, -.005, 0), (a * .3, 0, -.06)], .006, paint('#6a5040'), smooth=False))
            at(ellipsoid(.018, .018, .018, paint(BRASS), seg=16), (x, YW - .05, z + b / 2 + .06))
            s.pic.append((g, V((x, YW - .045, z + b / 2 + .06))))
        # the sofa
        so, cu = paint('#cf6a55', rough=.8, coat=0), paint('#dc8069', rough=.8, coat=0)
        g = Group()
        g.add(rbox(1.62, .58, .20, .07, so), (0, .02, .17))
        g.add(rbox(1.58, .20, .72, .09, so), (0, .28, .47), (rad(-9), 0, 0))
        for sg in (-1, 1):
            g.add(rbox(.20, .62, .44, .085, so), (sg * .80, 0, .28))
            g.add(rbox(.68, .48, .13, .055, cu), (sg * .345, -.03, .300))
            for y in (-.20, .22):
                g.add(cyl(.032, .10, wood('#8a5a34', '#6b4326')), (sg * .70, y, 0))
        g.put(M.Translation(V(s.SOFA[0])) @ rz(rad(s.SOFA[1])))
        # a floor lamp, a plant
        at(cyl(.16, .03, paint('#4a5378')), (-2.34, .55, 0))
        at(tube([(0, 0, 0), (0, 0, 1.20)], .018, paint('#4a5378'), smooth=False), (-2.34, .55, .03))
        at(lathe([(.21, 0), (.215, .005), (.13, .26), (.125, .255)], paint('#ffe2a0', rough=.8, coat=0, emit=.5), seg=48), (-2.34, .55, 1.10))
        at(lathe([(0, 0), (.13, 0), (.18, .27), (.19, .30), (.17, .30), (0, .27)], paint('#4f7fb5')), (2.28, .62, 0))
        s.fern = []
        for i in range(9):
            q = i * .78
            s.fern.append((tube([(0, 0, .02), (cos(q) * .11, sin(q) * .08, .34), (cos(q) * .30, sin(q) * .20, .46 + .12 * (i % 3))], .048, paint('#4f9a55' if i % 2 else '#67ad62', rough=.6), radii=[.5, 1.1, .2]), i))
        s.ch, s.ball = Chute(1.98, 1.95), Ball()
        s.bell = Bell(1.80, 1.93)
        br = paint(BRASS, rough=.2, coat=.8)
        at(lathe([(0, -.10), (.08, -.09), (.13, -.02), (.145, .04), (.130, .04), (.115, -.01), (0, -.07)], br), (1.76, 1.0, 1.60))
        at(tube([(1.76, 1.10, 1.56), (1.76, YW, 1.54)], .016, br))
        # the people
        s.man = Adult('tim', top='#e0a33a', stripe='#fbf3e3', bottom='#4a5378')
        moods(s.man, a=('down', 'small', 'calm'), c=('open', 'laugh', 'keen'))
        s.boy, s.girl = Kid('boy', top='#3f8f76', bottom='#35426b'), Kid('ann', hair='#a84d25', top='#5b74b4', bottom='#e0a33a', shoe='#d9543f')
        for f in (s.boy, s.girl):
            moods(f, a=('down', 'smile', 'calm'), b=('open', 'o', 'up'), c=('closed', 'sad', 'effort'))
        p = s.phone = Group()
        p.add(rbox(.100, .024, .205, .012, paint('#2b3050', rough=.25)))
        p.add(rbox(.084, .006, .165, .004, paint('#9fd6ee', rough=.1, emit=.7)), (0, -.0125, 0))
        s.book = []
        for c in ('#d9543f', '#f0b53f'):
            g = Group()
            for sg in (-1, 1):
                q = rz(sg * rad(12))
                for o, l in ((rbox(.20, .016, .27, .006, paint(c)), (sg * .10, -.010, 0)), (rbox(.185, .026, .25, .006, paint('#fffaf0', rough=.8, coat=0)), (sg * .096, .012, 0)), (rbox(.11, .006, .05, .002, paint('#fff3d6')), (sg * .10, -.020, .05))):
                    g.items.append((o, q @ M.Translation(l)))
            s.book.append(g)
        s.wave = [(tube([(-cos(rad(q)), 0, sin(rad(q))) for q in range(-34, 35, 6)], .05, paint(('#e5533d', '#f2a53a')[i % 2], rough=.35), radii=[.35, .7, .9, 1, 1, 1, 1, 1, 1, .9, .7, .35]), i) for i in range(4)]

    def frame(s, f):
        c, a = s.clock(f)
        if c < .24:
            p, d = s.ch.roll(c / .24)
            s.ball.put(p, d)
        else:
            u = min(1, (c - .24) / .14)
            s.ball.put(hop(s.ch.b, (1.76, 1.0, 1.62), .05, u), -.8 - u)
        s.bell.ring(swing(c, .24, 7, .6, 7))
        on = win(c, .66, .86)                                # how loud it is
        tk = .5 + .5 * sin(a * 3) * (.75 + .25 * sin(a * 2 + 1))
        # the man
        ml, my = V((1.34, -.30, 0)), -34
        up = win(c, .38, .60)
        A = dict(REST, hands={'R': (-.10, -.36, 1.24), 'L': (.33, -.06, .86)}, elbow={'R': (-.9, .2, -.6), 'L': (.7, .6, -.2)}, palm={'R': (.4, .3, 1), 'L': (-1, 0, 0)}, head=(rad(18), 0, rad(-8)))
        g = sin(a * 2)
        B = dict(REST, hands={'R': (-.385, -.085, 1.77), 'L': (.50 + .06 * g, -.34, 1.38 + .16 * g)}, elbow={'R': (-1, .1, -.5), 'L': (.8, .4, -.7)}, palm={'R': (1, -.1, 0), 'L': (-.3, -.6, .8)},
                 head=(rad(-5) - rad(5) * tk, rad(-4) + rad(4) * sin(a), rad(-6) + rad(5) * sin(a)), chest=(rad(-3), rad(3) * sin(a), 0), hip=(.02 * sin(a), 0, .01 * tk))
        put(s.man, ml, my, K, **mix(A, B, up))
        mood(s.man, 'a' if c < .58 else 'c')
        talk(s.man, 'c', tk if c >= .62 else .2)
        buzz = .03 * sin(c * 190) * bell(c, .26, .44)
        h = s.man.m['handR'] @ V((0, 0, .06))
        m0 = M.Translation(h + V((0, -.01, .06))) @ rz(rad(my + 180)) @ M.Rotation(rad(-46), 4, 'X') @ M.Rotation(buzz * 6, 4, 'Y')
        hd = s.man.m['hd']
        m1 = hd @ M.Translation((-.352, -.035, -.10)) @ M.Rotation(rad(-90), 4, 'Z') @ M.Rotation(rad(10), 4, 'Y')
        l0, r0, _ = m0.decompose()
        l1, r1, _ = m1.decompose()
        s.phone.put(M.LocRotScale(l0.lerp(l1, up), r0.slerp(r1, up), V((1, 1, 1)) * .98))
        # the waves of the noise
        mo = hd @ V((0, -HEAD_R * 1.0, -.13))
        for o, i in s.wave:
            u = (a / TAU * 2 + i / 4) % 1
            e = on if c < 1 else 1
            R = lerp(.16, 1.34, u)
            o.data.bevel_depth = .042 * e * min(1, u / .12, (1 - u) / .35) / R + .00001
            o.matrix_world = M.LocRotScale(mo + V((-.06, -.16, .0)), Euler((0, rad(4), rad(-6))), V((R * e + .001,) * 3))
        for i, (g_, p) in enumerate(s.pic):
            g_.put(M.Translation(p) @ M.Rotation(on * (rad((7, -9, 8)[i]) + rad(3.5) * sin(a * 4 + i * 2)), 4, 'Y'))
        for o, i in s.fern:
            o.matrix_world = M.Translation((2.28, .62, .26)) @ M.Rotation(on * rad(4) * sin(a * 3 + i), 4, 'Y')
        # the children were reading
        L, Y = s.SOFA
        ears = win(c, .70, .88)
        for i, (fig, x) in enumerate(((s.boy, -.37), (s.girl, .35))):
            loc = V(L) + rz(rad(Y)) @ V((x, -.155, 0))
            yaw = Y + (4 if i == 0 else 12)
            bk = V((0, -.36, .92))
            q = .006 * sin(a * 6 + i) * on
            A = dict(hands={'L': tuple(bk + V((.17, .04, -.02))), 'R': tuple(bk + V((-.17, .04, -.02)))}, elbow={'L': (.9, .2, -.5), 'R': (-.9, .2, -.5)}, palm={'L': (-1, 0, .2), 'R': (1, 0, .2)}, head=(rad(16), 0, 0), chest=(rad(2), 0, 0))
            B = dict(hands={'L': (.385 + q, -.05, 1.34), 'R': (-.385 + q, -.05, 1.34)}, elbow={'L': (1, -.25, -.1), 'R': (-1, -.25, -.1)}, palm={'L': (-1, 0, 0), 'R': (1, 0, 0)}, head=(rad(12) + rad(3) * sin(a * 2), rad(-6 if i == 0 else -8) + rad(2) * sin(a * 2 + i), rad(-12)), chest=(rad(9), rad(-5), 0))
            sh = .5 * on * sin(a * 2 + i * 2)
            fe = {'L': (.13, -.34 - .05 * sh, .24 + .02 * sh), 'R': (-.13, -.34 + .05 * sh, .24 - .02 * sh)}
            pz = mix(A, B, ears)
            lk = bell(c, .34, .74)                            # first they look up
            hh = V(look(loc, yaw, K, mo, 1.45))
            pz['head'] = tuple(V(pz['head']).lerp(hh, lk))
            if ears > 0:
                fig.pose(hip=(0, .08, -.115), chest=pz['chest'], head=pz['head'])
                for sd, sg in (('L', 1), ('R', -1)):
                    e = fig.m['hd'] @ V((sg * (HEAD_R + .030), -.015, -.105))
                    pz['hands'][sd] = tuple(V(A['hands'][sd]).lerp(e, ears))
            put(fig, loc, yaw, K, hip=(0, .08, -.115), feet=fe, footpitch=(rad(-8), rad(-8)), **pz)
            mood(fig, 'a' if c < .36 else 'b' if c < .74 else 'c')
            # the book slides down and stays on the rug
            b0 = M.Translation(wpt(loc, yaw, K, bk)) @ rz(rad(yaw)) @ M.Rotation(rad(14), 4, 'X')
            u = win(c, .68, .86)
            to = V(((-1.22, -.50, .05), (-.44, -.56, .05))[i])
            p0 = b0.translation
            rt = b0.to_quaternion().slerp(Euler((rad(90), 0, rad((24, -20)[i]))).to_quaternion(), u)
            p = p0.lerp(to, u)
            p.z = lerp(p0.z, to.z, u * u)
            s.book[i].put(M.LocRotScale(p, rt, V((.92,) * 3)))


# ───────────────────────── the front of the house ─────────────────────────
HCAM = dict(span=4.86, target=(.10, 0, 2.06), elev=3)
HASPECT = .98
OW_, OH_, PW, Z0 = 1.60, 1.10, .15, .22                     # an opening, a post, the height of the lowest floor


def openings():
    """Left, bottom, right, top of the four rooms, in the order of the sentences."""
    x = (-OW_ - PW / 2, PW / 2)
    z = (Z0 + OH_ + .20, Z0)
    return [(x[i % 2], z[i // 2], x[i % 2] + OW_, z[i // 2] + OH_) for i in range(4)]


PATH = []                                                   # where the ball runs, for the page


def house():
    """Posts, floors, a roof of round tiles, a chimney with a funnel, and the brass ball run from the top to the cup."""
    cr, navy, br = paint('#f6ecd8', rough=.5), paint('#36457f'), paint(BRASS, rough=.22, coat=.8)
    W, top = OW_ + PW * 1.5, Z0 + 2 * OH_ + .20
    for x in (-OW_ - PW, 0, OW_ + PW):
        at(rbox(PW, .36, 2 * OH_ + .42, .02, cr), (x, 0, Z0 + OH_ + .10))
    for z, h in ((Z0 - .10, .20), (Z0 + OH_ + .10, .20), (top + .10, .20)):
        at(rbox(2 * W + .06, .40, h, .025, cr), (0, 0, z))
    for l, b, r, t in openings():                            # navy frames round the rooms
        for x in (l, r):
            at(rbox(.045, .05, t - b + .045, .012, navy), (x, -.19, (t + b) / 2))
        for z in (b, t):
            at(rbox(r - l + .045, .05, .045, .012, navy), ((l + r) / 2, -.19, z))
    at(rbox(2 * W + .50, .80, .09, .03, wood('#c99057', '#a36a38', scale=.6)), (0, 0, -.045 + .005))
    for sg in (-1, 1):                                       # bushes in tubs
        x = sg * (W + .14)
        at(lathe([(0, 0), (.10, 0), (.135, .18), (.145, .20), (.125, .20), (0, .18)], paint('#c65f4c')), (x, -.12, .01))
        at(ellipsoid(.19, .19, .22, paint('#5f9f5f', rough=.9, coat=0)), (x, -.12, .38))
        at(ellipsoid(.13, .13, .14, paint('#72b06c', rough=.9, coat=0)), (x, -.12, .64))
    # the roof
    R0, RH, hw = top + .20, 1.02, W + .24
    at(sheet_([(-hw + .10, 0), (hw - .10, 0), (0, RH - .05)], .30, cr, .01), (0, -.10, R0))
    tiles = [paint(c, rough=.5) for c in ('#c85f4b', '#d6735c')]
    n, tw = 7, .262
    for j in range(n):                                       # rows of round tiles, each a little in front of the one below
        z0, z1 = R0 + j * RH / n, R0 + min(RH, (j + 1.15) * RH / n)
        off, m = (0 if j % 2 else .5), 220
        h0 = hw * (1 - (z0 - R0) / RH)
        bm = bmesh.new()
        col = []
        for i in range(m + 1):
            x = h0 - 2 * h0 * i / m
            lo = z0 - .052 * sqrt(max(0, 1 - (2 * ((x / tw + off) % 1) - 1) ** 2))
            hi = max(lo + .001, min(z1, R0 + RH * (1 - abs(x) / hw)))
            col.append([bm.verts.new((x, y_, z)) for y_, z in ((0, lo), (0, hi), (.05, hi), (.05, lo))])
        for p, q in zip(col, col[1:]):
            for k in range(4):
                bm.faces.new((p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4]))
        bm.faces.new(col[0])
        bm.faces.new(col[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        at(toy.from_bm(bm, 'tiles', tiles[j % 2], smooth=False), (0, -.17 - .022 * j, 0))
    for sg in (-1, 1):
        a, b = V((sg * (hw + .05), -.33, R0 - .02)), V((0, -.33, R0 + RH + .06))
        at(tube([a, b], .052, paint(CREAM), smooth=False))
        at(ellipsoid(.07, .07, .07, br), a)
    at(ellipsoid(.085, .085, .085, br), (0, -.33, R0 + RH + .10))
    # the round hole in the gable: here the ball comes out
    gz = R0 + .44
    at(cyl(.225, .10, paint(CREAM), bev=.03), (0, -.34, gz), (pi / 2, 0, 0))
    at(cyl(.170, .06, paint('#2b3050', rough=.8), bev=.01), (0, -.41, gz), (pi / 2, 0, 0))
    at(tube([(cos(q) * .185, 0, sin(q) * .185) for q in [i * TAU / 32 for i in range(32)]], .022, br, cyclic=True), (0, -.47, gz))
    # the chimney with its funnel
    cx = -.98
    at(rbox(.30, .28, .90, .02, paint('#b9705c', rough=.8, coat=0)), (cx, .0, R0 + .62))
    at(rbox(.38, .36, .08, .02, paint(CREAM)), (cx, .0, R0 + 1.08))
    f = lathe([(.05, 0), (.06, .10), (.20, .30), (.215, .30), (.07, .09), (.065, 0)], br, seg=64)
    at(f, (cx, 0, R0 + 1.10))
    # the run
    y, rb = -.36, .078
    def rail(a, b):
        for dy in (-.05, .05):
            at(tube([a + V((0, dy, -.066)), b + V((0, dy, -.066))], .0115, br, smooth=False))
        k = max(3, round((b - a).length / .42))
        for i in range(k):
            p = a.lerp(b, (i + .5) / k)
            at(tube([p + V((0, -.05, -.070)), p + V((0, .05, -.070)), p + V((0, .16, -.11))], .009, br, smooth=False))
    zt, zm, zb = R0 - .03, Z0 + OH_ + .17, Z0 - .05
    xr = W + .06
    r1 = (V((-.16, y, zt + .06)), V((xr, y, zt - .03)))
    r2 = (V((xr, y, zm + .05)), V((-xr, y, zm - .03)))
    r3 = (V((-xr, y, zb + .05)), V((xr + .06, y, zb - .02)))
    for r in (r1, r2, r3):
        rail(*r)
    for a, b, sg in ((r1[1], r2[0], 1), (r2[1], r3[0], -1)):   # the bends at the ends
        h = (a.z - b.z) / 2
        L = [V((a.x + sg * sin(q) * .24, y, b.z + h + cos(q) * h)) for q in [pi * i / 20 for i in range(21)]]
        for dy in (-.05, .05):
            at(tube([p + V((sg * .066 * sin(pi * i / 20), dy, .066 * cos(pi * i / 20) if 0 else 0)) for i, p in enumerate(L)], .0115, br))
        for i in (5, 10, 15):
            p = L[i] + V((sg * .066, 0, 0))
            at(tube([p + V((0, -.05, 0)), p + V((0, .05, 0)), p + V((-sg * .10, .20, 0))], .009, br, smooth=False))
    end = V((xr + .28, y, zb - .10))
    at(lathe([(0, -.10), (.07, -.09), (.12, -.02), (.135, .05), (.120, .05), (.105, -.01), (0, -.07)], br), end)
    # the way of the ball as points with the time in which it gets there
    P = [(0, V((cx, 0, R0 + 1.75)))]
    def line(a, b, n, dt):
        t0 = P[-1][0]
        for i in range(n + 1):
            P.append((t0 + dt * (i + (1 if 1 else 0)) / (n + 1), a.lerp(b, i / n)))
    def bend(a, b, sg, dt):
        t0, h = P[-1][0], (a.z - b.z) / 2
        for i in range(1, 13):
            q = pi * i / 12
            P.append((t0 + dt * i / 12, V((a.x + sg * sin(q) * .24, y, b.z + h + cos(q) * h))))
    line(V((cx, 0, R0 + 1.75)), V((cx, 0, R0 + 1.30)), 4, .28)
    PATH.append(len(P))                                     # here it vanishes in the funnel
    P.append((P[-1][0] + .55, V((0, -.44, gz))))
    t0 = P[-1][0]
    for i in range(1, 7):                                   # out of the gable and down on to the first rail
        u = i / 6
        P.append((t0 + .34 * u, V((.10 * u, lerp(-.44, y, u), lerp(gz, zt + .05, u * u)))))
    line(V((.10, y, zt + .05)), r1[1], 10, .95)
    bend(r1[1], r2[0], 1, .42)
    line(*r2, 16, 1.25)
    bend(r2[1], r3[0], -1, .42)
    line(*r3, 16, 1.25)
    t0 = P[-1][0]
    for i in range(1, 6):
        u = i / 5
        P.append((t0 + .22 * u, r3[1].lerp(end + V((0, 0, .0)), u) + V((0, 0, .10 * 4 * u * (1 - u)))))
    PATH.append(P)
    PATH.append(rb)
