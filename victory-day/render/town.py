"""The May town: granite, flame, flags, lilac, birches, carnations, houses, the old tower and the white church."""
from folk import *
import garden as G
import door as D
import table as T

GOLOS_ = GOLOS
LOW = DET < 1


def granite(name='granite', c='#8d3f3a', c2='#5f2826', rough=.22):
    return mat(name, c, rough, bump=.03, bscale=60, var=.75, vscale=46, color2=c2, coat=.4)


def grey():
    return mat('granitg', '#b9b4ab', .55, bump=.08, bscale=40, var=.5, vscale=30, color2='#8b877f')


def bronze():
    return mat('bronze', '#6e5330', .38, .9, bump=.12, bscale=18, var=.5, vscale=5, color2='#3e4a3c')


# ---------- many small things as one mesh ----------
def meshdata(o):
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    me.transform(o.matrix_world)
    return me


def scatter(src, P, D_, S, seed=1, parent=None, tilt=None):
    """Instances of an object: points, directions of its z axis, sizes."""
    rg = np.random.default_rng(seed)
    out = []
    for p, d, s in zip(P, D_, np.broadcast_to(S, (len(P),))):
        q = Vector(d).to_track_quat('Z', 'Y') @ Euler((0, 0, rg.uniform(0, 6.28))).to_quaternion()
        c = src.copy()
        bpy.context.collection.objects.link(c)
        c.location = tuple(p)
        c.rotation_mode = 'QUATERNION'
        c.rotation_quaternion = q
        c.scale = (s,) * 3
        if parent:
            c.parent = parent
        out.append(c)
    return out


def leaves(name, P, N, size, m, seed=1, parent=None, fold=.25, ratio=.62, vary=.35, cols=None):
    """One mesh of many leaves: P places, N normals."""
    rg = np.random.default_rng(seed)
    n = len(P)
    P, N = np.asarray(P, float), np.asarray(N, float)
    N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    a = np.cross(N, rg.normal(size=(n, 3)))
    a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)
    b = np.cross(N, a)
    s = size * (1 + rg.uniform(-vary, vary, n))
    T_ = [(0, 0, 0), (.5 * ratio, .32, fold), (.42 * ratio, .66, fold * .8), (0, 1, .05), (-.42 * ratio, .66, fold * .8), (-.5 * ratio, .32, fold), (0, .5, 0)]
    V = np.concatenate([(P + (a * x + b * y + N * z) * s[:, None])[:, None] for x, y, z in T_], 1).reshape(-1, 3)
    F = []
    for i in range(n):
        k = i * 7
        F += [(k, k + 1, k + 6), (k + 1, k + 2, k + 6), (k + 2, k + 3, k + 6), (k + 3, k + 4, k + 6), (k + 4, k + 5, k + 6), (k + 5, k, k + 6)]
    o = add(name, V.tolist(), F, m, smooth=True, parent=parent)
    if cols:
        c = np.array([srgb(h) for h in cols], np.float32)[rg.integers(0, len(cols), n)]
        c[:, :3] *= rg.uniform(.82, 1.12, (n, 1))
        at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        at.data.foreach_set('color', np.repeat(c, 7, 0).astype(np.float32).ravel())
    return o


def leafmat(name='leafs', rough=.5):
    """Colour from the vertices, light shines through."""
    if name in MATS:
        return MATS[name]
    m = paint(name, rough, 0, 0)
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Subsurface Weight'].default_value = .0
    n, L = m.node_tree.nodes, m.node_tree.links.new
    t, mx = n.new('ShaderNodeBsdfTranslucent'), n.new('ShaderNodeMixShader')
    a = [q for q in n if q.type == 'ATTRIBUTE'][0]
    L(a.outputs['Color'], t.inputs['Color'])
    mx.inputs[0].default_value = .38
    L(b.outputs[0], mx.inputs[1])
    L(t.outputs[0], mx.inputs[2])
    L(mx.outputs[0], n.get('Material Output').inputs['Surface'])
    return m


GREENS = ['#6f9f3f', '#86b24a', '#5b8c3a', '#9bc25a', '#77a844']


# ---------- flowers ----------
SRC = {}


def once(key, f):
    """Builds a flower one time, far below the ground."""
    if key not in SRC or SRC[key].name not in bpy.data.objects:
        o = f()
        o.location = (0, 0, -60)
        SRC[key] = o
    return SRC[key]


def carnation_(col='#c01f2a', stem=.5, leaf=True):
    m = mat('carn' + col, col, .6, sheen=.5, sss=.12)
    g = mat('cstem', '#5f8d55', .55)
    parts = []
    rg = np.random.default_rng(4)
    for k in range(6):
        r = .052 * (1 - .12 * k)
        h = .012 + .0085 * k
        ph = rg.uniform(0, 6)

        def pet(u, v, r=r, h=h, ph=ph, k=k):
            a = u * 2 * pi
            f = 1 + .16 * v * math.sin(a * 13 + ph) + .08 * v * math.sin(a * 5 + ph * 2)
            q = r * v ** .75 * f
            z = h + .022 * v ** .6 + .012 * v * math.cos(a * 9 + ph * 3) - .012 * (v ** 3) * (5 - k) * .4
            return (q * math.cos(a), q * math.sin(a), z)
        parts.append(grid('pt', 66, 7, pet, m))
    parts.append(lathe('cal', [(0, -.05), (.009, -.05), (.014, -.03), (.0155, .0), (.019, .014), (.012, .016)], (0, 0, 0), g, 18))
    parts.append(tube('st', [(0, 0, -.05), (.004, .003, -.05 - stem * .5), (0, 0, -.05 - stem)], .0048, g, res=2))
    if leaf:
        for k in range(4):
            a, z = 2.4 * k, -.13 - .1 * k
            parts.append(tube('lf', [(0, 0, z), (.03 * math.cos(a), .03 * math.sin(a), z + .05), (.07 * math.cos(a), .07 * math.sin(a), z + .06)], .005, g, res=1, radii=[1, .9, .1]))
    bpy.context.view_layer.update()
    return join(parts, 'carn')


def carnation(col='#c01f2a'):
    return once('carn' + col, lambda: carnation_(col))


def bouquet(parent, loc, rot=(0, 0, 0), n=5, s=1.0, col='#c01f2a', spread=.26, paper=None, seed=1, ribbon=True):
    """Carnations held in a hand; the hand is at loc."""
    B = empty('bq', loc, rot, s, parent)
    src = carnation(col)
    rg = np.random.default_rng(seed)
    for i in range(n):
        a = 2.4 * i + .5
        q = spread * math.sqrt((i + .3) / n)
        d = Vector((q * math.cos(a), q * math.sin(a), 1)).normalized()
        L_ = .34 + .03 * rg.uniform(-1, 1) - .1 * q
        c = inst(src, tuple(d * L_), (0, 0, 0), 1, B)
        c.rotation_mode = 'QUATERNION'
        c.rotation_quaternion = d.to_track_quat('Z', 'Y') @ Euler((0, 0, rg.uniform(0, 6))).to_quaternion()
    if paper:
        m = mat('paper' + paper, paper, .55, sheen=.2, bump=.1, bscale=20)

        def wr(u, v):
            a = u * 2 * pi
            r = .03 + (.05 + spread * .36) * v * (1 + .07 * math.sin(a * 5))
            return (r * math.cos(a), r * math.sin(a), -.12 + .36 * v + .03 * v * math.sin(a * 3 + 1))
        grid('wr', 50, 8, wr, m, parent=B, solid=.004)
    if ribbon:
        rb = mat('ribg', '#e6bd58', .4, sheen=.4)
        tube('rb', [(.03 * math.cos(a), .03 * math.sin(a), .045) for a in np.linspace(0, 2 * pi, 13)[:-1]], .012, rb, B, cyclic=True, res=3)
    return B


