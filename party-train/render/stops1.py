"""Stops 1 to 3: Valentine's Day, St. Patrick's Day, May Day. pose(t): t runs from 0 to 1 (and back again when pp is on)."""
from sets import *
S, INFO = {}, {}
def scene(n=12, pp=False, fps=8):
    def d(f): S[f.__name__] = f; INFO[f.__name__] = (n, pp, fps); return f
    return d
def rest(E, v=None): [e.close(e.rest if v is None else v) for e in E]
# ---------------------------------------------------------------- 1. Valentine's Day
def postbox(N, p, c='#c23b3f'):
    K = Node(N, p); K.add(uni(cyl((0, 0, .32), .125, .30, .01), cyl((0, 0, .03), .14, .035, .01), cyl((0, 0, .64), .145, .022, .01), both(ell((0, 0, .655), (.13, .13, .06)), lambda P: .65 - P[:, 2])), c, 'gloss', .010); slab(K, (0, -.122, .52), (.062, .012, .013), '#2b2025', 'gloss'); slab(K, (0, -.122, .36), (.052, .008, .062), '#fbf4e8'); [slab(K, (0, -.132, .385 - i * .022), (.036, .002, .003), '#8a7f8f', 'matte', .001, 1) for i in range(4)]; return K
@scene(12, False, 8)
def valentine():
    """Valentine's Day: the pig and a very big heart"""
    N = street(); act(); postbox(N, (-.74, .20, -.02)); lt = slab(N, (-.735, .055, .515), (.050, .055, .004), '#fbf4e8', 'matte', .002, 1, (8, 0, 0)); heart(lt, (0, -.02, .006), .016, '#c8344a', rot=(-90, 0, 0)); P = pig((.04, .08), 1.26, 0, '#f4e6d8', lambda *_: 0) if 0 else pig((.04, .08), 1.26, 0, '#4f7fae'); b = P.b; scarf(P, '#f7efe2', tail_=0); H_ = heart(N, (0, 0, 0), .205, '#c8344a', 'gloss', th=.62, h=.010); fl = [(heart(N, (0, 0, 0), .040 + .012 * (i % 3), ['#e0707f', '#c8344a', '#f4c6cc'][i % 3], 'gloss', th=.7), [-.40, .46, -.52, .40, .60][i], i / 5) for i in range(5)]
    def pose(t):
        a = TAU * t; b.body.r = (0, 3 * sin(a), 0); k = 1 + .065 * max(0, sin(2 * a)) ; c = wd(b, (0, -.33, .36)); H_.p = tuple(c); H_.s = k; H_.r = (0, 3 * sin(a), 0); reach(b, c + Vector((.205 * k, -.01, -.015)), c + Vector((-.205 * k, -.01, -.015))); P.head.r = (3, 5 * sin(a), 0); [e.__setattr__('r', (10, s * (26 + 5 * sin(2 * a)), s * 14)) for e, s in zip(P.er, (-1, 1))]; blink(P.E, t, .8, .05); N.go(t)
        for k_, x, ph in fl: u = (t + ph) % 1; k_.p = (x + .05 * sin(TAU * (u + ph)), -.05, .75 + .75 * u); k_.s = max(1e-3, min(1, 5 * u, 4 * (1 - u))); k_.r = (0, 16 * sin(TAU * u), 0)
    return pose
@scene(12, True, 8)
def comeover():
    """come over: the rabbit brings a cake to the cat's house"""
    N = street(hearts=False, houses=((-1.08, 1.25, .36, .60, '#a9c3cf'), (-.30, 1.36, .34, .74, '#e2a48e')), lamp=None); lamp_post(N, -.86, .62, 1.12); K = door_house(N, .55, .62, '#e6b98c', '#5b8f96', 100, h=1.02, w=.72); wreath_(K.D, (.195, -.045, .70), .070, .024, s=.017); 
    slab(K, (.47, .015, .66), (.135, .014, .20), '#fbf4e8'); slab(K, (.47, .002, .66), (.115, .008, .18), '#ffd995', 'glow:1.2', .003); slab(K, (.47, -.008, .66), (.007, .008, .18), '#fbf4e8'); slab(K, (.47, -.008, .70), (.115, .008, .007), '#fbf4e8'); slab(K, (.47, -.03, .44), (.165, .05, .014), '#fbf4e8'); slab(K, (.47, -.03, .465), (.160, .045, .012), '#fbfcff', 'felt', .010)
    [slab(K, (x_, .015, z_), (.050, .008, .020), '#c98f62', 'matte', .006) for x_, z_ in ((-.50, .30), (-.60, .62), (-.44, .95), (-.58, 1.22), (.52, .22), (.60, 1.06), (.36, 1.22), (-.36, 1.36), (.05, 1.40))]
    lamp_ = Node(K, (0, -.09, 1.03)); 
    for i, (x, y) in enumerate(((-1.0, -.42), (-.88, -.33), (-.80, -.40))): Node(N, (x, y, .016), (0, 0, -60)).add(uni(ell((0, 0, 0), (.030, .055, .006)), ell((0, -.05, 0), (.024, .02, .006))), '#c3d0ea', 'felt', .006)
    act(); C = cat((.57, .28), .90, -10, '#c9583f', arm=(.205, .205)); P = rabbit((-.42, -.06), 1.06, 22, '#e0a63c'); scarf(P, '#a5466f', tail_=0); ck = cake_(N, (0, 0, 0), .115)
    def pose(t):
        u = .5 - .5 * cos(math.pi * t); w = 2 * math.pi * t; P.root.p = (-.46 + .07 * u, -.06, .014 * abs(sin(w))); P.b.L['L'].r = (14 * cos(math.pi * t), 0, 0); P.b.L['R'].r = (-14 * cos(math.pi * t), 0, 0); P.body.r = (0, 3 * u, 0); c = wd(P.b, (.02, -.36, .33)); ck.p = tuple(c); reach(P.b, c + Vector((.12, .02, -.015)), c + Vector((-.12, -.02, -.015)), (.8, .2, -.5), (-.8, .2, -.5)); P.head.r = (0, 6 * u - 3, 8); [e.__setattr__('r', (-6 * u, s * (14 + 5 * u), 0)) for e, s in zip(P.er, (-1, 1))]
        C.body.r = (0, -4 * u, 0); C.pose((.32, -.20, .72 + .06 * u), (-.33 - .04 * u, -.20, .50 + .05 * u), (1, .1, -.3), (-1, .1, -.4)); C.b.F_['L'].M = C.b.F_['L'].M @ Matrix.Rotation(math.radians(20 * sin(w)), 4, 'Y'); C.head.r = (2, -8 + 6 * u, -8); rest(P.E); rest(C.E); N.go(t * .5)
    return pose
