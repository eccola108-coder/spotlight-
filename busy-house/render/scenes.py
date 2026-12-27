"""Nineteen rooms, nineteen words: every animal does what its word says. pose(t): t runs from 0 to 1 and round again."""
from critter import *; from room import *
S, INFO = {}, {}
def scene(n=12, pp=False, fps=9):
    def d(f): S[f.__name__] = f; INFO[f.__name__] = (n, pp, fps); return f
    return d
TAU = 2 * math.pi; sin, cos = math.sin, math.cos
def counter(N, x, w, col='#4f7f86', door='#5b8f96', top='#c89562', y=-.02, h=.40, n=4, d=.26, knob='#e5c078'):
    slab(N, (x, y, h / 2), (w, d, h / 2), col); slab(N, (x, y, h + .022), (w + .04, d + .04, .024), top, 'wood', .010)
    for i in range(n): cx = x - w + (i + .5) * 2 * w / n; slab(N, (cx, y - d - .004, h / 2 + .01), (w / n - .025, .012, h / 2 - .045), door); K = Node(N, (cx + (w / n - .07) * (1 if i % 2 == 0 else -1), y - d - .03, h * .72)); K.add(sph((0, 0, 0), .018), knob, 'brass', .006)
def bubbles(N, n, x, y, z, h, w, rs=(.012, .028)):
    L = [(Node(N), RNG.uniform(-w, w), RNG.uniform(-.10, .10), i / n, RNG.uniform(*rs)) for i in range(n)]; [q[0].add(sph((0, 0, 0), q[4]), '#eef6ff', 'glass', .005) for q in L]
    def go(t):
        for q, dx, dy, ph, r in L: u = (t + ph) % 1; q.p = (x + dx + .02 * sin(TAU * (u * 2 + ph)), y + dy, z + h * u); q.s = min(1, 6 * u, 5 * (1 - u)) + 1e-3
    return go
def book(N, p, h, th, col, tilt=0, d=.07): K = slab(N, (p[0], p[1], p[2] + h / 2), (th / 2, d, h / 2), col, 'cloth', .004, rot=(0, tilt, 0)); slab(N, (p[0], p[1] - d - .001, p[2] + h * .78), (th / 2 * .9, .0015, h * .03), '#ecd9a8', 'clay', .001, rot=(0, tilt, 0)); return K
def pot(N, p, r=.07, col='#c9705a', plant='#5f8f58', kind='leaf', s=1.):
    K = Node(N, p); K.add(uni(cut(cyl((0, 0, r * .9), r * .72, r * .9, .008, r), cyl((0, 0, r * 1.2), r * .7, r * .9, .006, r * .86)), tor((0, 0, r * 1.72), r * .98, r * .10)), col, 'matte', .006); K.add(cyl((0, 0, r * 1.45), r * .88, .01), '#4a3428', 'matte', .008); a = RNG.random(9) * 6.28
    f = [ell((cos(q) * r * (.5 + .25 * (i % 3)) * s, sin(q) * r * .5 * s, r * (2.4 + .9 * (i % 3)) * s), (r * .28 * s, r * .10 * s, r * 1.0 * s), (0, math.degrees(math.atan2(cos(q), 1.6)) * 1.0, i * 40)) for i, q in enumerate(a)]; K.add(uni(*f), plant, 'leaf', .006); return K

@scene(16, False, 10)
def washing():
    """do the washing up: the raccoon and his bubbles"""
    N = room(paper('tiles', '#dfeae4', '#b9c9c2'), planks('#a9764c')); window(N, .62, 1.06, .44, .46, curtain='#d8806a'); light(window_at=(.62, 1.06)); pendant(N, -.62, .50, 1.18, '#c9583f', .15)
    counter(N, 0, .90); sink = Node(N, (0, -.06, .46)); sink.add(cut(box((0, 0, 0), (.34, .23, .07), .05), box((0, 0, .03), (.305, .195, .08), .05)), '#fbf7f0', 'ceramic', .008); act(); foam = [sph((RNG.uniform(-.27, .27), RNG.uniform(-.16, .16), .040 + RNG.uniform(0, .035)), RNG.uniform(.035, .060)) for _ in range(34)]; sink.add(uni(*foam, k=.012), '#ffffff', 'food', .007); act(False)
    tap = Node(N, (.27, .16, .44)); tap.add(uni(cyl((0, 0, .02), .030, .02), tube([(0, 0, .03), (0, 0, .18), (-.03, -.04, .25), (-.09, -.11, .24), (-.10, -.12, .19)], .014), k=.012), '#d9dde0', 'metal', .006)
    act(); [plate(N, (.66, -.04, .455 + i * .017), .12, rim=['#5f86a8', '#c9705f'][i % 2]) for i in range(7)]; act(False)
    for i in range(3): cup(N, (-.70 + i * .125, -.08 + .05 * (i % 2), .487), .044, .040, ['#e9b85c', '#d8806a', '#7fae95'][i], drink=None)
    shelf(N, -.62, .86, .30); [cup(N, (-.83 + i * .14, D1 - .10, .915), .044, .040, ['#d8806a', '#fbf6ee', '#e9b85c', '#7fae95'][i], drink=None) for i in range(4)]
    act(); G, Lg, D, Wt = '#8d8983', '#cfc8bd', '#2b2628', '#f7f1e6'; b = Biped((-.02, .36), 1.22, G, Lg, D, fl=.036, top='#e2a13c', topm='knit:24', hem=.26); b.body.p = (0, 0, .06); apron(b, '#fbf4ea')
    F = uni(uni(ell((0, 0, .20), (.285, .235, .235)), mir(sph((.165, -.05, .115), .125)), k=.09), ell((0, -.215, .115), (.088, .095, .070)), k=.055)
    mask = lambda P: ss(1.12, .92, np.hypot((np.abs(P[:, 0]) - .125 - .25 * np.maximum(0, .2 - P[:, 2])) / .125, (P[:, 2] - .185 + .42 * np.maximum(0, np.abs(P[:, 0]) - .12)) / .078) + .1 * noise(P, 22)) * (P[:, 1] < .05)
    col = mixc(G, (Wt, spot(.15, .285, .16, .05)), (D, mask), (Wt, spot(0, .075, .150, .068)), (rgb(D) * 1.6, lambda P: ss(.030, .012, np.abs(P[:, 0])) * ss(.17, .22, P[:, 2]) * (P[:, 1] < .05)))
    E = face(b, F, col, (.112, .195, .060, '#9a642f', dict(lidcol='#3a3336', lid=.16)), (.145, (.036, .028, .026), '#17110f'), (.066, .062, .028), 52000, .044)
    for s in (-1, 1): ear(b, (s * .185, .02, .385), (0, s * 24, 0), (.080, .092), D, Wt, deep=.70)
    tl = tail(b.root, (.16, .16, .22), [(0, 0, 0), (.16, .10, .02), (.30, .10, .16), (.36, .06, .36), (.32, .02, .50)], [.05, .085, .095, .055], mixc(G, (D, lambda P: ss(-.2, .2, np.sin((P[:, 2] + P[:, 0] * .8) * 26 + 1)))), 20000, .055, (.15, .1, 1))
    pl = plate(N, (0, 0, 0), .125, rim='#5f86a8'); sp = Node(N); sp.add(box((0, 0, 0), (.055, .034, .024), .014), '#f0c24a', 'food', .006); [sp.add(sph((RNG.uniform(-.05, .05), -.03, RNG.uniform(-.02, .03)), RNG.uniform(.014, .022)), '#ffffff', 'food', .005) for _ in range(6)]; bl_ = bubbles(N, 5, -.40, -.10, .54, .55, .09); br_ = bubbles(N, 5, .36, -.10, .54, .48, .07); bb = lambda t: (bl_(t), br_(t))
    def pose(t):
        a = TAU * t; b.pose((.165, -.35, .435), (-.045 + .060 * cos(a), -.375, .455 + .045 * sin(a)), (.8, .1, -.7), (-.9, .1, -.5)); pl.p = (.075, -.075, .585); pl.r = (66, 0, 8); w = b.F_['R'].world() @ Vector((0, 0, -.225)); sp.p = (w.x + .01, w.y - .035, w.z); sp.r = (0, 20 * sin(a), 0); b.head.r = (6 + 2 * sin(a), 4 * sin(a), 5 + 3 * cos(a)); b.body.r = (0, 1.5 * sin(a), 0); tl.r = (0, 5 * sin(a + 1), 0); bb(t)
        for e in E: e.close(.20 if t < .8 else [.9, .5][int((t - .8) * 9.9)])
    return pose

