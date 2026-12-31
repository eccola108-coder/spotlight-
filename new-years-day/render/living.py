"""The living room: time to watch the Rose Bowl."""
from lib import *
from dining import swag, candle, winter_window

RED, RED2, BLUE, BLUE2 = '#a93f4b', '#f0d9a6', '#3f5c94', '#f4ede2'


def cushion(name, size, loc, m, rot=(0, 0, 0), puff=.3, parent=None):
    """A soft cushion: a box blown up a little."""
    x, y, z = size
    n = 26

    def side(sg):
        def fn(u, v):
            a, b = 2 * u - 1, 2 * v - 1
            k = ((1 - a ** 4) * (1 - b ** 4)) ** .42
            e = 1 - .06 * (1 - abs(a)) * (abs(b) ** 6) - .06 * (1 - abs(b)) * (abs(a) ** 6)
            return (a * x / 2 * e, b * y / 2 * e, sg * z / 2 * (puff + (1 - puff) * k) * (k ** .5 if k > 0 else 0))
        return fn
    e = empty(name, loc, rot, 1, parent)
    for sg in (1, -1):
        grid(name, n, n, side(sg), m, parent=e)
    pts = []
    for (a, b) in ((-1, -1), (0, -.94), (1, -1), (.94, 0), (1, 1), (0, .94), (-1, 1), (-.94, 0)):
        pts.append((a * x / 2, b * y / 2, 0))
    tube(name, pts, .007, m, parent=e, cyclic=True, res=3)
    return e


def armchair(x, y, rot, col, s=1):
    e = empty('ac', (x, y, 0), (0, 0, rot), s)
    m = mat('ac' + col, col, .92, sheen=.4, bump=.3, bscale=160, var=.1, vscale=3)
    wd = wood('chw', '#6b4029', '#99633f', .38, 1.3, 'z', .35)
    q = box('base', (.92, .82, .26), (0, 0, .27), m, .06, parent=e, seg=5)
    q = box('back', (.92, .24, .78), (0, .36, .62), m, .1, (-.14, 0, 0), parent=e, seg=6)
    for sx in (-1, 1):
        q = box('arm', (.2, .84, .36), (sx * .44, -.02, .45), m, .09, parent=e, seg=6)
        for sy in (-.32, .32):
            lathe('lg', [(.02, 0), (.032, .13), (.032, .15)], (sx * .38, sy, 0), wd, 20, parent=e)
    cushion('seat', (.68, .66, .24), (0, -.08, .47), m, puff=.55, parent=e)
    return e


def scarf(path, w, m1, m2, n=14, thick=.02):
    """A knitted scarf along a path (list of points with side vectors)."""
    P = [Vector(p) for p, s in path]
    S = [Vector(s).normalized() for p, s in path]
    k = len(P) - 1

    def at(t):
        t = min(max(t, 0), 1) * k
        i = min(int(t), k - 1)
        f = t - i
        f2 = f * f * (3 - 2 * f)
        return P[i].lerp(P[i + 1], f), S[i].lerp(S[i + 1], f2).normalized()
    for i in range(n):
        def fn(u, v, i=i):
            p, s = at((i + v) / n)
            return tuple(p + s * (u - .5) * w)
        grid('sc', 8, 8, fn, m1 if i % 2 else m2, solid=thick)
    for end in (0, 1):
        p, s = at(end)
        q, _ = at(.03 if end == 0 else .97)
        d = (p - q).normalized()
        for j in range(12):
            a = p + s * ((j + .5) / 12 - .5) * w
            b = a + d * .07 + Vector((0, 0, -.015))
            tube('fr', [tuple(a), tuple((a + b) / 2), tuple(b)], .005, m1, res=2)


def football(x, y, z, rot, s=1):
    e = empty('fb', (x, y, z), rot, s)
    m = mat('pig', '#8a4a2c', .5, bump=.6, bscale=120, kind='voronoi', coat=.2, var=.2, vscale=6)
    wh = mat('white', '#fbf5ea', .6)
    prof = []
    for i in range(33):
        t = -1 + 2 * i / 32
        prof.append((max(.001, .092 * (1 - abs(t) ** 2.1) ** .8), t * .155))
    lathe('b', prof, (0, 0, 0), m, 64, (0, pi / 2, 0), parent=e)
    for t in (-.62, .62):
        r = .092 * (1 - abs(t) ** 2.1) ** .8 + .0008
        r2 = .092 * (1 - abs(t + .09 * (1 if t > 0 else -1)) ** 2.1) ** .8 + .0008
        lathe('s', [(r, t * .155), (r2, (t + .09 * (1 if t > 0 else -1)) * .155)], (0, 0, 0), wh, 64, (0, pi / 2, 0), parent=e, cap=False)
    tube('lc', [(-.05, 0, .0905), (0, 0, .0935), (.05, 0, .0905)], .0035, wh, parent=e)
    for i in range(7):
        xx = -.042 + i * .014
        tube('lc', [(xx, -.014, .091), (xx, 0, .0955), (xx, .014, .091)], .003, wh, parent=e, res=3)


