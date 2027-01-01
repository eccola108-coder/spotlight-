"""Things of Easter: painted eggs, kulich, paskha, candles, pussy willow, baskets, bells, arches, the stove."""
import sys, os
EA = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(EA, '..', '..', 'victory-day', 'render')]
from scenes import *

XB = os.path.join(EA, 'golos-xb.ttf')
RED, BLUE, GRN, YEL, LIL, ORA, PNK, TUR, CRM = '#c8323a', '#3f78b5', '#5d9a4a', '#f2c244', '#8f62ad', '#e8843c', '#ec92ab', '#3ba09c', '#fdf7e8'
EGGS = (RED, BLUE, YEL, GRN, PNK, LIL, ORA, TUR)
DRAFT = DET < 1


def vcol(o, c):
    """Colours of the vertices (n x 3, linear)."""
    c = np.concatenate([np.asarray(c, np.float32), np.ones((len(c), 1), np.float32)], 1)
    o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.astype(np.float32).ravel())
    return o


# ---------- eggs ----------
def egg_r(t):
    """Radius of an egg of the height 1 at the height t."""
    x = 2 * t - 1
    return .385 * np.sqrt(np.maximum(0, 1 - x * x)) * (1 - .17 * x)


def pattern(k, a, t, hi=1.0):
    """Painted eggs: a round the egg, t from the bottom to the top."""
    w = .012 * hi
    line = lambda d, r: 1 - step(np.abs(d), r, r + w)
    dot = lambda r, q: 1 - step(r, q, q + w)
    W, C = rgb(CRM), [rgb(c) for c in EGGS]
    n = len(a)
    base = [C[0], C[1], W, C[3], C[4], C[5], C[6], C[7], C[2], C[0], C[1], W][k % 12]
    c = np.repeat(base[None], n, 0)
    u = a / (2 * pi)
    rr = np.maximum(.05, egg_r(t))
    if k % 12 == 0:                                              # red with a white wave and dots
        c = blend(c, W, line(t - .5 - .045 * np.sin(a * 8), .022))
        for z in (.33, .67):
            f = (u * 12 + .5 * (z > .5)) % 1 - .5
            c = blend(c, C[2], dot(np.hypot(f / 12 * 2 * pi * rr, t - z), .027))
    elif k % 12 == 1:                                            # blue with big white dots
        for i, z in enumerate((.2, .36, .52, .68, .83)):
            m = (6, 8, 9, 8, 6)[i]
            f = (u * m + .5 * (i % 2)) % 1 - .5
            c = blend(c, W, dot(np.hypot(f / m * 2 * pi * rr, t - z), .034))
    elif k % 12 == 2:                                            # white with coloured belts
        for z, q, h in ((.26, 0, .035), (.38, 2, .018), (.5, 1, .05), (.62, 2, .018), (.74, 0, .035)):
            c = blend(c, C[q], line(t - z, h))
        f = (u * 11) % 1 - .5
        c = blend(c, W, dot(np.hypot(f / 11 * 2 * pi * rr, t - .5), .02))
    elif k % 12 == 3:                                            # green zigzag
        z = np.abs(((u * 9) % 1) - .5) * 2
        for s, q in ((.36, W), (.5, C[2]), (.64, W)):
            c = blend(c, q, line(t - s - .09 * (z - .5), .018))
    elif k % 12 == 4:                                            # pink with flowers
        for i, z in enumerate((.28, .52, .75)):
            m = (5, 6, 5)[i]
            f = ((u * m + .5 * (i % 2)) % 1 - .5) / m * 2 * pi * rr
            r, b = np.hypot(f, t - z), np.arctan2(t - z, f)
            c = blend(c, W, dot(r - .052 * (.55 + .45 * np.abs(np.cos(b * 2.5))), .012))
            c = blend(c, C[2], dot(r, .017))
    elif k % 12 == 5:                                            # lilac with yellow rhombs
        f = ((u * 8) % 1 - .5) / 8 * 2 * pi * rr
        d = np.abs(f) * 1.15 + np.abs(t - .5)
        c = blend(c, C[2], dot(d, .1))
        c = blend(c, C[5], dot(d, .055))
        for z in (.33, .67):
            c = blend(c, W, line(t - z, .014))
    elif k % 12 == 6:                                            # orange slices
        z = (u * 10) % 1
        c = blend(c, W, line(z - .5, .1))
        c = blend(c, C[0], line(t - .5, .05))
    elif k % 12 == 7:                                            # turquoise with waves
        for z, q in ((.3, W), (.43, C[2]), (.57, W), (.7, C[2])):
            c = blend(c, q, line(t - z - .03 * np.sin(a * 7 + z * 9), .019))
    elif k % 12 == 8:                                            # yellow with red and green
        for i, z in enumerate((.3, .5, .7)):
            m = 7
            f = ((u * m + .5 * (i % 2)) % 1 - .5) / m * 2 * pi * rr
            c = blend(c, (C[0], C[3], C[0])[i], dot(np.hypot(f, t - z), .042))
    elif k % 12 == 9:                                            # plain deep red
        pass
    elif k % 12 == 10:                                           # blue belt with flowers
        c = blend(c, W, line(t - .5, .12))
        f = ((u * 6) % 1 - .5) / 6 * 2 * pi * rr
        r, b = np.hypot(f, t - .5), np.arctan2(t - .5, f)
        c = blend(c, C[0], dot(r - .06 * (.5 + .5 * np.abs(np.cos(b * 2.5))), .01))
        c = blend(c, C[2], dot(r, .02))
    return c


def egg_(k, hi=False, white=False):
    nx, ny = (220, 130) if hi else (96, 60)
    o = grid('egg', nx, ny, lambda u, v: (lambda r: (r * math.sin(u * 2 * pi), -r * math.cos(u * 2 * pi), v))(float(egg_r(np.float64(v)))), paint('eggp', .22, .55, .0))
    a = np.tile(np.linspace(0, 2 * pi, nx), ny)
    t = np.repeat(np.linspace(0, 1, ny), nx)
    return vcol(o, np.repeat(rgb('#f8efdf')[None], len(a), 0) if white else pattern(k, a, t, .6 if hi else 1.1))


