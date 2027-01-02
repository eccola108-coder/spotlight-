"""The five rooms. Each room(k) builds the scene at a stop of the time drum:
0 now · 1 in an hour · 2 tomorrow · 3 next week · 4 next month · 5 in June · 6 a night between two days."""
from lib import *

# light of each stop: sun direction, height, strength, colour, sky, exposure
LIGHT = [
    dict(az=-36, el=44, s=6.0, c='#ffe0b0', top='#6fa9e0', bot='#f3e2cc', w=.72),
    dict(az=-10, el=50, s=6.0, c='#ffecd0', top='#66a6e2', bot='#dfeaf0', w=.8),
    dict(az=-44, el=38, s=5.6, c='#ffd29c', top='#86aede', bot='#f8d6ba', w=.7),
    dict(az=18, el=46, s=5.6, c='#fff0d6', top='#6aaae2', bot='#dceaf0', w=.8),
    dict(az=-24, el=52, s=6.2, c='#ffe8c4', top='#5ea4e2', bot='#dcecf4', w=.84),
    dict(az=-32, el=46, s=7.0, c='#ffdc9e', top='#549fe4', bot='#f2e8cc', w=.86),
]
NIGHT = dict(az=-30, el=35, s=.35, c='#9db4e8', top='#1d2a4e', bot='#3c4a78', w=.16)


def light(k, **over):
    L = dict(NIGHT if k == 6 else LIGHT[k])
    L.update(over)
    sky(L['top'], L['bot'], 1.0 if k != 6 else .5, L['bot'] if k != 6 else '#8fa4da', L['w'])
    sun(L['az'], L['el'], L['s'], L['c'])
    return L


# ------------------------------------------------------------------ 1. the Southampton office
def office(k):
    wall = mat('#cfdcd8', .9, bump=.1, bscale=300)
    white = mat('#f4f1ea', .45, coat=.1)
    oak = wood('#8a5f3e', '#b98a5f')
    dark = mat('#3c4650', .5)
    wall_window(1.15, -6, 2.6, 0, 3.0, -2.15, .62, .98, 2.62, wall)
    frame(1.18, -2.15, .62, .98, 2.62, white, nx=3, nz=1)
    box((.2, 5, 3), (2.45, -1.2, 1.5), mat('#b9cbc8', .9, bump=.1, bscale=300), 0)
    box((12, 7, .1), (-1, -1.5, -.05), wood('#a67c58', '#c79f78', .5), 0)
    box((8.4, .03, .12), (-1.8, 1.13, .06), white, .008)
    # harbour
    sea = mat('#5f93a8', .22, bump=.8, bscale=1.4)
    box((160, 120, .2), (0, 66, -3.2), sea, 0)
    box((40, 5, 1.6), (0, 5.2, -3.4), mat('#a8a49c', .9), .05)
    liner((-9.5, 40, -3.1), 1.0)
    for i, (x, y, h) in enumerate(((11.5, 46, 9), (15, 48, 10.5), (-23, 52, 9.5))):
        crane((x, y, -3), h)
    rnd = random.Random(4)
    for i in range(46):
        x = -62 + i * 2.8
        box((2.6, 2, rnd.uniform(.8, 2.6)), (x, 74, -2.6), mat(rnd.choice(['#b9b0a8', '#c8b8a8', '#a8aeb4', '#c9a898']), .9), .03)
    for x, y, s, c in ((-.9, 15, .5, '#c8685a'), (3.2, 19, .6, '#e6d9c0')):
        sailboat((x, y, -3.1), s * 2.1, c)
    tr = {0: 0, 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 0}[k]
    tree((-4.9, 5.4, -2.6), 4.3, tr, 3)
    # desk
    box((2.5, .82, .045), (-.45, .62, .75), oak, .012)
    for x in (-1.6, .7):
        box((.05, .7, .73), (x, .62, .365), dark, .01)
    # wall calendar on the right of the window
    cal = {5: 'office-jun.png', 4: 'office-may.png'}.get(k, 'office-apr.png')
    box((.62, .012, .79), (1.10, 1.138, 1.86), mat('#ffffff', .8), .003)
    quad(.6, .75, (1.10, 1.13, 1.86), pic(cal, .8))
    for i in range(9):
        tube([(0.86 + i * .06, 1.13, 2.23), (0.86 + i * .06, 1.115, 2.255), (0.86 + i * .06, 1.135, 2.27)], .004, mat('#8f979c', .3, 1), res=4)
    # lamp
    lamp_m = mat('#d89a54', .4, coat=.3)
    lathe([(0, 0), (.085, 0), (.085, .012), (.02, .02), (0, .02)], (-1.42, .82, .772), lamp_m)
    tube([(-1.42, .82, .78), (-1.50, .82, 1.0), (-1.30, .78, 1.24)], .009, lamp_m, smooth=False)
    lathe([(.095, 0), (.06, .07), (.03, .1), (0, .102)], (-1.24, .75, 1.17), lamp_m, rot=(.25, -.5, 0))
    plant((.66, .86, .772), k)
    work = k != 5
    if work:
        monitor((-.08, .78, .772), -.16, 'screen-office.png', 1.15 if k != 6 else .0)
        kb = box((.42, .14, .014), (-.16, .42, .78), mat('#e6e4de', .5), .005, (0, 0, -.1))
        for r in range(4):
            for c in range(13):
                box((.025, .024, .007), (-.185 + c * .031, -.046 + r * .031, .0095), mat('#fbfaf6', .5), .003, parent=kb, seg=2)
        mug((.32, .5, .772), '#c8685a', rot=-.6)
        # paper tray: grows from week to week
        n = {0: 5, 1: 8, 2: 9, 3: 15, 4: 22, 6: 9}[k]
        rnd = random.Random(2)
        for i in range(n):
            box((.22, .3, .004), (-.86 + rnd.uniform(-.008, .008), .62 + rnd.uniform(-.008, .008), .775 + i * .0052), mat(rnd.choice(['#fbf8f0', '#f4efe4', '#ffffff']), .9), .0005, (0, 0, .1 + rnd.uniform(-.06, .06)))
        folders = {0: 3, 1: 3, 2: 4, 3: 5, 4: 6, 6: 3}[k]
        cols = ['#4b8894', '#d89a54', '#8a9f6a', '#c8685a', '#6a7fa8', '#e0c070']
        for i in range(folders):
            box((.052, .25, .31), (-1.22 + i * .056, .84, .93), mat(cols[i], .6), .004)
            box((.034, .004, .09), (-1.22 + i * .056, .713, .97), mat('#fbf7ee', .8), .002)
        if k != 6:
            shirt = ['#7d9fc4', '#7d9fc4', '#e9e4d8', '#9db58a', '#d9a7a0'][k]
            person_back((-.30, -.16, .50), (0, 0, -.16), shirt, '#5b4030', arms=((-.15, .50, .09), (.16, .50, .09)), lean=.09)
            chair((-.30, -.16, 0), -.16)
        else:
            chair((-.1, -.12, 0), .5)
    else:
        # his time there is over: a clear desk, the chair pushed in, the box gone with him
        chair((-.25, .12, 0), 0.05)
        monitor((-.08, .78, .772), -.16, None, 0)
    camera((1.0, -2.6, 1.76), (-.28, .72, 1.16), 28.5, shift=(.155, -.045))
    light(k)
    if k == 6:
        point((-1.2, .7, 1.1), 5)
    area((1.5, -3.5, 2.8), (-.3, .6, .9), 2.6, 46 if k != 6 else 5, '#fff3e4' if k != 6 else '#8ea4e0')


def monitor(loc, rz, screen, emit):
    e = empty(loc, (0, 0, rz))
    al = mat('#c9ccce', .3, .9)
    box((.24, .18, .008), (0, 0, .004), al, .004, parent=e)
    box((.05, .02, .2), (0, .03, .1), al, .006, parent=e)
    box((.68, .022, .42), (0, 0, .36), mat('#2e3238', .4), .009, parent=e)
    if screen:
        quad(.655, .395, (0, -.0118, .36), pic(screen, .4, emit), parent=e)
    else:
        box((.655, .001, .395), (0, -.0118, .36), mat('#1c2026', .15), 0, parent=e)


