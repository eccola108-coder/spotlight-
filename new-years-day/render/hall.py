"""The hall: the house is full of aunts, uncles and cousins (their coats, boots and bags)."""
from lib import *

B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def coat(x, y, z, s, col, col2='#f0dfc6', L=1.0, wide=1.0, seed=1, hood=False, scarf=None, buttons=True, fur=False, quilt=False, rot=0):
    """A coat hanging from a peg at (x, y, z)."""
    rnd = random.Random(seed)
    e = empty('coat', (x, y, z), (0, 0, rot), s)
    m = mat('cl' + col, col, .88, sheen=.35, bump=.35, bscale=160, var=.12, vscale=5)
    m2 = mat('cl' + col2, col2, .92, sheen=.4, bump=.5, bscale=120)
    ph = rnd.random() * 6

    def body(u, v):
        a = u * 2 * pi
        # half width and depth from the neck to the hem
        if v < .16:
            q = v / .16
            w = .07 + (.235 * wide - .07) * math.sin(q * pi / 2) ** .8
            d = .05 + .055 * q
            zz = -.02 - .1 * q ** 1.7
        else:
            q = (v - .16) / .84
            w = (.235 + .055 * q - .02 * math.sin(q * pi)) * wide
            d = .105 + .035 * q
            zz = -.12 - (L - .12) * q
        k = .012 + .03 * max(0, v - .2)
        f = 1 + (k / .1) * math.sin(a * 7 + ph + 2 * v) * .55 * (0.35 + v) + .1 * math.sin(a * 3 + ph) * v
        if quilt and v > .16:
            f *= 1 + .07 * abs(math.sin((v - .16) * 22)) ** .6
        c, sn = math.cos(a), math.sin(a)
        c = math.copysign(abs(c) ** .8, c)
        return (w * c * f, d * sn * f, zz)
    o = grid('body', 120, 70, body, m, parent=e)
    o.modifiers.new('so', 'SOLIDIFY').thickness = .012
    smooth(o)
    # sleeves
    for sd in (-1, 1):
        def sl(u, v, sd=sd):
            a = u * 2 * pi
            r = .066 - .012 * v + .0035 * math.sin(v * 15 + a * 2 + sd) * (.3 + .7 * math.sin(v * pi))
            if quilt:
                r *= 1 + .1 * abs(math.sin(v * 17)) ** .6
            cx = sd * (.185 * wide + .085 * min(1, v * 2.2) ** .7)
            cy = -.035 - .02 * math.sin(v * pi)
            cz = -.12 - v * (L * .74 if L < .85 else .62)
            return (cx + r * math.cos(a), cy + r * 1.05 * math.sin(a), cz)
        o = grid('sl', 36, 40, sl, m, parent=e)
        o.modifiers.new('so', 'SOLIDIFY').thickness = .012
        zc = -.12 - (L * .74 if L < .85 else .62)
        cx = sd * (.185 * wide + .085)
        t = lathe('cuff', [(.05, 0), (.064, .005), (.064, .06), (.05, .065)], (cx, -.035, zc - .01), m2 if fur else m, 28, parent=e)
        if fur:
            displace(subsurf(t, 1), .02, .03)
    # front edge, collar, pockets, buttons
    zb = -L
    tube('edge', [(.012, -.108, -.16), (.014, -.125, -.4), (.012, -.142, zb * .7), (.012, -.142, zb + .02)], .0085, m, parent=e, res=3)
    for sd in (-1, 1):
        q = box('pk', (.115, .02, .035), (sd * .125 * wide, -.128, -.5 * L - .12), m, .008, (0, sd * .08, 0), parent=e)
        if not hood:
            c = grid('col', 14, 10, lambda u, v, sd=sd: (sd * (.012 + .1 * u * (1 - .25 * v)), -.085 - .03 * u * (1 - u) * 4 * .6 - .02 * v, -.03 - .02 * u - v * (.075 + .055 * u)), m2 if fur else m, parent=e, solid=.018)
            if fur:
                displace(c, .03, .03)
    if hood:
        h = sphere('hood', .12, (0, .02, -.08), m, (1.15, .7, 1.0), parent=e)
        t = lathe('hr', [(.085, 0), (.1, .012), (.1, .03), (.085, .04)], (0, -.055, -.1), m2, 40, (pi / 2 - .3, 0, 0), (1.05, 1.15, 1), parent=e)
        if fur:
            displace(subsurf(t, 2), .03, .02)
    if buttons:
        bm_ = mat('btn', '#5a3f35', .3, coat=.6)
        for i in range(4):
            zz = -.24 - i * (L - .42) / 3.4
            cyl('bt', .013, .009, (-.022, -.118 - .012 * i, zz), bm_, 20, (pi / 2, 0, 0), .003, parent=e)
    tube('loop', [(-.02, 0, -.02), (0, -.01, .03), (.02, 0, -.02)], .005, m, parent=e, res=3)
    if scarf:
        ms = mat('sc' + scarf[0], scarf[0], .95, sheen=.5, bump=.8, bscale=70, stretch=(1, 1, .25))
        ms2 = mat('sc' + scarf[1], scarf[1], .95, sheen=.5, bump=.8, bscale=70, stretch=(1, 1, .25))
        for sd, ln in ((-1, .62), (1, .5)):
            n = 9
            for i in range(n):
                z0, z1 = -.02 - ln * i / n, -.02 - ln * (i + 1) / n
                xx = sd * .075
                def st(u, v, z0=z0, z1=z1, xx=xx):
                    zz = z0 + (z1 - z0) * v
                    return (xx + (u - .5) * .1 + .006 * math.sin(zz * 18), -.13 - .028 * min(1, -zz * 4) - .012 * math.cos((u - .5) * 6 + zz * 9), zz)
                grid('sc', 12, 6, st, ms if i % 2 else ms2, parent=e, solid=.014)
            for k in range(7):
                xx = sd * .075 - .045 + k * .015
                tube('fr', [(xx, -.155, -.02 - ln), (xx + rnd.uniform(-.004, .004), -.157, -.075 - ln)], .0035, ms, parent=e, res=2)
        tube('scn', [(-.08, -.12, -.02), (-.085, -.02, .035), (0, .045, .05), (.085, -.02, .035), (.08, -.12, -.02)], .03, ms2, parent=e)
    return e