@scene(12, True, 8)
def exchange():
    """exchange: a red card for a blue card"""
    N = street(); act(); A = squirrel((-.44, .06), 1.10, 16, '#5f8f9a'); B = raccoon((.44, .06), 1.10, -16, '#e2a13c'); scarf(A, '#f0dcb8', tail_=0); scarf(B, '#4f7f86', tail_=0); c1 = cardboard(N, '#fbf4e8', .080, .105, 'heart', '#c8344a'); c2 = cardboard(N, '#fbf4e8', .080, .105, 'star', '#3f73ad')
    def pose(t):
        u = ss(.12, .88, t); m = sin(math.pi * u); v = ss(.36, .64, u); A.body.r = (0, 5 * m, 0); B.body.r = (0, -5 * m, 0)
        la = Vector((-.20 + .13 * m, -.34, .53 + .03 * m)); rb = Vector((.20 - .13 * m, -.34, .50 - .02 * m)); reach(A.b, la, wd(A.b, (-.24, -.24, .34)), (.6, .2, -.8)); reach(B.b, wd(B.b, (.24, -.24, .34)), rb, eR=(-.6, .2, -.8)); 
        ha, hb = hand(A.b, 'L'), hand(B.b, 'R'); p1 = ha.lerp(hb, v); p2 = hb.lerp(ha, v); c1.p = (p1.x, p1.y - .045 - .05 * sin(math.pi * v), p1.z + .085); c2.p = (p2.x, p2.y - .045 + .02 * sin(math.pi * v), p2.z + .085); c1.r = (0, 8 - 16 * v, 0); c2.r = (0, -8 + 16 * v, 0)
        A.head.r = (6, 4 * m, 10); B.head.r = (6, -4 * m, -10); blink(A.E, t, .5, .03); rest(B.E); A.tl.r = (0, 5 * u, 0); N.go(t * .5)
    return pose
@scene(12, True, 8)
def exgifts():
    """exchange gifts: a small friend gives a big gift, a big friend gives a small one"""
    N = street(); act(); A = elephant((-.46, .10), 1.18, 20, '#4f7f86', trunk=(-12, 8, 10, 10, 8, 4, -4, -10, -14, -18)); B = mouse((.50, .02), .94, -20, '#e0a63c'); scarf(A, '#e0b45c', tail_=0); scarf(B, '#a5466f', tail_=0); g1 = gift(N, (0, 0, 0), .062, '#c8344a', '#f6d98a'); g2 = gift(N, (0, 0, 0), .145, '#5b8f96', '#fbf4e8')
    def pose(t):
        u = ss(.05, .95, t); A.body.r = (3 * u, 4 * u, 0); B.body.r = (2 * u, -4 * u, 0); p = Vector((-.17 + .07 * u, -.36, .50 + .04 * u)); reach(A.b, p, wd(A.b, (-.31, -.12, .30)), (.6, .2, -.8)); h_ = hand(A.b, 'L'); g1.p = (h_.x + .005, h_.y - .03, h_.z + .095); g1.r = (0, 0, 14)
        c = wd(B.b, (-.05 - .10 * u, -.37, .42 + .06 * u)); g2.p = tuple(c); g2.r = (0, 0, -14); reach(B.b, c + Vector((.150, .015, -.06)), c + Vector((-.145, -.045, -.06)), (.8, .2, -.5), (-.8, .2, -.6)); A.head.r = (8, 5 * u, 12); B.head.r = (-6, -5 * u, -12); [e.__setattr__('r', (0, s * 12, -s * (18 + 14 * u))) for e, s in zip(A.er, (-1, 1))]; rest(A.E); blink(B.E, t, .1, .05); [k.__setattr__('r', (q + 5 * u, 0, 0)) for k, q in zip(A.tr[5:], (4, -4, -10, -14, -18))]; N.go(t * .5)
    return pose