def chair(loc, rz):
    e = empty(loc, (0, 0, rz))
    f = mat('#40606a', .85, sheen=.3, bump=.3, bscale=700)
    g = mat('#3a4046', .45)
    loft([(0, 0, .40, .2, .2), (0, 0, .415, .235, .23), (0, 0, .46, .24, .235), (0, 0, .485, .22, .215), (0, 0, .49, .1, .1)], f, parent=e, power=3.4, sub=2)
    def back(u, v):
        x = (u - .5) * (.44 - .07 * v ** 2)
        return (x, -.235 + .07 * (abs(u - .5) * 2) ** 2 - .05 * v, .56 + .31 * v)
    b = grid(1, 1, 12, 10, back, f, thick=.045, parent=e, sub=2)
    box((.06, .02, .3), (0, -.27, .55), g, .006, (.05, 0, 0), e)
    lathe([(0, 0), (.028, 0), (.028, .3), (0, .3)], (0, 0, .1), g, parent=e)
    for i in range(5):
        a = i * 2 * pi / 5 + .3
        tube([(0, 0, .12), (math.cos(a) * .28, math.sin(a) * .28, .075)], .018, g, parent=e, smooth=False)
        ball(.032, (math.cos(a) * .29, math.sin(a) * .29, .033), g, parent=e)


def plant(loc, k, pot='#d6b08c'):
    e = empty(loc)
    lathe([(0, 0), (.05, 0), (.068, .1), (.072, .102), (.072, .118), (.062, .118), (.06, .1), (0, .1)], m=mat(pot, .8), parent=e)
    rnd = random.Random(7)
    n = {0: 9, 1: 9, 2: 9, 3: 10, 4: 12, 5: 15, 6: 9}[k]
    g = [mat('#5c8a58', .5), mat('#77a066', .5), mat('#4a774c', .5)]
    for i in range(n):
        a = i * 2.4
        L = rnd.uniform(.17, .27) * (1 + .03 * n - .27)
        def f(u, v, a=a, L=L):
            w = math.sin(pi * min(1, v * 1.02)) ** .7 * .026
            r = .01 + L * .62 * v ** 1.3
            z = .1 + L * (1.35 * v - .62 * v * v)
            s = (u - .5) * 2 * w
            return (math.cos(a) * r - math.sin(a) * s, math.sin(a) * r + math.cos(a) * s, z - abs(u - .5) * .01)
        grid(1, 1, 4, 10, f, g[i % 3], parent=e, thick=.0012, sub=1)


def liner(loc, s):
    e = empty(loc, (0, 0, .12), scale=s)
    hull = mat('#2f3e56', .4, coat=.3)
    wh = mat('#f6f3ec', .5)
    def f(u, v):
        x = (u - .5) * 26
        t = abs(u - .5) * 2
        w = 1.7 * (1 - t ** 5) * (.75 + .25 * v)
        rake = 1.3 * v * (1 if u > .5 else -.5) * t ** 3
        return (x + rake, -w, v * 2.1 + .45 * t ** 4 * v)
    grid(1, 1, 50, 6, f, hull, parent=e, thick=.05)
    box((25, 3.0, .06), (.3, 0, 2.1), wh, .01, parent=e)
    box((24.4, .04, .12), (.2, -1.72, .2), mat('#b7433f', .6), .01, parent=e)
    for i, (L, z) in enumerate(((21, 2.45), (19.5, 3.05), (18, 3.65), (15, 4.25))):
        box((L, 2.9 - i * .15, .56), (-.3, 0, z), wh, .05, parent=e)
        n = int(L / .55)
        for j in range(n):
            box((.3, .03, .2), (-.3 - L / 2 + .4 + j * .55, -1.46 + i * .075, z + .04), mat('#4a6076', .2), .01, parent=e, seg=1)
    box((1.6, 2.6, .6), (7.4, 0, 4.7), wh, .1, parent=e)
    for x in (-4.2, 1.6):
        loft([(x, 0, 4.4, .95, .6), (x - .25, 0, 5.9, .85, .55)], mat('#c8685a', .5), parent=e, sub=0)
        loft([(x - .25, 0, 5.9, .86, .56), (x - .32, 0, 6.3, .84, .54)], mat('#2b3038', .5), parent=e, sub=0)
    tube([(8.6, 0, 4.6), (8.6, 0, 7.2)], .05, wh, parent=e, smooth=False)


def crane(loc, h):
    e = empty(loc)
    m = mat('#5a86a4', .6)
    for x in (-1.1, 1.1):
        for y in (-.8, .8):
            box((.22, .22, h * .7), (x, y, h * .35), m, .01, parent=e)
    box((2.6, 1.9, .3), (0, 0, h * .7), m, .02, parent=e)
    box((h * 1.05, .4, .3), (-h * .18, 0, h * .76), m, .02, parent=e)
    tube([(.6, 0, h * .76), (.6, 0, h * 1.05), (-h * .55, 0, h * .78)], .06, m, parent=e, smooth=False)


def sailboat(loc, s, c):
    e = empty(loc, (0, 0, .3), scale=s)
    loft([(0, 0, 0, .5, .12), (0, 0, .12, .75, .22), (0, 0, .2, .8, .24)], mat('#f2ece0', .5), parent=e, sub=1)
    tube([(0, 0, .1), (0, 0, 1.9)], .02, mat('#8a6a4c', .6), parent=e, smooth=False)
    me = bpy.data.meshes.new('sail')
    me.from_pydata([(.04, 0, .35), (.04, 0, 1.85), (.85, .12, .38), (-.05, 0, .35), (-.05, 0, 1.6), (-.55, .08, .36)], [], [(0, 1, 2), (3, 4, 5)])
    obj('sail', me, mat(c, .8), parent=e, smooth=False)


# ------------------------------------------------------------------ 2. the nursery
def nursery(k, breath=0.0):
    wall = mat('#d9d3e4', .9, bump=.1, bscale=300)
    white = mat('#f7f3ec', .45, coat=.15)
    oak = wood('#b58d68', '#d9b892', axis='X')
    wall_window(1.3, -5, 5, 0, 3, -1.55, -.35, .95, 2.35, wall)
    frame(1.33, -1.55, -.35, .95, 2.35, white, nx=2, nz=2)
    box((12, 8, .1), (0, -1.6, -.05), wood('#b48f6c', '#d6b592', .5), 0)
    box((10, .03, .12), (0, 1.28, .06), white, .008)
    hills(40, -4, '#9dbb86', 2, 6)
    tree((-2.3, 6.5, -1.6), 4.2, {3: 1, 4: 1, 5: 2}.get(k, 0), 5)
    rod = mat('#c8a87a', .4)
    tube([(-1.95, 1.2, 2.5), (.05, 1.2, 2.5)], .014, rod, smooth=False)
    cl = mat('#efe3ef', .95, sheen=.3, trans=0)
    closed = k in (0, 6)
    if closed:
        curtain(-1.85, -1.02, .6, 2.49, 1.17, cl, 7, .035, seed=1)
        curtain(-.88, -.05, .6, 2.49, 1.17, cl, 7, .035, seed=2)
    else:
        curtain(-1.9, -1.5, .6, 2.49, 1.17, cl, 5, .045, seed=1)
        curtain(-.42, -.02, .6, 2.49, 1.17, cl, 5, .045, seed=2)
    wall_clock((.45, 1.295, 1.74), {0: 1, 1: 2, 6: 11}.get(k, {2: 10, 3: 9, 4: 11, 5: 10}.get(k, 1)), .17)
    # shelf with toys
    box((.95, .2, .03), (.62, 1.19, 1.27), oak, .008)
    for i, (c, h) in enumerate((('#8fa9c8', .17), ('#d9a7a0', .2), ('#e0c070', .15), ('#9db58a', .19))):
        box((.035, .14, h), (.26 + i * .041, 1.2, 1.287 + h / 2), mat(c, .7), .003)
    stacker((.62, 1.19, 1.285))
    blocks((.84, 1.17, 1.285), 'ABC')
    # rug
    lathe([(0, 0), (1.12, 0), (1.15, .012), (1.12, .024), (0, .024)], (.1, -.1, 0), mat('#e7d5cf', .98, sheen=.5, bump=.9, bscale=160))
    cot(k, breath, oak, white)
    mobile((-.40, .38, 1.66))
    if k in (1, 2, 3, 4, 5):
        pass
    camera((.22, -2.15, 1.98), (-.06, .42, .96), 34.5, shift=(.105, -.005))
    light(k, **({'s': 3.2} if k == 0 else {}))
    area((1.8, -3, 3), (0, .4, .7), 3, {0: 40, 6: 5}.get(k, 62), '#fff0e2' if k != 6 else '#8ea4e0')
    if k == 6:
        point((.95, 1.0, 1.7), 2.2)