def tulip_(col, h=.34):
    m = mat('tul' + col, col, .42, sss=.18, coat=.1)
    g = mat('tleaf', '#6a9a52', .5)
    parts = []
    for k in range(6):
        a0 = pi / 3 * k
        R = .040 if k % 2 else .034

        def pet(u, v, R=R):
            w = math.sin(pi * min(.985, v * .78 + .2)) ** .55 * .72
            a = (u - .5) * 2 * w
            r = R * (math.sin(min(1, v * 1.5 + .12) * pi / 2)) * (1 - .24 * v * v)
            return (r * math.sin(a), -r * math.cos(a), h + .105 * v)
        parts.append(grid('pt', 9, 10, pet, m, rot=(0, 0, a0), sub=1, solid=.003))
    parts.append(tube('st', [(0, 0, 0), (.006, 0, h * .5), (0, 0, h + .005)], .0065, g, res=3))
    for k, a in enumerate((.3, 2.5, 4.4)):
        def lf(u, v, a=a, k=k):
            w = .026 * math.sin(pi * min(.99, v * .9 + .08)) ** .7
            x = (u - .5) * 2 * w
            out = .02 + .1 * v ** 1.6
            return (out * math.cos(a) - x * math.sin(a), out * math.sin(a) + x * math.cos(a), h * (.95 - .1 * k) * v - .05 * v ** 4 + abs(x) * .4)
        parts.append(grid('lf', 5, 9, lf, g, sub=1, solid=.002))
    bpy.context.view_layer.update()
    return join(parts, 'tulip')


def tulip(col='#c8262e'):
    return once('tul' + col, lambda: tulip_(col))


def tulips(x0, x1, y0, y1, n, cols=('#c8262e',), seed=1, z=0.0, s=1.0, stripes=True):
    rg = np.random.default_rng(seed)
    for i in range(n):
        x, y = rg.uniform(x0, x1), rg.uniform(y0, y1)
        k = int((x - x0) / (x1 - x0) * len(cols) * .999) if stripes else int(rg.integers(0, len(cols)))
        c = inst(tulip(cols[k]), (x, y, z), (rg.uniform(-.12, .12), rg.uniform(-.12, .12), rg.uniform(0, 6)), s * rg.uniform(.85, 1.18))


def grass(x0, x1, y0, y1, n=9000, ln=.09, z=0.0, seed=2, ground_=True):
    rg = np.random.default_rng(seed)
    if ground_:
        add('soil', [(x0, y0, z + .004), (x1, y0, z + .004), (x1, y1, z + .004), (x0, y1, z + .004)], [(0, 1, 2, 3)], mat('soil', '#5a7a36', .9, var=.5, vscale=2, color2='#7f9c48'))
    n = int(n * (1 if DET >= 1 else .45))
    P = np.stack([rg.uniform(x0, x1, n), rg.uniform(y0, y1, n), np.full(n, z)], 1)
    dr = np.stack([rg.normal(0, .3, n), rg.normal(0, .3, n), np.ones(n)], 1)
    fur('grass', P, dr, ln, furmat('grassf', '#4f7f2e', '#a8c95c', .6), None, .0055, 4, (0, 0, -.2), .05, .2, 8, seed)


# ---------- lilac ----------
def panicle_(col, seed=1):
    rg = np.random.default_rng(seed)
    c1 = {'l': ['#c3a2e2', '#ae8dd4', '#d6b9ea', '#a07cc8'], 'w': ['#f7f3ea', '#efe9da', '#fdfaf4'], 'p': ['#8a4fa8', '#a162bd', '#74408f']}[col]
    V, F, C_ = [], [], []
    n = 150 if DET >= 1 else 90
    for i in range(n):
        t = (i + .5) / n
        z = .24 * t
        r = .062 * (1 - t) ** .75 * (1 - .5 * max(0, .12 - t) / .12) + .006
        a = i * 2.39996
        p = np.array([r * math.cos(a), r * math.sin(a), z])
        N_ = np.array([math.cos(a), math.sin(a), .35 + .5 * t]) + rg.normal(0, .25, 3)
        N_ /= np.linalg.norm(N_)
        x = np.cross(N_, rg.normal(size=3))
        x /= np.linalg.norm(x)
        y = np.cross(N_, x)
        s = .0155 * rg.uniform(.8, 1.15) * (1 - .35 * t)
        c = np.array(srgb(c1[int(rg.integers(0, len(c1)))]))
        for k in range(4):
            q = k * pi / 2
            dx, dy = x * math.cos(q) + y * math.sin(q), y * math.cos(q) - x * math.sin(q)
            b = len(V)
            V += [tuple(p), tuple(p + (dx * .62 + dy * .42) * s + N_ * .25 * s), tuple(p + dx * 1.15 * s + N_ * .1 * s), tuple(p + (dx * .62 - dy * .42) * s + N_ * .25 * s)]
            F.append((b, b + 3, b + 2, b + 1))
            C_ += [c * [.75, .7, .8, 1], c, c * [1.08, 1.08, 1.05, 1], c]
    o = add('pan', V, F, leafmat())
    at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.asarray(C_, np.float32).ravel())
    return o


def panicle(col='l', seed=1):
    return once('pan%s%d' % (col, seed), lambda: panicle_(col, seed))


