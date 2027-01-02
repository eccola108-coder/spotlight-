"""Tableware, books, pictures, plants, lamps, chairs, boxes - everything that stands about in the rooms."""
import math
import numpy as np
import materials as M
from geo import *
from flat_params import *

R = np.random.default_rng


# ------------------------------------------------------------------ tableware (origin at the foot)
def plate_part(r=.13, h=.02, deep=0.0):
    t = .004
    p = [(0, .003), (r * .50, .003), (r * .54, 0), (r * .58, .001), (r * .62, .005), (r * .80, h * .62), (r * .985, h), (r, h + .0025), (r * .985, h + .0045), (r * .80, h * .62 + t), (r * .64, .007 + t - deep), (r * .58, .0055 + t - deep), (r * .3, .005 + t - deep), (0, .005 + t - deep)]
    return lathe(p, 48, smooth=34)


def ring_part(r, z, w=.004, n=64, h=.0012):
    a = np.linspace(0, TAU, n, endpoint=False); return sweep(np.stack([np.cos(a) * r, np.sin(a) * r, np.full(n, z)], -1), 1, sec=[(h * math.cos(t), w * math.sin(t)) for t in np.linspace(0, TAU, 6, endpoint=False)], closed=True, up=(0, 0, 1))


def plate(g, r=.13, z=0, loc=(0, 0), rim='rose', col='#fff6ea'):
    P = plate_part(r).tf(loc=(loc[0], loc[1], z)); g.add(P, M.ceramic(col))
    if rim: g.add(ring_part(r * .965, z + .0215, .0035).tf(loc=(loc[0], loc[1], 0)), M.ceramic(rim)); g.add(ring_part(r * .74, z + .0135, .0012).tf(loc=(loc[0], loc[1], 0)), M.ceramic(rim))


def cup(g, loc=(0, 0, 0), a=0.0, col='#fff6ea', rim='rose', r=.042, h=.062, saucer=True, tea=True):
    z0 = .010 if saucer else 0; x, y, z = loc
    P = [lathe([(0, .004), (r * .5, .004), (r * .55, 0), (r * .60, .002), (r * .72, .012), (r * .95, h * .5), (r, h * .85), (r * 1.06, h), (r * 1.03, h + .0015), (r * .97, h * .86), (r * .90, h * .5), (r * .62, .016), (0, .012)], 36, smooth=34)]
    t = np.linspace(-.2, math.pi + .35, 14); H = np.stack([r * .93 + np.sin(t) * .024, 0 * t, h * .54 + np.cos(t) * .021], -1)
    P.append(sweep(H, .0042 * (1 + .25 * np.cos(np.linspace(0, TAU, 14))), 8))
    for p in P: g.add(p.tf(r=(0, 0, a), loc=(x, y, z + z0)), M.ceramic(col))
    g.add(ring_part(r * 1.055, h - .003, .0022, 40).tf(loc=(x, y, z + z0)), M.ceramic(rim))
    g.add(ring_part(r * .97, h * .44, .0035, 40, .0006).tf(loc=(x, y, z + z0)), M.ceramic(rim))
    if tea: g.add(lathe([(0, h * .78), (r * .955, h * .78)], 30).tf(loc=(x, y, z + z0)), M.enamel('#9a4a20', .06))
    if saucer: plate(g, r * 1.75, z, (x, y), rim, col)