# ---------------------------------------------------------------- 2. St. Patrick's Day
def goldpot(N, p, s=1.):
    K = Node(N, p, sc=s); K.add(uni(both(ell((0, 0, .13), (.17, .17, .15)), lambda P: P[:, 2] - .235), tor((0, 0, .235), .135, .020), *[sph((.10 * cos(a), .10 * sin(a), .012), .026) for a in (.5, 2.6, 4.7)]), '#3a3f4c', 'gloss', .008); r = np.random.default_rng(1)
    for i in range(26): a = r.uniform(0, TAU); q = .105 * math.sqrt(r.random()); K_ = Node(K, (q * cos(a), q * sin(a), .255 + .045 * (1 - q / .11) + r.uniform(0, .01)), (r.uniform(-28, 28), r.uniform(-28, 28), 0)); K_.add(uni(cyl((0, 0, 0), .030, .005, .003), tor((0, 0, .003), .024, .004)), '#f2c03c', 'brass', .004)
    return K
@scene(12, False, 8)
def patrick():
    """St. Patrick's Day: the fox in green"""
    N = green(rainbow=True); act(); goldpot(N, (.70, .10, 0), 1.25); P = fox((-.10, .05), 1.24, 0, '#2f7a4a'); tophat(P.head, P.z - .055, s=1.05); neckbow(P, '#e58a3a', .080); sh = shamrock(N, (0, 0, 0), .115); w_ = [(shamrock(N, (0, 0, 0), .036, '#4fae66', stem=False), x, i / 4) for i, x in enumerate((-.78, .42, -.60, .86))]
    def pose(t):
        a = TAU * t; P.root.p = (-.10, .05, .035 * abs(sin(a))); P.body.r = (0, 6 * sin(a), 0); P.b.L['L'].r = (0, 0, 0); P.b.L['L'].r = (-26 * max(0, sin(a)), 0, 0); P.b.L['R'].r = (-26 * max(0, -sin(a)), 0, 0); P.pose((.27, -.20, .46), (-.33, -.17, .68 + .03 * sin(2 * a)), (1, .1, -.5), (-1, .1, -.4)); h_ = hand(P.b, 'R'); sh.p = (h_.x + .0, h_.y - .035, h_.z + .115); sh.r = (0, 10 * sin(a), 0); P.head.r = (2, -8 * sin(a), 0); P.tl.r = (0, 9 * sin(a + 1), 0); blink(P.E, t, .5, .05)
        for k, x, ph in w_: u = (t + ph) % 1; k.p = (x + .04 * sin(TAU * u), .0, 1.45 - 1.0 * u); k.r = (0, 200 * u, 0); k.s = max(1e-3, min(1, 5 * u, 5 * (1 - u)))
    return pose
@scene(12, False, 8)
def gang():
    """gang: five green caps"""
    N = green(); act(); L = [raccoon((-.72, .22), .98, 12, '#3f6f8f'), cat((-.27, .42), 1.12, 4, '#a5466f'), bear((.24, .42), 1.12, -4, '#c98a3c'), beaver((.72, .22), .98, -12, '#8a4f6a'), mouse((.0, -.16), .70, 0, '#2f7a4a')]; [flatcap(p, *[('#2f7a4a', '#25613b'), ('#3f8f5a', '#2d6b43')][i % 2]) for i, p in enumerate(L)]
    def pose(t):
        a = TAU * t
        for i, p in enumerate(L):
            q = a + i * .9; p.root.p = (p.root.p[0], p.root.p[1], .016 * abs(sin(q))); p.body.r = (0, 3.5 * sin(q), 0); p.head.r = (3, -7 * sin(q), 5 * sin(a + i)); blink(p.E, t, .15 + .17 * i, .04)
            if i == 4: p.pose((.24, -.20, .50 + .03 * sin(2 * a)), (-.265, -.09, .335), (.9, .1, -.6), (-1, .3, -.1))
            elif i in (0, 1): p.pose((.265, -.09, .335), (-.265, -.09, .335), (1, .3, -.1), (-1, .3, -.1))
            else: p.pose((.265, -.09, .335), (-.265, -.09, .335), (1, .3, -.1), (-1, .3, -.1))
    return pose
def rail(N, x, y, z=1.05, w=.30, cs=('#c9583f', '#e0b45c', '#4f86a8', '#a5466f', '#5f8f6a')):
    N.add(uni(cap((x - w, y, .02), (x - w, y, z), .012), cap((x + w, y, .02), (x + w, y, z), .012), cap((x - w, y, z), (x + w, y, z), .012), cap((x - w, y - .14, .02), (x - w, y + .14, .02), .013), cap((x + w, y - .14, .02), (x + w, y + .14, .02), .013)), '#c9a05c', 'brass', .009)
    for i, c in enumerate(cs):
        px = x - w * .72 + i * w * 1.44 / (len(cs) - 1); K = Node(N, (px, y, z), (0, 0, 62)); K.add(tube([(0, 0, -.09), (0, 0, -.02), (.0, .02, .010), (0, 0, .022)], .005), '#7a6a5a', 'metal', .005); hgt = .42 + .10 * (i % 2); K.add(both(lambda P: (np.hypot(P[:, 0] / (1 + 1.1 * np.clip(-P[:, 2] - .10, 0, 1)), P[:, 1] * 1.7) - .085 - .010 * np.sin(P[:, 0] * 80)) * .7, lambda P: np.maximum(P[:, 2] + .085 + .5 * np.abs(P[:, 0]) * (np.abs(P[:, 0]) > .03), -hgt - .09 - P[:, 2]), .012), mixc(c, ('#fbf4e8', lambda P, i=i: (i % 2) * ss(.2, .5, np.sin(P[:, 2] * 60)))), 'cloth', .009)