@scene(16, False, 8)
def bake():
    """bake: the bear and his warm bread"""
    N = room(paper('brick', '#d9a07c', '#ecd6bd'), planks('#9a6a44')); light(); act(False)
    # the oven
    O = Node(N, (.60, .50, 0)); O.add(cut(box((0, 0, .44), (.36, .30, .44), .05), box((0, -.20, .36), (.25, .26, .17), .03)), '#5d8a7c', 'ceramic', .010); O.add(box((0, .055, .36), (.30, .02, .22), .01), '#ffa04a', 'glow:.9', .012); O.add(cyl((0, -.13, .335), .008, .25, ax=0), '#5a4a3a', 'metal', .006); O.add(uni(*[ell((x, -.10, .385), (.075, .07, .050)) for x in (-.13, .06)]), '#d58a3e', 'food', .007); slab(O, (0, -.05, .905), (.39, .34, .022), '#39444a', 'gloss'); [O.add(cyl((-.21 + i * .14, -.315, .74), .028, .02, ax=1), '#e5c078', 'brass', .006) for i in range(4)]; slab(O, (0, -.46, .175), (.27, .16, .016), '#4b7567', 'ceramic', rot=(3, 0, 0)); O.add(cyl((0, 0, 1.25), .085, .36), '#4a565c', 'gloss', .012); point((.60, .16, .38), .10, 3.5, (1, .55, .2))
    act(); K = Node(N, (.52, .30, .927)); K.add(uni(cut(cyl((0, 0, .075), .105, .075, .02, .12), cyl((0, 0, .09), .095, .075, .02, .11)), tube([(-.10, 0, .10), (-.16, 0, .13), (-.18, 0, .19)], [.026, .018, .022]), k=.02), '#c9583f', 'ceramic', .007); K.add(uni(ell((0, 0, .150), (.115, .115, .03)), sph((0, 0, .19), .018), k=.01), '#c9583f', 'ceramic', .006); act(False)
    shelf(N, -.60, .98, .34); [Node(N, (-.86 + i * .17, D1 - .10, .994)).add(uni(cyl((0, 0, .055), .052, .055, .02), cyl((0, 0, .125), .040, .014)), ['#f3e2c4', '#d8a25c', '#c9705f', '#e9d7b8'][i], 'ceramic', .006) for i in range(4)]; [Node(N, (-.80 + i * .20, D1 - .05, .80)).add(uni(cap((0, 0, .06), (0, 0, -.05), .007), ell((0, 0, -.09), (.030, .010, .045))), '#c89562', 'wood', .005) for i in range(3)]
    act(); C = '#8a5a34'; b = Biped((-.24, .06), 1.26, C, '#c99663', '#6a4226', fl=.036, top='#fbf6ec', topm='cloth', hem=.24, turn=8, ar=.050); apron(b, '#c9583f', .50)
    F = uni(uni(ell((0, 0, .20), (.265, .23, .235)), mir(sph((.140, -.06, .105), .125)), k=.09), ell((0, -.215, .115), (.095, .095, .075)), k=.05); col = mixc(C, ('#dcb183', spot(0, .105, .125, .085)), ('#dcb183', lambda P: .0 * P[:, 0]))
    E = face(b, F, col, (.105, .215, .050, '#6a4020', dict(lid=.15)), (.155, (.044, .030, .030), '#1d1210'), (.075, .055, .024), 50000, .040); [ear(b, (s * .195, .02, .375), (0, s * 28, 0), (.075, .078), C, '#dcb183') for s in (-1, 1)]
    h = Node(b.head, (.0, .02, .405), (-8, 5, 0), .82); h.add(uni(cyl((0, 0, .02), .150, .050, .02), k=.01), '#fffaf0', 'cloth', .008); h.add(uni(*[sph((.105 * cos(a), .105 * sin(a), .13), .095) for a in np.linspace(0, TAU, 8)[:-1]], sph((0, 0, .17), .13), k=.03), '#fffaf0', 'cloth', .009)
    T = Node(N); T.add(cut(box((0, 0, 0), (.30, .17, .020), .015), box((0, 0, .012), (.285, .155, .018), .012)), '#59646b', 'metal', .007); st = steam(N, .305, .30, 1.17, 6, .24, .022)
    for x in (-.19, 0, .19):
        for y in (-.075, .075): L = Node(T, (x, y, .045)); L.add(cut(ell((0, 0, 0), (.088, .070, .058)), uni(*[cap((-.03 + d, -.06, .058), (.0 + d, .06, .058), .008) for d in (-.03, .015, .06)]), .012), lambda P: lerp(np.broadcast_to(rgb('#c97b34'), P.shape), np.broadcast_to(rgb('#f3d9a0'), P.shape), ss(.02, -.03, P[:, 2]) * .6 + ss(.008, .0, np.abs(((P[:, 0] - P[:, 1] * .25 + .06) % .045) - .0225 - 0) * (P[:, 2] > .03)) * 0), 'food', .006)
    mt = [Node(b.F_[q]) for q in 'LR']; [m.add(uni(cap((0, 0, -.10), (0, 0, -.18), .062, .066), ell((0, -.02, -.21), (.062, .058, .058)), cap((x * .05, -.01, -.15), (x * .085, -.02, -.19), .026), k=.02), '#d8a03c', 'knit:30', .007) for m, x in zip(mt, (-1, 1))]
    def pose(t):
        u = .5 - .5 * cos(TAU * t); y = -.33 - .04 * u; z = .375 + .05 * u; b.pose((.235, y + .02, z), (-.235, y + .02, z), (.8, .4, -.6), (-.8, .4, -.6)); T.p = tuple(b.body.world() @ Vector((0, y - .10, z + .045))); T.r = (0, 0, 8); b.head.r = (9 + 6 * u, 3 * u, -4); b.body.r = (-2 * u, 0, 0); st(t * 2 % 1); [e.close(.15 + .40 * u) for e in E]
    return pose

