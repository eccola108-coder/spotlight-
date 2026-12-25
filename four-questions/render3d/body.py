"""Body, clothes, food.  A person is built in an own space: hips at 0, z up, looking to -y; afterwards the whole group is put into the scene."""
from kid import *
from mathutils import Matrix
UA, FA, TH, SH = .132, .130, .150, .150
def M_cloth(n, c, bump=('weave', 520, .25, .0006), rough=.82, sheen=.35): return mat(n, c, rough=rough, sheen=sheen, spec=.25, bump=bump)
class Person:
    def __init__(s, yaw=0, lean=0, tilt=0, twist=0, hips=(0, 0, 0)):
        s.h = A(*hips); s.B = rot(lean, tilt, twist); s.S = {k: s.at(x * .078, .004, .203) for k, x in (('R', -1), ('L', 1))}; s.neck = s.at(0, .006, .232); s.head_o = s.at(0, -.010, .372); s.arms = {}; s.objs0 = set(bpy.data.objects)
    def at(s, *q): return s.B @ A(*q) + s.h
    def loc(s, P): return (P - s.h) @ s.B
    def torso(s, g=0., belly=0.):
        L = uni(ell((0, 0, .018), (.084 + g, .070 + g, .075 + g)), (ell((0, -.008 - belly * .5, .075), (.088 + g + belly, .072 + g + belly, .088 + g)), .05), (ell((0, 0, .150), (.082 + g, .062 + g, .080 + g)), .05), (cap((-.060, .004, .196), (.060, .004, .196), .033 + g), .035)); return lambda P: L(s.loc(P))
    def arm(s, side, w, pole=(0, .3, -1), bend=None):
        e, w = ik(s.S[side], w, UA, FA, pole); s.arms[side] = (s.S[side], e, w); return e, w
    def top(s, name, col, sleeve=2.0, g=.008, hem=-.03, neck=.050, r=(.0375, .0335, .0300), cuff=None, folds=.0030, m=None, vneck=0, flare=0, extra=None, belly=0., paint=None):
        """a jumper (sleeve 1…2 = below the elbow) or a T-shirt (sleeve < 1)"""
        T = s.torso(g, belly); L = [T]; B = [s.at(x, y, z) for x in (-.13, .13) for y in (-.12, .12) for z in (hem - .02, .27)]
        if flare: f0 = ell((0, 0, hem + .005), (.092 + g + flare, .078 + g + flare, .09)); L.append((lambda P: f0(s.loc(P)), .05))
        for k, (a, e, w) in s.arms.items():
            u = lambda P, a=a, e=e: P
            if sleeve <= 1: q = a + (e - a) * sleeve; ax = norm(e - a); c = cap(a, q + ax * .03, r[0] + g * .3, r[1] + g * .3 + .006); L.append((lambda P, c=c, q=q, ax=ax: smax(c(P), (P - q) @ ax, .004), .030)); L.append(('-', cap(q - ax * .004, q + ax * .05, r[1] + .0005), .003)); B += [q - .06, q + .06]
            else:
                q = e + (w - e) * (sleeve - 1); ax = norm(w - e); L.append((cap(a, e, r[0] + g * .3, r[1] + g * .3), .030)); c = cap(e, q + ax * .03, r[1] + g * .3, r[2] + g * .2); L.append((lambda P, c=c, q=q, ax=ax: smax(c(P), (P - q) @ ax, .005), .016)); L.append(('-', cap(q - ax * .006, q + ax * .05, r[2] - .007), .003)); B += [e - .06, e + .06, q - .05, q + .05]
        n0 = s.at(0, -.004, .262); L.append(('-', cap(n0, s.at(0, -.03, .36), neck, neck + .03), .006))
        if vneck: L.append(('-', cap(s.at(0, -.09, .245), s.at(0, -.085, .245 - vneck), .024, .004), .006))
        L.append(('&', lambda P: hem - s.loc(P)[:, 2], .006)); base = uni(*L); els = [e for _, e, _ in s.arms.values()]
        def f(P):
            d = base(P); near = np.abs(d) < .03; o = np.zeros(len(P))
            if near.any(): q = P[near]; o[near] = folds * (noise(q * A(16, 16, 30) + 3.1) + .5 * noise(q * A(38, 38, 60)))
            return (d + o) * .85
        if extra: f1 = f; f = uni(f1, *extra)
        B = np.array(B); ob = mesh(name, f, B.min(0) - .02, B.max(0) + .02, .0032, m or M_cloth(name, None if paint else col), (lambda P: paint(s.loc(P))) if paint else None, soft=.0025)
        if cuff:                                          # ribbed ends of the sleeves and the neck
            cm = M_cloth(name + 'cuff', cuff, bump=('knit', 330, .5, .0012))
            for k, (a, e, w) in s.arms.items(): 
                if sleeve > 1: q = e + (w - e) * (sleeve - 1); ax = norm(w - e); R = np.stack([norm(np.cross(ax, A(.3, .5, .8))), norm(np.cross(ax, np.cross(ax, A(.3, .5, .8)))), ax], 1); mesh('cuff', uni(tor(q + ax * .000, r[2] - .0045, .0072, R, 1.5), (tor(q + ax * .010, r[2] - .0055, .0070, R, 1.4), .004)), q - .055, q + .055, .0026, cm, soft=.002)
        return ob
    def collar(s, col, R0=.050, r=.0072, z=.240, tiltx=14): ob = mesh('collar', lambda P: tor((0, .000, z), R0, r, rot(tiltx, 0, 0), 1.25)(s.loc(P)), s.at(0, 0, z) - .08, s.at(0, 0, z) + .08, .0026, M_cloth('collar' + col, col, bump=('knit', 330, .4, .001)), soft=.002)
    def skinarm(s, side, F, kind, size=1.16, glove=None, bare=.0, prev=None):
        a, e, w = s.arms[side]; f = hand(w, F, kind, size); f = uni(f, (cap(e, w - (w - e) * .02, .0262, .0190), .012), (cap(a + (e - a) * .35, e, .0285, .0265), .010)); sk = lin(SKIN); B = np.array([a + (e - a) * .35, e, w, w + F[:, 0] * .13]); 
        if glove: mesh('glove', uni(hand(w, F, kind, size * 1.10, .0012), (cap(w - (w - e) * .22, w, .0245, .0225), .010), (tor(w - (w - e) * .22, .0215, .0062, np.stack([F[:, 1], F[:, 2], F[:, 0]], 1)), .003)), np.minimum(w, w + F[:, 0] * .13) - .07, np.maximum(w, w + F[:, 0] * .13) + .07, .0019, mat('glove', glove, rough=.7, sheen=.3)); return
        mesh('arm', f, B.min(0) - .06, B.max(0) + .06, .0021, M_skin(), lambda P: mix(np.tile(sk, (len(P), 1)), lin('#e08a70'), .32 * ss(.062, .10, (P - w) @ F[:, 0])))
    def legs(s, col, feet, r=(.050, .042, .036), hem=.96, m=None, poles=None, top=.055, skin=False, folds=.0028, g=0, paint=None):
        L = [lambda P: smax(uni(ell((0, 0, .010), (.086 + g, .072 + g, .070)), (ell((0, 0, -.02), (.080 + g, .068 + g, .05)), .03))(s.loc(P)), s.loc(P)[:, 2] - top, .004)]; B = [s.at(-.12, -.1, -.09), s.at(.12, .1, .1)]; s.feet = {}
        for k, x in (('R', -1), ('L', 1)):
            a = s.at(x * .040, 0, -.012); kn, an = ik(a, feet[k][0], TH, SH, (poles or {}).get(k, (x * .15, -1, 0))); s.feet[k] = (kn, an, feet[k][1]); q = kn + (an - kn) * hem; ax = norm(an - kn); L += [(cap(a, kn, r[0], r[1]), .030), (lambda P, c=cap(kn, q + ax * .03, r[1], r[2]), q=q, ax=ax: smax(c(P), (P - q) @ ax, .004), .018), ('-', cap(q - ax * .004, q + ax * .05, r[2] - .006), .003)]; B += [kn - .06, kn + .06, an - .05, an + .05]
        base = uni(*L); f = lambda P: (base(P) + (folds * (noise(P * A(18, 18, 34) + 7) + .5 * noise(P * A(40, 40, 66))) if folds else 0)) * .85; B = np.array(B); return mesh('legs', f, B.min(0) - .02, B.max(0) + .02, .0036, m or M_cloth('legs' + str(col), None if paint else col), (lambda P: paint(s.loc(P))) if paint else None, soft=.0025)
    def skirt(s, col, z0, z1, r0, r1, n=13, amp=.0045, p=.8, paint=None):
        def f(P): q = s.loc(P); x, y, z = q[:, 0], q[:, 1] / .86, q[:, 2]; t = np.clip((z0 - z) / (z0 - z1), 0, 1); R = r0 + (r1 - r0) * t ** p + amp * t * np.cos(n * np.arctan2(y, x) + 1.5 * np.sin(2 * np.arctan2(y, x))); return smax(np.abs(np.hypot(x, y) - R) - .0036, np.maximum(z - z0, z1 - z), .004) * .7
        a = s.at(0, 0, (z0 + z1) / 2); h = max(r1, (z0 - z1)) + .03; mesh('skirt', f, a - h, a + h, .0028, M_cloth('skirt' + str(col), None if paint else col), (lambda P: paint(s.loc(P))) if paint else None, soft=.002)
    def belt(s, col, z, r=.094, w=.012): mesh('belt', lambda P: tor((0, -.002, z), r, .0055, None, w / .0055)(s.loc(P) / A(1, .86, 1)) * .86, s.at(0, 0, z) - .13, s.at(0, 0, z) + .13, .0026, mat('belt' + col, col, rough=.5, coat=.2))
    def shoes(s, col, sole='#f4eee4', lace='#f4eee4', size=1.0, long=1.0, toe=None):
        for k, (kn, an, dr) in s.feet.items():
            yaw, pitch = dr; R = rot(0, 0, yaw) @ rot(pitch, 0, 0); z = size; o = an; W = lambda x, y, zz: R @ A(x, y, zz) * z + o; f = lambda fn: (lambda P: fn(((P - o) @ R) / z) * z)
            up = uni(cap((0, .012, -.028), (0, -.060 * long, -.036), .030, .0335), (cap((0, .008, -.02), (0, .006, .016), .029, .0275), .018), ('&', lambda q: -.0545 - q[:, 2], .004), ('-', cap((0, .006, .012), (0, .006, .05), .0215, .024), .004)); lo = uni(lambda q: cap((0, .012, 0), (0, -.060 * long, 0), .0325, .0365)(q * A(1, 1, 0)), ('&', lambda q: np.abs(q[:, 2] + .0585) - .0075, .004)); b0, b1 = o - .13 * long * z, o + .13 * long * z
            mesh('shoe', f(up), b0, b1, .0026, M_cloth('shoe' + col, col), soft=.002); mesh('sole', f(lo), b0, b1, .0026, mat('sole' + sole, sole, rough=.55), soft=.002)
            if lace: mesh('lace', f(uni(*[(tube([(-.016, -.012 - i * .013, .004 - i * .0075), (0, -.016 - i * .013, .0125 - i * .0080), (.016, -.012 - i * .013, .004 - i * .0075)], .0030, 4), .001) if i else tube([(-.016, -.012, .004), (0, -.016, .0125), (.016, -.012, .004)], .0030, 4) for i in range(3)])), b0, b1, .0018, mat('lace' + lace, lace, rough=.7))
    def done(s, pos=(0, 0, 0), yaw=0, scale=1.0):
        e = bpy.data.objects.new('person', None); bpy.context.collection.objects.link(e)
        for o in set(bpy.data.objects) - s.objs0 - {e}:
            if o.parent is None: o.parent = e
        e.matrix_world = Matrix.Translation(pos) @ Matrix.Rotation(np.radians(yaw), 4, 'Z') @ Matrix.Scale(scale, 4); return e
