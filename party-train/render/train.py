"""the party train: an engine, carriages, the track, the smoke — and the owl who looks after the tickets"""
from stops2 import *
PLUM, GOLD, CREAM, ROSE = '#4a3f63', '#e3b866', '#fbf2df', '#b8436a'
rbox = lambda c, h, r: box(c, h, r)
def wheel(N, p, r=.17, c=ROSE, hub=GOLD, n=8):
    """a toy wheel; it turns round its y axis"""
    K = Node(N, p); f = np.hypot; K.add(uni(cut(cyl((0, 0, 0), r, .030, .008, ax=1), cyl((0, 0, 0), r * .74, .06, .004, ax=1)), *[cap((0, 0, 0), (r * .80 * cos(a), 0, r * .80 * sin(a)), r * .075) for a in np.arange(n) * TAU / n], k=.012), c, 'gloss', .007)
    K.add(cut(cyl((0, .004, 0), r * 1.03, .020, .006, ax=1), cyl((0, 0, 0), r * .90, .06, .004, ax=1)), PLUM, 'clay', .007); K.add(uni(cyl((0, -.012, 0), r * .24, .030, .010, ax=1), sph((0, -.036, 0), r * .13), k=.01), hub, 'brass', .006); return K
def arch(x, z, w, h, r=.07, d=.5): return lambda P: np.maximum(both(lambda Q: np.hypot(np.maximum(np.abs(Q[:, 0] - x) - (w - r), 0), np.maximum(np.abs(Q[:, 2] - z) - (h - r), 0)) - r + np.minimum(np.maximum(np.abs(Q[:, 0] - x) - (w - r), np.abs(Q[:, 2] - z) - (h - r)), 0), lambda Q: np.abs(Q[:, 1]) - d)(P), -9)
def carriage(N, x, c, L=1.9, wins=(-.45, .45), ww=.33, wh=.25, wz=.945, cream=CREAM, light=6, bunt=True, roof='#efe0c4', D=.31):
    """floor .36, eaves 1.25, crown 1.42"""
    K = Node(N, (x, 0, 0)); h = L / 2; out = box((0, 0, .80), (h, D, .45), .05); inn = box((0, .0, .82), (h - .035, D - .035, .47), .03); F = cut(out, inn)
    for w in wins: F = cut(F, both(arch(w, wz, ww, wh, .08), half(1, 0, 1)), .006)
    K.add(F, mixc(c, (cream, lambda P: ss(.640, .650, P[:, 2]))), 'gloss', .011); K.add(uni(box((0, -D - .002, .645), (h - .02, .008, .013), .004), box((0, -D - .002, .405), (h - .05, .006, .008), .003)), GOLD, 'brass', .006)
    for w in wins: K.add(cut(arch(w, wz, ww + .030, wh + .030, .10, .018), arch(w, wz, ww - .002, wh - .002, .08, .3)), c, 'gloss', .006).obs[-1]; n = K.obs[-1]; n.data.transform(Matrix.Translation((0, -D - .006, 0)))
    K.add(both(ell((0, 0, 1.10), (h * 4, D * 1.32, .33)), lambda P: np.maximum(np.abs(P[:, 0]) - h - .035, 1.245 - P[:, 2]), .03), roof, 'gloss', .010); K.add(box((0, -D - .036, 1.262), (h + .030, .016, .018), .010), c, 'gloss', .007); [K.add(both(ell((0, 0, 1.10), (h * 4, D * 1.32 + .012, .342)), lambda P, q=q: np.maximum(np.abs(P[:, 0] - q) - .012, 1.25 - P[:, 2]), .006), '#e2cfa8', 'gloss', .008) for q in np.linspace(-h * .72, h * .72, 5)]
    K.add(box((0, 0, .335), (h - .04, D * .86, .045), .015), PLUM, 'clay', .010); [K.add(uni(cyl((s * (h + .03), -.12, .335), .018, .05, .004, ax=0), cyl((s * (h + .075), -.12, .335), .045, .012, .008, ax=0), k=.01), GOLD, 'brass', .006) for s in (-1, 1)]
    W_ = [wheel(K, (s * h * .60, -D * .80, .17), .17) for s in (-1, 1)] + [wheel(K, (s * h * .60, D * .80, .17), .17) for s in (-1, 1)]
    slab(K, (0, D - .05, .95), (h - .06, .004, .28), '#ffd79a', 'glow:.55', .004)
    if bunt: garland(K, (-h + .05, -D - .062, 1.255), (h - .05, -D - .062, 1.255), 11, .055, lambda p, i: flag(K, p, ['#c8506a', '#f2c24e', '#4f86a8', '#5f9f6a', '#e58a3a'][i % 5], .060))
    K.W = W_; K.light = light; return K