@scene(16, False, 9)
def dance():
    """dance: the flamingo on one leg"""
    fl = paper('check', '#f4e4d6', '#c96a86', w=W, h=D1 - D0); N = room(paper('diamond', '#6b4a78', '#7d5b8c', '#e9c27a'), fl, tile=True, trim='#e9c27a', ceil='#5a3d66'); light(key=40, fill=18); act(False)
    for x, c in ((-.7, (1, .55, .75)), (.7, (.55, .75, 1))): area((x, -.3, 1.5), (0, .2, .2), .12, 9, c)
    [slab(N, (x * .93, .3, .40), (.09, .16, .30), '#33283a', 'matte') or [Node(N, (x * .93, .135, z)).add(uni(tor((0, 0, 0), .062, .014, 1), ell((0, .01, 0), (.055, .012, .055))), '#17131b', 'gloss', .006) for z in (.27, .50)] for x in (-1, 1)]
    db = Node(N, (-.55, .35, 1.30)); db.add(sph((0, 0, 0), .115), lambda P: np.where(((np.floor(np.arctan2(P[:, 1], P[:, 0]) * 6) + np.floor(P[:, 2] * 45)) % 2 == 0)[:, None], rgb('#f3f6ff'), rgb('#b9c7e6')), 'metal', .006); db.add(cap((0, 0, .11), (0, 0, .3), .005), '#e9c27a', 'brass', .006)
    act(); P1, P2 = '#f08a9c', '#d95f7c'; R = Node(N, (0, .12, 0), sc=1.12); B = Node(R, (0, 0, .66)); body = uni(ell((0, .02, 0), (.175, .20, .165)), ell((0, .16, .03), (.09, .12, .08)), k=.08); B.add(body, mixc(P1, (P2, lambda P: ss(.05, .2, P[:, 1]))), 'skin', .008, Fur(26000, .040, .38, (0, .8, -.7), clump=.7))
    tu = Node(B, (0, 0, -.10)); RF = lambda P: np.arctan2(P[:, 1], P[:, 0])
    for i, (r0, z0, c) in enumerate(((.33, .0, '#fff4ee'), (.29, .035, '#f9cfd4'), (.24, .065, '#fff4ee'))): tu.add(both(lambda P, r0=r0, z0=z0: (np.abs(P[:, 2] - z0 + .10 * (np.hypot(P[:, 0], P[:, 1]) - .12) - .022 * np.sin(RF(P) * 22 + i) * ss(.10, r0, np.hypot(P[:, 0], P[:, 1]))) - .0045) * .55, lambda P, r0=r0: np.hypot(P[:, 0], P[:, 1]) - r0 - .012 * np.sin(RF(P) * 11)), c, 'cloth', .0075)
    nk = Node(B, (0, -.10, .08)); NP = [(0, 0, 0), (0, -.09, .10), (0, -.06, .24), (0, .0, .34), (0, -.03, .44)]; nk.add(chain(spline(NP, 6), list(np.linspace(.075, .046, 25)), .02), P1, 'skin', .007, Fur(9000, .022, .3, (0, .1, -1), clump=.6)); hd = Node(nk, (0, -.05, .47)); F = ell((0, 0, .02), (.105, .115, .098)); 
    E = face(hd, F, mixc('#f6a0ae', ('#fde3e0', spot(.05, .02, .07, .055))), (.058, .038, .036, '#e0a030', dict(lid=.16, lidcol='#e57a92')), None, None, 9000, .018, start=-.4)
    hd.add(chain(spline([(0, -.09, .0), (0, -.17, .0), (0, -.225, -.035), (0, -.235, -.095)], 5), list(np.linspace(.050, .016, 16)), .012), mixc('#fbe9da', ('#1c1517', lambda P: ss(-.205, -.222, P[:, 1]) + ss(-.03, -.05, P[:, 2]))), 'gloss', .005); [hd.add(ell((x, -.02, .13), (.012, .02, .055), (-20 - 10 * i, x * 300, 0)), P2, 'felt', .005) for i, x in enumerate((-.025, 0, .025))]
    hd.add(uni(cap((-.05, .02, .105), (.05, .02, .105), .010), ell((.055, -.02, .115), (.030, .014, .022), (0, 30, 0)), ell((.105, -.02, .125), (.030, .014, .022), (0, -30, 0)), sph((.08, -.025, .118), .012)), '#c9a13c', 'gloss', .005)
    wg = []
    for s in (-1, 1): w = Node(B, (s * .14, .0, .07)); f = uni(ell((s * .13, 0, 0), (.16, .034, .065)), *[ell((s * (.22 + .022 * i), .0, -.03 - .028 * i), (.115, .016, .026), (0, s * (18 + 14 * i), 0)) for i in range(4)], k=.02); w.add(f, mixc(P1, (P2, lambda P, s=s: ss(.20, .30, s * P[:, 0]))), 'skin', .007, Fur(9000, .034, .25, (s * 1.0, 0, -.35), clump=.8)); wg.append((w, s))
    leg = lambda K, a: K.add(uni(cap((0, 0, 0), (0, 0, -a), .017, .015), sph((0, 0, 0), .024), k=.01), '#e7748c', 'clay', .005)
    l1 = Node(R, (-.05, .02, .52)); leg(l1, .26); l1b = Node(l1, (0, 0, -.26)); leg(l1b, .25); ft = lambda K, p: K.add(uni(*[cap(p, (p[0] + d * .05, p[1] - .10, p[2] - .008), .016, .012) for d in (-1, 0, 1)], k=.022), '#d95f7c', 'clay', .005); ft(l1b, (0, 0, -.25)); l2 = Node(R, (.06, .02, .54)); leg(l2, .25); l2b = Node(l2, (0, 0, -.25)); leg(l2b, .24); ft(l2b, (0, 0, -.24))
    nt = []
    for i in range(4): k = Node(N); k.add(uni(ell((0, 0, 0), (.034, .012, .025), (0, -22, 0)), cap((.028, 0, .005), (.028, 0, .13), .006), tube([(.028, 0, .13), (.06, 0, .105), (.065, 0, .07)], [.010, .008, .004]), k=.004), ['#f2c24e', '#7fc4c0', '#f2a0b0', '#f2c24e'][i], 'gloss', .005); nt.append((k, [-.62, .60, -.50, .52][i], i / 4))
    def pose(t):
        a = TAU * t; R.r = (0, 5 * sin(a), 24 * sin(a)); R.p = (.05 * sin(a), .12, .025 * abs(sin(a))); B.r = (0, 6 * sin(a + .5), 0); nk.r = (4 * cos(2 * a), -8 * sin(a), 0); hd.r = (0, 10 * sin(a - .5), 0); [w.__setattr__('r', (0, -s * (28 + 22 * sin(a * 2 + (.0 if s > 0 else .6))), 0)) for w, s in wg]; l2.r = (-50 - 12 * sin(a * 2), 0, 0); l2b.r = (96 + 10 * sin(a * 2), 0, 0); tu.r = (0, 5 * sin(a * 2), 0); db.r = (0, 0, 60 * t)
        for k, x, ph in nt: u = (t + ph) % 1; k.p = (x + .05 * sin(TAU * u), .1, .55 + .60 * u); k.s = max(1e-3, sin(math.pi * u)) * 1.15; k.r = (0, 14 * sin(TAU * u), 0)
    return pose

