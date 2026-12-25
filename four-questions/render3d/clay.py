"""Shapes for the clay (signed distances in numpy) and the way from a shape to a smooth Blender mesh.  x = right on the picture, z = up, the people look to -y."""
import numpy as np, bpy
from scipy.ndimage import zoom
from skimage.measure import marching_cubes
A = lambda *v: np.array(v, float)
norm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def smin(a, b, k): 
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
smax = lambda a, b, k: -smin(-a, -b, k)
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def sph(c, r): c = A(*c); return lambda P: np.linalg.norm(P - c, axis=-1) - r
def rot(ax=0, ay=0, az=0):
    ax, ay, az = np.radians([ax, ay, az]); cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
def ell(c, r, R=None):
    c, r = A(*c), A(*r)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return np.where(k0 < 1e-3, -r.min(), k0 * (k0 - 1) / k1)
    return f
def cap(a, b, ra, rb=None):
    a, b = A(*a), A(*b); rb = ra if rb is None else rb; ba = b - a; L = ba @ ba + 1e-12
    def f(P): t = np.clip((P - a) @ ba / L, 0, 1); return np.linalg.norm(P - a - t[..., None] * ba, axis=-1) - (ra + (rb - ra) * t)
    return f
def rbox(c, h, r, R=None):
    c, h = A(*c), A(*h)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        q = np.abs(q) - h + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return f
def tor(c, R0, r, R=None, sq=1.0):
    c = A(*c)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        return np.hypot(np.hypot(q[..., 0], q[..., 1]) - R0, q[..., 2] / sq) - r
    return f
def spline(P, n=8):
    P = np.array(P, float); o = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; t = np.arange(n)[:, None] / n
        o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o + [P[-1:]])
def tube(P, r, n=6, k=.0):
    r = np.full(len(P), r) if np.isscalar(r) else np.array(r, float); q = spline(np.column_stack([np.array(P, float), r]), n); s = [cap(q[i, :3], q[i + 1, :3], q[i, 3], q[i + 1, 3]) for i in range(len(q) - 1)]
    def f(P):
        d = s[0](P)
        for g in s[1:]: d = smin(d, g(P), k)
        return d
    return f
def uni(*L):
    """uni(f0, (f1, k1), (f2, k2) …): soft sum; ('-', f, k) cuts, ('&', f, k) keeps the common part"""
    def f(P):
        d = None
        for s in L:
            if callable(s): v, k, o = s(P), 0, '+'
            elif s[0] in ('-', '&'): o, v, k = s[0], s[1](P), s[2]
            else: o, v, k = '+', s[0](P), s[1]
            d = v if d is None else smin(d, v, k) if o == '+' else smax(d, -v, k) if o == '-' else smax(d, v, k)
        return d
    return f
def local(f, o, R): o = A(*o); return lambda P: f((P - o) @ R)
def _h(i, j, k): h = (i * 374761393 ^ j * 668265263 ^ k * 1440662683) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffffff) / 4294967296
def noise(P):
    i = np.floor(P).astype(np.int64); f = P - i; u = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c) * np.where(a, u[..., 0], 1 - u[..., 0]) * np.where(b, u[..., 1], 1 - u[..., 1]) * np.where(c, u[..., 2], 1 - u[..., 2])
    return r * 2 - 1
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
mix = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]

def grid(f, lo, hi, vox):
    lo, hi = A(*lo), A(*hi); C = 4; n = np.ceil((hi - lo) / (vox * C)).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * vox * C for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(G.reshape(-1, 3)).reshape(n); m = (n - 1) * C + 1; F = zoom(D, m / n, order=1, grid_mode=False).astype(np.float32); idx = np.argwhere(np.abs(F) < vox * C * 1.7)
    for s in range(0, len(idx), 400000): q = idx[s:s + 400000]; F[q[:, 0], q[:, 1], q[:, 2]] = f(lo + q * vox)
    return F, lo
def grad(f, P, e=.0012): return np.stack([f(P + d) - f(P - d) for d in np.eye(3) * e], -1) / (2 * e)
def mesh(name, f, lo, hi, vox, mat, col=None, soft=.0012, parent=None):
    F, o = grid(f, lo, hi, vox); v, t, _, _ = marching_cubes(F, 0, allow_degenerate=False); v = o + v * vox
    for _ in range(2): g = grad(f, v, vox * .5); d = f(v); v = v - g * np.clip(d / np.maximum((g * g).sum(-1), .2), -vox, vox)[:, None]
    n = norm(grad(f, v, soft)); return raw(name, v, t[:, ::-1] if ((np.cross(v[t[:200, 1]] - v[t[:200, 0]], v[t[:200, 2]] - v[t[:200, 0]]) * n[t[:200, 0]]).sum() < 0) else t, mat, None if col is None else (col(v) if callable(col) else np.tile(col, (len(v), 1))), n)
def raw(name, v, t, mat, col=None, n=None, uv=None):
    m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); t = np.asarray(t, np.int32); m.loops.add(t.size); m.loops.foreach_set('vertex_index', t.ravel()); m.polygons.add(len(t)); m.polygons.foreach_set('loop_start', np.arange(len(t), dtype=np.int32) * t.shape[1]); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
    if col is not None: a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([col, np.ones(len(v))]).astype(np.float32).ravel())
    if n is not None: m.normals_split_custom_set_from_vertices(np.asarray(n, np.float32))
    ob = bpy.data.objects.new(name, m); ob.data.materials.append(mat); bpy.context.collection.objects.link(ob); return ob
def ball(c, r, R=None, seg=(220, 130)):
    u = np.linspace(0, 2 * np.pi, seg[0], endpoint=False); w = np.linspace(0, np.pi, seg[1]); U, W = np.meshgrid(u, w, indexing='ij'); q = np.stack([np.cos(U) * np.sin(W), np.cos(W), np.sin(U) * np.sin(W)], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(seg[0]), np.arange(seg[1] - 1), indexing='ij'); g = lambda a, b: (a % seg[0]) * seg[1] + b; t = np.stack([g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)], -1).reshape(-1, 4)
    n = norm(q / A(*r)); p = q * A(*r)
    if R is not None: p = p @ R.T; n = n @ R.T
    return p + A(*c), t, n, q
