"""Sherry's house on January 1st. Seven windows, each lit on its own; also the porch close-up."""
from lib import *

W = {  # window: centre x, bottom z, width, height, y of the wall
    'w1': (-2.75, .95, 2.3, 1.65, 0), 'w2': (2.75, .95, 2.3, 1.65, 0),
    'w3': (-3.0, 4.0, 1.35, 1.6, 0), 'w4': (0, 4.0, 1.5, 1.6, 0), 'w5': (3.0, 4.0, 1.35, 1.6, 0),
    'w6': (-1.95, 6.98, 1.0, 1.08, .4), 'w7': (1.95, 6.98, 1.0, 1.08, .4),
}
HW, HD, EAVE, RIDGE = 4.6, 6.0, 6.1, 9.0


def materials():
    mat('siding', '#7f9a93', .6, var=.12, vscale=2, color2='#5f7f7c', bump=.05, bscale=30)
    mat('trim', '#f6efe6', .5, var=.08, vscale=4, color2='#d8cfc6')
    mat('snow', '#f4f5fb', .75, sss=.6, bump=.18, bscale=26, detail=8)
    mat('roof', '#5b4a5c', .8, var=.5, vscale=6, color2='#3f3346')
    mat('door', '#a8333f', .35, coat=.5)
    mat('brass', '#d9a441', .25, metal=1)
    mat('dark', '#2c2733', .4)
    mat('stone', '#8d8389', .85, var=.6, vscale=5, color2='#6a6270', bump=.5, bscale=9)
    mat('glass', '#ffffff', .02, trans=1, ior=1.1, spec=.6)
    mat('curtain', '#f3dcc0', .9, sheen=.3)
    mat('curtain2', '#d99a8c', .9, sheen=.3)
    mat('wall_in', '#e9c79a', .9, emit='#8f7fb8', estr=.035)
    mat('fir', '#417a63', .85, var=.6, vscale=5, color2='#2c5a50', bump=.9, bscale=30)
    mat('bark', '#5a463d', .9, bump=.6, bscale=12)
    mat('berry', '#b8303c', .3, coat=.5)
    mat('bow', '#b3303e', .45, sheen=.4)
    mat('floorw', '#a98f80', .6, var=.3, vscale=4, color2='#80695f')


def siding(x0, x1, z0, z1, y, holes, sn=-1, roofline=None):
    """Clapboards as real boards; holes = [(x0, x1, z0, z1)]."""
    v, f = [], []
    h = .17
    k = int((z1 - z0) / h) + 1
    for i in range(k):
        a, b = z0 + i * h, min(z0 + (i + 1) * h, z1) + .02
        zc = (a + b) / 2
        xa, xb = x0, x1
        if roofline:
            xa, xb = roofline(zc)
            if xb - xa < .05:
                continue
        segs = [(xa, xb)]
        for hx0, hx1, hz0, hz1 in holes:
            if hz0 < zc < hz1:
                n = []
                for s0, s1 in segs:
                    if hx1 <= s0 or hx0 >= s1:
                        n.append((s0, s1))
                    else:
                        if hx0 > s0:
                            n.append((s0, hx0))
                        if hx1 < s1:
                            n.append((hx1, s1))
                segs = n
        for s0, s1 in segs:
            o = len(v)
            v += [(s0, y - .075, a), (s1, y - .075, a), (s1, y - .02, b), (s0, y - .02, b), (s0, y + .03, a), (s1, y + .03, a), (s1, y + .03, b), (s0, y + .03, b)]
            f += [tuple(o + q for q in t) for t in ((0, 1, 2, 3), (1, 0, 4, 5), (3, 2, 6, 7), (0, 3, 7, 4), (2, 1, 5, 6), (5, 4, 7, 6))]
    return add('siding', v, f, MATS['siding'])


def curtain(x, z0, z1, w, y, m, side):
    def fn(u, vv):
        pinch = 1 - .45 * math.exp(-((vv - .42) / .22) ** 2)
        xx = (u * w * pinch) * side
        return (x + xx, y + .035 * math.sin(u * 26) * (.6 + .4 * pinch), z0 + (z1 - z0) * vv)
    return grid('cur', 60, 24, fn, m, solid=.01)