def engine(N, x, c='#3f7a86', wh=True, hat=True):
    """the engine looks along +x: chimney, dome, cab"""
    K = Node(N, (x, 0, 0)); R, z0 = .345, .80
    K.add(box((.02, 0, .365), (.98, .27, .055), .02), PLUM, 'clay', .010); K.add(box((.10, 0, .435), (.86, .335, .018), .010), ROSE, 'gloss', .008)
    K.add(cyl((.24, 0, z0), R, .50, .030, ax=0), c, 'gloss', .010); [K.add(tor((q, 0, z0), R + .002, .011, 0), GOLD, 'brass', .007) for q in (-.02, .26, .54)]
    K.add(cyl((.74, 0, z0), R * .985, .155, .035, ax=0), PLUM, 'gloss', .009); K.add(cyl((.895, 0, z0), R * .78, .022, .016, ax=0), '#5d5179', 'gloss', .008); K.add(tor((.905, 0, z0), R * .78, .014, 0), GOLD, 'brass', .007)
    star = lambda P: both(lambda Q: star3_(np.stack([Q[:, 1], Q[:, 0], Q[:, 2] - z0], 1), .17), lambda Q: np.abs(Q[:, 0] - .925) - .016, .012)(P); K.add(star, GOLD, 'brass', .006)
    K.add(uni(box((.40, 0, .53), (.13, .20, .09), .02), box((.76, 0, .50), (.12, .20, .08), .02), k=.02), PLUM, 'clay', .012)
    ch = K.add(uni(cyl((.72, 0, 1.24), .075, .16, .01, .090), cyl((.72, 0, 1.12), .115, .03, .02), k=.02), PLUM, 'gloss', .008); K.add(uni(cyl((.72, 0, 1.425), .100, .045, .012, .135), k=0), ROSE, 'gloss', .008); K.add(tor((.72, 0, 1.465), .128, .013), GOLD, 'brass', .007); K.add(cyl((.72, 0, 1.470), .115, .003, .001), '#2a2238', 'clay', .008)
    K.add(uni(ell((.36, 0, 1.165), (.125, .125, .13)), cyl((.36, 0, 1.13), .150, .018, .01), k=.02), GOLD, 'brass', .008)
    if hat: partyhat(Node(K, (.36, 0, 0)), 1.262, '#c8506a', CREAM, .86, (0, 9, 0))
    K.add(uni(cyl((.90, 0, 1.215), .070, .045, .012, ax=0), box((.86, 0, 1.15), (.025, .03, .05), .008), k=.01), GOLD, 'brass', .007); K.add(ell((.948, 0, 1.215), (.018, .056, .056)), '#fff2c0', 'glow:3', .006)
    cab = cut(box((-.60, 0, .94), (.335, .335, .52), .04), box((-.60, 0, .98), (.300, .300, .54), .02)); cab = cut(cab, both(arch(-.60, 1.16, .205, .20, .08), half(1, 0, 1)), .006); cab = cut(cab, box((-.24, -.17, 1.27), (.12, .09, .10), .03)); cab = cut(cab, box((-.24, .17, 1.27), (.12, .09, .10), .03))
    K.add(cab, mixc(c, (CREAM, lambda P: ss(.885, .895, P[:, 2]))), 'gloss', .010); K.add(uni(box((-.60, -.340, .89), (.31, .008, .013), .004), box((-.60, -.340, .50), (.29, .006, .008), .003)), GOLD, 'brass', .006); o = K.add(cut(arch(-.60, 1.16, .235, .23, .10, .018), arch(-.60, 1.16, .203, .198, .08, .3)), c, 'gloss', .006).obs[-1]; o.data.transform(Matrix.Translation((0, -.340, 0)))
    K.add(both(ell((-.60, 0, 1.28), (1.9, .46, .32)), lambda P: np.maximum(np.abs(P[:, 0] + .60) - .42, 1.455 - P[:, 2]), .03), ROSE, 'gloss', .010); K.add(box((-.60, -.395, 1.470), (.415, .014, .016), .008), GOLD, 'brass', .007); slab(K, (-.60, .285, 1.14), (.28, .004, .28), '#ffd79a', 'glow:.55', .004)
    K.add(uni(*[cap((.95, y, .42), (1.17, y * .52, .13), .020) for y in np.linspace(-.27, .27, 7)], box((.965, 0, .415), (.022, .30, .026), .008), k=.006), ROSE, 'gloss', .008); [K.add(uni(cyl((1.0, y, .50), .022, .05, .004, ax=0), cyl((1.055, y, .50), .058, .014, .010, ax=0), k=.01), GOLD, 'brass', .007) for y in (-.20, .20)]
    wl = [wheel(K, (q, s * .285, r), r, n=k) for s in (-1, 1) for q, r, k in ((-.58, .27, 10), (.04, .27, 10), (.62, .18, 8))]; rod = Node(K); rod.add(uni(cap((-.58, -.345, 0), (.04, -.345, 0), .020), *[cyl((q, -.345, 0), .040, .014, .006, ax=1) for q in (-.58, .04)], k=.01), GOLD, 'brass', .007)
    K.W = wl; K.rod = rod; K.smoke = Vector((.72, 0, 1.50)); return K
