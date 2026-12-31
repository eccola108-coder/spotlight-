"""The dragon of the parade: a sculpted head (distance fields -> mesh, painted by vertex colour), scales, fur.
Head space: x = right, y = -forward, z = up; the head is about two units wide."""
from lib import *
import numpy as np
from skimage.measure import marching_cubes

C = {k: np.array(srgb(v)[:3]) for k, v in dict(
    red='#a5191b', deep='#7a1218', gold='#dfa02c', cream='#f3dfb4', pink='#d9707c', mouth='#8e2b3c', teal='#1f7f80',
    dteal='#0f4f5b', orange='#d96a22', lip='#dfa02c', white='#f6efe2', black='#140c10').items()}


# ---------- distance fields ----------
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def ell(P, c, r):
    q = P - np.array(c)
    r = np.array(r)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def cap(P, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a, b = np.array(a), np.array(b)
    t = np.clip(((P - a) @ (b - a)) / max((b - a) @ (b - a), 1e-9), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * (b - a), axis=-1) - (ra + (rb - ra) * t)


def chain(P, pts, radii, k=.05):
    d = None
    for i in range(len(pts) - 1):
        e = cap(P, pts[i], pts[i + 1], radii[i], radii[i + 1])
        d = e if d is None else smin(d, e, k)
    return d


def curve(pts, n):
    """Smooth points through a few given ones (Catmull-Rom)."""
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    m = len(p) - 3
    for s in np.linspace(0, m - 1e-6, n):
        i = int(s)
        t = s - i
        a, b, c, d = p[i:i + 4]
        out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(out)


def mesh_from(field, colour, lo, hi, step, name, m, parent):
    ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
    v = np.empty(G.shape[:3], np.float32)
    for i in range(0, G.shape[0], 24):
        v[i:i + 24] = field(G[i:i + 24])
    ve, fa, _, _ = marching_cubes(v, 0, spacing=(step,) * 3)
    ve = ve + np.array(lo)
    me = bpy.data.meshes.new(name)
    me.from_pydata(ve.tolist(), [], fa[:, ::-1].tolist())
    me.update()
    me.polygons.foreach_set('use_smooth', np.ones(len(fa), bool))
    col = np.ones((len(ve), 4), np.float32)
    col[:, :3] = colour(ve)
    at = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', col.ravel())
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    return o


def paint(name='lacquer', rough=.32, coat=.55, bump=.05):
    """Painted lacquer: the colour comes from the vertices."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    a = n.new('ShaderNodeAttribute')
    a.attribute_name = 'col'
    L(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    b.inputs['Subsurface Weight'].default_value = .06
    b.inputs['Subsurface Scale'].default_value = .04
    t = n.new('ShaderNodeTexNoise')
    t.inputs['Scale'].default_value = 26
    bp = n.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = .02
    L(t.outputs['Fac'], bp.inputs['Height'])
    L(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m
    return m


# ---------- fur ----------
def furmat(name, root, tip, rough=.45):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    h = n.new('ShaderNodeHairInfo')
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = srgb(root)
    r.color_ramp.elements[1].color = srgb(tip)
    r.color_ramp.elements[0].position = .15
    r.color_ramp.elements[1].position = .85
    L(h.outputs['Intercept'], r.inputs['Fac'])
    mx = n.new('ShaderNodeHueSaturation')
    mr = n.new('ShaderNodeMapRange')
    mr.inputs[3].default_value, mr.inputs[4].default_value = .72, 1.2
    L(h.outputs['Random'], mr.inputs[0])
    L(mr.outputs[0], mx.inputs['Value'])
    L(r.outputs['Color'], mx.inputs['Color'])
    L(mx.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Sheen Weight'].default_value = .3
    MATS[name] = m
    return m


def fur(name, roots, dirs, length, m, parent=None, radius=.008, n=9, bend=(0, 0, -.5), wave=.06, clump=.6, group=14, seed=3, vary=.25):
    """Hair curves: roots (N,3), directions (N,3), length (N,) or number. Neighbouring hairs are drawn into locks."""
    rg = np.random.default_rng(seed)
    N = len(roots)
    roots, dirs = np.asarray(roots, float), np.asarray(dirs, float)
    dirs = dirs / np.maximum(np.linalg.norm(dirs, axis=1, keepdims=True), 1e-9)
    ln = np.broadcast_to(np.asarray(length, float), (N,)) * (1 + rg.uniform(-vary, vary * .4, N))
    t = np.linspace(0, 1, n)[None, :, None]
    side = np.cross(dirs, rg.normal(size=(N, 3)))
    side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
    # locks: every hair follows the nearest guide
    k = max(1, N // group)
    gi = rg.choice(N, k, replace=False)
    near = np.empty(N, int)
    for i in range(0, N, 4000):
        near[i:i + 4000] = gi[np.argmin(((roots[i:i + 4000, None] - roots[gi][None]) ** 2).sum(-1), 1)]
    ph = rg.uniform(0, 2 * pi, N)
    ph = ph[near] + rg.normal(0, .25, N)
    sd = side[near]

    def shape(r, d, l):
        w = np.sin(t[..., 0] * 5.5 + ph[:, None])[..., None] * wave * t * l[:, None, None]
        return r[:, None] + d[:, None] * t * l[:, None, None] + np.array(bend)[None, None] * t ** 2 * l[:, None, None] + sd[:, None] * w
    P = shape(roots, dirs, ln)
    Q = shape(roots[near], dirs[near], ln)
    P = P + (Q - P) * (clump * t ** .8)
    cu = bpy.data.hair_curves.new(name)
    cu.add_curves([n] * N)
    cu.position_data.foreach_set('vector', P.astype(np.float32).ravel())
    rad = (radius * (1 - .85 * t[0, :, 0] ** 2))[None].repeat(N, 0).astype(np.float32).ravel()
    at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT')
    at.data.foreach_set('value', rad)
    cu.materials.append(m)
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def spray(fn, N, seed=1):
    """N random points of a surface fn(u, v) -> (points, normals)."""
    rg = np.random.default_rng(seed)
    return fn(rg.random(N), rg.random(N))


# ---------- the head ----------
S1 = np.array([1., 1., 1.])
LIP = curve([(0, -1.72, .06), (.3, -1.66, .03), (.56, -1.42, -.06), (.7, -1.02, .02), (.82, -.6, -.08), (.98, -.18, .0), (1.12, .16, .22)], 15)
JLIP = curve([(0, -1.5, -.42), (.3, -1.42, -.42), (.5, -1.12, -.44), (.62, -.7, -.42), (.78, -.3, -.3), (.92, .02, -.12)], 13)
BROW = curve([(.1, -1.0, .66), (.26, -.98, .9), (.52, -.92, 1.02), (.82, -.7, 1.02), (1.04, -.4, .9), (1.2, -.14, 1.04)], 13)
EYE = np.array([.47, -.8, .62])


def mir(P):
    Q = P.copy()
    Q[..., 0] = np.abs(Q[..., 0])
    return Q


def f_head(P):
    P = mir(P)
    d = ell(P, (0, .0, .42), (.98, .95, .8))
    d = smin(d, ell(P, (0, -.85, .2), (.66, .85, .42)), .22)            # muzzle
    d = smin(d, ell(P, (0, -1.35, .3), (.46, .36, .27)), .14)           # nose
    d = smin(d, ell(P, (.31, -1.5, .32), (.2, .22, .19)), .06)          # nostril wing
    d = smin(d, cap(P, (0, -1.3, .5), (0, -.7, .72), .13, .1), .12)     # bridge
    for i in range(3):                                                   # wrinkles over the nose
        y = -1.18 + i * .17
        d = smin(d, cap(P, (0, y, .56 + i * .05), (.3, y + .06, .42 + i * .05), .05, .035), .035)
    d = smin(d, ell(P, (.86, -.18, .2), (.36, .42, .34)), .16)          # cheek
    d = smin(d, ell(P, (0, -.72, 1.0), (.2, .16, .2)), .12)             # forehead
    d = smin(d, chain(P, BROW, np.linspace(.12, .15, 13) * np.r_[np.ones(9), .9, .75, .5, .25]), .07)
    d = smax(d, -ell(P, EYE + [.0, -.1, 0], (.31, .34, .27)), .06)      # eye socket
    d = smin(d, chain(P, LIP, .105 * np.r_[np.ones(11), .95, .85, .65, .35]), .05)
    d = smax(d, -ell(P, (0, -.62, -.36), (.62, 1.02, .4)), .06)         # the roof of the mouth
    d = smax(d, -ell(P, (.27, -1.72, .34), (.085, .16, .075)), .04)     # nostril
    # carved curls on the cheek
    q = P - np.array([.98, -.36, .2])
    r = np.hypot(q[..., 1], q[..., 2])
    a = np.arctan2(q[..., 2], q[..., 1])
    d = d - .022 * np.exp(-(r / .3) ** 4) * np.cos(r * 34 - a * 1.0)
    return d


def f_jaw(P):
    P = mir(P)
    d = ell(P, (0, -.55, -.6), (.6, .92, .24))
    d = smin(d, ell(P, (.62, .1, -.4), (.34, .5, .34)), .2)
    d = smin(d, ell(P, (0, -1.36, -.66), (.26, .2, .18)), .1)
    d = smin(d, chain(P, JLIP, .085 * np.r_[np.ones(10), .9, .7, .4]), .05)
    d = smax(d, -ell(P, (0, -.55, -.3), (.48, .86, .25)), .06)
    return d


def near(P, L):
    P = mir(P)
    return np.min(np.linalg.norm(P[:, None] - L[None], axis=-1), 1)


def blend(col, c, w):
    return col * (1 - w[:, None]) + c * w[:, None]


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def dense(L, k=8):
    return np.vstack([L[i] + (L[i + 1] - L[i]) * t for i in range(len(L) - 1) for t in np.linspace(0, 1, k, endpoint=False)] + [L[-1:]])


def c_head(P):
    M = mir(P)
    x, y, z = M.T
    col = np.repeat(C['red'][None], len(P), 0)
    col = blend(col, C['deep'], step(y, -.1, .7) * .7)
    # flames in gold and cream on the muzzle
    s = np.sin(y * 13 + x * 5) * .5 + .5
    fl = step(z + .1 * s, .36, .42) * (1 - step(z + .14 * s, .56, .6)) * step(-y, .82, .92) * (1 - step(-y, 1.3, 1.4))
    col = blend(col, C['gold'], fl)
    # round the eye: cream, then a gold ring
    e = np.linalg.norm((M - (EYE + [.02, -.02, 0])) / [1, 1.1, .92], axis=1)
    col = blend(col, C['gold'], 1 - step(e, .47, .5))
    col = blend(col, C['cream'], 1 - step(e, .41, .43))
    col = blend(col, C['deep'], 1 - step(e, .3, .33))
    b = near(P, dense(BROW))
    col = blend(col, C['gold'], (1 - step(b, .13, .16)) * step(z, .6, .7))
    # cheek curl: gold in the grooves
    q = M - np.array([.98, -.36, .2])
    r = np.hypot(q[:, 1], q[:, 2])
    a = np.arctan2(q[:, 2], q[:, 1])
    g = step(np.cos(r * 34 - a), .1, .45) * (1 - step(r, .27, .3)) * step(x, .7, .8)
    col = blend(col, C['gold'], g)
    # nose
    n = np.linalg.norm((M - [.3, -1.55, .33]) / [1.2, 1, 1], axis=1)
    col = blend(col, C['gold'], (1 - step(n, .2, .23)) * step(z, .12, .16))
    n2 = np.linalg.norm((M - [.27, -1.72, .34]) / [1, 1.6, 1], axis=1)
    col = blend(col, C['deep'], 1 - step(n2, .09, .12))
    # lip
    l = near(P, dense(LIP))
    col = blend(col, C['lip'], (1 - step(l, .118, .135)))
    # inside the mouth
    inn = ell(P, (0, -.62, -.36), (.62, 1.02, .4)) < .035
    col = blend(col, C['pink'], (inn & (l > .1)).astype(float))
    return col


def c_jaw(P):
    M = mir(P)
    x, y, z = M.T
    col = np.repeat(C['red'][None], len(P), 0)
    col = blend(col, C['deep'], step(y, .0, .5) * .7)
    l = near(P, dense(JLIP))
    s = np.sin(y * 16) * .5 + .5
    col = blend(col, C['gold'], step(-z - .07 * s, .64, .67) * (1 - step(-z - .05 * s, .76, .79)))
    col = blend(col, C['lip'], 1 - step(l, .095, .115))
    inn = ell(P, (0, -.55, -.3), (.48, .86, .25)) < .035
    col = blend(col, C['pink'], (inn & (l > .085)).astype(float))
    return col


STYLE = {
    'dragon': dict(),
    'jade': dict(red='#1f6f66', deep='#0f3c40', mane=('furw', 'furg2', 'furr'), lid='#175a55'),
    'lion': dict(red='#f0ae1c', deep='#c8741a', gold='#1f7f74', teal='#b3231c', lip='#c2281f', mane=('furw', 'fury', 'furw'), lid='#c2281f', horns=False, whisk=False),
}


def cone(name, base, tip, r, m, parent, bend=(0, 0, 0), n=12, flat=1):
    """A tooth or a claw: a curved cone."""
    b, t = np.array(base, float), np.array(tip, float)
    mid = (b + t) / 2 + np.array(bend)
    pts = [tuple(p) for p in curve([b, mid, t], 7)]
    o = tube(name, pts, r, m, parent, res=5, radii=[1, .97, .88, .74, .55, .32, .04])
    return o


def head(loc=(0, 0, 0), rot=(0, 0, 0), scale=1, jaw=.35, look=(0, 0), lid=0.0, detail=1.0, mane=1.0, awake=1, step_=None, sway=0.0, parent=None, style='dragon'):
    """jaw = opening angle, look = where the eyes turn (x, z), lid 0..1 = closed eyes, detail = amount of hair."""
    keep = dict(C)
    st_ = STYLE[style]
    for k in ('red', 'deep', 'gold', 'teal', 'lip'):
        if k in st_:
            C[k] = np.array(srgb(st_[k])[:3])
    H = empty('head', loc, rot, scale, parent)
    J = empty('jaw', (0, .12, -.22), (jaw, 0, 0), 1, H)
    st = step_ or .026
    lac = paint()
    mesh_from(f_head, c_head, (-1.45, -1.95, -.55), (1.45, 1.1, 1.4), st, 'skull', lac, H)
    jo = mesh_from(f_jaw, c_jaw, (-1.15, -1.75, -1.05), (1.15, .8, .1), st, 'jawm', lac, J)
    jo.location = (0, -.12, .22)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    ivory = mat('ivory', '#f7eed9', .28, coat=.5, sss=.1)
    eyew = mat('eyew', '#fbf6ec', .12, coat=1)
    iris = mat('iris', '#e8a31c', .2, coat=1, emit='#f2a51e', estr=.25)
    pup = mat('pupil', '#0d0608', .05, coat=1)
    gem = mat('gem', '#1b9a8c', .06, coat=1, spec=.8)
    lidm = mat('lid' + style, st_.get('lid', '#9d1b1c'), .3, coat=.5)
    JT = empty('jt', (0, -.12, .22), (0, 0, 0), 1, J)
    # eyes
    for s in (-1, 1):
        e = empty('eye', (EYE[0] * s, EYE[1], EYE[2]), (0, 0, 0), 1, H)
        sphere('ball', .272, (0, 0, 0), eyew, parent=e, seg=48)
        yaw, pit = look
        E = empty('gaze', (0, 0, 0), (-pit, 0, yaw + s * .12), 1, e)
        for r, d, mm in ((.165, .22, iris), (.118, .258, pup)):
            sphere('p', r, (0, -d, 0), mm, scale=(1, .46, 1), parent=E, seg=40)
        sphere('hl', .03, (-.055, -.302, .06), mat('hl', '#ffffff', .2, emit='#ffffff', estr=2.2), parent=E, seg=16)
        # thick lids: a piece of a sphere from the edge of the lid up over the ball (and a small lower one)
        def lid_(f0, f1, r=.3, tilt=.0):
            def fn(u, v):
                al = (u - .5) * 2 * 1.42
                f = f0 + tilt * (u - .5) * 2 * s + (f1 - f0) * v
                return (r * math.sin(al), -r * math.cos(al) * math.cos(f), r * math.cos(al) * math.sin(f))
            return fn
        up = .62 - lid * 1.02
        lo = -.62
        for f0, f1 in ((up, 2.6), (lo, -2.4)):
            fn = lid_(f0, f1, tilt=.16 if f0 == up else -.05)
            grid('lid', 26, 14, fn, lidm, parent=e, solid=.04, sub=1)
            tube('lash', [tuple(np.array(fn(u, 0)) * 1.05) for u in np.linspace(.03, .97, 13)], .024, gold, e, radii=[.4, .8] + [1] * 9 + [.8, .4])
    # forehead gem in a gold setting
    g = empty('gem', (0, -.87, 1.06), (-.75, 0, 0), 1, H)
    lathe('set', [(.0, -.02), (.17, -.02), (.19, .02), (.16, .05), (.135, .04)], (0, 0, 0), gold, 40, (pi / 2, 0, 0), parent=g, cap=False)
    sphere('stone', .135, (0, -.03, 0), gem, (1, .6, 1), parent=g)
    for i in range(10):
        a = 2 * pi * i / 10
        sphere('bead', .034, (.215 * math.cos(a), .0, .215 * math.sin(a)), gold, parent=g, seg=14)
    # beads along the brow
    for s in (-1, 1):
        for i, p in enumerate(curve(BROW[1:-2], 9)):
            sphere('bead', .036, (p[0] * s, p[1] - .125, p[2] + .02), mat('beadw', '#f4ead2', .2, coat=.8), parent=H, seg=14)
    # teeth
    for s in (-1, 1):
        cone('fang', (.4 * s, -1.5, -.06), (.44 * s, -1.6, -.52), .088, ivory, H, (.02 * s, -.05, 0))
        cone('fang', (.72 * s, -.86, -.06), (.72 * s, -.94, -.34), .06, ivory, H)
        for i, (x, y) in enumerate(((.08, -1.62), (.22, -1.6), (.56, -1.3), (.64, -1.08), (.76, -.64), (.82, -.42))):
            cone('t', (x * s, y, -.04), (x * s, y - .02, -.21 if i > 1 else -.17), .05, ivory, H)
        cone('lf', (.4 * s, -1.24, -.42), (.43 * s, -1.3, -.02), .075, ivory, JT, (.02 * s, -.04, 0))
        for x, y in ((.08, -1.42), (.23, -1.38), (.52, -1.0), (.57, -.78), (.65, -.54)):
            cone('t', (x * s, y, -.4), (x * s, y - .02, -.24), .046, ivory, JT)
    # tongue
    tong = mat('tongue', '#cf5b6c', .3, coat=.6, sss=.2, bump=.15, bscale=30)

    def tg(u, v):
        x = (u - .5) * 2
        w = .3 * (1 - max(0, v - .72) ** 2 * 11)
        w = max(w, .02)
        return (x * w, .1 - 1.62 * v, -.42 + .1 * math.sin(v * pi) - .05 * (1 - x * x) * 1 + .09 * x * x - (max(0, v - .7) ** 2) * 1.6 + .02)
    grid('tongue', 13, 22, tg, tong, parent=JT, solid=.07, sub=1)
    sphere('throat', 1, (0, .42, -.3), mat('throat', '#3a0a10', .8), (.72, .3, .5), parent=H)
    # horns: branching, with rings
    for s in (-1, 1):
        if not st_.get('horns', True):
            # the lion: pompoms on springs and one short horn
            pm = furmat('furr', '#7a1015', '#cf3a2a') if s > 0 else furmat('fury', '#d98a12', '#ffd866')
            tube('spring', [(.3 * s, -.45, 1.12), (.42 * s, -.5, 1.5), (.62 * s, -.62, 1.72)], .022, gold, H)
            rp = np.random.default_rng(8)
            dv = rp.normal(size=(1500, 3))
            dv /= np.linalg.norm(dv, axis=1, keepdims=True)
            fur('pom', dv * .03 + [.62 * s, -.62, 1.72], dv, .17, pm, H, .009, 5, (0, 0, -.1), .02, .2, 6, 4)
            if s > 0:
                h_ = curve([(0, -.2, 1.1), (0, -.1, 1.5), (0, -.32, 1.82)], 9)
                tube('horn', [tuple(p) for p in h_], .15, gold, H, radii=list(np.linspace(1, .15, 9)))
        main = curve([(.36, -.18, 1.02), (.52, .12, 1.42), (.56, .42, 1.78), (.72, .52, 2.14), (.66, .72, 2.5)], 12)
        if st_.get('horns', True):
         tube('horn', [(p[0] * s, p[1], p[2]) for p in main], .135, gold, H, radii=list(np.linspace(1, .12, 12) ** .85))
        for i in (1, 2, 3) if st_.get('horns', True) else ():
            p = main[i]
            d = main[i + 1] - main[i]
            sphere('ring', .15 - .012 * i, (p[0] * s, p[1], p[2]), gold, (1, 1, .34), tuple(Vector((d[0] * s, d[1], d[2])).to_track_quat('Z', 'Y').to_euler()), parent=H, seg=24)
        for i, tip in ((4, (.98, .16, 1.98)), (7, (1.1, .62, 2.3))) if st_.get('horns', True) else ():
            p = main[i]
            b = curve([p, (p + np.array(tip)) / 2 + [.08, 0, -.08], tip], 7)
            tube('branch', [(q[0] * s, q[1], q[2]) for q in b], .085, gold, H, radii=list(np.linspace(1, .12, 7)))
        # ears
        inner = mat('earin', '#d9808a', .6)
        er = empty('ear', (.98 * s, .02, .78), (.1, s * .75, s * (.5 + sway * .1)), 1, H)

        def ear(u, v, s=s, k=1.0):
            a = (u - .5) * 2
            w = .21 * math.sin(pi * min(1, v * .93 + .07)) ** .7 * k
            return (a * w, -.05 - (1 - a * a) * -.09 * k, .72 * v * k)
        grid('ear', 13, 16, ear, lidm, parent=er, solid=.05, sub=1)
        grid('earin', 13, 16, lambda u, v: tuple(np.array(ear(u, v, k=.78)) + [0, -.035, .05]), inner, parent=er, solid=.02, sub=1)
        # whiskers
        wv = sway
        w = curve([(.42, -1.5, .22), (.85, -1.78, .32), (1.3, -1.66, .02 + .06 * wv), (1.75, -1.5, -.12), (2.15, -1.62, .22 + .1 * wv), (2.0, -1.72, .5), (1.8, -1.66, .38)], 18)
        if st_.get('whisk', True):
         tube('whisker', [(q[0] * s, q[1], q[2]) for q in w], .05, gold, H, radii=list(np.linspace(1, .22, 18)))
    # ---------- fur ----------
    if detail > 0:
        rg = np.random.default_rng(5)
        cream = furmat('furw', '#e6cfa0', '#fffaf0')
        teal = furmat('furt', '#0e5560', '#3fb0a6')
        org = furmat('furo', '#c2501c', '#f3b04a')
        red = furmat('furr', '#7a1015', '#cf3a2a')
        furs = dict(fury=furmat('fury', '#d98a12', '#ffd866'), furw=cream, furt=teal, furo=org, furr=red, furg2=furmat('furg2', '#b8842a', '#f7dc8a'))
        ma, mb, mc = [furs[q] for q in st_.get('mane', ('furw', 'furo', 'furt'))]
        sway3 = np.array([sway * .16, 0, 0])
        # mane: three crowns round the back of the head
        for k, (rad, y, ln, mm, N, lean) in enumerate(((1.0, .22, .85, ma, 9000, .5), (1.02, .42, 1.15, mb, 15000, .75), (.98, .66, 1.35, mc, 17000, 1.0))):
            N = int(N * detail)
            a = rg.uniform(-1.25, pi + 1.25, N)
            j = rg.normal(0, .06, (N, 2))
            rr = rad + j[:, 0]
            P = np.stack([rr * np.cos(a), y + j[:, 1], .36 + rr * .86 * np.sin(a)], 1)
            D = np.stack([np.cos(a), np.full(N, lean), np.sin(a) * .9 + .1], 1)
            fur('mane%d' % k, P, D, ln * mane * (.8 + .25 * np.sin(np.clip(a, 0, pi))), mm, H, .0085, 9, tuple(np.array((0, .35, -.42)) + sway3), .07, .62, 26, 7 + k)
        # beard under the chin and along the jaw
        N = int(8000 * detail)
        t = rg.uniform(0, 1, N)
        L_ = curve([(.42, -.62, -.78), (.62, -.3, -.7), (.82, .0, -.5), (1.0, .2, -.25)], 60)
        p = L_[(t * 59).astype(int)] + rg.normal(0, .045, (N, 3))
        p[:, 0] *= rg.choice([-1, 1], N)
        D = np.stack([p[:, 0] * .8, -.25 + .6 * t, np.full(N, -1.)], 1)
        fur('goatee', rg.normal(0, 1, (int(2600 * detail), 3)) * [.09, .06, .03] + [0, -1.32, -.82], np.array([0, -.12, -1.]) + rg.normal(0, .12, (int(2600 * detail), 3)), .62,
            mb, JT, .008, 9, tuple(np.array((0, .3, .0)) + sway3), .12, .75, 40, 22)
        fur('beard', p, D, .5 + .2 * np.sin(t * pi), cream, JT, .008, 9, tuple(np.array((0, .3, -.2)) + sway3), .1, .65, 26, 21)
        # brows and cheeks
        N = int(3600 * detail)
        t = rg.uniform(.1, 1, N)
        L_ = curve(BROW, 60)
        p = L_[(t * 59).astype(int)] + rg.normal(0, .035, (N, 3)) + [0, .02, .08]
        s = rg.choice([-1, 1], N)
        D = np.stack([.55 + t * .6, .15 + .3 * t, 1.1 - .3 * t], 1)
        p[:, 0] *= s
        D[:, 0] *= s
        fur('brow', p, D, .26 + .24 * t, cream, H, .0075, 8, (0, .25, -.1), .06, .6, 22, 33)
        N = int(2600 * detail)
        th = rg.uniform(0, 1, N)
        L_ = curve([(1.0, .1, .75), (1.2, .0, .4), (1.22, .0, .05), (1.1, .1, -.2)], 40)
        p = L_[(th * 39).astype(int)] + rg.normal(0, .05, (N, 3))
        s = rg.choice([-1, 1], N)
        D = np.stack([1 + th * 0, .9 + th * 0, .3 - th * .8], 1)
        p[:, 0] *= s
        D[:, 0] *= s
        fur('cheek', p, D, .5, mc, H, .008, 8, (0, .2, -.25), .08, .65, 24, 41)
    C.update(keep)
    return H


# ---------- the body ----------
def frames(P):
    """Moving frame along points, with the back turned up."""
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    U = np.empty_like(T)
    u = np.array([0, 0, 1.])
    for i, t in enumerate(T):
        want = np.array([0, 0, 1.]) - t * t[2]
        u = u - t * (u @ t)
        u /= np.linalg.norm(u)
        w = np.linalg.norm(want)
        if w > .15:
            u = u * .8 + want / w * .2
            u -= t * (u @ t)
            u /= np.linalg.norm(u)
        U[i] = u
    return T, U, np.cross(T, U)


def body(path, r0=.8, m=700, seg=30, detail=1.0, tail=True, parent=None, sc=1.0, fins=True, style='dragon'):
    """Scaly body along a path (points from the neck to the tail)."""
    keep = dict(C)
    if 'red' in STYLE[style]:
        C['red'] = np.array(srgb(STYLE[style]['red'])[:3])
    crest = 'furt' if style == 'dragon' else 'furr'
    raw = curve(path, m)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(raw, axis=0), axis=1))]
    L = s[-1]
    q = np.linspace(0, L, m)
    P = np.stack([np.interp(q, s, raw[:, i]) for i in range(3)], 1)
    T, U, R = frames(P)
    u = q / L
    rad = r0 * (.82 + .3 * np.sin(np.clip(u * 2.2, 0, 1) * pi) * .6) * np.clip((1 - u) * 3.2, .0, 1) ** .6
    rad = np.maximum(rad, .02)
    base = mat('skin' + style, '#6d0f14' if style == 'dragon' else '#0c3436', .4, coat=.3)
    a = np.linspace(0, 2 * pi, seg, endpoint=False)
    V = P[:, None] + rad[:, None, None] * .97 * (np.cos(a)[None, :, None] * R[:, None] + np.sin(a)[None, :, None] * U[:, None])
    F = [(i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg) for i in range(m - 1) for k in range(seg)]
    add('skin', V.reshape(-1, 3).tolist(), F, base, smooth=True, parent=parent)
    # scales: a rounded shield, painted red with a gold edge
    nu, nv = 7, 6
    su = np.linspace(-1, 1, nu)
    sv = np.linspace(0, 1, nv)
    SU, SV = np.meshgrid(su, sv)
    w = np.sqrt(np.clip(1 - np.clip((SV - .35) / .65, 0, 1) ** 2.4, 0, 1))
    X = (SU * w * .56).ravel()
    Y = SV.ravel()
    Z = (.1 * (1 - SU ** 2) * (1 - .5 * SV) + .1 * SV + .02).ravel()
    edge = np.maximum(np.abs(SU).ravel() ** 6, (SV.ravel()) ** 7)
    f1 = np.array([(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)])
    vs, fs, cs = [], [], []
    size = .235 * r0
    na = 22
    pos = 0.0
    row = 0
    rg = np.random.default_rng(2)
    cnt = 0
    while pos < L * .985:
        i = min(int(pos / L * (m - 1)), m - 2)
        rr = rad[i]
        k = max(rr / r0, .12)
        ww = 2 * pi * rr / na
        ln = size * 1.75 * (.35 + .65 * k)
        ang = (np.arange(na) + .5 * (row % 2)) * 2 * pi / na + pi / 2
        back = np.sin(ang)
        A = ang[back > -.8]
        ca, sa = np.cos(A), np.sin(A)
        N_ = ca[:, None] * R[i] + sa[:, None] * U[i]
        B = -sa[:, None] * R[i] + ca[:, None] * U[i]
        O = P[i] + N_ * rr
        vv = O[:, None] + B[:, None] * (X * ww * 1.12)[None, :, None] + T[i][None, None] * (Y * ln)[None, :, None] + N_[:, None] * (Z * ln * .62)[None, :, None]
        n = len(A)
        vs.append(vv.reshape(-1, 3))
        fs.append((f1[None] + (np.arange(n) * nu * nv)[:, None, None] + cnt).reshape(-1, 4))
        tone = rg.uniform(.8, 1.12, (n, 1, 1))
        c = C['red'] * (1 - edge[:, None]) + C['gold'] * 1.05 * edge[:, None]
        c = c * (.62 + .38 * Y[:, None])
        cs.append((c[None] * tone).reshape(-1, 3))
        cnt += n * nu * nv
        pos += ln * .52
        row += 1
    vs, fs, cs = np.vstack(vs), np.vstack(fs), np.vstack(cs)
    me = bpy.data.meshes.new('scales')
    me.from_pydata(vs.tolist(), [], fs.tolist())
    me.update()
    me.polygons.foreach_set('use_smooth', np.ones(len(fs), bool))
    at = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.c_[cs, np.ones(len(cs))].astype(np.float32).ravel())
    me.materials.append(paint('scale', .3, .6, .02))
    o = bpy.data.objects.new('scales', me)
    bpy.context.collection.objects.link(o)
    if parent:
        o.parent = parent
    # belly: cream bands
    bv, bf, k0 = [], [], 0
    pos = .0
    wb = np.linspace(-1, 1, 11)
    while pos < L * .97:
        i = min(int(pos / L * (m - 1)), m - 2)
        rr = rad[i]
        ln = .26 * r0 * (.4 + .6 * rr / r0)
        ang = -pi / 2 + wb * .72
        Nn = np.cos(ang)[:, None] * R[i] + np.sin(ang)[:, None] * U[i]
        for t, h in ((0, .0), (.3, .055), (.75, .06), (1.05, .0)):
            bv.append(P[i] + T[i] * ln * t + Nn * (rr + h * r0 * (1 - wb[:, None] ** 6) + .012 * r0))
        for j in range(3):
            for q_ in range(10):
                b = k0 + j * 11 + q_
                bf.append((b, b + 11, b + 12, b + 1))
        k0 += 44
        pos += ln
    add('belly', np.vstack(bv).tolist(), bf, mat('belly', '#eac47a', .38, coat=.4), smooth=True, parent=parent)
    # the crest: gold spikes and teal fur along the back
    if fins:
        gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
        fv, ff, k0 = [], [], 0
        pos = .2 * r0
        while pos < L * .97:
            i = min(int(pos / L * (m - 1)), m - 2)
            rr = rad[i]
            h = .46 * r0 * (.3 + .7 * rr / r0)
            for yy, zz, ww in ((0, .9, .13), (.55, .95, .1), (.95, 1.5, .012), (.12, 1.35, .05)):
                pass
            prof = [(0, 0), (.55, .5), (1.02, 1.0), (.98, .5), (.86, 0)]
            pts = [P[i] + T[i] * h * y_ + U[i] * (rr * .95 + h * z_) for y_, z_ in prof]
            for sd in (-1, 1):
                fv += [p + R[i] * sd * h * (.13 * (1 - z_) + .012) for p, (y_, z_) in zip(pts, prof)]
            a_ = [k0 + j for j in range(5)]
            b_ = [k0 + 5 + j for j in range(5)]
            ff += [tuple(a_), tuple(reversed(b_))] + [(a_[j], b_[j], b_[(j + 1) % 5], a_[(j + 1) % 5]) for j in range(5)]
            k0 += 10
            pos += h * .86
        sp = add('spikes', np.array(fv).tolist(), ff, gold, parent=parent)
        bevel(sp, .012 * r0, 2)
        if detail > 0:
            N = int(24000 * detail * min(1.6, L / (12 * r0)))
            rg = np.random.default_rng(9)
            i = (rg.random(N) * (m - 6)).astype(int)
            an = rg.uniform(.2, .42, N) * rg.choice([-1, 1], N)
            Nn = np.cos(an)[:, None] * U[i] + np.sin(an)[:, None] * R[i]
            fur('crest', P[i] + Nn * rad[i][:, None] * 1.02, Nn * .9 + T[i] * .8 + R[i] * np.sign(an)[:, None] * .5, .34 * r0 * (.35 + .65 * rad[i] / r0),
                (furmat('furt', '#0e5560', '#3fb0a6') if crest == 'furt' else furmat('furr', '#7a1015', '#cf3a2a')), parent, .009 * r0, 7, (0, 0, -.15), .06, .6, 24, 11)
    if tail and detail > 0:
        N = int(5000 * detail)
        rg = np.random.default_rng(13)
        d = rg.normal(0, .38, (N, 3)) + T[-1]
        fur('tail', P[-2] + rg.normal(0, .03 * r0, (N, 3)), d, 1.35 * r0, furmat('furo', '#c2501c', '#f3b04a'), parent, .009 * r0, 9, (0, 0, .25), .1, .5, 24, 15)
    C.update(keep)
    return P, T, U, rad


def pearl(loc, r=.3, power=30):
    """The glowing pearl with little flames."""
    sphere('pearl', r, loc, mat('pearl', '#fff1cf', .15, emit='#ffd98a', estr=3.5, coat=1), seg=48)
    point((loc[0], loc[1] - r * 1.4, loc[2]), power, '#ffcf80', r)
