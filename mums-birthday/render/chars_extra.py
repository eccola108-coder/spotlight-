"""Sashes, collars, aprons, bows, glasses, jewellery: small sculpted pieces placed on the clothes."""
import numpy as np
from chars_sdf import *
from chars_face import srgb, mixc
from chars_cloth import *
from chars_body import unit, V3
import chars_hair as HR


def one(s, n, *bw):
    from chars_build import one_bone
    return one_bone(s.body, n, *bw)


def put(s, name, V, Q, W, mat, col, corr=0, rib=None, uv=None):
    V = np.asarray(V, F); c = np.tile(srgb(col), (len(V), 1)) if isinstance(col, str) else col
    if isinstance(W, tuple): W = one(s, len(V), *W)
    if uv is None: uv = np.stack([V[:, 0] - V[:, 1], V[:, 2]], 1)
    s.add(name, V, Q, W, mat, uv=uv, col=c, attrs=dict(rest=V, rib=np.zeros(len(V)) if rib is None else rib), corr=corr)


def join(items):
    Vs, Qs, n = [], [], 0
    for V, Q in items: Vs.append(V); Qs.append(Q + n); n += len(V)
    return np.concatenate(Vs), np.concatenate(Qs)


def dome(c, n, r, h, up=(0, 0, 1), sq=1.0, holes=0, K=24):
    """a small rounded disc (button, brooch stone) standing on a surface with normal n"""
    n = unit(n); u = unit(np.cross(up, n)); v = np.cross(n, u); a = np.array([0, .25, .5, .72, .86, .95, 1, .98, .9]); z = np.array([.86, .88, .9, .98, 1, .85, .5, .15, -.2])
    ph = np.linspace(0, 2 * np.pi, K, endpoint=False)
    V = (np.asarray(c)[None, None] + (a[:, None] * np.cos(ph) * r)[..., None] * u + (a[:, None] * np.sin(ph) * r * sq)[..., None] * v + (z * h)[:, None, None] * n).reshape(-1, 3)
    Q = grid_quads(len(a), K); return V.astype(F), Q


def ball(c, r, n=12, K=18, sc=(1, 1, 1)):
    th = np.linspace(0.02, np.pi - .02, n); ph = np.linspace(0, 2 * np.pi, K, endpoint=False); T, P = np.meshgrid(th, ph, indexing='ij')
    V = np.stack([np.sin(T) * np.cos(P) * sc[0], np.sin(T) * np.sin(P) * sc[1], np.cos(T) * sc[2]], -1).reshape(-1, 3) * r + np.asarray(c)
    return V.astype(F), grid_quads(n, K)[:, ::-1] * 1


def sweep(C, N, w, h, K=10, sharp=.7):
    n = len(C); C = np.asarray(C, float); N = np.tile(N, (n, 1)) if np.ndim(N) == 1 else np.asarray(N, float); T, N, B = HR.frames(C, N)
    w = np.broadcast_to(w, n); h = np.broadcast_to(h, n); ph = np.linspace(0, 2 * np.pi, K, endpoint=False); c = np.cos(ph); z = np.sin(ph)
    c = np.sign(c) * np.abs(c) ** sharp; z = np.sign(z) * np.abs(z) ** sharp
    V = C[:, None] + B[:, None] * (c[None] * w[:, None])[..., None] + N[:, None] * (z[None] * h[:, None])[..., None]
    V = np.concatenate([V.reshape(-1, 3), C[:1], C[-1:]]); j = np.arange(K); j2 = (j + 1) % K
    Q = np.concatenate([grid_quads(n, K), np.stack([np.full(K, n * K), j2, j, np.full(K, n * K)], 1), np.stack([np.full(K, n * K + 1), (n - 1) * K + j, (n - 1) * K + j2, np.full(K, n * K + 1)], 1)])
    return V.astype(F), Q[:, ::-1]