def mirror(N, p, w, h, r=(0, 0, 0), frame='#e0b45c'):
    K = Node(N, p, r); K.add(cut(ell((0, 0, h), (w + .035, .025, h + .035)), ell((0, -.01, h), (w, .06, h))), frame, 'brass', .009); K.add(uni(cap((-w * .8, .10, -.02), (-w * .4, .02, h * .5), .012), cap((w * .8, .10, -.02), (w * .4, .02, h * .5), .012)), frame, 'brass', .008); m = Node(K, (0, 0, h)); m.add(both(ell((0, 0, 0), (w, .4, h)), lambda P: np.abs(P[:, 1]) - .004), '#f2f6fa', 'mirror', .010); return K
def fake_wall(p, u):
    o = plane('front', paper('stripes', '#dcead9', '#cfe2cb', '#8fbf95', 2.1, 1.0), p, u, (0, 0, 5)); nt = o.data.materials[0].node_tree; q = nt.nodes['Principled BSDF']; T = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]; nt.links.new(T.outputs[0], q.inputs['Emission Color']); q.inputs['Emission Strength'].default_value = .45
def _mirror_mat(): 
    m = mat('mirror', lambda m, nt, p: setp(p, Metallic=1., Roughness=.02, Base_Color=(.92, .95, .97, 1)))
@scene(12, True, 8)
def dressup():
    """dress up: the kangaroo in front of the mirror"""
    _mirror_mat(); N = room(paper('stripes', '#dcead9', '#cfe2cb', '#8fbf95'), planks('#b07a4e'), 1, '#f6efe0'); light(); act(False); rug(N, .05, .0, .55, .36, ['#3f8f5a', '#f3e6cc', '#3f8f5a']); act(); rail(N, -.62, .55, 1.12, .32); mirror(N, (.66, .46, .06), .25, .56, (0, 0, -22)); P = kangaroo((.08, .02), 1.03, 10, '#2f7a4a', 'knit:24', sleeve=.0); [fake_wall(*q) for q in (((4, -5.6, -1), (-8, 0, 0)), ((-2.6, -5.6, -1), (0, 5.0, 0)))]; neckbow(P, '#e58a3a', .085); h_ = tophat(N, 0, s=1.05, rot=(0, 0, 0)); bx = Node(N, (-.72, -.20, 0), (0, 0, 14)); bx.add(cut(box((0, 0, .10), (.17, .13, .10), .008), box((0, 0, .13), (.155, .115, .10), .006)), '#d8b07a', 'matte', .008); [Node(bx, (x, y, .20)).add(ell((0, 0, 0), (.08, .07, .035), (0, r_, 0)), c, 'knit:40', .007) for x, y, r_, c in ((-.07, .02, 14, '#c9583f'), (.06, -.03, -10, '#4f86a8'), (.02, .05, 6, '#e0b45c'))]
    def pose(t):
        u = ss(0, 1, t); P.body.r = (0, 2 * sin(math.pi * u), 0); P.head.r = (-3 * (1 - u), 0, 4 - 8 * u); c = P.head.world() @ Vector((0, .02, P.z - .055 + .15 * (1 - u))); h_.p = tuple(c); h_.r = (-6 + 8 * (1 - u), 10 * (1 - u), 6); reach(P.b, c + Vector((.215, -.03, .005)), c + Vector((-.215, -.03, .005)), (1, .1, .1), (-1, .1, .1)); [e.__setattr__('r', (30 * u, s * (22 + 34 * u), 0)) for e, s in zip(P.er, (-1, 1))]; blink(P.E, t, .55, .05)
    return pose
@scene(12, False, 9)
def cool():
    """cool: the cat, the glasses and the skateboard"""
    N = green(); act(); P = cat((0, .02), 1.20, -12, '#2f7a4a', 'cloth'); specs(P, '#1f6b46', '#f2c03c', star=True); flatcap(P, '#e58a3a', '#c9702a', y=.02) if 0 else None; P.b.body.add(tor((0, 0, .60), .125, .010, 2, 1.0), '#f2c03c', 'brass', .005); shamrock(P.body, (0, -.215, .47), .036, '#f2c03c', stem=True); sk = Node(N); sk.add(uni(box((0, 0, 0), (.27, .085, .012), .010), ell((.30, 0, .020), (.065, .083, .014), (0, -22, 0)), ell((-.30, 0, .020), (.065, .083, .014), (0, 22, 0)), k=.02), mixc('#c9583f', ('#f2c03c', lambda Q: ss(.25, .35, np.sin(Q[:, 0] * 40)))), 'gloss', .007); wh = [Node(sk, (x, y, -.045)) for x in (-.19, .19) for y in (-.065, .065)]; [w.add(cyl((0, 0, 0), .035, .020, .006, ax=1), '#fbf4e8', 'gloss', .005) or w.add(sph((.018, -.018, 0), .009), '#c9583f', 'gloss', .004) for w in wh]
    def pose(t):
        a = TAU * t; x = .13 * sin(a); sk.p = (x, .0, .088); sk.r = (0, 0, 0); P.root.p = (x, .02, .100); P.body.r = (0, 6 * cos(a), 0); P.b.L['L'].p = (.13, 0, .20); P.b.L['R'].p = (-.13, 0, .20); P.pose((.36, -.12, .56 + .05 * sin(2 * a)), (-.17, -.30, .52 + .02 * sin(2 * a)), (1, .1, -.6), (-1, .1, -.3)); P.head.r = (4 * sin(2 * a), 6 * cos(a), 4 * sin(a)); [w.__setattr__('r', (0, x * 900, 0)) for w in wh]; P.tl.r = (0, 8 * sin(a), 0); rest(P.E)
    return pose
