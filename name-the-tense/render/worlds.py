"""The little wooden worlds of exercise 2. Each: build() once, then frame(t) for t in 0..1."""
from people import *
import scenes as first            # Group, walking legs, puffs of the first deck

Group, cyc, legs, WALK, puffs = first.Group, first.cyc, first.legs, first.WALK, first.puffs
FONT7 = None                      # set by shoot.py
CAM = dict(span=4.75, target=(0, 0, .98), elev=17)


def win(t, a, b):
    """0 → 1 while t goes from a to b."""
    return ease((t - a) / (b - a))


def bell(t, a, b):
    """0 → 1 → 0 between a and b."""
    return sin(pi * max(0, min(1, (t - a) / (b - a)))) ** 2


def plate(col, r=2.10, rim='#e9c99c', sy=.80):
    at(cyl(r, .13, wood(rim, '#cf9f68', scale=.6), bev=.04, sy=sy, seg=128), (0, 0, -.13))
    at(cyl(r - .07, .03, paint(col, rough=.8, coat=0), bev=.012, sy=sy * .99, seg=128), (0, 0, -.012))


def put(f, loc, yaw=0, k=.82, **pose):
    """Pose a figure at the origin, then set it into the world smaller."""
    f.pose(root=rz(rad(yaw)), **pose)
    scaled(f, loc, k)


def wpt(loc, yaw, k, p):
    """The figure's own point p (its root space) in the world."""
    return V(loc) + (rz(rad(yaw)) @ V(p)) * k


def rpt(loc, yaw, k, p):
    """A world point in the figure's root space."""
    return rz(rad(-yaw)) @ ((V(p) - V(loc)) / k)


def look(loc, yaw, k, p, hz=1.55):
    """Head (pitch, roll, yaw) that looks at the world point p."""
    d = rpt(loc, yaw, k, p) - V((0, 0, hz))
    a = math.atan2(d.x, -d.y)
    return (max(-.5, min(.5, -math.atan2(d.z, math.hypot(d.x, d.y)) * .7)), 0, max(-.80, min(.80, a * .62)))


def question(size=.42, col='#e8a93c'):
    """A big painted question mark that floats."""
    return text3d('?', size, size * .22, paint(col), bevel=size * .045, path=FONT7)


# ───────────────────────── 1 the park: he is playing / he always plays ─────────────────────────
SEASON = dict(
    spring=dict(grass='#a9cf7a', path='#ead9b4', leaf=('#b9d77c', '#cfe39a', '#f3b9c8'), bush='#9cc96d'),
    summer=dict(grass='#86ba62', path='#e9d2a0', leaf=('#5fa052', '#78b45f', '#d9543f'), bush='#5fa052'),
    autumn=dict(grass='#bcb267', path='#dcc193', leaf=('#e0963a', '#d2642f', '#eab84a'), bush='#c98a3a'),
    winter=dict(grass='#dfe7f2', path='#cbd7e6', leaf=None, bush='#eef3f9'),
)


