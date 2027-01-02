"""Small geometry kit: every part is (V, Q, T, UVq, UVt) collected in a Geo and written out as one smooth mesh."""
import math
import numpy as np
import bpy
from mathutils import Matrix, Vector, Euler
from scipy.interpolate import CubicSpline
from scipy.ndimage import map_coordinates

TAU = math.tau


def rot(rx=0, ry=0, rz=0):
    return np.array(Euler((rx, ry, rz)).to_matrix())


# ------------------------------------------------------------------ smooth noise in space
_LAT = {}


def snoise(P, freq=1.0, seed=0):
    """value noise -1..1 at points P (n,2|3)"""
    P = np.asarray(P, float) * freq
    d = P.shape[-1]
    key = (seed, d)
    if key not in _LAT:
        _LAT[key] = np.random.default_rng(seed + 991).uniform(-1, 1, (24,) * d)
    return map_coordinates(_LAT[key], np.moveaxis(P, -1, 0).reshape(d, -1), order=3, mode='grid-wrap').reshape(P.shape[:-1]) * 1.6


def fbm(P, freq=1.0, seed=0, oct=3):
    s = 0; a = 1; t = 0
    for i in range(oct):
        s = s + a * snoise(P, freq * 2 ** i, seed + i * 7); t += a; a *= 0.5
    return s / t


# ------------------------------------------------------------------ parts
class Part:
    """V (n,3); F list of (array k-gon idx, array per-corner uv)"""
    def __init__(s, V, F):
        s.V = np.asarray(V, float); s.F = F

    def tf(s, loc=(0, 0, 0), r=(0, 0, 0), sc=1.0):
        s.V = (s.V * np.asarray(sc, float)) @ rot(*r).T + np.asarray(loc, float)
        if np.prod(np.broadcast_to(np.asarray(sc, float), 3)) < 0:
            s.F = [(f[:, ::-1], u[:, ::-1]) for f, u in s.F]
        return s

    def mat(s, M):
        M = np.array(M); s.V = s.V @ M[:3, :3].T + M[:3, 3]; return s

    def copy(s):
        return Part(s.V.copy(), [(f.copy(), u.copy()) for f, u in s.F])

    def uv(s, off=(0, 0), sc=1.0, swap=False):
        s.F = [(f, (u[..., ::-1] if swap else u) * np.asarray(sc) + np.asarray(off)) for f, u in s.F]; return s

    def warp(s, fn):
        s.V = fn(s.V); return s


def join(parts):
    V = []; F = []; n = 0
    for p in parts:
        V.append(p.V); F += [(f + n, u) for f, u in p.F]; n += len(p.V)
    return Part(np.concatenate(V), F)


def normals(p):
    """area weighted vertex normals"""
    N = np.zeros_like(p.V)
    for f, _ in p.F:
        a, b, c = p.V[f[:, 0]], p.V[f[:, 1]], p.V[f[:, 2]]
        n = np.cross(b - a, c - a)
        if f.shape[1] == 4:
            d = p.V[f[:, 3]]; n = np.cross(c - a, d - b)
        for k in range(f.shape[1]):
            np.add.at(N, f[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def _axis(h, r, seg, mid):
    a = np.tan(np.linspace(0, math.pi / 4, seg + 1))[:-1]      # 0..1 from the flat part to the corner line
    edge = (h - r) + r * np.concatenate([a, [1.0]])
    inner = np.linspace(-(h - r), h - r, mid + 1)
    return np.concatenate([-edge[::-1][:-1], inner, edge[1:]]) if h - r > 1e-6 else np.concatenate([-edge[::-1], edge[1:]])


def rbox(sx, sy, sz, r=0.01, seg=2, mid=(1, 1, 1), grain=None, off=None):
    """rounded box, centred; uv in metres, u along `grain` axis (default: longest)"""
    h = np.array([sx, sy, sz]) / 2
    r = min(r, h.min() * 0.999)
    ax = [_axis(h[i], r, seg, mid[i]) for i in range(3)]
    g = int(np.argmax(h)) if grain is None else 'xyz'.index(grain)
    V = []; F = []; n = 0
    off = np.random.default_rng(int(abs(sx * 7919 + sy * 104729 + sz * 1299709) * 1000) % 2 ** 31).uniform(0, 3, 2) if off is None else np.asarray(off)
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        B, Cc = np.meshgrid(ax[b], ax[c], indexing='ij')
        nb, nc = B.shape
        for sgn in (-1, 1):
            P = np.zeros((nb, nc, 3)); P[..., a] = sgn * h[a]; P[..., b] = B; P[..., c] = Cc
            core = np.clip(P, -(h - r), h - r); d = P - core
            P2 = core + d / (np.linalg.norm(d, axis=-1, keepdims=True) + 1e-12) * r
            idx = np.arange(nb * nc).reshape(nb, nc) + n
            q = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4)
            if g == b: uv = np.stack([P[..., b], P[..., c]], -1)
            elif g == c: uv = np.stack([P[..., c], P[..., b]], -1)
            else: uv = np.stack([P[..., b], P[..., c]], -1)
            uv = (uv + off + a * 0.37).reshape(-1, 2)
            u = uv[q - n]
            if sgn < 0: q = q[:, ::-1]; u = u[:, ::-1]
            V.append(P2.reshape(-1, 3)); F.append((q, u)); n += nb * nc
    return weld(Part(np.concatenate(V), F))


def weld(p, tol=1e-6):
    k = np.round(p.V / tol).astype(np.int64)
    _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    return Part(p.V[first], [(inv[f], u) for f, u in p.F])


def spline(pts, n, closed=False):
    """smooth curve through points, n samples by chord length"""
    pts = np.asarray(pts, float)
    if closed: pts = np.vstack([pts, pts[:1]])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1) ** 0.5 + 1e-9)])
    cs = CubicSpline(d, pts, bc_type='periodic' if closed else 'natural')
    t = np.linspace(0, d[-1], n + 1)[:-1] if closed else np.linspace(0, d[-1], n)
    return cs(t)