def roll(K, a):
    """all the wheels turn by a (radians) for a wheel of .27"""
    for w, r in zip(K.W, [.27, .27, .18] * 2 if hasattr(K, 'rod') else [.17] * 4): w.r = (0, math.degrees(a * (.27 / r if hasattr(K, 'rod') else round(.27 / r))) if r != .18 else math.degrees(a * 2), 0)
    if hasattr(K, 'rod'): K.rod.p = (.115 * cos(-a), 0, .27 + .115 * sin(-a))
def track(N, x0, x1, y=0, gauge=.255, stones=260, seed=2, s=.05):
    L, m = (x1 - x0) / 2, (x0 + x1) / 2; K = Node(N, (m, y, 0)); r = np.random.default_rng(seed); K.add(grow(box((0, 0, -.055), (L, .52, .045), .03), lambda P: .012 * noise(P, 16)), mixc('#b7a48e', ('#94816f', lambda P: ss(-.1, .7, noise(P, 26, 3.)))), 'felt', .016, lo=-4, hi=4)
    for i in range(int(2 * L / .24) + 1): slab(K, (-L + i * .24, 0, .002), (.055, .42, .020), ['#8a5f47', '#7d5540', '#96684d'][i % 3], 'wood', .010)
    for s_ in (-1, 1): K.add(uni(box((0, s_ * gauge, .052), (L, .022, .012), .006), box((0, s_ * gauge, .030), (L, .010, .022), .004), k=.006), '#9aa0b4', 'brass', .010, lo=-4, hi=4)
    for i in range(stones): k = Node(K, (r.uniform(-L, L), r.choice((-1, 1)) * r.uniform(.40, .52), r.uniform(-.012, .008)), tuple(r.uniform(0, 180, 3)), r.uniform(.7, 1.3)); k.add(ell((0, 0, 0), (.024, .018, .015)), ['#cbb9a2', '#a8957f', '#dccdb8'][i % 3], 'clay', .009, nrm=False)
    return K
def puffs(N, n=6, r0=.10, seed=3):
    """round woolly clouds that leave the chimney; returns move(t, place)"""
    r = np.random.default_rng(seed); L = []
    for i in range(n): k = Node(N); k.add(uni(*[sph(tuple(v), q) for v, q in [((0, 0, 0), .80)] + [((.62 * cos(a), .35 * sin(a * 2), .50 * sin(a)), r.uniform(.42, .58)) for a in np.arange(6) * TAU / 6 + i]], k=.12), '#ffffff', 'felt', .06); L.append(k)
    def move(t, p, drift=(-1.0, .2, .62)):
        for i, k in enumerate(L): u = (t + i / n) % 1; s = (r0 * (.55 + 2.1 * u ** .75)) * ss(0, .10, u) * (1 - ss(.80, 1., u)); k.s = max(s, .0005); k.p = tuple(Vector(p) + Vector((drift[0] * u ** 1.25, drift[1] * u, drift[2] * u ** .62 + .06 * sin(6 * u + i)))); k.r = (0, 60 * u * (-1) ** i, 0)
    return move