def band(loft, z0, z1, off, t, fold=.0015, n=160, m=12, seed=0, tilt=0.):
    """a sash round the waist: soft cross folds, rounded edges"""
    th = np.linspace(0, 2 * np.pi, n, endpoint=False); q = np.linspace(0, 1, m); R = []
    for k in range(m):
        z = np.full(n, z0 + (z1 - z0) * q[k], F) + tilt * np.sin(th); r, yc = loft.radius(z, th)
        f = fold * (np.sin(q[k] * 17 + np.sin(th * 2 + seed) * 2.2) + .5 * np.sin(q[k] * 31 + th * 3))
        e = off + t * np.sin(np.pi * np.clip(q[k], .0, 1)) ** .35 + f * np.sin(np.pi * q[k]); R.append(np.stack([np.cos(th) * (r + e), yc + np.sin(th) * (r + e), z], 1))
    for k in (m - 1, 0):
        z = np.full(n, z0 + (z1 - z0) * q[k], F) + tilt * np.sin(th); r, yc = loft.radius(z, th); R.append(np.stack([np.cos(th) * (r - .004), yc + np.sin(th) * (r - .004), z], 1))
    V = np.concatenate(R); Q = grid_quads(len(R), n); Q = np.concatenate([Q, np.stack([(len(R) - 1) * n + np.arange(n), (len(R) - 1) * n + (np.arange(n) + 1) % n, (np.arange(n) + 1) % n, np.arange(n)], 1)])
    uv = np.stack([np.tile(th * .11, len(R)), V[:, 2]], 1); return V.astype(F), Q, uv


def on_surface(f, P, off=0., n=14, step=.8):
    """slides points onto the surface f = off; returns points, normals"""
    P = np.asarray(P, F).copy()
    for _ in range(n):
        N = normals(f, P, 1e-3); P -= N * ((f(P) - off) * step)[:, None]
    return P, normals(f, P, 1e-3)


def frame_to(V, c, x, z, size=1.):
    """own frame (x across, z up, -y to the viewer) -> world"""
    x = unit(x); z = unit(np.asarray(z, float) - x * (np.asarray(z, float) @ x)); y = np.cross(z, x); return (V * size) @ np.stack([x, y, z]) + np.asarray(c)


# ================================================================= per person
def extras(s):
    fn = globals().get(f'{s.p.get("extra", s.name)}_{s.outfit}')
    for k in ('collar', 'sash', 'waistcoat', 'shawl', 'apron', 'buttons'):
        if k in s.o: globals()['do_' + k](s, s.o[k])
    if fn: fn(s)


def girl_bows(s, col):
    rnd = np.random.RandomState(2); it = []
    for sd in (-1, 1):
        B, Q = HR.bow(.056, rnd); c = np.array([.332 * sd, -.285, -1.275]); it.append((frame_to(B, c, (1, .25 * sd, .0), (0, 0, 1)), Q))
        th = np.linspace(0, 2 * np.pi, 25)[:-1]
        V, Q = ring((.332 * sd, -.245, -1.27), np.eye(3), .040, .040, .018, n=28, K=8, flat=1.3); it.append((V, Q))
    V, Q = join(it); put(s, 'ribbons', s.h2w(V), Q, (('chest', 1),), 'satin', col)


def girl_home(s): girl_bows(s, '#d99a3d')


def girl_party(s):
    girl_bows(s, '#d9a24a'); rnd = np.random.RandomState(6); B, Q = HR.bow(.170, rnd); c = s.skull.pt(np.array([2.85]), np.array([.62]), .085)[0]
    put(s, 'hairbow', s.h2w(frame_to(B, c, (-1, .12, 0), (0, .45, 1))), Q, (('head', 1),), 'satin', '#d9a24a')