def window(key, lit):
    x, z, w, h, y = W[key]
    t = MATS['trim']
    fr = .13
    # outer trim, sill with snow
    box('tl', (fr, .14, h + .1), (x - w / 2 - fr / 2, y - .08, z + h / 2), t, .015)
    box('tr', (fr, .14, h + .1), (x + w / 2 + fr / 2, y - .08, z + h / 2), t, .015)
    box('tt', (w + fr * 2.8, .2, fr * 1.3), (x, y - .1, z + h + fr * .6), t, .02)
    box('ts', (w + fr * 3, .28, fr * .8), (x, y - .14, z - fr * .4), t, .02)
    s = box('ss', (w + fr * 2.6, .26, .09), (x, y - .15, z + .05), MATS['snow'], .04)
    subsurf(s, 2)
    displace(s, .06, .25)
    # sashes
    n = 2 if w > 2 else 1
    for i in range(n):
        cw = w / n
        cx = x - w / 2 + cw * (i + .5)
        for sx in (-1, 1):
            box('sv', (.06, .06, h), (cx + sx * (cw / 2 - .03), y - .02, z + h / 2), t, .01)
        for zz in (z + .04, z + h / 2, z + h - .04):
            box('sh', (cw, .052, .07), (cx, y - .02, zz), t, .01)
        box('mv', (.03, .034, h), (cx, y - .015, z + h / 2), t, .005)
        if h > 1.2:
            for q in (.25, .75):
                box('mh', (cw, .028, .03), (cx, y - .015, z + h * q), t, .005)
    g = box('gl', (w, .012, h), (x, y + .02, z + h / 2), MATS['glass'], 0)
    g.visible_shadow = False
    # a small room behind
    D = 1.5
    ex = .5
    v = [(x - w / 2 - ex, y + .05, z - .5), (x + w / 2 + ex, y + .05, z - .5), (x + w / 2 + ex, y + D, z - .5), (x - w / 2 - ex, y + D, z - .5),
         (x - w / 2 - ex, y + .05, z + h + .35), (x + w / 2 + ex, y + .05, z + h + .35), (x + w / 2 + ex, y + D, z + h + .35), (x - w / 2 - ex, y + D, z + h + .35)]
    add('room', v, [(0, 1, 2, 3), (7, 6, 5, 4), (2, 6, 7, 3), (1, 5, 6, 2), (3, 7, 4, 0)], MATS['wall_in'])
    cm = MATS['curtain2'] if key in ('w1', 'w2') else MATS['curtain']
    cwid = w * .24
    curtain(x - w / 2 - .02, z - .1, z + h + .1, cwid, y + .16, cm, 1)
    curtain(x + w / 2 + .02, z - .1, z + h + .1, cwid, y + .16, cm, -1)
    # something on the sill
    if key in ('w3', 'w5', 'w7'):
        lathe('pot', [(.07, 0), (.1, .16), (.11, .17), (.1, .19)], (x + .1, y + .2, z + .02), MATS['door'], 24)
        for i in range(9):
            a = i * 2.4
            sphere('leaf', .07, (x + .1 + .07 * math.cos(a), y + .2 + .05 * math.sin(a), z + .27 + .05 * (i % 3)), MATS['fir'], (1, .6, 1.2), (0, a, 0), 12)
    if key in ('w4', 'w6'):
        lathe('lampb', [(.08, 0), (.03, .04), (.02, .3)], (x - .12, y + .5, z), MATS['brass'], 24)
        lathe('lamps', [(.2, .28), (.12, .52)], (x - .12, y + .5, z), MATS['curtain'], 32)
    if key == 'w1':   # the lamp over the dining table and chair backs
        lathe('pend', [(.34, 0), (.3, .06), (.12, .2), (.02, .24), (.02, .7)], (x, y + .8, z + h * .62), MATS['door'], 40)
        for i in (-1, 0, 1):
            box('ch', (.34, .05, .5), (x + i * .6, y + .55, z + .1), MATS['bark'], .05)
    if key == 'w2':
        box('tv', (1.2, .06, .7), (x + .1, y + 1.3, z + .75), MATS['dark'], .02)
        b = lathe('sofa', [(.2, -.9), (.24, -.85), (.24, .85), (.2, .9)], (x, y + .55, z + .02), MATS['curtain2'], 24, (0, pi / 2, 0))
    if lit:
        power = {'w1': 126, 'w2': 126, 'w4': 78}.get(key, 63)
        q = point((x, y + .62, z + h * .95), power, '#ffb043', .14)
        q.visible_transmission = q.visible_glossy = False


