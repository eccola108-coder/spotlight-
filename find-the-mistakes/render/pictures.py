"""Exercise 6: five pictures, one for each sentence. At first something in the picture is wrong; when the sentence is corrected, it comes right (NC frames) and goes on in a loop (NL frames)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../correct-order/render'))
from rooms import *
import theatre, toy

SNOW, INK = '#fffaf0', '#2b3050'
EMMA = dict(hair='#7d4023', top='#4f8fc4', bottom='#d9634e', shoe='#f0b53f')
BEN = dict(hair='#3a2620', top='#e3a234', bottom='#35426b', shoe='#d9543f')


class scene(scene):
    NC, NL, FPS, MODE = 30, 16, 12, 'then'
    N = 46
    box = (.02, .04, .98, .76)


AWAY = M.Translation((0, 9, -6))


def size(k):
    return M.Diagonal((max(.0008, k),) * 3 + (1,))


def pop(c, t, d=.10, over=.35):
    """0 → a little more than 1 → 1."""
    u = max(0, min(1, (c - t) / d))
    return u * (1 + over * sin(pi * u))


def cloth(pts, col):
    return paint(col, rough=.85, coat=0)


def balloon_(c):
    g = Group()
    g.add(lathe(smooth_profile([(0, -.235), (.03, -.232), (.105, -.165), (.178, -.03), (.188, .06), (.150, .165), (.07, .215), (0, .225)]), paint(c, rough=.10, coat=1), seg=48))
    g.add(lathe([(.006, -.255), (.030, -.262), (.006, -.228)], paint(c, rough=.2), seg=20))
    return g


def puff(r, c='#8b8290'):
    return ellipsoid(r, r * .9, r * .85, paint(c, rough=.95, coat=0), seg=24)


def gift(w, h, c, r):
    g = Group()
    g.add(rbox(w, w, h, .014, paint(c, rough=.4)), (0, 0, h / 2))
    g.add(rbox(w * 1.06, w * 1.06, h * .22, .012, paint(c, rough=.4)), (0, 0, h * .92))
    for rot in (0, pi / 2):
        g.add(rbox(w * .20, w * 1.085, h * 1.04, .006, paint(r, rough=.35)), (0, 0, h * .53), (0, 0, rot))
    for sg in (-1, 1):
        g.add(ellipsoid(w * .24, w * .10, w * .15, paint(r, rough=.35), seg=24), (sg * w * .20, 0, h * 1.14), (0, sg * rad(-28), 0))
    g.add(ellipsoid(w * .08, w * .08, w * .08, paint(r, rough=.35), seg=20), (0, 0, h * 1.10))
    return g


# ───────────────────────── 1 What classes are you taking this term? ─────────────────────────
class term(scene):
    box = (.04, .10, .96, .76)
    X = (-1.24, -.62, 0, .62, 1.24)
    COL = ('#e0705a', '#eab04a', '#62ac8c', '#5b93c9', '#9384cc')

    def build(s):
        walls('#f0d9a4', '#8fb9c9', ('#d9b184', '#c0925f'))
        rug(0, -.74, 1.72, ('#5f93a8', '#f5e9cf', '#5f93a8'), .42)
        W, H, D, yf = .58, 1.60, .42, YW - .44
        s.H, s.yf = H, yf
        dark = paint('#54607e', rough=.9, coat=0)
        at(rbox(3.24, D + .06, .10, .02, paint(INK)), (0, yf + D / 2, .05))
        at(rbox(3.20, D + .06, .07, .02, paint(CREAM)), (0, yf + D / 2, H + .13))
        s.door = []
        for i, x in enumerate(s.X):
            c = paint(s.COL[i], rough=.4)
            at(rbox(W - .02, .03, H, .006, dark), (x, YW - .03, .10 + H / 2))
            for sg in (-1, 1):
                at(rbox(.035, D, H, .008, c), (x + sg * (W / 2 + .006), yf + D / 2 + .01, .10 + H / 2))
            at(rbox(W - .04, D - .04, .035, .008, paint(CREAM)), (x, yf + D / 2 + .02, .68))
            for q in range(3):
                at(rbox(.052, .22, .20 + .03 * ((i + q) % 2), .006, paint(s.COL[(i + q + 1) % 5])), (x - .12 + q * .062, yf + .26, .22 + .015 * ((i + q) % 2)))
            g = Group()
            g.add(rbox(W - .035, .035, H - .03, .014, c), (W / 2, 0, 0))
            g.add(rbox(W - .16, .012, H - .18, .010, paint(s.COL[i], rough=.6)), (W / 2, -.020, 0))
            for k in range(4):
                g.add(rbox(.24, .018, .026, .008, dark), (W / 2, -.024, H / 2 - .20 - .055 * k))
            g.add(rbox(.040, .05, .16, .014, paint(BRASS, rough=.2, coat=.8)), (W - .075, -.042, -.06))
            g.add(cyl(.055, .012, paint(CREAM), bev=.004, seg=32), (W / 2, -.022, .36), (pi / 2, 0, 0))
            s.door.append((g, V((x - W / 2 + .018, yf, .10 + H / 2)), .12 + .075 * i))
        # above the lockers: a school clock and two lamps
        at(cyl(.20, .05, paint(INK), bev=.015), (0, YW - .02, 2.03), (pi / 2, 0, 0))
        at(cyl(.165, .02, paint(SNOW), bev=.004), (0, YW - .065, 2.03), (pi / 2, 0, 0))
        for a, l in ((-.9, .085), (.9, .12)):
            at(capsule(.010, .008, l, paint(INK)), (0, YW - .095, 2.03), (0, a, 0))
        for x, cs in ((-2.06, ('#e0705a', '#f5e9cf', '#5f93a8')), (2.06, ('#62ac8c', '#eab04a', '#f5e9cf'))):   # pupils' pictures
            at(rbox(.60, .03, .46, .012, wood('#c99057', '#a36a38')), (x, YW - .02, 1.56))
            at(rbox(.52, .03, .38, .005, flat(cs[1])), (x, YW - .035, 1.56))
            at(ellipsoid(.13, .012, .10, flat(cs[0]), seg=32), (x - .07, YW - .055, 1.52))
            at(ellipsoid(.07, .012, .07, flat(cs[2]), seg=32), (x + .13, YW - .058, 1.63))
        s.things()
        s.girl, s.boy = Kid('ann', **EMMA), Kid('sam', **BEN)
        moods(s.girl, a=('open', 'open', 'keen'), b=('open', 'o', 'up'), c=('happy', 'laugh', 'up'))
        moods(s.boy, a=('open', 'sad', 'sad'), b=('open', 'o', 'up'), c=('happy', 'open', 'up'))
        q = s.q = Group()                                   # the boy does not understand
        q.add(text3d('?', .46, .10, paint('#d9634e', rough=.25, coat=.8), bevel=.022, path=theatre.FONT7), (0, 0, 0), (pi / 2, 0, 0))
        s.sp = sparkle(8)

    def things(s):
        T = s.th = []
        br, w = paint(BRASS, rough=.2, coat=.8), wood('#c98d55', '#a06836', scale=.6)
        g = Group()                                         # geography
        g.add(ellipsoid(.165, .165, .165, paint('#5aa0cf', rough=.2, coat=.9)), (0, 0, .30))
        r = random.Random(3)
        for a, b, k in ((-.5, .5, .09), (-.2, .1, .075), (.1, -.35, .07), (.65, .45, .085), (.8, -.1, .07), (1.5, .3, .09), (2.6, .1, .1), (-1.6, .3, .1), (-.75, -.25, .05)):
            d = V((sin(a) * cos(b), -cos(a) * cos(b), sin(b)))
            o = ellipsoid(k, k * .8, .018, paint('#7cb765', rough=.5, coat=.2), seg=24)
            o.data.transform(M.Translation(d * .158) @ V((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
            g.add(o, (0, 0, .30))
        g.add(tube([(cos(q) * .195, 0, .30 + sin(q) * .195) for q in [rad(-100 + i * 12) for i in range(17)]], .013, br))
        g.add(cyl(.018, .10, br, seg=24), (0, 0, .04))
        g.add(cyl(.11, .045, w, bev=.015), (0, 0, 0))
        T.append(g)
        g = Group()                                         # art
        p = [(cos(q) * .21, .22 + sin(q) * .165 * (1 - .18 * max(0, cos(q - 5.2)))) for q in [i * TAU / 40 for i in range(40)]]
        g.add(sheet_(p, .030, wood('#e3b47c', '#c48b52'), .010), (0, 0, 0))
        for i, c in enumerate(('#e0473a', '#f3c352', '#5fb06c', '#4f86c6', '#8f6bc0')):
            q = rad(200 - i * 42)
            g.add(ellipsoid(.036, .020, .032, paint(c, rough=.12, coat=1), seg=20), (cos(q) * .135, -.008, .225 + sin(q) * .105))
        g.add(cyl(.032, .014, paint('#54607e'), bev=.004, seg=24), (.085, -.001, .130), (pi / 2, 0, 0))
        g.add(capsule(.014, .010, .34, paint('#d9634e')), (.02, -.045, .10), (0, rad(38), 0))
        g.add(lathe([(.014, 0), (.024, .03), (.018, .07), (0, .10)], paint('#4f86c6'), seg=20), (.235, -.045, .375), (0, rad(38), 0))
        T.append(g)
        g = Group()                                         # sport
        g.add(ellipsoid(.165, .165, .165, paint('#fbf7ee', rough=.25, coat=.7)), (0, 0, .165))
        f = (1 + sqrt(5)) / 2
        for v in [(0, a, b * f) for a in (-1, 1) for b in (-1, 1)] + [(a, b * f, 0) for a in (-1, 1) for b in (-1, 1)] + [(b * f, 0, a) for a in (-1, 1) for b in (-1, 1)]:
            d = (M.Rotation(.35, 4, 'X') @ M.Rotation(.3, 4, 'Z') @ V(v)).normalized()
            o = cyl(.058, .014, paint(INK, rough=.3), bev=.006, seg=5)
            o.data.transform(M.Translation(d * .153) @ V((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
            g.add(o, (0, 0, .165))
        T.append(g)
        g = Group()                                         # music
        t = trumpet()
        for o, l in t.items:
            g.items.append((o, M.Translation((.34, 0, .20)) @ M.Rotation(rad(-90), 4, 'Z') @ M.Rotation(rad(-8), 4, 'X') @ M.Diagonal((.92, .92, .92, 1)) @ l))
        T.append(g)
        g = Group()                                         # science
        gl = paint('#d8eef6', rough=.06, coat=1)
        g.add(lathe(smooth_profile([(0, 0), (.13, .003), (.155, .03), (.13, .10), (.07, .20), (.048, .25), (.046, .34)]) + [(.062, .35), (.062, .365), (.040, .365)], gl, seg=48))
        g.add(lathe(smooth_profile([(.1565, .028), (.1355, .095), (.101, .155)]), paint('#e07ab0', rough=.1, coat=1), seg=48), (0, 0, 0), (0, 0, 0), (1.015, 1.015, 1))
        s.bub = [ellipsoid(.030, .030, .030, paint(c, rough=.08, coat=1), seg=20) for c in ('#f3a6cc', '#f7c6de', '#e07ab0')]
        T.append(g)
        s.land = [V((-1.10, -.44, 0)), V((-.56, -.80, 0)), V((-.06, -.52, 0)), V((.58, -.84, 0)), V((1.14, -.46, 0))]

    def frame(s, f):
        c, a = s.clock(f)
        for i, (g, p, t) in enumerate(s.door):
            o = win(c, t, t + .16)
            th = -rad(112) * o + swing(c, t + .13, 5, .20, 8)
            g.put(M.Translation(p) @ rz(th))
        for i, g in enumerate(s.th):
            t = s.door[i][2] + .07
            u = max(0, min(1, (c - t) / .24))
            src = V((s.X[i], s.yf + .25, .70))
            big = lerp(.62, 1, ease(u * 2.2))             # small enough for its locker at first
            p = hop(src, s.land[i], .42, ease(u) * .4 + u * .6)
            ju = abs(sin(a / 1 + i * .9)) if c >= 1 else 0
            h2 = bell(c, t + .24, t + .36) * .14
            jj = .15 * max(0, sin(a * 1 + i * TAU / 5)) ** 1
            p.z += h2 + jj
            sq = 1 - .10 * max(0, -sin(a + i * TAU / 5)) * (c >= 1)
            spin = TAU * ease(u) + rad(10) * sin(a + i * TAU / 5)
            g.put(M.Translation(p) @ rz(spin) @ M.Rotation(rad(7) * sin(a + i * 2) * (c >= .9), 4, 'Y') @ M.Diagonal((1.34 * (2 - sq) ** .5,) * 2 + (1.34 * sq, 1)) @ size(big))
            if i == 4:
                fl = M.Translation(p) @ M.Diagonal((1.34,) * 3 + (1,))
                on = win(c, .86, 1)
                for k, b in enumerate(s.bub):
                    v = (a / TAU + k / 3) % 1
                    b.matrix_world = fl @ M.Translation((.05 * sin(v * 9 + k), 0, .38 + .36 * v)) @ size(on * min(1, v / .15, (1 - v) / .2) * (.7 + .2 * k))
        up = win(c, .55, .80)
        x0 = 1 - win(c, .02, .14)
        for i, (fig, loc, yaw) in enumerate(((s.girl, V((-1.92, -.32, 0)), 42), (s.boy, V((1.92, -.32, 0)), -42))):
            mid = V((0, -.2, .75 + .4 * (1 - win(c, .3, .6))))
            oth = V((1.9 if i == 0 else -1.9, -.32, 1.25))
            hd = V(look(loc, yaw, K, oth.lerp(mid, win(c, .08, .24)), 1.5))
            if i == 0:                                      # she asks
                A = dict(REST, hands={'L': (.34, -.40, 1.02), 'R': (-.30, -.10, .66)}, elbow={'L': (.9, .3, -.5), 'R': (-.7, .6, -.2)}, palm={'L': (-.4, 0, 1), 'R': (1, 0, 0)}, head=tuple(hd))
            else:                                           # he scratches his head
                A = dict(REST, hands={'L': (.34, -.10, 1.62), 'R': (-.26, -.24, .80)}, elbow={'L': (1, .1, .1), 'R': (-.8, .4, -.3)}, palm={'L': (-1, 0, .2), 'R': (0, 0, 1)}, head=tuple(hd + V((0, rad(-9) * x0, 0))))
            B = cheer(a + i * pi / 2, 1 if i else -1)
            B['head'] = tuple(hd * .8 + V(B['head']) * .8)
            put(fig, loc, yaw, K, **mix(A, B, up))
            mood(fig, 'a' if c < .12 else 'b' if c < .58 else 'c')
        k = 1 - win(c, .02, .12)
        s.q.put(M.Translation((1.34, -.40, 1.46 + .25 * (1 - k))) @ rz(rad(-10) + TAU * (1 - k)) @ M.Rotation(rad(8), 4, 'Y') @ size(k))
        for i, o in enumerate(s.sp):
            v = (a / TAU + i / 8) % 1
            q = i * 2.4
            o.matrix_world = M.LocRotScale(V((cos(q) * 1.15, -.30 + .25 * sin(q), .62 + .55 * ((i * .618) % 1) + .15 * v)), Euler((0, v * 2, 0)), V((max(.001, bell(v, 0, 1) * win(c, .88, 1) * .9),) * 3))


# ───────────────────────── 2 My little cousin still believes in Father Christmas. ─────────────────────────
class Santa(Adult):
    """Father Christmas: a red coat with a white hem, a big belly, a beard, a hat."""
    def __init__(s, **k):
        super().__init__('dad', top='#c93f38', stripe='#fbf6ec', bottom='#c93f38', shoe='#33303c', sole='#22202a', hair='#f4f0e8', **k)
        red, wh, R = paint('#c93f38', rough=.8, coat=0), paint(SNOW, rough=.95, coat=0), HEAD_R
        P = s.parts
        for o in s.wear:
            bpy.data.objects.remove(o)
        s.wear = []
        b = ellipsoid(.262, .235, .270, red)
        b.data.transform(M.Translation((0, -.028, .165)))
        s.wear.append(b)
        c = lathe(smooth_profile([(.300, -.29), (.302, -.25), (.262, -.06), (.235, .10), (.18, .20)]), red, sy=.90)
        c.modifiers.new('s', 'SOLIDIFY').thickness = .02
        h = tube([(cos(a) * .303, sin(a) * .272, -.285) for a in [i * TAU / 32 for i in range(32)]], .048, wh, cyclic=True)
        bl = lathe([(.262, .052), (.276, .056), (.279, .09), (.276, .124), (.262, .128)], paint('#33303c'), sy=.91)
        bu = rbox(.13, .03, .10, .012, paint(BRASS, rough=.2, coat=.8))
        bu.data.transform(M.Translation((0, -.262, .09)))
        s.low = [c, h, bl, bu]
        for side in 'LR':                                   # white cuffs, mittens, high boots
            P['cuff' + side].data.materials[0] = red
            P['ha' + side].data.materials[0] = paint('#3f8f76', rough=.9, coat=0)
            P['so' + side].data.materials[0] = paint('#33303c')
            P['so' + side].data.transform(M.Diagonal((1.28, 1.28, 2.1, 1)))
        s.cuffs = {d: tube([(cos(a) * .052, sin(a) * .052, 0) for a in [i * TAU / 16 for i in range(16)]], .034, wh, cyclic=True) for d in 'LR'}
        bits = []
        for u, v, r in ((-.95, -.20, .10), (-.80, -.45, .13), (-.52, -.66, .15), (-.20, -.80, .17), (.20, -.80, .17), (.52, -.66, .15), (.80, -.45, .13), (.95, -.20, .10), (0, -1.02, .17), (-.34, -.98, .15), (.34, -.98, .15), (-1.02, .05, .07), (1.02, .05, .07)):
            e = ellipsoid(r, r * .72, r, wh, seg=24)
            e.data.transform(M.Translation(surf(u, v, .012)))
            bits.append(e)
        P['h_beard'] = merge(bits, wh, voxel=.014, smooth_it=8)
        bits = []
        for sg in (-1, 1):
            for i in range(5):
                u = i / 4
                e = ellipsoid(.052 * (1 - .55 * u), .040, .040 * (1 - .5 * u), wh, seg=20)
                e.data.transform(M.Translation(surf(sg * (.07 + .34 * u), -.235 - .05 * u + .06 * u * u, .030)))
                bits.append(e)
        P['h_mous'] = merge(bits, wh, voxel=.010, smooth_it=5)
        n = V((0, .30, .95)).normalized()
        q = V((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4()
        cone = tube([(0, 0, .0), (0, .01, .10), (.03, .03, .22), (.13, .05, .32), (.26, .05, .30), (.34, .03, .20)], .10, red, radii=[3.72, 3.35, 2.25, 1.35, .75, .35])
        cone.data.transform(M.Translation(n * .13) @ q)
        bm = bmesh.new()
        P['h_hat'] = cone
        rim = tube([(cos(a) * R * 1.10, sin(a) * R * 1.09, 0) for a in [i * TAU / 28 for i in range(28)]], .062, wh, cyclic=True)
        rim.data.transform(M.Translation(n * .135) @ q)
        P['h_rim'] = rim
        pm = ellipsoid(.085, .085, .085, wh, seg=24)
        pm.data.transform(M.Translation(n * .13) @ q @ M.Translation((.36, .03, .13)))
        P['h_pom'] = pm

    def white(s):
        for k, o in s.parts.items():
            if '_br' in k:
                o.data.materials[0] = paint(SNOW, rough=.95, coat=0)

    def pose(s, *a, **k):
        super().pose(*a, **k)
        for o in s.low:
            o.matrix_world = s.m['pel']
        for d, o in s.cuffs.items():
            o.matrix_world = s.m['hand' + d] @ M.Translation((0, 0, -.025))

    def every(s):
        return super().every() + s.low + list(s.cuffs.values())


class santa(scene):
    box = (.10, .10, .92, .76)
    FX = -.20

    def build(s):
        walls('#a9c9a4', '#8db68c')
        rug(-.15, -.74, 1.70, ('#c9604c', '#f2dfbd', '#c9604c'), .44)
        X, br = s.FX, paint('#c8735b', rough=.8, coat=0)
        Y0, W, H = .58, 1.06, 1.16                           # the front of the chimney; the opening
        for sg in (-1, 1):
            at(rbox(.26, YW - Y0, H + .04, .02, br), (X + sg * (W / 2 + .13), (YW + Y0) / 2, H / 2))
        at(rbox(W + .52, YW - Y0, 1.40, .02, br), (X, (YW + Y0) / 2, H + .70))
        pal = ('#d08068', '#c06a53', '#d68b70')
        for j in range(16):
            for i in range(-4, 5):
                x = i * .225 + (.11 if j % 2 else 0)
                z = .09 + j * .150
                if abs(x) > W / 2 + .17 or (z < H + .04 and abs(x) < W / 2 + .09):
                    continue
                at(rbox(.205, .02, .125, .010, paint(pal[(i * 2 + j) % 3], rough=.8, coat=0)), (X + x, Y0 - .004, z))
        at(rbox(W + .02, .03, H + .1, .004, paint('#4a3a3c', rough=.95, coat=0)), (X, YW - .03, H / 2))
        for sg in (-1, 1):
            at(rbox(.02, YW - Y0 - .03, H, .004, paint('#5a4648', rough=.95, coat=0)), (X + sg * (W / 2 - .005), (YW + Y0) / 2 + .015, H / 2))
        at(rbox(W, .55, .012, .004, paint('#6a5a5c', rough=.95, coat=0)), (X, .9, .03))
        at(rbox(W + .76, .34, .09, .03, paint(CREAM)), (X, Y0 - .06, H + .10))
        at(rbox(W + .62, .80, .05, .018, paint('#8b8f9c', rough=.7)), (X, Y0 + .20, .005))
        gr = [paint('#4b8f55', rough=.85, coat=0), paint('#5da062', rough=.85, coat=0)]
        for i in range(27):                                  # fir, balls and candles on the mantelpiece
            x = X - .74 + 1.48 * i / 26
            at(ellipsoid(.062, .052, .045, gr[i % 2], seg=14), (x, Y0 - .14, H + .165))
            if i % 5 == 2:
                at(ellipsoid(.046, .046, .046, paint(('#d9453a', '#f3c04a', '#5a8fd0')[i // 5 % 3], rough=.1, coat=1), seg=24), (x, Y0 - .185, H + .175))
        for x, h in ((-.62, .17), (.62, .17), (-.50, .11), (.50, .11)):
            at(cyl(.034, h, paint(SNOW), bev=.008, seg=32), (X + x, Y0 - .02, H + .17))
            at(ellipsoid(.017, .017, .034, paint('#ffc94a', emit=2), seg=16), (X + x, Y0 - .02, H + .215 + h))
        # two stockings at the sides
        for i, (sg, c) in enumerate(((-1, '#5a8fd0'), (1, '#eab04a'))):
            m = paint(c, rough=.85, coat=0)
            x = X + sg * (W / 2 + .14)
            at(merge([at(capsule(.062, .066, .20, m), (0, 0, -.28)), at(ellipsoid(.105, .060, .062, m), (.055, 0, -.285))], m, voxel=.011, smooth_it=5), (x, Y0 - .16, H + .03))
            at(cyl(.076, .07, paint(SNOW, rough=.95, coat=0), bev=.02, seg=32), (x, Y0 - .16, H - .05))
        # the tree
        T = V((1.86, .46, 0))
        at(lathe([(0, 0), (.17, 0), (.22, .25), (.235, .27), (.20, .27), (0, .24)], paint('#b5503f')), T)
        tier = ((.60, .34, .92), (.48, .68, 1.20), (.36, 1.00, 1.46), (.24, 1.28, 1.70))
        cols = ('#d9453a', '#f3c04a', '#5a8fd0', '#f5f0e4', '#b06bb5')
        for i, (r, a, b) in enumerate(tier):
            at(lathe(smooth_profile([(0, a + .05), (r * .6, a + .02), (r, a), (r * .97, a + .05), (r * .50, lerp(a, b, .52)), (r * .14, lerp(a, b, .93)), (0, b)]), gr[i % 2], seg=64), T)
            n = 6 - i
            for j in range(n):
                q = rad(-90 + (j - (n - 1) / 2) * (156 / n))
                at(ellipsoid(.056, .056, .056, paint(cols[(i * 2 + j) % 5], rough=.1, coat=1), seg=24), T + V((cos(q) * r * .96, sin(q) * r * .96, a - .02)))
        at(star(.15, .05, paint('#ffc93a', rough=.2, emit=.15)), T + V((0, -.02, 1.84)))
        window(-1.90, 1.42, .84, .86, '#5f7fb8', .25)
        for i in range(14):
            at(ellipsoid(.014, .006, .014, paint('#ffffff', emit=.6), seg=12), (-2.26 + .056 * i, YW - .045, 1.06 + .70 * ((i * .618) % 1)))
        at(ellipsoid(.07, .006, .07, paint('#fff3c9', emit=.8), seg=32), (-1.72, YW - .045, 1.68))
        # a plate with biscuits and a glass of milk, ready for him
        st = V((-1.20, .46, 0))
        for q in (0, 2.1, 4.2):
            at(capsule(.020, .018, .30, wood('#c98d55', '#a06836')), st + V((cos(q) * .13, sin(q) * .12, 0)), (0, 0, 0))
        at(cyl(.21, .05, wood('#c98d55', '#a06836', scale=.6), bev=.018), st + V((0, 0, .30)))
        at(cyl(.11, .015, paint(SNOW), bev=.006), st + V((-.06, -.02, .35)))
        for i, (x, y) in enumerate(((-.10, -.04), (-.03, .0), (-.06, -.05))):
            at(cyl(.042, .016, paint('#c98a4a', rough=.8, coat=0), bev=.006, seg=24), st + V((x, y, .365 + .012 * i)))
        at(lathe([(0, 0), (.036, 0), (.042, .11), (.036, .11), (0, .10)], paint('#fdfdfb', rough=.1, coat=1), seg=32), st + V((.11, -.03, .35)))
        s.sa = Santa()
        moods(s.sa, a=('closed', 'small', 'effort'), c=('happy', 'laugh', 'up'))
        s.sa.white()
        s.cous, s.big = Kid('ann', hair='#d99a3d', top='#f0b53f', stripe='#fbf3e3', bottom='#5b74b4', shoe='#d9543f'), Kid('sam', top='#4f8fc4', bottom='#4a5378')
        moods(s.cous, a=('open', 'smile', 'up'), b=('open', 'o', 'up'), c=('happy', 'laugh', 'up'))
        moods(s.big, a=('open', 'small', 'calm'), b=('open', 'o', 'up'), c=('happy', 'open', 'up'))
        r = random.Random(4)
        s.soot = [(puff(r.uniform(.06, .13), ('#a79fac', '#bdb5bf', '#8f8794')[i % 3]), r.uniform(0, TAU), r.uniform(.5, 1)) for i in range(22)]
        s.gifts = [(gift(w, h, a, b), V(p), t, y) for w, h, a, b, p, t, y in (
            (.26, .22, '#e9c04c', '#c93f38', (-.98, -.34, 0), .46, .3), (.22, .26, '#5a8fd0', '#fbf3e3', (.74, -.52, 0), .52, -.4),
            (.20, .17, '#62ac8c', '#e9c04c', (1.06, -.20, 0), .58, .5), (.18, .20, '#b06bb5', '#fbf3e3', (-.72, -.64, 0), .62, -.2))]
        s.sp = sparkle(8)

    def frame(s, f):
        c, a = s.clock(f)
        X = s.FX
        HIT, OUT = .36, .60
        kick = (1 - win(c, HIT - .06, HIT))
        ph = c * 46
        # Father Christmas: stuck, then down, then out on the rug
        if c < .26:
            z, y, x = .46 + .02 * sin(ph * 1.5) * win(c, 0, .05), .90, X
        elif c < HIT:
            u = (c - .26) / (HIT - .26)
            z, y, x = lerp(.46, .03, u * u), .90, X
        elif c < .46:
            z, y, x = .03, .90, X
        else:
            u = ease((c - .44) / .14)
            x, y, z = lerp(X, X + .02, u), lerp(.90, -.18, u), lerp(.03, 0, u)
        low = win(c, .30, HIT) * (1 - win(c, .58, .72))      # he comes down on the seat of his trousers and slides out
        sq = .05 * bell(c, HIT - .01, HIT + .10) + .06 * bell(c, .70, .80)
        loc = V((x, y, z))
        w = win(c, .58, .74)
        kk = .30 * kick * win(c, .01, .08)
        A = dict(hands={'L': (.34, -.10, 1.55), 'R': (-.34, -.10, 1.55)}, elbow={'L': (1, .2, -.1), 'R': (-1, .2, -.1)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)}, head=(0, 0, 0), chest=(0, rad(4) * sin(ph) * kick, 0),
                 feet={'L': (.13, -.06 - .30 * max(0, sin(ph)) * kk * 2, ANK + .24 * max(0, sin(ph)) * kk * 3), 'R': (-.13, -.06 - .30 * max(0, -sin(ph)) * kk * 2, ANK + .24 * max(0, -sin(ph)) * kk * 3)}, hip=(0, 0, -sq))
        b = sin(a)
        B = dict(hands={'L': (.54, -.26, 1.34 + .07 * b), 'R': (-.52 - .03 * sin(a * 2), -.28, 1.62 + .07 * sin(a * 2))}, elbow={'L': (.8, .3, -.6), 'R': (-.9, .2, -.5)}, palm={'L': (-.2, -.5, .9), 'R': (.1, -1, 0)},
                 head=(rad(-3) + rad(3) * sin(a * 2), rad(5) * b, rad(6) * b), chest=(rad(-4) + rad(2.5) * sin(a * 2), 0, 0), feet={'L': (.15, 0, ANK), 'R': (-.15, 0, ANK)}, hip=(.02 * b, 0, -sq - .012 * abs(sin(a * 2))))
        S = dict(hands={'L': (.46, -.16, .74), 'R': (-.46, -.16, .74)}, elbow={'L': (.9, .5, -.1), 'R': (-.9, .5, -.1)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)}, head=(rad(-8), 0, 0), chest=(rad(14), 0, 0),
                 feet={'L': (.22, -.64, .13), 'R': (-.22, -.64, .13)}, hip=(0, 0, -.66 - sq))
        o = mix(mix(A, S, low), B, w)
        put(s.sa, loc, 0, K, footpitch=(rad(-52) * low, rad(-52) * low), **o)
        mood(s.sa, 'a' if c < .46 else 'c')
        # the soot
        for i, (o, q, v) in enumerate(s.soot):
            u = max(0, min(1, (c - HIT + .01) / .42))
            e = sin(pi * u ** .55)
            o.matrix_world = M.LocRotScale(V((X + cos(q) * .78 * v * ease(u) ** .6 if u else 0, .46 - abs(sin(q)) * .60 * u, .14 + .55 * ((i * .618) % 1) * u ** .7)), Euler((0, 0, 0)), V((max(.001, e * (1.25 if u else 0)),) * 3)) if 0 < u < 1 else AWAY
        for g, p, t, yw in s.gifts:
            u = max(0, min(1, (c - t) / .20))
            q = hop((X + .25 * (1 if p.x > X else -1), .62, .55), p, .40, u)
            q.z += .10 * bell(c, t + .20, t + .29) + .05 * max(0, sin(a * 2 + p.x * 3)) * (c >= 1) * 0
            g.put(M.Translation(q) @ rz(yw + TAU * (1 - u)) @ M.Rotation(TAU * (1 - ease(u)) * .5, 4, 'X') @ size(min(1, u * 4)) if u > 0 else AWAY)
        tgt = V((loc.x, min(loc.y, .0), lerp(.50, 1.25, win(c, .56, .74))))
        up = win(c, .56, .74)
        for i, (fig, l, yaw, k) in enumerate(((s.cous, V((-1.44, -.34, 0)), 34, K * .84), (s.big, V((1.16, .04, 0)), -28, K))):
            hd = V(look(l, yaw, k, tgt, 1.5))
            if i == 0:                                       # she waits for him with her hands together
                A = dict(REST, hands={'L': (.10, -.30, .98), 'R': (-.10, -.30, .98)}, elbow={'L': (.9, .3, -.4), 'R': (-.9, .3, -.4)}, head=tuple(hd))
            else:                                            # he does not believe a bit of it: arms crossed
                A = dict(REST, hands={'L': (-.10, -.25, .90), 'R': (.10, -.27, .86)}, elbow={'L': (1, .1, -.3), 'R': (-1, .1, -.3)}, head=tuple(hd + V((0, rad(6), 0))))
            B = cheer(a + i * pi / 2, 1 if i else -1)
            B['head'] = tuple(hd * .8 + V(B['head']) * .8)
            if i:
                B = dict(REST, hands={'L': (.27, -.16, 1.40), 'R': (-.27, -.16, 1.40)}, elbow={'L': (1, .1, -.2), 'R': (-1, .1, -.2)}, palm={'L': (-1, 0, 0), 'R': (1, 0, 0)}, head=tuple(hd + V((rad(-3), rad(6) * sin(a), 0))), chest=(0, rad(3) * sin(a), 0))
            put(fig, l, yaw, k, **mix(A, B, up))
            mood(fig, 'a' if c < (.10 if i == 0 else .30) else 'b' if c < .60 or (i and c < .60) else 'c')
        for i, o in enumerate(s.sp):
            v = (a / TAU + i / 8) % 1
            q = i * TAU / 8 + .3
            o.matrix_world = M.LocRotScale(loc + V((cos(q) * .74, .1, 1.05 + .62 * sin(q) + .08 * v)), Euler((0, v * 2, 0)), V((max(.001, bell(v, 0, 1) * win(c, .84, 1)),) * 3))


# ───────────────────────── 3 When I was 5, I didn't celebrate New Year's Eve with my family. ─────────────────────────
class five(scene):
    CH, CL = V((1.52, .12, 0)), V((1.98, YW - .03, 1.78))
    T = V((-1.02, .16, 0))

    def build(s):
        walls('#8c86bd', '#7670aa')
        rug(.62, -.78, 1.50, ('#d98f5a', '#f4e4c4', '#d98f5a'), .44)
        window(.56, 1.42, 1.22, .98, '#3d4778', .25)
        r = random.Random(7)
        for i in range(18):
            at(ellipsoid(.009, .006, .009, paint('#ffffff', emit=1), seg=10), (.02 + 1.08 * r.random(), YW - .045, 1.20 + .68 * r.random()))
        for i, (x, h) in enumerate(((.02, .20), (.20, .28), (.38, .16), (.52, .24), (.72, .17), (.88, .30), (1.06, .20))):   # roofs across the street
            at(rbox(.19, .012, h, .003, paint(('#5a5f8e', '#666b9a')[i % 2], rough=.9, coat=0)), (x, YW - .050, .93 + h / 2))
            at(rbox(.035, .012, .04, .002, paint('#ffdf8a', emit=.9)), (x - .03 + .05 * (i % 2), YW - .057, .95 + h * .55))
        # the clock
        at(cyl(.285, .06, paint(BRASS, rough=.25, coat=.8), bev=.02), s.CL, (pi / 2, 0, 0))
        at(cyl(.240, .02, paint(SNOW), bev=.004), s.CL - V((0, .055, 0)), (pi / 2, 0, 0))
        for i in range(12):
            q = i * TAU / 12
            at(rbox(.018, .010, .045 if i % 3 == 0 else .024, .003, paint(INK)), s.CL + V((sin(q) * .195, -.080, cos(q) * .195)), (0, q, 0))
        s.hd = [capsule(.014, .011, .115, paint(INK)), capsule(.011, .008, .175, paint('#c93f38'))]
        at(ellipsoid(.022, .012, .022, paint(INK), seg=20), s.CL - V((0, .100, 0)))
        # the festive table
        T, w = s.T, wood('#e3b47c', '#c48b52', scale=.7)
        cl = paint(SNOW, rough=.8, coat=0)
        at(rbox(2.06, .74, .05, .02, cl), T + V((0, 0, .60)))
        at(rbox(2.02, .70, .30, .02, cl), T + V((0, 0, .47)))
        at(rbox(2.045, .725, .035, .01, paint('#c9604c', rough=.8, coat=0)), T + V((0, 0, .37)))
        for x in (-.92, .92):
            for y in (-.28, .28):
                at(capsule(.032, .026, .34, w), T + V((x, y, .02)))
        def plate_(x, y, r=.13):
            at(cyl(r, .014, paint('#f0e3cf', rough=.25, coat=.8), bev=.005), T + V((x, y, .625)))
        for x in (-.70, 0, .70):
            plate_(x, .16)
        plate_(-.02, -.16, .19)                              # a pie, tangerines, a little tree, candles
        at(lathe(smooth_profile([(0, 0), (.15, 0), (.165, .05), (.12, .085), (0, .10)]), paint('#d99a55', rough=.6)), T + V((-.02, -.16, .64)))
        for i in range(6):
            q = i * TAU / 6
            at(ellipsoid(.022, .022, .016, paint('#c93f38', rough=.2, coat=1), seg=16), T + V((-.02 + cos(q) * .085, -.16 + sin(q) * .085, .725)))
        at(lathe([(0, 0), (.06, .005), (.14, .07), (.13, .07), (0, .02)], paint('#5b93c9', rough=.2, coat=.8)), T + V((.52, -.16, .625)))
        for i, (x, y, z) in enumerate(((-.05, .03, 0), (.05, .03, 0), (0, -.05, 0), (.01, 0, .07))):
            at(ellipsoid(.052, .052, .046, paint('#ee8e32', rough=.5), seg=20), T + V((.52 + x, -.16 + y, .70 + z)))
        for x, h in ((-.40, .20), (.26, .20)):
            at(cyl(.045, .02, paint(BRASS, rough=.2), bev=.006, seg=32), T + V((x, -.10, .625)))
            at(cyl(.018, h, paint('#c93f38'), bev=.004, seg=24), T + V((x, -.10, .64)))
            at(ellipsoid(.015, .015, .030, paint('#ffc94a', emit=2), seg=16), T + V((x, -.10, .665 + h)))
        g1 = paint('#4b8f55', rough=.8, coat=0)
        for i, (r0, z) in enumerate(((.13, .0), (.10, .10), (.07, .19))):
            at(lathe([(0, z), (r0, z), (.01, z + .16)], g1, seg=40), T + V((-.72, -.15, .66)))
        at(star(.05, .02, paint('#ffc93a', emit=.3)), T + V((-.72, -.16, 1.03)))
        # a garland and stars above the family
        fl = [(-2.7 + .18 * i, 2.02 - .13 * sin(pi * (i % 8) / 8)) for i in range(17)]
        at(tube([(x, YW - .08, z) for x, z in fl], .010, paint('#4a4480')))
        for i, (x, z) in enumerate(fl):
            at(ellipsoid(.032, .032, .042, paint(('#ffe3a0', '#f5a98f', '#a9dcd0')[i % 3], rough=.3, emit=.9), seg=20), (x, YW - .10, z - .05))
        # the armchair
        so, cu = paint('#4f9a8c', rough=.8, coat=0), paint('#66ae9f', rough=.8, coat=0)
        g = Group()
        g.add(rbox(.86, .62, .22, .08, so), (0, .02, .18))
        g.add(rbox(.82, .22, .84, .10, so), (0, .30, .54), (rad(-10), 0, 0))
        for sg in (-1, 1):
            g.add(rbox(.20, .66, .46, .09, so), (sg * .40, 0, .29))
            g.add(ellipsoid(.10, .12, .30, so), (sg * .33, .22, .72), (rad(-10), 0, 0))
            for y in (-.20, .24):
                g.add(cyl(.032, .10, wood('#8a5a34', '#6b4326')), (sg * .34, y, 0))
        g.add(rbox(.60, .50, .14, .06, cu), (0, -.05, .31))
        g.put(M.Translation(s.CH) @ rz(rad(-24)))
        b = s.bl = Group()                                   # the blanket
        bm = bmesh.new()
        n, m = 30, 26
        V_ = [[None] * (m + 1) for _ in range(n + 1)]
        for i in range(n + 1):
            for j in range(m + 1):
                u, v = i / n * 2 - 1, j / m
                x = u * .30
                if v < .55:
                    y, z = lerp(.02, -.36, v / .55), lerp(.30, .165, (v / .55) ** 1.6)
                else:
                    q = (v - .55) / .45
                    y, z = -.36 - .05 * sin(q * pi * .5), .165 - .30 * q
                z += .035 * cos(u * pi * .5) ** 2 * (1 if v < .6 else .2) - .11 * max(0, abs(u) - .72) / .28 * (v < .55)
                y -= .012 * sin(u * 11) * v
                V_[i][j] = bm.verts.new((x, y, z))
        for i in range(n):
            for j in range(m):
                bm.faces.new((V_[i][j], V_[i + 1][j], V_[i + 1][j + 1], V_[i][j + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = from_bm(bm, 'blanket', paint('#e9c27a', rough=.95, coat=0))
        o.data.materials.append(paint('#c9604c', rough=.95, coat=0))
        for p in o.data.polygons:
            if int((p.index // m) / 5) % 2 and 1:
                p.material_index = 1
        o.modifiers.new('s', 'SOLIDIFY').thickness = .03
        b.add(o)
        # the people: me now, me then; dad, mum and my sister
        s.me = Kid('me')
        moods(s.me, a=('open', 'smile', 'calm'), b=('open', 'o', 'up'))
        s.wee = Kid('me', top='#8fb9e0', stripe='#f4f7fb', bottom='#8fb9e0', shoe='#e9a0a6')
        moods(s.wee, b=('open', 'o', 'up'), c=('closed', 'small', 'calm'))
        P = s.wee.parts                                      # a nightcap
        red, wh = paint('#5b74b4', rough=.85, coat=0), paint(SNOW, rough=.95, coat=0)
        n_ = V((0, .30, .95)).normalized()
        q = V((0, 0, 1)).rotation_difference(n_).to_matrix().to_4x4()
        h = tube([(0, 0, .0), (0, .01, .10), (-.03, .03, .22), (-.15, .05, .30), (-.30, .05, .22), (-.38, .03, .06)], .10, red, radii=[3.72, 3.35, 2.25, 1.35, .75, .35])
        h.data.transform(M.Translation(n_ * .16) @ q)
        P['h_hat'] = h
        rim = tube([(cos(a) * HEAD_R * 1.10, sin(a) * HEAD_R * 1.09, 0) for a in [i * TAU / 28 for i in range(28)]], .05, wh, cyclic=True)
        rim.data.transform(M.Translation(n_ * .165) @ q)
        P['h_rim'] = rim
        pm = ellipsoid(.08, .08, .08, wh, seg=24)
        pm.data.transform(M.Translation(n_ * .13) @ q @ M.Translation((-.39, .03, .0)))
        P['h_pom'] = pm
        s.dad, s.mum, s.sis = Adult('dad', top='#4f8fc4'), Adult('mum', top='#c9566e', bottom='#4a5378'), Kid('ann', hair='#8a4526', top='#eab04a', bottom='#5b74b4')
        for f, q in ((s.dad, 'open'), (s.mum, 'open'), (s.sis, 'laugh')):
            moods(f, a=('open', 'smile', 'calm'), b=('open', 'o', 'up'), c=('happy', q, 'up'))
        s.gl = []
        for _ in range(3):
            g = Group()
            gl = paint('#f4fbff', rough=.05, coat=1)
            g.add(lathe([(0, 0), (.045, .003), (.045, .010), (.009, .016), (.008, .075), (.030, .10), (.038, .19), (.034, .19)], gl, seg=32))
            g.add(lathe([(0, .088), (.030, .104), (.0375, .165), (0, .166)], paint('#f5c04a', rough=.1, coat=1, emit=.15), seg=32))
            s.gl.append(g)
        s.z = [text3d('z', .25 + .05 * i, .045, paint('#ffe7a8', emit=.25), bevel=.012, path=theatre.FONT7) for i in range(3)]
        s.fw = []
        for k, (x, z, R, c1, c2, t0) in enumerate(((.24, 1.64, .30, '#ff8a6a', '#ffd76a', 0), (.84, 1.55, .33, '#8fe0c8', '#fff0b0', .36), (.56, 1.72, .22, '#f4a8e0', '#ffffff', .68))):
            rays = []
            for i in range(14):
                q = i * TAU / 14 + k
                rays.append((q, ellipsoid(1, 1, 1, paint(c1 if i % 2 else c2, emit=1.6), seg=10), 1 if i % 2 else .68))
            s.fw.append((V((x, YW - .072, z)), R, t0, rays))
        s.sp = sparkle(12, ('#ffd34d', '#fff3c9', '#a9dcd0'))

    def frame(s, f):
        c, a = s.clock(f)
        # the clock runs back to midnight, six years ago
        u = win(c, .04, .52)
        m = lerp(600 + 10, -60 * 24 * .5, u)                 # minutes: ten past ten → midnight
        for o, q, y in ((s.hd[0], m / 720 * TAU, .085), (s.hd[1], m / 60 * TAU, .094)):
            o.matrix_world = M.Translation(s.CL - V((0, y, 0))) @ M.Rotation(q, 4, 'Y')
        # me: I spin and get small
        P0, sw = V((.62, -.46, 0)), .30
        tw = win(c, .10, .46)
        yaw = -6 + 360 * 4 * tw
        seat = s.CH + rz(rad(-24)) @ V((0, -.10, 0))
        k0 = lerp(K, K * .74, win(c, .14, .40))
        hp = max(0, min(1, (c - .48) / .14))
        if c < sw:
            arms = win(c, .06, .14)
            A = dict(REST, hands={'L': (.20, -.30, .94), 'R': (-.24, -.30, 1.30)}, elbow={'L': (.9, .3, -.4), 'R': (-.9, .2, -.6)}, palm={'L': (0, 0, 1), 'R': (.5, .5, 0)}, head=(rad(-2), rad(-6), rad(6)))
            B = dict(REST, hands={'L': (.56, -.05, 1.16), 'R': (-.56, -.05, 1.16)}, head=(0, 0, 0))
            put(s.me, P0 + V((0, 0, .10 * bell(c, .10, .5))), yaw, k0, **mix(A, B, arms))
            mood(s.me, 'a' if c < .08 else 'b')
            for o in s.wee.every():
                o.matrix_world = AWAY
        else:
            for o in s.me.every():
                o.matrix_world = AWAY
            sit, zz = win(c, .50, .62), win(c, .66, .80)
            p = hop(P0, seat, .30, ease(hp))
            br = .010 * sin(a)
            A = dict(hands={'L': (.50, -.05, 1.20), 'R': (-.50, -.05, 1.20)}, feet=FEET, elbow={'L': (.8, .3, -.4), 'R': (-.8, .3, -.4)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)}, hip=(0, 0, 0), head=(0, 0, 0), chest=(0, 0, 0))
            B = dict(hands={'L': (.20, -.30, .78), 'R': (-.16, -.31, .76)}, feet={'L': (.11, -.50, .36), 'R': (-.11, -.50, .36)}, elbow={'L': (.9, .2, -.4), 'R': (-.9, .2, -.4)}, palm={'L': (-.3, 0, -1), 'R': (.3, 0, -1)}, hip=(0, .03, -.06), head=(rad(-4) * zz + br, rad(-16) * zz, rad(2)), chest=(rad(-7) + br, rad(-4) * zz, 0))
            o = mix(A, B, sit)
            put(s.wee, p, yaw if c < .48 else lerp(-6, -24, hp), k0, **o)
            mood(s.wee, 'b' if c < .66 else 'c')
        bl = win(c, .60, .74)
        s.bl.put(M.Translation(seat + V((0, 0, .17 + .35 * (1 - bl)))) @ rz(rad(-24)) @ M.Diagonal((1, 1, 1 + .02 * sin(a), 1)) @ size(bl) if bl > 0 else AWAY)
        for i, o in enumerate(s.sp):                         # the whirl of time
            e = bell(c, .08, .56)
            q = i * TAU / 12 - c * 26
            o.matrix_world = M.LocRotScale(P0 + V((cos(q) * .52, sin(q) * .40, .15 + 1.2 * ((i * .618 + c * 1.2) % 1))), Euler((0, q, 0)), V((max(.001, 1.1 * e),) * 3))
        on = win(c, .84, .98)
        hd = s.wee.m['hd'].translation if c >= sw else V((0, 0, 0))
        for i, o in enumerate(s.z):
            v = (a / TAU + i / 3) % 1
            o.matrix_world = M.LocRotScale(hd + V((-.16 - .16 * v + .03 * sin(v * 7), -.20, .34 + .66 * v)), Euler((pi / 2, rad(10 * sin(v * 6)), 0)), V((max(.001, on * min(1, v / .2, (1 - v) / .22) * (.7 + .5 * v)),) * 3))
        # the fireworks
        for p, R, t0, rays in s.fw:
            if c < 1:
                v = (c - .72 - t0 * .16) / .20
                v = v if v < 1 else -1
            else:
                v = ((a / TAU - t0) % 1) * 1.25
            for q, o, l in rays:
                if not 0 < v < 1:
                    o.matrix_world = AWAY
                    continue
                d = R * l * (1 - (1 - v) ** 2.4)
                ln = .070 * (1 - v) + .016
                o.matrix_world = M.Translation(p + V((cos(q) * d, 0, sin(q) * d - .07 * v * v))) @ M.Rotation(-q, 4, 'Y') @ M.Diagonal((ln, .006, .016 * (1 - v ** 3) + .002, 1))
        # the family
        T = s.T
        up = win(c, .74, .90)
        for i, (fig, x, yw, hz) in enumerate(((s.dad, -.70, 16, 1.85), (s.sis, 0, 4, 1.5), (s.mum, .70, -4, 1.85))):
            l = T + V((x, .62, .10 if i == 1 else 0))
            h0 = V(look(l, yw, K, P0 + V((0, 0, 1.2)), hz))
            h1 = V(look(l, yw, K, T + V((0, -.3, 1.25)), hz))
            hh = h0.lerp(h1, win(c, .70, .84))
            s0 = sin(a + i * 1.2)
            z0 = (1.00, .92, 1.00)[i]
            sd = 'L' if i < 2 else 'R'
            sg = 1 if sd == 'L' else -1
            ot = 'R' if sd == 'L' else 'L'
            A = dict(REST, hands={sd: (sg * .20, -.36, z0 + .04), ot: (-sg * .24, -.32, z0 - .02)}, elbow={'L': (.9, .3, -.4), 'R': (-.9, .3, -.4)}, head=tuple(hh))
            B = dict(REST, hands={sd: (sg * .47, -.30, z0 + .70 + .04 * s0), ot: (-sg * .24, -.32, z0 - .02)}, elbow={'L': (.9, .2, -.6), 'R': (-.9, .2, -.6)}, head=tuple(hh + V((0, rad(6) * s0, 0))), chest=(0, rad(3) * s0, 0), hip=(.012 * s0, 0, 0))
            put(fig, l, yw, K, **mix(A, B, up))
            mood(fig, 'a' if c < .10 else 'b' if c < .50 else 'c' if c > .74 else 'a')
            h = fig.m['hand' + sd] @ V((0, 0, .05))
            s.gl[i].put(M.Translation(h + V((0, -.035, -.055))) @ M.Rotation(rad(6) * s0 * up, 4, 'Y'))


# ───────────────────────── 4 There wasn't anybody to help mum …, so she did it herself. ─────────────────────────
class mum(scene):
    box = (0, .03, .99, .76)
    def build(s):
        walls('#eab8a4', '#dca08a')
        rug(0, -.70, 1.72, ('#6fa7b5', '#f6ead0', '#6fa7b5'), .46)
        window(-1.66, 1.34, .84, .90, '#bfe0f0', .35)
        w = wood('#e3b47c', '#c48b52', scale=.7)
        # the door at the right, already open
        at(rbox(.96, .10, 1.80, .03, paint(CREAM)), (2.02, YW - .03, .90))
        at(rbox(.80, .06, 1.70, .01, paint('#7c6a86', rough=.9, coat=0)), (2.02, YW - .07, .85))
        g = Group()
        g.add(rbox(.78, .06, 1.68, .02, paint('#6fa7b5')), (.39, 0, .84))
        for z, h in ((.42, .50), (1.18, .62)):
            g.add(rbox(.54, .02, h, .02, paint('#5f96a5')), (.39, -.032, z))
        g.add(ellipsoid(.045, .045, .045, paint(BRASS, rough=.2, coat=.8)), (.70, -.06, .82))
        g.put(M.Translation((2.42, YW - .12, .01)) @ rz(rad(-97 + 180 - 180)) @ M.Diagonal((-1, 1, 1, 1)))
        # the table for the cake
        t = s.t = V((-1.60, .44, 0))
        at(cyl(.50, .05, paint(SNOW), bev=.02, seg=96), t + V((0, 0, .52)))
        at(lathe([(.485, .52), (.50, .52), (.535, .22), (.52, .22)], paint(SNOW, rough=.8, coat=0), seg=96), t)
        for q in (25, 115, 205, 295):
            at(capsule(.030, .036, .30, w), t + V((cos(rad(q)) * .36, sin(rad(q)) * .36, .03)))
        # two empty chairs: nobody is there to help
        def chair(x, y, yaw, c):
            g = Group()
            g.add(rbox(.44, .42, .05, .02, paint(c)), (0, 0, .40))
            for sx in (-1, 1):
                g.add(capsule(.024, .022, .38, w), (sx * .17, -.16, .02))
                g.add(capsule(.024, .022, .92, w), (sx * .17, .17, .02))
            for z in (.62, .78, .92):
                g.add(rbox(.34, .035, .06, .015, paint(c)), (0, .17, z))
            g.put(M.Translation((x, y, 0)) @ rz(rad(yaw)))
        chair(-.66, .74, 12, '#eab04a')
        chair(1.10, .78, -14, '#62ac8c')
        # the boxes with the things
        k, B = paint('#cf9a63', rough=.8, coat=0), V((.86, -.44, 0))
        s.B = B
        for x, y, z, sx, sy, sz in ((0, 0, .02, .56, .42, .03), (-.275, 0, .15, .025, .42, .28), (.275, 0, .15, .025, .42, .28), (0, -.20, .15, .56, .025, .28), (0, .20, .15, .56, .025, .28)):
            at(rbox(sx, sy, sz, .006, k), B + V((x, y, z)))
        for x, r in ((-.37, 50), (.37, -50)):
            at(rbox(.20, .42, .018, .006, k), B + V((x, 0, .24)), (0, rad(r), 0))
        # the decorations
        cols = ('#e2604f', '#f2bf4b', '#5fb08a', '#5b9bd0', '#b27cc4')
        s.cols = cols
        def line(x0, x1, z, sag, n):
            return [V((lerp(x0, x1, i / n), YW - .10, z - sag * sin(pi * i / n))) for i in range(n + 1)]
        s.fl, s.rope = [], []
        for L in (line(-2.55, -.52, 2.10, .22, 9), line(-.52, 1.50, 2.10, .22, 9)):
            s.rope.append((tube([tuple(p) for p in L], .010, paint('#8a5a5a')), L[0]))
            for i in range(9):
                p = (L[i] + L[i + 1]) / 2
                o = sheet_([(-.085, 0), (.085, 0), (0, -.21)], .012, paint(cols[len(s.fl) % 5], rough=.5), .003)
                s.fl.append((o, p - V((0, .012, .0)), .22 + .022 * len(s.fl)))
        s.bal = []
        for i, (x, y, z, c) in enumerate(((-2.22, .76, 1.34, 0), (-2.00, .62, 1.64, 1), (-2.42, .60, 1.04, 2), (.66, 1.00, 1.30, 3), (.94, .96, 1.62, 0), (1.18, .84, 1.26, 1), (1.42, .96, 1.60, 4))):
            s.bal.append((balloon_(cols[c]), V((x, y, z)), .30 + .05 * i, tube([(0, 0, -.25), (.02, 0, -.45), (-.01, 0, -.66)], .005, paint('#8a5a5a'))))
        s.pom = []
        for i, (x, z, r, c) in enumerate(((-.72, 1.66, .20, 1), (-1.02, 1.50, .14, 3), (-.42, 1.48, .15, 0))):
            g = Group()
            m, rr = paint(cols[c], rough=.9, coat=0), random.Random(i)
            g.add(ellipsoid(r * .78, r * .5, r * .78, m, seg=24))
            for j in range(60):
                q, e = rr.uniform(0, TAU), rr.uniform(-.2, 1)
                d = V((cos(q) * sqrt(1 - e * e), -abs(e) * .7, sin(q) * sqrt(1 - e * e)))
                g.add(ellipsoid(r * .25, r * .22, r * .25, m, seg=10), d * r * .74)
            s.pom.append((g, V((x, YW - .16, z)), .46 + .07 * i))
        # the cake
        g = s.cake = Group()
        g.add(cyl(.34, .02, paint('#cfe3ea', rough=.2, coat=.8), bev=.006), (0, 0, 0))
        g.add(cyl(.27, .17, paint('#f3a9b4'), bev=.025), (0, 0, .02))
        g.add(cyl(.18, .14, paint(SNOW), bev=.025), (0, 0, .19))
        for i in range(14):
            q = i / 14 * TAU
            g.add(ellipsoid(.030, .030, .024, paint(SNOW), seg=16), (cos(q) * .245, sin(q) * .245, .195))
        for i in range(8):
            q = i / 8 * TAU
            g.add(ellipsoid(.022, .022, .020, paint('#d9453a', rough=.1, coat=1), seg=16), (cos(q) * .15, sin(q) * .15, .335))
        s.cand = []
        for i in range(5):
            q = i / 5 * TAU + .3
            g.add(cyl(.013, .11, paint(cols[(i * 2) % 5]), bev=.003, seg=16), (cos(q) * .085, sin(q) * .085, .33))
            s.cand.append((ellipsoid(.017, .017, .032, paint('#ffc94a', emit=2), seg=14), V((cos(q) * .085, sin(q) * .085, .465))))
        # before: the garland lies on the floor in a heap, the balloons are flat
        r = random.Random(9)
        s.heap = []
        for i in range(9):
            o = sheet_([(-.085, 0), (.085, 0), (0, -.21)], .012, paint(cols[i % 5], rough=.5), .003)
            s.heap.append((o, M.LocRotScale(V((-.50 + r.uniform(-.26, .26), -.52 + r.uniform(-.14, .14), .02 + .012 * i)), Euler((rad(90 + r.uniform(-14, 14)), 0, r.uniform(0, TAU))), V((1, 1, 1)))))
        s.hrope = tube([(-.50 + cos(i * 1.1) * (.16 + .018 * i), -.52 + sin(i * 1.1) * (.09 + .012 * i), .05 + .01 * (i % 3)) for i in range(16)], .010, paint('#8a5a5a'))
        s.mu, s.me = Adult('mum', top='#5b93c9', bottom='#4a5378', shoe='#d9634e'), Kid('me', top='#eab04a')
        moods(s.mu, a=('sad', 'small', 'sad'), b=('open', 'small', 'effort'), c=('happy', 'laugh', 'up'))
        moods(s.me, a=('open', 'o', 'up'), c=('happy', 'laugh', 'up'))
        h = lathe([(.005, .34), (.02, .33), (.135, .02), (.15, 0), (.135, -.01)][::-1], paint('#d9634e'), seg=48)
        T = M.Translation((.02, -.01, HEAD_R * .98)) @ M.Rotation(rad(6), 4, 'Y')
        h.data.transform(T)
        p = ellipsoid(.05, .05, .05, paint('#fff3c9', rough=.9, coat=0), seg=20)
        p.data.transform(T @ M.Translation((0, 0, .345)))
        s.me.parts['h_hat'], s.me.parts['h_pom'] = h, p
        s.wind = [tube([(cos(q) * r_, sin(q) * r_ * .9, z + .10 * i / 20) for i, q in enumerate([k * .24 + o for k in range(21)])], .022, paint(SNOW, rough=.4, emit=.3), radii=[.1 + .9 * sin(pi * i / 20) for i in range(21)]) for r_, z, o in ((.46, .35, 0), (.54, .75, 2), (.60, 1.15, 4), (.42, 1.45, 1))]
        s.sp = sparkle(10)

    def frame(s, f):
        c, a = s.clock(f)
        ML = V((.10, -.34, 0))
        src = ML + V((0, 0, .95))
        # mum rolls up her sleeves and becomes a whirlwind
        tw = win(c, .10, .78)
        yaw = 4 + 360 * 6 * tw
        sp = bell(c, .08, .80) ** .5
        fin = win(c, .74, .90)
        b = sin(a)
        A = dict(REST, hands={'L': (.20, -.24, 1.46), 'R': (-.20, -.24, 1.46)}, elbow={'L': (.9, .1, -.7), 'R': (-.9, .1, -.7)}, palm={'L': (-1, 0, .3), 'R': (1, 0, .3)}, head=(rad(6), rad(7), rad(-10)))
        B = dict(REST, hands={'L': (.66, -.10, 1.36), 'R': (-.66, -.06, 1.20)}, elbow={'L': (.8, .3, -.4), 'R': (-.8, .3, -.4)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)}, head=(rad(-2), 0, 0))
        C = dict(REST, hands={'L': (.27, -.03, .99), 'R': (-.50 - .03 * b, -.22, 1.66 + .05 * b)}, elbow={'L': (1, .25, 0), 'R': (-.9, .2, -.5)}, palm={'L': (-1, 0, 0), 'R': (.1, -1, .2)}, head=(rad(-4), rad(6) * b, rad(8) * b), chest=(rad(-2), rad(3) * b, 0), hip=(.02 * b, 0, -.01 * abs(b)))
        put(s.mu, ML + V((0, 0, .05 * sp)), yaw, K, **mix(mix(A, B, win(c, .04, .14)), C, fin))
        mood(s.mu, 'a' if c < .05 else 'b' if c < .74 else 'c')
        for i, o in enumerate(s.wind):
            o.matrix_world = M.Translation(ML) @ rz(-c * 34 * (1 + .1 * i)) @ size(sp if c < .82 else 0)
        for (o, m) in s.heap:
            o.matrix_world = m if c < .18 else AWAY
        s.hrope.matrix_world = M() if c < .18 else AWAY
        for o, l in s.rope:
            k = win(c, .20, .40)
            o.matrix_world = M.Translation(l) @ M.Diagonal((k, 1, 1, 1)) @ M.Translation(-l) if k > 0 else AWAY
        for i, (o, p, t) in enumerate(s.fl):
            u = max(0, min(1, (c - t) / .16))
            q = hop(src, p, .10, u)
            o.matrix_world = M.Translation(q) @ rz(TAU * 2 * (1 - u)) @ M.Rotation(rad(9) * sin(a + i * .9) * (c >= .9), 4, 'X') @ size(u * (1 + .3 * sin(pi * u))) if u > 0 else AWAY
        for i, (g, p, t, st) in enumerate(s.bal):
            u = max(0, min(1, (c - t) / .26))
            fl = V((.018 * sin(a + i), 0, .030 * sin(a + i * 1.7)))
            q = (s.B + V((0, 0, .22))).lerp(p, ease(u)) + fl * (u == 1)
            k = min(1.15, .15 + 1.0 * u ** .7)
            T = M.Translation(q) @ M.Rotation(rad(5) * sin(a + i) + .5 * (1 - u) * (1 if i % 2 else -1), 4, 'Y') @ size(k)
            g.put(T if u > 0 else AWAY)
            st.matrix_world = T if u > 0 else AWAY
        for i, (g, p, t) in enumerate(s.pom):
            u = max(0, min(1, (c - t) / .18))
            g.put(M.Translation(hop(src, p, .12, u)) @ M.Rotation(rad(4) * sin(a + i * 2), 4, 'Y') @ size(u * (1 + .35 * sin(pi * u))) if u > 0 else AWAY)
        u = max(0, min(1, (c - .50) / .20))
        q = hop(src, s.t + V((0, 0, .575)), .30, u)
        sq = 1 - .18 * bell(c, .70, .80)
        T = M.Translation(q) @ rz(TAU * (1 - u)) @ M.Diagonal(((2 - sq) ** .5, (2 - sq) ** .5, sq, 1)) @ size(min(1, u * 2))
        s.cake.put(T if u > 0 else AWAY)
        for i, (o, p) in enumerate(s.cand):
            k = pop(c, .80 + .02 * i)
            o.matrix_world = T @ M.LocRotScale(p, Euler((0, rad(8) * sin(a * 2 + i), 0)), V((1, 1, 1 + .15 * sin(a * 2 + i * 2)))) @ size(k)
        # and here comes the birthday boy
        u = win(c, .68, .88)
        l = V((2.06, .95, 0)).lerp(V((1.92, -.16, 0)), u) + V((0, 0, .06 * abs(sin(u * pi * 3))))
        yw = -34
        B = cheer(a, 1)
        B['head'] = tuple(V(look(l, yw, K, V((0, .6, 1.7)), 1.5)) * .9 + V(B['head']) * .7)
        A = dict(REST, head=look(l, yw, K, V((0, .6, 1.7)), 1.5))
        if c > .66:
            put(s.me, l, yw, K, **mix(A, B, win(c, .84, .96)))
            mood(s.me, 'a' if c < .86 else 'c')
        else:
            for o in s.me.every():
                o.matrix_world = AWAY
        for i, o in enumerate(s.sp):
            v = (a / TAU + i / 10) % 1
            q = i * 2.4
            o.matrix_world = M.LocRotScale(V((cos(q) * 1.5 + .1, .5, 1.45 + .38 * sin(q * 1.3) + .1 * v)), Euler((0, v * 2, 0)), V((max(.001, bell(v, 0, 1) * win(c, .88, 1)),) * 3))


# ───────────────────────── 5 Have we got anything cold to drink? I'm hot. ─────────────────────────
class hot(scene):
    box = (.04, .06, 1, .76)
    FR = V((1.60, .78, 0))

    def build(s):
        walls('#f6cf8f', '#eab86f', ('#dba26c', '#c08350'))
        rug(-.20, -.62, 1.62, ('#5f9fb5', '#f6ead0', '#5f9fb5'), .46)
        at(rbox(1.34, .03, 1.10, .01, paint('#ffdf9a', rough=.5, coat=0, emit=.35)), (-1.28, YW - .005, 1.42))
        window(-1.28, 1.42, 1.26, 1.02, '#ffd98a', .35)
        at(ellipsoid(.20, .012, .20, paint('#ffb52e', emit=.9), seg=48), (-1.52, YW - .050, 1.58))
        for i in range(12):
            q = i * TAU / 12
            at(capsule(.014, .006, .07, paint('#ffb52e', emit=.9)), (-1.52 + cos(q) * .235, YW - .050, 1.58 + sin(q) * .235), (0, pi / 2 - q, 0))
        cut([(-1.88, .93), (-.68, .93), (-.68, 1.08), (-.95, 1.14), (-1.25, 1.06), (-1.55, 1.13), (-1.88, 1.05)], '#d9a94e', YW - .050, d=.012, bev=.003)
        for sg in (-1, 1):                                   # curtains
            m = paint('#e0705a', rough=.85, coat=0)
            for i in range(4):
                at(capsule(.052, .060, 1.12, m), (-1.28 + sg * (.60 + .085 * i), YW - .12 - .02 * (i % 2), .86))
        at(capsule(.022, .022, 1.94, wood('#a9774b', '#7f5433')), (-2.25, YW - .13, 2.05), (0, pi / 2, 0))
        # shelves with jars, a cooker clock
        w = wood('#c99057', '#a36a38', scale=.6)
        at(rbox(1.10, .22, .045, .012, w), (.42, YW - .12, 1.62))
        for i, (x, c, h) in enumerate(((.02, '#e0705a', .20), (.24, '#62ac8c', .25), (.46, '#eab04a', .18), (.68, '#5b93c9', .23), (.84, '#9384cc', .16))):
            at(lathe([(0, 0), (.072, 0), (.078, .02), (.078, h - .03), (.060, h), (0, h)], paint(c, rough=.2, coat=.8), seg=40), (x, YW - .13, 1.643))
            at(cyl(.066, .035, paint(CREAM), bev=.01, seg=40), (x, YW - .13, 1.640 + h))
        # the table
        T = s.T = V((-.28, -.10, 0))
        at(rbox(1.24, .66, .06, .025, paint(SNOW)), T + V((0, 0, .62)))
        for x in (-.54, .54):
            for y in (-.25, .25):
                at(capsule(.032, .026, .58, w), T + V((x, y, .02)))
        # the fridge
        F, mi = s.FR, paint('#7fc3b6', rough=.25, coat=.8)
        W, D, H = .92, .62, 1.72
        s.W, s.D, s.Hf = W, D, H
        wh = paint('#eef7fb', rough=.4)
        for sg in (-1, 1):
            at(rbox(.06, D, H, .025, mi), F + V((sg * (W / 2 - .03), 0, H / 2 + .05)))
        at(rbox(W, D, .07, .03, mi), F + V((0, 0, H + .03)))
        at(rbox(W, D, .09, .03, mi), F + V((0, 0, .09)))
        at(rbox(W - .06, .04, H - .05, .01, wh), F + V((0, D / 2 - .03, H / 2 + .05)))
        for sg in (-1, 1):
            at(rbox(.02, D - .10, H - .12, .006, wh), F + V((sg * (W / 2 - .068), .0, H / 2 + .05)))
            at(cyl(.04, .06, paint(INK), bev=.01, seg=24), F + V((sg * .34, -.20, 0)))
        for z in (.52, .92, 1.30):
            at(rbox(W - .14, D - .12, .022, .006, paint('#cfe9f2', rough=.1, coat=1)), F + V((0, .01, z)))
        r = random.Random(2)
        for z, L in ((.535, (('#e0705a', .17), ('#5b93c9', .22), ('#eab04a', .15), ('#62ac8c', .20))), (.935, (('#f3c352', .16), ('#e0705a', .21), ('#9384cc', .16))), (1.315, (('#5b93c9', .18), ('#f6f1e6', .24), ('#e0705a', .18), ('#62ac8c', .22)))):
            for i, (c, h) in enumerate(L):
                x = -.28 + .56 * i / (len(L) - 1)
                at(lathe([(0, 0), (.055, 0), (.060, .02), (.060, h * .55), (.026, h * .78), (.024, h), (0, h)], paint(c, rough=.1, coat=1), seg=32), F + V((x, .05, z)))
                at(cyl(.030, .025, paint(CREAM), bev=.006, seg=24), F + V((x, .05, z + h)))
        for i in range(3):                                   # fruit in the lowest drawer
            at(ellipsoid(.08, .08, .075, paint(('#7cb765', '#ee8e32', '#e0473a')[i], rough=.15, coat=1), seg=28), F + V((-.20 + .20 * i, -.02, .215)))
        g = s.door = Group()
        g.add(rbox(W, .09, H - .02, .04, mi), (-W / 2, -.045, 0))
        g.add(rbox(W - .10, .02, H - .12, .01, wh), (-W / 2, .010, 0))
        for z in (-.50, -.05, .42):
            g.add(rbox(W - .18, .10, .10, .02, paint('#cfe9f2', rough=.1, coat=1)), (-W / 2, .065, z))
        g.add(rbox(.045, .05, .44, .02, paint('#eef3f6', rough=.15, coat=1)), (-W + .10, -.115, .10))
        g.add(rbox(.30, .012, .07, .012, paint('#eef3f6', rough=.15, coat=1)), (-W / 2, -.096, .62))
        for x, z, c in ((-.55, .36, '#e0705a'), (-.30, .28, '#eab04a')):
            g.add(star(.055, .014, paint(c)), (x, -.108, z))
        s.glow = area('cold', tuple(F + V((0, -.02, 1.0))), tuple(F + V((-.2, -2, .9))), .55, 0, (.72, .90, 1))
        s.glow.visible_glossy = False
        s.glow.data.specular_factor = 0
        # glasses, a jug of lemonade, ice
        gl = paint('#e6f6fb', rough=.05, coat=1)
        le = paint('#f7cf4a', rough=.08, coat=1, emit=.10)
        def glass_(c):
            g = Group()
            g.add(lathe([(0, 0), (.062, .003), (.066, .012), (.076, .20), (.070, .20), (.064, .03), (0, .026)], gl, seg=40))
            return g
        s.gl, s.liq, s.straw = [glass_(0), glass_(1)], [], []
        for i, c in enumerate(('#f7cf4a', '#f08a5a')):
            s.liq.append(lathe([(0, 0), (.0685, 0), (.0775, .15), (0, .152)], paint(c, rough=.08, coat=1, emit=.10), seg=40))
            g = Group()
            g.add(tube([(0, 0, .03), (.045, 0, .24), (.10, 0, .28)], .011, paint(('#e0473a', '#4f86c6')[i], rough=.3)))
            for r_, c_, y in ((.066, '#f3b52e', 0), (.056, '#fff6d8', -.004), (.050, '#f9d35a', -.008)):
                g.add(cyl(r_, .018, paint(c_, rough=.4), bev=.004, seg=32), (-.055, -.02 + y, .195), (pi / 2, 0, 0))
            s.straw.append(g)
        j = s.jug = Group()
        j.add(lathe(smooth_profile([(0, 0), (.10, .003), (.125, .05), (.125, .14), (.095, .25), (.085, .30), (.100, .345)]) + [(.092, .345)], gl, seg=48))
        j.add(lathe(smooth_profile([(.1015, .012), (.128, .05), (.128, .14), (.101, .235)]), le, seg=48), (0, 0, 0), (0, 0, 0), (1.01, 1.01, 1))
        j.add(tube([(.095, 0, .30), (.19, 0, .27), (.20, 0, .15), (.125, 0, .08)], .017, gl))
        for q, z in ((-1.9, .12), (-1.2, .17)):
            j.add(cyl(.045, .012, paint('#fff3b8', rough=.4), bev=.004, seg=28), (cos(q) * .128, sin(q) * .128, z), (pi / 2, 0, q + pi / 2))
        ice = lambda q: rbox(q, q, q, q * .20, paint('#bfe6f5', rough=.06, coat=1, emit=.08))
        s.ice = []
        for i in range(12):
            to = (T + V(((-.30, .30)[i % 2] + (.02 if i % 4 < 2 else -.02), -.04, .80 + .03 * (i % 3)))) if i < 4 else V(((1.12, .74, 1.30, .46, .96, 1.46, .62, 1.16)[i - 4], (-.34, -.56, -.62, -.44, -.84, -.38, -.82, -.52)[i - 4], .055))
            s.ice.append((ice(.088 if i < 4 else .11), to, .24 + .035 * i, i))
        s.flake = []
        for i in range(16):
            g = Group()
            m = paint('#ffffff', rough=.5, emit=.55)
            for k in range(3):
                g.add(rbox(.088, .012, .016, .004, m), (0, 0, 0), (0, k * pi / 3, 0))
            s.flake.append((g, i))
        # hot drops, two fans made of paper
        dr = lathe(smooth_profile([(0, -.040), (.030, -.030), (.034, -.005), (.014, .035), (0, .060)]), paint('#8fd0ee', rough=.05, coat=1), seg=24)
        s.drop = [dr] + [link(bpy.data.objects.new('dr', dr.data)) for _ in range(5)]
        s.fan = Group()
        s.fan.add(sheet_([(0, 0)] + [(sin(q) * .24, cos(q) * .24) for q in [rad(-58 + 116 * i / 14) for i in range(15)]], .010, paint('#5b93c9', rough=.7, coat=0), .002))
        for i in range(7):
            q = rad(-54 + 18 * i)
            s.fan.add(capsule(.005, .005, .235, paint(CREAM)), (0, -.008, 0), (0, q, 0))
        s.boy, s.girl = Kid('sam', hair='#3a2620', top='#62ac8c', bottom='#35426b'), Kid('ann', hair='#a84d25', top='#eab04a', bottom='#5b74b4', shoe='#d9543f')
        moods(s.boy, a=('sad', 'sad', 'sad'), b=('open', 'o', 'up'), c=('happy', 'laugh', 'up'))
        moods(s.girl, a=('down', 'small', 'sad'), b=('open', 'o', 'up'), c=('happy', 'open', 'up'))
        s.sp = sparkle(6, ('#ffffff', '#bfe6f5'))

    def frame(s, f):
        c, a = s.clock(f)
        F, T = s.FR, s.T
        o = win(c, .04, .22)
        s.door.put(M.Translation(F + V((s.W / 2, -s.D / 2 - .005, s.Hf / 2 + .055))) @ rz(rad(108) * o + swing(c, .20, 5, .12, 8)))
        s.glow.data.energy = 26 * o
        # jug and glasses
        u = max(0, min(1, (c - .18) / .22))
        J = T + V((0, .12, .655))
        p = hop(F + V((-.1, -.15, .96)), J, .42, ease(u) * .3 + u * .7)
        p.z += .07 * bell(c, .40, .49)
        s.jug.put(M.Translation(p) @ rz(rad(200) - TAU * (1 - u)) @ M.Rotation(rad(14) * bell(c, .18, .40), 4, 'Y') @ size(1.12 if u > 0 else .9))
        hold = win(c, .70, .86)
        figs = ((s.boy, V((-1.34, -.30, 0)), 34, 0), (s.girl, V((.66, .36, 0)), -22, 1))
        up = win(c, .66, .84)
        base = []
        for i, (fig, l, yaw, _) in enumerate(figs):
            tgt = F + V((0, -.3, 1.0)) if c < .5 else T + V((0, 0, .8))
            h1 = V(look(l, yaw, K, (F + V((0, -.3, 1.0))).lerp(T + V((0, 0, .75)), win(c, .32, .50)), 1.5))
            b = sin(a + i * pi)
            g0 = T + V(((-.30, .30)[i], -.04, .652))
            if i == 0:                                       # he can hardly stand
                A = dict(REST, hands={'L': (.24, -.26, .58), 'R': (-.24, -.26, .58)}, elbow={'L': (.7, .6, -.2), 'R': (-.7, .6, -.2)}, head=(rad(10), rad(-9), rad(-4)), chest=(rad(17), 0, 0), hip=(0, .05, -.03))
                sd, sg = 'L', 1
            else:                                            # she fans herself
                A = dict(REST, hands={'L': (.27, -.10, .78), 'R': (-.27, -.33, 1.24)}, elbow={'L': (.8, .5, -.2), 'R': (-.9, .1, -.6)}, palm={'L': (-1, 0, 0), 'R': (.5, .6, 0)}, head=(rad(5), rad(8), rad(10)), chest=(rad(4), 0, 0))
                sd, sg = 'R', -1
            ot = 'R' if sd == 'L' else 'L'
            M1 = dict(REST, head=tuple(h1), hands={'L': (.34, -.20, .96), 'R': (-.34, -.20, .96)}, elbow={'L': (.8, .4, -.5), 'R': (-.8, .4, -.5)})
            B = dict(REST, hands={sd: (sg * .24, -.40, 1.22 + .05 * b), ot: (-sg * .44, -.12, 1.50 + .06 * abs(sin(a + i)))}, elbow={'L': (.9, .2, -.5), 'R': (-.9, .2, -.5)}, palm={'L': (-1, 0, 0), 'R': (1, 0, 0)},
                     head=(rad(-3), rad(7) * b, rad(5) * b), chest=(rad(-3), rad(4) * b, 0), hip=(.02 * b, 0, -.01 * abs(b)))
            ps = mix(mix(A, M1, win(c, .12, .28)), B, up)
            r_ = win(c, .58, .70) * (1 - hold)               # the hand goes for the glass
            if r_ > 0 or hold > 0:
                ps['hands'][sd] = tuple(V(ps['hands'][sd]).lerp(V(rpt(l, yaw, K, g0 + V((sg * -.06, -.02, .12)))), r_))
            put(fig, l, yaw, K, **ps)
            mood(fig, 'a' if c < .10 else 'b' if c < .62 else 'c')
            h = fig.m['hand' + sd] @ V((0, 0, .05))
            q = g0.lerp(h + V((.0, -.055, -.10)), hold)
            G = M.Translation(q) @ M.Rotation(rad(6) * b * hold, 4, 'Y') @ M.Diagonal((1.15, 1.15, 1.15, 1))
            s.gl[i].put(G)
            lv = win(c, .46 + .06 * i, .62 + .06 * i)
            s.liq[i].matrix_world = G @ M.Translation((0, 0, .028)) @ M.Diagonal((1, 1, max(.01, lv), 1)) if lv > 0 else AWAY
            k = pop(c, .62 + .05 * i, .10)
            s.straw[i].put(G @ size(k) if k > 0 else AWAY)
            base.append((G, lv))
            if i == 1:
                fl = 1 - win(c, .10, .20)
                hh = fig.m['handR']
                s.fan.put(M.Translation(hh @ V((0, 0, .06))) @ rz(rad(yaw + 30)) @ M.Rotation(rad(14), 4, 'Y') @ M.Rotation(rad(-12), 4, 'X') @ size(fl) if fl > 0 else AWAY)
        for o_, to, t, i in s.ice:
            u = max(0, min(1, (c - t) / .22))
            sr = F + V((-.15, -.30, .95))
            if i < 4:
                u = max(0, min(1, (c - .30 - .03 * i) / .20))
                p = hop(sr, to, .40, u)
                if u >= 1:                                   # they swim in the glass
                    G, lv = base[i % 2]
                    p = G @ V(((-.022, .024)[i // 2], .0, .05 + .115 * lv + .006 * sin(a + i)))
            else:
                p = hop(sr, to, .45, u)
                p.z += .09 * bell(c, t + .22, t + .31)
            R = Euler((2.4 * (1 - u) + .3 * i, 3.1 * (1 - u), i * .9)) if i < 4 else Euler((4 * (1 - u), 5 * (1 - u), i * .9 + 3 * (1 - u)))
            o_.matrix_world = M.LocRotScale(p, R, V((1, 1, 1))) if u > 0 else AWAY
        for g, i in s.flake:
            v = (a / TAU + (i * .618) % 1) % 1
            e = win(c, .30 + .02 * i, .50 + .02 * i)
            x = lerp(1.30, -1.9, (i + .5) / 16) + .10 * sin(v * 6 + i)
            p = V((x, -.25 + .5 * ((i * .37) % 1), lerp(2.0, .55, v)))
            g.put(M.Translation(p) @ M.Rotation(v * 3 + i, 4, 'Y') @ size(e * min(1, v / .12, (1 - v) / .15) * (.8 + .4 * (i % 3) / 2)) if e > 0 else AWAY)
        for i, o_ in enumerate(s.drop):
            fig = figs[i % 2][0]
            hd = fig.m['hd']
            k = 1 - win(c, .08, .20)
            x, z = ((-.40, .30), (.42, .34), (-.52, .06), (.50, -.02), (-.30, .52), (.34, .56))[i]
            o_.matrix_world = M.Translation(hd @ V((x, -.12, z * .9))) @ M.Rotation(rad(-34 if x > 0 else 34), 4, 'Y') @ size(k * 1.25) if k > 0 else AWAY
        for i, o_ in enumerate(s.sp):
            v = (a / TAU + i / 6) % 1
            q = i * 2.4
            o_.matrix_world = M.LocRotScale(T + V((cos(q) * .62, -.2, .95 + .35 * sin(q) + .1 * v)), Euler((0, v * 2, 0)), V((max(.001, bell(v, 0, 1) * win(c, .88, 1) * .8),) * 3))


# ───────────────────────── the big alarm clock of the first page ─────────────────────────
class clock(scene):
    """Five round windows (holes: the page shows the pictures behind them), a dial with one hand, two bells, a hammer, five little wheels."""
    aspect = .90
    camera = dict(span=5.34, target=(0, 0, 2.52), elev=1.5)
    C, R, RW, W = V((0, 0, 2.36)), 2.06, 1.245, .60
    N = 1

    def spot(s, i, r):
        q = i * TAU / 5
        return s.C + V((sin(q) * r, 0, cos(q) * r))

    def build(s):
        C, R = s.C, s.R
        red, br, cr = paint('#cf5f4f', rough=.28, coat=.9), paint(BRASS, rough=.2, coat=.85), paint(CREAM, rough=.45)
        def plate_(r, holes, d, mat, bev):
            """A round plate with round holes."""
            cu = bpy.data.curves.new('plate', 'CURVE')
            cu.dimensions, cu.fill_mode = '2D', 'BOTH'
            for (x, z), q in [((0, 0), r)] + holes:
                sp = cu.splines.new('POLY')
                n = 128
                sp.points.add(n - 1)
                for k in range(n):
                    a = k * TAU / n
                    sp.points[k].co = (x + cos(a) * q, z + sin(a) * q, 0, 1)
                sp.use_cyclic_u = True
            cu.extrude, cu.bevel_depth, cu.bevel_resolution = d / 2, bev, 4
            o = link(bpy.data.objects.new('plate', cu), mat)
            return o
        H = [((lambda p: (p.x, p.z - C.z))(s.spot(i, s.RW)), s.W) for i in range(5)]
        S = (pi / 2, 0, 0)
        at(plate_(R - .10, [(p, q + .02) for p, q in H], .10, cr, .01), C, S)
        at(tube([(cos(a) * R, 0, sin(a) * R) for a in [i * TAU / 96 for i in range(96)]], .155, red, cyclic=True), C)
        at(tube([(cos(a) * (R - .165), -.10, sin(a) * (R - .165)) for a in [i * TAU / 96 for i in range(96)]], .030, br, cyclic=True), C)
        fr = ('#e0705a', '#62ac8c', '#7d76b8', '#5b93c9', '#eab04a')
        for (x, z), q in H:
            i = len([1 for _ in range(0)])
        for i, ((x, z), q) in enumerate(H):
            at(tube([(cos(a) * (q + .030), -.075, sin(a) * (q + .030)) for a in [k * TAU / 80 for k in range(80)]], .056, paint(fr[i], rough=.3, coat=.8), cyclic=True), C + V((x, 0, z)))
            at(tube([(cos(a) * (q - .022), -.10, sin(a) * (q - .022)) for a in [k * TAU / 80 for k in range(80)]], .013, br, cyclic=True), C + V((x, 0, z)))
        # the little dial
        at(cyl(.47, .07, br, bev=.03, seg=96), C + V((0, -.05, 0)), S)
        at(cyl(.415, .03, paint(SNOW, rough=.5), bev=.008, seg=96), C + V((0, -.105, 0)), S)
        for i in range(30):
            a = i * TAU / 30
            big = i % 6 == 0
            at(rbox(.030 if big else .011, .012, .085 if big else .034, .004, paint(INK if big else '#8d90a6')), C + V((sin(a) * (.335 if big else .365), -.140, cos(a) * (.335 if big else .365))), (0, a, 0))
        # feet, the handle, the arms of the bells
        for sg in (-1, 1):
            at(capsule(.075, .105, .42, br), C + V((sg * 1.20, 0, -1.74)), (0, pi - sg * rad(24), 0))
            at(ellipsoid(.15, .15, .10, paint(INK)), C + V((sg * 1.40, 0, -2.25)))
            a = sg * rad(31)
            d = V((sin(a), 0, cos(a)))
            at(tube([C + d * (R + .08), C + d * (R + .42)], .055, br, smooth=False))
        # what moves: two bells, the hammer between them, the hand, a wheel
        s.bells = []
        for sg in (-1, 1):
            a = sg * rad(31)
            d = V((sin(a), 0, cos(a)))
            g = Group()
            g.add(lathe([(0, .08), (.49, .03)] + smooth_profile([(.56, -.02), (.575, .0), (.555, .07), (.48, .24), (.32, .37), (.12, .425), (0, .43)]), br, seg=96))
            g.add(cyl(.49, .02, paint('#8a5f22', rough=.7, coat=0), bev=.005), (0, 0, .012))
            g.add(ellipsoid(.075, .075, .075, paint(INK)), (0, 0, .47))
            s.bells.append((g, C + d * (R + .26), a))
        g = s.ham = Group()
        g.add(tube([(0, 0, 0), (0, 0, .46)], .032, br, smooth=False))
        g.add(rbox(.30, .17, .17, .05, paint(INK)), (0, 0, .50))
        s.hp = C + V((0, 0, R + .10))
        g = s.hand = Group()
        g.add(sheet_([(-.034, -.10), (.034, -.10), (.030, .20), (.085, .20), (0, .345), (-.085, .20), (-.030, .20)], .026, paint('#c93f38', rough=.3), .008))
        g.add(cyl(.070, .045, br, bev=.012), (0, .012, 0), S)
        # the cog: every quarter of a turn it looks the same
        n, r0, r1 = 16, .150, .186
        pts = []
        for i in range(n):
            for u, r in ((-.28, r0), (-.17, r1), (.17, r1), (.28, r0)):
                a = (i + u) * TAU / n
                pts.append((cos(a) * r, sin(a) * r))
        g = s.cog = Group()
        g.add(sheet_(pts, .06, br, .006), (0, -.03, 0))
        g.add(cyl(.108, .012, paint('#8a5f22', rough=.5), bev=.004, seg=48), (0, -.028, 0), S)
        for k in (0, pi / 2):
            g.add(rbox(.030, .02, .21, .006, br), (0, -.042, 0), (0, k, 0))
        g.add(cyl(.040, .03, paint(INK), bev=.01, seg=32), (0, -.040, 0), S)
        s.cogs = [C + V((sin(q) * 1.66, -.10, cos(q) * 1.66)) for q in [(i + .5) * TAU / 5 for i in range(5)]]
        for p in s.cogs:
            at(cyl(.235, .05, br, bev=.018), p + V((0, .06, 0)), S)
            at(cyl(.205, .03, paint('#5b4a52', rough=.7), bev=.006), p + V((0, .025, 0)), S)
        s.frame(0)

    def frame(s, f, cog=0):
        for (g, p, a) in s.bells:
            g.put(M.Translation(p) @ M.Rotation(a, 4, 'Y'))
        s.ham.put(M.Translation(s.hp))
        s.hand.put(M.Translation(s.C + V((0, -.165, 0))))
        s.cog.put(M.Translation(s.cogs[0]) @ M.Rotation(cog, 4, 'Y'))

    def extra(s, sc, out, shot, width):
        """Every movable part by itself, on nothing, cut to its own box."""
        import json
        from bpy_extras.object_utils import world_to_camera_view as wcv
        from PIL import Image
        bpy.context.view_layer.update()
        pr = lambda v: (lambda a: (a.x, 1 - a.y))(wcv(sc, sc.camera, V(v)))
        mov = dict(bell0=s.bells[0][0], bell1=s.bells[1][0], ham=s.ham, hand=s.hand, cog=s.cog)
        allo = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT') and o.name != 'floor']
        J = dict(aspect=s.aspect, parts={})
        rd = lambda c, r: (lambda p, q, t: [round(p[0], 5), round(p[1], 5), round(abs(q[0] - p[0]), 5), round(abs(t[1] - p[1]), 5)])(pr(c), pr(V(c) + V((r, 0, 0))), pr(V(c) + V((0, 0, r))))
        J['win'] = [rd(s.spot(i, s.RW) + V((0, -.05, 0)), s.W) for i in range(5)]
        J['cogs'] = [rd(p, .186) for p in s.cogs]
        J['piv'] = dict(hand=[round(x, 5) for x in pr(s.C + V((0, -.165, 0)))], ham=[round(x, 5) for x in pr(s.hp)], bell0=[round(x, 5) for x in pr(s.bells[0][1])], bell1=[round(x, 5) for x in pr(s.bells[1][1])])
        W, H = sc.render.resolution_x, sc.render.resolution_y
        for n, g in mov.items():
            own = {o for o, _ in g.items}
            for o in allo:
                o.hide_render = o not in own
            P = [pr(o.matrix_world @ V(c)) for o in own for c in o.bound_box]
            x0, x1, y0, y1 = (max(0, min(p[0] for p in P) - .006), min(1, max(p[0] for p in P) + .006), max(0, min(p[1] for p in P) - .006), min(1, max(p[1] for p in P) + .006))
            x0, y0, x1, y1 = int(x0 * W) / W, int(y0 * H) / H, -(-x1 * W // 1) / W, -(-y1 * H // 1) / H
            J['parts'][n] = [round(v, 6) for v in (x0, y0, x1, y1)]
            box = (x0, 1 - y1, x1, 1 - y0)
            if n != 'cog':
                shot(f'{out}/part_{n}.png', box)
                continue
            strip = None
            for k in range(12):
                s.frame(0, cog=k / 12 * pi / 2)
                bpy.context.view_layer.update()
                shot(f'{out}/_cog{k}.png', box)
                im = Image.open(f'{out}/_cog{k}.png')
                strip = strip or Image.new('RGBA', (im.width * 12, im.height))
                strip.paste(im, (k * im.width, 0))
            strip.save(f'{out}/part_cog.png')
        for o in allo:
            o.hide_render = any(o is q for g in mov.values() for q, _ in g.items)
        json.dump(J, open(f'{out}/clock.json', 'w'))