def lathe(prof, n=48, smooth=0, ang=TAU, uvscale=1.0):
    """profile [(r,z)...] from bottom to top, turned round Z; smooth=k resamples through a spline"""
    prof = np.asarray(prof, float)
    if smooth: prof = spline(prof, smooth); prof[:, 0] = np.maximum(prof[:, 0], 0)
    m = len(prof); full = abs(ang - TAU) < 1e-6
    th = np.linspace(0, ang, n + 1)
    nn = n if full else n + 1
    R, Th = np.meshgrid(prof[:, 0], th[:nn], indexing='ij'); Z = np.repeat(prof[:, 1:2], nn, 1)
    V = np.stack([R * np.cos(Th), R * np.sin(Th), Z], -1).reshape(-1, 3)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); Rm = prof[:, 0].max()
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij'); i = i.ravel(); j = j.ravel(); j2 = (j + 1) % nn if full else j + 1
    q = np.stack([i * nn + j, i * nn + j2, (i + 1) * nn + j2, (i + 1) * nn + j], -1)
    uu = lambda jj: th[jj] * Rm * uvscale
    u = np.stack([np.stack([uu(j), L[i]], -1), np.stack([uu(j + 1), L[i]], -1), np.stack([uu(j + 1), L[i + 1]], -1), np.stack([uu(j), L[i + 1]], -1)], 1)
    return clean(Part(V, [(q, u)]))


def clean(p):
    """weld, turn quads with a doubled corner into triangles, drop zero faces"""
    p = weld(p, 1e-7); F = []
    for f, u in p.F:
        if f.shape[1] == 4:
            same = f == np.roll(f, -1, 1)
            ok = ~same.any(1); F.append((f[ok], u[ok]))
            one = same.sum(1) == 1
            if one.any():
                ff = f[one]; uu = u[one]; k = same[one].argmax(1)
                keep = np.array([[c for c in range(4) if c != kk] for kk in k])
                r = np.arange(len(ff))[:, None]
                F.append((ff[r, keep], uu[r, keep]))
        else:
            F.append((f, u))
    return Part(p.V, [(f, u) for f, u in F if len(f)])


def grid(P, closed_u=False, closed_v=False, uv=None, flip=False):
    """surface from a grid of points (nu,nv,3)"""
    nu, nv = P.shape[:2]
    if uv is None:
        du = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1); dv = np.linalg.norm(np.diff(P, axis=1), axis=2).mean(0)
        U = np.concatenate([[0], np.cumsum(du)]); W = np.concatenate([[0], np.cumsum(dv)])
        if closed_u: U = np.append(U, U[-1] + np.linalg.norm(P[0] - P[-1], axis=1).mean())
        if closed_v: W = np.append(W, W[-1] + np.linalg.norm(P[:, 0] - P[:, -1], axis=1).mean())
        uv = np.stack(np.meshgrid(U, W, indexing='ij'), -1)
    iu = np.arange(nu if closed_u else nu - 1); iv = np.arange(nv if closed_v else nv - 1)
    i, j = [a.ravel() for a in np.meshgrid(iu, iv, indexing='ij')]
    i2 = (i + 1) % nu; j2 = (j + 1) % nv
    q = np.stack([i * nv + j, i2 * nv + j, i2 * nv + j2, i * nv + j2], -1)
    ui = np.minimum(i + 1, uv.shape[0] - 1); uj = np.minimum(j + 1, uv.shape[1] - 1)
    u = np.stack([uv[i, j], uv[ui, j], uv[ui, uj], uv[i, uj]], 1)
    if flip: q = q[:, ::-1]; u = u[:, ::-1]
    return Part(P.reshape(-1, 3), [(q, u)])


