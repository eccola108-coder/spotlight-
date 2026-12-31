"""Paragraph 2: the front door before the New Year - red paper, cleaning, a haircut, new clothes."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *


def paperstrip(words, w, h, loc, parent=None, size=None, across=False):
    """Red paper with brush letters, a little wavy, gold edge."""
    red = mat('redpaper', '#c22a22', .6, bump=.12, bscale=60)
    gold = mat('goldpaint', '#e8b64a', .4, .5)
    E = empty('strip', loc, (0, 0, 0), 1, parent)
    grid('paper', 12, 60, lambda u, v: ((u - .5) * w, -.012 - .008 * math.sin(v * 17 + u * 3), (v - .5) * h), red, parent=E, solid=.006)
    t = .022
    bars('edge', [((0, -.024, s * (h / 2 - .05)), (w - .08, .006, t * .6)) for s in (-1, 1)] + [((s * (w / 2 - .05), -.024, 0), (t * .6, .006, h - .1)) for s in (-1, 1)], gold, E)
    ink = mat('ink2', '#1a0d0c', .45)
    n = len(words)
    s = size or (min(w * .82, h / n * .86) if not across else min(h * .74, w / n * .8))
    for i, c in enumerate(words):
        p = (0, -.026, h / 2 - (i + .5) * (h - .12) / n - .06) if not across else ((i - (n - 1) / 2) * (w - .15) / n, -.026, 0)
        text('ch', c, s, p, ink, depth=.003, font=BRUSH, parent=E)
    return E


def fu(loc, s=.62, parent=None):
    """The character 'luck' on a red diamond."""
    E = empty('fu', loc, (0, 0, 0), 1, parent)
    q = s / math.sqrt(2)
    box('d', (s, .012, s), (0, 0, 0), mat('goldpaint', '#e8b64a', .4, .5), .004, (0, pi / 4, 0), E)
    box('d2', (s * .93, .016, s * .93), (0, -.004, 0), mat('redpaper', '#c22a22', .6, bump=.12, bscale=60), .004, (0, pi / 4, 0), E)
    text('f', '福', s * .78, (0, -.016, -.01), mat('ink2', '#1a0d0c', .45), depth=.004, font=BRUSH, parent=E)
    return E


def jacket(base, trim, dots, loc, s=1, rot=0, parent=None):
    """A child's padded silk jacket with frog buttons and fur trim, on a hanger."""
    B, T, D = [np.array(srgb(c)[:3]) for c in (base, trim, dots)]

    def f(P):
        P = mir(P)
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        w = .29 + .07 * np.clip(.25 - z, 0, 1)
        q = np.stack([np.abs(x) - w + .07, np.abs(y) - .035, np.abs(z + .06) - .36], -1)
        d = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .07
        d = smin(d, cap(P, (.24, 0, .27), (.56, 0, -.13), .115, .13), .05)
        d = smin(d, cap(P, (.0, 0, .3), (.24, 0, .27), .12, .115), .05)
        d = smax(d, -ell(P, (0, -.02, .47), (.105, .16, .12)), .03)
        n = np.hypot(np.hypot(x, (y) * 1.0) - .115, (z - .4) * .55) - .024
        d = smin(d, n, .02)
        d = d + .007 * np.cos(z * 42) * (np.abs(x) < w) * (np.abs(x) > .015) + .006 * (np.abs(x) < .012)
        return d

    def c(P):
        M = mir(P)
        x, y, z = M.T
        col = np.repeat(B[None], len(P), 0)
        gx, gz_ = (P[:, 0] + 9) / .15, (P[:, 2] + 9) / .15
        o = (np.floor(gx).astype(int) + np.floor(gz_).astype(int)) % 2
        r = np.hypot(gx % 1 - .5, gz_ % 1 - .5)
        a = np.arctan2(gz_ % 1 - .5, gx % 1 - .5)
        k = (1 - step(np.abs(r - .3), .04, .07)) + (1 - step(r, .1 + .05 * np.cos(4 * a), .14 + .05 * np.cos(4 * a)))
        col = blend(col, D, np.clip(k, 0, 1) * o * (x > .05))
        col = blend(col, T, 1 - step(np.abs(z - .4), .05, .06) * 1 if False else (np.hypot(x, y) < .16) * (z > .36) * 1.)
        return col
    E = empty('jk', loc, (0, 0, rot), s, parent)
    m = paint('silkcloth', .42, .15, .12)
    mesh_from(f, c, (-.78, -.24, -.56), (.78, .24, .56), .0105, 'jacket', m, E)
    gold = mat('goldpaint', '#e8b64a', .4, .5)
    for z in (.27, .12, -.03, -.18):
        for sd in (-1, 1):
            tube('frog', [(sd * .012, -.125, z), (sd * .06, -.128, z + .012), (sd * .1, -.124, z), (sd * .06, -.128, z - .012)], .009, gold, E, cyclic=True, res=3)
        sphere('btn', .017, (0, -.13, z), gold, parent=E, seg=14)
    fw = furmat('furw', '#e6cfa0', '#fffaf0')
    rg = np.random.default_rng(3)
    pts, dr = [], []
    for sd in (-1, 1):                       # cuffs
        c0 = np.array([.575 * sd, 0, -.155])
        ax = np.array([.32 * sd, 0, -.4])
        ax /= np.linalg.norm(ax)
        u = np.array([-ax[2], 0, ax[0]])
        a = rg.uniform(0, 2 * pi, 1500)
        n = np.cos(a)[:, None] * u + np.sin(a)[:, None] * np.array([0, 1, 0])
        pts.append(c0 + n * .125 + rg.normal(0, .018, (1500, 3)))
        dr.append(n + ax * .4)
    a = rg.uniform(0, 1, 5200)               # hem
    xx = (a - .5) * .78
    sd = rg.choice([-1, 1], 5200)
    pts.append(np.stack([xx, sd * .1 * np.clip(1 - (np.abs(xx) / .4) ** 6, 0, 1) ** .5, -.47 + rg.normal(0, .02, 5200)], 1))
    dr.append(np.stack([xx * 1.2, sd * 1., np.full(5200, -.35)], 1))
    fur('trim', np.vstack(pts), np.vstack(dr), .055, fw, E, .0022, 5, (0, 0, -.3), .05, .4, 8, 5)
    wd = wood('hang', '#c98d55', '#9c6232')
    tube('hanger', [(-.3, 0, .33), (-.1, 0, .43), (0, 0, .46), (.1, 0, .43), (.3, 0, .33)], .018, wd, E)
    tube('hook', [(0, 0, .45), (0, 0, .56), (.035, 0, .62), (.0, 0, .67), (-.04, 0, .63)], .009, mat('steel', '#c9ccd2', .25, 1), E)
    # price tag
    tg = empty('tag', (.2, -.16, .02), (0, .15, 0), 1, E)
    box('t', (.1, .008, .15), (0, 0, -.12), mat('tagp', '#fbf3df', .7), .006, parent=tg)
    tube('ts', [(0, 0, -.05), (.0, .01, .06), (-.02, .04, .16)], .003, gold, tg)
    return E


