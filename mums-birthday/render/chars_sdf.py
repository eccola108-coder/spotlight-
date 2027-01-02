"""Distance-field kit for the people: primitives, soft melting, and a surface-nets mesher whose
vertices are pulled exactly onto the surface (smooth quads, no marching-cubes slivers). Pure numpy."""
import numpy as np

F = np.float32


# ---------------------------------------------------------------- small maths
def sm(a, b, x):
    """smoothstep"""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def spline(xs, ys):
    """smooth monotone-ish curve through points (Catmull/PCHIP), clamped at the ends"""
    from scipy.interpolate import PchipInterpolator, CubicSpline
    xs = np.asarray(xs, float); ys = np.asarray(ys, float)
    o = np.argsort(xs); xs, ys = xs[o], ys[o]
    cs = CubicSpline(xs, ys, bc_type='natural')
    pc = PchipInterpolator(xs, ys)
    def f(x):
        x = np.clip(x, xs[0], xs[-1])
        return (0.5 * cs(x) + 0.5 * pc(x)).astype(F)
    return f


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


# ---------------------------------------------------------------- primitives  (P is N x 3)
def ellipsoid(P, c, r, R=None):
    q = P - np.asarray(c, F)
    if R is not None:
        q = q @ np.asarray(R, F)          # R columns = local axes
    r = np.asarray(r, F)
    k0 = np.sqrt(((q / r) ** 2).sum(1)) + 1e-9
    k1 = np.sqrt(((q / (r * r)) ** 2).sum(1)) + 1e-9
    return k0 * (k0 - 1) / k1


def sphere(P, c, r):
    return np.sqrt(((P - np.asarray(c, F)) ** 2).sum(1)) - r


def capsule(P, a, b, ra, rb=None):
    """round cone along a-b with a linear radius"""
    rb = ra if rb is None else rb
    a = np.asarray(a, F); b = np.asarray(b, F)
    ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    d = np.sqrt(((P - a - t[:, None] * ab) ** 2).sum(1))
    return d - (ra + (rb - ra) * t)


def chain(P, pts, rads, k=0.0):
    """tube through points with radii, joints blended by smin"""
    d = None
    for i in range(len(pts) - 1):
        e = capsule(P, pts[i], pts[i + 1], rads[i], rads[i + 1])
        d = e if d is None else (smin(d, e, k) if k else np.minimum(d, e))
    return d


def rot(rx=0, ry=0, rz=0):
    rx, ry, rz = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Z @ Y @ X


class Loft:
    """A body whose half width, front and back depth are given at many heights. Cross-sections are
    super-ellipses; ends are closed by rounding. Gives an approximate signed distance."""
    def __init__(self, z, w, front, back, n=2.3, x0=None, round_end=None):
        self.z0, self.z1 = min(z), max(z)
        self.w, self.f, self.b = spline(z, w), spline(z, front), spline(z, back)
        self.n = spline(z, n) if np.ndim(n) else (lambda q, n=n: np.full_like(q, n))
        self.re = round_end

    def radius(self, z, ang):
        """surface radius about the axis at angle (0 = +x, -pi/2 = front)"""
        w, f, b = self.w(z), self.f(z), self.b(z)
        yc = (b - f) / 2; d = (b + f) / 2
        # solve by direct superellipse about the axis centre (yc)
        n = self.n(z)
        c, s = np.abs(np.cos(ang)) / w, np.abs(np.sin(ang)) / d
        return (c ** n + s ** n) ** (-1 / n), yc

    def __call__(self, P):
        z = P[:, 2]
        w, f, b = self.w(z), self.f(z), self.b(z)
        yc = (b - f) / 2; d = (b + f) / 2
        x, y = P[:, 0], P[:, 1] - yc
        n = self.n(z)
        q = ((np.abs(x) / w) ** n + (np.abs(y) / d) ** n + 1e-12) ** (1 / n)
        r = np.sqrt(x * x + y * y + 1e-12)
        D = r * (1 - 1 / np.maximum(q, 1e-3))
        D = np.where(q < 0.3, -np.minimum(w, d) * (1 - q), D)
        e = np.maximum(self.z0 - z, z - self.z1)
        k = self.re or 0.02
        return smax(D, e, k)


# ---------------------------------------------------------------- mesher
def eval_slabs(f, P, n=400000):
    out = np.empty(len(P), F)
    for i in range(0, len(P), n):
        out[i:i + n] = f(P[i:i + n])
    return out


def grid_field(f, lo, hi, h, coarse=4, margin=1.9):
    """values on a grid; fine values only near the surface"""
    lo = np.asarray(lo, float); hi = np.asarray(hi, float)
    nb = np.ceil((hi - lo) / (h * coarse)).astype(int)
    n = nb * coarse + 1
    V = np.full(n, 1.0, F)
    H = h * coarse
    g = [lo[i] + (np.arange(nb[i]) + 0.5) * H for i in range(3)]
    C = np.stack(np.meshgrid(*g, indexing='ij'), -1).reshape(-1, 3).astype(F)
    dc = eval_slabs(f, C)
    act = np.abs(dc) < H * 0.87 * margin
    # fill: sign of the block
    sg = np.where(dc < 0, -1.0, 1.0).astype(F).reshape(nb)
    V[:-1, :-1, :-1] = np.repeat(np.repeat(np.repeat(sg, coarse, 0), coarse, 1), coarse, 2)
    idx = np.argwhere(act.reshape(nb))
    o = np.stack(np.meshgrid(*[np.arange(coarse + 1)] * 3, indexing='ij'), -1).reshape(-1, 3)
    mask = np.zeros(n, bool)
    for s in range(0, len(idx), 20000):
        q = (idx[s:s + 20000, None, :] * coarse + o[None]).reshape(-1, 3)
        mask[q[:, 0], q[:, 1], q[:, 2]] = True
    I = np.argwhere(mask)
    P = (lo + I * h).astype(F)
    V[mask] = eval_slabs(f, P)
    return V, lo