def boot(x, y, z, s, col, kind='boot', rot=0, trim='#efe3d2', lean=0):
    e = empty('bt', (x, y, z), (lean, 0, rot), s)
    m = mat('bo' + col + kind, col, .32 if kind == 'wel' else .62, coat=.5 if kind == 'wel' else .05, bump=0 if kind == 'wel' else .15, bscale=60)
    h = {'boot': .26, 'wel': .32, 'shoe': .13}[kind]
    parts = [cyl('sh', .058, h, (0, .06, .03), None, 32, bv=.02, r2=.066),
             sphere('ft', .06, (0, -.09, .058), None, (1.0, 1.5, .85)),
             sphere('mid', .058, (0, -.01, .07), None, (.98, 1.5, .95)),
             sphere('heel', .058, (0, .066, .05), None, (1, 1.05, .85))]
    j = join(parts, 'boot')
    j.data.materials.clear()
    j.data.materials.append(m)
    j.parent = e
    remesh(j, .0065)
    smoothmod(j, 14, .7)
    sole = mat('sole', '#4a3a36', .8)
    g = grid('sl', 2, 2, lambda u, v: (0, 0, 0))
    bpy.data.objects.remove(g)
    v = []
    n = 40
    for zz in (0, .026):
        for k in range(n):
            a = 2 * pi * k / n
            yy = math.sin(a)
            v.append(((.058 + (.008 if yy < 0 else 0)) * math.copysign(abs(math.cos(a)) ** .75, math.cos(a)), -.03 + .155 * yy, zz))
    f = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    bevel(add('sole', v, f, sole, parent=e), .006)
    cyl('in', .054, .01, (0, .06, h + .028), mat('inn', '#4b3b3a', 1), 32, parent=e)
    if kind == 'boot':
        t = lathe('trim', [(.055, 0), (.078, .008), (.08, .04), (.055, .05)], (0, .06, h - .005), mat('fur' + trim, trim, 1, sheen=.8, bump=1, bscale=80), 36, parent=e)
        displace(subsurf(t, 2), .025, .02)
        for i in range(4):
            tube('lace', [(-.03, -.0 + .0 * i, .13 + i * .035), (0, -.012, .137 + i * .035), (.03, 0, .13 + i * .035)], .005, mat('lace', '#f3e7d3', .9), parent=e, res=3)
    if kind == 'wel':
        lathe('band', [(.0665, 0), (.071, .004), (.071, .02), (.0665, .024)], (0, .06, h + .008), mat('bo2' + trim, trim, .4, coat=.4), 36, parent=e)
    return e