def sheet(P, t=0.002, uv=None, round_edge=True):
    """a curved sheet with real thickness and a rounded rim"""
    nu, nv = P.shape[:2]
    top = grid(P, uv=uv); N = normals(top).reshape(nu, nv, 3)
    A = P + N * t / 2; B = P - N * t / 2
    a = grid(A, uv=uv); b = grid(B, uv=uv, flip=True)
    ring = np.concatenate([np.arange(nu) * nv, (nu - 1) * nv + np.arange(1, nv), np.arange(nu - 2, -1, -1) * nv + nv - 1, np.arange(nv - 2, 0, -1)])
    n = nu * nv; m = len(ring); r2 = np.roll(ring, -1)
    UV = a.F[0][1]
    uvg = np.zeros((n, 2)); uvg[a.F[0][0].ravel()] = UV.reshape(-1, 2)
    if round_edge:
        c = P.reshape(-1, 3)[ring]; cen = P.reshape(-1, 3).mean(0)
        tan = np.roll(c, -1, 0) - np.roll(c, 1, 0); out = np.cross(tan, N.reshape(-1, 3)[ring]); out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-12
        mid = c + out * t * 0.5
        V = np.concatenate([a.V, b.V, mid]); im = 2 * n + np.arange(m); im2 = np.roll(im, -1)
        q1 = np.stack([ring, im, im2, r2], -1); q2 = np.stack([im, ring + n, r2 + n, im2], -1)
        uq = np.stack([uvg[ring], uvg[ring], uvg[r2], uvg[r2]], 1)
        return Part(V, [a.F[0], (b.F[0][0] + n, b.F[0][1]), (q1, uq), (q2, uq)])
    q = np.stack([ring, ring + n, r2 + n, r2], -1)
    return Part(np.concatenate([a.V, b.V]), [a.F[0], (b.F[0][0] + n, b.F[0][1]), (q, np.stack([uvg[ring], uvg[ring], uvg[r2], uvg[r2]], 1))])


def frames(P, up=None, closed=False):
    """parallel transport frames along a path"""
    P = np.asarray(P, float)
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    if up is None: up = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0])
    N = np.zeros_like(P); n = np.asarray(up, float) - T[0] * np.dot(up, T[0]); N[0] = n / np.linalg.norm(n)
    for i in range(1, len(P)):
        v = N[i - 1] - T[i] * np.dot(N[i - 1], T[i]); N[i] = v / (np.linalg.norm(v) + 1e-12)
    if closed:
        # spread the twist
        v = N[-1] - T[0] * np.dot(N[-1], T[0]); v /= np.linalg.norm(v) + 1e-12
        a = math.atan2(np.dot(np.cross(v, N[0]), T[0]), np.dot(v, N[0]))
        B = np.cross(T, N); k = np.linspace(0, a, len(P), endpoint=False)[:, None]
        N = N * np.cos(k) + B * np.sin(k)
    return T, N, np.cross(T, N)


def sweep(path, rad=0.01, n=8, closed=False, caps=True, sec=None, up=None, twist=None):
    """tube along a path; rad scalar or per point; sec = cross-section (k,2) instead of a circle"""
    P = np.asarray(path, float); m = len(P)
    T, N, B = frames(P, up, closed)
    if twist is not None:
        k = np.asarray(twist)[:, None]; N, B = N * np.cos(k) + B * np.sin(k), B * np.cos(k) - N * np.sin(k)
    R = np.broadcast_to(np.asarray(rad, float), (m,)) if np.ndim(rad) < 2 else None
    if sec is None:
        a = np.linspace(0, TAU, n, endpoint=False); sec = np.stack([np.cos(a), np.sin(a)], -1)
    sec = np.asarray(sec, float); k = len(sec)
    G = P[:, None] + (R[:, None, None] * (sec[None, :, 0:1] * N[:, None] + sec[None, :, 1:2] * B[:, None]))
    g = grid(G, closed_u=closed, closed_v=True, flip=True)
    if caps and not closed:
        parts = [g]
        for e, s in ((0, -1), (m - 1, 1)):
            rr = R[e] * float(np.linalg.norm(sec, axis=1).min()); c = P[e]; rings = []
            for f in (0.5, 0.85):
                rings.append(c + T[e] * s * rr * 0.45 * math.sin(f * math.pi / 2) + (G[e] - c) * math.cos(f * math.pi / 2))
            tip = np.repeat((c + T[e] * s * rr * 0.47)[None], k, 0)
            C = np.stack([G[e]] + rings + [tip]); parts.append(grid(C, closed_v=True, flip=(s > 0)))
        g = clean(join(parts))
    return g


