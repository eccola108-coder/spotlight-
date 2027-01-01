"""The world of the factfile: a town on a golden silk scroll under blue-green mountains.
Seven places, one for each gap. Every place can be built without its thing (on=0) and with it (on=1).
    python scroll.py <p1..p7|pano> <0|1> <out.png> <w> <h> <samples>      env: DET (detail), CROP=x0,x1,y0,y1
The modelling kit (houses, people, lion, dragon, food) is the one of exercise 1: ../../chinese-new-year/render"""
import sys, os, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'chinese-new-year', 'render')]
from lion import *
import garden as G
import door as D
import table as T
from parade import onpole, carrier, bearer, emis

DET = float(os.environ.get('DET', '1'))
PANO = len(sys.argv) > 1 and sys.argv[1] == 'pano'
ST = 1.0 if DET > .7 else 1.7
OLD = '#c9c4ba'


def red():
    return mat('col', RED, .32, coat=.5)


def gold():
    return mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)


def stone():
    return mat('stone', '#cfc6b8', .75, bump=.25, bscale=12, var=.3)


# ---------- the painted landscape ----------
def fading(name, rough=.75, emit=0.0):
    """Colour and transparency from the vertices: far things dissolve in the silk."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    a = n.new('ShaderNodeAttribute')
    a.attribute_name = 'col'
    L(a.outputs['Color'], b.inputs['Base Color'])
    L(a.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = rough
    if emit:
        L(a.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m
    return m


def colored(o, col):
    at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.asarray(col, np.float32).ravel())
    return o


def lin(h):
    return np.array(srgb(h)[:3])


HILL = [(0, '#e6c983'), (.16, '#b9c48a'), (.36, '#4fa287'), (.56, '#1b8078'), (.74, '#125d8c'), (1, '#0c3f78')]


def hill(x, y, R, H, seed=0, haze=0.0, snow=0.0, silk='#f6cf70', foot=.3):
    """A steep rock as in old Chinese paintings: ridges run down and divide, azurite on malachite on gold."""
    rg = np.random.default_rng(seed)
    na, nh = 420, 110
    a = np.linspace(0, 2 * pi, na, endpoint=False)
    t = np.linspace(0, 1, nh)
    A, T_ = np.meshgrid(a, t)
    ph = rg.uniform(0, 6.28, 9)
    lean = rg.uniform(-.3, .3)
    prof = np.clip(1 - T_ ** 1.7, 0, 1) ** .8 * (1 + .16 * np.sin(T_ * 8 + ph[0]) * (1 - T_))
    W = A + .1 * np.sin(T_ * 6 + ph[1]) + .05 * np.sin(T_ * 17 + A * 3 + ph[2])

    def ridge(k, p):                                                     # sharp on top, round in the valley
        return 1 - np.abs(np.sin(W * k / 2 + p))
    n = 7 + int(rg.integers(0, 3))
    f1, f2, f3 = ridge(n, ph[3]), ridge(n * 2, ph[4]), ridge(n * 5, ph[5] + 3 * T_)
    w2 = np.clip((.75 - T_) * 2.4, 0, 1)
    fold = f1 * (1 - .42 * w2) + f2 * .42 * w2
    fold = fold * .86 + f3 * .14
    stepd = .035 * np.sin(T_ * 34 + 2.5 * f1 + 2 * np.sin(A * 2 + ph[6]))            # ledges
    r = R * prof * (.66 + .5 * fold + stepd)
    X = x + r * np.cos(A) + lean * R * T_ ** 2
    Y = y + r * np.sin(A) * .7
    Z = H * (T_ ** .95) * (1 + .05 * fold * T_)
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    F = [(j * na + i, j * na + (i + 1) % na, (j + 1) * na + (i + 1) % na, (j + 1) * na + i) for j in range(nh - 1) for i in range(na)]
    o = add('hill', V.tolist(), F, fading('hillm'), smooth=True)
    k = np.clip(T_ + .05 * np.sin(A * 4 + ph[7]) + .2 * (fold - .5), 0, 1)
    p = [s[0] for s in HILL]
    c = np.array([lin(s[1]) for s in HILL])
    col = np.stack([np.interp(k, p, c[:, i]) for i in range(3)], -1)
    col = col * (.5 + .7 * fold[..., None])
    line = np.exp(-((fold - .9) / .05) ** 2)[..., None] * np.clip((T_ - .12) * 3, 0, 1)[..., None]
    col = col * (1 - .8 * line) + lin('#f2cf74') * .8 * line                                       # thin gold lines along the ridges
    if snow:
        s = np.clip((T_ - (1 - snow) + .3 * (fold - .5)) * 9, 0, 1)[..., None]
        col = col * (1 - s) + lin('#f7f9ff') * s
    col = col * (1 - haze) + lin(silk) * haze
    al = np.clip((T_ - .02) / foot, 0, 1)
    al = al * al * (3 - 2 * al)
    colored(o, np.concatenate([col, al[..., None]], -1))
    return o


def massif(x, y, R, H, seed=0, **k):
    """One high rock with lower ones at its sides."""
    rg = np.random.default_rng(seed + 900)
    hill(x, y, R, H, seed, **k)
    for i, sd in enumerate((-1, 1, rg.choice([-1, 1]))):
        q = rg.uniform(.42, .72) if i < 2 else rg.uniform(.3, .42)
        hill(x + sd * R * rg.uniform(.62, .95), y - R * rg.uniform(.25, .6), R * rg.uniform(.5, .68), H * q, seed * 7 + i + 1, **{**k, 'snow': k.get('snow', 0) * .5 if k.get('snow', 0) < .4 else k['snow']})


def hills(x0, x1, y=17, seed=1, hmin=5, hmax=10, step_=3.1, haze=0.0, snow=0.0, silk='#f6cf70', gap=None):
    rg = np.random.default_rng(seed)
    x = x0
    i = 0
    while x < x1:
        h = rg.uniform(hmin, hmax)
        if gap and gap[0] < x < gap[1]:
            h *= .55
        massif(x, y + rg.uniform(-2, 2), rg.uniform(.3, .4) * h + .8, h, seed * 50 + i, haze=haze, snow=snow, silk=silk)
        x += step_ * rg.uniform(.9, 1.6)
        i += 1


def river(x0, x1, y0=-4.9, y1=-11.5, deep='#2f8d93', shore='#8fc7b4', z=-.55, fade=2.2):
    nx, ny = int((x1 - x0) * 9), 90
    o = grid('river', nx, ny, lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + .016 * nz_(x0 + (x1 - x0) * u, (y0 + (y1 - y0) * v) * 3.2)), None)
    v = np.array([q.co[1] for q in o.data.vertices])
    x = np.array([q.co[0] for q in o.data.vertices])
    t = (v - y0) / (y1 - y0)
    w = .5 + .5 * np.sin(t * 60 + 1.6 * np.sin(x * .9) + .8 * np.sin(x * 2.3 + t * 9))
    col = lin(shore) * (1 - np.clip(t * 2.4, 0, 1))[:, None] + lin(deep) * np.clip(t * 2.4, 0, 1)[:, None]
    col = col + lin('#f6e3a4') * (np.clip((w - .955) * 22, 0, 1) * .5)[:, None]                        # thin gold waves
    al = np.clip((1 - t) * abs(y1 - y0) / fade, 0, 1)
    colored(o, np.concatenate([col, (al * al * (3 - 2 * al))[:, None]], 1))
    o.data.materials.append(fading('riverm', .09))
    return o


def nz_(x, y):
    return noise.noise(Vector((x * 1.4, y * 1.4, 2.2)))


def quay(x0, x1, y=-4.7, rail=True):
    """The stone edge of the street over the river."""
    w = x1 - x0
    box('quay', (w, .5, .9), ((x0 + x1) / 2, y, -.42), stone(), .03)
    box('quay2', (w, .7, .14), ((x0 + x1) / 2, y, .03), mat('stonel', '#ded5c4', .7, bump=.2, bscale=12, var=.2), .03)


def ground(x0, x1, y0=-4.5, y1=9):
    """The paved street; towards the mountains it dissolves in the silk."""
    o = grid('street', 60, 60, lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, 0), None)
    paving((0, 0, -50), 1, '#e4d6bb', '#cfbd9c', .6, 'pave', .8)
    m = MATS['pave']
    if 'fadeattr' not in m:
        n, L = m.node_tree.nodes, m.node_tree.links.new
        for q in n:
            if q.type == 'TEX_BRICK':
                q.inputs['Mortar'].default_value = srgb('#9a8763')
                q.inputs['Mortar Size'].default_value = .008
        a = n.new('ShaderNodeAttribute')
        a.attribute_name = 'col'
        L(a.outputs['Alpha'], n.get('Principled BSDF').inputs['Alpha'])
        m['fadeattr'] = 1
    v = np.array([q.co[1] for q in o.data.vertices])
    al = np.clip((y1 - v) / 4, 0, 1)
    colored(o, np.concatenate([np.ones((len(v), 3)), al[:, None]], 1))
    o.data.materials.append(m)
    return o


def pine(loc, s=1, seed=1):
    """A cloud-shaped pine."""
    rg = random.Random(seed)
    bark = mat('bark', '#4a3230', .85, bump=.5, bscale=16, var=.5)
    pts = [Vector((0, 0, 0))]
    for i in range(6):
        pts.append(pts[-1] + Vector((rg.uniform(-.22, .3), rg.uniform(-.1, .1), .42)) * s)
    tube('pt', [tuple(Vector(loc) + p) for p in pts], .1 * s, bark, radii=[1.5, 1.2, 1, .8, .65, .5, .3], res=4)
    fm = furmat('pinef', '#1f4a3a', '#5f9f6c')
    for i, (k, dx, r) in enumerate(((6, 0, .5), (5, .55, .55), (4, -.6, .6), (3, .7, .6), (5, -.45, .45))):
        c = Vector(loc) + pts[k] + Vector((dx * s, rg.uniform(-.2, .2) * s, .05 * s))
        tube('pb', [tuple(Vector(loc) + pts[k - 1]), tuple(c - Vector((0, 0, .08 * s)))], .035 * s, bark, res=2)
        N = int(2600 * max(DET, .5))
        g = np.random.default_rng(seed * 9 + i)
        a, q = g.uniform(0, 2 * pi, N), np.sqrt(g.uniform(0, 1, N))
        P = np.stack([c[0] + r * s * q * np.cos(a), c[1] + r * s * .7 * q * np.sin(a), c[2] + .16 * s * (1 - q * q) * g.uniform(.3, 1, N)], 1)
        dr = np.stack([.5 * q * np.cos(a), .5 * q * np.sin(a), np.ones(N)], 1) + g.normal(0, .25, (N, 3))
        fur('pin', P, dr, .13 * s, fm, None, .006 * s, 4, (0, 0, 0), .02, .2, 8, i + 3)


def lanternline(a, b, sag=.5, n=6, s=1.0, pw=0):
    L_ = lantern(.26, .95, tag='ln')
    L_.location = (0, 0, -60)
    string(a, b, sag, L_, n, s, pw)


# ---------- 1 spring: the earth is waking up after the cold winter ----------
def bridge(loc, rot=0, s=1.0, L_=4.4, w=1.5, snow=False):
    E = empty('bridge', loc, (0, 0, rot), s)
    A = lambda t: ((t - .5) * L_, 0, .05 + 1.05 * math.sin(pi * t))
    grid('deck', 30, 9, lambda u, v: (A(u)[0], (v - .5) * w, A(u)[2]), wood('deck', '#b0613f', '#7c3a2a'), parent=E, solid=.12)
    for sd in (-1, 1):
        for h, r in ((.66, .05), (.34, .03)):
            tube('hand', [(A(t)[0], sd * w / 2, A(t)[2] + h) for t in np.linspace(0, 1, 13)], r, red(), E)
        for t in np.linspace(0, 1, 9):
            q = A(t)
            cyl('post', .05, .8, (q[0], sd * w / 2, q[2] - .05), red(), 14, parent=E)
            sphere('kn', .07, (q[0], sd * w / 2, q[2] + .78), gold(), seg=14, parent=E)
    tube('arch', [(A(t)[0] * .9, -w / 2 - .02, A(t)[2] - .24) for t in np.linspace(.04, .96, 13)], .09, mat('stonel', '#ded5c4', .7, bump=.2, bscale=12, var=.2), E)
    if snow:
        sn = mat('snow', '#f4f6fb', .7, sss=.3, bump=.05, bscale=30)
        grid('bs', 60, 24, lambda u, v: (A(u)[0], (v - .5) * w * .94, A(u)[2] + .07 + .09 * (G.nz(u * 9, v * 3, 1, 4) + .5) * min(1, 6 * v, 6 * (1 - v))), sn, parent=E, solid=.02)
        for sd in (-1, 1):
            tube('hs', [(A(t)[0], sd * w / 2, A(t)[2] + .71) for t in np.linspace(.02, .98, 19)], .05, sn, E, radii=[.5 + .5 * abs(math.sin(k * 1.7)) for k in range(19)])
    return E


def p1(on):
    rg = np.random.default_rng(4)
    sn = mat('snow', '#eaf1ff', .7, sss=.3, bump=.05, bscale=30)

    def z(x, y):
        d = abs(y + .55 - .9 * math.sin(x * .55 + .6))                                 # a brook across the garden
        return .34 + .1 * G.nz(x, y, .5, 3) + .05 * G.nz(x, y, 1.5, 8) - .75 * math.exp(-(d / .75) ** 2) * (1 if y > -4 else 1) + .05 * max(0, y)
    X0, X1, Y0, Y1 = -4.3, 4.3, -4.7 if PANO else -7.6, 7.5
    nx, ny = 150, 190
    gr = mat('grass', '#6f9a48', .9, var=.6, color2='#8a7a4c', vscale=1.2, bump=.3, bscale=14)

    def edge(x, y):
        return min(1, (4.3 - abs(x)) / .5)
    o = grid('meadow', nx, ny, lambda u, v: (X0 + (X1 - X0) * u, Y0 + (Y1 - Y0) * v, z(X0 + (X1 - X0) * u, Y0 + (Y1 - Y0) * v)), None)
    co = np.array([q.co[:] for q in o.data.vertices])
    al = np.clip((Y1 - co[:, 1]) / 4, 0, 1)
    n_ = np.array([G.nz(a, b, .8, 11) for a, b in co[:, :2]])
    base = lin('#7fae52') * (.8 + .5 * n_)[:, None] + lin('#c9b25a') * np.clip(n_, 0, 1)[:, None] * .4 if on else np.tile(lin('#e9f0ff'), (len(co), 1)) * (.97 + .06 * n_)[:, None]
    wet = np.clip((.14 - co[:, 2]) * 9, 0, 1)[:, None]
    base = base * (1 - wet) + lin('#b9a983' if on else '#dfe8f4') * wet
    colored(o, np.concatenate([np.clip(base, 0, 1), al[:, None]], 1))
    o.data.materials.append(fading('meadowm', .9))
    water = mat('brook' if on else 'ice', '#49a5ae' if on else '#bcd9ea', .05 if on else .16, spec=.8, bump=.12, bscale=3, coat=.4)
    grid('brook', 40, 40, lambda u, v: (X0 + (X1 - X0) * u, -2.9 + 4.9 * v, .1), water)
    bridge((-.75, .1, .28), 1.18, .86, snow=not on)
    st = mat('stonep', '#a69c92', .7, bump=.3, bscale=10, var=.35)
    for i in range(9):
        a, b = rg.uniform(-3.8, 3.8), 0
        b = -.55 + .9 * math.sin(a * .55 + .6) + rg.choice([-1, 1]) * rg.uniform(.75, .95)
        s = rg.uniform(.14, .3)
        k = sphere('rock', s, (a, b, z(a, b) + .03), st, (1.2, .9, .75), (0, 0, rg.uniform(0, 3)), 20)
        displace(k, .1, .3)
        if not on:
            sphere('rs', s * .93, (a, b, z(a, b) + .03 + s * .33), sn, (1.15, .88, .55), seg=20)
    pink = G.blossom(mat('plump', '#f7b3c2', .5, sss=.3))
    dp = G.blossom(mat('plumd', '#e56a8c', .5, sss=.3), .07)
    bud = sphere('bud', .009, (0, 0, -30), mat('budm', '#7a4a3c', .6), seg=10)
    for q in (pink, dp):
        q.location = (0, 0, -30)
    fl, bu = (pink, dp) if on else (bud, bud)
    k = 1.0 if DET > .7 else 1.25
    G.plum((1.75, -.9, .2), (-.22, 0, 1), 2.6, .2, 4, 5, fl, bu, not on, 1.25 * k if on else 1)
    G.plum((1.7, -.85, 1.1), (-.9, -.15, .75), 2.2, .11, 3, 12, fl, bu, not on, 1.25 * k if on else 1)
    G.plum((1.75, -.8, 1.4), (.9, .1, .7), 1.8, .1, 3, 21, fl, bu, not on, 1.25 * k if on else 1)
    for i, (x_, y_, s) in enumerate(((-3.1, 2.9, .95), (2.9, 4.0, 1.0))):
        G.plum((x_, y_, .3), (.15, 0, 1), 2.1 * s, .14, 3, 50 + i, fl, bu, not on, 1.5 * k if on else 1)
        G.plum((x_, y_, 1.0), (-.8, 0, .7), 1.5 * s, .08, 3, 60 + i, fl, bu, not on, 1.5 * k if on else 1)
        G.plum((x_, y_, 1.0), (.8, 0, .7), 1.5 * s, .08, 3, 70 + i, fl, bu, not on, 1.5 * k if on else 1)
    if on:
        N = int((60000 if PANO else 80000) * max(DET, .35))
        x, y = rg.uniform(-4.2, 4.2, N), rg.uniform(Y0 + .1, 3.5, N)
        zz = np.array([z(a, b) for a, b in zip(x, y)])
        keep = zz > .2
        P = np.stack([x, y, zz], 1)[keep]
        m_ = len(P)
        fur('grass', P, np.stack([rg.normal(0, .35, m_), rg.normal(0, .35, m_), np.ones(m_)], 1), .15, furmat('furg', '#3f6b2b', '#a9cf62'), None, .005 if DET > .7 else .008, 5, (0, 0, -.1), .02, .3, 8, 3, .4)
        cr = [G.crocus(c) for c in ('#8d5fc0', '#b58ae0', '#f3c33c')]
        na = [G.narcissus() for _ in range(3)]
        for q in cr + na:
            q.location = (0, 0, -30)
        for i in range(210):
            a, b = rg.uniform(-3.9, 3.9), rg.uniform(Y0 + .4, 1.5)
            if z(a, b) > .24:
                inst(cr[rg.integers(3)], (a, b, z(a, b)), (rg.uniform(-.15, .15), rg.uniform(-.15, .15), rg.uniform(0, 6)), rg.uniform(1.3, 2.0))
        for i in range(22):
            a, b = rg.uniform(-3.6, 3.6), rg.uniform(-4.2, -1.9)
            if z(a, b) > .24:
                inst(na[rg.integers(3)], (a, b, z(a, b)), (0, 0, rg.uniform(-.6, .6)), rg.uniform(1.1, 1.4))
    else:
        for i in range(7):                                                               # soft drifts of snow
            a, b, r = rg.uniform(-3.6, 3.6), rg.uniform(Y0 + .5, -2.4), rg.uniform(.5, 1.1)
            sphere('drift', r, (a, b, z(a, b) - .06), sn, (1.5, .8, .3), seg=40)


# ---------- 2 decorate: texts on red paper on the doors ----------
def doorway(on):
    """The front of a house with its big red door."""
    G_ = empty('g', (0, 0, .32))
    wall = mat('wallc', '#f2dfb2', .85, bump=.12, bscale=9, var=.22, color2='#e4c486')
    box('wl', (2.3, 3.0, 4.0), (-3.1, 1.75, 2.0), wall, 0)
    box('wr', (2.3, 3.0, 4.0), (3.1, 1.75, 2.0), wall, 0)
    box('wt', (4.1, 3.0, .9), (0, 1.75, 3.9), wall, 0)
    box('plinth', (8.6, 3.2, .3), (0, 1.72, .15), stone(), .02)
    for i in range(2):
        box('st', (4.6 - i * .5, 1.5 - i * .5, .16), (0, -.35 + i * .12, .08 + .16 * i), stone(), .025)
    bars('fr', [((-1.95, .12, 1.45), (.34, .4, 2.9)), ((1.95, .12, 1.45), (.34, .4, 2.9)), ((0, .12, 2.98), (4.24, .42, .3))], red(), G_, .02)
    for sx in (-4.15, 4.15):
        cyl('col', .16, 4.1, (sx, .1, 0), red(), 30)
        cyl('cb', .24, .3, (sx, .1, 0), stone(), 30, bv=.03)
    beam(8.5, 3.42, .12, G_, .4, .42)
    for i in (-1.5, -.5, .5, 1.5):
        cyl('peg', .13, .16, (i * .85, -.08, 2.98), gold(), 6, (pi / 2, 0, 0), .02, parent=G_)
        cyl('peg2', .08, .2, (i * .85, -.08, 2.98), red(), 24, (pi / 2, 0, 0), .02, parent=G_)
    brackets(8.5, 3.72, .0, G_, .44, 1.15)
    roof(9.6, 4.4, 1.5, .6, (0, 1.5, 4.0), (0, 0, 0), None, .2, G_)
    dm = mat('doorp', '#a8221c', .3, coat=.7, bump=.04, bscale=8)
    for sd in (-1, 1):
        box('leaf', (1.73, .12, 2.76), (sd * .885, .2, 1.46), dm, .015, parent=G_)
        for r_ in range(7):
            for c_ in range(5):
                if r_ in (2, 3, 4, 5) and c_ in (1, 2, 3):
                    continue
                sphere('stud', .055, (sd * (.2 + c_ * .34), .13, .28 + r_ * .4), gold(), (1, .7, 1), parent=G_, seg=20)
        K = empty('k', (sd * .25, .12, 1.18), (0, 0, 0), 1, G_)
        lathe('kp', [(0, .07), (.05, .07), (.075, .045), (.13, .03), (.15, 0)], (0, 0, 0), gold(), 32, (pi / 2, 0, 0), parent=K, cap=False, wob=lambda a, t: 1 + .06 * math.sin(a * 8) * t)
        tube('ring', [(.095 * math.sin(a), -.08 - .01 * math.cos(a), -.08 - .095 * math.cos(a)) for a in np.linspace(0, 2 * pi, 17)[:-1]], .016, gold(), K, cyclic=True)
        if on:
            D.fu((sd * .96, .12, 1.7), .98, G_)
    if on:
        D.paperstrip('天增岁月人增寿', .5, 2.3, (2.62, .2, 1.42), G_)
        D.paperstrip('春满乾坤福满门', .5, 2.3, (-2.62, .2, 1.42), G_)
        D.paperstrip('四季长安', 1.9, .42, (0, -.17, 3.42), G_, across=True)
    return G_


def stepstool(loc, h=.55, w=.62):
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    E = empty('ss', loc)
    box('top', (w, w * .7, .06), (0, 0, h - .03), rw, .015, parent=E)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube('leg', [(sx * w * .38, sy * w * .24, h - .05), (sx * w * .46, sy * w * .3, 0)], .032, rw, E)
        tube('bar', [(sx * w * .42, -w * .27, h * .4), (sx * w * .42, w * .27, h * .4)], .02, rw, E)
    return E


def p2(on):
    doorway(on)
    L_ = lantern(.4, .85, tag='d')
    L_.location = (0, 0, -40)
    for sd in (-1, 1):
        inst(L_, (sd * 3.35, -.75, 4.0), (0, 0, .3), 1.0)
        point((sd * 3.3, -1.1, 3.2), 9, '#ff9a4a', .3)
    # father puts up the paper, mother and the children look on
    stepstool((2.62, -.52, .32), .56)
    person((2.62, -.5, .88), pi, 1.0, hands=((-.17, -.34, 1.62), (.17, -.34, 1.52)), grips=((0, 0, 1), (0, 0, 1)), elbows=((-1, .1, -.3), (1, .1, -.3)), top='#2f669c', trim='#f1c04a', sash='#c9322a', legs='#3a3440',
           head_=dict(hair='short'), headrot=(-.2, 0, .25), st=.0095 * ST)
    fhold = ((-.2, -.28, .9), (.2, -.28, .9))
    person((-1.32, -1.55, 0), .22, .78, hands=fhold, grips=((0, 0, 1), (0, 0, 1)), top='#e58a9c', trim='#fff0d8', sash=None, skirt=('#b3231c', '#e2a93a'), fur_=True, hs=.45, head_=dict(hair='buns', slim=.5), st=.0095 * ST)
    if on:
        e = empty('hold', (-1.32 + math.sin(.22) * .28, -1.55 - math.cos(.22) * .28, .72), (-.08, 0, .22))
        D.fu((0, 0, 0), .44, e)
    D.bucket((-3.15, -1.0, 0), 1.25)
    D.broom((-3.45, -.25, .3), (-.2, .12, .15), 1.15)
    D.kumquat((3.75, -1.0, 0), 1.1, 1)
    scraps(90, 3.6, -4, -1, 6)


# ---------- 3 hair: girls and boys get their hair cut ----------
def scissors(parent, loc, rot, s=1, open_=.3):
    S = empty('sc', loc, rot, s, parent)
    steel, rp = mat('steel', '#d5d8de', .18, 1), mat('scis', '#c42f2a', .3, coat=.6)
    for sd in (-1, 1):
        q = empty('h', (0, 0, .006 * sd), (0, 0, sd * open_), 1, S)
        add('blade', [(-.02, -.01, 0), (.02, -.01, 0), (.015, .16, 0), (0, .24, 0), (-.015, .16, 0), (-.02, -.01, .01), (.02, -.01, .01), (.015, .16, .008), (0, .24, .005), (-.015, .16, .008)], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)], steel, parent=q)
        tube('arm', [(0, 0, .004), (-sd * .004, -.05, .004), (-sd * .012, -.085, .004)], .013, rp, q)
        tube('loop', [(-sd * .012 + .042 * math.cos(a), -.13 + .052 * math.sin(a), .004) for a in np.linspace(0, 2 * pi, 13)[:-1]], .0125, rp, q, cyclic=True)
    cyl('piv', .014, .026, (0, 0, -.007), gold(), 20, parent=S)
    return S


def comb(parent, loc, rot, s=1):
    K = empty('comb', loc, rot, s, parent)
    hc = mat('combm', '#d9a04c', .3, coat=.6, sss=.1)
    bars('comb', [((0, .035, .006), (.25, .035, .016))] + [((-.119 + i * .0077, 0, .006), (.0042, .07, .009)) for i in range(32)], hc, K)
    return K


def handmirror(parent, loc, rot, s=1):
    M = empty('hm', loc, rot, s, parent)
    lathe('mf', [(0, 0), (.14, 0), (.155, .012), (.14, .028), (.125, .022)], (0, 0, .2), gold(), 48, (pi / 2, 0, 0), parent=M, cap=False)
    lathe('mg', [(0, .021), (.127, .021)], (0, 0, .2), mat('mirr', '#e8eef2', .03, 1), 48, (pi / 2, 0, 0), parent=M, cap=False)
    tube('mh', [(0, -.01, .07), (0, -.01, -.02), (0, -.01, -.14)], .02, wood('rosew', '#8a3f2a', '#5f2618', coat=.5), M)
    return M


def locksoff(n, c, r, seed=1, parent=None):
    """Cut hair on the floor and on the sheet."""
    rg = np.random.default_rng(seed)
    hm = mat('hairoff', '#1b1212', .45, sheen=.3)
    for i in range(n):
        a, q = rg.uniform(0, 2 * pi), r * math.sqrt(rg.uniform(0, 1))
        x, y = c[0] + q * math.cos(a), c[1] + q * math.sin(a) * .7
        t, k = rg.uniform(0, 2 * pi), rg.uniform(.05, .1)
        tube('lk', [(x + k * math.cos(t + w) * (1 - w * .2), y + k * math.sin(t + w) * (1 - w * .2), c[2] + .012 + .01 * w) for w in np.linspace(0, 2.4, 6)], .014, hm, parent, radii=[.3, 1, 1.1, 1, .7, .15], res=2)


def p3(on):
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    # a red silk screen with a golden circle behind them
    for i, a in enumerate((.32, -.32, .32, -.32)):
        E = empty('scr', (-2.28 + i * 1.52, 1.55, 0), (0, 0, a))
        bars('f', [((0, 0, .08), (1.56, .09, .1)), ((0, 0, 2.9), (1.56, .09, .1)), ((-.76, 0, 1.5), (.08, .09, 2.9)), ((.76, 0, 1.5), (.08, .09, 2.9)), ((0, 0, .8), (1.5, .07, .07))], rw, E, .012)
        box('silk', (1.46, .03, 2.06), (0, 0, 1.84), mat('silkp%d' % (i % 2), ('#2a8a80', '#237a78')[i % 2], .5, sheen=.5, bump=.05, bscale=90), 0, parent=E)
        box('low', (1.46, .03, .66), (0, 0, .45), mat('pblue', '#2b5f8a', .45, coat=.3), 0, parent=E)
        G.plum((-.3 + .2 * (i % 2), -.05, .9), (.25 * (-1) ** i, 0, 1), 1.5, .035, 2, 31 + i, GB[0], GB[1], False, .62) if False else None
        for k in range(3):
            lathe('fl', [(.0, .012), (.16, .012), (.175, .0)], (-.35 + .35 * k, -.02, 1.2 + .55 * ((k + i) % 3)), mat('goldpaint', '#e8b64a', .4, .5), 40, (pi / 2, 0, 0), parent=E, cap=False, wob=lambda a, t: 1 + .18 * abs(math.sin(a * 2.5)) * t)
    # the girl on the high stool under a white sheet
    lathe('seat', [(0, .5), (.3, .5), (.32, .53), (.3, .56), (0, .57)], (.25, -.35, 0), rw, 48)
    for i in range(4):
        a = pi / 4 + i * pi / 2
        tube('sl', [(.25 + .24 * math.cos(a), -.35 + .24 * math.sin(a), .5), (.25 + .3 * math.cos(a), -.35 + .3 * math.sin(a), .0)], .032, rw)
    tube('ring', [(.25 + .28 * math.cos(a), -.35 + .28 * math.sin(a), .2) for a in np.linspace(0, 2 * pi, 17)[:-1]], .02, rw, cyclic=True)
    K = person((.25, -.35, .1), -.05, .82, pelvis=(0, 0, .66), feet=((-.1, -.3, .1), (.1, -.3, .1)), hands=((-.16, -.2, .72), (.16, -.2, .72)), top='#e58a9c', trim='#fff0d8', sash=None, legs='#b3231c', shoe='#c9322a', hs=.46,
               head_=dict(hair='bob' if on else 'shaggy', slim=.5, look=(0, 0)), headrot=(0, 0, .06), st=.0095 * ST)
    sheet = mat('sheet', '#eef4f6', .6, sheen=.4, bump=.06, bscale=50)
    edge_ = mat('sheetb', '#2a8a80', .5, sheen=.3)

    def cape(u, v):
        a = u * 2 * pi
        w = .085 + .36 * v ** .62
        f = 1 + .05 * v * math.cos(a * 11 + .6) + .03 * v * math.sin(a * 5)
        lap = .2 * v ** 2 * max(0, math.cos(a)) ** 2
        return (w * f * math.sin(a), -(w * .92 * f + lap) * math.cos(a), 1.17 - .03 * math.cos(a) - .16 * v ** .5 - .52 * v ** 1.6 + .1 * v * max(0, math.cos(a)) ** 2)
    grid('cape', 150, 40, cape, sheet, parent=K, solid=.01)
    grid('capeb', 150, 4, lambda u, v: tuple(np.array(cape(u, .93 + .07 * v)) * [1.012, 1.012, 1] + [0, 0, .002]), edge_, parent=K, solid=.008)
    tube('neck', [(.1 * math.sin(a), -.1 * math.cos(a), 1.165 - .03 * math.cos(a)) for a in np.linspace(0, 2 * pi, 25)[:-1]], .022, edge_, K, cyclic=True)
    # the hairdresser
    hr, hl = np.array([-.3, -.4, 1.4]), np.array([.2, -.42, 1.12])
    B = person((.66, .12, 0), -.5, 1.06, hands=(tuple(hr), tuple(hl)), grips=((.2, -.5, .8), (.1, -.9, .3)), elbows=((-1, .2, -.5), (1, .2, -.5)), lean=(-.04, -.05, 1), top='#f0e2c0', trim='#1f8f86', sash='#c9322a', skirt=('#1f6f76', '#e2a93a'),
               head_=dict(hair='bun', slim=1, lady=True, look=(-.14, -.26)), headrot=(.12, .0, -.1), st=.0095 * ST)
    scissors(B, tuple(hr + [-.03, -.06, .12]), (1.35, 0, .75), 1.35, .36)
    comb(B, tuple(hl + [-.1, -.03, .07]), (pi / 2, .25, .5), 1.1)
    # a boy with the mirror
    hm = np.array([-.3, -.3, .98])
    Y = person((-1.25, -.75, 0), .42, .84, hands=(tuple(hm), (.17, -.14, .86)), grips=((.05, 0, 1), (0, 0, 1)), elbows=((-1, .2, -.6), (1, .3, -.3)), top='#2f669c', trim='#f1c04a', sash=None, fur_=False, legs='#3a3440', hs=.45,
               head_=dict(hair='short' if on else 'shaggy', look=(-.2, -.12)), headrot=(.04, 0, -.3), st=.0095 * ST)
    handmirror(Y, tuple(hm + [0, -.02, .13]), (.1, .25, .85), 1.1)
    if on:
        locksoff(46, (.25, -.75, 0), .95, 3)
        locksoff(18, (-1.2, -.75, 0), .5, 5)
    # new clothes on a stand
    Rk = empty('rack', (2.05, -.35, 0), (0, 0, -.25), .98)
    for sd in (-1, 1):
        tube('up', [(sd * .78, 0, .05), (sd * .78, 0, 1.0), (sd * .78, 0, 1.86)], .035, rw, Rk)
        tube('ft', [(sd * .78, -.3, .03), (sd * .78, 0, .09), (sd * .78, .3, .03)], .035, rw, Rk)
        sphere('kn', .055, (sd * .78, 0, 1.9), gold(), parent=Rk, seg=20)
    tube('rail', [(-.95, 0, 1.79), (0, 0, 1.79), (.95, 0, 1.79)], .03, rw, Rk)
    tube('low', [(-.78, 0, .3), (0, 0, .3), (.78, 0, .3)], .025, rw, Rk)
    D.jacket('#b3231f', '#e8b64a', '#e9bd55', (-.36, 0, 1.13), .68, .2, Rk)
    D.jacket('#23568c', '#e8b64a', '#e7c873', (.4, 0, 1.13), .68, .1, Rk)
    for x in (-2.3, 2.3):
        L_ = lantern(.34, .9, tag='h')
        L_.location = (x, .35, 3.55)
        tube('hk', [(x, 1.5, 3.35), (x, .9, 3.72), (x, .35, 3.6)], .03, rw)
        tube('hp', [(x, 1.5, 0), (x, 1.5, 1.7), (x, 1.5, 3.4)], .045, rw)
        point((x, .1, 2.9), 8, '#ff9a4a', .25)


GB = [None, None]


# ---------- 4 rice: sweet rice pudding and honey ----------
def p4(on):
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    Z = .8
    R = 1.28
    lathe('top', [(0, Z), (R - .03, Z), (R, Z - .02), (R, Z - .07), (R - .06, Z - .1), (0, Z - .1)], (0, 0, 0), wood('tablew', '#a8402c', '#74241a', coat=.8, rough=.25), 128, cap=False)
    tube('tg', [(R * math.cos(a), R * math.sin(a), Z - .045) for a in np.linspace(0, 2 * pi, 49)[:-1]], .014, mat('goldpaint', '#e8b64a', .4, .5), cyclic=True, res=3)
    lathe('leg', [(.5, 0), (.52, .05), (.2, .14), (.13, .3), (.2, .55), (.42, Z - .1)], (0, 0, 0), rw, 48)
    T.pudding((0, -.28, Z), .98) if on else T.plate(.62 * .98, (0, -.28, Z), None, .14)
    T.honey((.83, -.52, Z), .86)
    T.tea((-.84, .2, Z), .9)
    dm = T.dumpling()
    dm.location = (0, 0, -40)
    T.steamer((.62, .42, Z), dm, .74, 2)
    T.oranges((-.02, .72, Z), .8)
    for a, sx, sy in ((0, -.78, -.72), (.3, .36, -1.02)):
        E = T.setting((sx, sy, Z), a)
        E.scale = (.72,) * 3
    for a, sx, sy in ((pi - .3, -.55, .86), (pi + .3, .55, .92)):
        E = T.setting((sx, sy, Z), a)
        E.scale = (.6,) * 3
    # grandmother, grandfather and a grandchild at the table
    low = dict(pelvis=(0, 0, .56), feet=((-.12, -.3, 0), (.12, -.3, 0)), legs_on=False, st=.0095 * ST)
    hd = ((-.26, -.34, .86), (.26, -.34, .86))
    person((-1.02, 1.42, 0), .18, 1.0, hands=hd, grips=((1, 0, 0), (1, 0, 0)), top='#7d2f48', trim='#e2a93a', sash=None, pattern='#e2a93a', fur_=True, head_=dict(hair='bun', haircol=OLD, slim=.8, lady=True, look=(.1, -.28)), headrot=(.1, 0, .0), **low)
    person((.02, 1.72, .12), 0, .84, hands=((-.3, -.3, 1.02), (.3, -.3, 1.02)), grips=((0, 0, 1), (0, 0, 1)), top='#c9322a', trim='#f1c04a', sash=None, fur_=True, hs=.46, head_=dict(hat=('#2f669c', 'w'), look=(0, -.3)), headrot=(.08, 0, 0), **low)
    person((1.08, 1.42, 0), -.2, 1.03, hands=hd, grips=((1, 0, 0), (1, 0, 0)), top='#1f6f76', trim='#e2a93a', sash=None, head_=dict(hair='short', haircol=OLD, look=(-.1, -.28)), headrot=(.1, 0, 0), **low)
    for x in (-1.02, 1.08):
        lathe('ch', [(0, .5), (.3, .5), (.32, .53), (.3, .56), (0, .56)], (x, 1.45, 0), rw, 40)
    # a small open pavilion over them
    for sx in (-2.15, 2.15):
        for sy in (-.9, 2.7):
            if sy < 0:
                continue
            cyl('pc', .13, 3.5, (sx, sy, 0), red(), 28)
            cyl('pb', .22, .25, (sx, sy, 0), stone(), 28, bv=.03)
    E = empty('pav', (0, 0, 0))
    beam(4.6, 3.35, 2.7, E, .36, .3)
    brackets(4.5, 3.6, 2.68, E, .42, 1.1)
    roof(5.9, 2.8, 1.1, .6, (0, 2.9, 3.85), (0, 0, 0), None, .2, E)
    lanternline((-2.1, 2.3, 3.25), (2.1, 2.3, 3.25), .35, 3, 1.05)
    for x in (-1.1, 0, 1.1):
        point((x, 1.9, 2.5), 5, '#ff9a4a', .25)


# ---------- 5 displays: fireworks at midnight ----------
BURSTS = [((.2, 11, 11.4), 4.3, ['#ff9a1f', '#ff3d1a'], 260), ((-5.2, 12, 8.6), 2.9, ['#ff2f74', '#ffc23a'], 190), ((5.2, 12, 8.9), 3.0, ['#1fa8e6', '#ffd25a'], 190), ((-4.4, 13, 14.6), 2.3, ['#4fd05a', '#ffe070'], 140), ((4.9, 13, 14.9), 2.3, ['#a763ff', '#ffc23a'], 140)]


def p5(on):
    # the pagoda on its island in the lake
    hill(0, 9.4, 3.9, 1.5, 77, 0, 0, '#3a2f63', .12)
    G.pagoda((0, 8.6, 1.2), .66, 5)
    for x, y, s in ((-2.1, 8.0, .9), (2.2, 8.2, .8)):
        pine((x, y, .55), s, int(x * 3) + 9)
    for i in range(0 if PANO else 5):
        a = -.9 + .45 * i
        L_ = lantern(.2, 1.0, tag='w', tassel=False)
        L_.location = (a * 4.4, 4.4 + 1.2 * math.cos(a * 2), .22)
        point((a * 4.4, 4.0 + 1.2 * math.cos(a * 2), .5), 5, '#ff9a4a', .2)
    # people on the quay, seen from behind, looking up
    kw = dict(st=.0095 * ST)
    side = ((-.3, -.02, .74), (.3, -.02, .74))
    person((-1.42, -1.2, 0), pi + .12, 1.02, hands=side, top='#2f669c', trim='#f1c04a', sash='#c9322a', legs='#2d2a33', head_=dict(hair='short'), headrot=(-.34, 0, 0), **kw)
    person((-.7, -1.25, 0), pi - .1, .97, hands=side, top='#c9322a', trim='#f1c04a', sash=None, skirt=('#f0dcb4', '#b3231c'), fur_=True, head_=dict(hair='bun', slim=1, lady=True), headrot=(-.34, 0, 0), **kw)
    person((0, -1.45, 0), pi, .76, hands=((-.36, -.1, 1.45), (.36, -.1, 1.45)), elbows=((-1, .1, -.2), (1, .1, -.2)), top='#e9a52a', trim='#c9322a', sash=None, fur_=True, hs=.45, legs='#7d2f48', puff=1.1, head_=dict(hat=('#b3231c', 'w')), headrot=(-.42, 0, 0), **kw)
    person((.72, -1.3, 0), pi + .1, .78, hands=((-.28, -.02, .74), (.2, -.34, 1.42)), top='#e58a9c', trim='#fff0d8', sash=None, skirt=('#1f8f86', '#e2a93a'), fur_=True, hs=.45, head_=dict(hair='buns'), headrot=(-.4, 0, .1), **kw)
    person((1.45, -1.2, 0), pi - .15, 1.0, hands=side, top='#1f6f76', trim='#e2a93a', sash=None, legs='#2d2a33', head_=dict(hair='short', haircol=OLD), headrot=(-.34, 0, 0), **kw)
    for x in (-2.6, 2.6):
        tube('lp', [(x, -.1, 0), (x, -.1, 1.6), (x, -.1, 2.9)], .05, mat('latt', '#7c231c', .45, coat=.3))
        tube('la', [(x, -.1, 2.8), (x, -.35, 2.95), (x, -.6, 2.85)], .03, mat('latt', '#7c231c', .45, coat=.3))
        L_ = lantern(.32, 1.0, tag='q')
        L_.location = (x, -.6, 2.85)
        point((x, -.9, 2.2), 14, '#ff9a4a', .3)
    if on:
        for i, (p, R_, c, n) in enumerate(BURSTS):
            T.burst(p, R_, c, i + 3, int(n * max(.6, DET)), s=.95, r=.0105 if not PANO else .013)
        area((0, 9, 12), (0, -2, 0), 7, 1100, '#ff9a5c')


# ---------- 6 dragons in the parade ----------
def dragonon(loc, rot, s, way, r0, style, poles, jaw=.34, look=(-.1, -.2), trim=None):
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
    a, b = M @ Vector((0, .35, .3)), M @ Vector((0, 1.7, .35))
    head(loc, rot, s, jaw=jaw, look=look, detail=.8 * DET, step_=.026 * min(ST, 1.4), style=style)
    body([tuple(a), tuple(b)] + way, r0, detail=.75 * DET, m=900, style=style)


def p6(on):
    gate((0, 4.4, 0), 0, scale=.82)
    men = ((-1.45, -1.35, 2.35, .32, 1, '#1f8f86'), (.35, -.25, 2.55, .2, -1, '#2f669c'), (2.0, -.55, 2.15, .1, 1, '#1f8f86'), (3.1, .75, 2.5, .05, -1, '#2f669c'))
    for x, y, top, r, ph, c in men:
        bearer((x, y, 0), r, top, 1.0 * ST, ph, top_=c)
    back = ((2.15, 2.1, 3.0, .05, 1), (.55, 3.3, 2.7, 0, -1))
    for x, y, top, r, ph in back:
        bearer((x, y, 0), r, top, 1.3 * ST, ph, top_='#c9322a')
    if on:
        dragonon((-1.5, -1.9, 2.85), (.1, 0, -.42), .62, [(.35, -.5, 3.05), (1.15, -.6, 2.3), (2.0, -.8, 2.4), (2.8, -.1, 3.0), (3.3, .4, 2.4), (3.8, 1.0, 2.1), (4.3, 1.2, 2.7), (4.5, 1.0, 3.5)], .42, 'dragon', None)
        dragonon((2.0, 1.5, 3.95), (.08, 0, -.2), .46, [(2.1, 3.0, 3.7), (1.3, 3.6, 3.2), (.5, 3.5, 2.9), (-.3, 3.7, 3.2), (-.9, 4.6, 3.6), (-.9, 6, 3.4)], .31, 'jade', None, look=(-.1, -.25))
    L_ = lantern(.36, .95, tag='g')
    L_.location = (0, 0, -40)
    for x in (-3.6, 3.6):
        inst(L_, (x, 3.6, 3.7), (0, 0, .2), 1.1)
        point((x, 3.1, 2.8), 14, '#ff9a4a', .3)
    scraps(260, 4.2, -4.3, 4, 5)


# ---------- 7 drums ----------
def bigdrum(loc, r, h, rot=0, s=1.0):
    E = empty('bd', loc, (0, 0, rot), s)
    drum((0, 0, 0), r, h, 0, E, sticks=False)
    gp = mat('goldpaint', '#e8b64a', .4, .5)
    z = .5 + h / 2
    for i in range(8):                                                      # golden clouds around it
        a = 2 * pi * i / 8 + .2
        R_ = r * 1.105
        tube('sp', [(R_ * math.cos(a + (.2 - .03 * t) * math.cos(t)), R_ * math.sin(a + (.2 - .03 * t) * math.cos(t)), z + r * (.2 - .03 * t) * math.sin(t)) for t in np.linspace(0, 5.6, 20)], .016, gp, E, res=2)
    return E


def beater(loc, rot, s, up, dn, on, r=.5, h=.6, top='#f0ddb4', vest='#c9322a', legs='#2f5d66', trim='#f1c04a', sash='#1f8f86', hd=None, hr=(0, 0, 0), skirt=None, dz=0.0, **kw):
    E = empty('beater', loc, (0, 0, rot), s)
    if on:
        bigdrum((0, -.5 - (r - .43), -.06 + dz), r, h, 0).parent = E
    up, dn = np.array(up), np.array(dn)
    sg = 1 if up[0] < 0 else -1
    a1, a2 = unit([.42 * sg, -.25, .8]), unit([-.45 * sg, -.5, -.5])
    first, second = ((up, a1), (dn, a2)) if sg > 0 else ((dn, a2), (up, a1))
    person((0, 0, 0), 0, 1, hands=(tuple(first[0]), tuple(second[0])), grips=(tuple(first[1]), tuple(second[1])), elbows=((-1, .1, -.35), (1, .1, -.35)), lean=(.05 * sg, -.06, 1), turn=.12 * sg,
           feet=((-.2, .02, 0), (.2, .06, 0)), top=top, vest=vest, trim=trim, sash=sash, legs=legs, skirt=skirt, head_=hd, headrot=hr, st=.0095 * ST, parent=E, **kw)
    rb = mat('ribbon', '#c3271f', .5, sheen=.4)
    for g, a in ((up, a1), (dn, a2)):
        tube('stick', [tuple(g - a * .09), tuple(g + a * .14), tuple(g + a * .34)], .021, mat('stickr', '#8f2a1c', .4, coat=.4), E, radii=[1, 1, .9])
        sphere('knob', .042, tuple(g + a * .36), mat('knobw', '#fff0d2', .6, sheen=.5), parent=E, seg=16)
        for k in (-1, 1):
            q = g - a * .09
            tube('rib', [tuple(q), tuple(q + [.05 * k, .05, -.05]), tuple(q + [.09 * k, .1, -.17]), tuple(q + [.07 * k, .15, -.3])], .011, rb, E, res=3)
    return E


def p7(on):
    # a low stage with a red carpet
    box('stage', (5.9, 3.0, .3), (0, .1, .15), stone(), .03)
    box('carpet', (5.5, 2.7, .03), (0, .08, .31), mat('carpet', '#b3231f', .85, sheen=.5, bump=.1, bscale=90), .01)
    bars('cb', [((0, -1.19, .33), (5.3, .05, .01)), ((0, 1.35, .33), (5.3, .05, .01)), ((-2.66, .08, .33), (.05, 2.5, .01)), ((2.66, .08, .33), (.05, 2.5, .01))], mat('goldpaint', '#e8b64a', .4, .5))
    beater((0, .55, .33), 0, 1.06, (-.42, -.22, 1.72), (.26, -.38, 1.36), on, .62, .66, hd=dict(band='#1f8f86', hair='up', look=(-.05, -.1)), hr=(.02, .06, -.12), dz=.06)
    beater((-1.85, .2, .33), .34, 1.0, (.42, -.22, 1.66), (-.22, -.38, 1.24), on, .43, .5, top='#c9322a', vest='#1f6f76', legs='#f0ddb4', sash='#f1c04a', hd=dict(band='#c9322a', hair='short', look=(.05, -.1)), hr=(.02, -.06, .14))
    beater((1.85, .2, .33), -.34, .97, (-.42, -.22, 1.66), (.24, -.38, 1.24), on, .43, .5, top='#f0ddb4', vest='#d98a3a', skirt=('#7a2438', '#e2a93a'), sash='#c9322a', hd=dict(hair='bun', slim=1, lady=True, look=(-.05, -.1)), hr=(.02, .06, -.14))
    # flags
    for i, (x, c) in enumerate(((-2.75, '#1f8f86'), (-1.0, '#d98a1c'), (1.0, '#d98a1c'), (2.75, '#1f8f86'))):
        tube('mast', [(x, 1.55, 0), (x, 1.55, 2.2), (x, 1.55, 4.2)], .045, mat('latt', '#7c231c', .45, coat=.3))
        sphere('mk', .09, (x, 1.55, 4.26), gold(), seg=20)
        fm = mat('flag' + c, c, .5, sheen=.5, bump=.05, bscale=80)
        grid('flag', 24, 40, lambda u, v: (x + .05 + .62 * u, 1.5 - .08 * math.sin(u * 5 + v * 4 + i), 4.1 - 2.5 * v - .1 * u), fm, solid=.012)
        bars('fe', [((x + .36, 1.42, 4.02 - .06), (.6, .03, .05)), ((x + .36, 1.42, 1.62), (.6, .03, .05))], mat('goldpaint', '#e8b64a', .4, .5))
        for k in range(1):
            text('fw', '春福'[i % 2], .54, (x + .36, 1.36, 2.85), mat('goldt2', '#ffdc8a', .4), depth=.01, font=BRUSH)
    L_ = lantern(.34, .95, tag='s')
    L_.location = (0, 0, -40)
    for x in (-2.0, 0, 2.0):
        inst(L_, (x, 1.3, 4.35), (0, 0, .2), 1.0)
        point((x, .8, 3.5), 12, '#ff9a4a', .3)
    tube('wire', [(-2.75, 1.5, 4.2), (-1.0, 1.4, 4.38), (1.0, 1.4, 4.38), (2.75, 1.5, 4.2)], .012, mat('latt', '#7c231c', .45, coat=.3))


# ---------- pictures ----------
def crop():
    if os.environ.get('CROP'):
        c = [float(v) for v in os.environ['CROP'].split(',')]
        q = bpy.context.scene.render
        q.use_border = q.use_crop_to_border = True
        q.border_min_x, q.border_max_x, q.border_min_y, q.border_max_y = c[0], c[1], 1 - c[3], 1 - c[2]


def at(dx, dy, f, *a):
    """Builds a place around its own zero and moves it."""
    old = set(bpy.data.objects)
    f(*a)
    for o in bpy.data.objects:
        if o not in old and o.parent is None:
            o.location.x += dx
            o.location.y += dy


DAY = dict(w=[(-1, '#c9a46a'), (-.02, '#ffe9bc'), (.3, '#ffe7b4'), (1, '#e9dcc0')], ws=.62, sun=((.5, .8, -.62), 3.3, '#ffe0b0', 4))
DUSK = dict(w=[(-1, '#5a4468'), (-.02, '#e79a80'), (.3, '#b98bb0'), (1, '#6f70b0')], ws=.55, sun=((.5, .8, -.55), .9, '#ffc59a', 8))
VIEW = {
    # light, camera, aim, lens, exposure, area lights
    'p1': (DAY, (-.6, -10.4, 2.35), (.05, 0, 1.95), 42, .05, ()),
    'p2': (DAY, (-.6, -11.4, 2.0), (.1, 0, 2.3), 39, .0, (((-3.5, -6, 4.5), (0, 0, 1.5), 3, 160, '#ffe9cc'),)),
    'p3': (DAY, (-.25, -6.3, 1.55), (.1, 0, 1.32), 41, .0, (((-2.8, -4.6, 4.2), (0, 0, 1), 2.4, 190, '#ffeed6'),)),
    'p4': (DAY, (0, -4.15, 2.3), (0, .2, 1.2), 37, .0, (((-2.6, -3.2, 4.2), (0, 0, .8), 2.2, 150, '#ffeed6'),)),
    'p5': (DUSK, (0, -7.9, 1.5), (0, 6, 5.3), 25, .25, (((-3, -7, 4), (0, -1.3, 1), 2.4, 160, '#ffc99a'),)),
    'p6': (DUSK, (-.5, -9.0, 1.5), (.05, 0, 2.55), 36, .25, (((-3.6, -6.4, 4.6), (-.8, -.8, 2), 2.4, 560, '#ffdfb8'), ((4.6, -4, 3.6), (1, 0, 2), 2.0, 260, '#ff9a5c'), ((.5, 5.4, 6.6), (0, 0, 2.4), 2.4, 380, '#ffe3b0'))),
    'p7': (DUSK, (-.1, -8.0, 1.75), (0, 0, 2.0), 40, .25, (((-3.2, -5.6, 4.4), (0, 0, 1.4), 2.4, 460, '#ffdfb8'), ((4.4, -3.6, 3.4), (.5, 0, 1.4), 2.0, 220, '#ff9a5c'), ((.5, 4.4, 5.4), (0, 0, 1.6), 2.4, 300, '#ffe3b0'))),
}
PLACE = {'p1': p1, 'p2': p2, 'p3': p3, 'p4': p4, 'p5': p5, 'p6': p6, 'p7': p7}


def close(k, on):
    if k == 'p1':
        hills(-9, 10, 19, 3, 5, 10.5, 3.0, .08, .0 if on else .55)
    elif k == 'p5':
        hills(-16, 17, 30, 6, 4, 7, 3.4, .2, 0, '#4a3a72')
        ground(-9, 9, -8, .2)
        quay(-9, 9, .1)
        w = mat('lake', '#1f2f66', .07, spec=.9, bump=.2, bscale=2.2, coat=.6)
        add('lake', [(-30, .3, -.5), (30, .3, -.5), (30, 34, -.5), (-30, 34, -.5)], [(0, 1, 2, 3)], w)
    else:
        ground(-9, 9, -8)
        if k in ('p2', 'p3'):
            hills(-12, 13, 20, 4 if k == 'p2' else 8, 6, 11, 3.0, .08, .22)
        elif k == 'p4':
            hills(-9, 10, 15, 12, 5, 8, 2.6, .08, .15)
        else:
            hills(-11, 12, 20, 14, 6, 10, 3.0, .12, 0, '#8a4f78')
            house(4.6, 3.4, 2.7, 2.3, (-5.6, 3.4, 0), .18, 1.5, 3)
            house(4.6, 3.4, 2.7, 2.3, (5.6, 3.4, 0), -.18, 1.5, 4)
        if k == 'p3':
            pine((-3.3, 2.6, 0), 1.5, 3)
            pine((3.6, 2.9, 0), 1.35, 6)
    PLACE[k](on)


# ---------- the whole scroll: day on the left, the night of the holiday on the right ----------
WHERE = {'p1': (-21, 0), 'p2': (-12.5, .6), 'p3': (-4.9, -.6), 'p4': (1.5, -.9), 'p5': (6.5, -1.3), 'p6': (14.1, 0), 'p7': (21.7, -.4)}
CAM = dict(loc=(0, -62, 16), target=(0, 0, 0), width=51.0, mid=(0, 0, 6.9))


def gobo():
    """Evening comes from left to right: a coloured veil high over the town."""
    d = Vector((.5, .8, -.62))
    zz = 34.0
    off = d.x / -d.z * zz
    o = grid('veil', 80, 2, lambda u, v: (-90 + 150 * u, -110 + 160 * v, zz), None)
    x = np.array([q.co[0] for q in o.data.vertices]) + off
    t = np.clip((x + 1.5) / 11, 0, 1)
    t = (t * t * (3 - 2 * t))[:, None]
    colored(o, np.concatenate([np.ones((len(x), 3)) * (1 - t) + np.array([.34, .3, .46]) * t, np.ones((len(x), 1))], 1))
    m = bpy.data.materials.new('veil')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    a, tr = n.new('ShaderNodeAttribute'), n.new('ShaderNodeBsdfTransparent')
    a.attribute_name = 'col'
    L(a.outputs['Color'], tr.inputs['Color'])
    L(tr.outputs[0], n.get('Material Output').inputs['Surface'])
    o.data.materials.append(m)
    o.visible_camera = o.visible_glossy = False


def pano(on):
    for x, h, sd in ((-23.5, 13.5, 1), (-13.2, 15, 2), (-6.0, 13.2, 3), (1.6, 14.6, 4), (16.5, 13.8, 5), (23.5, 14.8, 6)):        # far and pale
        n_ = np.clip((x - 1) / 9, 0, 1)
        massif(x, 27, .3 * h + 1.2, h, 700 + sd, haze=.7, snow=.5 if x < -16 and not on else .2, silk='#ffe3a0' if n_ < .3 else '#a678b4', foot=.45)
    for x, z_, s_, f in ((-17.6, 11.6, .62, 1), (-3.2, 13.2, .7, -1), (21.0, 13.6, .55, 1)):
        old = set(bpy.data.objects)
        cloud((x, 23, z_), s_, f)
        for o in set(bpy.data.objects) - old:
            o.visible_shadow = False
    for k, (x, y) in WHERE.items():
        at(x, y, PLACE[k], on)
    ground(-16.9, 27, -4.5, 9)
    kerb = mat('stonel', '#ded5c4', .7, bump=.2, bscale=12, var=.2)            # the garden lies in a stone bed
    box('bed', (11, 1.3, .5), (-22.2, -4.0, -.27), kerb, .02)
    box('kerb1', (10.6, .26, .62), (-22.0, -4.5, .06), kerb, .04)
    box('kerb2', (.26, 7.0, .5), (-16.72, -1.1, .0), kerb, .04)
    river(-27, 27)
    quay(-27, 27)
    rg = np.random.default_rng(21)
    x, i = -25.5, 0
    while x < 27:                                                             # the mountains, snow on the left before the spring comes
        h = rg.uniform(6.5, 11)
        if 3.5 < x < 11.5:
            h *= .62
        night = np.clip((x - 1) / 9, 0, 1)
        silk = '#f6cf70' if night < .3 else '#c98a86' if night < .8 else '#6a4a80'
        massif(x, 19 + rg.uniform(-2, 2), .33 * h + .9, h, 400 + i, haze=.1, snow=(.16 if on else .5) if x < -16 else .14, silk=silk)
        x += rg.uniform(3.0, 4.6)
        i += 1
    for x, y, s_, sd in ((-8.3, 3.4, 1.25, 3), (-1.4, 3.6, 1.35, 6), (4.9, 3.0, 1.2, 8), (10.1, 3.6, 1.3, 9), (-17.0, 3.2, 1.1, 12)):
        pine((x, y, 0), s_, sd)
    for x, y, r_, sd in ((-5.0, 6.4, .02, 3), (19.5, 5.6, -.05, 4), (24.6, 5.4, -.1, 7)):
        house(4.8, 3.2, 2.6, 2.2, (x, y, 0), r_, 1.4, sd)
    # people with lanterns and the lion dancers
    rnd = lantern(.24, .9, tag='p')
    rnd.location = (0, 0, -60)
    carrier((9.5, -3.5, 0), -.2, .78, 'lotus', 1.62, (.12, -.08), .7, st=ST, hs=.46, top='#e58a9c', trim='#fff0d8', sash=None, skirt=('#b3231c', '#e2a93a'), fur_=True, head_=dict(hair='buns', slim=.5))
    carrier((10.35, -3.0, 0), -.1, 1.0, 'fish', 1.85, (.08, .06), .85, st=ST, side=-1, top='#7d2f48', trim='#e2a93a', sash=None, legs='#2d2a33', head_=dict(hair='short'))
    carrier((11.2, -3.5, 0), -.1, .97, rnd, 1.75, (.08, .08), .95, st=ST, top='#1f7a6a', trim='#e2a93a', sash=None, skirt=('#f0dcb4', '#b3231c'), pattern='#e2a93a', fur_=True, head_=dict(hair='long', slim=1, lady=True))
    lion((17.75, -3.3, 0), -.35, .95, .7 * DET, ST, look=(.1, -.06), face_look=(.1, 0), headrot=(0, 0, .2), backyaw=.5)
    for i in range(13):                                                       # lights on the river
        a, b = rg.uniform(3, 25), rg.uniform(-9.2, -5.9)
        E = onpole((a, b, -.55), 'lotus', .02, (0, 0), .9, 2.5, None, .002)
    for x in np.arange(5.5, 25, 3.2):
        point((x, -2.4, 3.6), 46, '#ffb878', .5)
    for x in (12.5, 21.5):
        area((x - 2, -9, 7), (x, 0, 1.6), 3, 900, '#ffd2a0')


def panocam(w, h):
    c = CAM
    o = camera(c['loc'], c['mid'], 50)
    dist = (Vector(c['mid']) - Vector(c['loc'])).length
    o.data.lens = 36 * dist / c['width']
    o.data.clip_end = 400


if __name__ == '__main__':
    k, on, out, w, h, spp = sys.argv[1], int(sys.argv[2]), sys.argv[3], *map(int, sys.argv[4:7])
    t = time.time()
    reset(3)
    if k == 'pano':
        pano(on)
        gobo()
        world(DAY['w'], DAY['ws'])
        sun(*DAY['sun'])
        panocam(w, h)
        ex = .05
    else:
        L, cam, aim, lens, ex, areas = VIEW[k]
        close(k, on)
        world(L['w'], L['ws'])
        sun(*L['sun'])
        for a in areas:
            area(*a)
        camera(cam, aim, lens, focus=(aim[0], -1.2 if k == 'p5' else -.4, aim[2]), fstop=8)
    setup(w, h, spp, ex)
    crop()
    print('build', round(time.time() - t))
    render(out, alpha=True)
    print('all', round(time.time() - t))