class park:
    SEASONS = 'summer'
    N, FPS, MODE, STILL = 24, 11, 'loop', 2
    cam = CAM
    K = .80
    P = dict(bob=((-.95, -.46, 0), 26), ann=((1.00, -.44, 0), -26), sam=((.06, .50, 0), 2))
    ORDER = ('bob', 'ann', 'sam')                         # the ball goes round
    box = (.16, .30, .84, .88)                            # the part of the picture that moves (left, top, right, bottom)

    def build(s):
        c = SEASON[s.SEASONS]
        cold = s.SEASONS == 'winter'
        plate(c['grass'])
        pa = paint(c['path'], rough=.8, coat=0)
        for i in range(9):                                # a path of round stones
            u = i / 8
            at(cyl(.20 - .03 * (i % 2), .035, pa, bev=.014, sy=.66, seg=40), (-1.40 + 2.8 * u, -1.02 + .30 * sin(u * 3.0) + .05 * (i % 2), -.008), (0, 0, i))
        bark, r = wood('#a9774b', '#7f5433', scale=.8), random.Random(4)
        # the big tree
        T = V((-1.22, .74, 0))
        at(tube([(0, 0, -.02), (.03, 0, .42), (-.02, 0, .90), (.04, 0, 1.32)], .115, bark, radii=[1.35, 1, .85, .6]), T)
        twigs = [((.02, 0, .86), (.30, .02, 1.16), (.46, 0, 1.50)), ((0, 0, .96), (-.28, 0, 1.22), (-.46, .02, 1.56)), ((.04, 0, 1.24), (.12, 0, 1.60), (.06, 0, 1.94)), ((.02, 0, 1.1), (-.1, .1, 1.5), (-.16, .1, 1.82))]
        for a in twigs:
            at(tube(a, .052, bark, radii=[1.2, .9, .45]), T)
        puff = [(0, 0, 1.78, .46), (-.40, .05, 1.50, .36), (.40, .0, 1.48, .37), (.02, -.20, 1.42, .36), (-.22, .1, 1.98, .32), (.28, .06, 1.92, .31)]
        if c['leaf']:
            for i, (x, y, z, q) in enumerate(puff):
                at(ellipsoid(q, q * .92, q * .88, paint(c['leaf'][i % 2], rough=.75, coat=0)), T + V((x, y, z)))
            for i in range(30):                           # blossom, apples or bright leaves
                x, y, z, q = puff[i % 6]
                a, e = r.uniform(-1.25, 1.25), r.uniform(-.35, .95)
                d = V((sin(a) * cos(e), -cos(a) * cos(e), sin(e)))
                at(ellipsoid(.045, .045, .040, paint(c['leaf'][2], rough=.7, coat=0), seg=16), T + V((x, y, z)) + V((d.x * q, d.y * q * .92, d.z * q * .88)))
        else:
            for (a, b, e) in twigs:                       # snow on the bare branches
                at(ellipsoid(.13, .11, .065, paint('#ffffff', rough=.9, coat=0), seg=24), T + V(b).lerp(V(e), .55) + V((0, -.01, .055)))
                at(ellipsoid(.085, .08, .055, paint('#ffffff', rough=.9, coat=0), seg=24), T + V(e) + V((0, 0, .02)))
            at(ellipsoid(.30, .22, .07, paint('#ffffff', rough=.9, coat=0)), T + V((0, 0, .03)))
        # bushes
        for x, y, q in ((1.62, .56, .22), (1.36, .78, .28), (1.08, .92, .20), (-1.76, .26, .17)):
            at(ellipsoid(q, q * .9, q * .85, paint(c['bush'], rough=.8, coat=0)), (x, y, q * .55))
        # the bench
        w = wood('#d9a571', '#b97e49', scale=.6)
        B = Group()
        for y, z in ((-.10, .30), (.02, .30)):
            B.add(rbox(.86, .10, .035, .014, w), (0, y, z))
        for z in (.45, .58):
            B.add(rbox(.86, .03, .095, .012, w), (0, .12 + (z - .45) * .25, z), (rad(-10), 0, 0))
        for x in (-.34, .34):
            B.add(tube([(x, -.13, 0), (x, -.11, .28), (x, .10, .28), (x, .16, .64)], .020, paint('#4a5378'), smooth=False))
            B.add(tube([(x, .10, .28), (x, .13, 0)], .020, paint('#4a5378'), smooth=False))
        if cold:
            B.add(rbox(.84, .22, .06, .03, paint('#ffffff', rough=.9, coat=0)), (0, -.04, .345))
        B.put(M.Translation((.66, 1.12, 0)) @ rz(rad(-8)))
        # a lamp and a low fence at the back
        at(tube([(0, 0, 0), (0, 0, 1.52)], .026, paint('#4a5378'), smooth=False), (1.42, .96, 0))
        at(cyl(.075, .05, paint('#4a5378')), (1.42, .96, 0))
        at(ellipsoid(.115, .115, .125, paint('#fff3cf', rough=.3, emit=.35)), (1.42, .96, 1.62))
        at(cyl(.095, .05, paint('#4a5378'), bev=.02), (1.42, .96, 1.72))
        cream = paint('#fbf5ea' if not cold else '#e9d9bd')
        for i in range(13):
            a = rad(62 + 56 * i / 12)
            x, y = cos(a) * 1.93, sin(a) * 1.93 * .80
            at(rbox(.085, .035, .40, .016, cream), (x, y, .20), (0, 0, a - pi / 2))
            if i:
                b = rad(62 + 56 * (i - 1) / 12)
                x0, y0 = cos(b) * 1.93, sin(b) * 1.93 * .80
                for z in (.14, .29):
                    at(tube([(x0, y0 + .02, z), (x, y + .02, z)], .016, cream, smooth=False))
        # small things of the season on the grass
        for i in range(34):
            a, q = r.uniform(0, TAU), sqrt(r.uniform(.12, 1)) * 1.9
            x, y = cos(a) * q, sin(a) * q * .78
            if abs(y + .98 - .42 * sin((x + 1.75) / 3.5 * 3)) < .17 or any((V((x, y, 0)) - V(l)).length < .34 for l, _ in s.P.values()):
                continue
            if s.SEASONS in ('spring', 'summer') and i % 2 == 0:
                col = ('#fffaf0', '#f5b9c9', '#f0c34c')[i // 2 % 3]
                at(tube([(0, 0, 0), (0, 0, .075)], .008, paint('#4f9050'), smooth=False), (x, y, .01))
                at(ellipsoid(.036, .036, .020, paint(col), seg=16), (x, y, .092))
            elif s.SEASONS == 'autumn':
                at(ellipsoid(.055, .036, .010, paint(('#e0963a', '#d2642f', '#eab84a')[i % 3], rough=.6), seg=16), (x, y, .026), (0, rad(8), a * 3))
            elif cold and i % 3 == 0:
                at(ellipsoid(.16, .11, .05, paint('#ffffff', rough=.9, coat=0), seg=24), (x, y, .01))
        # the children and their ball
        s.f = dict(bob=Kid('bob', mouth='open'), ann=Kid('ann', eyes='happy', mouth='open'), sam=Kid('sam', mouth='open'))
        if cold:
            s.f['bob'].winter('#3f6fb0', '#d9543f')
            s.f['ann'].winter('#d95f78', '#e8a93c')
            s.f['sam'].winter('#2f8f8b', '#f0c34c')
        b = ellipsoid(.165, .165, .165, paint('#fbf5ea', rough=.3))
        for i, c_ in enumerate(('#d9543f', '#3f6fb0', '#f0b53f')):
            b.data.materials.append(paint(c_, rough=.3))
        for p in b.data.polygons:
            c0 = p.center
            k = int((math.atan2(c0.y, c0.x) / TAU + .5) * 6) % 6
            p.material_index = 0 if abs(c0.z) > .140 or k % 2 else 1 + k // 2
        s.ball = b

    def hands(s, who, t):
        """Where the ball sits in this child's hands."""
        loc, yaw = s.P[who]
        return wpt(loc, yaw, s.K, (0, -.40, .90))

    def at_ball(s, t):
        u = (t % 1) * 3
        i, u = int(u), u % 1
        a, b = s.hands(s.ORDER[i], t), s.hands(s.ORDER[(i + 1) % 3], t)
        hold = .26
        if u < hold:
            return a + V((0, 0, -.05 * sin(pi * u / hold))), i, u, hold
        v = (u - hold) / (1 - hold)
        p = a.lerp(b, v)
        p.z += .62 * 4 * v * (1 - v)
        return p, i, u, hold

    def frame(s, t):
        p, i, u, hold = s.at_ball(t)
        s.ball.matrix_world = M.LocRotScale(p, Euler((t * TAU * 2, t * TAU, .4)), V((1, 1, 1)))
        for n, who in enumerate(s.ORDER):
            loc, yaw = s.P[who]
            f = s.f[who]
            near = 0                                       # how much the hands follow the ball
            hop = 0
            if n == i:
                near = 1 if u < hold else max(0, 1 - (u - hold) / .22)
                hop = bell(u, hold * .5, hold + .30) * .10
            if n == (i + 1) % 3:
                near = max(near, win(u, .70, .96))
            if n == (i + 2) % 3:
                hop = bell(u, .25, .75) * .13             # the third one jumps for joy
            near = ease(near)
            k = s.K
            rest = {'L': V((.34, -.16, .74 + .10 * sin(t * TAU * 2 + n))), 'R': V((-.34, -.16, .74 + .10 * sin(t * TAU * 2 + n + 1.4)))}
            if n == (i + 2) % 3:
                h = bell(u, .22, .80)
                rest = {q: rest[q].lerp(V((.36 * sg, -.10, 1.62)), h) for q, sg in (('L', 1), ('R', -1))}
            q = rpt(V(loc) + V((0, 0, hop * k)), yaw, k, p)
            if q.length > 1.9:
                q = q.normalized() * 1.9
            hd = {}
            for side, sg in (('L', 1), ('R', -1)):
                hd[side] = rest[side].lerp(q + V((sg * .185, .02, -.01)), near)
            dip = -.05 * (bell(u, 0, hold) if n == i else 0) - .03 * (bell(u, .8, 1) if n == (i + 1) % 3 else 0)
            lift = {'L': (.125, -.03, ANK), 'R': (-.125, .04, ANK)}
            put(f, V(loc) + V((0, 0, hop * k)), yaw, k, hip=(0, 0, dip - .01), chest=(rad(4) * near, 0, 0), head=look(loc, yaw, k, p), hands=hd, feet=lift,
                footpitch=(rad(20) * hop * 6, rad(26) * hop * 6), elbow={'L': (.6, .3, -.7), 'R': (-.6, .3, -.7)}, swing=(rad(14) * sin(t * TAU * 3 + n), 0))


class park_spring(park):
    SEASONS = 'spring'


class park_autumn(park):
    SEASONS = 'autumn'


class park_winter(park):
    SEASONS = 'winter'


# ───────────────────────── 2 the doll's house: what is she doing? / she is watching TV ─────────────────────────
class what:
    """The house is shut. The windows glow and flicker, a shadow moves behind the curtain."""
    N, FPS, MODE, STILL = 16, 8, 'loop', 0
    cam = dict(span=4.75, target=(0, 0, 1.15), elev=13)
    box = (.20, .0, .80, .78)
    W, D0, D1, H = 1.46, -.24, 1.12, 1.86                  # half width, front, back, height of the walls
    OPEN = 0

    def build(s):
        W, D0, D1, H = s.W, s.D0, s.D1, s.H
        plate('#9cc57a')
        out, trim, paper = paint('#f0c9a6', rough=.55, coat=.1), paint('#fdf8ee'), paint('#f6e3c4', rough=.8, coat=0)
        blue = paint('#4f7fb5')
        # the shell
        at(rbox(2 * W + .16, D1 - D0 + .10, .08, .02, wood('#d9a571', '#b97e49', scale=.6)), (0, (D0 + D1) / 2, .04))
        at(rbox(2 * W, .07, H, .01, paper), (0, D1, H / 2 + .04))
        for sg in (-1, 1):
            at(rbox(.07, D1 - D0, H, .01, out), (sg * W, (D0 + D1) / 2, H / 2 + .04))
            at(rbox(.012, D1 - D0 - .1, H - .04, .004, paper), (sg * (W - .042), (D0 + D1) / 2, H / 2 + .04))
        at(rbox(2 * W + .06, D1 - D0, .05, .01, trim), (0, (D0 + D1) / 2, H + .05))
        for i in range(13):                                # striped wallpaper
            at(rbox(.045, .006, H - .06, .002, paint('#f0cfa4', rough=.8, coat=0)), (-W + .12 + i * (2 * W - .24) / 12, D1 - .038, H / 2 + .04))
        # the roof: rows of tiles; the gable walls
        rz0, rh, dep = H + .07, .54, (D1 - D0) / 2 + .20
        ym = (D0 + D1) / 2
        L = sqrt(rh * rh + dep * dep)
        pit = math.atan2(rh, dep)
        for sg in (-1, 1):
            at(rbox(2 * W + .34, L + .04, .05, .015, paint('#b5533f')), (0, ym + sg * dep / 2, rz0 + rh / 2), (-sg * pit, 0, 0))
            bm = bmesh.new()
            a = [bm.verts.new(v) for v in ((sg * (W + .02), D0, rz0 - .02), (sg * (W + .02), D1, rz0 - .02), (sg * (W + .02), ym, rz0 + rh - .03))]
            bm.faces.new(a)
            g = from_bm(bm, 'gable', out, smooth=False)
            g.modifiers.new('s', 'SOLIDIFY').thickness = .04
        cols = ('#c9614b', '#d2705a', '#bf5744')
        for j in range(6):
            n = 15
            for i in range(n + j % 2):
                u = (j + .5) / 6
                x = -W - .10 + (2 * W + .20) * (i + (0 if j % 2 else .5)) / n
                y, z = ym - dep * (1 - u) - .012, rz0 + rh * u + .035
                at(rbox(.196, L / 6 * 1.28, .030, .012, paint(cols[(i * 2 + j) % 3])), (x, y, z), (pit - rad(5), 0, 0))
        at(tube([(-W - .17, ym, rz0 + rh + .045), (W + .17, ym, rz0 + rh + .045)], .050, paint('#b5533f'), smooth=False))
        at(rbox(.26, .24, .52, .02, paint('#e0c3a0')), (.82, ym + .10, rz0 + rh + .02))
        at(rbox(.32, .30, .07, .02, paint('#b5533f')), (.82, ym + .10, rz0 + rh + .28))
        s.smoke = [ellipsoid(1, 1, 1, paint('#fbfcff', rough=.95, coat=0), seg=24) for _ in range(4)]
        for o in s.smoke:
            o['fx'] = 1
        # the two halves of the front, on hinges
        s.leaf = {}
        s.glow = bpy.data.materials.new('pane')
        m, t_, p = toy._principled('pane')
        s.pane = (m, p)
        p.inputs['Base Color'].default_value = (*hexlin('#ffdf9a'), 1)
        p.inputs['Roughness'].default_value = .25
        m['lum'] = .3
        w1 = W + .035
        for sg in (-1, 1):
            g = s.leaf[sg] = Group()                       # local x: 0 at the hinge … w1 towards the middle
            g.add(rbox(w1 - .01, .07, H, .012, out), (-sg * w1 / 2, 0, H / 2 + .04))
            g.add(rbox(w1 - .05, .012, H - .05, .004, paper), (-sg * w1 / 2, .042, H / 2 + .04))
            for i in range(7):                             # boards
                g.add(rbox(w1 - .03, .008, .010, .003, paint('#e0b18b', rough=.6, coat=0)), (-sg * w1 / 2, -.037, .22 + i * .215))
            g.add(rbox(.07, .09, H, .015, trim), (-sg * .03, -.005, H / 2 + .04))
        Lf, Rt = s.leaf[-1], s.leaf[1]
        # a big window on the left, door and a round window on the right
        cx = w1 * .52
        Lf.add(rbox(.78, .03, .74, .012, m), (cx, -.030, .98))
        s.shade = []
        for o, l in ((ellipsoid(.118, .010, .112, paint('#a5713c', rough=.9, coat=0)), (0, 0, .13)), (ellipsoid(.125, .010, .17, paint('#a5713c', rough=.9, coat=0)), (0, 0, -.16)), (rbox(.07, .012, .12, .01, paint('#a5713c', rough=.9, coat=0)), (0, 0, .02)),
                     (ellipsoid(.030, .010, .070, paint('#a5713c', rough=.9, coat=0)), (.142, 0, .060)), (ellipsoid(.030, .010, .070, paint('#a5713c', rough=.9, coat=0)), (-.142, 0, .060))):
            o['fx'] = 1
            s.shade.append((o, l))
        s.win = (cx + .07, .96)
        for dx in (-1, 1):
            Lf.add(rbox(.060, .05, .86, .015, trim), (cx + dx * .405, -.045, .98))
            cu = Lf.add(rbox(.17, .022, .70, .010, paint('#e9a0a6', rough=.9, coat=0)), (cx + dx * .30, -.052, .98))
        for z in (.58, 1.38):
            Lf.add(rbox(.87, .05, .060, .015, trim), (cx, -.045, z))
        Lf.add(rbox(.022, .03, .76, .006, trim), (cx, -.055, .98))
        Lf.add(rbox(.76, .03, .022, .006, trim), (cx, -.055, 1.04))
        Lf.add(rbox(.86, .15, .11, .02, wood('#c99057', '#a36a38', scale=.6)), (cx, -.11, .50))
        r = random.Random(5)
        for i in range(13):
            Lf.add(ellipsoid(.045, .045, .042, paint(('#d9543f', '#f3b9c8', '#f0c34c')[i % 3]), seg=16), (cx - .37 + .062 * i, -.11 + .03 * (i % 2), .60 + .02 * (i % 3)))
            Lf.add(ellipsoid(.05, .05, .04, paint('#5fa052', rough=.7, coat=0), seg=16), (cx - .36 + .061 * i, -.10, .565))
        dx = -w1 * .68
        Rt.add(rbox(.50, .05, 1.08, .02, blue), (dx, -.030, .60))
        for z in (.38, .84):
            Rt.add(rbox(.34, .03, .34, .02, paint('#6d99c9')), (dx, -.050, z))
        for d in (-1, 1):
            Rt.add(rbox(.06, .05, 1.16, .015, trim), (dx + d * .285, -.045, .62))
        Rt.add(rbox(.63, .05, .06, .015, trim), (dx, -.045, 1.20))
        Rt.add(ellipsoid(.030, .030, .030, paint('#f0c34c', rough=.2)), (dx - .18, -.075, .60))
        Rt.add(rbox(.36, .03, .36, .012, m), (-w1 * .26, -.030, 1.02))
        for d in (-1, 1):
            Rt.add(rbox(.045, .05, .45, .012, trim), (-w1 * .26 + d * .20, -.045, 1.02))
            Rt.add(rbox(.44, .05, .045, .012, trim), (-w1 * .26, -.045, 1.02 + d * .20))
        Rt.add(rbox(.02, .03, .38, .006, trim), (-w1 * .26, -.055, 1.02))
        Rt.add(rbox(.38, .03, .02, .006, trim), (-w1 * .26, -.055, 1.02))
        # the garden
        at(rbox(.62, .30, .07, .02, paint('#d9cdb8', rough=.8, coat=0)), (.42, D0 - .22, .02))
        for i in range(3):
            at(cyl(.17, .03, paint('#e9dcc2', rough=.8, coat=0), sy=.62), (.42 + .05 * i, D0 - .56 - .25 * i, -.004))
        for x, y, q in ((-1.72, .10, .22), (-1.66, .48, .28), (1.74, .22, .24), (1.66, .62, .30)):
            at(ellipsoid(q, q * .9, q * .95, paint('#6fa85a', rough=.8, coat=0)), (x, y, q * .55))
        for i in range(8):
            a = r.uniform(3.5, 5.9)
            x, y = cos(a) * 1.72, sin(a) * 1.72 * .78
            at(ellipsoid(.036, .036, .024, paint(('#fffaf0', '#f3b9c8', '#f0c34c')[i % 3]), seg=16), (x, y, .05))
        s.inside()

    def inside(s):
        pass

    def front(s, k):
        a = rad(103) * k
        y = s.D0 - .02
        for sg, g in s.leaf.items():
            g.put(M.Translation((sg * (s.W + .035), y, 0)) @ rz(sg * a))
        for o, l in s.shade:
            o.hide_render = k > 0

    def puff(s, t):
        for i, o in enumerate(s.smoke):
            u = (t + i / 4) % 1
            r = .05 + .07 * u
            r *= min(1, u / .15, (1 - u) / .25)
            o.matrix_world = M.LocRotScale(V((.82 + .08 * sin(u * 4) + .14 * u, .54, 2.80 + .30 * u)), None, V((max(r, .001),) * 3))

    def frame(s, t):
        s.front(0)
        s.puff(t)
        # the light of a television behind the curtains
        k = .5 + .5 * sin(TAU * t * 3) * cos(TAU * t * 2)
        c = [lerp(a, b, k * .75) for a, b in zip(hexlin('#ffd88a'), hexlin('#9fd3ff'))]
        p = s.pane[1]
        p.inputs['Emission Color'].default_value = (*c, 1)
        p.inputs['Emission Strength'].default_value = .55 + .35 * sin(TAU * t * 2 + 1)
        x0, z0 = -(s.W + .035) + s.win[0], s.win[1]
        m = M.Translation((x0 + .06 * sin(TAU * t), s.D0 - .070, z0 + .015 * sin(TAU * t * 2))) @ M.Rotation(rad(5) * sin(TAU * t), 4, 'Y')
        for o, l in s.shade:
            o.matrix_world = m @ M.Translation(V(l))


class tv(what):
    """The front opens: she sits on the sofa and watches TV; the homework lies finished on the desk."""
    INTRO, LOOP = 14, 24
    N, FPS, MODE, STILL = 38, 12, 'intro', 15
    box = (.0, .0, 1, .92)

    def inside(s):
        W = s.W
        # floor, rug
        at(rbox(2 * W - .1, 1.16, .03, .01, wood('#dfb27c', '#c48f58', scale=.5)), (0, .43, .085))
        at(cyl(.62, .02, paint('#7fb5b0', rough=.9, coat=0), sy=.62), (.02, .18, .10))
        at(cyl(.50, .024, paint('#f3e6cf', rough=.9, coat=0), sy=.62), (.02, .18, .10))
        # the sofa
        so, cu = paint('#4f8f9c', rough=.75, coat=0), paint('#5fa3b0', rough=.75, coat=0)
        g = Group()
        g.add(rbox(1.06, .50, .20, .06, so), (0, 0, .15))
        g.add(rbox(1.06, .17, .56, .07, so), (0, .22, .40), (rad(-8), 0, 0))
        for sg in (-1, 1):
            g.add(rbox(.17, .54, .36, .07, so), (sg * .54, 0, .22))
            g.add(rbox(.43, .42, .13, .05, cu), (sg * .225, -.03, .285))
        g.add(rbox(.27, .09, .27, .045, paint('#f0b53f', rough=.8, coat=0)), (.32, .07, .46), (rad(-16), rad(14), 0))
        s.sofa = ((.70, .46, .10), -30)
        g.put(M.Translation(V(s.sofa[0])) @ rz(rad(s.sofa[1])) @ M.Diagonal((1.15, 1.1, 1.15, 1)))
        # the television on a low cupboard, turned half to us
        g = Group()
        g.add(rbox(.86, .34, .26, .03, wood('#c99057', '#a36a38', scale=.6)), (0, 0, .15))
        for sg in (-1, 1):
            g.add(rbox(.38, .02, .18, .012, wood('#dfb27c', '#c48f58', scale=.5)), (sg * .205, -.175, .15))
        g.add(rbox(.84, .07, .54, .025, paint('#2b3050', rough=.25)), (0, 0, .58))
        m, t_, p = toy._principled('screen')
        m['lum'] = .2
        p.inputs['Base Color'].default_value = (.02, .03, .05, 1)
        s.scr = p
        g.add(rbox(.77, .012, .47, .004, m), (0, -.036, .58))
        s.tvm = M.Translation((-.93, .36, .10)) @ rz(rad(40)) @ M.Diagonal((1.12, 1.12, 1.12, 1))
        g.put(s.tvm)
        # the film: a boat on the waves under the sun
        e = lambda c, k=1.0: paint(c, rough=.6, coat=0, emit=k)
        s.film = dict(sun=ellipsoid(.075, .006, .075, e('#ffd34d'), seg=32), hull=ellipsoid(.10, .007, .045, e('#e0523c'), seg=32), sail=ellipsoid(.050, .007, .085, e('#ffffff'), seg=3 * 8))
        s.waves = [ellipsoid(.085, .008, .05, e(('#3f8fd0', '#57a5df')[i % 2]), seg=24) for i in range(7)]
        # the desk: the homework is done
        d = Group()
        w = wood('#d9a571', '#b97e49', scale=.6)
        d.add(rbox(.74, .36, .04, .014, w), (0, 0, .50))
        for x in (-.32, .32):
            for y in (-.13, .13):
                d.add(rbox(.045, .045, .48, .012, w), (x, y, .24))
        d.add(rbox(.24, .18, .022, .008, paint('#d9543f')), (-.15, -.05, .535), (0, 0, rad(8)))
        d.add(rbox(.20, .15, .024, .008, paint('#4f7fb5')), (-.16, -.04, .56), (0, 0, rad(-6)))
        d.add(rbox(.235, .012, .30, .006, paint('#fffdf6', rough=.7, coat=0)), (.16, .10, .68), (rad(-14), 0, 0))
        for i in range(5):
            d.add(rbox(.17, .006, .010, .002, paint('#9fb3d4')), (.16, .088 + .0 * i, .595 + .033 * i), (rad(-14), 0, 0))
        d.add(tube([(.10, .065, .745), (.145, .070, .700), (.235, .092, .815)], .015, paint('#2f9a5f'), smooth=False))
        d.add(cyl(.045, .09, paint('#f0b53f')), (-.30, .09, .52))
        for i, c in enumerate(('#d9543f', '#2f8f8b', '#5b74b4')):
            d.add(tube([(0, 0, 0), (.012 * (i - 1), .01, .15)], .009, paint(c), smooth=False), (-.30 + .018 * (i - 1), .09, .56))
        d.put(M.Translation((-.16, .88, .09)) @ M.Diagonal((1.1, 1.1, 1.1, 1)))
        # a window with the evening in it, a picture, a lamp
        at(rbox(.56, .02, .48, .01, paint('#6f8fc4', rough=.4, emit=.35)), (-.12, 1.075, 1.42))
        for x in (-.40, .16):
            at(rbox(.045, .04, .56, .01, paint('#fdf8ee')), (x, 1.06, 1.42))
        for z in (1.16, 1.68):
            at(rbox(.62, .04, .045, .01, paint('#fdf8ee')), (-.12, 1.06, z))
        at(rbox(.02, .03, .50, .005, paint('#fdf8ee')), (-.12, 1.06, 1.42))
        at(ellipsoid(.055, .008, .055, paint('#fff3c4', emit=.8)), (.03, 1.059, 1.56))
        at(rbox(.36, .03, .30, .012, wood('#c99057', '#a36a38', scale=.6)), (.82, 1.06, 1.45))
        at(rbox(.29, .034, .23, .006, paint('#bfe0e6')), (.82, 1.058, 1.45))
        at(ellipsoid(.10, .02, .06, paint('#6fa85a')), (.78, 1.045, 1.38))
        at(ellipsoid(.035, .02, .035, paint('#f0b53f')), (.90, 1.045, 1.51))
        area('room', (.1, .1, 1.80), (.1, .3, 0), .9, 18, (1, .86, .66))
        s.tvl = area('tvl', s.tvm @ V((0, -.16, .60)), s.tvm @ V((0, -1, .55)), .45, 9, (.6, .8, 1))
        # the girl with a bowl of popcorn
        s.f = Kid('girl', eyes='happy', mouth='open')
        s.bowl = Group()
        s.bowl.add(lathe([(0, 0), (.07, 0), (.085, .01), (.135, .10), (.140, .115), (.128, .112), (.08, .03), (0, .03)], paint('#d9543f')))
        rr = random.Random(2)
        for i in range(26):
            a, q = rr.uniform(0, TAU), sqrt(rr.random()) * .105
            s.bowl.add(ellipsoid(.026, .024, .022, paint('#fff3cf', rough=.8, coat=0), seg=12), (cos(a) * q, sin(a) * q, .105 + .035 * (1 - (q / .105) ** 2) * rr.uniform(.6, 1.2)))

    def frame(s, t):
        f = round(t * (s.N - 1))
        k = ease(f / (s.INTRO - 1)) if f < s.INTRO else 1
        u = ((f - s.INTRO) % s.LOOP) / s.LOOP
        k += .045 * sin(pi * max(0, min(1, (f / (s.INTRO - 1) - .75) / .25))) if f < s.INTRO else 0
        s.front(k)
        s.puff(u)
        s.pane[1].inputs['Emission Color'].default_value = (*hexlin('#ffd88a'), 1)
        s.pane[1].inputs['Emission Strength'].default_value = .5
        # the film
        sky = [lerp(a, b, .5 + .5 * sin(TAU * u)) for a, b in zip(hexlin('#8fd0f0'), hexlin('#b9e3f5'))]
        s.scr.inputs['Emission Color'].default_value = (*sky, 1)
        s.scr.inputs['Emission Strength'].default_value = .85
        s.tvl.data.energy = 9 + 4 * sin(TAU * u * 3)
        s.tvl.data.color = (.62 + .2 * sin(TAU * u * 2), .82, 1)
        q = lambda x, z, d=-.046: s.tvm @ M.Translation((x, d, z))
        s.film['sun'].matrix_world = q(.24, .72)
        b = .018 * sin(TAU * u * 2)
        tilt = M.Rotation(rad(8) * sin(TAU * u * 2 + 1), 4, 'Y')
        bx = -.05 + .09 * sin(TAU * u)
        s.film['hull'].matrix_world = q(bx, .50 + b, -.050) @ tilt
        s.film['sail'].matrix_world = q(bx, .50 + b, -.049) @ tilt @ M.Translation((.012, 0, .105))
        for i, o in enumerate(s.waves):
            o.matrix_world = q(-.285 + .095 * i + .012 * sin(TAU * u + i), .405 + .014 * sin(TAU * u * 2 + i * 2), -.052) @ M.Diagonal((.9 if i in (0, 6) else 1, 1, 1, 1))
        # she eats popcorn and laughs
        kk = .84
        loc, yaw = s.sofa
        loc = V(loc) + rz(rad(yaw)) @ V((-.20, -.14, 0))
        h = bell(u, .05, .55)
        gig = .5 + .5 * sin(TAU * u * 4) if u > .58 else .5
        bow = V((.02, -.25, .80))
        r_ = V((-.16, -.26, .94)).lerp(V((-.05, -.40, 1.215)), h)
        scr = s.tvm @ V((.55, -.9, .6))
        sway = .05 * sin(TAU * u * 2)
        put(s.f, loc, yaw, kk, hip=(0, .08, -.095), chest=(rad(-4) + .03 * gig, 0, 0), head=tuple(V(look(loc, yaw, kk, scr, 1.4)) + V((-.05 + .05 * gig, .03 * sin(TAU * u), 0))),
            hands={'L': bow + V((.15, .03, .05)), 'R': r_}, feet={'L': (.13, -.33 - sway, .285 + sway * .3), 'R': (-.13, -.33 + sway, .285 - sway * .3)}, elbow={'L': (.8, .2, -.6), 'R': (-.8, .1, -.6)},
            footpitch=(rad(-10) + sway * 2, rad(-10) - sway * 2), swing=(rad(5) * sin(TAU * u * 2), 0))
        s.bowl.put(M.Translation(wpt(loc, yaw, kk, bow)) @ rz(rad(yaw)) @ M.Diagonal((.95, .95, .95, 1)))


# ───────────────────────── 3 the supermarket: where did they go / did you go with them ─────────────────────────
def stride(p, k=1.0, lift=1.25, x=.10):
    """Legs of a grown-up in the child's walking rhythm."""
    f, pit = legs(WALK, p, x=x)
    return {n: (a, b * 1.42 * k, ANK + (c - ANK) * lift * k) for n, (a, b, c) in f.items()}, [q * k for q in pit]


STEP = .84 * 1.42                                          # body lengths walked in one cycle


class went:
    """Two grown-ups walk with a trolley to the doors of the supermarket, and the doors open."""
    N, FPS, MODE, STILL = 32, 13, 'replay', 10
    cam = dict(span=4.75, target=(0, 0, 1.08), elev=15)
    box = (.0, .12, .86, .92)
    K = .70
    KID = False

    def build(s):
        plate('#cfd3da')
        pave = paint('#dfe2e8', rough=.7, coat=0)
        for i in range(7):
            for j in range(3):
                x, y = -1.50 + .50 * i + .25 * (j % 2), -1.15 + .40 * j
                if (x / 1.85) ** 2 + (y / 1.45) ** 2 < .93:
                    at(rbox(.46, .36, .02, .01, pave), (x, y, .012))
        X0, X1, Y, H = -.76, 1.74, .42, 1.72
        cx, w = (X0 + X1) / 2, X1 - X0
        out, trim, dark = paint('#f4ead8', rough=.5, coat=.1), paint('#3f8f76'), paint('#3a4468', rough=.3)
        D = .78
        at(rbox(w, .06, H, .02, out), (cx, Y + D, H / 2))
        for x in (X0, X1):
            at(rbox(.09, D + .06, H, .02, out), (x, Y + D / 2, H / 2))
        at(rbox(w + .14, D + .18, .10, .03, trim), (cx, Y + D / 2, H + .03))
        at(rbox(w, .09, .46, .02, out), (cx, Y, H - .23))
        at(rbox(w - .1, D, .03, .01, paint('#e9dcc2')), (cx, Y + D / 2, .03))
        s.in_ = area('shop', (cx, Y + .30, H - .30), (cx, Y + .5, 0), 1.0, 20, (1, .95, .84))
        # the shelves inside, full of bright boxes, tins and fruit
        r = random.Random(7)
        col = ('#d9543f', '#f0b53f', '#4f7fb5', '#5fa052', '#e88aa0', '#8a76c4', '#f7ead2', '#2f8f8b')
        for z in (.34, .72, 1.08):
            at(rbox(w - .16, .24, .03, .008, wood('#d9a571', '#b97e49', scale=.6)), (cx, Y + .60, z))
            x = X0 + .14
            while x < X1 - .12:
                q = r.random()
                c = paint(col[r.randrange(8)], rough=.45)
                if q < .45:
                    a, h = r.uniform(.07, .10), r.uniform(.13, .22)
                    at(rbox(a, .10, h, .010, c), (x + a / 2, Y + .54, z + .015 + h / 2))
                elif q < .78:
                    a, h = .08, r.uniform(.10, .16)
                    at(cyl(.038, h, c, bev=.008, seg=24), (x + a / 2, Y + .54, z + .015))
                else:
                    a = .10
                    at(ellipsoid(.047, .047, .047, c, seg=20), (x + a / 2, Y + .54, z + .062))
                x += a + .018
        # windows and posts
        at(rbox(.40, .07, H - .44, .01, out), (X0 + .20, Y, (H - .44) / 2))
        at(rbox(.40, .09, .05, .012, trim), (X0 + .20, Y - .01, .05))
        for x in (X0, -.36, .52, X1):
            at(rbox(.085, .09, H - .44, .02, trim), (x, Y - .002, (H - .44) / 2))
        for a, b in ((.52, X1),):
            at(rbox(b - a, .10, .26, .02, out), ((a + b) / 2, Y, .13))
            at(rbox(b - a, .05, .045, .012, trim), ((a + b) / 2, Y - .04, .27))
            at(rbox(.04, .05, H - .70, .01, trim), ((a + b) / 2, Y - .01, .76))
        # sliding doors: frames with a pale glass
        glass, t_, p = toy._principled('glass')
        p.inputs['Base Color'].default_value = (*hexlin('#cfe9f2'), 1)
        p.inputs['Alpha'].default_value = .22
        p.inputs['Roughness'].default_value = .05
        glass['lum'] = .5
        at(rbox(X1 - .52 - .08, .012, H - .74, .004, glass), ((X1 + .52) / 2, Y - .005, .78))
        s.door = []
        for sg in (-1, 1):
            g = Group()
            dw, dh = .44, 1.22
            g.add(rbox(dw, .014, dh, .004, glass), (0, 0, dh / 2 + .03))
            for x in (-dw / 2 + .02, dw / 2 - .02):
                g.add(rbox(.045, .04, dh, .010, trim), (x, 0, dh / 2 + .03))
            for z in (.05, dh + .01):
                g.add(rbox(dw, .04, .045, .010, trim), (0, 0, z))
            g.add(rbox(.02, .05, .30, .008, paint('#f0b53f')), (-sg * (dw / 2 - .075), -.02, .66))
            s.door.append((g, sg))
        s.dx, s.dy = .08, Y - .065
        # the awning
        n = 12
        for i in range(n):
            x = X0 - .05 + (w + .10) * (i + .5) / n
            c = paint('#3f8f76' if i % 2 else '#fdf8ee', rough=.6, coat=.1)
            at(rbox((w + .10) / n + .002, .46, .035, .008, c), (x, Y - .215, H - .345), (rad(27), 0, 0))
            at(cyl((w + .10) / n / 2, .035, c, bev=.008, seg=32), (x, Y - .44, H - .445), (pi / 2, 0, 0))
        # the sign
        at(rbox(2.12, .09, .38, .05, paint('#d9543f')), (cx, Y - .10, H + .30))
        at(rbox(2.04, .09, .30, .04, paint('#e2644f')), (cx, Y - .105, H + .30))
        at(text3d('SUPERMARKET', .252, .03, paint('#fffaf0'), bevel=.004, path=FONT7), (cx, Y - .165, H + .215), (pi / 2, 0, 0))
        for x in (cx - .8, cx + .8):
            at(tube([(x, Y + .10, H + .08), (x, Y - .02, H + .30)], .022, dark, smooth=False))
        # a round tree in a tub and a lamp
        for x, y in ((1.60, -.05),):
            at(lathe([(0, 0), (.12, 0), (.155, .20), (.165, .21), (.165, .25), (.14, .25), (0, .24)], paint('#c9784f', rough=.6)), (x, y, .01))
            at(tube([(0, 0, .2), (0, 0, .50)], .022, wood('#a9774b', '#7f5433', scale=.8), smooth=False), (x, y, 0))
            at(ellipsoid(.21, .21, .21, paint('#5fa052', rough=.8, coat=0)), (x, y, .66))
        T = V((-1.50, .78, 0))
        bark = wood('#a9774b', '#7f5433', scale=.8)
        at(tube([(0, 0, -.02), (.02, 0, .40), (0, 0, .90)], .075, bark, radii=[1.3, 1, .8]), T)
        for i, (x, y, z, q) in enumerate(((0, 0, 1.36, .36), (-.24, .03, 1.12, .27), (.25, 0, 1.10, .27), (.02, -.14, 1.06, .27))):
            at(ellipsoid(q, q * .92, q * .9, paint(('#5fa052', '#78b45f')[i % 2], rough=.75, coat=0)), T + V((x, y, z)))
        # the two who go there, and their trolley
        s.a = Adult('dad', mouth='smile')
        s.b = Adult('mum', mouth='smile')
        g = s.tr = Group()
        met, red = paint('#aab4c6', rough=.25), paint('#d9543f')
        for i in range(8):                                 # a wire basket; front towards -Y
            z = .46 + .038 * i
            a, b0, b1 = .17 + .006 * i, -.30 - .010 * i, .24
            g.add(tube([(-a, b0, z), (a, b0, z), (a, b1, z), (-a, b1, z)], .007 if 0 < i < 7 else .013, met, cyclic=True, smooth=False))
        for i in range(9):
            y = -.30 + .54 * i / 8
            for sg in (-1, 1):
                g.add(tube([(sg * .17, y, .46), (sg * .212, y, .73)], .006, met, smooth=False))
        for i in range(6):
            x = -.17 + .34 * i / 5
            g.add(tube([(x * 1.24, -.37, .73), (x, -.30, .46), (x, .24, .46), (x * 1.2, .24, .73)], .006, met, smooth=False))
        for sg in (-1, 1):
            g.add(tube([(sg * .17, .24, .72), (sg * .17, .22, .16), (sg * .16, -.28, .13)], .015, met, smooth=False))
            g.add(tube([(sg * .20, .22, .72), (sg * .19, .36, .84)], .014, met, smooth=False))
            for y in (-.28, .22):
                g.add(cyl(.050, .035, paint('#3a4468', rough=.4), bev=.01, seg=24), (sg * .17 - .0175, y, .052), (0, pi / 2, 0))
        g.add(capsule(.021, .021, .40, red), (-.20, .36, .84), (0, pi / 2, 0))
        # a shopping bag for her
        g = s.bag = Group()
        g.add(rbox(.24, .11, .26, .03, paint('#f0b53f', rough=.8, coat=0)), (0, 0, -.25))
        g.add(tube([(-.07, 0, -.13), (-.06, 0, -.02), (.06, 0, -.02), (.07, 0, -.13)], .012, paint('#c98a1e', rough=.8, coat=0)))
        if s.KID:
            s.kid()

    def kid(s):
        pass

    def couple(s, t):
        """t: 0 far left … 1 at the doors"""
        k = s.K
        go_ = ease(min(1, t / .80)) * .45 + min(1, t / .80) * .55
        dist = 1.32
        cyc_ = dist / (STEP * k)
        on = 1 - win(t, .72, .84)
        p = go_ * cyc_
        yaw = lerp(72, 46, win(t, .55, .85))
        A = V((-1.20 + dist * go_, -.34 + .10 * go_, .022))
        bob = .020 * sin(2 * TAU * p - 1.2) * on
        sw = cos(TAU * p) * on
        f, pit = stride(p, .15 + .85 * on)
        if on < 1:
            f = {n: tuple(V(v).lerp(V(((.115 if n == 'L' else -.115), 0, ANK)), 1 - on)) for n, v in f.items()}
        glance = bell(t, .30, .62)
        put(s.a, A, yaw, k, hip=(0, 0, -.030 + bob), hiprot=(rad(1), 0, rad(6) * sw), chest=(rad(6) * on + rad(2), 0, rad(-4) * sw), head=(rad(-3), 0, rad(-20) - rad(6) * (1 - on)),
            feet=f, footpitch=[q * on for q in pit], hands={'L': (.16, -.47, .985), 'R': (-.16, -.47, .985)}, elbow={'L': (.8, .6, -.6), 'R': (-.8, .6, -.6)})
        s.tr.put(M.Translation(A) @ rz(rad(yaw)) @ M.Diagonal((k, k, k, 1)) @ M.Translation((0, -.83, 0)) @ M.Diagonal((1.15, 1.15, 1.17, 1)))
        # she walks nearer to us and waves the way
        p2 = p * 1.25 + .32
        f2, pit2 = stride(p2, .12 + .50 * on, x=.085)
        if on < 1:
            f2 = {n: tuple(V(v).lerp(V(((.10 if n == 'L' else -.10), 0, ANK)), 1 - on)) for n, v in f2.items()}
        sw2 = cos(TAU * p2) * on
        up = win(t, .74, .90)
        B = V((-1.56 + (dist - .30) * go_, -.84 + .14 * go_, .022))
        yb = lerp(70, 34, win(t, .55, .88))
        wave = .07 * sin(t * 42) * up
        R = V((-.34, -.02 - .22 * sw2, .80)).lerp(V((-.46 + wave, -.14, 1.66)), up)
        put(s.b, B, yb, k, hip=(0, 0, -.030 + .016 * sin(2 * TAU * p2 - 1.2) * on), hiprot=(rad(1), 0, rad(6) * sw2), chest=(rad(2), 0, rad(-9) * sw2), head=(rad(-3) - .03 * glance, rad(3) * glance, rad(-22) - rad(10) * glance),
            feet=f2, footpitch=[q * on * .8 for q in pit2], hands={'L': (.36, -.05 + .16 * sw2, .80), 'R': tuple(R)}, elbow={'L': (.5, .8, -.4), 'R': (-.7, .5, -.5)})
        h = s.b.m['handL'].translation
        s.bag.put(M.Translation(h) @ rz(rad(yb + 90)) @ M.Rotation(rad(6) * sw2, 4, 'X') @ M.Diagonal((.95, .95, .95, 1)))

    def doors(s, k):
        for g, sg in s.door:
            g.put(M.Translation((s.dx + sg * (.22 + .40 * k), s.dy, .02)))

    def frame(s, t):
        s.couple(t)
        s.doors(win(t, .62, .86))


class you(went):
    """Did you go with them? A child stands there and only shrugs: the book does not tell."""
    N, FPS, MODE, STILL = 20, 9, 'loop', 0
    box = (.02, .28, .46, .98)
    KID = True

    def kid(s):
        s.c = Kid('girl', mouth='small', hair='#d99a3d', top='#4f7fb5', bottom='#e8a93c', shoe='#d9543f')
        s.q = [question(.44, '#e8a93c'), question(.26, '#d9543f')]
        for o in s.q:
            o['fx'] = 1

    def couple(s, t):
        super().couple(1)
        for f in (s.a, s.b):                               # they have gone ahead to the doors
            S = M.Translation((.54, .26, 0)) if f is s.a else M.Translation((.66, .12, 0))
            for o in f.every():
                o.matrix_world = S @ o.matrix_world
        for o, l in s.tr.items:
            o.matrix_world = M.Translation((.54, .26, 0)) @ o.matrix_world
        for o, l in s.bag.items:
            o.matrix_world = M.Translation((.66, .12, 0)) @ o.matrix_world

    def frame(s, t):
        s.couple(1)
        s.doors(1)
        loc, k = V((-1.02, -.62, .02)), .80
        sh = bell(t, .10, .62)
        a = lerp(.28, -.34, .5 + .5 * sin(TAU * t))
        put(s.c, loc, 8, k, hip=(0, 0, -.012 - .010 * sh), chest=(0, rad(3) * sin(TAU * t), 0), head=(rad(-4) * sh, rad(9) * sin(TAU * t), a),
            hands={'L': tuple(V((.33, -.08, .68)).lerp(V((.47, -.20, 1.02)), sh)), 'R': tuple(V((-.33, -.08, .68)).lerp(V((-.47, -.20, 1.02)), sh))},
            elbow={'L': (.7, .6, -.7), 'R': (-.7, .6, -.7)}, palm={'L': (.1, -.5, 1), 'R': (-.1, -.5, 1)}, swing=(0, rad(8) * sin(TAU * t)))
        for i, o in enumerate(s.q):
            o.matrix_world = M.LocRotScale(V(((-.98, -1.36)[i], -.62, (1.72, 1.56)[i] + .035 * sin(TAU * t + i * 1.6))), Euler((pi / 2, rad(7) * sin(TAU * t + i), rad(10) * sin(TAU * t))), V((1, 1, 1)))


# ───────────────────────── 4 Tim: he isn't working / he lost his job / is he looking for a job? ─────────────────────────
class home:
    """Tim at home on a working day: an armchair, a cup of tea, and nothing to do."""
    N, FPS, MODE, STILL = 26, 10, 'loop', 0
    cam = dict(span=4.4, target=(0, 0, 1.00), elev=15)
    box = (.28, .18, .76, .92)
    PAPER = False

    def build(s):
        plate('#dcb487')
        # boards, rug
        fl = [paint(c, rough=.5, coat=.15) for c in ('#dfb887', '#d6ab78')]
        for i in range(11):
            y = -1.35 + .27 * i
            half = 1.99 * sqrt(max(0, 1 - ((abs(y) + .14) / 1.60) ** 2))
            if half > .3:
                at(rbox(2 * half, .262, .016, .004, fl[i % 2]), (0, y, .016))
        at(cyl(1.02, .022, paint('#4f8f9c', rough=.95, coat=0), sy=.64, seg=96), (.10, -.28, .022))
        at(cyl(.90, .026, paint('#f3e6cf', rough=.95, coat=0), sy=.64, seg=96), (.10, -.28, .022))
        at(cyl(.80, .030, paint('#6aa7b3', rough=.95, coat=0), sy=.64, seg=96), (.10, -.28, .022))
        # the wall
        wall, trim = paint('#f2d9c0', rough=.85, coat=0), paint('#fdf8ee')
        at(rbox(3.0, .09, 1.98, .02, wall), (0, 1.02, .99))
        at(rbox(3.02, .05, .13, .015, trim), (0, .965, .075))
        at(rbox(3.06, .14, .07, .02, trim), (0, 1.02, 2.0))
        # the window: a bright working day outside
        X, Z = -.82, 1.24
        at(rbox(.84, .02, .86, .01, paint('#a9d8ee', rough=.4, emit=.35)), (X, .970, Z))
        at(rbox(.84, .024, .20, .01, paint('#9cc57a', rough=.8, coat=0, emit=.1)), (X, .968, Z - .33))
        for x, h, c in ((-.28, .34, '#e6c3a2'), (-.10, .48, '#cfd6e6'), (.12, .30, '#e9a98e'), (.28, .42, '#dcd0bd')):
            at(rbox(.17, .026, h, .006, paint(c, rough=.8, coat=0, emit=.08)), (X + x, .966, Z - .30 + h / 2))
        at(ellipsoid(.06, .01, .06, paint('#ffd34d', emit=.8), seg=24), (X + .26, .955, Z + .28))
        for dx in (-.44, 0, .44):
            at(rbox(.055 if dx else .035, .05, .94, .012, trim), (X + dx, .950, Z))
        for dz in (-.45, .45):
            at(rbox(.96, .05, .055, .012, trim), (X, .950, Z + dz))
        at(rbox(1.06, .15, .045, .012, trim), (X, .92, Z - .49))
        for dx in (-1, 1):
            at(tube([(X + dx * .52, .90, Z + .50), (X + dx * .50, .88, Z + .05), (X + dx * .58, .90, Z - .44)], .085, paint('#e9a15f', rough=.9, coat=0), radii=[1, .8, 1.15]))
        at(tube([(X - .68, .90, Z + .54), (X + .68, .90, Z + .54)], .018, wood('#a9774b', '#7f5433', scale=.8), smooth=False))
        # a picture, a shelf with books
        at(rbox(.62, .17, .035, .010, wood('#c99057', '#a36a38', scale=.6)), (1.06, .90, 1.50))
        for i, (h, c) in enumerate(((.24, '#d9543f'), (.20, '#4f7fb5'), (.26, '#f0b53f'), (.22, '#2f8f8b'), (.19, '#8a76c4'), (.25, '#e88aa0'))):
            at(rbox(.052, .13, h, .008, paint(c)), (.82 + .060 * i, .90, 1.518 + h / 2), (0, rad(0 if i < 5 else 12), 0))
        at(lathe([(0, 0), (.045, 0), (.06, .04), (.05, .10), (.055, .11), (0, .11)], paint('#fdf8ee')), (1.27, .90, 1.518))
        for a in range(5):
            at(ellipsoid(.030, .012, .075, paint('#5fa052', rough=.7, coat=0), seg=16), (1.27 + .045 * cos(a * 1.25), .90 + .03 * sin(a * 1.25), 1.69), (0, rad(28 * cos(a * 1.25)), 0))
        # the armchair
        so, cu = paint('#c96a4c', rough=.75, coat=0), paint('#d98263', rough=.75, coat=0)
        g = Group()
        g.add(rbox(.98, .60, .17, .07, so), (0, .05, .165))
        g.add(rbox(.94, .22, .98, .10, so), (0, .32, .62), (rad(-9), 0, 0))
        for sg in (-1, 1):
            g.add(rbox(.21, .64, .42, .09, so), (sg * .46, .03, .30))
            g.add(cyl(.032, .13, wood('#8a5a34', '#6b4326')), (sg * .36, -.18, 0))
        g.add(rbox(.70, .50, .15, .06, cu), (0, -.01, .27))
        s.ch = ((.16, .20, .03), 6)
        g.put(M.Translation(V(s.ch[0])) @ rz(rad(s.ch[1])))
        # a floor lamp, a little table, a plant
        at(cyl(.15, .03, paint('#4a5378')), (1.28, .52, .02))
        at(tube([(0, 0, 0), (0, 0, 1.42)], .018, paint('#4a5378'), smooth=False), (1.28, .52, .03))
        at(lathe([(.20, 0), (.205, .005), (.13, .26), (.125, .255)], paint('#f0c86a', rough=.8, coat=0, emit=.25)), (1.28, .52, 1.36))
        w = wood('#d9a571', '#b97e49', scale=.6)
        at(cyl(.27, .035, w), (1.04, -.22, .44))
        for a in range(3):
            at(tube([(cos(a * 2.09) * .10, sin(a * 2.09) * .10, .45), (cos(a * 2.09) * .20, sin(a * 2.09) * .20, 0)], .018, w, smooth=False), (1.04, -.22, .02))
        lap = Group()                                       # the laptop stays shut
        lap.add(rbox(.30, .21, .018, .008, paint('#9aa6bd', rough=.25)), (0, 0, .010))
        lap.add(rbox(.30, .21, .012, .006, paint('#b9c3d6', rough=.25)), (0, 0, .027))
        lap.put(M.Translation((1.02, -.20, .475)) @ rz(rad(14)))
        at(lathe([(0, 0), (.10, 0), (.14, .22), (.15, .24), (.13, .24), (0, .22)], paint('#4f7fb5')), (-1.46, .30, .02))
        for i in range(7):
            a = i * .9
            at(tube([(0, 0, .2), (cos(a) * .10, sin(a) * .07, .48), (cos(a) * .24, sin(a) * .16, .58 + .10 * (i % 3))], .040, paint('#4f9a55', rough=.6), radii=[.5, 1.1, .2]), (-1.46, .30, .02))
        # his bag stands by the wall
        b = Group()
        b.add(rbox(.44, .12, .30, .035, wood('#8a5a34', '#6b4326')), (0, 0, .16))
        b.add(rbox(.10, .13, .06, .012, paint('#f0c34c', rough=.25)), (0, -.008, .20))
        b.add(tube([(-.08, 0, .30), (-.07, 0, .38), (.07, 0, .38), (.08, 0, .30)], .014, wood('#6b4326', '#55331d')))
        b.put(M.Translation((-.98, .66, .02)) @ rz(rad(12)))
        s.f = Adult('tim', eyes='open', mouth='small' if not s.PAPER else 'smile', shoe='#d98b4f')
        s.things()

    def things(s):
        g = s.mug = Group()
        g.add(lathe([(0, 0), (.050, 0), (.056, .01), (.058, .12), (.050, .122), (.048, .02), (0, .02)], paint('#fdf8ee')), (0, 0, -.06))
        g.add(tube([(.055, 0, .035), (.10, 0, .025), (.10, 0, -.025), (.055, 0, -.035)], .012, paint('#fdf8ee')))
        g.add(cyl(.0595, .03, paint('#4f7fb5'), bev=.004), (0, 0, -.02))

    def seat(s, **p):
        loc, yaw = s.ch
        loc = V(loc) + rz(rad(yaw)) @ V((0, -.11, 0))
        put(s.f, loc, yaw, .78, **p)
        return loc, yaw

    def frame(s, t):
        br = .5 - .5 * cos(TAU * t)
        sip = bell(t, .08, .46)                             # a sip of tea
        away = bell(t, .48, .98)                            # a long look at the window
        tap = .05 * abs(sin(TAU * t * 4)) * (1 if .5 < t < .95 else 0)
        cup = V((-.17, -.36, 1.12)).lerp(V((-.07, -.37, 1.56)), sip)
        loc, yaw = s.seat(hip=(0, .10, -.335 - .01 * br), hiprot=(rad(-6), 0, 0), chest=(rad(2) + rad(3) * br, rad(3), 0),
                          head=(rad(6) - rad(14) * sip, rad(-5) * away, rad(-34) * away),
                          hands={'L': (.56, -.17, .715), 'R': tuple(cup)}, elbow={'L': (1, .5, -.1), 'R': (-1, .1, -.5)},
                          feet={'L': (.18, -.46, ANK + .02), 'R': (-.18, -.38, ANK + .02 + tap)}, footpitch=(0, -tap * 5))
        h = s.f.m['handR']
        s.mug.put(M.Translation(wpt(loc, yaw, .78, cup + V((.045, -.075, .02)))) @ rz(rad(yaw + 180)) @ M.Rotation(rad(-32) * sip, 4, 'X'))


class looking(home):
    """Is he looking for a job? He reads the page of jobs in a newspaper."""
    N, FPS, MODE, STILL = 24, 9, 'loop', 0
    box = (.24, .10, .80, .92)
    PAPER = True

    def things(s):
        pap, ink_, red = paint('#fbf7ec', rough=.85, coat=0), paint('#7d86a3', rough=.9, coat=0), paint('#d9372a', rough=.6)
        s.pg = {}
        for sg in (-1, 1):
            g = s.pg[sg] = Group()                          # a page from the fold outwards; its front looks to -Y
            g.add(rbox(.40, .010, .62, .004, pap), (sg * .20, 0, 0))
            if sg < 0:
                g.add(text3d('JOBS', .150, .004, paint('#2b3f78', rough=.6), bevel=.0015, path=FONT7), (-.20, -.008, .175), (pi / 2, 0, 0))
                cells = [(-.295, .06), (-.105, .06), (-.295, -.12), (-.105, -.12)]
            else:
                cells = [(.295, .20), (.105, .20), (.295, .02), (.105, .02), (.295, -.16), (.105, -.16)]
            for i, (x, z) in enumerate(cells):
                for j in range(4):
                    g.add(rbox(.15 if j < 3 else .09, .003, .016, .001, ink_), (x - (0 if j < 3 else .03), -.006, z + .045 - .034 * j))
                if (sg, i) in ((-1, 1), (1, 2)):            # two advertisements have a red ring
                    g.add(tube([(x + cos(a) * .100, -.010, z + sin(a) * .088) for a in [k * TAU / 20 for k in range(20)]], .0085, red, cyclic=True))
        s.q = [question(.40, '#3f6fa8'), question(.22, '#e8a93c')]
        for o in s.q:
            o['fx'] = 1

    def frame(s, t):
        rd = sin(TAU * t * 2)                                # the eyes go along the lines
        nod = bell(t, .60, .90)
        c = V((0, -.50, 1.06 + .012 * sin(TAU * t)))
        fold = rad(16 + 4 * sin(TAU * t))
        loc, yaw = s.seat(hip=(0, .10, -.335), hiprot=(rad(-4), 0, 0), chest=(rad(7), 0, 0), head=(rad(1) + rad(6) * nod, rad(4) * sin(TAU * t), rad(13) * rd),
                          hands={'L': tuple(c + V((.375, .10, -.13))), 'R': tuple(c + V((-.375, .10, -.13)))}, elbow={'L': (1, .2, -.7), 'R': (-1, .2, -.7)},
                          feet={'L': (.18, -.46, ANK + .02), 'R': (-.18, -.38, ANK + .02)})
        m = M.Translation(wpt(loc, yaw, .78, c)) @ rz(rad(yaw)) @ M.Rotation(rad(-10), 4, 'X') @ M.Diagonal((.84, .84, .84, 1))
        for sg, g in s.pg.items():
            g.put(m @ rz(-sg * fold * -1))
        for i, o in enumerate(s.q):
            o.matrix_world = M.LocRotScale(V(((.50, .18)[i], -.05, (1.70, 1.86)[i] + .030 * sin(TAU * t + i * 1.6))), Euler((pi / 2, rad(7) * sin(TAU * t + i), rad(9) * sin(TAU * t))), V((1, 1, 1)))


class lost:
    """Last month: Tim comes out of the office with his things in a box."""
    N, FPS, MODE, STILL = 34, 13, 'replay', 20
    cam = dict(span=4.6, target=(0, 0, 1.12), elev=15)
    box = (.10, .18, .94, .94)
    K = .74

    def build(s):
        plate('#c9ced8')
        pave = paint('#dce0e8', rough=.7, coat=0)
        for i in range(7):
            for j in range(4):
                x, y = -1.50 + .50 * i + .25 * (j % 2), -1.22 + .38 * j
                if (x / 1.82) ** 2 + (y / 1.45) ** 2 < .93:
                    at(rbox(.46, .34, .02, .01, pave), (x, y, .012))
        wall, trim, blue = paint('#9fb4cf', rough=.55, coat=.1), paint('#f7f3ea'), paint('#3f5f94')
        Y, X0, X1, H = .62, -1.02, 1.62, 2.16
        cx, w = (X0 + X1) / 2, X1 - X0
        s.door_x = .78
        dw, dh = .72, 1.52
        a, b = s.door_x - dw / 2, s.door_x + dw / 2
        at(rbox(a - X0, .50, H, .03, wall), ((X0 + a) / 2, Y + .25, H / 2))
        at(rbox(X1 - b, .50, H, .03, wall), ((X1 + b) / 2, Y + .25, H / 2))
        at(rbox(dw + .04, .50, H - dh, .01, wall), (s.door_x, Y + .25, (H + dh) / 2))
        at(rbox(dw, .03, dh, .005, paint('#5b6f93', rough=.8, coat=0)), (s.door_x, Y + .47, dh / 2))
        at(rbox(w + .14, .64, .10, .03, trim), (cx, Y + .25, H + .04))
        at(rbox(w + .04, .54, .10, .02, paint('#7f93b3')), (cx, Y + .25, .05))
        pane = paint('#ffe9b8', rough=.25, emit=.25)
        for x in (-.66, .00):                                # windows with people's desks behind
            for z in (.72, 1.56):
                at(rbox(.48, .03, .52, .01, pane if (x < -.3) == (z > 1) else paint('#bfe0ee', rough=.2)), (x, Y - .005, z))
                for dx in (-.25, 0, .25):
                    at(rbox(.045 if dx else .025, .05, .58, .01, trim), (x + dx, Y - .02, z))
                for dz in (-.27, .27):
                    at(rbox(.54, .06, .045, .01, trim), (x, Y - .02, z + dz))
        # the sign over the door
        at(rbox(.98, .10, .30, .04, blue), (s.door_x, Y - .05, 1.80))
        at(text3d('OFFICE', .215, .03, paint('#fffaf0'), bevel=.004, path=FONT7), (s.door_x, Y - .112, 1.725), (pi / 2, 0, 0))
        for dx in (-1, 1):
            at(rbox(.065, .09, dh + .03, .015, trim), (s.door_x + dx * (dw / 2 + .02), Y - .02, dh / 2))
        at(rbox(dw + .12, .09, .065, .015, trim), (s.door_x, Y - .02, dh + .02))
        at(rbox(1.00, .34, .05, .015, paint('#eef0f4', rough=.7, coat=0)), (s.door_x, Y - .17, .030))
        g = s.leaf = Group()                                 # hinged on the right
        g.add(rbox(dw - .03, .045, dh - .03, .015, blue), (-dw / 2, 0, dh / 2))
        g.add(rbox(.40, .05, .62, .02, paint('#cfe6f2', rough=.15)), (-dw / 2, 0, 1.06))
        g.add(rbox(.40, .055, .34, .02, paint('#55779f')), (-dw / 2, 0, .36))
        g.add(tube([(-dw + .09, -.055, .66), (-dw + .09, -.055, .92)], .018, paint('#f0c34c', rough=.2), smooth=False))
        # two box trees
        for x in (1.52, -1.34):
            at(lathe([(0, 0), (.13, 0), (.165, .22), (.175, .23), (.175, .27), (.15, .27), (0, .26)], paint('#f7f3ea', rough=.6)), (x, Y - .30, .01))
            for z, q in ((.44, .20), (.72, .155), (.94, .11)):
                at(ellipsoid(q, q, q * .9, paint('#5fa052', rough=.8, coat=0)), (x, Y - .30, z))
        # Tim and the box with his things
        s.f = Adult('tim', eyes='sad', mouth='sad', tie='#d9543f')
        card = paint('#d8ac74', rough=.85, coat=0)
        g = s.bx = Group()
        for x in (-.25, .25):
            g.add(rbox(.018, .36, .27, .004, card), (x, 0, .135))
        for y in (-.18, .18):
            g.add(rbox(.50, .018, .27, .004, card), (0, y, .135))
        g.add(rbox(.50, .36, .018, .004, card), (0, 0, .010))
        g.add(rbox(.14, .012, .045, .004, paint('#b98a52', rough=.9, coat=0)), (0, -.190, .185))
        g.add(rbox(.46, .32, .02, .004, paint('#b98a52', rough=.9, coat=0)), (0, 0, .16))
        g.add(lathe([(0, 0), (.055, 0), (.075, .12), (.08, .125), (.07, .13), (0, .12)], paint('#c9784f', rough=.6)), (.12, .02, .17))
        s.green = [ellipsoid(.030, .012, .095, paint('#4f9a55', rough=.6), seg=16) for _ in range(6)]
        g.add(rbox(.17, .02, .21, .008, wood('#c99057', '#a36a38', scale=.6)), (-.12, .08, .26), (rad(-12), 0, rad(8)))
        g.add(rbox(.125, .022, .165, .006, paint('#bfe0ee')), (-.12, .077, .26), (rad(-12), 0, rad(8)))
        g.add(tube([(-.19, -.08, .16), (-.215, -.09, .36)], .012, paint('#f0b53f'), smooth=False))
        g.add(tube([(-.15, -.09, .16), (-.14, -.10, .34)], .012, paint('#4f7fb5'), smooth=False))
        g.add(lathe([(0, 0), (.042, 0), (.048, .10), (.040, .10), (0, .02)], paint('#fdf8ee')), (-.03, -.08, .19))

    def frame(s, t):
        k = s.K
        u = min(1, t / .78)
        go_ = .5 * ease(u) + .5 * u
        on = 1 - win(t, .68, .80)
        a, b, c = V((.80, .98, .02)), V((.74, .02, .02)), V((-.34, -.78, .02))      # out of the door, then towards us to the left
        L1, L2 = (b - a).length, (c - b).length
        d = go_ * (L1 + L2)
        q = lambda d: a.lerp(b, d / L1) if d < L1 else b.lerp(c, (d - L1) / L2)
        pos = (q(max(0, d - .22)) + q(d) * 2 + q(min(L1 + L2, d + .22))) / 4 if 0 < go_ < 1 else q(d)
        yaw = lerp(lerp(-4, -42, win(d, L1 * .55, L1 * 1.45)), -14, win(t, .70, .86))
        p = d / (STEP * k) * 1.12
        f, pit = stride(p, .10 + .78 * on)
        if on < 1:
            f = {n: tuple(V(v).lerp(V(((.12 if n == 'L' else -.12), 0, ANK)), 1 - on)) for n, v in f.items()}
        sw = cos(TAU * p) * on
        sigh = bell(t, .78, .99)
        back = bell(t, .30, .56)
        cb = V((0, -.44, .93 + .012 * sin(2 * TAU * p) * on - .02 * sigh))
        put(s.f, pos, yaw, k, hip=(0, 0, -.035 + .018 * sin(2 * TAU * p - 1.2) * on), hiprot=(rad(2), 0, rad(6) * sw), chest=(rad(5) + rad(6) * sigh, 0, rad(-3) * sw),
            head=(rad(5) + rad(6) * sigh, 0, rad(6) * sin(TAU * t)), feet=f, footpitch=[q_ * on * .8 for q_ in pit],
            hands={'L': tuple(cb + V((.285, .06, .05))), 'R': tuple(cb + V((-.285, .06, .05)))}, elbow={'L': (.9, .5, -.6), 'R': (-.9, .5, -.6)})
        m = M.Translation(wpt(pos, yaw, k, cb)) @ rz(rad(yaw)) @ M.Rotation(rad(3) * sw, 4, 'Y') @ M.Diagonal((.82, .82, .82, 1))
        s.bx.put(m)
        for i, o in enumerate(s.green):
            an = i * TAU / 6
            o.matrix_world = m @ M.Translation((.12 + .035 * cos(an), .02 + .035 * sin(an), .36)) @ rz(an) @ M.Rotation(rad(26 + 10 * (i % 2) + 4 * sw), 4, 'Y')
        # the door swings open and shuts behind him
        o_ = max(0, min(1, (.55 + .45 * win(t, 0, .12)) * (1 - win(t, .40, .62))))
        s.leaf.put(M.Translation((s.door_x + .36, .62 - .01, .02)) @ rz(rad(100) * o_))


# ───────────────────────── the cover ─────────────────────────
class cover:
    """Two children turn the hands of a big clock."""
    N, FPS, MODE, STILL = 28, 12, 'loop', 4
    cam = dict(span=4.75, target=(0, 0, 1.28), elev=11)
    box = (.10, .14, .90, .90)

    def build(s):
        plate('#8fbfca', r=1.95)
        at(cyl(1.55, .05, paint('#f3e6cf', rough=.5), bev=.02, sy=.72, seg=96), (0, 0, .01))
        cz, R = 1.30, 1.02
        s.cz = cz
        X = M.Rotation(pi / 2, 4, 'X')
        def face_(r, h, mat, y):
            o = cyl(r, h, mat, bev=.03, seg=128)
            o.matrix_world = M.Translation((0, y, cz)) @ X
            return o
        face_(R + .13, .26, wood('#d9a571', '#b97e49', scale=.6), .42)
        face_(R + .06, .03, paint('#3f6fa8'), .165)
        face_(R, .035, paint('#fdf8ee', rough=.4), .145)
        for i in range(12):
            a = i * TAU / 12
            big = i % 3 == 0
            o = rbox(.075 if big else .045, .04, .20 if big else .11, .015, paint('#d9543f' if big else '#2b3f78'))
            o.matrix_world = M.Translation((0, .105, cz)) @ M.Rotation(a, 4, 'Y') @ M.Translation((0, 0, R - (.16 if big else .12)))
        for sg in (-1, 1):                                   # feet and two bells
            at(tube([(sg * .55, .30, .55), (sg * .78, .30, .06)], .075, paint('#3f6fa8'), smooth=False))
            b = at(ellipsoid(.25, .25, .17, paint('#f0b53f', rough=.25)), (sg * .56, .30, cz + R + .17), (0, sg * rad(30), 0))
            at(ellipsoid(.045, .045, .045, paint('#d9543f')), (sg * .65, .30, cz + R + .345))
        at(tube([(-.16, .30, cz + R + .12), (-.15, .30, cz + R + .34), (.15, .30, cz + R + .34), (.16, .30, cz + R + .12)], .030, paint('#3f6fa8')))
        s.h1, s.h2 = Group(), Group()
        for g, L, w, c in ((s.h1, .74, .105, '#2b3f78'), (s.h2, .47, .125, '#d9543f')):
            g.add(rbox(w * .62, .045, L + .10, .02, paint(c)), (0, 0, L / 2 - .05))
            bm = bmesh.new()
            v = [bm.verts.new(p) for p in ((-w * .95, 0, L - .04), (w * .95, 0, L - .04), (0, 0, L + .17))]
            bm.faces.new(v)
            o = from_bm(bm, 'tip', paint(c), smooth=False)
            o.modifiers.new('s', 'SOLIDIFY').thickness = .045
            md = o.modifiers.new('b', 'BEVEL')
            md.width, md.segments = .012, 3
            g.add(o, (0, 0, 0))
        o = cyl(.095, .08, paint('#f0b53f', rough=.25), bev=.02)
        o.matrix_world = M.Translation((0, .05, cz)) @ X
        s.a = Kid('girl', mouth='open', eyes='happy')
        s.b = Kid('bob', mouth='open')

    def frame(s, t):
        k = .90
        # the boy pulls the long hand down and lets it go up again; the girl pushes the short one
        w = .5 - .5 * cos(TAU * t)
        a1 = rad(lerp(58, 92, w))
        a2 = rad(lerp(-62, -88, w))
        Y = lambda a, y: M.Translation((0, y, s.cz)) @ M.Rotation(a, 4, 'Y')
        s.h1.put(Y(a1, .060))
        s.h2.put(Y(a2, .085))
        tip1 = Y(a1, .0) @ V((0, -.06, .84))
        tip2 = Y(a2, .0) @ V((0, -.06, .60))
        lb = V((1.36, -.30, .05))
        q = rpt(lb, -30, k, tip1)
        up = ease(1 - w)
        put(s.b, lb, -30, k, hip=(0, 0, .03 * up - .10 * w), chest=(rad(2), rad(-4) * up, rad(10)), head=(rad(-10) * up, 0, rad(6)),
            hands={'R': tuple(q + V((-.05, -.03, .0))), 'L': tuple(q + V((.09, -.05, -.05)))}, elbow={'L': (.6, .3, -.7), 'R': (-.6, .3, -.7)},
            feet={'L': (.13, -.02, ANK + .05 * up), 'R': (-.13, .04, ANK + .05 * up)}, footpitch=(rad(24) * up, rad(24) * up))
        la = V((-1.24, -.30, .05))
        q = rpt(la, 30, k, tip2)
        put(s.a, la, 30, k, hip=(0, 0, -.04 * (1 - w) + .02 * w), chest=(rad(2), rad(4) * w, rad(-10)), head=(rad(-8), rad(5) * sin(TAU * t), rad(-6)),
            hands={'L': tuple(q + V((.05, -.02, 0))), 'R': tuple(q + V((-.11, -.04, -.05)))}, elbow={'L': (.6, .3, -.7), 'R': (-.6, .3, -.7)},
            feet={'L': (.13, .02, ANK), 'R': (-.13, -.03, ANK)}, swing=(rad(10) * sin(TAU * t), rad(5) * sin(TAU * t)))