def teapot(g, loc=(0, 0, 0), a=0.0, s=1.0, col='#3f7f83', spots=True):
    """round belly, curved spout, looped handle, lid with a knob - recognisable by its outline"""
    b = [(0, .004), (.045, .004), (.050, 0), (.056, .004), (.078, .030), (.088, .062), (.082, .096), (.060, .122), (.047, .130)]
    P = [lathe(b, 48, smooth=30)]
    P.append(lathe([(.049, .129), (.050, .133), (.042, .141), (.024, .152), (.010, .157), (.008, .162), (.014, .170), (.013, .180), (0, .184)], 40, smooth=30))
    sp = spline([(.070, 0, .052), (.105, 0, .066), (.122, 0, .100), (.145, 0, .132), (.156, 0, .138)], 18); P.append(sweep(sp, np.interp(np.linspace(0, 1, 18), [0, .4, .8, 1], [.024, .016, .010, .0115]), 14))
    hd = spline([(-.070, 0, .104), (-.105, 0, .120), (-.140, 0, .098), (-.138, 0, .060), (-.105, 0, .040), (-.074, 0, .044)], 26); P.append(sweep(hd, .0075, 10))
    for p in P: g.add(p.tf(sc=s, r=(0, 0, a), loc=loc), M.ceramic(col))
    g.add(ring_part(.0885, .062, .003, 64, .0008).tf(sc=s, r=(0, 0, a), loc=loc), M.ceramic('honey'))
    if spots:
        for k in range(14):
            t = k / 14 * TAU; c = np.array([math.cos(t) * .0868, math.sin(t) * .0868, .078]); d = lathe([(.0052, 0), (.0040, .0008), (0, .0011)], 12); n = np.array([math.cos(t), math.sin(t), .22]); q = Vector((0, 0, 1)).rotation_difference(Vector(n)).to_matrix(); MM = np.eye(4); MM[:3, :3] = np.array(q); MM[:3, 3] = c
            g.add(d.mat(MM).tf(sc=s, r=(0, 0, a), loc=loc), M.ceramic('#fff6ea'))


def tumbler(g, loc, r=.034, h=.095, juice=None):
    P = lathe([(0, .002), (r * .78, .002), (r * .84, 0), (r * .88, .004), (r * .93, h * .4), (r, h * .99), (r * .985, h), (r * .965, h * .98), (r * .89, h * .4), (r * .80, .012), (0, .010)], 32, smooth=36)
    g.add(P.tf(loc=loc), M.jar())
    if juice: g.add(lathe([(0, .0125), (r * .78, .013), (r * .875, h * .4), (r * .925, h * .74), (r * .90, h * .745), (0, h * .742)], 30).tf(loc=loc), M.juice(juice))


def cutlery(g, loc, a=0.0, kind='fork'):
    """silhouette cut from thick metal, bent like the real thing"""
    if kind == 'spoon':
        t = np.linspace(0, 1, 30); w = np.interp(t, [0, .04, .3, .62, .70, .85, .97, 1], [.004, .006, .0038, .0035, .008, .0125, .006, .0]); L = .18
    elif kind == 'knife':
        t = np.linspace(0, 1, 30); w = np.interp(t, [0, .03, .1, .42, .45, .52, .9, 1], [.004, .006, .0065, .0055, .005, .0085, .0085, .001]); L = .205
    else:
        t = np.linspace(0, 1, 30); w = np.interp(t, [0, .04, .3, .62, .72, .8, 1], [.004, .006, .0038, .0036, .0115, .0125, .0115]); L = .185
    v = np.linspace(-1, 1, 7); T, W = np.meshgrid(t, v, indexing='ij'); z = .004 + .010 * np.maximum(0, T - .6) * (1 if kind != 'knife' else 0) + .006 * np.sin(T * math.pi) * .5
    if kind == 'spoon': z = z - .010 * np.exp(-((T - .85) / .1) ** 2) * (1 - W ** 2)
    G = np.stack([W * w[:, None], T * L, z], -1)
    if kind != 'fork': g.add(sheet(G, .0018).tf(r=(0, 0, a), loc=loc), M.metal('#cfc8bd', .2)); return
    k = 23; g.add(sheet(G[:k], .0018).tf(r=(0, 0, a), loc=loc), M.metal('#cfc8bd', .2))
    for q in range(4):
        c = (q - 1.5) * .0064; pth = np.array([[c, y, .004 + .010 * max(0, y / L - .6) + .003 * math.sin(y / L * math.pi)] for y in np.linspace(G[k - 2, 0, 1], L, 8)]); g.add(sweep(pth, np.linspace(.0021, .0012, 8), 6).tf(r=(0, 0, a), loc=loc), M.metal('#cfc8bd', .2))