def prism(outline, h, r=0.002, seg=2, dome=0.0):
    """flat shape cut from thick paper/card: closed outline (n,2), height h with rounded edges; cap by fan from centre rings"""
    O = np.asarray(outline, float)
    if np.sum(O[:, 0] * np.roll(O[:, 1], -1) - np.roll(O[:, 0], -1) * O[:, 1]) < 0: O = O[::-1]
    T = np.roll(O, -1, 0) - np.roll(O, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    N = np.stack([T[:, 1], -T[:, 0]], -1)
    c = O.mean(0); rings = []
    for k in (0.0, 0.5):
        rings.append((c + (O - N * r - c) * k, -h / 2 - dome * (1 - k) * 0))
    for i in range(seg + 1):
        a = math.pi / 2 * i / seg; rings.append((O - N * r * (1 - math.sin(a)), -h / 2 + r * (1 - math.cos(a))))
    for i in range(seg + 1):
        a = math.pi / 2 * i / seg; rings.append((O - N * r * (1 - math.cos(a)), h / 2 - r * (1 - math.sin(a))))
    for k in (0.5, 0.0):
        rings.append((c + (O - N * r - c) * k, h / 2 + dome * (1 - k)))
    G = np.stack([np.concatenate([p, np.full((len(p), 1), z)], 1) for p, z in rings])
    uv = np.concatenate([G[..., :2], G[:, :1, :2]], 1)
    p = grid(G, closed_v=True, uv=uv, flip=True); return clean(p)


def pillow(w, h, t, n=22, p=3.2, seed=0, crease=0.35):
    """a stuffed cushion lying in XY: pinched corners, soft wrinkles towards the seams; returns body, seam path"""
    u = np.sin(np.linspace(-1, 1, n) * math.pi / 2)
    U, W = np.meshgrid(u, u, indexing='ij')
    pin = 1 - 0.07 * (1 - W ** 2) * np.abs(U) ** 2; pin2 = 1 - 0.07 * (1 - U ** 2) * np.abs(W) ** 2
    X = U * w / 2 * pin; Y = W * h / 2 * pin2
    f = np.clip((1 - np.abs(U) ** p) * (1 - np.abs(W) ** p), 0, 1) ** 0.5
    P2 = np.stack([X, Y], -1)
    edge = np.clip(1 - f, 0, 1) * f
    ang = np.arctan2(W, U)
    wr = (snoise(np.stack([ang * 3, np.hypot(U, W) * .6], -1), 1.6, seed) * 0.5 + fbm(P2 / max(w, h), 5, seed + 3)) * edge * crease
    A = []
    for s in (1, -1):
        Z = s * t / 2 * f * (1 + 0.10 * fbm(P2 / max(w, h), 2.2, seed + 11 + s)) + s * t * 0.5 * wr
        A.append(grid(np.stack([X, Y, Z], -1), flip=(s < 0)))
    body = clean(join(A))
    seam = np.concatenate([np.stack([X[:, 0], Y[:, 0]], -1)[:-1], np.stack([X[-1], Y[-1]], -1)[:-1], np.stack([X[::-1, -1], Y[::-1, -1]], -1)[:-1], np.stack([X[0, ::-1], Y[0, ::-1]], -1)[:-1]])
    seam = np.concatenate([seam, np.zeros((len(seam), 1))], 1)
    return body, seam


# ------------------------------------------------------------------ writing to Blender
class Geo:
    def __init__(s): s.items = []; s.mats = []

    def add(s, part, mat):
        if mat not in s.mats: s.mats.append(mat)
        s.items.append((part, s.mats.index(mat))); return part

    def obj(s, name, parent=None, loc=(0, 0, 0), r=(0, 0, 0), sc=(1, 1, 1), smooth=True, ao=True):
        return build(name, s.items, s.mats, parent, loc, r, sc, smooth, ao)


CURRENT = {'coll': None}


def coll():
    return CURRENT['coll'] or bpy.context.scene.collection


def build(name, items, mats, parent=None, loc=(0, 0, 0), r=(0, 0, 0), sc=(1, 1, 1), smooth=True, ao=True):
    V = np.concatenate([p.V for p, _ in items]); off = 0
    loops = []; uvs = []; tot = []; mi = []
    for p, m in items:
        for f, u in p.F:
            loops.append((f + off).ravel()); uvs.append(u.reshape(-1, 2)); tot.append(np.full(len(f), f.shape[1])); mi.append(np.full(len(f), m))
        off += len(p.V)
    loops = np.concatenate(loops).astype(np.int32); uvs = np.concatenate(uvs).astype(np.float32); tot = np.concatenate(tot).astype(np.int32); mi = np.concatenate(mi).astype(np.int32)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel())
    me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops)
    me.polygons.add(len(tot)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(tot)[:-1]]).astype(np.int32))
    me.polygons.foreach_set('material_index', mi)
    me.uv_layers.new(name='UV'); me.uv_layers['UV'].uv.foreach_set('vector', uvs.ravel())
    for m in mats: me.materials.append(m)
    me.update(calc_edges=True); me.validate(clean_customdata=False)
    if smooth:
        me.shade_smooth()
        if len(me.vertices) == len(V): me.normals_split_custom_set_from_vertices(np.concatenate([normals(p) for p, _ in items]).astype(np.float32))
    o = bpy.data.objects.new(name, me); coll().objects.link(o)
    o.location = loc; o.rotation_euler = r; o.scale = sc if np.ndim(sc) else (sc,) * 3
    if parent is not None: o.parent = parent
    if ao: o['ao'] = 1
    return o


