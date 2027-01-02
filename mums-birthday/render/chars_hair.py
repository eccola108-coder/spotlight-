"""Hair as thick sculpted locks: every lock is a swept lens-shaped strand with ridges, laid in rows over the
skull; plaits, bows, buns and waves. Head units, same space as the face."""
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.interpolate import CubicSpline
from chars_sdf import *

D2R = np.pi / 180


class Skull:
    """distance from the head centre to the skin in every direction"""
    def __init__(self, face):
        self.O = np.array([0, 0.02, 0.0], F); self.f = face
        az = np.radians(np.arange(-180, 181, 3)); el = np.radians(np.arange(-90, 91, 3))
        A, E = np.meshgrid(az, el, indexing='ij'); d = self.dir(A.ravel(), E.ravel())
        r = np.full(len(d), 0.75, F)
        for _ in range(40):
            r -= np.clip(face.base(self.O + d * r[:, None]), -0.1, 0.1) * 0.75
        self.T = np.clip(r, 0.2, 0.7).reshape(A.shape)

    def dir(self, az, el):
        """az 0 = front, 90 = character's left (+x); el 90 = crown (radians)"""
        return np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], 1).astype(F)

    def r(self, az, el):
        az = (az + np.pi) % (2 * np.pi) - np.pi
        return map_coordinates(self.T, [(az + np.pi) / D2R / 3, (el + np.pi / 2) / D2R / 3], order=1, mode='nearest')

    def pt(self, az, el, lift=0.):
        return self.O + self.dir(az, el) * (self.r(az, el) + lift)[:, None]

    def of_dir(self, d, lift=0.):
        d = d / np.linalg.norm(d, axis=1, keepdims=True)
        az = np.arctan2(d[:, 0], -d[:, 1]); el = np.arcsin(np.clip(d[:, 2], -1, 1))
        return self.O + d * (self.r(az, el) + lift)[:, None]


def resample(P, n):
    P = np.asarray(P, float)
    t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** 0.7)]); t /= t[-1]
    c = CubicSpline(t, P, bc_type='natural')
    f = c(np.linspace(0, 1, n * 4)); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(f, axis=0), axis=1))])
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, f[:, k]) for k in range(3)], 1)


def frames(C, N):
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    N = N - (N * T).sum(1, keepdims=True) * T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    return T, N, np.cross(T, N)


class Bag:
    """collects pieces: verts, quads, uv (around, along), a shade number per lock"""
    def __init__(self): self.V, self.Q, self.uv, self.sh, self.n = [], [], [], [], 0

    def add(self, V, Q, uv, sh):
        self.V.append(np.asarray(V, F)); self.Q.append(Q + self.n); self.uv.append(np.asarray(uv, F))
        self.sh.append(np.full(len(V), sh, F) if np.ndim(sh) == 0 else np.asarray(sh, F)); self.n += len(V)

    def out(self):
        return np.concatenate(self.V), np.concatenate(self.Q), np.concatenate(self.uv), np.concatenate(self.sh)