@scene(12, True, 8)
def grapes():
    """grapes: the fox and the grapes"""
    N = room(paper('leaves', '#efe3cc', '#b9c79a', '#9fb07c'), planks('#a9764c'), 1, '#e7d5ba'); light(); window(N, -.62, 1.02, .42, .50, ('#8fb8d8', '#f6dcb4')); act(False)
    vine = Node(N, (0, .80, 0)); vine.add(tube([(-1.0, .1, 1.42), (-.5, 0, 1.38), (0, .05, 1.45), (.5, 0, 1.38), (1.0, .1, 1.44)], .018), '#7a5636', 'wood', .008); GL = '#6f9a55'
    lf = lambda K, p, s, r: K.add(uni(*[ell((p[0] + s * .55 * sin(a), p[1], p[2] - s * .55 * cos(a) + s * .2), (s * .42, .010, s * .62), (0, -math.degrees(a), 0)) for a in (-1.25, 0, 1.25)], k=.02), GL, 'leaf', .006)
    for i in range(11): lf(vine, (-.95 + i * .19, -.05 - .04 * (i % 2), 1.36 - .05 * (i % 3)), .085, 0)
    def bunch(K, n, r, w, h, col='#6a3f86', top=0):
        P = []; 
        for i in range(n * 40):
            z = RNG.random() ** .8; q = w * (1 - z) ** .7 * math.sqrt(RNG.random()) + .001; a = RNG.random() * 6.28; p = V(q * cos(a), q * sin(a) * .8, -z * h)
            if all(np.linalg.norm(p - o) > r * 1.55 for o in P): P.append(p)
            if len(P) >= n: break
        hue = [rgb(col), rgb('#8a56a0'), rgb('#532f70')]
        for i, p in enumerate(P): K.add(sph(p, r * RNG.uniform(.92, 1.05)), hue[i % 3], 'jelly', r / 6, nrm=True)
        K.add(tube([(0, 0, -.01), (.0, 0, .05), (.02, 0, .10)], [.012, .008, .010]), '#7a5a34', 'wood', .005); lf(K, (.05, -.02, .02), .06, 0); lf(K, (-.055, .02, .015), .05, 0)
    for x, z in ((.46, 1.33), (.78, 1.30)): bunch(Node(N, (x, .74, z)), 22, .030, .095, .22)
    counter(N, .66, .28, '#b9805a', '#c58f68', '#8a5a3c', .35, .36, 2, .22); act(); bw = Node(N, (.66, .30, .41)); bw.add(cut(ell((0, 0, .09), (.19, .19, .10)), ell((0, 0, .12), (.18, .18, .10))), '#5f86a8', 'ceramic', .007); bunch(Node(N, (.66, .28, .62)), 34, .034, .155, .16, '#8fae4e')
    C, Wt, D = '#d9702c', '#fdf3e6', '#3a2420'; b = Biped((-.16, -.02), 1.26, C, Wt, D, fl=.036, top='#3f6b62', topm='knit:24', turn=6); b.body.add(tor((0, 0, .63), .125, .040, 2, 1.2), '#e9b85c', 'knit:30', .007)
    F = uni(uni(ell((0, 0, .19), (.255, .22, .215)), mir(ell((.155, -.05, .105), (.125, .11, .085), (0, 25, 0))), k=.08), ell((0, -.225, .095), (.062, .115, .052)), k=.06); col = mixc(C, (Wt, lambda P: ss(.0, -.045, P[:, 2] - .115 - .55 * np.maximum(0, np.abs(P[:, 0]) - .05) + .02 * noise(P, 18)) * (P[:, 1] < .08)))
    E = face(b, F, col, (.108, .195, .050, '#d08a20', dict(lid=.16)), (.118, (.030, .026, .023), '#17110f'), (.066, .050, .030), 50000, .042, start=-.8)
    for s in (-1, 1): e = Node(b.head, (s * .165, .03, .375), (0, s * 16, s * 6)); f = cut(both(ell((0, 0, 0), (.090, .042, .17)), lambda P: -.09 - P[:, 2], .02), ell((0, -.045, -.015), (.052, .032, .115)), .012); e.add(f, mixc(C, (D, lambda P: ss(.035, .09, P[:, 2])), (Wt, lambda P: ss(.95, .75, np.hypot(P[:, 0] / .056, (P[:, 2] + .015) / .118)) * (P[:, 1] < .0))), 'skin', .006, Fur(8000, .022, .45, (0, .3, 1)))
    tl = tail(b.root, (.10, .16, .24), [(0, 0, 0), (.16, .10, -.02), (.33, .08, .10), (.42, .04, .30), (.38, 0, .46)], [.05, .10, .13, .10, .03], mixc(C, (Wt, lambda P: ss(.30, .37, P[:, 2] + .02 * noise(P, 20)))), 24000, .062, (.2, 0, 1)); g = Node(N); bunch(g, 40, .040, .150, .33)
    def pose(t):
        u = .5 - .5 * cos(TAU * t); b.pose((.20, -.27, .40 + .02 * u), (-.205, -.325, .505 + .035 * u), (.8, .2, -.7), (-1, .1, -.5)); w = b.F_['R'].world() @ Vector((0, 0, -.21)); g.p = (w.x + .015, w.y - .03, w.z - .055); g.r = (0, 7 * cos(TAU * t), 10 * u); b.head.r = (2 + 4 * u, 10 * u - 3, -16 + 4 * u); b.body.r = (0, -2 * u, 0); tl.r = (0, 8 * u, 0); [e.close(.14 + .28 * u) for e in E]
    return pose

@scene(16, False, 8)
def wish():
    """wish: the mouse and the shooting star"""
    N = room(paper('panel', '#5b6f96', '#465a80'), planks('#7a5a48'), trim='#8aa0c4', ceil='#4a5c82'); area((-.7, -1.4, 1.45), (.1, .3, .5), .5, 13, (1, .86, .66)); area((1.4, -3.2, 1.4), (0, .3, .6), 1.5, 16, (.72, .82, 1)); area((0, .05, H - .02), (0, .22, 0), .9, 7, (.78, .86, 1)); world('#40508a', .45); act(False)
    y = D1 - .02; R0 = .47; gx, gy = grid(1.1, 1.1, 420); sky = rgb('#0f1a44') + (rgb('#5a6fc0') - rgb('#0f1a44')) * ss(.35, 1.1, gy)[..., None]
    for q in RNG.random((70, 3)): sky += (ss(.004 + .005 * q[2], .0, np.hypot(gx - q[0] * 1.1, gy - q[1] * 1.1)) * (.5 + q[2]))[..., None] * rgb('#fff4d8')
    o = plane('sky', np.clip(sky, 0, 1), (-.85, y, .47), (1.1, 0, 0), (0, 0, 1.1), 1, 0); nt = o.data.materials[0].node_tree; T = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]; nt.links.new(T.outputs[0], nt.nodes['Principled BSDF'].inputs['Emission Color']); nt.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.0
    Fr = Node(N, (-.30, y - .03, 1.0)); Fr.add(cut(box((.30, 0, -.2125), (W / 2, .012, H / 2), .004), cyl((0, 0, 0), R0, .2, ax=1)), '#6d82aa', 'matte', .014, nrm=False); Fr.add(tor((0, -.01, 0), R0, .030, 1), '#e8eefc', 'clay', .010); slab(Fr, (0, -.01, 0), (.012, .014, R0), '#e8eefc'); slab(Fr, (0, -.01, 0), (R0, .014, .012), '#e8eefc'); area((-.3, D1 - .15, 1.05), (0, -.5, .5), .7, 12, (.60, .72, 1), 'SQUARE')
    slab(N, (-.74, .40, .17), (.22, .20, .17), '#8a6a58', 'wood'); slab(N, (-.74, .19, .17), (.18, .012, .12), '#9a7a66', 'wood'); act(); cn = Node(N, (-.76, .34, .34)); cn.add(uni(cyl((0, 0, .008), .075, .008), tor((.09, 0, .02), .025, .007, 1)), '#e5c078', 'brass', .005); cn.add(cyl((0, 0, .08), .026, .07, .008), '#fbf1de', 'jelly', .005); fl = Node(cn, (0, 0, .185)); fl.add(uni(ell((0, 0, 0), (.015, .015, .032)), sph((0, 0, -.012), .017), k=.01), '#ffc766', 'glow:14', .004); point((-.76, .26, .56), .04, 7, (1, .62, .28)); act(False)
    [book(N, (-.40 + i * .055, .62, 0), .22 + .03 * (i % 3), .048, ['#a5466f', '#e0b45c', '#6b9a8a', '#c9705f', '#8a7fc0', '#e0b45c'][i], 0) for i in range(6)]
    rug(N, .22, .05, .60, .38, ['#f1e4d0', '#c9839a', '#f1e4d0', '#8a9fd0'])
    act(); C, Pk = '#b7aea8', '#eab0ac'; b = Biped((.30, .02), 1.24, C, '#ece4dc', Pk, turn=-16, fl=.026, top='#f3ead8', topm='cloth', hem=.10, sleeve=1, n=.9); b.body.add(both(grow(uni(ell((0, 0, .26), (.23, .20, .22)), ell((0, 0, .12), (.25, .22, .10)), k=.1), lambda P: .008 * np.sin(np.arctan2(P[:, 0], P[:, 1]) * 12) * ss(.4, .1, P[:, 2])), lambda P: .07 - P[:, 2], .01), mixc('#f3ead8', ('#c9839a', lambda P: ss(.115, .105, P[:, 2]))), 'cloth', .008)
    F = uni(uni(ell((0, 0, .18), (.235, .21, .205)), mir(sph((.125, -.05, .10), .105)), k=.08), ell((0, -.205, .095), (.055, .085, .048)), k=.06); E = face(b, F, mixc(C, ('#ece4dc', spot(0, .075, .115, .062))), None, (.112, (.024, .022, .019), '#d9777c'), (.060, .042, .026), 42000, .032, start=-.75)
    shut(b.head, F, .100, .175, .046, -1, start=-.75); er = [ear(b, (s * .215, .04, .375), (0, s * 34, 0), (.135, .140), C, Pk, 9000, .016, .030, .78) for s in (-1, 1)]; [b.head.add(cap(on(F, s * .075, .09 + d * .012, -.75), (s * .26, -.27, .085 + d * .045), .0022, .0012), '#fbf6f0', 'clay', .003) for s in (-1, 1) for d in (-1, 0, 1)]
    tail(b.root, (.12, .18, .14), [(0, 0, 0), (.14, .10, -.06), (.30, .02, -.05), (.42, -.08, .06), (.40, -.08, .20)], [.026, .022, .018, .012, .008], Pk, 1500, .006); st = Node(N); st.add(lambda P: star3(P, .052), '#fff0b8', 'glow:7', .005); tr = Node(st); tr.add(cap((.05, .01, .035), (.42, .01, .25), .022, .002), '#ffe9b0', 'glow:2.2', .006); tw = [(Node(N, p), i) for i, p in enumerate([(-.62, .86, 1.18), (-.22, .86, .82), (-.42, .86, 1.36)])]; [k.add(lambda P: star3(P, .020), '#fff4cc', 'glow:5', .003) for k, _ in tw]
    def pose(t):
        a = TAU * t; b.pose((.030, -.265, .45), (-.030, -.265, .45), (.9, .1, -.5), (-.9, .1, -.5)); b.F_['L'].r = b.F_['R'].r; b.head.r = (-7 + 2 * sin(a), 0, 2 * sin(a)); b.body.r = (1.0 * sin(a), 0, 0); u = min(1, t / .8); st.p = (.02 - .70 * u, .87, 1.36 - .42 * u + .06 * sin(math.pi * u)); st.s = max(1e-3, min(1, 5 * u, 6 * (1 - u))); [e.__setattr__('r', (0, s * (34 + 3 * sin(a * 2)), 0)) for e, s in zip(er, (-1, 1))]; fl.s = (1 + .1 * sin(3 * a), 1, 1 + .14 * sin(2 * a)); [k.__setattr__('s', .7 + .4 * sin(a + i * 2)) for k, i in tw]
    return pose