def do_sash(s, g):
    V, Q, uv = band(s.top.loft, g['z'][0], g['z'][1], g.get('off', .004), g.get('t', .005), fold=g.get('fold', .0014)); W = s.body.weights(V)
    for S in 'LR':
        for b in ('upperarm', 'forearm', 'hand'): W[:, s.body.bi[f'{b}.{S}']] = 0
    W /= W.sum(1, keepdims=True); put(s, 'sash', V, Q, W, g.get('mat', 'satin'), g['col'], uv=uv)
    if g.get('bow'):
        rnd = np.random.RandomState(4); B, Q = HR.bow(1., rnd); z = .5 * sum(g['z']); back = g['bow'] == 'back'; a = np.pi / 2 if back else -np.pi / 2
        r, yc = s.top.loft.radius(np.array([z], F), np.array([a])); y = yc[0] + np.sin(a) * (r[0] + .014)
        V = frame_to(B, (g.get('bow_x', 0), y, z), (-1 if back else 1, 0, 0), (0, 0, 1), g.get('bow_s', .075)); put(s, 'sashbow', V, Q, (('hips', .5), ('spine', .5)), g.get('mat', 'satin'), g['col'])


def do_collar(s, g):
    """a flat round collar lying on the shoulders, open in front (and at the back)"""
    t = s.top; rx, ry = t.g['neck_r']; w = g.get('w', .034)
    def f(P):
        d, _, _ = t.outer(P); q = (P - t.neckc) @ t.neckR; a = np.arctan2(q[:, 0], -q[:, 1]); rho = np.sqrt((q[:, 0] / rx) ** 2 + (q[:, 1] / ry) ** 2 + 1e-9); e = (rho - 1) * min(rx, ry)
        ww = w * (1 + .16 * np.cos(a)) * sm(-.02, .32, np.abs(a) + .02) ** .5 * (1 if not g.get('point') else 1 + g['point'] * np.exp(-((np.abs(a) - .42) / .22) ** 2))
        sh = np.abs(d - .0045 - .003 * np.exp(-(e / .008) ** 2)) - .0032
        return smax(smax(sh, e - ww, .004), -(e - .001), .003) + 9 * (q[:, 2] < -.11)
    from chars_build import cached, QUALITY
    c = t.neckc; import chars_cloth
    X, Q = cached(f'{s.name}_{s.outfit}_collar', lambda: mesh(f, c - V3(.13, .13, .10), c + V3(.13, .13, .05), .0024 * QUALITY, relax=2, keep_largest=False), chars_cloth, do_collar, t.g, g, s.p['body'])
    put(s, 'collar', X, Q, s.body.weights(X), g.get('mat', 'woven'), g['col'], corr=3)


def do_buttons(s, g):
    it = []; f = lambda P: s.top.outer(P)[0]
    for z in g['z']:
        P, N = on_surface(f, [[g.get('x', 0), -.14, z]], g.get('off', .001)); it.append(dome(P[0], N[0], g.get('r', .0055), .0035))
    V, Q = join(it); put(s, 'buttons', V, Q, s.body.weights(V), g.get('mat', 'leather'), g['col'])


def no_arms(s, W):
    for S in 'LR':
        for b in ('upperarm', 'forearm', 'hand'): W[:, s.body.bi[f'{b}.{S}']] = 0
    return W / np.maximum(W.sum(1, keepdims=True), 1e-6)


