"""Clay and fur for the busy house: shapes are distance functions, every hair is combed by hand (numpy), Blender only lights and photographs them."""
import bpy, math, numpy as np, os, sys
from mathutils import Matrix, Vector, Euler
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
RNG = np.random.default_rng(7)
V = lambda *a: np.array(a, dtype=np.float32)
def rgb(h):
    if not isinstance(h, str): return np.array(h, dtype=np.float32)
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * (t[:, None] if getattr(t, 'ndim', 0) == 1 and np.ndim(a) else t)
def smin(a, b, k): 
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
# ---------- shapes ----------
def rotm(r): return np.array(Euler([math.radians(v) for v in r]).to_matrix(), dtype=np.float32)
def ell(c, r, rot=None):
    c, r = V(*c), V(*r); M = rotm(rot) if rot else None
    def f(P):
        Q = P - c; Q = Q @ M if M is not None else Q; k0 = np.linalg.norm(Q / r, axis=1); k1 = np.linalg.norm(Q / (r * r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f
def sph(c, r): return ell(c, (r, r, r))
def cap(a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; d = b - a; dd = max(1e-9, float(d @ d))
    def f(P): t = np.clip((P - a) @ d / dd, 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
    return f
def chain(pts, rs, k=.02):
    F = [cap(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)]
    def f(P):
        d = F[0](P)
        for g in F[1:]: d = smin(d, g(P), k)
        return d
    return f
def spline(pts, n=6):
    p = [V(*q) for q in pts]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; o = []
    for i in range(1, len(p) - 2):
        for j in range(n):
            t = j / n; o.append(.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    o.append(p[-2]); return o
def tube(pts, r, n=5, k=.01):
    q = spline(pts, n) if len(pts) > 2 else [V(*a) for a in pts]; m = len(q); rs = [float(np.interp(i / (m - 1) * (len(r) - 1), range(len(r)), r)) for i in range(m)] if hasattr(r, '__len__') else [r] * m; return chain(q, rs, k)
def box(c, h, r=.01, rot=None):
    c, h = V(*c), V(*h); M = rotm(rot) if rot else None
    def f(P):
        Q = P - c; Q = Q @ M if M is not None else Q; q = np.abs(Q) - (h - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def cyl(c, r, h, e=.008, r2=None, ax=2):
    c = V(*c); r2 = r if r2 is None else r2; o = [i for i in range(3) if i != ax]
    def f(P):
        Q = P - c; z = Q[:, ax]; t = np.clip(z / (2 * h) + .5, 0, 1); d = np.stack([np.hypot(Q[:, o[0]], Q[:, o[1]]) - (r + (r2 - r) * t) + e, np.abs(z) - h + e], 1); return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - e
    return f
def tor(c, R, r, ax=2, sq=1):
    c = V(*c); o = [i for i in range(3) if i != ax]
    def f(P): Q = P - c; return np.hypot(np.hypot(Q[:, o[0]], Q[:, o[1]]) - R, Q[:, ax] / sq) - r
    return f
def uni(*F, k=0):
    def f(P):
        d = F[0](P)
        for g in F[1:]: d = smin(d, g(P), k)
        return d
    return f
def cut(a, b, k=0): return lambda P: smax(a(P), -b(P), k)
def both(a, b, k=0): return lambda P: smax(a(P), b(P), k)
def shell(f, t): return lambda P: np.abs(f(P)) - t
def grow(f, g): return lambda P: f(P) - (g(P) if callable(g) else g)
def mir(f): return lambda P: f(np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1))
def half(ax, v, s=1): return lambda P: s * (P[:, ax] - v)      # keeps the side below v (s = 1)
def hashn(I): x = np.sin(I @ np.array([127.1, 311.7, 74.7])) * 43758.5453; return x - np.floor(x)
def noise(P, f=1., o=0.):
    P = P * f + o; I = np.floor(P); F = P - I; F = F * F * (3 - 2 * F); r = 0
    for i in range(8): c = np.array([i & 1, i >> 1 & 1, i >> 2 & 1]); w = np.prod(np.where(c, F, 1 - F), 1); r = r + w * hashn(I + c)
    return r * 2 - 1
def bbox(f, lo=-1.6, hi=1.6):
    for h in (.08, .03):
        ax = [np.arange(a, b + h, h) for a, b in zip(np.broadcast_to(lo, 3), np.broadcast_to(hi, 3))]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); m = f(G) < h * 1.2
        if not m.any(): raise ValueError('empty shape')
        lo, hi = G[m].min(0) - h, G[m].max(0) + h
    return lo, hi
def mesh_of(f, h=.008, lo=-1.6, hi=1.6):
    lo, hi = bbox(f, lo, hi); ax = [np.arange(a - 2 * h, b + 2 * h, h, dtype=np.float32) for a, b in zip(lo, hi)]; s = [len(a) for a in ax]; D = np.empty(s, np.float32); st = max(1, int(4e5 // (s[1] * s[2])))
    for i in range(0, s[0], st): X = np.stack(np.meshgrid(ax[0][i:i + st], ax[1], ax[2], indexing='ij'), -1).reshape(-1, 3); D[i:i + st] = f(X).reshape(-1, s[1], s[2])
    v, t, _, _ = marching_cubes(D, 0); v = v * h + np.array([a[0] for a in ax]); return v.astype(np.float32), t.copy()
def grad(f, P, e=.002): return unit(np.stack([f(P + e * V(*(i == k for i in range(3)))) - f(P - e * V(*(i == k for i in range(3)))) for k in range(3)], 1))
def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
# ---------- materials ----------
MATS = {}
def mat(name, build):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; build(m, nt, p); MATS[name] = m; return m
def setp(p, **k):
    for n, v in k.items(): p.inputs[n.replace('_', ' ')].default_value = v
def node(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items(): setattr(n, a, v)
    return n
def attr(nt, name='col'): return node(nt, 'ShaderNodeAttribute', attribute_name=name)
def bumpy(nt, p, scale, strength, detail=2, kind='noise', dist=.004):
    tc = node(nt, 'ShaderNodeTexCoord'); t = node(nt, 'ShaderNodeTexNoise' if kind == 'noise' else 'ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = scale
    if kind == 'noise': t.inputs['Detail'].default_value = detail
    nt.links.new(tc.outputs['Object'], t.inputs['Vector']); b = node(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; nt.links.new(t.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal']); return t
def M(kind):
    def B(m, nt, p):
        a = attr(nt); nt.links.new(a.outputs['Color'], p.inputs['Base Color']); q = kind.split(':')
        if q[0] == 'skin': setp(p, Roughness=.62, Subsurface_Weight=.25, Subsurface_Scale=.03, Sheen_Weight=.35); p.inputs['Subsurface Radius'].default_value = (1, .45, .3)
        elif q[0] == 'fur': setp(p, Roughness=.55, Sheen_Weight=.25, Specular_IOR_Level=.25)
        elif q[0] == 'cloth': setp(p, Roughness=.85, Sheen_Weight=.5, Sheen_Roughness=.4, Specular_IOR_Level=.2); weave(nt, p, 'weave', 95, .55)
        elif q[0] == 'knit': setp(p, Roughness=.9, Sheen_Weight=.7, Sheen_Roughness=.45, Specular_IOR_Level=.15); weave(nt, p, 'knit', float(q[1]) if len(q) > 1 else 26, 1.0, .010)
        elif q[0] == 'felt': setp(p, Roughness=.95, Sheen_Weight=.7, Specular_IOR_Level=.1); bumpy(nt, p, 90, .35)
        elif q[0] == 'gloss': setp(p, Roughness=.12, Coat_Weight=.6, Coat_Roughness=.04)
        elif q[0] == 'clay': setp(p, Roughness=.45, Coat_Weight=.15, Subsurface_Weight=.1, Subsurface_Scale=.02)
        elif q[0] == 'ceramic': setp(p, Roughness=.16, Coat_Weight=.8, Coat_Roughness=.03, Subsurface_Weight=.08, Subsurface_Scale=.02)
        elif q[0] == 'matte': setp(p, Roughness=.8, Specular_IOR_Level=.25); bumpy(nt, p, 40, .12)
        elif q[0] == 'wood': setp(p, Roughness=.42, Coat_Weight=.15); bumpy(nt, p, 60, .08)
        elif q[0] == 'metal': setp(p, Metallic=1., Roughness=.24)
        elif q[0] == 'brass': setp(p, Metallic=1., Roughness=.20)
        elif q[0] == 'food': setp(p, Roughness=.5, Subsurface_Weight=.35, Subsurface_Scale=.03); bumpy(nt, p, 45, .3)
        elif q[0] == 'leaf': setp(p, Roughness=.5, Subsurface_Weight=.2, Subsurface_Scale=.02)
        elif q[0] == 'jelly': setp(p, Roughness=.08, Transmission_Weight=.35, Subsurface_Weight=.5, Subsurface_Scale=.05, Coat_Weight=.5)
        elif q[0] == 'glow': nt.links.new(a.outputs['Color'], p.inputs['Emission Color']); setp(p, Emission_Strength=float(q[1]), Roughness=.5)
        elif q[0] == 'steam': setp(p, Roughness=1.); nt.links.new(a.outputs['Color'], p.inputs['Emission Color']); setp(p, Emission_Strength=.5); lw = node(nt, 'ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .5; ma = node(nt, 'ShaderNodeMath', operation='SUBTRACT'); ma.inputs[0].default_value = 1; nt.links.new(lw.outputs['Facing'], ma.inputs[1]); pw = node(nt, 'ShaderNodeMath', operation='POWER'); pw.inputs[1].default_value = 2.4; nt.links.new(ma.outputs[0], pw.inputs[0]); mu = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); mu.inputs[1].default_value = float(q[1]); nt.links.new(pw.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], p.inputs['Alpha'])
        elif q[0] == 'glass': setp(p, Roughness=.03, Transmission_Weight=1., IOR=1.25)
    return mat(kind, B)
_IMG = {}
def tile_img(kind):
    if kind in _IMG: return _IMG[kind]
    n = 128; y, x = np.mgrid[0:n, 0:n] / n
    if kind == 'knit':   # one V stitch
        u = np.abs(x - .5) * 2; s = (y * 1.0 + u * .55) % 1; h = np.sqrt(np.clip(1 - ((u - .5) / .52) ** 2, 0, 1)) * (.55 + .45 * np.sin(s * np.pi)) + .05 * np.sin((x * 3 + y * 9) * 6.28)
    else:
        a = np.sin(x * np.pi * 2) ** 2; b = np.sin(y * np.pi * 2) ** 2; c = ((x * 2).astype(int) + (y * 2).astype(int)) % 2; h = np.where(c, a * (.6 + .4 * b), b * (.6 + .4 * a))
    im = bpy.data.images.new(kind, n, n, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; px = np.ones((n, n, 4), np.float32); px[..., :3] = h[..., None]; im.pixels.foreach_set(px.ravel()); im.update(); _IMG[kind] = im; return im
def weave(nt, p, kind, scale, strength, dist=.003):
    u = attr(nt, 'uvw'); mp = node(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale * (.8 if kind == 'knit' else 1), 1); t = node(nt, 'ShaderNodeTexImage', image=tile_img(kind)); b = node(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    nt.links.new(u.outputs['Vector'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], t.inputs['Vector']); nt.links.new(t.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
    if kind == 'knit':   # the valleys between the stitches are darker
        a = [n for n in nt.nodes if n.type == 'ATTRIBUTE' and n.attribute_name == 'col'][0]; mx = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = .55; nt.links.new(a.outputs['Color'], mx.inputs[6]); nt.links.new(t.outputs[0], mx.inputs[7]); g = node(nt, 'ShaderNodeBrightContrast'); g.inputs['Bright'].default_value = .02; nt.links.new(mx.outputs[2], g.inputs[0]); nt.links.new(g.outputs[0], p.inputs['Base Color'])
# ---------- objects ----------
SC = bpy.context.scene
TAG = {'act': False}
def act(on=True): TAG['act'] = on     # what comes now is seen as a shadow on the blind
def colours(col, P): 
    c = col(P) if callable(col) else rgb(col); c = np.asarray(c, np.float32); return np.broadcast_to(c, (len(P), 3))
def cyl_uv(P): a = np.arctan2(P[:, 0], -P[:, 1]); return np.stack([a * .16, P[:, 2], 0 * a], 1)
def add_mesh(name, v, t, n, c, material, uv=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(t) * 3); me.loops.foreach_set('vertex_index', t.ravel().astype(np.int32)); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, len(t) * 3, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
    a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel()); u = me.attributes.new('uvw', 'FLOAT_VECTOR', 'POINT'); u.data.foreach_set('vector', (cyl_uv(v) if uv is None else uv(v)).astype(np.float32).ravel())
    if n is not None: me.normals_split_custom_set_from_vertices(n)
    me.materials.append(material); o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); return o
class Fur:
    """len / lift / comb / dens: numbers or functions of the place on the skin"""
    def __init__(s, n=26000, len=.035, lift=.45, comb=None, dens=None, r=.0016, clump=.45, wild=.16, tip=.25, root=.78, curl=0, k=5): s.__dict__.update(locals())
def hairs(name, f, v, t, col, F):
    A, B, C = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; w = np.linalg.norm(np.cross(B - A, C - A), axis=1); mid = (A + B + C) / 3
    if F.dens is not None: w = w * np.clip(F.dens(mid), 0, 1)
    i = RNG.choice(len(t), F.n, p=w / w.sum()); a, b = RNG.random(F.n), RNG.random(F.n); s = a + b > 1; a[s], b[s] = 1 - a[s], 1 - b[s]; P = (A[i] + (B[i] - A[i]) * a[:, None] + (C[i] - A[i]) * b[:, None]).astype(np.float32); N = grad(f, P)
    comb = F.comb(P) if callable(F.comb) else np.broadcast_to(V(*(F.comb or (0, .25, -1))), P.shape); T = unit(comb - (comb * N).sum(1, keepdims=True) * N); L = (F.len(P) if callable(F.len) else np.full(F.n, F.len)) * (.72 + .5 * RNG.random(F.n)); lift = F.lift(P)[:, None] if callable(F.lift) else F.lift
    d = unit(N * lift + T * (1 - lift) + RNG.normal(0, F.wild, P.shape)); m = max(8, F.n // 26); ci = RNG.choice(F.n, m, replace=False); _, j = cKDTree(P[ci]).query(P); j = ci[j]; tip = P + (d * .8 + T * .35 - N * .06) * L[:, None]; tip = tip + (tip[j] + (P - P[j]) * .25 - tip) * F.clump * RNG.random((F.n, 1)) ** .5
    k = F.k; X = np.empty((F.n, k, 3), np.float32); base = P - N * .003; ctrl = P + d * L[:, None] * .5 + N * L[:, None] * .08
    for q in range(k): u = q / (k - 1); X[:, q] = (1 - u) ** 2 * base + 2 * u * (1 - u) * ctrl + u * u * tip
    if F.curl:
        ph = RNG.random(F.n) * 6.28; S = np.cross(N, T)
        for q in range(1, k): u = q / (k - 1); X[:, q] += F.curl * L[:, None] * u * (np.sin(ph + u * 7)[:, None] * S + np.cos(ph + u * 7)[:, None] * T)
    c = colours(col, P) * (.86 + .28 * RNG.random((F.n, 1))); R = np.outer(np.full(F.n, F.r), np.linspace(1, .25, k)) * (.8 + .4 * RNG.random((F.n, 1)))
    cu = bpy.data.hair_curves.new(name); cu.add_curves([k] * F.n); cu.attributes['position'].data.foreach_set('vector', X.ravel()); ra = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', R.astype(np.float32).ravel())
    shade = np.linspace(F.root, 1 + F.tip, k)[None, :, None]; ca = cu.attributes.new('col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([np.clip(c[:, None] * shade, 0, 1), np.ones((F.n, k, 1))], 2).astype(np.float32).ravel()); cu.materials.append(M('fur')); o = bpy.data.objects.new(name, cu); SC.collection.objects.link(o); return o
class Node:
    ALL = []
    def __init__(s, parent=None, p=(0, 0, 0), r=(0, 0, 0), sc=1.): s.parent, s.p, s.r, s.s, s.obs = parent, tuple(p), tuple(r), sc, []; s.M = None; Node.ALL.append(s)
    def local(s):
        S = Matrix.Diagonal((*(s.s if hasattr(s.s, '__len__') else (s.s,) * 3), 1)); return (Matrix.Translation(s.p) @ (s.M if s.M is not None else Euler([math.radians(a) for a in s.r]).to_matrix().to_4x4()) @ S)
    def world(s): return (s.parent.world() @ s.local()) if s.parent else s.local()
    def add(s, f, col, m='clay', h=.008, fur=None, uv=None, name='p', nrm=True, lo=-1.6, hi=1.6):
        v, t = mesh_of(f, h, lo, hi); n = grad(f, v) if nrm else None; o = add_mesh(name, v, t, n, colours(col, v) * (.55 if fur else 1), M(m), uv); s.obs.append(o); o['act'] = TAG['act']
        if fur: q = hairs(name + '_fur', f, v, t, col, fur); q['act'] = TAG['act']; s.obs.append(q)
        return s
    def place(s):
        W = s.world()
        for o in s.obs: o.matrix_world = W
    def show(s, on):
        for o in s.obs: o.hide_render = not on
def place_all():
    for n in Node.ALL: n.place()
def ik(node_u, node_f, S, H, lu, lf, hint):
    """shoulder S, hand H (in the space of the parent): sets the two bones; a bone looks down its own -z"""
    S, H, hint = Vector(S), Vector(H), Vector(hint); d = H - S; L = min(d.length, (lu + lf) * .999); d.normalize(); a = (lu * lu - lf * lf + L * L) / (2 * L); hh = math.sqrt(max(0, lu * lu - a * a)); u = (hint - d * hint.dot(d)).normalized(); E = S + d * a + u * hh; H = S + d * L
    def look(A, B): z = (A - B).normalized(); x = u.cross(z); x = x.normalized() if x.length > 1e-5 else Vector((1, 0, 0)); y = z.cross(x); return Matrix((x, y, z)).transposed().to_4x4()
    node_u.p = tuple(S); node_u.M = look(S, E); node_f.p = tuple(E); node_f.M = look(E, H); return E
# ---------- camera, light, picture ----------
W, H, D0, D1 = 2.1, 1.575, -.55, 1.0     # a room: width, height, front, back
def camera(z=1.12, dist=4.6, w=W, cz=H / 2, cx=0, ap=None, ratio=.75):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); SC.collection.objects.link(o); o.location = (cx, D0 - dist, z); o.rotation_euler = (math.pi / 2, 0, 0); c.sensor_width = 36; c.lens = 36 * dist / w; c.shift_y = (cz - z) / w; SC.camera = o
    if ap: c.dof.use_dof = True; c.dof.focus_distance = dist + .45; c.dof.aperture_fstop = ap
    return o
def area(p, look, size, power, col=(1, 1, 1), shape='DISK'):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = shape; l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new('a', l); SC.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(look) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
def point(p, r, power, col=(1, .8, .55)):
    l = bpy.data.lights.new('p', 'POINT'); l.shadow_soft_size = r; l.energy = power; l.color = col; o = bpy.data.objects.new('p', l); SC.collection.objects.link(o); o.location = p; return o
def world(col, s=1.):
    w = SC.world or bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*rgb(col), 1); b.inputs[1].default_value = s
def setup(w=960, h=720, spp=48, thr=.04, exposure=0):
    r = SC.render; r.engine = 'CYCLES'; c = SC.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = thr; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 4; c.transparent_max_bounces = 4; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.blur_glossy = 1
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.use_persistent_data = True; SC.cycles_curves.shape = 'RIBBONS'; SC.cycles_curves.subdivisions = 2; SC.view_settings.view_transform = 'Khronos PBR Neutral'; SC.view_settings.exposure = exposure; r.image_settings.file_format = 'PNG'; r.film_transparent = False
def shoot(path): SC.render.filepath = path; bpy.ops.render.render(write_still=True)
def clean():
    act(False)
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.hair_curves, bpy.data.lights, bpy.data.cameras):
        for x in list(c): c.remove(x)
    Node.ALL.clear()