def pennant(x, y, z, w, h, c1, c2, rot=0, kind=0):
    e = empty('pn', (x, y, z), (0, rot, 0))
    m, m2 = mat('pn' + c1, c1, .95, sheen=.3, bump=.3, bscale=200), mat('pn' + c2, c2, .95, sheen=.3)

    def tri(x0, x1, off):
        return lambda u, v: (x0 + (x1 - x0) * u, -off - .012 * math.sin(u * 5), (v - .5) * h * (1 - (x0 + (x1 - x0) * u) / w))
    grid('p', 40, 8, tri(0, w * .995, 0), m, parent=e, solid=.004)
    grid('p', 6, 8, tri(-.002, .055, .004), m2, parent=e, solid=.004)
    grid('p', 6, 8, tri(.085, .11, .004), m2, parent=e, solid=.004)
    v = [(0, 0, 0)]
    for i in range(10):
        r = .085 if i % 2 == 0 else .036
        a = pi / 2 + i * pi / 5
        v.append((r * math.cos(a), 0, r * math.sin(a)))
    st = add('st', v, [(0, i + 1, (i + 1) % 10 + 1) for i in range(10)], m2, parent=e, loc=(.24, -.02, 0))
    st.modifiers.new('so', 'SOLIDIFY').thickness = .006


def popcorn(x, y, z, r, seed=1):
    lathe('pb', [(r * .55, 0), (r * .6, .008), (r * .86, .07), (r, .125), (r * .97, .126), (r * .82, .072), (.001, .03)], (x, y, z), mat('bowlr', RED, .25, coat=.6), 64)
    lathe('pbs', [(r * .885, .078), (r * .945, .1)], (x, y, z), mat('white', '#fbf5ea', .6), 64, cap=False, scale=(1.012, 1.012, 1))
    m1, m2 = mat('pop', '#fff4d8', .8, sss=.3), mat('pop2', '#f7d98c', .7, sss=.3)
    rnd = random.Random(seed)
    protos = []
    for i in range(6):
        parts = [sphere('p', .013, (rnd.uniform(-.012, .012), rnd.uniform(-.012, .012), rnd.uniform(-.008, .012)), m1 if k else m2, seg=12) for k in range(5)]
        protos.append(join(parts, 'pop'))
    for i in range(230):
        q, a = math.sqrt(rnd.random()) * r * .92, rnd.random() * 6.3
        inst(rnd.choice(protos), (x + q * math.cos(a), y + q * math.sin(a), z + .108 + .075 * (1 - (q / r) ** 2) + rnd.uniform(-.008, .012)), (rnd.random() * 6, rnd.random() * 6, 0), rnd.uniform(.9, 1.25))
    for (dx, dy) in ((.2, -.06), (.24, .03), (-.21, -.1), (.17, -.14)):
        inst(protos[0], (x + dx, y + dy, z + .012), (rnd.random() * 6, 1, 0), 1.1)
    for p in protos:
        p.location = (0, 0, -5)


def mug(x, y, z, col, rot=0, cocoa=True):
    e = empty('mg', (x, y, z), (0, 0, rot))
    m = mat('mg' + col, col, .22, coat=.6)
    lathe('m', [(.036, 0), (.041, .004), (.043, .03), (.044, .095), (.0425, .098), (.04, .095), (.039, .02), (.001, .014)], (0, 0, 0), m, 56, parent=e)
    tube('h', [(.041, 0, .078), (.07, 0, .078), (.078, 0, .05), (.066, 0, .025), (.041, 0, .024)], .0065, m, parent=e)
    if cocoa:
        lathe('c', [(.0395, .082), (.001, .083)], (0, 0, 0), mat('cocoa', '#7a4a30', .35, coat=.2), 48, parent=e, cap=False)
        rnd = random.Random(int(x * 100))
        for i in range(8):
            a, q = rnd.random() * 6.3, .027 * math.sqrt(rnd.random())
            c = lathe('ms', [(.0065, 0), (.0078, .002), (.0078, .011), (.0065, .013)], (q * math.cos(a), q * math.sin(a), .08), mat('marsh', ['#fff6ec', '#f7c9c9'][i % 2], .8, sss=.4), 20, (rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), 0), parent=e)
    return e