def do_waistcoat(s, g):
    """buttoned waistcoat over the shirt: V neck, deep armholes, two points in front, a seam and a pocket edge"""
    from chars_build import cached, QUALITY
    t = s.top; A = t.A; vz, hem = g['v'], g['hem']
    def f(P):
        Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); x, y, z = Q[:, 0], P[:, 1], P[:, 2]
        d = t.loft(P); sh = capsule(Q, s.body.j['neck'] + V3(.02, .008, -.012), A + V3(-.012, .004, .004), t.g.get('yoke', .034), t.rs(np.zeros(1))[0] * .96); d = smin(d, sh, .035)
        fr = sm(.01, -.02, y)
        d = d + .0016 * np.exp(-((x - .060 - .15 * (z - hem)) / .0030) ** 2) * (1 - 0 * fr)               # darts
        sd = np.abs(d - .0088) - .0036
        sd = smax(sd, .008 * 0 + hem - .030 * fr * np.exp(-((x - .030) / .022) ** 2) - z, .005)           # points at the hem
        v = (x - .003 - .40 * np.maximum(z - vz, 0) ** .95) * .9; sd = smax(sd, np.where(y < .0, -v, -9) * 1.0, .005) if True else sd
        arm = np.sqrt(((y - A[1]) / .92) ** 2 + (z - A[2] + .006) ** 2) - g['arm']; sd = smax(sd, np.where(x > A[0] - .055, -smax(arm, (A[0] - .030) - x, .01), -9), .005)
        q = (P - t.neckc) @ t.neckR; rho = np.sqrt((q[:, 0] / (t.g['neck_r'][0] + .012)) ** 2 + (q[:, 1] / (t.g['neck_r'][1] + .010)) ** 2 + 1e-9); sd = smax(sd, -np.maximum((rho - 1) * .05, -(q[:, 2] + np.where(y < .02, .05, .004))), .005)
        # front edge: the left side lies over the right
        sd = sd + .0022 * np.exp(-((P[:, 0] + .007) / .0022) ** 2) * fr * (z < vz + .004)
        pk = np.exp(-((z - hem - .040 - .12 * (x - .06)) / .0026) ** 2) * sm(.030, .036, x) * sm(.082, .076, x) * fr; return sd + .0020 * pk
    import chars_cloth
    X, Q = cached(f'{s.name[:4]}_{s.outfit}_vest', lambda: mesh(f, (-.16, -.16, hem - .04), (.16, .16, A[2] + .07), .0026 * QUALITY, relax=2), chars_cloth, do_waistcoat, t.g, {k: v for k, v in g.items() if k != 'col'}, s.p['body'])
    s.add('waistcoat', X, Q, s.body.weights(X), g['mat'], uv=np.stack([X[:, 0], X[:, 2]], 1), col=np.tile(srgb(g['col']), (len(X), 1)), attrs=dict(rest=X, rib=np.zeros(len(X))), corr=4)
    it = []; z = vz - .012
    while z > hem + .012:
        P, N = on_surface(lambda p: t.loft(p), [[.003, -.14, z]], .0126); it.append(dome(P[0], N[0], .0058, .0032)); z -= .032
    V, Q = join(it); put(s, 'vestbuttons', V, Q, s.body.weights(V), 'gold', g['button'])


def do_bowtie(s, g):
    """two soft pillows with folds running into a knot"""
    it = []; n, K = 22, 28
    for sd in (-1, 1):
        u = np.linspace(0, 1, n); ph = np.linspace(0, 2 * np.pi, K, endpoint=False); R = []
        for q in u:
            x = .10 + .92 * q; h = (.17 + .33 * q ** .8) * (1 - .0 * q) * np.sqrt(max(1 - max(q - .86, 0) ** 2 / .0200, .05)); t = (.10 + .10 * np.sin(np.pi * q ** .8)) * np.sqrt(max(1 - max(q - .80, 0) ** 2 / .0420, .02))
            c, z = np.cos(ph), np.sin(ph); gr = 1 + .22 * np.cos(z * 9.0) * (1 - q * .55); R.append(np.stack([np.full(K, sd * x * (1 + .05 * 0)), -t * c * np.abs(c) ** -.2 * gr - .02, h * np.sign(z) * np.abs(z) ** .75], 1))
        V = np.concatenate(R + [np.array([[sd * 1.03, -.02, 0], [sd * .09, -.02, 0]])]); j = np.arange(K); j2 = (j + 1) % K
        Q = np.concatenate([grid_quads(n, K), np.stack([np.full(K, n * K), (n - 1) * K + j, (n - 1) * K + j2, np.full(K, n * K)], 1)]); it.append((V, Q if sd > 0 else Q[:, ::-1]))
    V, Q = ball((0, -.03, 0), 1, 14, 22, (.17, .17, .20)); it.append((V, Q)); B, Q = join(it)
    P, N = on_surface(lambda p: s.top.outer(p)[0], [[0, -.12, g['z']]], .010); V = frame_to(B, P[0] + N[0] * .004, (1, 0, 0), (0, .25, 1), .043)
    put(s, 'bowtie', V, Q, s.body.weights(np.repeat(P, len(V), 0)), 'satin', g['col'])