def star3(P, r, th=.35):
    a = np.arctan2(P[:, 0], P[:, 2]); k = np.abs(((a / TAU * 5 + 99.5) % 1) - .5) * 2; q = np.hypot(P[:, 0], P[:, 2]); R = r * (.48 + .52 * (1 - k)); return np.maximum((q - R) * .7, np.abs(P[:, 1]) - r * th * np.clip(1.15 - q / r, .1, 1))

def sheep(at, h, col, facec, turn=0, fl=.030, eyes='shut', wool=26000):
    """a round woolly body on four short legs, seen from the front"""
    R = Node(p=(at[0], at[1], 0), r=(0, 0, turn), sc=h); B = Node(R, (0, 0, .34)); body = uni(ell((0, .12, 0), (.235, .30, .215)), k=.05); B.add(body, col, 'skin', .010, Fur(wool, fl * 1.5, .75, (0, 0, -1), curl=.55, clump=.85, k=7, wild=.35, r=.0022, root=.70)); hd = Node(B, (0, -.20, .13)); F = uni(ell((0, 0, .0), (.105, .115, .135)), ell((0, -.055, -.055), (.078, .085, .075)), k=.05); K = Node(hd)
    E = face(hd, F, facec, *( [(.058, .025, .032, '#8a5a2c', dict(lid=.18, white=True)), None, None] if eyes != 'shut' else [None, None, None]), 12000, .012, start=-.5)
    if eyes == 'shut': shut(hd, F, .052, .020, .030, 1, .0045, '#2a1a1c' if np.mean(rgb(facec)) > .1 else '#f3e6d6', start=-.5)
    p = on(F, 0, -.035, -.5); hd.add(ell((0, p[1] + .002, -.035), (.022, .012, .014)), '#e2949a' if np.mean(rgb(facec)) > .1 else '#5a4248', 'gloss', .003); smile(hd, F, .030, -.082, .014, .0042 if np.mean(rgb(facec)) > .1 else .0028, '#2a1a1c' if np.mean(rgb(facec)) > .1 else '#a98a86', out=.002)
    K.add(uni(*[sph((.062 * cos(a) * 1.1, .02 + .03 * sin(a * 2), .115 + .035 * sin(a)), .060) for a in np.linspace(0, TAU, 7)[:-1]], k=.03), col, 'skin', .007, Fur(9000, fl * 1.2, .75, (0, 0, 1), curl=.55, clump=.85, k=7, wild=.35, r=.0022, root=.70)); er = [Node(hd, (s * .098, .02, .055), (0, s * 14, 0)) for s in (-1, 1)]
    for e, s in zip(er, (-1, 1)): e.add(cut(ell((s * .055, 0, 0), (.070, .022, .034)), ell((s * .060, -.022, 0), (.048, .016, .020)), .008), facec, 'skin', .005, Fur(2600, .012, .4, (s, 0, 0)))
    legs = []
    for s in (-1, 1):
        for y in (-.04, .26): l = Node(R, (s * .115, y, .20)); l.add(uni(cap((0, 0, 0), (0, 0, -.13), .036, .032), ell((0, -.008, -.17), (.040, .046, .032)), k=.015), facec if np.mean(rgb(facec)) < .1 else '#4a3a38', 'skin', .006, Fur(1600, .010, .3, (0, 0, -1), lambda P: P[:, 2] > -.13)); legs.append(l)
    return R, B, hd, er, E, legs, F