def conifer(x, y, s, seed, tiers=7):
    rnd = random.Random(seed)
    parts = []
    cyl('tr', .12 * s, 1.0 * s, (x, y, -.1), MATS['bark'], 12)
    H = 4.6 * s
    for t in range(tiers):
        q = t / tiers
        r = 1.45 * s * (1 - q) ** .85 + .12 * s
        z = .55 * s + H * q * .86
        hh = 1.25 * s * (1 - q * .45)
        n = 13 + rnd.randint(-1, 2)
        ph = rnd.random() * 6
        for lay, mm in ((0, 'fir'), (1, 'snow')):
            seg = 104
            v, f = [], []
            rings = 9
            for i in range(rings):
                u = i / (rings - 1)
                for k in range(seg):
                    a = 2 * pi * k / seg
                    lob = abs(math.sin(a * n / 2 + ph))
                    rr = r * u * (.72 + .28 * lob ** .7) * (1 + .06 * math.sin(a * 3 + ph))
                    if lay:
                        rr *= .84 + .16 * noise.noise((math.cos(a) * 2, math.sin(a) * 2, t * 3.1))
                    drop = u ** 1.35 * hh * .62 + .12 * s * (1 - lob) * u ** 2
                    v.append((x + rr * math.cos(a), y + rr * math.sin(a), z + hh * .72 - drop + (.13 * s * (1 - u ** 4) + .02 * s if lay else 0)))
            for i in range(rings - 1):
                for k in range(seg):
                    k2 = (k + 1) % seg
                    f.append((i * seg + k, (i + 1) * seg + k, (i + 1) * seg + k2, i * seg + k2))
            o = add('tier', v, f, MATS[mm], smooth=True)
            md = o.modifiers.new('so', 'SOLIDIFY')
            md.thickness = (.05 if lay else .03) * s
            displace(o, .05 * s, .18 * s)


def snow_slab(name, corners, th=.2, n=44, mm='snow', sag=.0):
    """A soft slab of snow over a sloping rectangle given by four corners."""
    a, b, c, d = [Vector(p) for p in corners]
    nrm = (b - a).cross(d - a).normalized()
    if nrm.z < 0:
        nrm = -nrm

    def fn(u, v):
        p = a.lerp(b, u).lerp(d.lerp(c, u), v)
        e = min(u, 1 - u, 1) * 14
        g = min(v, 1 - v) * 14
        k = min(1, e) ** .5 * min(1, g) ** .5
        k *= .8 + .4 * noise.noise((p.x * .9, p.y * .9, p.z * .9))
        return tuple(p + nrm * (th * k + .01))
    o = grid(name, n * 2, n, fn, MATS[mm])
    return o


def roof_plane(x0, x1, y0, z0, y1, z1, th=.14):
    n = Vector((0, -(z1 - z0), (y1 - y0))).normalized() * th
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)]
    v += [(p[0], p[1] + n.y, p[2] + n.z) for p in v]
    o = add('roof', v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], MATS['roof'])
    bevel(o, .02)
    # shingle rows
    rows = int(math.hypot(y1 - y0, z1 - z0) / .22)
    for i in range(rows):
        u = (i + .1) / rows
        y, z = y0 + (y1 - y0) * u, z0 + (z1 - z0) * u
        ang = math.atan2(z1 - z0, y1 - y0)
        box('sg', (x1 - x0, .24, .03), ((x0 + x1) / 2, y + n.y * 1.15 + .1 * math.cos(ang), z + n.z * 1.15 + .1 * math.sin(ang)), MATS['roof'], .008, (ang - .06, 0, 0), seg=1)


def wreath(x, y, z, r, seed=3):
    rnd = random.Random(seed)
    proto = None
    leafs = []
    for i in range(230):
        a = rnd.random() * 2 * pi
        b = rnd.random() * 2 * pi
        rr = r + math.cos(b) * r * .24
        p = (x + rr * math.cos(a), y - .05 - abs(math.sin(b)) * r * .2, z + rr * math.sin(a))
        o = sphere('n', r * .11, p, MATS['fir'], (.35, .35, 1.7), (rnd.random() * 3, rnd.random() * 3, rnd.random() * 3), 8)
        leafs.append(o)
    for i in range(16):
        a = i / 16 * 2 * pi + rnd.random() * .3
        sphere('b', r * .07, (x + r * math.cos(a) * (1 + rnd.uniform(-.12, .12)), y - .06 - r * .22, z + r * math.sin(a)), MATS['berry'], seg=16)
    for s in (-1, 1):
        o = sphere('bow', r * .2, (x + s * r * .24, y - .09 - r * .22, z - r * .98), MATS['bow'], (1.25, .5, .75), (0, s * .35, 0), 24)
        tube('rib', [(x, y - .1 - r * .22, z - r), (x + s * r * .16, y - .12 - r * .2, z - r * 1.35), (x + s * r * .26, y - .1 - r * .2, z - r * 1.75)], r * .06, MATS['bow'])
    sphere('knot', r * .1, (x, y - .12 - r * .22, z - r), MATS['bow'], seg=20)