def owlbird(N, p, s_=1., turn=0, cap_='#3f6b8f'):
    """the ticket owl: a peaked cap, a satchel strap; returns body, head, eyes, wings"""
    C, Cr = '#8a6a4a', '#f3e4c8'; B = Node(N, p, (0, 0, turn), s_); bod = uni(ell((0, .02, .32), (.215, .19, .29)), k=0); B.add(bod, mixc(C, (Cr, lambda P: ss(1.1, .9, np.hypot(P[:, 0] / .15, (P[:, 2] - .28) / .22)) * (P[:, 1] < 0)), ('#c9a37a', lambda P: ss(1.1, .9, np.hypot(P[:, 0] / .15, (P[:, 2] - .28) / .22)) * (P[:, 1] < 0) * ss(.45, .6, np.sin(P[:, 2] * 70) * np.cos(P[:, 0] * 50)) * .8)), 'skin', .009, Fur(30000, .040, .32, (0, .1, -1), clump=.85, k=6, r=.0021)); hd = Node(B, (0, -.02, .53)); F = uni(ell((0, 0, .13), (.225, .19, .185)), mir(ell((.085, -.10, .135), (.100, .075, .105))), k=.05)
    E = face(hd, F, mixc(C, (Cr, lambda P: ss(1.1, .92, np.hypot((np.abs(P[:, 0]) - .085) / .092, (P[:, 2] - .135) / .100)) * (P[:, 1] < -.03)), ('#6a4c34', lambda P: ss(1.15, 1.02, np.hypot((np.abs(P[:, 0]) - .085) / .108, (P[:, 2] - .135) / .116)) * ss(.98, 1.06, np.hypot((np.abs(P[:, 0]) - .085) / .100, (P[:, 2] - .135) / .108)) * (P[:, 1] < -.03))), (.083, .145, .060, '#d98f20', dict(lid=.10, lidcol='#b08a60')), None, None, 42000, .030, front=.35)
    hd.add(chain(spline([(0, on(F, 0, .10)[1] + .01, .115), (0, on(F, 0, .10)[1] - .030, .095), (0, on(F, 0, .10)[1] - .030, .055)], 5), list(np.linspace(.026, .006, 11)), .01), '#e0a03c', 'gloss', .004); [hd.add(ell((s * .150, -.01, .305), (.030, .022, .085), (0, s * 28, 0)), C, 'skin', .005, Fur(3500, .034, .3, (s * .4, 0, 1), clump=.9)) for s in (-1, 1)]
    wg = {}
    for s in (-1, 1): w = Node(B, (s * .195, .02, .44)); w.add(uni(ell((s * .010, 0, -.12), (.042, .100, .16)), *[ell((s * .012, .02 + .02 * i, -.22 - .028 * i), (.020, .044, .10), (12, 0, 0)) for i in range(3)], k=.02), mixc('#7a5a3e', (C, lambda P: ss(-.1, .3, np.sin(P[:, 2] * 60)))), 'skin', .007, Fur(9000, .030, .22, (0, .1, -1), clump=.9, k=6)); wg[s] = w
    [B.add(uni(*[cap((s * .075, -.07, .030), (s * .075 + d * .034, -.160, .016), .020, .014) for d in (-1, 0, 1)], k=.015), '#e0a03c', 'clay', .005) for s in (-1, 1)]
    B.add(both(cut(grow(bod, .046), grow(bod, .020)), lambda P: np.abs((P[:, 0] * .80 + (P[:, 2] - .33) * .60)) - .020, .004), '#8a4f30', 'gloss', .006); bg_ = Node(B, (.215, -.10, .19), (0, 0, 40)); bg_.add(uni(box((0, 0, 0), (.070, .030, .055), .012), box((0, -.012, .022), (.074, .030, .034), .010), k=.004), '#a5643c', 'gloss', .005); bg_.add(sph((0, -.045, .0), .012), GOLD, 'brass', .004)
    q = Node(hd, (0, -.005, .262), (-7, 0, 0)); q.add(uni(cyl((0, 0, .020), .150, .030, .012, .165), ell((0, .01, .058), (.182, .172, .036)), k=.015), cap_, 'felt', .006); q.add(cyl((0, 0, .010), .158, .016, .006), '#2f3f5f', 'gloss', .006); q.add(both(ell((0, -.115, -.008), (.135, .100, .030)), lambda P: np.maximum(P[:, 1] + .09, -.014 - P[:, 2]), .006), '#2a2238', 'gloss', .005); q.add(star3_x, GOLD, 'brass', .004)
    return NS(B=B, hd=hd, E=E, wg=wg)