@scene(16, False, 8)
def asfor():
    """as for: three white sheep are asleep; as for the black sheep …"""
    gx, gy = grid(W, H, 300); sky = rgb('#7fb4d6') + (rgb('#f3ead2') - rgb('#7fb4d6')) * ss(.1, .95, gy)[..., None]
    for cx, cy, s in ((.45, .42, .12), (1.55, .30, .15), (1.05, .55, .09)): 
        for d, q in ((-1, .7), (0, 1), (1, .75)): sky = sky + (rgb('#ffffff') - sky) * (.85 * ss(1.1, .8, np.hypot((gx - cx - d * s * .9) / (s * q), (gy - cy + (.03 if d == 0 else 0)) / (s * q * .62))))[..., None]
    x2, y2 = grid(W, D1 - D0, 300); g = rgb('#6f9f52') * (.9 + .16 * noise(np.stack([x2 * 30, y2 * 30, 0 * x2], -1).reshape(-1, 3)).reshape(x2.shape))[..., None]; N = room(sky, g, side=np.repeat(sky[:, :1], 200, 1), trim='#8fb86e', ceil='#7fb4d6'); light(key=52, fill=24)
    hill = Node(N, (0, .80, 0)); hill.add(lambda P: ell((-.5, .10, -.10), (1.0, .28, .52))(P), '#7dab5c', 'felt', .02, Fur(16000, .030, .7, (0, 0, 1), r=.0022)); hill.add(ell((.75, .12, -.12), (.8, .26, .42)), '#6c9c50', 'felt', .02, Fur(12000, .030, .7, (0, 0, 1), r=.0022))
    for i in range(8): slab(N, (-.95 + i * .27, .52, .16), (.030, .014, .17), '#f7efe2')
    [slab(N, (0, .54, z), (1.04, .012, .026), '#f7efe2') for z in (.12, .24)]; gr = Node(N, (0, .2, .0)); gr.add(box((0, 0, -.01), (1.04, .74, .012), .004), '#6f9f52', 'felt', .02, Fur(30000, .030, .75, (0, -.1, 1), r=.0020, clump=.7)); [Node(N, (x, y, .03)).add(uni(*[sph((.014 * cos(a), .0, .014 * sin(a)), .010) for a in np.linspace(0, TAU, 6)[:-1]]), c, 'leaf', .004) for x, y, c in ((-.85, -.42, '#ffffff'), (-.2, -.45, '#f2c24e'), (.25, -.47, '#ffffff'), (.92, -.40, '#f2c24e'), (-.55, -.48, '#e88aa0'))]
    act(); ws = [sheep((x, y), .96, '#fbf6ea', '#f1d9c6', tr) for x, y, tr in ((-.80, .24, 16), (-.26, .42, 4), (-.46, -.22, 9))]
    b = sheep((.48, -.08), 1.42, '#3b3440', '#1f1b22', -8, eyes='open', wool=34000); hd = b[2]; hp = Node(hd); hp.add(tube([(-.135, .02, .03), (-.130, .02, .17), (0, .02, .245), (.130, .02, .17), (.135, .02, .03)], .015), '#e2574a', 'gloss', .005); [hp.add(uni(cyl((s * .130, .01, .02), .052, .022, .014, ax=0), cyl((s * .150, .01, .02), .030, .012, .008, ax=0)), '#e2574a', 'gloss', .005) for s in (-1, 1)]; b[1].add(tor((0, -.12, .02), .17, .038, 1, 1.0), '#e9b85c', 'knit:30', .008) if 0 else None
    nt = []
    for i in range(3): k = Node(N); k.add(uni(ell((0, 0, 0), (.034, .012, .025), (0, -22, 0)), cap((.028, 0, .005), (.028, 0, .13), .006), tube([(.028, 0, .13), (.06, 0, .105), (.065, 0, .07)], [.010, .008, .004]), k=.004), ['#e2574a', '#f2c24e', '#fff6ea'][i], 'gloss', .005); nt.append((k, [.12, .90, .20][i], i / 3))
    def pose(t):
        a = TAU * t
        for i, (R, B, h, *_ ) in enumerate(ws): B.s = (1, 1, 1 + .025 * sin(a + i * .7)); h.r = (12 + 3 * sin(a + i * .7), (-8, 6, 9)[i], 0)
        b[0].p = (.48 + .02 * sin(a), -.08, .05 * abs(sin(a))); b[1].r = (0, 7 * sin(a), 5 * sin(a)); hd.r = (6 * cos(2 * a), -12 * sin(a), 0); [e.close(.12) for e in b[4]]
        for i, l in enumerate(b[5]): l.r = (18 * sin(a + math.pi * (i // 2)) * (1 if i % 2 else .6), 0, 0)
        for k, x, ph in nt: u = (t + ph) % 1; k.p = (x + .04 * sin(TAU * u), -.05, .72 + .50 * u); k.s = max(1e-3, sin(math.pi * u)) * 1.1; k.r = (0, 14 * sin(TAU * u), 0)
    return pose

@scene(16, False, 11)
def busy():
    """be busy: the bee has four hands and it is not enough"""
    N = room(paper('dots', '#f3dfae', '#e9c878'), planks('#a9764c'), 1, '#f3e6cc'); light(); pendant(N, -.70, .35, 1.20, '#4f7f86', .13, 8)
    ck = Node(N, (.64, D1 - .04, 1.14), sc=1.25); ck.add(cyl((0, 0, 0), .15, .025, .01, ax=1), mixc('#c9583f', ('#fffaf0', lambda P: ss(.128, .124, np.hypot(P[:, 0], P[:, 2])) * (P[:, 1] < -.01))), 'gloss', .006); [ck.add(sph((.105 * sin(i * TAU / 12), -.027, .105 * cos(i * TAU / 12)), .007), '#3d3552', 'clay', .003) for i in range(12)]; hh, mh = Node(ck, (0, -.034, 0)), Node(ck, (0, -.040, 0)); hh.add(cap((0, 0, -.01), (0, 0, .055), .007), '#3d3552', 'clay', .004); mh.add(cap((0, 0, -.015), (0, 0, .090), .005), '#3d3552', 'clay', .004)
    act(); slab(N, (0, -.10, .40), (.92, .30, .024), '#b9805a', 'wood', .010); [slab(N, (x, -.10, .19), (.16, .26, .19), '#a9704c', 'wood') for x in (-.70, .70)]; [slab(N, (x, -.37, z), (.135, .012, .080), '#c08a64', 'wood') or Node(N, (x, -.392, z)).add(sph((0, 0, 0), .018), '#e5c078', 'brass', .005) for x in (-.70, .70) for z in (.10, .285)]
    act(); 
    for x, n, y in ((-.72, 17, .02), (.74, 11, .0), (.44, 6, -.14)): [slab(N, (x + RNG.uniform(-.014, .014), y, .432 + i * .0165), (.115, .085, .0075), ['#fffdf6', '#fff6e2', '#f7ede0', '#f6e3df'][i % 4], 'matte', .002, 1, (0, 0, RNG.uniform(-9, 9))) for i in range(n)]
    cup(N, (.20, -.26, .467), .046, .042, '#5f86a8', band='#fbf6ee'); act(False)
    act(); Y, K_ = '#f0b429', '#2a2228'; R = Node(N, (-.04, .16, 0), sc=1.28); B = Node(R, (0, 0, .47)); bd = ell((0, .02, 0), (.205, .18, .215)); B.add(bd, mixc(Y, (K_, lambda P: ss(-.25, .25, np.sin(P[:, 2] * 38 + .8)))), 'skin', .008, Fur(30000, .036, .5, (0, .2, -1), clump=.5)); hd = Node(B, (0, -.03, .20)); F = uni(ell((0, 0, .15), (.215, .185, .180)), mir(sph((.10, -.05, .08), .085)), k=.06)
    E = face(hd, F, mixc(Y, ('#fbe0a0', spot(0, .115, .15, .10))), (.088, .165, .052, '#7a4a22', dict(lid=.10, lidcol='#e0a522')), None, None, 34000, .030); mouth_open(hd, F, .060, .040, .032); [hd.add(ell(tuple(np.add(on(F, s * .150, .090), (0, .004, 0))), (.030, .012, .020), (0, 0, s * 40)), '#e88a6a', 'felt', .005) for s in (-1, 1)]
    an = [Node(hd, (s * .065, -.02, .31), (0, s * 14, 0)) for s in (-1, 1)]; [k.add(tube([(0, 0, 0), (s * .01, -.01, .07), (s * .045, -.03, .13)], .008), K_, 'clay', .004) or k.add(sph((s * .050, -.033, .140), .023), K_, 'felt', .004, Fur(900, .010, .9)) for k, s in zip(an, (-1, 1))]
    wg = [(Node(B, (s * .10, .16, .10)), s) for s in (-1, 1)]; [w.add(uni(ell((s * .20, 0, .12), (.20, .008, .115), (0, -s * 32, 0)), ell((s * .17, 0, -.03), (.15, .007, .075), (0, s * 8, 0)), k=.01), '#dcecf6', 'jelly', .006) for w, s in wg]
    A = []
    for q, (s, z) in enumerate(((-1, .10), (1, .10), (-1, -.06), (1, -.06))): u, f = Node(B), Node(B); u.add(cap((0, 0, 0), (0, 0, -.15), .024, .021), K_, 'skin', .005, Fur(1400, .010, .4, (0, 0, -1))); f.add(uni(cap((0, 0, 0), (0, 0, -.15), .021, .019), ell((0, -.004, -.168), (.032, .028, .034)), k=.012), K_, 'skin', .005, Fur(1500, .010, .4, (0, 0, -1))); A.append((u, f, (s * .165, -.05, z), s))
    ph = Node(B); ph.add(uni(chain(spline([(0, .0, .085), (0, .030, .045), (0, .030, -.045), (0, 0, -.085)], 4), [.018] * 13, .01), cyl((0, -.012, .085), .032, .018, .008, ax=1), cyl((0, -.012, -.085), .032, .018, .008, ax=1), k=.012), '#c9583f', 'gloss', .005); pc = Node(B); pc.add(cap((0, 0, -.045), (0, 0, .12), .011), '#5f9a8a', 'clay', .004); pc.add(uni(cap((0, 0, -.045), (0, 0, -.075), .011, .002)), '#f0d5a8', 'clay', .003); pp = slab(N, (-.20, -.24, .432), (.10, .075, .004), '#fffdf6', 'matte', .002, 1, (0, 0, 10)); [slab(N, (-.20 + .01 * i, -.21 - .022 * i, .4375), (.070 - .012 * (i % 2), .0022, .0012), '#7a86a8', 'matte', .0004, 1, (0, 0, 10)) for i in range(4)]
    sm = Node(B); sm.add(uni(cyl((0, 0, -.075), .044, .013, .005), cap((0, 0, -.06), (0, 0, -.01), .013), sph((0, 0, .02), .028), k=.01), '#a5466f', 'gloss', .005); fly = [(slab(N, (0, 0, 0), (.075, .055, .003), '#fffdf6', 'matte', .001, 1), i) for i in range(4)]; wk = B
    def pose(t):
        a = TAU * t; B.p = (.012 * sin(2 * a), 0, .50 + .014 * sin(2 * a)); hd.r = (4, 9 * sin(a), 14 * sin(a)); 
        H4 = [(-.215, -.095, .335 + .008 * sin(a)), (.30, -.18, .24 + .04 * sin(2 * a)), (-.17 + .035 * sin(3 * a), -.30, .035), (.19, -.27, .045 + .055 * abs(sin(2 * a)))]
        H4 = [H4[0], H4[1], H4[2], H4[3]]
        for (u, f, S0, s), h, e in zip(A, H4, ((-1, -.2, -.3), (1, 0, -.6), (-.9, -.1, -.6), (.9, -.1, -.6))): ik(u, f, S0, h, .15, .165, e)
        ph.p = (-.222, -.055, .345 + .008 * sin(a)); ph.r = (0, 9 * sin(a) - 4, 90 + 14 * sin(a)); pc.p = (H4[2][0], H4[2][1] - .01, H4[2][2] - .01); pc.r = (-24, 16, 0); sm.p = (H4[3][0], H4[3][1] - .015, H4[3][2] - .03); pg.p = (H4[1][0] + .02, H4[1][1] - .02, H4[1][2] + .06); pg.r = (80, 6 * sin(a), -10)
        [w.__setattr__('r', (0, 0, s * (18 + 26 * (i4 % 2)))) for (w, s), i4 in zip(wg, [int(t * 24), int(t * 24)])]; [k.__setattr__('r', (8 * sin(3 * a), s * 14 + 6 * sin(3 * a + 1), 0)) for k, s in zip(an, (-1, 1))]; mh.r = (0, 360 * t, 0); hh.r = (0, 60 + 30 * t, 0); [e.close(.10 if abs(t - .5) > .05 else .95) for e in E]
        for k, i in fly: u = (t + i / 4) % 1; k.p = ([-.72, .34, -.50, .84][i] + .06 * sin(TAU * u), .30, .62 + .80 * u); k.r = (40 * sin(TAU * u), 60 * u + i * 40, 90 * u); k.s = max(1e-3, sin(math.pi * u)) ** .5
    pg = slab(B, (0, 0, 0), (.075, .055, .003), '#fff6e2', 'matte', .001, 1)
    return pose

@scene(16, False, 12)
def excited():
    """be excited: the puppy and the presents"""
    N = room(paper('stars', '#e8b7a8', '#fbe8d6', '#f6d6c4'), planks('#a9764c'), 1, '#f7ead8'); light()
    slab(N, (.66, D1 - .03, .55), (.25, .02, .55), '#5b8f96'); [slab(N, (.66 + x, D1 - .055, z), (.085, .008, h), '#6fa3a8') for x in (-.11, .11) for z, h in ((.30, .20), (.80, .21))]; Node(N, (.47, D1 - .08, .56)).add(sph((0, 0, 0), .026), '#e5c078', 'brass', .005); slab(N, (.66, D1 - .02, 1.12), (.30, .03, .028), '#fbf4e8'); [slab(N, (.66 + s * .275, D1 - .02, .56), (.028, .03, .57), '#fbf4e8') for s in (-1, 1)]
    wr = Node(N, (.66, D1 - .10, .86)); wr.add(tor((0, 0, 0), .115, .034, 1), '#4f7f58', 'leaf', .008, Fur(9000, .030, .8, (0, -1, 0), r=.0022, wild=.5)); [wr.add(sph((.115 * cos(a), -.034, .115 * sin(a)), .015), '#c9403f', 'gloss', .004) for a in np.linspace(0, TAU, 8)[:-1]]; wr.add(uni(ell((-.035, -.045, -.12), (.040, .014, .026), (0, -25, 0)), ell((.035, -.045, -.12), (.040, .014, .026), (0, 25, 0)), sph((0, -.05, -.12), .016)), '#c9403f', 'cloth', .005)
    rug(N, -.05, .05, .66, .38, ['#c9583f', '#f3e2c4', '#5b8f96', '#f3e2c4'])
    def gift(x, y, s, c, rb, tr=0):
        K = Node(N, (x, y, s), (0, 0, tr)); K.add(box((0, 0, 0), (s, s, s), .012), c, 'matte', .010); K.add(uni(box((0, 0, 0), (s * .14, s * 1.012, s * 1.012), .003), box((0, 0, 0), (s * 1.012, s * .14, s * 1.012), .003)), rb, 'cloth', .007); K.add(uni(*[cut(ell((d * s * .32, 0, s * 1.20), (s * .34, s * .15, s * .20), (0, -d * 20, 0)), ell((d * s * .34, 0, s * 1.20), (s * .22, s * .3, s * .10), (0, -d * 20, 0))) for d in (-1, 1)], sph((0, 0, s * 1.10), s * .13)), rb, 'cloth', .005); return K
    act(); gift(-.76, .30, .17, '#5b8f96', '#f3d9a0', 12); gift(-.70, .30 + 0, .115, '#c9583f', '#fbf4e8', -10).p = (-.75, .30, .455 + .0); gift(-.50, .52, .13, '#e0b45c', '#a5466f', -14); gift(.60, .46, .15, '#a5466f', '#f3d9a0', 10)
    C, Wt = '#e0a95c', '#fbeed8'; b = Biped((.02, -.02), 1.30, C, Wt, Wt, fl=.040, ar=.048, n=1.1); b.body.add(tor((0, -.0, .60), .135, .026, 2, 1.0), '#c9403f', 'cloth', .007); b.body.add(sph((0, -.165, .565), .032), '#e5c078', 'brass', .005)
    F = uni(uni(ell((0, 0, .20), (.245, .215, .215)), mir(sph((.115, -.06, .11), .11)), k=.08), ell((0, -.205, .115), (.092, .090, .062)), k=.045); E = face(b, F, mixc(C, (Wt, spot(0, .10, .12, .085)), (Wt, lambda P: ss(.040, .020, np.abs(P[:, 0]) - .06 * ss(.24, .36, P[:, 2])) * ss(.13, .17, P[:, 2]) * (P[:, 1] < .06))), (.100, .215, .056, '#6a4020', dict(lid=.04, tilt=4)), (.160, (.042, .032, .030), '#1d1210'), None, 48000, .042); mouth_open(b.head, F, .080, .055, .048); tg = 0
    er = []
    for s in (-1, 1): e = Node(b.head, (s * .200, .03, .345), (0, 0, 0)); f = chain(spline([(0, 0, 0), (s * .075, -.01, -.02), (s * .115, -.02, -.12), (s * .105, -.02, -.22)], 5), list(np.interp(np.linspace(0, 1, 16), [0, .5, .85, 1], [.040, .062, .066, .040])), .02); e.add(lambda P, f=f, s=s: f(np.stack([P[:, 0], (P[:, 1]) * 1.6, P[:, 2]], 1)) * .8, '#c08440', 'skin', .007, Fur(9000, .042, .3, (0, 0, -1), clump=.7)); er.append((e, s))
    tl = tail(b.root, (.0, .17, .30), [(0, 0, 0), (.06, .12, .08), (.14, .16, .22), (.20, .14, .34)], [.040, .055, .055, .02], mixc(C, (Wt, lambda P: ss(.24, .32, P[:, 2]))), 12000, .060, (.3, 0, 1)); cf = [(slab(N, (0, 0, 0), (.020, .012, .002), ['#c9583f', '#5b8f96', '#e0b45c', '#a5466f', '#fbf4e8'][i % 5], 'matte', .0008, 1), RNG.uniform(-.9, .9), RNG.uniform(-.3, .5), i / 26 + RNG.uniform(0, .05), RNG.uniform(0, 360)) for i in range(26)]
    def pose(t):
        a = TAU * t; j = abs(sin(a)); b.root.p = (.02, -.02, .15 * j); q = .055 * sin(a * 2); b.pose((.31, -.16, .66 + .07 * j), (-.31, -.16, .66 + .07 * j), (1, .2, -.3), (-1, .2, -.3)); b.body.s = (1 + .03 * (1 - j), 1, 1 - .05 * (1 - j)); b.head.r = (-4 - 4 * j, 7 * sin(a), 5 * sin(a)); [e.__setattr__('r', (0, -s * (10 + 34 * (1 - abs(sin(a - .5)))), 0)) for e, s in er]; tl.r = (0, 0, 34 * sin(2 * a)); [l.__setattr__('r', (26 * j, 0, 0)) for l in b.L.values()]; [e.close(.04) for e in E]
        for k, x, y, ph, r0 in cf: u = (t + ph) % 1; k.p = (x + .05 * sin(TAU * (u * 2 + ph)), y, 1.60 - 1.62 * u); k.r = (r0 + 360 * u, r0 * 2 + 360 * u, r0)
    return pose

@scene(12, True, 8)
def horn():
    """blow a horn: the elephant and the golden horn"""
    N = room(paper('stripes', '#b9cbd6', '#a9becb', '#e5c078'), planks('#9a6a44'), 1, '#dfe6ea', trim='#f3efe6'); light()
    for x in (-.80, .80): 
        P = Node(N, (x, D1 - .05, 1.42)); P.add(both(lambda P_: np.abs(P_[:, 1] - .008 * np.sin(P_[:, 0] * 60)) * .8 - .006, both(box((0, 0, -.24), (.13, .03, .26), .002), lambda P_: -.50 + np.abs(P_[:, 0]) * -.9 + .10 - P_[:, 2])), mixc('#a5466f', ('#e5c078', lambda P_: ss(.112, .118, np.abs(P_[:, 0]))), ('#e5c078', lambda P_: ss(.004, 0, star_xz(P_, 0, -.20, .055)))), 'cloth', .007); P.add(cap((-.15, 0, .02), (.15, 0, .02), .010), '#e5c078', 'brass', .006)
    rug(N, 0, .05, .70, .38, ['#a5466f', '#e5c078', '#a5466f'])
    act(); C, Pk = '#9aa4b2', '#dba7ac'; b = Biped((-.34, .16), 1.22, C, '#b4bcc7', C, fl=.012, top='#a5466f', topm='cloth', hem=.25, ar=.055, leg=.066, turn=42, n=.8, arm=(.225, .225)); b.body.add(uni(*[sph((0, -.205 + .0 * i, .36 + i * .08), .016) for i in range(3)]), '#e5c078', 'brass', .005)
    F = uni(uni(ell((0, 0, .20), (.235, .215, .215)), mir(sph((.105, -.075, .10), .10)), k=.08), ell((0, -.150, .030), (.078, .085, .050)), k=.04); E = face(b, F, C, (.105, .215, .046, '#5a3a2a', dict(lid=.12)), None, None, 30000, .012, wild=.3); er = [ear(b, (s * .30, .06, .24), (0, s * 12, -s * 18), (.165, .185), C, Pk, 9000, .010, .030, .80, .007) for s in (-1, 1)]
    tr = []; pv = b.head; q0 = (0, -.165, .165); n = 10
    for i in range(n): k = Node(pv, q0 if i == 0 else (0, 0, -.046)); r = .062 - .0036 * i; k.add(uni(cap((0, 0, 0), (0, 0, -.046), r, r - .0036), tor((0, 0, -.022), r - .006, .009), k=.012), C, 'skin', .006, Fur(1500, .009, .3, (0, 0, -1), wild=.3)); tr.append(k); pv = k
    mo = on(F, 0, .032); b.head.add(tor((0, mo[1] + .004, .032), .027, .011, 1), '#7f6a74', 'clay', .004); b.head.add(ell((0, mo[1] + .010, .032), (.024, .014, .024)), '#4a1c26', 'gloss', .004); ck = [Node(b.head, (s * .112, -.105, .085)) for s in (-1, 1)]; [k.add(sph((0, 0, 0), .092), C, 'skin', .007, Fur(2600, .010, .35, (0, 0, -1), wild=.3)) for k in ck]; [k.add(ell((s * .052, -.074, .022), (.034, .014, .024), (0, 0, s * 35)), '#dd9aa0', 'felt', .005) for k, s in zip(ck, (-1, 1))]
    hn = Node(b.head, (0, mo[1] - .012, .034), (78, 0, 0), .86); prof = lambda z: .017 + .010 * ss(0, .2, z) + .105 * ss(.20, .44, z) ** 2.2; hn.add(lambda P: smax(np.abs(np.hypot(P[:, 0], P[:, 1]) - prof(P[:, 2])) * .75 - .006, np.abs(P[:, 2] - .20) - .235, .005), '#f0bf4a', 'brass', .0055); hn.add(uni(tor((0, 0, .435), .121, .009), tor((0, 0, .17), .028, .008), tor((0, 0, -.03), .021, .008)), '#f0bf4a', 'brass', .005); bn = Node(hn, (0, 0, .245)); bn.add(both(lambda P: np.abs(P[:, 0] - .008 * np.sin(P[:, 1] * 50 + P[:, 2] * 30)) * .8 - .004, box((0, -.115, 0), (.02, .085, .070), .004)), mixc('#4f7f86', ('#e5c078', lambda P: ss(.057, .062, np.abs(P[:, 2])) + ss(.186, .191, -P[:, 1]))), 'cloth', .005)
    sw = [Node(N) for _ in range(3)]; [k.add(both(tor((0, 0, 0), .10 + .05 * i, .010 - .001 * i, 1), lambda P: P[:, 0] + np.abs(P[:, 2]) * .75, .01), '#f6d98a', 'glow:1.0', .006) for i, k in enumerate(sw)]
    def pose(t):
        u = .5 - .5 * cos(TAU * t); b.body.r = (-2 - 4 * u, 0, 0); b.head.r = (-1 - 7 * u, 0, 8); M = b.body.world().inverted(); b.pose(tuple(M @ (hn.world() @ Vector((.034, .040, .185)))), (-.30, -.13, .235 + .015 * u), (.5, -.2, -1.2), (-1, .25, -.1)); tr[0].r = (-92 - 4 * u, 0, 0); [k.__setattr__('r', (q * (1 + .10 * u), 0, 0)) for k, q in zip(tr[1:], (-20, -24, -22, -16, -6, 8, 20, 26, 28))]; [k.__setattr__('s', .93 + .20 * u) for k in ck]; [e.__setattr__('r', (0, s * 12, -s * (18 + 22 * u))) for e, s in zip(er, (-1, 1))]; [e.close(.12 + .28 * u) for e in E]
        w = hn.world() @ Vector((0, 0, .47)); d = (hn.world().to_3x3() @ Vector((0, 0, 1))).normalized(); an = -math.degrees(math.atan2(d.z, d.x)) + 180
        for i, k in enumerate(sw): k.p = tuple(w + d * (.06 + .035 * i)); k.r = (0, an, 0); k.s = max(1e-3, min(1, max(0, u * 3.4 - i * .7)))
    return pose
def star_xz(P, x, z, r): a = np.arctan2(P[:, 0] - x, P[:, 2] - z); k = np.abs(((a / TAU * 5 + 99.5) % 1) - .5) * 2; return np.hypot(P[:, 0] - x, P[:, 2] - z) - r * (.48 + .52 * (1 - k))
from scenes2 import *