def garland(p0, p1, sag, n, lit, swags=4, r=.035):
    cols = ['#ffb347', '#ff7d5a', '#ffd98a', '#7ec8a4', '#f58ca0']
    prev = None
    pts = []
    for i in range(n + 1):
        u = i / n
        s = (u * swags) % 1
        z = -sag * 4 * s * (1 - s)
        p = Vector(p0).lerp(Vector(p1), u) + Vector((0, 0, z))
        pts.append(tuple(p))
    tube('wire', pts, .012, MATS['fir'], res=2)
    for i, p in enumerate(pts):
        if i % 1 == 0:
            c = cols[i % 5]
            m = mat('bulb%d%s' % (i % 5, 'L' if lit else ''), c, .25, coat=.6, emit=c if lit else None, estr=3.2 if lit else 0)
            sphere('bulb', r, (p[0], p[1], p[2] - r * 1.2), m, (1, 1, 1.45), seg=16)


def car(x, y, rot, m, s=1, wagon=True, load=()):
    e = empty('car', (x, y, 0), (0, 0, rot), s)
    L, B = 3.6, 1.6
    def prof(o):
        subsurf(o, 2)
        return o
    body = box('body', (L, B, .62), (0, 0, .66), m, .2, parent=e, seg=5)
    hood = box('low', (L * .97, B * .96, .3), (0, 0, .42), MATS['dark'], .1, parent=e)
    cab_l = 2.25 if wagon else 1.75
    cx = .28 if wagon else .1
    v = []
    zt, zb = 1.52, .92
    for z, ins, wy in ((zb, 0, B / 2 - .06), (zt, .28, B / 2 - .2)):
        v += [(cx - cab_l / 2 + ins * 1.6, -wy, z), (cx + cab_l / 2 - ins * .5, -wy, z), (cx + cab_l / 2 - ins * .5, wy, z), (cx - cab_l / 2 + ins * 1.6, wy, z)]
    fcs = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    bevel(add('cab', v, fcs, mat('carglass', '#4a5a72', .08, coat=1, spec=.8), parent=e), .1, 4)
    bevel(box('top', (cab_l - .62, B - .36, .1), (cx + .14, 0, 1.53), m, .045, parent=e), .04)
    for px in (-cab_l / 2 + .62, 0.05, cab_l / 2 - .14):
        for sy in (-1, 1):
            box('pil', (.08, .06, .62), (cx + px, sy * (B / 2 - .12), 1.22), m, .02, (sy * .22, 0, 0), parent=e)
    for wx in (-1.1, 1.1):
        for sy in (-1, 1):
            cyl('tyre', .36, .24, (wx, sy * (B / 2 - .02) + .12, .36), mat('tyre', '#2f2b33', .8), 36, (pi / 2, 0, 0), .06, parent=e)
            cyl('rim', .2, .26, (wx, sy * (B / 2 - .02) + .13, .36), MATS['trim'], 28, (pi / 2, 0, 0), .03, parent=e)
    for sy in (-1, 1):
        sphere('hl', .13, (-L / 2 + .03, sy * .52, .74), mat('lamp', '#fff3d2', .1, coat=1), (.45, 1, 1), seg=20, parent=e)
        sphere('tl', .1, (L / 2 - .02, sy * .58, .76), MATS['berry'], (.4, 1, 1.3), seg=20, parent=e)
    box('bump', (.12, B * .94, .13), (-L / 2, 0, .46), MATS['trim'], .05, parent=e)
    box('bump', (.12, B * .94, .13), (L / 2, 0, .46), MATS['trim'], .05, parent=e)
    if load:
        for k in (-.5, .5):
            box('rack', (.05, B - .3, .04), (cx + k, 0, 1.64), MATS['dark'], .01, parent=e)
        for (lx, ly, sx, sy, sz, c, rib) in load:
            lm = mat('load' + c, c, .5, bump=.1, bscale=30)
            box('ld', (sx, sy, sz), (lx, ly, 1.68 + sz / 2), lm, .035, parent=e)
            if rib:
                rm = mat('rib' + rib, rib, .4, sheen=.4)
                box('rb', (sx + .012, .07, sz + .012), (lx, ly, 1.68 + sz / 2), rm, .02, parent=e)
                box('rb', (.07, sy + .012, sz + .012), (lx, ly, 1.68 + sz / 2), rm, .02, parent=e)
                for q in (-1, 1):
                    sphere('bw', .09, (lx + q * .08, ly, 1.7 + sz), rm, (1.2, .6, .7), (0, q * .5, 0), 16, parent=e)
    else:
        o = grid('csn', 40, 24, lambda u, v: (cx + .14 + (u - .5) * (cab_l - .66), (v - .5) * (B - .4), 1.56 + .13 * min(1, min(u, 1 - u) * 9) ** .5 * min(1, min(v, 1 - v) * 7) ** .5), MATS['snow'], parent=e)
    o = grid('hsn', 30, 24, lambda u, v: (-L / 2 + .12 + u * .72, (v - .5) * (B - .3), .95 + .09 * min(1, min(u, 1 - u) * 5) ** .5 * min(1, min(v, 1 - v) * 7) ** .5), MATS['snow'], parent=e)
    return e