def egg(loc, k=0, h=.12, rot=(0, 0, 0), parent=None, hi=False, white=False):
    """A painted egg; the middle of it is at loc."""
    src = once('egg%d%d%d' % (k % 12, hi, white), lambda: egg_(k, hi, white))
    E = empty('eg', loc, rot, h, parent)
    inst(src, (0, 0, -.5), (0, 0, 0), 1, E)
    return E


def pile(loc, r, n, h=.12, seed=1, parent=None, hi=False, up=1.0, ks=None):
    """Eggs lying in a basket or on a plate."""
    rg = np.random.default_rng(seed)
    for i in range(n):
        a, q = 2.39996 * i + seed, r * math.sqrt((i + .4) / n)
        egg((loc[0] + q * math.cos(a), loc[1] + q * math.sin(a), loc[2] + h * .36 + up * h * .55 * (1 - (q / r) ** 2)), (ks[i % len(ks)] if ks else (i * 5 + seed) % 9), h,
            (rg.uniform(-.9, .9), rg.uniform(-.9, .9), rg.uniform(0, 6)), parent, hi)


# ---------- kulich and paskha ----------
def bent(s, size, r, z, m, parent, depth=.006, bold=.0):
    """Letters round a cylinder of the radius r, looking at -y."""
    t = text('xb', s, size, (0, 0, 0), None, (0, 0, 0), depth, XB)
    t.data.offset = bold
    t.data.resolution_u = 6
    bpy.context.view_layer.update()
    me = meshdata(t)
    bpy.data.objects.remove(t, do_unlink=True)
    for v in me.vertices:
        x, y, d = v.co
        q = r + d
        v.co = (q * math.sin(x / r), -q * math.cos(x / r), z + y)
    me.materials.clear()
    me.materials.append(m)
    o = bpy.data.objects.new('xb', me)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    return o


DOME = [(0, .385), (.05, .384), (.1, .374), (.14, .353), (.168, .322), (.176, .292), (.17, .266), (.155, .248)]      # the top of the cake, like a mushroom


def crustm():
    return mat('kul', '#a8642c', .55, coat=.15, bump=.35, bscale=26, var=.7, vscale=6, color2='#74401c')


def kulich(loc, s=1.0, seed=1, xb=True, candle_=False, parent=None, rot=0.0, cut=None, lit=True):
    """The Easter cake: a tall golden cylinder, white icing running down, coloured sprinkles; cut = an angle that is missing."""
    E = empty('kulich', loc, (0, 0, rot), s, parent)
    rg = np.random.default_rng(seed)
    a0, a1 = (0, 2 * pi) if not cut else (cut / 2, 2 * pi - cut / 2)
    prof = [(0, 0), (.146, 0), (.15, .01), (.152, .12), (.155, .248)] + DOME[::-1][1:]
    pz = np.array([p[1] for p in prof]); pr = np.array([p[0] for p in prof])
    nu = 73
    at = lambda u: a0 + (a1 - a0) * u

    def body(u, v):
        x = v * (len(prof) - 1)
        i = min(int(x), len(prof) - 2)
        r, z = pr[i] + (pr[i + 1] - pr[i]) * (x - i), pz[i] + (pz[i + 1] - pz[i]) * (x - i)
        a = at(u)
        return (r * math.sin(a), -r * math.cos(a), z)
    grid('kb', nu, 40, body, crustm(), parent=E)
    ph = rg.uniform(0, 6, 4)

    def edge(a):                                                 # where the icing ends: long and short drops
        d = .5 + .5 * math.sin(a * 7 + ph[0]) * (.6 + .4 * math.sin(a * 3 + ph[1]))
        return .262 - .012 - .085 * d ** 1.6 - .012 * math.sin(a * 11 + ph[2])
    dz = np.array([p[1] for p in DOME]); dr = np.array([p[0] for p in DOME])
    L_ = np.concatenate([[0], np.cumsum(np.hypot(np.diff(dr), np.diff(dz)))])

    def ice(u, v):
        a = at(u)
        e = edge(a)
        tot = L_[-1] + (.248 - e)
        x = min(1, v / .94) * tot
        if x < L_[-1]:
            r, z = np.interp(x, L_, dr), np.interp(x, L_, dz)
        else:
            z = .248 - (x - L_[-1])
            r = .155
        th = .012 + .006 * (v > .5) * math.sin(min(1, max(0, (v - .5) / .44)) * pi)
        if v > .94:
            th *= 1 - (v - .94) / .06 * 1.3
        nz = .8 if v < .3 else 0
        return ((r + th * (1 - nz)) * math.sin(a), -(r + th * (1 - nz)) * math.cos(a), z + th * nz + .002)
    icm = mat('icing', '#fffaf0', .22, coat=.7, sss=.25)
    grid('ice', nu * 2, 46, ice, icm, parent=E, sub=0)
    cs = [once('spr' + c, lambda c=c: sphere('spr', .0085, (0, 0, 0), mat('spr' + c, c, .3, coat=.5), (1.5, .55, .55), seg=10) or bpy.context.collection.objects[-1]) for c in (RED, BLUE, YEL, GRN, PNK, ORA)]
    for i in range(110):
        u, v = rg.uniform(0, 1), rg.uniform(.02, .46) ** .8
        p = np.array(ice(u, v))
        inst(cs[i % 6], tuple(p + [0, 0, .003]), (rg.uniform(-.5, .5), rg.uniform(-.5, .5), rg.uniform(0, 6)), 1, E)
    if cut:                                                      # the yellow crumb with raisins
        cm = mat('crumb', '#f6d37a', .8, bump=.9, bscale=60, var=.35, vscale=20, color2='#e0ad4a', sss=.15)
        rs = mat('raisin', '#4a2418', .35, coat=.4, bump=.5, bscale=60)
        for a, sd in ((a0, 1), (a1, -1)):
            n = len(prof)
            v_ = [(r * .992 * math.sin(a), -r * .992 * math.cos(a), z) for r, z in prof] + [(0, 0, 0)]
            f_ = [(n, i, i + 1) for i in range(n - 1)]
            add('cf', v_, f_ if sd > 0 else [tuple(reversed(q)) for q in f_], cm, parent=E)
            for i in range(11):
                r, z = rg.uniform(.02, .135), rg.uniform(.03, .33)
                if r > np.interp(z, [0, .25, .3, .385], [.14, .14, .15, .03]):
                    continue
                sphere('rs', .0115, (r * math.sin(a) + sd * .002 * math.cos(a), -r * math.cos(a), z), rs, (1, 1, .8), seg=12, parent=E)
    if xb and not cut:
        bent('ХВ', .105, .1535, .095, mat('xbice', '#fffaf0', .35, coat=.4), E, .006, .001)
    if candle_:
        candle((0, 0, .38), .24, .011, lit, E)
    return E