def stacker(loc):
    e = empty(loc)
    for i, (r, c) in enumerate(((.06, '#6fa0b4'), (.052, '#9db58a'), (.044, '#e0c070'), (.036, '#d8946a'), (.028, '#c8685a'))):
        lathe([(r * .3, 0), (r * .8, 0), (r, .012), (r, .016), (r * .8, .028), (r * .3, .028)], (0, 0, i * .028), mat(c, .4, coat=.3), parent=e)
    ball(.02, (0, 0, .155), mat('#f0e2c8', .5), parent=e)


def blocks(loc, letters, parent=None, s=.065):
    cols = ['#c8685a', '#e0b860', '#6fa0b4', '#9db58a']
    pos = [(0, 0, 0, .1), (s * 1.15, .0, 0, -.12), (s * .55, 0, s, .25)]
    for i, l in enumerate(letters[:3]):
        x, y, z, r = pos[i]
        e = empty((loc[0] + x, loc[1] + y, loc[2] + z + s / 2), (0, 0, r), parent)
        box((s, s, s), (0, 0, 0), mat('#f2e2c6', .6), .006, parent=e)
        box((s * .8, .002, s * .8), (0, -s / 2 - .0003, 0), mat(cols[i], .6), .0008, parent=e)
        text(l, s * .78, (0, -s / 2 - .0016, 0), mat('#fdf9f0', .6), depth=.0006, weight=800, parent=e)


def cot(k, breath, oak, white):
    """Cot: x -.85 .. .55, y .02 .. .72, mattress top .62; the front side is let down so the baby is seen."""
    x0, x1, y0, y1, mz = -.82, .58, .05, .74, .60
    for x in (x0, x1):
        for y in (y0, y1):
            top = 1.0 if y == y1 else .96
            tube([(x, y, 0), (x, y, top)], .024, white, smooth=False)
            ball(.034, (x, y, top + .02), oak)
        tube([(x, y0, .93), (x, y1, .96)], .02, white, smooth=False)
        tube([(x, y0, .5), (x, y1, .5)], .018, white, smooth=False)
        for i in range(1, 6):
            y = y0 + (y1 - y0) * i / 6
            tube([(x, y, .5), (x, y, .94)], .0105, white, smooth=False, res=2)
    for y, zt in ((y1, .98), (y0, .70)):
        tube([(x0, y, zt), (x1, y, zt)], .022, oak if y == y0 else white, smooth=False)
        tube([(x0, y, .46), (x1, y, .46)], .018, white, smooth=False)
        for i in range(1, 13):
            x = x0 + (x1 - x0) * i / 13
            tube([(x, y, .46), (x, y, zt)], .0105, white, smooth=False, res=2)
    box((1.34, .64, .12), (-.12, .395, .54), mat('#fbf8f4', .95, sheen=.3), .04, seg=5)
    asleep = k in (0,)
    pillow = mat('#f2e6ee', .95, sheen=.4)
    def pf(u, v):
        a, b = (u - .5) * 2, (v - .5) * 2
        h = .05 * (1 - a ** 4) ** .6 * (1 - b ** 4) ** .6
        if asleep:
            h -= .03 * math.exp(-((a + .05) ** 2 + (b) ** 2) / .22)
        return (-.6 + a * .17 * (1 - .05 * b * b), .395 + b * .24 * (1 - .05 * a * a), .605 + h)
    grid(1, 1, 24, 24, pf, pillow, sub=1)
    bl = mat('#8fb0c4', .95, sheen=.5, bump=.5, bscale=260)
    edge = mat('#f4efe6', .95, sheen=.4)
    if asleep:
        baby_asleep((-.57, .395, .70))
        def body(x, y):
            d = (y - .395)
            t = (x + .44) / .8
            w = .13 * (1 - .35 * max(0, t)) + .03
            hump = (.118 + .012 * breath * math.exp(-((t - .18) / .25) ** 2)) * max(0, 1 - max(0, t) ** 2.6 * .8) * math.exp(-(d / w) ** 2 * .9)
            feet = .05 * math.exp(-((t - .78) / .1) ** 2 - (d / .09) ** 2)
            fold = .0035 * math.sin(26 * x + 9 * y) * math.exp(-(d / .2) ** 2) + .003 * math.sin(31 * y - 7 * x)
            return .612 + (hump + feet if t < 1.15 else 0) + fold
        def f(u, v):
            x = -.42 + u * .86
            y = .395 + (v - .5) * .60
            return (x, y, body(x, y))
        grid(1, 1, 60, 44, f, bl, thick=.008, sub=1)
        def g(u, v):        # the turned-down edge
            x = -.455 + u * .12
            y = .395 + (v - .5) * .603
            return (x, y, body(max(x, -.42), y) + .012 + .012 * math.sin(pi * u))
        grid(1, 1, 8, 44, g, edge, thick=.01, sub=1)
        sk = mat('#f0c4ab', .5, sss=.2)
        stars(body, edge)
    elif k == 1:
        baby_awake((-.18, .42, .61))
        def f(u, v):
            x = .12 + u * .36
            y = .395 + (v - .5) * .5
            return (x, y, .63 + .035 * math.sin(u * 9 + v * 3) * math.sin(v * 7 + 1) + .05 * math.exp(-((u - .5) / .3) ** 2 - ((v - .45) / .3) ** 2))
        grid(1, 1, 36, 36, f, bl, thick=.012, sub=1)
    else:
        for i in range(3):
            box((.30, .46, .03), (.30, .4, .622 + i * .03), bl, .014, seg=4)
        box((.30, .06, .032), (.30, .18, .684), edge, .012)
        if k != 6:
            bunny_ball((-.18 + .05 * (k % 3), .36 - .04 * (k % 2), .60), k)


def bunny_ball(loc, k):
    c = ['#c8685a', '#e0b860', '#6fa0b4', '#9db58a', '#b58fc0', '#d8946a'][k]
    ball(.07, (loc[0], loc[1], loc[2] + .07), mat(c, .5, coat=.3))
    for a in (0, 1.05, 2.1):
        tube([(loc[0] + .071 * math.cos(t) * math.cos(a), loc[1] + .071 * math.cos(t) * math.sin(a), loc[2] + .07 + .071 * math.sin(t)) for t in [i * pi / 12 for i in range(24)]], .0035, mat('#f6efe2', .6), cyclic=True, res=3)


def stars(body, m):
    rnd = random.Random(3)
    for i in range(6):
        for j in range(5):
            x = -.27 + i * .125 + (j % 2) * .06
            y = .16 + j * .115
            z = body(x, y) + .0105
            e = .004
            nx = -(body(x + e, y) - body(x - e, y)) / (2 * e)
            ny = -(body(x, y + e) - body(x, y - e)) / (2 * e)
            q = Vector((nx, ny, 1)).normalized().to_track_quat('Z', 'Y').to_euler()
            pts = []
            for n in range(10):
                r = .021 if n % 2 == 0 else .010
                a = n * pi / 5 + pi / 2
                pts.append((r * math.cos(a), r * math.sin(a), 0))
            me = bpy.data.meshes.new('star')
            me.from_pydata(pts, [], [tuple(range(10))])
            obj('star', me, m, (x, y, z), q, smooth=False)


