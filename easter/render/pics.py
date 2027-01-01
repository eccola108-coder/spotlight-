"""Thirteen pictures for the thirteen sentences of "Easter in Russia" and the cover.
    python pics.py <s1..s13|cover> <out.png> <w> <h> <samples>      env: DET (detail, 1 = final), CROP=x0,x1,y0,y1"""
import time
from props import *

PINK, MINT, SKY_, SUN_, CREAM, CORAL, PLUM, NAVY, SAGE = '#e58fa6', '#8fc0a0', '#6fa3cc', '#efbd4c', '#fbf4e4', '#d9665c', '#8a5f9a', '#3a4662', '#6f9a6a'


def carry(E, p, s=.85, seed=1, rot=0.0, **k):
    """A basket hanging from the hand at p."""
    return fullbasket((p[0], p[1], p[2] - .385 * s), s, rot, E, seed, **k)


def inhand(E, p, k, h=.13, hi=False):
    """An egg held up in the fist at p."""
    return egg((p[0], p[1] - .015, p[2] + .035 + h * .42), k, h, (.1, .15, 0), E, hi)


def girl(loc, rot=0, s=.8, col=PINK, haircol=FAIR, hair='bob', trim=CREAM, **k):
    k.setdefault('skirt', (col, trim))
    return folk(loc, rot, s, top=k.pop('top', col), hair=hair, haircol=haircol, skirtz=.34, legs=k.pop('legs', CREAM), shoe=k.pop('shoe', '#b4464e'), hs=.46, slim=.5, skin=k.pop('skin', 2), **k)


def boy(loc, rot=0, s=.85, col=SKY_, haircol=BROWN, **k):
    k.setdefault('collar_', CREAM)
    return folk(loc, rot, s, top=col, hair='short', haircol=haircol, hs=.44, legs=k.pop('legs', NAVY), **k)


def lady(loc, rot=0, s=1.0, col=CORAL, skirt=None, haircol=CHEST, hair='long', **k):
    return folk(loc, rot, s, top=col, hair=hair, haircol=haircol, lady=True, slim=1, skirt=skirt or (col, CREAM), skirtz=k.pop('skirtz', .2), legs=k.pop('legs', '#e9bd9c'), shoe=k.pop('shoe', '#8a4a3a'), **k)


def man(loc, rot=0, s=1.06, col=SAGE, haircol=BROWN, **k):
    k.setdefault('collar_', CREAM)
    return folk(loc, rot, s, top=col, hair='short', haircol=haircol, hs=.33, legs=k.pop('legs', '#4a4f5e'), **k)


def granny(loc, rot=0, s=.97, col=PLUM, skirt=('#54507a', '#b9a0cc'), ker=None, **k):
    G_ = folk(loc, rot, s, top=col, hair=None if ker else 'bun', haircol=GREY, old=1, calm=k.pop('calm', True), smile=k.pop('smile', 1), lady=not ker, skirt=skirt, skirtz=.2, legs='#b99a86', hs=.36, **k)
    if ker:
        kerchief(G_, *ker)
    return G_


def grandpa(loc, rot=0, s=1.04, col='#5f7f9a', **k):
    V = folk(loc, rot, s, top=col, hair='short', haircol=WHITE, old=1, smile=1.2, hs=.35, eye='#5a7488', legs=k.pop('legs', '#4a4f5e'), collar_='#f4f1ea', **k)
    moustache(V)
    return V


def spring(seed=1, y=6.0, k=1.0):
    """Apple trees in blossom and birches behind."""
    for i, (x, yy, r) in enumerate(((-3.9, 0, 1.45), (4.1, .4, 1.5), (-6.6, 2.4, 1.6), (6.9, 2.6, 1.6))):
        appletree((x * k, y + yy, 0), r, 1.9, seed + i, i % 2 == 0)
    for i, (x, yy) in enumerate(((-8.5, 7), (8.8, 7.5), (-4.9, 9.5), (5.6, 10))):
        birch((x * k, y + yy, 0), 7.6, seed + i, 1.35, 4600)


def flowers(boxes, seed=1, s=1.0):
    for i, (x0, x1, y0, y1, n, kind) in enumerate(boxes):
        if kind == 'd':
            daffodils(x0, x1, y0, y1, n, seed + i, 0, s * 1.05)
        else:
            tulips(x0, x1, y0, y1, n, {'t': ('#d8443f', '#f2c244', '#ec92ab'), 'p': ('#ec92ab', '#fbf4e4', '#a878c0')}[kind], seed + i, 0, s, False)