def ground():
    trail = []
    for i in range(15):
        yy = -2.6 - i * .5
        xx = .15 * math.sin(i * .7)
        trail.append((xx + (.14 if i % 2 else -.14), yy, .15, .1))
        trail.append((xx + .75 + (.1 if i % 2 else -.1), yy - .2, .11, .075))
    ruts = [(3.2, 1), (4.7, 1)]

    def fn(u, v):
        x, y = -26 + u * 46, -22 + v * 37
        z = .1 * noise.noise((x * .25, y * .25, 0)) + .05 * noise.noise((x * .9, y * .9, 3))
        path = math.exp(-(x / .95) ** 4) if y < -2 else 0
        z = z * (1 - path) - .1 * path
        dr = math.exp(-((x + 7.0) / 1.5) ** 4) if y < -1 else 0
        z = z * (1 - .8 * dr) - .06 * dr
        for (fx, fy, fl, fw) in trail:
            if abs(x - fx) < .3 and abs(y - fy) < .35:
                q = ((x - fx) / fw) ** 2 + ((y - fy) / fl) ** 2
                if q < 2.2:
                    z -= .055 * max(0, 1 - (q / 1.5) ** 2) - .012 * math.exp(-(q - 1.7) ** 2 * 5)
        for rx in (-7.8, -6.2):
            if y < -3.2:
                z -= .05 * math.exp(-((x - rx) / .13) ** 4)
        far = max(0, y - 6)
        return (x, y, z + far * .05 + .05 * max(0, abs(x) - 11))
    return grid('ground', 1000, 800, fn, MATS['snow'])