def do_shawl(s, g):
    """a knitted shawl laid round the shoulders, pointed at the back, its ends meeting in front under the brooch"""
    from chars_build import cached, QUALITY
    t = s.top; A = t.A; nz = s.body.j['neck'][2]
    k = s.o['skirt']; q = np.array(k['q']); sk = Loft(k['top'] - q * (k['top'] - k['hem']), np.array(k['w']) * .97, np.array(k['f']) * .97, np.array(k['b']) * .97, n=2.25)
    def under(P):
        d, _, _ = t.outer(P); d = smin(d, sk(P), .03); Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); br = capsule(Q, A + V3(-.03, 0, -.015), A + V3(.035, 0, -.075), .062, .060); return smin(smin(d, br, .07), t.loft(P) - .004, .03)
    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); a = np.arctan2(ax, -y)                 # 0 front, pi back
        d = under(P); fold = .0042 * np.sin(z * 92 + 2.2 * np.cos(a * 2.0) + 1.1 * np.sin(x * 18)) * sm(nz - .01, nz - .07, z)
        sh = np.abs(d - .012 - fold) - .0062
        low = np.interp(np.abs(a), [0, .35, .9, 1.5, 2.2, 2.8, 3.1416], [nz - .215, nz - .225, nz - .200, nz - .205, nz - .235, nz - .300, nz - .345]) + .006 * np.sin(a * 22)
        sh = smax(sh, low - z, .006)
        op = (x * 1.0 - .004 - .46 * np.maximum(z - (nz - .125), 0) ** .9, )[0]; gap = (ax - .55 * np.maximum(z - (nz - .118), 0) ** .92 - .18 * np.maximum((nz - .135) - z, 0)) * .85
        sh = smax(sh, np.where(y < 0, -gap, -9), .006)
        q = (P - t.neckc) @ t.neckR; rho = np.sqrt((q[:, 0] / .068) ** 2 + (q[:, 1] / .070) ** 2 + 1e-9); return smax(sh, -(rho - 1) * .068 - 3 * np.maximum(nz - .055 - z, 0), .006)      # the neck hole ends above the back
    import chars_cloth
    X, Q = cached(f'{s.name}_shawl', lambda: mesh(f, (-.34, -.25, nz - .38), (.34, .24, nz + .05), .0045 * QUALITY, relax=2, keep_largest=True), chars_cloth, do_shawl, t.g, s.p['body'])
    a = np.arctan2(X[:, 0], -X[:, 1]); W = s.body.weights(X); rib = np.zeros(len(X))
    low = np.interp(np.abs(a), [0, .35, .9, 1.5, 2.2, 2.8, 3.1416], [nz - .215, nz - .225, nz - .200, nz - .205, nz - .235, nz - .300, nz - .345]); col = np.tile(srgb(g['col']), (len(X), 1))
    col = mixc(col, srgb('#c98a5a'), .75 * sm(.006, .004, np.abs(X[:, 2] - low - .026)) + .75 * sm(.0035, .002, np.abs(X[:, 2] - low - .042)))
    s.add('shawl', X, Q, W, g['mat'], uv=np.stack([a * .17, X[:, 2]], 1), col=col, attrs=dict(rest=X, rib=rib), corr=6)
    # fringe
    rnd = np.random.RandomState(3); bag = HR.Bag(); th = np.linspace(-np.pi, np.pi, 92, endpoint=False); th = th[np.abs(th) > .16]
    lw = np.interp(np.abs(th), [0, .35, .9, 1.5, 2.2, 2.8, 3.1416], [nz - .215, nz - .225, nz - .200, nz - .205, nz - .235, nz - .300, nz - .345]) + .008
    P0 = np.stack([np.sin(th) * .24, -np.cos(th) * .20, lw], 1).astype(F); P, N = on_surface(under, P0, .012, 30, .7); P[:, 2] = lw
    for p, n in zip(P, N):
        l = .034 + .006 * rnd.rand(); C = np.stack([p + np.array([0, 0, .006]) + n * .001, p + n * .002 - [0, 0, .3 * l], p + n * .003 - [0, 0, .65 * l], p + n * .001 - [rnd.uniform(-.003, .003), 0, l]]); HR.lock(bag, HR.resample(C, 7), np.tile(n, (7, 1)), .0042, .0036, rnd, K=7, ridges=1, tip=.7, root=1.2, n_mid=.5)
    V, Q, uv, _ = bag.out(); put(s, 'fringe', V, Q, s.body.weights(V), 'woven', g['col'])
    P, N = on_surface(under, [[0, -.25, nz - .128]], .018, 30)
    it = [dome(P[0] + N[0] * .0, N[0], .0165, .006, sq=1.25)]; V, Q = it[0]; put(s, 'brooch', V, Q, s.body.weights(np.repeat(P, len(V), 0)), 'gold', '#e2b366')
    V, Q = dome(P[0] + N[0] * .0045, N[0], .0110, .006, sq=1.25); put(s, 'brooch_stone', V, Q, s.body.weights(np.repeat(P, len(V), 0)), 'gem', '#8a2f4a')
    it = [ball(P[0] + N[0] * .004 + np.array([np.cos(a) * .0165, 0, np.sin(a) * .0205]), .0030, 8, 10) for a in np.linspace(0, 2 * np.pi, 15)[:-1]]; V, Q = join(it); put(s, 'brooch_pearls', V, Q, s.body.weights(np.repeat(P, len(V), 0)), 'pearl', '#f5ead9')