@scene(12, True, 9)
def joingame():
    """join in a game: the mouse wants to play too"""
    N = green(bunting=False); act(); A = rabbit((-.68, .28), 1.08, 24, '#5f86a8'); B = bear((.68, .28), 1.12, -24, '#c9583f'); M_ = mouse((.0, -.12), .86, 0, '#e0a63c'); bl = Node(N); bl.add(sph((0, 0, 0), .115), lambda P: np.where((np.floor((np.arctan2(P[:, 1], P[:, 0]) / TAU + .5) * 6).astype(int) % 2 == 0)[:, None], rgb('#fbf4e8'), rgb('#e58a3a')), 'gloss', .007)
    def pose(t):
        u = t; p = Vector((-.37, -.09, .72)).lerp(Vector((.37, -.09, .72)), u) + Vector((0, 0, .62 * 4 * u * (1 - u) * .92)); bl.p = tuple(p); bl.r = (0, 260 * u, 0); e0 = 1 - min(1, u / .28); e1 = max(0, (u - .72) / .28); la = Vector((-.38, -.08, .66 + .06 * (1 - e0))); lb = Vector((.38, -.08, .66 + .06 * (1 - e1)))
        reach(A.b, la + Vector((.02, .11, -.02)), la + Vector((-.06, -.11, -.04)), (.6, .1, -.7), (-.6, .1, -.8)); reach(B.b, lb + Vector((.06, -.11, -.04)), lb + Vector((-.02, .11, -.02)), (.6, .1, -.8), (-.6, .1, -.7)); j = sin(math.pi * u); M_.root.p = (.0, -.12, .16 * j); M_.pose((.36, -.13, .62 + .08 * j), (-.36, -.13, .62 + .08 * j), (1, .1, -.4), (-1, .1, -.4)); [l.__setattr__('r', (24 * j, 0, 0)) for l in M_.b.L.values()]; M_.head.r = (-14 * j, 0, 14 * (u - .5)); A.head.r = (-6 * j, 5, 6); B.head.r = (-6 * j, -5, -6); [e.__setattr__('r', (-10 * j, s * (14 + 6 * j), 0)) for e, s in zip(A.er, (-1, 1))]; [rest(q.E) for q in (A, B, M_)]
    return pose
# ---------------------------------------------------------------- 3. May Day
@scene(12, True, 8)
def mayday():
    """May Day: the pole and its ribbons"""
    N = meadow(trees=True); K = Node(N, (0, .30, 0)); act(); K.add(cap((0, 0, -.02), (0, 0, 1.36), .028), lambda P: np.where((np.sin(P[:, 2] * 34 + np.arctan2(P[:, 1], P[:, 0])) > 0)[:, None], rgb('#fbf4e8'), rgb('#d9808f')), 'gloss', .008); wr = wreath_(K, (0, 0, 1.38), .125, .038, ax=2, n=12, s=.034); K.add(sph((0, 0, 1.44), .040), '#f2c24e', 'brass', .007)
    cs = ['#c8506a', '#4f86a8', '#f2c24e', '#5f9f6a', '#a58ad0', '#e58a3a']; rb = [rope(N, c, .0025, 'cloth', .017) for c in cs]; A = fox((-.60, .02), 1.08, 24, '#fbf4e8', 'cloth'); B = rabbit((.60, .02), 1.04, -24, '#fbf4e8', 'cloth'); [p.body.add(both(cut(grow(p.b.bf, .034), grow(p.b.bf, .020)), lambda P: np.maximum(P[:, 2] - .60, .30 - P[:, 2])), c, 'cloth', .008) for p, c in ((A, '#4f86a8'), (B, '#c8506a'))]; wreath_(A.head, (0, 0, A.z - .050), .155, .034, ax=2, n=10, s=.036); neckbow(B, '#f2c24e', .07); gs = [(-.98, .62, .02), (.98, .62, .02), (-.35, 1.02, .02), (.38, 1.0, .02)]
    def pose(t):
        u = ss(0, 1, t); a = math.pi * t
        for p, s in ((A, -1), (B, 1)): p.root.p = (s * (.64 - .10 * u), .06 - .16 * u, .03 * sin(2 * a) ** 2); p.root.r = (0, 0, -s * (14 + 22 * u)); p.body.r = (0, s * (7 - 10 * u), 0); p.head.r = (-5, -s * 6 * u, -s * 6); p.b.L['L'].r = (20 * cos(a), 0, 0); p.b.L['R'].r = (-20 * cos(a), 0, 0)
        A.pose((.30, -.16, .72), (-.33, -.10, .42 + .05 * u), (1, .1, -.4), (-1, .1, -.3)); B.pose((.33, -.10, .42 + .05 * u), (-.30, -.16, .72), (1, .1, -.3), (-1, .1, -.4)); top = Vector((0, .30, 1.38)); wr.r = (0, 0, 24 * u); span(rb[0], top + Vector((-.10, -.05, 0)), hand(A.b, 'L')); span(rb[1], top + Vector((.10, -.05, 0)), hand(B.b, 'R')); [span(k, top + Vector((.10 * (1 if g[0] > 0 else -1), .05, 0)), Vector(g) + Vector((0, 0, .02))) for k, g in zip(rb[2:], gs)]; rest(A.E); blink(B.E, t, .5, .05)
    return pose