def baby_skull(e):
    """One smooth head: round cheeks, a button nose and a little chin grow out of the same skin; the blush is painted on."""
    o = ball(.105, (0, 0, 0), None, parent=e, seg=128)
    me = o.data
    bumps = [(Vector((s * .56, -.72, -.40)).normalized(), .0125, .30) for s in (-1, 1)] + [(Vector((0, -1, -.17)).normalized(), .0125, .085), (Vector((0, -.86, -.62)).normalized(), .006, .17)]
    col = me.color_attributes.new('blush', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        d = v.co.normalized()
        r = .105
        for c, a, w in bumps:
            r += a * math.exp(-((d - c).length / w) ** 2)
        b = sum(math.exp(-((d - Vector((s * .60, -.76, -.33)).normalized()).length / .20) ** 2) for s in (-1, 1))
        nose = .35 * math.exp(-((d - bumps[2][0]).length / .09) ** 2)
        col.data[v.index].color = (min(1, b * .85 + nose), 0, 0, 1)
        v.co = Vector((d.x * r * 1.05, d.y * r * .97, d.z * r * .98))
    m = bpy.data.materials.new('face')
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    at = nt.nodes.new('ShaderNodeVertexColor')
    at.layer_name = 'blush'
    sp = nt.nodes.new('ShaderNodeSeparateColor')
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (*srgb('#f2c6ae'), 1)
    rp.color_ramp.elements[1].color = (*srgb('#ea9a8c'), 1)
    nt.links.new(at.outputs['Color'], sp.inputs[0])
    nt.links.new(sp.outputs[0], rp.inputs['Fac'])
    nt.links.new(rp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .5
    p.inputs['Subsurface Weight'].default_value = .2
    p.inputs['Subsurface Radius'].default_value = (1, .35, .2)
    p.inputs['Subsurface Scale'].default_value = .02
    me.materials.append(m)


def baby_head(e, asleep):
    """Face towards -y, up = z, centre at the origin of e."""
    sk = mat('#f2c6ae', .5, sss=.22)
    ink = mat('#5a3c34', .5)
    baby_skull(e)
    for s in (-1, 1):
        ball(.024, (s * .108, .01, -.012), sk, (.55, .8, 1.1), parent=e)
        if asleep:
            a = [(s * .04 + .02 * math.cos(t), -.0965 + .006 * abs(math.cos(t)) + .002 * 0, .006 - .009 * math.sin(t)) for t in [pi * i / 8 for i in range(9)]]
            tube([(x, y, z, .55 + .6 * math.sin(pi * i / 8)) for i, (x, y, z) in enumerate(a)], .0027, ink, parent=e)
        else:
            ball(.0135, (s * .039, -.0905, .004), mat('#2c2226', .06, coat=1), (.9, .5, 1.15), parent=e)
            ball(.0036, (s * .039 - .004, -.0985, .010), mat('#ffffff', .2, emit=1.5), parent=e, seg=12)
            tube([(s * .039 - .014, -.088, .031), (s * .039, -.0905, .036), (s * .039 + .014, -.087, .031)], .0022, mat('#b98a68', .7), parent=e)
    if asleep:
        tube([(-.011, -.096, -.046, .6), (0, -.0985, -.0495, 1), (.011, -.096, -.046, .6)], .0026, mat('#c2695e', .5), parent=e)
    else:
        tube([(-.02, -.0915, -.04, .6), (-.01, -.0955, -.049, 1), (0, -.0965, -.052, 1.1), (.01, -.0955, -.049, 1), (.02, -.0915, -.04, .6)], .0032, mat('#c2695e', .5), parent=e)
    h = mat('#9a6a48', .55, sheen=.3)
    # soft thin hair
    seg, rows = 90, 20
    vs, fs = [], []
    for j in range(rows + 1):
        for i in range(seg):
            a = 2 * pi * i / seg
            back = (1 + math.sin(a)) / 2
            t = j / rows * (.25 * pi + .33 * pi * back)
            r = .1075 + .0012 * math.sin(a * 22 + t * 6) * min(1, j / 6) - (.004 if j == rows else 0)
            vs.append((1.05 * r * math.sin(t) * math.cos(a), .97 * r * math.sin(t) * math.sin(a), .985 * r * math.cos(t)))
    for j in range(rows):
        for i in range(seg):
            i2 = (i + 1) % seg
            fs.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + i2, j * seg + i2))
    me = bpy.data.meshes.new('bh')
    me.from_pydata(vs, [], fs)
    obj('bh', me, h, parent=e)
    for s, r0 in ((1, .03), (-1, .022), (.3, .018)):
        tube([(0, -.02, .102, 1), (s * .012, -.05, .121, .9), (s * .004, -.072, .104, .6), (-s * .010, -.066, .094, .3)], .0065, h, parent=e)


def baby_asleep(loc):
    # lies on the back, head to the left end of the cot, face up and a little to us
    e = empty(loc, (0, 0, 0))
    e.rotation_mode = 'QUATERNION'
    face = Vector((.10, -.62, .78)).normalized()       # where the face looks
    top = Vector((-1, 0, .05))
    top = (top - face * top.dot(face)).normalized()    # the top of the head points to the left
    right = face.cross(top)                            # local x
    M = Matrix((( -right.x, -face.x, top.x), (-right.y, -face.y, top.y), (-right.z, -face.z, top.z)))
    if M.determinant() < 0:
        M = Matrix(((right.x, -face.x, top.x), (right.y, -face.y, top.y), (right.z, -face.z, top.z)))
    e.rotation_quaternion = M.to_quaternion()
    baby_head(e, True)
    sleeve = mat('#f6e3b4', .9, sheen=.4)
    sk = mat('#f2c6ae', .5, sss=.22)
    for s in (-1, 1):
        y0 = loc[1] + s * .10
        tube([(-.43, y0, .665, 1.1), (-.445, loc[1] + s * .17, .668, 1.05), (-.50, loc[1] + s * .195, .672, .9)], .030, sleeve)
        ball(.027, (-.535, loc[1] + s * .197, .676), sk, (1.15, .95, .9))
        for f in range(4):
            ball(.0098, (-.553, loc[1] + s * .197 + (f - 1.5) * .0125, .688), sk, (1.2, .9, 1))


def baby_awake(loc):
    e = empty(loc)
    romper = mat('#f0cf86', .9, sheen=.4, bump=.3, bscale=500)
    sk = mat('#f2c6ae', .5, sss=.22)
    body = [loft([(0, 0, 0, .11, .1), (0, 0, .05, .125, .115), (0, -.005, .13, .11, .1), (0, -.01, .2, .085, .075), (0, -.01, .235, .05, .05)], romper, parent=e, sub=2)]
    h = empty((0, -.03, .33), (-.12, .10, .12), e)
    baby_head(h, False)
    for s in (-1, 1):
        body += [tube([(s * .07, -.01, .2, 1.1), (s * .13, -.09, .15, 1), (s * .105, -.27, .145, .8), (s * .1, -.345, .165, .7)], .032, romper, parent=e)]
        ball(.027, (s * .1, -.368, .168), sk, (.95, .9, 1), parent=e)
        for f in range(4):
            ball(.0095, (s * .1 + (f - 1.5) * .0125, -.386, .176), sk, (.95, 1.2, 1.1), parent=e)
        body += [tube([(s * .07, -.05, .05, 1.2), (s * .15, -.15, .05, 1.1), (s * .10, -.24, .045, .9)], .045, romper, parent=e)]
        ball(.032, (s * .09, -.265, .05), sk, (.9, 1.1, 1.1), parent=e)
    merge(body, romper, e, .005, 5)
    ball(.012, (0, -.106, .17), mat('#c8685a', .5), parent=e, seg=16)


def mobile(loc):
    x, y, z = loc
    wd = mat('#e9d2ae', .5)
    tube([(-.82, .74, .95), (-.84, .76, 1.6), (-.74, .7, 1.94), (x - .1, y + .1, z + .32), (x, y, z + .27)], .011, mat('#f7f3ec', .45))
    line = mat('#cfc6b8', .8)
    tube([(x, y, z + .27), (x, y, z + .1)], .0018, line, smooth=False)
    cols = ['#e7c06a', '#8fb0c4', '#d9a0a0', '#e7c06a', '#a8bf94']
    for a in (0, pi / 2):
        tube([(x - .2 * math.cos(a), y - .2 * math.sin(a), z + .1), (x, y, z + .12), (x + .2 * math.cos(a), y + .2 * math.sin(a), z + .1)], .006, wd)
    for i, (dx, dy, L) in enumerate(((-.2, 0, .17), (.2, 0, .22), (0, -.2, .14), (0, .2, .2), (0, 0, .30))):
        tube([(x + dx, y + dy, z + .1), (x + dx, y + dy, z + .1 - L)], .0014, line, smooth=False)
        p = (x + dx, y + dy, z + .1 - L - .045)
        m = mat(cols[i], .8, sheen=.5)
        if i == 4:
            pts = []
            n = 24
            for t in range(n + 1):
                a = pi * .5 + pi * t / n
                pts.append((.06 * math.cos(a), .06 * math.sin(a)))
            for t in range(1, n):
                a = pi * 1.5 - pi * t / n
                pts.append((.012 + .05 * math.cos(a) * .55, .052 * math.sin(a)))
            flat(pts, .022, p, mat('#e7c06a', .8, sheen=.5), .004, (0, 0, .2))
        elif i % 2 == 0 or i == 3:
            flat([((.05 if n % 2 == 0 else .025) * math.cos(n * pi / 5 + pi / 2), (.05 if n % 2 == 0 else .025) * math.sin(n * pi / 5 + pi / 2)) for n in range(10)], .022, p, m, .008, (0, 0, .25 * i - .3))
        else:
            for bx, br in ((-.03, .026), (0, .036), (.032, .025)):
                ball(br, (p[0] + bx, p[1], p[2] + (.008 if bx == 0 else 0)), mat('#fbfaf6', .9, sheen=.5), (1, .7, 1))


