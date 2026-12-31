"""Paragraph 3, New Year's Eve: the big traditional meal, rice pudding and honey, midnight and fireworks."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *
from door import vase, fu


def emis(name, c, s):
    return mat(name, c, .5, emit=c, estr=s)


def burst(loc, R, cols, seed=1, n=150, face=(0, -1, 0), s=6, droop=.18, r=.01):
    """A firework: streaks of light from one point, bending down, brighter at the ends."""
    rg = np.random.default_rng(seed)
    d = rg.normal(size=(n, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    k = 10
    for ci, c in enumerate(cols):
        D = d[ci::len(cols)]
        N = len(D)
        ln = R * rg.uniform(.82, 1.03, N) * (1 - .28 * (ci % 2))
        t = np.linspace(.22, 1, k)[None, :, None]
        P = np.array(loc)[None, None] + D[:, None] * t * ln[:, None, None] + np.array([0, 0, -droop * R])[None, None] * t ** 2
        cu = bpy.data.hair_curves.new('burst')
        cu.add_curves([k] * N)
        cu.position_data.foreach_set('vector', P.astype(np.float32).ravel())
        rad = (r * R * (.25 + .95 * t[0, :, 0] ** 2))[None].repeat(N, 0).astype(np.float32).ravel()
        at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT')
        at.data.foreach_set('value', rad)
        cu.materials.append(emis('fw' + c, c, s))
        o = bpy.data.objects.new('burst', cu)
        bpy.context.collection.objects.link(o)
        for p in P[:, -1]:
            pass
    for i in range(0, n, 2):
        c = cols[i % len(cols)]
        e = np.array(loc) + d[i] * R * 1.0 * (1 - .28 * ((i % len(cols)) % 2)) + np.array([0, 0, -droop * R])
        sphere('spk', .022 * R, tuple(e), emis('fwt' + c, c, s * 1.5), seg=10)


def plate(r, loc, parent=None, rise=.16):
    """A china plate, the pattern on its rim."""
    o = lathe('plate', [(0, .02), (r * .55, .02), (r * .66, .03), (r * .9, rise * r * .72 + .01), (r * .955, rise * r * .9 + .01), (r * .975, rise * r + .01), (r, rise * r + .02), (r * .97, rise * r + .004), (r * .62, 0), (0, 0)], loc, paint('china', .12, 1, 0), 128, parent=parent, cap=False)
    md = o.modifiers.get('es')
    if md:
        o.modifiers.remove(md)
    subsurf(o, 1)
    co = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    q = np.hypot(co[:, 0], co[:, 1]) / r
    col = np.tile(np.array(srgb('#f6f7f8')), (len(co), 1))
    col[q > .975] = srgb('#234f9c')
    at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', col.astype(np.float32).ravel())
    # little scrolls on the rim
    b = mat('blue', '#234f9c', .15, coat=1)
    n = int(r * 60)
    its = []
    for i in range(n):
        a = 2 * pi * i / n
        rr, z = r * .83, rise * r * .53 + .024
        p = [(rr + .035 * r * math.cos(t) * (1 - .5 * t / 5), .06 * r * math.sin(t) * (1 - .5 * t / 5)) for t in np.linspace(0, 4.6, 8)]
        its.append([((x) * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z + (x - rr) * .5) for x, y in p])
    for p in its:
        tube('scr', p, .0045 * r / .3, b, parent or None, loc=loc if not parent else loc, res=1)
    return o


def pudding(loc, s=1):
    """Sweet 'eight treasures' rice pudding: a dome of rice with dates, seeds and dried fruit."""
    E = empty('pud', loc, (0, 0, 0), s)
    plate(.62, (0, 0, 0), E, .14)
    rg = np.random.default_rng(6)
    R, H = .4, .3
    sphere('core', 1, (0, 0, .04), mat('rice0', '#ead9b8', .4, coat=.5), (R * .97, R * .97, H * .97), parent=E, seg=48)
    rice = mat('rice', '#f8efd8', .3, coat=.7, sss=.25)
    g = sphere('grain', 1, (0, 0, -30), rice, (.03, .0125, .0125), seg=12)
    for i in range(2600):
        a, t = rg.uniform(0, 2 * pi), math.acos(rg.uniform(.02, 1))
        n = Vector((math.sin(t) * math.cos(a) / R, math.sin(t) * math.sin(a) / R, math.cos(t) / H)).normalized()
        p = Vector((R * math.sin(t) * math.cos(a), R * math.sin(t) * math.sin(a), .04 + H * math.cos(t)))
        q = n.to_track_quat('Z', 'Y') @ Euler((rg.uniform(-.25, .25), rg.uniform(-.25, .25), rg.uniform(0, pi))).to_quaternion()
        c = g.copy()
        bpy.context.collection.objects.link(c)
        c.parent = E
        c.location, c.rotation_euler = p + n * .004, q.to_euler()

    def on(t, a, src, k=1, rot=0, lift=.012):
        n = Vector((math.sin(t) * math.cos(a) / R, math.sin(t) * math.sin(a) / R, math.cos(t) / H)).normalized()
        p = Vector((R * math.sin(t) * math.cos(a), R * math.sin(t) * math.sin(a), .04 + H * math.cos(t))) + n * lift
        u = Vector((math.cos(a) * math.cos(t), math.sin(a) * math.cos(t), -math.sin(t)))
        c = src.copy()
        bpy.context.collection.objects.link(c)
        c.parent = E
        M = Matrix((u, n.cross(u), n)).transposed()
        c.rotation_euler = (M @ Euler((0, 0, rot)).to_matrix()).to_euler()
        c.location = p
        c.scale = tuple(v * k for v in src.scale)
    date = subsurf(sphere('date', 1, (0, 0, -30), mat('dater', '#8f1c16', .25, coat=.9, bump=.6, bscale=7), (.072, .043, .036), seg=32), 0)
    lotus = sphere('lotus', 1, (0, 0, -30), mat('lotus', '#f3dfae', .35, coat=.6), (.031, .031, .031), seg=20)
    rais = sphere('rais', 1, (0, 0, -30), mat('rais', '#8a9a3a', .3, coat=.7, bump=.5, bscale=12), (.034, .021, .02), seg=20)
    cher = sphere('cher', 1, (0, 0, -30), mat('cher', '#d3202c', .12, coat=1, sss=.2), (.047, .047, .047), seg=28)
    apr = sphere('apr', 1, (0, 0, -30), mat('apr', '#ef9226', .25, coat=.8, sss=.2), (.058, .04, .014), seg=24)
    on(0, 0, cher, 1.25)
    for i in range(8):
        a = 2 * pi * i / 8
        on(.33, a, lotus)
        on(.62, a + pi / 8, date, .95)
        on(.62, a, apr, .9)
        on(.98, a, cher, .82)
        on(.98, a + pi / 8, rais, 1.1)
        on(1.27, a + pi / 8, date, .95, pi / 2)
        on(1.27, a, lotus, 1.05)
    # syrup on the plate
    lathe('syr', [(.0, .03), (.41, .032), (.47, .026)], (0, 0, 0), mat('syrup', '#d98a1c', .05, coat=1, trans=.5, sss=.2), 64, parent=E, cap=False, wob=lambda a, t: 1 + .035 * math.sin(a * 5) * t)
    return E


def honey(loc, s=1):
    E = empty('honey', loc, (0, 0, 0), s)
    glass = mat('jar', '#fdfefe', .02, trans=1, ior=1.3, coat=.4)
    hon = mat('honeym', '#f0940f', .05, coat=1, trans=.35, sss=.6, emit='#e67a06', estr=.18)
    lathe('hon', [(0, .02), (.15, .02), (.19, .06), (.2, .15), (.18, .25), (.0, .255)], (0, 0, 0), hon, 64, parent=E, cap=False)
    lathe('jar', [(0, 0), (.16, 0), (.205, .05), (.215, .16), (.19, .28), (.15, .33), (.155, .37), (.14, .37), (.135, .335), (.18, .27), (.2, .16), (.19, .06), (.15, .015), (0, .015)], (0, 0, 0), glass, 64, parent=E, cap=False)
    lb = grid('label', 24, 6, lambda u, v: (.2165 * math.sin((u - .5) * 1.5), -.2165 * math.cos((u - .5) * 1.5), .1 + .12 * v), mat('redpaper', '#c22a22', .6, bump=.12, bscale=60), parent=E, solid=.003)
    text('hl', 'HONEY', .058, (0, -.222, .16), mat('goldt2', '#ffdc8a', .4), depth=.002, font=GOLOS, parent=E)
    w = wood('dip', '#d49a58', '#a56a30', axis='z')
    D = empty('dip', (.02, .0, .3), (-.25, .5, 0), 1, E)
    tube('ds', [(0, 0, -.03), (0, 0, .2), (0, 0, .42)], .012, w, D)
    lathe('dh', sum([[(.03, z), (.048 - abs(i - 3) * .004, z + .006), (.048 - abs(i - 3) * .004, z + .014), (.03, z + .02)] for i, z in enumerate(np.arange(-.12, .02, .021))], []), (0, 0, 0), w, 32, parent=D)
    return E


def fish(loc, rot, s=1):
    """A whole steamed fish on a long plate, with spring onions."""
    E = empty('fish', loc, (0, 0, rot), s)
    p = plate(.6, (0, 0, 0), E, .1)
    p.scale = (1.25, .72, 1)
    for o in list(E.children):
        if o.name.startswith('scr'):
            o.scale = (1.25, .72, 1)

    def f(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        w = np.interp(x, [-.6, -.5, -.3, .0, .25, .42], [.02, .09, .14, .145, .08, .04])
        d = (np.hypot(y / 1.0, z / .62) - w) * .6
        d = np.maximum(d, np.abs(x + .08) - .5)
        t = np.maximum(np.abs(y) - (.035 + np.clip(x - .4, 0, 1) * .75), np.maximum(np.abs(z) - .018, np.abs(x - .5) - .12))
        d = smin(d, t, .03)
        fin = np.maximum(np.maximum(np.abs(y - .13) - .055 - .03 * np.sin(x * 60), np.abs(z) - .012), np.abs(x + .1) - .2)
        d = smin(d, fin, .02)
        d = smin(d, ell(P, (-.42, -.0, .06), (.12, .1, .05)), .04)
        for q in (-.18, -.05, .08):
            d = smax(d, -cap(P, (q - .05, -.09, .1), (q + .05, .09, .1), .02), .012)
        return d

    def c(P):
        x, y, z = P.T
        a, b = np.array(srgb('#b4502a')[:3]), np.array(srgb('#e8b27a')[:3])
        k = np.clip(np.sin(x * 38) * np.sin(y * 38 + x * 38) * .5 + .5, 0, 1)
        col = a * (.75 + .4 * k[:, None])
        col = blend(col, b, step(-y, .02, .12) * .7)
        for q in (-.18, -.05, .08):
            dd = cap(P, (q - .05, -.09, .1), (q + .05, .09, .1), .02)
            col = blend(col, np.array(srgb('#fbe6cf')[:3]), 1 - step(dd, .003, .014))
        return col
    o = mesh_from(f, c, (-.66, -.36, -.12), (.66, .36, .13), .01, 'fishm', paint('glaze', .18, 1, .25), E)
    o.location = (0, 0, .1)
    for yy in (0,):
        sphere('eye', .022, (-.5, -.045, .16), mat('eyew', '#fbf6ec', .12, coat=1), parent=E, seg=16)
        sphere('pp', .013, (-.503, -.05, .176), mat('pupil', '#0d0608', .05, coat=1), parent=E, seg=12)
    rg = np.random.default_rng(3)
    gr, wh = mat('onion', '#4f9a3c', .35, coat=.4), mat('onionw', '#eef3d6', .35, coat=.4)
    ch = mat('chili', '#d42a1e', .2, coat=.8)
    for i in range(46):
        x, y = rg.uniform(-.32, .3), rg.normal(0, .05)
        a = rg.uniform(0, pi)
        l = rg.uniform(.05, .1)
        z = .195 + rg.uniform(0, .035)
        tube('sp', [(x - l * math.cos(a), y - l * math.sin(a), z - .015), (x, y, z + .012), (x + l * math.cos(a), y + l * math.sin(a), z - .015)], .0055, [gr, gr, wh, ch][i % 4], E, res=2)
    for i in range(7):
        a = 2 * pi * i / 7 + .3
        lathe('lem', [(0, 0), (.07, 0), (.075, .006), (.07, .012), (0, .012)], (.62 * math.cos(a), .33 * math.sin(a), .05), mat('lemon', '#f3cf3a', .3, coat=.6), 28, (.3 * math.sin(a), -.3 * math.cos(a), 0), parent=E)
    return E


def dumpling():
    """One folded dumpling."""
    m = mat('dough', '#f7ead0', .35, coat=.5, sss=.3)

    def fn(u, v):
        a = (u - .5) * pi * .94
        q = math.cos(a) ** .6
        th = v * pi
        x = math.sin(a) * .085
        y = -.04 * q * math.cos(th) * (1 - .1 * math.sin(th)) + .03 * math.sin(a) ** 2
        z = .055 * q * math.sin(th) ** .9
        if .42 < v < .58:
            z += .017 * q
            y += .006 * math.sin(u * 46) * q
        return (x, y, z)
    o = grid('dump', 60, 25, fn, m, sub=0, solid=.004)
    bpy.context.view_layer.update()
    return join([o], 'dumpling')


def steamer(loc, d, s=1, layers=1):
    E = empty('steam', loc, (0, 0, 0), s)
    bam = wood('bam', '#dcb274', '#b98a4a', scale=2)
    rng = random.Random(4)
    for k in range(layers):
        z = k * .13
        lathe('ring', [(.33, z), (.35, z), (.35, z + .12), (.33, z + .12), (.33, z)], (0, 0, 0), bam, 80, parent=E, cap=False)
        for zz in (.012, .095):
            lathe('b', [(.35, z + zz), (.36, z + zz), (.36, z + zz + .02), (.35, z + zz + .02)], (0, 0, 0), wood('bam2', '#c08f4e', '#8f632c', scale=2), 80, parent=E, cap=False)
    z = (layers - 1) * .13 + .04
    lathe('bt', [(0, z), (.33, z)], (0, 0, 0), bam, 48, parent=E, cap=False)
    lathe('leafb', [(0, z + .008), (.29, z + .01)], (0, 0, 0), mat('cab', '#a9cf7a', .5, bump=.5, bscale=7), 60, parent=E, cap=False, wob=lambda a, t: 1 + .05 * math.sin(a * 9))
    for i in range(6):
        a = 2 * pi * i / 6
        inst(d, (.19 * math.cos(a), .19 * math.sin(a), z + .015), (0, 0, a + pi / 2 + rng.uniform(-.2, .2)), 1.12, E)
    inst(d, (0, 0, z + .02), (0, 0, .6), 1.12, E)
    return E


def oranges(loc, s=1):
    E = empty('or', loc, (0, 0, 0), s)
    vase([(0, 0), (.11, 0), (.12, .03), (.1, .05), (.2, .11), (.27, .2), (.255, .2), (.18, .12), (0, .08)], E, bands=(.05, .16, .95))
    m = mat('mand', '#f08519', .35, coat=.4, bump=.25, bscale=55, sss=.15)
    lf = mat('leafd', '#3c7a3f', .4, coat=.3, var=.4, color2='#1f5230')
    P = [(.115 * math.cos(a), .115 * math.sin(a), .215) for a in np.linspace(0, 2 * pi, 6)[:-1]] + [(.065 * math.cos(a + .5), .065 * math.sin(a + .5), .34) for a in np.linspace(0, 2 * pi, 4)[:-1]] + [(0, 0, .45)]
    for i, p in enumerate(P):
        o = lathe('m', [(0, -.075), (.05, -.066), (.083, -.02), (.08, .03), (.05, .062), (.018, .068), (0, .058)], p, m, 40, (.3 * math.sin(i * 2.1), .3 * math.cos(i * 1.7), i), parent=E, sub=1)
        if i > 4:
            for q in (-.5, .6):
                grid('lf', 5, 8, lambda u, v: ((u - .5) * .06 * math.sin(pi * min(.98, v * .95 + .03)) ** .7, v * .13, .03 * math.sin(v * 2.4)), lf, parent=E, loc=(p[0], p[1], p[2] + .066), rot=(0, 0, i * 2 + q * 2), sub=1)
    return E


def tea(loc, s=1):
    E = empty('tea', loc, (0, 0, 0), s)
    vase([(0, 0), (.1, 0), (.12, .02), (.19, .1), (.2, .18), (.15, .27), (.08, .3), (.075, .31), (0, .31)], E, bands=(.05, .12, .9))
    vase([(.09, .3), (.085, .325), (.04, .35), (.02, .36), (.03, .385), (.02, .41), (0, .415)], E, bands=(.1, .9))
    ch = mat('chinaw', '#f6f7f8', .12, coat=1)
    tube('spout', [(-.17, 0, .12), (-.27, 0, .17), (-.31, 0, .27), (-.35, 0, .32)], .035, ch, E, radii=[1.3, .9, .7, .6])
    tube('hnd', [(.15, 0, .26), (.27, 0, .29), (.32, 0, .19), (.26, 0, .09), (.17, 0, .08)], .018, mat('blue', '#234f9c', .15, coat=1), E)
    return E


def setting(loc, rot, parent=None):
    """Bowl, spoon and chopsticks for one guest."""
    E = empty('set', loc, (0, 0, rot), 1, parent)
    plate(.2, (0, 0, 0), E, .1)
    vase([(0, .03), (.06, .03), (.07, .045), (.11, .08), (.135, .14), (.125, .14), (.1, .085), (0, .065)], E, bands=(.06, .14, .95))
    red, gold = mat('chop', '#8f1b17', .25, coat=.7), mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    box('rest', (.09, .035, .022), (.3, .12, .012), mat('chinaw', '#f6f7f8', .12, coat=1), .01, parent=E)
    for q in (-.012, .012):
        tube('cs', [(.3 + q, -.24, .012), (.3 + q, .0, .02), (.3 + q * .7, .2, .03)], .0075, red, E, radii=[1.15, 1, .6])
        cyl('cg', .0092, .05, (.3 + q, -.24, .012), gold, 12, (-pi / 2, 0, 0), .001, parent=E)
    vase([(0, 0), (.035, 0), (.045, .02), (.055, .075), (.048, .075), (0, .06)], E, (-.28, .1, 0), bands=(.1, .92))
    lathe('teaw', [(0, .06), (.049, .06)], (-.28, .1, 0), mat('teaw', '#b8742a', .05, coat=1), 32, parent=E, cap=False)
    return E


def clock(loc, r=.42):
    """Midnight on the wall."""
    E = empty('clock', loc)
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    gold, ink = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22), mat('ink2', '#1a0d0c', .45)
    lathe('rim', [(r * .86, .0), (r * 1.12, .0), (r * 1.12, .06), (r * 1.0, .1), (r * .9, .06)], (0, 0, 0), rw, 80, (pi / 2, 0, 0), parent=E, cap=False)
    lathe('rim2', [(r * .87, .05), (r * .9, .075), (r * .93, .05)], (0, 0, 0), gold, 80, (pi / 2, 0, 0), parent=E, cap=False)
    lathe('face', [(0, .03), (r * .9, .03)], (0, 0, 0), mat('face', '#fbf3df', .5), 64, (pi / 2, 0, 0), parent=E, cap=False)
    for i in range(1, 13):
        a = pi / 2 - i * pi / 6
        text('n', str(i), r * .25, (r * .69 * math.cos(a), -.034, r * .69 * math.sin(a)), ink, depth=.002, font=GOLOS, parent=E)
    for ln, w, a in ((.46, .03, .0), (.7, .02, -.0)):
        box('hand', (r * w * 2.4, .006, r * ln), (0, -.045 - .012 * (w < .03), r * ln / 2 - .02), ink if w > .025 else mat('scis', '#c42f2a', .3, coat=.6), .002, parent=E)
    sphere('hub', r * .06, (0, -.055, 0), gold, (1, .5, 1), parent=E, seg=20)
    return E


def scene():
    red, gold = mat('col', RED, .32, coat=.5), mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    wall = mat('wallr', '#ecc67c', .85, bump=.1, bscale=10, var=.2, color2='#dcae5c')
    yw = 2.9
    R, zc, xc = 1.2, 2.5, .62
    w = box('wall', (12, .3, 5), (0, yw, 2.5), wall, 0)
    c = cyl('hole', R, 2, (xc, yw + 1, zc), None, 96, (pi / 2, 0, 0))
    bo = w.modifiers.new('bo', 'BOOLEAN')
    bo.object, bo.operation, bo.solver = c, 'DIFFERENCE', 'EXACT'
    c.hide_render = True
    # round window with a wooden frame and lattice
    ring = lambda r, y, t, m: tube('ring', [(xc + math.cos(a) * r, y, zc + math.sin(a) * r) for a in np.linspace(0, 2 * pi, 33)[:-1]], t, m, cyclic=True, res=5)
    ring(R + .06, yw - .17, .1, rw)
    ring(R + .19, yw - .15, .03, gold)
    ring(R * .56, yw - .05, .028, rw)
    for i in range(8):
        a = 2 * pi * i / 8 + pi / 8
        tube('sp', [(xc + math.cos(a) * q, yw - .05, zc + math.sin(a) * q) for q in (R * .56, R * .8, R)], .026, rw)
    box('dado', (12, .1, 1.0), (0, yw - .18, .5), rw, .02)
    for sd in (-4.4, -1.35, 2.45, 4.6):
        cyl('col', .15, 5, (sd, yw - .25, 0), red, 40)
        cyl('cb', .2, .22, (sd, yw - .25, 0), mat('stone', '#cfc6b8', .75, bump=.25, bscale=12, var=.3), 40, bv=.03)
    clock((3.2, yw - .2, 2.72), .43)
    beam(12, 3.95, yw - .2, None, .36, .24)
    # night outside: roofs and fireworks
    sky = add('sky', [(-30, 34, -6), (30, 34, -6), (30, 34, 26), (-30, 34, 26)], [(0, 1, 2, 3)], None)
    m = bpy.data.materials.new('night')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    n.remove(n.get('Principled BSDF'))
    e = n.new('ShaderNodeEmission')
    tc, sx, mr, rr = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMapRange'), n.new('ShaderNodeValToRGB')
    L(tc.outputs['Object'], sx.inputs[0])
    L(sx.outputs['Z'], mr.inputs[0])
    mr.inputs[1].default_value, mr.inputs[2].default_value = -1, 16
    L(mr.outputs[0], rr.inputs[0])
    rr.color_ramp.elements[0].color, rr.color_ramp.elements[1].color = srgb('#7a5a94'), srgb('#1a2a5e')
    L(rr.outputs[0], e.inputs[0])
    e.inputs[1].default_value = .9
    L(e.outputs[0], n.get('Material Output').inputs[0])
    sky.data.materials.append(m)
    for x, y, r_, h_ in ((-1.0, 13, .12, 2.6), (5.0, 14, -.1, 2.9), (11, 15, .1, 2.4)):
        house(5, 4, 2.4, 2.0, (x, y, -5.15), r_, 1.0, int(x * 3), '#d9c7a6', floors=2)
    burst((3.7, 26, 5.2), 2.7, ['#ff9a1f', '#ff3a22'], 1, 170, s=2.4)
    burst((8.6, 28, 5.6), 2.5, ['#35b4ff', '#ffd45e'], 2, 160, s=2.4)
    burst((6.4, 25, 1.9), 1.7, ['#ff4a94', '#ffc02e'], 3, 130, s=2.4)
    # round table
    lathe('top', [(0, .74), (1.68, .74), (1.74, .765), (1.74, .8), (1.7, .825), (0, .825)], (0, 0, 0), wood('tablew', '#7d3524', '#54200f', coat=.8, rough=.25), 128)
    lathe('ed', [(1.745, .772), (1.76, .782), (1.745, .793)], (0, 0, 0), gold, 128, cap=False)
    lathe('leg', [(.7, 0), (.72, .06), (.3, .16), (.2, .4), (.3, .66), (.8, .74)], (0, 0, 0), rw, 64)
    Z = .825
    lathe('susan', [(0, Z), (.3, Z), (.3, Z + .03), (.96, Z + .035), (.99, Z + .05), (.97, Z + .068), (0, Z + .068)], (0, -.02, 0), wood('susan', '#a4553a', '#7a3522', coat=.8, rough=.2), 128)
    ZZ = Z + .068
    pudding((.22, -.62, ZZ), 1.02)
    honey((.86, -.58, ZZ) if False else (.98, -.82, Z), 1.12)
    fish((-.18, .3, ZZ), .12, .86)
    dm = dumpling()
    dm.location = (0, 0, -30)
    steamer((.72, .12, ZZ), dm, .92, 2)
    oranges((.42, 1.22, Z), 1.1)
    tea((-.75, 1.1, Z), 1.05)
    for a in (-pi / 2 - .55, -pi / 2 + 1.42, .5, pi - .3, 1.95):
        q = 1.4
        setting((q * math.cos(a), q * math.sin(a), Z), a + pi / 2)
    # stools
    for a in (.35, 1.4, 2.4, -.55):
        x, y = 2.25 * math.cos(a), 2.25 * math.sin(a)
        lathe('st', [(.0, .47), (.27, .47), (.29, .5), (.27, .53), (0, .53)], (x, y, 0), rw, 48)
        sphere('cu', 1, (x, y, .555), mat('cush', '#b3231f', .6, sheen=.5, bump=.1, bscale=60), (.255, .255, .05), seg=40)
        for k in range(4):
            b = a + pi / 4 + k * pi / 2
            tube('sl', [(x + .22 * math.cos(b), y + .22 * math.sin(b), .48), (x + .28 * math.cos(b), y + .28 * math.sin(b), .25), (x + .24 * math.cos(b), y + .24 * math.sin(b), 0)], .03, rw)
    grid('floor', 2, 2, lambda u, v: ((u - .5) * 14, -5 + 9 * v, 0), wood('floorw', '#a5683f', '#7b4527', axis='x'))
    # lanterns above the table
    L_ = lantern(.36, .75)
    L_.location = (0, 0, -40)
    for x, y, z, s in ((-1.9, 1.7, 3.75, 1.0),):
        inst(L_, (x, y, z), (0, 0, x), s)
        point((x, y - .3, z - .8), 16, '#ff9f55', .25)


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    t = time.time()
    reset(5)
    scene()
    world([(-1, '#3a2a30'), (0, '#8a6a68'), (1, '#6a5a78')], .35)
    area((-1.2, -2.6, 4.0), (.2, 0, .8), 1.8, 170, '#ffe6c8')
    area((2.6, -1.4, 3.2), (.3, -.1, .9), 1.2, 70, '#ffdcb4')
    area((.55, 2.6, 2.4), (.2, 0, .9), 1.6, 40, '#a9b8ff')
    area((0, -1, 4.6), (0, 2.9, 2.2), 2.5, 60, '#ffe4c4')
    camera((-.95, -3.8, 2.5), (-.46, .3, 1.42), 30, focus=(.25, -.75, 1.05), fstop=4.5, shift=(-.02, 0))
    setup(w, h, spp, .3)
    print('build', time.time() - t)
    render(out)
    print('all', time.time() - t)