@scene(12, False, 8)
def wreath():
    """wreath: flowers for the head and flowers for the friend"""
    N = meadow(); act(); P = mouse((0, .06), 1.26, 0, '#8fa9d0'); wreath_(P.head, (0, .0, P.z - .070), .168, .032, ax=2, n=12, s=.032); W1 = wreath_(N, (0, 0, 0), .185, .052, ax=1, n=11, s=.044); bf = []
    for i, c in enumerate(('#f2a04e', '#8fb0e8')): K = Node(N); K.add(cap((0, 0, -.02), (0, 0, .02), .006), '#4a3a34', 'felt', .003); w = [Node(K) for _ in (0, 1)]; [q.add(uni(ell((s * .026, 0, .012), (.026, .003, .020), (0, -s * 25, 0)), ell((s * .020, 0, -.014), (.018, .003, .015), (0, s * 25, 0))), c, 'leaf', .003) for q, s in zip(w, (-1, 1))]; bf.append((K, w))
    def pose(t):
        a = TAU * t; P.body.r = (0, 4 * sin(a), 0); c = wd(P.b, (0, -.36, .37)); W1.p = tuple(c); W1.r = (0, 14 * sin(a), 0); reach(P.b, c + Vector((.185, -.005, -.01)), c + Vector((-.185, -.005, -.01)), (.9, .2, -.5), (-.9, .2, -.5)); P.head.r = (5, -5 * sin(a), 0); [e.__setattr__('r', (0, s * (34 + 3 * sin(2 * a)), 0)) for e, s in zip(P.er, (-1, 1))]; P.tl.r = (0, 6 * sin(a), 0); blink(P.E, t, .6, .05)
        for i, (K, w) in enumerate(bf): q = a + i * 2.4; K.p = ((-.50, .52)[i] + .05 * sin(q), -.10, (1.00, 1.16)[i] + .05 * sin(2 * q)); K.s = 1.6; K.r = (0, 16 * sin(q), 0); f = 60 * (int(t * 12 + i) % 2); [k.__setattr__('r', (0, 0, s * f)) for k, s in zip(w, (-1, 1))]
    return pose
def balalaika(N):
    K = Node(N); K.add(both(both(lambda P: np.maximum(np.abs(P[:, 0]) * .86 + P[:, 2] * .50 - .085, -.115 - P[:, 2]), lambda P: np.abs(P[:, 1]) - .040, .012), lambda P: P[:, 1] * 0 - 1), '#b8692c', 'gloss', .007); K.add(both(lambda P: np.maximum(np.abs(P[:, 0]) * .86 + P[:, 2] * .50 - .078, -.108 - P[:, 2]), lambda P: np.abs(P[:, 1] + .042) - .004), mixc('#e9b872', ('#3a2018', lambda P: ss(.026, .023, np.hypot(P[:, 0], P[:, 2] + .012))), ('#c8344a', lambda P: ss(.034, .031, np.hypot(P[:, 0], P[:, 2] + .012)) * ss(.026, .029, np.hypot(P[:, 0], P[:, 2] + .012))), ('#8a4a22', lambda P: ss(.012, .008, np.abs(P[:, 2] + .075)) * (np.abs(P[:, 0]) < .030))), 'gloss', .005)
    K.add(uni(box((0, -.030, .27), (.014, .012, .16), .004), both(box((0, -.022, .455), (.030, .010, .042), .006), lambda P: P[:, 1] * 0 - 1)), '#7a4524', 'wood', .005); [slab(K, (0, -.044, z), (.014, .002, .0015), '#e5c078', 'brass', .0005, 1) for z in np.arange(.15, .41, .035)]; [slab(K, (x, -.050, .16), (.0012, .0012, .245), '#f3efe6', 'metal', .0005, 1) for x in (-.007, 0, .007)]; [K.add(cap((s * .028, -.022, .435 + .024 * i), (s * .050, -.022, .435 + .024 * i), .006), '#fbf4e8', 'gloss', .004) for s in (-1, 1) for i in (0, 1)]; return K