def flat(pts, t, loc, m, bevel=.005, rot=(0, 0, 0), parent=None):
    """A flat shape (x,z outline) of thickness t facing -y."""
    me = bpy.data.meshes.new('flat')
    bm = bmesh.new()
    vs = [bm.verts.new((x, -t / 2, z)) for x, z in pts]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, t, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = obj('flat', me, m, loc, rot, smooth=False, parent=parent)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = bevel
        b.segments = 3
        b.limit_method = 'ANGLE'
    return o


# ------------------------------------------------------------------ 3. the French desk, seen with the pupil's own eyes ("I")
def french(k):
    wall = mat('#e9cfc6', .9, bump=.1, bscale=300)
    white = mat('#f7f2e9', .45, coat=.15)
    oak = wood('#a87850', '#d0a47a', .8)
    wall_window(1.32, -3, 3, 0, 3.2, -.95, .75, 1.02, 2.7, wall)
    frame(1.35, -.95, .75, 1.02, 2.7, white, nx=2, nz=1)
    gr = {3: '#a3c088', 4: '#93b878', 5: '#7ba862'}.get(k, '#b0c596')
    hills(60, -6, '#b9cdd6', 5, 9)
    hills(40, -7, shade(gr, 1.05), 2, 7)
    hills(24, -6, gr, 8, 4)
    tr = {3: 1, 4: 1, 5: 2}.get(k, 0)
    tree((1.05, 7.5, -1.9), 4.4, tr, 11)
    tree((-3.0, 12, -2.6), 4.6, tr, 12)
    house((-.9, 17, -3.1), 3.0, 2.5, '#efe2cf', '#b8705a', '#4f7f94', 3)
    house((-5.2, 20, -3.3), 3.2, 2.7, '#e6cfc0', '#9a6a5a', '#8a9f6a', 4)
    box((3.4, 1.35, .05), (0, .55, .735), oak, .016)
    box((3.4, .02, .8), (0, 1.28, .35), oak, 0)
    studying = k != 5
    z = .761
    if studying:
        openbook((-.30, .58, z), .0, {0: .25, 1: .3, 2: .35, 3: .55, 4: .78, 6: .35}[k])
        n = {0: 4, 1: 7, 2: 7, 3: 10, 4: 14, 6: 7}[k]
        exercise((.36, .56, z), -.10, f'notes{n}.png', 1.32)
        pencil((.44, .44, z + .020), .75)
        stickers = {0: 1, 1: 1, 2: 2, 3: 4, 4: 6, 6: 2}[k]
        cards((-.78, .96, z), stickers)
        headphones((.72, .86, z))
    else:
        for i, (c, w) in enumerate((('#35558a', .27), ('#b7433f', .25), ('#e6ddca', .22))):
            book((w, .34, .035 - .006 * i), (-.25, .62, z + [0, .035, .064][i]), c, (0, 0, .08 - .1 * i))
        pencilpot((.42, .86, z))
    eiffel((.06, 1.06, z) if studying else (-.25, .62, z + .088), .36 if studying else .30)
    for i, (c, h, t) in enumerate((('#4f7f94', .25, .045), ('#c8685a', .22, .035), ('#e0c070', .24, .03))):
        box((t, .17, h), (-.52 + i * .048, 1.14, z + h / 2), mat(c, .7), .004)
    mug((.62, 1.06, z), '#7a9a8a' if k % 2 else '#d8946a', .044, .092, 2.6)
    if studying:
        croissant((.73, .60, z))
    plant((.36, 1.12, z) if not studying else (.42, 1.10, z), k, '#c98a6a')
    camera((.0, -.62, 1.68), (.0, .72, .90), 25.5, shift=(.105, -.055))
    light(k, az=LIGHT[k]['az'] * .9 if k != 6 else -30)
    area((1.2, -2.2, 2.8), (0, .6, .8), 2.2, 30 if k != 6 else 4, '#fff1e2' if k != 6 else '#8ea4e0')
    if k == 6:
        point((-.5, .9, 1.35), 2.5)


def openbook(loc, rz, done):
    e = empty(loc, (0, 0, rz), scale=1.34)
    cov = mat('#35558a', .6)
    W, H = .245, .335
    box((2 * W + .02, H + .016, .005), (0, 0, .0025), cov, .002, parent=e)
    pg = mat('#f3ecdc', .95)
    for s, tx, th in ((-1, 'fr-left.png', .008 + .024 * done), (1, 'fr-right.png', .032 - .024 * done)):
        def f(u, v, s=s, th=th):
            t = u if s > 0 else 1 - u
            x = s * W * t
            zz = .006 + th * (1 - math.exp(-t * 9)) * (1 - .25 * t ** 3) + .008 * math.sin(pi * min(1, t * 1.25)) ** 2 * (1 - t)
            return (x, (v - .5) * H, zz)
        grid(1, 1, 40, 2, f, pic(tx, .85), parent=e, sub=0, uv=True)
        def side(u, v, s=s, th=th):
            x, _, zz = f(u if s > 0 else u, 0)
            return (x, -H / 2, .005 + (zz - .005) * v)
        grid(1, 1, 40, 1, side, pg, parent=e, sub=0)


def exercise(loc, rz, tex, sc=1.0):
    e = empty(loc, (0, 0, rz), scale=sc)
    box((.262, .352, .006), (0, 0, .003), mat('#b7433f', .7), .002, parent=e)
    box((.255, .344, .006), (0, 0, .009), mat('#fbf8f0', .95), .001, parent=e)
    quad(.255, .34, (0, 0, .0125), pic(tex, .9), (-pi / 2, 0, 0), e)
    for i in range(16):
        y = -.155 + i * .0207
        tube([(-.118, y, .012), (-.128, y, .024), (-.140, y, .012), (-.134, y, .002)], .0019, mat('#9aa0a6', .3, 1), parent=e, res=4)


def pencil(loc, rz, c='#e0b04e'):
    e = empty(loc, (0, 0, rz))
    def cyl(r0, r1, x0, x1, m):
        lathe([(0, x0), (r0, x0), (r1, x1), (0, x1)], m=m, seg=6 if r0 == r1 else 24, rot=(0, pi / 2, 0), parent=e)
    cyl(.0045, .0045, 0, .15, mat(c, .4, coat=.3))
    cyl(.0045, .001, .15, .168, mat('#e8cda6', .8))
    cyl(.0016, .0003, .164, .171, mat('#3a3a44', .5))
    cyl(.0047, .0047, -.012, 0, mat('#b8bcc0', .3, 1))
    cyl(.0044, .0044, -.024, -.012, mat('#d98f8a', .8))


def cards(loc, n):
    """Small word cards standing in a wooden holder; one more with every week."""
    e = empty(loc, (0, 0, .25))
    box((.34, .05, .022), (0, 0, .011), wood('#8a5f3e', '#b98a5f'), .004, parent=e)
    cols = ['#f2d27a', '#a9c9d8', '#e9b3a6', '#b9cf9f', '#d5bfe0', '#f2d27a']
    for i in range(n):
        box((.075, .002, .10), (-.125 + .05 * i, .012 - .006 * (i % 2), .066), mat(cols[i], .9), .0008, (-.12, 0, .02 * (-1) ** i), e)
    

def headphones(loc):
    e = empty(loc, (0, 0, -.35))
    m, c = mat('#f2ede3', .4, coat=.3), mat('#b7433f', .8, sheen=.4)
    pts = [(.085 * math.cos(a), .0, .02 + .095 * math.sin(a)) for a in [pi * i / 14 for i in range(15)]]
    pts = [(x, .02 + (zz - .02) * .95, .035 + (zz - .02) * .22) for x, _, zz in pts]
    tube(pts, .0085, m, parent=e)
    for s in (-1, 1):
        lathe([(0, 0), (.034, 0), (.038, .006), (.038, .02), (.03, .026), (0, .026)], (s * .088, .0, .036), m, rot=(0, s * pi / 2, 0), parent=e)
        lathe([(0, 0), (.036, 0), (.04, .008), (.034, .018), (.016, .018), (0, .012)], (s * .088, 0, .036), c, rot=(0, -s * pi / 2, 0), parent=e)