def napkin(g, loc, a=0.0, col='teal', s=.11):
    """folded triangle of cloth in layers"""
    for k in range(3):
        u = np.linspace(0, 1, 12); U, W = np.meshgrid(u, np.linspace(-1, 1, 15), indexing='ij'); X = W * (1 - U) * s * .62 + .001; Y = U * s * 1.25; z = .002 + k * .0024 + .003 * np.sin(U * 5 + k) * (1 - np.abs(W)) + .002 * snoise(np.stack([X, Y], -1), 30, k)
        g.add(sheet(np.stack([X + k * .0015, Y - k * .003, z], -1), .0016).tf(r=(0, 0, a), loc=loc), M.cloth(col, 500))


# ------------------------------------------------------------------ books
BOOKC = ['#a8475f', '#3f7f83', '#c8893a', '#54466f', '#b5623a', '#5f7a4a', '#e0cba6', '#2f5a68', '#8d3a55', '#7c8fb0', '#d0a24c', '#6b4a3c']


def book(g, w, h, d, col, loc, r=(0, 0, 0), bands=1, seed=0):
    """spine towards -Y, standing; cover boards with a rounded spine, cream page block set back"""
    k = 9; a = np.linspace(-math.pi / 2, math.pi / 2, k); o = .0025
    top = [(w / 2, d)] + [(math.sin(t) * w / 2, -math.cos(t) * w * .32 + w * .32) for t in a[::-1]] + [(-w / 2, d)]
    inn = [(-w / 2 + o, d)] + [(math.sin(t) * (w / 2 - o), -math.cos(t) * (w * .32 - o) + w * .32) for t in a] + [(w / 2 - o, d)]
    O = np.array(top + inn); G = np.stack([np.concatenate([O, np.full((len(O), 1), z)], 1) for z in (0, h)]); cov = grid(G, closed_v=True, flip=False)
    n = len(O); m = n // 2; caps = []
    for z, fl in ((0, False), (h, True)):
        A = np.concatenate([O[:m], np.full((m, 1), z)], 1); B = np.concatenate([O[m:][::-1], np.full((m, 1), z)], 1); caps.append(grid(np.stack([A, B]), flip=not fl))
    mt = M.cloth(col, 700, sheen=.1, var=.08, rough=.6, bump=.25)
    for p in [cov] + caps: g.add(p.tf(loc=(0, 0, 0), r=r).tf(loc=loc), mt)
    g.add(rbox(w - 2 * o, d - w * .2, h - .008, .0015, 1).tf(loc=(0, d / 2 + w * .05, h / 2), r=(0, 0, 0)).tf(r=r).tf(loc=loc), M.paper('#efe0c4', transl=0))
    gold = M.metal('#d8ae62', .35)
    for z in ([.14, .86] if bands == 1 else [.1, .22, .78, .9]):
        P = np.array([(math.sin(t) * (w / 2 + .0006), -math.cos(t) * (w * .32 + .0006) + w * .32, 0) for t in a]); g.add(sweep(P, 1, sec=[(.0022, 0), (0, .0005), (-.0022, 0), (0, -.0005)], up=(0, 0, 1)).tf(loc=(0, 0, h * z)).tf(r=r).tf(loc=loc), gold)
    if bands == 1:
        P = np.array([(math.sin(t) * (w / 2 + .0005), -math.cos(t) * (w * .32 + .0005) + w * .32, 0) for t in a * .62]); g.add(grid(np.stack([P + [0, 0, h * .52], P + [0, 0, h * .74]], 1), flip=True).tf(r=r).tf(loc=loc), M.paper('#f2e4c9', transl=0))


def book_row(g, x0, x1, y, z, hmax, seed=0, d=.17, lean=True):
    """a shelf row: sizes vary, one or two lean, little gaps"""
    r = R(seed); x = x0; last = -1
    while True:
        w = r.uniform(.018, .042); h = hmax * r.uniform(.66, .97); c = r.integers(len(BOOKC)); c = (c + 1) % len(BOOKC) if c == last else c; last = c
        if x + w > x1: break
        a = 0
        if lean and x + w + h * .22 > x1 and x1 - x - w > .03: a = -math.asin(min(.5, (x1 - x - w) / h * .8))
        book(g, w, h, d * r.uniform(.8, 1), BOOKC[c], (x + w / 2, y + r.uniform(0, .018), z), (0, -a if a else 0, 0), 1 + r.integers(2), seed); x += w + r.uniform(.0006, .003)
        if a: break


