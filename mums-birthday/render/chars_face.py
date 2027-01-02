"""The face: one melted distance field (skull, cheeks, nose, lips, ears, lids) plus a smooth map that
opens / closes lids and lips without changing the mesh. Everything in head units."""
import numpy as np
from scipy.ndimage import map_coordinates
from chars_sdf import *


def _S(t):
    """1 at t<=0, smoothly 0 at t>=1"""
    t = np.clip(t, 0, 1)
    return 1 - t * t * t * (t * (6 * t - 15) + 10)


class Table2D:
    """signed distance to a closed curve given by upper / lower edge functions, as a lookup table"""
    def __init__(self, a, up, lo, ext, n=361):
        t = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 160))
        poly = np.concatenate([np.stack([t * a, up(t)], 1), np.stack([t * a, lo(t)], 1)[::-1]])
        d = np.linalg.norm(np.diff(poly, axis=0), axis=1)
        from scipy.spatial import cKDTree
        fine = np.concatenate([poly[i] + np.linspace(0, 1, 6)[:, None] * (poly[(i + 1) % len(poly)] - poly[i]) for i in range(len(poly))])
        g = np.linspace(-ext, ext, n)
        X, Z = np.meshgrid(g, g, indexing='ij')
        D = cKDTree(fine).query(np.stack([X.ravel(), Z.ravel()], 1))[0].reshape(n, n)
        tt = np.clip(X / a, -1, 1)
        ins = (np.abs(X) < a) & (Z < up(tt)) & (Z > lo(tt))
        self.T = np.where(ins, -D, D).astype(F); self.ext = ext; self.n = n

    def __call__(self, x, z):
        s = (self.n - 1) / (2 * self.ext)
        return map_coordinates(self.T, [(x + self.ext) * s, (z + self.ext) * s], order=1, mode='nearest')