def kumquat(loc, s=1, seed=1):
    """A little orange tree in a blue and white pot - for luck."""
    rg = np.random.default_rng(seed)
    E = empty('kum', loc, (0, 0, 0), s)
    vase([(.0, 0), (.2, 0), (.23, .03), (.3, .2), (.34, .36), (.35, .4), (.31, .4), (.28, .34), (0, .33)], E)
    tube('tr', [(0, 0, .3), (.03, 0, .5), (-.01, 0, .72)], .03, mat('bark', '#4a3230', .85, bump=.5, bscale=16, var=.5), E)
    lf = mat('leafd', '#3c7a3f', .4, coat=.3, var=.4, color2='#1f5230')
    fr = mat('kumq', '#f28a1c', .35, coat=.4, bump=.12, bscale=60, sss=.1)
    leaf = grid('leaf', 5, 8, lambda u, v: ((u - .5) * .075 * math.sin(pi * min(.98, v * .95 + .03)) ** .7 * 2 * .5, v * .15, .02 * math.sin(v * 3) + abs(u - .5) * .03), lf, sub=1)
    leaf.location = (0, 0, -30)
    v, f, k = [], [], 0
    for i in range(620):
        a, b = rg.uniform(0, 2 * pi), math.acos(rg.uniform(-.75, 1))
        r = .4 * rg.uniform(.7, 1.02)
        d = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
        inst(leaf, tuple(d * r + Vector((0, 0, 1.0))), tuple((d + Vector(rg.normal(0, .5, 3))).to_track_quat('Y', 'Z').to_euler()), rg.uniform(.8, 1.3), E)
    for i in range(46):
        a, b = rg.uniform(0, 2 * pi), math.acos(rg.uniform(-.8, .95))
        d = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
        sphere('k', .052, tuple(d * .43 + Vector((0, 0, .99))), fr, (1, 1, 1.12), parent=E, seg=20)