# ------------------------------------------------------------------ pictures, clock
def framed(name, pic, w, h, parent, loc, r, col='oak', mat_col='#f6ecda', wd=.030):
    """picture with moulded frame, mount and painted sheet; lies in XY facing +Z before rotation"""
    g = Geo(); fr = M.wood('#6b4327', '#a9713f', 2.0) if col == 'oak' else (M.metal(C['brass'], .32) if col == 'brass' else M.paint(C.get(col, col)))
    g.add(frame(w, h, [(0, 0), (0, .014), (.003, .020), (.010, .023), (.016, .020), (.021, .021), (wd, .012), (wd, .004)]), fr)
    iw, ih = w - 2 * wd + .004, h - 2 * wd + .004; m = min(w, h) * .11
    g.add(frame(iw, ih, [(0, .006), (m, .006), (m + .002, .004)]), M.paper(mat_col, transl=0)); g.add(plane(iw - 2 * m, ih - 2 * m, True).tf(loc=(0, 0, .0042)), M.picture('picture_' + pic))
    return g.obj(name, parent, loc, r)


def clock(parent, loc, r, R0=.14):
    g = Geo(); g.add(lathe([(0, 0), (R0 * .98, 0), (R0 * 1.08, .008), (R0 * 1.10, .020), (R0 * 1.04, .034), (R0 * .96, .034), (R0 * .93, .024), (R0 * .92, .016)], 72, smooth=40), M.wood('#6b4327', '#a9713f', 2))
    g.add(lathe([(R0 * .93, .0165), (0, .0165)], 72), M.paper('#fbf2e0', transl=0)); ink = M.paint('#3d3552')
    for k in range(12):
        a = k * TAU / 12; L = .016 if k % 3 == 0 else .009; g.add(rbox(.0045 if k % 3 == 0 else .003, L, .002, .0009, 1).tf(loc=(0, R0 * .80, .0175)).tf(r=(0, 0, -a)), ink)
    for a, L, w in ((-(5 + 12 / 60) * TAU / 12, .070, .006), (-12 * TAU / 60, .102, .0042)): g.add(rbox(w, L, .002, .0009, 1).tf(loc=(0, L / 2 - .012, .020)).tf(r=(0, 0, a)), ink)
    g.add(lathe([(.007, .019), (.006, .0235), (0, .0245)], 16), M.metal('brass'))
    return g.obj('clock', parent, loc, r)


# ------------------------------------------------------------------ plants
def leaf_part(L=.08, w=.03, bend=.6, fold=.25, t=.0008, nu=7, nv=11, tip=1.0, wave=0.0, seed=0):
    """one leaf along +Y from the origin: rounded outline, folded along the mid vein, bending down; uv (across 0..1, along 0..1)"""
    u = np.linspace(-1, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v, indexing='ij')
    W = (np.sin(math.pi * V ** .8) ** .75) * (1 - .25 * V * tip) * w / 2; W = np.maximum(W, w * .03); a = bend * V; 
    y = np.cumsum(np.cos(bend * v) * np.gradient(v)) * L; y -= y[0]; z = -np.cumsum(np.sin(bend * v) * np.gradient(v)) * L; z -= z[0]
    X = U * W; Z = z[None] + np.abs(U) * W * fold + wave * w * np.sin(V * 9 + seed) * U ** 2 * .2
    return sheet(np.stack([X, np.broadcast_to(y[None], X.shape), Z], -1), t, uv=np.stack([U * .5 + .5, V], -1), round_edge=False)


def orient(p, pos, d, roll=0.0, up=(0, 0, 1)):
    """place a part that grows along +Y (face +Z) at pos, pointing along d"""
    d = np.asarray(d, float); d = d / np.linalg.norm(d); up = np.asarray(up, float); x = np.cross(d, up); n = np.linalg.norm(x); x = x / n if n > 1e-6 else np.array([1., 0, 0]); z = np.cross(x, d)
    c, s = math.cos(roll), math.sin(roll); x, z = x * c + z * s, z * c - x * s; m = np.eye(4); m[:3, 0] = x; m[:3, 1] = d; m[:3, 2] = z; m[:3, 3] = pos; return p.mat(m)