star3_x = lambda P: both(lambda Q: star3_(np.stack([Q[:, 0], Q[:, 1], Q[:, 2] - .034], 1), .034), lambda Q: np.abs(Q[:, 1] + .168) - .010, .004)(P)

def seat(K, B, x, y=.02, z=.36, turn=0, lean=0):
    """an animal stands inside a carriage behind the window"""
    B.b.root.parent = K; B.b.root.p = (x, y, z); B.b.root.r = (0, 0, turn); B.b.body.r = (lean, 0, 0); hx, hy, hz = B.head.p; B.head.p = (hx, hy - .004 * lean, hz); [setattr(l, 's', .001) for l in B.b.L.values()] if lean else None; return B

def sill(K, B, xl=None, xr=None, zl=.70, zr=.70, y=-.345, eL=(.8, .1, -.5), eR=(-.8, .1, -.5)):
    """the paws of a passenger: on the window frame or in the air (places in the space of the carriage)"""
    W_ = K.world(); f = lambda x, z: None if x is None else W_ @ Vector((x, y, z)); reach(B.b, f(xl, zl), f(xr, zr), W_.to_3x3() @ Vector(eL), W_.to_3x3() @ Vector(eR))
def platform(N, y, x0, x1, h=.20, d=.55, tilt=0):
    K = Node(N, ((x0 + x1) / 2, y, 0), (0, 0, tilt)); L = (x1 - x0) / 2; slab(K, (0, 0, h / 2), (L, d, h / 2), '#cbb7a4', 'matte', .012); slab(K, (0, 0, h + .012), (L + .02, d + .025, .018), '#e8d9c4', 'matte', .010); slab(K, (0, -d + .06, h + .033), (L, .030, .004), '#f2c24e', 'matte', .002); return K
def station(N, x, y, z=0.):
    """a small station house with a clock"""
    K = Node(N, (x, y, z)); cottage(K, 0, 0, .74, 1.42, '#f0dcb8', roof='#a5566a', door='#3f7a86', snow=False, seed=1, g=1.1); k = Node(K, (0, -.30, 1.70), (0, 0, 0), 1.35); k.add(cyl((0, 0, 0), .150, .030, .010, ax=1), mixc('#3f7a86', ('#fdf6e6', lambda P: ss(.122, .118, np.hypot(P[:, 0], P[:, 2])))), 'gloss', .007); k.add(uni(cap((0, -.036, 0), (0, -.036, .085), .007), cap((0, -.036, 0), (.050, -.036, .028), .009), sph((0, -.036, 0), .013)), PLUM, 'gloss', .004); [k.add(sph((.100 * sin(i * TAU / 12), -.032, .100 * cos(i * TAU / 12)), .007 if i % 3 else .011), PLUM, 'gloss', .004) for i in range(12)]; return K