def vase(prof, parent=None, loc=(0, 0, 0), seg=96, bands=None, s=1):
    """Blue and white china: the pattern is painted by height and angle."""
    p = curve([(r, 0, z) for r, z in prof], 90)
    P = [(max(q[0], 0), q[2]) for q in p]
    o = lathe('china', P, loc, paint('china', .12, 1, 0), seg, parent=parent, cap=False)
    co = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    a = np.arctan2(co[:, 1], co[:, 0])
    r = np.hypot(co[:, 0], co[:, 1])
    z0, z1 = co[:, 2].min(), co[:, 2].max()
    t = (co[:, 2] - z0) / max(z1 - z0, 1e-6)
    W, B = np.array(srgb('#f6f7f8')[:3]), np.array(srgb('#234f9c')[:3])
    k = np.zeros(len(t))
    for c in bands or (.06, .12, .86, .93):
        k = np.maximum(k, 1 - step(np.abs(t - c), .008, .016))
    # petals below, scrolls in the middle
    pet = np.abs(((a / (2 * pi) * 14) % 1) - .5) * 2
    k = np.maximum(k, (1 - step(np.abs(pet - (1 - np.clip((t - .14) / .2, 0, 1) ** 1.6)), .08, .16)) * (t > .14) * (t < .36))
    u = a / (2 * pi) * 7
    q = np.hypot((u % 1 - .5) * 1.0, (t - .6) * 2.3)
    b = np.arctan2((t - .6) * 2.3, u % 1 - .5)
    k = np.maximum(k, (1 - step(np.abs(q - .2 - .07 * np.cos(5 * b)), .03, .06)) * (t > .42) * (t < .8))
    k = np.maximum(k, (1 - step(q, .05, .08)) * (t > .42) * (t < .8))
    col = W * (1 - k[:, None]) + B * k[:, None]
    at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
    return o


def bucket(loc, s=1):
    E = empty('bk', loc, (0, 0, .3), s)
    w1 = wood('pail', '#d8a46a', '#b27a42', axis='z')
    n = 16
    for i in range(n):
        a = 2 * pi * i / n
        b = box('stave', (.105, .03, .42), (.245 * math.cos(a), .245 * math.sin(a), .21), w1, .008, parent=E)
        b.rotation_euler = (0, 0, a + pi / 2)
    ir = mat('iron', '#5a5d66', .4, .9)
    for z in (.08, .33):
        lathe('hoop', [(.262, z - .02), (.268, z - .02), (.268, z + .02), (.262, z + .02)], (0, 0, 0), ir, 48, parent=E, cap=False)
    tube('handle', [(.25 * math.cos(t), .02, .4 + .3 * math.sin(t)) for t in np.linspace(.0, pi, 13)], .012, ir, E)
    foam = mat('foam', '#eef6fb', .12, trans=.35, coat=1, sss=.3)
    rg = np.random.default_rng(8)
    for i in range(130):
        a, r = rg.uniform(0, 2 * pi), .21 * math.sqrt(rg.uniform(0, 1))
        q = rg.uniform(.022, .06)
        sphere('fb', q, (r * math.cos(a), r * math.sin(a), .38 + (.2 - r) * .55 * rg.uniform(.3, 1)), foam, parent=E, seg=20)
    cl = mat('cloth', '#5b93b8', .8, bump=.3, bscale=70, sheen=.4)
    grid('rag', 40, 40, lambda u, v: (.1 + .33 * (1 if v < .5 else 1) * (.62 + .1 * abs(v - .5)) + .02 * math.sin(u * 14), (u - .5) * .34, .44 + .015 * math.sin(u * 12) - (max(0, abs(v - .42) - .08) * .62) + 0 * v) if False else (.255 + (.06 if v > .5 else -.05) * min(1, abs(v - .5) * 7) + .012 * math.sin(u * 13 + v * 3) * min(1, abs(v - .5) * 5), (u - .5) * .3 * (1 - .15 * v), .44 - abs(v - .5) * .62 - .02 * (abs(u - .5) * 2) ** 2), cl, parent=E, solid=.008)