def pot(g, loc, r=.07, h=.11, col='orange', s=1.0):
    g.add(lathe([(0, .003), (r * .66, .003), (r * .70, 0), (r * .74, .004), (r * .88, h * .5), (r * .98, h * .80), (r * 1.08, h * .82), (r * 1.10, h * .98), (r * 1.05, h), (r * .98, h * .97), (r * .95, h * .86), (0, h * .86)], 40, smooth=0).tf(loc=loc, sc=s), M.ceramic(col, rough=.35))
    g.add(lathe([(r * .97, h * .865), (r * .5, h * .89), (0, h * .90)], 24).tf(loc=loc, sc=s), M.plaster('#4a3428'))


def plant(name, kind, parent, loc, s=1.0, seed=0, pc='orange'):
    """geranium (round leaves, flower heads), ivy (trailing) or ficus (upright glossy leaves)"""
    g = Geo(); r = R(seed); pot(g, (0, 0, 0), col=pc); z0 = .095; st = M.paint('#6f7f48')
    if kind == 'geranium':
        for k in range(46):
            a = k * 2.4 + r.uniform(-.3, .3); q = math.sqrt((k + .5) / 46); e = np.array([math.cos(a) * q * .125, math.sin(a) * q * .125, z0 + .175 - .11 * q ** 2 + r.uniform(-.02, .02)]); g.add(sweep(spline([(math.cos(a) * .02, math.sin(a) * .02, z0 - .005), (e[0] * .55, e[1] * .55, z0 + (e[2] - z0) * .6), tuple(e)], 7), .0016, 5), st)
            RR = r.uniform(.030, .044); u = np.linspace(.02, 1, 5); th = np.linspace(.18, TAU - .18, 22); U, T = np.meshgrid(u, th, indexing='ij'); rad = RR * U * (1 + .07 * np.cos(T * 7)); Z = .25 * rad * U + .004 * np.cos(T * 7) * U
            p = sheet(np.stack([rad * np.sin(T), -rad * np.cos(T) + RR * .3, Z], -1), .0009, uv=np.stack([.5 + .46 * U * np.sin(T), .5 - .46 * U * np.cos(T)], -1), round_edge=False); tl = .35 + .75 * q; g.add(p.tf(r=(tl * math.sin(a) * -1 + r.uniform(-.2, .2), tl * math.cos(a) + r.uniform(-.2, .2), r.uniform(0, 6))).tf(loc=e), M.foliage('#45663a', '#86a258', vein=3))
        for k in range(5):
            a = k * 2.5 + .6; q = .065; top = np.array([math.cos(a) * q, math.sin(a) * q, z0 + .25 + r.uniform(-.02, .03)]); g.add(sweep(spline([(0, 0, z0), (top[0] * .6, top[1] * .6, z0 + .14), tuple(top)], 8), .002, 5), st)
            for m in range(20):
                f = m * 2.4; zz = 1 - 1.5 * (m + .5) / 20; rr = math.sqrt(max(0, 1 - zz * zz)); n = np.array([rr * math.cos(f), rr * math.sin(f), zz]); c = top + n * .027
                for b in range(5):
                    d = np.array([math.cos(b * TAU / 5), math.sin(b * TAU / 5), .25]); x = np.cross(n, [0.3, .1, 1]); x /= np.linalg.norm(x); y = np.cross(n, x); dd = x * d[0] + y * d[1] + n * d[2]; g.add(orient(leaf_part(.0135, .011, .3, .1, .0006, 3, 5), c, dd, 0, n), M.paper('#c65a68', .3))
    elif kind == 'ivy':
        for k in range(11):
            a = k * TAU / 11 + r.uniform(-.2, .2); L = r.uniform(.18, .46); ca, sa = math.cos(a), math.sin(a); pts = spline([(0, 0, z0), (ca * .05, sa * .05, z0 + .05), (ca * .095, sa * .095, z0 + .02), (ca * .115, sa * .115, z0 - L * .45), (ca * .12 + r.uniform(-.03, .03), sa * .12, z0 - L)], 22); g.add(sweep(pts, .0014, 5), st)
            for m in range(2, 22, 1):
                an = a + (1 if m % 2 else -1) * r.uniform(.5, 1.1); Lf = .046 * (1 - .35 * m / 22) * r.uniform(.8, 1.2); g.add(orient(leaf_part(Lf, Lf * .85, .5, .2, .0007, 5, 7), pts[m], (math.cos(an), math.sin(an), -.45 + r.uniform(-.2, .2)), 0), M.foliage('#3f6142', '#8aa860', vein=5))
    else:
        for k in range(7):
            a = k * 2.4; L = r.uniform(.22, .42); ca, sa = math.cos(a), math.sin(a); pts = spline([(ca * .01, sa * .01, z0), (ca * .04, sa * .04, z0 + L * .5), (ca * (.05 + .10 * (k % 3) / 2), sa * (.05 + .1 * (k % 3) / 2), z0 + L)], 14); g.add(sweep(pts, np.linspace(.004, .002, 14), 6), M.wood('#5d4630', '#8a6a48', 3))
            for m in range(3, 14):
                an = m * 2.4 + k; Lf = r.uniform(.075, .115); g.add(orient(leaf_part(Lf, Lf * .46, .7, .22, .001), pts[m], (math.cos(an), math.sin(an), .55 + .4 * m / 14), 0), M.foliage('#3c5f45', '#6f935a', rough=.25, vein=8))
    return g.obj(name, parent, loc, sc=s)


