"""Sixteen pictures for the sixteen sentences of "Victory Day in Russia", the cover and the picture on the television.
    python scenes.py <s1..s16|cover|tv> <out.png> <w> <h> <samples>      env: DET (detail, 1 = final), CROP=x0,x1,y0,y1"""
import time
from town import *

ALONG = ((.0, .05, 1), (.0, .05, 1))


def soil(x0=-60, x1=60, y0=-3, y1=70, z=-.02):
    add('soil0', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], mat('soil', '#5a7a36', .9, var=.5, vscale=2, color2='#7f9c48'))


def street(y=9, flags=True, seed=1):
    """Houses on both sides and the far tower."""
    facade((-8.4, y, 0), 7.2, 3, 6, '#ecd09a', .1, seed)
    facade((8.6, y - .6, 0), 7.2, 3, 6, '#c3d6c6', -.1, seed + 1)
    facade((-1.0, y + 9, 0), 8.0, 3, 7, '#e9b9a4', 0, seed + 2)
    for x, yy, s_ in ((-4.1, y + 1.5, 1), (4.2, y + 1.2, 2)):
        roundtree((x, yy, 0), 1.35, 2.5, s_)
    if flags:
        for i, x in enumerate((-10.6, -7.9, -5.4)):
            flag((x, y - .25 + .1 * i, 1.9), 1.15, .75, TRI if i % 2 == 0 else ('#b8232a',), 1.7, 0, .5, None, i, star_=i % 2 == 1)
        for i, x in enumerate((5.6, 8.2, 10.8)):
            flag((x, y - .7 - .1 * i, 1.9), 1.15, .75, TRI if i % 2 == 1 else ('#b8232a',), 1.7, 0, .5, None, i + 3, star_=i % 2 == 0)


def kremlin(x=0, y=24, s=1.0):
    E = empty('kr', (x, y, 0), (0, 0, 0), s)
    n0 = set(bpy.data.objects)
    tower((-4.2, 0, 0), 1.0)
    wallr(-2.6, 15, .3)
    wallr(-16, -5.8, .3)
    church((4.6, 5, 1.2), 1.0, .12)
    tower((12.5, .4, 0), .62, 0, False)
    for i, xx in enumerate((-9, -7.3, -1.3, .6, 2.3, 7.0, 8.8, 10.3)):
        roundtree((xx, -1.6 - .3 * (i % 2), 0), 1.05 + .12 * (i % 3), 1.5, 20 + i, n=3600, blossom=['#fdf3f0', '#f8dfe2', '#fffaf5'] if i % 3 == 1 else None)
    for o in bpy.data.objects:
        if o not in n0 and o.parent is None and o is not E:
            o.parent = E


def balus(x0, x1, y, z=0.0, h=.95):
    """A stone balustrade."""
    g = mat('stonew', '#e4dccd', .6, bump=.1, bscale=30)
    box('bb', (x1 - x0, .34, .14), ((x0 + x1) / 2, y, z + .07), g, .015)
    box('bt', (x1 - x0, .36, .12), ((x0 + x1) / 2, y, z + h), g, .02)
    src = lathe('bal', [(.085, .14), (.085, .2), (.05, .24), (.092, .4), (.085, .5), (.045, .68), (.06, .74), (.085, .78), (.085, h - .06)], (0, 0, -70), g, 20)
    n = int((x1 - x0) / .27)
    for i in range(n):
        x = x0 + (i + .5) * (x1 - x0) / n
        if i % 9 == 4:
            box('pier', (.34, .4, h + .1), (x, y, z + (h + .1) / 2), g, .02)
            sphere('pb', .15, (x, y, z + h + .25), g, seg=24)
        else:
            inst(src, (x, y, z))


def clouds(k=1, y=46):
    for i, (x, z, s, sd) in enumerate([((-15, 24, 4.2, 1), (12, 29, 4.8, 4), (1, 34, 3.2, 7)), ((-13, 27, 4.4, 9), (13, 22, 3.6, 3))][k - 1]):
        puff((x, y, z), s, sd)


def hold(E, p, kind, **k):
    """Something in the fist: p = the place of the hand."""
    if kind == 'carn':
        return bouquet(E, p, k.pop('rot', (.2, 0, 0)), **k)
    if kind == 'flag':
        return smallflag(E, (p[0], p[1], p[2] - .16), k.pop('rot', (.1, -.1, 0) if p[0] > 0 else (-.1, -.1, pi)), **k)


def balloons(p, cols=('#c42f2e', '#f3c24a', '#f5f2ea', '#4f86bf'), s=.19, up=1.0, seed=1, parent=None):
    rg = np.random.default_rng(seed)
    for i, c in enumerate(cols):
        a = 2.4 * i
        q = s * 1.15 * math.sqrt(i)
        balloon((p[0] + q * math.cos(a), p[1] + .5 * q * math.sin(a), p[2] + up + .3 * s * math.sin(a * 2) + .6 * s * (i % 2)), s, c, to=p, parent=parent)


