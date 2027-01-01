"""The twelve verbs of the exercise and the cover. Each scene: build() once, then frame(t) for t in 0..1."""
from toy import *

FONT7 = None          # set by shoot.py


class Group:
    """Parts that move together: remembers their local matrices."""
    def __init__(s):
        s.items = []

    def add(s, o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        s.items.append((o, M.LocRotScale(V(loc), Euler(rot), V(scale))))
        return o

    def put(s, m):
        for o, l in s.items:
            o.matrix_world = m @ l


def cyc(keys, p):
    """Cyclic Catmull-Rom through (phase, a, b, c…)."""
    p %= 1
    n = len(keys)
    i = max(k for k in range(n) if keys[k][0] <= p) if keys[0][0] <= p else n - 1
    k0, k1, k2, k3 = keys[(i - 1) % n], keys[i], keys[(i + 1) % n], keys[(i + 2) % n]
    a, b = k1[0], k2[0] + (1 if i == n - 1 else 0)
    u = ((p if p >= a else p + 1) - a) / (b - a)
    return [.5 * (2 * q1 + (q2 - q0) * u + (2 * q0 - 5 * q1 + 4 * q2 - q3) * u * u + (3 * q1 - q0 - 3 * q2 + q3) * u ** 3)
            for q0, q1, q2, q3 in zip(k0[1:], k1[1:], k2[1:], k3[1:])]


RUN = [(0, .22, ANK, -14), (.12, .08, ANK, 0), (.25, -.10, ANK + .01, 8), (.37, -.28, .20, 48), (.50, -.36, .40, 78),
       (.65, -.10, .46, 62), (.80, .22, .40, 14), (.92, .32, .24, -14)]
WALK = [(0, .21, ANK + .005, -18), (.12, .10, ANK, 0), (.30, -.05, ANK, 0), (.48, -.21, .15, 22), (.60, -.25, .23, 42),
        (.75, -.02, .225, 24), (.88, .15, .18, -6)]


def legs(tab, p, x=.10):
    f, pit = {}, []
    for side, sg, ph in (('L', 1, 0), ('R', -1, .5)):
        y, z, a = cyc(tab, p + ph)
        f[side] = (sg * x, -y, z)
        pit.append(rad(a))
    return f, pit


def strokes(n, col, size=(.20, .016), y=(-.62, .5), seed=3, span=3.2):
    """Painted dashes on the floor that run backwards."""
    r = random.Random(seed)
    L = []
    for i in range(n):
        o = capsule(size[1], size[1], size[0], paint(col, rough=.6, coat=0), sy=.35)
        o['fx'] = 1
        L.append((o, (i + r.random() * .5) / n, lerp(y[0], y[1], r.random() if n > 3 else i / max(1, n - 1)), .7 + .6 * r.random()))

    def put(t, turns=1):
        for o, ph, yy, k in L:
            u = (ph - t * turns) % 1
            s = min(1, u / .12, (1 - u) / .12)
            o.matrix_world = M.LocRotScale(V((-span / 2 + u * span, yy, .008)), Euler((0, pi / 2, 0)), V((max(.01, s), 1, max(.01, s * k))))
    return put


def puffs(n, col='#fffdf8'):
    L = [ellipsoid(1, 1, 1, paint(col, rough=.9, coat=0), seg=24) for _ in range(n)]
    for o in L:
        o['fx'] = 1                 # the signs of movement are not there before -ing
    return L


# ───────────────────────── 1 stop ─────────────────────────
class stop:
    N, FPS, MODE, STILL = 30, 20, 'replay', 29
    cam = dict(span=3.2, target=(.10, 0, .90))

    def build(s):
        s.f = Figure('girl', eyes='open', mouth='smile')
        g = s.g = Group()
        red, met, dark, cream = paint('#d9543f'), paint('#dfe4ea', rough=.2), paint('#38415c', rough=.4), paint('#f7ead2')
        g.add(rbox(.19, .66, .045, .02, red), (0, -.02, .165))
        g.add(rbox(.145, .48, .012, .005, cream), (0, -.02, .190))
        g.add(tube([(0, -.30, .17), (0, -.42, .22), (0, -.47, .30)], .030, red))
        g.add(tube([(0, -.50, .13), (0, -.465, .40), (0, -.395, .93)], .024, met, smooth=False))
        g.add(tube([(-.23, -.37, .94), (0, -.395, .935), (.23, -.37, .94)], .020, met))
        for sg in (-1, 1):
            g.add(capsule(.032, .032, .09, dark), (sg * .165, -.376, .94), (0, sg * pi / 2, 0))
        g.add(rbox(.07, .16, .03, .012, red), (0, .33, .27), (rad(18), 0, 0))
        s.w = []
        for y in (-.51, .36):
            w = Group()
            w.add(tube([(0, cos(a) * .088, sin(a) * .088) for a in [i * TAU / 24 for i in range(24)]], .034, dark, cyclic=True))
            w.add(cyl(.072, .05, cream, bev=.012), (-.025, 0, 0), (0, pi / 2, 0))
            for k in range(3):
                w.add(ellipsoid(.006, .018, .018, red, seg=12), (-.027, cos(k * TAU / 3) * .042, sin(k * TAU / 3) * .042))
                w.add(ellipsoid(.006, .018, .018, red, seg=12), (.027, cos(k * TAU / 3) * .042, sin(k * TAU / 3) * .042))
            s.w.append((w, y))
        # the sign
        at(cyl(.20, .05, paint('#f7ead2')), (1.24, .25, 0))
        at(cyl(.026, 1.20, paint('#e9edf2', rough=.25)), (1.24, .25, .03))
        m = M.Translation((1.24, .21, 1.36)) @ rz(rad(-14)) @ M.Rotation(pi / 2, 4, 'X')
        sg = Group()
        o8 = lambda r, h, mat: lathe([(0, 0), (r - .012, 0), (r, .012), (r, h - .012), (r - .012, h), (0, h)], mat, seg=8)
        a = o8(.34, .05, paint('#fbf5ea'))
        b = o8(.305, .06, paint('#d2432f'))
        for o in (a, b):
            for p in o.data.polygons:
                p.use_smooth = False
            sg.add(o, (0, 0, -.02), (0, 0, pi / 8))
        t = text3d('STOP', .215, .012, paint('#fffaf0'), bevel=.003, path=FONT7)
        sg.add(t, (0, -.076, .045))
        sg.put(m)
        s.p = puffs(4)

    def frame(s, t):
        k = min(1, t / .62)
        x = lerp(-1.22, .16, 1 - (1 - k) ** 2.0)
        tip = rad(15) * sin(pi * max(0, min(1, (t - .44) / .34))) ** 1.5          # the back wheel jumps up
        base = M.Translation((x, 0, 0)) @ rz(rad(66))
        m = base @ M.Translation((0, -.51, .12)) @ M.Rotation(tip, 4, 'X') @ M.Translation((0, .51, -.12))
        s.g.put(m)
        for w, y in s.w:
            w.put(m @ M.Translation((0, y, .123)) @ M.Rotation(x / .123, 4, 'X'))
        down = ease((t - .74) / .16)
        foot = V((.10, .02, .190 + ANK)).lerp(V((.30, -.02, ANK)), down) + V((0, 0, .07 * sin(pi * down)))
        inv = base.inverted() @ m
        fr = inv @ V((-.045, .16, .190 + ANK))
        fl = inv @ V((.045, -.06, .190 + ANK)) if down == 0 else inv @ foot
        hl, hr = inv @ V((.175, -.35, .965)), inv @ V((-.175, -.35, .965))
        br = sin(pi * max(0, min(1, (t - .18) / .36)))
        hip = V((0, .05, .20)) + V((.10 * down, .05 * br - .10 * sin(tip * 3), tip * .25 - .02 * down))
        s.f.pose(root=base, hip=hip, hiprot=(rad(6) + tip * .6, rad(-6) * down, 0), chest=(rad(10) - rad(14) * br, 0, 0),
                 head=(rad(-10) - tip * .5, 0, rad(-26)), hands={'L': hl, 'R': hr}, feet={'L': fl, 'R': fr},
                 elbow={'L': (1, .35, -.5), 'R': (-1, .35, -.5)}, footpitch=(tip * (1 - down), tip),
                 swing=(rad(38) * (1 - k) + rad(-30) * sin(tip * 4), 0))
        for i, p in enumerate(s.p):
            u = (t - .36 - i * .05) / .42
            r = .068 * sin(pi * max(0, min(1, u))) * (1, .6, .8, .5)[i] + 1e-4
            p.matrix_world = M.LocRotScale(V((x - .44 - .26 * max(0, u) - .11 * i, -.16 + .07 * (i % 2), .05 + (.05, .16, .08, .2)[i] * max(0, u))), None, V((r, r, r)))


# ───────────────────────── 2 sleep ─────────────────────────
class sleep:
    N, FPS, MODE, STILL = 30, 11, 'loop', 0
    cam = dict(span=3.15, target=(.06, 0, .78), elev=21)

    def build(s):
        s.f = Figure('boy', eyes='closed', mouth='small')
        w1, w2 = wood('#d9a571', '#b97e49', scale=.6), wood('#c99057', '#a36a38', scale=.6)
        cream, white = paint('#f7ead2'), paint('#fdfaf4', rough=.75, coat=0)
        at(rbox(.09, 1.16, .98, .045, w1), (-1.22, .05, .55))
        at(rbox(.09, 1.16, .56, .045, w1), (1.20, .05, .34))
        at(rbox(2.36, .09, .20, .03, w2), (0, -.48, .27))
        at(rbox(2.36, .09, .20, .03, w2), (0, .58, .27))
        for x in (-1.22, 1.20):
            for y in (-.47, .57):
                at(ellipsoid(.062, .062, .062, paint('#e3a234')), (x, y, 1.06 if x < 0 else .655))
        at(rbox(2.3, 1.0, .20, .07, white), (0, .05, .40))
        # pillow
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=40, y_segments=40, size=1)
        top = list(bm.verts)
        for v in top:
            e = (max(0, 1 - abs(v.co.x) ** 2.6) * max(0, 1 - abs(v.co.y) ** 2.6)) ** .45
            v.co = V((v.co.x * .30, v.co.y * .43, .125 * e))
        pl = from_bm(bm, 'pillow', paint('#bfdcea', rough=.8, coat=0))
        md = pl.modifiers.new('m', 'MIRROR')
        md.use_axis = (False, False, True)
        at(pl, (-.83, .03, .60), (0, rad(-12), 0))
        # quilt
        s.nx, s.ny = 84, 60
        cols = ['#2f8f8b', '#e8b04a', '#f3e6cf', '#d9634e', '#5b74b4']
        bm = bmesh.new()
        g = [[bm.verts.new((0, 0, 0)) for j in range(s.ny + 1)] for i in range(s.nx + 1)]
        for i in range(s.nx):
            for j in range(s.ny):
                f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
                f.material_index = ((i // 12) * 2 + (j // 12) * 3) % 5
        s.q = from_bm(bm, 'quilt', paint(cols[0], rough=.75, coat=0))
        for c in cols[1:]:
            s.q.data.materials.append(paint(c, rough=.75, coat=0))
        md = s.q.modifiers.new('s', 'SOLIDIFY')
        md.thickness = .035
        md.offset = 1
        s.fold = tube([(0, 0, 0)] * 9, .055, white)
        s.z = [text3d('Z', .30, .07, paint(c), bevel=.014, path=FONT7) for c in ('#5b74b4', '#d9634e', '#2f8f8b')]
        for o in s.z:
            o['fx'] = 1
        for i, x in enumerate((.35, .55)):
            at(merge([at(ellipsoid(.075, .15, .05, paint('#d9634e', rough=.7)), (0, 0, 0)), at(ellipsoid(.07, .075, .075, paint('#d9634e', rough=.7)), (0, -.06, .02))], paint('#d9634e', rough=.7)),
               (x, -.86 + .05 * i, .05), (0, 0, rad(20 - 30 * i)))

    def height(s, u, v, b):
        """u along the bed 0..1 (shoulders → feet), v across 0..1 (front edge → back)."""
        y = -.60 + 1.16 * max(0, (v - .22) / .78)
        x = -.46 + 1.60 * u
        over = ease(min(1, v / .22))
        body = math.exp(-((y - .03) / .24) ** 2) * (.30 - .10 * u + .035 * math.exp(-((u - .9) / .09) ** 2)) * (1 - ease((u - .92) / .08) * .7)
        body *= 1 + .20 * b * math.exp(-((u - .12) / .26) ** 2)
        z = .535 + body
        puff = .020 * (abs(sin(pi * u * 7)) * abs(sin(pi * v * 5))) ** .5
        if v < .22:                                 # hangs over the front side
            a = (1 - v / .22)
            return x, -.60 - .030 * sin(pi * a * .5) - .012 * sin(u * 19) * a, lerp(z, .20, a ** 1.05) + puff * .3
        return x, y, z + puff

    def frame(s, t):
        b = .5 - .5 * cos(TAU * t)
        k = 0
        for i in range(s.nx + 1):
            for j in range(s.ny + 1):
                s.q.data.vertices[k].co = s.height(i / s.nx, j / s.ny, b)
                k += 1
        s.q.data.update()
        sp = s.fold.data.splines[0]
        for i, p in enumerate(sp.bezier_points):
            x, y, z = s.height(.0, i / 8, b)
            p.co = (x - .01, y - (.03 if i < 2 else 0), z + .025)
        # the figure: head on the pillow, one arm on the quilt
        up, face = V((-.94, .05, .34)).normalized(), V((.16, -.80, .58))
        zc, yc = up, -(face - up * face.dot(up)).normalized()
        xc = yc.cross(zc)
        hd = M((xc, yc, zc)).transposed().to_4x4()
        hd.translation = V((-.74, -.02, .885 + .012 * b))
        P = s.f.parts
        s.f.pose(root=M.Translation((0, 0, -20)))
        for n in P:
            if n in ('head', 'earL', 'earR', 'nose', 'hair') or n.startswith('f_'):
                P[n].matrix_world = hd
        a, e, h = V((-.34, -.22, .80 + .03 * b)), V((-.13, -.36, .80 + .045 * b)), V((.08, -.20, .875 + .05 * b))
        fw = V((.2, .1, -1))
        P['shR'].matrix_world = M.Translation(a)
        P['uaR'].matrix_world = orient(a, e, fw)
        P['cuffR'].matrix_world = orient(a.lerp(e, .84), e, fw)
        P['elR'].matrix_world = M.Translation(e)
        P['faR'].matrix_world = orient(e, h, fw)
        P['haR'].matrix_world = orient(h, h + (h - e), fw)
        for i, z in enumerate(s.z):
            u = (t + i / 3) % 1
            k = (.35 + .85 * u) * min(1, u / .12, (1 - u) / .16)
            z.matrix_world = M.LocRotScale(V((-.50 + .62 * u + .05 * sin(u * 9), -.25, 1.26 + .58 * u)), Euler((pi / 2, rad(-10 + 26 * u), rad(8))), V((max(k, .001),) * 3))


# ───────────────────────── 3 die ─────────────────────────
class die:
    N, FPS, MODE, STILL = 30, 12, 'replay', 11
    cam = dict(span=2.9, target=(.06, 0, .88))

    def build(s):
        s.f = Figure('girl', eyes='sad', mouth='sad')
        at(cyl(.30, .05, wood('#d9a571', '#b97e49')), (.66, 0, .36))
        for a in range(3):
            at(tube([(cos(a * TAU / 3 + .5) * .17, sin(a * TAU / 3 + .5) * .17, .37), (cos(a * TAU / 3 + .5) * .24, sin(a * TAU / 3 + .5) * .24, 0.01)], .026, wood('#c99057', '#a36a38'), smooth=False), (.66, 0, 0))
        pot = lathe([(0, 0), (.125, 0), (.140, .012), (.185, .235), (.215, .235), (.222, .247), (.222, .305), (.212, .315), (.185, .315), (.180, .27), (0, .27)], paint('#cf6f4a', rough=.55, coat=.1), seg=64)
        at(pot, (.66, 0, .41))
        at(lathe([(.196, .085), (.2035, .09), (.212, .135), (.208, .14)], paint('#f3e6cf')), (.66, 0, .41))
        at(ellipsoid(.182, .182, .03, paint('#5b3a28', rough=.9, coat=0)), (.66, 0, .68))
        s.green = bpy.data.materials.new('g'), bpy.data.materials.new('p')
        s.mats = []
        for a, b in (('#4f9a55', '#a08a4c'), ('#ec7f9a', '#b98a6c'), ('#f0b53f', '#8d6233')):
            m, t_, p = __import__('toy')._principled('leaf')
            p.inputs['Roughness'].default_value = .45
            p.inputs['Coat Weight'].default_value = .2
            m['lum'] = .3
            s.mats.append((m, p, hexlin(a), hexlin(b)))
        g, pk, ye = (x[0] for x in s.mats)
        s.stem = tube([(0, 0, 0)] * 6, .022, g)
        s.leaf = [s._leaf(g) for _ in range(3)]
        s.core = ellipsoid(.095, .095, .05, ye)
        s.pet = []
        for i in range(11):
            e = ellipsoid(.062, .125, .020, pk, seg=24)
            e.data.transform(M.Translation((0, -.165, .005)))
            s.pet.append(e)

    def _leaf(s, m):
        bm = bmesh.new()
        n, k = 16, 8
        g = [[bm.verts.new((lerp(-1, 1, j / k) * .085 * sin(pi * (i / n) ** .8) ** .9, -.30 * i / n, .05 * sin(pi * i / n * .9) + .03 * abs(lerp(-1, 1, j / k)))) for j in range(k + 1)] for i in range(n + 1)]
        for i in range(n):
            for j in range(k):
                bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        o = from_bm(bm, 'leaf', m)
        md = o.modifiers.new('s', 'SOLIDIFY')
        md.thickness = .012
        return o

    def frame(s, t):
        w = ease(t / .86)
        for m, p, a, b in s.mats:
            p.inputs['Base Color'].default_value = (*[lerp(x, y, w ** 1.3) for x, y in zip(a, b)], 1)
        base = V((.66, 0, .68))
        # the stem bends over to the camera's right
        pts, ang, q = [], 0, V((0, 0, 0))
        bend = lerp(.06, .62, w)
        for i in range(6):
            pts.append(base + q)
            ang += bend * (i / 2.6) * .75
            q = q + V((sin(ang) * .135, -sin(ang) * .05, cos(ang) * .135))
        for bp, p in zip(s.stem.data.splines[0].bezier_points, pts):
            bp.co = p
        top = pts[-1]
        d = (pts[-1] - pts[-2]).normalized()
        hm = M.Translation(top) @ (d.lerp(V((-.1, -1, .15)), .62 * (1 - .55 * w)).normalized()).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        s.core.matrix_world = hm @ M.Translation((0, 0, .01))
        fall = {1: .18, 4: .34, 8: .47, 6: .60}
        for i, p in enumerate(s.pet):
            m = hm @ rz(i * TAU / 11) @ M.Rotation(rad(8 + 46 * w), 4, 'X')
            if i in fall and t > fall[i]:
                u = min(1, (t - fall[i]) / .34)
                st = m @ V((0, -.165, 0))
                en = V((1.02 - .17 * (i % 4) - .08, -.42 - .10 * (i % 3), .02))
                pos = st.lerp(en, u)
                pos.z = lerp(st.z, .022, u ** 1.5)
                pos.x += .09 * sin(u * 8 + i) * (1 - u)
                rot = Euler((rad(70) * (1 - u) * cos(u * 7), rad(60) * (1 - u) * sin(u * 7), i + u * 2))
                m = M.LocRotScale(pos, rot, V((1, 1, 1))) @ M.Translation((0, .165, 0))
            p.matrix_world = m
        for i, (l, h, a) in enumerate(zip(s.leaf, (1, 2, 0), (.5, 3.5, 4.6))):
            l.matrix_world = M.Translation(pts[h]) @ rz(a) @ M.Rotation(rad(lerp(-24, 62, w)), 4, 'X')
        sigh = sin(pi * ease((t - .35) / .6))
        s.f.pose(root=M.Translation((-.45, .02, 0)) @ rz(rad(44)), hip=(0, 0, -.015 * sigh), chest=(rad(7 + 9 * w), 0, rad(6)),
                 head=(rad(10 + 9 * w), rad(6 * w), rad(4)), space='chest',
                 hands={'L': (.13, -.235, .20 + .01 * sigh), 'R': (-.13, -.235, .19 + .01 * sigh)}, elbow={'L': (1, .2, -.8), 'R': (-1, .2, -.8)},
                 swing=(rad(-6 * w), 0))


# ───────────────────────── 4 run ─────────────────────────
class run:
    N, FPS, MODE, STILL = 16, 22, 'loop', 2
    cam = dict(span=2.85, target=(0, 0, .96))

    def build(s):
        s.f = Figure('boy', eyes='open', mouth='open')
        s.st = strokes(7, '#fffaf0', size=(.34, .016), y=(-.55, .55))
        s.p = puffs(5)

    def frame(s, t):
        f, pit = legs(RUN, t)
        bob = .045 * sin(2 * TAU * t - 1.9)
        sw = cos(TAU * t)
        root = rz(rad(64))
        s.f.pose(root=root, hip=(0, 0, -.005 + bob), hiprot=(rad(8), 0, rad(9) * sw), chest=(rad(11), 0, rad(-20) * sw),
                 head=(rad(-13) + .03 * sin(2 * TAU * t), 0, rad(-20) + rad(8) * sw), feet=f, footpitch=pit, space='chest',
                 hands={'L': (.25, -.10 + .26 * sw, .14 - .13 * sw), 'R': (-.25, -.10 - .26 * sw, .14 + .13 * sw)},
                 elbow={'L': (.45, .9, -.5), 'R': (-.45, .9, -.5)})
        s.st(t, 1)
        for i, p in enumerate(s.p):
            u = (t * 2 + i / 5) % 1
            r = .105 * sin(pi * min(1, u * 1.05)) ** .7 * (1 - .35 * u) * (1, .7, .85, .6, .95)[i] + 1e-4
            p.matrix_world = M.LocRotScale(V((-.36 - .55 * u, -.12 + .10 * (i % 3), .07 + .22 * u)), None, V((r, r, r)))


# ───────────────────────── 5 walk ─────────────────────────
class walk:
    N, FPS, MODE, STILL = 24, 24, 'loop', 1
    cam = dict(span=2.85, target=(0, 0, .96))

    def build(s):
        s.f = Figure('girl', mouth='smile')
        g = s.g = Group()
        c, d, k = paint('#e8a93c'), paint('#d9634e'), paint('#f7ead2')
        g.add(rbox(.34, .17, .40, .07, c), (0, .245, .215))
        g.add(rbox(.24, .08, .19, .035, d), (0, .335, .145))
        g.add(rbox(.30, .10, .13, .045, d), (0, .262, .385))
        g.add(rbox(.05, .03, .07, .012, k), (0, .345, .33))
        for sg in (-1, 1):
            g.add(tube([(sg * .11, .20, .40), (sg * .125, .05, .435), (sg * .135, -.13, .33), (sg * .15, -.14, .19), (sg * .17, .05, .09), (sg * .15, .19, .08)], .020, d))
        s.st = [cyl(.20 + .05 * (i % 2), .012, paint('#f5ead6', rough=.7, coat=0), bev=.005, sy=.55) for i in range(6)]

    def frame(s, t):
        f, pit = legs(WALK, t, x=.085)
        bob = .016 * sin(2 * TAU * t - 1.2)
        sw = cos(TAU * t)
        s.f.pose(root=rz(rad(60)), hip=(0, 0, -.022 + bob), hiprot=(rad(1), rad(2) * sin(TAU * t), rad(7) * sw), chest=(rad(2), 0, rad(-12) * sw),
                 head=(rad(-2), rad(3) * sin(TAU * t), rad(-22) + rad(5) * sw), feet=f, footpitch=pit, space='chest',
                 hands={'L': (.29, -.06 + .19 * sw, -.035 + .03 * abs(sw)), 'R': (-.29, -.06 - .19 * sw, -.035 + .03 * abs(sw))},
                 swing=(rad(9) * sin(2 * TAU * t), rad(4) * sw))
        s.g.put(s.f.m['che'] @ M.Translation((0, 0, .006 * sin(2 * TAU * t))))
        for i, o in enumerate(s.st):
            u = (i / 6 - t / 3) % 1
            k = max(.01, min(1, u / .1, (1 - u) / .1))
            o.matrix_world = M.LocRotScale(V((-1.45 + 2.9 * u, .05 - .14 * (i % 2), 0)), None, V((k, k, 1)))


# ───────────────────────── 6 dance ─────────────────────────
class dance:
    N, FPS, MODE, STILL = 32, 24, 'loop', 4
    cam = dict(span=3.45, target=(0, 0, .98))

    def build(s):
        s.a = Figure('girl', eyes='happy', mouth='open')
        s.b = Figure('boy', eyes='open', mouth='open')
        at(cyl(1.18, .10, paint('#7d6bb8'), bev=.03, sy=.62, seg=96), (0, .05, 0))
        at(cyl(1.08, .02, paint('#f3e6cf', rough=.25), bev=.008, sy=.60, seg=96), (0, .05, .095))
        s.bulb = []
        for i in range(18):
            a = TAU * i / 18
            s.bulb.append((at(ellipsoid(.030, .030, .030, paint('#ffd977' if i % 2 else '#ff9d8a', emit=.8), seg=16), (cos(a) * 1.185, .05 + sin(a) * 1.185 * .62, .05)), i))
        s.n = []
        for i, c in enumerate(('#d9634e', '#2f8f8b', '#e8a93c')):
            m = paint(c)
            g = Group()
            h = ellipsoid(.075, .045, .055, m, seg=24)
            g.add(h, (0, 0, 0), (0, rad(-20), 0))
            g.add(tube([(.066, 0, .01), (.066, 0, .30)], .014, m, smooth=False))
            if i == 1:
                g.add(ellipsoid(.075, .045, .055, m, seg=24), (.24, 0, .04), (0, rad(-20), 0))
                g.add(tube([(.306, 0, .05), (.306, 0, .34)], .014, m, smooth=False))
                g.add(tube([(.066, 0, .295), (.306, 0, .335)], .024, m, smooth=False))
            else:
                g.add(tube([(.066, 0, .29), (.13, 0, .24), (.165, 0, .15)], .018, m, radii=[1.2, 1, .4]))
            for o, _ in g.items:
                o['fx'] = 1
            s.n.append(g)

    def one(s, f, x, yaw, t, mir):
        b = sin(TAU * t) * mir
        d = abs(sin(TAU * t))
        up = .5 + .5 * b
        h = .115
        f.pose(root=M.Translation((x, .02, h)) @ rz(yaw), hip=(.075 * b, 0, -.045 + .035 * d), hiprot=(0, rad(8) * b, rad(10) * b),
               chest=(rad(-2), rad(-13) * b, rad(-14) * b), head=(rad(-4) * d, rad(11) * b, rad(6) * b), space='chest',
               hands={'L': (lerp(.44, .54, up), -.16, lerp(.16, .68, up)), 'R': (-lerp(.54, .44, up), -.16, lerp(.68, .16, up))},
               elbow={'L': (1, .2, -.25), 'R': (-1, .2, -.25)},
               feet={'L': (.16 + .03 * max(0, b), -.02, ANK + .07 * max(0, -b) ** 1.5), 'R': (-.16 + .03 * min(0, b), -.02, ANK + .07 * max(0, b) ** 1.5)},
               footpitch=(rad(26) * max(0, -b), rad(26) * max(0, b)), footyaw=(rad(18), rad(-18)), swing=(0, rad(-20) * b))

    def frame(s, t):
        s.one(s.a, -.56, rad(12), t, 1)
        s.one(s.b, .56, rad(-12), t, -1)
        for o, i in s.bulb:
            k = 1.28 if (i + int(t * 4)) % 2 else .8
            o.scale = (k, k, k)
        for i, g in enumerate(s.n):
            u = (t + i / 3) % 1
            k = .95 * max(.01, min(1, u / .2, (1 - u) / .2))
            x = (-1.36, .02, 1.34)[i]
            g.put(M.LocRotScale(V((x - .09 + .05 * sin(TAU * u), .1, 1.18 + (.42 if i == 1 else 0) + .30 * u)), Euler((0, rad(12) * sin(TAU * u), 0)), V((k, k, k))))


# ───────────────────────── 7 swim ─────────────────────────
class swim:
    N, FPS, MODE, STILL = 28, 20, 'loop', 3
    cam = dict(span=3.1, target=(.02, 0, .62), elev=20)

    def build(s):
        s.f = Figure('boy', eyes='open', mouth='open', hat='swim', top='#2f4478', stripe='#e8a93c', bottom='#d9543f')
        # goggles
        for sg in (-1, 1):
            o = tube([surf(sg * .345 + cos(a) * .185, .045 + sin(a) * .20, .022) for a in [i * TAU / 16 for i in range(16)]], .020, paint('#2f8f8b'), cyclic=True)
            s.f.parts['h_g%d' % sg] = o
        s.f.parts['h_b'] = tube([surf(-.15, .055, .020), surf(0, .075, .022), surf(.15, .055, .020)], .014, paint('#2f8f8b'))
        for sg in (-1, 1):
            s.f.parts['h_s%d' % sg] = tube([surf(sg * u, .045 + .05 * (u - .53), .020) for u in (.53, .8, 1.1, 1.5, 2.0, 2.6, 3.0)], .016, paint('#2f8f8b'))
        # a block of toy water
        s.NR, s.NS = 46, 144
        bm = bmesh.new()
        c = bm.verts.new((0, 0, 0))
        R = [[bm.verts.new((0, 0, 0)) for _ in range(s.NS)] for _ in range(s.NR + 5)]
        for k in range(s.NS):
            l = (k + 1) % s.NS
            bm.faces.new((c, R[0][k], R[0][l]))
            for a, b in zip(R, R[1:]):
                bm.faces.new((a[k], b[k], b[l], a[l]))
        s.w = from_bm(bm, 'water', paint('#3f9fd0', rough=.10, coat=1))
        s.foam = [ellipsoid(1, 1, 1, paint('#f6fcff', rough=.5), seg=20) for _ in range(30)]
        for o in s.foam:
            o['fx'] = 1

    def wave(s, x, y, t):
        d = sqrt((x - .45) ** 2 + y * y * 1.3)
        return .40 + .022 * sin(5.2 * x + 2 * y + TAU * t) + .014 * sin(3 * x - 6 * y + TAU * t * 2) + .022 * sin(d * 15 - TAU * t * 2) * math.exp(-d * 1.5)

    def frame(s, t):
        vs = s.w.data.vertices
        vs[0].co = (0, 0, s.wave(0, 0, t))
        k = 1
        for r in range(s.NR + 5):
            for i in range(s.NS):
                a = TAU * i / s.NS
                ca, sa = cos(a), sin(a)
                e = (abs(ca) ** 5 + abs(sa) ** 5) ** (-1 / 5)
                q = min(1, (r + 1) / s.NR)
                x, y = ca * e * 1.38 * q, sa * e * .72 * q
                z = s.wave(x, y, t)
                if r >= s.NR:
                    j = r - s.NR
                    g = (1.018, 1.030, 1.030, 1.0, .97)[j]
                    x, y, z = x * g, y * g, (z - .02, z - .055, .05, .012, .004)[j]
                elif r == s.NR - 1:
                    z -= .004
                vs[k].co = (x, y, z)
                k += 1
        s.w.data.update()
        # the body lies on the water, head to the right
        roll = rad(16) * sin(TAU * t)
        up = V((cos(rad(9)), -.10, sin(rad(9)))).normalized()
        fw = V((0, 0, -1))
        yc = -(fw - up * fw.dot(up)).normalized()
        xc = yc.cross(up)
        m = M((xc, yc, up)).transposed().to_4x4()
        m.translation = V((-.74, .02, .335 + .012 * sin(2 * TAU * t)))
        kick = [(.10 * sg, .02 + .09 * sin(2 * TAU * t * 1 + (0 if sg > 0 else pi)), .13) for sg in (1, -1)]
        H = {}
        for side, sg, ph in (('L', 1, 0), ('R', -1, .5)):
            a = -TAU * (t + ph) + .6
            H[side] = (sg * (.29 + .20 * max(0, sin(a))), .40 * sin(a) + .02, 1.05 + .43 * cos(a))
        s.f.pose(root=m, hiprot=(0, 0, 0), chest=(rad(-7), 0, roll), head=(rad(-62), 0, rad(0)), hands=H,
                 elbow={'L': (.7, 1, 0), 'R': (-.7, 1, 0)}, feet={'L': kick[0], 'R': kick[1]}, knee={'L': (0, -1, 0), 'R': (0, -1, 0)},
                 footpitch=(rad(55), rad(55)))
        # turn the face towards us
        hd = s.f.m['hd']
        cpos = s.f.m['che'] @ V((0, 0, .455)) + V((.30, .03, .20))
        nh = M.Translation(cpos) @ rz(rad(34) + rad(8) * sin(TAU * t)) @ M.Rotation(rad(-4), 4, 'X') @ M.Rotation(rad(10), 4, 'Y')
        for n in s.f.parts:
            if n in ('head', 'earL', 'earR', 'nose', 'hair') or n.startswith(('f_', 'h_')):
                s.f.parts[n].matrix_world = nh
        r = random.Random(5)
        for i, o in enumerate(s.foam):
            u = (t * 2 + r.random()) % 1
            dx, dy, sp = r.random() - .5, r.random() - .5, .5 + r.random()
            if i < 12:          # the feet splash
                p = V((-.72 + dx * .30 - .18 * u, dy * .42, s.wave(-.7, 0, t) + .46 * sp * u * (1 - u) * 1.6))
                k = .036 * sp * (1 - u * .7)
            elif i < 20:        # where a hand goes in
                hand = s.f.m['handL' if i % 2 else 'handR'].translation
                near = max(0, 1 - abs(hand.z - .44) / .16) if hand.x > .5 else 0
                p = V((hand.x + dx * .30, hand.y + dy * .26, s.wave(hand.x, hand.y, t) + .22 * u))
                k = .030 * sp * near
            else:               # foam round the chest
                a = TAU * (i - 20) / 10
                p = V((.02 + cos(a) * .42, sin(a) * .27, s.wave(cos(a) * .42, sin(a) * .27, t) + .004))
                k = .040 + .014 * sin(TAU * t + i)
                o.matrix_world = M.LocRotScale(p, None, V((k * 1.9, k * 1.5, k * .5)))
                continue
            o.matrix_world = M.LocRotScale(p, None, V((max(k, .0005),) * 3))


# ───────────────────────── 8 shop ─────────────────────────
class shop:
    N, FPS, MODE, STILL = 24, 22, 'loop', 1
    cam = dict(span=3.2, target=(.16, 0, .90))

    def build(s):
        s.f = Figure('girl', mouth='smile', top='#5b74b4', bottom='#e8a93c', shoe='#d9634e')
        g = s.g = Group()
        met, red, dark = paint('#eef2f6', rough=.18), paint('#d9543f'), paint('#38415c')
        # basket: forward = -Y; a bowl of wires
        def ring(z, hw, y0, y1, r, mat):
            return tube([(-hw, y0, z), (hw, y0, z), (hw, y1, z), (-hw, y1, z)], r, mat, cyclic=True, smooth=False)
        B, T = .44, .80
        rim = lambda q: (lerp(.17, .215, q), lerp(-.72, -.83, q), lerp(-.27, -.20, q), lerp(B, T, q))
        for q, r in ((0, .012), (.34, .0075), (.67, .0075), (1, .016)):
            hw, y0, y1, z = rim(q)
            g.add(ring(z, hw, y0, y1, r, red if q == 1 else met))
        for i in range(7):
            u = i / 6
            a, b = rim(0), rim(1)
            for sg in (-1, 1):
                g.add(tube([(sg * a[0], lerp(a[1], a[2], u), a[3]), (sg * b[0], lerp(b[1], b[2], u), b[3])], .0075, met, smooth=False))
            g.add(tube([(-a[0], lerp(a[1], a[2], u), a[3]), (a[0], lerp(a[1], a[2], u), a[3])], .0075, met, smooth=False))
        for i in range(5):
            u = i / 4 * 2 - 1
            a, b = rim(0), rim(1)
            g.add(tube([(u * a[0], a[1], a[3]), (u * b[0], b[1], b[3])], .0075, met, smooth=False))
            g.add(tube([(u * a[0], a[2], a[3]), (u * b[0], b[2], b[3])], .0075, met, smooth=False))
        for sg in (-1, 1):
            g.add(tube([(sg * .215, -.21, .80), (sg * .205, -.10, .90), (sg * .19, -.06, .92)], .016, met))
            g.add(tube([(sg * .17, -.27, .44), (sg * .17, -.19, .30), (sg * .17, -.22, .15), (sg * .16, -.68, .13)], .016, met))
        g.add(tube([(-.21, -.06, .92), (.21, -.06, .92)], .026, red, smooth=False))
        s.w = [(x, y) for x in (-.165, .165) for y in (-.24, -.68)]
        s.wh = []
        for _ in s.w:
            o = cyl(.062, .045, dark, bev=.015)
            o.data.transform(M.Translation((-.0225, 0, 0)) @ M.Rotation(pi / 2, 4, 'Y'))
            s.wh.append(o)
        # the shopping
        it = s.it = []
        milk = Group(); milk.add(rbox(.13, .13, .25, .012, paint('#fbfbf6'))); milk.add(rbox(.132, .132, .09, .012, paint('#3f9fd0')), (0, 0, -.03)); milk.add(rbox(.12, .05, .07, .012, paint('#3f9fd0')), (0, 0, .145))
        bag = Group(); bag.add(ellipsoid(.055, .30, .055, paint('#d99a4e', rough=.6, coat=.1)), (0, 0, 0), (rad(-62), 0, 0))
        for k in range(4):
            q = M.Rotation(rad(-62), 3, 'X') @ V((0, -.17 + .11 * k, .050))
            bag.add(ellipsoid(.040, .012, .010, paint('#f3d9a6', rough=.7)), q, (rad(-62), 0, rad(25)))
        apples = Group()
        for p, c in (((-.08, .03, 0), '#d2432f'), ((.05, .05, .01), '#7fae4a'), ((-.01, -.05, .06), '#d2432f'), ((.09, -.04, -.01), '#e8a93c')):
            apples.add(ellipsoid(.066, .066, .060, paint(c, rough=.2)), p)
            apples.add(tube([(0, 0, .05), (.008, 0, .09)], .006, paint('#5b3a28')), p)
        box = Group(); box.add(rbox(.20, .09, .28, .01, paint('#e8a93c'))); box.add(ellipsoid(.06, .006, .06, paint('#fbf5ea')), (0, -.046, .03)); box.add(rbox(.21, .092, .045, .008, paint('#d9634e')), (0, 0, -.09))
        box2 = Group(); box2.add(rbox(.15, .12, .20, .02, paint('#8d7bc4'))); box2.add(rbox(.152, .122, .05, .01, paint('#f7ead2')))
        it += [(milk, (-.08, -.68, .66)), (bag, (.10, -.60, .86)), (apples, (.02, -.50, .80)), (box, (-.05, -.33, .72)), (box2, (.09, -.36, .62))]

    def frame(s, t):
        f, pit = legs(WALK, t, x=.085)
        sw = cos(TAU * t)
        root = M.Translation((-.34, 0, 0)) @ rz(rad(66))
        cart = root @ M.Translation((0, -.36, .004 * sin(2 * TAU * t)))
        s.g.put(cart)
        for (x, y), o in zip(s.w, s.wh):
            o.matrix_world = cart @ M.Translation((x, y, .062)) @ M.Rotation(TAU * t, 4, 'X')
        for i, (g, p) in enumerate(s.it):
            g.put(cart @ M.Translation(V(p) + V((0, 0, .010 * sin(2 * TAU * t + i * 1.7)))) @ M.Rotation(rad(3) * sin(TAU * t + i), 4, 'Y'))
        s.f.pose(root=root, hip=(0, 0, -.022 + .015 * sin(2 * TAU * t - 1.2)), hiprot=(rad(3), 0, rad(6) * sw), chest=(rad(7), 0, rad(-6) * sw),
                 head=(rad(-6), rad(4) * sin(TAU * t), rad(-26)), feet=f, footpitch=pit,
                 hands={'L': (.14, -.385, .955), 'R': (-.14, -.385, .955)}, elbow={'L': (.8, .6, -.9), 'R': (-.8, .6, -.9)},
                 swing=(rad(9) * sin(2 * TAU * t), 0))


# ───────────────────────── 9 write ─────────────────────────
class write:
    N, FPS, MODE, STILL = 36, 16, 'replay', 20
    cam = dict(span=3.0, target=(-.04, 0, .93))

    def strokes(s):
        """a, b, c as arcs: lists of (x, z) on the page."""
        r, out = .105, []
        x = -.31
        a = [(x + r * cos(u), r + r * sin(u)) for u in [rad(35) + i * rad(325) / 22 for i in range(23)]]
        a += [(x + r, r * 2), (x + r, r * 1.2), (x + r + .004, .03), (x + r + .05, .0)]
        x = 0
        b = [(x - r, r * 4), (x - r, r * 2.5), (x - r, r)] + [(x + r * cos(u), r + r * sin(u)) for u in [pi + i * TAU / 22 for i in range(1, 22)]]
        x = .33
        c = [(x + r * cos(u), r + r * sin(u)) for u in [rad(42) + i * rad(276) / 20 for i in range(21)]]
        return [a, b, c]

    def build(s):
        s.f = Figure('boy', mouth='small', brows=None) if False else Figure('boy', mouth='smile', top='#d9634e', bottom='#2f4478', shoe='#e8a93c')
        s.pm = M.Translation((-.60, .16, .98)) @ rz(rad(13)) @ M.Rotation(rad(-9), 4, 'X')
        page = Group()
        page.add(rbox(1.16, .07, 1.36, .035, paint('#3a63a8')), (0, .035, 0))
        page.add(rbox(1.08, .05, 1.28, .02, paint('#fffdf6', rough=.7, coat=0)), (.0, .005, 0))
        for i in range(7):
            page.add(rbox(.98, .004, .007, .001, paint('#9cc3e2', rough=.8, coat=0)), (.0, -.021, -.50 + .165 * i))
        for i in range(9):
            page.add(tube([(cos(a) * .035, -.005 + sin(a) * .045, 0) for a in [k * TAU / 12 for k in range(12)]], .010, paint('#dfe4ea', rough=.2), cyclic=True), (-.48 + .12 * i, 0, .66), (0, pi / 2, 0))
        page.put(s.pm)
        for sg in (-1, 1):
            at(tube([(sg * .46, .05, .36), (sg * .50, -.02, .02)], .030, wood('#c99057', '#a36a38'), smooth=False), (-.60, .12, 0))
        at(tube([(0, .12, 1.1), (0, .58, .02)], .030, wood('#c99057', '#a36a38'), smooth=False), (-.60, .12, 0))
        s.L = s.strokes()
        s.ink = [tube([(x, -.026, z) for x, z in L], .0165, paint('#2f4478', rough=.6), smooth=True) for L in s.L]
        for o in s.ink:
            o.matrix_world = s.pm @ M.Translation((0.02, 0, -.10))
        p = s.pen = Group()                                # the point is the origin, the pencil goes along +Z
        p.add(lathe([(0, 0), (.0135, .035)], paint('#2f4478'), seg=6))
        p.add(lathe([(.0135, .035), (.050, .135)], wood('#f0d2a6', '#e0b27c'), seg=24))
        p.add(lathe([(.050, .135), (.052, .15), (.052, .62)], paint('#eab040'), seg=6))
        p.add(lathe([(.053, .62), (.055, .625), (.055, .67), (.053, .675)], paint('#dfe4ea', rough=.2), seg=24))
        p.add(capsule(.050, .046, .05, paint('#e58fa3', rough=.6)), (0, 0, .70))

    def tip(s, t):
        """Where the pencil is, and how much of every letter is written."""
        seg = [(0, .27), (.33, .60), (.66, .90)]
        done = [max(0, min(1, (t - a) / (b - a))) for a, b in seg]
        pos = lambda i, u: (lambda L, k: (lerp(L[int(k)][0], L[min(len(L) - 1, int(k) + 1)][0], k % 1), lerp(L[int(k)][1], L[min(len(L) - 1, int(k) + 1)][1], k % 1)))(s.L[i], u * (len(s.L[i]) - 1))
        for i, (a, b) in enumerate(seg):
            if t <= b or i == 2:
                if t < a:
                    u = ease((t - seg[i - 1][1]) / (a - seg[i - 1][1]))
                    p, q = pos(i - 1, 1), pos(i, 0)
                    return (lerp(p[0], q[0], u), lerp(p[1], q[1], u)), .07 * sin(pi * u), done
                return pos(i, done[i]), .09 * ease((t - .90) / .1) if t > b else 0, done

    def frame(s, t):
        (x, z), lift, done = s.tip(t)
        for o, d in zip(s.ink, done):
            o.data.bevel_factor_mapping_end = 'SPLINE'
            o.data.bevel_factor_end = max(.0001, d)
            o.hide_render = d <= 0
        tipw = s.pm @ V((x + .02, -.030 - lift, z - .10))
        d = V((.62, -.62, .38)).normalized()
        s.pen.put(orient(tipw, tipw + d, V((0, 0, 1))))
        grip = tipw + d * .30
        # he moves along the page with the letters, one small side step at a time
        spot = [-.20, .12, .44]
        at_ = lambda d: spot[0] + sum((spot[i + 1] - spot[i]) * ease((t - a - d) / .07) for i, a in enumerate((.25, .58)))
        up = lambda d: sum(.05 * sin(pi * max(0, min(1, (t - a - d) / .07))) for a in (.25, .58))
        rx = (at_(0) + at_(.05)) / 2
        rt = M.Translation((rx, -.26, 0)) @ rz(rad(-34))
        inv = rt.inverted()
        sway = (x + .31 if t < .3 else x if t < .63 else x - .33) * .9
        s.f.pose(root=rt, hip=(sway * .35, 0, -.01), chest=(rad(3), rad(-3) + sway * .5, rad(-10)), head=(rad(2), rad(-5) + sway * .3, rad(4) + sway * .4),
                 feet={'L': inv @ V((at_(.05) + .11, -.28, ANK + up(.05))), 'R': inv @ V((at_(0) - .11, -.20, ANK + up(0)))},
                 hands={'R': inv @ (grip + V((.03, -.01, -.03))), 'L': (.30, -.10, .66)}, elbow={'R': (-.3, .3, -1), 'L': (1, .7, 0)},
                 palm={'R': (-1, -.2, .2)}, footyaw=(rad(14), rad(-14)))


# ───────────────────────── 10 laugh ─────────────────────────
class laugh:
    N, FPS, MODE, STILL = 24, 22, 'loop', 0
    cam = dict(span=2.75, target=(0, 0, .96))

    def build(s):
        s.f = Figure('girl', eyes='happy', mouth='laugh', top='#e8a93c', bottom='#5b74b4', shoe='#2f8f8b')
        s.h = [text3d('Ha', .36, .06, paint(c), bevel=.012, path=FONT7) for c in ('#d9634e', '#2f8f8b', '#8d7bc4')]
        for o in s.h:
            o['fx'] = 1

    def frame(s, t):
        j = sin(3 * TAU * t)
        b = sin(TAU * t)
        s.f.pose(root=rz(rad(-6)), hip=(.01 * b, 0, -.03 + .012 * j), hiprot=(rad(-4) + rad(2) * b, 0, 0), chest=(rad(-7 + 9 * b) + rad(2.2) * j, rad(3) * b, 0),
                 head=(rad(-9 + 7 * b) + rad(2.5) * j, rad(7) * sin(TAU * t + .8), 0), space='chest',
                 hands={'L': (.085, -.215, .13 + .006 * j), 'R': (-.085, -.215, .09 + .006 * j)}, elbow={'L': (1, .4, -.4), 'R': (-1, .4, -.4)},
                 palm={'L': (-1, 0, 0), 'R': (1, 0, 0)}, feet={'L': (.14, 0, ANK), 'R': (-.14, 0, ANK)}, footyaw=(rad(16), rad(-16)), swing=(rad(6) * j, rad(10) * b))
        for i, (o, p, r) in enumerate(zip(s.h, ((-.98, .1, 1.28), (.98, .1, 1.45), (.90, .1, .80)), (12, -12, 8))):
            u = (t + i / 3) % 1
            k = (1 + .12 * sin(pi * u)) * ease(min(u / .18, (1 - u) / .22))
            o.matrix_world = M.LocRotScale(V(p) + V((0, 0, .16 * u)), Euler((pi / 2, rad(-r), 0)), V((max(k, .001),) * 3))


# ───────────────────────── 11 study ─────────────────────────
class study:
    N, FPS, MODE, STILL = 36, 15, 'loop', 0
    cam = dict(span=3.2, target=(0, 0, .84), elev=20)

    def build(s):
        s.f = Figure('boy', eyes='down', mouth='smile', top='#4f9a78', bottom='#2f4478')
        s.f.face('down', 'smile', brows='keen')
        for sg in (-1, 1):
            s.f.parts['h_g%d' % sg] = tube([surf(sg * .345 + cos(a) * .185, .03 + sin(a) * .20, .026) for a in [i * TAU / 16 for i in range(16)]], .0115, paint('#38415c', rough=.2), cyclic=True)
        s.f.parts['h_b'] = tube([surf(-.18, .05, .026), surf(0, .075, .030), surf(.18, .05, .026)], .0105, paint('#38415c', rough=.2))
        top = wood('#d9a571', '#b97e49', scale=.5)
        leg = wood('#c99057', '#a36a38', scale=.6)
        s.T = .66
        at(rbox(2.10, .92, .075, .03, top), (0, -.32, s.T - .0375))
        for x in (-.93, .93):
            for y in (-.68, .04):
                at(rbox(.085, .085, .60, .02, leg), (x, y, .30))
        at(rbox(1.86, .05, .16, .015, leg), (0, .05, .52))
        # books
        z = s.T
        for i, (w, d, h, c, a) in enumerate(((.46, .34, .085, '#3a63a8', 4), (.42, .31, .07, '#d9634e', -7), (.44, .30, .08, '#e8a93c', 9), (.36, .27, .06, '#8d7bc4', -3))):
            g = Group()
            g.add(rbox(w, d, h, .012, paint(c)), (0, 0, h / 2))
            g.add(rbox(w - .02, d - .02, h - .028, .004, paint('#fbf5e6', rough=.8, coat=0)), (.014, -.014, h / 2))
            g.put(M.Translation((-.74, -.30, z)) @ rz(rad(a)))
            z += h
        ap = Group(); ap.add(ellipsoid(.085, .085, .078, paint('#d2432f', rough=.2)), (0, 0, .075)); ap.add(tube([(0, 0, .13), (.012, 0, .19)], .008, paint('#5b3a28'))); ap.add(ellipsoid(.045, .018, .010, paint('#5e9e62')), (.045, 0, .175), (0, rad(-25), 0))
        ap.put(M.Translation((-.74, -.30, z)))
        # lamp
        lm = paint('#2f8f8b')
        at(cyl(.145, .035, lm), (.80, -.12, s.T))
        at(tube([(.80, -.12, s.T + .03), (.90, -.08, 1.05), (.62, -.16, 1.38)], .020, lm, smooth=False))
        sh = lathe([(.045, .10), (.06, .095), (.155, -.07), (.150, -.075), (.055, .08)], lm)
        at(sh, (.60, -.18, 1.36), (rad(14), rad(24), 0))
        at(ellipsoid(.06, .06, .06, paint('#fff0b8', emit=3)), (.585, -.195, 1.315))
        l = area('lamp', (.57, -.21, 1.27), (.1, -.4, s.T), .14, 7, (1, .83, .55))
        # pencils
        at(lathe([(0, 0), (.07, 0), (.075, .01), (.08, .17), (.072, .17), (.068, .02), (0, .02)], paint('#f3e6cf')), (.56, -.52, s.T))
        for i, c in enumerate(('#d9634e', '#3a63a8', '#e8a93c')):
            at(capsule(.013, .013, .24, paint(c)), (.56 + .02 * (i - 1), -.52 + .02 * (i % 2), s.T + .04), (rad(8 * (i - 1)), rad(9 * (i - 1)), 0))
        # the open book
        s.bm = M.Translation((-.02, -.44, s.T)) @ M.Rotation(rad(13), 4, 'X')
        cov = rbox(.86, .52, .018, .008, paint('#3a63a8'))
        cov.matrix_world = s.bm @ M.Translation((0, 0, .012))
        for sg in (-1, 1):
            o = s._page(.030)
            o.matrix_world = s.bm @ M.Translation((0, 0, .022)) @ M.Scale(sg, 4, (1, 0, 0))
            for k in range(6):
                w = .30 - (.10 if k == 5 else 0)
                l = tube([(.055 + w * i / 6, .17 - .062 * k, s.pz(.055 + w * i / 6) + .0015) for i in range(7)], .0055, paint('#7f8aa6', rough=.9, coat=0))
                l.matrix_world = s.bm @ M.Translation((0 if sg > 0 else -.41, 0, .022)) if sg > 0 else s.bm @ M.Translation((0, 0, .022)) @ M.Scale(-1, 4, (1, 0, 0))
        s.turn = s._page(.002, two=True)

    def pz(s, x):
        return .050 * sin(min(1, x / .41) * pi) ** .8 * (1 - x / .41 * .35) + .006

    def _page(s, th, two=False):
        bm = bmesh.new()
        n = 24
        rows = []
        for i in range(n + 1):
            x = .41 * i / n
            rows.append([bm.verts.new((x, y, s.pz(x))) for y in (-.235, .235)])
        for a, b in zip(rows, rows[1:]):
            bm.faces.new((a[0], b[0], b[1], a[1]))
        o = from_bm(bm, 'page', paint('#fffcf3', rough=.8, coat=0))
        if not two:
            md = o.modifiers.new('s', 'SOLIDIFY')
            md.thickness = .02
            md.offset = -1
        return o

    def frame(s, t):
        u = ease((t - .62) / .26)                # a page turns
        for i in range(25):
            x = .41 * i / 24
            bend = .9 * sin(pi * u) * (i / 24)
            a = pi * u - bend * (1 if u < .5 else .6)
            z = s.pz(x)
            px, pz = x * cos(a), x * sin(max(0, a)) + z * (abs(cos(pi * u)) ** 2)
            for k, y in enumerate((-.235, .235)):
                s.turn.data.vertices[i * 2 + k].co = (px, y, pz + .003)
        s.turn.data.update()
        s.turn.matrix_world = s.bm @ M.Translation((0, 0, .022))
        read = (t / .60) * 3 if t < .6 else 3
        x = (read % 1) if t < .6 else 0
        scan = lerp(-1, 1, ease(x / .82)) if x < .82 else lerp(1, -1, (x - .82) / .18)
        if t >= .6:
            scan = lerp(-1, .6, sin(pi * (t - .6) / .4))
        page = V((.06 + .30 * u if u < .5 else .30 - .72 * (u - .5) * 1.1, -.55, .73 + .30 * sin(pi * u))) if 0 < u < 1 else V((.10, -.50, .735))
        k = ease((t - .55) / .07) * (1 - ease((t - .90) / .10))
        hl = V((.28 + .06 * scan * (1 - k), -.44, .735)).lerp(V((.34 - .62 * u, -.50, .76 + .34 * sin(pi * u))), k)
        s.f.pose(root=M.Translation((0, .16, 0)), hip=(0, 0, -.10), chest=(rad(8), 0, rad(2) * scan), head=(rad(2), rad(3) * sin(TAU * t), rad(-9) * scan),
                 hands={'L': hl, 'R': (-.30, -.42, .735)}, elbow={'L': (1, .3, -.3), 'R': (-1, .3, -.3)}, palm={'L': (-.4, -1, -.4), 'R': (.4, -1, -.4)},
                 feet={'L': (.12, -.20, ANK), 'R': (-.12, -.20, ANK)})


# ───────────────────────── 12 play ─────────────────────────
class play:
    N, FPS, MODE, STILL = 24, 24, 'loop', 7
    cam = dict(span=2.9, target=(-.14, 0, .98))

    def build(s):
        s.f = Figure('girl', eyes='open', mouth='open', top='#d9634e', bottom='#2f4478', shoe='#fbf5ea', sole='#38415c')
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
        me = bpy.data.meshes.new('b')
        bm.to_mesh(me)
        vs = [v.co.normalized() for v in bm.verts]
        bm.free()
        # a football: every point belongs to a dark patch when it is near one of the 12 corners
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=6, radius=.155)
        edge = .335
        for f in bm.faces:
            c = f.calc_center_median().normalized()
            near = sorted(((c - v).length, i) for i, v in enumerate(vs))
            f.material_index = 1 if near[0][0] < edge else 0
        for v in bm.verts:
            c = v.co.normalized()
            n = sorted((c - q).length for q in vs)
            seam = min(abs(n[0] - edge), abs(n[1] - n[0]) * .8 if n[0] > edge else 9)
            v.co = c * (.155 - .006 * max(0, 1 - seam / .035))
        s.ball = from_bm(bm, 'ball', paint('#fdfaf3', rough=.3))
        s.ball.data.materials.append(paint('#2f3a5c', rough=.3))

    def frame(s, t):
        rt = M.Translation((.05, .05, 0)) @ rz(rad(-34))
        kick = max(0, cos(TAU * t)) ** 2.2                # the foot meets the ball at t = 0
        h = 4 * t * (1 - t)
        foot = V((-.10, -.02, ANK)).lerp(V((-.09, -.40, .46)), kick)
        top = V((-.09, -.50, .60))
        s.ball.matrix_world = rt @ M.Translation(top + V((0, -.03 - .20 * sin(pi * t), .95 * h))) @ M.Rotation(-TAU * t, 4, 'X') @ M.Rotation(.5, 4, 'Y')
        s.f.pose(root=rt, hip=(.045 * kick + .02, .03 * kick, -.030 + .02 * kick), hiprot=(rad(-5) * kick, rad(3) * kick, 0), chest=(rad(-3) * kick, rad(-3) * kick, rad(8) * kick),
                 head=(rad(13) - rad(33) * h, 0, rad(3)), space='chest',
                 hands={'L': (.45, -.06 - .05 * kick, .26 + .12 * kick), 'R': (-.45, .02 - .05 * h, .22 + .12 * kick)}, elbow={'L': (.3, .6, -1), 'R': (-.3, .6, -1)},
                 feet={'L': (.12, .02, ANK), 'R': foot}, footpitch=(0, rad(-8) * kick), footyaw=(rad(12), 0), knee={'R': (-.25, -1, .2)},
                 swing=(rad(10) * sin(TAU * t), rad(6) * kick))


# ───────────────────────── cover ─────────────────────────
class cover:
    N, FPS, MODE, STILL = 24, 20, 'loop', 0
    cam = dict(span=4.2, target=(.10, 0, 1.28), elev=10)

    def build(s):
        s.a = Figure('boy', mouth='open', brows=None) if False else Figure('boy', mouth='open')
        s.b = Figure('girl', eyes='happy', mouth='open')
        s.g = Group()
        for c, x in (('i', .05), ('n', .48), ('g', 1.28)):
            o = text3d(c, 1.24, .30, paint('#e0604c', rough=.28, coat=.7), bevel=.030, path=FONT7, align='LEFT')
            s.g.add(o, (x, 0, .285), (pi / 2, 0, 0))
        s.g.add(rbox(1.16, .50, .255, .04, paint('#eab040')), (.64, 0, .125))
        s.st = strokes(7, '#fffaf0', size=(.34, .018), y=(-.7, .6), span=5)
        s.base = Group()
        s.base.add(rbox(2.16, .62, .10, .045, paint('#2f4478')), (1.02, 0, .17))
        s.wh = []
        for x in (.30, 1.74):
            for y in (-.30, .30):
                o = cyl(.12, .07, paint('#eab040'), bev=.02)
                o.data.transform(M.Rotation(pi / 2, 4, 'X') @ M.Translation((0, 0, -.035)))
                h = ellipsoid(.035, .012, .035, paint('#f7ead2'), seg=16)
                s.wh.append((o, h, x, y))

    def frame(s, t):
        f, pit = legs(WALK, t, x=.085)
        sw = cos(TAU * t)
        o = M.Translation((-.52, 0, .006 * sin(2 * TAU * t)))
        s.base.put(o)
        s.g.put(o @ M.Translation((.02, 0, .225)))
        for w, h, x, y in s.wh:
            w.matrix_world = M.Translation((-.52 + x, y, .12)) @ M.Rotation(TAU * t, 4, 'Y')
            h.matrix_world = M.Translation((-.52 + x, y + (.037 if y > 0 else -.037), .12))
        rt = M.Translation((-1.16, -.02, 0)) @ rz(rad(78))
        iv = rt.inverted()
        s.a.pose(root=rt, hip=(0, .02, -.05 + .014 * sin(2 * TAU * t - 1.2)), hiprot=(rad(14), 0, rad(6) * sw), chest=(rad(14), 0, rad(-5) * sw),
                 head=(rad(-22), 0, rad(-34)), feet={k: (v[0], v[1] + .10, v[2]) for k, v in f.items()}, footpitch=pit,
                 hands={'L': iv @ V((-.50, .06, .88)), 'R': iv @ V((-.50, -.13, .82))}, elbow={'L': (.8, .4, -.7), 'R': (-.8, .4, -.7)}, palm={'L': (0, 0, 1), 'R': (0, 0, 1)})
        # the girl rides on the letters and waves
        top = 1.235
        wv = sin(2 * TAU * t)
        s.b.pose(root=M.Translation((.40, .0, top - .36 + .13 * sin(pi * ((2 * t) % 1)))) @ rz(rad(16)), hip=(.02 * sw, 0, 0), chest=(rad(-3), rad(4) * sw, 0), head=(0, rad(6) * sw, rad(4)),
                 hands={'L': (.58 + .07 * wv, -.14, 1.36), 'R': (-.245, -.10, .80)}, elbow={'L': (1, .3, -.2), 'R': (-1, .5, 0)},
                 feet={'L': (.13, .27, .44), 'R': (-.13, .27, .44)}, footpitch=(rad(80), rad(80)), swing=(0, rad(8) * sw))
        s.st(t)


ALL = [stop, sleep, die, run, walk, dance, swim, shop, write, laugh, study, play, cover]