def sheet(P, N, t, closed=False):
    """grid of points (rows x cols) -> sheet with thickness and a rounded rim"""
    n, m = P.shape[:2]; O, I = P + N * t * .5, P - N * t * .5; V = np.concatenate([O.reshape(-1, 3), I.reshape(-1, 3)]); k = n * m
    q = grid_quads(n, m, wrap=False); Q = [q, q[:, ::-1] + k]
    rim = np.concatenate([np.arange(m), m - 1 + m * np.arange(1, n), (n - 1) * m + np.arange(m - 2, -1, -1), m * np.arange(n - 2, 0, -1)]); r2 = np.roll(rim, -1); Q.append(np.stack([rim, r2, r2 + k, rim + k], 1)[:, ::-1]); return V.astype(F), np.concatenate(Q)


def do_apron(s, g):
    """bib apron: a skirt part that follows the folds, a bib with straps, a pocket, a coloured binding"""
    sk = Skirt(s.o['skirt']); G = s.o['skirt']; top, hem = G['top'], G['hem']; nu, nv = 90, 50; W = []
    u = np.linspace(-1, 1, nu); q1 = (top - g['hem']) / (top - hem); tn = lambda q: 1.05 - .0 * q
    th = -np.pi / 2 + u * 1.12; qs = np.linspace(.0, q1, nv); S, N = sk.surface(th, qs, 3)
    # round lower corners: pull the sides up
    lift = np.maximum(np.abs(u) - .55, 0) / .45; Zq = qs[:, None] / q1; qq = qs[:, None] * (1 - .24 * lift[None] ** 2.2 * Zq)
    k = np.clip(qq / q1 * (nv - 1), 0, nv - 1.001); i0 = k.astype(int); f = (k - i0)[..., None]; c = np.arange(nu)[None].repeat(nv, 0); S = S[i0, c] * (1 - f) + S[i0 + 1, c] * f
    P = S + N * (.0085 + .004 * sm(0, .3, Zq))[..., None]; V, Q = sheet(P, N, .004)
    col = np.tile(srgb(g['col']), (nu * nv, 1)); ed = np.minimum((1 - np.abs(u))[None].repeat(nv, 0) * .22, (1 - Zq) * (top - g['hem']) * np.ones((1, nu))).ravel(); col = mixc(col, srgb(g['trim']), sm(.0095, .0075, ed))
    wv = s.body.weights(V, skirt=sm(top - .03, hem + .02, V[:, 2]) * G.get('legw', .6)); put(s, 'apron', V, Q, no_arms(s, wv), 'woven', np.tile(col, (2, 1)))
    # bib on the chest
    fo = lambda p: s.top.outer(p)[0]; z0, z1 = g['z'] - .02, g['bib']; nu, nv = 44, 30; u = np.linspace(-1, 1, nu); v = np.linspace(0, 1, nv); U, Vv = np.meshgrid(u, v)
    hw = .100 - .022 * Vv; P0 = np.stack([U * hw, np.full_like(U, -.20), z0 + (z1 - z0) * Vv - .010 * (1 - U ** 2) * (Vv ** 6)], -1).reshape(-1, 3)
    D = lambda p: smin(fo(p), fo(p * V3(.9, 1, 1)), .03); P, N = on_surface(fo, P0, .0065, 24); P[:, 0] = P0[:, 0]; P[:, 2] = P0[:, 2]
    for _ in range(3):                                   # cloth bridges the hollows
        y = P[:, 1].reshape(nv, nu); y = np.minimum(y, .5 * (np.roll(y, 1, 1) + np.roll(y, -1, 1))) if False else y; P[:, 1] = y.ravel()
    V, Q = sheet(P.reshape(nv, nu, 3), N.reshape(nv, nu, 3), .004); ed = np.minimum((1 - np.abs(U)) * hw, (1 - Vv) * (z1 - z0)).ravel(); col = mixc(np.tile(srgb(g['col']), (nu * nv, 1)), srgb(g['trim']), sm(.0085, .0065, ed))
    put(s, 'bib', V, Q, no_arms(s, s.body.weights(V)), 'woven', np.tile(col, (2, 1)))
    # straps over the shoulders to the back, waist ties and a pocket
    it = []; nk = s.body.j['neck']
    for sd in (-1, 1):
        C0 = HR.resample([[sd * .072, -.16, z1 - .006], [sd * .080, -.12, nk[2] - .045], [sd * .082, .0, nk[2] + .03], [sd * .076, .11, nk[2] - .05], [sd * .045, .14, nk[2] - .16], [sd * .030, .13, top + .01]], 46); P, N = on_surface(fo, C0, .0055, 26); it.append(sweep(P, N, .0125, .0024))
    V, Q = join(it); put(s, 'straps', V, Q, no_arms(s, s.body.weights(V)), 'woven', g['trim'])
    V, Q, uv = band(s.top.loft, top - .004, top + .022, .010, .004, fold=.0008); put(s, 'apronband', V, Q, no_arms(s, s.body.weights(V)), 'woven', g['trim'], uv=uv)
    rnd = np.random.RandomState(5); B, Q = HR.bow(1., rnd); r, yc = s.top.loft.radius(np.array([top + .01], F), np.array([np.pi / 2])); V = frame_to(B, (0, yc[0] + r[0] + .022, top + .010), (-1, 0, 0), (0, 0, 1), .072); put(s, 'apronbow', V, Q, (('hips', .6), ('spine', .4)), 'woven', g['trim'])
    nu, nv = 40, 24; u = np.linspace(-1, 1, nu); th = -np.pi / 2 + .30 + u * .30; zq = np.linspace((top - .705) / (top - hem), (top - .600) / (top - hem), nv) if False else np.linspace(.26, .47, nv); S, N = sk.surface(th, zq, 3)
    yy = S[:, :, 1:2].copy(); S[:, :, 1] = .5 * S[:, :, 1] + .5 * S[:, :, 1].min(1, keepdims=True); P = S + N * .0175; V, Q = sheet(P, N, .004)
    vv = np.linspace(0, 1, nv)[:, None].repeat(nu, 1).ravel(); col = mixc(np.tile(srgb('#e9d5b2'), (nu * nv, 1)), srgb(g['trim']), sm(.13, .11, vv)); col = mixc(col, srgb(g['trim']) * .8, .5 * sm(.95, .97, np.abs(np.tile(u, nv))))
    put(s, 'pocket', V, Q, no_arms(s, s.body.weights(V, skirt=sm(top - .03, hem + .02, V[:, 2]) * G.get('legw', .6))), 'woven', np.tile(col, (2, 1)))