def eiffel(loc, h):
    e = empty(loc, (0, 0, .35), scale=h)
    m = mat('#a87f52', .38, .75)
    def leg(t):     # half width of the tower at height t
        return .20 * math.exp(-3.1 * t) + .012
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube([(sx * leg(t), sy * leg(t), t, 1.25 - .8 * t) for t in [i / 12 for i in range(12)]], .016, m, parent=e)
    for t0, t1, n in ((.02, .2, 3), (.24, .42, 3), (.46, .9, 8)):
        for j in range(n):
            a, b = t0 + (t1 - t0) * j / n, t0 + (t1 - t0) * (j + 1) / n
            for (x0, y0, x1, y1) in ((-1, -1, 1, -1), (-1, 1, 1, 1), (-1, -1, -1, 1), (1, -1, 1, 1)):
                if t0 > .03:
                    tube([(x0 * leg(a), y0 * leg(a), a), (x1 * leg(b), y1 * leg(b), b)], .0042, m, parent=e, smooth=False)
                    tube([(x1 * leg(a), y1 * leg(a), a), (x0 * leg(b), y0 * leg(b), b)], .0042, m, parent=e, smooth=False)
    for (x0, y0, x1, y1) in ((-1, -1, 1, -1), (-1, 1, 1, 1), (-1, -1, -1, 1), (1, -1, 1, 1)):
        w = leg(.03)
        pts = []
        for i in range(13):
            a = pi * i / 12
            f = (1 - math.cos(a)) / 2
            zz = .03 + .15 * math.sin(a)
            ww = leg(zz)
            pts.append(((x0 + (x1 - x0) * f) * (ww if x0 == x1 else w * .9), (y0 + (y1 - y0) * f) * (ww if y0 == y1 else w * .9), zz))
        tube(pts, .008, m, parent=e)
    for t, g in ((.215, 1.18), (.44, 1.35), (.9, 1.9)):
        w = leg(t) * g
        box((2 * w, 2 * w, .024), (0, 0, t), m, .004, parent=e)
    tube([(0, 0, .9), (0, 0, 1.03)], .008, m, parent=e, smooth=False)
    box((.5, .5, .018), (0, 0, .004), m, .004, parent=e)


def croissant(loc):
    e = empty(loc, (0, 0, -.5))
    lathe([(0, 0), (.06, 0), (.098, .010), (.1, .013), (.095, .014), (.06, .005), (0, .005)], m=mat('#f6f3ec', .2, coat=.5), parent=e)
    m = mat('#c9833c', .5, coat=.25, vary=.35, vscale=14)
    n = 9
    for i in range(n):
        t = (i - (n - 1) / 2) / ((n - 1) / 2)
        a = pi / 2 + t * 1.25
        r = .030 * (1 - .68 * abs(t) ** 1.5)
        ball(r, (.052 * math.cos(a), .052 * math.sin(a) - .035, .005 + r * .88), m, (.55, 1.0, .92), (0, 0, a - pi / 2 + pi / 2 * 0), parent=e)


def pencilpot(loc):
    e = empty(loc)
    lathe([(0, 0), (.036, 0), (.038, .1), (.034, .1), (.033, .01), (0, .01)], m=mat('#8fb0c4', .5, coat=.3), parent=e)
    for i, c in enumerate(('#e0b04e', '#c8685a', '#6f8f63', '#4f7f94')):
        a = i * 1.7
        tube([(.01 * math.cos(a), .01 * math.sin(a), .01), (.03 * math.cos(a), .03 * math.sin(a), .16)], .0042, mat(c, .5), parent=e, smooth=False)


# ------------------------------------------------------------------ 4. Georgia's room
def spanish(k):
    wall = mat('#e3c9a8', .9, bump=.1, bscale=300)
    white = mat('#f7f2e9', .45, coat=.15)
    oak = wood('#8f6444', '#bd8f66')
    wall_window(1.15, -5, 6, 0, 3.1, -2.1, -.92, 1.0, 2.55, wall)
    frame(1.18, -2.1, -.92, 1.0, 2.55, white, nx=2, nz=2)
    box((14, 7, .1), (1, -1.5, -.05), wood('#a87c58', '#cda27a', .5), 0)
    box((11, .03, .12), (.5, 1.13, .06), white, .008)
    hills(40, -6, '#a3c088' if k > 2 else '#b0c596', 3, 6)
    tr = {3: 1, 4: 1, 5: 2}.get(k, 0)
    tree((-1.75, 6.2, -1.7), 4.1, tr, 21)
    house((-3.4, 16, -2.5), 3.4, 2.8, '#e9d6c2', '#a8604e', '#4f7f94', 5)
    house((-7.2, 17, -2.5), 3.4, 2.8, '#dcd2c6', '#8a6a5e', '#c8685a', 6)
    # desk
    box((1.85, .74, .045), (-.1, .70, .74), oak, .012)
    for x in (-.94, .74):
        for y in (.42, .98):
            box((.05, .05, .72), (x, y, .36), oak, .01)
    lesson = k != 5
    # calendar with the lesson days
    cal = {5: 'spain-jun.png', 4: 'spain-may.png'}.get(k, 'spain-apr.png')
    box((.58, .012, .74), (.66, 1.138, 1.86), mat('#ffffff', .8), .003)
    quad(.56, .70, (.66, 1.13, 1.86), pic(cal, .8))
    for i in range(9):
        tube([(.44 + i * .055, 1.13, 2.20), (.44 + i * .055, 1.115, 2.225), (.44 + i * .055, 1.135, 2.24)], .004, mat('#8f979c', .3, 1), res=4)
    # the name on the wall
    cols = ['#c8685a', '#e0a850', '#6f8f63', '#4f7f94', '#b5719a', '#c8685a', '#e0a850']
    pts = []
    for i in range(23):
        t = i / 22
        pts.append((-.74 + t * .98, 1.12, 2.07 - .36 * t * (1 - t)))
    tube(pts, .003, mat('#8a6a4c', .8))
    for i, l in enumerate('Georgia'):
        t = (i + .5) / 7
        x, zz = -.74 + t * .98, 2.07 - .36 * t * (1 - t)
        flat([(-.062, 0), (.062, 0), (.062, -.13), (0, -.17), (-.062, -.13)], .004, (x, 1.115, zz), mat(cols[i], .9), .001)
        text(l, .125, (x, 1.1115, zz - .066), mat('#fffaf0', .8), depth=.0008, weight=800)
    guitar((1.22, .98, .02))
    fan((-.24, 1.10, 1.38))
    cactus((-.86, .92, .7625))
    z = .7625
    if lesson:
        laptop((-.10, .78, z), -.16, 'screen-spain.png', 1.1 if k != 6 else 0)
        n = {0: 4, 1: 9, 2: 9, 3: 9, 4: 14, 6: 9}[k]
        exercise((.52, .62, z), -.25, f'es{n}.png')
        pencil((.62, .54, z + .018), .9, '#c8685a')
        m = {0: 2, 1: 2, 2: 3, 3: 4, 4: 6, 6: 3}[k]
        cards((-.58, .92, z), m)
        if k != 6:
            sh = ['#e9e2d2', '#e9e2d2', '#c98f9f', '#8fae9a', '#e0b860'][k]
            person_back((.10, -.10, .50), (0, 0, .24), sh, '#8a5636', long_hair=True, arms=((-.13, .50, .07), (.15, .50, .07)), lean=.08, scale=.92, collar=False, band='#c8685a', pants='#5b7396')
        stool((.10, -.10, 0))
    else:
        stool((-.05, .22, 0))
        laptop((-.10, .74, z), -.1, None, 0)
        for i, (c, w) in enumerate((('#c8685a', .25), ('#e0b860', .23))):
            book((w, .32, .032), (.50, .72, z + .032 * i), c, (0, 0, .1 - .2 * i))
    camera((-1.45, -2.3, 1.74), (-.02, .72, 1.19), 28.5, shift=(.085, -.045))
    light(k, az=LIGHT[k]['az'] * .8 - 8 if k != 6 else -30)
    if k == 6:
        point((.0, .6, 1.3), 4)
    area((-1.6, -3.4, 2.8), (0, .6, .9), 2.6, 52 if k != 6 else 5, '#fff3e4' if k != 6 else '#8ea4e0')