def empty(name, loc=(0, 0, 0), r=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); coll().objects.link(o); o.empty_display_size = 0.1
    o.location = loc; o.rotation_euler = r
    if parent is not None: o.parent = parent
    return o


def instance(o, name, loc=(0, 0, 0), r=(0, 0, 0), sc=1.0, parent=None):
    n = bpy.data.objects.new(name, o.data); coll().objects.link(n); n.location = loc; n.rotation_euler = r
    n.scale = sc if np.ndim(sc) else (sc,) * 3
    if parent is not None: n.parent = parent
    return n


def catenary(p0, p1, sag, n=40):
    """natural hanging line between two points"""
    p0 = np.asarray(p0, float); p1 = np.asarray(p1, float); t = np.linspace(0, 1, n)[:, None]
    a = 2.2
    c = (np.cosh(a * (2 * t - 1)) - np.cosh(a)) / (np.cosh(a) - 1)
    P = p0 + (p1 - p0) * t; P[:, 2:3] += c * sag
    return P


def resample(P, n):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, d[-1], n)
    return np.stack([np.interp(t, d, P[:, k]) for k in range(P.shape[1])], -1)


def strip(p0, p1, prof, out, up=(0, 0, 1)):
    """straight moulding: profile [(out, up)...] carried from p0 to p1"""
    p0 = np.asarray(p0, float); p1 = np.asarray(p1, float); out = np.asarray(out, float); up = np.asarray(up, float); prof = np.asarray(prof, float)
    L = prof[:, 0:1] * out + prof[:, 1:2] * up; G = np.stack([p0 + L, p1 + L])
    n = np.cross(p1 - p0, L[-1] - L[0]); return grid(G, flip=bool(np.dot(n, out) < 0))


def frame(w, h, prof):
    """mitred picture frame / panel moulding in XY, profile [(inset, height)...]; four separate sides"""
    P = []
    for k in range(4):
        W, H = (w, h) if k % 2 == 0 else (h, w); G = []
        for d, z in prof: G.append([(-(W / 2 - d), -(H / 2 - d), z), ((W / 2 - d), -(H / 2 - d), z)])
        g = grid(np.array(G, float).transpose(1, 0, 2)); P.append(g.tf(r=(0, 0, k * math.pi / 2)))
    return join(P)


def plane(w, h, uv01=False, n=1):
    u = np.linspace(-.5, .5, n + 1); X, Y = np.meshgrid(u, u, indexing='ij'); G = np.stack([X * w, Y * h, 0 * X], -1)
    return grid(G, uv=np.stack([X + .5, Y + .5], -1) if uv01 else G[..., :2])


def quad(a, b, c, d, uv=None):
    V = np.array([a, b, c, d], float)
    if uv is None:
        e1 = V[1] - V[0]; L1 = np.linalg.norm(e1); e1 /= L1; e2 = V[3] - V[0]; e2 = e2 / np.linalg.norm(e2)
        uv = np.stack([(V @ e1), (V @ e2)], -1)
    return Part(V, [(np.array([[0, 1, 2, 3]]), np.asarray(uv, float)[None])])