def twin_party(s): do_bowtie(s, s.o['bowtie'])


def glasses(s):
    f = s.fp; it = []; R = .152
    for sd in (-1, 1):
        c = np.array([sd * f['eye_x'] * 1.05, f['eye_y'] - f['eye_r'] - .062, f['eye_z'] - .018]); Rm = rot(rx=90 + 4, rz=sd * 9)
        it.append(ring(c, Rm, R, R * .93, .0078, n=60, K=10))
        C = HR.resample([[sd * (f['eye_x'] * 1.05 + R * .99), c[1] + .022, c[2] + .035], [sd * .372, -.30, c[2] + .050], [sd * .425, -.10, c[2] + .045], [sd * .430, .05, c[2] + .015]], 20); it.append(sweep(C, (sd, 0, 0), .0085, .0055, K=8))
    C = HR.resample([[-.030, c[1] - .012, c[2] + .030], [0, c[1] - .022, c[2] + .050], [.030, c[1] - .012, c[2] + .030]], 14); it.append(sweep(C, (0, -1, 0), .0075, .0065, K=8))
    V, Q = join(it); put(s, 'glasses', s.h2w(V), Q, (('head', 1),), 'gold', '#c9964f')


def grandma_home(s):
    glasses(s)
    # oven mitts (hidden until asked for)
    b = s.body; H = b.H
    def f(P):
        d = capsule(P, (.0, -.06, .02), (.0, .62, .05), .245, .225); d = smin(d, ellipsoid(P, (0, .70, .05), (.215, .26, .15)), .12)
        sl = np.abs(P[:, 2] - .03) - .155; d = smax(d, sl, .10); th = capsule(P, (.16, .18, .06), (.40, .50, .10), .125, .105); d = smin(d, th, .06)
        cu = np.sqrt(P[:, 0] ** 2 + (P[:, 2] * 1.25) ** 2); d = smin(d, smax(cu - .285, np.abs(P[:, 1] + .22) - .105, .03), .05)
        q = np.minimum(np.abs(((P[:, 0] + P[:, 1]) / .15) % 1 - .5), np.abs(((P[:, 0] - P[:, 1]) / .15) % 1 - .5)); d = d + .016 * np.exp(-(q / .10) ** 2) * (P[:, 1] > -.08)
        return smax(d, -smax(cu - .235, P[:, 1] + .12, .02), .015)
    from chars_build import cached, QUALITY
    X, Q = cached('mitt', lambda: mesh(f, (-.40, -.40, -.34), (.60, 1.05, .40), .017 * QUALITY, relax=2), grandma_home)
    col = mixc(np.tile(srgb('#b9566a'), (len(X), 1)), srgb('#f1e3c9'), sm(-.10, -.13, X[:, 1]))
    for S, sg in (('L', 1), ('R', -1)):
        V = ((X * H * 1.04) @ b.hf.T + b.j['hand.L']) * np.array([sg, 1, 1], F); put(s, f'mitt{S}', V, Q if sg > 0 else Q[:, ::-1], ((f'hand.{S}', 1),), 'woven', col); s.parts[-1]['hidden'] = True


def grandma_party(s):
    glasses(s); earrings(s, '#f5ead9')


def earrings(s, col, drop=0.):
    it = []; f = s.fp
    for sd in (-1, 1): it.append(ball((sd * (f['ear_out'] + .030), f['ear_y'] - .030, f['ear_z'] - .098 * f['ear_s']), .017))
    V, Q = join(it); put(s, 'earrings', s.h2w(V), Q, (('head', 1),), 'pearl', col)


def mum_party(s):
    earrings(s, '#f5ead9'); b = s.body; it = []; f = lambda P: b.trunk(P); nk = b.j['neck']
    th = np.linspace(-np.pi, np.pi, 44, endpoint=False); P0 = np.stack([np.sin(th) * .062, nk[1] - np.cos(th) * .070, nk[2] + .008 - .030 * np.cos(th) * (np.cos(th) > 0) - .004], 1); P, N = on_surface(f, P0, .0045, 24)
    for i, (p, a) in enumerate(zip(P, th)): it.append(ball(p, .0050 + .0016 * np.cos(a / 2) ** 2, 10, 14))
    V, Q = join(it); put(s, 'necklace', V, Q, b.weights(V), 'pearl', '#f5ead9')