def suitcase(x, y, z, size, col, rot=0, tag=None):
    e = empty('su', (x, y, z), (0, 0, rot))
    sx, sy, sz = size
    m = mat('su' + col, col, .5, bump=.25, bscale=90, var=.15, vscale=4)
    ld = mat('leath', '#8a5a3a', .45, bump=.3, bscale=70)
    br = mat('brass', '#d9a441', .25, metal=1)
    box('b', size, (0, 0, sz / 2 + .012), m, .035, parent=e, seg=5)
    box('l', (sx + .006, .012, sz + .006), (0, 0, sz / 2 + .012), mat('dk', '#3c3140', .6), .036, parent=e)
    for q in (-.3, .3):
        box('st', (.035, sy + .012, sz + .014), (q * sx, 0, sz / 2 + .012), ld, .012, parent=e)
        box('bk', (.05, .01, .04), (q * sx, -sy / 2 - .01, sz * .72), br, .004, parent=e)
    for ax in (-1, 1):
        for az in (0, 1):
            sphere('cn', .035, (ax * (sx / 2 - .018), -sy / 2 + .012, .012 + .018 + az * (sz - .036)), ld, (1, .7, 1), seg=16, parent=e)
    tube('h', [(-.07, 0, sz + .008), (-.06, 0, sz + .05), (.06, 0, sz + .05), (.07, 0, sz + .008)], .011, ld, parent=e)
    return e


def gift(x, y, z, size, col, rib, rot=0):
    e = empty('g', (x, y, z), (0, 0, rot))
    sx, sy, sz = size
    m = mat('gi' + col, col, .42, coat=.15)
    r = mat('ri' + rib, rib, .35, sheen=.5, coat=.2)
    box('b', size, (0, 0, sz / 2), m, .008, parent=e)
    box('l', (sx + .012, sy + .012, .05), (0, 0, sz - .025), m, .008, parent=e)
    box('r', (.035, sy + .018, sz + .008), (0, 0, sz / 2 + .001), r, .004, parent=e)
    box('r', (sx + .018, .035, sz + .008), (0, 0, sz / 2 + .001), r, .004, parent=e)
    for a in range(6):
        t = a * pi / 3
        pts = [(0, 0, 0), (.05 * math.cos(t), .05 * math.sin(t), .055), (.095 * math.cos(t), .095 * math.sin(t), .03), (.05 * math.cos(t), .05 * math.sin(t), .006), (0, 0, .004)]
        o = tube('bw', [(p[0], p[1], p[2] + sz + .006) for p in pts], .008, r, parent=e, res=3)
    sphere('kn', .018, (0, 0, sz + .015), r, seg=16, parent=e)
    return e


def hat(x, y, z, col, pom, s=1, rot=0):
    m = mat('ht' + col, col, .95, sheen=.5, bump=1, bscale=8, kind='wave', stretch=(6, 6, .1))
    e = empty('hat', (x, y, z), (0, 0, rot), s)
    lathe('h', [(.1, .02), (.108, .05), (.1, .1), (.075, .15), (.035, .18), (.001, .188)], (0, 0, 0), m, 48, parent=e)
    t = lathe('br', [(.1, 0), (.117, .006), (.12, .045), (.104, .055)], (0, 0, 0), mat('hb' + pom, pom, .95, sheen=.5, bump=1, bscale=60), 48, parent=e)
    p = sphere('pom', .04, (0, 0, .205), mat('hb' + pom, pom, .95), parent=e)
    displace(subsurf(p, 1), .03, .015)