def cover(port=False):
    """the station: everybody is on board"""
    N = Node(); back(skyimg('#4f98d4', '#a3d5ef', '#fdf0d6', .76, ((3.0, 4.0, .34), (7.9, 4.3, .40), (5.4, 3.7, .24), (9.5, 3.5, .26), (6.6, 1.6, .36), (4.4, 2.3, .28)), w=12.6, h=7.2, n=460), 4.6, 12.6, 7.2, -.6); world('#cfe3f4', .62)
    area((-3.6, -5.2, 5.0), (0, .4, .6), 1.6, 560, (1, .94, .82)); area((4.6, -5.6, 3.0), (0, .4, .6), 4, 300, (.90, .94, 1)); area((-.8, -3.4, .95), (-.3, .3, .95), 1.5, 60, (1, .93, .82)); area((-3.5, 4., 3.4), (0, 0, .8), 1.6, 150, (1, .95, .85)); area((3.5, 4., 3.4), (0, 0, .8), 1.6, 150, (1, .95, .85)); act(False)
    G = Node(N, (0, 1.3, -.10)); G.add(both(lambda P: (P[:, 2] - .03 * noise(P * V(1, 1, 0), 1.3)) * .9, box((0, 0, -.1), (5.4, 3.6, .14), .02)), mixc('#79ad54', ('#97c667', lambda P: ss(-.2, .6, noise(P * V(1, 1, 0), 2.1)))), 'felt', .05, Fur(120000, .060, .72, (0, -.1, 1), lambda P: (P[:, 2] > -.05) * (ss(3.6, -2.2, P[:, 1]) + .12), r=.0036, clump=.7), lo=(-5.6, -3.8, -.4), hi=(5.6, 3.8, .4))
    for x, y, z, rx, rz, c in ((-3.3, 4.0, -.3, 2.6, 1.35, '#8fc068'), (.4, 4.3, -.3, 2.9, 1.10, '#a3cc78'), (3.6, 4.0, -.3, 2.4, 1.55, '#7fb45c')): K = Node(N, (x, y, z)); K.add(ell((0, 0, 0), (rx, .7, rz)), c, 'felt', .05, Fur(26000, .06, .7, (0, 0, 1), r=.0045), lo=-3, hi=3)
    T = Node(N, (.55, .62, 0), (0, 0, -30)); track(T, -5.2, 2.5, stones=420); e = engine(T, .62); c1 = carriage(T, -1.62, '#a5466f', L=1.95); c2 = carriage(T, -3.78, '#c98a2f', L=1.95)
    if not port: P_ = Node(T, (0, 0, 0)); platform(P_, 1.02, -4.6, .5, .30, .50); station(P_, -1.75, 1.62, .33); [lamp_post(P_, x, .72, 1.45, True) for x in (-.15,)]
    else: P_ = Node(T, (0, 0, 0)); platform(P_, 1.02, -4.6, .5, .30, .50); station(P_, -1.55, 1.62, .33)
    tree(N, 2.55, 2.5, 2.1, '#f7c9d2', '#7a5a46', .62, 9, 30000, 1, '#fdeef0'); tree(N, 3.55, 3.0, 2.3, '#a9cf7c', '#7a5a46', .66, 9, 30000, 5, '#c9e29a'); tree(N, -2.9, 3.3, 2.0, '#fbf0ee', '#7a5a46', .60, 9, 26000, 7, '#f4c3cf')
    r = np.random.default_rng(11); flowers(N, [(x, y) for x, y in ((r.uniform(-2.4, 2.4), r.uniform(-1.75, -.70)) for _ in range(34)) if y < -.55 - .57 * x or (x > 1.6 and y < -1.3)], s=.036, z=.03)
    act(); D = raccoon((0, 0), .84, 0, '#c8506a'); flatcap(D, '#3f6b8f', '#345a7a'); seat(e, D, -.60, -.08, .525, 26, 11); L = [seat(c1, puppy((0, 0), .86, 0, '#4f86a8'), .44, -.07, .365, 24, 11), seat(c1, pig((0, 0), .86, 0, '#5f9f6a'), -.45, -.07, .365, 22, 11), seat(c2, mouse((0, 0), .90, 0, '#c8506a'), .44, -.07, .355, 24, 11), seat(c2, bear((0, 0), .86, 0, '#4f86a8'), -.45, -.07, .365, 20, 11)]
    L[2].tl.s = .001; g = seat(c1, giraffe((0, 0), .86, 0, '#e2a13c'), 0, .06, .84, 20); c1.add(tor((0, .06, 1.425), .085, .022), GOLD, 'brass', .008)
    bl = [(balloon(T, (0, 0, 0), c, .16, (0, 0, -.62)), x, y, z) for c, x, y, z in (('#c8506a', -2.52, -.05, 2.10), ('#f2c24e', -2.86, .05, 2.22), ('#4f86a8', -2.70, .20, 1.92))]; garland(T, (-.30, -.30, 1.50), (.62, -.12, 1.40), 6, .10, lambda p, i: flag(T, p, ['#c8506a', '#f2c24e', '#4f86a8', '#5f9f6a', '#e58a3a'][i % 5], .075)); m = puffs(T, 7, .15)
    def pose(t):
        a = TAU * t; j = .008 * abs(sin(4 * a / 2)); e.p = (.62, 0, j); c1.p = (-1.62, 0, .5 * j); c2.p = (-3.78, 0, .5 * j); m(t, (e.smoke.x + .62, 0, e.smoke.z + j), (-1.5, .25, 1.15)); roll(e, .35); roll(c1, .2); roll(c2, .5)
        sill(e, D, -.60 + .12, None, .985, y=-.40); sill(e, D, None, -.60 - .20, zr=1.20 + .045 * sin(2 * a), y=-.47); D.head.r = (2, 5 * sin(a), 0)
        for i, (K, B, x, w) in enumerate(((c1, L[0], .44, 0), (c1, L[1], -.45, 0), (c2, L[2], .44, 2), (c2, L[3], -.45, 0))):
            s = sin(2 * a + i * 1.4); up = .97 + .05 * s
            sill(K, B, x + .15, x - (.15 if w else .34), .705, .705 if w else up, y=-.44); B.head.r = (2, 7 * sin(a + i * 1.7), 0); B.b.body.p = (0, 0, .012 * abs(sin(2 * a + i))); blink(B.E, t, (.15 + .23 * i) % 1, .04)
        g.head.r = (6, 8 * sin(a + .8), 0); g.b.root.p = (0, .06, .84 + .012 * sin(2 * a)); [k.__setattr__('p', (x + .03 * sin(a + i), y, z + .035 * sin(a + 2 * i))) for i, (k, x, y, z) in enumerate(bl)]
    return pose