def build(tvpath):
    fl = wood('floor', '#8a5a3c', '#c08a5c', .35, 1, 'y', .4)
    for i in range(70):
        box('fb', (.128, 8, .03), (-4.6 + i * .13, 0, -.015), fl, .003, seg=1)
    Y = 2.6
    wall = mat('walll', '#e8c6b2', .88, bump=.05, bscale=60)
    tr = mat('trim', '#fbf3e8', .42, coat=.12)
    box('w', (12, .1, 3.4), (0, Y + .05, 1.7), wall, 0)
    box('sk', (12, .05, .18), (0, Y - .02, .09), tr, .01)
    box('cr', (12, .06, .05), (0, Y - .02, 2.42), tr, .012)
    tx = .95
    # cabinet and television
    wd = wood('cab', '#7a4b31', '#a9744c', .38, 1.2, 'x', .3)
    box('cb', (2.5, .46, .06), (tx, Y - .3, .55), wd, .012)
    box('cb', (2.44, .42, .42), (tx, Y - .29, .32), wd, .01)
    for i in range(3):
        box('dr', (.76, .02, .34), (tx - .8 + i * .8, Y - .515, .32), wd, .012)
        sphere('kn', .02, (tx - .8 + i * .8, Y - .54, .36), mat('gold', '#d9a441', .22, metal=1), seg=20)
    for sx in (-1.12, 1.12):
        box('lg', (.06, .06, .12), (tx + sx, Y - .4, .06), wd, .01)
    dk = mat('tvb', '#2c2733', .3, coat=.4)
    TW, THH = 1.72, .97
    tz = 1.2
    box('tv', (TW + .06, .05, THH + .06), (tx, Y - .22, tz), dk, .015)
    m = imgmat('scr', tvpath, .15, emit=1.15, coat=.3)
    grid('scr', 2, 2, lambda u, v: (tx + (u - .5) * TW, Y - .248, tz + (v - .5) * THH), m)
    box('tf', (.5, .22, .02), (tx, Y - .24, .592), dk, .008)
    box('tn', (.12, .05, .12), (tx, Y - .22, .65), dk, .01)
    # things on the cabinet
    swag(tx - 1.22, tx + 1.22, Y - .54, .575, 300, .05, 6, 8)
    lathe('ps', [(.05, 0), (.075, .05), (.08, .12), (.06, .19), (.045, .21), (.05, .22)], (tx + 1.06, Y - .3, .58), mat('vase', '#5f9189', .25, coat=.5), 48)
    rnd = random.Random(3)
    for i in range(9):
        a = rnd.random() * 6.3
        p = (tx + 1.06 + .1 * math.cos(a), Y - .3 + .06 * math.sin(a), .92 + .1 * rnd.random())
        tube('stm', [(tx + 1.06, Y - .3, .78), (tx + 1.06 + .05 * math.cos(a), Y - .3 + .03 * math.sin(a), .86), p], .004, mat('stem', '#5f7f4c', .7), res=2)
        rm = mat('rose', '#b8434f', .7, sheen=.4)
        for k in range(8):
            b = k * 2.4
            q = .006 + .0032 * k
            sphere('rp', .024, (p[0] + q * math.cos(b), p[1] + q * math.sin(b), p[2] - .001 * k), rm, (.75, 1, 1), (0, .3, b), 14)
    # pennants of two teams
    pennant(tx - 1.02, Y - .012, 2.12, .82, .32, RED, RED2, .06)
    pennant(tx + .28, Y - .012, 2.12, .82, .32, BLUE, BLUE2, .06)
    # rug, armchairs, coffee table
    rg, rg2 = mat('rugl', '#6f9a92', 1, bump=.15, bscale=90), mat('rug2', '#ecd9b8', 1, bump=.15, bscale=90)
    box('rug', (3.7, 2.3, .022), (tx - .25, .55, .011), rg, .008)
    for k, w in ((.09, .05), (.2, .02)):
        for sx in (-1, 1):
            box('rl', (w, 2.3 - 2 * k + w, .002), (tx - .25 + sx * (1.85 - k), .55, .023), rg2, 0)
            box('rl', (3.7 - 2 * k + w, w, .002), (tx - .25, .55 + sx * (1.15 - k), .0232), rg2, 0)
    a1 = armchair(-.72, 1.05, .62, '#c98a5c')
    armchair(2.4, 1.0, -.72, '#80617f')
    s1, s2 = mat('kr1', RED, .95, sheen=.5, bump=.6, bscale=60, stretch=(1, 1, .3)), mat('kr2', RED2, .95, sheen=.5, bump=.6, bscale=60, stretch=(1, 1, .3))
    b1, b2 = mat('kb1', BLUE, .95, sheen=.5, bump=.6, bscale=60, stretch=(1, 1, .3)), mat('kb2', BLUE2, .95, sheen=.5, bump=.6, bscale=60, stretch=(1, 1, .3))

    def over(cx, cy, rot, m1, m2):
        M = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(rot, 4, 'Z')
        loc = [(.5, -.36, .22), (.565, -.3, .4), (.55, -.24, .56), (.44, -.2, .652), (.33, -.16, .57), (.2, -.14, .62), (.05, -.18, .612), (-.08, -.3, .59)]
        side = Vector((.12, 1, 0))
        path = [(tuple(M @ Vector(p)), tuple(M.to_3x3() @ side)) for p in loc]
        scarf(path, .2, m1, m2, 15)
    over(-.72, 1.05, .62, s1, s2)
    M = Matrix.Translation((2.4, 1.0, 0)) @ Matrix.Rotation(-.72, 4, 'Z')
    loc = [(-.5, -.36, .22), (-.565, -.3, .4), (-.55, -.24, .56), (-.44, -.2, .652), (-.33, -.16, .57), (-.2, -.14, .62), (-.05, -.18, .612), (.08, -.3, .59)]
    scarf([(tuple(M @ Vector(p)), tuple(M.to_3x3() @ Vector((-.12, 1, 0)))) for p in loc], .2, b1, b2, 15)
    cushion('cs', (.42, .42, .18), tuple(M @ Vector((.05, .17, .78))), b1, (1.25, 0, -.72))
    # table
    ct = wood('ctab', '#7a4b31', '#b07c52', .32, 1.0, 'x', .5)
    cx, cy, cz = .92, .05, .42
    box('ct', (1.5, .72, .045), (cx, cy, cz - .022), ct, .014)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube('cl', [(cx + sx * .66, cy + sy * .29, 0), (cx + sx * .62, cy + sy * .26, cz - .04)], .024, ct)
    popcorn(cx - .02, cy + .02, cz, .165)
    football(cx + .43, cy - .06, cz + .091, (.25, .0, .5), 1.0)
    mug(cx - .33, cy - .17, cz, '#5f9189', 2.6)
    mug(cx - .5, cy + .12, cz, '#e0b25e', 2.2)
    mug(cx + .3, cy + .24, cz, '#f3e7d3', .4)
    # two caps for two teams
    for (px, py, c, r) in ((cx + .62, cy + .2, BLUE, 2.4), (cx - .6, cy - .16, RED, -2.0)):
        e = empty('cap', (px, py, cz), (0, 0, r))
        cm = mat('cap' + c, c, .85, sheen=.3)
        lathe('c', [(.088, 0), (.092, .012), (.088, .05), (.068, .085), (.035, .102), (.001, .106)], (0, 0, 0), cm, 48, scale=(.92, 1.08, 1), parent=e)
        sphere('bt', .009, (0, 0, .107), cm, seg=12, parent=e)
        grid('v', 24, 10, lambda u, v: (.115 * math.sin((u - .5) * 2.0) * (.72 + .22 * v), -.07 - .1 * v * math.cos((u - .5) * 2.3) ** .6 - .02 * math.cos((u - .5) * 2), .012 - .012 * v + .012 * math.cos((u - .5) * 3) - .008), cm, parent=e, solid=.006)
    # floor lamp on the left and a small fir on the right
    gd = mat('gold', '#d9a441', .22, metal=1)
    lx = -.72
    lathe('fl0', [(.15, 0), (.155, .012), (.03, .03), (.012, .05), (.011, 1.55)], (lx, Y - .35, 0), gd, 40)
    lathe('fl1', [(.24, 1.5), (.155, 1.82)], (lx, Y - .35, 0), mat('shade', '#f7e2bd', .9, emit='#ffc77e', estr=1.6), 56, cap=False)
    point((lx, Y - .35, 1.64), 26, '#ffb566', .1)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reset(3)
    build(a[4])
    world([(-1, '#d8c3b0'), (0, '#efd9c4'), (1, '#f6e9da')], .34)
    area((-1.8, -2.2, 2.9), (.8, .8, .6), 1.6, 135, '#ffdfb8')
    area((1.0, .2, 2.9), (.9, .6, .4), 1.0, 60, '#ffd9ae')
    area((3.2, -1.6, 2.2), (.9, .6, .6), 1.2, 30, '#d5dbff')
    c = camera((.35, -3.0, 1.45), (.35, 1.2, .98), 33, (.9, .6, .9), 4)
    c.data.shift_x = -.075
    setup(int(a[0]), int(a[1]), int(a[2]), exposure=.05)
    render(a[3])