# ---------- paragraph 1 ----------
def s1():
    """Victory Day is a very important holiday in Russia."""
    square(-14, 14, -8, 3.4)
    balus(-13, 13, 3.3)
    river(3.4, 21, z=-1.2)
    box('bank', (80, .6, 1.2), (0, 21.2, -.6), mat('stonew', '#e4dccd', .6, bump=.1, bscale=30), 0)
    soil(y0=21.4)
    kremlin(.9, 25, 1.0)
    clouds()
    for i, (x, y) in enumerate(((-3.0, 2.2), (-2.05, 2.5), (2.9, 2.3))):
        flag((x, y, 0), 1.75, 1.15, TRI, (5.0, 5.5, 5.2)[i], 0, 0, None, i, r=.035)
    flowerbed(-4.6, 4.6, 1.0, 1.9, 260, ['#f5f0e2', '#c8262e', '#f0c24a', '#c8262e', '#f5f0e2'], 4)
    K = folk((-.78, -4.7, 0), .2, .82, top='#fbf7ee', hair='bob', haircol=FAIR, skirt=('#c23a3c', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#c23a3c', hs=.46, slim=.5, eye='#4a7a9a', skin=2,
             hands=((-.4, -.16, 1.3), (.2, -.2, .86)), grips=((0, 0, 1), (0, 0, 1)))
    bow(headof(K), (.24, -.08, .62), .3, rot=(.1, .3, .2))
    hold(K, (-.4, -.16, 1.3), 'flag', s=1.5)
    B = folk((.72, -4.6, 0), -.18, .9, top='#4f86bf', hair='short', haircol=BROWN, legs='#3a4358', hs=.44, collar_='#fbf7ee', btn=3, hands=((-.2, -.26, .98), (.36, -.2, 1.2)))
    balloons((.36, -.2, 1.2), ('#f5f2ea', '#2f59a6', '#c42f2e'), .24, 1.15, parent=B)


def s2():
    """People celebrate it on the 9th of May."""
    square(-12, 12, -8, 2.6)
    soil(y0=2.6)
    grass(-9, 9, 2.6, 7, 26000, .12)
    hedge(-8, 8, 2.9, .8, .6)
    for x, y, sd, c in ((-3.4, 3.9, 1, 'l'), (3.5, 3.9, 2, 'w'), (-5.6, 4.6, 3, 'w'), (5.9, 4.8, 4, 'l'), (-1.3, 4.7, 5, 'p'), (1.6, 4.8, 6, 'l')):
        lilac((x, y, 0), (1.35, .95, 1.25), 1.9, 170, sd, c, 1.25)
    for x, y, sd in ((-4.6, 7.4, 1), (-1.7, 8.6, 2), (1.9, 8.2, 3), (4.7, 7.2, 4)):
        birch((x, y, 0), 7.6, sd, 1.35, 5200)
    clouds(2)
    rd, wh = mat('sign', '#bf2a2c', .22, coat=.9), mat('signw', '#fbf6ea', .4, coat=.4)
    for s_, x, z, size in (('9', 0, 2.4, 3.1), ('МАЯ', 0, .78, 1.42)):
        for m_, dp, of, y in ((rd, .16, .0, .35), (wh, .12, .05, .42)):
            t = text('big', s_, size, (x, y, z + .14), m_, (pi / 2, 0, 0), dp, CYR if s_ != '9' else GOLOS)
            t.data.offset = of
            t.data.bevel_depth = .018
            t.data.bevel_resolution = 3
    steps((0, .55, 0), 3.6, 1.5, 1, .2, .2)
    for i, (x0, x1) in enumerate(((-1.8, 1.8),)):
        tulips(x0, x1, -.3, -.05, 44, ('#c8262e', '#f0c24a', '#f5f0e2'), 3, .0, 1.0, False)
    grass(-1.9, 1.9, -.34, .0, 2200, .07)
    M = folk((1.92, -1.75, 0), -.34, .98, top='#f3ead6', trim='#f3ead6', hair='long', haircol=CHEST, lady=True, slim=1, skirt=('#5f8fb8', '#f3ead6'), skirtz=.2, legs='#e9bd9c', shoe='#f3ead6', hands=((-.36, -.2, .86), (.2, -.3, 1.05)), look=(-.2, -.1), skin=2)
    lilacspray(M, (.2, -.3, 1.05), (.25, 0, 0), .8, 4)
    K = folk((1.3, -2.0, 0), -.1, .74, top='#e3a13c', hair='buns', haircol=CHEST, skirt=('#e3a13c', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#c23a3c', hs=.47, slim=.5, hands=((-.28, -.24, 1.16), (.42, -.06, 1.05)))
    balloons((-.28, -.24, 1.16), ('#c42f2e', '#f5f2ea'), .25, .95, parent=K)
    F_ = folk((-1.6, -1.8, 0), .25, 1.05, top='#4d7f62', hair='short', haircol=BROWN, hs=.33, collar_='#f4f1ea', legs='#4a4f5e', btn=4, hands=((-.3, -.1, .8), (.24, -.32, 1.1)), look=(.1, 0))
    bouquet(F_, (.24, -.32, 1.1), (.25, 0, -.1), 5, 1.0)


def s3():
    """It is a special day because it celebrates the victory in World War II."""
    square(-14, 14, -9, 4)
    soil(y0=4)
    z = steps((0, 1.0, 0), 6.4, 4.4, 3, .17, .4)
    statue((0, 1.7, z), 1.12, ped=(1.6, 1.6, 1.75))
    flame((0, -2.35, 0), 1.25)
    for sd in (-1, 1):
        for i in range(2):
            flag((sd * (2.55 + 1.15 * i) - (.0 if sd > 0 else .2), 2.6 + .3 * i, 0), 1.7, 1.25, ('#b8232a',) if i == 0 else TRI, 5.6 - .5 * i, 0, 0, None, i + sd, r=.035, star_=i == 0)
        flowerbed(*((1.5, 4.6) if sd > 0 else (-4.6, -1.5)), -1.7, -1.15, 90, ['#c8262e', '#c8262e', '#f0c24a'], 5 + sd)
        lilac((sd * 5.6, 3.2, 0), (1.5, 1, 1.4), 1.9, 150, 5 + sd, 'l' if sd < 0 else 'w', 1.2)
        birch((sd * 4.5, 7.5, 0), 8, 6 + sd, 1.4, 5200)
    for i, (x, zz, k) in enumerate(((-2.0, 6.0, .9), (3.15, 6.1, .55), (-3.0, 4.5, .35))):
        dove((x, -.6 + .3 * i, zz), (.1, .2 * (-1) ** i, (1.0, -1.1, 2.2, -2.4)[i]), 1.35, k)
    for i in range(7):
        o = inst(carnation(), (-.75 + .25 * i, -1.62 + .05 * (i % 2), .05), (pi / 2 + .05, 0, 0), 1.25)
        o.rotation_euler = (pi / 2 - .06, 0, .12 * (i - 3))
    clouds()


def s4():
    """People all over the country remember the soldiers who fought for peace."""
    square(-14, 14, -9, 5)
    soil(y0=5)
    z = steps((0, 3.2, 0), 7.5, 3.6, 3, .16, .4)
    obelisk((0, 3.9, z), 7.0, 1.5)
    for sd in (-1, 1):
        for i, x in enumerate((3.2, 5.4)):
            birch((sd * x, 6.8 + i, 0), 7.6, 3 * i + sd + 2, 1.35, 5200)
        lilac((sd * 4.4, 4.6, 0), (1.4, 1, 1.3), 1.7, 150, 9 + sd, 'l', 1.2)
    flame((0, -2.2, 0), .9)
    hh = ((-.15, -.3, .98), (.15, -.3, .98))
    gr = ((0, 0, 1), (0, 0, 1))
    A = folk((-1.14, -.55, 0), .18, .96, top='#7d4a6e', hair='bun', haircol=GREY, old=1, smile=.8, calm=True, lady=True, skirt=('#4d3f5c', '#7d4a6e'), skirtz=.2, legs='#b99a86', hands=hh, grips=gr, look=(.05, -.05))
    photo(1, parent=A, loc=(0, -.34, .9), rot=(-.08, 0, 0), s=1.12)
    F_ = folk((.28, .15, 0), -.04, 1.06, top='#3f5874', hair='short', haircol=DARK, smile=.6, calm=True, hs=.33, collar_='#f4f1ea', btn=4, legs='#363a46', hands=hh, grips=gr)
    photo(4, parent=F_, loc=(0, -.34, .9), rot=(-.08, 0, 0), s=1.12)
    M = folk((1.36, -.4, 0), -.22, .97, top='#d9c7a2', hair='long', haircol=FAIR, smile=.7, calm=True, lady=True, slim=1, skirt=('#8c5a4a', '#d9c7a2'), skirtz=.24, legs='#e9bd9c', hands=((-.14, -.3, .95), (.14, -.3, .98)), eye='#5a7a8a', skin=2)
    bouquet(M, (.0, -.34, .98), (.25, 0, -.1), 4, .95)
    G_ = folk((.78, -1.25, 0), -.16, .76, top='#fbf7ee', hair=None, haircol=FAIR, smile=.7, calm=True, skirt=('#35548a', '#35548a'), skirtz=.34, legs='#fbf7ee', shoe='#3a2a2a', hs=.46, slim=.5, hands=hh, grips=gr, eye='#4a7a9a', skin=2)
    sidecap(G_, OLIVE, FAIR)
    pigtails(G_, FAIR)
    photo(3, parent=G_, loc=(0, -.34, .88), rot=(-.08, 0, 0), s=1.05)
    B = folk((-.42, -1.35, 0), .12, .8, top='#fbf7ee', hair='short', haircol=CHEST, smile=.7, calm=True, hs=.45, collar_='#fbf7ee', btn=3, legs='#34405a', hands=((-.2, -.16, .84), (.14, -.32, 1.0)))
    bouquet(B, (.14, -.32, 1.0), (.25, 0, -.1), 2, 1.1, ribbon=False)
    for i in range(9):
        a = -.9 + i * .225
        o = inst(carnation(), (.95 * math.sin(a), -2.2 - .5 * math.cos(a), .06), (0, 0, 0), 1.1)
        o.rotation_euler = (pi / 2 - .06, 0, a * .9)
    clouds(2)


# ---------- paragraph 2 ----------
def ladder(loc, rot, h=2.3, lean=.16):
    E = empty('ladder', loc, (0, 0, rot))
    w = wood('ladw', '#d9a45c', '#a8743a', coat=.2)
    for sd, yy in ((1, -1), (-1, 1)):
        for x in (-.24, .24):
            tube('r', [(x * 1.15, yy * (.05 + lean * h * .62), 0), (x, yy * .05, h)], .032, w, E, res=4)
        if sd > 0:
            for i in range(6):
                t = (i + .8) / 6.6
                box('st', (.5, .12, .03), (0, yy * (.05 + lean * h * .62 * (1 - t)), h * t), w, .006, parent=E)
    return E


def pail(loc, s=1.0, col='#4f86a8', foam=True, parent=None):
    E = empty('pail', loc, (0, 0, .4), s, parent)
    m = mat('pail' + col, col, .3, .2, coat=.6)
    lathe('b', [(.0, 0), (.13, 0), (.14, .01), (.185, .3), (.2, .305), (.2, .32), (.178, .31), (.16, .2), (.13, .02), (0, .02)], (0, 0, 0), m, 48, parent=E, cap=False)
    tube('h', [(.19, 0, .29), (.17, -.12, .2), (0, -.2, .15), (-.17, -.12, .2), (-.19, 0, .29)], .008, mat('steel', '#d5d8de', .18, 1), E, res=3)
    if foam:
        rg = np.random.default_rng(3)
        for i in range(46):
            a, q = rg.uniform(0, 6.28), .165 * math.sqrt(rg.uniform(0, 1))
            sphere('fo', rg.uniform(.018, .05), (q * math.cos(a), q * math.sin(a), .29 + .05 * rg.uniform(0, 1) * (1 - q / .17)), mat('foam', '#fbfdff', .15, coat=.8, sss=.3), seg=14, parent=E)
    return E


def s5():
    """Before the holiday, people clean and decorate streets and monuments."""
    square(-14, 14, -9, 9)
    soil(y0=9)
    street(9.5, False)
    clouds(2)
    garland((-6.5, 8.2, 5.2), (1.9, 1.0, 3.55), .7, 20, s=.42)
    garland((1.95, 1.0, 3.5), (7.5, 7.5, 5.0), .6, 16, s=.42, seed=4)
    garland((-6.3, 8.6, 3.9), (6.3, 8.2, 3.9), .7, 24, s=.42, seed=7)
    statue((-1.75, 2.0, 0), .98, .12, True, (1.5, 1.5, 1.55))
    lamp((1.95, 1.2, 0), 3.3, 1.1)
    # the man on the ladder ties the garland to the lamp
    ladder((1.45, .55, 0), .75, 2.0)
    A = folk((1.34, .42, 1.16), .55 + pi * .0, 1.0, top='#4f7fa8', hair='short', haircol=BROWN, hs=.33, legs='#4a4f5e', hands=((-.22, -.32, 1.28), (.36, -.1, 1.62)), elbows=((-1, .2, -.5), (1, .1, -.3)), grips=((1, 0, 0), (0, 0, 1)),
             feet=((-.12, -.06, 0), (.12, .02, 0)), look=(.3, .25), headrot=(-.14, 0, .25), collar_='#f4f1ea', btn=4)
    # she sweeps
    W = folk((.15, -1.35, 0), .3, .98, top='#c9605c', hair=None, haircol=CHEST, lady=True, slim=1, skirt=('#4f6a86', '#c9605c'), skirtz=.24, legs='#e9bd9c', hands=((-.42, -.36, .84), (-.385, -.36, 1.14)), grips=((.1, 0, 1), (.1, 0, 1)), elbows=((-1, .3, -.3), (.6, -.5, -.5)), look=(0, -.1))
    kerchief(W, '#f3c24a')
    n0 = set(bpy.data.objects)
    D.broom((0, 0, 0), (0, 0, 0), 1)
    b = [o for o in bpy.data.objects if o not in n0 and o.parent is None][0]
    b.parent = W
    b.location = (-.5, -.37, -.06)
    b.rotation_euler = (-.02, .1, .3)
    b.scale = (.98,) * 3
    # the boy washes the monument
    B = folk((-1.9, -.35, 0), pi - .55, .84, top='#e3a13c', hair='short', haircol=RUST, hs=.45, legs='#3f5f7a', hands=((-.26, -.38, 1.1), (.2, -.2, .8)), headrot=(0, 0, .95), look=(.3, 0))
    sp = box('sponge', (.16, .08, .11), (-.26, -.45, 1.12), mat('sponge', '#f6d65a', .9, bump=.9, bscale=60, sss=.3), .02, parent=B)
    pail((-2.62, -.85, 0), 1.15)
    rg = np.random.default_rng(8)
    for i in range(70):
        x, z_ = rg.normal(-2.1, .16), rg.normal(.86, .1)
        sphere('bub', rg.uniform(.01, .034), (x, 1.0 + rg.uniform(0, .03), z_), mat('foam', '#fbfdff', .15, coat=.8, sss=.3), seg=12)
    G_ = folk((-.72, -.55, 0), .15, .74, top='#d9838c', hair='buns', haircol=CHEST, skirt=('#d9838c', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#c23a3c', hs=.47, slim=.5, hands=((-.18, -.3, .9), (.18, -.3, .9)))
    lathe('pot', [(0, 0), (.1, 0), (.14, .19), (.155, .19), (.155, .225), (.13, .225), (.12, .2), (0, .2)], (0, -.38, .78), mat('terra', '#c8734a', .7, bump=.1, bscale=30), 40, parent=G_, cap=False)
    for i in range(7):
        a = 2.4 * i
        q = .05 * math.sqrt(i)
        o = inst(tulip(('#c8262e', '#f0c24a')[i % 2]), (q * math.cos(a), -.38 + q * math.sin(a), .96), (0, 0, a), .78, G_)
    rg = np.random.default_rng(5)
    n = 40
    leaves('dry', np.stack([rg.normal(-.45, .28, n), rg.normal(-2.0, .16, n), np.full(n, .02)], 1), rg.normal(0, .3, (n, 3)) + [0, 0, 1], .1, leafmat(), 3, cols=['#c98a3a', '#a8642c', '#d9ab4c'])


def bucketof(loc, src, n, h=.34, s=1.0, r=.15, seed=1, col='#dfe3e4', up=.44, spread=.3, size=1.0):
    """A zinc bucket full of flowers."""
    E = empty('bk', loc, (0, 0, 0), s)
    m = mat('zinc' + col, col, .32, .55, bump=.05, bscale=20)
    lathe('b', [(0, 0), (r * .8, 0), (r, h), (r * 1.06, h), (r * 1.06, h + .012), (r * .96, h), (r * .78, .02), (0, .02)], (0, 0, 0), m, 44, parent=E, cap=False)
    lathe('hp', [(r * .9, h * .45), (r * .925, h * .47), (r * .91, h * .5)], (0, 0, 0), m, 44, parent=E, cap=False)
    rg = np.random.default_rng(seed)
    for i in range(n):
        a = 2.4 * i
        q = math.sqrt((i + .2) / n)
        d = Vector((spread * q * math.cos(a), spread * q * math.sin(a), 1)).normalized()
        p = Vector((r * .7 * q * math.cos(a), r * .7 * q * math.sin(a), h)) + d * up * (1 - .22 * q * q + rg.uniform(-.05, .05))
        o = inst(src[i % len(src)], tuple(p), (0, 0, 0), size, E)
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = d.to_track_quat('Z', 'Y') @ Euler((0, 0, a)).to_quaternion()
    return E


def postcard(loc, rot, s=1.0, k=0, parent=None):
    """A greeting card: flowers, a star, the date."""
    C_ = empty('card', loc, rot, s, parent)
    bg = ('#f6efdc', '#b8232a', '#dfeaf2', '#f3d489')[k % 4]
    box('c', (.3, .008, .21), (0, 0, 0), mat('cardw', '#fdfaf2', .5), .002, parent=C_)
    add('cf', [(-.14, -.0055, -.095), (.14, -.0055, -.095), (.14, -.0055, .095), (-.14, -.0055, .095)], [(0, 1, 2, 3)], mat('cardb' + bg, bg, .5), parent=C_)
    ink = goldm() if k % 4 == 1 else mat('cardr', '#b8232a', .4)
    t = text('d', '9', .17, (.065, -.008, .012), ink, (pi / 2, 0, 0), .002, GOLOS, parent=C_)
    t = text('d', 'МАЯ', .055, (.068, -.008, -.066), ink, (pi / 2, 0, 0), .002, CYR, parent=C_)
    if k % 2:
        star(.055, .01, goldm(), (-.07, -.008, .01), (0, 0, 0), C_)
    else:
        for i in range(3):
            a = -.4 + .4 * i
            c = (-.07 + .045 * math.sin(a) * 2, -.01, .035 - .02 * abs(i - 1))
            o = inst(carnation(), c, (pi / 2 * .0, a, 0), .62, C_)
            o.scale = (.6, .1, .2)
            lathe('cc', [(0, .002), (.026, .002), (.022, .006), (0, .008)], c, mat('carn#c01f2a', '#c01f2a', .6), 20, (pi / 2, 0, 0), parent=C_, wob=lambda q, t: 1 + .18 * math.sin(q * 9))
    return C_


def s6():
    """They buy flowers and cards."""
    square(-14, 14, -9, 9)
    soil(y0=9)
    street(9, True)
    clouds(2)
    wd = wood('kioskw', '#f2e6cf', '#dcc7a0', coat=.2)
    gw = mat('kioskg', '#4a8768', .7)
    K = empty('kiosk', (.15, 1.3, 0))
    bars('fr', [((x, 0, 1.45), (.13, .13, 2.9)) for x in (-1.95, 1.95)] + [((x, 1.5, 1.45), (.13, .13, 2.9)) for x in (-1.95, 1.95)] + [((0, 0, 2.86), (4.05, .16, .16)), ((0, 1.5, 1.45), (4.0, .06, 2.9))], gw, K, .012)
    box('cnt', (3.9, .62, .09), (0, -.12, .98), wood('counter', '#b9763c', '#8a5228', coat=.5), .02, parent=K)
    box('cfr', (3.78, .06, .92), (0, .0, .49), wd, 0, parent=K)
    bars('sl', [((-1.8 + .3 * i, -.045, .49), (.02, .04, .9)) for i in range(13)], mat('slat', '#c9b184', .6), K)
    # the striped awning
    n = 12
    for i in range(n):
        def aw(u, v, i=i):
            x = -2.25 + 4.5 * (i + u) / n
            if v < .8:
                t = v / .8
                return (x, .1 - 1.25 * t, 3.12 - .62 * t - .06 * math.sin(t * pi))
            t = (v - .8) / .2
            return (x, -1.15 - .01 * t, 2.5 - .26 * t * (.55 + .45 * math.sin(u * pi)))
        grid('aw', 9, 21, aw, mat('awn%d' % (i % 2), ('#c23a3c', '#fbf4e4')[i % 2], .65, sheen=.4, bump=.05, bscale=80), K, solid=.012)
    cr, ct, cy, cp = carnation(), tulip('#c8262e'), tulip('#f0c24a'), tulip('#e58fa4')
    bucketof((-1.45, 1.15, 1.02), [carnation()], 17, .3, .95, .16, 1)
    bucketof((-.86, 1.22, 1.02), [ct], 13, .28, .95, .15, 2, up=.16)
    bucketof((1.6, 1.2, 1.02), [cy], 13, .28, .95, .15, 3, up=.16)
    for i, (x, y, src, up, n) in enumerate(((-1.85, .55, [carnation()], .46, 21), (-1.28, .3, [cp], .18, 15), (-2.35, .2, [carnation('#f3e9dc')], .44, 17), (2.3, .65, [carnation()], .46, 21), (1.75, .5, [ct, cy], .18, 15))):
        bucketof((x, y, 0), src, n, .4, 1.15, .18, 4 + i, ('#dfe3e4', '#7fa6b8', '#dfe3e4', '#7fa6b8', '#dfe3e4')[i], up)
    for x, c in ((2.75, 'l'),):
        E = empty('lb', (x, .1, 0), (0, 0, 0), 1.5)
        lathe('b', [(0, 0), (.14, 0), (.18, .4), (.19, .41), (.17, .4), (0, .38)], (0, 0, 0), mat('zinc#7fa6b8', '#7fa6b8', .32, .55), 40, parent=E, cap=False)
        lilacspray(E, (0, 0, .28), (0, 0, 0), 1.35, 7, c)
    # the florist
    point((.25, .55, 2.35), 60, '#fff0d8', .4)
    A = folk((.3, 1.72, .1), -.1, 1.02, top='#efc468', hair='bun', haircol=CHEST, lady=True, slim=1, skirt=('#5f8a6a', '#efc468'), legs_on=False, hands=((-.24, -.66, 1.08), (.3, -.3, 1.12)), look=(-.3, -.25), headrot=(.1, 0, -.15))
    apron(A, '#5f8a6a', '#f6efe0')
    bouquet(A, (-.24, -.66, 1.08), (.45, 0, 0), 5, 1.15, paper='#f6ecd2')
    # the girl and her father
    G_ = folk((-.42, -.62, 0), .5, .8, top='#5f8fb8', hair=None, haircol=FAIR, skirt=('#5f8fb8', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#c23a3c', hs=.46, slim=.5, hands=((-.2, -.26, .92), (.26, -.32, 1.16)), headrot=(-.05, 0, .1), look=(.15, .1), eye='#4a7a9a', skin=2, face_=dict(hair='bob'))
    bow(headof(G_), (.26, -.06, .62), .3, rot=(.1, .3, .2))
    hold(G_, (.26, -.32, 1.16), 'carn', n=3, s=1.1, rot=(.2, 0, 0))
    F_ = folk((.78, -.55, 0), -.42, 1.06, top='#d9c49a', hair='short', haircol=DARK, hs=.33, legs='#4a4f5e', collar_='#f4f1ea', btn=4, hands=((-.17, -.34, 1.06), (.3, -.1, .8)), look=(-.15, -.3), headrot=(.06, 0, -.06))
    postcard((-.17, -.42, 1.22), (-.15, 0, .1), 1.25, 1, F_)
    # the stand with cards
    St = empty('stand', (1.95, -.75, 0), (0, 0, -.35))
    ir = mat('iron', '#2c3a38', .4, .5, coat=.3)
    tube('p', [(0, 0, 0), (0, 0, 1.0), (0, 0, 2.05)], .022, ir, St)
    for a in range(3):
        tube('ft', [(0, 0, .12), (.24 * math.cos(a * 2.09), .24 * math.sin(a * 2.09), .02)], .018, ir, St)
    for j in range(4):
        for i in (-1, 1):
            postcard((i * .18, -.07, .72 + .36 * j), (-.12, 0, 0), 1.08, j * 2 + (i > 0) + (j % 2), St)
        tube('sh', [(-.36, -.1, .6 + .36 * j), (.36, -.1, .6 + .36 * j)], .009, ir, St, res=3)


def curtain(x0, x1, y, z1, col='#a8242c', z0=0.0, folds=12, seed=1, open_=0.0):
    w = x1 - x0

    def f(u, v):
        x = x0 + w * u
        a = u * folds * 2 * pi
        d = .14 * (.35 + .65 * v)
        return (x + .05 * math.sin(a * .5 + seed) * v, y + d * math.sin(a) + .05 * math.sin(a * .37 + seed), z1 - (z1 - z0) * v)
    return grid('curt', folds * 16, 24, f, mat('velvet' + col, col, .55, sheen=1.0, bump=.05, bscale=90), solid=.01)


def book(parent, loc, rot, s=1.0, col='#35548a'):
    """An open book in two hands."""
    B = empty('book', loc, rot, s, parent)
    for sd in (-1, 1):
        grid('cv', 8, 4, lambda u, v, sd=sd: (sd * .2 * u, .03 * u - .004, -.14 + .28 * v), mat('bk' + col, col, .5, coat=.2), parent=B, solid=.008)
        grid('pg', 10, 4, lambda u, v, sd=sd: (sd * .185 * u, .03 * u - .03 * math.sin(min(1, u * 1.25) * pi) ** .8 - .012, -.13 + .26 * v), mat('pg', '#fbf6e8', .7), parent=B, solid=.012)
    return B


def accordion(parent, loc, rot=(0, 0, 0), s=1.0):
    A = empty('acc', loc, rot, s, parent)
    rd = mat('accr', '#b3222a', .18, coat=1)
    for sd in (-1, 1):
        box('side', (.11, .2, .36), (sd * .27, 0, 0), rd, .02, (0, sd * .1, 0), A)
        bars('tr', [((sd * .333, -.0, 0), (.012, .17, .32))], goldm(), A)
        bars('kn', [((sd * .345, -.05 + .05 * (i % 3), -.13 + .065 * (i // 3)), (.02, .026, .026)) for i in range(15)], mat('pearl', '#fbf6ea', .15, coat=1), A, .005)
        bars('gr', [((sd * .27, -.105, -.12 + .04 * i), (.08, .008, .012)) for i in range(7)], goldm(), A)
    n = 11

    def bel(u, v):
        a = u * 2 * pi
        k = .5 + .5 * math.cos(v * n * 2 * pi)
        q = (abs(math.cos(a)) ** 8 + abs(math.sin(a)) ** 8) ** (-1 / 8)
        return ((v - .5) * .44, .092 * q * math.cos(a) * (.82 + .18 * k), .165 * q * math.sin(a) * (.9 + .1 * k) + .03 * (1 - (2 * v - 1) ** 2))
    grid('bel', 41, n * 8 + 1, bel, mat('bellow', '#2c2530', .5, sheen=.3), parent=A)
    return A


def s7():
    """Children learn poems and songs about the war."""
    fl = wood('stage', '#c48a50', '#9a6234', coat=.45, scale=.5)
    box('under', (14, 9, .1), (0, .2, -.13), mat('edge', '#7a4a2a', .5), 0)
    for i in range(26):
        box('pl', (.5, 9, .12), (-6.4 + .512 * i, .2, -.06), fl, .008)
    box('edge', (14, .2, .5), (0, -4.3, -.25), mat('edge', '#7a4a2a', .5), .02)
    curtain(-5.5, 5.5, 2.6, 7.2, '#a8242c', 0, 16)
    curtain(-4.6, -2.15, 1.5, 7.2, '#8f1c26', 0, 5, 2)
    curtain(2.15, 4.6, 1.5, 7.2, '#8f1c26', 0, 5, 3)
    wh = mat('signw', '#fbf6ea', .4, coat=.4)
    star(.78, .14, goldm(), (0, 2.05, 3.62), (0, 0, 0))
    garlandgold(None, (0, 2.1, 3.6), 2.35)
    text('y', '1945', .62, (0, 1.9, 2.12), goldm(), (pi / 2, 0, 0), .04, GOLOS)
    for sd in (-1, 1):
        E = empty('v', (sd * 1.95, .95, 0), (0, 0, 0), 1.25)
        lathe('vase', [(0, 0), (.15, 0), (.16, .03), (.1, .1), (.19, .34), (.2, .48), (.13, .6), (.15, .66), (.13, .65), (.1, .58), (0, .55)], (0, 0, 0), mat('vasew', '#f4efe4', .2, coat=1), 56, parent=E, cap=False)
        lilacspray(E, (0, 0, .5), (0, 0, 0), 1.45, 8, 'lw'[sd > 0], 5 + sd)
    hh = ((-.16, -.3, .96), (.16, -.3, .96))
    A = folk((-.5, -.55, 0), .1, .84, top='#fbf7ee', hair=None, haircol=CHEST, smile=1.1, hs=.45, legs='#34405a', hands=hh, grips=((.1, 0, 1), (-.1, 0, 1)), look=(0, .05))
    sidecap(A, OLIVE, CHEST); collar(A, mat('collar#fbf7ee', '#fbf7ee', .6))
    book(A, (0, -.36, .98), (-.55, 0, 0), .95)
    G_ = folk((.42, -.75, 0), -.1, .8, top='#fbf7ee', hair=None, haircol=FAIR, smile=1.1, skirt=('#35548a', '#35548a'), skirtz=.34, legs='#fbf7ee', shoe='#3a2a2a', hs=.46, slim=.5, eye='#4a7a9a', skin=2, hands=((-.14, -.28, 1.02), (.34, -.3, 1.12)), look=(0, .1))
    sidecap(G_, OLIVE, FAIR); collar(G_, mat('collar#fbf7ee', '#fbf7ee', .6)); pigtails(G_, FAIR)
    B = folk((1.28, -.1, 0), -.25, .9, top='#fbf7ee', hair='short', haircol=RUST, smile=1, hs=.43, legs='#34405a', collar_='#fbf7ee', hands=((-.34, -.3, .98), (.34, -.3, .98)), elbows=((-1, .3, -.5), (1, .3, -.5)))
    accordion(B, (0, -.3, .98), (.05, 0, 0), .98)
    for sd in (-1, 1):
        tube('strap', [tuple(chest(B, .1, .12 * sd, .02)), tuple(chest(B, .3, .13 * sd, .016)), tuple(chest(B, .44, .1 * sd, .012))], .014, mat('strap', '#3a2a22', .6), B, res=3)
    C_ = folk((-1.32, -.15, 0), .25, .76, top='#fbf7ee', hair='buns', haircol=DARK, smile=1, skirt=('#a8343a', '#a8343a'), skirtz=.34, legs='#fbf7ee', shoe='#3a2a2a', hs=.47, slim=.5, hands=((-.3, -.24, 1.02), (.14, -.3, 1.0)), eye='#3a2418')
    bouquet(C_, (.14, -.3, 1.0), (.25, 0, -.1), 3, 1.1)
    # the microphone
    st = mat('steel', '#d5d8de', .18, 1)
    lathe('mb', [(0, 0), (.17, 0), (.17, .02), (.03, .04), (.012, .06)], (-.02, -1.35, 0), mat('iron', '#2c3a38', .4, .5, coat=.3), 36)
    tube('mp', [(-.02, -1.35, .03), (-.02, -1.35, .5), (-.02, -1.35, .78)], .011, st)
    sphere('mh', .05, (-.02, -1.37, .84), mat('mic', '#8f9499', .3, .9, bump=.9, bscale=160), (1, 1, 1.25), (.5, 0, 0), 24)


# ---------- food and the kitchen ----------
def pie(loc, r=.3, s=1.0, parent=None):
    E = empty('pie', loc, (0, 0, .2), s, parent)
    cr = mat('crust', '#d99a4c', .45, coat=.35, bump=.3, bscale=24, var=.55, vscale=7, color2='#a8602a')
    lathe('dish', [(0, 0), (r * .92, 0), (r * 1.06, .075), (r * 1.1, .08), (r * 1.03, .085), (0, .05)], (0, 0, 0), mat('dish', '#f4efe2', .15, coat=1), 64, parent=E, cap=False)
    lathe('fill', [(0, .088), (r * .92, .083)], (0, 0, 0), mat('jam', '#a81f2c', .12, coat=1, bump=.6, bscale=30, sss=.2), 48, parent=E, cap=False)
    lathe('rim', [(r * .86, .07), (r * .88, .11), (r * .98, .125), (r * 1.05, .1), (r * 1.04, .07)], (0, 0, 0), cr, 96, parent=E, cap=False, wob=lambda a, t: 1 + .03 * math.sin(a * 26))
    for k in (0, 1):
        for i in range(5):
            x = r * (-.64 + .32 * i)
            l_ = math.sqrt(max(.01, (r * .93) ** 2 - x * x))
            pts = [(x, y, .1 + .014 * math.cos((j + i + k) * pi)) for j, y in enumerate(np.linspace(-l_, l_, 9))]
            tube('lat', [p if k == 0 else (p[1], p[0], p[2]) for p in pts], .022, cr, E, res=3)
    return E


def bowl(loc, r, kind, s=1.0, parent=None, seed=1):
    """A bowl of salad, potatoes or cucumbers and tomatoes."""
    E = empty('bowl', loc, (0, 0, 0), s, parent)
    por = mat('dish', '#f4efe2', .15, coat=1)
    lathe('b', [(0, .012), (r * .4, .012), (r * .42, 0), (r * .48, .0), (r * .5, .02), (r * .9, r * .36), (r, r * .5), (r * 1.02, r * .52), (r * .97, r * .5), (r * .85, r * .34), (0, .05)], (0, 0, 0), por, 72, parent=E, cap=False)
    tube('bl', [(r * .985 * math.cos(a), r * .985 * math.sin(a), r * .47) for a in np.linspace(0, 2 * pi, 49)[:-1]], .007, mat('blueline', '#35649a', .2, coat=1), E, cyclic=True, res=3)
    rg = np.random.default_rng(seed)
    if kind == 'potato':
        for i in range(17):
            a, q = 2.4 * i, r * .78 * math.sqrt((i + .3) / 17)
            sphere('po', .062, (q * math.cos(a), q * math.sin(a), r * .44 + .1 * (1 - (q / r) ** 2) + .03 * (i % 2)), mat('potato', '#efcf7c', .35, coat=.4, sss=.25, var=.25, vscale=9, color2='#d8a548'), (1.15, .92, .85), tuple(rg.uniform(0, 3, 3)), 24, E)
        n = 90
        P = np.stack([rg.normal(0, r * .38, n), rg.normal(0, r * .38, n), np.full(n, r * .44 + .17)], 1)
        P[:, 2] -= (np.hypot(P[:, 0], P[:, 1]) / r) ** 2 * .1
        leaves('dill', P, rg.normal(0, .6, (n, 3)) + [0, 0, 1], .028, leafmat(), 2, E, cols=['#4f8a35', '#66a044'], ratio=.5)
    if kind == 'salad':
        cs = [mat('sc%d' % i, c, .4, sss=.2, coat=.2) for i, c in enumerate(('#f7efd8', '#e8873a', '#7fae4f', '#f2c9b0', '#fbf6e6', '#5f9a3f'))]
        for i in range(210):
            a, q = rg.uniform(0, 6.28), r * .9 * math.sqrt(rg.uniform(0, 1))
            z = r * .44 + .1 * (1 - (q / r) ** 2) + rg.uniform(-.01, .012)
            k = int(rg.integers(0, 6))
            if k in (2, 5):
                sphere('pea', .014, (q * math.cos(a), q * math.sin(a), z + .005), cs[k], seg=10, parent=E)
            else:
                box('cu', (.036, .034, .03), (q * math.cos(a), q * math.sin(a), z), cs[k], .006, tuple(rg.uniform(0, 3, 3)), E, 2)
        P = np.array([[.03 * math.cos(a), .03 * math.sin(a), r * .44 + .125] for a in np.linspace(0, 6, 9)])
        leaves('par', P, P * [1, 1, 0] * 20 + [0, 0, .6], .07, leafmat(), 2, E, cols=['#4f8a35', '#66a044'])
    if kind == 'veg':
        tm, cu, ci = mat('tomato', '#d23a2a', .12, coat=1, sss=.15), mat('cucs', '#3f7a35', .3, coat=.5), mat('cuci', '#d9eab0', .3, sss=.3, coat=.3)
        for i in range(8):
            a = 2 * pi * i / 8
            lathe('cs', [(0, 0), (.046, 0), (.05, .004), (.05, .01), (.046, .014)], (r * .66 * math.cos(a), r * .66 * math.sin(a), r * .43), cu, 28, (.5 * math.sin(a), -.5 * math.cos(a), 0), parent=E)
            lathe('ci', [(0, .0155), (.043, .0155)], (r * .66 * math.cos(a), r * .66 * math.sin(a), r * .43), ci, 28, (.5 * math.sin(a), -.5 * math.cos(a), 0), parent=E, cap=False)
        for i in range(6):
            a, q = 2.4 * i, r * .32 * math.sqrt(i / 2)
            sphere('tm', .058, (q * math.cos(a), q * math.sin(a), r * .44 + .05 - .03 * (q / r)), tm, (1, 1, .86), seg=28, parent=E)
            star(.03, .006, mat('stemg', '#4f8a35', .6), (q * math.cos(a), q * math.sin(a), r * .44 + .101 - .03 * (q / r)), (-pi / 2, 0, a), E)
    return E


def samovar(loc, s=1.0):
    E = empty('sam', loc, (0, 0, .25), s)
    g = mat('samg', '#dca23c', .14, .95, coat=.3)
    lathe('b', [(0, 0), (.17, 0), (.175, .03), (.1, .05), (.08, .1), (.12, .14), (.2, .24), (.225, .4), (.215, .5), (.17, .56), (.19, .58), (.19, .6), (.1, .63), (.07, .68), (.09, .7), (.06, .74), (0, .745)], (0, 0, 0), g, 72, parent=E, cap=False, wob=lambda a, t: 1 + (.018 * abs(math.sin(a * 9)) if .28 < t < .55 else 0))
    for sd in (-1, 1):
        tube('h', [(sd * .2, 0, .5), (sd * .31, 0, .5), (sd * .32, 0, .4), (sd * .22, 0, .36)], .017, mat('blackw', '#2a1c16', .3, coat=.8), E)
    tube('tap', [(0, -.2, .2), (0, -.3, .2), (0, -.33, .16)], .018, g, E)
    tube('tk', [(0, -.28, .2), (0, -.28, .27)], .012, g, E)
    sphere('tk', .024, (0, -.28, .28), g, (1.4, .5, 1), parent=E, seg=16)
    lathe('pot', [(0, .745), (.07, .75), (.1, .79), (.095, .85), (.05, .88), (.045, .885), (.012, .9), (.02, .92), (0, .935)], (0, 0, 0), mat('teapot', '#b3222a', .15, coat=1), 40, parent=E, cap=False)
    return E


def jug(loc, s=1.0):
    E = empty('jug', loc, (0, 0, .4), s)
    lathe('j', [(0, 0), (.09, 0), (.105, .03), (.11, .16), (.085, .25), (.07, .31), (.085, .36), (.08, .36), (.065, .31), (.08, .25), (.1, .15), (0, .02)], (0, 0, 0), mat('glassj', '#ffffff', .03, trans=1, ior=1.3, coat=.4), 48, parent=E, cap=False)
    lathe('c', [(0, .02), (.097, .03), (.101, .15), (.08, .24), (0, .241)], (0, 0, 0), mat('compote', '#a8202c', .08, trans=.55, coat=.5, sss=.2), 40, parent=E)
    tube('h', [(.075, 0, .33), (.16, 0, .31), (.17, 0, .2), (.105, 0, .13)], .012, mat('glassj', '#ffffff', .03, trans=1, ior=1.3, coat=.4), E)
    return E


def bread(loc, s=1.0, rot=0.3):
    E = empty('bread', loc, (0, 0, rot), s)
    cr = mat('crustd', '#9a5a2a', .5, bump=.5, bscale=16, var=.5, vscale=5, color2='#6b3a1a')
    sphere('b', .2, (0, 0, .075), cr, (1.25, .78, .58), seg=40, parent=E)
    for i in range(4):
        tube('cut', [(-.14 + .09 * i - .04, -.1, .165 - .02 * abs(i - 1.5)), (-.14 + .09 * i, 0, .195 - .02 * abs(i - 1.5)), (-.14 + .09 * i + .04, .1, .165 - .02 * abs(i - 1.5))], .016, mat('flour', '#efd9a8', .8), E, radii=[.2, 1, .2], res=3)
    return E


def window(loc, w, h, parent=None, sill=True, col='#fbf7ee', curt='#f6efe2', out=True):
    """A white window in a wall; behind it a bright May garden."""
    E = empty('win', loc, (0, 0, 0), 1, parent)
    wh = mat('winw', col, .35, coat=.4)
    bars('fr', [((0, 0, h / 2 - .04), (w, .12, .09)), ((0, 0, -h / 2 + .04), (w, .12, .09)), ((-w / 2 + .04, 0, 0), (.09, .12, h)), ((w / 2 - .04, 0, 0), (.09, .12, h)), ((0, 0, 0), (.07, .1, h)), ((0, 0, h * .2), (w, .08, .05))], wh, E, .008)
    if sill:
        box('sill', (w + .3, .34, .06), (0, -.14, -h / 2 - .03), wh, .012, parent=E)
    return E


def hungcurtain(x0, x1, y, z0, z1, col='#f3e3c6', folds=5, pull=0.0, dots=None):
    def f(u, v):
        a = u * folds * 2 * pi
        k = 1 - pull * math.sin(min(1, v * 1.5) * pi / 2) * (1 if v < .67 else 1 - (v - .67) * 1.0)
        x = x0 + (x1 - x0) * u * k if x1 > x0 else x0 + (x1 - x0) * u * k
        return (x, y + .05 * math.sin(a) * (.4 + .6 * v), z1 - (z1 - z0) * v)
    return grid('hc', folds * 16, 26, f, mat('linen' + col, col, .7, sheen=.5, bump=.1, bscale=80, trans=.05), solid=.006)


def room(w=7, d=3.2, h=3.4, wall='#e9dcc0', floor=True, hole=None, dado=None):
    """Back wall with a window opening and a wooden floor; hole = (x, z, width, height)."""
    wm = mat('room' + wall, wall, .85, bump=.03, bscale=60)
    if hole:
        x, z, a, b = hole
        bars('wall', [(((-w / 2 + x - a / 2) / 2, d + .1, h / 2), (x - a / 2 + w / 2, .2, h)), (((w / 2 + x + a / 2) / 2, d + .1, h / 2), (w / 2 - x - a / 2, .2, h)), ((x, d + .1, (z - b / 2) / 2), (a, .2, z - b / 2)), ((x, d + .1, (z + b / 2 + h) / 2), (a, .2, h - z - b / 2))], wm)
    else:
        box('wall', (w, .2, h), (0, d + .1, h / 2), wm, 0)
    box('wl', (.2, 7, h), (-w / 2 - .1, d - 3.4, h / 2), wm, 0)
    box('wr', (.2, 7, h), (w / 2 + .1, d - 3.4, h / 2), wm, 0)
    if dado:
        bars('dd', [((0, d - .02, .5), (w, .05, 1.0))], mat('dado' + dado, dado, .6, coat=.2))
        bars('dr', [((0, d - .05, 1.02), (w, .1, .06))], mat('winw', '#fbf7ee', .35, coat=.4), bv=.01)
    bars('sk', [((0, d - .03, .07), (w, .06, .14))], mat('winw', '#fbf7ee', .35, coat=.4), bv=.01)
    if floor:
        box('under', (w, 8, .1), (0, d - 4, -.13), mat('edge', '#7a4a2a', .5), 0)
        fl = wood('parq', '#c08a52', '#94602f', coat=.45, scale=.5)
        for i in range(int(w / .4) + 1):
            box('pl', (.39, 8, .1), (-w / 2 + .2 + .4 * i, d - 4, -.05), fl, .006)


def garden(y=6.5, z=-.6):
    """What is seen through a window."""
    soil(-20, 20, y - 1.5, 40, z)
    for i, x in enumerate((-4.2, -1.9, .4, 2.6, 4.9)):
        birch((x, y + 1.4 + .6 * (i % 2), z), 6.5, i + 1, 1.1, 3600)
    for i, x in enumerate((-3.1, -.8, 1.6, 3.9)):
        lilac((x, y, z), (1.1, .8, 1.0), 1.5, 90, i + 2, 'lwpl'[i], 1.1)


def tablecloth(x0, x1, y0, y1, z, col='#fbf7ee', edge='#b8303a', drop_=.42, rnd=.0):
    m = mat('cloth' + col, col, .7, sheen=.4, bump=.08, bscale=90)
    box('top', (x1 - x0, y1 - y0, .03), ((x0 + x1) / 2, (y0 + y1) / 2, z - .015), m, .012)

    def side(u, v):
        x = x0 + (x1 - x0) * u
        return (x, y0 - .012 - .035 * v * (1 + math.sin(u * 46)) * .5 - .01 * v, z - .01 - drop_ * v)
    grid('sd', 190, 9, side, m, solid=.006)
    grid('sde', 190, 3, lambda u, v: tuple(np.array(side(u, .78 + .1 * v)) + [0, -.006, 0]), mat('cle' + edge, edge, .6, sheen=.3), solid=.004)
    for x, s in ((x0, -1), (x1, 1)):
        grid('se', 60, 7, lambda u, v: (x + s * (.01 + .03 * v * (1 + math.sin(u * 20)) * .5), y0 + (y1 - y0) * u, z - .01 - drop_ * v), m, solid=.006)


def s8():
    """Families also prepare food for a special dinner."""
    room(7.4, 2.5, 4.4, '#f0dcb0', True, (.2, 2.2, 2.1, 1.9), None)
    window((.2, 2.56, 2.2), 2.1, 1.9)
    garden()
    hungcurtain(-1.05, -.42, 2.38, 1.28, 3.2, '#fbf4e4', 4)
    hungcurtain(.82, 1.45, 2.38, 1.28, 3.2, '#fbf4e4', 4)
    bars('rod', [((.2, 2.36, 3.24), (2.9, .04, .04))], goldm())
    hungcurtain(-1.1, 1.5, 2.2, 2.86, 3.24, '#c9605c', 16)
    for x, c in ((-.45, '#c8734a'), (.25, '#4f86a8'), (.9, '#c8734a')):
        lathe('pot', [(0, 0), (.09, 0), (.125, .17), (.14, .17), (.14, .2), (.12, .2), (0, .18)], (x, 2.36, 1.22), mat('terra' + c, c, .6, coat=.2), 36, cap=False)
        for i in range(5):
            inst(tulip(('#f0c24a', '#e58fa4')[i % 2]), (x + .05 * math.cos(i * 2.4), 2.36 + .05 * math.sin(i * 2.4), 1.38), (0, 0, i), .62)
    # shelves with plates on the left, a cupboard on the right
    sh = wood('shelf', '#b9763c', '#8a5228', coat=.3)
    for z in (1.75, 2.35):
        box('s', (1.25, .3, .05), (-2.25, 2.33, z), sh, .008)
        for i in range(4):
            lathe('pl', [(0, 0), (.11, 0), (.165, .025), (.17, .03), (.11, .012), (0, .01)], (-2.68 + .29 * i, 2.4, z + .19), mat('dishes%d' % (i % 2), ('#f4efe2', '#7fa6b8')[i % 2], .15, coat=1), 40, (pi / 2 - .18, 0, 0), cap=False)
    box('cup', (1.4, .6, 1.0), (2.55, 2.1, .5), mat('cupb', '#5f8a7a', .4, coat=.4), .02)
    box('cupt', (1.5, .68, .06), (2.55, 2.08, 1.03), sh, .012)
    bars('cupd', [((2.2 + .7 * i, 1.79, .52), (.62, .03, .8)) for i in (0, 1)], mat('cupd', '#6f9a8a', .4, coat=.4), bv=.01)
    bread((2.55, 1.95, 1.06), 1.15, .5)
    # the table
    Z = .86
    tablecloth(-2.4, 2.4, -.55, .62, Z)
    pie((.02, -.2, Z), .29, 1.1)
    bowl((-.72, -.2, Z), .25, 'salad', 1.1)
    bowl((.78, -.22, Z), .25, 'potato', 1.1)
    bowl((1.28, -.12, Z), .2, 'veg', 1)
    samovar((1.2, .4, Z), .85)
    jug((-1.16, .28, Z), .95)
    # mother, grandmother, the girl
    M = folk((-.28, 1.12, 0), .05, 1.02, top='#5f8fb8', hair='long', haircol=CHEST, lady=True, slim=1, skirt=('#5f8fb8', '#fbf7ee'), legs_on=False, hands=((-.2, -.56, 1.1), (.26, -.5, 1.08)), grips=((.2, -.4, .9), (1, 0, 0)), look=(.05, -.25), headrot=(.1, 0, .05), skin=2)
    apron(M, '#fbf4e4', '#c9605c')
    tube('spoon', [(-.2, -.56, 1.24), (-.2, -.6, 1.08), (-.2, -.72, .98)], .012, wood('spoonw', '#d9a45c', '#b98640'), M)
    B = folk((.74, 1.1, 0), -.14, .95, top='#b4565c', hair=None, haircol=GREY, old=1, smile=.9, calm=True, hs=.37, skirt=('#54607a', '#5f8a6a'), legs_on=False, hands=((-.25, -.45, 1.12), (.25, -.45, 1.12)), grips=((1, 0, 0), (1, 0, 0)), look=(-.1, -.25), headrot=(.1, 0, -.06))
    kerchief(B, '#fbf4e4', '#c9605c')
    apron(B, '#dfe9ea', '#5f8fb8')
    lathe('rp', [(0, -.36), (.014, -.36), (.018, -.34), (.014, -.25), (.02, -.24), (.045, -.22), (.045, .22), (.02, .24), (.014, .25), (.018, .34), (.014, .36), (0, .36)], (0, -.47, 1.12), wood('rpw', '#e0b070', '#c08a48', coat=.3, axis='z'), 32, (0, pi / 2, 0), parent=B)
    K = folk((-1.2, .98, .14), .3, .82, top='#e3a13c', hair='buns', haircol=RUST, skirt=('#e3a13c', '#fbf7ee'), legs_on=False, hs=.46, slim=.5, hands=((-.12, -.36, 1.08), (.2, -.34, 1.08)), look=(.1, -.25), headrot=(.06, 0, .05))
    apron(K, '#c9605c', '#fbf4e4')
    bowl((.04, -.38, .96), .15, 'veg', 1.0, K, 3)


# ---------- paragraph 3 ----------
def marchers(rows, cols, x0, y0, dx, dy, rot=0.0, s=1.02, grid_=None):
    """Soldiers in step: two built, the others share their meshes."""
    hv = ((-.24, -.34, .96), (.27, .1, .82))
    src = []
    for i, (hc, ey, sk) in enumerate(((BROWN, '#4a2413', 0), (FAIR, '#5a7a8a', 2), (DARK, '#3a2418', 1))):
        src.append(soldier((0, 0, 0), 0, s, hc, 'peak', eye=ey, skin=sk, hands=hv, elbows=((-.5, .5, -.6), (.5, .6, -.4)), feet=((-.11, .24, .05), (.11, -.34, .16)), knees=((0, -1, 0), (0, -1, .15)), pelvis=(0, 0, .82), look=(.05, 0)))
    k = 0
    g_ = rot if grid_ is None else grid_
    c, sn = math.cos(g_), math.sin(g_)
    for j in range(rows):
        for i in range(cols):
            x, y = x0 + dx * i, y0 + dy * j
            p = (x * c - y * sn, x * sn + y * c, 0)
            if k < 3:
                src[k].location, src[k].rotation_euler = p, (0, 0, rot)
            else:
                clone(src[(i + 2 * j) % 3], p, rot, s)
            k += 1


def trumpet(parent, loc, rot, s=1.0):
    T_ = empty('tr', loc, rot, s, parent)
    g = mat('brass', '#eab040', .14, .95, coat=.4)
    tube('a', [(0, .32, 0), (0, .1, 0), (0, -.3, 0)], .011, g, T_)
    tube('b', [(0, -.1, 0), (0, -.14, -.08), (0, .0, -.1), (0, .14, -.08), (0, .12, 0)], .011, g, T_)
    lathe('bell', [(.011, 0), (.014, .1), (.03, .18), (.06, .225), (.095, .25), (.097, .252), (.06, .23), (.02, .15)], (0, -.25, 0), g, 40, (pi / 2, 0, 0), parent=T_, cap=False)
    for i in range(3):
        cyl('v', .014, .11, (0, -.02 + .04 * i, -.08), g, 16, parent=T_)
    lathe('mp', [(.006, 0), (.018, .02), (.018, .024), (0, .01)], (0, .31, 0), g, 20, (-pi / 2, 0, 0), parent=T_, cap=False)


def paradestreet():
    square(-20, 20, -12, 14)
    soil(y0=14)
    street(10, True)
    clouds(1)
    for z, y in ((6.4, 9.0), (5.6, 6.0)):
        garland((-6.5, y, z), (6.5, y, z), 1.0, 26, s=.5, seed=int(z))


def s9():
    """On 9 May, there are parades in many cities."""
    paradestreet()
    tower((.6, 27, 0), 1.0)
    R_ = -.12
    A = soldier((-.1, -1.9, 0), R_, 1.03, CHEST, 'peak', hands=((-.33, -.2, .86), (-.3, -.3, 1.2)), grips=((0, -.18, 1), (0, -.18, 1)), elbows=((-1, .3, -.3), (.5, -.6, -.5)), feet=((-.11, .24, .05), (.11, -.34, .16)), knees=((0, -1, 0), (0, -1, .15)))
    F_ = flag((0, 0, 0), 1.45, .98, TRI, 2.85, 0, 0, None, 3, r=.02, polec='gold')
    F_.parent = A
    F_.location, F_.rotation_euler = (-.36, -.12, .5), (.16, -.04, .1)
    marchers(4, 3, -1.15, .3, 1.0, 1.15, R_)
    # the band on the left, people on the right
    for i, (x, y) in enumerate(((-2.35, -.9), (-2.6, .5))):
        M = soldier((x, y, 0), .25, 1.0, (BROWN, FAIR)[i], 'peak', hands=((-.08, -.38, 1.42), (.1, -.3, 1.4)), grips=((0, 0, 1), (0, 0, 1)), elbows=((-1, .1, -.4), (1, .1, -.4)))
        trumpet(M, (.0, -.46, 1.47), (-.06, 0, 0), 1.15)
    bars('fence', [((2.05, .2, .86), (.05, 6, .05)), ((2.05, .2, .46), (.04, 6, .04))] + [((2.05, -2.7 + .6 * i, .44), (.035, .035, .84)) for i in range(11)], mat('fencew', '#f3ead6', .4, coat=.4))
    G_ = folk((2.5, -.9, 0), -.75, .8, top='#d9838c', hair='buns', haircol=CHEST, skirt=('#d9838c', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', hs=.46, slim=.5, hands=((-.34, -.2, 1.08), (.2, -.2, .9)))
    hold(G_, (-.34, -.2, 1.08), 'flag', s=1.35)
    W = folk((2.5, .75, 0), -.7, .98, top='#f3ead6', hair='long', haircol=RUST, lady=True, slim=1, skirt=('#4d7f62', '#f3ead6'), skirtz=.24, legs='#e9bd9c', hands=((-.3, -.22, 1.3), (.2, -.2, .9)))
    balloons((-.3, -.22, 1.3), ('#c42f2e', '#f5f2ea', '#4f86bf'), .22, .9, parent=W)


def sofa(loc, rot=0, w=2.1, col='#5f8a7a', s=1.0):
    E = empty('sofa', loc, (0, 0, rot), s)
    m = mat('sofa' + col, col, .8, sheen=.6, bump=.15, bscale=70)
    box('seat', (w, .85, .24), (0, 0, .34), m, .07, parent=E, seg=5)
    for sd in (-1, 1):
        box('cush', (w / 2 - .03, .72, .18), (sd * w / 4, -.06, .5), m, .07, parent=E, seg=5)
        box('back', (w / 2 - .02, .26, .62), (sd * w / 4, .36, .78), m, .1, (-.12, 0, 0), E, 5)
        box('arm', (.24, .92, .62), (sd * (w / 2 + .08), 0, .42), m, .1, parent=E, seg=5)
    for x in (-w / 2, w / 2):
        for y in (-.34, .34):
            cyl('leg', .035, .22, (x, y, 0), wood('shelf', '#b9763c', '#8a5228', coat=.3), 16, parent=E)
    return E


def tv(loc, rot, s=1.0):
    E = empty('tv', loc, (0, 0, rot), s)
    bl = mat('tvb', '#1c1f24', .2, coat=.8)
    box('b', (1.55, .07, .93), (0, 0, .6), bl, .015, parent=E)
    p = os.environ.get('TVPIC', os.path.join(HERE, 'portraits', 'tv.png'))
    m = imgmat('tvpic', p, .35, .42) if os.path.exists(p) else mat('tvpic', '#88aacc', .3, emit='#88aacc', estr=1)
    a, b = .74, .425
    o = add('scr', [(-a, -.038, .6 - b), (a, -.038, .6 - b), (a, -.038, .6 + b), (-a, -.038, .6 + b)], [(0, 1, 2, 3)], m, parent=E)
    uv = o.data.uv_layers.new()
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = q
    box('st', (.5, .22, .03), (0, 0, .02), bl, .008, parent=E)
    box('nk', (.12, .05, .14), (0, 0, .09), bl, .008, parent=E)
    return E


def s10():
    """People watch parades in the streets or on TV."""
    room(7.6, 2.3, 5.4, '#e6cfa6', True, (-.55, 2.02, 2.4, 2.1), None)
    window((-.55, 2.36, 2.02), 2.4, 2.1)
    hungcurtain(-2.2, -1.6, 2.1, .5, 3.34, '#c9605c', 4)
    hungcurtain(.5, 1.06, 2.1, .5, 3.34, '#c9605c', 4)
    bars('rod', [((-.55, 2.08, 3.38), (3.5, .05, .05))], goldm())
    # the street behind the window: people with flags and balloons look at the parade
    square(-24, 24, 3, 20)
    soil(-60, 60, 20, 70)
    facade((-6.6, 15.5, 0), 7, 3, 6, '#ecd09a', 0, 2)
    facade((1.0, 15.8, 0), 7, 3, 6, '#e9b9a4', 0, 3)
    roundtree((-2.75, 14.6, 0), 1.1, 2.0, 3)
    marchers(2, 7, -5.0, 9.2, 1.05, 1.1, .85, 1.02, 0)
    garland((-7, 12, 5.0), (4, 12.5, 5.0), .6, 24, s=.45)
    for i, (x, t, h_, hc, lady) in enumerate(((-2.05, '#4d7f62', 'short', BROWN, False), (-1.35, '#c9605c', 'long', FAIR, True), (.15, '#4f6a86', 'short', DARK, False), (.8, '#8a5f86', 'bob', CHEST, True))):
        kw = dict(skirt=(t, '#fbf7ee'), skirtz=.24, legs='#e9bd9c') if lady else dict(legs='#4a4f5e')
        P = folk((x, 6.3, 0), pi, 1.0 if lady else 1.06, top=t, hair=h_, haircol=hc, lady=lady, slim=1 if lady else 0, hs=.34, hands=((-.2, -.2, .9), (.36, -.1, 1.5)), **kw)
        if i % 2:
            smallflag(P, (.36, -.1, 1.34), (0, 0, pi), 1.7)
    K = folk((-.6, 6.1, 0), pi, .84, top='#e3a13c', hair='short', haircol=RUST, hs=.45, legs='#3f4a5f', hands=((-.34, -.1, 1.25), (.2, -.2, .9)))
    balloons((-.34, -.1, 1.25), ('#c42f2e', '#f5f2ea'), .24, .8, parent=K)
    # the television on its chest of drawers
    w_ = wood('shelf', '#b9763c', '#8a5228', coat=.3)
    C_ = empty('chest', (1.85, .55, 0), (0, 0, -.62))
    box('cb', (1.7, .5, .72), (0, 0, .4), w_, .02, parent=C_)
    bars('dw', [((-.42 + .84 * i, -.26, .25 + .3 * j), (.78, .03, .26)) for i in (0, 1) for j in (0, 1)], wood('shelf2', '#c9854a', '#9a6234', coat=.3), C_, .01)
    for i in (0, 1):
        for j in (0, 1):
            sphere('kn', .025, (-.42 + .84 * i, -.29, .25 + .3 * j), goldm(), parent=C_, seg=14)
    t = tv((0, 0, .76), 0, 1.05)
    t.parent = C_
    for x, z, n, s_ in ((1.35, 2.55, 2, 1.2), (2.05, 2.85, 1, 1.35), (2.72, 2.5, 3, 1.2)):
        photo(n, loc=(x, 2.26, z), rot=(0, 0, 0), s=s_)
    L_ = empty('abaj', (.55, .55, 3.02), (0, 0, 0))                            # the lampshade
    lathe('sh', [(.2, .5), (.27, .47), (.42, .3), (.56, .08), (.58, .0), (.56, .02), (.4, .3), (.2, .48)], (0, 0, 0), mat('abaj', '#eab25c', .7, sheen=.5, trans=.1, emit='#f0b860', estr=.35), 96, parent=L_, cap=False, wob=lambda a, t: 1 + .018 * math.sin(a * 12))
    fr = mat('fringe', '#c9605c', .7, sheen=.5)
    bars('fg', [((.575 * math.cos(a), .575 * math.sin(a), -.06), (.016, .016, .13)) for a in np.linspace(0, 2 * pi, 91)[:-1]], fr, L_)
    tube('cord', [(0, 0, .48), (0, 0, 1.5), (0, 0, 2.6)], .012, mat('string', '#f2ead8', .7), L_)
    # grandmother, grandfather and the child on the sofa
    sofa((-1.15, .2, 0), .55, 1.9)
    sit = dict(pelvis=(0, 0, .62), feet=((-.13, -.44, 0), (.13, -.44, 0)))
    R_ = .55
    f = lambda x, y: (-1.15 + x * math.cos(R_) - y * math.sin(R_), .2 + x * math.sin(R_) + y * math.cos(R_), 0)
    A = folk(f(-.52, -.12), R_, 1.0, hem=.08, top='#4f6a86', hair='short', haircol=WHITE, old=1, smile=1.2, hs=.35, eye='#5a7488', legs='#4a4f5e', hands=((-.26, -.3, .74), (.24, -.34, .74)), look=(.15, 0), headrot=(0, 0, .15), collar_='#f4f1ea', **sit)
    moustache(A)
    sit = dict(pelvis=(0, -.1, .74), feet=((-.13, -.5, 0), (.13, -.5, 0)), hem=.06)
    B = folk(f(.5, -.1), R_, .95, top='#8a5f86', hair='bun', haircol=GREY, old=1, smile=1, lady=True, skirt=None, legs='#6a5a74', hands=((-.2, -.3, .78), (.34, -.24, 1.2)), look=(.15, 0), headrot=(0, 0, .15), **sit)
    glasses(B)
    K = folk((.34, -.62, 0), .75, .78, top='#e3a13c', hair='short', haircol=CHEST, hs=.46, legs='#3f5f7a', hands=((-.24, -.2, 1.2), (.32, -.22, 1.28)), look=(.15, 0), headrot=(0, 0, .1), pelvis=(0, 0, .82))
    hold(K, (.32, -.22, 1.28), 'flag', s=1.4)
    rug = mat('rug', '#b4565c', .95, sheen=.5, bump=.5, bscale=60, var=.3, vscale=8, color2='#8a3a44')
    lathe('rug', [(0, .012), (1.55, .012), (1.6, .006), (1.6, 0)], (.1, -.9, 0), rug, 96, cap=False)
    tube('rr', [(.1 + 1.45 * math.cos(a), -.9 + 1.45 * math.sin(a), .014) for a in np.linspace(0, 2 * pi, 61)[:-1]], .02, mat('rug2', '#f3e3c6', .95, sheen=.5), cyclic=True, res=2)


def wreath(loc, r=.42, rot=(0, 0, 0), s=1.0):
    E = empty('wr', loc, rot, s)
    rg = np.random.default_rng(3)
    n = 900
    a, b = rg.uniform(0, 6.28, n), rg.uniform(0, 6.28, n)
    q = .11 * np.sqrt(rg.uniform(.4, 1, n))
    P = np.stack([(r + q * np.cos(b)) * np.cos(a), -q * np.sin(b) * .9, (r + q * np.cos(b)) * np.sin(a)], 1)
    N_ = np.stack([np.cos(b) * np.cos(a), -np.sin(b), np.cos(b) * np.sin(a)], 1) + rg.normal(0, .5, (n, 3))
    leaves('fir', P, N_, .11, leafmat(), 1, E, cols=['#2f6a3f', '#3f7d4a', '#275a36'], ratio=.45)
    for i in range(22):
        t = 2 * pi * i / 22
        o = inst(carnation(), ((r + .03 * (-1) ** i) * math.cos(t), -.12, (r + .03 * (-1) ** i) * math.sin(t)), (pi / 2, 0, t), 1.05, E)
        o.scale = (1.05, 1.05, .3)
    for sd in (-1, 1):
        grid('rb', 6, 20, lambda u, v, sd=sd: (sd * (.05 + .16 * v) + (u - .5) * .1, -.16 - .02 * math.sin(v * 7), -r - .05 - .4 * v), mat('ribr', '#b8232a', .35, sheen=.6), parent=E, solid=.004)
    return E


def s11():
    """They lay flowers at monuments to soldiers."""
    square(-14, 14, -9, 6)
    soil(y0=6)
    z = steps((.75, 2.0, 0), 5.2, 3.2, 3, .17, .42)
    obelisk((1.0, 2.5, z), 6.4, 1.6)
    wreath((-.45, 1.75, z + .56), .4, (-.16, 0, .1), 1.1)
    for x, y, sd in ((-4.2, 7, 1), (-2.2, 8.2, 2), (4.6, 7.2, 4), (3.0, 8.8, 5)):
        birch((x, y, 0), 7.8, sd, 1.35, 5200)
    lilac((-3.4, 4.2, 0), (1.5, 1, 1.35), 1.8, 170, 4, 'l', 1.25)
    lilac((4.4, 4.4, 0), (1.3, 1, 1.25), 1.7, 150, 7, 'w', 1.25)
    clouds(2)
    flag((-1.6, 3.4, 0), 1.6, 1.15, ('#b8232a',), 5.0, 0, 0, None, 4, True, r=.035)
    # carnations already lying on the steps
    rg = np.random.default_rng(6)
    for i in range(34):
        st = int(rg.integers(0, 2))
        o = inst(carnation(('#c01f2a', '#c01f2a', '#c01f2a', '#f3e9dc')[i % 4]), (rg.uniform(.15, 2.2), (.47 + .42 * st) + rg.uniform(.0, .1), .17 * (st + 1) + .045 + .03 * rg.uniform(0, 1)), (0, 0, 0), 1.25)
        o.rotation_euler = (pi / 2 - .12, 0, rg.uniform(-.7, .7))
    # the boy bends down, the girl and the mother wait
    B = folk((-.35, -.5, 0), .95, .88, top='#fbf7ee', hair='short', haircol=CHEST, smile=.7, calm=True, hs=.44, legs='#34405a', hem=.03, pelvis=(0, .18, .7), lean=(0, -.62, 1), hands=((-.12, -.62, .6), (.14, -.64, .62)), grips=((0, -.5, .9), (0, -.5, .9)), feet=((-.12, .2, 0), (.12, -.16, 0)), headrot=(-.12, 0, -.2), look=(-.1, -.15), collar_='#fbf7ee')
    bouquet(B, (.0, -.68, .62), (1.05, 0, 0), 2, 1.25, ribbon=False, spread=.12)
    G_ = folk((-1.22, -.85, 0), .5, .78, top='#fbf7ee', hair='bob', haircol=FAIR, smile=.8, calm=True, skirt=('#35548a', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#3a2a2a', hs=.46, slim=.5, eye='#4a7a9a', skin=2, hands=((-.1, -.3, .98), (.1, -.3, 1.02)), look=(.1, 0))
    for s_ in (-1, 1):
        bow(headof(G_), (.38 * s_, .06, .5), .32, rot=(.15, 0, -.4 * s_))
    bouquet(G_, (0, -.33, 1.0), (.2, 0, 0), 4, 1.1)
    M = folk((-1.75, .35, 0), .55, 1.0, top='#7a5a86', hair='long', haircol=CHEST, smile=.7, calm=True, lady=True, slim=1, skirt=('#4d3f5c', '#7a5a86'), skirtz=.24, legs='#e9bd9c', hands=((-.16, -.28, .95), (.2, -.3, .98)), look=(.1, -.15), headrot=(.05, 0, .1))
    S_ = soldier((2.22, .02, 0), -.35, 1.05, BROWN, 'peak', hands=((-.24, .0, .8), (.24, .0, .8)))


def bench(loc, rot=0, w=1.9):
    E = empty('bench', loc, (0, 0, rot))
    wd = wood('benchw', '#c9854a', '#9a6234', coat=.3)
    for i in range(4):
        box('s', (w, .1, .04), (0, -.2 + .125 * i, .5), wd, .01, parent=E)
    for i in range(3):
        box('b', (w, .035, .11), (0, .3 + .03 * i, .68 + .15 * i), wd, .01, (-.18, 0, 0), E)
    ir = mat('iron', '#2c3a38', .4, .5, coat=.3)
    for sd in (-1, 1):
        x = sd * (w / 2 - .14)
        tube('l', [(x, -.24, 0), (x, -.22, .46), (x, .24, .47), (x, .4, 1.06)], .022, ir, E)
        tube('l', [(x, .24, .47), (x, .36, 0)], .022, ir, E)
        tube('a', [(x, -.24, .46), (x, -.28, .7), (x, .0, .74), (x, .32, .74)], .018, ir, E)


def cottage(loc, rot=0):
    """The corner of an old wooden house with a carved window."""
    E = empty('cot', loc, (0, 0, rot))
    lg = wood('log', '#c98f54', '#9a6234', coat=.1, scale=.6)
    for i in range(11):
        cyl('lg', .17, 7.4, (-3.7, 0, .28 + .315 * i), lg, 24, (0, pi / 2, 0), .01, parent=E)
    wh, bl = mat('carvew', '#fbf7ee', .5, coat=.2), mat('carveb', '#3f7aa8', .45, coat=.3)
    for x in (-1.5, 1.35):
        W_ = empty('w', (x, -.2, 1.9), (0, 0, 0), 1, E)
        box('g', (.86, .05, 1.1), (0, .03, 0), pane(), 0, parent=W_)
        bars('f', [((0, -.02, .57), (1.0, .07, .08)), ((0, -.02, -.57), (1.0, .07, .08)), ((-.46, -.026, 0), (.08, .07, 1.22)), ((.46, -.026, 0), (.08, .07, 1.22)), ((0, -.014, 0), (.05, .05, 1.1)), ((0, -.008, .2), (.86, .05, .045))], wh, W_, .006)
        bars('c', [((-.6, -.01, 0), (.2, .06, 1.32)), ((.6, -.01, 0), (.2, .06, 1.32)), ((0, -.01, .74), (1.5, .07, .18)), ((0, -.03, -.72), (1.44, .12, .12))], bl, W_, .008)
        add('ped', [(-.8, -.05, .83), (.8, -.05, .83), (0, -.05, 1.2), (-.8, .03, .83), (.8, .03, .83), (0, .03, 1.2)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], bl, parent=W_)
        for k in range(9):                                                 # wooden lace
            sphere('lc', .05, (-.64 + .16 * k, -.06, .84), wh, (1, .35, 1), seg=14, parent=W_)
            sphere('lc', .045, (-.64 + .16 * k, -.1, -.8), wh, (1, .35, 1), seg=14, parent=W_)
        star(.1, .02, wh, (0, -.07, .99), (0, 0, 0), W_, inner=.6)
        for sd in (-1, 1):
            for k in range(6):
                sphere('lc', .04, (sd * .6, -.055, -.5 + .2 * k), wh, (.9, .35, 1.3), seg=14, parent=W_)
    for i in range(40):
        box('eave', (.16, .04, .3), (-3.6 + .185 * i, -.55, 3.62 - .04 * (i % 2)), wh, .01, parent=E)
    box('sof', (7.6, .5, .05), (0, -.28, 3.74), wh, 0, parent=E)
    box('frz', (7.6, .03, .44), (0, -.515, 3.68), bl, 0, parent=E)                 # a blue board behind the white lace
    add('rf', [(-4, -.75, 3.72), (4, -.75, 3.72), (4, 1.6, 5.3), (-4, 1.6, 5.3)], [(0, 1, 2, 3)], mat('roofg', '#5f8a6a', .5, bump=.3, bscale=6, kind='wave'), parent=E)
    return E


def s12():
    """They visit old soldiers and say thank you."""
    soil(y0=-10)
    grass(-7, 7, -3.2, 3.5, 52000, .1, ground_=False)
    cottage((.2, 2.5, 0))
    lilac((-2.9, 1.6, 0), (1.35, .95, 1.45), 2.0, 190, 3, 'l', 1.3)
    lilac((3.1, 1.5, 0), (1.15, .9, 1.25), 1.7, 170, 8, 'w', 1.3)
    bench((.25, .55, 0), -.05, 2.1)
    for x0, x1 in ((-2.6, -1.1), (1.5, 2.9)):
        tulips(x0, x1, .1, .7, 34, ('#c8262e', '#f0c24a'), int(x0 * 3) + 20, 0, 1.1, False)
    sit = dict(pelvis=(0, 0, .64), feet=((-.14, -.42, 0), (.14, -.42, 0)))
    V = folk((.42, .42, 0), -.18, 1.04, top='#3a4a5e', hair='short', haircol=WHITE, old=1, smile=1.2, hs=.35, eye='#5a7488', legs='#3a3f4c', collar_='#f4f1ea', brow=.3, hands=((-.3, -.42, .96), (.34, -.4, .86)), grips=((.1, 0, 1), (0, 0, 1)), look=(-.28, -.1), headrot=(.04, 0, -.2), **sit)
    moustache(V)
    medals(V, ((.37, 4), (.265, 4)))
    tube('cane', [(.34, -.4, .94), (.35, -.43, .5), (.36, -.46, 0)], .018, wood('canew', '#7a4a2a', '#4f2c16', coat=.5), V)
    tube('caneh', [(.34, -.4, .94), (.34, -.44, .99), (.34, -.52, .97)], .02, wood('canew', '#7a4a2a', '#4f2c16', coat=.5), V)
    G_ = folk((-.5, -.42, 0), .72, .8, top='#fbf7ee', hair=None, haircol=FAIR, smile=1, skirt=('#c23a3c', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#c23a3c', hs=.46, slim=.5, eye='#4a7a9a', skin=2, hands=((.02, -.4, 1.08), (.24, -.38, 1.1)), look=(.2, .05), face_=dict(hair='bob'))
    for s_ in (-1, 1):
        bow(headof(G_), (.38 * s_, .06, .5), .32, rot=(.15, 0, -.4 * s_))
    bouquet(G_, (.14, -.44, 1.1), (.35, 0, 0), 7, 1.2, paper='#f6ecd2')
    B = folk((1.42, -.35, 0), -.62, .88, top='#5f8fb8', hair='short', haircol=RUST, smile=1, hs=.44, legs='#3f4a5f', collar_='#fbf7ee', btn=3, hands=((-.15, -.34, 1.0), (.17, -.34, 1.0)), look=(-.15, 0))
    C_ = empty('thx', (.0, -.39, 1.08), (-.12, 0, 0), 1.45, B)
    box('c', (.32, .008, .22), (0, 0, 0), mat('cardw', '#fdfaf2', .5), .002, parent=C_)
    text('t', 'СПАСИБО', .043, (0, -.008, .058), mat('cardr', '#b8232a', .4), (pi / 2, 0, 0), .002, CYR, parent=C_)
    star(.042, .008, goldm(), (-.07, -.008, -.03), (0, 0, 0), C_)
    for i in range(2):
        lathe('cc', [(0, .002), (.03, .002), (.026, .007), (0, .01)], (.03 + .06 * i, -.006, -.02 - .02 * i), mat('carn#c01f2a', '#c01f2a', .6), 20, (pi / 2, 0, 0), parent=C_, wob=lambda q, t: 1 + .18 * math.sin(q * 9))
        tube('cs', [(.03 + .06 * i, -.007, -.05 - .02 * i), (.04 + .05 * i, -.007, -.1)], .003, mat('cstem', '#5f8d55', .55), C_, res=2)
    photo(1, loc=(-.52, .5, .53), rot=(-.25, 0, .25), s=1.0)
    for i in range(3):
        dove((-1.2 + 1.5 * i, 1.6, 4.0 + .3 * (i % 2)), (0, .1, 1.0 + i), .9, .6) if i == 9 else None


BURSTS = [((.3, 20, 15.5), 6.2, ['#ffb02f', '#ff5a2a'], 300), ((-8.2, 22, 12.6), 4.4, ['#ff3f6a', '#ffd25a'], 210), ((8.4, 22, 12.0), 4.4, ['#3fb0f0', '#ffe08a'], 210), ((-6.2, 24, 21.5), 3.6, ['#58d86a', '#fff0a0'], 160), ((7.4, 24, 21.0), 3.8, ['#c07aff', '#ffd25a'], 160)]


def s13(people=True):
    """In the evening, families watch fireworks and spend time together."""
    square(-14, 14, -9, .4, '#b9a48e', '#a8927c')
    balus(-13, 13, .5)
    river(.6, 22, z=-1.2, col='#26386e', bump_=.22)
    box('bank', (90, .6, 1.2), (0, 22.2, -.6), mat('stonew', '#e4dccd', .6, bump=.1, bscale=30), 0)
    soil(y0=22.4)
    E = empty('kn', (0, 0, 0))
    tower((-6.4, 27, 0), .95, lit=1.6)
    wallr(-4.8, 24, 27.2)
    wallr(-24, -8, 27.2)
    church((5.4, 31, 1.0), .95, .12)
    for i, xx in enumerate((-11, -9.3, -3.2, -1.3, .8, 2.7, 8.2, 10.1)):
        roundtree((xx, 25.2 - .3 * (i % 2), 0), 1.1 + .12 * (i % 3), 1.5, 30 + i, n=2600)
    for k, (p, r, c, n) in enumerate(BURSTS):
        T.burst(p, r, c, k + 1, int(n * 1.5), face=(0, -1, 0), s=1.25, droop=.16, r=.0068)
        q = point((p[0], p[1] - 2, p[2]), 2600, c[0], 1.5)
    for o in bpy.data.objects:
        if o.name.startswith('spk'):                                        # small sparks at the ends of the rays
            o.scale = [v * .62 for v in o.scale]
    for x in (-2.75, 2.7):
        lamp((x, -.1, 0), 3.1, 1.0, 2.5)
    if not people:
        return
    up = ((-.24, -.1, .84), (.24, -.1, .84))
    F_ = folk((-.45, -1.2, 0), pi - .12, 1.06, top='#4f6a86', hair='short', haircol=BROWN, hs=.33, legs='#3a3f4c', hands=((-.16, -.24, 1.3), (.16, -.24, 1.3)), elbows=((-1, .1, -.4), (1, .1, -.4)), headrot=(-.16, 0, 0))
    K = folk((-.45, -1.14, 1.0), pi - .3, .62, top='#e3a13c', hair='buns', haircol=CHEST, hs=.5, slim=.5, legs='#fbf7ee', shoe='#c23a3c', pelvis=(0, 0, .82), feet=((-.16, -.3, .42), (.16, -.3, .42)), knees=((-.3, -1, .4), (.3, -1, .4)), hands=((-.4, -.16, 1.5), (.4, -.16, 1.5)), headrot=(-.2, 0, .5))
    M = folk((.52, -1.25, 0), pi + .75, .98, top='#c9605c', hair='long', haircol=CHEST, lady=True, slim=1, skirt=('#c9605c', '#fbf7ee'), skirtz=.24, legs='#e9bd9c', hands=((-.24, -.2, .9), (.24, -.2, .9)), headrot=(-.14, 0, -.5), look=(-.2, .2))
    G_ = folk((-1.55, -1.35, 0), pi - .85, .95, top='#8a5f86', hair='bun', haircol=GREY, old=1, smile=1, lady=True, skirt=('#4d3f5c', '#8a5f86'), skirtz=.2, legs='#b99a86', hands=((-.2, -.3, .96), (.2, -.3, .96)), headrot=(-.14, 0, .4), look=(.2, .2))
    B = folk((1.42, -1.5, 0), pi - .55, .84, top='#4d7f62', hair='short', haircol=RUST, hs=.45, legs='#3f4a5f', hands=((-.34, -.22, 1.3), (.24, -.1, .86)), headrot=(-.14, 0, .75), look=(.25, .2))
    balloons((-.34, -.22, 1.3), ('#c42f2e', '#f3c24a'), .22, .75, parent=B)


# ---------- paragraph 4 ----------
def s14():
    """The way people get together on this day makes it a very special time."""
    square(-20, 20, -12, 14)
    soil(y0=14)
    street(10, True)
    clouds(1)
    tower((.2, 27, 0), 1.0)
    for z, y in ((6.2, 8.5), (5.5, 5.5)):
        garland((-6.5, y, z), (6.5, y, z), 1.0, 26, s=.5, seed=int(z))
    walk = dict(feet=((-.1, .16, .02), (.1, -.24, .03)))
    hp = ((-.02, -.3, .92), (.04, -.32, 1.14))
    up = ((0, -.02, 1), (0, -.02, 1))
    A = folk((-.78, -1.75, 0), .1, .97, top='#8a5f86', hair='bun', haircol=GREY, old=1, smile=1, lady=True, skirt=('#4d3f5c', '#8a5f86'), skirtz=.2, legs='#b99a86', hands=((-.15, -.3, .98), (.15, -.3, .98)))
    photo(1, parent=A, loc=(0, -.34, .9), rot=(-.08, 0, 0), s=1.1)
    V = folk((.42, -1.55, 0), -.06, 1.04, top='#3a4a5e', hair='short', haircol=WHITE, old=1, smile=1.2, hs=.35, eye='#5a7488', legs='#3a3f4c', collar_='#f4f1ea', brow=.3, hands=((-.24, -.12, .84), (.16, -.32, 1.04)), **walk)
    moustache(V); medals(V)
    bouquet(V, (.16, -.33, 1.04), (.25, 0, -.1), 5, 1.1)
    K = folk((-.1, -2.35, 0), .05, .78, top='#fbf7ee', hair=None, haircol=FAIR, smile=1, skirt=('#35548a', '#35548a'), skirtz=.34, legs='#fbf7ee', shoe='#3a2a2a', hs=.46, slim=.5, eye='#4a7a9a', skin=2, hands=((-.2, -.18, .9), (.14, -.32, 1.02)))
    bouquet(K, (.14, -.32, 1.02), (.25, 0, -.1), 3, 1.1)
    sidecap(K, OLIVE, FAIR); pigtails(K, FAIR); collar(K, mat('collar#fbf7ee', '#fbf7ee', .6))
    B = folk((1.32, -2.0, 0), -.22, .84, top='#e3a13c', hair='short', haircol=RUST, hs=.45, legs='#3f4a5f', hands=((-.24, -.2, .9), (.3, -.24, 1.24)), **walk)
    balloons((.3, -.24, 1.24), ('#c42f2e', '#f5f2ea', '#4f86bf'), .23, .95, parent=B)
    F_ = folk((-1.55, -.95, 0), .15, 1.06, top='#4d7f62', hair='short', haircol=DARK, hs=.33, legs='#3a3f4c', collar_='#f4f1ea', btn=4, hands=hp, grips=up, **walk)
    photo(4, parent=F_, loc=(.01, -.33, 1.62), rot=(-.04, 0, 0), s=1.35, pole=.72)
    M = folk((1.45, -.75, 0), -.18, .99, top='#5f8fb8', hair='long', haircol=CHEST, lady=True, slim=1, skirt=('#5f8fb8', '#fbf7ee'), skirtz=.24, legs='#e9bd9c', hands=hp, grips=up)
    photo(3, parent=M, loc=(.01, -.33, 1.66), rot=(-.04, 0, 0), s=1.35, pole=.74)
    S_ = soldier((-.05, -.35, 0), 0, 1.05, CHEST, 'peak', smile=.9, hands=((-.33, -.2, .86), (-.3, -.3, 1.2)), grips=((0, -.1, 1), (0, -.1, 1)), elbows=((-1, .3, -.3), (.5, -.6, -.5)))
    fl = flag((0, 0, 0), 1.5, 1.0, TRI, 2.7, 0, 0, None, 2, r=.02, polec='gold')
    fl.parent = S_
    fl.location, fl.rotation_euler = (-.36, -.15, .5), (.1, -.03, .05)
    for i, (x, y, t, h_, hc, sk, lady, n) in enumerate(((-2.35, .3, '#c9605c', 'long', FAIR, 2, True, 2), (-.95, .75, '#d9c49a', 'short', BROWN, 0, False, 1), (.85, .7, '#b4565c', 'bob', DARK, 1, True, 2), (2.3, .45, '#4f6a86', 'short', CHEST, 0, False, 1))):
        kw = dict(skirt=(t, '#fbf7ee'), skirtz=.24, legs='#e9bd9c') if lady else dict(legs='#4a4f5e', collar_='#f4f1ea')
        P = folk((x, y, 0), -.07 * x, 1.0 if lady else 1.05, top=t, hair=h_, haircol=hc, skin=sk, lady=lady, slim=1 if lady else 0, hs=.36 if lady else .33, hands=hp, grips=up, **kw)
        photo(n, parent=P, loc=(.01, -.33, 1.66), rot=(-.04, 0, 0), s=1.35, pole=.74)


def s15():
    """It is a sad but happy holiday."""
    square(-14, 14, -9, 6)
    soil(y0=6)
    z = steps((0, 4.4, 0), 9, 3.4, 3, .16, .4)
    obelisk((-1.55, 5.0, z), 6.6, 1.5)
    flame((-1.35, 1.3, 0), 1.5)
    for x, y, sd in ((-4.6, 7.8, 1), (1.9, 8.2, 2), (4.0, 7.2, 4)):
        birch((x, y, 0), 7.8, sd, 1.35, 5200)
    lilac((2.9, 3.6, 0), (1.6, 1, 1.45), 1.9, 190, 4, 'l', 1.3)
    A = folk((-.3, -.2, 0), .12, 1.0, top='#6d5a86', hair='bun', haircol=GREY, old=1, smile=1, calm=True, lady=True, skirt=('#4d3f5c', '#6d5a86'), skirtz=.2, legs='#b99a86', hands=((-.16, -.31, 1.0), (.14, -.31, 1.0)), look=(.0, -.06), headrot=(.05, .1, .05), eye='#4f6f86', lids=.34, face_=dict(st=.0062))
    ph = photo(1, parent=A, loc=(-.01, -.36, .91), rot=(-.1, 0, 0), s=1.15)
    sphere('tear', .019, (.2, -.462, -.115), mat('tear', '#d9efff', .04, coat=1, emit='#cfe8ff', estr=.22), (.85, .6, 1.45), parent=headof(A), seg=20)      # a tear
    G_ = folk((.45, -.3, .0), -.3, .82, top='#e58f8a', hair='bob', haircol=CHEST, smile=1.15, skirt=('#e58f8a', '#fbf7ee'), skirtz=.34, legs='#fbf7ee', shoe='#c23a3c', hs=.46, slim=.5, hands=((-.34, -.08, .98), (.3, -.26, 1.18)), elbows=((-.4, .6, -.8), (1, .3, -.4)), headrot=(0, -.16, .1), look=(-.05, .05))
    bow(headof(G_), (.24, -.08, .62), .32, rot=(.1, .3, .2))
    balloons((.3, -.26, 1.18), ('#f5f2ea', '#c42f2e', '#4f86bf'), .22, 1.02, parent=G_)
    clouds(2)


def letter(loc, rot, s=1.0, k=0):
    """A soldier's letter folded to a triangle."""
    E = empty('let', loc, rot, s)
    m = mat('letp', '#e6d3a8', .8, bump=.15, bscale=30, var=.3, vscale=4, color2='#cdb384')
    add('t', [(-.16, -.09, 0), (.16, -.09, 0), (0, .1, 0), (-.16, -.09, .008), (.16, -.09, .008), (0, .1, .008)], [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], m, parent=E)
    for a, b in (((-.15, -.085), (.02, .03)), ((.15, -.085), (-.02, .03))):
        tube('f', [(a[0], a[1], .009), (b[0], b[1], .0095)], .0016, mat('foldl', '#a88c58', .8), E, res=1)
    for i in range(3):
        bars('ink', [((-.02 + .005 * i, -.045 - .016 * i, .009), (.12 - .02 * i, .003, .001))], mat('inkv', '#4a4a78', .7), E)
    lathe('sl', [(0, .0085), (.017, .0085), (.017, .0095), (0, .0095)], (.06, -.03, 0), mat('seal', '#a8343a', .6), 24, parent=E, cap=False)


def s16():
    """Russian people are proud of their history."""
    room(7.4, 2.4, 4.6, '#6f9384', True, None, '#8a5a34')
    Z = .86
    # old photographs on the wall
    for i, (x, z, n, s_) in enumerate(((-1.4, 2.3, 2, 2.0), (-.74, 2.72, 1, 1.75), (.02, 2.5, 4, 2.4), (.78, 2.7, 3, 1.8), (1.44, 2.28, 1, 2.0))):
        photo(n, loc=(x, 2.34, z - .1), rot=(.1, 0, 0), s=s_, frame=('#6e4426', '#8a5a2c')[i % 2])
    w_ = wood('shelf', '#b9763c', '#8a5228', coat=.3)
    box('tb', (4.4, 1.35, .07), (0, -.1, Z - .035), wood('tablew', '#a8683a', '#74421e', coat=.7, rough=.25), .02)
    box('ta', (4.1, .05, .16), (0, -.68, Z - .15), w_, .01)
    # the album
    B = empty('alb', (-.1, -.28, Z), (0, 0, 0), 1.25)
    cv = mat('albc', '#7a2430', .5, coat=.3, bump=.2, bscale=50)
    for sd in (-1, 1):
        box('c', (.47, .62, .015), (sd * .24, 0, .008), cv, .004, parent=B)
        for j in range(3):
            grid('p', 12, 3, lambda u, v, j=j, sd=sd: (sd * .455 * u, -.295 + .59 * v, .018 + .03 * math.sin(min(1, u * 1.5 + .12) * pi) ** .7 * (1 - .15 * j) + .002 * (3 - j)), mat('albp', '#e9dcc0', .8), parent=B)
        for k, (x, y, n) in enumerate(((.13, .12, 1 + (sd > 0) * 2), (.33, .1, 2 + (sd > 0) * 2), (.15, -.16, 4 - (sd > 0) * 2), (.34, -.15, 3 - (sd > 0) * 2))):
            m = imgmat('port%d' % n, os.path.join(PORTRAITS, 'portrait%d.png' % n), .35, coat=.5)
            z_ = .034 + .03 * math.sin(min(1, x / .455 * 1.5 + .12) * pi) ** .7
            o = add('ph', [(-.072, -.095, 0), (.072, -.095, 0), (.072, .095, 0), (-.072, .095, 0)], [(0, 1, 2, 3)], m, parent=B, loc=(sd * x, y, z_ + .006), rot=(0, 0, .05 * (-1) ** k))
            uv = o.data.uv_layers.new()
            for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
                uv.data[i].uv = q
            add('pb', [(-.08, -.103, 0), (.08, -.103, 0), (.08, .103, 0), (-.08, .103, 0)], [(0, 1, 2, 3)], mat('pbw', '#fbf6e8', .6), parent=B, loc=(sd * x, y, z_ + .004), rot=(0, 0, .05 * (-1) ** k))
    # medals on velvet
    C_ = empty('vel', (.96, -.22, Z), (0, 0, -.2), .8)
    box('v', (.62, .46, .05), (0, 0, .025), mat('velvet#5a1a2c', '#5a1a2c', .6, sheen=1), .02, parent=C_)
    for i in range(6):
        medal(C_, (-.2 + .2 * (i % 3), .12 - .2 * (i // 3), .062), (-pi / 2, 0, 0), i, 2.4, i % 2)
    letter((-.94, -.44, Z), (0, 0, .35), 1.3)
    letter((-1.02, -.14, Z + .006), (0, 0, -.5), 1.3, 1)
    letter((-.86, -.28, Z + .012), (0, 0, 1.3), 1.25, 2)
    L_ = empty('lampt', (1.3, .3, Z), (0, 0, 0), 1.1)                         # a lamp with a green shade
    lathe('lb', [(0, 0), (.13, 0), (.135, .02), (.03, .05), (.018, .09), (.018, .42)], (0, 0, 0), goldm(), 36, parent=L_)
    lathe('ls', [(.06, .6), (.1, .58), (.21, .44), (.215, .42), (.2, .435), (.09, .565)], (0, 0, 0), mat('shade', '#2f7a58', .15, coat=1, trans=.25, emit='#3f9a68', estr=.35), 48, parent=L_, cap=False)
    sphere('bulb', .05, (0, 0, .46), mat('bulbm', '#fff2cf', .3, emit='#ffe2a0', estr=9), parent=L_, seg=20)
    point((1.3, .2, Z + .44), 14, '#ffd08a', .08)
    # grandfather, the boy in his cap, the girl
    V = folk((-.22, .95, 0), .0, 1.04, top='#3a4a5e', hair='short', haircol=WHITE, old=1, smile=1, hs=.35, eye='#5a7488', legs_on=False, collar_='#f4f1ea', brow=.3, hands=((-.3, -.66, 1.0), (.26, -.62, 1.0)), elbows=((-1, .1, -.4), (1, .1, -.4)), grips=((.8, -.3, .3), (.8, .3, .3)), look=(-.1, -.28), headrot=(.1, 0, -.06))
    moustache(V); medals(V)
    B_ = folk((-.9, .66, .16), .3, .9, top='#fbf7ee', hair=None, haircol=CHEST, smile=1, hs=.45, legs_on=False, collar_='#fbf7ee', btn=3, hands=((-.14, -.4, .96), (.24, -.42, .96)), grips=((1, 0, 0), (1, 0, 0)), look=(.18, -.25), headrot=(.06, 0, .06))
    sidecap(B_, OLIVE, CHEST)
    G_ = folk((.66, .68, .18), -.3, .86, top='#d9838c', hair='buns', haircol=FAIR, smile=1, hs=.46, slim=.5, eye='#4a7a9a', skin=2, skirt=('#d9838c', '#fbf7ee'), legs_on=False, hands=((-.24, -.42, .98), (.14, -.42, .98)), grips=((1, 0, 0), (1, 0, 0)), look=(-.15, -.25), headrot=(.06, 0, -.06))


def cover():
    """The square on the morning of the 9th of May."""
    square(-30, 30, -12, 7)
    soil(y0=7)
    kremlin(4.0, 30, 1.25)
    z = steps((4.9, 2.6, 0), 6.0, 4.0, 3, .17, .4)
    statue((4.9, 3.4, z), 1.2, -.08, ped=(1.6, 1.6, 1.75))
    flame((4.9, -.65, 0), 1.35)
    for i, (x, y) in enumerate(((1.35, 3.4), (.1, 4.2), (8.4, 3.6), (9.7, 4.4))):
        flag((x, y, 0), 1.9, 1.35, TRI if i % 2 else ('#b8232a',), 6.3 - .35 * (i % 2), 0, 0, None, i, r=.04, star_=i % 2 == 0)
    lilac((-1.9, 4.4, 0), (1.6, 1.1, 1.5), 2.0, 190, 3, 'l', 1.35)
    lilac((-4.6, 5.2, 0), (1.6, 1.1, 1.5), 1.9, 170, 5, 'w', 1.35)
    lilac((11.4, 4.2, 0), (1.7, 1.1, 1.5), 2.0, 180, 6, 'l', 1.35)
    for x, y, sd in ((-3.2, 8, 1), (-6.2, 9, 2), (-9.4, 9.5, 3), (12.6, 8, 4), (-12.8, 9, 5)):
        birch((x, y, 0), 8.4, sd, 1.45, 5600)
    flowerbed(1.2, 8.6, -2.35, -1.7, 210, ['#f5f0e2', '#c8262e', '#f0c24a', '#c8262e', '#f5f0e2'], 4)
    for i, (x, y, zz, k) in enumerate(((2.5, 1, 6.5, .9), (7.0, .6, 7.3, .5), (-1.2, .4, 6.2, 1.0), (9.3, .2, 7.0, .35))):
        dove((x, y, zz), (.1, .2 * (-1) ** i, (1.0, -1.1, 2.2, -2.4)[i]), 1.45, k)
    clouds(1, 60)
    A = folk((.98, -7.9, 0), .2, .97, top='#8a5f86', hair='bun', haircol=GREY, old=1, smile=1, calm=True, lady=True, skirt=('#4d3f5c', '#8a5f86'), skirtz=.2, legs='#b99a86', hands=((-.15, -.3, .98), (.15, -.3, .98)))
    photo(1, parent=A, loc=(0, -.34, .9), rot=(-.08, 0, 0), s=1.1)
    K = folk((1.62, -8.2, 0), .1, .78, top='#fbf7ee', hair=None, haircol=FAIR, smile=1, skirt=('#35548a', '#35548a'), skirtz=.34, legs='#fbf7ee', shoe='#3a2a2a', hs=.46, slim=.5, eye='#4a7a9a', skin=2, hands=((-.2, -.18, .9), (.14, -.3, 1.0)))
    sidecap(K, OLIVE, FAIR); pigtails(K, FAIR); collar(K, mat('collar#fbf7ee', '#fbf7ee', .6))
    bouquet(K, (.14, -.3, 1.0), (.25, 0, -.1), 3, 1.1)
    V = folk((3.45, -7.9, 0), -.2, 1.04, top='#3a4a5e', hair='short', haircol=WHITE, old=1, smile=1.2, hs=.35, eye='#5a7488', legs='#3a3f4c', collar_='#f4f1ea', brow=.3, hands=((-.24, -.12, .84), (.16, -.32, 1.04)))
    moustache(V); medals(V)
    bouquet(V, (.16, -.33, 1.04), (.25, 0, -.1), 5, 1.1)
    B = folk((4.15, -8.1, 0), -.3, .84, top='#e3a13c', hair='short', haircol=RUST, hs=.45, legs='#3f4a5f', hands=((-.24, -.2, .9), (.3, -.24, 1.24)))
    balloons((.3, -.24, 1.24), ('#c42f2e', '#f5f2ea', '#4f86bf'), .25, 1.0, parent=B)


DAY = dict(w=[(-1, '#a89f86'), (-.02, '#fff1d6'), (.25, '#dfeaf4'), (1, '#93c0ea')], ws=.62, sun=((.5, .8, -.66), 3.5, '#ffedd0', 3))
WARM = dict(w=[(-1, '#a88f76'), (-.02, '#ffe2b8'), (.3, '#f6dcc6'), (1, '#a9bfe6')], ws=.58, sun=((.62, .7, -.5), 3.3, '#ffd9a6', 4))
ROOM = dict(w=[(-1, '#a89f86'), (-.02, '#fff1d6'), (.25, '#dfeaf4'), (1, '#93c0ea')], ws=.75, sun=((-.35, -.75, -.6), 2.6, '#fff0d4', 3))
NIGHT = dict(w=[(-1, '#3a3358'), (-.02, '#a8708c'), (.25, '#5f559a'), (1, '#2c3478')], ws=.42, sun=((.5, .8, -.6), .3, '#a9b4ff', 8))
LAMPS = dict(w=[(-1, '#8a7a60'), (0, '#ffe6bc'), (1, '#e6ddd0')], ws=.5, sun=((.5, .8, -.9), .5, '#ffe6c0', 20))
FILL = ((-3.2, -5.2, 4.0), (0, 0, 1.1), 2.8, 190, '#fff1de')
VIEW = {
    # light, camera, aim, lens, exposure, area lights
    's1': (DAY, (0, -8.6, 1.45), (0, -4.95, 0, .05), 32, .1, (FILL,)),
    's2': (DAY, (0, -6.9, 1.6), (0, -2.2, 0, .05), 34, .1, (FILL,)),
    's3': (DAY, (-.3, -8.2, 1.35), (0, -3.1, 0, .04), 33, .1, (FILL,)),
    's4': (DAY, (-.05, -6.3, 1.6), (.05, -2.85, 0, .03), 36, .1, (FILL,)),
    's5': (DAY, (-.3, -6.6, 1.7), (-.3, -2.15, 0, .04), 34, .1, (FILL,)),
    's6': (DAY, (.1, -5.6, 1.6), (.12, -1.1, 0, .05), 33, .1, (FILL,)),
    's7': (LAMPS, (0, -5.6, 1.45), (0, -1.5, 0, .04), 37, .05, (((-3.4, -5.6, 4.6), (0, 0, 1), 2.2, 520, '#ffe6c4'), ((3.6, -4.8, 4.4), (0, 0, 1), 2.0, 260, '#ffd2a6'), ((0, .6, 6.2), (0, 1.9, 2.6), 2.0, 260, '#fff0d0'))),
    's8': (ROOM, (.05, -3.2, 2.4), (.05, -.57, .7, .0), 41, -.02, (((0, 3.4, 5.2), (0, 7, .2), 3.4, 900, '#fff4e0'), ((-2.8, -3.4, 3.1), (0, .3, 1.1), 2.2, 150, '#ffeed8'), ((2.8, -2.6, 2.8), (0, .3, 1.1), 1.8, 80, '#ffdcb4'))),
    's9': (DAY, (-.1, -7.0, 1.8), (.06, -2.35, 0, .04), 32.6, .1, (FILL,)),
    's10': (ROOM, (.3, -4.9, 2.3), (.25, -1.6, 0, .02), 34, .1, (((-.5, 3.4, 6.5), (-.5, 9, .8), 4.0, 1500, '#fff4e0'), ((-2.4, -4.2, 3.2), (0, 0, .9), 2.4, 240, '#ffeed8'), ((3.0, -3.2, 2.8), (-.6, 0, .9), 1.8, 100, '#ffdcb4'))),
    's11': (DAY, (-.3, -5.9, 1.5), (.05, -1.25, 0, .04), 35, .1, (FILL,)),
    's12': (DAY, (.35, -4.6, 1.45), (.35, -.9, 0, .04), 36, .1, (FILL,)),
    's13': (NIGHT, (-.05, -5.6, 1.5), (-.05, -1.75, 0, .03), 28, .3, (((-3.4, -5.2, 4.2), (0, -1.2, 1.0), 2.4, 150, '#ffb98a'), ((4.0, -3.6, 3.0), (.2, -1.2, 1), 2.0, 90, '#9fb4ff'))),
    's14': (DAY, (0, -6.6, 1.75), (0, -2.6, 0, .03), 35, .1, (FILL,)),
    's15': (WARM, (.05, -3.6, 1.45), (.08, -.35, .42, .0), 52, .1, (((-2.6, -3.6, 3.2), (0, 0, 1.2), 2.0, 110, '#ffedd6'),)),
    's16': (LAMPS, (0, -3.4, 2.2), (0, -.78, .78, .0), 41, .1, (((-2.6, -3.0, 3.4), (-.2, .4, 1.1), 2.0, 230, '#ffe6c4'), ((2.8, -2.2, 3.0), (.2, .4, 1.1), 1.6, 110, '#ffd2a0'))),
    'cover': (DAY, (1.2, -14.5, 1.95), (1.2, -8.45, 0, .05), 30, .1, (((-3, -14, 5), (2.5, -8, 1), 3, 420, '#fff1de'),)),
    'tv': (DAY, (-.1, -8.4, 2.0), (-.05, -2.5, 0, .04), 33, .1, (FILL,)),
}


def crop():
    if os.environ.get('CROP'):
        c = [float(v) for v in os.environ['CROP'].split(',')]
        q = bpy.context.scene.render
        q.use_border = q.use_crop_to_border = True
        q.border_min_x, q.border_max_x, q.border_min_y, q.border_max_y = c[0], c[1], 1 - c[3], 1 - c[2]


if __name__ == '__main__':
    k, out, w, h, spp = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6])
    t = time.time()
    reset(3)
    L, cam, aim, lens, ex, areas = VIEW[k]
    (s9 if k == 'tv' else globals()[k])()
    world(L['w'], L['ws'])
    sun(*L['sun'])
    for a in areas:
        area(*a)
    if len(aim) == 4:                                                        # (x, y, z, share of the height from the bottom)
        x, y, z, f = aim
        half = 18 / lens * (h / max(w, h))
        pitch = math.atan2(z - cam[2], y - cam[1]) + math.atan((1 - 2 * f) * half)
        aim = (x, 0, cam[2] - cam[1] * math.tan(pitch))
    camera(cam, aim, lens, focus=(aim[0], -.7, 1.1) if k != 'cover' else None, fstop=7)
    setup(w, h, spp, ex)
    crop()
    print('build', round(time.time() - t), 'objects', len(bpy.data.objects), flush=True)
    render(out, alpha=True)
    print('all', round(time.time() - t))