# ---------------------------------------------------------------- food
SL, HALF = .140, np.radians(23.2)
PEP = [(-.012, -.094, .0170), (.028, -.112, .0165), (.002, -.056, .0155), (-.034, -.121, .0125)]; LEAF = [(.014, -.082, 40), (-.012, -.122, -30), (-.006, -.034, 100)]
def slice_(M, bite=0, seed=0, held=0):
    """M: 4x4 numpy, the slice's own space: tip at 0, crust at y = -SL, toppings to +z"""
    R, o = M[:3, :3], M[:3, 3]; sc = np.linalg.norm(R[:, 0]); Ri = R / sc
    def S(f): return lambda P: (lambda q: f(np.stack([q[..., 0], q[..., 1], q[..., 2] + 1.6 * q[..., 0] ** 2], -1)) * sc)(((P - o) @ Ri) / sc)
    ang = lambda q: np.arctan2(q[..., 0], -q[..., 1]); rad = lambda q: np.hypot(q[..., 0], q[..., 1])
    def wedge(q, g=0): return smax((np.abs(ang(q)) - HALF) * np.minimum(rad(q), .2) - g, rad(q) - SL - g, .005)
    def bites(d, q):
        if bite:
            for x, y, r in ((-.012, -.004, .0135), (.007, -.002, .0130), (-.002, -.013, .0105)): d = smax(d, -(np.hypot(q[..., 0] - x, q[..., 1] - y) - r * bite), .002)
        return d
    c = [R @ A(x, y, z) + o for x in (-.075, .075) for y in (.01, -SL - .03) for z in (-.02, .035)]; B = (np.min(c, 0) - .01, np.max(c, 0) + .01)
    un = lambda P: ((P - o) @ Ri) / sc
    def dough(q): b = bites(smax(wedge(q), np.abs(q[..., 2]) - .0050, .004), q); a = ang(q); r = rad(q); cr = np.maximum((np.abs(a) - HALF) * r, np.hypot(r - SL + .002, (q[..., 2] - .005) * .92) - .0125 - .0022 * noise(np.stack([a * 16 + seed, r * 0, r * 0 + seed], -1))); return smin(b, smax(cr, (np.abs(a) - HALF) * r + .002, .005), .008) * .85
    def dcol(P): q = un(P); n = noise(q * 55 + seed) * .5 + .5; k = ss(SL - .018, SL + .004, rad(q)) * ss(.004, .014, q[:, 2]); return mix(mix(np.tile(lin('#e9bf80'), (len(P), 1)), lin('#cf8d44'), .75 * k), lin('#9a5826'), .55 * k * ss(.55, .85, n))
    def cheese(q): e = .0025 * noise(np.stack([q[..., 0] * 70, q[..., 1] * 70, q[..., 2] * 0 + seed], -1)); d = bites(smax(smax((np.abs(ang(q)) - HALF) * rad(q) - .0012 - e * .6, rad(q) - SL + .012 + e, .004), np.abs(q[..., 2] - .0070) - .0038 - .0016 * noise(q * A(60, 60, 0) + seed), .0035), q); return d * .8
    def ccol(P): q = un(P); n = noise(q * A(52, 52, 0) + 4 + seed) * .5 + .5; r = rad(q); c = mix(np.tile(lin('#f6cf6f'), (len(P), 1)), lin('#e39a3c'), .75 * ss(.55, .85, n)); return mix(c, lin('#c4452a'), .85 * ss(SL - .021, SL - .012, r + .006 * noise(q * 90)))
    mesh('dough', S(dough), *B, .0017 * sc, mat('dough', None, rough=.75, sss=.08), dcol); mesh('cheese', S(cheese), *B, .0014 * sc, mat('cheese', None, rough=.32, sss=.15, coat=.25), ccol)
    def pep(q):
        d = None
        for x, y, r in PEP: rr = np.hypot(q[..., 0] - x, q[..., 1] - y); v = smax(rr - r, np.abs(q[..., 2] - .0118 - 7 * rr * rr) - .0021, .0018); d = v if d is None else np.minimum(d, v)
        return bites(smax(d, (np.abs(ang(q)) - HALF) * rad(q) + .001, .001), q) * .8
    def pcol(P): q = un(P); n = noise(q * A(170, 170, 90)) * .5 + .5; return mix(np.tile(lin('#b23a2e'), (len(P), 1)), lin('#dd8468'), ss(.68, .9, n) * .8)
    mesh('salami', S(pep), *B, .0012 * sc, mat('salami', None, rough=.35, coat=.3), pcol)
    def bas(q):
        d = None
        for x, y, a in (LEAF[::2] if held else LEAF): Q = rot(0, 0, a); l = (q - A(x, y, .0165)) @ Q; v = ell((0, 0, 0), (.0062, .0125, .0016))(l - np.stack([0 * l[..., 0], 0 * l[..., 0], 14 * l[..., 0] ** 2 - 10 * l[..., 1] ** 2], -1)); d = v if d is None else np.minimum(d, v)
        return bites(d, q) * .7
    mesh('basil', S(bas), *B, .0010 * sc, mat('basil', '#4f8a3f', rough=.45, sss=.1, coat=.15))