def build():
    # shell: floor, wall with panelling
    fl = wood('floor', '#8a5a3c', '#c08a5c', .35, 1, 'y', .4)
    for i in range(66):
        box('fb', (.118, 5, .03), (-4.6 + i * .12, 0, -.015), fl, .003, seg=1)
    wall = mat('wall', '#b9c9b4', .85, bump=.05, bscale=60)
    tr = mat('trim', '#fbf3e8', .45, coat=.1)
    box('w', (12, .1, 4), (0, 1.3, 2), wall, 0)
    # wallpaper sprigs
    sp = mat('sprig', '#9fb59d', .9)
    for i in range(36):
        for j in range(13):
            x, z = -4.4 + i * .2 + (.1 if j % 2 else 0), 1.35 + j * .17
            for q in (-1, 0, 1):
                sphere('sp', .017, (x + q * .016, 1.249, z + (0 if q else .016)), sp, (.5, .12, 1.3), (0, q * .7, 0), 8)
    box('wa', (12, .04, 1.18), (0, 1.24, .59), tr, .005)
    box('wr', (12, .09, .05), (0, 1.22, 1.2), tr, .015)
    box('sk', (12, .07, .16), (0, 1.22, .08), tr, .012)
    for i in range(18):
        x = -4.9 + i * .43
        for (w, h, dx, dz) in ((.34, .02, 0, .4), (.34, .02, 0, -.4), (.02, .82, -.17, 0), (.02, .82, .17, 0)):
            box('pn', (w, .025, h), (x + dx, 1.215, .66 + dz), tr, .006, seg=2)
    # rack
    wd = wood('rackw', '#6e4430', '#a06c48', .4, 1.4, 'x', .3)
    box('rack', (2.75, .045, .17), (.72, 1.225, 1.92), wd, .015)
    box('shelf', (2.85, .26, .035), (.72, 1.13, 2.1), wd, .01)
    for q in (-.55, .72, 1.98):
        tube('br', [(q, 1.2, 1.96), (q, 1.12, 2.02), (q, 1.02, 2.08)], .012, mat('brass', '#d9a441', .25, metal=1))
    pegs = [-.5 + i * .305 for i in range(9)]
    for x in pegs:
        tube('peg', [(x, 1.2, 1.9), (x, 1.12, 1.89), (x, 1.085, 1.925)], .012, mat('brass', '#d9a441', .25, metal=1))
        sphere('pk', .02, (x, 1.083, 1.93), mat('brass', '#d9a441', .25, metal=1), seg=16)
    # coats: aunts, uncles, cousins
    P = dict(zip(range(9), pegs))
    coat(P[0], 1.08, 1.9, 1.0, '#4f727c', L=1.12, wide=1.1, seed=1, scarf=('#e2b75a', '#f5ead6'))
    coat(P[1], .9, 1.88, .72, '#e0a94c', L=.84, wide=1.15, seed=3, hood=True, quilt=True, buttons=False)
    coat(P[2] - .02, 1.06, 1.9, .99, '#ab5257', L=1.04, wide=1.0, seed=2, fur=True)
    coat(P[3], .92, 1.88, .66, '#6ea096', L=.8, wide=1.12, seed=5, hood=True, fur=True, quilt=True, buttons=False)
    coat(P[4], 1.05, 1.9, 1.02, '#80617f', L=1.1, wide=1.02, seed=4, scarf=('#8fae98', '#f1e4cf'))
    coat(P[5], .92, 1.88, .74, '#d58d90', L=.86, wide=1.1, seed=7, hood=True, buttons=True)
    coat(P[6], 1.05, 1.9, 1.04, '#8f6f52', L=1.08, wide=1.12, seed=6)
    coat(P[7], .98, 1.9, 1.0, '#4a5c80', L=1.12, wide=1.1, seed=8, scarf=('#b5494f', '#f3e7d3'))
    coat(P[8], 1.05, 1.9, .95, '#8aa07a', L=.95, wide=1.02, seed=9, fur=True)
    hat(-.42, 1.1, 2.12, '#b5494f', '#f3e7d3')
    hat(-.1, 1.12, 2.12, '#e0a94c', '#7d5a78', .85, .4)
    hat(.95, 1.1, 2.12, '#5f9189', '#f3e7d3', .9)
    hat(1.62, 1.12, 2.12, '#7d5a78', '#e2b75a', 1)
    gift(.45, 1.12, 2.118, (.34, .2, .15), '#d9b26a', '#b5494f', .1)
    gift(1.28, 1.12, 2.118, (.2, .18, .2), '#6f9d93', '#f3e7d3', -.2)
    # bench with things
    box('seat', (2.3, .36, .045), (.85, .95, .46), wd, .012)
    for x in (-.2, .85, 1.9):
        box('leg', (.05, .32, .44), (x, .96, .22), wd, .01)
    # boots in a row under and in front
    B1 = [(-.62, .55, 1.12, '#5b4038', 'boot', .15), (-.42, .56, 1.12, '#5b4038', 'boot', -.05),
          (-.16, .52, .95, '#a8454c', 'boot', .1), (.02, .5, .95, '#a8454c', 'boot', -.12),
          (.24, .47, .68, '#e0a94c', 'wel', .2), (.38, .45, .68, '#e0a94c', 'wel', -.1),
          (.6, .52, 1.08, '#3f4a5e', 'wel', .05), (.79, .53, 1.08, '#3f4a5e', 'wel', -.1),
          (1.02, .45, .6, '#d07f86', 'boot', .3), (1.15, .5, .6, '#d07f86', 'boot', -.2),
          (1.38, .5, 1.0, '#7a5a86', 'boot', .08), (1.56, .5, 1.0, '#7a5a86', 'boot', -.1)]
    for x, y, s, c, k, r in B1:
        boot(x, y, 0, s, c, k, r, '#f3e7d3')
    for x, y, s, c, k, r in ((.0, .95, .75, '#5f9189', 'wel', .1), (.14, .94, .75, '#5f9189', 'wel', -.05), (.5, .97, 1.05, '#6b4a38', 'boot', 0), (.68, .97, 1.05, '#6b4a38', 'boot', 0), (1.15, .97, .9, '#8f6b4c', 'boot', 0), (1.32, .97, .9, '#8f6b4c', 'boot', .1)):
        boot(x, y, 0, s, c, k, r, '#efe3d2')
    suitcase(-1.12, .92, 0, (.66, .24, .46), '#6f8f8a', .12)
    suitcase(-1.08, .92, .475, (.5, .22, .32), '#c47a5a', -.1)
    gift(-1.05, .9, .81, (.26, .22, .2), '#b5494f', '#f0d9a6', .3)
    gift(1.98, .42, 0, (.4, .34, .34), '#7d9f94', '#f3e7d3', -.25)
    gift(2.02, .42, .345, (.27, .25, .2), '#e0b25e', '#a8454c', .2)
    # rug
    rg = mat('rug', '#a8505a', 1, bump=.15, bscale=90)
    rg2 = mat('rug2', '#ecd9b8', 1, bump=.15, bscale=90)
    lathe('rug', [(1.0, 0), (1.0, .02), (.001, .021)], (.5, -.35, 0), rg, 90, scale=(1.55, .72, 1))
    for r0, r1 in ((.93, .86), (.7, .66), (.45, .3)):
        lathe('rug2', [(r0, .02), (r0 - .005, .026), (r1 + .005, .026), (r1, .02)], (.5, -.35, 0), rg2, 90, scale=(1.55, .72, 1), cap=False)
    # tear-off calendar: January 1
    cx, cz = -1.02, 1.93
    cb = mat('calb', '#a8333f', .4, coat=.4)
    box('cb', (.46, .02, .62), (cx, 1.235, cz), wd, .01)
    for i in range(5):
        box('cp', (.38, .003, .46), (cx + .002 * i, 1.22 - i * .004, cz - .045), mat('paper', '#fffaf0', .85), .0008, (0, .004 * (i - 2), 0), seg=1)
    box('ct', (.4, .03, .1), (cx, 1.212, cz + .215), cb, .008)
    text('c1', 'JANUARY', .068, (cx, 1.194, cz + .213), mat('paper', '#fffaf0', .85), font=B, depth=.001)
    text('c2', '1', .36, (cx - .01, 1.2, cz - .06), cb, font=B, depth=.001)
    for q in (-.12, .12):
        tube('ring', [(cx + q, 1.215, cz + .25), (cx + q, 1.185, cz + .275), (cx + q, 1.225, cz + .29)], .006, mat('brass', '#d9a441', .25, metal=1))
    # fir garland along the shelf with lights
    fir = mat('fir', '#3f7a5f', .8, var=.5, vscale=9, color2='#2c5a4a')
    rnd = random.Random(5)
    for i in range(520):
        u = rnd.random()
        x = -.72 + u * 2.88
        z = 2.08 - .06 * abs(math.sin(u * pi * 5)) + rnd.uniform(-.022, .022)
        sphere('n', .035, (x, .99 + rnd.uniform(-.02, .02), z), fir, (.16, .16, 1), (rnd.uniform(-1.2, 1.2), rnd.uniform(-1.6, 1.6), 0), 6)
    for i in range(26):
        u = (i + .5) / 26
        sphere('gl', .012, (-.72 + u * 2.88, .955, 2.07 - .06 * abs(math.sin(u * pi * 5))), mat('fl', '#ffcf86', .3, emit='#ffb45a', estr=16), seg=12)
        if i % 3 == 0:
            sphere('be', .017, (-.68 + u * 2.88, .95, 2.045 - .06 * abs(math.sin(u * pi * 5))), mat('berry', '#b8303c', .25, coat=.6), seg=14)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reset(2)
    build()
    world([(-1, '#d8c3b0'), (0, '#efd9c4'), (1, '#f6e9da')], .55)
    area((-2.6, -2.6, 3.2), (.4, 1, 1.0), 1.6, 150, '#ffd7a6')
    area((3.0, -2.2, 2.2), (.6, 1, 1.0), 1.4, 46, '#cfd6ff')
    area((.6, -.6, 3.3), (.7, .8, 0), .9, 46, '#ffc98a')
    c = camera((.1, -3.6, 1.42), (.1, 1, 1.14), 33, (.1, .8, 1.3), 5)
    c.data.shift_x = -.27
    setup(int(a[0]), int(a[1]), int(a[2]), exposure=.1)
    render(a[3])