def lock(bag, C, N, w, h, rnd, K=14, ridges=3, shade=None, twist=0., flat=0.35, tip=0.06, root=0.35, n_mid=0.45, grow=None):
    """one lock along centre line C (n x 3), outward normals N; w half width, h half thickness"""
    n = len(C); s = np.linspace(0, 1, n)
    T, N, B = frames(C, N)
    if twist:
        a = twist * s; N, B = N * np.cos(a)[:, None] + B * np.sin(a)[:, None], B * np.cos(a)[:, None] - N * np.sin(a)[:, None]
    g = grow if grow is not None else np.minimum(1, root + (1 - root) * sm(0, 0.25, s)) * (1 - sm(n_mid, 1.0, s) * (1 - tip)) ** 1.0
    ph = np.linspace(0, 2 * np.pi, K, endpoint=False); c, sn = np.cos(ph), np.sin(ph)
    off = rnd.uniform(0, 6.28); k = ridges
    up = np.where(sn > 0, np.abs(sn) ** 0.8, -flat * np.abs(sn))
    V = np.empty((n, K, 3))
    for i in range(n):
        r = 1 + 0.16 * np.cos(c * k * 2.6 + off + 1.5 * s[i]) * np.maximum(sn, 0)
        V[i] = C[i] + B[i] * (c * w * g[i])[:, None] + N[i] * (up * r * h * (0.3 + 0.7 * g[i]))[:, None]
    i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
    Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
    ln = np.linalg.norm(C[-1] - C[0])
    U = np.stack([np.tile(c * 0.5 + 0.5, n), np.repeat(s, K)], 1)
    # caps
    V = V.reshape(-1, 3); V = np.concatenate([V, C[:1] - T[:1] * h * 0.3, C[-1:] + T[-1:] * w * g[-1] * 0.8])
    U = np.concatenate([U, [[.5, 0]], [[.5, 1]]]); a, b = n * K, n * K + 1
    jj = np.arange(K); j2 = (jj + 1) % K
    c0 = np.stack([np.full(K, a), j2, jj, np.full(K, a)], 1); c1 = np.stack([np.full(K, b), (n - 1) * K + jj, (n - 1) * K + j2, np.full(K, b)], 1)
    bag.caps = getattr(bag, 'caps', []) + []
    Q = np.concatenate([Q, c0, c1])
    bag.add(V, Q[:, ::-1] * 1, U, rnd.uniform(0, 1) if shade is None else shade)


def slerp_path(sk, dirs, lifts, n, nrm=None):
    """smooth path over the skull through directions (az, el in degrees) with lifts"""
    d = np.array([sk.dir(np.array([a * D2R]), np.array([e * D2R]))[0] for a, e in dirs])
    t = np.linspace(0, 1, len(d)); c = CubicSpline(t, d, bc_type='natural')
    l = CubicSpline(t, lifts, bc_type='natural') if len(d) > 2 else (lambda q: np.interp(q, t, lifts))
    q = np.linspace(0, 1, n); dd = c(q); dd /= np.linalg.norm(dd, axis=1, keepdims=True)
    return sk.of_dir(dd.astype(F), l(q).astype(F)), dd


def plait(bag, P, up, w, rnd, turns=5.5, n=150, taper=0.62, shade=0.4):
    """three strands woven along path P; `up` = outward direction of the flat side"""
    C = resample(P, n); s = np.linspace(0, 1, n)
    N0 = np.tile(np.asarray(up, float), (n, 1)); T, N, B = frames(C, N0)
    wd = w * (1 - (1 - taper) * s) * (0.72 + 0.28 * sm(0, 0.08, s))
    for k in range(3):
        a = 2 * np.pi * (turns * s + k / 3)
        c = C + B * (np.sin(a) * wd * 0.60)[:, None] + N * (np.sin(2 * a) * wd * 0.36)[:, None]
        nn = N * 1.0 + B * (np.sin(a) * 0.55)[:, None] + N * 0
        lock(bag, c, nn, 1.0, 1.0, rnd, K=14, ridges=3, shade=shade + 0.12 * k,
             grow=None) if False else _strand(bag, c, nn, wd * 0.62, wd * 0.50, rnd, shade + 0.1 * k)


def _strand(bag, C, N, w, h, rnd, shade, K=14):
    n = len(C); T, N, B = frames(C, N); s = np.linspace(0, 1, n)
    ph = np.linspace(0, 2 * np.pi, K, endpoint=False); c, sn = np.cos(ph), np.sin(ph); off = rnd.uniform(0, 6)
    r = 1 + 0.09 * np.cos(ph * 5 + off)
    V = (C[:, None] + B[:, None] * (c * r)[None, :, None] * w[:, None, None] + N[:, None] * (sn * r)[None, :, None] * h[:, None, None])
    i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
    Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
    bag.add(V.reshape(-1, 3), Q[:, ::-1], np.stack([np.tile(ph / 6.283 * 3, n), np.repeat(s * 6, K)], 1), shade)