# ---------- paragraph 1 ----------
def s1():
    """Easter is an important holiday in Russia."""
    field(-12, 70, 72000, 7, 3, way=[(.15, -12, 1.0), (.1, -5, 1.0), (-.4, -1, 1.0), (.2, 4, 1.0), (.5, 9, 1.2), (.5, 12.5, 1.5)], w=1.5)
    nearchurch((.5, 15.5, 0), 1.42)
    spring(3, 5.2, 1.0)
    hills()
    flowers(((-2.6, -1.25, -3.6, -2.2, 34, 'd'), (1.3, 2.7, -3.5, -2.0, 34, 't'), (-3.6, -1.6, -1.6, .6, 40, 'p'), (1.2, 3.6, -1.4, .8, 40, 'd')), 3)
    clouds()
    for i, (x, y, z, k) in enumerate(((-2.3, 1, 4.9, .9), (2.5, .6, 5.5, .5))):
        dove((x, y, z), (.1, .2 * (-1) ** i, (1.0, -1.1)[i]), 1.25, k)
    p = (.42, -.14, .84)
    K = girl((-.82, -4.7, 0), .12, .84, PINK, eye='#4a7a9a', hands=((-.24, -.1, .88), p), grips=((0, 0, 1), (0, 1, 0)))
    bow(headof(K), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    carry(K, p, .9, 2)
    q = (-.34, -.22, 1.2)
    B = boy((.72, -4.6, 0), -.16, .92, SKY_, btn=3, hands=(q, (.24, -.1, .88)))
    inhand(B, q, 0, .15)


def sheet(loc, year, day, month, col, rot=(0, 0, 0), s=1.0):
    """A leaf of a calendar on a rope."""
    E = empty('leaf', loc, rot, s)
    w, h = .64, .8
    grid('pg', 12, 16, lambda u, v: ((u - .5) * w, .02 * math.sin(v * 3) * (1 - u * .6) - .012, -h * v), mat('leafp', '#fffcf4', .6, sheen=.1), parent=E, solid=.008)
    grid('hd', 12, 4, lambda u, v: ((u - .5) * w * 1.004, .02 * math.sin(v * .8) * (1 - u * .6) - .02, -h * .25 * v), mat('leafh' + col, col, .5, coat=.2), parent=E, solid=.006)
    text('yr', year, .15, (0, -.034, -.1), mat('leafw', '#fffdf6', .5), (pi / 2, 0, 0), .002, GOLOS, parent=E)
    text('dy', day, .36, (0, -.034, -.385), mat('leafi', '#33302c', .5), (pi / 2, 0, 0), .003, GOLOS, parent=E)
    text('mo', month, .14, (0, -.03, -.675), mat('leafh' + col, col, .5, coat=.2), (pi / 2, 0, 0), .003, GOLOS, parent=E)
    wd = wood('pegw', '#d9a45c', '#b98640')
    for x in (-.24, .24):
        box('peg', (.035, .05, .13), (x, -.012, .0), wd, .006, parent=E)


def s2():
    """People celebrate it in spring, but the date changes every year."""
    field(-9, 70, 52000, 6, 4)
    for x, y, r, sd in ((-2.75, -.1, 1.35, 1), (2.8, .0, 1.35, 2), (-1.2, 4.2, 1.5, 3), (1.7, 4.8, 1.5, 4), (-4.6, 4.6, 1.6, 5), (4.9, 5, 1.6, 6)):
        appletree((x, y, 0), r, 2.15, sd, sd % 2 == 1, 7600 if abs(y) < 1 else 5200)
    for i, (x, y) in enumerate(((-6, 11), (-2.6, 12), (2.9, 12), (6.2, 11))):
        birch((x, y, 0), 7.6, i + 1, 1.35, 4200)
    clouds(2)
    hills()
    rope = lambda t: (-2.72 + 5.5 * t, -.5, 3.1 - .42 * math.sin(pi * t))
    tube('rope', [rope(t) for t in np.linspace(0, 1, 13)], .013, mat('ropem', '#e9dcc0', .8), res=3)
    for i, (x, a) in enumerate(((-.8, ('2026', '12', 'April', GRN)), (0, ('2027', '2', 'May', RED)), (.8, ('2028', '16', 'April', BLUE)))):
        z = rope((x + 2.72) / 5.5)[2]
        sheet((x, -.52, z), *a, (0, (.05, 0, -.05)[i], (.05, 0, -.04)[i]), 1.08)
    flowers(((-2.3, -1.0, -1.6, -.3, 40, 'd'), (1.0, 2.3, -1.5, -.2, 40, 't'), (-.9, .9, -.2, 1.2, 46, 'p'), (-2.2, -1.5, -2.5, -1.7, 12, 't'), (1.5, 2.2, -2.5, -1.7, 12, 'd')), 5)
    K = girl((-.82, -1.75, 0), .5, .82, SUN_, CHEST, 'buns', hands=((-.24, -.12, .88), (.3, -.34, 1.4)), headrot=(-.16, 0, .05), look=(.2, .25), eye='#4a2413')
    q = (-.28, -.3, 1.42)
    B = boy((.84, -1.72, 0), -.5, .9, MINT, RUST, hands=(q, (.24, -.1, .88)), headrot=(-.16, 0, -.05), look=(-.2, .25), legs='#4a5a74')


def s3():
    """It is a Christian holiday that celebrates the resurrection of Jesus Christ."""
    wm = mat('chw', '#f6f1e6', .75, bump=.04, bscale=20)
    archwall(7, 5.6, 3.3, 2.25, .6, wm, (0, .3, 0), rim=mat('chtrim', '#e9dcc0', .6), rimw=.16)
    fl = wood('parq', '#c08a52', '#94602f', coat=.3, scale=.5)
    for i in range(20):
        box('pl', (.38, 7, .1), (-3.8 + .4 * i, -3.2, -.05), fl, .008)
    box('und', (9, 9, .1), (0, -3.2, -.16), mat('edge', '#7a4a2a', .5), 0)
    balus(-1.66, 1.66, .3, 0, .82)
    wd = wood('beam', '#9a6a3c', '#6b4424', coat=.2)
    box('bm', (4.2, .2, .2), (0, -.35, 3.16), wd, .02)
    B_ = [(-.82, 1.06), (.14, .68), (.68, .42), (1.03, .34), (1.33, .28)]
    for i, (x, s) in enumerate(B_):
        tube('str', [(x - .05, -.35, 3.05), (x - .05, -.47, 3.16), (x - .05, -.35, 3.27), (x - .05, -.23, 3.16), (x - .05, -.35, 3.05)], .018, mat('iron', '#2c3a38', .4, .5, coat=.3), cyclic=False)
        bell((x, -.35, 3.06), s, (0, (.1, -.1, .16, -.14, .16)[i], .2 * i))
    # the boy rings the bells
    q, q2 = (-.2, -.34, 1.32), (.24, -.3, 1.16)
    B = boy((.72, -1.15, 0), -.3, .95, '#cf5a50', BROWN, hands=(q, q2), headrot=(-.16, 0, -.05), look=(-.1, .3), grips=((0, 0, 1), (0, 0, 1)))
    w = lambda p: tuple((Matrix.Translation((.72, -1.15, 0)) @ Matrix.Rotation(-.3, 4, 'Z') @ Matrix.Scale(.95, 4)) @ Vector(p))
    rp = mat('ropem', '#e9dcc0', .8)
    for (x, s), h_ in zip(B_[1:], (q, q2, q2, q2)):
        a, b = (x, -.35, 3.06 - .9 * s), w(h_)
        tube('rp', [a, tuple((np.array(a) + b) / 2 + [.02, 0, -.06]), b], .009, rp, res=2)
    for h_ in (q, q2):
        b = np.array(w(h_))
        tube('rp', [tuple(b), tuple(b + [0, .0, -.12]), tuple(b + [.02, 0, -.3])], .009, rp, res=2)
    G_ = girl((-.72, -1.1, 0), .25, .84, MINT, FAIR, 'bob', eye='#4a7a9a', hands=((-.3, -.26, 1.1), (.2, -.3, 1.12)), headrot=(-.1, 0, .1), look=(.2, .3))
    bow(headof(G_), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    # the town below at sunrise
    soil(-90, 90, 6, 120, -13)
    river(34, 52, -90, 90, -12.9, '#c98f7a')
    nearchurch((.25, 21, -10.2), 1.5, .0)
    hills(-13, 60, 1.9)
    for i, (x, y) in enumerate(((-6, 15), (-9, 19), (6.6, 15), (9.6, 19), (-5, 27), (5.6, 27), (-13, 25), (13, 25), (0, 30))):
        (appletree if i % 2 else roundtree)((x, y, -13), 2.6, 4.2, 20 + i)
    for i, (x, y, z, k) in enumerate(((-.95, 2.4, 1.75, .9), (.85, 3.2, 2.0, .5), (.1, 4.5, 2.35, .9))):
        dove((x, y, z), (.1, .2 * (-1) ** i, (1.0, -1.1, 2.2)[i]), 1.0, k)


def blossomarc(c, r, n=2600, seed=3, a0=0.0, a1=pi, y=0.0, legs=1.3, d=.1):
    """A garland of leaves and apple flowers round an arch."""
    rg = np.random.default_rng(seed)
    t = rg.uniform(0, 1, n) * (pi + 2 * legs / r)
    x = np.where(t < legs / r, -r, np.where(t > pi + legs / r, r, -r * np.cos(t - legs / r)))
    z = np.where(t < legs / r, t * r - legs, np.where(t > pi + legs / r, (pi + legs / r - t) * r, r * np.sin(t - legs / r)))
    D_ = rg.normal(size=(n, 3))
    D_ /= np.linalg.norm(D_, axis=1, keepdims=True)
    P = np.stack([c[0] + x, np.full(n, c[1] + y), c[2] + z], 1) + D_ * d * rg.uniform(.6, 1.1, (n, 1))
    D_[:, 1] -= .7
    leaves('gl', P, D_, .1, leafmat(), seed, ratio=.7, cols=['#5d9338', '#77ad46', '#4f8233'])
    k = rg.random(n) < .5
    leaves('gf', P[k] + D_[k] * .03, D_[k], .085, leafmat(), seed + 1, ratio=1.0, cols=['#ffffff', '#fdeaee', '#f6bfcd', '#fff7f2'])


def s4():
    """On this day, people say "Christ is risen!" to each other."""
    square(-14, 14, -9, 3.2)
    soil(y0=3.2)
    grass(-9, 9, 3.2, 8, 20000, .1, ground_=False)
    wm = mat('chw', '#f6f1e6', .75, bump=.04, bscale=20)
    archwall(4.9, 3.7, 1.9, 1.42, .6, wm, (0, 1.2, 0))
    blossomarc((0, .86, 1.42), 1.06, 3400, 3, legs=1.35)
    gd = mat('domeg', '#e3ab3a', .24, .85)
    bars('cor', [((0, 1.2, 3.74), (5.1, .8, .12)), ((0, 1.2, 3.62), (5.0, .7, .1)), ((0, .88, 2.62), (4.6, .06, .05)), ((0, .88, 3.3), (4.6, .06, .05))], mat('chtrim', '#e9dcc0', .6), bv=.01)
    add('gb', [(-1.3, .85, 3.8), (1.3, .85, 3.8), (0, .85, 4.9), (-1.3, 1.55, 3.8), (1.3, 1.55, 3.8), (0, 1.55, 4.9)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)], wm)
    onion(.42, (0, 1.2, 4.75), gd, None)
    text('hv', 'ХРИСТОС ВОСКРЕСЕ', .325, (0, .885, 2.95), mat('xbwall', '#c02a34', .7, spec=.2), (pi / 2, 0, 0), .02, XB, sp=1.0)
    for sd in (-1, 1):
        box('fn', (6, .4, 1.7), (sd * 5.4, 1.3, .85), wm, .02)
        box('fc', (6.1, .55, .1), (sd * 5.4, 1.3, 1.74), mat('chtrim', '#e9dcc0', .6), .01)
        flowerbed(*((1.3, 4.2) if sd > 0 else (-4.2, -1.3)), .1, .62, 64, ['#d8443f', '#f2c244', '#ec92ab'], 6 + sd)
        appletree((sd * 3.6, 4.6, 0), 1.5, 2.3, 4 + sd, sd < 0, 6800)
        birch((sd * 5.6, 9.5, 0), 8, 6 + sd, 1.4, 4600)
    nearchurch((0, 17, 0), 1.45)
    clouds()
    hills()
    # two and two: they greet each other and give eggs
    q = (.24, -.42, 1.1)
    M = man((-.56, -1.95, 0), .85, 1.06, '#5f8fb8', hands=((-.28, -.12, .84), q), look=(.1, 0))
    inhand(M, q, 9, .14)
    q = (-.22, -.42, 1.12)
    W_ = lady((.52, -1.95, 0), -.85, 1.0, CORAL, hands=(q, (.28, -.1, .88)), look=(-.1, 0), skin=2)
    inhand(W_, q, 1, .14)
    p = (-.44, -.1, .86)
    K = girl((-1.32, -2.25, 0), .35, .78, SUN_, RUST, 'buns', hands=(p, (.26, -.26, 1.1)), grips=((0, 1, 0), (0, 0, 1)), look=(.2, .05))
    carry(K, p, .8, 4)
    G_ = granny((1.34, -2.0, 0), -.45, .95, PLUM, ker=(CREAM, '#d9665c'), hands=((-.16, -.34, 1.0), (.16, -.34, 1.0)), look=(-.2, 0))
    kulich((0, -.37, 1.03), .72, 5, True, False, G_)


# ---------- paragraph 2 ----------
def outside(y=6.5, z=-.6):
    """A spring garden behind a window."""
    soil(-20, 20, y - 1.5, 40, z)
    for i, x in enumerate((-3.2, -.9, 1.5, 3.9)):
        appletree((x, y + .5 * (i % 2), z), 1.25, 1.7, i + 2, i % 2 == 0, 5200)
    for i, x in enumerate((-5, -2, 1, 4)):
        birch((x, y + 5, z), 7, i + 1, 1.2, 3000)


def eggline(a, b, sag=.3, n=7, h=.2, seed=0):
    """Painted eggs on a string."""
    a, b = np.array(a, float), np.array(b, float)
    f = lambda t: a + (b - a) * t - np.array([0, 0, sag * 4 * t * (1 - t)])
    tube('ln', [tuple(f(t)) for t in np.linspace(0, 1, 13)], .006, mat('ropem', '#e9dcc0', .8), res=2)
    for i in range(n):
        p = f((i + .5) / n)
        egg((p[0], p[1] - .01, p[2] - h * .56), (i * 2 + seed) % 9, h, (0, .1 * (-1) ** i, .2 * i))
        bow(None, (p[0], p[1] - .02, p[2]), .055, mat('bow%d' % (i % 3), (PINK, SUN_, MINT)[i % 3], .5, sheen=.4))


def s5():
    """Before Easter, people clean and decorate their houses and buy candles."""
    room(7.2, 2.5, 5.6, '#e6e3bd', True, (-.25, 2.45, 2.2, 2.5), '#f4eddb')
    window((-.25, 2.56, 2.45), 2.2, 2.5)
    outside()
    bars('rod', [((-.25, 2.36, 3.88), (3.0, .04, .04))], goldm())
    hungcurtain(-1.62, -1.02, 2.38, .98, 3.85, '#f6d9c6', 4)
    hungcurtain(.52, 1.12, 2.38, .98, 3.85, '#f6d9c6', 4)
    eggline((-1.75, 2.2, 4.3), (1.3, 2.2, 4.3), .2, 9, .27)
    for x, n in ((1.75, 0), (-2.2, 0)):
        box('pic', (.62, .04, .78), (x, 2.44, 2.5), wood('shelf', '#b9763c', '#8a5228', coat=.3), .01)
        box('pi2', (.5, .05, .66), (x, 2.435, 2.5), mat('picb', '#cfe3ea', .6), 0)
        for i in range(3):
            egg((x - .13 + .13 * i, 2.4, 2.42 + .05 * (i % 2)), (1, 4, 6)[i], .2)
    # mother washes the window
    q = (.3, -.44, 1.5)
    M = lady((-.98, 1.5, 0), pi - 1.15, 1.02, SKY_, (NAVY, SKY_), CHEST, 'bun', hands=((-.26, -.2, .95), q), look=(.2, .1), headrot=(-.06, 0, -.35), skin=2)
    apron(M, CREAM, CORAL)
    c = mat('rag', '#f2cf5a', .8, sheen=.5, bump=.3, bscale=30)
    grid('rag', 14, 14, lambda u, v: (.22 + .26 * (u - .1) + .02 * math.sin(v * 9), -.5 + .03 * math.sin(u * 8 + v * 5), 1.6 - .26 * v), c, parent=M, solid=.012, sub=1)
    pail((-1.3, .55, 0), 1.15, '#d9665c')
    st = wood('broomst', '#d9a45c', '#b98640', axis='z')
    cyl('bst', .016, 1.35, (-1.9, 2.1, .42), st, 14, (-.12, .06, 0))
    lathe('brm', [(.15, 0), (.13, .2), (.06, .38), (.03, .46)], (-1.9, 2.12, .02), mat('straw', '#dcb45e', .85, bump=.9, bscale=30, stretch=(4, 4, .3), var=.5, vscale=20, color2='#b88a3a'), 36, (-.1, .06, 0), (1.5, .5, 1))
    # the table: willow in a vase, eggs, candles that father has bought
    Z = .84
    tablecloth(-.42, 1.75, -.62, .22, Z, '#fdf8ee', CORAL, .5)
    vase((.66, -.1, Z), 1.0, '#4f86b8')
    willow((.66, -.1, Z + .22), 13, .78, 2, None, .3, .05)
    K = girl((.06, .62, .1), .25, .86, PINK, FAIR, 'bob', eye='#4a7a9a', hands=((-.2, -.38, 1.04), (.25, -.42, 1.14)), look=(.15, .0), headrot=(.05, 0, 0), legs_on=False)
    bow(headof(K), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    tube('twh', [(.25, -.44, 1.0), (.27, -.48, 1.2), (.33, -.52, 1.5)], .0075, mat('twig', '#7a3f2a', .5, coat=.3), K, res=3)
    for i in range(7):
        c_ = inst(once('catkin', catkin_), (.265 + .0095 * i, -.485 - .005 * i, 1.16 + .05 * i), (.5 * (-1) ** i, .4 * math.sin(i * 2.2), 0), .055, K)
    F_ = man((1.3, .66, 0), -.28, 1.04, '#6f9a6a', hands=((-.22, -.4, 1.0), (.2, -.36, .98)), look=(-.15, -.1), headrot=(.05, 0, -.05))
    bag = empty('bag', (.0, -.47, .9), (0, 0, .05), 1.0, F_)
    pm = mat('kraft', '#d9b27c', .8, bump=.15, bscale=50)
    bars('bg', [((0, -.085, .14), (.3, .008, .3)), ((0, .085, .14), (.3, .008, .3)), ((-.15, 0, .14), (.008, .17, .3)), ((.15, 0, .14), (.008, .17, .3)), ((0, 0, 0), (.3, .17, .01))], pm, bag)
    egg((0, -.095, .14), 0, .15, parent=bag)
    for i in range(12):
        candle((-.11 + .044 * (i % 6), -.03 + .06 * (i // 6), .06), .36 + .03 * ((i * 7) % 3), .0125, False, bag, rot=(.06 * ((i * 5) % 3 - 1), .05 * ((i * 3) % 3 - 1), 0), col=('#f3d9a0', '#f3d9a0', '#d9665c')[i % 3])
    for i in range(5):
        cyl('cnd', .0135, .32, (.72 + .035 * (i % 3) + .016 * (i // 3), -.4, Z + .0135 + .024 * (i // 3)), mat('wax#f3d9a0', '#f3d9a0', .4, sss=.5, coat=.2), 18, (pi / 2 - pi, 0, .35))
    b = basket((.12, -.3, Z), .9, .2, .13, .4, None, False)
    pile((.12, -.3, Z + .11), .125, 8, .115, 3)


def paintjar(loc, c, s=1.0):
    lathe('jr', [(0, 0), (.042, 0), (.045, .006), (.045, .07), (.042, .075), (.039, .07), (.039, .058), (0, .057)], loc, mat('jarw', '#fbf8f0', .12, coat=1), 32, scale=(s,) * 3, cap=False)
    lathe('jp', [(0, .0585 * s), (.0385 * s, .0585 * s)], loc, mat('pnt' + c, c, .12, coat=1), 32, cap=False)
    tube('jb', [(loc[0] + .0455 * s * math.cos(a), loc[1] + .0455 * s * math.sin(a), loc[2] + .035 * s) for a in np.linspace(0, 2 * pi, 25)[:-1]], .006 * s, mat('pnt' + c, c, .12, coat=1), cyclic=True, res=2)


def brush(loc, rot, c, s=1.0, parent=None):
    E = empty('brush', loc, rot, s, parent)
    cyl('h', .0075, .24, (0, 0, .05), mat('brh', '#c9503f', .25, coat=.8), 12, parent=E)
    cyl('f', .009, .035, (0, 0, .025), mat('brf', '#d9d4c8', .25, .9), 12, parent=E)
    lathe('b', [(0, -.022), (.006, -.008), (.0095, .01), (.008, .027), (0, .027)], (0, 0, 0), mat('pnt' + c, c, .12, coat=1), 14, parent=E)
    return E


def s6():
    """Women and girls bake a special Easter cake called kulich and paint eggs in bright colours."""
    room(7.2, 2.6, 5.6, '#f3dfb6', True, (1.0, 2.25, 1.5, 1.7), None)
    window((1.0, 2.66, 2.25), 1.5, 1.7)
    outside()
    bars('rod', [((1.0, 2.46, 3.28), (2.2, .04, .04))], goldm())
    hungcurtain(.02, 1.98, 2.42, 2.9, 3.26, '#d9665c', 12)
    hungcurtain(.08, .5, 2.5, 1.36, 3.24, '#fdf6ea', 3)
    hungcurtain(1.55, 1.95, 2.5, 1.36, 3.24, '#fdf6ea', 3)
    stove((-.98, 1.72, 0), .12, 1.22)
    Z = .86
    tablecloth(-2.3, 2.3, -.6, .5, Z, '#fdf8ee', BLUE, .5)
    # grandmother has just taken a cake out of the stove
    G_ = folk((-.92, .98, 0), .18, .99, top='#7fb09a', hair=None, haircol=GREY, old=1, smile=1, calm=True, hs=.37, skirt=('#5f7f78', CREAM), legs_on=False, hands=((-.2, -.42, 1.0), (.2, -.42, 1.0)), grips=((1, 0, 0), (1, 0, 0)), look=(.1, -.15), headrot=(.06, 0, .05))
    kerchief(G_, CREAM, '#d9665c')
    apron(G_, CREAM, '#d9665c')
    box('tray', (.46, .3, .025), (0, -.5, 1.04), wood('shelf', '#b9763c', '#8a5228', coat=.3), .01, parent=G_)
    kulich((0, -.5, 1.055), .72, 7, True, False, G_)
    # the girl paints an egg
    q, q2 = (-.13, -.4, 1.12), (.17, -.42, 1.16)
    K = girl((.06, .86, .08), .0, .86, PINK, RUST, 'buns', legs_on=False, hands=(q, q2), grips=((0, 0, 1), (.5, .2, 1)), look=(-.1, -.3), headrot=(.14, 0, -.05))
    apron(K, CREAM, '#5d9a4a')
    egg((-.13, -.42, 1.23), 4, .2, (.15, .1, 0), K, True)
    brush((-.03, -.49, 1.25), (-.35, 1.15, .1), RED, 1.15, K)
    # mother strews coloured sugar on the icing
    M = lady((.98, 1.0, 0), -.16, 1.02, SKY_, None, CHEST, 'long', legs_on=False, hands=((-.2, -.42, 1.34), (.26, -.38, 1.06)), look=(-.15, -.25), headrot=(.1, 0, -.05), skin=2)
    apron(M, CREAM, '#3f78b5')
    kulich((.74, .24, Z), 1.1, 3, True, False)
    rg = np.random.default_rng(5)
    for i in range(26):
        t = rg.uniform(0, 1)
        sphere('fs', .0075, (.73 + rg.normal(0, .035), .46 - .18 * t + rg.normal(0, .02), 1.32 - .05 * t), mat('spr' + (RED, BLUE, YEL, GRN, PNK)[i % 5], (RED, BLUE, YEL, GRN, PNK)[i % 5], .3, coat=.5), seg=8)
    for i, c in enumerate((RED, YEL, BLUE, GRN, LIL)):
        paintjar((-.34 + .125 * i, -.28 - .05 * (i % 2), Z), c, 1.15)
    brush((.34, -.42, Z + .012), (pi / 2, 0, .9), BLUE, 1.1)
    brush((-.5, -.44, Z + .012), (pi / 2, 0, -.7), YEL, 1.1)
    bowl((-.86, -.16, Z), .24, 'none', 1.05)
    for i in range(9):
        a, r = 2.4 * i, .14 * math.sqrt((i + .3) / 9)
        egg((-.86 + r * math.cos(a), -.16 + r * math.sin(a), Z + .13 + .05 * (1 - r / .14)), 11, .125, (.4 * math.sin(i), .5 * math.cos(i * 2), i), None, False, i % 3 > 0)
    turf((.98, -.3, Z + .02), .2, .07)
    lathe('dsh', [(0, .01), (.2, .01), (.235, .035), (.24, .035), (.2, 0), (0, 0)], (.98, -.3, Z), mat('dish', '#f4efe2', .15, coat=1), 56, cap=False)
    pile((.98, -.3, Z + .055), .13, 7, .125, 2, None, True)
    kulich((-1.45, .2, Z), .8, 9, True, False)
    for i, k in enumerate((1, 8, 3)):
        egg((-.1 + .17 * i, -.5 + .02 * (i % 2), Z + .048), k, .125, (pi / 2 - .1, .4 * i, .7 * i), None, True)


# ---------- paragraph 3 ----------
def s7():
    """The night before Easter, many people go to church and light candles."""
    square(-14, 14, -9, 14, '#b9a48e', '#a8927c')
    soil(y0=14)
    nearchurch((.1, 17, 0), 1.45, 0, 1.5)
    for x in (-1.9, 2.1):
        for k in range(3):
            lamp((x * (1.25 + .1 * k), 2.5 + 4 * k, 0), 2.6, .9, 1.6)
    for i, (x, y, r) in enumerate(((-4.6, 4.5, 1.5), (4.9, 4.9, 1.5), (-7.4, 8, 1.7), (7.8, 8, 1.7))):
        appletree((x, y, 0), r, 2.1, i + 1, True)
    hm = ('#54607a', '#7a4a5c', '#4d6a5f', '#5f5480', '#6a5a4a')
    rg = np.random.default_rng(3)
    for i, (x, y) in enumerate(((-.62, 1.0), (.74, .8), (-1.05, 2.6), (1.15, 2.5), (-.8, 4.4), (.88, 4.6))):      # they walk to the door
        w = i % 2 == 0
        if w:
            P = folk((x, y, 0), pi + rg.uniform(-.3, .3), 1.0, top=hm[i % 5], hair=None, haircol=BROWN, hs=.36, skirt=(hm[(i + 2) % 5], '#b9a48e'), skirtz=.22, legs='#4a4048', hands=((-.2, -.3, 1.0), (.24, -.34, 1.16)))
            kerchief(P, ('#e9dfd0', '#c98a8f', '#a8b8c9')[i // 2 % 3], '#fbf4e4')
        else:
            P = folk((x, y, 0), pi + rg.uniform(-.3, .3), 1.07, top=hm[i % 5], hair='short', haircol=(BROWN, DARK, CHEST)[i // 2 % 3], hs=.33, legs='#33384a', hands=((-.28, -.1, .84), (.28, -.34, 1.16)))
        candle((.26, -.36, 1.12), .2, .012, True, P, 2.0)
    c = lambda E, p, h=.24, pw=5.0: candle((p[0], p[1] - .01, p[2] - .05), h, .0145, True, E, pw)
    q = (.2, -.36, 1.16)
    W_ = folk((-.72, -2.3, 0), .5, 1.0, top='#a8505a', hair=None, haircol=CHEST, smile=1, hs=.37, skirt=('#6a3a4c', '#d99a9a'), skirtz=.2, legs='#8a6a5c', lady=True, hands=((-.2, -.3, 1.0), q), look=(.15, -.1), skin=2)
    kerchief(W_, CREAM, '#d9a0a8')
    c(W_, q)
    q = (-.12, -.34, 1.14)
    K = girl((.06, -2.55, 0), -.05, .82, '#c98fb0', FAIR, 'bob', eye='#4a7a9a', hands=(q, (.12, -.33, 1.05)), look=(-.1, -.1), headrot=(.04, 0, -.05))
    c(K, q, .22, 4.5)
    q = (-.2, -.36, 1.2)
    V = grandpa((.86, -2.25, 0), -.5, 1.04, '#4f6a86', legs='#3a3f4c', hands=(q, (.26, -.12, .84)), look=(-.15, -.1))
    c(V, q)


def table(x0, x1, y0, y1, Z=.86, edge=CORAL):
    tablecloth(x0, x1, y0, y1, Z, '#fdf8ee', edge, .5)


def plateof(loc, r, n, seed=1, h=.12, hi=False):
    """Eggs on green oats."""
    lathe('dsh', [(0, .01), (r * .83, .01), (r * .98, .035), (r, .035), (r * .83, 0), (0, 0)], loc, mat('dish', '#f4efe2', .15, coat=1), 56, cap=False)
    turf((loc[0], loc[1], loc[2] + .02), r * .84, .07, int(2600 * (r / .2) ** 2), seed)
    pile((loc[0], loc[1], loc[2] + .055), r * .56, n, h, seed, None, hi)


def s8():
    """On Easter Day, families have a big dinner."""
    room(7.6, 2.7, 5.6, '#f2dcc4', True, (0, 2.62, 2.5, 2.5), '#f7efe0')
    window((0, 2.76, 2.62), 2.5, 2.5)
    outside()
    bars('rod', [((0, 2.5, 4.06), (3.7, .04, .04))], goldm())
    hungcurtain(-1.72, -1.0, 2.5, .7, 4.02, '#c9d8a8', 4)
    hungcurtain(1.0, 1.72, 2.5, .7, 4.02, '#c9d8a8', 4)
    eggline((-1.6, 2.3, 4.5), (1.6, 2.3, 4.5), .24, 9, .27, 1)
    for sd in (-1, 1):
        box('pic', (.62, .04, .78), (sd * 2.15, 2.64, 2.5), wood('shelf', '#b9763c', '#8a5228', coat=.3), .01)
        box('pi2', (.5, .05, .66), (sd * 2.15, 2.635, 2.5), mat('picb', '#cfe3ea', .6), 0)
        for i in range(3):
            egg((sd * 2.15 - .13 + .13 * i, 2.6, 2.42 + .05 * (i % 2)), (1, 4, 6)[i], .2)
    Z = .86
    table(-1.8, 1.8, -.6, .52, Z)
    kulich((0, .1, Z), 1.35, 4, True, True)
    kulich((.5, .26, Z), .85, 6, True, False)
    paskha((-.5, .18, Z), .95)
    plateof((0, -.36, Z), .2, 7, 3, .12, True)
    bowl((-.62, -.3, Z), .22, 'salad', 1.1)
    bowl((.6, -.32, Z), .22, 'potato', 1.1)
    pie((1.16, -.1, Z), .26, 1.0)
    samovar((1.3, .32, Z), .78)
    jug((-1.0, .22, Z), .92)
    bowl((-1.2, -.22, Z), .18, 'veg', 1)
    vase((-1.42, .3, Z), .62, '#d9665c')
    for i in range(6):
        inst(tulip(('#f2c244', '#ec92ab')[i % 2]), (-1.42 + .05 * math.cos(i * 2.4), .3 + .05 * math.sin(i * 2.4), Z + .16), (.16 * math.sin(i * 2.4), .16 * math.cos(i * 2.4), i), .8)
    nl = dict(legs_on=False)
    V = grandpa((-1.1, 1.02, .08), .28, 1.0, '#5f7f9a', hands=((-.24, -.44, 1.02), (.24, -.4, 1.02)), look=(.2, 0), **nl)
    M = lady((-.42, 1.14, .06), .06, 1.0, CORAL, hands=((-.22, -.4, 1.0), (.2, -.42, 1.04)), look=(.15, 0), skin=2, **nl)
    F_ = man((.36, 1.16, .06), -.08, 1.05, '#6f9a6a', hands=((-.2, -.42, 1.0), (.3, -.36, 1.22)), look=(-.12, 0), **nl)
    inhand(F_, (.3, -.36, 1.22), 0, .14)
    G_ = granny((1.08, 1.04, .08), -.28, .96, PLUM, hands=((-.22, -.42, 1.04), (.22, -.4, 1.04)), look=(-.2, 0), **nl)
    K = girl((-1.5, .3, .22), .95, .82, SUN_, CHEST, 'buns', hands=((-.18, -.36, 1.06), (.2, -.38, 1.1)), look=(.2, .05), **nl)
    B = boy((1.52, .28, .22), -.95, .86, SKY_, RUST, hands=((-.2, -.38, 1.1), (.18, -.36, 1.06)), look=(-.2, .05), **nl)


def s9():
    """They eat kulich, painted eggs and other delicious food."""
    room(7.2, 2.7, 5.6, '#f2dcc4', True, (.0, 2.3, 2.4, 1.9), '#f7efe0')
    window((0, 2.76, 2.3), 2.4, 1.9)
    outside()
    hungcurtain(-1.6, -1.0, 2.5, .7, 3.4, '#c9d8a8', 4)
    hungcurtain(1.0, 1.6, 2.5, .7, 3.4, '#c9d8a8', 4)
    Z = .86
    table(-1.9, 1.9, -.75, .5, Z)
    por = mat('dish', '#f4efe2', .15, coat=1)
    dish = lambda x, y, r: lathe('dsh', [(0, .012), (r * .8, .012), (r * .98, .03), (r, .03), (r * .8, 0), (0, 0)], (x, y, Z), por, 64, cap=False)
    dish(.02, -.02, .27)
    kulich((.02, -.02, Z + .012), 1.3, 4, False, False, None, .1, 1.25)
    dish(-.06, -.5, .17)
    slicek((-.06, -.49, Z + .016), .72, .15)
    paskha((-.52, .02, Z), 1.0, None, .5)
    plateof((.47, -.38, Z), .2, 7, 2, .125, True)
    pie((-.5, -.42, Z), .2, 1.0)
    bowl((.62, .1, Z), .2, 'veg', 1.0)
    jug((-.86, .1, Z), .95)
    for i, (x, y, k) in enumerate(((.2, -.58, 0), (-.27, -.62, 1))):
        egg((x, y, Z + .048), k, .125, (pi / 2 - .1, .5 * i + .2, .7 * i - .4), None, True)
    for x in (-.24, .3):
        candle((x, .3, Z), .3, .014, True, None, .7)
    q = (.14, -.36, 1.28)
    B = boy((-.46, .92, .06), .16, .9, SKY_, RUST, hands=((-.24, -.4, 1.02), q), look=(.1, -.1), headrot=(.04, 0, .02), legs_on=False)
    S_ = empty('bit', (.1, -.43, 1.36), (1.25, .2, .1), .5, B)
    slicek((0, 0, 0), 1.0, 0, S_)
    q = (-.16, -.36, 1.2)
    K = girl((.46, .92, .06), -.16, .88, PINK, FAIR, 'bob', eye='#4a7a9a', hands=(q, (.22, -.4, 1.02)), look=(-.1, -.1), legs_on=False)
    bow(headof(K), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    egg((-.16, -.38, 1.3), 1, .17, (.1, .1, 0), K, True)


def s10():
    """People give eggs to each other and play games with them."""
    field(-9, 70, 84000, 5, 3.4, .075)
    for x, y, r, sd in ((-3.3, 2.6, 1.4, 1), (3.4, 2.9, 1.4, 2), (-.6, 6.4, 1.5, 3), (-5.4, 6, 1.6, 5), (5.8, 6, 1.6, 6), (2.6, 7.4, 1.5, 7)):
        appletree((x, y, 0), r, 2.0, sd, sd % 2 == 1)
    nearchurch((1.2, 24, 0), 1.5, .1)
    hills()
    clouds(2)
    flowers(((-2.5, -1.4, .2, 1.4, 34, 'd'), (1.5, 2.7, .2, 1.5, 34, 't'), (-.9, 1.2, 1.4, 2.6, 40, 'p')), 8)
    # the wooden slide for eggs
    wd, w2 = wood('slide', '#d9a45c', '#b07a40', coat=.3), mat('slidep', '#d9665c', .35, coat=.5)
    a, b = np.array([-1.18, -2.05, .86]), np.array([.42, -2.35, .05])
    L_ = float(np.linalg.norm(b - a))
    d = (b - a) / L_
    rz, ry = math.atan2(d[1], d[0]), -math.asin(d[2])
    S_ = empty('slide', tuple((a + b) / 2), (0, ry, rz), 1)
    bars('sl', [((0, 0, 0), (L_, .24, .03))], wd, S_, .006)
    bars('sr', [((0, sd * .125, .04), (L_, .03, .1)) for sd in (-1, 1)], w2, S_, .01)
    for t, x0 in ((.05, 0), (.42, 0)):
        p = a + (b - a) * t
        bars('lg', [((p[0], p[1] + sd * .11, p[2] / 2 - .01), (.05, .035, p[2])) for sd in (-1, 1)], wd, None, .006)
    for i, (t, k) in enumerate(((.3, 0), (.72, 1))):
        p = a + (b - a) * t
        egg((p[0], p[1], p[2] + .075), k, .15, (pi / 2 * 0 + 1.3, .6 + i, rz), None, True)
    for i, (x, y, k) in enumerate(((.72, -2.45, 2), (.95, -2.28, 4), (1.08, -2.55, 6), (.86, -2.68, 3), (1.3, -2.38, 8))):
        egg((x, y, .065), k, .155, (1.35, .7 * i, .9 * i), None, True)
    q = (.3, -.36, 1.08)
    B = boy((-1.3, -1.55, 0), .1, .9, '#cf5a50', BROWN, hands=((-.26, -.12, .88), q), look=(.1, -.25), headrot=(.1, 0, .1), legs='#4a5a74')
    inhand(B, (.3, -.38, 1.0), 5, .15)
    K = girl((1.28, -1.5, 0), -.5, .8, SUN_, CHEST, 'buns', hands=((-.36, -.2, 1.42), (.36, -.2, 1.42)), look=(-.2, -.2), headrot=(.06, 0, -.05))
    # two children give eggs to each other
    q = (.22, -.4, 1.1)
    G_ = girl((-.3, -.75, 0), 1.0, .84, PINK, FAIR, 'bob', eye='#4a7a9a', hands=((-.24, -.1, .9), q), look=(.1, 0))
    bow(headof(G_), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    inhand(G_, q, 1, .15, True)
    q = (-.22, -.4, 1.1)
    C_ = boy((.52, -.75, 0), -1.0, .88, MINT, RUST, hands=(q, (.24, -.1, .9)), look=(-.1, 0))
    inhand(C_, q, 0, .15, True)


def porch(loc):
    """Steps, two carved posts and a small roof before the door of the cottage."""
    E = empty('prch', loc)
    wh, bl, wd = mat('carvew', '#fbf7ee', .5, coat=.2), mat('carveb', '#3f7aa8', .45, coat=.3), wood('stepw', '#d9a45c', '#b07a40', coat=.2)
    bars('dr', [((0, .78, 1.42), (1.0, .06, 2.05))], wood('doorw', '#b9763c', '#8a5228', coat=.4), E)
    bars('dp', [((sd * .24, .74, 1.0 + .95 * k), (.34, .03, .75)) for sd in (-1, 1) for k in (0, 1)], wood('doorw2', '#cf9050', '#a8703a', coat=.4), E, .01)
    bars('df', [((-.57, .76, 1.42), (.14, .1, 2.2)), ((.57, .76, 1.42), (.14, .1, 2.2)), ((0, .76, 2.53), (1.32, .12, .16))], bl, E, .01)
    sphere('kn', .035, (.36, .7, 1.4), goldm(), seg=16, parent=E)
    for i in range(3):
        box('st', (1.9, .34, .14), (0, -.72 + .3 * i, .06 + .14 * i), wd, .012, parent=E)
    box('fl', (1.9, .95, .12), (0, .38, .34), wd, .012, parent=E)
    for sd in (-1, 1):
        lathe('ps', [(.07, .4), (.07, .7), (.045, .76), (.06, .9), (.085, 1.2), (.06, 1.5), (.045, 1.7), (.07, 1.76), (.07, 2.75)], (sd * .9, -.02, 0), wh, 24, parent=E)
        box('rl', (.06, .8, .07), (sd * .9, .4, 1.15), bl, .01, parent=E)
        for k in range(4):
            box('rb', (.035, .05, .75), (sd * .9, .14 + .17 * k, .77), wh, .008, parent=E)
    rf = mat('roofg', '#5f8a6a', .5, bump=.3, bscale=6, kind='wave')
    for sd in (-1, 1):
        add('rf', [(0, -.4, 3.42), (sd * 1.25, -.4, 2.72), (sd * 1.25, .9, 2.72), (0, .9, 3.42)], [(0, 1, 2, 3)], rf, parent=E).modifiers.new('s', 'SOLIDIFY').thickness = .05
        for k in range(9):
            t = (k + .5) / 9
            box('lc', (.1, .03, .17), (sd * 1.25 * t, -.43, 3.3 - .7 * t), wh, .01, parent=E)
    add('gb', [(-1.1, -.33, 2.78), (1.1, -.33, 2.78), (0, -.33, 3.38)], [(0, 1, 2)], bl, parent=E)
    sphere('sun', .13, (0, -.35, 2.98), mat('carvey', '#f2c244', .4, coat=.4), (1, .3, 1), seg=24, parent=E)
    for k in range(7):
        a = pi * k / 6
        box('ry', (.13, .02, .03), (.22 * math.cos(a), -.35, 2.98 + .2 * math.sin(a)), mat('carvey', '#f2c244', .4, coat=.4), .006, (0, -a, 0), E)
    return E


def s11():
    """Many families visit their relatives and friends."""
    field(-10, 70, 72000, 7, 3.2, way=[(-.9, -10, 1.2), (-.5, -3.5, 1.2), (.35, -1.0, 1.1), (.6, 1.2, 1.25)], w=1.6)
    cottage((.7, 2.9, 0))
    porch((.62, 1.78, 0))
    for x, y, r, sd in ((-3.2, 1.9, 1.35, 3), (4.4, 1.6, 1.3, 4)):
        appletree((x, y, 0), r, 1.9, sd, sd == 3, 8600)
    flowers(((-2.4, -.8, .9, 1.9, 44, 't'), (1.8, 3.0, .6, 1.7, 40, 'd')), 6)
    # the old people at the door
    G_ = granny((.34, 1.55, .4), -.2, .95, PLUM, ker=(CREAM, '#8f62ad'), smile=1.1, hands=((-.46, -.26, 1.16), (.44, -.26, 1.16)), look=(-.15, -.15), headrot=(.08, 0, -.1))
    V = grandpa((1.0, 1.72, .4), -.3, 1.02, '#5f7f9a', hands=((-.22, -.3, .98), (.36, -.16, 1.4)), look=(-.2, -.15), headrot=(.08, 0, -.1))
    # the guests
    p = (-.44, -.12, .8)
    F_ = man((-1.12, -.62, 0), 1.05, 1.05, '#5f8fb8', hands=((-.28, -.08, .84), (.34, -.3, 1.34)), look=(.15, .1))
    M = lady((-.52, -1.2, 0), .8, .98, CORAL, hands=(p, (.2, -.32, 1.0)), grips=((0, 1, 0), (0, 0, 1)), look=(.2, .12), skin=2)
    carry(M, p, 1.0, 3)
    q = (-.14, -.36, 1.06)
    K = girl((.28, -1.35, 0), .95, .78, SUN_, CHEST, 'buns', hands=(q, (.16, -.36, 1.06)), look=(.2, .15), headrot=(-.08, 0, .1))
    for i in range(7):
        a = 2.4 * i
        inst(tulip(('#d8443f', '#f2c244', '#ec92ab')[i % 3]), (.02 + .05 * math.cos(a), -.4 + .05 * math.sin(a), .98), (.3 * math.sin(a), .3 * math.cos(a), i), 1.0, K)
    B = boy((.98, -1.35, 0), .35, .84, MINT, RUST, hands=((-.18, -.36, 1.06), (.2, -.34, 1.08)), look=(-.1, .1), headrot=(-.02, 0, .25))
    inhand(B, (.2, -.34, 1.08), 0, .15)
    kulich((-.18, -.4, 1.1), .6, 8, True, False, B)


# ---------- paragraph 4 ----------
def s12():
    """The way people get together and celebrate Easter makes it a very special time."""
    field(-9, 70, 80000, 6, 4.5, .08, way=[(0, -10, 2.4), (0, 0, 2.4), (.1, 8, 2.0), (.35, 21, 1.6)], w=1.5)
    nearchurch((.35, 24, 0), 1.5, 0)
    hills()
    for i, (x, y, r) in enumerate(((-3.7, 3.4, 1.5), (3.9, 3.7, 1.5), (-4.6, 7.5, 1.6), (4.9, 7.8, 1.6), (-3.2, -.3, 1.2), (3.3, .0, 1.2))):
        if i < 4:
            appletree((x, y, 0), r, 2.2, i + 1, i % 2 == 0, 7000)
    for i, (x, y) in enumerate(((-7, 13), (7.6, 13))):
        birch((x, y, 0), 8, i + 1, 1.4, 4200)
    clouds()
    Z = .84
    tablecloth(-.46, .46, -3.5, 4.4, Z, '#fdf8ee', CORAL, .5)
    rg = np.random.default_rng(6)
    for i in range(8):
        y = -3.1 + .92 * i
        kulich((-.19 + .02 * (i % 2), y, Z), 1.0 - .03 * i + .06 * (i % 2), i + 1, True, True, None, .1)
        if i % 2 == 0:
            fullbasket((.22, y + .08, Z), .82, .4 * i, None, i + 2, 7, 0, i < 2, False)
        else:
            kulich((.21, y + .05, Z), .84, i + 9, True, True, None, -.15)
        for j in range(3 if i < 5 else 0):
            egg((-.02 + .17 * j, y - .34 + .05 * (j % 2), Z + .048), (0, 3, 1, 5, 2, 6, 4)[(i * 3 + j) % 7], .125, (pi / 2 - .1, j, j * .8), None, i < 2)
    q = (.24, -.36, 1.12)
    K = girl((-.92, -2.35, 0), .8, .8, SUN_, RUST, 'buns', hands=((-.2, -.3, 1.0), q), look=(.1, -.1))
    inhand(K, q, 1, .15, True)
    M = lady((-1.18, -1.45, 0), .8, 1.0, CORAL, hands=((-.2, -.34, 1.0), (.2, -.36, 1.02)), look=(.2, 0), skin=2)
    V = grandpa((-1.12, -.35, 0), .75, 1.04, '#5f7f9a', hands=((-.24, -.2, .9), (.3, -.36, 1.1)), look=(.2, 0))
    W_ = lady((-1.1, .95, 0), .85, 1.0, MINT, None, DARK, 'bob', hands=((-.2, -.34, 1.0), (.2, -.36, 1.02)), look=(.2, 0))
    M2 = man((-1.1, 2.2, 0), .8, 1.07, '#a8707a', DARK, hands=((-.26, -.1, .84), (.26, -.3, 1.0)))
    q = (-.24, -.36, 1.12)
    B = boy((.94, -2.3, 0), -.8, .88, SKY_, BROWN, hands=(q, (.2, -.3, 1.0)), look=(-.1, -.1))
    inhand(B, q, 0, .15, True)
    G_ = granny((1.16, -1.35, 0), -.8, .96, PLUM, ker=(CREAM, '#d9665c'), hands=((-.2, -.36, 1.02), (.2, -.34, 1.0)), look=(-.2, 0))
    F_ = man((1.14, -.25, 0), -.8, 1.06, '#6f9a6a', hands=((-.3, -.36, 1.1), (.24, -.2, .9)), look=(-.2, 0))
    L_ = lady((1.1, 1.05, 0), -.85, 1.0, '#d9a24c', None, FAIR, 'long', hands=((-.2, -.36, 1.02), (.2, -.34, 1.0)), look=(-.2, 0))
    V2 = man((1.1, 2.3, 0), -.8, 1.05, '#5f6f9a', CHEST, hands=((-.26, -.3, 1.0), (.26, -.1, .84)))


def s13():
    """It is a warm and happy holiday."""
    field(-8, 70, 62000, 5, 3.6, .08)
    bark = mat('bark2', '#6a5444', .85, bump=.4, bscale=18, var=.4)
    appletree((1.25, 1.1, 0), 1.9, 2.75, 4, True, 15000)
    hills()
    for x, y, r, sd in ((-4.9, 4.4, 1.5, 1), (4.6, 5, 1.6, 2), (-.4, 8.5, 1.7, 3), (-6.5, 7, 1.7, 5)):
        appletree((x, y, 0), r, 2.0, sd, sd % 2 == 1)
    nearchurch((-6.2, 28, 0), 1.35, .1)
    bench((.05, .25, 0), 0, 2.1)
    flowers(((-2.4, -1.1, .4, 1.5, 34, 'd'), (1.2, 2.3, .2, 1.0, 26, 't'), (-1.6, -1.0, -.9, -.2, 12, 't'), (1.15, 1.7, -.9, -.2, 12, 'd')), 4)
    G_ = folk((.05, .14, 0), 0, 1.0, top=PLUM, hair='bun', haircol=GREY, old=1, smile=1.2, calm=True, lady=True, hs=.36, legs='#b99a86', hem=.06, pelvis=(0, 0, .67), feet=((-.13, -.46, 0), (.13, -.46, 0)), hands=((-.47, -.14, .98), (.47, -.14, .98)), elbows=((-.8, .6, -.2), (.8, .6, -.2)), headrot=(.05, 0, -.12), look=(-.15, -.1))
    lap(G_, (.09, 0, .68), (.12, -.36, .6), (.13, -.44, .2), '#54507a', '#b9a0cc')
    sit = dict(pelvis=(0, 0, .8), feet=((-.1, -.52, .26), (.1, -.52, .26)), legs_on=True)
    q = (.1, -.36, 1.08)
    K = folk((-.56, .1, 0), .26, .84, top=PINK, hair='bob', haircol=FAIR, hs=.46, slim=.5, eye='#4a7a9a', skin=2, legs='#e9dff0', shoe='#b4464e', hem=.1, hands=((-.12, -.36, 1.06), q), headrot=(0, .16, .1), look=(.1, .05), **sit)
    lap(K, (.08, 0, .8), (.11, -.34, .72), (.12, -.46, .5), PINK, CREAM, (.16, .125, .15))
    bow(headof(K), (-.24, -.08, .62), .3, rot=(.1, -.3, -.2))
    egg((0, -.42, 1.16), 1, .18, (.1, .1, 0), K, True)
    B = folk((.68, .1, 0), -.26, .88, top=SUN_, hair='short', haircol=RUST, hs=.44, legs=NAVY, collar_=CREAM, hem=.08, hands=((-.1, -.36, 1.06), (.12, -.36, 1.08)), headrot=(0, -.16, -.1), look=(-.1, .05), **sit)
    egg((.0, -.42, 1.16), 0, .18, (.1, -.1, 0), B, True)
    fullbasket((.06, -.62, 0), 1.15, .2, None, 4, 8, 1, True)
    rg = np.random.default_rng(3)
    P = np.stack([rg.uniform(-2, 2.2, 90), rg.uniform(-1.4, 1.5, 90), rg.uniform(.1, 3.2, 90)], 1)
    leaves('petl', P, rg.normal(size=(90, 3)), .05, leafmat(), 3, ratio=1.1, cols=['#ffffff', '#fdeaee', '#f9d3dc'])
    P = np.stack([rg.uniform(-2, 2.2, 260), rg.uniform(-1.9, 1.5, 260), np.full(260, .085)], 1)
    leaves('petg', P, rg.normal(0, .3, (260, 3)) + [0, 0, 1], .05, leafmat(), 4, ratio=1.1, cols=['#ffffff', '#fdeaee', '#f9d3dc'])


def cover():
    """A table in a garden in blossom, the white church behind."""
    field(-9, 80, 50000, 9, 6, .1)
    nearchurch((4.1, 31, 0), 1.5, -.06)
    hills(0, 60)
    for i, (x, y, r, h_) in enumerate(((-5.0, 5.4, 1.5, 1.7), (1.3, 10.5, 1.4, 1.7), (5.6, 3.9, 1.7, 2.1), (-7.4, 9.5, 1.6, 1.8), (8.2, 7.5, 1.8, 2.1), (-2.2, 15, 1.5, 1.7), (-10.5, 14, 1.6, 1.8))):
        appletree((x, y, 0), r, h_, i + 1, i % 2 == 0, 9000 if i in (0, 2) else 6000)
    for i, (x, y) in enumerate(((-9.5, 22), (-14.5, 21), (9.5, 16), (11.5, 20))):
        birch((x, y, 0), 8.4, i + 1, 1.45, 4600)
    clouds(1, 60)
    flowers(((-3.6, -.6, -.6, 1.4, 90, 'd'), (-4.2, -1.4, 1.5, 3.4, 90, 't'), (-.4, 1.6, 1.6, 3.2, 60, 'p'), (2.9, 4.6, .6, 2.4, 60, 't')), 4)
    for i, (x, y, z, k) in enumerate(((3.45, 2, 3.45, .9), (2.75, 5, 4.5, .5))):
        dove((x, y, z), (.1, .2 * (-1) ** i, (1.0, -1.1)[i]), 1.0, k)
    Z = .86
    tablecloth(.12, 3.4, -1.75, -.62, Z, '#fdf8ee', CORAL, .55)
    kulich((1.5, -1.1, Z), 1.55, 4, True, True)
    kulich((1.98, -1.36, Z), .84, 6, True, False)
    kulich((1.03, -1.2, Z), .9, 8, True, False)
    plateof((1.5, -1.62, Z), .2, 7, 2, .13, True)
    b = basket((.52, -1.36, Z), .95, .2, .13, .3, None, False)
    pile((.52, -1.36, Z + .11), .135, 9, .12, 3, None, True)
    vase((2.56, -1.25, Z), 1.0, '#4f86b8')
    willow((2.56, -1.25, Z + .24), 15, .9, 2, None, .34, .055)
    for i, (x, y, k) in enumerate(((1.02, -1.64, 1), (1.18, -1.52, 2), (1.93, -1.62, 4), (2.1, -1.66, 3), (2.3, -1.52, 0))):
        egg((x, y, Z + .05), k, .13, (pi / 2 - .12, .6 * i, .8 * i), None, True)
    for i, c in enumerate((RED, YEL, BLUE)):
        paintjar((.3 + .12 * i, -1.6 - .05 * (i % 2), Z), c, 1.15)
    q, q2 = (-.13, -.4, 1.12), (.17, -.42, 1.16)
    K = girl((.72, -.4, 0), .14, 1.0, PINK, FAIR, 'bob', eye='#4a7a9a', hands=(q, q2), grips=((0, 0, 1), (.5, .2, 1)), look=(-.05, -.15), headrot=(.06, 0, 0))
    bow(headof(K), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    egg((-.13, -.42, 1.23), 1, .2, (.15, .1, 0), K, True)
    brush((-.03, -.49, 1.25), (-.35, 1.15, .1), YEL, 1.15, K)
    q = (-.26, -.34, 1.3)
    B = boy((2.2, -.4, 0), -.18, 1.04, SUN_, RUST, hands=(q, (.22, -.36, 1.02)), look=(-.05, -.02))
    inhand(B, q, 0, .17, True)


DAWN = dict(w=[(-1, '#a88f76'), (-.02, '#ffdcae'), (.3, '#f6dcc6'), (1, '#a9bfe6')], ws=.7, sun=((-.75, .5, -.42), 3.2, '#ffd09a', 4))
GARDEN = dict(w=[(-1, '#a89f86'), (-.02, '#fff1d6'), (.25, '#e6eef2'), (1, '#a3c8ea')], ws=.7, sun=((.5, .8, -.66), 3.3, '#ffeccc', 3))
IN = (((0, 4.9, 5.2), (0, 7, .2), 3.4, 900, '#fff4e0'), ((-2.8, -3.4, 3.1), (0, .3, 1.1), 2.2, 170, '#ffeed8'), ((2.8, -2.6, 2.8), (0, .3, 1.1), 1.8, 90, '#ffdcb4'))
VIEW = {
    # light, camera, aim, lens, exposure, area lights
    's1': (GARDEN, (0, -8.6, 1.5), (0, -4.95, 0, .05), 32, .1, (FILL,)),
    's2': (GARDEN, (0, -6.1, 1.5), (0, -1.9, 0, .06), 35, .1, (FILL,)),
    's3': (DAWN, (0, -5.0, 1.75), (0, -1.5, 0, .05), 34, .1, (((-2.6, -4.6, 3.6), (0, -.6, 1.8), 2.4, 170, '#ffe2c0'),)),
    's4': (GARDEN, (0, -6.7, 1.6), (0, -2.2, 0, .04), 35, .1, (FILL,)),
    's5': (ROOM, (.0, -3.7, 1.95), (.0, -.62, .42, .0), 36, 0, IN),
    's6': (ROOM, (.02, -3.2, 2.35), (.02, -.6, .66, .0), 39, 0, IN),
    's7': (NIGHT, (.05, -6.4, 1.55), (.05, -2.6, 0, .04), 36, .35, (((-3.4, -5.4, 4.2), (0, -2, 1.0), 2.4, 60, '#ffb98a'), ((4.0, -3.6, 4.0), (.2, -1.2, 1), 2.0, 70, '#9fb4ff'))),
    's8': (ROOM, (.0, -3.9, 2.45), (.0, -.62, .6, .01), 37, 0, IN),
    's9': (ROOM, (.0, -2.75, 1.95), (.0, -.75, .78, .01), 42, 0, IN),
    's10': (GARDEN, (0, -6.4, 1.75), (0, -2.75, 0, .05), 35, .1, (FILL,)),
    's11': (GARDEN, (0, -5.7, 1.65), (.0, -1.55, 0, .05), 33, .1, (FILL,)),
    's12': (GARDEN, (0, -6.3, 1.95), (0, -3.2, .25, .02), 35, .1, (FILL,)),
    's13': (WARM, (.05, -4.3, 1.45), (.05, -.8, 0, .04), 38, .1, (((-2.6, -3.8, 3.2), (0, 0, 1.0), 2.0, 130, '#ffedd6'),)),
    'cover': (GARDEN, (.35, -5.6, 1.62), (.35, -1.75, .45, .03), 32, .1, (((-2, -5.6, 4.4), (1.4, -1, 1), 2.6, 230, '#fff1de'),)),
}

if __name__ == '__main__':
    k, out, w, h, spp = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6])
    t = time.time()
    reset(3)
    L, cam, aim, lens, ex, areas = VIEW[k]
    globals()[k]()
    world(L['w'], L['ws'])
    sun(*L['sun'])
    for a in areas:
        area(*a)
    x, y, z, f = aim                                                         # (x, y, z, share of the height from the bottom)
    half = 18 / lens * (h / max(w, h))
    pitch = math.atan2(z - cam[2], y - cam[1]) + math.atan((1 - 2 * f) * half)
    camera(cam, (x, 0, cam[2] - cam[1] * math.tan(pitch)), lens, focus=(x, y + .6, 1.1), fstop=7)
    setup(w, h, spp, ex)
    crop()
    print('build', round(time.time() - t), 'objects', len(bpy.data.objects), flush=True)
    render(out, alpha=True)
    print('all', round(time.time() - t))