def stool(loc):
    e = empty(loc)
    o = wood('#9a6d4a', '#c79a70')
    lathe([(0, .44), (.19, .44), (.205, .455), (.205, .47), (.19, .485), (0, .485)], m=o, parent=e)
    lathe([(0, .485), (.18, .485), (.19, .497), (.17, .512), (0, .518)], m=mat('#c8685a', .95, sheen=.5), parent=e)
    for i in range(4):
        a = i * pi / 2 + .6
        tube([(.12 * math.cos(a), .12 * math.sin(a), .45), (.2 * math.cos(a), .2 * math.sin(a), 0)], .018, o, parent=e, smooth=False)
    tube([(.165 * math.cos(a), .165 * math.sin(a), .2) for a in [i * pi / 12 for i in range(24)]], .009, o, cyclic=True, parent=e)


def laptop(loc, rz, screen, emit):
    e = empty(loc, (0, 0, rz), scale=1.22)
    al = mat('#cfd2d4', .35, .85)
    if screen is None:
        box((.37, .255, .02), (0, -.06, .01), al, .008, parent=e)
        return
    box((.37, .255, .013), (0, -.06, .0065), al, .006, parent=e)
    box((.32, .11, .002), (0, -.03, .0135), mat('#3a3f46', .6), .001, parent=e)
    for r in range(4):
        for c in range(12):
            box((.021, .02, .003), (-.143 + c * .026, -.07 + r * .026, .0155), mat('#565c64', .6), .002, parent=e, seg=1)
    h = empty((0, .068, .012), (-.24, 0, 0), e)
    box((.37, .009, .245), (0, 0, .1225), al, .004, parent=h)
    quad(.352, .22, (0, -.0052, .125), pic(screen, .4, emit), parent=h)


def guitar(loc):
    e = empty(loc, (-.17, .12, -.25))
    body = wood('#a8602e', '#d08a48', .8, .25, 'Z', .6)
    dark = mat('#4a2e20', .4, coat=.3)
    pts = []
    for i in range(64):
        a = 2 * pi * i / 64
        zz = -.24 * math.cos(a)
        t = (zz + .24) / .48
        w = (.185 * (1 - t) ** .5 * (1.35 * t + .62) ** .5 * 1.0 + .135 * math.exp(-((t - .78) / .22) ** 2)) if 0 < t < 1 else 0
        w = .19 * math.sqrt(max(0, 1 - ((t - .32) / .34) ** 2)) if t < .5 else 0
        w2 = .145 * math.sqrt(max(0, 1 - ((t - .76) / .25) ** 2))
        w = max(w, w2, .118 if .3 < t < .85 else 0)
        pts.append((w * (1 if math.sin(a) >= 0 else -1), zz + .24))
    flat(pts, .1, (0, 0, .0), body, .008, parent=e)
    lathe([(0, 0), (.05, 0), (.05, .002), (0, .002)], (0, -.0505, .27), mat('#2a1a14', .7), rot=(pi / 2, 0, 0), parent=e)
    lathe([(.05, 0), (.062, 0), (.062, .0025), (.05, .0025)], (0, -.0505, .27), mat('#e6cfa0', .5), rot=(pi / 2, 0, 0), parent=e)
    box((.052, .022, .47), (0, -.052, .62), dark, .004, parent=e)
    box((.075, .02, .15), (0, -.04, .92), dark, .008, (-.14, 0, 0), e)
    box((.13, .014, .02), (0, -.056, .12), dark, .004, parent=e)
    for i in range(6):
        x = -.019 + i * .0076
        tube([(x * 1.5, -.066, .12), (x, -.068, .85)], .0007, mat('#e8e4da', .3, .6), parent=e, smooth=False)
    for i in range(3):
        for s in (-1, 1):
            ball(.011, (s * .047, -.03, .87 + i * .045), mat('#e6dcc8', .4), parent=e, seg=12)


def fan(loc):
    e = empty(loc, (0, 0, 0))
    n = 15
    for i in range(n):
        a = -1.25 + 2.5 * i / (n - 1)
        c = '#b7433f' if i % 2 else '#c8584e'
        flat([(-.006, 0), (.006, 0), (.027, .25), (-.027, .25)], .003, (0, -.002 * (i % 2), 0), mat(c, .8), 0, (0, a, 0), e)
        flat([(-.0275, .215), (.0275, .215), (.0275, .225), (-.0275, .225)], .0035, (0, -.002 * (i % 2) - .0006, 0), mat('#f0d9a4', .8), 0, (0, a, 0), e)
    ball(.012, (0, -.006, .004), mat('#f0d9a4', .4), parent=e, seg=16)


def cactus(loc):
    e = empty(loc)
    lathe([(0, 0), (.045, 0), (.06, .085), (.064, .087), (.064, .1), (.055, .1), (.05, .085), (0, .085)], m=mat('#b8654a', .85), parent=e)
    g = mat('#6c9468', .6)
    def rib(r, h, loc, rot=(0, 0, 0)):
        vs, fs = [], []
        seg, rows = 72, 16
        for j in range(rows + 1):
            t = j / rows
            rr = r * (1 - max(0, (t - .55) / .45) ** 2.4) ** .5 * (.85 + .15 * min(1, t * 4))
            for i in range(seg):
                a = 2 * pi * i / seg
                q = rr * (1 + .09 * math.cos(a * 9))
                vs.append((q * math.cos(a), q * math.sin(a), h * t))
        for j in range(rows):
            for i in range(seg):
                i2 = (i + 1) % seg
                fs.append((j * seg + i, j * seg + i2, (j + 1) * seg + i2, (j + 1) * seg + i))
        me = bpy.data.meshes.new('cactus')
        me.from_pydata(vs, [], fs)
        obj('cactus', me, g, loc, rot, parent=e)
    rib(.036, .2, (0, 0, .08))
    rib(.02, .09, (.05, 0, .16))
    tube([(.02, 0, .155), (.045, 0, .15), (.052, 0, .17)], .016, g, parent=e)
    ball(.016, (0, 0, .285), mat('#e58f9a', .7), (1, 1, .7), parent=e, seg=16)