def lathe(name, prof, m, n=96, o=(0, 0, 0)):
    pr = np.array(prof, float); u = np.linspace(0, 2 * PI, n, endpoint=False); v = np.stack([np.outer(np.cos(u), pr[:, 0]), np.outer(np.sin(u), pr[:, 0]), np.tile(pr[:, 1], (n, 1))], -1).reshape(-1, 3) + A(*o); k = len(pr); i, j = np.meshgrid(np.arange(n), np.arange(k - 1), indexing='ij'); t = np.stack([i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1], -1).reshape(-1, 4); return raw(name, v, t, m)
def M_glass():
    """thin clear glass: see-through, with a shine at the edges"""
    from look import _m
    if 'glass' in _m: return _m['glass']
    m = bpy.data.materials.new('glass'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; g.inputs['Color'].default_value = (.95, .97, 1, 1); t = N.new('ShaderNodeBsdfTransparent'); t.inputs['Color'].default_value = (.955, .97, .965, 1); x = N.new('ShaderNodeMixShader'); w = N.new('ShaderNodeLayerWeight'); w.inputs['Blend'].default_value = .22; p = N.new('ShaderNodeMath'); p.operation = 'MULTIPLY'; p.inputs[1].default_value = .75; L.new(w.outputs['Fresnel'], p.inputs[0]); L.new(p.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs['Surface']); _m['glass'] = m; return m
def lemonade(z=1.0, level=.080, straw=1):
    """a glass of lemonade standing at 0; returns its empty"""
    before = set(bpy.data.objects); lathe('glass', [(0, 0), (.0280, 0), (.0296, .0006), (.0305, .002), (.0374, .1075), (.0372, .1085), (.0367, .1088), (.0362, .1085), (.0360, .1075), (.0292, .007), (.0280, .0058), (0, .0055)], M_glass()); lathe('juice', [(0, .0062), (.0280, .0062), (.0286, .0066), (.0288, .0080), (.0288 + .0068 * (level - .007) / .102, level - .0008), (.0286 + .0068 * (level - .007) / .102, level), (.0270 + .0068 * (level - .007) / .102, level), (0, level)], mat('juice', '#f3d463', rough=.12, sss=.35, scale=.03, coat=.5, sssr=(1, .8, .3)))
    if straw:
        a, b, c = A(-.012, .004, .012), A(.016, -.004, .135), A(.046, -.010, .160); f = tube([a, a + (b - a) * .5, b, b + (c - b) * .35 + A(0, 0, .004), c], .0040, 8); mesh('straw', f, a - .02, c + .02, .0012, mat('straw', None, rough=.35, coat=.3), lambda P: np.where(((P[:, 2] * 62 + P[:, 0] * 30) % 1 > .5)[:, None], lin('#cf4d4b'), lin('#fbf5ec')))
    def wc(P): q = P - A(.034, -.006, .106); r = np.hypot(q[:, 0], q[:, 2]); a = np.arctan2(q[:, 0], q[:, 2]); return np.where((r > .0205)[:, None], lin('#eebd2f'), np.where((r > .0182)[:, None], lin('#fbf3cf'), mix(np.tile(lin('#f7df74'), (len(P), 1)), lin('#fcf5cf'), ss(.86, 1, np.abs(np.cos(a * 4))))))
    mesh('lemon', uni(lambda P: smax(np.hypot(P[:, 0] - .034, P[:, 2] - .106) - .0232, np.abs(P[:, 1] + .006) - .0030, .0012), ('-', rbox((.0345, -.006, .092), (.0016, .02, .013), .0005), .0005)), (.005, -.02, .075), (.065, .01, .135), .0011, mat('lemon', None, rough=.35, sss=.15, coat=.2), wc)
    e = bpy.data.objects.new('drink', None); bpy.context.collection.objects.link(e)
    for o in set(bpy.data.objects) - before - {e}: o.parent = e
    e.scale = (z, z, z); return e