def surface_nets(V, lo, h):
    S = V < 0
    nx, ny, nz = V.shape
    c = np.zeros((nx - 1, ny - 1, nz - 1), np.uint8)
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                c += S[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k]
    act = (c > 0) & (c < 8)
    idx = np.argwhere(act)
    vid = np.full(act.shape, -1, np.int64)
    vid[act] = np.arange(len(idx))
    acc = np.zeros((len(idx), 3)); cnt = np.zeros(len(idx))
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    val = {q: V[idx[:, 0] + q[0], idx[:, 1] + q[1], idx[:, 2] + q[2]] for q in corners}
    for a in corners:
        for ax in range(3):
            if a[ax]: continue
            b = list(a); b[ax] = 1; b = tuple(b)
            va, vb = val[a], val[b]
            m = (va < 0) != (vb < 0)
            t = va[m] / (va[m] - vb[m])
            p = np.tile(np.array(a, float), (m.sum(), 1)); p[:, ax] = t
            acc[m] += p; cnt[m] += 1
    verts = lo + (idx + acc / cnt[:, None]) * h
    faces = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        sl0 = [slice(None)] * 3; sl1 = [slice(None)] * 3
        sl0[ax] = slice(0, -1); sl1[ax] = slice(1, None)
        A, B = S[tuple(sl0)], S[tuple(sl1)]
        E = np.argwhere(A != B)
        ok = (E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < V.shape[u] - 1) & (E[:, v] < V.shape[v] - 1)
        E = E[ok]
        fl = A[E[:, 0], E[:, 1], E[:, 2]]
        q = []
        for du, dv in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
            e = E.copy(); e[:, u] += du; e[:, v] += dv
            q.append(vid[e[:, 0], e[:, 1], e[:, 2]])
        q = np.stack(q, 1)
        q[~fl] = q[~fl][:, ::-1]
        faces.append(q)
    faces = np.concatenate(faces)
    return verts, faces[(faces >= 0).all(1)]


def grad(f, P, e):
    G = np.empty((len(P), 3), F)
    for i in range(3):
        d = np.zeros(3, F); d[i] = e
        G[:, i] = (f(P + d) - f(P - d)) / (2 * e)
    return G


def normals(f, P, e=1e-3):
    g = grad(f, P.astype(F), e)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)


def edges_of(Q):
    E = np.concatenate([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]])
    E.sort(1)
    return np.unique(E, axis=0)


def project(f, X, h, n=2, e=None):
    e = e or h * 0.35
    X = X.astype(F)
    for _ in range(n):
        d = f(X); g = grad(f, X, e)
        g2 = (g * g).sum(1) + 1e-6
        st = (d / g2)[:, None] * g
        ln = np.linalg.norm(st, axis=1, keepdims=True)
        X = X - st * np.minimum(1, 0.6 * h / (ln + 1e-9))
    return X


def mesh(f, lo, hi, h, relax=3, margin=1.9, keep_largest=True):
    """f: N x 3 -> distance. Returns verts (float32), quads"""
    V, o = grid_field(f, lo, hi, h, margin=margin)
    X, Q = surface_nets(V, o, h)
    X = X.astype(F)
    E = edges_of(Q)
    deg = np.bincount(E.ravel(), minlength=len(X)).astype(F)[:, None]
    for _ in range(relax):
        L = np.zeros_like(X)
        for c in range(3):
            L[:, c] = np.bincount(E[:, 0], X[E[:, 1], c], len(X)) + np.bincount(E[:, 1], X[E[:, 0], c], len(X))
        X = X + 0.6 * (L / np.maximum(deg, 1) - X)
        X = project(f, X, h, 1)
    X = project(f, X, h, 1)
    if keep_largest:
        X, Q = largest(X, Q)
    return X, Q


def largest(X, Q, min_share=0.02):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    E = edges_of(Q)
    n, lab = connected_components(coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(X),) * 2), False)
    cnt = np.bincount(lab)
    keep = (cnt > min_share * cnt.max())[lab]
    return submesh(X, Q, keep)[:2]


def submesh(X, Q, keep, *attrs):
    """keep: bool per vertex. Faces with all corners kept survive"""
    fk = keep[Q].all(1)
    used = np.zeros(len(X), bool); used[Q[fk].ravel()] = True
    m = np.cumsum(used) - 1
    return (X[used], m[Q[fk]]) + tuple(a[used] for a in attrs)


# ---------------------------------------------------------------- noise (smooth, cheap, seeded)
def noise3(P, freq, seed=0, octaves=1):
    """sum of random plane waves, about -1..1"""
    r = np.random.RandomState(seed)
    out = np.zeros(len(P), F); amp = 1; tot = 0
    for o in range(octaves):
        for _ in range(7):
            v = r.normal(size=3); v /= np.linalg.norm(v)
            out += amp * np.sin((P @ v.astype(F)) * freq * r.uniform(0.7, 1.4) + r.uniform(0, 6.28))
        tot += amp * 2.2
        amp *= 0.5; freq *= 2
    return out / tot