# ------------------------------------------------------------------ lamps
def pleated_shade(g, r0, r1, h, z0, mat, trim, folds=40, amp=.0035, curve=.0):
    """fabric shade: r0 bottom, r1 top, vertical pleats, trim bands; uv v 0..1 over the height"""
    n = folds * 4; a = np.linspace(0, TAU, n, endpoint=False); v = np.linspace(0, 1, 12); V_, A = np.meshgrid(v, a, indexing='ij')
    rr = r0 + (r1 - r0) * V_ + curve * np.sin(V_ * math.pi) + amp * np.cos(A * folds) * (1 - .3 * V_); G = np.stack([rr * np.cos(A), rr * np.sin(A), z0 + V_ * h], -1)
    U2, V2 = np.meshgrid(v, np.linspace(0, 1, n + 1), indexing='ij'); g.add(grid(G, closed_v=True, uv=np.stack([V2, U2], -1), flip=True), mat)
    for z, r in ((z0, r0), (z0 + h, r1)): c = np.linspace(0, TAU, 72, endpoint=False); g.add(sweep(np.stack([np.cos(c) * (r + .001), np.sin(c) * (r + .001), np.full(72, z)], -1), .0055, 8, closed=True), trim)


def fringe(g, r, z, mat, n=90, L=.045):
    for k in range(n):
        a = k * TAU / n; c = (math.cos(a) * r, math.sin(a) * r); g.add(sweep([(c[0], c[1], z), (c[0] * 1.004, c[1] * 1.004, z - L * .5), (c[0], c[1], z - L)], [.0016, .0022, .0026], 5), mat)