# ---------------------------------------------------------------- the stops: paint, second paint, pattern of the blind
PAINT = dict(valentine=('#b8436a', '#f3c9d3'), patrick=('#2f7f55', '#cfe6c4'), mayday=('#4f86b4', '#f9dfe4'), costume=('#c96f2c', '#f3dfae'), guyfawkes=('#3f4f96', '#cfd6f2'), thanks=('#a5562f', '#f5dcae'), birthday=('#7a4f96', '#f7dfa6'))
def emblem(N, stop, p=(0, 0, 0), s=1.):
    K = Node(N, p, sc=s); C2 = '#fffaf0'
    if stop == 'valentine': heart(K, (0, 0, -.01), .115, '#c8344a', 'felt')
    if stop == 'patrick': shamrock(K, (0, 0, .02), .115, '#2f8a4e')
    if stop == 'mayday': flower(K, (0, 0, 0), .085, '#ffffff', '#f2c24e', (0, 0, 0), 0); flower(K, (.13, -.005, -.075), .050, '#e88aa0', '#f2c24e', (0, 0, 0), 0); flower(K, (-.12, -.005, .080), .044, '#b9a2e0', '#f2c24e', (0, 0, 0), 0)
    if stop == 'costume': K.add(uni(*[ell((x, 0, 0), (.055, .022, .095)) for x in (-.095, -.05, 0, .05, .095)], k=.004), mixc('#e2781f', ('#b8551a', lambda P: ss(.012, .004, np.abs(((np.abs(P[:, 0]) + .0) % .05) - .025)) * .5)), 'felt', .006); K.add(tube([(0, -.002, .085), (.010, -.002, .125), (.035, -.002, .145)], .016), '#5f7f3a', 'felt', .005); tri = lambda x, z, w: (lambda P: both(lambda Q: np.maximum(np.abs(Q[:, 0] - x) * .87 + (Q[:, 2] - z) * .5 - w * .5, z - w * .5 - Q[:, 2]), lambda Q: np.abs(Q[:, 1] + .024) - .010, .003)(P)); K.add(uni(tri(-.05, .025, .050), tri(.05, .025, .050), both(cut(ell((0, -.024, -.025), (.075, .010, .042)), ell((0, -.024, .005), (.085, .03, .036))), lambda P: P[:, 1] * 0 - 1)), '#4a2a1c', 'felt', .004)
    if stop == 'guyfawkes': [Node(K, r=(0, a, 0)).add(uni(cap((.035, 0, 0), (r_ - .02, 0, 0), .007, .011), sph((r_, 0, 0), .019)), c, 'felt', .005) for i in range(12) for a, r_, c in ((i * 30, .150 if i % 2 else .105, ['#f2c24e', '#ef7f8f', '#fbf4e8'][i % 3]),)]; K.add(sph((0, 0, 0), .022), '#fbf4e8', 'felt', .005)
    if stop == 'thanks': K.add(both(lambda P: np.hypot(P[:, 0], P[:, 2]) * (1 / (1 + .30 * np.cos(5 * np.arctan2(P[:, 0], P[:, 2])) + .10 * np.cos(15 * np.arctan2(P[:, 0], P[:, 2])))) * .75 - .080, lambda P: np.abs(P[:, 1]) - .014, .012), mixc('#c9583a', ('#e2923c', lambda P: ss(.10, .0, np.hypot(P[:, 0], P[:, 2])))), 'felt', .006); K.add(tube([(0, -.004, -.05), (.006, -.004, -.12), (.022, -.004, -.165)], .010), '#8a4f30', 'felt', .005)
    if stop == 'birthday': [K.add(uni(ell((x, 0, z), (.052, .024, .064)), sph((x, 0, z - .068), .010), k=.006), c, 'felt', .005) or K.add(tube([(x, 0, z - .07), (x * .5, 0, z - .13), (.004, 0, -.15)], .004), '#fbf4e8', 'felt', .003) for x, z, c in ((-.075, .045, '#e58a3a'), (.075, .045, '#4f86a8'), (0, .085, '#c8506a'))]
    return K
