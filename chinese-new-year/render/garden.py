"""Paragraph 1: a moon gate between winter and spring, the earth is waking up."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *


def nz(x, y, s=1.0, o=0):
    return noise.noise(Vector((x * s + o, y * s - o, o * .37)))


def gz(x, y):
    return .1 * nz(x, y, .35, 3) + .03 * nz(x, y, 1.3, 8)


def snow_h(x, y, melt=0.0):
    return .13 * (nz(x, y, .55, 21) + .4 * nz(x, y, 1.6, 5) - melt)


def blossom(m, r=.085, core='#f2c24a', n=5):
    parts = []
    for i in range(n):
        a = 2 * pi * i / n

        def pet(u, v):
            w = math.sin(pi * min(.98, v * .86 + .1)) ** .6 * .52
            x = (u - .5) * 2 * w
            return (x * r, v * r * 1.05, r * (.28 * v * v + .18 * abs(x) ** 2 * 4 * .3))
        parts.append(grid('pet', 7, 7, pet, m, rot=(0, 0, a), sub=1))
    g = mat('stamen%s' % core, core, .5)
    for i in range(9):
        a = 2 * pi * i / 9
        parts.append(tube('st', [(0, 0, 0), (.22 * r * math.cos(a), .22 * r * math.sin(a), .3 * r), (.34 * r * math.cos(a), .34 * r * math.sin(a), .42 * r)], .012 * r, g, res=1))
        parts.append(sphere('sb', .045 * r, (.34 * r * math.cos(a), .34 * r * math.sin(a), .43 * r), g, seg=8))
    bpy.context.view_layer.update()
    return join(parts, 'blossom')


def branch(p, d, ln, r, depth, out, rg):
    """Gnarled twig: collects tubes and places for the flowers."""
    pts, rad = [Vector(p)], [r]
    d = Vector(d).normalized()
    n = 6
    for i in range(n):
        d = (d + Vector((rg.uniform(-.32, .32), rg.uniform(-.2, .2), rg.uniform(-.26, .3)))).normalized()
        pts.append(pts[-1] + d * ln / n)
        rad.append(r * (1 - .62 * (i + 1) / n))
    out['tubes'].append((pts, rad))
    for i in range(1, n + 1):
        if depth > 0 and rg.random() < .85:
            s = Vector((rg.uniform(-1, 1), rg.uniform(-.5, .5), rg.uniform(-.3, 1.2)))
            branch(pts[i], d * .6 + s * .8, ln * rg.uniform(.4, .62), rad[i] * .7, depth - 1, out, rg)
        if r < .035:
            for _ in range(2 if depth == 0 else 1):
                if rg.random() < .62:
                    out['fl'].append((pts[i], Vector((rg.uniform(-1, 1), rg.uniform(-1.6, -.2), rg.uniform(-.2, 1)))))


def plum(p, d, ln=2.4, r=.07, depth=3, seed=1, flowers=None, buds=None, snow=True, size=1.0):
    rg = random.Random(seed)
    out = dict(tubes=[], fl=[])
    branch(p, d, ln, r, depth, out, rg)
    bark = mat('bark', '#4a3230', .85, bump=.5, bscale=16, var=.5)
    sn = mat('snow', '#f4f6fb', .7, sss=.3, bump=.05, bscale=30)
    for pts, rad in out['tubes']:
        tube('br', pts, 1, bark, radii=rad, res=3)
        if snow and rad[0] > .02:
            tube('sn', [q + Vector((0, 0, rr * .75)) for q, rr in zip(pts, rad)], 1, sn, radii=[max(0, .82 * rr * (.6 + .6 * rg.random())) for rr in rad], res=3)
    for q, dr in out['fl']:
        src = flowers if rg.random() < .74 else buds
        inst(src, tuple(q), tuple(dr.to_track_quat('Z', 'Y').to_euler()), size * rg.uniform(.75, 1.15))


def crocus(col, r=.05):
    m = mat('cro%s' % col, col, .5, sss=.2)
    parts = [tube('stem', [(0, 0, 0), (0, 0, .1)], .008, mat('stem', '#7da257', .6), res=2)]
    for k in range(6):
        a = 2 * pi * k / 6

        def pet(u, v, k=k):
            w = math.sin(pi * min(.97, v * .8 + .16)) ** .7 * .5
            x = (u - .5) * 2 * w
            q = r * (.12 + .62 * math.sin(v * 1.7) * (1 if k % 2 else .85))
            return (x * r * 1.3, q - .3 * r * x * x, .1 + v * r * 2.2)
        parts.append(grid('pet', 7, 8, pet, m, rot=(0, 0, a), sub=1))
    parts.append(cyl('st', .004, .09, (0, 0, .1), mat('stam', '#f09a22', .5), 8))
    leaf = mat('leaf', '#5d9147', .5)
    for k in range(5):
        a = 2 * pi * k / 5 + .4
        parts.append(tube('lf', [(0, 0, 0), (.03 * math.cos(a), .03 * math.sin(a), .09), (.09 * math.cos(a), .09 * math.sin(a), .13)], .007, leaf, res=1, radii=[1, .9, .15]))
    bpy.context.view_layer.update()
    return join(parts, 'crocus')


def narcissus(h=.3, r=.07):
    parts = []
    leaf = mat('leaf', '#5d9147', .5)
    white = mat('narw', '#fbf8ea', .5, sss=.2)
    yel = mat('nary', '#f3b024', .5, sss=.2)
    for i in range(4):
        a = random.uniform(-.7, .7)
        top = (random.uniform(-.09, .09), random.uniform(-.1, .0), h * random.uniform(.8, 1.08))
        parts.append(tube('stem', [(0, 0, 0), (top[0] * .4, top[1] * .4, top[2] * .6), top], .006, leaf, res=2))
        E = empty('e', top, (1.05 + random.uniform(-.2, .2), 0, a))
        for k in range(6):
            def pet(u, v):
                w = math.sin(pi * min(.98, v * .84 + .12)) ** .7 * .42
                x = (u - .5) * 2 * w
                return (x * r, v * r, r * (.12 * v + .3 * x * x))
            parts.append(grid('p', 6, 7, pet, white, parent=E, rot=(0, 0, pi / 3 * k), sub=1))
        parts.append(lathe('cup', [(.12 * r, 0), (.26 * r, .16 * r), (.33 * r, .4 * r), (.38 * r, .44 * r), (.3 * r, .4 * r), (.2 * r, .1 * r), (0, .06 * r)], (0, 0, 0), yel, 24, parent=E, wob=lambda a, t: 1 + .04 * math.sin(a * 9)))
    for k in range(9):
        a = random.uniform(0, 2 * pi)
        q = random.uniform(.04, .12)
        parts.append(tube('lf', [(0, 0, 0), (q * .5 * math.cos(a), q * .5 * math.sin(a), h * .55), (q * 1.4 * math.cos(a), q * 1.4 * math.sin(a), h * random.uniform(.7, .98))], .011, leaf, res=1, radii=[1, 1, .1]))
    bpy.context.view_layer.update()
    return join(parts, 'narcissus')


def pagoda(loc, s=1, n=5):
    E = empty('pag', loc, (0, 0, .35), s)
    red = mat('col', RED, .32, coat=.5)
    for i in range(n):
        k = 1 - i * .14
        z = i * 1.5
        box('b', (2 * k, 2 * k, 1.2), (0, 0, z + .6), mat('pagw', '#ead8bb', .8), .02, parent=E)
        its = [((q * k, 0, z + .6), (.12, 2.1 * k, 1.2)) for q in (-1, 1)] + [((q * .5 * k, 0, z + .6), (.08, 2.08 * k, 1.2)) for q in (-1, 0, 1)]
        bars('c', its, red, E)
        roof(3.4 * k, 3.4 * k, .7 * k, .4, (0, 0, z + 1.16), (0, 0, 0), None, .22, E, hang=False, ridge=False)
        roof(3.4 * k, 3.4 * k, .7 * k, .4, (0, 0, z + 1.16), (0, 0, pi / 2), None, .22, E, hang=False, ridge=False)
    tube('spire', [(0, 0, n * 1.5 + .2), (0, 0, n * 1.5 + 1.7)], .09, mat('goldleaf', '#eab040', .3, .82), E, radii=[1.4, .3])


def scene():
    rg = np.random.default_rng(4)
    # ground: young grass, over it the last snow
    grass = mat('grass', '#6f9a48', .9, var=.6, color2='#8a7a4c', vscale=1.2, bump=.3, bscale=14)
    sn = mat('snow', '#f4f6fb', .7, sss=.3, bump=.05, bscale=30)
    grid('ground', 120, 160, lambda u, v: ((u - .5) * 16, -7 + 11 * v, gz((u - .5) * 16, -7 + 11 * v)), grass)

    def path(x, y):
        return abs(x - .12 * math.sin(y * .7)) - .95
    grid('snow', 300, 260, lambda u, v: ((u - .5) * 16, -7 + 7.2 * v, gz((u - .5) * 16, -7 + 7.2 * v) - .03 + max(-.05, snow_h((u - .5) * 16, -7 + 7.2 * v, .02 - .35 * min(0, path((u - .5) * 16, -7 + 7.2 * v))))), sn)
    # stones of the path
    st = mat('stonep', '#a69c92', .7, bump=.3, bscale=10, var=.35)
    for i in range(12):
        y = -6.6 + i * .78
        for sd in (-1, 1):
            o = lathe('slab', [(.0, 0), (.36, 0), (.4, .03), (.38, .07), (0, .075)], (.12 * math.sin(y * .7) + sd * .42 + rg.uniform(-.05, .05), y + .3 * (sd > 0), gz(0, y) - .01), st, 40, (0, 0, rg.uniform(0, 6)), (1.05, .92, 1), wob=lambda a, t, q=rg.uniform(0, 6): 1 + .05 * math.sin(a * 3 + q) + .03 * math.sin(a * 5 + 2 * q))
    # grass where the snow has gone
    N = 46000
    x, y = rg.uniform(-7, 5, N), rg.uniform(-5.6, 0, N)
    keep = np.array([snow_h(a, b, .02) < .025 and path(a, b) > .3 * q * q * q - .12 for a, b, q in zip(x, y, rg.uniform(-1, 1, N))])
    x, y = x[keep], y[keep]
    P = np.stack([x, y, np.array([gz(a, b) for a, b in zip(x, y)])], 1)
    fur('grass', P, np.stack([rg.normal(0, .35, len(x)), rg.normal(0, .35, len(x)), np.ones(len(x))], 1), .13, furmat('furg', '#3f6b2b', '#a9cf62'), None, .0042, 5, (0, 0, -.1), .02, .3, 8, 3, .4)
    # flowers
    cr = [crocus(c) for c in ('#8d5fc0', '#b58ae0', '#f3c33c')]
    na = [narcissus() for _ in range(3)]
    for o in cr + na:
        o.location = (0, 0, -30)
    for i in range(150):
        a, b = rg.uniform(.9, 5.2), rg.uniform(-4.9, -.6)
        if path(a, b) > .1 and snow_h(a, b, .02) < .05:
            inst(cr[rg.integers(3)], (a, b, gz(a, b)), (rg.uniform(-.15, .15), rg.uniform(-.15, .15), rg.uniform(0, 6)), rg.uniform(1.2, 1.75))
    for a, b, s in ((2.0, -3.6, 1.45), (2.45, -3.3, 1.5), (1.75, -3.05, 1.3), (3.0, -3.75, 1.4), (1.55, -.75, 1.3), (1.95, -.6, 1.35), (-1.5, -.8, 1.3), (-1.95, -.6, 1.3)):
        inst(na[rg.integers(3)], (a, b, gz(a, b)), (0, 0, rg.uniform(-.6, .6)), s)
    # wall with a round opening
    R = 1.75
    zc = 1.95
    plaster = mat('plaster', '#f2c566', .85, bump=.12, bscale=9, var=.25, color2='#e2ab48')
    w = box('wall', (18, .42, 4.3), (0, 0, 2.05), plaster, 0)
    c = cyl('hole', R, 2, (0, 1, zc), None, 96, (pi / 2, 0, 0))
    bo = w.modifiers.new('bo', 'BOOLEAN')
    bo.object = c
    bo.operation = 'DIFFERENCE'
    bo.solver = 'EXACT'
    c.hide_render = True
    rim = mat('rim', '#5b6d72', .5, coat=.3, bump=.15, bscale=12)
    for y0 in (-.24, .24):
        tube('rim', [(math.cos(a) * (R + .05), y0, zc + math.sin(a) * (R + .05)) for a in np.linspace(0, 2 * pi, 33)[:-1]], .1, rim, cyclic=True, res=5)
        tube('rim2', [(math.cos(a) * (R + .24), y0 * 1.0, zc + math.sin(a) * (R + .24)) for a in np.linspace(0, 2 * pi, 33)[:-1]], .035, mat('col', RED, .32, coat=.5), cyclic=True, res=4)
    roof(18, 1.5, .42, 0, (0, 0, 4.2), (0, 0, 0), None, .2)
    # snow lying on the wall
    grid('ws', 200, 14, lambda u, v: ((u - .5) * 17.6, -.72 * (1 - v) + .1, 4.66 - .5 * (1 - v) ** 1.5 + .05 + .13 * (nz(u * 17, v * 2, .7, 2) + .25) * (1 if v > .1 else .2) - (.2 if v < .05 + .22 * (nz(u * 17, 3, 1.1, 9) + .5) else 0)), sn, solid=.02)
    # lanterns on both sides
    L_ = lantern(.36, .8)
    L_.location = (0, 0, -40)
    for sd in (-1, 1):
        tube('arm', [(sd * 2.6, -.2, 3.45), (sd * 2.6, -.75, 3.5)], .035, mat('latt', '#7c231c', .45, coat=.3))
        inst(L_, (sd * 2.6, -.72, 3.45), (0, 0, .4), 1.05)
        point((sd * 2.6, -.85, 3.0), 7, '#ff9a4a', .25)
    # ---------- behind the gate: a stream, a bridge, hills ----------
    grid('meadow', 60, 60, lambda u, v: ((u - .5) * 40, .3 + v * 34, -.02 + .8 * v * v + .12 * nz(u * 40, v * 34, .2, 4) - .75 * math.exp(-((v * 34 - 7.2 - 1.2 * math.sin(u * 7)) / 1.5) ** 2)), grass)
    grid('snow2', 160, 160, lambda u, v: ((u - .5) * 40, .3 + v * 34, -.06 + .8 * v * v + .12 * nz(u * 40, v * 34, .2, 4) - .75 * math.exp(-((v * 34 - 7.2 - 1.2 * math.sin(u * 7)) / 1.5) ** 2) + .16 * nz(u * 40, v * 34, .5, 13) + .04), sn)
    water = mat('water', '#5fa3b5', .06, spec=.8, bump=.12, bscale=3)
    add('water', [(-20, 4, -.33), (20, 4, -.33), (20, 11, -.33), (-20, 11, -.33)], [(0, 1, 2, 3)], water)
    red = mat('col', RED, .32, coat=.5)
    A = lambda t: (0.15 + .0 * t, 4.9 + 4.6 * t, .12 + .95 * math.sin(pi * t))
    grid('deck', 9, 24, lambda u, v: (A(v)[0] + (u - .5) * 1.5, A(v)[1], A(v)[2]), wood('deck', '#a2563c', '#7c3a2a'), solid=.12)
    for sd in (-1, 1):
        tube('hand', [(A(t)[0] + sd * .74, A(t)[1], A(t)[2] + .62) for t in np.linspace(0, 1, 11)], .05, red)
        tube('hand2', [(A(t)[0] + sd * .74, A(t)[1], A(t)[2] + .32) for t in np.linspace(0, 1, 11)], .03, red)
        for t in np.linspace(0, 1, 9):
            q = A(t)
            cyl('post', .05, .78, (q[0] + sd * .74, q[1], q[2] - .05), red, 14)
            sphere('kn', .07, (q[0] + sd * .74, q[1], q[2] + .76), mat('goldleaf', '#eab040', .3, .82), seg=12)
    pagoda((-1.6, 19, .45), 1.0, 5)
    for (c1, h, y0, s1) in (('#7fa47c', 6.0, 34, 1), ('#7893b0', 14, 52, 2), ('#93a9c8', 23, 74, 3)):
        me = grid('mount', 160, 40, lambda u, v: ((u - .5) * 130, y0 + 14 * v, max(-.5, h * math.sin(pi * min(1, v * 1.0 + .0) * .5) * (.55 + .5 * nz(u * 9, s1 * 3.1, 1, s1) + .22 * nz(u * 30, v * 3, 1, s1 + 4) + .08 * nz(u * 90, v * 9, 1, 2)))), None)
        co = np.empty(len(me.data.vertices) * 3, np.float32)
        me.data.vertices.foreach_get('co', co)
        z = co.reshape(-1, 3)[:, 2]
        k = np.clip((z / h - .42) * 5 + np.sin(co.reshape(-1, 3)[:, 0] * 1.7) * .35, 0, 1)[:, None]
        col = np.array(srgb(c1)[:3]) * (1 - k) + np.array(srgb('#f6f8ff')[:3]) * k
        at = me.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        at.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
        me.data.materials.append(paint('mount', .95, 0, .0))
    # plum trees
    pink = blossom(mat('plump', '#f7b3c2', .5, sss=.3))
    dp = blossom(mat('plumd', '#e56a8c', .5, sss=.3), .07)
    for o in (pink, dp):
        o.location = (0, 0, -30)
    plum((2.75, -2.6, 3.62), (-1, .05, -.2), 2.3, .06, 3, 5, pink, dp, True, .85)
    plum((2.7, -2.3, 2.2), (-.75, .0, .55), 1.5, .045, 2, 12, pink, dp, True, .85)
    for i, (x_, y_, s) in enumerate(((3.2, 6.2, 1), (-2.9, 12.6, 1.1), (4.0, 13.5, 1.2))):
        bark = mat('bark', '#4a3230', .85, bump=.5, bscale=16, var=.5)
        tube('trunk', [(x_, y_, -.2), (x_ + .15, y_, .8), (x_ - .1, y_, 1.6)], .15 * s, bark, radii=[1.2, .9, .7])
        for k in range(6):
            a = k * 1.05
            plum((x_ - .1, y_, 1.5), (math.cos(a), math.sin(a) * .6, .8), 1.55 * s, .06, 3, 40 + i * 7 + k, pink, dp, False, 1.35)


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    t = time.time()
    reset(5)
    scene()
    world([(-1, '#b9c2cf'), (-.02, '#ffe3c4'), (.1, '#fbd9c0'), (.3, '#a9cdf0'), (1, '#5f93cf')], .85)
    sun((-.62, .55, -.52), 4.4, '#ffdcae', 3)
    camera((-1.1, -7.6, 1.75), (-1.62, 0, 1.95), 29.5, focus=(1.6, -3.0, .8), fstop=5.6, shift=(-.035, 0))
    setup(w, h, spp, .22)
    print('build', time.time() - t)
    render(out)
    print('all', time.time() - t)