def broom(loc, rot, s=1):
    E = empty('br', loc, rot, s)
    tube('stick', [(0, 0, .55), (.01, 0, 1.2), (0, 0, 1.95)], .022, wood('bamb', '#dcb868', '#b98f45', axis='z'), E)
    rg = np.random.default_rng(2)
    N = 2600
    a = rg.uniform(0, 2 * pi, N)
    r = .05 * np.sqrt(rg.uniform(0, 1, N))
    P = np.stack([r * np.cos(a) * 1.4, r * np.sin(a), np.full(N, .66)], 1)
    D = np.stack([np.cos(a) * r * 6.5, np.sin(a) * r * 2.6, np.full(N, -1.)], 1)
    fur('bristle', P, D, .62, furmat('brist', '#a77a35', '#e6c06c'), E, .0045, 6, (0, 0, 0), .02, .25, 12, 5, .12)
    for z in (.62, .55, .48):
        lathe('tie', [(.085 + (.66 - z) * .25, z - .012), (.092 + (.66 - z) * .25, z), (.085 + (.66 - z) * .25, z + .012)], (0, 0, 0), mat('tassel', '#c4342a', .6, sheen=.5), 24, scale=(1.25, .85, 1), parent=E, cap=False)


def stool(loc, s=1):
    """Everything for the haircut: scissors, comb, mirror."""
    E = empty('stool', loc, (0, 0, .12), s)
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    lathe('top', [(0, .5), (.36, .5), (.38, .52), (.38, .555), (.35, .57), (0, .57)], (0, 0, 0), rw, 64, parent=E)
    lathe('apron', [(.33, .4), (.34, .5)], (0, 0, 0), rw, 48, parent=E, cap=False)
    for i in range(4):
        a = pi / 4 + i * pi / 2
        tube('leg', [(.3 * math.cos(a), .3 * math.sin(a), .5), (.35 * math.cos(a), .35 * math.sin(a), .28), (.29 * math.cos(a), .29 * math.sin(a), .1), (.35 * math.cos(a), .35 * math.sin(a), .02)], .034, rw, E)
    steel = mat('steel', '#d5d8de', .18, 1)
    redp = mat('scis', '#c42f2a', .3, coat=.6)
    S = empty('sc', (-.08, -.1, .592), (0, 0, .75), 1.2, E)
    for sd in (-1, 1):
        q = empty('h', (0, 0, .006 * sd), (0, 0, sd * .26), 1, S)
        add('blade', [(-.016, -.01, 0), (.016, -.01, 0), (.012, .16, 0), (0, .215, 0), (-.012, .16, 0), (-.016, -.01, .008), (.016, -.01, .008), (.012, .16, .006), (0, .215, .004), (-.012, .16, .006)], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)], steel, parent=q)
        tube('arm', [(0, 0, .004), (-sd * .004, -.05, .004), (-sd * .012, -.085, .004)], .011, redp, q)
        tube('loop', [(-sd * .012 + .038 * math.cos(a), -.125 + .046 * math.sin(a), .004) for a in np.linspace(0, 2 * pi, 13)[:-1]], .0105, redp, q, cyclic=True)
    cyl('piv', .012, .024, (0, 0, -.006), mat('goldleaf', '#eab040', .3, .82), 20, parent=S)
    K = empty('comb', (.15, -.1, .575), (0, 0, -.5), 1.25, E)
    hc = mat('combm', '#d9a04c', .3, coat=.6, sss=.1)
    bars('comb', [((0, .035, .012), (.25, .035, .016))] + [((-.119 + i * .0077, 0, .012), (.0042, .07, .009)) for i in range(32)], hc, K)
    M = empty('mir', (.04, .16, .575), (0, 0, .2), 1, E)
    lathe('mf', [(.0, 0), (.14, 0), (.155, .012), (.14, .028), (.125, .022)], (0, 0, .15), mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22), 48, (pi / 2 - .25, 0, 0), parent=M, cap=False)
    lathe('mg', [(0, .021), (.127, .021)], (0, 0, .15), mat('mirr', '#e8eef2', .03, 1), 48, (pi / 2 - .25, 0, 0), parent=M, cap=False)
    tube('mh', [(0, .0, .0), (0, .005, .02)], .06, rw, M)