class Face:
    def __init__(self, p):
        self.p = p
        z = np.array(p['hz'])
        self.W, self.Fr, self.B = spline(z, p['hw']), spline(z, p['hf']), spline(z, p['hb'])
        # ---- eye opening (angles, outward positive)
        a, t0 = p['ap_a'], p['ap_tilt']
        self.up = lambda t: p['ap_u'] * np.maximum(1 - np.abs(t) ** p['ap_pu'], 0) ** p['ap_qu'] + t0 * t
        self.lo = lambda t: -p['ap_l'] * np.maximum(1 - np.abs(t) ** p['ap_pl'], 0) ** p['ap_ql'] + t0 * t
        self.eye_tab = Table2D(a, self.up, self.lo, 1.5)
        # ---- rest mouth opening
        m = p['mouth_a']
        self.mu = lambda t: 0.018 * np.maximum(1 - np.abs(t) ** 2.2, 0) ** 0.7
        self.ml = lambda t: -0.032 * np.maximum(1 - np.abs(t) ** 2.0, 0) ** 0.7
        self.mouth_tab = Table2D(m, self.mu, self.ml, 0.5)
        self._ysurf()

    # ---------------------------------------------------------------- pieces
    def base(self, P):
        z = P[:, 2]
        zc = 0.492; zz = np.clip(z, -zc, zc); a = np.abs(zz) / 0.5
        m = self.p['hm'] + (2.35 - self.p['hm']) * sm(-0.15, 0.2, zz)
        s = np.maximum(1 - a ** m, 1e-5) ** (1 / m)
        w, f, b = self.W(zz) * s, self.Fr(zz) * s, self.B(zz) * s
        yc, d = (b - f) / 2, (b + f) / 2
        x, y = P[:, 0], P[:, 1] - yc
        n = self.p['hn']
        q = ((np.abs(x) / w) ** n + (np.abs(y) / d) ** n + 1e-12) ** (1 / n)
        r = np.sqrt(x * x + y * y + 1e-12)
        D = r * (1 - 1 / np.maximum(q, 1e-3))
        D = np.where(q < 0.4, -np.minimum(w, d) * (1 - q), D)
        # the field is horizontal distance: correct for the slope towards crown and chin
        sl = (a / s) ** (m - 1)
        D = D / np.sqrt(1 + 0.75 * np.minimum(sl, 5) ** 2)
        o = np.abs(z) - zc                      # flat little caps above the crown and under the chin
        return np.where(o > 0, np.sqrt(np.maximum(D, 0) ** 2 + np.maximum(o, 0) ** 2), np.maximum(D, o))

    def eye_frame(self, side):
        p = self.p; y = np.radians(p['eye_yaw'])
        E = np.array([side * p['eye_x'], p['eye_y'], p['eye_z']], F)
        f = np.array([side * np.sin(y), -np.cos(y), 0], F)
        u = np.array([side * np.cos(y), np.sin(y), 0], F)
        return E, f, u

    def eye_co(self, P, side):
        E, f, u = self.eye_frame(side)
        q = P - E
        ff, uu, vv = q @ f, q @ u, q[:, 2]
        r = np.sqrt((q * q).sum(1)) + 1e-9
        return np.arctan2(uu, ff), np.arcsin(np.clip(vv / r, -1, 1)), r

    def eye_pt(self, az, el, r, side):
        E, f, u = self.eye_frame(side)
        c = np.cos(el) * r
        return (E + (c * np.cos(az))[:, None] * f + (c * np.sin(az))[:, None] * u
                + (r * np.sin(el))[:, None] * np.array([0, 0, 1], F)).astype(F)

    def soft(self, P):
        """skull + cheeks + chin + nose, no holes"""
        p = self.p; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
        d = self.base(P)
        c = p['cheek']
        d = smin(d, ellipsoid(Q, c[:3], (c[3], c[3] * 0.95, c[3] * 0.85)), 0.11)
        c = p['chin']
        d = smin(d, ellipsoid(Q, c[:3], (c[3], c[3] * .85, c[3] * 0.8)), 0.07)
        # gentle hollow round the eyes, brow above it
        d = smax(d, -ellipsoid(Q, (p['eye_x'] * 1.02, -0.50, p['eye_z'] + 0.01), (0.135, 0.13, 0.115)), 0.11)
        return d

    def nose(self, P):
        p = self.p; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
        z, y = p['nose_z'], p['nose_y']; r = p['nose_r']
        d = ellipsoid(Q, (0, y, z), r, rot(rx=-14))
        d = smin(d, ellipsoid(Q, (p['nose_w'], y + 0.030, z - 0.006), (0.024, 0.032, 0.022)), 0.022)
        b = p['bridge']
        d = smin(d, capsule(Q, (0, y + 0.012, z + 0.012), (0, -0.352, p['eye_z'] + 0.05), 0.026, b), 0.045)
        return d

    def nostrils(self, P):
        p = self.p; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
        return ellipsoid(Q, (0.0185, p['nose_y'] + 0.016, p['nose_z'] - 0.036), (0.0095, 0.014, 0.011), rot(ry=-18))

    def ear(self, P):
        p = self.p; s = p['ear_s']
        Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
        # ear frame: w outward, u towards the back, v up
        R = rot(rx=-9, rz=-26) @ rot(ry=12)
        q = (Q - np.array([p['ear_out'], p['ear_y'], p['ear_z']], F)) @ R.astype(F) / s
        w, u, v = q[:, 0], q[:, 1], q[:, 2]
        rx, rz = 0.050, 0.085
        # egg outline, narrower at the lobe
        uu = u / (1 + 0.45 * np.clip(v / rz, -1.2, 1))
        rad = np.sqrt((uu / rx) ** 2 + (v / rz) ** 2 + 1e-9)
        d2 = (rad - 1) * 0.055
        plate = np.sqrt(np.maximum(d2 + 0.014, 0) ** 2 + (w - 0.35 * u) ** 2) - 0.014
        rim = np.sqrt((d2 + 0.006) ** 2 + (w - 0.35 * u - 0.010) ** 2) - 0.0105
        rim = rim + 0.010 * sm(0.3, -0.9, v / rz) * sm(0.01, -0.03, u) + 0.02 * sm(-0.55, -1.0, v / rz)
        d = smin(plate, rim, 0.010)
        # inner fold
        d2b = np.abs((np.sqrt(((u - 0.004) / 0.026) ** 2 + ((v - 0.006) / 0.046) ** 2 + 1e-9) - 1) * 0.032)
        fold = np.sqrt(d2b ** 2 + (w - 0.35 * u - 0.006) ** 2) - 0.0065 + 0.02 * sm(0.0, -0.03, u)
        d = smin(d, fold, 0.010)
        lobe = ellipsoid(q, (0.004, -0.008, -0.068), (0.014, 0.021, 0.022))
        d = smin(d, lobe, 0.016)
        d = smax(d, -ellipsoid(q, (0.016, -0.006, -0.010), (0.022, 0.020, 0.030)), 0.014)
        return d * s

    def sdf(self, P):
        p = self.p
        s0 = self.soft(P)
        d = smin(s0, self.nose(P), 0.045)
        # lips: a soft double roll round the opening
        mx, mz = P[:, 0], P[:, 2] - p['mouth_z']
        ap = self.mouth_tab(mx, mz)
        front = P[:, 1] < -0.15
        up = sm(-0.006, 0.006, mz)
        rl = p['lip_l'] * (1 - up) + p['lip_u'] * up
        rl = rl * (0.35 + 0.65 * _S((np.abs(mx) - 0.35 * p['mouth_a']) / (0.75 * p['mouth_a'])))
        bow = 0.004 * np.exp(-(mx / 0.012) ** 2) * up
        lip = np.sqrt((ap - rl * 0.95) ** 2 + (s0 + 0.002) ** 2) - rl + bow
        d = np.where(front, smin(d, lip, 0.017), d)
        # philtrum
        d = d + 0.0045 * np.exp(-(mx / 0.011) ** 2) * np.exp(-((P[:, 2] - (p['mouth_z'] + 0.062)) / 0.026) ** 2) * front
        d = smax(d, -self.nostrils(P), 0.010)
        if p.get('age'):
            ax, z = np.abs(P[:, 0]), P[:, 2]; fr = front * p['age']
            def crease(pts, w, dep):                 # a soft line pressed into the skin along points (x, z)
                pts = np.asarray(pts, F); best = np.full(len(P), 9., F); pos = np.zeros(len(P), F); L = len(pts) - 1
                for i in range(L):
                    a, b = pts[i], pts[i + 1]; ab = b - a; t = np.clip(((ax - a[0]) * ab[0] + (z - a[1]) * ab[1]) / (ab @ ab), 0, 1)
                    q = np.hypot(ax - a[0] - t * ab[0], z - a[1] - t * ab[1]); m = q < best; best = np.where(m, q, best); pos = np.where(m, (i + t) / L, pos)
                return dep * np.exp(-(best / w) ** 2) * np.sin(np.pi * np.clip(pos * .96 + .02, 0, 1)) ** .6
            d = d + fr * crease([(.050, -.185), (.085, -.215), (.122, -.262), (.138, -.318)], .0100, .0075)
            ex, ez = p['eye_x'], p['eye_z']
            for k, (dz0, dz1) in enumerate(((.030, .062), (.002, .008), (-.026, -.046))):
                d = d + fr * crease([(ex + .128, ez + dz0), (ex + .160, ez + .5 * (dz0 + dz1) + .002), (ex + .190, ez + dz1)], .0050, .0034)
            d = d + fr * crease([(ex - .075, ez - .098), (ex + .0, ez - .128), (ex + .085, ez - .105)], .0085, .0048)
            for zz, w in ((.262, .15), (.296, .12)): d = d + fr * crease([(0.0, zz - .004), (w * .5, zz + .002), (w, zz - .006)], .0060, .0026) * 1.0
        d = smin(d, self.ear(P), 0.018)
        # lids: skin laid over the eyeballs
        R = p['eye_r']
        for side in (-1, 1):
            az, el, r = self.eye_co(P, side)
            near = (r < R * 2.2) & (P[:, 1] < 0)
            d = smin(d, np.where(near, r - (R + p['lid']), 9), 0.040)
            t = np.clip(az / p['ap_a'], -1.25, 1.25)
            cr = self.up(np.clip(t, -1, 1)) + p['crease'] * (1 - 0.35 * t * t)
            near2 = near * _S((r - R * 1.18) / (R * 0.45))
            g = np.exp(-((el - cr) / 0.060) ** 2) * _S((np.abs(t) - 0.65) / 0.55) * near2
            d = d + p['crease_d'] * g
            cr = self.lo(np.clip(t, -1, 1)) - 0.20
            g = np.exp(-((el - cr) / 0.07) ** 2) * _S((np.abs(t) - 0.5) / 0.6) * near2
            d = d + 0.0016 * g
            d = smax(d, -(r - (R + 0.003)), 0.003)
            a2 = self.eye_tab(az, el) * R
            d = smax(d, -np.where(near, np.maximum(a2, r - 1.7 * R), 9), 0.010)
        # mouth hole and the room behind it
        hole = smax(ap, P[:, 1] + 0.26, 0.01)
        room = ellipsoid(P, (0, -0.265, p['mouth_z'] - 0.008), (0.115, 0.075, 0.062))
        d = smax(d, -smin(hole, room, 0.02), 0.006)
        return d

    # ---------------------------------------------------------------- moving the face
    def _ysurf(self):
        """front surface depth y(x, z) of the soft face, for sliding lips over the cheeks"""
        n = 151; self._yn = n; self._ye = 0.50
        g = np.linspace(-self._ye, self._ye, n)
        X, Z = np.meshgrid(g, g, indexing='ij')
        y = np.full(X.size, -0.62, F); P = np.stack([X.ravel(), y, Z.ravel() + self.p['mouth_z'] * 0], 1).astype(F)
        for _ in range(60):
            d = self.soft(P); P[:, 1] += np.clip(d * 0.7, -0.05, 0.05)
            P[:, 1] = np.minimum(P[:, 1], -0.05)
        self.YS = P[:, 1].reshape(n, n)

    def ysurf(self, x, z):
        s = (self._yn - 1) / (2 * self._ye)
        return map_coordinates(self.YS, [(x + self._ye) * s, (z + self._ye) * s], order=1, mode='nearest')

    MOUTHS = dict(
        # a: half width, u: upper opening, l: lower opening, lift: corners up, sag: line bends down, pout, jaw
        rest=dict(a=0.080, u=-.001, l=-.001, lift=0.010, sag=0.004, pout=0, jaw=0, cheek=0.0),
        smile=dict(a=0.112, u=-.001, l=-.001, lift=0.030, sag=0.012, pout=0, jaw=0, cheek=0.55),
        open=dict(a=0.116, u=0.006, l=-0.072, lift=0.030, sag=0.0, pout=0, jaw=0.030, cheek=1.0),
        sing0=dict(a=0.062, u=0.002, l=-0.012, lift=0.008, sag=0.0, pout=0.010, jaw=0.004, cheek=0.15),
        sing=dict(a=0.064, u=0.016, l=-0.070, lift=0.006, sag=0.0, pout=0.012, jaw=0.032, cheek=0.25),
        blow=dict(a=0.030, u=0.006, l=-0.010, lift=0.0, sag=0.0, pout=0.026, jaw=0.006, cheek=0.1, puff=1),
    )

    def mouth_state(self, face):
        m = face.get('mouth', 'smile'); o = float(face.get('mouth_open', 1.0 if m in ('open', 'sing') else 0))
        M = self.MOUTHS
        if m == 'sing': a, b = M['sing0'], M['sing']
        elif m == 'open': a, b = M['smile'], M['open']
        else: a = b = M[m]; o = 0
        r = {k: a.get(k, 0) + (b.get(k, 0) - a.get(k, 0)) * o for k in set(a) | set(b)}
        return r

    def mouth_curves(self, s):
        """target edges as functions of t=-1..1"""
        mid = lambda t: s['lift'] * np.abs(t) ** 1.7 - s['sag'] * np.maximum(1 - t * t, 0)
        pw = lambda t, q: np.maximum(1 - np.abs(t) ** 2.4, 0) ** q
        up = lambda t: mid(t) + s['u'] * pw(t, 0.7)
        lo = lambda t: mid(t) + s['l'] * pw(t, 0.62)
        return mid, up, lo

    def eye_curves(self, face):
        """target lid edges as functions of t; returns (up, lo)"""
        p = self.p
        e = face.get('eyes', 'open'); b = float(face.get('blink', 0)); tl = p['ap_tilt']
        wide = float(face.get('wide', 0)); sq = float(face.get('squint', 0))
        up0 = lambda t: self.up(t) + 0.10 * wide * np.maximum(1 - t * t, 0)
        lo0 = lambda t: self.lo(t) + 0.28 * sq * np.maximum(1 - t * t, 0)
        if e == 'happy':
            line = lambda t: 0.30 * np.maximum(1 - t * t, 0) - 0.13 + tl * t
        else:
            line = lambda t: -0.27 * np.maximum(1 - np.abs(t) ** 2.2, 0) + tl * t
        k = 1.0 if e in ('happy', 'closed') else b
        # lids follow the look up / down a little
        ly = float(face.get('look', (0, 0))[1]) * 0.16 * (1 - k)
        env = lambda t: np.maximum(1 - t * t, 0)
        up = lambda t: (1 - k) * up0(t) + k * (line(t) - 0.006) + ly * env(t)
        lo = lambda t: (1 - k) * lo0(t) + k * (line(t) + 0.006) + ly * 0.5 * env(t)
        return up, lo

    def deform(self, X, face, N=None, lids=True, mouth=True):
        """X rest positions (head units) -> moved positions"""
        p = self.p; X = X.astype(F); Y = X.copy()
        if mouth:
            s = self.mouth_state(face)
            a0, a1 = p['mouth_a'], s['a']
            mid, U1, L1 = self.mouth_curves(s)
            x, z = X[:, 0], X[:, 2] - p['mouth_z']; ax = np.abs(x)
            fr = _S((X[:, 1] + 0.17) / 0.10) * (X[:, 2] < 0.05)
            sel = np.flatnonzero((fr > 0) & (ax < 0.36))
            x, z, ax, w = x[sel], z[sel], ax[sel], fr[sel]
            t = np.clip(x / a0, -1, 1)
            out = _S((ax - a0) / 0.17)
            x1 = np.where(ax < a0, x * a1 / a0, x + np.sign(x) * (a1 - a0) * out)
            x1 = x + (x1 - x) * _S((np.abs(z + 0.01) - 0.045) / 0.10)
            u, l = self.mu(t), self.ml(t)
            u1, l1 = U1(t) * out, L1(t) * out
            jaw = -s['jaw'] * _S((ax - 0.05) / 0.28)
            du, dl = u1 - u, l1 - l
            k = np.clip((z - l) / np.maximum(u - l, 1e-5), 0, 1)
            inner = l1 + (u1 - l1) * k
            z1 = np.where(z > u, z + du * _S((z - u) / 0.115),
                          np.where(z < l, z + (dl * _S((l - z) / 0.155) + jaw * sm(0.0, 0.11, l - z)) * _S((-z - 0.155) / 0.10), inner))
            near = np.maximum(_S((np.maximum(z - u, l - z) - 0.005) / 0.05), 0) * _S((ax - a0) / 0.06)
            dy = self.ysurf(x1, z1 + p['mouth_z']) - self.ysurf(x, z + p['mouth_z'])
            dy = dy * _S((X[sel, 1] + 0.17) / 0.1) * _S((ax - 0.13) / 0.12)
            # corners press into the cheek a little, lips push forward when singing / blowing
            dimple = 0.010 * s['cheek'] * np.exp(-((ax - a0 * 1.12) / 0.022) ** 2 - ((z - 0.0) / 0.03) ** 2)
            Y[sel, 0] = x + (x1 - x) * w
            Y[sel, 1] = X[sel, 1] + (dy - s['pout'] * near + dimple) * w
            Y[sel, 2] = X[sel, 2] + (z1 - z) * w
            # cheeks
            cz = -0.205; cx = 0.225
            g = np.exp(-((np.abs(X[:, 0]) - cx) / 0.085) ** 2 - ((X[:, 2] - cz) / 0.075) ** 2) * _S((X[:, 1] + 0.12) / 0.15)
            ch = s['cheek']; pf = s.get('puff', 0)
            Y[:, 1] -= g * (0.013 * ch + 0.008 * pf); Y[:, 2] += g * 0.014 * ch
            Y[:, 0] += np.sign(X[:, 0]) * g * (0.007 * ch)
            g2 = np.exp(-((np.abs(X[:, 0]) - 0.20) / 0.08) ** 2 - ((X[:, 2] + 0.31) / 0.07) ** 2) * _S((X[:, 1] + 0.1) / 0.15)
            Y[:, 1] -= g2 * 0.020 * pf; Y[:, 0] += np.sign(X[:, 0]) * g2 * 0.022 * pf
        if lids:
            U1, L1 = self.eye_curves(face)
            R = p['eye_r']; A = p['ap_a']
            for side in (-1, 1):
                az, el, r = self.eye_co(Y, side)
                w = _S((r - R * 1.25) / (R * 0.75)) * (Y[:, 1] < 0)
                sel = np.flatnonzero((w > 0) & (np.abs(az) < A * 1.6) & (np.abs(el) < 1.5))
                a, e, rr, ww = az[sel], el[sel], r[sel], w[sel]
                t = np.clip(a / A, -1, 1)
                out = _S((np.abs(a) - A) / (A * 0.5))
                u, l, u1, l1 = self.up(t), self.lo(t), U1(t), L1(t)
                du, dl = (u1 - u) * out, (l1 - l) * out
                k = np.clip((e - l) / np.maximum(u - l, 1e-5), 0, 1)
                fu, fl = _S((e - u) / 0.62), _S((l - e) / 0.55)
                e1 = np.where(e > u, e + du * fu, np.where(e < l, e + dl * fl, l + dl + (u + du - l - dl) * k))
                mv = np.clip(np.abs(e1 - e) * 2.2, 0, 1)
                lim = R + p['lid'] * 1.05
                r1 = np.where(rr > lim, rr + (lim - rr) * mv, rr)
                Z = self.eye_pt(a, e + (e1 - e) * ww, rr + (r1 - rr) * ww, side)
                Y[sel] = Z
        return Y