# ------------------------------------------------------------------ seats
def chair(name, parent=None, loc=(0, 0, 0), r=0.0, pad='cushion_flower'):
    """bentwood chair: one long bent loop makes the back and the back legs, an inner loop, round seat with a cushion. Faces -Y."""
    g = Geo(); w = M.wood('#7a4526', '#b87a42', 1.6, .34, .5); H = CHAIR['seat']; r0 = CHAIR['r']; B = CHAIR['back']
    g.add(lathe([(0, H - .034), (r0 * .90, H - .034), (r0 * .985, H - .030), (r0 * 1.03, H - .018), (r0 * .99, H - .006), (r0 * .92, H - .002), (0, H - .006)], 56, smooth=0), w)
    g.add(lathe([(r0 * .80, H - .070), (r0 * .84, H - .064), (r0 * .84, H - .036), (r0 * .76, H - .036)], 48), w)
    L = [(-.185, .215, 0), (-.172, .180, .22), (-.160, .165, H), (-.172, .190, .62), (-.150, .222, .80), (0, .240, B), (.150, .222, .80), (.172, .190, .62), (.160, .165, H), (.172, .180, .22), (.185, .215, 0)]
    g.add(sweep(spline(L, 74), .0145, 12), w)
    L = [(-.085, .175, H - .01), (-.100, .196, .58), (-.085, .218, .735), (0, .228, .79), (.085, .218, .735), (.100, .196, .58), (.085, .175, H - .01)]; g.add(sweep(spline(L, 44), .0095, 10), w)
    for s in (-1, 1): g.add(sweep(spline([(s * .135, -.130, H - .03), (s * .150, -.150, .22), (s * .172, -.180, 0)], 14), np.linspace(.0165, .0125, 14), 12), w)
    a = np.linspace(0, TAU, 60, endpoint=False); g.add(sweep(np.stack([np.cos(a) * .158, np.sin(a) * .158 + .008, np.full(60, .205)], -1), .0085, 8, closed=True), w)
    if pad:
        n = 30; u = np.linspace(0, 1, 12); T = np.linspace(0, TAU, n * 2, endpoint=False); U, TT = np.meshgrid(u, T, indexing='ij'); rr = U * r0 * .96; f = (1 - U ** 4) ** .5; dm = 1 - .30 * np.exp(-(rr / .018) ** 2)
        zt = .030 * f * dm + .0012 * np.cos(TT * 16) * U ** 3 * f; G = np.stack([rr * np.cos(TT), rr * np.sin(TT), H + .010 + zt], -1); uv = np.stack(np.meshgrid(u, np.linspace(0, TAU, n * 2 + 1), indexing='ij'), -1); uv = np.stack([uv[..., 0] * r0 * np.cos(uv[..., 1]), uv[..., 0] * r0 * np.sin(uv[..., 1])], -1)
        mt = M.print_cloth(pad, .30); g.add(clean(grid(G, closed_v=True, uv=uv)), mt); G2 = G.copy(); G2[..., 2] = H + .010 - .012 * f; g.add(clean(grid(G2, closed_v=True, uv=uv, flip=True)), mt)
        g.add(sweep(np.stack([np.cos(a) * r0 * .96, np.sin(a) * r0 * .96, np.full(60, H + .010)], -1), .0042, 7, closed=True), M.cloth('rose_d')); g.add(lathe([(.010, H + .028), (.008, H + .034), (0, H + .036)], 14), M.cloth('rose_d'))
    return g.obj(name, parent, loc, (0, 0, r))


def stool(name='stool', parent=None, loc=(0, 0, 0), r=0.0, h=None, rad=None):
    """low wooden stool, round dished seat, three splayed turned legs"""
    h = h or STOOL['h']; q = rad or STOOL['r']; g = Geo(); w = M.wood('#9a6233', '#d8a368', 1.6); wp = M.paint('teal_l')
    g.add(lathe([(0, h - .034), (q * .88, h - .034), (q * .98, h - .028), (q, h - .016), (q * .97, h - .004), (q * .90, h), (q * .6, h - .003), (0, h - .006)], 56, smooth=0), w)
    g.add(ring_part(q * 1.001, h - .017, .005, 64, .0008), wp)
    for k in range(4):
        a = k * TAU / 4 + math.pi / 4; c, s = math.cos(a), math.sin(a); t = np.linspace(0, 1, 26); P = np.stack([c * (q * .58 + t * .050), s * (q * .58 + t * .050), (h - .03) * (1 - t)], -1); rr = .0135 + .004 * np.exp(-((t - .30) / .10) ** 2) + .0025 * np.exp(-((t - .72) / .05) ** 2) - .003 * np.exp(-((t - .5) / .03) ** 2); g.add(sweep(P, rr, 14), w)
    for k in range(4):
        a = k * TAU / 4 + math.pi / 4; b = a + TAU / 4; f = q * .58 + .55 * .050; z = (h - .03) * .45; g.add(sweep([(math.cos(a) * f, math.sin(a) * f, z), (math.cos(b) * f, math.sin(b) * f, z)], .0075, 10), w)
    return g.obj(name, parent, loc, (0, 0, r))