def scene():
    paving((0, -6, 0), 30, '#b3a89a', '#8f857b', .5, sc=1.1)
    brick = mat('brickw', '#b9b2a8', .85, bump=.0)
    # grey brick wall
    if True:
        n, L = brick.node_tree.nodes, brick.node_tree.links.new
        b = n.get('Principled BSDF')
        tc = n.new('ShaderNodeTexCoord')
        mp = n.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value = (pi / 2, 0, 0)
        L(tc.outputs['Object'], mp.inputs[0])
        br = n.new('ShaderNodeTexBrick')
        br.inputs['Scale'].default_value = 2.6
        br.inputs['Mortar Size'].default_value = .01
        br.inputs['Color1'].default_value, br.inputs['Color2'].default_value, br.inputs['Mortar'].default_value = srgb('#dfb77c'), srgb('#c99c62'), srgb('#f0dcb0')
        L(mp.outputs[0], br.inputs['Vector'])
        L(br.outputs['Color'], b.inputs['Base Color'])
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = .5
        bp.inputs['Distance'].default_value = -.015
        L(br.outputs['Fac'], bp.inputs['Height'])
        L(bp.outputs[0], b.inputs['Normal'])
    red, gold = mat('col', RED, .32, coat=.5), mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    stone = mat('stone', '#cfc6b8', .75, bump=.25, bscale=12, var=.3)
    box('wl', (9, .4, 5), (-6.55, .4, 2.5), brick, 0)
    box('wr', (9, .4, 5), (6.55, .4, 2.5), brick, 0)
    box('wt', (4.1, .4, 2), (0, .4, 4.3), brick, 0)
    # steps
    for i in range(2):
        box('st', (4.6 - i * .5, 1.5 - i * .5, .16), (0, -.35 + i * .12, .08 + .16 * i), stone, .025)
    G = empty('g', (0, 0, .32))
    # frame
    bars('fr', [((-1.95, .12, 1.45), (.34, .4, 2.9)), ((1.95, .12, 1.45), (.34, .4, 2.9)), ((0, .12, 2.98), (4.24, .42, .3))], red, G, .02)
    beam(4.3, 3.42, .12, G, .4, .42)
    for i in (-1.5, -.5, .5, 1.5):       # door nails on the lintel
        cyl('peg', .13, .16, (i * .85, -.08, 2.98), gold, 6, (pi / 2, 0, 0), .02, parent=G)
        cyl('peg2', .08, .2, (i * .85, -.08, 2.98), red, 24, (pi / 2, 0, 0), .02, parent=G)
    brackets(4.4, 3.72, .0, G, .44, 1.15)
    roof(6.0, 2.6, .95, .55, (0, .3, 4.0), (0, 0, 0), None, .2, G)
    box('sill', (3.6, .3, .16), (0, .1, .08), red, .02, parent=G)
    # door leaves with studs and lion rings
    dm = mat('doorp', '#a8221c', .3, coat=.7, bump=.04, bscale=8)
    for sd in (-1, 1):
        box('leaf', (1.73, .12, 2.76), (sd * .885, .2, 1.46), dm, .015, parent=G)
        for r_ in range(7):
            for c_ in range(5):
                if r_ in (2, 3) and c_ in (1, 2, 3):
                    continue
                if r_ in (4, 5) and c_ in (1, 2, 3):
                    continue
                x_, z_ = sd * (.2 + c_ * .34), .28 + r_ * .4
                sphere('stud', .055, (x_, .13, z_), gold, (1, .7, 1), parent=G, seg=20)
        K = empty('k', (sd * .25, .12, 1.18), (0, 0, 0), 1, G)
        lathe('kp', [(0, .07), (.05, .07), (.075, .045), (.13, .03), (.15, 0)], (0, 0, 0), gold, 32, (pi / 2, 0, 0), parent=K, cap=False, wob=lambda a, t: 1 + .06 * math.sin(a * 8) * t)
        tube('ring', [(.095 * math.sin(a), -.08 - .01 * math.cos(a), -.08 - .095 * math.cos(a)) for a in np.linspace(0, 2 * pi, 17)[:-1]], .016, gold, K, cyclic=True)
        fu((sd * .96, .12, 1.7), .92, G)
    # the pair of lines and the line above the door
    paperstrip('天增岁月人增寿', .44, 2.62, (2.48, .17, 1.62), G)
    paperstrip('春满乾坤福满门', .44, 2.62, (-2.48, .17, 1.62), G)
    paperstrip('四季长安', 1.9, .4, (0, -.17, 3.42), G, across=True)
    L_ = lantern(.4, .75)
    L_.location = (0, 0, -40)
    for sd in (-1, 1):
        inst(L_, (sd * 2.62, -.75, 4.05), (0, 0, .3), 1.0)
        point((sd * 2.55, -1.0, 3.3), 12, '#ff9a4a', .3)
    # orange trees
    kumquat((3.0, -.55, 0), 1.2, 1)
    # cleaning
    bucket((-1.55, -1.75, 0), 1.3)
    broom((-1.75, -.42, .16), (-.2, .12, .15), 1.18)
    # haircut
    stool((-.3, -2.0, 0), 1.3)
    # new clothes on a stand
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    Rk = empty('rack', (1.4, -1.75, 0), (0, 0, -.1), .93)
    for sd in (-1, 1):
        tube('up', [(sd * .98, 0, .05), (sd * .98, 0, 1.0), (sd * .98, 0, 1.86)], .035, rw, Rk)
        tube('ft', [(sd * .98, -.3, .03), (sd * .98, 0, .09), (sd * .98, .3, .03)], .035, rw, Rk)
        sphere('kn', .055, (sd * .98, 0, 1.9), gold, parent=Rk, seg=20)
    tube('rail', [(-1.16, 0, 1.79), (0, 0, 1.79), (1.16, 0, 1.79)], .03, rw, Rk)
    tube('low', [(-.98, 0, .3), (0, 0, .3), (.98, 0, .3)], .025, rw, Rk)
    jacket('#b3231f', '#e8b64a', '#e9bd55', (-.47, 0, 1.13), .82, .2, Rk)
    jacket('#23568c', '#e8b64a', '#e7c873', (.48, 0, 1.13), .82, .1, Rk)
    # little shoes under the clothes
    for k, (x_, c_) in enumerate(((-.62, '#b3231f'), (-.36, '#b3231f'), (.34, '#23568c'), (.6, '#23568c'))):
        sh = sphere('shoe', .1, (x_, -.06, .07), mat('shoe%s' % c_, c_, .5, sheen=.4), (.95, 1.75, .72), parent=Rk, seg=24)
        lathe('sole', [(0, 0), (.1, 0), (.1, .03), (0, .03)], (x_, -.06, .0), mat('soles', '#f3ead8', .7), 32, scale=(.98, 1.78, 1), parent=Rk)
        sphere('pom', .035, (x_, -.2, .13), mat('goldpaint', '#e8b64a', .4, .5), parent=Rk, seg=16)
        sphere('open', .066, (x_, .02, .125), mat('inshoe', '#2a1512', .9), (1, 1.35, .35), parent=Rk, seg=20)
    scraps(160, 3, -4, -1, 6)


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    t = time.time()
    reset(5)
    scene()
    world([(-1, '#a99c98'), (0, '#ffe2c2'), (.3, '#a9cdf0'), (1, '#5f93cf')], .8)
    sun((.5, .8, -.62), 4.0, '#ffdcae', 3)
    area((-3.5, -6, 3.6), (0, 0, 1.5), 3, 160, '#ffe9cc')
    camera((-1.3, -9.7, 2.0), (-1.45, 0, 1.98), 29.5, focus=(.6, -1.6, 1), fstop=5.6, shift=(-.08, 0))
    setup(w, h, spp, .15)
    print('build', time.time() - t)
    render(out)
    print('all', time.time() - t)