# ==================================================================== pieces that sit on the face
def tube_mesh(C, B, N, prof_w, prof_h, prof, close_ends=True):
    """sweep a closed profile (K x 2: across, up) along centres C with frames B (across), N (up)"""
    n, K = len(C), len(prof)
    V = (C[:, None] + B[:, None] * (prof[None, :, 0:1] * prof_w[:, None, None])
         + N[:, None] * (prof[None, :, 1:2] * prof_h[:, None, None])).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
    Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
    return V.astype(F), Q


class FaceParts:
    """eyeballs, highlights, lashes, brows, teeth, tongue: fixed topology, positions follow the face state"""
    def __init__(self, face):
        self.f = face; p = face.p
        # eyeball grid round the gaze axis
        ia = p['iris']
        ang = np.concatenate([np.linspace(0, ia, 14), np.linspace(ia, np.pi, 26)[1:]])
        self.ang = ang; self.nphi = 48
        phi = np.linspace(0, 2 * np.pi, self.nphi, endpoint=False)
        A, Ph = np.meshgrid(ang, phi, indexing='ij')
        self.A, self.Ph = A.ravel(), Ph.ravel()
        n, K = len(ang), self.nphi
        i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
        self.eyeQ = np.stack([i * K + j, (i + 1) * K + j, (i + 1) * K + j2, i * K + j2], -1).reshape(-1, 4)
        self.eye_uv = np.stack([0.5 + self.A / np.pi * np.cos(self.Ph) * 0.5, 0.5 + self.A / np.pi * np.sin(self.Ph) * 0.5], 1)

    def eyeball(self, side, look=(0, 0)):
        p = self.f.p; E, f, u = self.f.eye_frame(side); R = p['eye_r']
        lx, lz = look
        # look x > 0 = towards the character's left (+x); cancel the outward turn so both eyes meet
        ax = np.radians(-side * p['eye_yaw'] * 0.72) + 0.42 * lx * 1.0
        el = 0.34 * lz - 0.02
        fw = np.array([0, -1, 0], float)
        y = np.radians(side * p['eye_yaw']) + ax
        fw = np.array([np.sin(y) * np.cos(el), -np.cos(y) * np.cos(el), np.sin(el)])
        rt = np.cross(fw, [0, 0, 1]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
        ia = p['iris']
        r = R * (1 + 0.030 * np.maximum(1 - (self.A / (ia * 1.02)) ** 2, 0))
        V = E + (r * np.cos(self.A))[:, None] * fw + (r * np.sin(self.A) * np.cos(self.Ph))[:, None] * rt \
            + (r * np.sin(self.A) * np.sin(self.Ph))[:, None] * up
        return V.astype(F), self.eyeQ

    def glints(self, side, face):
        """two small painted lights on the eye, fixed towards the viewer's upper left"""
        R = self.f.p['eye_r']; lk = face.get('look', (0, 0)); out = []; Qs = []; o = 0
        cx = side * (-lk[0] * 0.25) * -1
        for dx, dz, sx, sz in ((-0.20, 0.215, 0.118, 0.138), (0.17, -0.20, 0.052, 0.052)):
            az0 = side * (dx + lk[0] * 0.30) - 0.06 * 1; el0 = dz + lk[1] * 0.20
            rr = np.array([0, .35, .7, 1.0]); ph = np.linspace(0, 2 * np.pi, 24, endpoint=False)
            a = (az0 + rr[:, None] * np.cos(ph) * sx).ravel(); e = (el0 + rr[:, None] * np.sin(ph) * sz).ravel()
            h = (1.0365 - 0.010 * (rr[:, None] ** 2 + 0 * ph).ravel()) * R + 0.0012
            V = self.f.eye_pt(a, e, h, side)
            n, K = 4, 24
            i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
            Q = np.stack([i * K + j, (i + 1) * K + j, (i + 1) * K + j2, i * K + j2], -1).reshape(-1, 4)
            if side < 0: Q = Q[:, ::-1]
            out.append(V); Qs.append(Q + o); o += len(V)
        return np.concatenate(out), np.concatenate(Qs)

    def lashes(self, side, face):
        """a clean tapered lid line plus a few separate curved lashes at the outer half"""
        f, p = self.f, self.f.p; A = p['ap_a']; R = p['eye_r']; L = p['lash']
        up, lo = f.eye_curves(face); down = np.clip(1 - (up(np.zeros(1)) - lo(np.zeros(1)))[0] / 0.5, 0, 1)
        n = 49; t = np.linspace(-0.97, 1.05, n); tc = np.clip(t, -1, 1); az = t * A; el = up(tc); g = (t + 0.97) / 2.02
        th = (0.022 + (0.018 + 0.032 * L) * g ** 1.2) * sm(-0.98, -0.45, t) * (0.25 + 0.75 * sm(1.06, 0.80, t)) + 0.003
        r0 = R + p['lid']; V = []
        wing = 0.05 * L * sm(0.72, 1.05, t)
        V.append(f.eye_pt(az, el - 0.016, np.full(n, r0 - 0.016), side))
        V.append(f.eye_pt(az, el - 0.020, np.full(n, r0 + 0.0015), side))
        V.append(f.eye_pt(az, el + th * 0.4 + wing * 0.5 * (1 - 2 * down), np.full(n, r0 + 0.0065), side))
        V.append(f.eye_pt(az, el + th + wing * (1 - 2 * down), np.full(n, r0 + 0.002), side))
        V.append(f.eye_pt(az, el + th, np.full(n, r0 - 0.012), side))
        V = np.stack(V, 1).reshape(-1, 3); K = 5
        i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
        Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
        Vs, Qs, o = [V], [Q], len(V)
        if L > 0.3:
            for tt, ln in ((-0.10, .040), (0.16, .055), (0.40, .070), (0.62, .085), (0.82, .095), (0.97, .090)):
                ln = ln * L; m = 8; s = np.linspace(0, 1, m); gt = np.clip((tt + 0.97) / 2.02, 0, 1)
                e0 = up(np.array([tt]))[0]
                a = tt * A + ln * (0.1 + 0.9 * gt) * s + 0.0 * s; ud = (1 - 1.9 * down)
                e = e0 + 0.006 + ln * ((0.9 - 0.45 * gt) * s ** 1.5) * ud - (1 - ud) * 0.0
                rr = r0 + 0.001 + ln * R * 2.4 * s * (1 - 0.25 * s)
                C = f.eye_pt(a, e, rr, side); w = 0.0052 * (1 - s) ** 0.8 * (0.7 + 0.5 * L) + 0.0004
                T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
                U = np.cross(T, [0, 0, 1.0]); U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9; B = np.cross(U, T)
                ph = np.linspace(0, 2 * np.pi, 7, endpoint=False); K = 7
                Vt = (C[:, None] + (U[:, None] * np.cos(ph)[None, :, None] + B[:, None] * np.sin(ph)[None, :, None]) * w[:, None, None]).reshape(-1, 3)
                i, j = np.meshgrid(np.arange(m - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
                Vs.append(Vt); Qs.append(np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4) + o); o += len(Vt)
        V, Q = np.concatenate(Vs), np.concatenate(Qs)
        if side < 0: Q = Q[:, ::-1]
        return V.astype(F), Q

    def brow(self, side, face):
        f, p = self.f, self.f.p
        b = face.get('brows', (0, 0))           # (raise, inner raise)
        if np.ndim(b) == 0: b = (b, 0)
        n = 34; s = np.linspace(0, 1, n); w = p['brow_w']
        x = p['brow_x'] - w * 0.98 + 2 * w * s
        ch = f.mouth_state(face)['cheek'] * 0.010
        z = p['brow_z'] + p['brow_arch'] * (1 - ((s - 0.58) / 0.58) ** 2) + b[0] * 0.045 + b[1] * 0.045 * (1 - s) ** 1.5 + ch
        h = p['brow_t'] * (0.25 + 0.75 * sm(-0.03, 0.26, s)) * (1 - s ** 2.1) ** 0.8 + 0.0010
        y = f.ysurf(x, z)
        e = 0.01
        nx = -(f.ysurf(x + e, z) - f.ysurf(x - e, z)) / (2 * e); nz = -(f.ysurf(x, z + e) - f.ysurf(x, z - e)) / (2 * e)
        N = np.stack([-nx, -np.ones(n), -nz], 1); N[:, 0] = nx * 1; N[:, 2] = nz * 1
        N = np.stack([nx * 1.0, -np.ones(n), nz * 1.0], 1) * np.array([-1, 1, -1]); N /= np.linalg.norm(N, axis=1, keepdims=True)
        C = np.stack([x, y, z], 1)
        T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
        B = np.cross(N, T); B /= np.linalg.norm(B, axis=1, keepdims=True); B *= np.sign(B[:, 2:3])
        K = 18; ph = np.linspace(0, 2 * np.pi, K, endpoint=False)
        prof = np.stack([np.cos(ph), np.where(np.sin(ph) > 0, np.sin(ph), 0.5 * np.sin(ph))], 1)
        C = C + N * 0.002
        V, Q = tube_mesh(C, B, N, h, np.minimum(h * 0.50, 0.0068), prof)
        # fine hairs running outwards, fanned a little
        V = V.reshape(n, K, 3); c = np.cos(ph); up_ = np.maximum(np.sin(ph), 0)
        r = np.sin((c[None] * 2.3 - s[:, None] * 2.2) * 2 * np.pi) * up_[None] * np.minimum(1, h / 0.010)[:, None]
        V = V + N[:, None] * (r * 0.0011)[:, :, None]
        V = V.reshape(-1, 3)
        if side < 0: V[:, 0] *= -1; Q = Q[:, ::-1]
        return V.astype(F), Q[:, ::-1]

    def teeth(self, face):
        p = self.f.p; n = 41; ph = np.linspace(-1.15, 1.15, n)
        ra, rb = 0.098, 0.060; y0 = self.f.ysurf(np.zeros(1), np.full(1, p['mouth_z']))[0] + 0.030 + rb
        x = ra * np.sin(ph); y = y0 - rb * np.cos(ph)
        g = 0.0026 * np.abs(np.cos(ph * 5.4 + np.pi / 2)) ** 6        # grooves between teeth
        zt = 0.036 * np.ones(n); zb = -0.011 + 0.020 * (ph / 1.15) ** 2 + 0.0035 * np.abs(np.cos(ph * 5.4 + np.pi / 2)) ** 5
        r = np.stack([np.sin(ph), -np.cos(ph)], 1)
        rows = []
        for a, out in ((0, 0.0), (0.45, 0.004), (0.85, 0.004), (1.0, 0.0015), (1.0, -0.006), (0.0, -0.010)):
            z = zt + (zb - zt) * a + p['mouth_z']
            o = out - g * (1 if out > 0 else 0)
            rows.append(np.stack([x + r[:, 0] * o, y + r[:, 1] * o, z], 1))
        V = np.stack(rows, 1).reshape(-1, 3); K = len(rows)
        i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
        Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
        # slide back / up when the mouth is small so nothing shows through the lips
        s = self.f.mouth_state(face); V[:, 2] += 0.012 * max(0, (0.10 - s['a']) / 0.04) * (s['a'] < 0.1)
        V[:, 0] *= min(1, s['a'] / 0.100 + 0.05)
        return V.astype(F), Q

    def tongue(self, face):
        p = self.f.p; s = self.f.mouth_state(face); n, K = 14, 24
        th = np.linspace(0.02, np.pi - 0.02, n); ph = np.linspace(0, 2 * np.pi, K, endpoint=False)
        T, Ph = np.meshgrid(th, ph, indexing='ij')
        x = 0.060 * np.sin(T) * np.cos(Ph); z = 0.030 * np.sin(T) * np.sin(Ph); y = -0.065 * np.cos(T)
        z = z - 0.007 * np.exp(-(x / 0.012) ** 2) * (z > 0)
        V = np.stack([x, y - 0.262, z + p['mouth_z'] - 0.040 + s['l'] * 0.40 - s['jaw'] * 0.3 + 0.012], -1).reshape(-1, 3)
        i, j = np.meshgrid(np.arange(n - 1), np.arange(K), indexing='ij'); j2 = (j + 1) % K
        Q = np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)
        return V.astype(F), Q


def srgb(h):
    """'#rrggbb' -> linear rgb"""
    h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def mixc(C, col, w):
    return C + (np.asarray(col) - C) * w[:, None]


def paint_skin(face, X, skin='#f3c3a2', warm='#d9745a', lip='#d17c6e', blush=0.50, lid='#c77f6e', lipw=0.62, age=0.0):
    """colour per vertex (linear) from rest positions in head units, and a mask for the inside of the mouth"""
    p = face.p; x, y, z = X[:, 0], X[:, 1], X[:, 2]; ax = np.abs(x); fr = y < -0.1
    C = np.tile(srgb(skin), (len(X), 1)); W = srgb(warm)
    n = 0.5 + 0.5 * noise3(X, 16, 5)
    C = C * (0.97 + 0.05 * n)[:, None]
    # a soft vertical change: forehead lighter, lower face warmer
    C = mixc(C, srgb(skin) * [1.02, 0.94, 0.90], 0.5 * sm(0.05, -0.45, z))
    # round blush on the cheeks, nose tip, ears, chin, knuckles warm
    g = np.exp(-(((ax - 0.235) / 0.098) ** 2 + ((z + 0.205) / 0.075) ** 2) ** 1.25) * fr
    C = mixc(C, W, blush * g)
    C = mixc(C, W, 0.40 * np.exp(-((x / 0.045) ** 2 + ((z - p['nose_z']) / 0.045) ** 2)) * (y < p['nose_y'] + 0.06))
    C = mixc(C, W, 0.42 * sm(p['ear_out'] - 0.005, p['ear_out'] + 0.05, ax) * (np.abs(y - p['ear_y']) < 0.14))
    C = mixc(C, W, 0.14 * np.exp(-((x / 0.07) ** 2 + ((z + 0.44) / 0.05) ** 2)))
    # eyelids: warmer, deeper towards the lashes and in the crease
    for side in (-1, 1):
        az, el, r = face.eye_co(X, side); R = p['eye_r']; near = (r < R * 1.45) & fr
        t = np.clip(az / p['ap_a'], -1.3, 1.3); u = face.up(np.clip(t, -1, 1)); l = face.lo(np.clip(t, -1, 1))
        d = np.maximum(el - u, l - el)
        C = mixc(C, srgb(lid), near * 0.55 * np.exp(-(np.maximum(el - u, 0) / 0.20) ** 2) * (el > (u + l) / 2) * _S((np.abs(t) - 0.9) / 0.5))
        C = mixc(C, srgb(lid) * 0.8, near * 0.5 * np.exp(-((el - u - p['crease']) / 0.055) ** 2) * _S((np.abs(t) - 0.6) / 0.5))
        C = mixc(C, srgb(lid), near * 0.35 * np.exp(-(np.maximum(l - el, 0) / 0.09) ** 2) * (el < (u + l) / 2) * _S((np.abs(t) - 0.9) / 0.4))
    # lips
    ap = face.mouth_tab(x, z - p['mouth_z']); mz = z - p['mouth_z']
    rl = np.where(mz > 0, p['lip_u'], p['lip_l']) * (0.5 + 0.5 * _S((ax - 0.3 * p['mouth_a']) / p['mouth_a']))
    w = sm(rl * 2.2, rl * 1.2, ap) * fr
    C = mixc(C, srgb(lip), lipw * w)
    C = mixc(C, srgb(lip) * 0.55, 0.75 * sm(0.006, -0.002, ap) * fr)
    # warm dark in the creases: nostrils, under the nose, under the lower lip, behind the ears
    C = mixc(C, W * 0.35, 0.7 * np.exp(-((ax - 0.0185) / 0.011) ** 2 - ((z - p['nose_z'] + 0.034) / 0.010) ** 2) * (y < -0.33))
    C = mixc(C, W * 0.8, 0.22 * np.exp(-((mz + 0.072) / 0.018) ** 2 - (x / 0.07) ** 2) * fr)
    inside = sm(0.0, -0.006, ap) * (y < 0) * sm(-0.375, -0.34, y) 
    room = (ellipsoid(X, (0, -0.265, p['mouth_z'] - 0.008), (0.125, 0.085, 0.072)) < 0) & (np.abs(mz) < 0.08) & (y > -0.345)
    inside = np.maximum(inside, room * 1.0)
    C = mixc(C, srgb('#a8423f'), inside)
    return C, inside


def iris_image(kind='brown', n=768):
    """eye texture (azimuthal map: centre = gaze). painted iris with fibres, ring, pupil and a warm white"""
    cols = dict(brown=('#1f0d07', '#55290f', '#98592a'), hazel=('#2b1a0d', '#66451f', '#a87b38'),
                green=('#1e2a1a', '#4d6a35', '#9aab55'), blue=('#14263c', '#3c668c', '#8fb9cf'), grey=('#22303a', '#58707c', '#a5bcc2'))[kind]
    dk, md, lt = [srgb(c) for c in cols]
    g = (np.arange(n) + 0.5) / n * 2 - 1; Xg, Yg = np.meshgrid(g, -g)
    ang = np.sqrt(Xg ** 2 + Yg ** 2) * np.pi; ph = np.arctan2(Yg, Xg)
    return ang, ph, dk, md, lt


def paint_eye(kind, iris, pupil, n=768):
    ang, ph, dk, md, lt = iris_image(kind, n)
    q = ang / iris; rnd = np.random.RandomState(1)
    fib = sum(np.sin(ph * k + rnd.uniform(0, 6.3)) * rnd.uniform(.4, 1) for k in (23, 37, 41, 59, 71, 97, 113)) / 4.0
    sy = np.sin(ph)
    white = srgb('#f7f1ea')[None, None] * np.ones(ang.shape + (1,))
    white = white + (srgb('#e9b9a6') - white) * (0.55 * sm(iris * 1.15, iris * 2.3, ang))[..., None]
    k = np.clip(0.50 - 0.62 * sy * (0.35 + 0.65 * q) + 0.10 * fib, 0, 1)            # light pools at the bottom
    col = np.where((k < .5)[..., None], dk + (md - dk) * (k * 2)[..., None], md + (lt - md) * (k * 2 - 1)[..., None])
    col = col * (1 - 0.72 * sm(0.80, 1.0, q + 0.01 * fib))[..., None]                # dark outer ring
    pu = pupil / iris
    col = col + (dk * 0.10 - col) * sm(pu * 1.13, pu * 0.93, q + 0.008 * fib)[..., None]
    a = sm(1.035, 0.985, q)[..., None]
    im = white + (col - white) * a
    return np.clip(im, 0, 1)