def cap(sk, line, lift, h=0.012, seed=0):
    """thin under-layer of hair so no scalp shows. line(az deg) -> lowest elevation (deg) of the hair"""
    az = np.radians(np.arange(0, 360, 4)); n = 26
    lo = np.radians(line((np.degrees(az) + 180) % 360 - 180))
    V = []
    for i in range(n):
        q = i / (n - 1); el = lo + (np.pi / 2 - 0.02 - lo) * q
        V.append(sk.pt(az, el, lift * sm(0.0, 0.16, q) + 0.001 - 0.012 * (i == 0)))
    V = np.concatenate(V); K = len(az)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
    Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
    uv = np.stack([np.tile(az / 6.283 * 40, n), np.repeat(np.linspace(0, 1, n), K)], 1)
    return V.astype(F), Q, uv


def bow(size, rnd, tails=True):
    """ribbon bow in its own frame: x across, z up, -y towards the viewer. returns V, Q"""
    Vs, Qs, n0 = [], [], 0
    def rib(C, N, w, th=0.05):
        nonlocal n0
        n = len(C); T, N, B = frames(C, N); K = 10
        ph = np.linspace(0, 2 * np.pi, K, endpoint=False); c = np.cos(ph); s_ = np.sin(ph)
        c = np.sign(c) * np.abs(c) ** 0.55; s_ = np.sign(s_) * np.abs(s_) ** 0.8
        V = C[:, None] + B[:, None] * c[None, :, None] * w[:, None, None] + N[:, None] * (s_ * th)[None, :, None] \
            + N[:, None] * ((c ** 2 * 0.25)[None, :, None] * w[:, None, None] * 0.4)
        i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
        Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
        # close the ends
        V = np.concatenate([V.reshape(-1, 3), C[:1], C[-1:]]); jj = np.arange(K); j2 = (jj + 1) % K
        Q = np.concatenate([Q, np.stack([np.full(K, n * K), j2, jj, np.full(K, n * K)], 1),
                            np.stack([np.full(K, n * K + 1), (n - 1) * K + jj, (n - 1) * K + j2, np.full(K, n * K + 1)], 1)])
        Vs.append(V); Qs.append(Q + n0); n0 += len(V)
    for sd in (-1, 1):
        # loop: out along the top, back underneath
        P = np.array([[0.05, -0.05, 0.02], [0.45, -0.16, 0.30], [0.95, -0.12, 0.42], [1.18, 0.02, 0.18], [0.98, 0.14, -0.10], [0.5, 0.12, -0.10], [0.05, 0.05, -0.02]])
        P[:, 2] += rnd.uniform(-.05, .05); P = P * [sd, 1, 1]
        C = resample(P, 30); s = np.linspace(0, 1, 30)
        ctr = np.array([sd * 0.7, 0.0, 0.12]); N = C - ctr; N[:, 1] *= 1.6
        # ribbon is wide in y-z; swing its width mostly along y
        w = 0.16 + 0.26 * np.sin(np.pi * s) ** 0.8
        N = np.stack([N[:, 0], N[:, 1] * 0.25, N[:, 2]], 1)
        rib(C, N, w)
    if tails:
        for sd in (-1, 1):
            P = np.array([[0.04 * sd, -0.04, -0.05], [0.25 * sd, -0.16, -0.45], [0.36 * sd, -0.10, -0.9], [0.52 * sd, -0.16, -1.35]])
            C = resample(P, 18); s = np.linspace(0, 1, 18)
            rib(C, np.tile([0.15 * sd, -1, 0.1], (18, 1)), 0.13 + 0.14 * s)
    # knot
    th = np.linspace(0.05, np.pi - 0.05, 12); ph = np.linspace(0, 2 * np.pi, 20, endpoint=False)
    T, Ph = np.meshgrid(th, ph, indexing='ij')
    f = 1 + 0.05 * np.cos(Ph * 5)
    V = np.stack([0.17 * np.sin(T) * np.cos(Ph) * f, -0.05 + 0.20 * np.sin(T) * np.sin(Ph) * f, 0.21 * np.cos(T)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(11), np.arange(20), indexing='ij'); j2 = (j + 1) % 20
    Vs.append(V); Qs.append(np.stack([i * 20 + j, (i + 1) * 20 + j, (i + 1) * 20 + j2, i * 20 + j2], -1).reshape(-1, 4) + n0)
    return (np.concatenate(Vs) * size).astype(F), np.concatenate(Qs)


# ------------------------------------------------------------------------------------ styles
def lerp(a, b, t): return np.asarray(a) + (np.asarray(b) - np.asarray(a)) * t


def girl_hair(sk, party=False, seed=3):
    """middle parting, two long plaits with ribbons, a few soft strands round the face"""
    rnd = np.random.RandomState(seed); bag = Bag()
    line = lambda az: np.interp(np.abs(az), [0, 25, 45, 62, 78, 95, 115, 180], [42, 40, 33, 22, 13, 9, -12, -38])
    part = [(0, 41), (0, 58), (0, 78), (180, 78), (180, 55), (180, 30), (180, 5), (180, -20), (180, -38)]
    from scipy.interpolate import interp1d
    pd = np.array([sk.dir(np.array([a * D2R]), np.array([e * D2R]))[0] for a, e in part]); pt = CubicSpline(np.linspace(0, 1, len(pd)), pd)
    G = (128, -30)                              # where the plait starts, behind the ear
    for sd in (-1, 1):
        for layer, (m, lift, ww, hh) in enumerate(((11, 0.030, 0.088, 0.030), (15, 0.046, 0.062, 0.028))):
            for i in range(m):
                q = (i + (0.5 if layer == 0 else 0.15) + rnd.uniform(-.12, .12)) / m; q = np.clip(q, 0.0, 1)
                d0 = pt(q * 0.97); a0 = np.degrees(np.arctan2(d0[0], -d0[1])); e0 = np.degrees(np.arcsin(np.clip(d0[2] / np.linalg.norm(d0), -1, 1)))
                # the turning point of the lock: from the temple round to the back of the head
                mid = lerp((64, 32), (158, -8), q ** 0.85); mid2 = lerp((98, 12), (140, -20), q ** 0.7)
                if q < 0.10: mid = (54, 34); mid2 = (92, 14)
                st = (sd * (1.0 + 1.5 * rnd.rand()) / max(0.25, np.cos(np.radians(e0))) if abs(a0) < 90 else sd * (180 - 2.0 / max(0.25, np.cos(np.radians(e0)))), e0)
                l0 = lift * (0.7 + 0.3 * rnd.rand())
                C, N = slerp_path(sk, [st, (sd * mid[0], mid[1]), (sd * mid2[0], mid2[1]), (sd * G[0], G[1])],
                                  [0.016 + 0.004 * layer, l0 * 1.12, l0 * 1.0, lift * 0.9], 30)
                ss = np.linspace(0, 1, 30); C[:, 2] += 0.014 * np.exp(-((ss - .16) / .12) ** 2) * (1 if layer else .6)
                g = (0.80 + 0.20 * sm(0, 0.2, ss)) * (1 - 0.45 * sm(0.55, 1, ss))
                lock(bag, C, N, ww * rnd.uniform(.9, 1.12), hh, rnd, grow=g, ridges=4, K=18)
        # the plait
        P = [[0.345, 0.27, -0.20], [0.395, 0.24, -0.32], [0.42, 0.10, -0.52], [0.375, -0.12, -0.76], [0.335, -0.235, -1.04], [0.33, -0.25, -1.30]]
        P = np.array(P) * [sd, 1, 1]
        plait(bag, P, (sd * 0.55, -0.8, 0.1), 0.088, rnd, turns=3.6, shade=0.35)
        # loose tail under the ribbon
        for k in range(7):
            a = 2 * np.pi * k / 7; o = np.array([np.cos(a), np.sin(a), 0]) * 0.028
            e = P[-1] + [0, 0, 0.02] + o * 0.6
            C = resample([e, e + o * 0.7 + [0, 0, -.08], e + o * 0.6 + [0.01 * sd, 0, -.17], e + o * 0.1 + [0.02 * sd, -0.01, -.25 - .03 * rnd.rand()]], 14)
            lock(bag, C, np.tile(o + [0, -0.01, 0], (14, 1)), 0.030, 0.020, rnd, K=10, ridges=2, tip=0.05, root=0.7, n_mid=0.4)
        # soft strands that frame the face
        for (a0, e0), (a1, e1), (a2, e2), (a3, e3), ww in (((3, 46), (36, 41), (63, 15), (60, -14), 0.030), ((4, 52), (48, 38), (75, 10), (72, -20), 0.036), ((2, 44), (26, 43), (49, 31), (54, 10), 0.024)):
            C, N = slerp_path(sk, [(sd * a0, e0), (sd * a1, e1), (sd * a2, e2), (sd * a3, e3)], [0.020, 0.060, 0.045, 0.022], 24)
            lock(bag, C, N, ww, 0.020, rnd, K=14, ridges=2, tip=0.04, root=0.5, n_mid=0.35)
    V, Q, uv = cap(sk, line, 0.022)
    bag.add(V, Q, uv, 0.0)
    return bag, line


def _spine(s, root=.8, tip=.45, a=.2, b=.55):
    return (root + (1 - root) * sm(0, a, s)) * (1 - (1 - tip) * sm(b, 1, s))


def twin_hair(sk, party=False, seed=5):
    """short thick tousled hair: rows of pointed locks falling from a crown whorl, a fringe brushed to one side"""
    rnd = np.random.RandomState(seed); bag = Bag(); n = 20; s = np.linspace(0, 1, n)
    line = lambda az: np.interp(np.abs(az), [0, 25, 45, 60, 74, 90, 108, 125, 180], [40, 38, 33, 24, 10, 12, 2, -18, -30])
    wh = (172, 74)                                        # the whorl
    j = lambda a: rnd.uniform(-a, a)
    def row(azs, e0, e1, lift, flick, w, h, sweep=0, tipw=.06, n_mid=.42):
        for a in azs:
            a = a + j(5); tl = float(np.interp(abs((a + 180) % 360 - 180), *[[0, 25, 45, 60, 74, 90, 108, 125, 180], e1])) + j(5)
            st = (a - sweep * .6, e0 + j(4)); mid = (a - sweep * .1, .55 * e0 + .45 * tl + j(2)); en = (a + sweep + j(4), tl)
            C, N = slerp_path(sk, [st, mid, en], [lift * .55, lift * 1.12, lift * .7 + flick * rnd.uniform(.4, 1.2)], n)
            lock(bag, C, N, w * rnd.uniform(.85, 1.15), h, rnd, K=16, ridges=3, tip=tipw, root=.75, n_mid=n_mid)
    full = lambda m, o=0: (np.arange(m) + o) * 360 / m - 180
    sides = [a for a in full(20) if abs(a) > 52]
    row(sides, 30, [20, 20, 14, 8, 2, 9, -8, -28, -44], .030, .006, .084, .030, sweep=5)
    row([a for a in full(24, .5) if abs(a) > 104], 4, [20, 20, 14, 8, 2, 9, -14, -33, -47], .022, .002, .060, .022, sweep=3)
    row([a for a in full(20, .5) if abs(a) > 46], 50, [25, 25, 25, 20, 16, 20, 8, -6, -14], .050, .020, .080, .032, sweep=7)
    row([a for a in full(16, .2) if abs(a) > 40], 70, [40, 40, 40, 38, 36, 38, 30, 18, 12], .066, .028, .084, .034, sweep=9)
    # crown
    for a in full(11, .3):
        C, N = slerp_path(sk, [(wh[0], wh[1] + j(3)), (a, 76 + j(3)), (a + 14 + j(6), 52 + j(6))], [.055, .082, .078 + .030 * rnd.rand()], n)
        lock(bag, C, N, .080, .034, rnd, K=16, ridges=3, tip=.06, root=.6, n_mid=.4)
    # fringe: from the crown forward, swept to the character's left
    for a, e0, e1, sw, l, w in ((-66, 58, 14, 6, .050, .070), (-54, 62, 21, 10, .056, .080), (-40, 64, 27, 14, .062, .084), (-24, 66, 25, 18, .068, .088), (-8, 68, 28, 20, .072, .088), (8, 68, 25, 20, .074, .088), (24, 66, 27, 18, .070, .086), (40, 64, 23, 14, .062, .082), (54, 60, 15, 8, .052, .074),
                                (-46, 70, 36, 16, .078, .076), (-28, 73, 39, 18, .088, .078), (-8, 74, 41, 20, .092, .078), (12, 74, 39, 20, .092, .078), (32, 72, 38, 18, .084, .076), (50, 68, 34, 12, .072, .074)):
        C, N = slerp_path(sk, [(a - 14 + j(3), e0), (a + sw * .2, .5 * (e0 + e1) + 6), (a + sw + j(3), e1 + j(2))], [l * .9, l * 1.25, l * .50 + .014 * rnd.rand()], 24)
        lock(bag, C, N, w, .034, rnd, K=18, ridges=3, tip=.05, root=.7, n_mid=.5, twist=.25)
    for a in (150, 178, -160):                            # two or three cheeky tufts at the whorl
        C, N = slerp_path(sk, [(a, 70), (a + 8, 62), (a + 20, 50)], [.07, .115, .165], 16); lock(bag, C, N, .040, .022, rnd, K=12, ridges=2, tip=.04, root=.7, n_mid=.3)
    V, Q, uv = cap(sk, lambda a: line(a) + np.interp(np.abs(a), [0, 50, 66, 78, 180], [11, 11, 8, 0, 2]), .026); bag.add(V, Q, uv, 0.); return bag, line


def _hang(sk, dirs, lifts, free, n, wave=0., freq=3., ph=0., curl=0.):
    """path over the skull, then freely down through the points `free`; waves grow towards the end"""
    C0, N0 = slerp_path(sk, dirs, lifts, 14); P = np.concatenate([C0[::3], np.asarray(free, float)]); C = resample(P, n); s = np.linspace(0, 1, n)
    out = C - np.array([0, .02, 0]); out[:, 2] *= .25; N = out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(T, N)
    a = wave * sm(.25, .7, s); C = C + B * (a * np.sin(2 * np.pi * freq * s + ph))[:, None] + N * (a * .75 * np.cos(2 * np.pi * freq * s + ph))[:, None]
    return C, N


def mum_hair(sk, party=True, seed=8):
    """side parting, full soft waves to the shoulders"""
    rnd = np.random.RandomState(seed); bag = Bag(); n = 46; s = np.linspace(0, 1, n); j = lambda a: rnd.uniform(-a, a)
    line = lambda az: np.interp(np.abs(az), [0, 25, 45, 62, 78, 95, 115, 180], [43, 41, 34, 23, 12, 4, -22, -42])
    pz = -16.                                            # parting on the character's right
    pd = np.array([sk.dir(np.array([a * D2R]), np.array([e * D2R]))[0] for a, e in ((pz, 42), (pz - 1, 60), (pz - 6, 80), (180, 76), (180, 50), (180, 24))]); pt = CubicSpline(np.linspace(0, 1, 6), pd)
    for sd in (-1, 1):
        for layer, (m, lift, w, h) in enumerate(((11, .040, .092, .034), (13, .066, .078, .034))):
            for i in range(m):
                q = np.clip((i + .5 * layer + .2 + j(.12)) / m, 0, 1); d0 = pt(q); d0 = d0 / np.linalg.norm(d0)
                a0 = np.degrees(np.arctan2(d0[0], -d0[1])); e0 = np.degrees(np.arcsin(d0[2]))
                az1 = 62 + 112 * q ** .9; e1 = 30 - 16 * q; az2 = 84 + 90 * q ** .9; e2 = 2 - 8 * q
                l = lift * rnd.uniform(.9, 1.12); big = 1.25 if sd > 0 else 1.0        # fuller side away from the parting
                a2 = np.radians(az2); rx, ry = .485 + .045 * layer + .02 * rnd.rand(), .46 + .04 * layer
                x, y = np.sin(a2) * rx, .03 - np.cos(a2) * ry; end = -.70 - .07 * rnd.rand() + .03 * layer
                # front locks curve towards the collar bones, back ones lie on the shoulders
                fx = np.interp(q, [0, .35, 1], [.86, 1.0, 1.0]); fy = np.interp(q, [0, .35, 1], [-.14, -.02, .0])
                free = [[sd * x * 1.03, y, -.20], [sd * x * 1.10, y + fy * .3, -.40], [sd * x * 1.06 * fx, y + fy * .8, -.57], [sd * x * .90 * fx, y * .9 + fy, end]]
                C, N = _hang(sk, [(a0 + sd * 2, e0), (sd * az1 * np.interp(q, [0, .3, .55, 1], [.55, .82, .99, 1.02]), max(e1 + 20 * (1 - q) * .8, .55 * min(e0, 80) + .45 * e1)), (sd * az1, e1), (sd * az2, e2)], [.018 + .006 * layer, l * 1.25 * big, l * 1.15 * big, l], free, n, wave=.030 + .010 * layer, freq=2.1, ph=i * .55 + sd + layer * 1.3)
                lock(bag, C, N, w * rnd.uniform(.9, 1.1), h, rnd, K=18, ridges=4, grow=_spine(s, .85, .30, .15, .62), twist=.5 * sd * rnd.uniform(.3, 1))
        # the middle of the back
        for a1, w in ((178, .085), (166, .085), (153, .08)):
            x, y = np.sin(np.radians(a1)) * .50, .03 - np.cos(np.radians(a1)) * .475
            C, N = _hang(sk, [(sd * 178, 52), (sd * (a1 + 1), 32), (sd * a1, 12), (sd * a1, -8)], [.05, .078, .080, .070], [[sd * x, y, -.22], [sd * x * 1.05, y + .02, -.42], [sd * x, y + .015, -.60], [sd * x * .9, y - .02, -.76]], n, wave=.026, freq=2.0, ph=a1)
            lock(bag, C, N, w, .036, rnd, K=18, ridges=4, grow=_spine(s, .6, .35, .2, .65))
        # curled tips and soft face strands
        for (a1, e1), (a2, e2), x, y, w, ph in (((34, 42), (66, 12), .405, -.20, .046, 0.), ((28, 44), (58, 22), .375, -.25, .030, 1.2)):
            C, N = _hang(sk, [(pz + sd * 4, 46), (sd * a1 + (pz if sd < 0 else 0) * .3, e1), (sd * a2, e2)], [.03, .085, .060], [[sd * (x + .03), y, -.12], [sd * (x + .05), y + .02, -.30], [sd * x, y - .01, -.47], [sd * (x - .06), y + .01, -.60]], n, wave=.026, freq=2.0, ph=ph)
            lock(bag, C, N, w, .026, rnd, K=14, ridges=3, grow=_spine(s, .5, .12, .2, .55))
    V, Q, uv = cap(sk, line, .030); bag.add(V, Q, uv, 0.)
    # inner volume behind the neck so no light shows through the waves
    return bag, line


def grandma_hair(sk, party=False, seed=11):
    """silver hair brushed up softly into a bun, loose waves at the temples"""
    rnd = np.random.RandomState(seed); bag = Bag(); n = 30; s = np.linspace(0, 1, n); j = lambda a: rnd.uniform(-a, a)
    line = lambda az: np.interp(np.abs(az), [0, 25, 45, 62, 78, 95, 115, 180], [42, 40, 33, 23, 13, 6, -18, -36])
    gx = (180, 56)                                       # the bun sits here
    for layer, (m, lift, w, h) in enumerate(((20, .040, .100, .034), (20, .062, .080, .034))):
        for i in range(m):
            a = (i + .5 * layer) * 360 / m - 180 + j(3); e = float(line(a)) + 1 + 7 * layer; f = abs(a) / 180
            # first a soft roll outwards at the hair line, then up and back
            mid_a = a + (np.sign(a) if a else 1) * np.interp(abs(a), [0, 60, 120, 180], [6, 26, 18, 0]); mid_e = np.interp(abs(a), [0, 60, 110, 180], [70, 50, 28, 8])
            C, N = slerp_path(sk, [(a, e), (a * .96 + mid_a * .04, e + 9), (mid_a, mid_e), gx], [.012, lift * 1.35, lift * (1.35 if f < .5 else 1.1), .05], n)
            lock(bag, C, N, w * rnd.uniform(.92, 1.08), h, rnd, K=18, ridges=4, grow=(.55 + .45 * sm(0, .2, s)) * (1 - .55 * sm(.6, 1, s)))
    # the bun: thick strands wound into a flat rose
    d = sk.dir(np.array([gx[0] * D2R]), np.array([gx[1] * D2R]))[0]; c = sk.pt(np.array([gx[0] * D2R]), np.array([gx[1] * D2R]), .055)[0]
    u = np.cross([1, 0, 0], d); u /= np.linalg.norm(u); v = np.cross(d, u); R = .185
    for k in range(7):
        m = 34; t = np.linspace(0, 1, m); a = 2 * np.pi * (k / 7 + 1.05 * t); r = R * (1 - .86 * t ** 1.25); z = .155 * np.sqrt(np.clip(1 - (r / (R * 1.06)) ** 2, 0, 1)) + .012 * np.sin(t * 9 + k)
        C = c + u * (r * np.cos(a))[:, None] + v * (r * np.sin(a))[:, None] + d * z[:, None]; N = C - (c - d * .04); N /= np.linalg.norm(N, axis=1, keepdims=True)
        lock(bag, C, N, .070, .046, rnd, K=16, ridges=3, grow=(.6 + .4 * sm(0, .2, t)) * (1 - .60 * sm(.45, 1, t)), shade=.35 + .3 * (k % 2))
    th = np.linspace(.02, np.pi - .02, 14); ph = np.linspace(0, 2 * np.pi, 28, endpoint=False); T, P = np.meshgrid(th, ph, indexing='ij')
    V = (np.stack([np.sin(T) * np.cos(P), np.sin(T) * np.sin(P), np.cos(T) * .80], -1).reshape(-1, 3) * .172) @ np.stack([u, v, d]) + c; i, k = np.meshgrid(np.arange(13), np.arange(28), indexing='ij'); k2 = (k + 1) % 28
    bag.add(V, np.stack([i * 28 + k, (i + 1) * 28 + k, (i + 1) * 28 + k2, i * 28 + k2], -1).reshape(-1, 4), np.zeros((len(V), 2)), 0.)
    for sd in (-1, 1):                                   # loose waves in front of the ears
        for a, e, x, y, z, w, p0 in ((60, 27, .425, -.13, -.30, .030, 0.), (70, 20, .440, -.06, -.24, .026, 1.4)):
            C, N = _hang(sk, [(sd * (a - 22), e + 16), (sd * (a - 6), e + 6), (sd * (a + 6), e - 12)], [.045, .060, .035], [[sd * x, y - .03, -.05], [sd * (x + .01), y - .01, -.16], [sd * (x - .02), y, z]], n, wave=.020, freq=2.2, ph=p0)
            lock(bag, C, N, w, .020, rnd, K=12, ridges=2, grow=_spine(s, .5, .08, .2, .5))
    V, Q, uv = cap(sk, line, .030); bag.add(V, Q, uv, 0.); return bag, line


twin_a_hair = twin_b_hair = twin_hair