def build(lit=(), lights_garland=False):
    materials()
    holes = {k: (x - w / 2, x + w / 2, z, z + h) for k, (x, z, w, h, y) in W.items()}
    front = [holes[k] for k in ('w1', 'w2', 'w3', 'w4', 'w5')] + [(-.62, .62, 0, 2.75)]
    siding(-HW, HW, .35, EAVE, 0, front)
    # sides and body
    def gable(z):
        if z < EAVE:
            return (0, HD)
        k = (z - EAVE) / (RIDGE - EAVE)
        return (k * HD / 2, HD - k * HD / 2)
    for sx in (-1, 1):
        s = siding(0, HD, .35, RIDGE, 0, [], roofline=gable)
        s.rotation_euler = (0, 0, pi / 2 * (1 if sx > 0 else 1))
        s.location = (sx * HW, 0, 0)
        if sx < 0:
            s.scale = (1, -1, 1)
    for sx in (-1, 1):
        box('corner', (.2, .2, EAVE - .3), (sx * HW, -.03, .3 + EAVE / 2 - .1), MATS['trim'], .02)
    box('frieze', (HW * 2 + .1, .1, .32), (0, -.08, EAVE - .12), MATS['trim'], .02)
    box('belt', (HW * 2 + .1, .1, .2), (0, -.08, 3.45), MATS['trim'], .02)
    box('base', (HW * 2 + .06, .1, .42), (0, -.02, .18), MATS['stone'], .03)
    # roof
    ov = .55
    sl = (RIDGE - EAVE) / (HD / 2)
    roof_plane(-HW - ov, HW + ov, -ov, EAVE - ov * sl, HD / 2, RIDGE)
    roof_plane(-HW - ov, HW + ov, HD + ov, EAVE - ov * sl, HD / 2, RIDGE)
    snow_slab('rs', [(-HW - ov - .03, -ov + .02, EAVE - ov * sl + .16), (HW + ov + .03, -ov + .02, EAVE - ov * sl + .16), (HW + ov + .03, HD / 2, RIDGE + .16), (-HW - ov - .03, HD / 2, RIDGE + .16)], .26, 90)
    box('fascia', (HW * 2 + ov * 2 + .04, .06, .22), (0, -ov - .02, EAVE - ov * sl + .04), MATS['trim'], .015)
    for sx in (-1, 1):
        a = math.atan(sl)
        ln = math.hypot(HD / 2 + ov, RIDGE - EAVE + ov * sl)
        box('barge', (.08, ln, .26), (sx * (HW + ov), (HD / 2 - ov) / 2, (RIDGE + EAVE - ov * sl) / 2 + .02), MATS['trim'], .015, (a, 0, 0))
    # dormers
    for k in ('w6', 'w7'):
        x, z, w, h, y = W[k]
        hw = w / 2 + .3
        top = z + h + .18
        def rl(zz, x=x, hw=hw, top=top):
            if zz < top:
                return (x - hw, x + hw)
            q = (zz - top) / .75
            return (x - hw * (1 - q), x + hw * (1 - q))
        siding(x - hw, x + hw, z - .45, top + .75, y, [holes[k]], roofline=rl)
        for sx in (-1, 1):
            add('cheek', [(x + sx * hw, y, z - .4), (x + sx * hw, y + 2.6, z + h + .2), (x + sx * hw, y, top)], [(0, 1, 2)], MATS['siding'])
            v0, v1 = (x + sx * (hw + .16), top - .16), (x, top + .82)
            v = [(v0[0], y - .22, v0[1]), (v1[0], y - .22, v1[1]), (v1[0], y + 2.9, v1[1]), (v0[0], y + 2.9, v0[1])]
            o = add('dr', v, [(0, 1, 2, 3)], MATS['roof'])
            o.modifiers.new('so', 'SOLIDIFY').thickness = .09
            cs = [(v0[0], y - .24, v0[1] + .07), (v0[0], y + 2.8, v0[1] + .07), (v1[0], y + 2.8, v1[1] + .07), (v1[0], y - .24, v1[1] + .07)]
            snow_slab('ds', cs, .17, 30)
            ln = math.hypot(v1[0] - v0[0], v1[1] - v0[1])
            box('db', (ln + .05, .06, .15), ((v0[0] + v1[0]) / 2, y - .24, (v0[1] + v1[1]) / 2 - .02), MATS['trim'], .01, (0, sx * math.atan2(v1[1] - v0[1], abs(v1[0] - v0[0])), 0))
    # chimney
    box('chim', (.95, .8, 2.3), (3.1, HD / 2 + .3, RIDGE + .35), mat('brick', '#9c5b50', .85, var=.6, vscale=7, color2='#7a4540', bump=.5, bscale=14), .03)
    box('chimt', (1.15, 1.0, .18), (3.1, HD / 2 + .3, RIDGE + 1.5), MATS['trim'], .03)
    s = box('chims', (1.1, .95, .2), (3.1, HD / 2 + .3, RIDGE + 1.66), MATS['snow'], .08)
    subsurf(s, 2)
    # porch
    pd, pw = 2.0, HW + .1
    box('pfloor', (pw * 2, pd, .16), (0, -pd / 2, .34), MATS['floorw'], .02)
    for i in range(26):
        box('pl', (.02, pd, .005), (-pw + i * pw * 2 / 26, -pd / 2, .423), MATS['dark'], 0)
    box('pskirt', (pw * 2, .06, .34), (0, -pd + .04, .16), MATS['trim'], .01)
    for i in range(3):
        box('st', (1.9 + i * .0, .34, .14), (0, -pd - .17 - i * .32, .3 - i * .13), MATS['trim'], .02)
        for sx in (-1, 1):
            q = box('sts', (.42, .32, .07), (sx * .72, -pd - .17 - i * .32, .4 - i * .13), MATS['snow'], .03)
            subsurf(q, 2)
    cols = [-pw + .15, -1.15, 1.15, pw - .15]
    for x in cols:
        lathe('col', [(.15, 0), (.15, .12), (.11, .16), (.1, .3), (.085, 2.1), (.12, 2.18), (.14, 2.22), (.14, 2.32)], (x, -pd + .2, .42), MATS['trim'], 32)
    for a, b in ((cols[0], cols[1]), (cols[2], cols[3])):
        box('rail', (b - a, .08, .07), ((a + b) / 2, -pd + .2, 1.2), MATS['trim'], .02)
        q = box('rsn', (b - a - .3, .11, .08), ((a + b) / 2, -pd + .2, 1.265), MATS['snow'], .035)
        subsurf(q, 2)
        displace(q, .04, .3)
        box('rail', (b - a, .06, .06), ((a + b) / 2, -pd + .2, .56), MATS['trim'], .02)
        n = int((b - a) / .2)
        for i in range(1, n):
            box('bal', (.045, .045, .62), (a + (b - a) * i / n, -pd + .2, .88), MATS['trim'], .006, seg=1)
    box('beam', (pw * 2, .2, .26), (0, -pd + .2, 2.86), MATS['trim'], .02)
    roof_plane(-pw - .3, pw + .3, -pd - .3, 2.92, .02, 3.5, .1)
    snow_slab('ps', [(-pw - .33, -pd - .32, 3.04), (pw + .33, -pd - .32, 3.04), (pw + .33, .0, 3.62), (-pw - .33, .0, 3.62)], .22, 60)
    box('pceil', (pw * 2, pd, .04), (0, -pd / 2, 2.98), MATS['trim'], 0)
    # door
    box('dfr', (.16, .16, 2.4), (-.62, -.06, 1.62), MATS['trim'], .02)
    box('dfr', (.16, .16, 2.4), (.62, -.06, 1.62), MATS['trim'], .02)
    box('dft', (1.5, .2, .18), (0, -.08, 2.8), MATS['trim'], .02)
    box('door', (1.08, .1, 2.28), (0, 0.02, 1.56), MATS['door'], .02)
    for zz, hh in ((.86, .7), (1.95, 1.1)):
        for sx in (-1, 1):
            box('pan', (.36, .06, hh), (sx * .24, -.02, zz), MATS['door'], .03)
    sphere('knob', .055, (.42, -.12, 1.42), MATS['brass'], seg=24)
    cyl('kn2', .04, .05, (.42, -.03, 1.42), MATS['brass'], 20, (pi / 2, 0, 0))
    wreath(0, -.06, 1.98, .3)
    m = box('mat', (1.05, .55, .035), (0, -.55, .44), mat('coir', '#a5794f', 1, bump=1, bscale=90), .01)
    # lanterns by the door
    for sx in (-1, 1):
        lx = sx * .92
        box('lb', (.1, .05, .2), (lx, -.09, 2.02), MATS['dark'], .01)
        box('lg', (.15, .15, .24), (lx, -.2, 2.0), mat('lglass', '#ffe2ac', .2, emit='#ffb45a', estr=6 if 'door' in lit else 1.2), .02)
        lathe('lt', [(.14, 0), (.02, .1), (.001, .12)], (lx, -.2, 2.13), MATS['dark'], 4, (0, 0, pi / 4))
        box('lbt', (.17, .17, .02), (lx, -.2, 1.87), MATS['dark'], .005)
        if 'door' in lit:
            point((lx, -.38, 1.98), 14, '#ffa348', .08)
    for k in W:
        window(k, k in lit)
    garland((-pw - .1, -pd - .34, 2.9), (pw + .1, -pd - .34, 2.9), .22, 60, lights_garland, 6)
    # garden
    ground()
    conifer(-7.4, 2.6, 1.35, 1)
    conifer(-10.6, 4.6, 1.7, 2)
    conifer(7.4, 1.4, 1.3, 3)
    conifer(10.0, 3.6, 1.65, 4)
    conifer(6.1, -2.3, .55, 5, 6)
    conifer(-13.6, 1.0, 1.3, 8)
    conifer(-17.2, 4.0, 1.7, 9)
    conifer(-14.6, -5.0, .7, 10, 6)
    for i, (x, y, s) in enumerate([(-15, 13, 2.0), (-11, 15, 1.6), (13, 13, 2.0), (17, 11, 2.2), (-21, 11, 2.1), (9, 15, 1.6), (-26, 14, 2.0), (-30, 9, 1.8)]):
        conifer(x, y, s, 20 + i, 6)

    def hill(u, v):
        x, y = -75 + u * 150, 12.5 + v * 70
        z = -.3 + 5.5 * v ** 1.2 * (1 + .55 * math.sin(x * .09 + 1.3) + .3 * math.sin(x * .21 + y * .05)) * .8
        return (x, y, z + .25 * noise.noise((x * .12, y * .12, 1)))
    grid('hill', 160, 60, hill, MATS['snow'])
    rnd = random.Random(8)
    for i in range(46):
        u, v = rnd.random(), .22 + .5 * rnd.random()
        p = hill(u, v)
        for t in range(3):
            lathe('ft', [(1.1 - t * .28, 0), (.02, 1.7)], (p[0], p[1], p[2] + t * .95), MATS['fir'], 9, scale=(1.1,) * 3)
    for x, y in ((-33, 44), (-22, 50), (-43, 52), (30, 46)):
        p = hill((x + 75) / 150, (y - 12.5) / 70)
        box('nh', (4.6, 3.6, 2.6), (x, y, p[2] + 1.0), MATS['curtain2'], .05)
        add('nr', [(x - 2.7, y - 2.2, p[2] + 2.2), (x + 2.7, y - 2.2, p[2] + 2.2), (x + 2.7, y, p[2] + 4.2), (x - 2.7, y, p[2] + 4.2)], [(0, 1, 2, 3)], MATS['snow'])
        for q in (-1.2, .2, 1.4):
            box('nw', (.62, .05, .85), (x + q, y - 1.83, p[2] + 1.25), mat('nwin', '#ffcf86', .4, emit='#ffb45a', estr=5), 0)
    for x, r in ((-3.9, .42), (-2.9, .36), (-1.9, .33), (2.0, .34), (3.0, .4), (3.95, .36)):
        for k in range(5):
            sphere('bush', r * (.6 + .1 * (k % 3)), (x + r * .55 * math.cos(k * 1.26), -2.45 + r * .4 * math.sin(k * 1.26), .12 + .06 * (k % 2)), MATS['fir'], seg=20)
        q = sphere('bsn', r * 1.02, (x, -2.45, .24), MATS['snow'], (1.05, .9, .62), seg=28)
        displace(q, .1, .25)
    car(-7.0, -4.4, pi / 2 - .12, mat('car1', '#c65a4c', .25, coat=1), 1, True,
        [(-.2, .25, .9, .5, .26, '#7a5a86', None), (-.15, -.38, .5, .45, .34, '#e6c26a', '#b3303e'), (.65, .1, .5, .7, .3, '#4f8577', '#f3e7d3')])
    car(-9.7, -2.6, pi / 2 + .1, mat('car2', '#e0b04e', .25, coat=1), 1, False)
    # mailbox
    e = empty('mb', (2.0, -5.6, 0), (0, 0, -.1))
    box('mp', (.1, .1, 1.1), (0, 0, .5), MATS['trim'], .02, parent=e)
    b = box('mbx', (.3, .56, .24), (0, 0, 1.15), MATS['door'], .02, parent=e)
    lathe('mbt', [(.15, -.28), (.15, .28)], (0, 0, 1.27), MATS['door'], 40, (pi / 2, 0, 0), parent=e)
    box('mbp', (.62, .03, .2), (0.0, -.31, 1.24), MATS['trim'], .012, parent=e)
    text('nm', 'GREY', .15, (0.0, -.33, 1.235), MATS['dark'], font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', parent=e, sp=1.1)
    q = sphere('mbs', .2, (0, 0, 1.4), MATS['snow'], (.9, 1.55, .5), seg=28, parent=e)


def sky(k=1.0):
    world([(-1, '#c9b7cf'), (-.02, '#ffc090'), (.05, '#f79f8c'), (.16, '#cd86ad'), (.36, '#8375b8'), (1, '#4f5597')], .95 * k)
    if k > 0:
        sun((-.8, .75, -.34), 2.3 * k, '#ffbd98', 9)


def lookout(kind='wide'):
    if kind == 'wide':
        c = camera((-1.6, -27.5, 3.9), (-1.6, 0, 3.9), 34, (0, -1, 3), 1.4)
        c.data.shift_x, c.data.shift_y = -.17, -.075
        return c
    return camera((-3.3, -7.3, 1.85), (-.95, 0, 2.0), 37, (0, -.2, 2), 2.0)


if __name__ == '__main__':
    what = sys.argv[sys.argv.index('--') + 1:]
    kind, lit, W_, H_, spp, out = what[0], what[1], int(what[2]), int(what[3]), int(what[4]), what[5]
    lit = tuple(x for x in lit.split(',') if x and x != '-')
    reset(4)
    only = 'only' in what     # just this light: a separate layer
    build(tuple(x for x in lit if x != 'gar'), 'gar' in lit)
    if only:
        for n_, m_ in MATS.items():
            if not ((n_.startswith('bulb') and 'gar' in lit) or (n_ == 'lglass' and 'door' in lit)):
                m_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
        r_ = bpy.context.scene.render
        r_.use_border = True
        r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = .44, 1, .2, .97
        sky(0)
    else:
        sky(1)
    lookout(kind)
    setup(W_, H_, spp, exposure=.35)
    render(out, exr=out.endswith('.exr'))