def lilac(loc, r=(1.0, .7, .95), h=1.5, n=150, seed=1, col='l', s=1.0, trunk=True):
    """A bush in full blossom."""
    rg = np.random.default_rng(seed)
    c = np.array(loc, float) + [0, 0, h]
    R = np.array(r, float)
    if trunk:
        bark = mat('bark2', '#6a5444', .85, bump=.4, bscale=18, var=.4)
        for k in range(5):
            a = 2 * pi * k / 5 + rg.uniform(-.3, .3)
            q = c + R * [.5 * math.cos(a), .5 * math.sin(a), -.2]
            tube('tr', [tuple(np.array(loc) + [.08 * math.cos(a), .08 * math.sin(a), 0]), tuple(np.array(loc) + (q - loc) * [.35, .35, .5]), tuple(q)], .045 * s, bark, radii=[1.2, .9, .4], res=3)
    N = int((2600 if DET >= 1 else 1100) * (R[0] * R[2]) ** .8)
    d = rg.normal(size=(N, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    bump_ = 1 + .16 * np.sin(d[:, 0] * 5 + seed) * np.cos(d[:, 2] * 6 + seed * 2) + .08 * np.sin(d[:, 1] * 11)
    P = c + d * R * (bump_ * rg.uniform(.72, 1.0, N))[:, None]
    ok = P[:, 2] > loc[2] + .1
    leaves('lleaf', P[ok], (d + rg.normal(0, .5, (N, 3)) + [0, 0, .5])[ok], .115 * s, leafmat(), seed, ratio=.85, cols=['#5d8f43', '#6fa04c', '#4f7f3a', '#82b058'])
    M = n
    d = rg.normal(size=(M * 3, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    d = d[(d[:, 1] < .35) & (d[:, 2] > -.55)][:M]
    bump_ = 1 + .16 * np.sin(d[:, 0] * 5 + seed) * np.cos(d[:, 2] * 6 + seed * 2) + .08 * np.sin(d[:, 1] * 11)
    P = c + d * R * (bump_ * .97)[:, None]
    for i, (p, q) in enumerate(zip(P, d)):
        scatter(panicle(col, 1 + i % 3), [p], [q + np.array([0, -.1, .75]) + rg.normal(0, .16, 3)], s * rg.uniform(.95, 1.5), i)


def lilacspray(parent, loc, rot=(0, 0, 0), s=1.0, n=5, col='l', seed=3):
    B = empty('ls', loc, rot, s, parent)
    rg = np.random.default_rng(seed)
    for i in range(n):
        a = 2.4 * i
        q = .16 * math.sqrt(i / n)
        p = np.array([q * math.cos(a), q * math.sin(a), .2 + .05 * rg.uniform(-1, 1) - q * .3])
        tube('t', [(0, 0, 0), tuple(p * [.5, .5, .6]), tuple(p)], .007, mat('bark2', '#6a5444', .85, bump=.4, bscale=18, var=.4), B, res=2)
        scatter(panicle(col, 1 + i % 3), [p], [(q * math.cos(a) * 2, q * math.sin(a) * 2, 1)], 1.15, i, B)
    P = rg.normal(0, 1, (26, 3)) * [.11, .11, .05] + [0, 0, .17]
    leaves('ll', P, P - [0, 0, 0] + rg.normal(0, .3, (26, 3)), .11, leafmat(), seed, B, ratio=.85, cols=['#5d8f43', '#6fa04c'])
    return B


# ---------- trees ----------
def barkb():
    """Birch bark: white with dark strokes."""
    if 'birch' in MATS:
        return MATS['birch']
    m = bpy.data.materials.new('birch')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    tc, mp, t, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB')
    mp.inputs['Scale'].default_value = (2.2, 2.2, 13)
    L(tc.outputs['Object'], mp.inputs['Vector'])
    L(mp.outputs['Vector'], t.inputs['Vector'])
    t.inputs['Scale'].default_value = 1.6
    t.inputs['Detail'].default_value = 5
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .36, .43
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = srgb('#2e2a28'), srgb('#f3efe6')
    L(t.outputs['Fac'], r.inputs['Fac'])
    L(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .7
    MATS['birch'] = m
    return m


def birch(loc, h=5.5, seed=1, s=1.0, n=3800):
    rg = np.random.default_rng(seed)
    L0 = np.array(loc, float)
    pts = [L0]
    d = np.array([rg.uniform(-.06, .06), 0, 1])
    for i in range(7):
        d = d + [rg.uniform(-.05, .05), rg.uniform(-.03, .03), 0]
        pts.append(pts[-1] + d / np.linalg.norm(d) * h / 7)
    tube('bt', [tuple(p) for p in pts], .115 * s, barkb(), radii=[1.35, 1.05, .95, .82, .66, .48, .28, .08], res=6)
    P, N_ = [], []
    nb = 15
    for k in range(nb):
        t = .34 + .62 * k / nb
        i = min(int(t * 7), 6)
        p = pts[i] + (pts[i + 1] - pts[i]) * (t * 7 - i)
        a = 2.4 * k + rg.uniform(-.3, .3)
        ln = (1.5 - 1.1 * t) * s * h / 5.5 * rg.uniform(.85, 1.2)
        ca, sa = math.cos(a), math.sin(a)
        q = [p, p + [ln * .32 * ca, ln * .32 * sa, ln * .5], p + [ln * .66 * ca, ln * .66 * sa, ln * .86], p + [ln * .98 * ca, ln * .98 * sa, ln * .98]]
        tube('bb', [tuple(v) for v in q], .026 * s, barkb() if k < 9 else mat('bark2', '#6a5444', .85, bump=.4, bscale=18, var=.4), radii=[1, .7, .4, .15], res=3)
        c = curve(q, 30)
        for j in range(5, 30, 3):
            v = c[min(j, len(c) - 1)]
            b_ = a + rg.uniform(-1.3, 1.3)
            o_, dn = ln * rg.uniform(.16, .34), (.42 + .75 * ln) * rg.uniform(.6, 1.15)
            w_ = [v, v + [o_ * .6 * math.cos(b_), o_ * .6 * math.sin(b_), -.02 * dn], v + [o_ * math.cos(b_), o_ * math.sin(b_), -.45 * dn], v + [o_ * 1.05 * math.cos(b_), o_ * 1.05 * math.sin(b_), -dn]]
            tube('tw', [tuple(x) for x in w_], .007 * s, mat('twig', '#7a6a48', .8), res=1)
            cc = curve(w_, 12)
            m_ = max(2, int((n * 1.5 if DET >= 1 else n * .6) / nb / 9 / 12))
            for x in cc[1:]:
                P.append(x + rg.normal(0, 1, (m_, 3)) * [.07, .07, .06] * s)
                N_.append(rg.normal(0, .8, (m_, 3)) + [0, -.5, .35])
    leaves('bl', np.concatenate(P), np.concatenate(N_), .085 * s, leafmat(), seed, ratio=.75, cols=['#8ab84a', '#a3c95c', '#76a63f', '#b5d56c'])


def roundtree(loc, r=1.3, h=2.6, seed=1, cols=None, n=5200, blossom=None, leaf=.13):
    """A full round crown, as limes or apple trees."""
    rg = np.random.default_rng(seed)
    L0 = np.array(loc, float)
    bark = mat('bark2', '#6a5444', .85, bump=.4, bscale=18, var=.4)
    tube('tt', [tuple(L0), tuple(L0 + [.04, 0, h * .5]), tuple(L0 + [0, 0, h])], .12 * r, bark, radii=[1.3, 1, .7], res=5)
    for k in range(5):
        a = 2 * pi * k / 5
        tube('tb', [tuple(L0 + [0, 0, h * .7]), tuple(L0 + [r * .4 * math.cos(a), r * .4 * math.sin(a), h])], .06 * r, bark, res=3)
    C_ = [(0, 0, h + r * .35, r * .8)] + [(r * .55 * math.cos(a), r * .5 * math.sin(a), h + r * (.05 + .5 * (k % 2)), r * .56) for k, a in enumerate(np.linspace(0, 2 * pi, 8)[:-1])] + [(0, 0, h + r * .95, r * .5)]
    P, N_ = [], []
    tot = sum(c[3] ** 2 for c in C_)
    nn = n if DET >= 1 else n * .45
    for cx, cy, cz, q in C_:
        m_ = int(nn * q * q / tot)
        d = rg.normal(size=(m_, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        P.append(L0 + [cx, cy, cz] + d * q * rg.uniform(.8, 1.03, (m_, 1)))
        N_.append(d + rg.normal(0, .45, (m_, 3)) + [0, 0, .4])
    P, N_ = np.concatenate(P), np.concatenate(N_)
    leaves('tl', P, N_, leaf, leafmat(), seed, ratio=.8, cols=cols or GREENS)
    if blossom:
        k = rg.random(len(P)) < .55
        leaves('tf', P[k] + N_[k] * .03, N_[k], leaf * .62, leafmat(), seed + 5, ratio=1.0, cols=blossom)


def hedge(x0, x1, y, h=.5, d=.4, seed=1, z=0.0):
    rg = np.random.default_rng(seed)
    n = int((x1 - x0) * (1500 if DET >= 1 else 650))
    a = rg.uniform(0, 2 * pi, n)
    x = rg.uniform(x0, x1, n)
    sq = lambda c: np.sign(c) * np.abs(c) ** .5
    P = np.stack([x, y + sq(np.cos(a)) * d / 2, z + h * .52 + sq(np.sin(a)) * h * .48], 1) + rg.normal(0, .012, (n, 3))
    N_ = np.stack([np.zeros(n), np.cos(a), np.sin(a)], 1) + rg.normal(0, .45, (n, 3))
    box('hb', (x1 - x0, d * .9, h * .92), ((x0 + x1) / 2, y, z + h * .48), mat('hedgein', '#37571f', .9), 0)
    leaves('hl', P, N_, .07, leafmat(), seed, ratio=.8, cols=['#4f8233', '#5e933c', '#42702c', '#6ea548'])


# ---------- flags, garlands, balloons, doves ----------
TRI = ('#f5f2ea', '#2f59a6', '#c42f2e')


def flag(loc, w=1.5, h=1.0, cols=TRI, pole=3.2, rot=0, lean=0.0, parent=None, seed=1, star_=False, wave=1.0, r=.022, gold_=True, polec='#d9d2c4'):
    F_ = empty('flag', loc, (0, lean, rot), 1, parent)
    tube('pole', [(0, 0, 0), (0, 0, pole * .5), (0, 0, pole)], r, goldm() if polec == 'gold' else mat('pole' + polec, polec, .4, coat=.4), F_, res=5)
    if gold_:
        lathe('fin', [(0, 0), (r * 1.6, .01), (r * 1.2, .03), (r * 2.4, .06), (r * 1.1, .12), (0, .17)], (0, 0, pole), goldm(), 20, parent=F_)
    n = len(cols)
    ph = seed * 1.7

    def wv(u, v):
        x = u * w * (1 - .05 * math.sin(u * 3))
        y = wave * (.11 * math.sin(u * 6.2 + ph + v * .8) * min(1, u * 2.2) + .035 * math.sin(u * 13 + v * 3 + ph))
        z = pole - .04 - h * v - .16 * w * u * u * (.6 + .4 * v) * .55 + .02 * math.sin(u * 7 + ph)
        return (x + r, y, z)
    for i, c in enumerate(cols):
        grid('fl', 44, 9, lambda u, v, i=i: wv(u, (i + v) / n), mat('flag' + c, c, .55, sheen=.5, bump=.04, bscale=120), parent=F_, solid=.006)
    if star_:
        for s_, sz, cz in (('9', .62, .40), ('МАЯ', .25, .79)):
            t = text('ft', s_, h * sz, (0, 0, 0), goldm(), (0, 0, 0), .006, GOLOS if s_ == '9' else CYR)
            bpy.context.view_layer.update()
            me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            co = np.array([v.co[:] for v in me.vertices])
            co[:, 1] -= (co[:, 1].max() + co[:, 1].min()) / 2
            for v, q in zip(me.vertices, co):
                b = wv(.5 + q[0] / w, cz - q[1] / h)
                v.co = (b[0], b[1] - .012 - q[2], b[2])
            o = bpy.data.objects.new('ftm', me)
            bpy.context.collection.objects.link(o)
            o.parent = F_
            bpy.data.objects.remove(t)
    return F_


def smallflag(parent, loc, rot=(0, 0, 0), s=1.0, cols=TRI, seed=1):
    """A little flag for a hand."""
    F_ = flag((0, 0, 0), .42, .28, cols, .62, 0, 0, None, seed, r=.008, wave=.32)
    F_.parent = parent
    F_.location, F_.rotation_euler, F_.scale = loc, rot, (s,) * 3
    return F_


def garland(a, b, sag=.35, n=11, cols=('#c42f2e', '#f3c24a', '#f5f2ea', '#4f86bf'), s=.3, seed=1):
    """Pennants on a string."""
    a, b = np.array(a, float), np.array(b, float)
    f = lambda t: a + (b - a) * t - np.array([0, 0, sag * 4 * t * (1 - t)])
    tube('gs', [tuple(f(t)) for t in np.linspace(0, 1, 15)], .008, mat('string', '#f2ead8', .7), res=2)
    rg = np.random.default_rng(seed)
    d = (b - a) / np.linalg.norm(b - a)
    for i in range(n):
        p = f((i + .5) / n)
        tl = rg.uniform(-.25, .25)
        nrm = np.cross(d, [0, 0, 1])

        def pn(u, v, p=p, tl=tl):
            x = (u - .5) * s * .82 * (1 - v)
            return tuple(p + d * x + np.array([0, 0, -v * s]) + nrm * (tl * v * s + .03 * math.sin(u * 5 + i)))
        grid('pn', 7, 7, pn, mat('pen' + cols[i % len(cols)], cols[i % len(cols)], .6, sheen=.4), solid=.004)


def balloon(loc, r=.2, col='#c42f2e', string=1.0, to=None, parent=None):
    m = mat('ball' + col, col, .14, coat=.8, sss=.25, trans=.12)
    o = lathe('bal', [(0, -1.22), (.05, -1.2), (.03, -1.15), (.12, -1.08), (.42, -.86), (.76, -.5), (.95, -.08), (1, .25), (.93, .58), (.72, .88), (.4, 1.06), (.12, 1.13), (0, 1.135)], loc, m, 40, scale=(r, r, r), parent=parent, sub=1)
    e = to or (loc[0], loc[1], loc[2] - r * 1.2 - string)
    a, b = np.array([loc[0], loc[1], loc[2] - 1.2 * r]), np.array(e, float)
    tube('bs', [tuple(a), tuple((a + b) / 2 + [.05, 0, -.05]), tuple(b)], .0035, mat('string', '#f2ead8', .7), parent, res=2)
    return o


def dove(loc, rot=(0, 0, 0), s=1.0, flap=.6):
    """A white dove in flight, facing -x ... its own y is forward (-y)."""
    E = empty('dove', loc, rot, s)
    w = rgb('#fbfaf6')
    m = paint('dovep', .6, 0, .05)

    def body(P):
        d = ell(P, (0, 0, 0), (.085, .2, .085))
        d = smin(d, ell(P, (0, -.2, .05), (.055, .065, .055)), .06)
        d = smin(d, chain(P, [(0, .12, 0), (0, .3, -.01)], [.05, .02], .03), .04)
        return d
    mesh_from(body, lambda P: np.repeat(w[None], len(P), 0), (-.16, -.34, -.16), (.16, .36, .18), .012, 'body', m, E)
    fm = mat('feather', '#f8f6f0', .6, sheen=.3, sss=.1)
    for sd in (-1, 1):
        def wing(u, v, sd=sd, k=0.0):
            # u along the arm, v from the front edge to the tips of the feathers
            x = .03 + .6 * u
            n = 9
            f = abs(math.sin(u * pi * n)) ** .5
            ch = (.3 - .1 * u) * (1 + .5 * math.sin(u * 2.4)) * (.78 + .22 * f) * (1 - k)
            y = -.11 - .12 * math.sin(u * 2.5) + .18 * u * u + ch * v + .22 * u * v
            z = .04 + flap * (.5 * u ** 1.15) + .05 * math.sin(v * 2.2) * (1 - u) - .06 * v * v + .012 * f * v + k * .05
            return (sd * x, y, z)
        grid('wing', 91, 14, wing, fm, parent=E, solid=.008)
        grid('wing2', 91, 9, lambda u, v, sd=sd: wing(.02 + u * .9, v, sd, .42), fm, parent=E, solid=.008)
        tube('arm', [tuple(wing(u, 0, sd)) for u in np.linspace(0, 1, 9)], .026, fm, E, radii=[1.3, 1.2, 1.1, 1, .9, .75, .6, .45, .2])
    for i in range(7):
        a = -.5 + i / 6

        def tl(u, v):
            wd = .035 * (.5 + .6 * v)
            return ((u - .5) * 2 * wd * math.cos(a) + .24 * v * math.sin(a), .24 + .24 * v * math.cos(a), .004 * i - .02 * v)
        grid('tl', 4, 5, tl, fm, parent=E, solid=.004)
    add('beak', [(-.014, -.25, .05), (.014, -.25, .05), (0, -.25, .066), (0, -.3, .045)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], mat('beak', '#e0936a', .5), parent=E)
    for sd in (-1, 1):
        sphere('ey', .01, (sd * .045, -.225, .07), mat('ep', '#0c0607', .05, coat=1), parent=E, seg=10)
    return E


# ---------- the flame and the monument ----------
def flame(loc, s=1.0, seed=1, light=1.0, parent=None):
    """The Eternal Flame: a bronze star on granite, tongues of fire from its middle."""
    E = empty('flame', loc, (0, 0, 0), s, parent)
    b = bronze()
    for r, z, d in ((.62, .0, .09), ):
        v, f = [(0, 0, z + d)], []
        for i in range(10):
            a = pi / 2 + pi / 10 * 0 + i * pi / 5
            q = r if i % 2 == 0 else r * .44
            v.append((q * math.cos(a), q * math.sin(a), z))
        for i in range(10):
            f.append((0, 1 + i, 1 + (i + 1) % 10))
        add('bs', v, f, b, parent=E)
    lathe('bowl', [(0, .05), (.12, .05), (.155, .09), (.165, .125), (.14, .12), (.1, .09), (0, .085)], (0, 0, 0), b, 48, parent=E, cap=False)
    m = bpy.data.materials.new('fire')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    at, em, tr, mx, lw = n.new('ShaderNodeAttribute'), n.new('ShaderNodeEmission'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeLayerWeight')
    at.attribute_name = 'col'
    lw.inputs[0].default_value = .35
    L(at.outputs['Color'], em.inputs['Color'])
    em.inputs['Strength'].default_value = 3.0
    ml = n.new('ShaderNodeMath')
    ml.operation = 'MULTIPLY'
    sb = n.new('ShaderNodeMath')
    sb.operation = 'SUBTRACT'
    sb.inputs[0].default_value = 1.05
    L(lw.outputs['Facing'], sb.inputs[1])
    L(sb.outputs[0], ml.inputs[0])
    L(at.outputs['Alpha'], ml.inputs[1])
    L(ml.outputs[0], mx.inputs[0])
    L(tr.outputs[0], mx.inputs[1])
    L(em.outputs[0], mx.inputs[2])
    L(mx.outputs[0], n.get('Material Output').inputs['Surface'])
    rg = np.random.default_rng(seed)
    hot = [(0, '#ffe9a0'), (.3, '#ffd04a'), (.6, '#ff9a22'), (.85, '#f0561a'), (1, '#c8301a')]
    for k in range(9):
        a = 2.4 * k
        q = .02 + .075 * math.sqrt(k / 9)
        H_ = (.62 - .42 * (k / 9)) * rg.uniform(.85, 1.15)
        R_ = .085 * (1 - .035 * k)
        ph = rg.uniform(0, 6)

        def tg(u, v):
            r = R_ * math.sin(pi * min(1, v * .88 + .12) ** .62) ** .8 * (1 - .25 * v)
            b_ = u * 2 * pi
            sw = .07 * v ** 1.4 * math.sin(v * 4.2 + ph)
            return (q * math.cos(a) * (1 - .5 * v) + sw + r * math.cos(b_), q * math.sin(a) * (1 - .5 * v) + .5 * sw + r * .8 * math.sin(b_), .1 + H_ * v)
        o = grid('tg', 22, 26, tg, m, parent=E)
        v = np.array([q_.co[2] for q_ in o.data.vertices])
        t = np.clip((v - .1) / H_, 0, 1)
        C_ = np.stack([np.interp(t, [h_[0] for h_ in hot], [srgb(h_[1])[i] for h_ in hot]) for i in range(3)] + [np.clip(1.15 - t ** 2.2, 0, 1)], 1)
        at_ = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        at_.data.foreach_set('color', C_.astype(np.float32).ravel())
        o.visible_shadow = False
    p = point((0, 0, .5), 26 * light, '#ff9a3a', .12)
    p.parent = E
    return E


def steps(loc, w, d, n=3, h=.16, run=.34, m=None, parent=None):
    """Granite steps rising to the back."""
    m = m or grey()
    for i in range(n):
        box('stp', (w - 2 * run * i * .9, d - run * i, h), (loc[0], loc[1] + run * i / 2, loc[2] + h * (i + .5)), m, .018, parent=parent)
    return loc[2] + h * n


def garlandgold(parent, loc, s=1.0, rot=(0, 0, 0)):
    """A golden laurel branch on each side."""
    L_ = empty('laurel', loc, rot, s, parent)
    g = goldm()
    for sd in (-1, 1):
        pts = [(sd * .5 * math.sin(a), 0, -.5 * math.cos(a)) for a in np.linspace(.12, 2.25, 12)]
        tube('br', pts, .014, g, L_, radii=list(np.linspace(1.2, .4, 12)), res=3)
        for i, a in enumerate(np.linspace(.3, 2.25, 10)):
            c = np.array([sd * .5 * math.sin(a), 0, -.5 * math.cos(a)])
            for side in (-1, 1):
                t = a + side * .55

                def lf(u, v):
                    wd = .034 * math.sin(pi * min(.99, .06 + v * .94)) ** .8
                    x, y = (u - .5) * 2 * wd, .15 * v
                    return (sd * (y * math.cos(t) + x * math.sin(t)), -.012 - .025 * math.sin(v * 2.6) - abs(x) * .3, y * math.sin(t) - x * math.cos(t))
                grid('lf', 5, 8, lf, g, parent=L_, loc=tuple(c), solid=.005, sub=1)
    return L_


def obelisk(loc, h=6.5, w=1.15, s=1.0, years=('1941', '1945'), m=None, laurel=True, parent=None):
    """A polished red stele with a golden star and the years."""
    E = empty('obel', loc, (0, 0, 0), s, parent)
    m = m or granite()
    d = w * .62
    v, f = [], []
    for z, k in ((0, 1.0), (h, .74), (h + w * .42, .0)):
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            v.append((x * w / 2 * k, y * d / 2 * k, z))
    for j in range(2):
        for i in range(4):
            f.append((j * 4 + i, j * 4 + (i + 1) % 4, (j + 1) * 4 + (i + 1) % 4, (j + 1) * 4 + i))
    o = add('stele', v, f, m, parent=E)
    bevel(o, .02, 3)
    box('b1', (w * 1.5, d * 1.7, .34), (0, 0, .17), grey(), .03, parent=E)
    box('b2', (w * 1.25, d * 1.4, .2), (0, 0, .43), m, .02, parent=E)
    star(w * .33, .05, goldm(), (0, -d / 2 * .84 - .03, h * .78), (-.02, 0, 0), E)
    for i, y in enumerate(years):
        text('yr', y, w * .3, (0, -d / 2 * (.95 - .05 * i) - .015, h * (.52 - .085 * i)), goldm(), (pi / 2 - .02, 0, 0), .012, GOLOS, parent=E)
    if laurel:
        garlandgold(E, (0, -d / 2 * .93 - .02, h * .27), w * .72)
    return E


def statue(loc, s=1.0, rot=0.0, flag_=True, ped=(1.5, 1.5, 1.7), parent=None, text_='1945'):
    """A bronze soldier with a banner on a granite pedestal."""
    E = empty('stat', loc, (0, 0, rot), s, parent)
    w, d, h = ped
    g = granite()
    box('p0', (w * 1.5, d * 1.5, .18), (0, 0, .09), grey(), .02, parent=E)
    box('p1', (w * 1.22, d * 1.22, .2), (0, 0, .28), g, .02, parent=E)
    box('p2', (w, d, h), (0, 0, .38 + h / 2), g, .03, parent=E)
    box('p3', (w * 1.14, d * 1.14, .13), (0, 0, .38 + h + .06), g, .02, parent=E)
    text('yr', text_, w * .34, (0, -d / 2 - .015, .38 + h * .52), goldm(), (pi / 2, 0, 0), .015, GOLOS, parent=E)
    star(w * .15, .04, goldm(), (0, -d / 2 - .02, .38 + h * .84), (0, 0, 0), E)
    z = .38 + h + .12
    b = bronze()
    hr = (.34, -.2, 1.52)
    K = person((0, 0, z), .0, 1.45, hands=((-.3, -.16, .82), hr), elbows=((-1, .4, -.6), (1, .3, -.2)), grips=((0, 0, 1), (.0, .05, 1)), feet=((-.16, -.1, 0), (.15, .16, 0)), top='#806030', trim='#806030', sash='#806030', buttons=False, hs=.3,
               head_=dict(hair=None, smile=.3, calm=True, lids=.3), headrot=(-.08, 0, .12), st=ST * 1.3, parent=E)
    helmet(K, b)
    sidehair(headof(K), '#806030')
    lathe('nck', [(.085, 0), (.074, .1), (.074, .2)], (0, .01, 1.26), b, 28, parent=K, cap=False)
    drop(K, 'sashend', 'sknot', 'hl')

    def cloak(u, v):                                                         # a cape over the shoulders, blown to one side
        a = .5 + u * (2 * pi - 1.0)
        r = .2 + .2 * v ** .8 + .03 * v * math.sin(a * 7)
        return (r * math.sin(a) + .2 * v * v, -(r * .8) * math.cos(a) + .1 * v, 1.24 - .1 * abs(math.sin(a)) * (1 - v) - .86 * v)
    grid('cloak', 70, 26, cloak, b, parent=K, solid=.02)
    lathe('colr', [(.158, -.03), (.146, .02), (.152, .065), (.16, .088), (.147, .094), (.128, .065), (.12, .02)], (0, .005, 1.245), b, 40, scale=(1, .86, 1), parent=K, cap=False)      # a stand-up collar
    for o in kids(K):
        if hasattr(o.data, 'materials') and o.data is not None and len(o.data.materials):
            for i in range(len(o.data.materials)):
                o.data.materials[i] = b
    if flag_:
        F_ = flag((0, 0, 0), 1.0, .72, ('#8a6a3a',), 1.75, 0, 0, None, 2, star_=False, wave=1.3, r=.018, gold_=False)
        F_.parent = K
        F_.location = (.34, -.2, .95)
        F_.rotation_euler = (.03, 0, .2)
        for o in kids(F_):
            o.data.materials[0] = b
    return E


# ---------- houses ----------
def pane():
    return mat('pane', '#5d7f9c', .06, coat=1, spec=.8, var=.4, vscale=.7, color2='#a9c6da')


def facade(loc, w=7, floors=3, bays=6, col='#e8c98e', rot=0, seed=1, white='#f8f3e8', fh=1.55, roof_='#7d8f8a', d=3.0, pil=True, lit=0.0, parent=None, base=True):
    """A town house in the classical manner."""
    E = empty('house', loc, (0, 0, rot), 1, parent)
    wm = mat('wall' + col, col, .8, bump=.06, bscale=30, var=.12, vscale=2)
    wh = mat('trim' + white, white, .7, bump=.03, bscale=30)
    gm = pane() if not lit else mat('panel%.1f' % lit, '#ffd98a', .3, emit='#ffc870', estr=lit)
    H = fh * floors + .35
    box('body', (w, d, H), (0, d / 2, H / 2), wm, .01, parent=E)
    st = w / bays
    W_, G_, B_ = [], [], []
    for j in range(floors):
        z = .35 + fh * (j + .52)
        hh = fh * (.62 if j else .58)
        for i in range(bays):
            x = -w / 2 + st * (i + .5)
            ww = st * .46
            G_.append(((x, .005, z), (ww, .05, hh)))
            W_ += [((x - ww / 2 - .03, -.02, z), (.07, .08, hh + .1)), ((x + ww / 2 + .03, -.02, z), (.07, .08, hh + .1)), ((x, -.03, z + hh / 2 + .05), (ww + .2, .1, .08)), ((x, -.05, z - hh / 2 - .05), (ww + .24, .15, .07)),
                   ((x, -.03, z + hh * .1), (.035, .03, hh)), ((x, -.03, z + hh * .2), (ww, .03, .035))]
            if j == 1:
                W_.append(((x, -.05, z + hh / 2 + .17), (ww + .3, .14, .06)))
    for j in range(1, floors):
        W_.append(((0, -.03, .35 + fh * j), (w + .04, .1, .09)))
    if pil:
        for i in range(bays + 1):
            if i % 2 == 0 or bays < 5:
                W_.append(((-w / 2 + st * i, -.03, .35 + fh + (H - .35 - fh) / 2), (.16, .09, H - .35 - fh)))
    W_ += [((0, -.08, H + .03), (w + .24, .36, .1)), ((0, -.13, H + .13), (w + .36, .46, .09))]
    W_ += [((-w / 2 + .1 + k * .22, -.07, H - .07), (.1, .16, .09)) for k in range(int(w / .22))]
    if base:
        for k in range(5):
            B_.append(((0, -.03, .2 + k * (fh + .1) / 5), (w + .05, .05, (fh + .1) / 5 - .035)))
    bars('wh', W_, wh, E)
    bars('gl', G_, gm, E)
    if base:
        bb = []                                                             # rustic stones between the windows of the ground floor
        for c, s in B_:
            z = c[2]
            for i in range(bays + 1):
                x0 = -w / 2 + st * i - st * .24 if i else -w / 2
                x1 = -w / 2 + st * i + st * .24 if i < bays else w / 2
                bb.append((((x0 + x1) / 2, -.03, z), (x1 - x0, .06, s[2])))
        bars('rus', bb, mat('rus' + col, col, .8, bump=.1, bscale=30), E)
    rm = mat('roof' + roof_, roof_, .5, bump=.1, bscale=8, kind='wave')
    add('roof', [(-w / 2 - .15, -.3, H + .18), (w / 2 + .15, -.3, H + .18), (w / 2 + .15, d + .3, H + .18), (-w / 2 - .15, d + .3, H + .18), (-w / 2 + .9, d / 2, H + 1.05), (w / 2 - .9, d / 2, H + 1.05)],
        [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], rm, parent=E)
    return E


def brick():
    if 'brickr' in MATS:
        return MATS['brickr']
    m = bpy.data.materials.new('brickr')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    tc, mp, br = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexBrick')
    mp.inputs['Rotation'].default_value = (pi / 2, 0, 0)
    br.inputs['Scale'].default_value = 2.6
    br.inputs['Color1'].default_value, br.inputs['Color2'].default_value, br.inputs['Mortar'].default_value = srgb('#a8453a'), srgb('#93382f'), srgb('#c08270')
    br.inputs['Mortar Size'].default_value = .012
    L(tc.outputs['Object'], mp.inputs['Vector'])
    L(mp.outputs['Vector'], br.inputs['Vector'])
    L(br.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .75
    MATS['brickr'] = m
    return m


def tower(loc, s=1.0, rot=0.0, clock=True, star_='#c3262b', parent=None, lit=0):
    """An old red-brick tower with a green tent roof and a star."""
    E = empty('tower', loc, (0, 0, rot), s, parent)
    bm_, wh, gr = brick(), mat('trimw', '#f5eee0', .7), mat('tile', '#3f7a5e', .35, coat=.4, bump=.25, bscale=10, kind='wave')
    def tier(w, z0, z1, merl=True):
        box('t', (w, w, z1 - z0), (0, 0, (z0 + z1) / 2), bm_, .02, parent=E)
        it = [((0, 0, z1 + .02), (w + .22, w + .22, .14)), ((0, 0, z0 + .05), (w + .12, w + .12, .1))]
        for a in (-1, 1):
            for b_ in (-1, 1):
                it.append(((a * w / 2, b_ * w / 2, (z0 + z1) / 2), (.16, .16, z1 - z0)))
        n = max(3, int(w / .42))
        for i in range(n):
            x = -w / 2 + w * (i + .5) / n
            for sd in (-1, 1):
                if merl:
                    it += [((x, sd * (w / 2 + .08), z1 + .26), (w / n * .6, .1, .36)), ((sd * (w / 2 + .08), x, z1 + .26), (.1, w / n * .6, .36))]
        bars('tr', it, wh, E)
        dk = []
        for sd in (-1, 1):
            for k in (-1, 0, 1):
                dk += [((k * w * .27, sd * (w / 2 + .005), z0 + (z1 - z0) * .5), (w * .13, .04, (z1 - z0) * .42)), ((sd * (w / 2 + .005), k * w * .27, z0 + (z1 - z0) * .5), (.04, w * .13, (z1 - z0) * .42))]
        bars('dk', dk, mat('slit', '#3a2a30', .4, coat=.5) if not lit else mat('slitl', '#ffcf7a', .4, emit='#ffc060', estr=lit), E)
    tier(3.2, 0, 5.2)
    tier(2.5, 5.2, 7.4)
    if clock:
        box('cb', (2.0, 2.0, 1.9), (0, 0, 8.35), bm_, .02, parent=E)
        for a in range(4):
            C_ = empty('ck', (0, 0, 8.35), (0, 0, a * pi / 2), 1, E)
            lathe('cf', [(0, 0), (.78, 0), (.8, .03), (.78, .05), (.7, .05), (.69, .03), (0, .03)], (0, -1.0, 0), mat('clockb', '#1c2226', .25, coat=.8), 56, (pi / 2, 0, 0), parent=C_, cap=False)
            tube('cr', [(.76 * math.cos(q), -1.05, .76 * math.sin(q)) for q in np.linspace(0, 2 * pi, 41)[:-1]], .045, goldm(), C_, cyclic=True)
            bars('nm', [((.6 * math.sin(k * pi / 6), -1.045, .6 * math.cos(k * pi / 6)), (.05, .02, .15), k * pi / 6) for k in range(12)], goldm(), C_)
            bars('hn', [((.14, -1.06, .2), (.05, .02, .5), .62), ((-.12, -1.06, .12), (.06, .02, .36), -.8)], goldm(), C_)
        bars('ct', [((0, 0, 9.35), (2.2, 2.2, .14))] + [((a * 1.0, b_ * 1.0, 8.35), (.14, .14, 1.9)) for a in (-1, 1) for b_ in (-1, 1)], wh, E)
        z = 9.4
    else:
        z = 7.6
    lathe('tent', [(1.15, z), (1.18, z + .05), (.52, z + 2.1), (.5, z + 2.15)], (0, 0, 0), gr, 8, (0, 0, pi / 8), parent=E)
    tube('ribs', [(1.16 * math.cos(pi / 4 * 0 + pi / 8), 1.16 * math.sin(pi / 8), z + .05), (.52 * math.cos(pi / 8), .52 * math.sin(pi / 8), z + 2.1)], .03, goldm(), E)
    lathe('bel', [(.42, z + 2.1), (.42, z + 2.75)], (0, 0, 0), bm_, 8, (0, 0, pi / 8), parent=E)
    bars('bw', [((.42 * math.cos(k * pi / 4), .42 * math.sin(k * pi / 4), z + 2.42), (.1, .1, .62)) for k in range(8)], wh, E)
    lathe('spire', [(.58, z + 2.72), (.56, z + 2.8), (.16, z + 4.1), (.07, z + 4.6), (.05, z + 4.75)], (0, 0, 0), gr, 8, (0, 0, pi / 8), parent=E)
    star(.62, .14, mat('ruby' + star_, star_, .2, coat=1, emit=star_, estr=.35 if not lit else 2.2), (0, 0, z + 5.2), (0, 0, 0), E)
    star(.68, .06, goldm(), (0, 0, z + 5.2), (0, 0, 0), E)
    return E


def onion(r, loc, m, parent, cross=True):
    lathe('on', [(r * .56, 0), (r * .6, .1 * r), (r * .95, .5 * r), (r * 1.06, .86 * r), (r * .96, 1.22 * r), (r * .62, 1.62 * r), (r * .28, 1.95 * r), (r * .1, 2.25 * r), (r * .04, 2.55 * r)], loc, m, 48, parent=parent, wob=lambda a, t: 1 + .018 * math.cos(a * 16), sub=1)
    if cross:
        x, y, z = loc
        t = r * .06
        bars('cr', [((x, y, z + 3.0 * r), (t, t, r * 1.0)), ((x, y, z + 3.12 * r), (r * .55, t, t)), ((x, y, z + 3.32 * r), (r * .28, t, t)), ((x, y, z + 2.82 * r), (r * .34, t, t), .35)], goldm(), parent)


def church(loc, s=1.0, rot=0.0, dome=None, parent=None):
    """A white church with golden domes."""
    E = empty('church', loc, (0, 0, rot), s, parent)
    wm, gd = mat('chw', '#f6f1e6', .75, bump=.04, bscale=20), dome or mat('domeg', '#e3ab3a', .24, .85)
    box('b', (4, 4, 4.2), (0, 0, 2.1), wm, .02, parent=E)
    it = [((0, 0, 4.25), (4.3, 4.3, .18)), ((0, 0, .15), (4.3, 4.3, .3)), ((0, 0, 2.3), (4.12, 4.12, .1))]
    for a in (-1, 1):
        it += [((a * 2.0, b_ * 2.0, 2.1), (.3, .3, 4.2)) for b_ in (-1, 1)] + [((a * .67, sd * 2.02, 2.1), (.2, .1, 4.2)) for sd in (-1, 1)] + [((sd * 2.02, a * .67, 2.1), (.1, .2, 4.2)) for sd in (-1, 1)]
    bars('w', it, wm, E)
    for k in (-1, 0, 1):                                                 # round gables
        for a in range(4):
            g_ = empty('g', (0, 0, 0), (0, 0, a * pi / 2), 1, E)
            lathe('zak', [(0, 0), (.64, 0), (.64, .2), (0, .2)], (k * 1.33, -1.95, 4.3), wm, 40, (pi / 2, 0, 0), parent=g_)
            box('win', (.3, .06, 1.1), (k * 1.33, -2.02, 3.0), mat('slit', '#3a2a30', .4, coat=.5), .02, parent=g_)
    for x, y, r, h in ((0, 0, .95, 2.2), (-1.25, -1.25, .52, 1.3), (1.25, -1.25, .52, 1.3), (-1.25, 1.25, .52, 1.3), (1.25, 1.25, .52, 1.3)):
        cyl('dr', r * .72, h, (x, y, 4.3), wm, 32, parent=E)
        lathe('ring', [(r * .78, 0), (r * .82, .05), (r * .78, .12)], (x, y, 4.3 + h - .1), goldm(), 32, parent=E, cap=False)
        bars('dw', [((x + r * .71 * math.sin(a), y - r * .71 * math.cos(a), 4.3 + h * .55), (r * .16, r * .16, h * .5)) for a in np.linspace(0, 2 * pi, 9)[:-1]], mat('slit', '#3a2a30', .4, coat=.5), E)
        onion(r, (x, y, 4.3 + h), gd, E)
    return E


def wallr(x0, x1, y, h=2.6, z=0.0, rot=0):
    """A red wall with swallow-tail battlements."""
    box('kw', (x1 - x0, .7, h), ((x0 + x1) / 2, y, z + h / 2), brick(), .02)
    it = [(((x0 + x1) / 2, y - .36, z + h - .12), (x1 - x0, .08, .12))]
    bars('kt', it, mat('trimw', '#f5eee0', .7))
    V, F = [], []
    n = int((x1 - x0) / .62)
    for i in range(n):
        x = x0 + .31 + i * .62
        b = len(V)
        for yy in (-.2, .2):
            V += [(x - .2, y + yy, z + h), (x + .2, y + yy, z + h), (x + .24, y + yy, z + h + .72), (x + .11, y + yy, z + h + .72), (x, y + yy, z + h + .5), (x - .11, y + yy, z + h + .72), (x - .24, y + yy, z + h + .72)]
        F += [tuple(b + k for k in range(7)), tuple(b + 13 - k for k in range(7))] + [(b + (k + 1) % 7, b + k, b + k + 7, b + (k + 1) % 7 + 7) for k in range(7)]
    add('merl', V, F, brick())


def lamp(loc, h=3.2, s=1.0, lit=0.0, parent=None):
    """A cast-iron street lamp."""
    E = empty('lamp', loc, (0, 0, 0), s, parent)
    m = mat('iron', '#2c3a38', .4, .5, coat=.3)
    lathe('p', [(.16, 0), (.17, .08), (.11, .14), (.09, .4), (.1, .44), (.055, .5), (.045, h * .7), (.05, h * .72), (.04, h * .74), (.035, h)], (0, 0, 0), m, 24, parent=E)
    gl = mat('lampg%.1f' % lit, '#fff6dd', .25, sss=.3, emit='#ffdfa0' if lit else None, estr=lit, coat=.5)
    for sd in (-1, 1):
        tube('a', [(0, 0, h * .8), (sd * .22, 0, h * .78), (sd * .4, 0, h * .84), (sd * .42, 0, h * .9)], .02, m, E, res=4)
        sphere('g', .14, (sd * .42, 0, h * .9 + .14), gl, parent=E, seg=24)
        if lit:
            p = point((sd * .42, -.2, h * .9 + .14), 9, '#ffc98a', .12)
            p.parent = E
    sphere('g', .16, (0, 0, h + .14), gl, parent=E, seg=24)
    return E


def puff(loc, s=1.0, seed=1, flat=.42):
    """A small summer cloud."""
    rg = np.random.default_rng(seed)
    B = []
    for i in range(13):
        x = rg.uniform(-1.5, 1.5)
        r = .62 * (1 - .3 * abs(x)) * rg.uniform(.75, 1.15)
        B.append((x, rg.uniform(-.3, .3), .26 * r + rg.uniform(0, .4) * (1 - abs(x) / 1.7), r))

    def f(P):
        d = None
        for x, y, z, r in B:
            e = np.linalg.norm(P - [x, y, z], axis=-1) - r
            d = e if d is None else smin(d, e, .12)
        d = d + .03 * np.sin(P[..., 0] * 9 + 1) * np.sin(P[..., 2] * 8) + .02 * np.sin(P[..., 0] * 19) * np.cos(P[..., 2] * 17 + P[..., 1] * 15)
        return smax(d, -(P[..., 2] + .12), .25)
    o = mesh_from(f, lambda P: np.ones((len(P), 3)), (-2.5, -1.2, -.4), (2.5, 1.2, 1.6), .06, 'cloud', mat('cloudw', '#ffffff', .95, sss=.5, emit='#dfeaf6', estr=.22), None)
    o.location, o.scale = loc, (s, s * .7, s * flat * 2)
    o.visible_shadow = False
    return o


def square(x0=-12, x1=12, y0=-9, y1=9, c='#ead9c2', c2='#dcc7ab'):
    """Light paving of the square."""
    o = paving((0, 0, 0), 2, c, c2, .5, 'pavem', 1.05)
    o.scale = ((x1 - x0) / 2, (y1 - y0) / 2, 1)
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, 0)
    bpy.context.view_layer.update()
    me = o.data
    for v in me.vertices:
        v.co = (v.co.x * (x1 - x0) / 2, v.co.y * (y1 - y0) / 2, 0)
    o.scale = (1, 1, 1)
    for nd in bpy.data.materials['pavem'].node_tree.nodes:
        if nd.type == 'TEX_BRICK':
            nd.inputs['Mortar'].default_value = srgb('#b39d82')
            nd.inputs['Mortar Size'].default_value = .009
    return o


def river(y0, y1, x0=-40, x1=40, z=-.5, col='#4f93b8', bump_=.14):
    w = mat('riv' + col, col, .07, spec=.9, bump=bump_, bscale=1.6, coat=.6)
    return add('river', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], w)


def flowerbed(x0, x1, y0, y1, n, cols, seed=1, h=.18, stripes=True):
    bars('kb', [(((x0 + x1) / 2, y0, h / 2), (x1 - x0 + .2, .14, h)), (((x0 + x1) / 2, y1, h / 2), (x1 - x0 + .2, .14, h)), ((x0, (y0 + y1) / 2, h / 2), (.14, y1 - y0, h)), ((x1, (y0 + y1) / 2, h / 2), (.14, y1 - y0, h))], grey(), bv=.015)
    grass(x0, x1, y0, y1, 2200 * (x1 - x0) * (y1 - y0), .07, h * .8, seed)
    tulips(x0 + .1, x1 - .1, y0 + .1, y1 - .1, n, cols, seed, h * .8, 1, stripes)