def frame(N, c):
    """the frame of a carriage window: the hole is 4 x 3, one unit wide"""
    K = Node(N); K.add(cut(arch(0, 0, .5 + .046, .375 + .046, .105, .030), arch(0, 0, .5 + .004, .375 + .004, .066, .2)), c, 'gloss', .007); K.add(cut(arch(0, -0., .5 + .010, .375 + .010, .070, .034), arch(0, 0, .5 - .002, .375 - .002, .060, .2)), GOLD, 'brass', .006); return K
def blind(N, stop):
    c, c2 = PAINT[stop]; K = Node(N); f = lambda P: np.abs(P[:, 1] - .004 * np.sin(P[:, 0] * 9 + P[:, 2] * 2)) - .006
    K.add(both(f, box((0, 0, .01), (.53, .05, .385), .004)), mixc(c2, (c, lambda P: ss(-.08, .08, np.sin(P[:, 0] * TAU * 6.5)) * .30)), 'cloth', .007, lo=-1, hi=1, uv=lambda P: np.stack([P[:, 0], P[:, 2], 0 * P[:, 0]], 1)); K.add(uni(cap((-.52, -.004, -.350), (.52, -.004, -.350), .017)), c, 'wood', .006); K.add(both(cut(tor((0, -.012, -.385), .030, .007, 1), box((0, 0, -.5), (.0001, .0001, .0001))), lambda P: P[:, 1] * 0 - 1), GOLD, 'brass', .004); emblem(K, stop, (0, -.022, .03), 1.25); return K
@scene(12, False, 8)
def conductor():
    """the owl looks after the tickets: the end of the way"""
    N = meadow(trees=False); T = Node(N, (0, .62, -.02)); track(T, -1.6, 1.6, gauge=.24); c = carriage(T, .35, '#b8436a', L=3.2, wins=(-1.10, -.25, .60), cream=CREAM); act(); O = owlbird(N, (-.10, -.12, .02), 1.30, 4); B, hd, wg = O.B, O.hd, O.wg; fl = Node(N); fl.add(cap((0, 0, -.10), (0, 0, .30), .010), '#b9805a', 'wood', .005); fg = Node(fl, (.0, 0, .21)); fg.add(lambda P: both(lambda Q: np.abs(Q[:, 1] - .016 * np.sin(Q[:, 0] * 22)) * .8 - .005, box((.115, 0, 0), (.115, .06, .085), .006))(P), '#2f8a56', 'cloth', .006); tk = Node(N); tk.add(cut(box((0, 0, 0), (.105, .006, .060), .008), uni(*[cyl((x, 0, 0), .016, .05, .002, ax=1) for x in (-.105, .105)])), mixc('#f7d98a', ('#c9703f', lambda P: ss(.006, .004, np.abs(np.abs(P[:, 2]) - .044)) * (np.abs(P[:, 0]) < .085))), 'matte', .004); heart(tk, (0, -.008, -.002), .024, '#c8344a', 'felt')
    def pose(t):
        a = TAU * t; u = .5 - .5 * cos(a); hd.r = (0, 6 * sin(a), 4 + 8 * sin(a)); B.s = (1.30, 1.30, 1.30 * (1 + .012 * sin(2 * a))); wg[1].r = (-34, -62 - 16 * sin(a), 0); w = wg[1].world() @ Vector((.012, .02, -.235)); fl.p = (w.x + .01, w.y - .02, w.z); fl.r = (0, 16 + 16 * sin(a), 0); wg[-1].r = (-52, 26 + 4 * sin(a), 0); w = wg[-1].world() @ Vector((-.012, .02, -.27)); tk.p = (w.x + .02, w.y - .045, w.z + .01); tk.r = (0, -14 + 5 * sin(a), 0); [e.close(max(.06, 1 - abs((t % 1) - .7) / .06)) for e in O.E]
    return pose