@scene(12, False, 9)
def traditional():
    """traditional: an old song and an old shirt"""
    N = meadow(); act(); em = lambda P: np.where(((np.abs(np.sin(P[:, 0] * 62)) + np.abs(np.sin(P[:, 2] * 90 + .5))) > 1.25)[:, None], rgb('#fbf6ea'), rgb('#c23b3f')); shirt = lambda P: np.where(((P[:, 2] < .335) & (P[:, 2] > .285))[:, None], em(P), np.where(((np.abs(P[:, 0] - .05) < .034) & (P[:, 1] < 0) & (P[:, 2] > .43))[:, None], em(P), rgb('#fbf6ea'))); P = bear((0, .06), 1.26, 0, '#fbf6ea', 'cloth', trim='#c23b3f') if 0 else None
    b = Biped((0, .06), 1.26, '#8a5a34', '#c99663', '#6a4226', turn=0, top=lambda P: shirt(P) if np.ptp(P[:, 2]) > .30 else np.broadcast_to(rgb('#fbf6ea'), P.shape), topm='cloth', trim='#c23b3f', ar=.050, arm=(.205, .205), fl=.034, hem=.22); C = '#8a5a34'; F = uni(uni(ell((0, 0, .20), (.262, .23, .230)), mir(sph((.140, -.06, .105), .125)), k=.09), ell((0, -.215, .115), (.095, .095, .075)), k=.05); E = face(b, F, mixc(C, ('#dcb183', spot(0, .105, .125, .085))), (.105, .215, .052, '#6a4020', dict(lid=.10)), (.155, (.044, .030, .030), '#1d1210'), None, 46000, .038); mouth_open(b.head, F, .070, .046, .034); er = [ear(b, (s * .195, .02, .375), (0, s * 28, 0), (.075, .078), C, '#dcb183') for s in (-1, 1)]; b.body.add(both(grow(b.bf, .036), lambda P: np.abs(P[:, 2] - .372) - .014, .006), '#c23b3f', 'cloth', .006); P = pack(b, E, F, er); fc = Node(P.head, (0, 0, P.z - .050), (-4, 0, 0)); fc.add(uni(both(ell((0, 0, 0), (.165, .155, .105)), lambda Q: .012 - Q[:, 2], .01), cyl((0, 0, .022), .166, .026, .008), both(ell((0, -.125, .006), (.105, .085, .014)), lambda Q: Q[:, 1] + .08)), mixc('#2f4a78', ('#1f2f50', lambda Q: ss(.050, .046, Q[:, 2]))), 'cloth', .007); flower(fc, (.135, -.095, .055), .036, '#c8344a', '#f2c24e', (0, 0, 40)); bk = balalaika(N); bk.s = 1.22; nt = []
    for i in range(4): k = Node(N); k.add(uni(ell((0, 0, 0), (.034, .012, .025), (0, -22, 0)), cap((.028, 0, .005), (.028, 0, .13), .006), tube([(.028, 0, .13), (.06, 0, .105), (.065, 0, .07)], [.010, .008, .004]), k=.004), ['#c8506a', '#4f86a8', '#f2c24e', '#5f9f6a'][i], 'gloss', .005); nt.append((k, [-.60, .66, -.74, .52][i], i / 4))
    def pose(t):
        a = TAU * t; P.root.p = (0, .06, .02 * abs(sin(a))); P.body.r = (0, 4 * sin(a), 0); o = wd(b, (-.055, -.315, .365)); bk.p = tuple(o); bk.r = (-6, 56, 4); W_ = bk.world(); reach(b, W_ @ Vector((0, -.012, .335)), W_ @ Vector((.028 + .035 * sin(2 * a), -.080, -.03)), (.9, .2, -.5), (-1, .1, -.2)); P.head.r = (0, 7 * sin(a), 8 * sin(a)); b.L['R'].r = (-10 * max(0, sin(2 * a)), 0, 0); blink(E, t, .45, .12)
        for k, x, ph in nt: u = (t + ph) % 1; k.p = (x + .05 * sin(TAU * u), -.05, .72 + .62 * u); k.s = max(1e-3, sin(math.pi * u)) * 1.15; k.r = (0, 14 * sin(TAU * u), 0)
    return pose