# ------------------------------------------------------------------ 5. the street behind the window
def rain(k):
    wet = k == 0
    after = k == 1
    wall = mat('#c9d3da', .9, bump=.1, bscale=300)
    white = mat('#f4f1ea', .4, coat=.2)
    wall_window(.9, -3, 3, 0, 3.4, -1.45, 1.28, .92, 2.75, wall)
    frame(.93, -1.45, 1.28, .92, 2.75, white, nx=2, nz=1, fr=.08)
    box((3.1, .38, .04), (-.085, .74, .895), white, .012)
    # on the sill
    mug((-.62, .72, .916), '#c8685a', .046, .098, 2.7)
    for i, (c, w) in enumerate((('#5b7f94', .26), ('#e0b860', .23))):
        book((w, .17, .032), (.05, .74, .916 + .032 * i), c, (0, 0, pi / 2 * 0 + .05 - .12 * i))
    plant((-1.12, .76, .916), k, '#7f9aa8')
    G = -2.1
    road = mat('#5d6269' if wet else '#8b8b8c', .12 if wet else (.5 if after else .9), spec=.9 if wet else .5, bump=.35, bscale=9 if wet else 60)
    pave = mat('#8d8c8c' if wet else ('#b9b2a8' if after else '#cfc6b8'), .16 if wet else (.45 if after else .9), bump=.25, bscale=30, spec=.8 if wet else .5)
    box((70, 5.2, .1), (0, 10.2, G - .05), road, 0)
    box((70, 2.4, .24), (0, 14, G), pave, .03)
    box((70, 8, .24), (0, 3.6, G), pave, .03)
    box((70, 40, .1), (0, 35, G - .02), mat('#8fae76' if not wet else '#7b9670', .9), 0)
    for i in range(14):
        box((1.3, .16, .012), (-16 + i * 2.5, 10.2, G + .004), mat('#e9e6de', .8 if not wet else .2), 0)
    if wet or after:
        rnd = random.Random(12)
        pm = mat('#8fa6b8' if after else '#7c8c99', .02, spec=1)
        for i in range(13):
            x, y = rnd.uniform(-7, 7), rnd.choice([8.3, 9.1, 9.7, 10.9, 11.9, 12.3])
            r = rnd.uniform(.35, .95)
            pts = [(r * (1 + .22 * math.sin(3 * a + i) + .1 * math.sin(5 * a)) * 1.7 * math.cos(a), r * (1 + .2 * math.sin(2 * a + i)) * .42 * math.sin(a)) for a in [j * pi / 20 for j in range(40)]]
            me = bpy.data.meshes.new('puddle')
            top = G + (.125 if y > 12.5 or y < 7.6 else .004)
            me.from_pydata([(a, b, 0) for a, b in pts], [], [tuple(range(40))])
            obj('puddle', me, pm, (x, y, top + i * .0007), smooth=False)
    hs = [(-9.6, '#d8c3ae', '#7a5a50', '#4f7f94'), (-5.5, '#c98f7a', '#5f4f4c', '#e0b860'), (-1.4, '#e9dcc6', '#8a6252', '#6f8f63'), (2.7, '#a9b8bf', '#5c5450', '#c8685a'), (6.8, '#d9b49a', '#7a5a50', '#35558a'), (10.9, '#e3d6c4', '#6a5650', '#8a5f8a')]
    for i, (x, w, r, d) in enumerate(hs):
        house((x, 15.6, G + .1), 3.7, 3.9 + .25 * (i % 2), w, r, d, i, lit=wet or k == 6)
    for i in range(18):
        box((.06, .06, .8), (-11 + i * 1.28, 15.0, G + .5), white, .01) if False else None
    tr = {0: 0, 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 0}[k]
    tree((-4.6, 13.6, G + .1), 5.0, tr, 31)
    tree((6.0, 13.6, G + .1), 4.6, tr, 32)
    lamp_post((1.9, 13.2, G + .1), wet or k == 6)
    hills(60, -2, '#a9bcae' if not wet else '#93a3a6', 4, 7)
    if wet:
        umbrella_person((.95, 7.0, G + .12))
        drops()
    if after:
        rainbow()
        drops(90)
    bench((-1.6, 13.4, G + .12))
    camera((-.05, -1.55, 1.90), (-.05, 2.2, 1.36), 26, shift=(.085, -.045))
    box((8, 9, .1), (0, -3.5, 3.45), wall, 0).visible_camera = False
    box((8, .1, 4), (0, -7.5, 1.5), wall, 0).visible_camera = False
    if wet:
        sky('#90a4b6', '#cfd6da', 1.1, '#c2cdd6', 1.25)
        sun(-30, 55, .7, '#cfdcea', 40)
        for i, (x, zz, s) in enumerate(((-16, 19, 9), (2, 21, 10), (18, 18, 9), (-4, 15, 7))):
            cloud((x, 70, zz), s, i, '#8d9dac', .55)
    else:
        L = light(k, az=150 if k in (1, 3) else -150, el=38)     # the sun shines on the fronts of the houses
        if k != 6:
            for i, (x, zz, s) in enumerate(((-17, 21, 4.5), (15, 24, 4)) if k != 1 else ((-19, 20, 7), (-8, 23, 5))):
                cloud((x, 70, zz), s, i + 3, '#ffffff', .95)
        else:
            pass
    area((1.5, -2.6, 2.9), (0, .8, 1.1), 2.2, {0: 30, 6: 3}.get(k, 44), '#ffe9cf' if k != 6 else '#8ea4e0')


def lamp_post(loc, on):
    e = empty(loc)
    m = mat('#39464e', .5)
    lathe([(0, 0), (.12, 0), (.12, .1), (.06, .22), (.045, .5), (.04, 2.6), (.07, 2.66), (0, 2.66)], m=m, parent=e, seg=24)
    lathe([(.07, 2.68), (.17, 3.05), (0, 3.05)], m=mat('#ffdf9e' if on else '#f2efe6', .3, emit=5 if on else .2), parent=e, seg=6)
    lathe([(.2, 3.05), (.13, 3.16), (.03, 3.24), (0, 3.3)], m=m, parent=e, seg=6)


def bench(loc):
    e = empty(loc)
    w, m = mat('#8a5f3e', .6), mat('#39464e', .5)
    for i in range(3):
        box((1.7, .1, .04), (0, -.14 + i * .13, .42), w, .01, parent=e)
    for i in range(2):
        box((1.7, .03, .11), (0, .2, .62 + i * .16), w, .01, parent=e)
    for x in (-.7, .7):
        box((.06, .4, .42), (x, 0, .2), m, .01, parent=e)
        box((.06, .04, .5), (x, .22, .6), m, .01, parent=e)


def umbrella_person(loc):
    """Someone in a yellow raincoat under a red umbrella, seen from behind."""
    e = empty(loc, (0, 0, .25), scale=1.25)
    coat = mat('#e0b244', .35, coat=.5)
    loft([(0, 0, .42, .21, .17), (0, 0, .5, .215, .175), (0, 0, .8, .175, .14), (0, 0, 1.02, .16, .115), (0, 0, 1.1, .10, .08), (0, 0, 1.12, .05, .05)], coat, parent=e, sub=2)
    ball(.135, (0, -.01, 1.22), coat, (1, 1, 1.08), parent=e)
    for s in (-1, 1):
        lathe([(0, 0), (.06, 0), (.064, .03), (.058, .27), (.068, .29), (.05, .29), (0, .2)], (s * .08, .02 + s * .06, 0), mat('#4f7f94', .25, coat=.6), parent=e)
        tube([(s * .08, 0, .25), (s * .08, 0, .5)], .045, mat('#4a5468', .8), parent=e, smooth=False)
    tube([(.15, 0, 1.02, 1.1), (.22, .03, .84, 1), (.14, .14, .88, .8)], .05, coat, parent=e)
    tube([(-.15, 0, 1.02, 1.1), (-.22, 0, .82, 1), (-.21, .03, .64, .8)], .05, coat, parent=e)
    u = empty((.10, .12, .86), (.12, .06, 0), e)
    tube([(0, 0, 0), (0, 0, .86)], .011, mat('#6b4a34', .5), parent=u, smooth=False)
    red, red2 = mat('#b7433f', .4, coat=.3), mat('#c8584e', .4, coat=.3)
    n = 8
    for i in range(n):
        def f(u_, v, i=i):
            a = 2 * pi * (i + u_) / n
            th = v * 1.25
            R = .56
            sag = .045 * v ** 2 * math.sin(pi * u_)
            r = R * math.sin(th) * (1 - .05 * math.sin(pi * u_) * v)
            return (r * math.cos(a), r * math.sin(a), .44 + .42 * math.cos(th) + sag * .6)
        grid(1, 1, 8, 12, f, red if i % 2 else red2, parent=u, thick=.004, sub=1)
    ball(.018, (0, 0, .875), mat('#6b4a34', .5), parent=u, seg=12)


def drops(n=420):
    rnd = random.Random(8)
    m = bpy.data.materials.get('water') or bpy.data.materials.new('water')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (1, 1, 1, 1)
    b.inputs['Transmission Weight'].default_value = 1
    b.inputs['Roughness'].default_value = 0
    b.inputs['IOR'].default_value = 1.33
    for i in range(n):
        x, z = rnd.uniform(-1.4, 1.24), rnd.uniform(.98, 2.72)
        if abs(x + .085) < .04:
            continue
        r = .0035 + .0085 * rnd.random() ** 2.5
        ball(r, (x, .95, z), m, (rnd.uniform(.85, 1.1), .45, rnd.uniform(1, 1.45)), seg=20)
    for i in range(n // 22):
        x, z = rnd.uniform(-1.35, 1.2), rnd.uniform(1.2, 2.5)
        if abs(x + .085) < .05:
            continue
        L = rnd.uniform(.06, .2)
        o = tube([(x, .95, z + L, .25), (x + .003, .95, z + L * .5, .5), (x, .95, z, 1.5)], .0045, m, res=4)
        o.scale = (1, .5, 1)
        o.location = (0, .475, 0)


def rainbow():
    cols = ['#e58a80', '#f0b27a', '#f4dc8c', '#a8d09a', '#8fbfe0', '#a99ad0']
    for i, c in enumerate(cols):
        R = 31 - i * .85
        pts = [(9 + R * math.cos(a), 66, -5 + R * math.sin(a)) for a in [pi * j / 48 for j in range(49)]]
        m = mat(c, 1, emit=.9, alpha=.42, spec=0)
        o = tube(pts, .44, m, res=2)
        o.visible_shadow = o.visible_glossy = False


ROOMS = {'office': office, 'nursery': nursery, 'french': french, 'spanish': spanish, 'rain': rain}