def slicek(loc, s=1.0, rot=0.0, parent=None, seed=2):
    """A slice of the cake on its side."""
    E = empty('slice', loc, (0, 0, rot), s, parent)
    cm = mat('crumb', '#f6d37a', .8, bump=.9, bscale=60, var=.35, vscale=20, color2='#e0ad4a', sss=.15)
    o = [(-.15, 0), (-.155, .12), (-.17, .25), (-.155, .3), (-.1, .345), (0, .36), (.1, .345), (.155, .3), (.17, .25), (.155, .12), (.15, 0)]
    for z0, z1, k, m in ((0, .05, 1.0, crustm()), (-.001, .051, .955, cm)):
        n = len(o)
        v = [(x * k, (y - .17) * k, z) for z in (z0, z1) for x, y in o]
        add('sl', v, [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, parent=E)
    tube('ic', [(x * 1.02, (y - .17) * 1.03, .025) for x, y in o[2:9]], .03, mat('icing', '#fffaf0', .22, coat=.7, sss=.25), E, res=4, radii=[.7, 1, 1, 1, 1, 1, .7])
    rg = np.random.default_rng(seed)
    for i in range(12):
        sphere('rs', .0115, (rg.uniform(-.12, .12), rg.uniform(-.14, .12), .052), mat('raisin', '#4a2418', .35, coat=.4, bump=.5, bscale=60), (1, 1, .7), seg=12, parent=E)
    return E


def paskha(loc, s=1.0, parent=None, rot=.35):
    """The white pyramid of sweet curd with ХВ on its side."""
    E = empty('paskha', loc, (0, 0, rot), s, parent)
    m = mat('curd', '#fdf3d8', .6, sss=.35, bump=.25, bscale=70, coat=.1)
    b, t, h = .17, .075, .3
    o = add('ps', [(-b, -b, 0), (b, -b, 0), (b, b, 0), (-b, b, 0), (-t, -t, h), (t, -t, h), (t, t, h), (-t, t, h)], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, parent=E)
    bevel(o, .016, 4)
    al = math.atan2(b - t, h)
    for k in range(4):
        F_ = empty('pf', (0, 0, 0), (0, 0, k * pi / 2), 1, E)
        S_ = empty('ps', (0, -(b + t) / 2 - .002, h / 2), (-al, 0, 0), 1, F_)
        text('x', 'ХВ', .105, (0, -.001, -.005), mat('xbmat', RED, .65), (pi / 2, 0, 0), .005, XB, parent=S_)
        for x, z, c in [(-.07, .1, ORA), (0, .105, RED), (.07, .1, ORA), (-.115, -.1, GRN), (-.04, -.11, ORA), (.04, -.11, RED), (.115, -.1, GRN)]:
            sphere('cf', .014, (x * (1 - .0 * z), -.002, z), mat('cand' + c, c, .2, coat=.8, sss=.2), (1, .5, 1), seg=12, parent=S_)
    for i in range(5):
        a = 2 * pi * i / 5
        sphere('cf', .016, (.04 * math.cos(a), .04 * math.sin(a), h + .006), mat('cand' + (RED, ORA, GRN)[i % 3], (RED, ORA, GRN)[i % 3], .2, coat=.8, sss=.2), seg=12, parent=E)
    return E


# ---------- candles ----------
def firem():
    if 'cfire' in MATS:
        return MATS['cfire']
    m = bpy.data.materials.new('cfire')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    at, em = n.new('ShaderNodeAttribute'), n.new('ShaderNodeEmission')
    at.attribute_name = 'col'
    L(at.outputs['Color'], em.inputs['Color'])
    em.inputs['Strength'].default_value = 2.3
    L(em.outputs[0], n.get('Material Output').inputs['Surface'])
    MATS['cfire'] = m
    return m


def tongue_():
    o = lathe('tng', [(0, 0), (.2, .05), (.32, .2), (.34, .36), (.27, .58), (.14, .82), (.04, .96), (0, 1)], (0, 0, 0), firem(), 20, sub=1)
    z = np.array([v.co[2] for v in o.data.vertices])
    hot = [(0, '#ff7a1a'), (.18, '#ffb02e'), (.42, '#ffe27a'), (.7, '#ffad2a'), (1, '#f2600f')]
    vcol(o, np.stack([np.interp(z, [h[0] for h in hot], [srgb(h[1])[i] for h in hot]) for i in range(3)], 1))
    o.visible_shadow = False
    return o


def candle(loc, h=.26, r=.014, lit=True, parent=None, power=.9, col='#f3d9a0', rot=(0, 0, 0)):
    E = empty('candle', loc, rot, 1, parent)
    cyl('wax', r, h, (0, 0, 0), mat('wax' + col, col, .4, sss=.5, coat=.2), 20, bv=r * .4, parent=E)
    tube('wick', [(0, 0, h), (.001, 0, h + r * .9)], r * .14, mat('wickm', '#3a241a', .9), E, res=2)
    if lit:
        c = inst(once('tongue', tongue_), (0, 0, h + r * .5), (0, 0, 0), .07 + r * 1.2, E)
        c.visible_shadow = False
        if power:
            p = point((0, -.02, h + .08), power, '#ffb45e', .03)
            p.parent = E
    return E


# ---------- pussy willow, a vase, daffodils ----------
def catkin_():
    a = sphere('ck', .5, (0, 0, .5), mat('catk', '#efe9df', .95, sheen=1, sss=.2, bump=.5, bscale=14), (.56, .56, 1), seg=20)
    b = sphere('cc', .24, (0, 0, .06), mat('catb', '#7a4a2c', .6), (1, 1, .8), seg=12)
    bpy.context.view_layer.update()
    return join([o for o in bpy.context.collection.objects if o.name.split('.')[0] in ('ck', 'cc')], 'catkin')


def willow(loc, n=9, h=.9, seed=1, parent=None, spread=.3, size=.05, rot=(0, 0, 0)):
    """Twigs of pussy willow standing in a vase or held in a hand."""
    rg = np.random.default_rng(seed)
    E = empty('verba', loc, rot, 1, parent)
    src = once('catkin', catkin_)
    tw = mat('twig', '#7a3f2a', .5, coat=.3)
    for i in range(n):
        a, q = 2.39996 * i + seed, spread * math.sqrt((i + .3) / n)
        H_ = h * rg.uniform(.78, 1.08)
        p = [np.array([q * math.cos(a) * t ** 1.25 * H_ + .02 * math.sin(t * 5 + i), q * math.sin(a) * t ** 1.25 * H_, H_ * t]) for t in np.linspace(0, 1, 6)]
        tube('tw', [tuple(v) for v in p], .0075, tw, E, radii=[1.2, 1.1, 1, .85, .65, .35], res=3)
        for j in range(int(9 * h / .9)):
            t = .34 + .64 * j / (9 * h / .9)
            x = t * 5
            b = min(int(x), 4)
            c = p[b] + (p[b + 1] - p[b]) * (x - b)
            g = 2.4 * j + i
            d = Vector((math.cos(g) * .75, math.sin(g) * .75, 1)).normalized()
            o = inst(src, tuple(c), (0, 0, 0), size * rg.uniform(.8, 1.15), E)
            o.rotation_mode = 'QUATERNION'
            o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return E


def vase(loc, s=1.0, col='#4f86b8', parent=None):
    E = empty('vase', loc, (0, 0, 0), s, parent)
    m = mat('vas' + col, col, .16, coat=1)
    lathe('v', [(0, 0), (.085, 0), (.095, .015), (.135, .12), (.14, .19), (.1, .29), (.07, .34), (.085, .39), (.078, .39), (.062, .34), (.09, .28), (0, .2)], (0, 0, 0), m, 48, parent=E, cap=False)
    wh = mat('vasw', CRM, .2, coat=.8)
    for z, r in ((.05, .109), (.255, .116)):
        tube('vb', [(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * pi, 33)[:-1]], .0065, wh, E, cyclic=True, res=3)
    for i in range(9):
        a = 2 * pi * i / 9
        sphere('vd', .021, (.139 * math.cos(a), .139 * math.sin(a), .155), wh, (.5, 1, 1), (0, 0, a), seg=14, parent=E)
    return E


def daffodil_(col='#f6cf3c', cup='#ee9a2c'):
    g, m, c = mat('tleaf', '#6a9a52', .5), mat('daf' + col, col, .45, sss=.2), mat('dafc' + cup, cup, .45, sss=.2)
    parts = []
    H_ = empty('dh', (0, 0, .36), (1.15, 0, 0))
    for k in range(6):
        parts.append(grid('dp', 7, 9, lambda u, v: ((u - .5) * .062 * math.sin(pi * min(.97, v * .85 + .12)), .0, 0) if False else ((u - .5) * 2 * .03 * math.sin(pi * min(.97, v * .82 + .14)) ** .7, .074 * v + .008, .012 * math.sin(v * 3) + abs(u - .5) * .014), m, rot=(0, 0, pi / 3 * k), sub=1, solid=.002, parent=H_))
    parts.append(lathe('dc', [(.008, 0), (.019, .008), (.023, .03), (.031, .044), (.027, .043), (.018, .028), (.01, .006)], (0, 0, 0), c, 40, parent=H_, cap=False, wob=lambda a, t: 1 + (.1 * math.sin(a * 11) if .4 < t < .8 else 0)))
    parts.append(tube('ds', [(0, 0, 0), (.004, 0, .2), (0, .012, .345), (0, -.002, .36)], .006, g, res=3))
    for a in (.5, 2.6, 4.3):
        parts.append(grid('dl', 4, 9, lambda u, v, a=a: ((.015 + .07 * v ** 2) * math.cos(a) - (u - .5) * .022 * (1 - v ** 3) * math.sin(a), (.015 + .07 * v ** 2) * math.sin(a) + (u - .5) * .022 * (1 - v ** 3) * math.cos(a), .36 * v), g, sub=1, solid=.002))
    bpy.context.view_layer.update()
    o = join(parts, 'daff')
    bpy.data.objects.remove(H_, do_unlink=True)
    return o


def daffodils(x0, x1, y0, y1, n, seed=1, z=0.0, s=1.0, white=.3, face=0.0):
    rg = np.random.default_rng(seed)
    for i in range(n):
        w = rg.random() < white
        src = once('daf%d' % w, (lambda: daffodil_('#fbf6e6', '#f2b234')) if w else (lambda: daffodil_()))
        inst(src, (rg.uniform(x0, x1), rg.uniform(y0, y1), z), (rg.uniform(-.1, .1), rg.uniform(-.1, .1), face + rg.normal(0, .8)), s * rg.uniform(.85, 1.15))


def turf(loc, r, h=.07, n=2600, seed=1, parent=None):
    """Young oats on a plate: a round green cushion for eggs."""
    rg = np.random.default_rng(seed)
    n = int(n * (1 if DET >= 1 else .5))
    a, q = rg.uniform(0, 2 * pi, n), r * np.sqrt(rg.uniform(0, 1, n))
    P = np.stack([loc[0] + q * np.cos(a), loc[1] + q * np.sin(a), np.full(n, loc[2])], 1)
    N_ = np.stack([np.cos(a) * q / r * .5 + rg.normal(0, .22, n), np.sin(a) * q / r * .5 + rg.normal(0, .22, n), np.ones(n)], 1)
    N_ /= np.linalg.norm(N_, axis=1, keepdims=True)
    sd = np.cross(N_, rg.normal(size=(n, 3)))
    sd /= np.linalg.norm(sd, axis=1, keepdims=True)
    hh = h * rg.uniform(.7, 1.2, n)[:, None]
    w = .0028
    bend = np.stack([N_[:, 0], N_[:, 1], np.zeros(n)], 1) * hh * .5
    V = np.concatenate([(P - sd * w)[:, None], (P + sd * w)[:, None], (P + N_ * hh * .6 + sd * w * .8)[:, None], (P + N_ * hh * .6 - sd * w * .8)[:, None], (P + N_ * hh + bend)[:, None]], 1).reshape(-1, 3)
    F = []
    for i in range(n):
        k = i * 5
        F += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    o = add('turf', V.tolist(), F, leafmat(), smooth=True, parent=parent)
    c = np.stack([rgb(x) for x in ('#6fae3c', '#86c24a', '#5d9a35', '#9ad05c')])[rg.integers(0, 4, n)]
    return vcol(o, np.repeat(c, 5, 0))


# ---------- a basket ----------
def basket(loc, s=1.0, r=.2, h=.17, rot=0.0, parent=None, handle=True, cloth=True, col='#cf9c58', rows=9):
    """Woven of willow twigs, with a white napkin."""
    E = empty('basket', loc, (0, 0, rot), s, parent)
    m, d = mat('wick' + col, col, .55, coat=.25, bump=.2, bscale=40, var=.5, vscale=14, color2='#9a6430'), mat('wickd', '#a8713a', .55, coat=.2)
    n = 22
    R_ = lambda z: r * (.78 + .26 * (z / h) ** .8)
    for i in range(n):
        a = 2 * pi * i / n
        tube('st', [(R_(z) * math.cos(a), R_(z) * math.sin(a), z) for z in (0, h * .5, h)], .0075, d, E, res=2)
    for j in range(rows):
        z = h * (j + .5) / rows
        k = 2 * n
        tube('rw', [((R_(z) + .0085 * (1 if (i + j) % 2 else -1)) * math.cos(pi * i / n), (R_(z) + .0085 * (1 if (i + j) % 2 else -1)) * math.sin(pi * i / n), z) for i in range(k)], h / rows * .5, m, E, cyclic=True, res=3)
    for q in (0, 1):
        tube('rim', [((R_(h) + .011 * math.cos(i * 1.5 + q * pi)) * math.cos(2 * pi * i / 72), (R_(h) + .011 * math.cos(i * 1.5 + q * pi)) * math.sin(2 * pi * i / 72), h + .008 + .011 * math.sin(i * 1.5 + q * pi)) for i in range(72)], .011, m, E, cyclic=True, res=3)
    lathe('bot', [(0, .012), (r * .78, .012)], (0, 0, 0), d, 32, parent=E, cap=False)
    if handle:
        for q in (0, 1):
            tube('hd', [((R_(h) + .0) * math.cos(a) , .012 * math.cos(a * 14 + q * pi), h * .8 + (r * 1.35) * math.sin(a) + .012 * math.sin(a * 14 + q * pi)) for a in np.linspace(0, pi, 36)], .0115, m, E, res=3)
    if cloth:
        cm = mat('napk', '#fdf9f0', .7, sheen=.4, bump=.1, bscale=90)

        def np_(u, v):
            a = u * 2 * pi
            sq = 1 / max(abs(math.cos(a)), abs(math.sin(a))) ** .8
            if v < .35:
                t = v / .35
                q = R_(h) * (.15 + .83 * t)
                return (q * math.cos(a), q * math.sin(a), h * (.72 + .36 * t ** 2))
            t = (v - .35) / .65
            q = R_(h) * (1.06 + .1 * math.sin(t * 2)) + .012 * math.sin(a * 9) * t
            return (q * math.cos(a), q * math.sin(a), h * 1.1 + .01 - (.05 + .11 * (sq - .95)) * t)
        grid('np', 120, 18, np_, cm, parent=E, solid=.004)
        grid('npe', 120, 3, lambda u, v: tuple(np.array(np_(u, .9 + .06 * v)) * [1.012, 1.012, 1]), mat('napr', RED, .6, sheen=.3), parent=E, solid=.003)
    return E


def fullbasket(loc, s=1.0, rot=0.0, parent=None, seed=1, n=7, kul=1, hi=False, handle=True):
    """A basket with a cake and painted eggs."""
    E = basket(loc, s, .2, .17, rot, parent, handle)
    if kul:
        kulich((-.055, .03, .1), .74, seed, True, False, E, -rot)
    rg = np.random.default_rng(seed)
    for i in range(n):
        a = -pi * .78 + pi * 1.1 * i / max(1, n - 1)
        q = .125 if kul else .06 + .075 * (i % 2)
        egg((q * math.cos(a) + (.035 if kul else 0), q * math.sin(a) * .95, .2 + .012 * (i % 2)), (i * 3 + seed) % 9, .105, (rg.uniform(-.5, .5), rg.uniform(-.5, .5), rg.uniform(0, 6)), E, hi)
    return E


# ---------- bells, arches, the stove ----------
def bell(loc, s=1.0, rot=(0, 0, 0), parent=None):
    """A church bell; it hangs from loc."""
    E = empty('bell', loc, rot, s, parent)
    m = mat('bellm', '#c9953c', .3, .9, bump=.06, bscale=30, var=.5, vscale=4, color2='#8a5f24')
    p = [(0, -.1), (.13, -.1), (.2, -.13), (.245, -.2), (.265, -.3), (.285, -.45), (.325, -.62), (.4, -.78), (.455, -.86), (.465, -.9), (.44, -.9), (.38, -.8), (.3, -.62), (.25, -.4), (.2, -.2), (0, -.16)]
    lathe('b', p, (0, 0, 0), m, 72, parent=E, cap=False, sub=2)
    for z, r in ((-.24, .262), (-.27, .268), (-.66, .345), (-.7, .362), (-.83, .442)):
        tube('br', [(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * pi, 49)[:-1]], .009, m, E, cyclic=True, res=3)
    for i in range(16):                                         # an ornament round the shoulder
        a = 2 * pi * i / 16
        sphere('bo', .022, (.279 * math.cos(a), .279 * math.sin(a), -.35), m, (.6, 1, 1.5), (0, 0, a), seg=12, parent=E)
    for a in (0, pi / 2):
        tube('bl', [(.07 * math.cos(a), .07 * math.sin(a), -.1), (.08 * math.cos(a), .08 * math.sin(a), -.02), (0, 0, .03), (-.08 * math.cos(a), -.08 * math.sin(a), -.02), (-.07 * math.cos(a), -.07 * math.sin(a), -.1)], .02, m, E, res=3)
    tube('cl', [(0, 0, -.16), (0, 0, -.84)], .018, mat('iron', '#2c3a38', .4, .5, coat=.3), E)
    sphere('cb', .06, (0, 0, -.88), mat('iron', '#2c3a38', .4, .5, coat=.3), seg=20, parent=E)
    return E


def archwall(w, h, a, b, d, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, x=0.0, rim=None, rimw=.14):
    """A wall w x h with an opening of the width a; its round top begins at the height b; the middle of the opening is at x."""
    E = empty('aw', loc, rot, 1, parent)
    r = a / 2
    bars('p', [(((-w / 2 + x - r) / 2, 0, h / 2), (x - r + w / 2, d, h)), (((w / 2 + x + r) / 2, 0, h / 2), (w / 2 - x - r, d, h))], m, E)
    n = 28
    V, F = [], []
    for i in range(n + 1):
        t = pi - pi * i / n
        px, pz = x + r * math.cos(t), b + r * math.sin(t)
        V += [(px, -d / 2, pz), (px, -d / 2, h), (px, d / 2, pz), (px, d / 2, h)]
    for i in range(n):
        k, q = i * 4, i * 4 + 4
        F += [(k, q, q + 1, k + 1), (k + 2, k + 3, q + 3, q + 2), (k, k + 2, q + 2, q), (k + 1, q + 1, q + 3, k + 3)]
    add('ar', V, F, m, parent=E)
    if rim:
        pr = lambda q, y: [(x - q, y, 0), (x - q, y, b)] + [(x + q * math.cos(pi - pi * i / 24), y, b + q * math.sin(pi - pi * i / 24)) for i in range(1, 24)] + [(x + q, y, b), (x + q, y, 0)]
        o, i_ = pr(r + rimw, -d / 2 - .045), pr(r - .002, -d / 2 - .045)
        o2, i2 = pr(r + rimw, -d / 2 + .0), pr(r - .002, -d / 2 + .0)
        k = len(o)
        add('rim', o + i_ + o2 + i2, [(j, j + k, j + k + 1, j + 1) for j in range(k - 1)] + [(j, j + 1, j + 1 + 2 * k, j + 2 * k) for j in range(k - 1)] + [(j + k, j + 3 * k, j + 1 + 3 * k, j + 1 + k) for j in range(k - 1)], rim, parent=E)
    return E


def stove(loc, rot=0.0, s=1.0, parent=None):
    """A white Russian stove with a fire in it."""
    E = empty('stove', loc, (0, 0, rot), s, parent)
    wm = mat('stovew', '#fbf4e6', .7, bump=.05, bscale=14)
    bl = mat('tileb', '#4f86b8', .6)
    archwall(1.9, 2.3, .82, 1.22, .3, wm, (0, 0, 0), (0, 0, 0), E, rim=mat('tilew', '#fdf8ec', .2, coat=1), rimw=.13)
    bars('bk', [((0, .75, .5), (1.9, 1.2, 1.0)), ((-.95 + .05, .75, 1.15), (.1, 1.2, 2.3)), ((.95 - .05, .75, 1.15), (.1, 1.2, 2.3)), ((0, .75, 2.25), (1.9, 1.2, .1)), ((0, -.02, .96), (2.0, .5, .09)), ((0, .02, 2.34), (2.08, .5, .12)), ((.3, .6, 3.4), (1.1, .8, 2.2))], wm, E, .01)
    box('in', (.95, 1.0, .03), (0, .65, 1.03), mat('ashes', '#6a4a3a', .9), 0, parent=E)
    box('ib', (1.2, .05, 1.0), (0, 1.15, 1.45), mat('soot', '#5a2f20', .9), 0, parent=E)
    for i in range(7):
        a = pi * i / 6
        bars('tl', [((.475 * math.cos(a) * 1.0, -.2, 1.22 + .475 * math.sin(a)), (.07, .012, .07), pi / 4)], bl, E)
    for sd in (-1, 1):
        bars('tl', [((sd * .475, -.2, 1.06), (.07, .012, .07), pi / 4)], bl, E)
    for i in range(12):                                                      # a belt of tiles under the cornice
        x = -.88 + .16 * i
        bars('tl', [((x, -.16, 2.12), (.095, .014, .095), pi / 4)], bl, E)
        if i < 11:
            for z in (2.055, 2.185):
                sphere('tl', .016, (x + .08, -.16, z), mat('tiler', '#d9665c', .6), (1, .5, 1), seg=12, parent=E)
    for i in range(9):
        c = inst(once('tongue', tongue_), (-.28 + .07 * i, .74 + .1 * (i % 3), 1.07), (0, .25 * math.sin(i * 2), i), (.17, .17, .2 + .11 * ((i * 2) % 3)), E)
        c.visible_shadow = False
    for i in range(4):
        cyl('log', .045, .6, (-.3, .62 + .1 * i, 1.08 + .03 * (i % 2)), wood('bark', '#6a4428', '#3a2216', axis='z'), 14, (0, pi / 2, .1 * (i - 1)), parent=E)
    p = point((0, .5, 1.35), 22, '#ff9a46', .15)
    p.parent = E
    return E


# ---------- church, near ----------
def nearchurch(loc, s=1.0, rot=0.0, lit=0.0):
    """The white church with a door, a porch and windows that may be lit."""
    E = church(loc, s, rot)
    wm, trim = mat('chw', '#f6f1e6', .75, bump=.04, bscale=20), mat('chtrim', '#e9dcc0', .6)
    gl = mat('chglass%.1f' % lit, '#ffe2a0' if lit else '#41506a', .15, coat=.8, emit='#ffc76a' if lit else None, estr=lit)
    for o in kids(E):
        if o.name.split('.')[0] == 'zak':
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        if o.name.split('.')[0] in ('win', 'dw') and o.data.materials:
            o.data.materials[0] = gl
    bars('crn', [((0, 0, 4.25), (4.38, 4.38, .2)), ((0, 0, .16), (4.38, 4.38, .34))], wm, E)
    for a in range(4):                                                       # half-round gables with a raised edge
        g_ = empty('g', (0, 0, 0), (0, 0, a * pi / 2), 1, E)
        for k in (-1, 0, 1):
            t = np.linspace(0, pi, 25)
            x, z = k * 1.36 + .68 * np.cos(t), 4.33 + .72 * np.sin(t)
            add('hz', [(x[i], y, z[i]) for y in (-2.06, -1.7) for i in range(25)], [tuple(range(24, -1, -1)), tuple(range(25, 50))] + [(i, i + 1, i + 26, i + 25) for i in range(24)], wm, parent=g_)
            tube('hr', [(x[i], -2.08, z[i]) for i in range(0, 25, 2)], .055, trim, g_, res=3)
            tube('hr', [(k * 1.36 + .4 * math.cos(q), -2.06, 4.36 + .42 * math.sin(q)) for q in t[::3]] + [], .025, trim, g_, res=2)
    P = empty('porch', (0, -2.05, 0), (0, 0, 0), 1, E)
    archwall(1.7, 2.35, .86, 1.15, .5, wm, (0, -.25, 0), (0, 0, 0), P, rim=trim, rimw=.1)
    add('gab', [(-.95, -.55, 2.35), (.95, -.55, 2.35), (0, -.55, 2.95), (-.95, 0, 2.35), (.95, 0, 2.35), (0, 0, 2.95)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], wm, parent=P)
    add('gr', [(-1.05, -.62, 2.33), (0, -.62, 3.02), (0, .0, 3.02), (-1.05, .0, 2.33)], [(0, 1, 2, 3)], mat('domeg', '#e3ab3a', .24, .85), parent=P).modifiers.new('s', 'SOLIDIFY').thickness = .05
    add('gr', [(1.05, -.62, 2.33), (0, -.62, 3.02), (0, .0, 3.02), (1.05, .0, 2.33)], [(0, 1, 2, 3)], mat('domeg', '#e3ab3a', .24, .85), parent=P).modifiers.new('s', 'SOLIDIFY').thickness = .05
    onion(.17, (0, -.3, 2.95), mat('domeg', '#e3ab3a', .24, .85), P)
    box('door', (.9, .04, 1.62), (0, -.02, .8), mat('chdoor%.1f' % lit, '#ffd890' if lit else '#7a4a2a', .5, emit='#ffb95a' if lit else None, estr=lit * 1.5), 0, parent=P)
    if not lit:
        bars('dd', [((0, -.05, .8), (.02, .02, 1.6))] + [((sd * .22, -.05, .4 + .7 * k), (.3, .02, .55)) for sd in (-1, 1) for k in (0, 1)], mat('chdoor2', '#9a6238', .5), P)
    for i in range(3):
        box('ps', (2.0 + .3 * i, .32, .09), (0, -.62 - .28 * i, .2 - .09 * i), mat('chstep', '#d9d2c2', .7), .01, parent=P)
    if lit:
        q = point((0, -1.0, .9), 40 * s * s, '#ffb95e', .3)
        q.parent = P
    return E


def appletree(loc, r=1.3, h=1.9, seed=1, pink=True, n=6400):
    roundtree(loc, r, h, seed, ['#8fb85a', '#a5c96a', '#7da84c'], n * .55, None, .12)
    rg = np.random.default_rng(seed + 50)
    L0 = np.array(loc, float)
    C_ = [(0, 0, h + r * .35, r * .8)] + [(r * .55 * math.cos(a), r * .5 * math.sin(a), h + r * (.05 + .5 * (k % 2)), r * .56) for k, a in enumerate(np.linspace(0, 2 * pi, 8)[:-1])] + [(0, 0, h + r * .95, r * .5)]
    nn, tot = n * (1.0 if DET >= 1 else .42), sum(q[3] ** 2 for q in C_)
    P, N_ = [], []
    for cx, cy, cz, q in C_:
        m_ = int(nn * q * q / tot)
        d = rg.normal(size=(m_, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        k = np.sin(d[:, 0] * 7 + cx * 9) * np.sin(d[:, 1] * 6 + cy * 7) * np.sin(d[:, 2] * 8 + cz * 5) > -.2      # the flowers sit in clouds, some green stays
        P.append((L0 + [cx, cy, cz] + d * q * rg.uniform(.98, 1.09, (m_, 1)))[k])
        N_.append((d + rg.normal(0, .38, (m_, 3)))[k])
    blossoms(np.concatenate(P), np.concatenate(N_), .088 if DET >= 1 else .13, seed + 5, ['#fff6f6', '#fde7ec', '#f8ccd8', '#fffbfa', '#fbdbe3'] if pink else ['#fffefb', '#fffaf3', '#fdf2ea', '#fff6f4'], '#f2b9c6' if pink else '#f3e3b4')


def blossoms(P, N_, size, seed=1, cols=('#ffffff',), heart='#f3e3b4'):
    """Apple flowers with five round petals, all in one mesh."""
    rg = np.random.default_rng(seed)
    n = len(P)
    N_ = N_ / np.linalg.norm(N_, axis=1, keepdims=True)
    a = np.cross(N_, rg.normal(size=(n, 3)))
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    b = np.cross(N_, a)
    s = (size * rg.uniform(.75, 1.2, n))[:, None]
    rim = [(2 * pi * (k + t) / 5, r, z) for k in range(5) for t, r, z in ((0, .4, .06), (.2, .9, .2), (.5, 1.04, .34), (.8, .9, .2))]
    V = [P - N_ * s * .05] + [P + (a * math.cos(t) + b * math.sin(t)) * s * r + N_ * s * z for t, r, z in rim]
    V = np.stack(V, 1).reshape(-1, 3).astype(np.float32)
    k = len(rim)
    T = np.array([(0, 1 + i, 1 + (i + 1) % k) for i in range(k)])
    F = (T[None] + (np.arange(n) * (k + 1))[:, None, None]).reshape(-1)
    me = bpy.data.meshes.new('bls')
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(len(F)); me.loops.foreach_set('vertex_index', F.astype(np.int32))
    me.polygons.add(len(F) // 3); me.polygons.foreach_set('loop_start', np.arange(0, len(F), 3, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(F) // 3, bool))
    me.update(calc_edges=True)
    me.materials.append(leafmat())
    o = bpy.data.objects.new('bls', me)
    bpy.context.collection.objects.link(o)
    c = np.stack([rgb(h) for h in cols])[rg.integers(0, len(cols), n)]
    c = np.repeat(c[:, None], k + 1, 1)
    c[:, 0] = rgb(heart)
    return vcol(o, c.reshape(-1, 3))


def hills(z=0.0, y=52, k=1.0, seed=1):
    """Soft green hills far away."""
    for i, (x, yy, w, h_, c) in enumerate(((-34, 8, 26, 6.5, '#8fb06a'), (2, 16, 34, 7.5, '#9dbb80'), (36, 9, 27, 6.8, '#88ab64'), (-14, -2, 18, 3.6, '#7da355'), (20, -4, 20, 3.4, '#7ba052'))):
        sphere('hill', 1, (x, y + yy, z - .6), mat('hill' + c, c, .95, var=.35, vscale=1.6, color2='#a9c487'), (w, 9, h_ * k), seg=64)


def line(pts):
    """A smooth way through the points (x, y, width factor), from the front to the back."""
    P = np.array(pts, float)
    t = np.linspace(0, len(P) - 1, 60)
    X, Y, W_ = [np.interp(t, range(len(P)), P[:, i]) for i in range(3)]
    k = np.ones(9) / 9
    return [np.convolve(np.pad(v, 4, 'edge'), k, 'valid') for v in (X, Y, W_)]


def meadow(x0, x1, y0, y1, n, ln=.09, way=None, w=1.0, seed=2):
    """Blades of grass, none on the path."""
    rg = np.random.default_rng(seed)
    n = int(n * (1 if DET >= 1 else .45))
    P = np.stack([rg.uniform(x0, x1, n), rg.uniform(y0, y1, n), np.zeros(n)], 1)
    if way:
        X, Y, W_ = line(way)
        P = P[np.abs(P[:, 0] - np.interp(P[:, 1], Y, X)) > np.interp(P[:, 1], Y, W_) * w / 2 * rg.normal(1, .035, n)]
    n = len(P)
    dr = np.stack([rg.normal(0, .3, n), rg.normal(0, .3, n), np.ones(n)], 1)
    fur('grass', P, dr, ln, furmat('grassf', '#4f7f2e', '#a8c95c', .6), None, .0055, 4, (0, 0, -.2), .05, .2, 8, seed)


def field(y0=-10, y1=70, n=30000, x=7, yn=3.5, ln=.09, way=None, w=1.0):
    """Spring grass: thick near the camera."""
    soil(y0=y0, y1=y1)
    meadow(-x, x, y0 + 4, yn, n, ln, way, w)
    if way:
        path(way, w)


def path(pts, w=1.0, m=None, z=.006):
    """A sandy path."""
    V = []
    X, Y, W_ = line(pts)
    for i in range(60):
        V += [(X[i] - w * W_[i] / 2, Y[i], z), (X[i] + w * W_[i] / 2, Y[i], z)]
    return add('path', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(59)], m or mat('sand', '#e6cf9c', .95, bump=.2, bscale=30, var=.4, vscale=4, color2='#cfae74'))


def lap(E, hip, knee, hem, col, trim, r=(.17, .14, .17)):
    """The skirt of somebody who sits: hip, knee and hem are (x, y, z) of the right side."""
    A, B = rgb(col), rgb(trim)

    def f(P):
        d = None
        for sd in (-1, 1):
            pts = [np.array([sd * q[0], q[1], q[2]]) for q in (hip, knee, hem)]
            e = chain(P, pts, list(r), .05)
            d = e if d is None else smin(d, e, .13)
        a = np.arctan2(P[..., 0], -P[..., 1] + knee[1])
        d = d + .006 * np.sin(a * 11) * np.clip((knee[2] - P[..., 2]) / .2, 0, 1)
        return np.maximum(d, -(P[..., 2] - hem[2]))

    def cl(P):
        c = np.repeat(A[None], len(P), 0)
        return blend(c, B, 1 - step(P[:, 2], hem[2] + .035, hem[2] + .045))
    return mesh_from(f, cl, (-.5, min(knee[1], hem[1]) - .32, hem[2] - .03), (.5, .3, hip[2] + .25), .014, 'lap', paint('cloth', .62, .06, .16), E)