@scene(12, True, 8)
def tricks():
    """perform tricks: not a rabbit in the hat"""
    N = meadow(); garland(N, (-1.45, .75, 1.60), (1.45, .75, 1.62), 11, .13, lambda p, i: flag(N, p, ['#c8506a', '#f2c24e', '#4f86a8', '#5f9f6a'][i % 4], .080)); act(); tb = Node(N, (.40, -.02, 0)); f = both(lambda P: (np.hypot(P[:, 0], P[:, 1]) - .27 - (.045 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 9) * ss(.42, .1, P[:, 2]))) * .8, lambda P: np.maximum(P[:, 2] - .42, .04 - P[:, 2]), .015); tb.add(f, mixc('#4f5fa0', ('#f2c24e', lambda P: ss(.075, .068, P[:, 2]))), 'cloth', .011); [Node(tb, (.29 * cos(a), .29 * sin(a), .25), (0, 0, math.degrees(a) + 90)).add(lambda P: smax(star3_(P, .036), np.abs(P[:, 1]) - .008, .002), '#f2c24e', 'felt', .005) for a in (-2.6, -1.95, -1.2, -.5)]
    H_ = Node(tb, (0, 0, .425)); H_.add(uni(cut(cyl((0, 0, .13), .148, .13, .012, .172), cyl((0, 0, .15), .135, .13, .010, .160)), both(tor((0, 0, .26), .205, .040, 2, .28), lambda P: .165 - np.hypot(P[:, 0], P[:, 1])), k=.006), '#2b2633', 'felt', .008); H_.add(cut(cyl((0, 0, .215), .178, .022, .004), cyl((0, 0, .215), .162, .05)), '#c8344a', 'cloth', .007)
    P = fox((-.44, .10), 1.20, 10, '#2b2633', 'cloth', trim='#4a4058'); cloak(P.b, '#c8344a', .08); P.b.body.add(both(both(grow(P.b.bf, .030), lambda Q: np.abs(Q[:, 0]) - .055 - .0 * Q[:, 2]), lambda Q: np.maximum(Q[:, 1], np.maximum(.30 - Q[:, 2], Q[:, 2] - .60))), '#fbf6ea', 'cloth', .007); neckbow(P, '#c8344a', .070); tophat(P.head, P.z - .055, '#2b2633', '#c8344a', .92, buckle=None); M_ = mouse((.40, -.02), .62, 0, '#f2c24e'); [l.__setattr__('s', .001) for l in M_.b.L.values()]; wn_ = Node(N); wn_.add(cap((0, 0, 0), (0, 0, .26), .010), mixc('#2b2633', ('#fbf6ea', lambda Q: ss(.205, .21, Q[:, 2]) + ss(.025, .02, Q[:, 2]))), 'gloss', .005); st = [Node(N) for _ in range(6)]; [k.add(lambda Q: smax(star3_(Q, .034), np.abs(Q[:, 1]) - .010, .002), c, 'glow:1.2', .004) for k, c in zip(st, ['#ffe08a', '#ffd0dc', '#bfe0ff'] * 2)]
    def pose(t):
        u = ss(.10, .80, t); M_.root.p = (.40, -.02, .19 + .42 * u); v = ss(.45, 1, u); M_.pose((.15 + .25 * v, -.09 - .05 * v, .50 + .16 * v), (-.15 - .25 * v, -.09 - .05 * v, .50 + .16 * v), (.3 + .5 * v, .6 - .5 * v, -.8), (-.3 - .5 * v, .6 - .5 * v, -.8)); M_.head.r = (-4 * u, 8 * sin(TAU * t), 0); rest(M_.E); P.body.r = (0, 3 * u, 0); P.pose((.33, -.24, .66 + .05 * u), (-.35, -.12, .50 + .10 * u), (.9, .1, -.5), (-1, .1, -.3)); h_ = hand(P.b, 'L'); aim(wn_, h_ + Vector((-.035, -.025, -.02)), h_ + Vector((.20, -.05, .10 - .10 * u))); P.head.r = (3, 6 * u, 10); P.tl.r = (0, 7 * u, 0); blink(P.E, t, .3, .04)
        for i, k in enumerate(st): a = i * TAU / 6 + 1.2 * t; q = .30 + .12 * u; k.p = (.40 + q * cos(a), -.06, .98 + .10 * u + q * .72 * sin(a)); k.s = max(1e-3, u) * (.8 + .4 * sin(9 * t + i * 2)); k.r = (0, 60 * t, 0)
    return pose
@scene(12, False, 10)
def celebration():
    """celebration: everybody jumps"""
    N = meadow(); garland(N, (-1.45, .75, 1.60), (1.45, .75, 1.62), 11, .13, lambda p, i: flag(N, p, ['#c8506a', '#f2c24e', '#4f86a8', '#5f9f6a'][i % 4], .085)); act(); L = [rabbit((-.70, .16), 1.0, 12, '#c8506a'), puppy((.0, -.02), 1.10, 0, '#4f86a8'), pig((.70, .16), 1.02, -12, '#5f9f6a')]; [partyhat(p.head, p.z - .035, c, '#fbf4e8', s) for p, c, s in ((L[0], '#4f86a8', .80), (L[1], '#c8506a', 1.), (L[2], '#e58a3a', .95))]; bl = [(balloon(N, (0, 0, 0), c, .105, (.0, 0, -.95)), x, y, z) for c, x, y, z in (('#c8506a', -.95, .45, 1.12), ('#f2c24e', .95, .45, 1.16), ('#4f86a8', -.32, .62, 1.24), ('#5f9f6a', .33, .62, 1.22))]; cf = confetti(N, 26, 1.0, ('#c8506a', '#f2c24e', '#4f86a8', '#5f9f6a', '#fbf4e8'))
    def pose(t):
        a = TAU * t; cf(t)
        for i, p in enumerate(L): j = abs(sin(a + i * 1.05)); p.root.p = (p.root.p[0], p.root.p[1], .13 * j); q = (.41, .455, .42)[i]; h_ = (.62, .40, .62)[i] + .09 * j; p.pose((q if i != 0 else .30, -.15 if i != 1 else -.24, h_ if i != 0 else .44), (-q if i != 2 else -.30, -.15 if i != 1 else -.24, h_ if i != 2 else .44), (.8, .1, -.8), (-.8, .1, -.8)); p.body.s = (1 + .025 * (1 - j), 1, 1 - .04 * (1 - j)); p.head.r = (-4 - 3 * j, 6 * sin(a + i), 0); [l.__setattr__('r', (22 * j, 0, 0)) for l in p.b.L.values()]; rest(p.E)
        [e.__setattr__('r', (0, -s * (10 + 30 * (1 - abs(sin(a + .6)))), 0)) for e, s in zip(L[1].er, (-1, 1))]; [k.__setattr__('p', (x + .02 * sin(a + i), y, z + .025 * sin(a + i * 2))) for i, (k, x, y, z) in enumerate(bl)]
    return pose
